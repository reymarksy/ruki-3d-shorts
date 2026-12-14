// core.js: renderer, post chain (bloom + grade + god rays), camera helpers, overlay (captions, flash, speed lines),
// timing from film/words.json, and window.frame(t). The film's story.js drives everything through the E object.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const Q = new URLSearchParams(location.search);
export const WW = +Q.get('w') || 540, HH = +Q.get('h') || 960;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const eio = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const eOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const eIn = (x) => Math.pow(clamp(x), 3);
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const back = (x, s = 1.7) => { x = clamp(x) - 1; return 1 + x * x * ((s + 1) * x + s); };   // overshoot pop
export function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function canvasTex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; t.userData = { g, c, draw }; return t;
}

// ---------------------------------------------------------------- renderer + post
const glc = document.createElement('canvas'); glc.width = WW; glc.height = HH;
const out = document.createElement('canvas'); out.width = WW; out.height = HH; document.body.append(glc, out);
const ctx = out.getContext('2d');
export const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(WW, HH, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(40, WW / HH, 0.05, 4000);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;

const rt = new THREE.WebGLRenderTarget(WW, HH, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, cam));
export const bloom = new UnrealBloomPass(new THREE.Vector2(WW, HH), 0.5, 0.5, 2.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());
// display-space grade: saturation, contrast, tint, lift, vignette, god rays from a screen point, fade
export const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSat: { value: 1.12 }, uCon: { value: 1.05 }, uMul: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: new THREE.Vector3(0, 0, 0) },
    uVig: { value: 0.22 }, uRays: { value: 0 }, uSun: { value: new THREE.Vector2(0.5, 0.9) }, uFade: { value: 0 }, uAsp: { value: WW / HH } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSat, uCon, uVig, uRays, uFade, uAsp; uniform vec3 uMul, uLift; uniform vec2 uSun; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      if (uRays > 0.0) { vec2 d = (vUv - uSun) / 48.0; vec2 p = vUv; float il = 1.0; vec3 acc = vec3(0.0);
        for (int i = 0; i < 48; i++) { p -= d; vec3 s = texture2D(tDiffuse, clamp(p, 0.001, 0.999)).rgb; acc += max(s - 0.72, 0.0) * il; il *= 0.955; }
        c += acc * 0.11 * uRays * vec3(1.0, 0.95, 0.85); }
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, uSat); c = (c - 0.5) * uCon + 0.5; c = c * uMul + uLift;
      vec2 q = (vUv - 0.5) * vec2(1.0, 1.0 / uAsp) * vec2(1.0, 0.56); c *= 1.0 - uVig * smoothstep(0.18, 0.62, length(q) * 1.6);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0) * (1.0 - uFade), 1.0); }`,
});
composer.addPass(grade);

// ---------------------------------------------------------------- camera
export function look(p, tg, fov = 40, roll = 0) {
  cam.fov = fov; cam.updateProjectionMatrix(); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(tg);
  if (roll) cam.rotateZ(roll); cam.updateMatrixWorld(); E._focus.copy(tg);
}
// moving shot: positions/targets arrays (2 = straight line, 3+ = Catmull-Rom), eased by k (0..1)
export function path(k, ps, ts, fov0 = 40, fov1 = fov0, roll = 0) {
  const P = ps.length > 2 ? new THREE.CatmullRomCurve3(ps).getPoint(k) : ps[0].clone().lerp(ps[1], k);
  const T = ts.length > 2 ? new THREE.CatmullRomCurve3(ts).getPoint(k) : ts[0].clone().lerp(ts[ts.length - 1], k);
  look(P, T, lerp(fov0, fov1, k), roll);
}
export function shake(t, t0, amp = 0.08, decay = 5, freq = 60) {
  if (t < t0) return; const a = amp * Math.exp(-(t - t0) * decay);
  cam.position.x += Math.sin(t * freq) * a; cam.position.y += Math.cos(t * freq * 1.13) * a * 0.8; cam.rotateZ(Math.sin(t * freq * 0.7) * a * 0.15); cam.updateMatrixWorld();
}
export function toScreen(p) { const v = p.clone().project(cam); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, z: v.z }; }

// ---------------------------------------------------------------- words + captions
const getJ = async (u) => { try { const r = await fetch(u); return r.ok ? await r.json() : null; } catch { return null; } };
let WORDS = (await getJ('/film/words.json')) || [];
WORDS = (WORDS.words || WORDS).map((w) => ({ w: (w.w ?? w.word ?? '').trim(), s: w.s ?? w.start, e: w.e ?? w.end })).filter((w) => w.w);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
// time of the nth occurrence of a word (or "two word" phrase start); fallback if the VO isn't there yet
export function at(word, occ = 0, fallback = 0) {
  const parts = word.toLowerCase().split(/\s+/).map(norm); let n = 0;
  for (let i = 0; i < WORDS.length; i++) if (parts.every((p, k) => WORDS[i + k] && norm(WORDS[i + k].w) === p)) { if (n++ === occ) return WORDS[i].s; }
  return fallback;
}
export function atEnd(word, occ = 0, fallback = 0) {
  const parts = word.toLowerCase().split(/\s+/).map(norm); let n = 0;
  for (let i = 0; i < WORDS.length; i++) if (parts.every((p, k) => WORDS[i + k] && norm(WORDS[i + k].w) === p)) { if (n++ === occ) return WORDS[i + parts.length - 1].e; }
  return fallback;
}
const JOIN = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'and', 'but', 'so', 'if', 'is', 'it', 'his', 'her', 'my', 'your', 'their', 'with', 'for', 'by', 'off', 'out', 'up']);
function chunkWords(ws) {   // 1-3 words, <= 15 chars, break after punctuation, short function words lean on the next word
  const C = []; let cur = [];
  const flush = () => { if (cur.length) C.push({ text: cur.map((w) => w.w).join(' '), s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  for (const w of ws) {
    cur.push(w);
    const joiner = JOIN.has(norm(w.w)) && !/[.,!?;:]$/.test(w.w);
    if (!joiner || cur.length >= 3 || cur.map((x) => x.w).join(' ').length > 12) flush();
  }
  flush(); return C;
}
const CAPS = chunkWords(WORDS);
const CAP_ON = Q.get('cap') !== '0';
await (async () => { const f = new FontFace('CapFont', 'url(/fonts/Montserrat-ExtraBold.ttf)'); await f.load(); document.fonts.add(f); })();
function drawCaption(t) {
  if (!CAP_ON || !CAPS.length) return;
  let c = null; for (let i = 0; i < CAPS.length; i++) { const nx = CAPS[i + 1]; if (t >= CAPS[i].s - 0.02 && (!nx || t < nx.s - 0.02) && t < CAPS[i].e + 0.9) c = CAPS[i]; }
  if (!c) return;
  const fs = Math.round(WW * E.capSize), y = HH * E.capY;
  ctx.save(); ctx.font = `800 ${fs}px CapFont`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = fs * 0.22; ctx.shadowOffsetY = fs * 0.06;
  ctx.lineWidth = fs * 0.2; ctx.strokeStyle = '#000'; ctx.strokeText(c.text, WW / 2, y);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.fillText(c.text, WW / 2, y); ctx.restore();
}

// ---------------------------------------------------------------- overlay effects (2D, after the 3D frame)
const OV = { flash: 0, speed: null, fade: 0, bars: 0 };
function drawOverlay(t) {
  if (OV.speed) {
    const { a, x, y } = OV.speed, r = rng(Math.floor(t * 30) * 7 + 3);
    ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    for (let i = 0; i < 44; i++) { const an = r() * Math.PI * 2, r0 = (0.3 + r() * 0.3) * HH, len = (0.06 + r() * 0.22) * HH;
      ctx.globalAlpha = a * (0.3 + r() * 0.6); ctx.lineWidth = (1.5 + r() * 4) * WW / 1080;
      ctx.beginPath(); ctx.moveTo(x * WW + Math.cos(an) * r0, y * HH + Math.sin(an) * r0); ctx.lineTo(x * WW + Math.cos(an) * (r0 + len), y * HH + Math.sin(an) * (r0 + len)); ctx.stroke(); }
    ctx.restore();
  }
  if (OV.flash > 0) { ctx.fillStyle = `rgba(255,252,240,${OV.flash})`; ctx.fillRect(0, 0, WW, HH); }
}

// ---------------------------------------------------------------- the engine object handed to story.js
export const E = {
  THREE, V, clamp, lerp, ease, eio, eOut, eIn, seg, back, rng, canvasTex,
  scene, cam, renderer, bloom, grade, look, path, shake, toScreen, at, atEnd, WORDS, CAPS, W: WW, H: HH,
  capSize: 0.072, capY: 0.705, _focus: V(), resU: { value: new THREE.Vector2(WW, HH) },
  ov: OV, perFrame: [], dur: 10,
  flash(a) { OV.flash = Math.max(OV.flash, a); },
  speed(a = 0.5, x = 0.5, y = 0.5) { OV.speed = { a, x, y }; },
  rays(k, p3) { grade.uniforms.uRays.value = k; if (p3) { const s = toScreen(p3); grade.uniforms.uSun.value.set(s.x, 1 - s.y); } },
};
window.E = E;

export async function start(storyUrl = '/film/story.js') {
  const mod = await import(storyUrl);
  const film = await mod.setup(E);
  E.dur = film.dur; const SH = film.shots.map((s, i) => ({ a: s[0], b: film.shots[i + 1] ? film.shots[i + 1][0] : film.dur, fn: s[1], name: s[2] || `shot${i + 1}` }));
  function frame(t, fmt = 'jpeg') {
    t = clamp(t, 0, film.dur - 1e-4);
    OV.flash = 0; OV.speed = null; grade.uniforms.uRays.value = 0; grade.uniforms.uFade.value = 0;
    for (const f of E.perFrame) f.reset && f.reset();
    const s = SH.find((x) => t >= x.a && t < x.b) || SH[SH.length - 1];
    film.always && film.always(t);
    s.fn((t - s.a) / (s.b - s.a), t - s.a, t);
    for (const f of E.perFrame) f.update && f.update(t);
    composer.render();
    ctx.drawImage(glc, 0, 0); drawOverlay(t); drawCaption(t);
    return fmt === 'png' ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', 0.93);
  }
  window.frame = frame; window.DUR = film.dur; window.SHOTS = SH.map((s) => [s.a, s.b, s.name]);
  window.ready = true;
}
