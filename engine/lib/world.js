// world.js: bright game-engine outdoor kit. Sky + puffy clouds, patchwork fields, a long straight 2-lane road with verges,
// wind-blown instanced grass, fence, hero oak + small trees, signs with in-world text, cartoon PBR cars, a barn,
// town fronts, light presets (day / golden / storm night) and rain.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { E, V, rng, canvasTex, clamp, lerp } from './core.js';
import { toon, addOutline } from './chars.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const mk = (geo, mat, parent, cast = true, recv = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; (parent || E.scene).add(m); return m; };
const T = { time: { value: 0 } };
E.perFrame.push({ update: (t) => { T.time.value = t; } });

// ---------------------------------------------------------------- lights + looks
export const sun = new THREE.DirectionalLight('#fff3df', 3.2);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 260 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; E.scene.add(sun, sun.target);
export const hemi = new THREE.HemisphereLight('#bfe0ff', '#6f9440', 1.35); E.scene.add(hemi);
const SUNDIR = V(-0.5, 0.65, 0.55).normalize();
E.perFrame.push({ update: () => { const f = E._focus; sun.target.position.copy(f); sun.position.copy(f).addScaledVector(SUNDIR, 120); sun.target.updateMatrixWorld(); } });
E.scene.fog = new THREE.Fog('#d4e7f6', 220, 2200);

const skyU = { top: { value: new THREE.Color('#1f68d2') }, mid: { value: new THREE.Color('#62a8ee') }, hor: { value: new THREE.Color('#d3e9f7') }, sunDir: { value: SUNDIR.clone() }, sunCol: { value: new THREE.Color('#fff6d8') }, sunK: { value: 1 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
  fragmentShader: `uniform vec3 top, mid, hor, sunCol, sunDir; uniform float sunK; varying vec3 vP;
    void main(){ float h = clamp(vP.y, -0.1, 1.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.18, 0.75, h));
      float s = max(dot(normalize(vP), normalize(sunDir)), 0.0); c += sunCol * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.25) * sunK; gl_FragColor = vec4(c, 1.0); }`,
}));
sky.renderOrder = -10; sky.frustumCulled = false; E.scene.add(sky);
E.perFrame.push({ update: () => sky.position.copy(E.cam.position) });

export const LOOKS = {
  day: { sun: '#fff3df', si: 3.3, hemi: 1.35, hs: '#bfe0ff', hg: '#6f9440', fog: '#d4e7f6', fn: 220, ff: 2200, sky: ['#1f68d2', '#62a8ee', '#d3e9f7'], sunK: 1, exp: 1.0, sat: 1.18, con: 1.05, mul: [1, 1, 1], env: 0.55, dir: [-0.5, 0.65, 0.55] },
  golden: { sun: '#ffb46a', si: 3.0, hemi: 0.9, hs: '#ffc9a0', hg: '#6a5a3a', fog: '#f2c49a', fn: 70, ff: 900, sky: ['#4a5fa8', '#e7957a', '#ffd3a0'], sunK: 1.3, exp: 0.95, sat: 1.15, con: 1.08, mul: [1.05, 0.97, 0.9], env: 0.4, dir: [-0.7, 0.2, -0.65] },
  storm: { sun: '#9fb4d8', si: 0.55, hemi: 0.45, hs: '#6d7f99', hg: '#2a3326', fog: '#3e4a5a', fn: 18, ff: 320, sky: ['#1d2430', '#3a4556', '#59677a'], sunK: 0, exp: 0.9, sat: 0.85, con: 1.1, mul: [0.92, 0.97, 1.08], env: 0.25, dir: [-0.3, 0.8, -0.5] },
  night: { sun: '#8aa2d6', si: 0.4, hemi: 0.35, hs: '#4a5d85', hg: '#1c2218', fog: '#1d2638', fn: 30, ff: 500, sky: ['#070b1a', '#16213d', '#2b3a5c'], sunK: 0, exp: 0.9, sat: 0.9, con: 1.08, mul: [0.9, 0.95, 1.1], env: 0.2, dir: [-0.3, 0.8, -0.5] },
};
export function setLook(name, k = 1, from = 'day') {   // k blends from -> name (0..1) for time-of-day shifts
  const a = LOOKS[from], b = LOOKS[name], c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), k), n = (x, y) => lerp(x, y, k);
  sun.color.copy(c(a.sun, b.sun)); sun.intensity = n(a.si, b.si); hemi.intensity = n(a.hemi, b.hemi); hemi.color.copy(c(a.hs, b.hs)); hemi.groundColor.copy(c(a.hg, b.hg));
  E.scene.fog.color.copy(c(a.fog, b.fog)); E.scene.fog.near = n(a.fn, b.fn); E.scene.fog.far = n(a.ff, b.ff);
  skyU.top.value.copy(c(a.sky[0], b.sky[0])); skyU.mid.value.copy(c(a.sky[1], b.sky[1])); skyU.hor.value.copy(c(a.sky[2], b.sky[2])); skyU.sunK.value = n(a.sunK, b.sunK);
  E.renderer.toneMappingExposure = n(a.exp, b.exp); const G = E.grade.uniforms; G.uSat.value = n(a.sat, b.sat); G.uCon.value = n(a.con, b.con); G.uMul.value.set(n(a.mul[0], b.mul[0]), n(a.mul[1], b.mul[1]), n(a.mul[2], b.mul[2]));
  E.scene.environmentIntensity = n(a.env, b.env);
  SUNDIR.set(n(a.dir[0], b.dir[0]), n(a.dir[1], b.dir[1]), n(a.dir[2], b.dir[2])).normalize(); skyU.sunDir.value.copy(SUNDIR);
  roadMat.roughness = n(0.95, name === 'storm' ? 0.3 : 0.95); const cc = (nm) => (nm === 'storm' || nm === 'night' ? '#5d6675' : '#ffffff'); clouds.forEach((m) => m.material.color.copy(c(cc(from), cc(name))));
}

// ---------------------------------------------------------------- clouds: flat-bottomed puffs far away
const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#d6e6f6', emissiveIntensity: 0.7, fog: false });
export const clouds = [];
export function addClouds(n = 16, seed = 3, dist = 900) {
  const r = rng(seed); const geo = new THREE.IcosahedronGeometry(1, 3);
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group(), a = r() * Math.PI * 2, d = dist * (0.6 + r() * 0.5), cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = 220 + r() * 200, s = 45 + r() * 55;
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(geo, cloudMat.clone()); m.position.set((r() - 0.5) * s * 2.2, r() * s * 0.4, (r() - 0.5) * s * 0.8); m.scale.set(s * (0.5 + r() * 0.5), s * (0.32 + r() * 0.25), s * (0.5 + r() * 0.4)); g.add(m); clouds.push(m); }
    g.position.set(cx, cy, cz); E.scene.add(g);
  }
}

// ---------------------------------------------------------------- ground: patchwork crop fields
const fieldTex = canvasTex(2048, 2048, (g, W) => {
  const r = rng(11), cols = [['#d9c46e', '#c4ad57'], ['#8fc04a', '#79a83b'], ['#a8cf5a', '#93b94a'], ['#b98d5c', '#a27a4c'], ['#e3cf7d', '#cdb766'], ['#6fae3c', '#5e9a31']];
  const cells = 6, cw = W / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    const [a, b] = cols[Math.floor(r() * cols.length)]; g.fillStyle = a; g.fillRect(i * cw, j * cw, cw, cw);
    g.strokeStyle = b; g.lineWidth = 6; const vert = r() < 0.5;
    for (let k = 6; k < cw; k += 16) { g.beginPath(); if (vert) { g.moveTo(i * cw + k, j * cw); g.lineTo(i * cw + k, j * cw + cw); } else { g.moveTo(i * cw, j * cw + k); g.lineTo(i * cw + cw, j * cw + k); } g.stroke(); }
    g.fillStyle = 'rgba(70,90,40,0.5)'; g.fillRect(i * cw, j * cw, cw, 5); g.fillRect(i * cw, j * cw, 5, cw);
  }
}, [8, 8]);
export function addGround() {
  const gnd = mk(new THREE.PlaneGeometry(6000, 6000), std({ map: fieldTex, roughness: 0.95 }), null, false, true);
  gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.02; fieldTex.repeat.set(30, 30); return gnd;
}

// ---------------------------------------------------------------- road along z (x = 0), verges, gravel, lines
const roadTex = canvasTex(512, 1024, (g, W, H) => {
  const r = rng(5); g.fillStyle = '#4b4e53'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { const v = 60 + r() * 40; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * W, r() * H, 2, 2); }
  g.fillStyle = '#f2f2ee'; g.fillRect(18, 0, 12, H); g.fillRect(W - 30, 0, 12, H);
  g.fillStyle = '#f2c230'; g.fillRect(W / 2 - 13, 0, 9, H); g.fillRect(W / 2 + 4, 0, 9, H);
  g.strokeStyle = 'rgba(20,20,22,0.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += 20 + r() * 40; g.lineTo(x, y); } g.stroke(); }
}, [1, 1]);
export const roadMat = std({ map: roadTex, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.25 });
const vergeTex = canvasTex(256, 256, (g, W) => { const r = rng(6); g.fillStyle = '#5fa52c'; g.fillRect(0, 0, W, W); for (let i = 0; i < 4000; i++) { const c = r(); g.fillStyle = c < 0.5 ? '#6fb636' : c < 0.8 ? '#4f9325' : '#86c84a'; g.fillRect(r() * W, r() * W, 2, 3); } });
const gravelTex = canvasTex(128, 128, (g, W) => { const r = rng(7); g.fillStyle = '#8d8478'; g.fillRect(0, 0, W, W); for (let i = 0; i < 2500; i++) { const v = 100 + r() * 90; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(r() * W, r() * W, 2, 2); } });
export function addRoad({ len = 3000, z0 = 200, width = 7.4, verge = 7 } = {}) {
  const zc = z0 - len / 2;
  roadTex.repeat.set(1, len / 12); const road = mk(new THREE.PlaneGeometry(width, len), roadMat, null, false, true); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, zc);
  gravelTex.repeat.set(1, len / 2);
  for (const s of [-1, 1]) {
    const gr = mk(new THREE.PlaneGeometry(0.9, len), std({ map: gravelTex, roughness: 1 }), null, false, true); gr.rotation.x = -Math.PI / 2; gr.position.set(s * (width / 2 + 0.45), 0.015, zc);
    const vt = vergeTex.clone(); vt.repeat.set(verge / 3, len / 3); vt.needsUpdate = true;
    const v = mk(new THREE.PlaneGeometry(verge, len), std({ map: vt, roughness: 0.9 }), null, false, true); v.rotation.x = -Math.PI / 2; v.position.set(s * (width / 2 + 0.9 + verge / 2), 0.01, zc);
  }
  return { width, edge: width / 2 + 0.9 + verge };
}

// ---------------------------------------------------------------- grass: instanced blades with wind (place patches near the camera)
const bladeGeo = (() => { const g = new THREE.BufferGeometry(); const p = [-0.02, 0, 0, 0.02, 0, 0, -0.012, 0.5, 0.004, 0.012, 0.5, 0.004, 0, 1, 0.02];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.computeVertexNormals(); return g; })();
export function addGrass({ x0, x1, z0, z1, n = 20000, h = 0.32, seed = 1, tall = 1 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.time = T.time;
    sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float k = position.y * position.y;
      transformed.x += sin(time * 1.7 + ip.x * 0.6 + ip.z * 0.35) * 0.18 * k; transformed.z += cos(time * 1.3 + ip.z * 0.5) * 0.08 * k;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(0.55, 1.15, vUv2y);').replace('void main() {', 'varying float vUv2y;\nvoid main() {');
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying float vUv2y;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vUv2y = position.y;');
  };
  const im = new THREE.InstancedMesh(bladeGeo, mat, n); im.receiveShadow = true; im.castShadow = false;
  const r = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), pal = ['#5fae2a', '#6fbe33', '#86cf45', '#4f9a22', '#9bd655'];
  for (let i = 0; i < n; i++) {
    const hh = h * (0.55 + r() * 0.9) * tall; q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * Math.PI, (r() - 0.5) * 0.5));
    m.compose(V(lerp(x0, x1, r()), 0, lerp(z0, z1, r())), q, V(1 + r(), hh, 1)); im.setMatrixAt(i, m); im.setColorAt(i, c.set(pal[Math.floor(r() * pal.length)]));
  }
  E.scene.add(im); return im;
}
// little yellow flowers dotted in grass
export function addFlowers({ x0, x1, z0, z1, n = 300, seed = 2 } = {}) {
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe14a' }), n); const r = rng(seed), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m.makeTranslation(lerp(x0, x1, r()), 0.15 + r() * 0.2, lerp(z0, z1, r())); im.setMatrixAt(i, m); } E.scene.add(im); return im;
}

// ---------------------------------------------------------------- fence: posts + 3 wires
const postMat = std({ color: '#3b2f26', roughness: 0.8 }), wireMat = new THREE.MeshBasicMaterial({ color: '#2b2b2b' });
export function addFence(x, z0, z1, step = 3.2) {
  const n = Math.floor(Math.abs(z1 - z0) / step), dir = Math.sign(z1 - z0);
  const pim = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 1.25, 0.09), postMat, n + 1); pim.castShadow = true; const m = new THREE.Matrix4();
  for (let i = 0; i <= n; i++) { m.makeTranslation(x, 0.62, z0 + dir * i * step); pim.setMatrixAt(i, m); } E.scene.add(pim);
  for (const y of [0.55, 0.85, 1.12]) { const w = mk(new THREE.CylinderGeometry(0.008, 0.008, Math.abs(z1 - z0), 4), wireMat, null, false, false); w.rotation.x = Math.PI / 2; w.position.set(x, y, (z0 + z1) / 2); }
}

// ---------------------------------------------------------------- trees
const barkTex = canvasTex(256, 512, (g, W, H) => { const r = rng(9); g.fillStyle = '#6e5440'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { g.strokeStyle = r() < 0.5 ? '#4f3b2c' : '#8a6c52'; g.lineWidth = 2 + r() * 5; const x = r() * W; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 30, H * 0.3, x + (r() - 0.5) * 30, H * 0.6, x + (r() - 0.5) * 20, H); g.stroke(); } }, [2, 2]);
const leafTex = canvasTex(512, 512, (g, W) => { const r = rng(10);
  for (let i = 0; i < 1400; i++) { const x = r() * W, y = r() * W, s = 9 + r() * 14, a = r() * 6.3, c = r();
    g.fillStyle = c < 0.35 ? '#4f9a2e' : c < 0.7 ? '#6db83a' : c < 0.9 ? '#8ccf4c' : '#a9de62';
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, 7); g.fill(); g.restore(); } }, [2, 2]);
export function tree({ x = 0, z = 0, h = 6, spread = 4.2, seed = 4, scale = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); E.scene.add(g); const r = rng(seed);
  const bark = std({ map: barkTex, roughness: 0.9 });
  const trunk = mk(new THREE.CylinderGeometry(0.32, 0.55, h * 0.62, 14), bark, g); trunk.position.y = h * 0.31;
  const flare = mk(new THREE.CylinderGeometry(0.55, 0.85, 0.5, 14), bark, g); flare.position.y = 0.25;
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.75, color: '#ffffff' });
  const coreMat = std({ color: '#3f7f26', roughness: 0.9 });
  const tips = [];
  for (let i = 0; i < 7; i++) {   // branches out from the top of the trunk
    const a = (i / 7) * Math.PI * 2 + r() * 0.5, len = spread * (0.55 + r() * 0.45), up = 0.35 + r() * 0.5;
    const b = mk(new THREE.CylinderGeometry(0.07, 0.17, len, 8), bark, g); const y0 = h * (0.5 + r() * 0.15);
    const d = V(Math.cos(a), up, Math.sin(a)).normalize(); b.position.set(d.x * len / 2, y0 + d.y * len / 2, d.z * len / 2); b.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    tips.push(V(d.x * len, y0 + d.y * len, d.z * len));
  }
  tips.push(V(0, h * 0.95, 0));
  const blob = new THREE.IcosahedronGeometry(1, 3);
  for (const p of tips) for (let k = 0; k < 4; k++) {
    const s = spread * (0.28 + r() * 0.22), q = p.clone().add(V((r() - 0.5) * 1.6, (r() - 0.3) * 1.2, (r() - 0.5) * 1.6));
    const core = mk(blob, coreMat, g); core.position.copy(q); core.scale.set(s * 0.82, s * 0.65, s * 0.82);
    const lv = mk(blob, leafMat, g); lv.position.copy(q); lv.scale.set(s, s * 0.8, s); lv.rotation.set(r() * 3, r() * 3, r() * 3);
  }
  g.userData.trunkTop = h * 0.62; return g;
}
export function bush(x, z, s = 1, seed = 1) { const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); E.scene.add(g);
  const m = std({ color: '#4f9a2e', roughness: 0.85 }); for (let i = 0; i < 4; i++) { const b = mk(new THREE.IcosahedronGeometry(s * (0.5 + r() * 0.4), 2), m, g); b.position.set((r() - 0.5) * s, s * 0.35, (r() - 0.5) * s); b.scale.y = 0.75; } return g; }

// ---------------------------------------------------------------- signs with in-world text
export function signTex(w, h, draw) { return canvasTex(w, h, draw); }
export function textPanel(lines, { w = 2, h = 1.2, bg = '#ffffff', fg = '#c8202a', border = '#c8202a', font = 'Arial Black', px = 180, radius = 30, ink = true } = {}) {
  const cw = 1024, ch = Math.round(1024 * h / w);
  const tex = canvasTex(cw, ch, (g) => {
    g.fillStyle = border; g.beginPath(); g.roundRect(0, 0, cw, ch, radius); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect(18, 18, cw - 36, ch - 36, radius * 0.7); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = Array.isArray(lines) ? lines : [lines];
    L.forEach((l, i) => { const size = typeof l === 'object' ? l.px : px, text = typeof l === 'object' ? l.t : l; g.font = `900 ${size}px ${font}`; g.fillStyle = typeof l === 'object' && l.c ? l.c : fg;
      g.fillText(text, cw / 2, ch / 2 + (i - (L.length - 1) / 2) * size * 1.08, cw - 60); });
  });
  const m = mk(new RoundedBoxGeometry(w, h, 0.06, 2, 0.04), [std({ color: '#cfd3d6', metalness: 0.6, roughness: 0.4 }), std({ color: '#cfd3d6', metalness: 0.6, roughness: 0.4 }), std({ color: '#cfd3d6' }), std({ color: '#cfd3d6' }), std({ map: tex, roughness: 0.5 }), std({ color: '#a7adb2', metalness: 0.5, roughness: 0.5 })]);
  m.userData.tex = tex; return m;
}
export function postSign(x, z, panel, { h = 2.2, ry = 0, posts = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; E.scene.add(g); const pm = std({ color: '#9aa0a6', metalness: 0.7, roughness: 0.35 });
  const pw = panel.geometry.parameters.width; for (let i = 0; i < posts; i++) { const px = posts === 1 ? 0 : lerp(-pw * 0.35, pw * 0.35, i / (posts - 1)); const p = mk(new THREE.CylinderGeometry(0.045, 0.045, h, 8), pm, g); p.position.set(px, h / 2, -0.05); }
  g.add(panel); panel.position.set(0, h + panel.geometry.parameters.height / 2 - 0.15, 0); return g;
}
// big marquee: panel with blinking bulbs around it (emissive spheres; bloom makes them glow)
export function marquee(lines, { w = 2.2, h = 2.6, col = '#d8262b', seed = 1 } = {}) {
  const g = new THREE.Group(); const p = textPanel(lines, { w, h, bg: '#fff4d8', fg: col, border: col, px: 210 }); g.add(p);
  const bulbOn = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2b0').multiplyScalar(3.2), toneMapped: false }), bulbOff = new THREE.MeshBasicMaterial({ color: '#8a7a50' });
  const bulbs = []; const per = 2 * (w + h), n = Math.round(per / 0.22);
  for (let i = 0; i < n; i++) { let d = (i / n) * per, x, y; if (d < w) { x = -w / 2 + d; y = h / 2; } else if ((d -= w) < h) { x = w / 2; y = h / 2 - d; } else if ((d -= h) < w) { x = w / 2 - d; y = -h / 2; } else { d -= w; x = -w / 2; y = -h / 2 + d; }
    const b = mk(new THREE.SphereGeometry(0.055, 10, 8), bulbOn, g, false, false); b.position.set(x * 0.94, y * 0.94, 0.06); bulbs.push(b); }
  g.userData.blink = (t, on = 1) => bulbs.forEach((b, i) => { b.material = on && ((i + Math.floor(t * 6)) % 3 !== 0) ? bulbOn : bulbOff; });
  return g;
}

// ---------------------------------------------------------------- cars
const glass = std({ color: '#1a2633', metalness: 0.6, roughness: 0.08, envMapIntensity: 1.6 });
const rubber = std({ color: '#1d1d1f', roughness: 0.8 }), rim = std({ color: '#c9ced3', metalness: 0.9, roughness: 0.25 });
const lightW = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6dc').multiplyScalar(3.2), toneMapped: false }), lightR = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a1a').multiplyScalar(2.6), toneMapped: false });
export function car({ kind = 'sedan', color = '#3d7be0', color2, text } = {}) {
  const g = new THREE.Group(); E.scene.add(g); const body = new THREE.Group(); g.add(body);
  const paint = std({ color, metalness: 0.35, roughness: 0.28, envMapIntensity: 1.2 });
  const L = kind === 'suv' || kind === 'police' ? 4.6 : kind === 'tow' ? 6.2 : 4.3, Wd = 1.9, ride = kind === 'suv' || kind === 'police' || kind === 'tow' ? 0.62 : 0.5;
  const lower = mk(new RoundedBoxGeometry(Wd, 0.7, L, 4, 0.16), paint, body); lower.position.y = ride + 0.3;
  if (kind === 'police') { const p2 = std({ color: color2 || '#1f7a3e', metalness: 0.35, roughness: 0.3 }); const st = mk(new RoundedBoxGeometry(Wd + 0.01, 0.3, L - 0.3, 3, 0.1), p2, body); st.position.y = ride + 0.12; }
  let cabL = kind === 'tow' ? 1.9 : L * (kind === 'sedan' ? 0.5 : 0.62), cabZ = kind === 'tow' ? L / 2 - 1.3 : -0.15, cabH = kind === 'sedan' ? 0.55 : 0.72;
  const cab = mk(new RoundedBoxGeometry(Wd - 0.12, cabH, cabL, 4, 0.16), paint, body); cab.position.set(0, ride + 0.65 + cabH / 2, cabZ);
  const win = mk(new RoundedBoxGeometry(Wd - 0.08, cabH * 0.6, cabL + 0.05, 3, 0.1), glass, body); win.position.set(0, ride + 0.66 + cabH * 0.46, cabZ);
  if (kind === 'tow') { const bed = mk(new THREE.BoxGeometry(Wd, 0.25, 3.4), std({ color: color2 || '#eceff1', metalness: 0.3, roughness: 0.4 }), body); bed.position.set(0, ride + 0.85, -1.2);
    const boom = mk(new THREE.BoxGeometry(0.16, 0.16, 2.2), std({ color: '#2b2b2b', metalness: 0.5, roughness: 0.4 }), body); boom.position.set(0, ride + 1.55, -1.7); boom.rotation.x = 0.35;
    if (text) { const p = textPanel(text, { w: 1.9, h: 0.75, bg: '#f3e3b8', fg: '#c62b22', border: '#3a2a1a', px: 150 }); body.add(p); p.position.set(0, ride + 1.85 + cabH, cabZ - 0.2); } }
  if (kind === 'police') { const bar = new THREE.Group(); bar.position.set(0, ride + 0.66 + cabH + 0.08, cabZ); body.add(bar);
    mk(new THREE.BoxGeometry(1.3, 0.12, 0.3), std({ color: '#222' }), bar);
    const red = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2020').multiplyScalar(2), toneMapped: false }), blue = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2a6bff').multiplyScalar(2), toneMapped: false });
    g.userData.lb = [-1, 1].map((s) => { const m = mk(new THREE.BoxGeometry(0.55, 0.13, 0.28), s < 0 ? red : blue, bar, false, false); m.position.x = s * 0.33; return m; });
    for (const s of [-1, 1]) { const d = textPanel([{ t: '★', px: 380, c: '#c99b2b' }], { w: 0.55, h: 0.55, bg: 'rgba(0,0,0,0)', border: 'rgba(0,0,0,0)', fg: '#c99b2b' }); d.geometry = new THREE.PlaneGeometry(0.55, 0.55); d.material = new THREE.MeshBasicMaterial({ map: d.userData.tex, transparent: true }); body.add(d); d.position.set(s * (Wd / 2 + 0.012), ride + 0.38, 0.25); d.rotation.y = s * Math.PI / 2; } }
  for (const s of [-1, 1]) { const hl = mk(new THREE.BoxGeometry(0.42, 0.16, 0.05), lightW, body, false, false); hl.position.set(s * 0.6, ride + 0.42, L / 2 + 0.01);
    const tl = mk(new THREE.BoxGeometry(0.42, 0.14, 0.05), lightR, body, false, false); tl.position.set(s * 0.62, ride + 0.48, -L / 2 - 0.01); }
  const grille = mk(new THREE.BoxGeometry(0.9, 0.18, 0.04), std({ color: '#222', metalness: 0.4, roughness: 0.5 }), body, false); grille.position.set(0, ride + 0.36, L / 2 + 0.005);
  const wheels = []; const wz = L / 2 - (kind === 'tow' ? 1.0 : 0.85);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const wg = new THREE.Group(); wg.position.set(sx * (Wd / 2 - 0.12), 0.38, sz * wz); g.add(wg);
    const tire = mk(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 24), rubber, wg); tire.rotation.z = Math.PI / 2; const rm = mk(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12), rim, wg); rm.rotation.z = Math.PI / 2;
    wheels.push(wg); }
  g.userData = { ...g.userData, body, wheels, L, kind };
  // drive helpers: place on the road, spin wheels by distance, flash the light bar
  g.place = (x, z, yaw = 0, dist = z) => { g.position.set(x, 0, z); g.rotation.set(0, yaw, 0); for (const w of wheels) w.rotation.x = dist / 0.38; g.visible = true; return g; };
  g.lights = (t) => { if (g.userData.lb) g.userData.lb.forEach((m, i) => (m.visible = Math.floor(t * 6 + i) % 2 === 0)); };
  return g;
}
// a scripted crash: car moving along +dir hits at tHit; returns pose offsets (forward distance, pitch, roll, lift, yaw)
export function crashCurve(lt, tHit, { speed = 14, flip = 0.6, spin = 0.3, back = 1.2 } = {}) {
  if (lt < tHit) return { d: (lt - tHit) * speed, pitch: 0, roll: 0, lift: 0, yaw: 0, hit: false };
  const k = lt - tHit, e = 1 - Math.exp(-k * 7);
  return { d: -back * Math.sin(Math.min(k * 4, Math.PI / 2)) * 0.6, pitch: -flip * Math.sin(Math.min(k * 5, Math.PI)) * Math.exp(-k * 1.5), roll: spin * e * 0.3, lift: Math.max(0, Math.sin(k * 6) * 0.4 * Math.exp(-k * 3)), yaw: spin * e, hit: true };
}

// ---------------------------------------------------------------- buildings
export function barn(x, z, ry = 0, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); E.scene.add(g);
  const red = std({ color: '#b8332b', roughness: 0.7 }), white = std({ color: '#f4efe6', roughness: 0.6 }), roof = std({ color: '#5a5f66', roughness: 0.5, metalness: 0.4 });
  mk(new THREE.BoxGeometry(8, 5, 10), red, g).position.y = 2.5;
  const sh = new THREE.Shape(); sh.moveTo(-4.3, 0); sh.lineTo(0, 3.2); sh.lineTo(4.3, 0); sh.lineTo(-4.3, 0);
  const rf = mk(new THREE.ExtrudeGeometry(sh, { depth: 10.6, bevelEnabled: false }), roof, g); rf.position.set(0, 5, -5.3);
  const door = mk(new THREE.BoxGeometry(3.2, 3.6, 0.1), red, g); door.position.set(0, 1.8, 5.02);
  for (const [a, b] of [[0, 1], [1, 0]]) { const x1 = mk(new THREE.BoxGeometry(0.16, 4.6, 0.04), white, g); x1.position.set(0, 1.8, 5.09); x1.rotation.z = (a ? 1 : -1) * 0.72; }
  const fr = mk(new THREE.BoxGeometry(3.4, 3.8, 0.06), white, g); fr.position.set(0, 1.8, 5.0); fr.scale.set(1, 1, 1);
  return g;
}
export function shopFront(x, z, ry, { w = 8, h = 6, col = '#a5553a', text, seed = 1 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; E.scene.add(g); const r = rng(seed);
  const brick = canvasTex(256, 256, (c, W) => { c.fillStyle = '#6b3a2a'; c.fillRect(0, 0, W, W); for (let y = 0; y < W; y += 16) for (let x2 = (y / 16) % 2 * -16; x2 < W; x2 += 32) { const v = r(); c.fillStyle = `rgb(${150 + v * 40},${70 + v * 20},${50 + v * 15})`; c.fillRect(x2 + 1, y + 1, 30, 14); } }, [w / 2, h / 2]);
  mk(new THREE.BoxGeometry(w, h, 6), std({ map: brick, color: col, roughness: 0.8 }), g).position.set(0, h / 2, -3);
  for (let i = 0; i < 3; i++) { const wn = mk(new THREE.BoxGeometry(1.4, 1.6, 0.1), glass, g); wn.position.set(-w / 3 + i * w / 3, h * 0.68, 0.02); }
  mk(new THREE.BoxGeometry(w * 0.8, 2.4, 0.1), glass, g).position.set(0, 1.4, 0.02);
  if (text) { const p = textPanel(text, { w: w * 0.6, h: 0.9, bg: '#1f5a33', fg: '#f3d36b', border: '#14361f', px: 160 }); g.add(p); p.position.set(0, h * 0.42, 0.12); }
  return g;
}

// ---------------------------------------------------------------- rain (streaks in a box that follows the camera)
const RN = 5000; const rainGeo = new THREE.BufferGeometry(); const rp = new Float32Array(RN * 6); const rr = rng(77); const rbase = [];
for (let i = 0; i < RN; i++) rbase.push([rr() * 40 - 20, rr() * 24, rr() * 40 - 20, 0.9 + rr() * 0.6]);
rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
export const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#c9d6e6', transparent: true, opacity: 0.55, fog: false }));
rain.frustumCulled = false; rain.visible = false; E.scene.add(rain);
export function setRain(on, t = 0, speed = 22) {
  rain.visible = on; if (!on) return; const c = E.cam.position;
  for (let i = 0; i < RN; i++) { const [x, y0, z, len] = rbase[i]; const y = ((y0 - t * speed) % 24 + 24) % 24 - 6;
    rp.set([c.x + x, c.y + y, c.z + z, c.x + x + 0.05, c.y + y + len, c.z + z], i * 6); }
  rainGeo.attributes.position.needsUpdate = true;
}
E.perFrame.push({ reset: () => (rain.visible = false) });
