// Steel Badge, Episode 3 boss: The Collector, the syndicate's armored truck, brought to life. The rules are truck.js (tested on their own in
// tools/qa/ep3check.mjs); this file moves the model, draws the shots and the damage, and answers the same calls as the gunship (heli.js ALT),
// so the rings, the powered rounds, the reflex dive and the health bar work on both.
import { THREE, S, cam, rnd, clamp, hitStop, shake, CLOCK } from './core.js';
import { FX, airBlast, explosion, carBlast, sparks, flash, shockwave } from './fx.js';
import { entering, weakShown } from './scenes.js';
import { snd, strike, loopSnd, duck } from './audio.js';
import { H, ALT } from './heli.js';
import { newTruck, stepTruck, hitTruck, PARTS3, COME } from './truck.js';
import { lineTruck, OX3 } from './line.js';
import { spawnCrook, crooksLeft } from './crooks.js';
import { rigWheels, sway, roll, still } from './drive.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), SC = 1.18, UP = new V3(0, 1, 0);
let T = null, O = null, loop = null, muz = 0, burst = 0, from = 'portF', sm = 0, fall = 0, lz = 0, lx = 0, rock = 0, rv = 0, gun = null;
const at = (k, out) => { const p = PARTS3[k] || PARTS3.side; return out.set(p[0] * SC, p[1] * SC, p[2] * SC).applyAxisAngle(UP, T.yaw).add(_c.set(OX3 + T.x, 0, T.z)) };
/* the roof gun, which rises at half health: a steel ring, a shield and twin barrels on the truck's own paint */
function roofGun() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.45, metalness: 0.7 }), d = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.4, metalness: 0.8 }), add = (geo, mat, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o) };
  add(new THREE.CylinderGeometry(0.42, 0.46, 0.16, 28), m, 0, 0.08, 0); add(new THREE.BoxGeometry(0.9, 0.5, 0.05), m, 0, 0.45, 0.28, -0.18); add(new THREE.BoxGeometry(0.3, 0.26, 0.6), m, 0, 0.42, -0.05); for (const x of [-0.11, 0.11]) add(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 14), d, x, 0.45, 0.72, Math.PI / 2); return g }

export function startTruck(easy) { O = lineTruck(); if (!O) return null; ALT.b = BOSS; fall = 0; rock = rv = 0; burst = 0; T = newTruck(easy, on); O.visible = true; O.scale.setScalar(SC); lx = T.x; lz = T.z; const D = O.userData.drive || (O.userData.drive = rigWheels(O, /^Wheel.?back/)); still(D); BOSS.v = BOSS.lat = 0; BOSS.yw = T.yaw; if (!gun) { gun = roofGun(); D.body.add(gun) } gun.visible = false; gun.position.set(0, 2.62 - 0.6, -0.3); restore();
  Object.assign(H, { on: true, easy, st: 'enter', t: 0, n: 0, rage: false, ring: 0 }); H.rk.length = 0; H.p.set(OX3 + T.x, 1.4, T.z); H.e = { D: { boss: true, score: 25000, heli: true, truck: true }, hp: T.hp, max: T.max, x: H.p.x, y: 0, z: H.p.z, alive: true, c: { zb: {} }, heli: true };
  if (!loop) loop = loopSnd('trkloop', 0); snd('skid', { vol: 0.9, delay: Math.max(0, COME - 1.7) }); return H.e }
/* burnt paint on the wreck, clean again for the next run */
const SOOT = new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.95, metalness: 0.2 });
function burn() { O.traverse(o => { if (o.isMesh && !o.userData.m0 && !o.userData.keep) { o.userData.m0 = o.material; o.material = SOOT } }) } function restore() { O.traverse(o => { if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null } }) }

function on(name, d) { const h = H.hook;
  if (name === 'shut' || name === 'jammed' || name === 'stopped') { at(d, _b); snd('hitcar', { vol: 0.9 }); snd('drumboom', { vol: 0.5, rate: 1.3 }); flash(_b.x, _b.y, _b.z, 6, 0.2, 0xffb060, 10); sparks(_b.x, _b.y, _b.z, 24, [1, 0.8, 0.4], 11); hitStop(0.05); rv += d === 'radiator' ? 0 : 0.5; if (name === 'stopped') { for (let i = 0; i < 14; i++) FX.puff.add({ x: _b.x + rnd(-.5, .5), y: _b.y, z: _b.z, vx: rnd(-1.5, 1.5), vy: rnd(1, 3), vz: rnd(0, 2), life: rnd(0.8, 1.6), s0: 0.5, s1: 2.4, c: [0.85, 0.88, 0.92], a0: 0.6, a1: 0, drag: 1.5 }); snd('skid', { vol: 0.9 }); shake(0.3) } h.onBreak && h.onBreak(name) }
  else if (name === 'port' || name === 'roof') snd('dcharge', { vol: 0.4, rate: 1.5 });
  else if (name === 'warn') { snd('vandoor', { vol: 0.8 }); snd('dalert', { vol: 0.4 }) } else if (name === 'charge') { snd('skid', { vol: 1 }); shake(0.15) }
  else if (name === 'burst') { burst = 0.7; from = d; muz = 0 } else if (name === 'hit') { if (d === 'ram') { snd('hitcar', { vol: 1 }); snd('sub', { vol: 0.9 }); shake(0.7) } h.onShot && h.onShot(d) }
  else if (name === 'rage') { H.rage = true; at('engine', _b); airBlast({ x: _b.x, y: _b.y, z: _b.z, life: 0.7, s0: 2.6, s1: 3.6, r: 0, f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); snd('bang', { vol: 0.9 }); shake(0.35); snd('vandoor', { vol: 0.9, delay: 0.9 }); h.onRage && h.onRage() }
  else if (name === 'crew') { const k = ['thug', 'guard', 'thug', 'guard'][d], m = [[-3.4, -100.6], [-1.4, -99.4], [-5.0, -99.8], [1.8, -99.0]][d]; spawnCrook({ k, from: [OX3 - 4.6, -104.6], via: [[OX3 - 4.8, -102.4]], to: [OX3 + m[0], m[1]], run: true }) }
  else if (name === 'roofup') { gun.visible = true; snd('liftdoor', { vol: 0.8 }); snd('rack', { vol: 0.8, rate: 0.7, delay: 0.4 }) }
  else if (name === 'down') { H.e.alive = false; H.st = 'down'; H.ring = 0; hitStop(0.09); shake(0.5); at('engine', _b); airBlast({ x: _b.x, y: _b.y + 0.5, z: _b.z, life: 0.9, s0: 4, s1: 6, r: 0, f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); snd('carboom', { vol: 1 }); snd('skid', { vol: 1, delay: 0.2 }); h.onDown && h.onDown(H.e) }
  else if (name === 'crash') { fall = 1; burn(); const x = OX3 + T.x, z = T.z; carBlast(x, z, 2); explosion(x - 1.5, z + 1, 1.4, { loud: true }); shockwave(x, z, 9); snd('carboom', { vol: 1, gap: 0 }); snd('sub', { vol: 1, gap: 0 }); shake(0.8); duck(0.3, 1.6); for (let i = 0; i < 22; i++) { const a = rnd(0, 6.28), s = rnd(3, 10); FX.chunks.add({ x, y: 1.4, z, vx: Math.cos(a) * s, vy: rnd(4, 9), vz: Math.sin(a) * s, s: [rnd(0.08, 0.25), rnd(0.02, 0.06), rnd(0.3, 0.9)], col: DARK, life: rnd(3, 5) }) } h.onCrash && h.onCrash() } }
const DARK = new THREE.Color(0x26282a);

/* the hull in the model's own metres: half width, then bottom, top, tail and nose: the armoured body, and the lower bonnet */
const HULL = [[1.3, 0.35, 2.66, -3.1, 1.75], [1.15, 0.45, 1.95, 1.75, 3.05]];
function slab(o, d, x, y0, y1, z0, z1) { let a = 0, b = 1e9; for (const [p, v, l, h] of [[o.x, d.x, -x, x], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) { if (Math.abs(v) < 1e-7) { if (p < l || p > h) return 1e9; continue } let s = (l - p) / v, e = (h - p) / v; if (s > e) [s, e] = [e, s]; a = Math.max(a, s); b = Math.min(b, e); if (a > b) return 1e9 } return a }
const BOSS = {
  part(k, out) { return at(k === 'gun' ? T.aim || 'side' : k === 'engL' || k === 'engR' ? 'engine' : k, out) },
  /* 0.21.0: the hull is the truck's own box, turned with it (two big spheres stood well out into the air beside it); the weak spots stay round and a little generous */
  pick(o, d, maxT, k = 1) { if (!H.on || H.st === 'down' || !T) return null; let best = null; const put = (n, s) => { const w = s - (n === T.aim ? 6 : n === 'engine' ? 2 : 0); if (!best || w < best.w) best = { t: s, w, heli: true, part: [n] } };
    for (const n in PARTS3) { if (n === 'side' || n === 'cab' || n === 'roof' && !gun.visible) continue; at(n, _a).sub(o); const t = _a.dot(d); if (t < 1 || t > maxT + 3) continue; const r = PARTS3[n][3] * SC * k * (n === T.aim ? 1.15 : 1), m = _a.lengthSq() - t * t; if (m <= r * r) put(n, Math.max(0.5, t - Math.sqrt(r * r - m))) }
    _a.copy(o).sub(_c.set(OX3 + T.x, 0, T.z)).applyAxisAngle(UP, -T.yaw).divideScalar(SC); _b.copy(d).applyAxisAngle(UP, -T.yaw); let t = 1e9; for (const [x, y0, y1, z0, z1] of HULL) t = Math.min(t, slab(_a, _b, x, y0, y1, z0, z1) * SC); if (t > 1 && t < maxT + 3) put('side', t); return best },
  hit(q, o, d) { const x = o.x + d.x * q.t, y = o.y + d.y * q.t, z = o.z + d.z * q.t, n = q.part[0], eng = n === 'engine'; sparks(x, y, z, eng ? 16 : 9, eng ? [1, 0.6, 0.25] : [1, 0.85, 0.5], 9); strike('metal', x, z); if (eng) snd('hitcar', { vol: 0.5, x, z, gap: 0.05 }); rv += rnd(-0.03, 0.03); hitTruck(T, n, 1, q.stall || 0); H.e.hp = T.hp; H.hook.onHit && H.hook.onHit(H.e) },
  calm() { if (H.on && T.st !== 'down' && T.st !== 'enter' && T.st !== 'crew') { T.st = 'idle'; T.t = -1; T.fx = T.x; T.fz = T.z; T.fy = T.yaw; T.ring = 0; T.aim = null; H.ring = 0 } },
  reset() { ALT.b = null; T = null; if (O) { restore(); O.visible = false } if (loop) { loop.stop(); loop = null } },
  step(dt) { if (!T) return; H.t = T.t; if (T.done) { smoke(dt); return } at('side', _b).project(cam); const seen = _b.z < 1 && Math.abs(_b.x) < 0.9; T.hold = entering(); if (weakShown()) { at('engine', _a); FX.glow.add({ x: _a.x, y: _a.y, z: _a.z + 0.15, life: CLOCK.h, s0: 1.1 + 0.35 * Math.sin(CLOCK.t * 9), c: [1, 0.8, 0.35], a0: 0.9, a1: 0.5 }) } stepTruck(T, dt, seen, crooksLeft()); H.n = T.n; H.e.hp = T.hp; H.ring = T.aim ? T.ring : 0; H.st = T.st === 'down' ? 'down' : T.st === 'enter' ? 'enter' : T.aim ? 'gun' : 'hover';
    /* weight: it leans back as it pulls away and dips its nose as it brakes, and rocks on its springs when something heavy lands */
    /* 0.21.0: forward and sideways pull worked out from how it really moved, fed to the body's springs (drive.js); the wheels turn and steer with it */
    const D = O.userData.drive, mx = T.x - lx, mz = T.z - lz, q = Math.max(dt, 1e-3), go = (mx * Math.sin(T.yaw) + mz * Math.cos(T.yaw)) / q, v = Math.hypot(mx, mz) / q; lx = T.x; lz = T.z; const dy = clamp((T.yaw - BOSS.yw) / q, -4, 4), e = Math.min(1, dt * 10); BOSS.yw = T.yaw;
    const acc = clamp((go - BOSS.v) / q, -15, 15); BOSS.v = go; BOSS.acc = (BOSS.acc || 0) + (acc - (BOSS.acc || 0)) * e; BOSS.lat = (BOSS.lat || 0) + (clamp(go * dy, -15, 15) - (BOSS.lat || 0)) * e; rv += (-rock * 60 - rv * 5) * dt; rock += rv * dt; sway(D, BOSS.acc, BOSS.lat, dt); roll(D, go * dt, v > 1 ? Math.atan(4.4 * dy / Math.max(Math.abs(go), 4)) * Math.sign(go || 1) : 0, SC, 0.26);   /* its arches are tight: any more and the tyres come through the wings */
    D.body.rotation.x += v > 0.5 ? Math.sin(CLOCK.t * 23) * 0.002 : Math.sin(CLOCK.t * 31) * 0.0008; D.body.rotation.z += clamp(rock, -0.05, 0.05); O.position.set(OX3 + T.x, 0, T.z); O.rotation.set(0, T.yaw, 0); H.p.set(OX3 + T.x, 1.4, T.z); H.e.x = H.p.x; H.e.z = H.p.z;
    if (gun.visible) { gun.position.y += (2.62 - gun.position.y) * Math.min(1, dt * 5); gun.rotation.y = Math.atan2(cam.position.x - H.p.x, cam.position.z - H.p.z) - T.yaw }
    if (loop) loop.vol(0.35 + Math.min(0.6, v * 0.08), clamp((H.p.x - cam.position.x) / 20, -0.6, 0.6));
    if (v > 3) for (let i = 0; i < 2; i++) if (Math.random() < CLOCK.k) { /* spray off the rear wheels, dark like the wet yard */ const u = (i ? 0.95 : -0.95) + rnd(-.15, .15), c = Math.cos(T.yaw), s = Math.sin(T.yaw); FX.puff.add({ x: H.p.x + c * u - s * 1.9, y: 0.2, z: H.p.z - s * u - c * 1.9, vx: rnd(-.6, .6), vy: rnd(0.3, 0.9), vz: rnd(-.6, .6), life: rnd(0.5, 0.9), s0: 0.3, s1: 1.5, c: [0.34, 0.36, 0.4], a0: 0.3, a1: 0, drag: 2 }) }
    /* the radiator glows before the charge and all the way in */
    if (T.aim === 'radiator') { at('radiator', _b); FX.glow.add({ x: _b.x, y: _b.y, z: _b.z + 0.2, life: CLOCK.h, s0: 1.4 + T.ring * 1.6, c: [1, 0.4, 0.12], a0: 0.5 + T.ring * 0.5, a1: 0.5 }) }
    if (T.aim && T.aim !== 'radiator') { at(T.aim, _b); FX.glow.add({ x: _b.x, y: _b.y, z: _b.z + 0.15, life: CLOCK.h, s0: 0.5, c: [1, 0.7, 0.3], a0: 0.3 + T.ring * 0.6, a1: 0.3 }) }
    if (burst > 0) { burst -= dt; muz -= dt; if (muz <= 0) { muz += 0.065; at(from, _b); _b.z += 0.4; FX.glow.add({ x: _b.x, y: _b.y, z: _b.z, life: 0.05, s0: 1.5, s1: 0.7, c: [1, 0.75, 0.35], a0: 1, a1: 0.4 }); flash(_b.x, _b.y, _b.z, 5, 0.06, 0xffc070, 12); snd('rifle', { vol: 0.75, rate: 0.8, x: _b.x, z: _b.z, gap: 0.03, len: 0.16, max: 8 }); const s = rnd(-1.6, 1.6); FX.lines.add({ A: [_b.x, _b.y, _b.z], B: [cam.position.x + s, cam.position.y + rnd(-1.1, 0.7), cam.position.z + 0.4], life: 0.07, w: 0.05, c: [1, 0.8, 0.45], slide: true }); sparks(cam.position.x + rnd(-2.5, 2.5), 0.05, cam.position.z - rnd(1.2, 6), 5, [0.9, 0.8, 0.6], 6) } }
    if (T.rage) smoke(dt) } };
function smoke(dt) { if ((sm -= dt) > 0) return; sm = fall ? 0.03 : 0.06; at('engine', _b); FX.smoke.add({ x: _b.x + rnd(-.4, .4), y: _b.y + 0.5, z: _b.z, vx: rnd(-.4, .4), vy: rnd(0.8, 2), vz: rnd(-.4, .4), life: rnd(1.2, 2.2), s0: 0.6, s1: 3, c: [0.13, 0.12, 0.12], a0: 0.6, a1: 0, vr: rnd(-.4, .4) }); if (fall || Math.random() < 0.5) FX.fire.add({ x: _b.x + rnd(-.6, .6), y: _b.y + 0.3, z: _b.z + 0.3, vx: rnd(-.3, .3), vy: rnd(0.6, 1.8), vz: rnd(-.3, .3), life: rnd(0.3, 0.6), s0: fall ? 1.3 : 0.6, s1: 0.2, c: [1, 0.7, 0.38], a0: 0.95, a1: 0, vr: rnd(-2, 2) }) }
