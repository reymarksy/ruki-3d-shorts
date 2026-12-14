// fx.js: stateless cartoon VFX. Every call is a pure function of (now - start), drawn from pools that reset each frame,
// so any frame can be rendered alone. Dust puffs, debris, sparks, leaves, cash, shockwave ring, crack decal,
// rage (red eye glow + anger marks), lightning, glow sprites, a rolling tire, steam.
import * as THREE from 'three';
import { E, V, rng, canvasTex, clamp, lerp } from './core.js';

const softTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const puffTex = canvasTex(128, 128, (g) => { const r = rng(3); for (let i = 0; i < 9; i++) { const x = 34 + r() * 60, y = 34 + r() * 60, rr = 18 + r() * 22; const gr = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 2, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(235,235,235,0.9)'); gr.addColorStop(1, 'rgba(220,220,220,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } });
const billTex = canvasTex(128, 64, (g) => { g.fillStyle = '#5fa860'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#2f6a35'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 54); g.fillStyle = '#2f6a35'; g.font = '900 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 64, 34); });
const angerTex = canvasTex(128, 128, (g) => { g.strokeStyle = '#ff2418'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(14, 40 + k * 46); g.lineTo(44, 20 + k * 46); g.lineTo(70, 48 + k * 46); g.lineTo(96, 22 + k * 46); g.lineTo(118, 44 + k * 46); g.stroke(); } });
const crackTex = canvasTex(512, 512, (g) => { const r = rng(31); g.strokeStyle = '#231a14'; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { let a = (i / 12) * Math.PI * 2 + r() * 0.3, x = 256 + Math.cos(a) * 30, y = 256 + Math.sin(a) * 30, w = 12; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * (18 + r() * 20); y += Math.sin(a) * (18 + r() * 20); g.lineWidth = w; g.lineTo(x, y); w *= 0.8; } g.stroke(); } });

function pool(make, n) { const items = Array.from({ length: n }, () => { const o = make(); o.visible = false; E.scene.add(o); return o; }); let k = 0;
  E.perFrame.push({ reset: () => { for (let i = 0; i < k; i++) items[i].visible = false; k = 0; } });
  return () => { const o = items[k++]; if (!o) return null; o.visible = true; return o; }; }
const sprite = (tex, blend = THREE.NormalBlending) => () => new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: blend }));
const P = {
  puff: pool(sprite(puffTex), 260), soft: pool(sprite(softTex, THREE.AdditiveBlending), 120), anger: pool(sprite(angerTex), 12),
  chunk: pool(() => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), new THREE.MeshStandardMaterial({ color: '#5b4a3a', roughness: 0.9 })); m.castShadow = true; return m; }, 200),
  bill: pool(() => new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshStandardMaterial({ map: billTex, side: THREE.DoubleSide, roughness: 0.8 })), 120),
  leaf: pool(() => new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.06), new THREE.MeshStandardMaterial({ color: '#6db83a', side: THREE.DoubleSide })), 120),
  ring: pool(() => new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 12, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })), 4),
  crack: pool(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; return m; }, 4),
  bolt: pool(() => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dff1ff').multiplyScalar(3), toneMapped: false, side: THREE.DoubleSide })), 6),
};

export const fx = {
  // dust / smoke cloud: n puffs flying outward + up, growing and fading over dur seconds
  puff(pos, age, { n = 14, size = 1, dur = 1.4, color = '#e9e2d6', up = 1, spread = 1, seed = 1, opacity = 0.95 } = {}) {
    if (age < 0 || age > dur) return; const r = rng(seed), k = age / dur;
    for (let i = 0; i < n; i++) { const s = P.puff(); if (!s) return; const a = r() * Math.PI * 2, v = (0.6 + r() * 1.4) * spread, sp = (1 - Math.exp(-age * 4));
      s.position.set(pos.x + Math.cos(a) * v * sp * 1.5, pos.y + (0.2 + r() * 0.8) * up * sp + 0.1, pos.z + Math.sin(a) * v * sp * 1.5);
      const sc = size * (0.5 + r() * 0.6) * (0.4 + k * 1.3); s.scale.set(sc, sc, 1); s.material.color.set(color); s.material.opacity = opacity * (1 - k) ** 1.4; s.material.rotation = r() * 6; }
  },
  steam(pos, t, { rate = 6, size = 0.5, color = '#ececec', seed = 2 } = {}) {   // continuous rising plume
    const r = rng(seed); for (let i = 0; i < 14; i++) { const s = P.puff(); if (!s) return; const ph = ((t * rate / 14 + i / 14) % 1); s.position.set(pos.x + Math.sin(i * 7 + t) * 0.15 * ph, pos.y + ph * 2.2, pos.z + ph * 0.4);
      const sc = size * (0.4 + ph * 1.6); s.scale.set(sc, sc, 1); s.material.color.set(color); s.material.opacity = 0.7 * Math.sin(ph * Math.PI); s.material.rotation = i + t * 0.3; }
  },
  // ballistic debris chunks
  debris(pos, age, { n = 24, speed = 5, up = 5, size = 1, color = '#5b4a3a', seed = 3, dir = null } = {}) {
    if (age < 0 || age > 3) return; const r = rng(seed);
    for (let i = 0; i < n; i++) { const m = P.chunk(); if (!m) return; const a = r() * Math.PI * 2, v = speed * (0.4 + r() * 0.8);
      const vx = Math.cos(a) * v + (dir ? dir.x * speed : 0), vz = Math.sin(a) * v + (dir ? dir.z * speed : 0), vy = up * (0.5 + r());
      const y = pos.y + vy * age - 4.9 * age * age; m.position.set(pos.x + vx * age, Math.max(0.05, y), pos.z + vz * age);
      m.rotation.set(age * 9 * r(), age * 7, age * 5); m.scale.setScalar(size * (0.5 + r())); m.material.color.set(color); }
  },
  sparks(pos, age, { n = 26, speed = 6, seed = 5, color = '#ffd36a' } = {}) {
    if (age < 0 || age > 0.6) return; const r = rng(seed);
    for (let i = 0; i < n; i++) { const s = P.soft(); if (!s) return; const d = V(r() - 0.5, r() * 0.8, r() - 0.5).normalize().multiplyScalar(speed * (0.5 + r()));
      s.position.copy(pos).addScaledVector(d, age).add(V(0, -4.9 * age * age, 0)); const sc = 0.12 * (1 - age / 0.6); s.scale.set(sc, sc, 1); s.material.color.set(color).multiplyScalar(3); s.material.opacity = 1; }
  },
  glow(pos, size = 1, color = '#ffffff', k = 1) { const s = P.soft(); if (!s) return; s.position.copy(pos); s.scale.set(size, size, 1); s.material.color.set(color).multiplyScalar(k); s.material.opacity = 1; },
  leaves(center, t, { n = 30, area = 4, h = 5, seed = 7 } = {}) {   // continuous falling leaves
    const r = rng(seed); for (let i = 0; i < n; i++) { const m = P.leaf(); if (!m) return; const ph = (t * 0.25 + r()) % 1;
      m.position.set(center.x + (r() - 0.5) * area + Math.sin(t * 2 + i) * 0.4, center.y + h * (1 - ph), center.z + (r() - 0.5) * area); m.rotation.set(t * 3 + i, t * 2, i); }
  },
  cash(center, t, { n = 60, area = 2.5, h = 3.5, seed = 9 } = {}) {
    const r = rng(seed); for (let i = 0; i < n; i++) { const m = P.bill(); if (!m) return; const ph = (t * 0.45 + r()) % 1;
      m.position.set(center.x + (r() - 0.5) * area + Math.sin(t * 3 + i) * 0.3, center.y + h * (1 - ph), center.z + (r() - 0.5) * area); m.rotation.set(Math.sin(t * 4 + i) * 1.2, t * 2 + i, Math.cos(t * 3 + i)); }
  },
  ring(pos, age, { max = 14, dur = 0.9, tilt = Math.PI / 2, color = '#ffffff' } = {}) {
    if (age < 0 || age > dur) return; const m = P.ring(); const k = age / dur; m.position.copy(pos); m.rotation.set(tilt, 0, 0);
    const s = 0.3 + (1 - (1 - k) ** 3) * max; m.scale.set(s, s, s * 0.6 + 0.4); m.material.color.set(color); m.material.opacity = 0.9 * (1 - k);
  },
  crack(pos, k = 1, size = 3) { const m = P.crack(); m.position.set(pos.x, (pos.y || 0) + 0.03, pos.z); m.scale.set(size * k, size * k, 1); m.material.opacity = Math.min(1, k * 2); },
  // rage: red glowing eyes + jittering anger marks around the head (face('rage') draws the red eyes)
  rage(ch, t, k = 1) { for (let i = 0; i < 2; i++) fx.glow(ch.eyePos(i), 0.35 * k, '#ff2010', 2.5);
    const hp = ch.headPos(), R = ch.o.headR * ch.o.s;
    for (let i = 0; i < 3; i++) { const s = P.anger(); if (!s) return; const a = i * 2.1 + Math.sin(t * 9 + i) * 0.15; s.position.set(hp.x + Math.cos(a) * R * 1.6, hp.y + R * (0.6 + 0.3 * Math.sin(i * 2)), hp.z + Math.sin(a) * R * 1.6);
      const sc = R * 0.9 * k * (1 + 0.15 * Math.sin(t * 20 + i)); s.scale.set(sc, sc, 1); s.material.rotation = Math.sin(t * 14 + i) * 0.3; } },
  // zigzag lightning between two points (re-jagged every 2 frames)
  bolt(a, b, t, { w = 0.07, seed = 1 } = {}) { const m = P.bolt(); const r = rng(seed + Math.floor(t * 15)); const pts = [];
    for (let i = 0; i <= 10; i++) { const p = a.clone().lerp(b, i / 10); if (i && i < 10) p.add(V((r() - 0.5) * 0.6, (r() - 0.5) * 0.3, (r() - 0.5) * 0.6)); pts.push(p); }
    const pos = []; const side = V(); for (let i = 0; i < 10; i++) { const p = pts[i], q = pts[i + 1]; side.subVectors(q, p).cross(E.cam.getWorldDirection(V())).normalize().multiplyScalar(w);
      pos.push(...p.clone().add(side).toArray(), ...p.clone().sub(side).toArray(), ...q.clone().add(side).toArray(), ...p.clone().sub(side).toArray(), ...q.clone().sub(side).toArray(), ...q.clone().add(side).toArray()); }
    m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fx.glow(b, 1.2, '#bfe4ff', 2.5); },
};
// a loose tire rolling away from p0 along dir, bouncing, then falling flat
export function rollingTire(tire, p0, dir, age, { speed = 6, dist = 9 } = {}) {
  if (age < 0) { tire.visible = false; return; } tire.visible = true; const d = Math.min(dist, speed * age * (1 - age * 0.06)), k = d / dist;
  tire.position.copy(p0).addScaledVector(dir, d); tire.position.y = 0.38 + Math.abs(Math.sin(age * 9)) * 0.4 * Math.exp(-age * 2);
  tire.rotation.set(0, Math.atan2(dir.x, dir.z), 0); tire.rotateX(d / 0.38); if (k > 0.98) { tire.rotation.set(0, 0, Math.PI / 2); tire.position.y = 0.14; }
}
