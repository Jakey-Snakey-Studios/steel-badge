// Steel Badge 0.12.0: powered rounds (Jacob, 23 Dec 2026: "powerups for random enhanced bullets ... several powered up shot types to help move the gameplay").
// One trigger, no new buttons: a takedown now and then throws an ammunition box in the air; shoot it and the gun loads what's inside for a few shots.
import { THREE, S, cam, CLOCK, rnd, clamp, shake, hitStop } from './core.js';
import { FX, airBlast, SHARE, sparks, flash, shockwave } from './fx.js';
import { rayCover3 } from './world.js';
import { snd } from './audio.js';
import { CR, HIT, crookRay, hitCrook, blastCrooks, fellCrook, stunCrook, stagCrook } from './crooks.js';
import { ST, pickStage, hitStage } from './stage.js';
import { H as HELI, pickHeli, hitHeli } from './heli.js';
const V3 = THREE.Vector3;

/* n: shots in a box, cd: seconds between shots, c: its colour (gun lights, muzzle flash, ammo row, box). Names are Jacob's call */
export const KINDS = {
  hex: { name: 'High-Ex', n: 6, cd: JSSGun.gap(3), c: [1, 0.48, 0.1], kick: 1.8, say: 'Everything Near It Goes Down' },
  inc: { name: 'Incendiary', n: 8, cd: JSSGun.gap(2), c: [1, 0.2, 0.12], kick: 1.2, say: 'Fire Spreads Man To Man' },
  ap: { name: 'Armor Piercing', n: 8, cd: JSSGun.gap(2), c: [0.92, 0.95, 1], kick: 2.0, say: 'Straight Through Cover' },
  ric: { name: 'Ricochet', n: 8, cd: JSSGun.gap(1), c: [0.3, 1, 0.42], kick: 1.1, say: 'One Round, Four Men' },
  arc: { name: 'Stun Arc', n: 8, cd: JSSGun.gap(2), c: [0.3, 0.68, 1], kick: 1.0, say: 'Stops Them Cold' },
  tri: { name: 'Triple Shot', n: 10, cd: JSSGun.gap(2), c: [1, 0.82, 0.18], kick: 1.5, say: 'Three Rounds Find Three Men' }
};
export const css = k => 'rgb(' + KINDS[k].c.map(v => Math.round(v * 255)).join(',') + ')';
/* k, n: what's loaded; bag: the shuffled order (all six before any repeats); left: takedowns to the next box; cap: the box in the air */
export const SP = { k: null, n: 0, bag: [], last: null, left: 4, boss: 0, cap: null, src: null, hook: {}, stats: { boxes: 0, taken: 0 } };
export const roundHooks = h => SP.hook = h;
const later = [], fires = [], bolts = [];

// ---------- the box ----------
function nextKind() { if (!SP.bag.length) { SP.bag = Object.keys(KINDS); for (let i = SP.bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [SP.bag[i], SP.bag[j]] = [SP.bag[j], SP.bag[i]] } if (SP.bag[SP.bag.length - 1] === SP.last) SP.bag.reverse() } return SP.last = SP.bag.pop() }
let lab = null;
function label() { if (!lab) { lab = document.createElement('div'); lab.id = 'capl'; document.body.appendChild(lab) } return lab }
/* thrown from x, y, z (a man going down) to a spot part of the way to the cop, inside the picture */
export function dropCap(x, y, z, k = nextKind()) { if (SP.cap || !SP.src) return false; const o = SP.src.clone(true); S.add(o);
  /* it glows in its round's color, so it reads in the dark levels too */ o.traverse(m => { if (m.isMesh) { const q = m.material = m.material.clone(), c = KINDS[k].c; q.color.setRGB(1.6, 1.6, 1.6); q.emissive.setRGB(0.03 + c[0] * 0.3, 0.03 + c[1] * 0.3, 0.03 + c[2] * 0.3) } });
  const b = new V3(x + (cam.position.x - x) * 0.35, Math.max(2.1, cam.position.y + 0.5), z + (cam.position.z - z) * 0.35); SP.cap = { o, k, p: new V3(x, y, z), a: new V3(x, y, z), b, t: 0, T: 6 }; o.position.copy(SP.cap.p);
  const l = label(); l.textContent = KINDS[k].name; l.style.color = css(k); SP.stats.boxes++; snd('rack', { vol: 0.5, x, z }); return true }
function endCap() { if (!SP.cap) return; S.remove(SP.cap.o); SP.cap = null; label().style.display = 'none' }
/* open: there is still something to shoot at this stop */
export function countKill(e, open) { if (SP.k || SP.cap) return; if (--SP.left > 0 || !open) return; if (dropCap(e.x, (e.y || 0) + 1.2, e.z)) SP.left = 7 + ((Math.random() * 4) | 0) }
export function countBoss(x, y, z) { if (SP.k || SP.cap) return; if (++SP.boss >= 14 && dropCap(x, y, z)) SP.boss = 0 }
const _a = new V3(), _b = new V3(), _c = new V3(), _s = new V3();
export function pickCap(o, d) { const c = SP.cap; if (!c || c.t < 0.15) return false; _a.subVectors(c.p, o); const t = _a.dot(d); if (t < 0.2) return false; const r = Math.max(0.42, t * HIT.tf * 2 * 0.05) * HIT.k; return _a.lengthSq() - t * t < r * r }
export function takeCap() { const c = SP.cap; if (!c) return; const { x, y, z } = c.p, q = KINDS[c.k].c; for (let i = 0; i < 14; i++) FX.glow.add({ x, y, z, vx: rnd(-2, 2), vy: rnd(-1, 2.5), vz: rnd(-2, 2), life: rnd(0.3, 0.6), s0: 0.35, s1: 0.05, c: q, a0: 1, a1: 0, drag: 2 });
  FX.glow.add({ x, y, z, life: 0.25, s0: 1, s1: 3.2, c: q, a0: 0.9, a1: 0 }); const k = c.k; endCap(); SP.stats.taken++; load(k) }
export function load(k) { SP.k = k; SP.n = KINDS[k].n; snd('rload', { vol: 0.9 }); SP.hook.onLoad && SP.hook.onLoad(k) }
function spend() { if (--SP.n <= 0) { SP.k = null; SP.n = 0; SP.hook.onEmpty && SP.hook.onEmpty() } }

// ---------- one shot ----------
/* what the round meets first */
function probe(o, d) { let t = 120; const c = rayCover3(o, d, 120); if (c) t = c.t; if (d.y < 0) t = Math.min(t, -o.y / d.y);
  const h = crookRay(o, d, t), q = pickStage(o, d, h ? h.t : t), g = HELI.on ? pickHeli(o, d, q ? q.t : h ? h.t : t, HIT.k) : null, m = g || q || h, T = m ? m.t : t;
  return { t: T, h: g || q ? null : h, q: g ? null : q, g, none: !m && t >= 120, p: new V3().copy(o).addScaledVector(d, T) } }
const alive = e => e.alive && !e.D.civ && e.state !== 'gone' && e.state !== 'wait' && e.c.spine;
const chest = (e, out) => e.c.spine.getWorldPosition(out);
function onScreen(v) { _s.copy(v).project(cam); return _s.z < 1 && Math.abs(_s.x) < 1.02 && Math.abs(_s.y) < 1.05 }
/* the nearest men to a point, nearest first */
function near(p, r, n, not) { const l = []; for (const e of CR) { if (!alive(e) || not.has(e)) continue; const q = chest(e, new V3()), d = q.distanceTo(p); if (d < r && onScreen(q)) l.push({ e, q, d }) } return l.sort((a, b) => a.d - b.d).slice(0, n) }
const streak = (a, b, c, w = 0.03, life = 0.09) => FX.lines.add({ A: [a.x, a.y, a.z], B: [b.x, b.y, b.z], life, w, c, slide: true });
function heli(q, o, d, n) { for (let i = 0; i < n && HELI.on && HELI.st !== 'down'; i++) { hitHeli(q, o, d); if (q.rocket) break } }
const after = (t, f) => later.push({ t, f });
/* o, d: the ray (aim help already applied), mz: the muzzle. Returns true when it struck something that counts */
export function fireRound(o, d, mz) { const k = SP.k, K = KINDS[k], r = probe(o, d), c = K.c; let hit = !!(r.h || r.q || r.g); spend();
  if (r.h && r.h.e.D.civ) { hitCrook(r.h, d, 1, 1); return false }   /* never more than a plain round for a civilian */
  if (k === 'hex') { streak(mz, r.p, c, 0.05); snd('rhex', { vol: 0.95, det: 0.04 }); if (r.none) return false;
    if (r.g) heli(r.g, o, d, 4); if (r.q) hitStage(r.q, o, d);
    const { x, y, z } = r.p, py = Math.max(0.5, y); bang(x, py, z); shockwave(x, z, 3.6); snd('drumboom', { vol: 0.8, x, z, gap: 0.05 }); shake(0.2); hitStop(0.05); const n = blastCrooks(x, py, z, 2.7, 4); if (n > 1) SP.hook.onMulti && SP.hook.onMulti(k, n); return hit || n > 0 }
  if (k === 'inc') { streak(mz, r.p, c, 0.045); snd('gun', { vol: 0.7, rate: 0.85 }); snd('rinc', { vol: 0.8 }); if (r.none) return false;
    if (r.g) { heli(r.g, o, d, 2); return true } if (r.q) { hitStage(r.q, o, d); return true }
    if (r.h) { hitCrook(r.h, d, 0.5, 0.8); ignite(r.h.e, 0) }
    fires.push({ p: r.p.clone().setY(Math.max(0.05, r.h ? r.h.e.y : r.p.y)), t: 0, acc: 0 }); if (fires.length > 6) fires.shift(); return hit }
  if (k === 'ap') { snd('rap', { vol: 1, det: 0.04 }); const T = d.y < 0 ? Math.min(60, -o.y / d.y) : 60, not = new Set(), men = []; let from = 0;
    for (let i = 0; i < 6; i++) { const h = crookRay(o, d, T, not); if (!h) break; not.add(h.e); if (!h.e.D.civ && h.t >= from) men.push(h) }
    const g = HELI.on ? pickHeli(o, d, T, HIT.k) : null, q = pickStage(o, d, T); let up = 0; for (const h of men) { if (h.e.alive) up++; hitCrook(h, d, h.e.D.armour && !h.e.D.boss ? 5 : 2.5, 1.6)   /* a guard's plates don't count */ } if (q) hitStage(q, o, d); if (g) heli(g, o, d, 3);
    const e = _c.copy(o).addScaledVector(d, g ? g.t : T); streak(mz, e, c, 0.09, 0.14); streak(mz, e, [0.5, 0.75, 1], 0.2, 0.1);
    const w = rayCover3(o, d, T); if (w) { const x = o.x + d.x * w.t, y = o.y + d.y * w.t, z = o.z + d.z * w.t; sparks(x, y, z, 16, [1, 0.9, 0.7], 9); snd('hitmetal', { vol: 0.6, x, z }); for (let i = 0; i < 5; i++) FX.puff.add({ x, y, z, vx: rnd(-1, 1), vy: rnd(0, 1.4), vz: rnd(-1, 1), life: rnd(0.4, 0.8), s0: 0.3, s1: 1.1, c: [0.7, 0.68, 0.64], a0: 0.5, a1: 0, drag: 2 }) }
    shake(0.1); if (up > 1) SP.hook.onMulti && SP.hook.onMulti(k, up); return !!(men.length || q || g) }
  if (k === 'ric') { streak(mz, r.p, c, 0.04); snd('rric', { vol: 0.85, det: 0.05 }); if (r.none) return false; const not = new Set(); if (r.g) { heli(r.g, o, d, 2); return true } if (r.q) hitStage(r.q, o, d);
    if (r.h) { not.add(r.h.e); hitCrook(r.h, d, 1.5, 1) } else sparks(r.p.x, r.p.y, r.p.z, 8, c, 8); hop(r.p.clone(), not, 3, r.h ? 1 : 0); return true }
  if (k === 'arc') { snd('rarc', { vol: 0.85, det: 0.05 }); bolt(mz, r.p, 0.16); if (r.none) return false; if (r.g) { heli(r.g, o, d, 3); return true } if (r.q) hitStage(r.q, o, d); snd('zap', { vol: 0.8, x: r.p.x, z: r.p.z });
    flash(r.p.x, r.p.y, r.p.z, 6, 0.16, 0x6ab4ff, 9); const not = new Set(); let n = 0; if (r.h && alive(r.h.e)) { not.add(r.h.e); stunCrook(r.h.e, d); n++ } else if (r.h) not.add(r.h.e);
    let p = r.p.clone(); for (const m of near(p, r.h ? 4.5 : 3, 3, not)) { const a = p.clone(); n++; after(0.06 * n, () => { if (!alive(m.e)) return; chest(m.e, _a); bolt(a, _a, 0.2); snd('zap', { vol: 0.6, x: _a.x, z: _a.z, gap: 0.02 }); stunCrook(m.e, _b.subVectors(_a, a).setY(0).normalize().clone()) }) }
    if (n > 1) SP.hook.onMulti && SP.hook.onMulti(k, n); return n > 0 || !!r.q }
  /* triple (all three at a boss are worth under two plain rounds): the first follows the aim, the others go to the men nearest the crosshair (or join it) */
  snd('shotgun', { vol: 0.75, det: 0.05 }); snd('gun', { vol: 0.5 }); const men = []; _s.copy(r.p).project(cam); const ax = _s.x, ay = _s.y, asp = cam.aspect;
  for (const e of CR) { if (!alive(e) || (r.h && r.h.e === e)) continue; const q = chest(e, new V3()); _s.copy(q).project(cam); if (_s.z > 1 || Math.abs(_s.x) > 1) continue; const s = Math.hypot((_s.x - ax) * asp, _s.y - ay); if (s < 0.75) men.push({ q, s }) } men.sort((a, b) => a.s - b.s);
  const shot = (dd, R, x) => { streak(mz, R.p, c, 0.035); if (R.h && !R.h.e.D.civ) hitCrook(R.h, dd, R.h.e.D.boss ? (x ? 0.35 : 1) : 1.5, 1); else if (R.q) hitStage(R.q, o, dd); else if (R.g) heli(R.g, o, dd, 1); else if (!R.none) sparks(R.p.x, R.p.y, R.p.z, 5, [1, 0.85, 0.55], 6); return !!((R.h && !R.h.e.D.civ) || R.q || R.g) };
  hit = shot(d, r); for (let i = 0; i < 2; i++) { const m = men[i], dd = new V3(); if (m) dd.subVectors(m.q, o).normalize(); else dd.copy(d).addScaledVector(_a.set(1, 0, 0).applyQuaternion(cam.quaternion), (i ? 1 : -1) * 0.012).normalize(); hit = shot(dd, probe(o, dd), true) || hit } return hit }
/* the High-Ex burst: only the hot start of the flipbook (its later frames are a flat red ball), then streaks, thrown grit and dark smoke */
export function bang(x, y, z) { airBlast({ x, y, z, life: 0.34, s0: 3.2, s1: 5.0, r: rnd(-.3, .3), f0: 0, f1: 9, a0: 1, a1: 0, fade: 0.5 }); FX.flashS.add({ x, y, z, life: 0.08, s0: 3.6, s1: 5, c: [1, 0.95, 0.85], a0: 1, a1: 0 }); FX.glow.add({ x, y, z, life: 0.35, s0: 7, s1: 4, c: [1, 0.55, 0.2], a0: 0.7, a1: 0 });
  if (!SHARE.on) for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), u = rnd(1, 4); FX.puff.add({ x: x + Math.cos(a) * 0.4, y: y + rnd(-.2, .4), z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * u, vy: rnd(0.6, 2.4), vz: Math.sin(a) * u, life: rnd(0.6, 1.2), s0: 0.8, s1: rnd(1.8, 2.8), c: i < 4 ? [0.95, 0.5, 0.2] : [0.3, 0.28, 0.27], a0: 0.6, a1: 0, drag: 3, vr: rnd(-1, 1), fade: 0.12 }) }
  for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), u = rnd(4, 10); FX.lines.add({ p: [x, y, z], v: [Math.cos(a) * u, rnd(1, 7), Math.sin(a) * u], len: 0.09, grav: 9, life: rnd(0.35, 0.8), w: 0.05, c: [1, 0.65, 0.25] }) } sparks(x, y, z, 18, [1, 0.75, 0.35], 11); flash(x, y, z, 9, 0.25, 0xff9a4a, 14) }
/* the next jump of a ricochet */
function hop(p, not, left, n) { if (!left) { if (n > 1) SP.hook.onMulti && SP.hook.onMulti('ric', n); return } const m = near(p, 9, 1, not)[0]; if (!m) { hop(p, not, 0, n); return } after(0.07, () => { not.add(m.e); if (!alive(m.e)) { hop(p, not, left - 1, n); return } chest(m.e, _a); streak(p, _a, KINDS.ric.c, 0.05, 0.12); snd('bric', { vol: 0.7, x: _a.x, z: _a.z, gap: 0.02 }); const d = _b.subVectors(_a, p).normalize().clone(), q = _a.clone(); hitCrook({ e: m.e, zone: 'chest', t: 1, p: q.clone() }, d, 1.5, 1); hop(q, not, left - 1, n + 1) }) }

// ---------- fire ----------
/* a man alight can't aim; he goes down in under a second, and passes it on to anyone within 1.9 m. A boss burns for 4 points and shrugs it off */
function ignite(e, gen) { if (!alive(e) || e.burn) return; e.burn = { t: 0, gen, acc: 0, did: false }; snd('rinc', { vol: 0.5, x: e.x, z: e.z, gap: 0.05 }); stagCrook(e, 1.3) }
function flameOn(x, y, z, k) { FX.fire.add({ x: x + rnd(-.16, .16) * k, y: y + rnd(-.2, .2), z: z + rnd(-.16, .16) * k, vx: rnd(-.25, .25), vy: rnd(0.7, 1.6), vz: rnd(-.25, .25), life: rnd(0.28, 0.5), s0: rnd(0.55, 0.85) * k, s1: 0.15, c: [1, rnd(0.6, 0.85), 0.45], a0: 0.95, a1: 0, vr: rnd(-2, 2) }) }
function stepFire(dt) {
  for (const e of CR) { const b = e.burn; if (!b) continue; b.t += dt; const end = e.D.boss ? 1.6 : 2.2; if (b.t > end || e.state === 'gone' || e.melt > 0) { e.burn = null; continue }
    if ((b.acc += dt) > 0.035) { b.acc = 0; for (const n of ['chest', 'hips', 'head']) { const q = e.c.zbone[n]; if (!q) continue; q.getWorldPosition(_a); flameOn(_a.x, _a.y, _a.z, n === 'head' ? 0.7 : 1) } chest(e, _a); FX.glow.add({ x: _a.x, y: _a.y, z: _a.z, life: 0.06, s0: 2.8, c: [1, 0.45, 0.12], a0: 0.5, a1: 0.2 }) }
    if (e.D.boss) { if (e.alive && Math.floor(b.t / 0.4) > Math.floor((b.t - dt) / 0.4)) { chest(e, _a); hitCrook({ e, zone: 'hips', t: 1, p: _a.clone() }, _b.subVectors(_a, cam.position).normalize().clone(), 1, 0) } continue }
    if (!b.did && b.t > 0.35) { b.did = true; if (b.gen < 3) for (const o of CR) if (o !== e && alive(o) && !o.burn && Math.hypot(o.x - e.x, o.z - e.z) < 1.9 && Math.abs(o.y - e.y) < 1.2) ignite(o, b.gen + 1) }
    if (e.alive && b.t > 0.8) fellCrook(e, _b.set(e.x - cam.position.x, 0, e.z - cam.position.z).normalize().clone(), 'fire') }
  for (let i = fires.length - 1; i >= 0; i--) { const f = fires[i]; if ((f.t += dt) > 2.4) { fires.splice(i, 1); continue } if ((f.acc += dt) > 0.05) { f.acc = 0; for (let n = 0; n < 2; n++) flameOn(f.p.x + rnd(-.45, .45), f.p.y + 0.15, f.p.z + rnd(-.3, .3), 1 - f.t / 3.2); FX.glow.add({ x: f.p.x, y: f.p.y + 0.3, z: f.p.z, life: 0.08, s0: 2.2, c: [1, 0.42, 0.1], a0: 0.3 * (1 - f.t / 2.4), a1: 0.1 }) }
    for (const e of CR) if (alive(e) && !e.burn && Math.hypot(e.x - f.p.x, e.z - f.p.z) < 1.1 && Math.abs(e.y - f.p.y) < 1.5) ignite(e, 1) } }
// ---------- lightning ----------
function bolt(a, b, T) { bolts.push({ a: a.clone(), b: b.clone(), t: 0, T, acc: 1 }) }
function stepBolts(dt) { for (let i = bolts.length - 1; i >= 0; i--) { const q = bolts[i]; if ((q.t += dt) > q.T) { bolts.splice(i, 1); continue } if ((q.acc += dt) < 0.03) continue; q.acc = 0; const L = q.a.distanceTo(q.b), n = clamp(Math.ceil(L / 0.45), 7, 18), j = Math.min(0.2, L * 0.035);
  for (let s = 0; s < 3; s++) { _a.copy(q.a); for (let m = 1; m <= n; m++) { _b.lerpVectors(q.a, q.b, m / n); const w = clamp(_b.distanceTo(cam.position) / 8, 0.12, 1); if (m < n) { _b.x += rnd(-j, j) * w; _b.y += rnd(-j, j) * w; _b.z += rnd(-j, j) * w } FX.lines.add({ A: [_a.x, _a.y, _a.z], B: [_b.x, _b.y, _b.z], life: 0.055, w: (s === 1 ? 0.045 : 0.1) * w, c: s === 1 ? [1, 1, 1] : [0.2, 0.55, 1] }); _a.copy(_b) } }
  FX.glow.add({ x: q.b.x, y: q.b.y, z: q.b.z, life: 0.07, s0: 2.4, c: [0.3, 0.65, 1], a0: 0.95, a1: 0 }) } }

// ---------- each frame ----------
export function stepRounds(dt) {
  for (let i = 0; i < later.length; i++) later[i].t -= dt; for (let i = 0; i < later.length;) { if (later[i].t <= 0) later.splice(i, 1)[0].f(); else i++ }
  stepFire(dt); stepBolts(dt); const c = SP.cap; if (!c) return; c.t += dt; if (c.t > c.T) { endCap(); return }
  /* the cop may push up past it: it keeps 4 m ahead of him */
  cam.getWorldDirection(_c); const ahead = _a.subVectors(c.b, cam.position).dot(_c); if (ahead < 4) c.b.addScaledVector(_c.setY(0).normalize(), 4 - ahead);
  const u = clamp(c.t / 0.7, 0, 1), e = 1 - (1 - u) ** 2, q = KINDS[c.k].c; c.p.lerpVectors(c.a, c.b, e); c.p.y += Math.sin(u * Math.PI) * 0.7 + Math.sin(c.t * 3) * 0.05 * u; c.o.position.copy(c.p); c.o.rotation.set(0.25, c.t * 2.2, 0.1); c.o.visible = c.t < c.T - 1.3 || (c.t * 9 | 0) % 2 === 0;
  if (c.o.visible) { FX.glow.add({ x: c.p.x, y: c.p.y, z: c.p.z, life: CLOCK.h, s0: 1.9, c: q, a0: 0.42, a1: 0.42 }); FX.glow.add({ x: c.p.x, y: c.p.y, z: c.p.z, life: CLOCK.h, s0: 0.9, c: q, a0: 0.4, a1: 0.4 }) }
  _s.copy(c.p); _s.y += 0.42; _s.project(cam); const l = label(), on = c.o.visible && _s.z < 1; l.style.display = on ? 'block' : 'none'; if (on) l.style.transform = `translate(${((_s.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _s.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)` }
/* all: a new run (what's loaded goes too); otherwise only what's in the air */
export function resetRounds(all) { endCap(); later.length = fires.length = bolts.length = 0; SP.boss = 0; if (all) { SP.k = null; SP.n = 0; SP.left = 4; SP.bag = []; SP.last = null; SP.stats.boxes = SP.stats.taken = 0 } }
