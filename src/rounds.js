// Steel Badge 0.12.0: powered rounds (Jacob, 23 Dec 2026: "powerups for random enhanced bullets ... several powered up shot types to help move the gameplay").
// One trigger, no new buttons: a takedown now and then throws an ammunition box in the air; shoot it and the gun loads what's inside for a few shots.
import { THREE, S, cam, CLOCK, rnd, clamp, shake, hitStop } from './core.js';
import { FX, airBlast, SHARE, sparks, flash, shockwave } from './fx.js';
import { rayCover3 } from './world.js';
import { snd } from './audio.js';
import { CR, HIT, crookRay, hitCrook, blastCrooks, fellCrook, stagCrook } from './crooks.js';
import { ST, pickStage, hitStage, present, backGlow } from './stage.js';
import { H as HELI, pickHeli, hitHeli } from './heli.js';
const V3 = THREE.Vector3;

/* 0.21.0 (Jacob: "the ammo types aren't good"): six rounds, most of them a coloured streak, became four real ones that feel different from each other and from the pistol.
   n: shots in a pickup, cd: seconds between shots, c: its colour (the tag, the ammo row, a touch of light on the gun). Names are Jacob's call (working names) */
export const KINDS = {
  ap: { name: 'Magnum', n: 6, cd: JSSGun.gap(3), c: [1, 0.86, 0.62], kick: 2.6, say: 'Straight Through Cover' },
  tri: { name: 'Buckshot', n: 6, cd: JSSGun.gap(3), c: [0.95, 0.3, 0.16], kick: 2.4, say: 'Close And Wide' },
  hex: { name: 'High-Ex', n: 5, cd: JSSGun.gap(3), c: [1, 0.55, 0.12], kick: 2.0, say: 'Everything Near It Goes Down' },
  inc: { name: 'Incendiary', n: 8, cd: JSSGun.gap(2), c: [1, 0.4, 0.1], kick: 1.3, say: 'Fire Spreads Man To Man' }
};
export const css = k => 'rgb(' + KINDS[k].c.map(v => Math.round(v * 255)).join(',') + ')';
/* k, n: what's loaded; bag: the shuffled order (all four before any repeats); left: takedowns to the next box; cap: the box in the air */
export const SP = { k: null, n: 0, bag: [], last: null, left: 4, boss: 0, cap: null, src: {}, hook: {}, stats: { boxes: 0, taken: 0 } };
export const roundHooks = h => SP.hook = h;
const fires = [];

// ---------- the box ----------
function nextKind() { if (!SP.bag.length) { SP.bag = Object.keys(KINDS); for (let i = SP.bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [SP.bag[i], SP.bag[j]] = [SP.bag[j], SP.bag[i]] } if (SP.bag[SP.bag.length - 1] === SP.last) SP.bag.reverse() } return SP.last = SP.bag.pop() }
let lab = null;
function label() { if (!lab) { lab = document.createElement('div'); lab.id = 'capl'; document.body.appendChild(lab) } return lab }
/* thrown from x, y, z (a man going down) to a spot part of the way to the cop, inside the picture */
/* src: one real model for each round (game.js builds them from harbor.js) */
export function dropCap(x, y, z, k = nextKind()) { const src = SP.src[k]; if (SP.cap || !src) return false; const o = src.clone(true); S.add(o);
  /* it comes to rest beside the men, not in front of them: the clearest of four spots to either side, at chest height */
  const mx = x + (cam.position.x - x) * 0.4, mz = z + (cam.position.z - z) * 0.4, dx = cam.position.x - x, dz = cam.position.z - z, L = Math.hypot(dx, dz) || 1, b = new V3(); let top = -9; const sc = (v, w) => { _s.set(v, 1.5, w).project(cam); return _s.x };
  for (const s of [-1.9, -1.2, 1.2, 1.9]) { const bx = mx - dz / L * s, bz = mz + dx / L * s, u = sc(bx, bz); let clear = 0.45; for (const e of CR) if (e.alive && e.state !== 'wait') clear = Math.min(clear, Math.abs(sc(e.x, e.z) - u)); const v = clear - Math.max(0, Math.abs(u) - 0.55) * 3; if (v > top) { top = v; b.set(bx, Math.max(1.2, cam.position.y - 0.15), bz) } } SP.cap = { o, k, p: new V3(x, y, z), a: new V3(x, y, z), b, t: 0, T: 6.5 }; o.position.copy(SP.cap.p);
  const l = label(); l.textContent = KINDS[k].name; l.style.setProperty('--c', css(k)); SP.stats.boxes++; snd('swish', { vol: 0.5, rate: 0.8, x, z }); snd('rack', { vol: 0.5, x, z, delay: 0.1 }); return true }
function endCap() { if (!SP.cap) return; S.remove(SP.cap.o); SP.cap = null; label().style.display = 'none' }
/* open: there is still something to shoot at this stop */
export function countKill(e, open) { if (SP.k || SP.cap) return; if (--SP.left > 0 || !open) return; if (dropCap(e.x, (e.y || 0) + 1.2, e.z)) SP.left = 7 + ((Math.random() * 4) | 0) }
export function countBoss(x, y, z) { if (SP.k || SP.cap) return; if (++SP.boss >= 14 && dropCap(x, y, z)) SP.boss = 0 }
const _a = new V3(), _b = new V3(), _c = new V3(), _s = new V3();
export function pickCap(o, d) { const c = SP.cap; if (!c || c.t < 0.15) return false; _a.subVectors(c.p, o); const t = _a.dot(d); if (t < 0.2) return false; const r = Math.max(0.42, t * HIT.tf * 2 * 0.05) * HIT.k; return _a.lengthSq() - t * t < r * r }
export function takeCap() { const c = SP.cap; if (!c) return; const { x, y, z } = c.p, q = KINDS[c.k].c; FX.flashS.add({ x, y, z, life: 0.07, s0: 0.7, s1: 1.1, c: [1, 0.95, 0.85], a0: 0.9, a1: 0 }); FX.glow.add({ x, y, z, life: 0.22, s0: 1.2, s1: 2.2, c: q, a0: 0.5, a1: 0 }); sparks(x, y, z, 16, [1, 0.85, 0.55], 6);
  snd('hitmetal', { vol: 0.6, x, z }); const k = c.k; endCap(); SP.stats.taken++; load(k) }
export function load(k) { SP.k = k; SP.n = KINDS[k].n; snd('rload', { vol: 0.9 }); SP.hook.onLoad && SP.hook.onLoad(k) }
function spend() { if (--SP.n <= 0) { SP.k = null; SP.n = 0; SP.hook.onEmpty && SP.hook.onEmpty() } }

// ---------- one shot ----------
/* what the round meets first */
function probe(o, d) { let t = 120; const c = rayCover3(o, d, 120); if (c) t = c.t; if (d.y < 0) t = Math.min(t, -o.y / d.y);
  const h = crookRay(o, d, t), q = pickStage(o, d, h ? h.t : t), g = HELI.on ? pickHeli(o, d, q ? q.t : h ? h.t : t, HIT.k) : null, m = g || q || h, T = m ? m.t : t;
  return { t: T, h: g || q ? null : h, q: g ? null : q, g, none: !m && t >= 120, p: new V3().copy(o).addScaledVector(d, T) } }
const alive = e => e.alive && !e.D.civ && e.state !== 'gone' && e.state !== 'wait' && e.c.spine;
const chest = (e, out) => e.c.spine.getWorldPosition(out);
const streak = (a, b, c, w = 0.03, life = 0.09) => FX.lines.add({ A: [a.x, a.y, a.z], B: [b.x, b.y, b.z], life, w, c, slide: true });
function heli(q, o, d, n) { for (let i = 0; i < n && HELI.on && HELI.st !== 'down'; i++) { hitHeli(q, o, d); if (q.rocket) break } }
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
  /* the magnum: one heavy slug. It goes through cover, and through the man behind it, and throws whoever it hits */
  if (k === 'ap') { snd('rmag', { vol: 1, det: 0.03 }); snd('tail', { vol: 0.5, rate: 0.8, delay: 0.03 }); const T = d.y < 0 ? Math.min(60, -o.y / d.y) : 60, not = new Set(), men = [];
    for (let i = 0; i < 6; i++) { const h = crookRay(o, d, T, not); if (!h) break; not.add(h.e); if (!h.e.D.civ) men.push(h) }
    const g = HELI.on ? pickHeli(o, d, T, HIT.k) : null, q = pickStage(o, d, T); let up = 0; for (const h of men) { if (h.e.alive) up++; if (h.zone === 'fist') h.zone = 'armR'; hitCrook(h, d, h.e.D.boss ? 2.5 : 5, 2.2) } if (q) hitStage(q, o, d); if (g) heli(g, o, d, 3);
    streak(mz, _c.copy(o).addScaledVector(d, g ? g.t : T), c, 0.05, 0.1);
    const w = rayCover3(o, d, T); if (w) { const x = o.x + d.x * w.t, y = o.y + d.y * w.t, z = o.z + d.z * w.t; sparks(x, y, z, 16, [1, 0.9, 0.7], 9); snd('hitmetal', { vol: 0.6, x, z }); for (let i = 0; i < 6; i++) FX.puff.add({ x, y, z, vx: rnd(-1, 1) - d.x, vy: rnd(0, 1.4), vz: rnd(-1, 1) - d.z, life: rnd(0.4, 0.8), s0: 0.3, s1: 1.1, c: [0.7, 0.68, 0.64], a0: 0.5, a1: 0, drag: 2 }) }
    else if (!men.length && !q && !g && T < 60) ground(r.p); shake(0.12); if (up > 1) SP.hook.onMulti && SP.hook.onMulti(k, up); return !!(men.length || q || g) }
  /* buckshot: nine pellets in a cone. One man close up takes them all and is thrown; further out they spread over the group. A man's pellets are added up into one hit, so he reacts once and hard */
  snd('rbuck', { vol: 1, det: 0.03 }); snd('tail', { vol: 0.45, rate: 0.9, delay: 0.03 }); shake(0.1); const men = new Map(), things = new Map(); let hel = null, hn = 0; _a.set(1, 0, 0).applyQuaternion(cam.quaternion); _b.set(0, 1, 0).applyQuaternion(cam.quaternion); const R = _a.clone(), U = _b.clone(), a0 = rnd(0, 6.28);
  for (let i = 0; i < 9; i++) { const an = a0 + i * 2.4, m = i ? 0.04 * Math.sqrt(i / 8) : 0, dd = new V3().copy(d).addScaledVector(R, Math.cos(an) * m).addScaledVector(U, Math.sin(an) * m * 0.8).normalize(), p = i ? probe(o, dd) : r; if (i % 2 === 0) streak(mz, p.p, [1, 0.85, 0.6], 0.016, 0.06);
    if (p.h && !p.h.e.D.civ) { const e = men.get(p.h.e); if (e) { e.n++; if (RANK[p.h.zone] > RANK[e.h.zone]) e.h = p.h } else men.set(p.h.e, { h: p.h, n: 1, d: dd }); hit = true } else if (p.q) { const n = things.get(p.q.it) || 0; things.set(p.q.it, n + 1); if (n < 2) hitStage(p.q, o, dd); hit = true }   /* at most two hits a shell on any one thing, or a shell would blow up the van */ else if (p.g) { hel = hel || p.g; hn++; hit = true } else if (!p.none && !p.h) ground(p.p) }
  let up = 0; for (const { h, n, d: dd } of men.values()) { if (h.e.alive) up++; if (h.zone === 'fist') h.zone = 'armR'; hitCrook(h, dd, h.e.D.boss ? Math.min(1.8, 0.35 * n) : 0.85 * n, 0.9 + 0.16 * n) } if (hel) heli(hel, o, d, hn > 5 ? 2 : 1); if (up > 1) SP.hook.onMulti && SP.hook.onMulti(k, up); return hit }
const RANK = { fist: 0, armL: 1, armR: 1, legL: 2, legR: 2, uarmL: 3, uarmR: 3, thighL: 3, thighR: 3, hips: 4, gut: 5, chest: 6, head: 7 };
function ground(p) { sparks(p.x, p.y, p.z, 3, [1, 0.85, 0.55], 5); FX.puff.add({ x: p.x, y: p.y, z: p.z, vx: rnd(-.5, .5), vy: rnd(0.3, 1), vz: rnd(-.5, .5), life: rnd(0.3, 0.6), s0: 0.15, s1: 0.7, c: [0.66, 0.64, 0.6], a0: 0.4, a1: 0, drag: 2 }) }
/* the High-Ex burst: only the hot start of the flipbook (its later frames are a flat red ball), then streaks, thrown grit and dark smoke */
export function bang(x, y, z) { airBlast({ x, y, z, life: 0.34, s0: 3.2, s1: 5.0, r: rnd(-.3, .3), f0: 0, f1: 9, a0: 1, a1: 0, fade: 0.5 }); FX.flashS.add({ x, y, z, life: 0.08, s0: 3.6, s1: 5, c: [1, 0.95, 0.85], a0: 1, a1: 0 }); FX.glow.add({ x, y, z, life: 0.35, s0: 7, s1: 4, c: [1, 0.55, 0.2], a0: 0.7, a1: 0 });
  if (!SHARE.on) for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), u = rnd(1, 4); FX.puff.add({ x: x + Math.cos(a) * 0.4, y: y + rnd(-.2, .4), z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * u, vy: rnd(0.6, 2.4), vz: Math.sin(a) * u, life: rnd(0.6, 1.2), s0: 0.8, s1: rnd(1.8, 2.8), c: i < 4 ? [0.95, 0.5, 0.2] : [0.3, 0.28, 0.27], a0: 0.6, a1: 0, drag: 3, vr: rnd(-1, 1), fade: 0.12 }) }
  for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), u = rnd(4, 10); FX.lines.add({ p: [x, y, z], v: [Math.cos(a) * u, rnd(1, 7), Math.sin(a) * u], len: 0.09, grav: 9, life: rnd(0.35, 0.8), w: 0.05, c: [1, 0.65, 0.25] }) } sparks(x, y, z, 18, [1, 0.75, 0.35], 11); flash(x, y, z, 9, 0.25, 0xff9a4a, 14) }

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
// ---------- each frame ----------
export function stepRounds(dt) {
  stepFire(dt); const c = SP.cap; if (!c) return; c.t += dt; if (c.t > c.T) { endCap(); return }
  /* the cop may push up past it: it keeps 4 m ahead of him */
  cam.getWorldDirection(_c); const ahead = _a.subVectors(c.b, cam.position).dot(_c); if (ahead < 4) c.b.addScaledVector(_c.setY(0).normalize(), 4 - ahead);
  const u = clamp(c.t / 0.7, 0, 1), e = 1 - (1 - u) ** 2, q = KINDS[c.k].c; c.p.lerpVectors(c.a, c.b, e); c.p.y += Math.sin(u * Math.PI) * 0.7 + Math.sin(c.t * 2.2) * 0.04 * u; c.o.position.copy(c.p); present(c.o, c.t); c.o.visible = c.t < c.T - 1.3 || (c.t * 9 | 0) % 2 === 0;
  if (c.o.visible) backGlow(c.p, q);
  _s.copy(c.p); _s.y -= 0.46; _s.project(cam); const l = label(), on = c.o.visible && c.t > 0.35 && _s.z < 1; l.style.display = on ? 'block' : 'none'; if (on) l.style.transform = `translate(${((_s.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _s.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,0)` }
/* all: a new run (what's loaded goes too); otherwise only what's in the air */
export function resetRounds(all) { endCap(); fires.length = 0; SP.boss = 0; if (all) { SP.k = null; SP.n = 0; SP.left = 4; SP.bag = []; SP.last = null; SP.stats.boxes = SP.stats.taken = 0 } }
