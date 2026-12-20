// Steel Badge crooks: scripted gunmen who step out of cover, take aim (lock-on ring), fire and keep fighting;
// civilians who must not be shot; hit zones from the skeleton; impact reactions on the bones; falls that keep
// taking hits (juggles) and bodies that stay until the fall has finished.
import { THREE, S, cam, rnd, clamp, opt, hitStop, shake, CLOCK } from './core.js';
import { template, rig, play, bone, TPL } from './cast.js';
import { snd, impact } from './audio.js';
import { sparks, FX, muzzleLight } from './fx.js';

const V3 = THREE.Vector3;
/* who is who: model variants, hits to drop, lock-on time (s), score. armour halves torso damage */
export const DEF = {
  thug:  { tpl: ['worker', 'casual2'], hp: 3, tell: 1.6, score: 300, gun: 'pistol' },
  suit:  { tpl: ['suit', 'suitf'], hp: 3, tell: 1.25, score: 500, gun: 'revolver' },
  guard: { tpl: ['guard'], hp: 5, tell: 1.1, score: 800, gun: 'pistol', armour: true },
  civ:   { tpl: ['civm', 'civf'], hp: 1, tell: 0, score: 0, civ: true },
  boss:  { tpl: ['guard'], hp: 40, tell: 0.95, score: 20000, gun: 'revolver', armour: true, boss: true, h: 2.25 }
};
const FILES = { worker: 'worker_male', casual2: 'casual2_male', suit: 'suit_male', suitf: 'suit_female', guard: 'bluesoldier_male', civm: 'casual_male', civf: 'casual_female' };
/* zones: bone, radius (m), damage, reaction. fist = the gun hand: shooting it disarms */
const ZONES = [
  ['head', /^Head$/, 0.16, 3], ['chest', /^Torso$/, 0.25, 2], ['gut', /^Abdomen$/, 0.22, 2], ['hips', /^Hips$/, 0.2, 1],
  ['fist', /^Fist\.R$/, 0.13, 0], ['armR', /^LowerArm\.R$/, 0.11, 1], ['armL', /^LowerArm\.L$/, 0.11, 1], ['uarmR', /^UpperArm\.R$/, 0.11, 1], ['uarmL', /^UpperArm\.L$/, 0.11, 1],
  ['legL', /^LowerLeg\.L$/, 0.12, 1], ['legR', /^LowerLeg\.R$/, 0.12, 1], ['thighL', /^UpperLeg\.L$/, 0.14, 1], ['thighR', /^UpperLeg\.R$/, 0.14, 1]
];
export const CR = [];      // live crooks and civilians
let HOOK = {}; export const crookHooks = h => HOOK = h;
const GUNM = {};

export async function loadCrooks() {
  await Promise.all(Object.entries(FILES).map(([k, f]) => template(k, 'assets/people/' + f + '.glb', 1.8, { rim: [0.1, 0.1, 0.12] })));
  const [p, r] = await Promise.all([opt('assets/people/pistol_1.glb'), opt('assets/people/revolver_1.glb')]);
  GUNM.pistol = p && p.scene; GUNM.revolver = r && r.scene;
  for (const g of Object.values(GUNM)) if (g) g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material.flatShading = true; m.material.transparent = false; m.material.opacity = 1; m.material.alphaTest = 0; m.material.needsUpdate = true } });
}

/* a gun in the right fist, barrel along the forearm */
function arm(c, kind) { const src = GUNM[kind]; const fist = c.zb.fist; if (!src || !fist) return null;
  const g = src.clone(true); const b = new THREE.Box3().setFromObject(g), s = b.getSize(new V3()); const k = 0.24 / Math.max(s.x, s.y, s.z);
  const w = new THREE.Group(); g.position.sub(b.getCenter(new V3())); w.add(g); w.scale.setScalar(k / fist.getWorldScale(new V3()).x);
  w.rotation.set(0, Math.PI / 2, Math.PI / 2); fist.add(w); return w }

/* spawn one actor. a = { k: type, from:[x,z], to:[x,z], y: height of the mark (container tops), pop: rises from crouch at the mark,
   run: civilians run from -> to and away, shots: how many aims before it ducks away (0 = fights to the end) } */

/* Steel Badge colours (the FBX conversion lost the pack colours: skin came out black). Per type, per material name; arrays pick one */
const SKIN = [0xe8b896, 0xc98e66, 0xa0694a, 0x7a4a32, 0xf0c8a8, 0xd9a47c];
const HAIR = [0x2a1a10, 0x4a2e18, 0x111111, 0x7a5a30, 0x3a2414];
const DRESS = {
  thug:  { Shirt: [0xd9d4c4, 0x4f6b3a, 0x8a8f96, 0x9a3b2a], Vest: [0x7a3a1e, 0x2e3a2a], Pants: [0x2c3a52, 0x3a3328], Hat: [0xc9a227, 0x8a2a20, 0x2a2d33], Belt: 0x3a2a1a },
  suit:  { Black: [0x2a2d33, 0x3b2f2a, 0x1f2a3a], Shirt: [0xe8e6e0, 0x9a1e24], Belt: 0x1a1a1a, Details: 0xb3202a },
  guard: { Main: 0x3a3f47, Helmet: 0x2b2f36, Black: 0x1c1d20, Grey: 0x6b7078 },
  civ:   { Shirt: [0xd8573a, 0x3f7fbf, 0xe0b13a, 0x5aa25a, 0xb05aa0], Pants: [0x3d4f6e, 0x6a5a48, 0x2a2a30], Belt: 0x4a3420 },
  boss:  { Main: 0x5a2420, Helmet: 0x2a2a2a, Black: 0x1a1a1a, Grey: 0x8a8f96 }
};
const pick = v => Array.isArray(v) ? v[(Math.random() * v.length) | 0] : v;
function dress(c, k) { const T = DRESS[k] || {}, skin = pick(SKIN), hair = pick(HAIR), done = new Map();
  c.m.traverse(o => { if (!o.isMesh) return; const one = m => { if (done.has(m)) return done.get(m); const n = m.clone(), nm = m.name;
      const v = nm === 'Skin' ? skin : nm === 'Hair' ? hair : T[nm] !== undefined ? pick(T[nm]) : null; if (v !== null) n.color.setHex(v); n.flatShading = true; n.needsUpdate = true; done.set(m, n); return n };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material) }) }
export function spawnCrook(a) {
  const D = DEF[a.k], key = D.tpl[(Math.random() * D.tpl.length) | 0], c = rig(TPL[key]);
  if (D.h) c.root.scale.setScalar(D.h / 1.8);
  dress(c, a.k);
  c.zb = {}; for (const [n, re] of ZONES) c.zb[n] = bone(c, re);
  c.spine = bone(c, /^Torso$/); c.neck = bone(c, /^Neck$/); c.hips = bone(c, /^Hips$/);
  const from = a.from || a.to, e = { a, D, c, k: a.k, x: from[0], z: from[1], y: a.y || 0, hp: D.hp, max: D.hp, alive: true, state: a.pop ? 'pop' : 'enter', t: 0,
    aimT: 0, cool: rnd(0.2, 0.7), shots: 0, gun: null, kicks: [], kb: new V3(), fall: null, juggle: 0, face: 0, lift: a.pop ? -0.95 : 0, dead: 0 };
  if (!D.civ && D.gun) e.gun = arm(c, D.gun);
  c.root.position.set(e.x, e.y + e.lift, e.z); S.add(c.root);
  play(c, a.pop ? 'idle' : 'walk', { fade: 0 });
  CR.push(e); return e;
}

export const crooksLeft = () => { let n = 0; for (const e of CR) if (e.alive && !e.D.civ && e.state !== 'gone') n++; return n };
export const busy = () => CR.some(e => e.fall && e.state !== 'gone');
export function clearCrooks() { for (const e of CR) S.remove(e.c.root); CR.length = 0 }

// ---------- the ray: nearest zone of any crook along o + d t ----------
const _b = new V3(), _w = new V3();
export function crookRay(o, d, maxT) {
  let best = null;
  for (const e of CR) { if (e.state === 'gone' || (!e.alive && !e.fall)) continue; if (e.fall && e.fall.rest > 0.7) continue;
    const sc = e.D.h ? e.D.h / 1.8 : 1;
    for (const [n, , r0] of ZONES) { const b = e.c.zb[n]; if (!b) continue; if (n === 'fist' && !e.gun) continue;
      b.getWorldPosition(_b); const r = r0 * sc * (e.fall ? 1.25 : 1); _w.subVectors(_b, o); const t = _w.dot(d); if (t < 0.3 || t > maxT) continue;
      const q = _w.lengthSq() - t * t; if (q > r * r) continue; const tin = t - Math.sqrt(r * r - q);
      /* the fist wins only on a near-direct hit, so a body shot past the hand still lands on the body */
      const score = tin - (n === 'fist' ? 0.05 : 0); if (!best || score < best.s) best = { e, zone: n, t: tin, s: score, p: o.clone().addScaledVector(d, tin) } } }
  return best;
}

// ---------- impacts: a spring on the struck bone, a shove on the body, a stop in time, a strike at the hit point ----------
const UP = new V3(0, 1, 0), _ax = new V3(), _q = new THREE.Quaternion();
function kick(e, b, worldAxis, v) { if (!b) return; b.getWorldQuaternion(_q); const ax = worldAxis.clone().applyQuaternion(_q.invert()).normalize(); e.kicks.push({ b, ax, a: 0, v }) }
export function hitCrook(h, d, dmg = 1, power = 1) {
  const e = h.e, z = h.zone, boss = !!e.D.boss, dir = new V3(d.x, 0, d.z).normalize(), side = _ax.crossVectors(UP, dir).normalize().clone();
  const p = h.p;
  // the strike at the hit point
  if (z === 'fist') { sparks(p.x, p.y, p.z, 8, [1, 0.85, 0.45], 7); snd('rico' + (1 + ((Math.random() * 3) | 0)), { vol: 0.5, x: p.x, z: p.z }); impact('metal', p.x, p.z) }
  else { sparks(p.x, p.y, p.z, z === 'head' ? 9 : 5, [0.55, 0.04, 0.03], z === 'head' ? 6 : 4); sparks(p.x, p.y, p.z, 2, [1, 0.9, 0.7], 9); impact('flesh', p.x, p.z) }
  if (e.D.civ) { if (e.alive) { e.alive = false; die(e, dir, side, z); HOOK.onCivilian && HOOK.onCivilian(e) } return }
  // already falling or lying: every round jolts the body again and scores a juggle
  if (!e.alive) { const f = e.fall; f.w += 2.2 * power; f.vy = Math.max(f.vy, 1.5 * power); f.vx += dir.x * 1.4; f.vz += dir.z * 1.4; f.rest = 0;
    kick(e, e.c.zb.chest, side, 9); kick(e, e.c.zb.head, side, 12); e.juggle++; hitStop(0.02); HOOK.onJuggle && HOOK.onJuggle(e, e.juggle, p); return }
  // the gun shot out of the hand: the disarm, no damage, hands up
  if (z === 'fist') { disarm(e, dir); return }
  let dmgZ = (ZONES.find(q => q[0] === z) || [0, 0, 0, 1])[3] * dmg; if (e.D.armour && (z === 'chest' || z === 'gut')) dmgZ *= 0.5; if (boss && z === 'head') dmgZ *= 0.6;
  e.hp -= dmgZ; e.kb.addScaledVector(dir, (boss ? 0.6 : 1.6) * power);
  // the reaction lives on the bone that was hit
  if (z === 'head') { kick(e, e.c.zb.head, side, 16); kick(e, e.c.spine, side, 5) }
  else if (z === 'chest') { kick(e, e.c.spine, side, 10); kick(e, e.c.spine, UP, (Math.random() < 0.5 ? -1 : 1) * 7) }
  else if (z === 'gut' || z === 'hips') { kick(e, e.c.spine, side, -10); kick(e, e.c.zb.head, side, -6) }   /* doubles over */
  else if (/arm/.test(z)) { const b = e.c.zb[z]; kick(e, b, side, 20); kick(e, e.c.spine, UP, (z.endsWith('R') ? 1 : -1) * 8) }
  else { kick(e, e.c.zb[z], side, 14); e.knee = 0.8; kick(e, e.c.hips, side, -4) }   /* a leg buckles */
  hitStop(boss ? 0.02 : 0.035); shake(boss ? 0.04 : 0.06);
  if (e.hp <= 0) { e.alive = false; die(e, dir, side, z); HOOK.onKill && HOOK.onKill(e, z, p); return }
  // a hit always breaks the aim (the genre's rule): the ring resets and he staggers
  if (!boss || Math.random() < 0.35) { e.state = 'stagger'; e.t = 0; e.aimT = 0; play(e.c, 'hit', { once: true, fade: 0.05, ts: 1.4 }) }
  HOOK.onHit && HOOK.onHit(e, z, p);
}
function disarm(e, dir) {
  if (e.D.boss) { e.aimT = 0; e.state = 'stagger'; e.t = 0; HOOK.onHit && HOOK.onHit(e, 'fist'); return }
  const g = e.gun; e.gun = null; if (g) { S.attach(g);   /* keeps its world place, turn and size */
    FLY.push({ m: g, vx: dir.x * 3 + rnd(-1, 1), vy: 4.5, vz: dir.z * 3 + rnd(-1, 1), w: rnd(10, 18), t: 0 }) }
  e.alive = false; e.state = 'surrender'; e.t = 0; play(e.c, 'hands', { once: true, fade: 0.1 }); hitStop(0.05);
  HOOK.onDisarm && HOOK.onDisarm(e);
}
const FLY = [];
/* the fall: the body tips over from the feet away from the shot and keeps taking hits on the way down */
function die(e, dir, side, z) {
  e.state = 'fall'; e.t = 0; e.aimT = 0; const head = z === 'head', leg = /leg|thigh/.test(z);
  e.fall = { ax: side.clone(), ang: 0, w: head ? 3.4 : leg ? 1.2 : 2.4, vx: dir.x * (head ? 2.2 : 1.6), vz: dir.z * (head ? 2.2 : 1.6), vy: head ? 1.2 : 0.4, y: 0, rest: 0, bounced: false,
    /* a leg kill folds forward instead (the body drops onto the shot side's knee first) */
    sgn: leg ? -1 : 1 };
  play(e.c, 'hit', { once: true, fade: 0.05, ts: 1.6 });
  if (e.y > 0.5) { e.fall.vx *= 0.3; e.fall.vz *= 0.3 }   /* up on a container or the deck: no sliding off into thin air */
  if (e.gun) { const g = e.gun; e.gun = null; S.attach(g); FLY.push({ m: g, vx: rnd(-1, 1), vy: 2.5, vz: rnd(-1, 1), w: rnd(6, 12), t: 0 }) }
}

// ---------- each frame ----------
const _cp = new V3(), _fq = new THREE.Quaternion();
export function stepCrooks(dt, view) {
  let aiming = 0; for (const e of CR) if (e.state === 'aim') aiming++;
  for (let i = CR.length - 1; i >= 0; i--) { const e = CR[i], c = e.c, a = e.a; e.t += dt;
    const camX = cam.position.x, camZ = cam.position.z, toCam = Math.atan2(camX - e.x, camZ - e.z);
    if (e.state === 'pop') { e.lift = Math.min(0, e.lift + dt * 4.2); if (e.lift >= 0) { e.state = 'ready'; e.t = 0 } e.face = turn(e.face, toCam, dt * 10) }
    else if (e.state === 'enter') { const to = a.to, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz), sp = a.run ? 4.2 : 3.4;
      if (L < 0.08) { e.x = to[0]; e.z = to[1]; if (e.D.civ) { e.state = a.away ? 'flee' : 'cower'; e.t = 0 } else { e.state = 'ready'; e.t = 0; play(c, 'idle') } }
      else { const s = Math.min(L, sp * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, 'walk', { ts: sp / 1.6 }) } }
    else if (e.state === 'ready') { e.face = turn(e.face, toCam, dt * 9);
      /* fair play: a crook only takes aim when the camera can see him (view.seen); hidden too long, he slips away (game.js) */
      const vis = !view.seen || view.seen(e); e.hid = vis ? 0 : (e.hid || 0) + dt;
      if ((e.cool -= dt) <= 0 && vis && aiming < (view.maxAim || 2)) { e.state = 'aim'; e.aimT = 0; aiming++; play(c, 'shoot', { once: true, fade: 0.12, ts: 0.0001 }); snd('rack', { vol: 0.25, x: e.x, z: e.z, gap: 0.2 }) } }
    else if (e.state === 'aim') { e.face = turn(e.face, toCam, dt * 12); e.aimT += dt * (view.tellK || 1);
      const s = c.acts.shoot; if (s) s.time = Math.min(0.32, e.aimT / e.D.tell * 0.32);   /* the arm comes up as the ring closes */
      if (e.aimT >= e.D.tell) fireAt(e) }
    else if (e.state === 'recoil') { if (e.t > 0.35) { e.shots++;
        /* a boss moves to his next mark between volleys */
        if (a.marks && e.shots % 2 === 0) { e.mi = ((e.mi ?? -1) + 1) % a.marks.length; a.to = a.marks[e.mi]; e.state = 'enter'; e.t = 0 }
        else if (a.shots && e.shots >= a.shots && a.from) { e.state = 'leave'; e.t = 0 } else { e.state = 'ready'; e.cool = rnd(0.9, 1.7) * (e.D.boss ? 0.5 : 1); play(c, 'idle', { fade: 0.2 }) } } }
    else if (e.state === 'stagger') { if (e.t > (e.knee ? 0.8 : 0.42)) { e.knee = 0; e.state = 'ready'; e.cool = rnd(0.5, 0.9); play(c, 'idle', { fade: 0.2 }) } }
    else if (e.state === 'leave') { const to = a.from, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz);
      if (L < 0.1) { e.state = 'gone'; e.alive = false } else { const s = Math.min(L, 3.6 * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, 'walk', { ts: 2.2 }) } }
    else if (e.state === 'cower') { e.face = turn(e.face, toCam, dt * 6); if (e.t > (a.hold || 3.5) && a.away) { e.state = 'flee'; e.t = 0 } }
    else if (e.state === 'flee') { const to = a.away, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz);
      if (L < 0.1) { e.state = 'gone'; e.alive = false; HOOK.onSaved && HOOK.onSaved(e) } else { const s = Math.min(L, 4.4 * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, 'walk', { ts: 2.6 }) } }
    else if (e.state === 'surrender') { if (e.t > 1.6) { e.state = 'gone' } }
    else if (e.state === 'fall') stepFall(e, dt);
    // the shove from hits, sliding off over a quarter second
    if (e.state !== 'fall') { e.x += e.kb.x * dt * 4; e.z += e.kb.z * dt * 4; e.kb.multiplyScalar(Math.max(0, 1 - dt * 9)) }
    c.root.position.set(e.x, e.y + e.lift + (e.fall ? e.fall.y : 0) - (e.knee ? 0.32 : 0), e.z);
    if (!e.fall) c.root.rotation.set(0, e.face, 0);
    if (c.mx) c.mx.update(dt);
    // the springs on the struck bones (after the clip has posed them)
    for (let j = e.kicks.length - 1; j >= 0; j--) { const k = e.kicks[j]; k.v += (-190 * k.a - 15 * k.v) * dt; k.a += k.v * dt;
      if (Math.abs(k.a) < 0.002 && Math.abs(k.v) < 0.05) { e.kicks.splice(j, 1); continue } k.b.quaternion.multiply(_fq.setFromAxisAngle(k.ax, clamp(k.a, -1.1, 1.1))) }
    // gone: off the list once out of sight or faded
    if (e.state === 'gone') { S.remove(c.root); CR.splice(i, 1) }
  }
  for (let i = FLY.length - 1; i >= 0; i--) { const f = FLY[i]; f.t += dt; f.vy -= 14 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.w * dt; f.m.rotation.z += f.w * 0.6 * dt;
    if (f.m.position.y < 0.05) { f.m.position.y = 0.05; f.vy *= -0.3; f.vx *= 0.5; f.vz *= 0.5; f.w *= 0.4; if (f.t > 0.3 && !f.clink) { f.clink = 1; impact('metal', f.m.position.x, f.m.position.z) } }
    if (f.t > 4) { S.remove(f.m); FLY.splice(i, 1) } }
}
function turn(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * Math.min(1, k) }

function stepFall(e, dt) { const f = e.fall, c = e.c;
  // tip from the feet: gravity grows as the body leans; slides with the shove; bounces once on landing
  if (f.ang < Math.PI / 2 || f.w < 0) { f.w += (7.5 * Math.sin(Math.max(0.08, f.ang)) + 1.2) * dt; f.ang += f.w * dt;
    if (f.ang >= Math.PI / 2) { f.ang = Math.PI / 2; if (!f.bounced && f.w > 2) { f.bounced = true; f.w = -f.w * 0.22; impact('stone', e.x, e.z); shake(0.03); FX.blood && FX.blood.add(e.x, e.z, rnd(0.8, 1.2)) } else f.w = 0 } }
  f.vy -= 12 * dt; f.y = Math.max(0, f.y + f.vy * dt); if (f.y === 0) f.vy = 0;
  e.x += f.vx * dt; e.z += f.vz * dt; const fr = f.y > 0 ? 0.6 : 5; f.vx *= Math.max(0, 1 - dt * fr); f.vz *= Math.max(0, 1 - dt * fr);
  c.root.quaternion.setFromAxisAngle(f.ax, f.ang * f.sgn).multiply(_fq.setFromAxisAngle(UP, e.face));
  // down and still: it lies a while, then sinks away (never removed mid-fall)
  if (f.ang >= Math.PI / 2 - 1e-3 && f.w === 0 && f.y === 0) { f.rest += dt; if (f.rest > 2.6) { e.lift -= dt * 0.5; if (e.lift < -0.6) e.state = 'gone' } }
}

function fireAt(e) {
  e.state = 'recoil'; e.t = 0; e.aimT = 0; const c = e.c, s = c.acts.shoot; if (s) { s.paused = false; s.setEffectiveTimeScale(1.4); s.time = 0.32 }
  const f = c.zb.fist; if (f) { f.getWorldPosition(_cp); sparks(_cp.x, _cp.y, _cp.z, 4, [1, 0.8, 0.4], 6); muzzleLight(_cp.x, _cp.y - 1.6, _cp.z) }
  snd('pistol', { vol: 0.8, x: e.x, z: e.z, rate: e.D.boss ? 0.8 : 1 });
  HOOK.onShot && HOOK.onShot(e);
}
