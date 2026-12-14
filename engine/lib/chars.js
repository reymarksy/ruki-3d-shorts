// chars.js: the cast. Flat white outlined head (2D look from any angle) with a drawn face decal, a 3D toon pear torso,
// thin dark stick limbs on a simple joint hierarchy, white round hands, small dark shoes, 3D outlined hats.
//   const c = E.char({ body: '#2bb3a3', hat: 'trucker' }); c.at(x, z, yaw); c.pose({...}); c.face('smug');
// Local frame: feet at origin, forward = +z, character's left = +x.
import * as THREE from 'three';
import { E, V, clamp, lerp, canvasTex } from './core.js';

export const INK = '#2a1a14';
const INKC = new THREE.Color(INK);

// screen-space inverted-hull outline (px measured on a 1920-tall frame)
export function outlineMat(px = 7, color = INKC) {
  return new THREE.ShaderMaterial({
    uniforms: { px: { value: px }, res: E.resU, col: { value: new THREE.Color(color) } }, side: THREE.BackSide,
    vertexShader: `uniform float px; uniform vec2 res; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec4 p = projectionMatrix * mv;
      vec3 n = normalize(normalMatrix * normal); vec4 cn = projectionMatrix * vec4(n, 0.0); vec2 d = cn.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0);
      p.xy += d * (px * res.y / 1920.0) / res * 2.0 * p.w; gl_Position = p; }`,
    fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }',
  });
}
export function addOutline(mesh, px = 7, color) { const o = new THREE.Mesh(mesh.geometry, outlineMat(px, color)); o.renderOrder = -1; o.castShadow = false; mesh.add(o); return o; }

const ramp = (() => { const t = new THREE.DataTexture(new Uint8Array([120, 200, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, map: o.map || null, side: o.side || THREE.FrontSide });
const flatInk = new THREE.MeshBasicMaterial({ color: 0x2a1d18 });
const mk = (geo, mat, parent, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = false; if (parent) parent.add(m); return m; };

// ---------------------------------------------------------------- faces (canvas, 512x512, face centre ~ (256, 250))
const WH = '#fbfaf6';
const F = {
  eyes(g, kind, o = {}) {
    const ex = 72, ey = 240 + (o.ly || 0), lx = o.lx || 0;
    for (const s of [-1, 1]) {
      const x = 256 + s * ex + lx;
      g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round';
      if (kind === 'dot') { g.beginPath(); g.ellipse(x, ey, 22, 28 * (o.blink ?? 1), 0, 0, 7); g.fill(); }
      if (kind === 'lid') { g.save(); g.beginPath(); g.rect(x - 40, ey - 8, 80, 60); g.clip(); g.beginPath(); g.ellipse(x, ey + 4, 23, 28, 0, 0, 7); g.fill(); g.restore(); g.lineWidth = 11; g.beginPath(); g.moveTo(x - 32, ey - 8); g.lineTo(x + 32, ey - 8); g.stroke(); }
      if (kind === 'ring') { g.fillStyle = WH; g.lineWidth = 10; g.beginPath(); g.ellipse(x, ey - 6, 46, 54, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + lx * 0.5, ey - 2, 16, 0, 7); g.fill(); }
      if (kind === 'happy') { g.lineWidth = 14; g.beginPath(); g.arc(x, ey + 14, 24, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
      if (kind === 'closed') { g.lineWidth = 12; g.beginPath(); g.moveTo(x - 24, ey); g.quadraticCurveTo(x, ey + 16, x + 24, ey); g.stroke(); }
      if (kind === 'rage') { g.fillStyle = '#ff2a1a'; g.lineWidth = 10; g.beginPath(); g.ellipse(x, ey, 30, 26, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(x, ey, 10, 0, 7); g.fill(); }
      if (kind === 'hypno') { g.fillStyle = WH; g.lineWidth = 10; g.beginPath(); g.ellipse(x, ey - 4, 44, 46, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#e8261b'; g.lineWidth = 7; g.beginPath();
        for (let a = 0; a < 18; a += 0.2) { const r = 2 + a * 2.2, an = a + (o.spin || 0); g.lineTo(x + Math.cos(an) * r, ey - 4 + Math.sin(an) * r); } g.stroke(); }
    }
  },
  brows(g, tilt = 0, up = 0, o = {}) {
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = o.w || 20;
    for (const s of [-1, 1]) { const x = 256 + s * 72 + (o.lx || 0), y = 172 - up - (s > 0 ? o.r || 0 : o.l || 0);
      g.beginPath(); g.moveTo(x - s * 38, y + tilt * 24); g.lineTo(x + s * 38, y - tilt * 24); g.stroke(); }
  },
  mouth(g, kind, o = {}) {
    const x = 256 + (o.lx || 0), y = 336; g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; g.lineWidth = 11;
    if (kind === 'flat') { g.beginPath(); g.moveTo(x - 18, y); g.lineTo(x + 18, y); g.stroke(); }
    if (kind === 'frown') { g.beginPath(); g.moveTo(x - 20, y + 8); g.quadraticCurveTo(x, y - 8, x + 20, y + 8); g.stroke(); }
    if (kind === 'smile') { g.beginPath(); g.moveTo(x - 28, y - 4); g.quadraticCurveTo(x, y + 22, x + 28, y - 4); g.stroke(); }
    if (kind === 'smirk') { g.beginPath(); g.moveTo(x - 26, y + 4); g.quadraticCurveTo(x + 4, y + 14, x + 30, y - 10); g.stroke(); }
    if (kind === 'o') { const k = o.k || 1; g.beginPath(); g.ellipse(x, y + 6, 14 * k, 19 * k, 0, 0, 7); g.fill(); }
    if (kind === 'open' || kind === 'shout') { const w = kind === 'shout' ? 40 : 30, h = kind === 'shout' ? 46 : 34; g.fillStyle = '#5a1512'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(x - w, y - 8); g.quadraticCurveTo(x, y - 16, x + w, y - 8); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - 8); g.fill(); g.stroke();
      g.save(); g.clip(); g.fillStyle = '#e8443a'; g.beginPath(); g.ellipse(x, y + h, w * 0.6, h * 0.42, 0, 0, 7); g.fill(); g.restore();
      if (kind === 'shout') { g.fillStyle = '#fff'; g.fillRect(x - w * 0.7, y - 10, w * 1.4, 10); } }
    if (kind === 'grit') { g.fillStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.roundRect(x - 38, y - 14, 76, 32, 10); g.fill(); g.stroke(); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 19, y - 14); g.lineTo(x + i * 19, y + 18); g.stroke(); } g.beginPath(); g.moveTo(x - 38, y + 2); g.lineTo(x + 38, y + 2); g.stroke(); }
  },
  mustache(g) { g.fillStyle = INK; g.beginPath(); g.moveTo(256, 300); g.bezierCurveTo(220, 280, 186, 292, 180, 326); g.bezierCurveTo(206, 312, 232, 322, 256, 314); g.bezierCurveTo(280, 322, 306, 312, 332, 326); g.bezierCurveTo(326, 292, 292, 280, 256, 300); g.fill(); },
  sweat(g, k = 0) { for (let i = 0; i < 2; i++) { const x = 420 - i * 340, y = 150 + ((k + i * 0.5) % 1) * 120; g.globalAlpha = 1 - ((k + i * 0.5) % 1); g.fillStyle = '#8fd8ff'; g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 18, y, x, y + 12); g.quadraticCurveTo(x - 18, y, x, y - 30); g.fill(); g.stroke(); } g.globalAlpha = 1; },
};
// expression presets (deadpan, smug, shock, angry, rage, happy, relaxed, scared, hypno, talk)
export const FACES = {
  deadpan: (g, o) => { F.eyes(g, 'dot', o); F.brows(g, 0, 0, o); F.mouth(g, 'flat', o); },
  smug: (g, o) => { F.eyes(g, 'lid', o); F.brows(g, 0.25, 0, { ...o, r: 14 }); F.mouth(g, 'smirk', o); },
  shock: (g, o) => { F.eyes(g, 'ring', o); F.brows(g, -0.35, 26, o); F.mouth(g, 'o', { ...o, k: 1.2 }); },
  angry: (g, o) => { F.eyes(g, 'dot', o); F.brows(g, 0.8, -6, { ...o, w: 24 }); F.mouth(g, 'grit', o); },
  rage: (g, o) => { F.eyes(g, 'rage', o); F.brows(g, 0.95, -4, { ...o, w: 26 }); F.mouth(g, 'shout', o); },
  happy: (g, o) => { F.eyes(g, 'happy', o); F.brows(g, -0.2, 14, o); F.mouth(g, 'open', o); },
  relaxed: (g, o) => { F.eyes(g, 'closed', o); F.brows(g, -0.1, 6, o); F.mouth(g, 'smile', o); },
  scared: (g, o) => { F.eyes(g, 'ring', o); F.brows(g, -0.6, 24, o); F.mouth(g, 'frown', o); F.sweat(g, o.sweat || 0); },
  hypno: (g, o) => { F.eyes(g, 'hypno', o); F.brows(g, 0.3, 0, o); F.mouth(g, 'flat', o); },
  talk: (g, o) => { F.eyes(g, 'dot', o); F.brows(g, 0.1, 4, o); F.mouth(g, o.open ? 'open' : 'smile', o); },
  focus: (g, o) => { F.eyes(g, 'ring', o); F.brows(g, 0.45, 0, o); F.mouth(g, 'flat', o); },
};

// ---------------------------------------------------------------- outfits drawn on the torso texture (u: 0 = back, 0.5 = front)
function torsoTex(o) {
  return canvasTex(512, 256, (g, W, H) => {
    g.fillStyle = o.body; g.fillRect(0, 0, W, H);
    const fx = W / 2;
    if (o.outfit === 'hiviz') { g.fillStyle = '#c8f03a'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9edf0'; g.fillRect(0, H * 0.52, W, 16); g.fillRect(0, H * 0.72, W, 16); g.fillStyle = o.body; g.fillRect(fx - 26, 0, 52, H * 0.4); }
    if (o.outfit === 'sheriff') { g.fillStyle = '#5a4a2c'; g.fillRect(fx - 3, 0, 6, H); for (const s of [-1, 1]) { g.fillStyle = 'rgba(70,55,30,0.55)'; g.fillRect(fx + s * 58 - 30, H * 0.25, 60, 46); g.fillRect(fx + s * 58 - 32, H * 0.25, 64, 10); }
      g.fillStyle = '#e6b730'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; g.lineTo(fx - 58 + Math.cos(a) * r, H * 0.2 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#3a2c18'; for (let y = 50; y < H; y += 46) { g.beginPath(); g.arc(fx, y, 4, 0, 7); g.fill(); } }
    if (o.outfit === 'overalls') { g.fillStyle = o.body2 || '#3f6fb5'; g.fillRect(0, H * 0.48, W, H); g.fillRect(fx - 70, H * 0.12, 140, H); g.fillStyle = '#e8c23a'; for (const s of [-1, 1]) { g.beginPath(); g.arc(fx + s * 52, H * 0.2, 9, 0, 7); g.fill(); } }
    if (o.outfit === 'tie') { g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(fx - 40, 0); g.lineTo(fx, 70); g.lineTo(fx + 40, 0); g.fill(); g.fillStyle = o.body2 || '#c8302b'; g.beginPath(); g.moveTo(fx - 10, 20); g.lineTo(fx + 10, 20); g.lineTo(fx + 16, 150); g.lineTo(fx, 175); g.lineTo(fx - 16, 150); g.fill(); }
    if (o.outfit === 'stripes') { g.fillStyle = o.body2 || '#fff'; for (let y = 10; y < H; y += 40) g.fillRect(0, y, W, 16); }
    // soft vertical shade so the toon ramp reads rounder
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
}

// ---------------------------------------------------------------- hats (built on the head, radius r)
function hat(o, r, head) {
  const col = o.hatCol, OL = 6;
  const add = (geo, color, y = 0, ol = true, mat) => { const m = mk(geo, mat || toon(color), head); m.position.y = y; if (ol) addOutline(m, OL); return m; };
  if (o.hat === 'trucker') {
    const crown = add(new THREE.SphereGeometry(r * 1.06, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), col || '#d9312b', r * 0.12);
    const front = add(new THREE.SphereGeometry(r * 1.075, 32, 12, Math.PI * 0.5 - 0.75, 1.5, Math.PI * 0.1, Math.PI * 0.25), o.hatCol2 || '#f7f4ee', r * 0.12, false);
    const brim = add(new THREE.CylinderGeometry(r * 0.7, r * 0.7, r * 0.06, 32, 1, false, -Math.PI * 0.5, Math.PI), col || '#d9312b', 0);
    brim.position.set(0, r * 0.56, r * 0.66); brim.scale.set(1, 1, 0.85); brim.rotation.x = 0.12;
    add(new THREE.SphereGeometry(r * 0.08, 10, 8), col || '#d9312b', r * 1.16);
    crown.rotation.x = -0.12; front.rotation.x = -0.12;
  }
  if (o.hat === 'campaign') {
    const brown = col || '#7a4f2a';
    const brim = add(new THREE.CylinderGeometry(r * 1.62, r * 1.62, r * 0.06, 48), brown, r * 0.6);
    const crown = add(new THREE.CylinderGeometry(r * 0.62, r * 0.88, r * 0.7, 32), brown, r * 0.98);
    const tip = add(new THREE.ConeGeometry(r * 0.62, r * 0.32, 4), brown, r * 1.48); tip.rotation.y = Math.PI / 4;
    add(new THREE.CylinderGeometry(r * 0.885, r * 0.89, r * 0.12, 32), '#3b2414', r * 0.68, false);
    if (o.aviators !== false) { const gl = new THREE.MeshStandardMaterial({ color: '#ffb52e', metalness: 0.6, roughness: 0.15, emissive: '#7a4800', emissiveIntensity: 0.4 });
      for (const s of [-1, 1]) { const l = mk(new THREE.SphereGeometry(r * 0.2, 16, 12), gl, head); l.scale.set(1.1, 0.8, 0.35); l.position.set(s * r * 0.24, r * 0.98, r * 0.8); addOutline(l, 4); }
      const br = mk(new THREE.BoxGeometry(r * 0.12, r * 0.04, r * 0.04), gl, head); br.position.set(0, r * 1.02, r * 0.82); }
    brim.rotation.x = 0.04;
  }
  if (o.hat === 'hardhat') {
    add(new THREE.SphereGeometry(r * 1.08, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), col || '#f29a1d', r * 0.1);
    add(new THREE.CylinderGeometry(r * 1.22, r * 1.22, r * 0.06, 40), col || '#f29a1d', r * 0.12);
    add(new THREE.BoxGeometry(r * 0.16, r * 0.08, r * 1.9), col || '#f29a1d', r * 1.1);
  }
  if (o.hat === 'visor') {
    add(new THREE.TorusGeometry(r * 1.0, r * 0.07, 8, 40), col || '#27c0b0', r * 0.45).rotation.x = Math.PI / 2;
    const v = add(new THREE.CylinderGeometry(r * 0.75, r * 0.75, r * 0.05, 32, 1, false, -Math.PI * 0.5, Math.PI), col || '#27c0b0', 0); v.position.set(0, r * 0.45, r * 0.7);
  }
  if (o.hat === 'beanie') { add(new THREE.SphereGeometry(r * 1.07, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), col || '#3b6fd1', r * 0.08); add(new THREE.SphereGeometry(r * 0.16, 12, 10), o.hatCol2 || '#fff', r * 1.2); }
}

// ---------------------------------------------------------------- the character
export class Char {
  constructor(o = {}) {
    o = { body: '#2bb3a3', limb: '#2d211c', s: 1, headR: 0.28, ...o }; this.o = o;
    const R = o.headR;
    this.root = new THREE.Group(); E.scene.add(this.root); this.root.scale.setScalar(o.s);
    this.hips = new THREE.Group(); this.hips.position.y = 0.6; this.root.add(this.hips);
    this.torsoG = new THREE.Group(); this.hips.add(this.torsoG);
    const prof = [[0.001, -0.02], [0.13, 0.0], [0.2, 0.07], [0.225, 0.17], [0.215, 0.28], [0.18, 0.39], [0.13, 0.47], [0.06, 0.52], [0.001, 0.535]].map(([x, y]) => new THREE.Vector2(x * (o.wide || 1), y));
    this.torso = mk(new THREE.LatheGeometry(prof, 40, Math.PI, Math.PI * 2), toon('#ffffff', { map: torsoTex(o) }), this.torsoG); addOutline(this.torso, 6);
    // head
    this.headG = new THREE.Group(); this.headG.position.y = 0.5 + R * 0.78; this.torsoG.add(this.headG);
    this.head = mk(new THREE.SphereGeometry(R, 48, 32), new THREE.MeshBasicMaterial({ color: o.skin || '#f6f4ee' }), this.headG); addOutline(this.head, 7);
    this.faceC = document.createElement('canvas'); this.faceC.width = this.faceC.height = 512; this.faceT = new THREE.CanvasTexture(this.faceC); this.faceT.colorSpace = THREE.SRGBColorSpace; this.faceT.anisotropy = 8;
    const fg = new THREE.SphereGeometry(R * 1.004, 48, 32, Math.PI / 2 - 1.05, 2.1, 0.72, 1.55);
    this.faceM = mk(fg, new THREE.MeshBasicMaterial({ map: this.faceT, transparent: true, depthWrite: false }), this.headG, false);
    hat(o, R, this.headG);
    this._fk = '';
    // limbs: upper/lower stick + joint balls + white hands / dark shoes
    const lm = new THREE.MeshToonMaterial({ color: o.limb, gradientMap: ramp });
    const stick = (len, r) => { const g = new THREE.CylinderGeometry(r, r * 0.92, len, 10); g.translate(0, -len / 2, 0); return g; };
    const chain = (parent, x, y, z, L1, L2, r, end) => {
      const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.order = 'ZXY'; parent.add(a);
      mk(stick(L1, r), lm, a); mk(new THREE.SphereGeometry(r * 1.05, 10, 8), lm, a);
      const b = new THREE.Group(); b.position.y = -L1; a.add(b); mk(stick(L2, r), lm, b); mk(new THREE.SphereGeometry(r * 1.05, 10, 8), lm, b);
      const e = new THREE.Group(); e.position.y = -L2; b.add(e); end(e); return { a, b, e };
    };
    const hand = (e) => { const h = mk(new THREE.SphereGeometry(0.048, 16, 12), new THREE.MeshBasicMaterial({ color: '#fbfaf6' }), e); addOutline(h, 4.5); };
    const shoe = (e) => { const s = mk(new THREE.SphereGeometry(0.06, 16, 10), toon(o.shoe || '#2a2420'), e); s.scale.set(0.9, 0.6, 1.6); s.position.set(0, -0.015, 0.045); };
    this.arms = [1, -1].map((s) => chain(this.torsoG, s * 0.165, 0.38, 0, 0.25, 0.24, 0.017, hand));
    this.legs = [1, -1].map((s) => chain(this.hips, s * 0.075, 0.02, 0, 0.3, 0.3, 0.02, shoe));
    this.held = [null, null];
    this.pose({}); this.face('deadpan');
  }
  at(x, z, yaw = 0, y = 0) { this.root.position.set(x, y, z); this.root.rotation.set(0, yaw, 0); this.root.visible = true; return this; }
  // arms: [left, right] each {f: forward swing, o: out to the side, b: elbow bend, t: twist}; legs: {f, b}; lean/roll in rad
  pose(p = {}) {
    const A = p.arms || [{}, {}], L = p.legs || [{}, {}];
    this.arms.forEach((c, i) => { const a = { f: 0.1, o: 0.18, b: 0.15, t: 0, ...(A[i] || {}) }, s = i ? -1 : 1;
      c.a.rotation.set(-a.f, a.t * s, s * a.o); c.b.rotation.set(-a.b, 0, 0); });
    this.legs.forEach((c, i) => { const l = { f: 0, b: 0, o: 0, ...(L[i] || {}) }, s = i ? -1 : 1; c.a.rotation.set(-l.f, 0, s * (l.o || 0.03)); c.b.rotation.set(l.b, 0, 0); });
    this.hips.position.y = 0.6 + (p.bob || 0) - (p.drop || 0);
    this.torsoG.rotation.set(p.lean || 0, p.twist || 0, p.roll || 0);
    this.headG.rotation.set(p.nod || 0, p.turn || 0, p.tilt || 0);
    const sq = p.squash || 1; this.torsoG.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    return this;
  }
  face(name, o = {}) {
    const key = name + JSON.stringify(o); if (key === this._fk) return this; this._fk = key;
    const g = this.faceC.getContext('2d'); g.clearRect(0, 0, 512, 512); (FACES[name] || FACES.deadpan)(g, o);
    if (this.o.mustache) F.mustache(g); this.faceT.needsUpdate = true; return this;
  }
  // world position of a hand (0 = left, 1 = right), feet, head
  hand(i = 1) { this.root.updateMatrixWorld(true); return this.arms[i].e.getWorldPosition(V()); }
  headPos() { this.root.updateMatrixWorld(true); return this.headG.getWorldPosition(V()); }
  eyePos(i = 0) { this.root.updateMatrixWorld(true); const R = this.o.headR; return this.headG.localToWorld(V((i ? -1 : 1) * R * 0.25, R * 0.12, R * 0.92)); }
  hold(obj, i = 1, off = V(), rot = new THREE.Euler()) { this.arms[i].e.add(obj); obj.position.copy(off); obj.rotation.copy(rot); this.held[i] = obj; return obj; }
  hide() { this.root.visible = false; return this; }
}

// ---------------------------------------------------------------- reusable motion helpers
export const M = {
  idle(t, off = 0) { return { bob: Math.sin((t + off) * 5) * 0.008, nod: Math.sin((t + off) * 2.1) * 0.03 }; },
  walk(t, speed = 1, amp = 1) { const ph = t * 7 * speed, s = Math.sin(ph), c = Math.cos(ph);
    return { bob: Math.abs(c) * 0.03 * amp, lean: 0.05 * amp, legs: [{ f: 0.55 * s * amp, b: Math.max(0, -c) * 0.7 * amp }, { f: -0.55 * s * amp, b: Math.max(0, c) * 0.7 * amp }],
      arms: [{ f: -0.45 * s * amp, b: 0.3, o: 0.12 }, { f: 0.45 * s * amp, b: 0.3, o: 0.12 }] }; },
  run(t, amp = 1) { const w = M.walk(t, 1.8, 1.3 * amp); w.lean = 0.2; w.arms.forEach((a) => (a.b = 1.3)); return w; },
  sit(extra = {}) { return { drop: 0.2, legs: [{ f: 1.45, b: 1.45 }, { f: 1.45, b: 1.45 }], arms: [{ f: 0.5, o: 0.35, b: 0.6 }, { f: 0.5, o: 0.35, b: 0.6 }], lean: -0.15, ...extra }; },
  armsUp(t, k = 1) { const w = Math.sin(t * 22) * 0.2; return { arms: [{ f: 0.4, o: 2.5 * k + w, b: 0.3 }, { f: 0.4, o: 2.5 * k - w, b: 0.3 }] }; },
  point(i = 1, up = 0) { const a = [{}, {}]; a[i] = { f: 1.45 + up, o: 0.1, b: 0 }; return { arms: a }; },
  jump(t, t0, h = 0.35, d = 0.45) { const k = (t - t0) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * h : 0; },
};
