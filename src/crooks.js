// Steel Badge crooks: scripted gunmen who step out of cover, take aim (lock-on ring), fire and keep fighting;
// civilians who must not be shot; hit zones from the skeleton; directional hit and death clips layered with bone
// springs; falls that keep taking hits (juggles) and bodies that stay until the fall has finished.
// 0.3.0: the cast is realistic-proportion textured people on one shared skeleton (assets/cast, tools/cast), every clip
// retargeted from the Mixamo library: pistol idle/walk/run, directional hit reactions, directional and head-shot deaths.
import { THREE, S, cam, rnd, clamp, opt, hitStop, shake, CLOCK } from './core.js';
import { template, rig, play, TPL, strideTs, clipLen } from './cast.js';
import { snd, impact } from './audio.js';
import { sparks, FX, muzzleLight } from './fx.js';

const V3 = THREE.Vector3;
/* who is who: model variants, hits to drop, lock-on time (s), score. armour halves torso damage. tint: clothing colour variants */
export const DEF = {
  thug:  { tpl: ['merc_a', 'merc_b', 'merc_c', 'merc_d'], hp: 3, tell: 1.6, score: 300, gun: 'pistol' },
  suit:  { tpl: ['suit', 'mafia'], hp: 3, tell: 1.25, score: 500, gun: 'revolver' },
  guard: { tpl: ['merc_b', 'merc_d'], hp: 5, tell: 1.1, score: 800, gun: 'pistol', armour: true },
  civ:   { tpl: ['worker', 'civ_f1', 'civ_f2'], hp: 1, tell: 0, score: 0, civ: true },
  boss:  { tpl: ['merc_b'], hp: 40, tell: 0.95, score: 20000, gun: 'revolver', armour: true, boss: true, h: 2.25 }
};
const FILES = ['merc_a', 'merc_b', 'merc_c', 'merc_d', 'suit', 'mafia', 'worker', 'civ_f1', 'civ_f2'];
/* clothing tints, multiplied over the texture (the textures carry the detail; the tint keeps a crowd from repeating) */
const TINT = {
  thug:  [[1, 1, 1], [0.86, 0.9, 1.0], [1.04, 0.95, 0.84], [0.88, 0.96, 0.86], [0.78, 0.78, 0.8]],
  suit:  [[1, 1, 1], [0.8, 0.82, 0.9], [0.95, 0.88, 0.82]],
  guard: [[0.72, 0.76, 0.9], [0.66, 0.68, 0.72]],
  civ:   [[1, 1, 1], [1.08, 0.94, 0.88], [0.88, 0.98, 1.08]],
  boss:  [[0.78, 0.6, 0.55]]
};
/* zones: bone, the child bone whose midpoint is the zone's centre, radius (m), damage. fist = the gun socket: shooting it disarms */
const ZONES = [
  ['head', /^Head$/, /^HeadTop$/, 0.13, 3], ['chest', /^Spine2$/, /^Neck$/, 0.2, 2], ['gut', /^Spine$/, /^Spine1$/, 0.18, 2], ['hips', /^Hips$/, null, 0.17, 1],
  ['fist', /^Gun$/, null, 0.085, 0],
  ['armR', /^RightForeArm$/, /^RightHand$/, 0.08, 1], ['armL', /^LeftForeArm$/, /^LeftHand$/, 0.08, 1], ['uarmR', /^RightArm$/, /^RightForeArm$/, 0.09, 1], ['uarmL', /^LeftArm$/, /^LeftForeArm$/, 0.09, 1],
  ['legL', /^LeftLeg$/, /^LeftFoot$/, 0.1, 1], ['legR', /^RightLeg$/, /^RightFoot$/, 0.1, 1], ['thighL', /^LeftUpLeg$/, /^LeftLeg$/, 0.12, 1], ['thighR', /^RightUpLeg$/, /^RightLeg$/, 0.12, 1]
];
const DIE_BODY = ['die_f', 'die_b', 'die_l', 'die_r', 'die_sf', 'die_sb', 'die_sl', 'die_sr'], DIE_HEAD = ['die_head', 'die_bhead'];
export const CR = [];      // live crooks and civilians
let HOOK = {}; export const crookHooks = h => HOOK = h;
const GUNM = {};

export async function loadCrooks() {
  await Promise.all(FILES.map(k => template(k, 'assets/cast/' + k + '.glb', 1.8, { rim: [0.1, 0.1, 0.12] })));
  const [p, r] = await Promise.all([opt('assets/people/pistol_1.glb'), opt('assets/people/revolver_1.glb')]);
  GUNM.pistol = p && p.scene; GUNM.revolver = r && r.scene;
  for (const g of Object.values(GUNM)) if (g) g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material.flatShading = true; m.material.transparent = false; m.material.opacity = 1; m.material.alphaTest = 0; m.material.needsUpdate = true } });
}

/* a gun in the right hand: grip in the palm (the rig's Gun socket: +y along the barrel, +z the top of the slide) */
const _gb = new THREE.Matrix4().makeBasis(new V3(0, 1, 0), new V3(0, 0, 1), new V3(1, 0, 0));
function arm(c, kind) { const src = GUNM[kind]; const sock = c.bn.Gun; if (!src || !sock) return null;
  const g = src.clone(true); const b = new THREE.Box3().setFromObject(g), s = b.getSize(new V3()); const k = 0.22 / Math.max(0.001, s.x);
  g.position.set(-(b.min.x + s.x * 0.16), -(b.min.y + s.y * 0.22), -(b.min.z + b.max.z) / 2);
  const w = new THREE.Group(); w.add(g); c.m.updateMatrixWorld(true); w.scale.setScalar(k / sock.getWorldScale(new V3()).x);
  w.quaternion.setFromRotationMatrix(_gb); sock.add(w); return w }

/* clothing tint per spawn (materials named cloth_* by the cast builder) */
function tint(c, k) { const T = TINT[k] || [[1, 1, 1]], t = T[(Math.random() * T.length) | 0], j = rnd(0.94, 1.06), done = new Map();
  c.m.traverse(o => { if (!o.isMesh) return; const one = m => { if (done.has(m)) return done.get(m); let n = m;
      if (/^cloth/.test(m.name)) { n = m.clone(); n.color.multiply(new THREE.Color(t[0] * j, t[1] * j, t[2] * j)); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey }
      done.set(m, n); return n };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material) }) }

/* spawn one actor. a = { k: type, from:[x,z], to:[x,z], y: height of the mark (container tops), pop: rises from crouch at the mark,
   run: civilians run from -> to and away, shots: how many aims before it ducks away (0 = fights to the end) } */
const _p = new V3(), _c = new V3();
export function spawnCrook(a) {
  const D = DEF[a.k], key = D.tpl[(Math.random() * D.tpl.length) | 0], c = rig(TPL[key]);
  tint(c, a.k);
  c.bn = {}; c.m.traverse(o => { if (o.isBone) c.bn[o.name] = o }); c.m.updateMatrixWorld(true);
  /* hit zones: a marker at the middle of each zone's bone, so the ray, the rings and the aim assist all aim at flesh */
  c.zb = {}; c.zbone = {};
  for (const [n, re, cre] of ZONES) { const b = Object.values(c.bn).find(o => re.test(o.name)); if (!b) continue; c.zbone[n] = b;
    const mk = new THREE.Object3D(); b.add(mk);
    const ch = cre && Object.values(c.bn).find(o => cre.test(o.name)); if (ch) { ch.getWorldPosition(_c); mk.position.copy(b.worldToLocal(_c)).multiplyScalar(0.5) }
    c.zb[n] = mk }
  c.spine = c.zb.chest; c.neck = c.bn.Neck; c.hips = c.bn.Hips; c.hips0 = c.hips ? c.hips.position.clone() : null;
  const from = a.from || a.to, e = { a, D, c, k: a.k, x: from[0], z: from[1], y: a.y || 0, hp: D.hp, max: D.hp, alive: true, state: a.pop ? 'pop' : 'enter', t: 0,
    aimT: 0, aw: 0, cool: rnd(0.2, 0.7), shots: 0, gun: null, kicks: [], kb: new V3(), fall: null, juggle: 0, face: 0, lift: a.pop ? -0.95 : 0, dead: 0 };
  if (!D.civ && D.gun) e.gun = arm(c, D.gun);
  if (D.h) c.root.scale.setScalar(D.h / 1.8);
  c.root.position.set(e.x, e.y + e.lift, e.z); S.add(c.root);
  play(c, a.pop ? idleOf(e) : walkOf(e), { fade: 0 });
  CR.push(e); return e;
}
const idleOf = e => e.D.civ ? 'idle_civ' : 'idle', walkOf = e => e.D.civ ? 'walk_civ' : 'walk', runOf = e => e.D.civ ? 'run_civ' : 'run';

export const crooksLeft = () => { let n = 0; for (const e of CR) if (e.alive && !e.D.civ && e.state !== 'gone') n++; return n };
export const busy = () => CR.some(e => e.fall && e.state !== 'gone');
export function clearCrooks() { for (const e of CR) S.remove(e.c.root); CR.length = 0 }

// ---------- the ray: nearest zone of any crook along o + d t ----------
const _b = new V3(), _w = new V3();
export function crookRay(o, d, maxT) {
  let best = null;
  for (const e of CR) { if (e.state === 'gone' || (!e.alive && !e.fall)) continue; if (e.fall && e.lift < -0.05) continue;
    const sc = e.D.h ? e.D.h / 1.8 : 1;
    for (const [n, , , r0] of ZONES) { const b = e.c.zb[n]; if (!b) continue; if (n === 'fist' && !e.gun) continue;
      b.getWorldPosition(_b); const r = r0 * sc * (e.fall ? 1.25 : 1); _w.subVectors(_b, o); const t = _w.dot(d); if (t < 0.3 || t > maxT) continue;
      const q = _w.lengthSq() - t * t; if (q > r * r) continue; const tin = t - Math.sqrt(r * r - q);
      /* the fist wins only on a near-direct hit, so a body shot past the hand still lands on the body */
      const score = tin - (n === 'fist' ? 0.05 : 0); if (!best || score < best.s) best = { e, zone: n, t: tin, s: score, p: o.clone().addScaledVector(d, tin) } } }
  return best;
}

// ---------- impacts: a directional reaction clip, a spring on the struck bone, a shove on the body, a stop in time, a strike at the hit point ----------
const UP = new V3(0, 1, 0), _ax = new V3(), _q = new THREE.Quaternion();
function kick(e, b, worldAxis, v) { if (!b) return; b.getWorldQuaternion(_q); const ax = worldAxis.clone().applyQuaternion(_q.invert()).normalize(); e.kicks.push({ b, ax, a: 0, v }) }
/* the shove in the body's own frame: x = his left, z = the way he faces */
function local(e, dir) { const c = Math.cos(e.face), s = Math.sin(e.face); return { x: dir.x * c - dir.z * s, z: dir.x * s + dir.z * c } }
/* the hit clip for a shove: _f knocks him back (shot from the front), _b forward, _l toward his right (shot from his left), _r toward his left */
function hitClip(e, dir, z) {
  if (z === 'head' && e.c.acts.hit_head && Math.random() < 0.7) return 'hit_head';
  const l = local(e, dir), suf = Math.abs(l.z) >= Math.abs(l.x) ? (l.z < 0 ? '_f' : '_b') : (l.x < 0 ? '_l' : '_r');
  const big = /chest|gut|hips|head/.test(z) ? 'hit' : 'hits'; return e.c.acts[big + suf] ? big + suf : 'hit_p' }
/* the death clip whose fall carries the body along the shot (measured from each clip's root travel), a little random among the close ones */
function deathClip(e, dir, z) {
  const l = local(e, dir), pool = z === 'head' ? DIE_HEAD : DIE_BODY; let best = null, bs = -9;
  if (e.state === 'pop' && e.c.acts.die_crouch) return 'die_crouch';
  for (const n of pool) { const a = e.c.acts[n]; if (!a) continue; const u = a.getClip().userData || {}; const s = (u.tx || 0) * l.x + (u.tz || 0) * l.z + rnd(0, 0.35); if (s > bs) { bs = s; best = n } }
  return best || 'die_f' }
function jolt(e, dir, side, z, power, p) { const f = e.fall; if (!f) return;
  /* every round on a falling or fallen body: a shove, springs on the struck bone, chest and head, the lying clock reset, a juggle */
  if (e.y < 0.5) { f.vx += dir.x * 0.9 * power; f.vz += dir.z * 0.9 * power }
  const zb = e.c.zbone; kick(e, zb[z] || zb.chest, side, 18); kick(e, zb.chest, side, 10); kick(e, zb.head, side, 13); kick(e, zb.hips, UP, rnd(-6, 6));
  f.rest = 0; e.juggle++; hitStop(0.02); HOOK.onJuggle && HOOK.onJuggle(e, e.juggle, p) }
export function hitCrook(h, d, dmg = 1, power = 1) {
  const e = h.e, z = h.zone, boss = !!e.D.boss, dir = new V3(d.x, 0, d.z).normalize(), side = _ax.crossVectors(UP, dir).normalize().clone();
  const p = h.p, zb = e.c.zbone;
  // the strike at the hit point
  if (z === 'fist') { sparks(p.x, p.y, p.z, 8, [1, 0.85, 0.45], 7); snd('rico' + (1 + ((Math.random() * 3) | 0)), { vol: 0.5, x: p.x, z: p.z }); impact('metal', p.x, p.z) }
  else { sparks(p.x, p.y, p.z, z === 'head' ? 9 : 5, [0.55, 0.04, 0.03], z === 'head' ? 6 : 4); sparks(p.x, p.y, p.z, 2, [1, 0.9, 0.7], 9); impact('flesh', p.x, p.z) }
  if (e.D.civ) { if (e.alive) { e.alive = false; die(e, dir, side, z); HOOK.onCivilian && HOOK.onCivilian(e) } else jolt(e, dir, side, z, power, p); return }
  // already falling or lying: every round jolts the body again and scores a juggle
  if (!e.alive) { jolt(e, dir, side, z, power, p); return }
  // the gun shot out of the hand: the disarm, no damage, hands up
  if (z === 'fist') { disarm(e, dir); return }
  let dmgZ = (ZONES.find(q => q[0] === z) || [0, 0, 0, 0, 1])[4] * dmg; if (e.D.armour && (z === 'chest' || z === 'gut')) dmgZ *= 0.5; if (boss && z === 'head') dmgZ *= 0.6;
  e.hp -= dmgZ; e.kb.addScaledVector(dir, (boss ? 0.5 : 1.3) * power);
  // the reaction lives on the bone that was hit, on top of the clip
  if (z === 'head') { kick(e, zb.head, side, 18); kick(e, zb.chest, side, 5) }
  else if (z === 'chest') { kick(e, zb.chest, side, 11); kick(e, zb.gut, UP, (Math.random() < 0.5 ? -1 : 1) * 7) }
  else if (z === 'gut' || z === 'hips') { kick(e, zb.gut, side, -11); kick(e, zb.head, side, -6) }   /* doubles over */
  else if (/arm/.test(z)) { kick(e, zb[z], side, 22); kick(e, zb.chest, UP, (z.endsWith('R') ? 1 : -1) * 9) }
  else { kick(e, zb[z], side, 15); e.knee = 0.7; kick(e, zb.hips, side, -4) }   /* a leg buckles */
  hitStop(boss ? 0.02 : 0.035); shake(boss ? 0.04 : 0.06);
  if (e.hp <= 0) { e.alive = false; die(e, dir, side, z); HOOK.onKill && HOOK.onKill(e, z, p); return }
  // a hit always breaks the aim (the genre's rule): the ring resets and he staggers through a directional reaction
  if (!boss || Math.random() < 0.35) { const nm = hitClip(e, dir, z), ts = boss ? 1.5 : 1.25; e.state = 'stagger'; e.t = 0; e.aimT = 0;
    e.stag = clamp(clipLen(e.c, nm) / ts * 0.72, 0.4, 1.1) + (e.knee ? 0.25 : 0); play(e.c, nm, { once: true, fade: 0.06, ts }) }
  HOOK.onHit && HOOK.onHit(e, z, p);
}
function disarm(e, dir) {
  if (e.D.boss) { e.aimT = 0; e.state = 'stagger'; e.t = 0; e.stag = 0.45; HOOK.onHit && HOOK.onHit(e, 'fist'); return }
  const g = e.gun; e.gun = null; if (g) { S.attach(g);   /* keeps its world place, turn and size */
    FLY.push({ m: g, vx: dir.x * 3 + rnd(-1, 1), vy: 4.5, vz: dir.z * 3 + rnd(-1, 1), w: rnd(10, 18), t: 0 }) }
  kick(e, e.c.zbone.armR, _ax.crossVectors(UP, dir).normalize().clone(), 26);
  e.alive = false; e.state = 'surrender'; e.t = 0; play(e.c, 'hands', { once: true, fade: 0.12 }); hitStop(0.05);
  HOOK.onDisarm && HOOK.onDisarm(e);
}
const FLY = [];
/* the death: a directional (or head-shot) death clip with its own fall and travel, carried a little further by the shove */
function die(e, dir, side, z) {
  const nm = deathClip(e, dir, z), head = z === 'head', ts = head ? 1.2 : 1.1;
  e.state = 'fall'; e.t = 0; e.aimT = 0; e.aw = 0;
  e.fall = { nm, dur: clipLen(e.c, nm) / ts, t: 0, vx: dir.x * (head ? 1.1 : 0.7), vz: dir.z * (head ? 1.1 : 0.7), rest: 0, thud: false };
  if (e.y > 0.5) { e.fall.vx = 0; e.fall.vz = 0 }   /* up on a container or the deck: no sliding off into thin air */
  play(e.c, nm, { once: true, fade: 0.07, ts });
  if (head) kick(e, e.c.zbone.head, side, 22);
  if (e.gun) { const g = e.gun; e.gun = null; S.attach(g); FLY.push({ m: g, vx: rnd(-1, 1) + dir.x, vy: 2.5, vz: rnd(-1, 1) + dir.z, w: rnd(6, 12), t: 0 }) }
}

// ---------- the aim: the gun arm swings onto the camera, then the wrist lines the barrel up (layered over the pistol idle) ----------
const _a = new V3(), _u = new V3(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function worldTurn(b, q) { b.parent.getWorldQuaternion(_pq); b.quaternion.premultiply(_pq).premultiply(q).premultiply(_pq.invert()); b.updateMatrixWorld(true) }
/* swing a chain so its end lies on the line from its root to a target */
function swing(root, end, tgt, w) { root.getWorldPosition(_a); end.getWorldPosition(_b); _u.subVectors(_b, _a).normalize(); _w.subVectors(tgt, _a).normalize();
  _q2.setFromUnitVectors(_u, _w); worldTurn(root, _qi.identity().slerp(_q2, w)) }
/* the gun arm points the pistol at tgt (the ground in front at low ready, the camera when aiming); the left hand comes onto the grip */
const _tg = new V3(), _gp = new V3();
function aimArm(e, tgt, w) { const bn = e.c.bn, gun = bn.Gun; if (!bn.RightArm || !bn.RightHand || !gun || w < 0.01) return;
  e.c.root.updateMatrixWorld(true);
  swing(bn.RightArm, gun, tgt, w);
  gun.getWorldPosition(_b); _u.set(0, 1, 0).applyQuaternion(gun.getWorldQuaternion(_wq)); _w.subVectors(tgt, _b).normalize();
  _q2.setFromUnitVectors(_u, _w); worldTurn(bn.RightHand, _qi.identity().slerp(_q2, w * 0.85));
  if (bn.LeftArm && bn.LeftHand) { gun.getWorldPosition(_gp); _gp.addScaledVector(_w, -0.04); swing(bn.LeftArm, bn.LeftHand, _gp, w * 0.9) } }

// ---------- each frame ----------
const _cp = new V3(), _fq = new THREE.Quaternion();
export function stepCrooks(dt, view) {
  let aiming = 0; for (const e of CR) if (e.state === 'aim') aiming++;
  for (let i = CR.length - 1; i >= 0; i--) { const e = CR[i], c = e.c, a = e.a; e.t += dt;
    const camX = cam.position.x, camZ = cam.position.z, toCam = Math.atan2(camX - e.x, camZ - e.z);
    if (e.state === 'pop') { e.lift = Math.min(0, e.lift + dt * 4.2); if (e.lift >= 0) { e.state = 'ready'; e.t = 0 } e.face = turn(e.face, toCam, dt * 10) }
    else if (e.state === 'enter') { const to = a.to, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz), sp = a.run ? 4.2 : 2.2;
      if (L < 0.08) { e.x = to[0]; e.z = to[1]; if (e.D.civ) { e.state = a.away ? 'flee' : 'cower'; e.t = 0; if (!a.away) play(c, 'cower', { fade: 0.25 }) } else { e.state = 'ready'; e.t = 0; play(c, idleOf(e), { fade: 0.25 }) } }
      else { const s = Math.min(L, sp * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); const n = a.run ? runOf(e) : walkOf(e); play(c, n, { ts: strideTs(c, n, sp) }) } }
    else if (e.state === 'ready') { e.face = turn(e.face, toCam, dt * 9);
      /* fair play: a crook only takes aim when the camera can see him (view.seen); hidden too long, he slips away (game.js) */
      const vis = !view.seen || view.seen(e); e.hid = vis ? 0 : (e.hid || 0) + dt;
      if ((e.cool -= dt) <= 0 && vis && aiming < (view.maxAim || 2)) { e.state = 'aim'; e.aimT = 0; aiming++; snd('rack', { vol: 0.25, x: e.x, z: e.z, gap: 0.2 }) } }
    else if (e.state === 'aim') { e.face = turn(e.face, toCam, dt * 12); e.aimT += dt * (view.tellK || 1);
      if (e.aimT >= e.D.tell) fireAt(e) }
    else if (e.state === 'recoil') { if (e.t > 0.4) { e.shots++;
        /* a boss moves to his next mark between volleys */
        if (a.marks && e.shots % 2 === 0) { e.mi = ((e.mi ?? -1) + 1) % a.marks.length; a.to = a.marks[e.mi]; e.state = 'enter'; e.t = 0 }
        else if (a.shots && e.shots >= a.shots && a.from) { e.state = 'leave'; e.t = 0 } else { e.state = 'ready'; e.cool = rnd(0.9, 1.7) * (e.D.boss ? 0.5 : 1); play(c, idleOf(e), { fade: 0.2 }) } } }
    else if (e.state === 'stagger') { if (e.t > (e.stag || 0.5)) { e.knee = 0; e.state = 'ready'; e.cool = rnd(0.5, 0.9); play(c, idleOf(e), { fade: 0.3 }) } }
    else if (e.state === 'leave') { const to = a.from, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz);
      if (L < 0.1) { e.state = 'gone'; e.alive = false } else { const s = Math.min(L, 3.6 * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, runOf(e), { ts: strideTs(c, runOf(e), 3.6) }) } }
    else if (e.state === 'cower') { e.face = turn(e.face, toCam, dt * 6); if (c.cur !== c.acts.cower) play(c, 'cower', { fade: 0.25 }); if (e.t > (a.hold || 3.5) && a.away) { e.state = 'flee'; e.t = 0 } }
    else if (e.state === 'flee') { const to = a.away, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz);
      if (L < 0.1) { e.state = 'gone'; e.alive = false; HOOK.onSaved && HOOK.onSaved(e) } else { const s = Math.min(L, 4.6 * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, 'run_civ', { ts: strideTs(c, 'run_civ', 4.6) }) } }
    else if (e.state === 'surrender') { if (e.t > 2.0) { e.state = 'gone' } }
    else if (e.state === 'fall') stepFall(e, dt);
    // the shove from hits, sliding off over a quarter second
    if (e.state !== 'fall') { e.x += e.kb.x * dt * 4; e.z += e.kb.z * dt * 4; e.kb.multiplyScalar(Math.max(0, 1 - dt * 9)) }
    c.root.position.set(e.x, e.y + e.lift - (e.knee ? 0.22 : 0), e.z);
    c.root.rotation.set(0, e.face, 0);
    if (c.mx) c.mx.update(dt);
    /* up on a container or the deck: the death clip's travel is shortened so the body stays on its perch */
    if (e.fall && e.y > 0.5 && c.hips && c.hips0) { c.hips.position.x = c.hips0.x + (c.hips.position.x - c.hips0.x) * 0.35; c.hips.position.z = c.hips0.z + (c.hips.position.z - c.hips0.z) * 0.35 }
    // the gun: low ready (muzzle at the ground ahead), raised onto the camera while the ring closes, held through the shot, lowered after
    const want = e.state === 'aim' ? clamp(e.aimT / (e.D.tell * 0.45), 0, 1) : e.state === 'recoil' ? (e.t < 0.25 ? 1 : 0) : 0;
    e.aw += (want - e.aw) * Math.min(1, dt * (want > e.aw ? 9 : 5));
    if (e.gun && e.alive) { const k = e.aw * e.aw * (3 - 2 * e.aw), s = (e.D.h || 1.8) / 1.8;
      _tg.set(e.x + Math.sin(e.face) * 1.6 * s, e.y + 0.15, e.z + Math.cos(e.face) * 1.6 * s).lerp(cam.position, k);
      aimArm(e, _tg, e.state === 'stagger' ? 0.25 : e.state === 'enter' || e.state === 'leave' ? 0.6 : 1) }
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

/* the fall plays out its clip; the shove slides the body (friction once down); a thud and a pool when the hips reach the ground;
   down and still it lies 2.5 s, then sinks away (never removed mid-fall) */
function stepFall(e, dt) { const f = e.fall, c = e.c; f.t += dt;
  e.x += f.vx * dt; e.z += f.vz * dt; const fr = f.thud ? 6 : 1.5; f.vx *= Math.max(0, 1 - dt * fr); f.vz *= Math.max(0, 1 - dt * fr);
  if (!f.thud && c.hips && f.t > 0.25) { c.hips.getWorldPosition(_cp); if (_cp.y - e.y < 0.32 || f.t > f.dur * 0.8) { f.thud = true; impact('stone', e.x, e.z); shake(0.03); FX.blood && e.y < 0.5 && FX.blood.add(_cp.x, _cp.z, rnd(0.8, 1.2)) } }
  if (f.t >= f.dur && Math.hypot(f.vx, f.vz) < 0.05) { f.rest += dt; if (f.rest > 2.5) { e.lift -= dt * 0.5; if (e.lift < -0.6) e.state = 'gone' } }
}

function fireAt(e) {
  e.state = 'recoil'; e.t = 0; e.aimT = 0; const c = e.c;
  const g = c.bn.Gun; if (g) { g.getWorldPosition(_cp); _u.set(0, 1, 0).applyQuaternion(g.getWorldQuaternion(_wq)); _cp.addScaledVector(_u, 0.2);
    sparks(_cp.x, _cp.y, _cp.z, 4, [1, 0.8, 0.4], 6); muzzleLight(_cp.x, _cp.y - 1.6, _cp.z) }
  kick(e, c.zbone.armR, _ax.set(1, 0, 0).applyAxisAngle(UP, e.face), -14); kick(e, c.zbone.chest, _ax.set(1, 0, 0).applyAxisAngle(UP, e.face), -3);
  snd('pistol', { vol: 0.8, x: e.x, z: e.z, rate: e.D.boss ? 0.8 : 1 });
  HOOK.onShot && HOOK.onShot(e);
}
