// Frame-grab renderer (real Chrome, GPU). The reel folder holds film/story.js (+ film/words.json).
//   node render.cjs <reelDir> still <t> <out.jpg> [W H]
//   node render.cjs <reelDir> sheet <out.jpg> <t1,t2,...|shots[:frac]> [W H]   (contact sheet, 6 per row)
//   node render.cjs <reelDir> video <out.mp4> [t0 t1] [W H]                     (1080x1920 default, 30 fps)
//   env CAP=0 hides captions (e.g. for a Remotion caption layer)
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');
const ENGINE = __dirname, [, , REEL, MODE, ...A] = process.argv;
if (!REEL || !MODE) { console.log('usage: node render.cjs <reelDir> still|sheet|video ...'); process.exit(1); }
const FILM = path.resolve(REEL, 'film'), FPS = 30;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg' };
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => fs.existsSync(f));
function serve() {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    const f = u.startsWith('/film/') ? path.join(FILM, u.slice(6)) : u.startsWith('/three/') ? path.join(ENGINE, 'node_modules', u) : path.join(ENGINE, u === '/' ? 'index.html' : u);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
  });
  return new Promise((res) => srv.listen(0, '127.0.0.1', () => res(srv)));
}
(async () => {
  const srv = await serve(), port = srv.address().port;
  const dims = (i) => [+(A[i] || (MODE === 'video' ? 1080 : 540)), +(A[i + 1] || (MODE === 'video' ? 1920 : 960))];
  const [W, H] = MODE === 'still' ? dims(2) : MODE === 'sheet' ? dims(2) : dims(A[1] && !isNaN(+A[1]) ? 3 : 1);
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=' + (process.platform === 'win32' ? 'd3d11' : process.platform === 'darwin' ? 'metal' : 'gl'), '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'] });
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log('console:', m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });
  await page.goto(`http://127.0.0.1:${port}/?w=${W}&h=${H}&cap=${process.env.CAP ?? 1}`, { timeout: 120000 });
  await page.waitForFunction('window.ready === true', { timeout: 180000 });
  const b64 = (d) => Buffer.from(d.split(',')[1], 'base64');
  if (MODE === 'still') { fs.writeFileSync(path.resolve(A[1]), b64(await page.evaluate((t) => window.frame(t), +A[0]))); console.log('wrote', A[1]); }
  else if (MODE === 'sheet') {
    let times; const spec = A[1];
    if (spec.startsWith('shots')) { const fr = +(spec.split(':')[1] || 0.5); times = (await page.evaluate(() => window.SHOTS)).map(([a, b]) => a + (b - a) * fr); }
    else times = spec.split(',').map(Number);
    const d = await page.evaluate((times) => {
      const cols = Math.min(6, times.length), w = 270, h = 480, c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(times.length / cols) * h; const g = c.getContext('2d');
      const src = document.querySelectorAll('canvas')[1]; times.forEach((t, i) => { window.frame(t); const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(src, x, y, w, h);
        g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y, 64, 22); g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.fillText(t.toFixed(2), x + 5, y + 16); });
      return c.toDataURL('image/jpeg', 0.9);
    }, times);
    fs.writeFileSync(path.resolve(A[0]), b64(d)); console.log('wrote', A[0]);
  } else if (MODE === 'video') {
    const dur = await page.evaluate(() => window.DUR); const t0 = A[1] && !isNaN(+A[1]) ? +A[1] : 0, t1 = A[2] && !isNaN(+A[2]) ? +A[2] : dur;
    const n0 = Math.round(t0 * FPS), n1 = Math.round(t1 * FPS), out = path.resolve(A[0]), st = Date.now();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = n0; i < n1; i++) { const buf = b64(await page.evaluate((t) => window.frame(t), i / FPS)); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); if ((i - n0) % 30 === 0) process.stdout.write(`\r${i - n0}/${n1 - n0} ${((Date.now() - st) / 1000).toFixed(0)}s`); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(`\n${n1 - n0} frames in ${((Date.now() - st) / 1000).toFixed(0)} s -> ${out}`);
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
