// Steel Badge, The Visitors: The Overseer, a grey three times a man's height at the heart of the ship. The rules are warlord.js (tested on their own);
// this file moves him, draws the shields, the lamps and the orb, and answers the same calls as the gunship (heli.js ALT), so the rings, the powered
// rounds, the reflex dive and the health bar all work on him.
import { THREE, S, cam, rnd, clamp, hitStop, shake, CLOCK } from './core.js';
import { FX, airBlast, sparks, flash, shockwave, beam } from './fx.js';
import { entering, weakShown } from './scenes.js';
import { snd, strike, duck } from './audio.js';
import { H, ALT } from './heli.js';
import { newBoss, stepBoss, hitBoss } from './warlord.js';
import { OX5, CORE, visitLamps, visitHome, TRIP } from './visit.js';
import { spawnCrook, greyRig } from './crooks.js';
import { play } from './cast.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), SC = 3.1, COL = [[0.24, 1, 0.55], [0.64, 0.36, 1], [0.9, 0.96, 1]];
let B = null, C = null, O = null, SH = null, orb = 0, sway = 0, flare = 0, shK = 0, act = '', bang = 0;
const RAD = { head: 0.85, body: 1.25, orb: 0.75 };
function place(k, out) { if (k.startsWith('lamp')) return out.copy(visitLamps()[+k[4]].p); if (k === 'head') return C.bn.Head.getWorldPosition(out).add(_b.set(0, 0.35, 0)); if (k === 'orb') { (B.side > 0 ? C.bn.RightHand : C.bn.LeftHand).getWorldPosition(out); out.y += 0.5; out.z += 0.6; return out } return (C.bn.Spine2 || C.bn.Spine).getWorldPosition(out) }
/* one shield for all three colors: a faceted shell that lights where it is struck */
function shell() { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, k: { value: 0 }, f: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 q; void main(){ q=position; vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
  fragmentShader: 'uniform vec3 c; uniform float k,f,t; varying vec3 n; varying vec3 v; varying vec3 q; void main(){ float e=1.0-abs(dot(normalize(n),normalize(v))); vec3 g=abs(fract(q*1.6+vec3(0.0,t*0.12,0.0))-0.5); float l=1.0-smoothstep(0.0,0.05,min(g.x,min(g.y,g.z))); gl_FragColor=vec4(c*(pow(e,2.2)*1.3+l*0.10+0.02+f*(0.3+l*0.7))*k,1.0); }' });
  const o = new THREE.Mesh(new THREE.SphereGeometry(3.6, 48, 32), m); o.scale.y = 1.05; o.renderOrder = 5; o.userData.dyn = true; return o }
const anim = (n, o) => { if (n === 'idle' && C.acts.idle_civ) n = 'idle_civ';   /* 'idle' is the clip of a man with a gun in his hands: it puts them in front of the face */ if (act !== n || (o && o.once)) { act = n; play(C, n, o) } };

const build = () => { if (!C) { C = greyRig(SC, [1.35, 1.2, 1.7]); O = C.root; O.traverse(o => { if (o.isMesh && o.material.emissive && !o.material.emissiveMap) o.material.emissive.setRGB(0.05, 0.045, 0.085) }); SH = shell() } };
/* drawn once behind the loading screen, with the skin the greys share */
export function warmOverseer() { build(); return [O, SH] }
export function startOverseer(easy) { ALT.b = BOSS; build();
  B = newBoss(easy, on); orb = 0; flare = 0; shK = 0; act = ''; bang = 0; O.visible = SH.visible = true; S.add(O, SH); O.position.set(OX5, 6, CORE.z); O.rotation.set(0, 0, 0); anim('idle', { fade: 0 }); for (const l of visitLamps()) lampOn(l, false);
  Object.assign(H, { on: true, easy, st: 'enter', t: 0, n: 0, rage: false, ring: 0 }); H.rk.length = 0; H.p.set(OX5, 3, CORE.z);
  H.e = { D: { boss: true, score: 30000, heli: true, label: 'Overseer' }, hp: B.hp, max: B.max, x: OX5, y: 0, z: CORE.z, alive: true, c: { zb: {} }, heli: true }; snd('growl', { vol: 1 }); snd('vortex', { vol: 0.6 }); return H.e }
function lampOn(l, v) { l.on = v; l.b.material.color.copy(l.c).multiplyScalar(v ? 1.6 : 0.25) }
function crew() { const k = B.sh === 2 ? ['greyv', 'greyv'] : ['grey', B.sh ? 'greyv' : 'grey']; [[-4.8, -114.2], [4.8, -114.8]].forEach((m, i) => spawnCrook({ k: k[i], from: [OX5 + (i ? 9 : -9), -113], to: [OX5 + m[0] * [1, 0.62, 1.34][B.sh], m[1] + [0, 0.9, -1.0][B.sh]], run: true })) }

function on(name, d) { const h = H.hook, L = visitLamps();
  if (name === 'next' || name === 'again') { flare = 1; lampOn(L[d], true); SH.material.uniforms.c.value.setRGB(...COL[d]); snd('vortex', { vol: 0.7, rate: 1.2 }); anim('idle', { fade: 0.4 }); if (name === 'next') { crew(); if (d) { snd('growl', { vol: 1 }); shake(0.3); H.rage = d === 2; h.onShield && h.onShield(d) } } }
  else if (name === 'orb') { snd('beamup', { vol: 0.9, rate: 0.8 }); anim('hands', { fade: 0.3 }) }
  else if (name === 'broke') { place('orb', _a); burst(_a, 1.6); snd('gooey', { vol: 0.9 }); anim('hit_f', { once: true, fade: 0.08 }); act = 'x'; hitStop(0.05); h.onBreak && h.onBreak('orb') }
  else if (name === 'hit') { place('orb', _a); const c = COL[B.sh]; beam(_a.toArray(), [cam.position.x + 0.4, cam.position.y - 0.35, cam.position.z], c, 0.9, 0.3); snd('beam', { vol: 1, rate: 0.7 }); snd('sub', { vol: 0.8 }); flash(_a.x, _a.y, _a.z, 9, 0.25, 0xffffff, 18); shake(0.45); anim('idle', { fade: 0.4 }); h.onShot && h.onShot('orb') }
  else if (name === 'bare') { const p = L[d].p; lampOn(L[d], false); burst(p, 2.6); airBlast({ x: p.x, y: p.y, z: p.z, life: 0.6, s0: 3, s1: 4.4, r: 0, f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); snd('hitglass', { vol: 1 }); snd('drumboom', { vol: 0.8 }); shake(0.35); hitStop(0.07); anim('hit_head', { once: true, fade: 0.08 }); act = 'x'; snd('growl', { vol: 0.9, rate: 1.2, delay: 0.15 }); h.onBare && h.onBare(d) }
  else if (name === 'down') { H.e.alive = false; H.st = 'down'; H.ring = 0; hitStop(0.12); shake(0.6); anim('die_f', { once: true, fade: 0.1, ts: 1.15 }); snd('growl', { vol: 1, rate: 0.7 }); snd('carboom', { vol: 0.9 }); place('head', _a); burst(_a, 4); duck(0.3, 1.6); h.onDown && h.onDown(H.e) }
  else if (name === 'crash') { shockwave(OX5, CORE.z, 14); snd('carboom', { vol: 1, gap: 0 }); snd('sub', { vol: 1, gap: 0 }); shake(0.9); for (let i = 0; i < 3; i++) burst(_a.set(OX5 + rnd(-3, 3), rnd(1, 5), CORE.z + rnd(-2, 2)), 3); SH.visible = false; visitHome(); h.onCrash && h.onCrash() } }
function burst(p, k) { const c = COL[B.sh]; flash(p.x, p.y, p.z, 8, 0.25, new THREE.Color(...c).getHex(), 16); sparks(p.x, p.y, p.z, 24, c, 11); FX.glow.add({ x: p.x, y: p.y, z: p.z, life: 0.4, s0: 2.6 * k, s1: 0.8, c, a0: 1, a1: 0 }); for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), u = rnd(1, 4); FX.puff.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * u, vy: rnd(-1, 2.5), vz: Math.sin(a) * u, life: rnd(0.5, 1.1), s0: 0.4, s1: 1.8, c: [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5], a0: 0.5, a1: 0, drag: 2.5 }) } }

const NAMES = ['lamp0', 'lamp1', 'lamp2', 'head', 'body', 'orb'];
const BOSS = {
  /* what the ring and the aim help point at: the orb, the bare head, or the lamp that matters now */
  part(k, out) { return place(k === 'gun' && B.st === 'orb' ? 'orb' : B.st === 'open' ? 'head' : 'lamp' + B.sh, out) },
  pick(o, d, maxT, k = 1) { if (!H.on || !B || B.st === 'down' || B.st === 'enter') return null; let best = null;
    for (const n of NAMES) { const lamp = n.startsWith('lamp'); if (lamp && (+n[4] !== B.sh || B.st === 'open')) continue; if (n === 'orb' && B.st !== 'orb') continue; place(n, _a).sub(o); const t = _a.dot(d); if (t < 1 || t > maxT + 40) continue; const r = (lamp ? 1.0 : RAD[n]) * k * (n === 'orb' ? 1.15 : 1), m = _a.lengthSq() - t * t; if (m > r * r) continue; const s = Math.max(0.5, t - Math.sqrt(r * r - m)), w = s - (lamp || n === 'orb' ? 20 : n === 'head' ? 3 : 0); if (!best || w < best.w) best = { t: s, w, heli: true, part: [n] } }
    return best },
  hit(q, o, d) { const x = o.x + d.x * q.t, y = o.y + d.y * q.t, z = o.z + d.z * q.t, r = hitBoss(B, q.part[0], 1, q.stall || 0), c = COL[Math.min(2, B.sh)];
    if (r === 'shield' || r === 'none') { flare = Math.max(flare, 0.7); _b.set(x, y, z); FX.glow.add({ x, y, z: z + 0.4, life: 0.18, s0: 1.6, s1: 0.5, c, a0: 0.9, a1: 0 }); snd('ping', { vol: 0.5, rate: 0.7, x, z, gap: 0.05 }) }
    else { sparks(x, y, z, r === 'head' ? 16 : 10, c, 10); FX.glow.add({ x, y, z, life: 0.2, s0: 1.8, s1: 0.5, c, a0: 1, a1: 0 }); if (r === 'head' || r === 'body') snd('gooey', { vol: 0.7, x, z, gap: 0.05 }); else strike('metal', x, z); bang = 1 }
    H.e.hp = B.hp; H.hook.onHit && H.hook.onHit(H.e) },
  calm() { if (H.on && B.st === 'orb') { B.st = 'shield'; B.t = 0; B.ring = 0; B.aim = null; B.wait = 3; H.ring = 0; anim('idle', { fade: 0.3 }) } },
  reset() { ALT.b = null; B = null; if (O) { S.remove(O, SH) } for (const l of visitLamps()) lampOn(l, false) },
  step(dt) { if (!B) return; H.t = B.t; if (B.done) { if (TRIP.t > 0.7) O.visible = false; return } /* gone in the white, not before it */ place('head', _a).project(cam); const seen = _a.z < 1 && Math.abs(_a.x) < 0.95; B.hold = entering(); { const l = visitLamps()[0]; if (weakShown() && !l.on) lampOn(l, true) } stepBoss(B, dt, seen); if (!B || B.done) return; H.n = B.n; H.e.hp = B.hp; H.ring = B.aim ? B.ring : 0; H.st = B.st === 'down' ? 'down' : B.st === 'enter' ? 'enter' : B.aim ? 'gun' : 'hover';
    /* he comes down out of the dome and hangs a hand's breadth over the plinth, always turned to the cop */
    sway += dt; const e = clamp(1 - B.t / 2.4, 0, 1), up = B.st === 'enter' ? e * e * 6 : 0, low = B.st === 'open' ? 0.15 : 0.35; O.position.set(OX5 + Math.sin(sway * 0.5) * (B.st === 'open' || B.st === 'down' ? 0.2 : 1.1), up + (B.st === 'down' ? Math.max(0, 0.15 - B.t) : low + Math.sin(sway * 1.3) * 0.12), CORE.z); O.rotation.y = Math.atan2(cam.position.x - O.position.x, cam.position.z - O.position.z); C.mx.update(dt); O.updateMatrixWorld(true); H.p.copy(O.position); H.p.y += 2.6; H.e.x = H.p.x; H.e.z = H.p.z;
    if (act === 'x' && B.t > 0.8 && B.st !== 'down') anim(B.st === 'open' && C.acts.kneel ? 'kneel' : 'idle', { fade: 0.4 });
    const u = SH.material.uniforms; shK += ((B.st === 'shield' || B.st === 'orb' ? 1 : 0) - shK) * Math.min(1, dt * 5); flare *= Math.exp(-dt * 5); u.k.value = shK; u.f.value = flare; u.t.value = CLOCK.t; SH.visible = shK > 0.01; SH.position.set(O.position.x, O.position.y + 2.9, O.position.z);
    /* the lamp that matters pulses, with a thread of its light running to the shield */
    if (B.st === 'shield' || B.st === 'orb') { const l = visitLamps()[B.sh], c = COL[B.sh], k = 0.75 + 0.25 * Math.sin(CLOCK.t * 5); l.b.material.color.copy(l.c).multiplyScalar(1.2 + 0.5 * k); FX.glow.add({ x: l.p.x, y: l.p.y, z: l.p.z - 0.7, life: CLOCK.h, s0: 2.6 * k + 0.6, c, a0: 0.6, a1: 0.6 }); FX.lasers.add({ A: l.p.toArray(), B: [SH.position.x, SH.position.y, SH.position.z], life: CLOCK.h, w: 0.09, c, a: 0.55 }) }
    if (B.st === 'orb') { place('orb', _a); const c = COL[B.sh]; orb = B.ring; FX.glow.add({ x: _a.x, y: _a.y, z: _a.z, life: CLOCK.h, s0: 0.9 + orb * 2.4, c, a0: 0.6 + orb * 0.4, a1: 0.6 }); FX.glow.add({ x: _a.x, y: _a.y, z: _a.z, life: CLOCK.h, s0: 0.4 + orb * 0.9, c: [1, 1, 1], a0: 0.9, a1: 0.9 }); if (Math.random() < CLOCK.k * 0.7) { const a = rnd(0, 6.28); FX.glow.add({ x: _a.x + Math.cos(a) * 1.4, y: _a.y + Math.sin(a) * 1.4, z: _a.z, vx: -Math.cos(a) * 3, vy: -Math.sin(a) * 3, life: 0.42, s0: 0.2, s1: 0.05, c, a0: 0.9, a1: 0.2 }) } }
    if (B.st === 'open') { place('head', _a); FX.glow.add({ x: _a.x, y: _a.y, z: _a.z + 0.5, life: CLOCK.h, s0: 1.7 + 0.3 * Math.sin(CLOCK.t * 9), c: [1, 0.8, 0.4], a0: 0.3, a1: 0.3 }) } } };
