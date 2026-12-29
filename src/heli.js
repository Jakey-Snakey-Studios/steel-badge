// Steel Badge, Episode 2 boss: the syndicate's gunship over the helipad. Fair by the same rules as the crooks: it only fires when it is on
// screen, a ring closes on whatever is about to fire first, and shooting that part breaks the attack.
//   gun run: the ring closes on the chin gun; three hits on it (two on Easy) break the burst
//   rockets: two come off the pylons in a slow arc and can be shot out of the air like a firebomb
//   between attacks the engines glow and take double damage; at half health they burn, and it comes back harder
import { THREE, S, cam, rnd, clamp, hitStop, shake, CLOCK, CAM } from './core.js';
import { FX, airBlast, explosion, carBlast, sparks, flash, shockwave } from './fx.js';
import { snd, strike, loopSnd, duck } from './audio.js';
import { ST } from './stage.js';
import { newFlight, fly, knock, enterPath, ENTER, PIVOT } from './flight.js';
import { towerHeli, towerRotor, OX } from './tower.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export const H = { on: false, e: null, st: 'off', t: 0, hook: {}, p: new V3(), v: new V3(), yaw: 0, pit: 0, rol: 0, rk: [], ring: 0, need: 0, flash: 0, n: 0, spin: 0, easy: false, muz: 0, loop: null };
export const heliHooks = h => H.hook = h;
/* 0.16.0: another machine can stand in for the gunship (the armored truck, collector.js): it answers the same calls */
export const ALT = { b: null };
/* parts in the model's own metres (nose +z): centre, radius, damage */
const PARTS = [['gun', 0, 0.55, 5.9, 0.62, 1], ['cock', 0, 1.75, 4.0, 0.95, 1], ['engL', -0.75, 2.55, 0.1, 0.62, 2], ['engR', 0.75, 2.55, 0.1, 0.62, 2], ['body', 0, 1.6, 1.4, 1.15, 1], ['back', 0, 1.7, -1.6, 0.95, 1], ['tail', 0, 1.9, -5.2, 0.7, 1], ['podL', -1.4, 1.2, 0.8, 0.5, 1], ['podR', 1.4, 1.2, 0.8, 0.5, 1]];
const at = (k, out) => { const p = PARTS.find(p => p[0] === k); return out.set(p[1], p[2], p[3]).applyQuaternion(H.o.quaternion).add(H.o.position) };
export const heliPart = (k, out) => ALT.b ? ALT.b.part(k, out) : at(k, out);
/* the hover marks over and beyond the pad: x from the centre line, y, z */
const MARKS = [[0, 3.4, -104], [-4.6, 3.9, -105.5], [4.4, 3.6, -105], [-2.4, 2.9, -102.8], [3.0, 4.4, -106]];

export function startHeli(easy) { const h = towerHeli(); if (!h) return null; H.o = h.o; H.main = h.main; H.tail = h.tail; H.on = true; H.easy = easy; H.st = 'enter'; H.t = 0; H.n = 0; H.mk = 0; H.rage = false; H.flash = 0; H.ring = 0; H.fall = 0; clearRockets(); H.p.set(OX + 15, -9, -132); H.v.set(0, 0, 0); H.yaw = -0.5; H.pit = H.rol = 0; H.f = Object.assign(newFlight(), { x: OX + 15, y: -9, z: -132, yaw: -0.5 }); H.o.visible = true; H.o.rotation.order = 'YXZ';
  H.e = { D: { boss: true, score: 20000, heli: true }, hp: easy ? 60 : 90, max: easy ? 60 : 90, x: H.p.x, y: 0, z: H.p.z, alive: true, c: { zb: {} }, heli: true }; if (!H.loop) H.loop = loopSnd('rotor', 0); return H.e }
export function resetHeli() { if (ALT.b) { ALT.b.reset(); H.on = false; H.st = 'off'; H.e = null; H.ring = 0; return } H.on = false; H.st = 'off'; H.e = null; clearRockets(); if (H.o) H.o.visible = false; if (H.loop) { H.loop.stop(); H.loop = null } }
function clearRockets() { for (const r of H.rk) S.remove(r.o); H.rk.length = 0 }
/* a continue: it backs off and starts over */
export function calmHeli() { if (ALT.b) return ALT.b.calm(); if (H.on && H.st !== 'down' && H.st !== 'enter') { clearRockets(); H.ring = 0; next('hover'); H.t = -1 } }
export const rocketsUp = () => H.rk.length;

// ---------- shooting it ----------
/* the nearest part along a ray, or a rocket; the same shape pickStage returns */
export function pickHeli(o, d, maxT, k = 1) { if (ALT.b) return ALT.b.pick(o, d, maxT, k); if (!H.on || H.st === 'down') return null; let best = null;
  for (const r of H.rk) { _a.subVectors(r.p, o); const t = _a.dot(d); if (t < 0.2 || t > maxT) continue; const q = Math.max(0.3, t * 0.02) * k; if (_a.lengthSq() - t * t < q * q && (!best || t < best.t)) best = { t, heli: true, rocket: r } }
  if (best) return best;
  for (const p of PARTS) { _a.set(p[1], p[2], p[3]).applyQuaternion(H.o.quaternion).add(H.o.position).sub(o); const t = _a.dot(d); if (t < 1 || t > maxT) continue; const q = p[4] * k, m = _a.lengthSq() - t * t; if (m > q * q) continue; const s = t - Math.sqrt(q * q - m), w = s - (p[0] === 'gun' && H.st === 'gun' ? 3 : /^eng/.test(p[0]) ? 0.6 : 0); if (!best || w < best.w) best = { t: s, w, heli: true, part: p } }
  return best }
export function hitHeli(q, o, d) { if (ALT.b) return ALT.b.hit(q, o, d); const x = o.x + d.x * q.t, y = o.y + d.y * q.t, z = o.z + d.z * q.t;
  if (q.rocket) { popRocket(q.rocket, true); return }
  const e = H.e, eng = /^eng/.test(q.part[0]); sparks(x, y, z, eng ? 16 : 9, eng ? [1, 0.6, 0.25] : [1, 0.85, 0.5], 9); strike('metal', x, z); if (eng) { snd('hitcar', { vol: 0.6, x, z, gap: 0.05 }); for (let i = 0; i < 3; i++) FX.fire.add({ x, y, z, vx: rnd(-1, 1), vy: rnd(0.5, 2), vz: rnd(-1, 1), life: rnd(0.2, 0.4), s0: 0.5, s1: 0.1, c: [1, 0.7, 0.4], a0: 0.9, a1: 0 }) }
  /* a pistol round does not rock four tons: only the big moments do */ H.f.wr += rnd(-0.02, 0.02);
  if (H.st === 'gun' && q.part[0] === 'gun' && --H.need <= 0) { H.st = 'reel'; H.t = 0; H.ring = 0; knock(H.f, H.f.x > OX ? 1 : -1, 1.5); snd('hitcar', { vol: 0.9 }); hitStop(0.05); flash(x, y, z, 6, 0.2, 0xffb060, 10); H.hook.onBreak && H.hook.onBreak() }
  e.hp -= q.part[5]; H.hook.onHit && H.hook.onHit(e);
  if (!H.rage && e.hp < e.max * 0.5) { H.rage = true; at('engL', _b); explosion(_b.x, _b.z, 0.001, { loud: false }); airBlast({ x: _b.x, y: _b.y, z: _b.z, life: 0.7, s0: 3, s1: 4, r: 0, f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); snd('drumboom', { vol: 0.9 }); shake(0.3); H.st = 'reel'; H.t = -0.6; H.ring = 0; knock(H.f, H.f.x > OX ? 1 : -1, 2.2); H.hook.onRage && H.hook.onRage() }
  if (e.hp <= 0 && e.alive) { e.alive = false; e.hp = 0; H.st = 'down'; H.t = 0; H.ring = 0; clearRockets(); H.fall = 0; H.spin = 0; hitStop(0.09); shake(0.5); carBlast(H.p.x, H.p.z, 0.001); airBlast({ x: H.p.x, y: H.p.y + 2, z: H.p.z, life: 0.9, s0: 5, s1: 7, r: 0, f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); snd('carboom', { vol: 1 }); H.hook.onDown && H.hook.onDown(e) } }

// ---------- rockets ----------
let RG = null; function rocketMesh() { if (!RG) { const m = new THREE.MeshStandardMaterial({ color: 0x3a3d3a, roughness: 0.5, metalness: 0.4 }), y = new THREE.MeshStandardMaterial({ color: 0xb8902a, roughness: 0.5 }); RG = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 14), m), n = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 14), y); n.position.y = 0.6; RG.add(b, n); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.012), m); f.position.y = -0.4; f.rotation.y = i * Math.PI / 4 * 2; RG.add(f) } RG.traverse(o => { if (o.isMesh) o.castShadow = true }) } return RG.clone(true) }
export const warmRocket = () => rocketMesh();
function rocket(side) { at(side < 0 ? 'podL' : 'podR', _a); const o = rocketMesh(); S.add(o); _b.set(1, 0, 0).applyQuaternion(cam.quaternion); const to = cam.position.clone().addScaledVector(_b, side * 0.14).add(new V3(0, -0.08, 0)); to.addScaledVector(_c.subVectors(_a, to).normalize(), 1.2);   /* 0.10.0: straight at the visor and burst just short of it: aimed past his shoulder, each one was off the screen for its last 0.3 s */
  H.rk.push({ o, p: _a.clone(), a: _a.clone(), m: _a.clone().lerp(to, 0.45).add(new V3(side * rnd(1.3, 2.2), rnd(1.2, 2.0), 0)), b: to, t: 0, T: H.easy ? 3.0 : H.rage ? 2.1 : 2.4, acc: 0 });
  snd('rocketgo', { vol: 0.8, x: _a.x, z: _a.z, gap: 0.05 }); for (let i = 0; i < 8; i++) FX.puff.add({ x: _a.x, y: _a.y, z: _a.z, vx: rnd(-1, 1), vy: rnd(-.5, .8), vz: rnd(-3, -1), life: rnd(0.5, 1), s0: 0.5, s1: 1.8, c: [0.8, 0.78, 0.75], a0: 0.5, a1: 0, drag: 2 }) }
function popRocket(r, shot) { const i = H.rk.indexOf(r); if (i < 0) return; H.rk.splice(i, 1); S.remove(r.o); const { x, y, z } = r.p; airBlast({ x, y, z, life: 0.36, s0: 3, s1: 4.2, r: rnd(-.3, .3), f0: 0, f1: 9, a0: 1, a1: 0, fade: 0.45 });   /* 0.10.0: only the hot start of the flipbook: its later frames were a flat red ball against the sky */
  FX.flashS.add({ x, y, z, life: 0.09, s0: 3.2, s1: 4.4, c: [1, 0.95, 0.85], a0: 1, a1: 0 });
  for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28), u = rnd(0.4, 1); FX.puff.add({ x: x + Math.cos(a) * 0.35, y: y + Math.sin(a) * 0.35, z: z + rnd(0, .3), vx: Math.cos(a) * 3.2 * u, vy: Math.sin(a) * 3.2 * u + 0.5, vz: rnd(-.5, .5), life: i < 4 ? rnd(0.22, 0.38) : rnd(0.7, 1.2), s0: 0.7, s1: i < 4 ? 1.7 : 2.3, c: i < 4 ? [0.95, 0.5, 0.2] : [0.3, 0.28, 0.27], a0: 0.75, a1: 0, drag: 3.2, vr: rnd(-1, 1), fade: 0.15 }) }
  for (let i = 0; i < 8; i++) { const a = rnd(0, 6.28), u = rnd(3, 8); FX.lines.add({ p: [x, y, z], v: [Math.cos(a) * u, Math.sin(a) * u + 2, rnd(-2, 2)], len: 0.1, grav: 8, life: rnd(0.5, 1), w: 0.05, c: [1, 0.6, 0.2] }) }
   FX.glow.add({ x, y, z, life: 0.3, s0: 5, s1: 3, c: [1, 0.55, 0.2], a0: 0.6, a1: 0 }); sparks(x, y, z, 16, [1, 0.75, 0.35], 10); flash(x, y, z, 7, 0.25, 0xff9a4a, 12); snd('drumboom', { vol: shot ? 0.7 : 1, x, z, gap: 0.03 }); hitStop(shot ? 0.04 : 0); shake(shot ? 0.12 : 0.4); if (shot) H.hook.onRocket && H.hook.onRocket() }

// ---------- each frame ----------
const onScreen = v => { _c.copy(v).project(cam); return _c.z < 1 && Math.abs(_c.x) < 0.86 && Math.abs(_c.y) < 0.86 };
export function stepHeli(dt) { if (!H.on) return; if (ALT.b) return ALT.b.step(dt); const e = H.e; H.t += dt; const rate = H.rage ? 1.3 : 1;
  /* 0.11.0 (Jacob: "blades should be spinning fast"): smeared discs carry the speed, the blades themselves only show through when time slows or the rotor is failing; slow motion slows them far less than everything else */
  { const sl = CAM.slow || 1, rt = dt / Math.max(0.2, Math.sqrt(sl)), fail = H.st === 'down', b = fail ? 0.55 : 0.22 + 0.30 * (CAM.rx || 0); if (H.main) H.main.rotation.y -= rt * (fail ? 13 : 31); if (H.tail) H.tail.rotation.x += rt * 47; towerRotor(b, fail ? 0.5 : 1 - 0.25 * (CAM.rx || 0)) }
  const m = MARKS[H.mk % MARKS.length], f = H.f; if (H.st === 'down') return down(dt);
  /* 0.11.1 (Jacob: "is this helicopter moving like an actual helicopter?"): it used to slide about on springs and rock on its skids. Now the lean is what moves it (flight.js), and between slides it holds a hover with only a slow drift */
  if (H.st === 'enter') { const g = enterPath(H.t); _g.x = OX + g.x; _g.y = g.y; _g.z = g.z; fly(f, _g, facing(), ENTER, dt); if (H.t > 4.8) next('hover') }
  else { _g.x = OX + m[0] * (H.easy ? 0.8 : 1) + Math.sin(CLOCK.t * 0.37) * 0.35; _g.y = m[1] + Math.sin(CLOCK.t * 0.53) * 0.18; _g.z = m[2] + Math.sin(CLOCK.t * 0.29) * 0.3; fly(f, _g, facing(), H.st === 'gun' || H.st === 'burst' ? AIM : HOVER, dt) }
  H.p.set(f.x, f.y, f.z); H.v.set(f.vx, f.vy, f.vz); H.yaw = f.yaw; H.pit = f.pit + 0.05; H.rol = f.rol;
  if (H.st === 'hover' && H.t > (H.rage ? 1.3 : 2.0)) { at('gun', _b); if (onScreen(_b)) next(H.n++ % 3 === 2 || (H.rage && H.n % 2) ? 'rockets' : 'gun') }
  else if (H.st === 'gun') { H.T = (H.easy ? 2.9 : 1.9) / rate; H.ring = clamp(H.t / H.T, 0, 1); if (H.t > 0.25 && H.t - dt <= 0.25) snd('dcharge', { vol: 0.4, rate: 1.5 }); if (H.t >= H.T) { H.ring = 0; H.st = 'burst'; H.t = 0; H.hit = false } }
  else if (H.st === 'burst') { H.muz -= dt; if (H.muz <= 0) { H.muz += 0.06; at('gun', _b); _b.addScaledVector(_c.set(0, 0, 1).applyQuaternion(H.o.quaternion), 0.8); FX.glow.add({ x: _b.x, y: _b.y, z: _b.z, life: 0.05, s0: 1.7, s1: 0.8, c: [1, 0.75, 0.35], a0: 1, a1: 0.4 }); flash(_b.x, _b.y, _b.z, 5, 0.06, 0xffc070, 12); snd('rifle', { vol: 0.75, rate: 0.72, x: _b.x, z: _b.z, gap: 0.03, len: 0.16, max: 8 });
      const s = rnd(-1.6, 1.6), T = [cam.position.x + s, cam.position.y + rnd(-1.1, 0.7), cam.position.z + 0.4]; FX.lines.add({ A: [_b.x, _b.y, _b.z], B: T, life: 0.07, w: 0.05, c: [1, 0.8, 0.45], slide: true }); const gx2 = cam.position.x + rnd(-2.5, 2.5), gz2 = cam.position.z - rnd(1.2, 6); sparks(gx2, 0.05, gz2, 5, [0.9, 0.8, 0.6], 6); FX.puff.add({ x: gx2, y: 0.1, z: gz2, vy: rnd(1, 2), life: 0.5, s0: 0.2, s1: 0.9, c: [0.7, 0.67, 0.62], a0: 0.5, a1: 0 }) }
    if (!H.hit && H.t > 0.18) { H.hit = true; H.hook.onShot && H.hook.onShot() } if (H.t > 0.75) next('hover') }
  else if (H.st === 'rockets') { const n = H.rage && !H.easy ? 3 : 2; for (let i = 0; i < n; i++) { const t = 0.5 + i * 0.42; if (H.t >= t && H.t - dt < t) rocket(i % 2 ? 1 : -1) } if (H.t > 0.5 + n * 0.42 && !H.rk.length) next('hover') }
  else if (H.st === 'reel') { if (H.t > 1.5) next('hover') }
  pose(); smoke(dt);
  for (const r of H.rk.slice()) { r.t += dt; const k = r.t / r.T; if (k >= 1) { popRocket(r, false); snd('sub', { vol: 0.6 }); H.hook.onRocketHit && H.hook.onRocketHit(); continue } const u = 1 - k; _b.copy(r.p); r.p.set(0, 0, 0).addScaledVector(r.a, u * u).addScaledVector(r.m, 2 * u * k).addScaledVector(r.b, k * k); r.o.position.copy(r.p); _c.subVectors(r.p, _b); if (_c.lengthSq() > 1e-8) r.o.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _c.normalize());
    if ((r.acc += dt) > 0.016) { r.acc = 0; FX.fire.add({ x: _b.x, y: _b.y, z: _b.z, life: 0.16, s0: 0.42, s1: 0.12, c: [1, 0.8, 0.5], a0: 1, a1: 0 }); FX.puff.add({ x: _b.x, y: _b.y, z: _b.z, vx: rnd(-.2, .2), vy: rnd(-.1, .3), vz: rnd(-.2, .2), life: rnd(0.6, 1.1), s0: 0.22, s1: 0.95, c: [0.86, 0.83, 0.8], a0: 0.42, a1: 0 }) } }
  e.x = H.p.x; e.z = H.p.z; if (H.loop) H.loop.vol(clamp(1.25 - Math.hypot(H.p.x - cam.position.x, H.p.z - cam.position.z) / 60, 0.1, 0.8), clamp((H.p.x - cam.position.x) / 20, -0.6, 0.6)) }
function next(st) { H.st = st; H.t = 0; if (st === 'hover') H.mk++; if (st === 'gun') { H.need = H.easy ? 2 : 3 } }
/* the body hangs from the rotor, so it leans about a point under the mast; H.p is where its skids would be if it were level */
function pose() { H.o.rotation.set(H.pit, H.yaw, H.rol); const k = H.fall ? 0 : PIVOT; H.o.position.set(0, -k, 0).applyQuaternion(H.o.quaternion).add(H.p); H.o.position.y += k }
const _g = { x: 0, y: 0, z: 0 }, HOVER = { top: 4.2, lean: 0.27 }, AIM = { top: 2.2, lean: 0.16 }, facing = () => Math.atan2(cam.position.x - H.p.x, cam.position.z - H.p.z);
let sm = 0, dw = 0;
function smoke(dt) { /* burning engines once it is hurt, and the downwash kicking grit off the roof */
  if (H.e.hp < H.e.max * 0.5 && (sm -= dt) <= 0) { sm = 0.05; at(Math.random() < 0.5 ? 'engL' : 'engR', _b); FX.smoke.add({ x: _b.x, y: _b.y, z: _b.z, vx: rnd(-.5, .5) - H.v.x * 0.2, vy: rnd(0.6, 1.6), vz: rnd(-2, -0.6), life: rnd(1, 1.9), s0: 0.6, s1: 2.8, c: [0.16, 0.15, 0.15], a0: 0.6, a1: 0, vr: rnd(-.4, .4) }); if (Math.random() < 0.6) FX.fire.add({ x: _b.x, y: _b.y, z: _b.z, vx: rnd(-.3, .3), vy: rnd(0.4, 1.2), vz: rnd(-1.6, -.4), life: rnd(0.25, 0.45), s0: 0.7, s1: 0.2, c: [1, 0.72, 0.4], a0: 0.95, a1: 0, vr: rnd(-2, 2) }) }
  if (H.p.y > 1 && H.p.y < 9 && (dw -= dt) <= 0) { dw = 0.05; const a = rnd(0, 6.28), r = rnd(3, 7), x = H.p.x + Math.cos(a) * r, z = Math.max(-122, H.p.z) + Math.sin(a) * r * 0.7; FX.puff.add({ x, y: 0.4, z, vx: Math.cos(a) * rnd(4, 8), vy: rnd(0.1, 0.7), vz: Math.sin(a) * rnd(4, 8), life: rnd(0.5, 1), s0: 0.7, s1: 2.6, c: [0.78, 0.74, 0.7], a0: 0.2, a1: 0, drag: 1.4 }) } }
/* the end: it loses its tail, winds up into a spin, and comes down on its own pad */
function down(dt) { const t = H.t; if (H.fall < 2) { H.spin += dt * (t < 0.4 ? 3 : 4.4); H.yaw += H.spin * dt; H.v.x *= Math.exp(-dt); H.v.y = H.fall ? 0 : H.v.y - dt * (t < 0.7 ? -1.4 : 6.5); H.v.x += (OX + 1.5 - H.p.x) * dt * 0.9; H.v.z += (-110 - H.p.z) * dt * 0.9; H.p.addScaledVector(H.v, dt); /* it slumps over as the spin takes hold, a slow conical roll, not a shake */ const w = Math.min(1, t / 0.8); H.rol += (Math.sin(t * 2.6) * 0.24 * w - H.rol) * Math.min(1, dt * 4); H.pit += (0.14 + Math.cos(t * 2.6) * 0.12 * w - H.pit) * Math.min(1, dt * 4) }
  if ((sm -= dt) <= 0) { sm = 0.03; at('back', _b); FX.smoke.add({ x: _b.x, y: _b.y, z: _b.z, vx: rnd(-1, 1), vy: rnd(0.8, 2.2), vz: rnd(-1, 1), life: rnd(1.2, 2.2), s0: 1, s1: 3.6, c: [0.12, 0.11, 0.11], a0: 0.65, a1: 0, vr: rnd(-.4, .4) }); FX.fire.add({ x: _b.x, y: _b.y, z: _b.z, vx: rnd(-1, 1), vy: rnd(0.5, 2), vz: rnd(-1, 1), life: rnd(0.3, 0.6), s0: 1.2, s1: 0.3, c: [1, 0.7, 0.38], a0: 1, a1: 0, vr: rnd(-2, 2) }) }
  if (!H.fall && H.p.y <= 0.25) { H.fall = 2; H.p.y = 0.1; H.rol = 0.34; H.pit = 0.1; H.v.set(0, 0, 0); if (H.main) H.main.visible = false; carBlast(H.p.x, H.p.z, 1.9); explosion(H.p.x - 2, H.p.z + 1, 1.3, { loud: false }); shockwave(H.p.x, H.p.z, 9); snd('carboom', { vol: 1 }); snd('sub', { vol: 1, gap: 0 }); shake(0.8); hitStop(0.08); duck(0.3, 1.6); H.hook.onCrash && H.hook.onCrash(); if (H.loop) { H.loop.stop(); H.loop = null }
    for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), s = rnd(3, 11); FX.chunks.add({ x: H.p.x, y: 1.4, z: H.p.z, vx: Math.cos(a) * s, vy: rnd(4, 10), vz: Math.sin(a) * s, s: [rnd(0.08, 0.25), rnd(0.02, 0.06), rnd(0.3, 1.1)], col: DARK, life: rnd(3, 5) }) } }
  pose() }
const DARK = new THREE.Color(0x26282a);
