// 0.8.0: things in the level that a shot can set off (one trigger: everything here works by shooting it), and the set pieces.
// Fuel drums and gas bottles blow up and take the crooks beside them; a firebomb can be shot out of the air or out of the thrower's hand;
// a load on a chain hoist drops on whoever stands under it; first-aid boxes give a life back; the gang's van and car burn when hit enough.
import { THREE, S, cam, rnd, clamp, glowTex, hitStop, shake, CLOCK } from './core.js';
import { FX, airBlast, SHARE, explosion, carBlast, sparks, flash, shockwave } from './fx.js';
import { snd, impact, strike } from './audio.js';
import { blastCrooks, HIT } from './crooks.js';
import { W, rayCover3 } from './world.js';
import { sway, roll, still } from './drive.js';

const V3 = THREE.Vector3;
/* lv: the episode in play; each item belongs to the one it was built in */
export const ST = { lv: 'harbor', items: [], bottles: [], kit: null, movers: {}, src: null, hook: {}, stats: { blasts: 0 } };
export const stageHooks = h => ST.hook = h;
/* harbor.js registers each one once: { kind, o: group, c: centre, h: half size, hp } */
export function shootable(kind, o, c, h, hp = 1, ex = {}) { const it = Object.assign({ kind, o, c, h, hp, max: hp, on: true, p0: o.position.clone(), r0: o.rotation.clone(), chain: 0, lv: ST.lv }, ex); ST.items.push(it); return it }

const _i = new V3(), _b = new V3();
function boxT(o, d, c, h) { let t0 = 0, t1 = 1e9; for (const k of ['x', 'y', 'z']) { if (Math.abs(d[k]) < 1e-6) { if (Math.abs(o[k] - c[k]) > h[k]) return -1; continue }
  let a = (c[k] - h[k] - o[k]) / d[k], b = (c[k] + h[k] - o[k]) / d[k]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1 } return t0 }
/* the nearest shootable along a ray, no further than maxT */
export function pickStage(o, d, maxT) { let best = null;
  for (const b of ST.bottles) { if (b.dead) continue; _b.subVectors(b.p, o); const t = _b.dot(d); if (t < 0.2 || t > maxT) continue; const r = Math.max(0.24, t * HIT.tf * 2 * 0.032) * HIT.k; if (_b.lengthSq() - t * t < r * r && (!best || t < best.t)) best = { t, bottle: b } }
  if (ST.kit) { _b.subVectors(ST.kit.p, o); const t = _b.dot(d); if (t > 0.2 && t < maxT + 1) { const r = Math.max(0.34, t * HIT.tf * 2 * 0.04) * HIT.k; if (_b.lengthSq() - t * t < r * r && (!best || t < best.t)) best = { t, kit: true } } }
  for (const it of ST.items) { if (!it.on || it.lv !== ST.lv) continue; const bx = it.boxes && rayCover3(o, d, maxT + 0.02, it.boxes), t = it.boxes ? (bx ? bx.t : -1) : boxT(o, d, it.c, it.h);   /* 0.8.2: a vehicle is hit on its own shape, never in the air round it */ if (t > 0.3 && t <= maxT + (it.slack || 0) && (!best || t < best.t)) best = { t, it } }
  return best }
export function hitStage(q, o, d) { const x = o.x + d.x * q.t, y = o.y + d.y * q.t, z = o.z + d.z * q.t;
  if (q.bottle) { burstBottle(q.bottle, true); return }
  if (q.kit) { const p = ST.kit.p; medGlow(p.x, p.y, p.z); S.remove(ST.kit.o); ST.kit = null; ST.hook.onMed && ST.hook.onMed(null); return }
  const it = q.it; sparks(x, y, z, 8, [1, 0.85, 0.5], 8); strike(it.kind === 'car' ? 'car' : 'metal', x, z);
  if (it.kind === 'med') { it.on = false; it.o.visible = false; snd('ping', { vol: 0.6 }); snd('radio', { vol: 0.35, delay: 0.1 }); for (let i = 0; i < 8; i++) FX.glow.add({ x: it.c.x + rnd(-0.2, 0.2), y: it.c.y + rnd(0, 0.3), z: it.c.z + rnd(-0.2, 0.2), vy: rnd(0.8, 1.8), life: rnd(0.4, 0.7), s0: 0.3, s1: 0.05, c: [0.4, 1, 0.55], a0: 0.9, a1: 0 }); ST.hook.onMed && ST.hook.onMed(it); return }
  if (it.kind === 'pin') { it.on = false; it.o.visible = false; it.fn(); return }   /* 0.16.0: the coupling pin that holds a loose wagon */
  if (it.kind === 'lamp') { it.fn(); return }   /* 0.17.0: a saucer or its light: the world counts its own hits */
  if (it.kind === 'load') { it.on = false; it.fall = 0; it.vy = 0; snd('hitmetal', { vol: 0.8 }); sparks(it.c.x, it.c.y + it.h.y, it.c.z, 14, [1, 0.8, 0.4], 9); return }
  if (--it.hp <= 0) boom(it) }
function boom(it) { if (!it.on) return; it.on = false; it.hp = 0; const { x, z } = it.c;
  if (it.kind === 'car') { carBlast(x, z, 1.5); snd('carboom', { vol: 1, x, z }); char(it, true); it.fire = { x, z, y: 1.1, t: 0, acc: 0, s: 1.5, emb: 1, cool: 0 }; W.fires.push(it.fire); shake(0.35); wave(it, 5.0) }
  else { const y = it.c.y; if (y > 2) { fireball(x, y, z, 1.3); sparks(x, y, z, 26, [1, 0.7, 0.3], 12); flash(x, y + 1, z, 8, 0.35, 0xff8a3a, 14); shake(0.4); hitStop(0.06) } else explosion(x, z, it.kind === 'drum' ? 1.15 : 0.85, { loud: false }); snd('drumboom', { vol: 1, x, z, gap: 0.05 }); snd('sub', { vol: 0.6, x, z, gap: 0.1 }); if (y <= 2) shockwave(x, z, 4.5); it.o.visible = false; if (it.box) { it.box.on = false; W.dirty = true } wave(it, it.kind === 'drum' ? 3.7 : 2.9) } }
function wave(it, r) { ST.stats.blasts++; const n = blastCrooks(it.c.x, it.c.y, it.c.z, r); ST.hook.onBlast && ST.hook.onBlast(it, n);
  for (const o of ST.items) if (o.on && o.lv === ST.lv && o !== it && o.kind !== 'med' && o.kind !== 'load' && o.kind !== 'pin' && o.kind !== 'lamp' && o.c.distanceTo(it.c) < r + 0.4) { if (o.kind === 'car') { o.hp -= 4; if (o.hp <= 0) o.chain = 0.3 } else o.chain = rnd(0.12, 0.28) } }
/* burnt out: every painted surface goes to soot, and comes back on a restart */
function char(it, on) { it.o.traverse(m => { if (!m.isMesh) return; if (on) { if (!m.userData.m0) m.userData.m0 = m.material; m.material = m.userData.soot || (m.userData.soot = burnt(m)) } else if (m.userData.m0) m.material = m.userData.m0 }) }
/* 0.19.0: a burnt vehicle, part by part: body panels go to rust and bare ash-grey steel where the fire was hottest (roof and bonnet), black with soot round the
   windows; trim and cabin char; tyres go black and their rims to scale; the glass is smoked over. The photo rust and steel are laid on in metres from the world's
   three sides, so nothing depends on the maker's own picture layout. One shader for every part (bK: 0 body, 1 wheel, 2 glass, 3 trim) */
export const BURN = { rust: { value: null }, steel: { value: null }, n: null };
function burnt(o) { const q = [].concat(o.userData.m0 || o.material)[0], n = q.name || '', kind = q.transparent ? 2 : /tire|tyre|^material$/i.test(n) ? 1 : /carrosserie|car_?\s?body|porte_2/i.test(n) ? 0 : 3;
  const m = new THREE.MeshStandardMaterial({ map: q.map || BURN.steel.value, normalMap: q.normalMap || BURN.n, side: q.side, roughness: 1, metalness: 1 }), bK = { value: kind };
  m.onBeforeCompile = sh => { sh.uniforms.bR = BURN.rust; sh.uniforms.bS = BURN.steel; sh.uniforms.bK = bK;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=(modelMatrix*vec4(position,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBP;uniform sampler2D bR;uniform sampler2D bS;uniform float bK;
float bh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bt(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z;}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
float bL=dot(diffuseColor.rgb,vec3(0.3,0.59,0.11)),bRo=0.95,bMe=0.0;vec3 bN=inverseTransformDirection(normalize(vNormal),viewMatrix),bw=pow(abs(bN),vec3(4.0));bw/=bw.x+bw.y+bw.z;
vec3 bRu=bt(bR,vBP*0.55,bw),bAsh=dot(bt(bS,vBP*0.7,bw),vec3(0.333))*vec3(3.4,3.2,3.0),bc=vec3(0.0);float bn1=bn(vBP*1.4),bn2=bn(vBP*4.1+5.0),bUp=clamp(bN.y,0.0,1.0);
if(bK<0.5){float bare=smoothstep(0.42,0.66,bn1*0.68+bn2*0.32+bUp*0.24),wy=(vBP.y-1.4)/0.5,sm=clamp(exp(-wy*wy)*0.72*(1.0-bUp)+smoothstep(0.42,0.74,bn(vBP*vec3(1.1,0.55,1.1)+9.0))*0.85-bUp*0.25,0.0,1.0);
bc=mix(mix(bRu*0.75,bAsh,bare*0.8),vec3(0.012,0.011,0.010),sm*0.92);bRo=mix(0.95,0.58,bare*(1.0-sm));bMe=bare*(1.0-sm)*0.5;}
else if(bK<1.5){float rim=smoothstep(0.06,0.13,bL);bc=mix(vec3(0.010)+0.03*smoothstep(0.62,0.85,bn2),mix(bAsh,bRu*0.8,bn1)*0.55,rim);}
else if(bK<2.5){float s2=smoothstep(0.42,0.72,bn1);bc=mix(vec3(0.005),vec3(0.055,0.050,0.045),s2*0.8);bRo=mix(0.3,0.85,s2);}
else bc=mix(vec3(0.014,0.013,0.012),bRu*0.42,smoothstep(0.48,0.76,bn1)*0.7);
diffuseColor.rgb=bc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=bRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=bMe;') };
  m.customProgramCacheKey = () => 'burnt'; ST.soot.push(m); return m }
/* make a vehicle's burnt materials ahead of time: the game warms everything in ST.soot before a level starts */
/* the warm-up draws them on a plain box, which has no tangents; a mesh that has them needs another shader, built at the blast. So the vehicle's go: three.js works them out per pixel, as for everything baked */
export function prepBurn(o) { o.traverse(m => { if (!m.isMesh) return; m.geometry.deleteAttribute('tangent'); if (!m.userData.soot) m.userData.soot = burnt(m) }) }
ST.soot = [];

function medGlow(x, y, z) { snd('ping', { vol: 0.6 }); snd('radio', { vol: 0.35, delay: 0.1 }); for (let i = 0; i < 10; i++) FX.glow.add({ x: x + rnd(-0.2, 0.2), y: y + rnd(-0.1, 0.2), z: z + rnd(-0.2, 0.2), vy: rnd(0.8, 1.8), life: rnd(0.4, 0.7), s0: 0.3, s1: 0.05, c: [0.4, 1, 0.55], a0: 0.9, a1: 0 }) }
/* 0.10.0: a field kit flies off a downed man, hangs in the air part of the way to the cop and is gone in five seconds: shoot it for a badge */
export function dropKit(o, x, y, z) { if (!o || ST.kit) return false; S.add(o); const k = 0.3; ST.kit = { o, p: new V3(x, y, z), a: new V3(x, y, z), b: new V3(x + (cam.position.x - x) * k, Math.max(1.75, cam.position.y + 0.13), z + (cam.position.z - z) * k), t: 0, T: 5 }; o.position.copy(ST.kit.p); return true }
/* 0.21.0: how a thing in the air shows itself: it tumbles as it is thrown, then faces the cop and rocks gently side to side, instead of spinning like a coin */
export function present(o, t) { const u = clamp(t / 0.75, 0, 1), w = (1 - u) ** 2, yaw = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); o.rotation.order = 'YXZ'; o.rotation.set(0.12 + w * 7.5, yaw + 0.42 * Math.sin(t * 1.5) * u + w * 3, 0.1 * Math.sin(t * 1.9) * u) }
/* a soft light behind it, so it stands off a dark wall; it never washes over the thing itself */
const _bg = new V3(); export function backGlow(p, c, k = 1) { _bg.subVectors(p, cam.position).normalize().multiplyScalar(0.5).add(p); FX.glow.add({ x: _bg.x, y: _bg.y, z: _bg.z, life: CLOCK.h, s0: 2.1 * k, c, a0: 0.5, a1: 0.5 }) }
function stepKit(dt) { const k = ST.kit; if (!k) return; k.t += dt; if (k.t > k.T) { S.remove(k.o); ST.kit = null; return } const u = clamp(k.t / 0.7, 0, 1), e = 1 - (1 - u) ** 2; k.p.lerpVectors(k.a, k.b, e); k.p.y += Math.sin(u * Math.PI) * 0.6 + Math.sin(k.t * 2.2) * 0.035 * u; k.o.position.copy(k.p); present(k.o, k.t);
  k.o.visible = k.t < k.T - 1.2 || (k.t * 9 | 0) % 2 === 0; if (k.o.visible) backGlow(k.p, [0.3, 1, 0.5]) }

// ---------- firebombs ----------
/* thrown from p at the cop: a slow, high arc (T seconds) that always drops toward the lens, so there is time to shoot it */
export function throwBottle(p, T = 1.55) { const o = ST.src ? ST.src.clone(true) : new THREE.Object3D(); S.add(o); const right = new V3(1, 0, 0).applyQuaternion(cam.quaternion);
  const to = cam.position.clone().addScaledVector(right, rnd(-0.35, 0.35)).add(new V3(0, -0.1, 0)); to.addScaledVector(_i.set(p.x - to.x, 0, p.z - to.z).normalize(), 0.7);
  ST.bottles.push({ o, p: p.clone(), a: p.clone(), b: to, t: 0, T, arc: clamp(p.distanceTo(to) * 0.13, 0.7, 1.7), acc: 0 }); snd('swish', { vol: 0.7, x: p.x, z: p.z }) }
export const bottlesUp = () => ST.bottles.length;
export function fireball(x, y, z, k = 1) { airBlast({ x, y, z, life: 0.7, s0: 2.6 * k, s1: 3.4 * k, r: rnd(-0.3, 0.3), f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); FX.glow.add({ x, y, z, life: 0.35, s0: 4.5 * k, s1: 3 * k, c: [1, 0.5, 0.18], a0: 0.6, a1: 0 });
  if (!SHARE.on) for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), u = rnd(0.5, 3.5); FX.fire.add({ x, y, z, vx: Math.cos(a) * u, vy: rnd(-1.5, 2.5), vz: Math.sin(a) * u, life: rnd(0.35, 0.8), s0: rnd(0.4, 0.9) * k, s1: rnd(0.9, 1.5) * k, c: [1, rnd(0.6, 0.9), 0.5], a0: 1, a1: 0, drag: 2, grav: 3, vr: rnd(-2, 2) }) }
  sparks(x, y, z, 12, [1, 0.7, 0.3], 8); flash(x, y, z, 7, 0.3, 0xff8a3a, 12); snd('bottle', { vol: 0.8, x, z, gap: 0.03 }); snd('boom', { vol: 0.4, x, z, rate: 1.4, gap: 0.05 }) }
/* one that gets through breaks at the cop's feet: glass and a lick of flame along the bottom of the view, never a red screen */
function scorchLens(p) { snd('bottle', { vol: 1 }); snd('boom', { vol: 0.35, rate: 1.4 }); for (let i = 0; i < 16; i++) FX.fire.add({ x: p.x + rnd(-1.1, 1.1), y: p.y - rnd(0.75, 1.1), z: p.z + rnd(-0.4, 0.2), vx: rnd(-.4, .4), vy: rnd(0.6, 1.5), vz: 0, life: rnd(0.3, 0.7), s0: rnd(0.25, 0.4), s1: 0.1, c: [1, rnd(0.6, 0.9), 0.5], a0: 0.8, a1: 0, vr: rnd(-2, 2) }) }
function burstBottle(b, shot) { if (b.dead) return; b.dead = true; S.remove(b.o); fireball(b.p.x, b.p.y, b.p.z, 1); hitStop(0.05); shake(0.12); const n = blastCrooks(b.p.x, b.p.y, b.p.z, 2.6); if (shot) ST.hook.onBottle && ST.hook.onBottle(n) }
/* the bottle shot in the thrower's hand */
export function handBottle(p) { fireball(p.x, p.y, p.z, 1.15); hitStop(0.07); shake(0.15); blastCrooks(p.x, p.y, p.z, 2.8); ST.hook.onBottle && ST.hook.onBottle(1, true) }

// ---------- each frame ----------
export function stepStage(dt) {
  stepKit(dt);
  for (let i = ST.bottles.length - 1; i >= 0; i--) { const b = ST.bottles[i]; if (b.dead) { ST.bottles.splice(i, 1); continue }
    b.t += dt; const k = b.t / b.T; if (k >= 1) { b.dead = true; S.remove(b.o); scorchLens(b.p); ST.hook.onBurn && ST.hook.onBurn(); continue }
    b.p.lerpVectors(b.a, b.b, k); b.p.y += Math.sin(k * Math.PI) * b.arc; b.o.position.copy(b.p); b.o.rotation.set(b.t * 9, 0, b.t * 4);
    if ((b.acc += dt) > 0.022) { b.acc = 0; FX.fire.add({ x: b.p.x, y: b.p.y, z: b.p.z, vx: rnd(-.2, .2), vy: rnd(0.2, 0.7), vz: rnd(-.2, .2), life: rnd(0.2, 0.38), s0: 0.34, s1: 0.1, c: [1, 0.75, 0.4], a0: 0.95, a1: 0, vr: rnd(-2, 2) }) } }
  for (const it of ST.items) { if (it.lv !== ST.lv) continue;
    if (it.chain > 0 && (it.chain -= dt) <= 0) { it.chain = 0; boom(it) }
    if (it.kind === 'car' && it.on && it.hp < it.max * 0.6) { it.sm = (it.sm || 0) + dt; if (it.sm > 0.09) { it.sm = 0; FX.smoke.add({ x: it.c.x + (it.nose ? it.nose[0] : 0), y: 1.3, z: it.c.z + (it.nose ? it.nose[1] : 0), vx: rnd(-.2, .2), vy: rnd(1, 1.8), vz: rnd(-.2, .2), life: rnd(1.2, 2), s0: 0.5, s1: 2, c: [0.25, 0.24, 0.24], a0: 0.45, a1: 0, vr: rnd(-.3, .3) }) } }
    if (it.kind === 'load') { if (it.fall !== undefined && it.fall !== null) { if (!it.down) { it.vy += 16 * dt; it.o.position.y -= it.vy * dt; if (it.o.position.y <= it.floor) { it.o.position.y = it.floor; it.down = true; crash(it) } } }
      else { it.o.rotation.z = Math.sin(CLOCK.t * 0.9) * 0.025; it.o.rotation.x = Math.sin(CLOCK.t * 0.7 + 1) * 0.02 } } }
  for (const m of Object.values(ST.movers)) if (m.t >= 0 && m.t < m.T + 1.8) driveIn(m, dt);
  if (ST.lv === 'harbor') for (const o of ST.lights || []) { const ph = (CLOCK.t * 1.7) % 1, red = ph < 0.5, on = (ph % 0.5) < 0.3; if (on) { const c = red ? [1, 0.12, 0.08] : [0.15, 0.35, 1], x = o.x + (red ? -1 : 1) * o.dx, z = o.z + (red ? -1 : 1) * o.dz; FX.glow.add({ x, y: o.y, z, life: CLOCK.h, s0: 1.1, c, a0: 0.9, a1: 0.9 }); FX.glow.add({ x, y: o.y, z, life: CLOCK.h, s0: 3.6, c, a0: 0.16, a1: 0.16 }) } } }
function crash(it) { const { x, z } = it.c; snd('woodcrash', { vol: 1, x, z }); snd('sub', { vol: 0.6, x, z }); shake(0.4); hitStop(0.06); it.o.rotation.set(0.05, it.r0.y, -0.07);
  for (let i = 0; i < 22; i++) { const a = rnd(0, 6.28), sp = rnd(2, 6); FX.chunks.add({ x: x + rnd(-.5, .5), y: rnd(0.3, 1.3), z: z + rnd(-.5, .5), vx: Math.cos(a) * sp, vy: rnd(2, 6), vz: Math.sin(a) * sp, s: [rnd(0.05, 0.1), rnd(0.02, 0.04), rnd(0.25, 0.6)], col: WOOD, life: rnd(2.5, 4) }) }
  for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28); FX.puff.add({ x, y: 0.3, z, vx: Math.cos(a) * rnd(2, 5), vy: rnd(0.3, 1.2), vz: Math.sin(a) * rnd(2, 5), life: rnd(0.8, 1.5), s0: 0.8, s1: 2.8, c: [0.62, 0.56, 0.48], a0: 0.6, a1: 0, drag: 2.5, fade: 0.1 }) }
  ST.stats.blasts++; const n = blastCrooks(x, 0.8, z, 2.5); ST.hook.onBlast && ST.hook.onBlast(it, n) }
const WOOD = new THREE.Color(0x9a7346);
/* 0.21.0 (Jacob: "the truck driving out looks bad"): it used to slide along a straight line with its tail swinging round on its own. Now it is driven: in at speed along a curve, nose first,
   then hard on the brakes, wheels turning until they lock, the nose diving, the body leaning out of the bend and rocking back on its springs once it has stopped */
function driveIn(m, dt) { const t0 = m.t, D = m.dr, end = m.T - m.v0 / m.a; m.t += dt; const t = Math.min(m.t, m.T), braking = t > end && t < m.T, v = t >= m.T ? 0 : t < end ? m.v0 : m.a * (m.T - t), s = t < end ? m.v0 * t : m.path.L - 0.5 * m.a * (m.T - t) ** 2, w = m.path.at(s), w0 = m.yaw;
  const dy = v > 0.3 ? (w.yaw - w0) / Math.max(dt, 1e-3) : 0; m.yaw = w.yaw; m.o.position.set(w.x, 0, w.z); m.o.rotation.set(0, w.yaw, 0); m.lat = (m.lat || 0) + (v * dy - (m.lat || 0)) * Math.min(1, dt * 12);
  sway(D, braking ? -m.a : 0, m.lat, dt); const bite = braking ? clamp(1 - (t - end) * 2.2, 0.12, 1) : 1; roll(D, v * dt * bite, v > 1 ? Math.atan(3.6 * dy / Math.max(v, 3)) : D.wheels.length ? D.wheels[D.wheels.length - 1].o.rotation.y : 0, m.k);
  if (v > 2) { const c = Math.cos(w.yaw), q = Math.sin(w.yaw); for (const z of braking ? [-2.1, 2.1] : [-2.1]) for (const x of [-0.85, 0.85]) if (Math.random() < CLOCK.k * (braking ? 0.9 : 0.3)) FX.puff.add({ x: w.x + c * x + q * z + rnd(-.15, .15), y: 0.15, z: w.z - q * x + c * z + rnd(-.15, .15), vx: q * v * 0.18 + rnd(-.5, .5), vy: rnd(0.3, 0.9), vz: c * v * 0.18 + rnd(-.5, .5), life: rnd(0.6, 1.2), s0: 0.3, s1: braking ? 1.9 : 1.1, c: [0.78, 0.77, 0.75], a0: braking ? 0.36 : 0.16, a1: 0, drag: 2, fade: 0.1 }) }
  if (t0 < end && m.t >= end) snd('skid', { vol: 0.85, x: m.to[0], z: m.to[1] });
  if (t0 < m.T && m.t >= m.T) { for (const b of m.boxes) b.on = true; m.it.on = true; W.dirty = true; snd('land', { vol: 0.5, rate: 0.7, x: m.to[0], z: m.to[1] }); snd('vandoor', { vol: 0.9, x: m.to[0], z: m.to[1], delay: 0.15 }) } }
export function sendMover(id) { const m = ST.movers[id]; if (!m || m.t >= 0) return; m.t = 0; m.lat = 0; still(m.dr); const w = m.path.at(0); m.yaw = w.yaw; m.o.visible = true; m.o.position.set(w.x, 0, w.z); m.o.rotation.set(0, w.yaw, 0) }
export function resetStage() { for (const b of ST.bottles) S.remove(b.o); ST.bottles.length = 0; if (ST.kit) { S.remove(ST.kit.o); ST.kit = null } ST.stats.blasts = 0;
  for (const it of ST.items) { if (it.fire) { const i = W.fires.indexOf(it.fire); if (i >= 0) W.fires.splice(i, 1); it.fire = null } if (it.kind === 'car') char(it, false);
    it.on = true; it.hp = it.max; it.chain = 0; it.o.visible = true; it.fall = null; it.down = false; it.o.position.copy(it.p0); it.o.rotation.copy(it.r0); if (it.box) it.box.on = true }
  for (const m of Object.values(ST.movers)) { m.t = -1; m.o.visible = false; for (const b of m.boxes) b.on = false; m.it.on = false } W.dirty = true }
