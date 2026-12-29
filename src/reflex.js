// 0.10.0 Reflex (Jacob: "a bullet time or reflex mechanic ... a camera cinematic of the player making dramatic dives"). One trigger only, so it
// fires by itself: clean shooting fills the meter, and when it is full the next shot that would have cost a badge (or being outnumbered) becomes a dive.
// First the camera is outside: the officer leaves the ground with the rounds going past, about a second. Then back behind the eye, low and rolled over,
// the world at a quarter speed and the gun at full speed. Nothing can hurt the cop until it's over.
import { THREE, S, cam, CAM, opt, rnd, clamp, glowTex, TOUCH } from './core.js';
import { snd } from './audio.js';
import { FX, sparks, muzzleLight, beam } from './fx.js';
import { rayCover3 } from './world.js';
import { copHands, twoHands, palmsMid } from './crooks.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), _a = new V3(), _b = new V3(), _c = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
/* m: the meter, 0 to 1. st: off, cine (outside), fp (first person, slow), out (getting up) */
/* fy: the height of the floor he dives on (0.13.0: the ship's deck) */
export const RX = { fy: 0, m: 0, st: 'off', t: 0, side: 1, n: 0, kills: 0, need: 12, off: new V3(), roll: 0, low: 0.7, move: null, T: 0, dur: 3.6, uses: 0, k: 0, sp: 0.26, vis: true, seen: [] };
export const reflexOn = () => RX.st !== 'off';
const C = { o: null, mx: null, act: {}, bones: {}, k: 1, gun: null, hold: {}, hips0: new V3() };
/* what he does: clip, where it starts and ends (s), how far his own travel is kept, turn off straight ahead, the ground he covers to the side (m) */
const MOVES = [
  { id: 'dive', clip: s => s > 0 ? 'dive_r' : 'dive_l', a: 0.42, b: 1.42, hang: 0.93, face: 0, cam: 'front' },
  { id: 'roll', clip: () => 'roll', a: 1.0, b: 3.0, hang: 1.62, face: 1.25, cam: 'side' },
  { id: 'dive', clip: s => s > 0 ? 'dive_r' : 'dive_l', a: 0.42, b: 1.42, hang: 0.93, face: 0.2, cam: 'back' },
  { id: 'slide', clip: () => 'slide', a: 0.2, b: 0.86, hang: 0.52, face: 0.25, cam: 'track' }];

/* 0.17.0 (Jacob: "my cinematic scenes had me jumping off the side of the train"): where the floor is narrow (a train roof, a car, a flat wagon) he never goes sideways: he slides or rolls
   straight ahead along it, starting BACK m behind where he stood so he ends up about there, and the camera stays over the same floor behind him.
   A third number from room() is the wall behind him (z): the camera stays on this side of it and he starts where he stands. trim: how far to the side he may come down (m) where the ground ends */
const NARROW = [
  { id: 'slide', clip: () => 'slide', a: 0.2, b: 0.86, hang: 0.52, face: 0, cam: 'low' },
  { id: 'roll', clip: () => 'roll', a: 1.0, b: 3.0, hang: 1.62, face: 0, cam: 'over' }], BACK = 0.8;

/* the officer, loaded once at boot; the gun is the same model the player holds */
export async function loadCop(gunScene) { const g = await opt('assets/cast/cop.glb'); if (!g) return;
  const skin = [], o = C.o = new THREE.Group(), m = g.scene; o.add(m); C.mx = new THREE.AnimationMixer(m);
  m.traverse(x => { if (x.isMesh && !x.isSkinnedMesh) return; if (x.isBone) C.bones[x.name] = x; if (!x.isMesh) return; x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; const vis = /isor/i.test(x.material.name); x.material = x.material.clone(); x.material.transparent = false; x.material.normalMap = null;
    x.material.roughness = 0.12; x.material.metalness = 0.3; if (vis) { x.material.map = null; x.material.color.setHex(0x0a3448); x.material.emissive = new THREE.Color(0x0d86b8); x.material.emissiveIntensity = 0.2; x.material.roughness = 0.08; x.material.metalness = 0.75; x.material.envMapIntensity = 2.6 } else skin.push(x.material) });
  /* 0.11.0 (Jacob: "lets review textures and the badge"): midnight blue enamel over navy weave, with the relief and shine maps the first build left out */
  const TL = new THREE.TextureLoader(), T = (n, rgb) => TL.loadAsync('assets/cast/tex/' + n + '.webp').then(t => { t.flipY = false; t.anisotropy = 8; if (rgb) t.colorSpace = THREE.SRGBColorSpace; return t }, () => null);
  const [tc, tn, tr, bc, bn] = await Promise.all([T('cop_c', true), T('cop_n'), T('cop_r'), T('badge_c', true), T('badge_n')]); BADGE.c = bc; BADGE.n = bn; if (bc) bc.flipY = true; if (bn) bn.flipY = true;
  if (tc) for (const q of skin) { q.map = tc; q.normalMap = tn; if (tn) q.normalScale.set(1.15, 1.15); q.roughnessMap = q.metalnessMap = tr; q.roughness = q.metalness = 1; q.envMapIntensity = 1.35; q.color.setRGB(0.72, 0.72, 0.8); if (q.specularColor) q.specularColor.setScalar(1); q.needsUpdate = true }
  for (const c of g.animations) C.act[c.name.split('|').pop()] = C.mx.clipAction(c);
  m.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(m, true); C.k = 1.84 / Math.max(0.1, box.max.y - box.min.y); m.scale.multiplyScalar(C.k); m.position.y = -box.min.y * C.k; m.updateMatrixWorld(true); C.y0 = m.position.y; C.m = m; C.hands = copHands(m, C.bones);
  dress(m);
  if (gunScene && C.bones.Gun) { const q = gunScene.clone(true), b = new THREE.Box3().setFromObject(q), z = b.getSize(new V3()), t = new THREE.Group(), h = new THREE.Group(); const w = C.bones.Gun.getWorldScale(new V3()).x;
    /* the model lies along x, muzzle at -x; the socket's y runs out of the fist and its z is the thumb side */
    q.position.set(-(b.max.x - z.x * 0.2), -(b.min.y + z.y * 0.55), -(b.min.z + b.max.z) / 2); q.traverse(x => { if (x.isMesh) { x.castShadow = true; x.frustumCulled = false } }); t.add(q); t.rotation.set(0, 0, 0); h.add(t); t.scale.setScalar(0.3 / z.x / w);
    t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, -1, 0), new V3(0, 0, 1), new V3(-1, 0, 0))); C.bones.Gun.add(h); C.gun = h }
  /* 0.11.0 (Jacob: "need a pistol hold"): the roll is a rifleman's. Its arms and fingers are swapped for the two-handed grip of the pistol stance, so he goes over with the pistol held in to his chest */
  if (C.act.idle) { C.act.idle.play(); C.mx.setTime(0.4); for (const n in C.bones) if (/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(n)) C.hold[n] = C.bones[n].quaternion.clone(); C.mx.stopAllAction() }
  o.visible = false; S.add(o) }
const BADGE = { c: null, n: null };
/* the force's own marks: POLICE across the back plate and a gold shield on the chest, laid on the armour where it really is */
function dress(m) { const meshes = []; m.traverse(x => { if (x.isMesh) meshes.push(x) }); const sp = C.bones.Spine2 || C.bones.Spine1; if (!sp) return;
  const at = sp.getWorldPosition(new V3()), P = [], v = new V3(); for (const x of meshes) for (let i = 0; i < x.geometry.attributes.position.count; i++) { x.getVertexPosition(i, v); v.applyMatrix4(x.matrixWorld); P.push(v.clone()) }
  const plate = (w, h, y, front, draw) => { let z = front ? -9 : 9; for (const p of P) if (Math.abs(p.x) < w * 0.42 && Math.abs(p.y - y) < h * 0.45) z = front ? Math.max(z, p.z) : Math.min(z, p.z); if (Math.abs(z) > 1) return;
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: false, alphaTest: 0.4, roughness: 0.4, metalness: 0.1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 })); q.frustumCulled = false; q.position.set(0, y, z + (front ? 0.012 : -0.012)); if (!front) q.rotation.y = Math.PI; S.add(q); q.updateMatrixWorld(true); sp.attach(q) };
  plate(0.3, 0.085, at.y + 0.1, false, (g, w, h) => { g.fillStyle = '#0c1626'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8b923'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#f4f4f0'; g.font = `${h * 0.74}px Impact,"Arial Narrow Bold",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', w / 2, h * 0.54, w * 0.9) });
  if (BADGE.c) { const w = 0.105, x0 = 0.085, y = at.y + 0.045; let z = -9; for (const p of P) if (Math.abs(p.x - x0) < w * 0.4 && Math.abs(p.y - y) < w * 0.4) z = Math.max(z, p.z); if (z < -1) return;   /* a struck metal shield over the heart, stood off the plate */
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w, 6, 6), new THREE.MeshStandardMaterial({ map: BADGE.c, normalMap: BADGE.n, alphaTest: 0.5, roughness: 0.28, metalness: 0.7, envMapIntensity: 2.6, emissive: 0xffffff, emissiveMap: BADGE.c, emissiveIntensity: 0.3, side: THREE.DoubleSide })); const g = q.geometry.attributes.position; for (let i = 0; i < g.count; i++) g.setZ(i, -((g.getX(i) / w) ** 2) * 0.03); q.geometry.computeVertexNormals();
    q.frustumCulled = false; q.castShadow = true; q.position.set(x0, y, z + 0.008); q.rotation.y = 0.22; S.add(q); q.updateMatrixWorld(true); sp.attach(q) } }
export const warmCop = on => { makeDust(); if (DUST) DUST.visible = on; if (C.o) { C.o.visible = on; C.o.position.set(2, 0, 30) } BUL.forEach(b => b.o.visible = on) };

// ---------- the rounds you can see: brass with a thin pressure wake, only while time is slow ----------
const BUL = []; let BG = null, BM = null, WG = null, WM = null;
function bullet() { let b = BUL.find(q => q.life <= 0); if (b) return b; if (BUL.length >= 14) return BUL[0];
  if (!BG) { BG = new THREE.CapsuleGeometry(0.014, 0.05, 4, 10); BG.rotateX(Math.PI / 2); BM = new THREE.MeshStandardMaterial({ color: 0xd79a4a, roughness: 0.25, metalness: 0.8, emissive: 0x6a3a10, emissiveIntensity: 0.7 }); WG = new THREE.CylinderGeometry(0.003, 0.02, 1, 10, 1, true); WG.translate(0, -0.5, 0); WG.rotateX(Math.PI / 2);
    WM = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, fog: false }) }
  const o = new THREE.Group(), w = new THREE.Mesh(WG, WM), s = new THREE.Mesh(BG, BM); o.add(s, w); o.traverse(x => x.frustumCulled = false); o.visible = false; S.add(o); b = { o, w, v: new V3(), life: 0, near: false }; BUL.push(b); return b }
for (let i = 0; i < 14; i++) bullet().life = 1; BUL.forEach(b => b.life = 0);
/* one round from a gunman toward a point, passing it */
export function slowRound(from, to, sp = 30) { const b = bullet(), f = from.clone(); from = f; b.o.position.copy(from); b.v.subVectors(to, from).normalize().multiplyScalar(sp); b.o.lookAt(_a.copy(from).add(b.v)); b.life = 1.6; b.near = false; b.d0 = 0; b.o.visible = true; sparks(from.x, from.y, from.z, 4, [1, 0.8, 0.4], 5); muzzleLight(from.x, from.y - 1.6, from.z) }
function stepRounds(dt, eye) { for (const b of BUL) { if (b.life <= 0) continue; b.life -= dt; const d = b.v.length() * dt; b.o.position.addScaledVector(b.v, dt); b.d0 += d; b.w.scale.set(1, 1, Math.min(1.5, b.d0)); if ((b.dr = (b.dr || 0) + d) > 0.42) { b.dr = 0; if (b.o.position.distanceTo(eye) < 16) ring(b.o.position, 0.03, 0.30, 0.6, 0.013) }
    if (!b.near && b.o.position.distanceTo(eye) < 2.2) { b.near = true; snd('bpass', { vol: 0.5, rate: rnd(0.8, 1.05), gap: 0.12, max: 3 }) } if (b.life <= 0) b.o.visible = false } }

// ---------- 0.11.0 (Jacob: "I like the bullet time, lets enhance the effects"): rings in the air behind every round, a wave when time catches, and dust hanging still ----------
const RIP = [], SCR = []; CAM.rip = SCR;
function ring(p, r0, r1, life, k) { if (TOUCH) return; if (RIP.length >= 40) RIP.shift(); RIP.push({ p: p.clone(), r0, r1, life, k, t: 0 }) }
/* the wake of one of the cop's own rounds, laid down along its path */
export function wake(a, b) { if (RX.k < 0.3) return; const L = Math.min(9, a.distanceTo(b)), n = 7; _a.subVectors(b, a).normalize(); for (let i = 0; i < n; i++) { ring(_b.copy(a).addScaledVector(_a, 0.7 + (L - 0.7) * (i / n) ** 1.3), 0.02, 0.16 + i * 0.03, 0.4 + i * 0.05, 0.012); RIP.length && (RIP[RIP.length - 1].t = -i * 0.022) } }
function stepRings(rdt) { SCR.length = 0; for (let i = RIP.length - 1; i >= 0; i--) { const r = RIP[i]; r.t += rdt; if (r.t >= r.life || RX.st === 'off') RIP.splice(i, 1) } if (!RIP.length) return; const f = 0.5 / Math.tan(cam.fov * Math.PI / 360);
  for (let i = RIP.length - 1; i >= 0 && SCR.length < 24; i--) { const r = RIP[i]; if (r.t < 0) continue; _a.copy(r.p).applyMatrix4(cam.matrixWorldInverse); const d = -_a.z; if (d < 0.25) continue; const u = r.t / r.life, e = 1 - (1 - u) ** 2; _b.copy(r.p).project(cam); SCR.push((r.s ||= new THREE.Vector4()).set(_b.x * 0.5 + 0.5, _b.y * 0.5 + 0.5, (r.r0 + (r.r1 - r.r0) * e) * f / d, Math.min(r.k, 0.5 * (r.r0 + (r.r1 - r.r0) * e) * f / d) * (1 - u))) } }
let DUST = null; const DN = 170;
function makeDust() { if (!TOUCH && !DUST) { const g = new THREE.BufferGeometry(), p = new Float32Array(DN * 3); for (let i = 0; i < DN * 3; i++) p[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); DUST = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 0.022, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xcfe6ff, fog: false })); DUST.frustumCulled = false; DUST.layers.set(1); S.add(DUST); DUST.userData.s = Float32Array.from({ length: DN * 3 }, () => rnd(-0.22, 0.22)) } }
function stepDust(sdt) { if (TOUCH) return; makeDust();
  const o = CAM.rx || 0; DUST.visible = o > 0.02; if (!DUST.visible) return; DUST.material.opacity = 0.6 * o; const p = DUST.geometry.attributes.position, a = p.array, v = DUST.userData.s, c = [cam.position.x, cam.position.y, cam.position.z], W = 7; for (let i = 0; i < a.length; i++) { const k = i % 3; let q = a[i] + v[i] * sdt; q = c[k] + ((((q - c[k]) / W + 0.5) % 1) + 1) % 1 * W - W / 2; a[i] = q } p.needsUpdate = true }

// ---------- starting and stopping ----------
const gunOf = (e, out) => { const g = e.c && e.c.bn && e.c.bn.Gun; return g ? g.getWorldPosition(out) : out.set(e.x, 1.3, e.z) };
/* is there room to come down on that side? */
function land(eye, right, s) { for (const f of [0.2, 0.8, 1.4, 2.0]) { _b.set(right.x * s * 2.9 + right.z * f, 0, right.z * s * 2.9 - right.x * f); const L = _b.length(); if (rayCover3(_q3.copy(eye).setY(0.45 + RX.fy), _b.divideScalar(L), L + 0.3)) return false } return true }
const _q3 = new V3();
/* men: the armed men in the fight; eye: where the cop stands; floor: its height; by: whoever forced it */
/* room: how far the floor goes to each side there, [x0, x1], or null where there is plenty */
export function startReflex(men, eye, look, by, easy, room = null, trim = 0) { RX.trim = trim; if (RX.st !== 'off') return false; RX.st = C.o ? 'cine' : 'fp'; RX.t = 0; RX.m = 0; RX.kills = 0; RX.uses++; RX.dur = easy ? 4.4 : 3.6; RX.men = men.slice(); RX.seen = RX.men; RX.vis = true; RX.sp = 0.26; RX.eye0 = eye.clone(); RX.look = Math.atan2(look.x - eye.x, eye.z - look.z);   /* 0 = straight down the rail (-z) */
  /* which way and how low: whichever spot sees the most of them, lowest first: the chest counts for more than the head */
  const E = RX.edge = room && room(eye) || null, wide = s => E ? clamp((s > 0 ? E[1] - eye.x : eye.x - E[0]) - 0.1, 0.15, 0.95) : 0.95;
  let bs = -1; const right = _c.set(Math.cos(RX.look), 0, Math.sin(RX.look)).clone(), pref = RX.uses % 2 ? 1 : -1;
  for (const s of [pref, -pref]) for (const h of [0.65, 0.9, 1.15, 1.4]) { _a.copy(eye).addScaledVector(right, s * wide(s)); _a.y = h + RX.fy; let n = E ? wide(s) - 0.95 : 0; _b.subVectors(_a, eye); const L = _b.length(); if (rayCover3(eye, _b.divideScalar(L), L + 0.25)) n -= 3; if (!E && !land(eye, right, s)) n -= 1.6;
      for (const e of men) for (const [q, w] of [[e.c.spine, 1], [e.c.zb && e.c.zb.head, 0.5]]) { if (!q) continue; q.getWorldPosition(_b).sub(_a); const l = _b.length(); if (!rayCover3(_a, _b.divideScalar(l), l - 0.3)) n += w } if (n > bs + 0.25 || bs === -1 && n >= 0) { bs = n; RX.side = s; RX.low = h } }
  if (bs < 0) { RX.side = E && wide(-pref) > wide(pref) ? -pref : pref; RX.low = 1.1 } RX.reach = wide(RX.side);
  RX.right = right; let M = E ? NARROW[(RX.uses - 1) % NARROW.length] : MOVES[(RX.uses - 1) % MOVES.length]; if (M.id === 'dive' && !land(eye, right, RX.side)) M = MOVES[1]; RX.move = M;   /* no room for a full-length leap: he rolls */ RX.fire = 0; RX.by = by || null;
  if (C.o) { const c = RX.act = C.act[M.clip(RX.side)]; C.mx.stopAllAction(); if (!c) { RX.st = 'fp' } else { c.reset(); c.setLoop(THREE.LoopOnce); c.clampWhenFinished = true; c.play(); RX.ct = M.a; C.mx.setTime(M.a); C.o.position.set(0, 0, 0); C.o.rotation.set(0, 0, 0); C.o.updateMatrixWorld(true); C.bones.Hips.getWorldPosition(C.hips0); C.hips0.y = 0;
      RX.yaw = Math.PI - RX.look - (M.face ? RX.side * M.face : 0); C.o.visible = true; placeCop() } }
  document.body.classList.add('rx'); document.body.classList.toggle('cine', RX.st === 'cine'); RIP.length = 0; ring(_a.copy(eye).addScaledVector(_b.set(Math.sin(RX.look), 0, -Math.cos(RX.look)), 2.2), 0.05, 3.4, 0.75, 0.07); snd('rxin', { vol: 0.95, det: 0, gap: 0 }); snd('sub', { vol: 0.5, gap: 0 }); return true }
/* his feet start under the eye; the clip carries him from there */
function placeCop() { _q.setFromAxisAngle(UP, RX.yaw); C.o.quaternion.copy(_q); C.o.position.copy(C.hips0).applyQuaternion(_q).negate().add(_a.set(RX.eye0.x, RX.fy, RX.eye0.z)); C.o.updateMatrixWorld(true);
  if (RX.trim) { const d = C.bones.Hips.getWorldPosition(_a).x - RX.eye0.x; C.o.position.x += d * (Math.min(1, RX.trim / 2.75) - 1); C.o.updateMatrixWorld(true) }
  if (RX.edge) { const B = RX.edge[2] === undefined ? BACK : 0; C.o.position.x -= Math.sin(RX.look) * B; C.o.position.z += Math.cos(RX.look) * B; C.o.updateMatrixWorld(true); const x = C.bones.Hips.getWorldPosition(_a).x; C.o.position.x += clamp(x, RX.edge[0] + 0.35, RX.edge[1] - 0.35) - x; C.o.updateMatrixWorld(true) } }
/* the gun arm reaches for the nearest man, whatever the legs are doing */
function aimArm(k) { const B = C.bones; if (!B.RightArm || k <= 0) return; let best = null, bd = 1e9; for (const e of RX.men) if (e.alive) { const d = Math.hypot(e.x - RX.eye0.x, e.z - RX.eye0.z); if (d < bd) { bd = d; best = e } } if (!best) return; const T = _c.set(best.x, best.D.heli ? 4.2 : (best.y || 0) + 1.25, best.z);
  for (const [n, w] of [['RightArm', 1], ['RightForeArm', 1], ['RightHand', 1]]) { const b = B[n]; b.updateWorldMatrix(true, false); b.getWorldPosition(_a); _a.subVectors(T, _a).normalize(); b.getWorldQuaternion(_q); _b.set(0, 1, 0).applyQuaternion(_q); _q2.setFromUnitVectors(_b, _a); _q2.multiply(_q); b.parent.getWorldQuaternion(_q).invert(); _q.multiply(_q2); b.quaternion.slerp(_q, k * w) } }
const FLOOR = [['Hips', 0.15], ['Spine2', 0.16], ['Head', 0.13], ['LeftLeg', 0.08], ['RightLeg', 0.08], ['LeftFoot', 0.08], ['RightFoot', 0.08], ['LeftToeBase', 0.03], ['RightToeBase', 0.03], ['LeftForeArm', 0.07], ['RightForeArm', 0.07], ['LeftHand', 0.05], ['RightHand', 0.05], ['LeftUpLeg', 0.12], ['RightUpLeg', 0.12], ['LeftArm', 0.09], ['RightArm', 0.09]];
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
export const CINE = 1.35;
function toFP() { RX.st = 'fp'; RX.t = 0; RX.dry = 0; RX.vis = true; RX.sp = 0.26; if (C.o) C.o.visible = false; document.body.classList.remove('cine'); cam.fov = RX.fov0 || cam.fov; cam.updateProjectionMatrix(); _b.set(Math.sin(RX.look), 0, -Math.cos(RX.look)); ring(_a.copy(RX.eye0).addScaledVector(_b, 3), 0.05, 2.6, 0.6, 0.06) }
/* the trigger cuts the cinematic short */
export function skipCine() { if (RX.st === 'cine' && RX.t > 0.45) toFP() }
export function resetReflex(full = true) { RX.st = 'off'; RX.off.set(0, 0, 0); RX.roll = 0; RX.k = 0; CAM.slow = 1; if (full) { RX.m = 0; RX.uses = 0 } if (C.o) C.o.visible = false; RIP.length = SCR.length = 0; for (const b of BUL) { b.life = 0; b.o.visible = false } document.body.classList.remove('rx', 'cine') }

// ---------- each frame (real time), before the view: the speed of the world and where the eye is ----------
export function stepReflex(rdt, left) { if (RX.st === 'off') { CAM.slow = 1; RX.k = 0; return } RX.t += rdt; const t = RX.t;
  if (RX.st === 'cine') { CAM.slow = 0.13; RX.k = 1; if (t >= CINE) toFP();
    /* everyone still up lets fly at where he was */
    RX.fire -= rdt; if (RX.fire <= 0 && t < CINE - 0.25) { RX.fire = rnd(0.12, 0.2); const m = RX.men.filter(e => e.alive && !e.D.heli); const e = m[(Math.random() * m.length) | 0]; if (e && e.D.alien) { palmsMid(e, _a); _b.set(RX.eye0.x + RX.side * -1.1 + rnd(-0.4, 0.4), rnd(0.9, 1.75) + RX.fy, RX.eye0.z); beam(_a.toArray(), _b.toArray(), e.D.neon, 0.22, 0.18); snd('beam', { vol: 0.5, rate: 0.6, x: e.x, z: e.z, gap: 0.08 }) } else if (e) { gunOf(e, _a); slowRound(_a, _b.set(RX.eye0.x + rnd(-0.5, 0.5), rnd(0.9, 1.75) + RX.fy, RX.eye0.z), 46); snd('cgun', { vol: 0.6, rate: 0.55, x: e.x, z: e.z, gap: 0.05 }) } } }
  else if (RX.st === 'fp') { RX.sp += ((RX.vis ? 0.26 : 0.9) - RX.sp) * Math.min(1, rdt * 7); CAM.slow = RX.sp;   /* nobody in view to shoot: time picks up until there is */ RX.k = 1; const u = t / RX.dur, f = sm(0, 0.42, t); RX.off.copy(RX.right).multiplyScalar(RX.side * Math.min(RX.reach ?? 0.95, 0.55 + 0.4 * f)); RX.off.y = -(1.62 - 1.12) * (1 - f) - (1.62 - RX.low) * f; RX.roll = -RX.side * (0.08 - 0.05 * sm(0.1, 0.5, t));
    RX.dry = RX.vis ? 0 : (RX.dry || 0) + rdt; const dry = u < 1 && RX.dry > 0.8;   /* nobody left to shoot: up you get, and most of what is left goes back in the meter */
    if (u >= 1 || dry || !left && t > 0.7) { if (u < 1) RX.m = 0.7 * (1 - u); RX.dry = 0; RX.st = 'out'; RX.t = 0; RX.o0 = RX.off.clone(); RX.r0 = RX.roll; snd('rxout', { vol: 0.8, det: 0, gap: 0 }) } }
  else { const k = sm(0, 0.55, t); CAM.slow = RX.sp + (1 - RX.sp) * k; RX.k = 1 - k; RX.off.copy(RX.o0).multiplyScalar(1 - k); RX.roll = RX.r0 * (1 - k); if (t >= 0.55) { const n = RX.kills; resetReflex(false); RX.done = n } } }
/* after the view, while the camera is outside */
/* hit stars draw over the body they land on; from outside, a star behind the officer must stay behind the officer */
const starDepth = on => { for (const k of ['burst', 'impact', 'arm']) if (FX[k]) FX[k].mesh.material.depthTest = on };
export function stepCine(rdt, sdt, fov) { starDepth(RX.st === 'cine'); stepRounds(sdt, cam.position); if (RX.st === 'cine') outside(rdt, fov); stepRings(rdt); stepDust(sdt) }
function outside(rdt, fov) { RX.fov0 = fov; const M = RX.move, t = RX.t, u = clamp(t / CINE, 0, 1);
  /* the clip runs quick off the ground and hangs at the top of the leap */
  const near = Math.exp(-(((RX.ct - M.hang) / ((M.b - M.a) * 0.24)) ** 2)), base = (M.b - M.a) / CINE; RX.ct = Math.min(M.b, RX.ct + rdt * base * (1.75 - 1.25 * near)); C.mx.setTime(RX.ct); if (M.id === 'roll') for (const n in C.hold) C.bones[n].quaternion.copy(C.hold[n]); placeCop(); if (M.id === 'roll') twoHands(C.m, C.bones, C.hands); else if (C.hands) for (const [n, q] of C.hands.Right.J) C.bones[n].quaternion.copy(q); aimArm(sm(0, 0.3, u) * (M.id === 'roll' ? 0 : 0.95)); C.o.updateMatrixWorld(true);
  /* nothing of him goes through the floor: lifted by whatever sinks the most */
  { let up = 0; for (const [n, r] of FLOOR) { const b = C.bones[n]; if (b) up = Math.max(up, r + RX.fy - b.getWorldPosition(_a).y) } if (up > 0) { C.o.position.y += up; C.o.updateMatrixWorld(true) } }
  const h = C.bones.Hips.getWorldPosition(_a).clone(), fw = _b.set(Math.sin(RX.look), 0, -Math.cos(RX.look)).clone(), s = RX.side, P = new V3(), L = new V3().copy(h);
  /* three ways to see it, always looking on toward the gunmen: from behind and rising, beside him, and right down on the ground */
  if (M.cam === 'low') P.copy(RX.eye0).setY(RX.fy + 0.62 + 0.3 * u).addScaledVector(fw, -2.25 + 0.7 * u).addScaledVector(RX.right, -s * 0.3 + s * 0.5 * u);
  else if (M.cam === 'over') P.copy(RX.eye0).setY(RX.fy + 1.75 - 0.75 * u).addScaledVector(fw, -2.1 + 0.3 * u).addScaledVector(RX.right, s * (0.35 - 0.2 * u));
  else if (M.cam === 'track') P.copy(h).setY(RX.fy + 0.42).addScaledVector(fw, -1.0 + 0.5 * u).addScaledVector(RX.right, s * (2.45 - 0.4 * u));
  else if (M.cam === 'back') P.copy(RX.eye0).setY(RX.fy + 0.75 + 0.35 * u).addScaledVector(fw, -2.3 + 0.7 * u).addScaledVector(RX.right, s * (-0.7 + 1.5 * u));
  else if (M.cam === 'side') P.copy(RX.eye0).setY(RX.fy + 1.15 - 0.45 * u).addScaledVector(fw, -1.9).addScaledVector(RX.right, s * (2.0 - 0.7 * u));
  else if (M.cam === 'front') { P.copy(RX.eye0).setY(RX.fy + 0.7 - 0.25 * u).addScaledVector(fw, -0.75 - 0.35 * u).addScaledVector(RX.right, s * (3.5 - 0.35 * u)) }
  else P.copy(RX.eye0).setY(RX.fy + 0.32 + 0.2 * u).addScaledVector(fw, -2.1 + 0.5 * u).addScaledVector(RX.right, s * (1.7 - 0.9 * u));
  L.addScaledVector(fw, M.cam === 'front' || M.cam === 'track' ? 0.6 : 1.4); L.y = RX.fy + Math.max(0.55, (L.y - RX.fy) * 0.75 + 0.35);
  if (RX.edge) { P.x = clamp(P.x, RX.edge[0] + 0.2, RX.edge[1] - 0.2); if (RX.edge[2] !== undefined && P.z > RX.edge[2]) { P.y += (P.z - RX.edge[2]) * 0.35; P.z = RX.edge[2] } }
  /* never through a wall or a crate */
  _c.subVectors(P, _a.set(RX.eye0.x, 1.2 + RX.fy, RX.eye0.z)); const l = _c.length(), hit = rayCover3(_a, _c.divideScalar(l), l + 0.4); if (hit) P.copy(_a).addScaledVector(_c, Math.max(0.9, hit.t - 0.4));
  cam.position.copy(P); cam.lookAt(L); cam.rotateZ(-s * (0.02 + 0.04 * u)); cam.fov = fov * (1.12 - 0.1 * u); cam.updateProjectionMatrix(); cam.updateMatrixWorld() }
/* clean shooting fills the meter */
export function charge(n, easy) { if (RX.st !== 'off') return false; const f = RX.m < 1; RX.m = Math.min(1, RX.m + n / (easy ? 9 : RX.need)); return f && RX.m >= 1 }
export { C as COP };
