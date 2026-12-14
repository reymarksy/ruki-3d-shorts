// Demo: "The Giant Stop Sign" (13.9 s). Shots are anchored to VO words with E.at(word, occurrence, fallback).
import * as THREE from 'three';

export async function setup(E) {
  const { V, lerp, ease, eio, eOut, seg, back, look, path, shake, at, world: W, fx, M } = E;
  // ---------------------------------------------------------------- set
  W.addGround(); W.addRoad({ len: 3000, z0: 400 }); W.addClouds(18, 4, 950);
  for (const s of [-1, 1]) { W.addFence(s * 12.4, 80, -500); W.addGrass({ x0: s * 4.7, x1: s * 12.2, z0: -40, z1: 16, n: 60000, seed: s + 3 }); W.addFlowers({ x0: s * 5, x1: s * 12, z0: -40, z1: 16, n: 260, seed: s + 9 }); }
  W.addGrass({ x0: 12.6, x1: 30, z0: -30, z1: 12, n: 30000, h: 0.35, seed: 11 });
  W.barn(26, -16, -Math.PI / 2, 1);
  W.tree({ x: 10.5, z: -30, h: 7, spread: 4.6, seed: 5 }); W.tree({ x: -16, z: -60, h: 6, spread: 4, seed: 8, scale: 0.9 }); W.tree({ x: 20, z: -90, h: 6, spread: 4, seed: 12 });
  for (let i = 0; i < 10; i++) W.bush(14 + (i % 3) * 3, -36 - i * 7, 1.1, i + 2);

  const stopTex = E.canvasTex(512, 512, (g) => { g.translate(256, 256); const oct = (r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
    oct(252); g.fillStyle = '#ffffff'; g.fill(); oct(232); g.fillStyle = '#d8242b'; g.fill(); oct(214); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '900 152px Arial Black'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 0, 10, 380); });
  function stopSign(size, postH) {
    const g = new THREE.Group(); E.scene.add(g);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * size, 0.05 * size, postH, 10), new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.7, roughness: 0.35 })); post.position.y = postH / 2; post.castShadow = true; g.add(post);
    const head = new THREE.Group(); head.position.y = postH; g.add(head);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.38 * size, 8, Math.PI / 8), new THREE.MeshStandardMaterial({ map: stopTex, roughness: 0.35 })); face.position.z = 0.016 * size; face.castShadow = true; head.add(face);
    const backM = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * size, 0.38 * size, 0.03 * size, 8), new THREE.MeshStandardMaterial({ color: '#b9bec2', metalness: 0.6, roughness: 0.4 })); backM.rotation.x = Math.PI / 2; backM.geometry.rotateY(Math.PI / 8); backM.castShadow = true; head.add(backM);
    g.userData = { post, head }; return g;
  }
  const small = stopSign(1, 2.1); small.position.set(5.2, 0, 0.72);
  const giant = stopSign(3.7, 3.4); giant.position.set(5.6, 0, -6);
  // ladder + hammer props
  const ladder = new THREE.Group(); E.scene.add(ladder); const wood = new THREE.MeshStandardMaterial({ color: '#b07a3e', roughness: 0.7 });
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.3, 0.06), wood); r.position.set(s * 0.25, 1.65, 0); r.castShadow = true; ladder.add(r); }
  for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.05), wood); r.position.y = 0.3 + i * 0.35; ladder.add(r); }
  ladder.position.set(6.5, 0, -5.75); ladder.rotation.set(0, Math.PI / 2, 0); ladder.rotateX(-0.22);
  const hammer = new THREE.Group(); const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.36, 8), new THREE.MeshStandardMaterial({ color: '#8a5a32' })); hh.position.y = 0.12; hammer.add(hh);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.17), new THREE.MeshStandardMaterial({ color: '#3a3d42', metalness: 0.7, roughness: 0.3 })); hd.position.y = 0.3; hammer.add(hd);

  // ---------------------------------------------------------------- cast + cars
  const farmer = E.char({ body: '#22a99b', hat: 'trucker', hatCol: '#d9312b' });
  farmer.hold(hammer, 1, V(0, -0.02, 0.02), new THREE.Euler(Math.PI / 2, 0, 0));
  const car1 = W.car({ kind: 'sedan', color: '#3c74de' }), car2 = W.car({ kind: 'suv', color: '#c8342d' }), car3 = W.car({ kind: 'sedan', color: '#f0b72f' }), car4 = W.car({ kind: 'sedan', color: '#ef7a24' });
  const cars = [car1, car2, car3, car4];

  // ---------------------------------------------------------------- timing (VO anchors)
  const T1 = at('you see', 0, 3.9), T2 = at('so he', 0, 7.32), T2b = at('sick', 0, 5.26), T3 = at('the very', 0, 9.78), T4 = at('slow', 0, 11.0), T5 = at('and takes', 0, 11.96);
  const WITH = at('with it', 0, 12.7), HIT = at('takes', 0, 12.12), GIANT = at('giant', 0, 8.24), NOBODY = at('nobody', 0, 2.48), DUR = (E.WORDS.length ? E.WORDS[E.WORDS.length - 1].e : 13) + 0.9;
  const hammering = (t, rate = 3) => { const ph = (t * rate) % 1; const up = ph < 0.6 ? ease(ph / 0.6) : 1 - eIn2((ph - 0.6) / 0.4); return { up, strike: ph > 0.96 || ph < 0.04 }; };
  function eIn2(x) { x = Math.min(1, Math.max(0, x)); return x * x; }
  const hammerArm = (k) => ({ f: lerp(0.9, 2.5, k), o: 0.25, b: lerp(0.4, 1.4, k) });

  // car on the road heading -z (yaw PI) at constant speed, passing z=zAt at time tAt
  const drive = (c, x, zAt, tAt, speed, t, yaw = Math.PI) => { const z = zAt - (t - tAt) * speed * (yaw === Math.PI ? 1 : -1); c.place(x, z, yaw, z); return z; };
  const hideAll = () => { cars.forEach((c) => (c.visible = false)); giant.visible = false; ladder.visible = false; small.visible = true;
    const gh = giant.userData.head; gh.position.set(0, 3.4, 0); gh.rotation.set(0, 0, 0); gh.scale.setScalar(1); giant.userData.post.scale.y = 1; giant.userData.post.position.y = 1.7; };

  const shots = [
    [0, (u, lt, t) => {   // low through the grass: farmer hammers in a stop sign; camera pulls back; a car blows past on "nobody stops"
      hideAll(); W.setLook('day');
      const k = eio(seg(t, 0.2, 2.3));
      path(k, [V(6.9, 1.25, 2.7), V(8.2, 1.7, 4.8), V(9.6, 2.6, 7.2)], [V(5.3, 1.05, 0.5), V(4.6, 0.95, -0.3), V(3.4, 0.9, -1.6)], 40, 52);
      const blown = t > NOBODY + 0.18;
      farmer.at(5.7, 0.55, 0.3);
      const hm = hammering(t, 2.6);
      farmer.pose({ ...M.idle(t), lean: blown ? -0.25 * Math.exp(-(t - NOBODY - 0.18) * 2) : 0.08, arms: [{ f: 0.5, o: 0.3, b: 0.6 }, blown ? { f: 0.6, o: 1.4, b: 0.3 } : hammerArm(hm.up)], turn: blown ? 0.9 : 0 });
      farmer.face(blown ? 'shock' : 'deadpan');
      if (!blown && hm.strike && t < 2.2) fx.sparks(V(5.25, 1.0, 0.72), 0.05, { n: 10, speed: 2.5, seed: Math.floor(t * 3) });
      car1.visible = true; const z = drive(car1, 1.85, 1.0, NOBODY + 0.22, 32, t);
      fx.puff(V(1.85, 0.2, 1.0), t - NOBODY - 0.22, { n: 16, size: 1.6, dur: 1.6, color: '#e6dccb', spread: 1.4 });
      if (t > NOBODY && t < NOBODY + 0.7) E.speed(0.45 * (1 - seg(t, NOBODY, NOBODY + 0.7)), 0.3, 0.5);
      shake(t, NOBODY + 0.18, 0.05, 6);
    }, 'hook'],
    [T1, (u, lt, t) => {   // drone over the endless straight road, barn, cars racing
      hideAll(); W.setLook('day');
      const k = eio(u);
      look(V(lerp(18, 15, k), lerp(46, 15, k), lerp(70, 20, k)), V(lerp(4, 6.5, k), lerp(0, 0.8, k), lerp(-30, -3, k)), lerp(48, 40, k));
      farmer.at(6.2, -1.2, 0.53); farmer.pose({ ...M.idle(t), arms: [{ f: 0.9, o: -0.35, b: 1.7 }, { f: 0.9, o: -0.35, b: 1.7 }] }); farmer.face('angry');
      car2.visible = car3.visible = true; drive(car2, -1.85, -2, T1 + 1.0, 30, t, 0); drive(car3, 1.85, -2, T1 + 1.9, 28, t);
    }, 'drone'],
    [T2b, (u, lt, t) => {   // medium on the angry farmer, cars whooshing past behind him
      hideAll(); W.setLook('day');
      const k = ease(u); look(V(lerp(8.6, 7.7, k), lerp(1.45, 1.55, k), lerp(2.6, 1.6, k)), V(6.0, 1.35, -1.3), lerp(42, 38, k));
      farmer.at(6.2, -1.2, 0.55); const whoosh = (t - (T2b + 0.55));
      farmer.pose({ ...M.idle(t), lean: whoosh > 0 && whoosh < 0.6 ? -0.18 * Math.sin(whoosh / 0.6 * Math.PI) : 0, arms: [{ f: 0.9, o: -0.35, b: 1.7 }, { f: 0.9, o: -0.35, b: 1.7 }], turn: whoosh > 0 ? -0.5 * Math.exp(-whoosh * 2) : 0 });
      farmer.face(whoosh > 0.2 ? 'angry' : 'deadpan');
      car2.visible = car3.visible = true; drive(car2, -1.85, -1.2, T2b + 0.55, 33, t, 0); drive(car3, 1.85, -1.2, T2b + 1.4, 30, t);
      fx.puff(V(-1.85, 0.2, -1.2), t - T2b - 0.55, { n: 12, size: 1.4, dur: 1.4, seed: 4 }); fx.puff(V(1.85, 0.2, -1.2), t - T2b - 1.4, { n: 12, size: 1.4, dur: 1.4, seed: 5 });
      if (whoosh > 0 && whoosh < 0.5) E.speed(0.35 * (1 - whoosh / 0.5), 0.25, 0.55);
    }, 'angry'],
    [T2, (u, lt, t) => {   // low-angle hero: on a ladder, nails up a GIANT stop sign (pops in on "giant")
      hideAll(); small.visible = false; giant.visible = true; ladder.visible = true; W.setLook('day');
      const k = ease(u); look(V(lerp(8.9, 8.1, k), lerp(1.0, 1.15, k), lerp(-0.6, -2.0, k)), V(lerp(6.1, 5.9, k), lerp(2.7, 3.1, k), -5.9), lerp(52, 46, k));
      const pop = back(seg(t, GIANT, GIANT + 0.35), 2.2); giant.userData.head.scale.setScalar(Math.max(0.001, t < GIANT ? 0.001 : pop));
      fx.puff(V(5.6, 3.4, -5.8), t - GIANT, { n: 14, size: 1.3, dur: 0.9, color: '#ffffff', up: 0.4, spread: 1.8, seed: 7 });
      if (t > GIANT && t < GIANT + 0.1) E.flash(0.35);
      farmer.at(6.25, -5.75, -Math.PI / 2, 1.35); const hm = hammering(t, 3.2);
      farmer.pose({ legs: [{ f: 0.5, b: 0.9 }, { f: 0.1, b: 0.3 }], arms: [{ f: 1.2, o: 0.2, b: 0.4 }, hammerArm(hm.up)], lean: 0.1, nod: -0.15 });
      farmer.face(t > GIANT ? 'happy' : 'focus');
      if (hm.strike) fx.sparks(V(5.75, 2.75, -5.85), 0.05, { n: 12, speed: 3, seed: Math.floor(t * 3.2) });
      fx.leaves(V(10.5, 3, -30), t, { n: 16, area: 6, h: 5 });
    }, 'giant'],
    [T3, (u, lt, t) => {   // chase cam: the next car doesn't slow down, drifting toward the sign
      hideAll(); small.visible = false; giant.visible = true; W.setLook('day');
      const z = drive(car4, 1.85, -6, HIT, 23, t); const dx = lerp(1.85, 4.95, eio(seg(t, T3 + 0.5, HIT))); car4.position.x = dx; car4.rotation.y = Math.PI + (dx - 1.85) * -0.04;
      look(V(dx - 0.6, 1.55, z + 6.8), V(dx + 0.4, 1.0, z - 6), 50, -0.02);
      farmer.at(7.4, -4.4, -2.3); farmer.pose(M.idle(t)); farmer.face('smug');
      E.speed(0.3, 0.55, 0.45);
    }, 'chase'],
    [T4, (u, lt, t) => {   // side: farmer by his giant sign sees the car coming
      hideAll(); small.visible = false; giant.visible = true; W.setLook('day');
      const k = ease(u); look(V(lerp(10.8, 10.2, k), 1.4, lerp(3.4, 2.6, k)), V(6.6, 1.6, -5.0), lerp(46, 40, k));
      const z = drive(car4, 4.95, -6, HIT, 23, t); car4.rotation.y = Math.PI - 0.12;
      farmer.at(7.6, -4.0, 0.7); const sk = seg(t, T4 + 0.25, T4 + 0.45);
      farmer.pose({ ...M.idle(t), ...(sk > 0 ? M.armsUp(t, sk) : {}), lift: 0 }); farmer.root.position.y = M.jump(t, T4 + 0.25, 0.25, 0.4);
      farmer.face(sk > 0 ? 'scared' : 'smug', { sweat: (t * 1.5) % 1 });
    }, 'sees it'],
    [T5, (u, lt, t) => {   // impact: the car takes the sign with it; farmer explodes in rage
      hideAll(); small.visible = false; giant.visible = true; W.setLook('day');
      const k = ease(u); look(V(lerp(10.4, 10.0, k), lerp(1.2, 1.5, k), lerp(-19.5, -18.5, k)), V(lerp(5.6, 5.9, k), 1.5, -5.5), lerp(52, 46, k));
      const a = t - HIT;
      let z; if (a < 0) z = -6 - a * 23; else z = -6 - (14 * a - 2.5 * a * a);
      const x = a < 0 ? 4.95 : lerp(4.95, 2.4, eio(a / 1.6));
      car4.place(x, z, Math.PI - (a < 0 ? 0.12 : 0.12 - 0.2 * Math.sin(Math.min(a, 1.2) * 2.6)), z);
      const head = giant.userData.head;
      if (a >= 0) {   // sign rides on the hood, post snapped
        car4.updateMatrixWorld(); const p = car4.localToWorld(V(0, 1.25, 1.6)); head.position.copy(giant.worldToLocal(p)); head.rotation.set(-0.7, Math.PI - 0.12 + Math.sin(a * 7) * 0.05, 0);
        giant.userData.post.scale.y = 0.35; giant.userData.post.position.y = 3.4 * 0.35 / 2;
        fx.debris(V(5.4, 0.8, -6), a, { n: 30, speed: 4, up: 4, color: '#6b6f74', seed: 3 }); fx.puff(V(5.2, 0.4, -6), a, { n: 18, size: 1.8, dur: 1.8, seed: 8 });
        if (a < 0.08) E.flash(0.45);
        shake(t, HIT, 0.1, 4);
      } else { head.position.set(0, 3.4, 0); head.rotation.set(0, 0, 0); giant.userData.post.scale.y = 1; giant.userData.post.position.y = 1.7; }
      head.scale.setScalar(1);
      farmer.at(7.6, -4.0, 2.4);
      const rage = seg(t, HIT + 0.35, HIT + 0.55);
      farmer.pose({ ...(rage > 0 ? M.armsUp(t, 1) : M.armsUp(t, 0.6)), squash: rage > 0 ? 1 + 0.06 * Math.sin(t * 30) : 1 });
      farmer.face(rage > 0 ? 'rage' : 'shock');
      if (rage > 0) { fx.rage(farmer, t, rage); fx.crack(V(7.6, 0, -4.0), ease(seg(t, HIT + 0.35, HIT + 0.8)), 3.5); E.flash(rage < 0.3 ? 0.15 : 0); }
    }, 'impact'],
    [WITH, (u, lt, t) => {   // close on the farmer: full rage while the car drives off with his sign
      hideAll(); small.visible = false; giant.visible = true; W.setLook('day');
      const a = t - HIT, z = -6 - (14 * a - 2.5 * a * a); car4.place(lerp(4.95, 2.4, eio(a / 1.6)), z, Math.PI, z);
      const head = giant.userData.head; car4.updateMatrixWorld(); head.position.copy(giant.worldToLocal(car4.localToWorld(V(0, 1.25, 1.6)))); head.rotation.set(-0.7, Math.PI, 0);
      giant.userData.post.scale.y = 0.35; giant.userData.post.position.y = 0.6;
      const k = eOut(u); look(V(lerp(9.6, 9.0, k), lerp(1.5, 1.45, k), lerp(-6.4, -5.7, k)), V(7.6, 1.3, -4.0), lerp(40, 34, k));
      farmer.at(7.6, -4.0, 2.4); farmer.pose({ ...M.armsUp(t, 1), squash: 1 + 0.06 * Math.sin(t * 30) }); farmer.face('rage');
      fx.rage(farmer, t, 1); fx.crack(V(7.6, 0, -4.0), 1, 3.5); fx.debris(V(5.4, 0.8, -6), a, { n: 30, speed: 4, up: 4, color: '#6b6f74', seed: 3 });
      shake(t, WITH, 0.03, 2, 40);
    }, 'rage'],
  ];
  // after a hit the sign stays snapped in any later frame (keeps single-frame rendering stateless)
  return { dur: DUR, shots };
}
