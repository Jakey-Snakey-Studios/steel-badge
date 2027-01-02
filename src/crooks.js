// Steel Badge crooks: scripted gunmen who step out of cover, take aim (lock-on ring), fire and keep fighting;
// civilians who must not be shot; hit zones from the skeleton; directional hit and death clips layered with bone
// springs; falls that keep taking hits (juggles) and bodies that stay until the fall has finished.
// 0.3.0: the cast is realistic-proportion textured people on one shared skeleton (assets/cast, tools/cast), every clip
// retargeted from the Mixamo library: pistol idle/walk/run, directional hit reactions, directional and head-shot deaths.
import { THREE, S, cam, rnd, clamp, opt, hitStop, shake, CLOCK } from './core.js';
import { template, rig, play, TPL, strideTs, clipLen, HITLIGHT, lend } from './cast.js';
import { snd, impact } from './audio.js';
import { W } from './world.js';
import { rayBody, nearBody } from './body.js';
import { sparks, FX, mist, muzzleLight, burst, impactHit, armourHit, plateHit, aimBeam, beam, flash } from './fx.js';

const V3 = THREE.Vector3;
/* who is who: model variants, hits to drop, lock-on time (s; 0.3.0: all inside the genre's measured 1.2-1.7 s), score. armour halves torso damage. tint: clothing colour variants */
export const DEF = {
  thug:  { tpl: ['rb_hood', 'rb_crew', 'rb_tee', 'rb_track', 'rb_jacket', 'rb_shave', 'rb_beanie'], hp: 3, tell: 1.6, score: 300, gun: 'pistol' },
  suit:  { tpl: ['rb_suit', 'rb_pin'], hp: 3, tell: 1.4, score: 500, gun: 'revolver' },
  guard: { tpl: ['rb_mask', 'rb_beret', 'rb_vest'], ownArmour: true, hp: 5, tell: 1.25, score: 800, gun: 'pistol', armour: true },
  civ:   { tpl: ['civ_brian', 'civ_lewis', 'civ_roth', 'civ_kate', 'civ_megan'], hp: 1, tell: 0, score: 0, civ: true },
  /* 0.13.0: a mid-boss: a big armoured man with his own health bar; the fight goes on when he falls. 0.21.0: the riot man is his alone now, no guard wears that body */
  heavy: { tpl: ['rb_visor'], ownArmour: true, hp: 20, tell: 1.2, score: 5000, gun: 'pistol', armour: true, boss: true, mid: true, h: 2.15 },
  /* 0.17.0: the visitors: no gun, a neon beam from the hand. They cross open ground in short blinks of light */
  grey:  { tpl: ['grey'], hp: 3, tell: 1.5, score: 400, alien: true, h: 1.95, neon: [0.25, 1, 0.55] },
  greyv: { tpl: ['grey'], hp: 5, tell: 1.3, score: 900, alien: true, h: 2.2, neon: [0.75, 0.35, 1] },
  warden: { tpl: ['grey'], hp: 24, tell: 1.15, score: 6000, alien: true, boss: true, mid: true, h: 2.75, neon: [1, 0.3, 0.75] },
  boss:  { tpl: ['rb_boss'], ownArmour: true, hp: 40, tell: 1.2, score: 20000, gun: 'revolver', armour: true, boss: true, h: 2.25 }
};
/* 0.4.0: the arcade cast: Adobe Mixamo characters cut to ~2,600 tris and 256 px textures by tools/cast/build.py --arcade */
/* clips only one man needs, kept out of his GLB (tools/cast/rope.py cuts them) */
const EXTRA = {};   /* 0.19.0: the rope climb, the boss's walk and the firebomb throw travel in the files of the men who use them */
const FILES = ['rb_suit', 'rb_pin', 'rb_baron', 'rb_hood', 'rb_crew', 'rb_tee', 'rb_track', 'rb_jacket', 'rb_shave', 'rb_beanie', 'rb_mask', 'rb_beret', 'rb_visor', 'rb_vest', 'rb_boss'];   /* 0.19.0: Microsoft Rocketbox people (MIT), tools/cast/rocketbox.py. No civilians (Jacob) */

/* clothing tints, multiplied over the texture (the textures carry the detail; the tint keeps a crowd from repeating) */
const TINT = {
  thug:  [[1, 1, 1], [0.86, 0.9, 1.0], [1.04, 0.95, 0.84], [0.88, 0.96, 0.86], [0.78, 0.78, 0.8]],
  suit:  [[1, 1, 1], [0.8, 0.82, 0.9], [0.95, 0.88, 0.82]],
  guard: [[1.15, 1.18, 1.25], [1.05, 1.05, 1.08]],   /* 0.19.0: their cloth is black already; darkened again they were flat black shapes in every episode */
  civ:   [[1, 1, 1], [1.08, 0.94, 0.88], [0.88, 0.98, 1.08]],
  grey: [[0.86, 1, 0.92], [0.95, 0.98, 1]], greyv: [[0.78, 0.7, 1.05], [0.66, 0.62, 1.0], [0.9, 0.7, 0.98]], warden: [[0.95, 0.62, 0.78]],
  heavy: [[1.3, 0.92, 0.88]],
  boss:  [[1, 1, 1]]   /* 0.19.0: his colours are in his own cloth (tools/cast/rocketbox.py) */
};
/* 0.19.0: black cloth raised to a dark colour (cast.js, uLift): the second suit is charcoal navy, so two suits are never a pair, and the police kit shows its vest and pockets */
const LIFT = { rb_pin: [0.017, 0.023, 0.044], rb_mask: [0.020, 0.022, 0.029], rb_beret: [0.009, 0.010, 0.013], heavy: [0.026, 0.010, 0.009] };   /* heavy, by what he is: the mid-boss's black kit is a dark oxblood */
/* 0.19.0: the seven thugs are not all one height: metres, the rest are 1.8 */
const TALL = { rb_beanie: 1.89, rb_hood: 1.85, rb_track: 1.83, rb_crew: 1.77, rb_tee: 1.74 }, TALLD = {};
/* the greys differ too: three sizes, 5 percent apart, taken in turn, so two who stand together are never one height */
const GSIZE = [1, 0.95, 1.05]; let greyN = 0;
const defOf = (k, key) => { if (k === 'thug' && TALL[key]) return TALLD[key] ||= { ...DEF.thug, h: TALL[key] }; if (k !== 'grey' && k !== 'greyv') return DEF[k]; const i = greyN++ % 3; return TALLD[k + i] ||= { ...DEF[k], h: DEF[k].h * GSIZE[i] } };
/* zones: bone, the child bone whose midpoint is the zone's centre, radius (m), damage. fist = the gun socket: shooting it disarms */
const ZONES = [
  ['head', /^Head$/, /^HeadTop$/, 0.13, 3], ['chest', /^Spine2$/, /^Neck$/, 0.2, 2], ['gut', /^Spine$/, /^Spine1$/, 0.18, 2], ['hips', /^Hips$/, null, 0.17, 1],
  ['fist', /^Gun$/, null, 0.085, 0],
  ['armR', /^RightForeArm$/, /^RightHand$/, 0.08, 1], ['armL', /^LeftForeArm$/, /^LeftHand$/, 0.08, 1], ['uarmR', /^RightArm$/, /^RightForeArm$/, 0.09, 1], ['uarmL', /^LeftArm$/, /^LeftForeArm$/, 0.09, 1],
  ['legL', /^LeftLeg$/, /^LeftFoot$/, 0.1, 1], ['legR', /^RightLeg$/, /^RightFoot$/, 0.1, 1], ['thighL', /^LeftUpLeg$/, /^LeftLeg$/, 0.12, 1], ['thighR', /^RightUpLeg$/, /^RightLeg$/, 0.12, 1]
];
const DIE_BODY = ['die_f', 'die_b', 'die_l', 'die_r', 'die_sf', 'die_sb', 'die_sl', 'die_sr'], DIE_HEAD = ['die_head', 'die_bhead'];
/* ground that moves off with the dead on it (a train, a boat): no pool is left on it, it would hang in the air */ export const LOOSE = [];
export const CR = [];      // live crooks and civilians
let HOOK = {}; export const crookHooks = h => HOOK = h;
const GUNM = {};

/* 0.19.0: the easier stand was a wide, low squat: he stands up in it, as tall as in the pistol idle, with his feet closer (cast.js, standUp) */
const EASY = { h: 0.985, w: 0.68, under: 0 };
export async function loadCrooks() {
  await Promise.all(FILES.map(k => template(k, 'assets/cast/rb/' + k + '.glb', 1.8, { rim: [0.1, 0.1, 0.12], real: true, extra: EXTRA[k] ? 'assets/cast/rb/' + EXTRA[k] + '.json' : null })));
  lend('rb_mask', 'rope', FILES, 'climb');   /* 0.17.0: everybody can climb, not only the man on the rope */
  lend('rb_mask', 'rope', ['rb_beret', 'rb_vest'], 'rope');   /* 0.19.0: two men on two ropes are two different men; 0.21.0: any guard can come down one */
  /* 0.19.0: four ways to stand and wait, not one: the pistol idle, the same with the other foot forward, and the easier unarmed stand, both ways round. The arms are posed by hold() whichever it is */
  for (const k of FILES) if (k !== 'rb_boss' && k !== 'rb_baron') { lend(k, 'idle', [k], 'idle_m', 20, { mirror: true, hips: true }); lend('rb_hood', 'idle_civ', [k], 'idle_s', 15, { hips: true, tall: EASY }); lend('rb_hood', 'idle_civ', [k], 'idle_t', 15, { mirror: true, hips: true, tall: EASY }) }
  /* 0.19.0: the firebomber waits in the same easy stand, not the low squat: his own fingers stay round the bottle, and he is never turned square */
  lend('rb_hood', 'idle_civ', ['rb_hood'], 'idle_bomb', 20, { hips: true, tall: EASY, fingers: true, face: false });
  shadeReady();
  const [p, r] = await Promise.all([opt('assets/people/pistol_1.glb'), opt('assets/people/revolver_1.glb')]);
  GUNM.pistol = p && p.scene; GUNM.revolver = r && r.scene;
  for (const g of Object.values(GUNM)) if (g) g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material.flatShading = true; m.material.transparent = false; m.material.opacity = 1; m.material.alphaTest = 0; m.material.needsUpdate = true } });
  /* 0.19.0: the revolver is blued steel, not pale grey plastic */
  if (GUNM.revolver) GUNM.revolver.traverse(m => { if (!m.isMesh || !/metal/i.test(m.material.name)) return; m.material.color.setScalar(/light/i.test(m.material.name) ? 0.055 : 0.034); m.material.metalness = 0.4; m.material.roughness = 0.42 });
}
/* 0.19.0: which way he stands: the way fewest of the men out now are standing. The bosses and the greys keep their own; a man behind cover takes one of the two tall ones, so he and his gun clear it */
const STANCE = ['idle', 'idle_m', 'idle_s', 'idle_t'];
function freshStance(c, D, pop, own) { if (own && c.acts[own]) return own; if (D.boss || D.alien || D.civ) return 'idle'; let best = [], n0 = 1e9; for (const s of pop ? STANCE.slice(0, 2) : STANCE) { if (!c.acts[s]) continue; let n = 0; for (const e of CR) if (e.alive && e.stance === s) n++; if (n < n0) { n0 = n; best = [s] } else if (n === n0) best.push(s) } return best[(Math.random() * best.length) | 0] || 'idle' }
/* to his waiting pose, from a moment of the clip and at a pace of his own */
function stand(e, fade) { const c = e.c, was = c.cur; play(c, idleOf(e), { fade, ts: e.v.ts }); if (c.cur && c.cur !== was) c.cur.time = Math.random() * c.cur.getClip().duration }

/* 0.17.0: the greys load with their own episode */
let GREYS = null; export const loadGreys = () => GREYS = GREYS || template('grey', 'assets/visit/grey.glb', 1.8, { rim: [0.12, 0.34, 0.22] });
/* the Overseer wears the same body, many times the size */
/* the Chairman: one of the suits' bodies in his own dark cloth, with a gun in his hand */
export function bossRig(key, t, gun) { const c = rig(TPL[key]); c.bn = {}; c.m.traverse(o => { if (o.isBone) c.bn[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (!Array.isArray(o.material)) { const m = o.material; o.material = m.clone(); o.material.onBeforeCompile = m.onBeforeCompile; o.material.customProgramCacheKey = m.customProgramCacheKey; if (/^cloth/.test(o.material.name)) o.material.color.multiply(new THREE.Color(...t)) } } }); c.hands = handsOf(key, c); if (c.hands && c.hands.gs && c.bn.Gun) { const o = new THREE.Object3D(); o.position.copy(c.hands.gs); c.bn.Gun.add(o); c.bn.Gun = o } c.gun = gun ? arm(c, gun) : null; c.root.scale.setScalar(1.06); return c }
export function greyRig(k, t) { const c = rig(TPL.grey); c.bn = {}; c.m.traverse(o => { if (o.isBone) c.bn[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = [].concat(o.material)[0]; o.material = m.clone(); o.material.onBeforeCompile = m.onBeforeCompile; o.material.customProgramCacheKey = m.customProgramCacheKey; o.material.color.multiply(new THREE.Color(...t)); o.material.envMapIntensity = 1.6 } }); c.root.scale.setScalar(k); return c }
/* the beam leaves between his hands; it warns first, ends just beside the camera, and never crosses the middle of the view */
const _ba = new V3(), _bb = new V3(), _br = new V3();
/* 0.19.0: from just in front of his two open palms (channel, below), not from between his wrists */
const palmOf = (e, sd, o) => { const b = e.c.bn[sd + 'Hand'], h = e.c.hands && e.c.hands[sd]; b.getWorldPosition(o); return h && h.palm ? o.addScaledVector(_br.copy(h.palm).applyQuaternion(b.getWorldQuaternion(_bq)), e.c.root.scale.y) : o };
/* the middle point between a grey's two palms, where his beam starts; the slow-motion dive uses it too */
export const palmsMid = (e, out) => { palmOf(e, 'Right', _ba).lerp(palmOf(e, 'Left', _bb), 0.5); return out.copy(_ba) };
function beamEnds(e, out = 0.32) { palmOf(e, 'Right', _ba).lerp(palmOf(e, 'Left', _bb), 0.5); _br.set(1, 0, 0).applyQuaternion(cam.quaternion); const s = e.x < cam.position.x ? -1 : 1; _bb.copy(cam.position).addScaledVector(_br, s * out); _bb.y -= 0.3; return [_ba.toArray(), _bb.toArray()] }
const blinkFX = (e, k = 1) => { const c = e.D.neon, h = e.D.h, y = e.y + h * 0.5; FX.glow.add({ x: e.x, y, z: e.z, life: 0.26, s0: 2.6 * k, s1: 0.5, c, a0: 0.95, a1: 0 }); FX.lasers.add({ A: [e.x, e.y, e.z], B: [e.x, e.y + h * 1.35, e.z], life: 0.22, w: 0.5 * k, c, a: 0.9 }); sparks(e.x, y, e.z, 7, c, 5) };
/* a gun in the right hand: grip in the palm (the rig's Gun socket: +y along the barrel, +z the top of the slide) */
const _gb = new THREE.Matrix4().makeBasis(new V3(0, 1, 0), new V3(0, 0, 1), new V3(1, 0, 0));
function arm(c, kind) { const src = GUNM[kind]; const sock = c.bn.Gun; if (!src || !sock) return null;
  const g = src.clone(true); const b = new THREE.Box3().setFromObject(g), s = b.getSize(new V3()); const k = 0.235 / Math.max(0.001, s.x);
  g.position.set(-(b.min.x + s.x * 0.16), -(b.min.y + s.y * 0.22), -(b.min.z + b.max.z) / 2);
  const w = new THREE.Group(); w.add(g); c.m.updateMatrixWorld(true); w.scale.setScalar(k / sock.getWorldScale(new V3()).x);
  w.quaternion.setFromRotationMatrix(_gb); w.position.y = 0.016 / sock.getWorldScale(new V3()).x;   /* 0.8.9: into the crook of the closed fingers */ sock.add(w); return w }

/* 0.8.0: the firebomber's bottle in his right hand, held upright by the neck */
let BOTTLE = null; export const setBottle = o => { BOTTLE = o; o.updateMatrixWorld(true); BTOP = new THREE.Box3().setFromObject(o).max.y / o.scale.y };
function bottleArm(c) { const sock = c.bn.Gun; if (!BOTTLE || !sock) return null; const w = new THREE.Group(); w.add(BOTTLE.clone(true)); c.m.updateMatrixWorld(true); w.scale.setScalar(1 / sock.getWorldScale(new V3()).x); sock.add(w); return w }
/* 0.8.6: whatever his arm does he holds the bottle neck up, tipped back a little as the arm swings; it lay along his forearm like a cuff */
let BTOP = 0.24; const _bq = new THREE.Quaternion(), _be = new THREE.Euler();
function upright(e) { const g = e.gun, p = g.parent; if (!p) return; p.getWorldQuaternion(_bq).invert(); _be.set(e.state === 'throw' ? -0.5 : -0.12, e.face, 0, 'YXZ'); g.quaternion.setFromEuler(_be).premultiply(_bq) }
/* 0.8.6: the clips were made for other bodies, so their hips ride too low or high on ours: feet went 20 cm into the floor and hung 9 cm over it
   within one stride. Each frame the lower sole is found from the toe and ankle joints and the man is moved so it rests on the floor. A walk
   always has a foot down, so he is lowered as well as lifted; in a run or a stagger both feet may leave the ground, so he is only lifted. */
const _fp = new THREE.Vector3(), SOLES = {};
/* 0.8.7: how high the toe and ankle joints sit over the real underside of his shoes: the lowest skinned vertex with the feet flat, before any clip
   runs. Measured once a character (the bounding box the cast is stood on is off by up to several cm) */
function soleOf(key, c) { if (SOLES[key]) return SOLES[key]; const b = c.bn; if (!b.LeftToeBase || !b.RightToeBase || !b.LeftFoot || !b.RightFoot) return null; let lo = 1e9; c.root.updateMatrixWorld(true);
  c.m.traverse(o => { if (!o.isSkinnedMesh) return; o.skeleton.update(); const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i++) { o.getVertexPosition(i, _fp).applyMatrix4(o.matrixWorld); if (_fp.y < lo) lo = _fp.y } });
  const y = q => q.getWorldPosition(_fp).y - lo; return SOLES[key] = [(y(b.LeftToeBase) + y(b.RightToeBase)) / 2, (y(b.LeftFoot) + y(b.RightFoot)) / 2] }
function landed(e) { snd('land', { vol: 0.95, x: e.x, z: e.z }); for (let j = 0; j < 6; j++) FX.puff.add({ x: e.x + rnd(-0.2, 0.2), y: 0.1, z: e.z + rnd(-0.2, 0.2), vx: rnd(-1.2, 1.2), vy: rnd(0.1, 0.5), vz: rnd(-1.2, 1.2), life: rnd(0.4, 0.8), s0: 0.25, s1: 0.9, c: [0.7, 0.67, 0.62], a0: 0.3, a1: 0, drag: 3 }) }
function plant(e) { const c = e.c, b = c.bn; if (!c.sole) return; const s = c.root.scale.y, y = q => q.getWorldPosition(_fp).y; c.root.updateMatrixWorld(true);
  const d = e.y - Math.min(y(b.LeftToeBase) - c.sole[0] * s, y(b.RightToeBase) - c.sole[0] * s, y(b.LeftFoot) - c.sole[1] * s, y(b.RightFoot) - c.sole[1] * s);
  c.root.position.y += d > 0 ? d : e.state === 'enter' && !e.a.run ? Math.max(d, -0.14) * (1 - (e.rk || 0)) : 0; return d }
/* clothing tint per spawn (materials named cloth_* by the cast builder) */
/* 0.3.0: every material is his own copy (same shader program) carrying his flash uniform, so the white hit flash lights only him */
function tint(c, k, flashU, key) { const T = TINT[k] || [[1, 1, 1]], t = T[(DEF[k].alien ? greyN : Math.random() * T.length | 0) % T.length], j = rnd(0.94, 1.06), done = new Map();
  c.m.traverse(o => { if (!o.isMesh) return; const one = m => { if (done.has(m)) return done.get(m); const n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.userData.flashU = flashU; if (DEF[k].neon) n.userData.neonU = { value: new V3(...DEF[k].neon) };
      const lf = LIFT[k] || LIFT[key]; if (/^cloth/.test(m.name) && lf) n.userData.liftU = { value: new V3(...lf) };
      if (/^cloth/.test(m.name)) n.color.multiply(new THREE.Color(t[0] * j, t[1] * j, t[2] * j));
      done.set(m, n); return n };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material) }) }

/* 0.3.0: guards and the boss read apart from the thugs: a ballistic helmet and a plate carrier (the boss gets a bigger carrier,
   a visor and a collar, all in dark gunmetal). Built once in his bind pose, then hung on the bones so they ride every clip. The plates take
   the hit flash through their emissive (no new shader mid-fight) */
const ARM = { geo: null };
function armourUp(e) { const c = e.c, bn = c.bn, boss = !!e.D.boss; if (!bn.Spine2 || !bn.Head) return;
  if (!ARM.geo) { ARM.geo = { vest: new THREE.CylinderGeometry(1, 1, 1, 10, 1), helm: new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), pad: new THREE.BoxGeometry(0.2, 0.07, 0.18), groin: new THREE.BoxGeometry(0.22, 0.22, 0.05), visor: new THREE.BoxGeometry(0.2, 0.06, 0.02), pouch: new THREE.BoxGeometry(0.09, 0.11, 0.06) };
    for (const g of Object.values(ARM.geo)) g.computeVertexNormals() }
  const col = boss ? 0x2c2f33 : 0x3d4532, m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.62, metalness: boss ? 0.45 : 0.1, flatShading: true, emissive: 0x000000 });
  const m2 = new THREE.MeshStandardMaterial({ color: boss ? 0x1a1c1f : 0x2a3022, roughness: 0.7, metalness: 0.1, flatShading: true, emissive: 0x000000 });
  /* the plates melt away with the man under them */
  for (const q of [m, m2]) { q.onBeforeCompile = sh => { sh.uniforms.uFlash = e.flashU; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uFlash;\nvoid main() {\nif(uFlash>=2.0&&fract(sin(dot(floor(vViewPosition.xy*70.0),vec2(127.1,311.7)))*43758.5453)*0.98+0.02<uFlash-2.0)discard;') }; q.customProgramCacheKey = () => 'plate2' }
  e.armM = [m, m2]; c.root.updateMatrixWorld(true);
  const f = new V3(0, 0, 1).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion())), sc = (e.D.h || 1.8) / 1.8, yaw = Math.atan2(f.x, f.z);
  const hang = (geo, mat, bone, off, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, mat); bone.getWorldPosition(o.position); o.position.add(new V3(off[0], off[1], off[2]).applyAxisAngle(UP, yaw).multiplyScalar(sc));
    o.rotation.set(0, yaw, 0); o.scale.set(sx * sc, sy * sc, sz * sc); o.castShadow = true; o.frustumCulled = false; S.add(o); bone.attach(o); return o };
  const k = boss ? 1.16 : 1;
  hang(ARM.geo.vest, m, bn.Spine2, [0, -0.07, 0.03], 0.205 * k, 0.36 * k, 0.16 * k);
  for (const x of [-0.1, 0, 0.1]) hang(ARM.geo.pouch, m2, bn.Spine2, [x, -0.16, 0.17 * k]);
  hang(ARM.geo.helm, m, bn.Head, [0, 0.06, -0.005], 1.06, 1.0, 1.12);
  if (boss) { hang(ARM.geo.visor, m2, bn.Head, [0, 0.07, 0.13]); hang(ARM.geo.vest, m2, bn.Spine2, [0, 0.13, 0.0], 0.15, 0.08, 0.12) } }   /* a dark visor and a raised collar */
/* spawn one actor. a = { k: type, from:[x,z], to:[x,z], y: height of the mark (container tops), pop: rises from crouch at the mark,
   run: civilians run from -> to and away, shots: how many aims before it ducks away (0 = fights to the end) } */
const _p = new V3(), _c = new V3();
/* 0.8.0: the face seen least among the men out now, so nobody stands beside his twin while other faces are free */
function freshFace(l) { let best = [], n0 = 1e9; for (const k of l) { let n = 0; for (const e of CR) if (e.tpl === k) n += e.alive ? 10 : 1; if (n < n0) { n0 = n; best = [k] } else if (n === n0) best.push(k) } return best[(Math.random() * best.length) | 0] }
/* 0.17.0: over an edge the way a man does it (Jacob: "zero climbing animation"): one hand comes over, then the other, he climbs until his chest is level,
   presses himself up with the arms, gets a knee on and stands. cp is how far he is through it, in seconds; the hands stay where they took hold.
   He stands EDGE m outside the edge until the knee goes over. hatch: a man coming up a ladder through an open roof hatch, who stays in it, waist-deep */
const CL = { y0: -2.0, a: 0.2, b: 0.62, c: 0.46, d: 0.4 }, CLT = CL.a + CL.b + CL.c + CL.d, EDGE = 0.4, HATCH0 = -1.35, HATCHT = 1.0, s01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
function climbAt(e) { const t = e.cp, u1 = clamp((t - CL.a) / CL.b, 0, 1), u2 = s01((t - CL.a - CL.b) / CL.c), u3 = s01((t - CL.a - CL.b - CL.c) / CL.d);
  e.lift = t >= CLT ? 0 : CL.y0 + 1.0 * (u1 - 0.075 * Math.sin(u1 * Math.PI * 4)) + 0.88 * u2 + 0.12 * u3; e.fw = 0.72 * u3 + 0.06 * u2; e.ln = 0.36 * u2 * (1 - u3); return t }
export function spawnCrook(a) {
  const key = a.tpl || (a.bomb ? 'rb_hood' : freshFace(DEF[a.k].tpl)), D = defOf(a.k, key), c = rig(TPL[key]), flashU = { value: 0 };
  tint(c, a.k, flashU, key);
  c.bn = {}; c.m.traverse(o => { if (o.isBone) c.bn[o.name] = o }); c.m.updateMatrixWorld(true);
  /* the retro rig has one torso bone and no neck: chest and gut both ride the Spine, the neck is the head's base */
  if (!c.bn.Spine2 && c.bn.Spine) { c.bn.Spine1 = c.bn.Spine2 = c.bn.Spine; if (!c.bn.Neck) c.bn.Neck = c.bn.Head }
  const named = re => c.bn[re.source.replace(/[\^$]/g, '')];
  /* hit zones: a marker at the middle of each zone's bone, for the rings, the labels and the powered rounds */
  c.zb = {}; c.zbone = {};
  for (const [n, re, cre] of ZONES) { const b = named(re); if (!b) continue; c.zbone[n] = b;
    const mk = new THREE.Object3D(); b.add(mk);
    const ch = cre && named(cre); if (ch === b) { const h = c.bn.Head; if (h) { h.getWorldPosition(_c); mk.position.copy(b.worldToLocal(_c)).multiplyScalar(n === 'gut' ? 0.2 : 0.55) } } else if (ch) { ch.getWorldPosition(_c); mk.position.copy(b.worldToLocal(_c)).multiplyScalar(0.5) }
    c.zb[n] = mk }
  c.spine = c.zb.chest; c.neck = c.bn.Neck; c.hips = c.bn.Hips; c.hips0 = c.hips ? c.hips.position.clone() : null;
  /* 0.8.2: how he gets there. door: straight out of the doorway past the open leaf, then on to his mark; via: corners he walks round;
     climb: up over an edge (a container's far side, the pier); rope: down a line from the roof. dr = the door he uses */
  const dr = a.door && HOOK.onDoor ? HOOK.onDoor(a.door) : null, path = (a.via || []).concat([a.to]); let from = a.from || a.to;
  if (dr) { const dx = Math.sin(dr.ry), dz = Math.cos(dr.ry); const u = (dr.deep || 0) + (a.k === 'boss' ? 0.8 : 0.6); from = [dr.x - dx * u, dr.z - dz * u]; path.unshift([dr.x + dx * 1.15, dr.z + dz * 1.15]) }
  const e = { a, D, c, k: a.k, tpl: key, x: from[0], z: from[1], y: a.y || 0, hp: D.hp, max: D.hp, alive: true, state: a.pop ? 'pop' : a.hatch ? 'hatch' : a.climb ? 'climb' : a.rope ? 'rope' : 'enter', path, pi: 0, lv: 0, t: 0,
    aimT: 0, aw: 0, flashU, flashF: 0, cool: rnd(0.2, 0.7), shots: 0, gun: null, kicks: [], kb: new V3(), fall: null, juggle: 0, face: 0, lift: a.pop ? -0.95 * Math.max(1, (D.h || 1.8) / 1.8) : a.hatch ? HATCH0 : a.climb ? CL.y0 : a.rope || 0, cp: 0, dead: 0,
    stance: freshStance(c, D, a.pop, a.stance), hk: 0, v: { ts: rnd(0.9, 1.1), gy: rnd(-0.02, 0.03), gs: rnd(-0.12, 0.12), hy: rnd(-0.07, 0.07), hp: rnd(-0.03, 0.05), hr: rnd(-0.05, 0.05) } };   /* v: his own small differences */
  if (path[0]) e.face = Math.atan2(path[0][0] - e.x, path[0][1] - e.z);
  if (!HEAD0[key] && c.bn.Head) { c.root.updateMatrixWorld(true); HEAD0[key] = c.bn.Head.getWorldQuaternion(new THREE.Quaternion()) }
  c.hands = D.alien ? alienHands(key, c) : handsOf(key, c); if (c.hands && c.hands.gs) { const o = new THREE.Object3D(); o.name = 'GunPalm'; o.position.copy(c.hands.gs); c.bn.Gun.add(o); c.bn.Gun = o }
  if (!D.civ && D.gun) e.gun = a.bomb ? null : arm(c, D.gun);
  if (a.bomb) { e.bomb = true; e.gun = bottleArm(c); e.cool = rnd(0.3, 0.6) }   /* 0.8.0: a firebomber: a lit bottle instead of a pistol */
  c.sole = soleOf(key, c);
  if (D.h) c.root.scale.setScalar(D.h / 1.8);
  if (D.armour && !D.ownArmour) armourUp(e);   /* 0.4.0: the SWAT models and the boss wear their own armour */
  c.root.position.set(e.x, e.y + e.lift, e.z); S.add(c.root);
  /* 0.8.3: he walks out of the dark: black at the back of the doorway or the container, full daylight by the time he's out (never sliced by the dark behind him) */
  if (dr) { e.dr = dr; e.shade = 0; e.dk = [Math.sin(dr.ry), Math.cos(dr.ry), dr.deep ? dr.deep * 0.95 : 0.5, dr.deep || 0]; e.y0 = e.y; if (dr.step) e.y += dr.step }
  /* a door act: the door swings open first, he steps through 0.35 s later (hidden in the dark doorway until then) */
  if (a.door) { e.state = 'wait'; c.root.visible = false }
  if (a.rope) { c.root.visible = false; e.face = Math.atan2(cam.position.x - e.x, cam.position.z - e.z) + 0.45; e.sw = { x: 0, z: 0, vx: 0, vz: 0 }; e.rv = 0; dropRope(e, a.rope); e.rk = 1; if (e.gun) e.gun.visible = false }
  if (a.climb || a.hatch) { e.gx = Math.sin(e.face); e.gz = Math.cos(e.face); if (e.gun) e.gun.visible = false }   /* 0.17.0: hands free to climb; the gun comes out once he is up */
  if (a.hatch) { e.arrived = true; c.root.visible = false; e.face = Math.atan2(cam.position.x - e.x, cam.position.z - e.z); e.gx = Math.sin(e.face); e.gz = Math.cos(e.face); HOOK.onHatch && HOOK.onHatch(a.hatch) }
  play(c, a.rope && c.acts.rope ? 'rope' : (a.climb || a.hatch) && c.acts.climb ? 'climb' : a.pop || a.climb || a.rope || a.hatch ? idleOf(e) : walkOf(e), { fade: 0, ts: a.rope && c.acts.rope ? 0 : a.climb || a.hatch ? 1.25 : e.v.ts }); if (c.cur && c.cur !== c.acts.rope && c.cur !== c.acts.climb) c.cur.time = Math.random() * c.cur.getClip().duration;
  if (D.alien && a.from && !a.pop) { blinkFX(e); snd('blink', { vol: 0.5, x: e.x, z: e.z, gap: 0.08 }) }   /* a grey steps out of a flash of light, never out of nothing */
  CR.push(e); return e;
}
/* 0.8.6: the firebomber has no gun, so he moves with his arms free, not in the pistol hold; the boss struts */
const idleOf = e => e.bomb && e.c.acts.idle_bomb ? 'idle_bomb' : e.D.civ || e.bomb ? 'idle_civ' : e.a.kneel && e.c.acts.kneel ? 'kneel' : e.c.acts[e.stance] ? e.stance : 'idle', walkOf = e => e.D.civ || e.bomb ? 'walk_civ' : e.c.acts.swagger ? 'swagger' : 'walk', runOf = e => e.D.civ || e.bomb ? 'run_civ' : 'run';

export const crooksLeft = () => { let n = 0; for (const e of CR) if (e.alive && !e.D.civ && e.state !== 'gone') n++; return n };
export const busy = () => CR.some(e => e.fall && e.state !== 'gone');
/* 0.8.0: a man who's gone gives back his bone texture and his own copies of the materials (they piled up over a run) */
function drop(e) { S.remove(e.c.root); e.c.root.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose() }) }
export function clearCrooks() { for (const e of CR) drop(e); CR.length = 0; for (const r of ROPES) S.remove(r.m); ROPES.length = 0; if (SHA) { FX.blobs.begin(); FX.blobs.end() } }
/* 0.8.2: a fast-rope: it uncoils from the roof, he slides down it, and it's hauled back up after him */
const ROPES = []; let ropeG = null, ropeM = null; const ROPEF = 0.24;
function dropRope(e, h) { if (!ropeG) { ropeG = new THREE.CylinderGeometry(0.02, 0.02, 1, 6); ropeG.translate(0, -0.5, 0); ropeM = new THREE.MeshStandardMaterial({ color: 0x2b2a26, roughness: 0.95 }) }
  const m = new THREE.Mesh(ropeG, ropeM), top = e.y + h + 2.3; m.castShadow = true; m.frustumCulled = false; m.position.set(e.x + Math.sin(e.face) * ROPEF, top, e.z + Math.cos(e.face) * ROPEF); m.scale.y = 0.05; S.add(m); ROPES.push({ m, e, L: top - e.y - 0.03, t: 0, up: 0, k: 1 }); snd('swish', { vol: 0.6, x: e.x, z: e.z }) }
/* 0.8.3: two living men never share a spot: the one still walking steps round the other (or the lighter one gives way) */
function keepApart(dt) { for (let i = 0; i < CR.length; i++) { const a = CR[i]; if (!a.alive || a.lift || a.state === 'wait') continue;
    for (let j = i + 1; j < CR.length; j++) { const b = CR[j]; if (!b.alive || b.lift || b.state === 'wait' || Math.abs(a.y - b.y) > 0.5) continue; const R = 0.34 * ((a.D.h || 1.8) + (b.D.h || 1.8)) / 1.8, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L >= R) continue;
      const m = b.state === 'enter' && !b.D.boss ? b : a.state === 'enter' && !a.D.boss ? a : b.D.boss ? a : b, s = m === b ? 1 : -1; let nx = L > 0.02 ? dx / L * s : 1, nz = L > 0.02 ? dz / L * s : 0;
      if (m.state === 'enter') { const t = m.path[m.pi], hx = t[0] - m.x, hz = t[1] - m.z, h = Math.hypot(hx, hz) || 1, sd = nx * hz - nz * hx >= 0 ? 1 : -1; nx = nx * 0.5 + hz / h * sd; nz = nz * 0.5 - hx / h * sd; const n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n }
      const p = Math.min(R - L, dt * 3.5); m.x += nx * p; m.z += nz * p } } }
/* 0.8.3: a falling or lying body is kept out of the crates and walls round it: whichever hand, foot or head has gone in, the whole man slides clear */
const _k = new V3(), LIMBS = ['Head', 'Hips', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'Spine2'];
function clearBody(e, dt) { let px = 0, pz = 0; for (const n of LIMBS) { const bn = e.c.bn[n]; if (!bn) continue; bn.getWorldPosition(_k); const r = n === 'Head' || n === 'Spine2' || n === 'Hips' ? 0.16 : 0.11;
    for (const b of W.boxes) { if (!b.on || b.h < 0.3 || _k.y > b.h + 0.05) continue; const dx = _k.x - b.cx, dz = _k.z - b.cz, reach = b.hx + b.hz + r; if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ox = b.hx + r - Math.abs(lx), oz = b.hz + r - Math.abs(lz); if (ox <= 0 || oz <= 0) continue;
      /* out through the side his hips are on, not the side the limb is nearest */
      const hx = e.x - b.cx, hz = e.z - b.cz, ax = hx * b.c - hz * b.s, az = hx * b.s + hz * b.c, byX = Math.abs(ax) - b.hx > Math.abs(az) - b.hz; const qx = byX ? Math.sign(ax) * (b.hx + r - lx * Math.sign(ax)) : 0, qz = byX ? 0 : Math.sign(az) * (b.hz + r - lz * Math.sign(az));
      const wx = qx * b.c + qz * b.s, wz = -qx * b.s + qz * b.c; if (Math.abs(wx) > Math.abs(px)) px = wx; if (Math.abs(wz) > Math.abs(pz)) pz = wz } }
  const L = Math.hypot(px, pz); if (L < 0.005) return; const s = Math.min(1, dt * 5 / L); e.x += px * s; e.z += pz * s; e.fall.vx *= 0.8; e.fall.vz *= 0.8 }
const solidAt = (x, z, y) => W.boxes.some(b => { if (!b.on || b.h < y + 0.4) return false; const dx = x - b.cx, dz = z - b.cz; return Math.abs(dx * b.c - dz * b.s) < b.hx + 0.2 && Math.abs(dx * b.s + dz * b.c) < b.hz + 0.2 });
function stepRopes(dt) { for (let i = ROPES.length - 1; i >= 0; i--) { const r = ROPES[i]; r.t += dt; if (r.e.state !== 'rope') r.up += dt; const k = clamp(r.t / 0.3, 0.02, 1), u = clamp((r.up - 1.0) / 0.7, 0, 1); r.m.scale.y = r.L * k * (1 - u * u);
  { const e = r.e, q = e.sw; if (r.up > 0) { if (r.k !== 1) { q.x *= r.k; q.z *= r.k; r.k = 1 } swingRope(q, dt) } else r.k = swK(e); const k = r.k, D = Math.max(1.2, r.L - e.lift - 1.3 * (r.up > 0 ? 0 : 1)); r.m.rotation.x = -Math.atan2(q.z * k, D); r.m.rotation.z = Math.atan2(q.x * k, D) }
  r.m.rotation.z += Math.sin(r.up * 5) * 0.012 * Math.min(1, r.up * 3) * (1 + r.up * 2);   /* 0.8.4: straight while he hangs on it, swings once he lets go */
  if (u >= 1) { S.remove(r.m); ROPES.splice(i, 1) } } }
/* 0.8.4: on the rope: Mixamo's "Climbing A Rope" (its hanging part, breathing slowly). He leans back so his boots meet the line his hands are on,
   and the whole man is moved so that line is the rope; it eases off over a quarter second once he lands, is hit or lets go. rk: how much of it is on */
const _ht = new V3(), _hp = new V3(), RLEAN = 0.2, RDROP = 0.72;
/* 0.15.0: the swing, a pendulum shared by man and rope; it dies out as his boots near the ground, so he lands on his mark */
function swingRope(q, dt) { q.vx += (-17 * q.x - 1.7 * q.vx) * dt; q.vz += (-17 * q.z - 1.7 * q.vz) * dt; q.x = clamp(q.x + q.vx * dt, -0.45, 0.45); q.z = clamp(q.z + q.vz * dt, -0.45, 0.45) }
const swK = e => clamp(e.lift / 1.4, 0, 1);
/* shot dead on the rope: he hangs lower than his lift says (RDROP); that is handed over here, or he jumped up three quarters of a metre as he let go */
function letGo(e) { const s = (e.D.h || 1.8) / 1.8, full = RDROP * s, take = Math.min(e.lift, full), k = swK(e); e.lift -= take; e.rd = 1 - take / full; e.x += e.sw.x * k; e.z += e.sw.z * k; e.sw.off = true; e.lv = e.rv || 0 }
/* the middle of the grip, not the wrist: most of the way to the middle finger's base. The raised hand counts most, it is the one you see */
const _pm = new V3(); function palm(h, o) { let m = h.userData.mid; if (m === undefined) { m = null; h.traverse(b => { if (!m && /HandMiddle1$/.test(b.name)) m = b }); h.userData.mid = m } h.getWorldPosition(o); if (m) o.lerp(m.getWorldPosition(_pm), 0.8); return o }
function onRope(e, dt) { const c = e.c, bn = c.bn, on = e.state === 'rope', s = (e.D.h || 1.8) / 1.8; if (!on) { e.rk = Math.max(0, e.rk - dt * 4); if (e.gun && !e.gun.visible) e.gun.visible = true }
  const w = e.rk * e.rk * (3 - 2 * e.rk); c.root.rotation.order = 'YXZ'; c.root.rotation.x = RLEAN * w; c.root.position.y -= RDROP * s * w * (e.rd === undefined ? 1 : e.rd);
  if (on && bn.RightHand && bn.LeftHand) { c.root.updateMatrixWorld(true); palm(bn.RightHand, _ht); palm(bn.LeftHand, _hp); _ht.lerp(_hp, 0.2); e.rx = e.x + Math.sin(e.face) * ROPEF - _ht.x; e.rz = e.z + Math.cos(e.face) * ROPEF - _ht.z }
  const k = e.sw.off ? 0 : w * swK(e); c.root.position.x += (e.rx || 0) * w + e.sw.x * k; c.root.position.z += (e.rz || 0) * w + e.sw.z * k }
/* both hands flat on an edge at (x, z), palms down, fingers over it: wr and wl are how firmly each has hold; up: pressing down on it, elbows high */
const _gu = new V3(0, -1, 0), _gf = new V3();
function gripEdge(e, x, z, wr, wl, up, y = 0) { const bn = e.c.bn, fx = e.gx, fz = e.gz; if (wr < 0.02 && wl < 0.02) return; e.c.root.updateMatrixWorld(true); _gf.set(fx, up ? 0.05 : -0.15, fz);
  for (const [sd, k, w] of [['Right', -0.25, wr], ['Left', 0.25, wl]]) { if (w < 0.02) continue; ik2(bn[sd + 'Arm'], bn[sd + 'ForeArm'], bn[sd + 'Hand'], _ht.set(x + fz * k - fx * 0.06, e.y + y + 0.07, z - fx * k - fz * 0.06), _hp.set(fz * k * 4 - (up ? fx : 0), up ? 0.9 : -0.5, -fx * k * 4 - (up ? fz : 0)), w); if (e.c.hands && e.c.hands[sd]) turnHand(e, sd, _gf, _gu, w) } }

// ---------- the ray: the nearest man along o + d t, on his own drawn shape (body.js) ----------
const _b = new V3(), _w = new V3();
/* k: how much bigger than they look the things that are not men are to a shot (bottles, kits, ammo, the big bosses' weak spots). m: how near a miss still counts on a man, as a share of the screen's height.
   tf: tan of half the view angle, set by the game */
export const HIT = { k: 1, m: 0.02, tf: 0 };
const shootableMan = (e, not) => !(e.state === 'gone' || e.state === 'wait' || (e.state === 'rope' && e.t <= 0.3) || (!e.alive && !e.fall) || (not && not.has(e)) || (e.fall && e.lift < -0.05));
export function crookRay(o, d, maxT, not = null) {   /* not: men a round has already been through */
  let best = null; for (const e of CR) { if (!shootableMan(e, not)) continue; const h = rayBody(e, o, d, best ? best.t : maxT); if (h && (!best || h.t < best.t)) best = { e, zone: h.zone, t: h.t, p: o.clone().addScaledVector(d, h.t) } }
  return best }
/* the man whose outline the shot passed closest to, if it is close enough; see(p): can the camera see that point? Never a civilian, never a man already down */
export function crookNear(o, d, maxT, see) { const L = [], m = HIT.m * 2 * HIT.tf; for (const e of CR) { if (!e.alive || e.D.civ || !shootableMan(e)) continue; const h = nearBody(e, o, d, maxT, m).find(h => see(h.p)); if (h) L.push({ e, ...h }) }
  return L.sort((a, b) => a.r - b.r)[0] || null }

// ---------- impacts: a directional reaction clip, a spring on the struck bone, a shove on the body, a stop in time, a strike at the hit point ----------
const UP = new V3(0, 1, 0), _ax = new V3(), _q = new THREE.Quaternion();
/* 0.21.0 (Jacob: "more impact, heavier body reactions to shots"): bones swing further and come back slower, and the whole man is knocked: lean tips him away from the round and turns him round the shoulder it struck */
function lean(e, dir, v, twist = 0) { const l = local(e, dir), q = e.lean || (e.lean = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 }); q.vx += l.z * v; q.vz -= l.x * v; q.vy += twist }
function stepLean(e, dt) { const q = e.lean; if (!q) return; for (let t = dt; t > 1e-5; t -= 0.01) { const h = Math.min(t, 0.01); for (const [a, v] of [['x', 'vx'], ['z', 'vz'], ['y', 'vy']]) { q[v] += (-70 * q[a] - 9.5 * q[v]) * h; q[a] += q[v] * h } } const k = Math.hypot(q.x, q.z); if (k > 0.34) { q.x *= 0.34 / k; q.z *= 0.34 / k } q.y = clamp(q.y, -0.6, 0.6) }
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
  if (e.y < 0.5) { f.vx += dir.x * 1.3 * power; f.vz += dir.z * 1.3 * power }   /* a shove along the ground only: no upward launch (0.3.0) */
  const zb = e.c.zbone; kick(e, zb[z] || zb.chest, side, 17); kick(e, zb.chest, side, 9); kick(e, zb.head, side, 13); kick(e, zb.hips, UP, rnd(-6, 6));
  f.rest = 0; f.vt = 0; e.melt = e.sink = 0; if (e.noSh) { e.noSh = false; e.c.root.traverse(o => { o.castShadow = !!o.isMesh }) } e.c.root.visible = true; e.juggle++; hitStop(0.02); HOOK.onJuggle && HOOK.onJuggle(e, e.juggle, p) }
let hlFade = 9;
export function hitCrook(h, d, dmg = 1, power = 1) {
  let z = h.zone; const e = h.e, boss = !!e.D.boss, dir = new V3(d.x, 0, d.z).normalize(), side = _ax.crossVectors(UP, dir).normalize().clone();
  const p = h.p, zb = e.c.zbone;
  /* 0.7.0 (Jacob, 21 Dec 2026): no more white body flash. Every hit, juggles included, throws an arcade hit star at the point it strikes, and lights the body round it */
  const far = cam.position.distanceTo(p); let glow = 1; hlFade = 9;
  if (e.D.armour) { glow = 0.85 + 0.55 * armourHit(e, p.x, p.y, p.z, far, z === 'head'); hlFade = 6; plateHit(p.x, p.y, p.z, far) }   /* 0.8.8: SWAT and the boss: needles and a glow that build up under fire */
  else impactHit(p.x, p.y, p.z, far, z === 'head', dir.x, dir.z);
  HITLIGHT.value.set(p.x, p.y, p.z, glow);
  if (z !== 'fist' && !(e.D.armour && z !== 'head')) mist(p.x, p.y, p.z, d.x, d.y, d.z, !!e.D.alien, z === 'head' ? 1.25 : 1);
  // the strike at the hit point
  if (z === 'fist') { sparks(p.x, p.y, p.z, 8, [1, 0.85, 0.45], 7); snd('bric', { vol: 0.5, x: p.x, z: p.z }); impact('metal', p.x, p.z) }
  else { const o = { x: p.x, z: p.z, gap: 0.03, max: 4 };   /* 0.15.0: the sound tells you what you hit: armour rings, a head cracks, a body thumps */
    if (e.D.armour && z !== 'head') snd('plate', { ...o, vol: 0.75 }); else if (z === 'head') snd('head', { ...o, vol: 0.95 }); else { snd('body', { ...o, vol: 0.95 }); impact('flesh', p.x, p.z) }
    if (e.alive) snd('thump', { x: p.x, z: p.z, gap: 0.05, max: 3, vol: 0.75 }) }   /* 0.21.0: the weight under it: recorded body blows */
  if (e.D.civ) { if (e.alive) { e.alive = false; die(e, dir, side, z); HOOK.onCivilian && HOOK.onCivilian(e) } else jolt(e, dir, side, z, power, p); return }
  // already falling or lying: every round jolts the body again and scores a juggle
  if (!e.alive) { jolt(e, dir, side, z, power, p); return }
  /* 0.15.0: his hands are on the rope and the gun is slung: a hit there is an arm hit, he used to put his hands up in mid-air */
  if (z === 'fist' && e.state === 'rope') z = 'armR';
  // the gun shot out of the hand: the disarm, no damage, hands up
  if (z === 'fist') { disarm(e, dir); return }
  let dmgZ = (ZONES.find(q => q[0] === z) || [0, 0, 0, 0, 1])[4] * dmg; if (e.D.armour && (z === 'chest' || z === 'gut')) dmgZ *= 0.5; if (boss && z === 'head') dmgZ *= 0.6;
  const march = boss && !e.arrived;   /* 0.8.3: rounds don't shove him back or freeze the picture while he strides out: that read as a stutter */
  e.hp -= dmgZ;
  /* 0.15.0 (Jacob: "the rope guy is glitchy when hit while descending"): he was shoved off his line while the rope stood still, his arms were knocked off it, and a leg hit left him crouched for good.
     Now man and rope swing together; his grip and legs stay as they are */
  if (e.state === 'rope') { const q = e.sw; q.vx += dir.x * 1.5 * power; q.vz += dir.z * 1.5 * power; kick(e, z === 'head' ? zb.head : zb.gut, side, z === 'head' ? 12 : 5); hitStop(0.035); shake(0.06);
    if (e.hp <= 0) { e.alive = false; die(e, dir, side, z); HOOK.onKill && HOOK.onKill(e, z, p) } else { e.slip = true; HOOK.onHit && HOOK.onHit(e, z, p) } return }
  const heavy = Math.min(2, power), up = e.state !== 'climb' && e.state !== 'hatch', bk = boss ? 0.3 : 1, K = (b, ax, v) => kick(e, b, ax, v * (0.75 + 0.25 * heavy)), sg = Math.random() < 0.5 ? -1 : 1;
  if (!march) e.kb.addScaledVector(dir, (boss ? 0.5 : z === 'head' ? 1.3 : /chest|gut|hips/.test(z) ? 1.9 : 1.0) * heavy);
  // the reaction lives on the bone that was hit, on top of the clip, and the whole body goes with it
  if (z === 'head') { K(zb.head, side, 20); K(zb.chest, side, 9); K(zb.head, UP, sg * 7); if (up) lean(e, dir, 2.6 * heavy * bk) }
  else if (z === 'chest') { K(zb.chest, side, 12); K(zb.gut, UP, sg * 8); K(zb.head, side, -9); K(zb.uarmL, side, -12); K(zb.uarmR, side, -8); if (up) lean(e, dir, 3.2 * heavy * bk, sg * 2.2 * bk) }   /* the trunk goes back, the chin drops, the arms are left behind */
  else if (z === 'gut' || z === 'hips') { K(zb.gut, side, -12); K(zb.chest, side, -6); K(zb.head, side, -8); if (up) lean(e, dir, 1.4 * heavy * bk) }   /* doubles over */
  else if (/arm/.test(z)) { const r = z.endsWith('R') ? 1 : -1; K(zb[z], side, 20); K(zb.chest, UP, r * 9); K(zb.head, UP, -r * 5); if (up) lean(e, dir, 1.5 * heavy * bk, r * 4.5 * bk) }   /* spun round by the shoulder */
  else { K(zb[z], side, 15); if (up) { e.knee = 0.7; lean(e, dir, -1.6 * bk) } K(zb.hips, side, -5); K(zb.chest, side, -6) }   /* a leg goes from under him */
  if (march) { for (const k of e.kicks) k.v *= 0.25;   /* 0.8.6: he shrugs rounds off as he struts; at 0.55 rapid fire had him bobbing */
    shake(0.03) } else { hitStop(boss ? 0.02 : e.hp <= 0 ? 0.05 : 0.04); shake(boss ? 0.04 : e.hp <= 0 ? 0.09 : 0.06) }
  if (e.hp <= 0) { e.alive = false; die(e, dir, side, z, power); HOOK.onKill && HOOK.onKill(e, z, p); return }
  // a hit always breaks the aim (the genre's rule): the ring resets and he staggers through a directional reaction
  if (boss ? e.arrived && Math.random() < 0.35 : e.state !== 'climb' && e.state !== 'hatch') {   /* 0.8.2: nothing stops the boss on his way out: he can't be pinned in the doorway */ const nm = hitClip(e, dir, z), ts = boss ? 1.5 : 1.05; e.state = 'stagger'; e.t = 0; e.aimT = 0;
    e.stag = clamp(clipLen(e.c, nm) / ts * (boss ? 0.72 : 0.82), 0.45, 1.3) + (e.knee ? 0.25 : 0); play(e.c, nm, { once: true, fade: 0.045, ts }) }
  HOOK.onHit && HOOK.onHit(e, z, p);
}
/* 0.8.0: a blast throws down every man inside r (no line of sight needed: it goes round cover). The boss takes a heavy hit and staggers. Returns how many fell */
const _bl = new V3();
export function blastCrooks(x, y, z, r, bossDmg = 9) { let n = 0;
  for (const e of CR.slice()) { if (e.D.civ || e.state === 'gone' || e.state === 'wait') continue; const dx = e.x - x, dy = (e.y + 0.9 - y) * 0.8, dz = e.z - z, d = Math.hypot(dx, dy, dz); if (d > r + (e.D.boss ? 1.2 : 0)) continue;
    const l = Math.hypot(dx, dz) || 1, dir = new V3(dx / l, 0, dz / l), side = _bl.crossVectors(UP, dir).normalize().clone(), pw = 1.4 - 0.7 * d / r;
    if (!e.alive) { if (e.fall && e.y < 0.5) { e.fall.vx += dir.x * 2 * pw; e.fall.vz += dir.z * 2 * pw; e.fall.rest = 0; kick(e, e.c.zbone.chest, side, 14) } continue }
    if (e.D.boss) { e.hp -= bossDmg; e.aimT = 0; if (e.hp > 0) { e.state = 'stagger'; e.t = 0; e.stag = 1.0; play(e.c, hitClip(e, dir, 'chest'), { once: true, fade: 0.06, ts: 1.1 }); HOOK.onHit && HOOK.onHit(e, 'chest'); continue } }
    e.alive = false; die(e, dir, side, 'chest'); if (e.y < 0.5) { e.fall.vx = dir.x * 3.4 * pw; e.fall.vz = dir.z * 3.4 * pw } n++; kick(e, e.c.zbone.head, side, 20); kick(e, e.c.zbone.armL, side, 24); kick(e, e.c.zbone.armR, side, 24);
    HOOK.onKill && HOOK.onKill(e, 'blast') }
  return n }
/* 0.12.0, for the powered rounds: put a man down, or hold him in a stagger */
export function fellCrook(e, dir, why) { if (!e.alive) return; e.alive = false; e.hp = 0; die(e, dir, _bl.crossVectors(UP, dir).normalize().clone(), 'chest'); HOOK.onKill && HOOK.onKill(e, why) }
export function stagCrook(e, t) { if (!e.alive || e.D.boss || e.state === 'rope' || e.state === 'climb' || e.state === 'hatch') return; e.state = 'stagger'; e.t = 0; e.aimT = 0; e.stag = t; play(e.c, hitClip(e, new V3(0, 0, -1), 'chest'), { once: true, fade: 0.08, ts: 0.9 }) }
function disarm(e, dir) {
  if (e.bomb) { if (e.gun && e.gun.visible) { e.gun.getWorldPosition(_cp); e.gun.visible = false; HOOK.onHandBottle && HOOK.onHandBottle(_cp.clone()); return } }
  if (e.D.boss) { e.aimT = 0; if (e.arrived) { e.state = 'stagger'; e.t = 0; e.stag = 0.55; play(e.c, hitClip(e, dir, 'chest'), { once: true, fade: 0.06, ts: 1.5 }) }   /* 0.19.0: he reels like from any other hit (his free hand used to hang cupped in the air), and nothing stops him on his way out */
    HOOK.onHit && HOOK.onHit(e, 'fist'); return }
  const g = e.gun; e.gun = null; if (g) { S.attach(g);   /* keeps its world place, turn and size */
    FLY.push({ m: g, vx: dir.x * 3 + rnd(-1, 1), vy: 4.5, vz: dir.z * 3 + rnd(-1, 1), w: rnd(10, 18), t: 0 }) }
  kick(e, e.c.zbone.armR, _ax.crossVectors(UP, dir).normalize().clone(), 26);
  e.alive = false; e.state = 'surrender'; e.t = 0; play(e.c, 'hands', { once: true, fade: 0.12 }); hitStop(0.05);
  HOOK.onDisarm && HOOK.onDisarm(e);
}
export const FLY = [];
/* the death: a directional (or head-shot) death clip with its own fall and travel, carried a little further by the shove */
/* 0.21.0: when the hips of a recorded fall start to go and when they are down (seconds into the clip), read once from its own hip track */
const DROP = new WeakMap(); function dropOf(clip) { let d = DROP.get(clip); if (d) return d; const k = clip.tracks.find(t => /Hips\.position$/.test(t.name)); d = { a: 0, b: clip.duration * 0.7 };
  if (k) { const T = k.times, V = k.values, n = T.length, h = i => V[i * 3 + 1], top = h(0), fall = top - h(n - 1); if (fall > Math.abs(top) * 0.3) { let i = 0; while (i < n - 1 && top - h(i) < fall * 0.15) i++; d.a = T[i]; while (i < n - 1 && top - h(i) < fall * 0.85) i++; d.b = T[i] } } DROP.set(clip, d); return d }
function die(e, dir, side, z, power = 1) {
  const nm = deathClip(e, dir, z), head = z === 'head';
  /* the recorded falls sway on their feet for a second first. He goes down now: most of that is skipped, and the fall runs so he is on the ground in about half a second, sooner from a heavy round */
  const act = e.c.acts[nm], dr = act && e.state !== 'rope' && !e.D.boss ? dropOf(act.getClip()) : null, heavy = power > 1.4, from = dr ? Math.max(0, dr.a - (heavy ? 0.12 : 0.3)) : 0, ts = dr ? clamp((dr.b - from) / (heavy ? 0.45 : 0.62), 1.1, 1.9) : head ? 1.2 : 1.1;
  const roped = e.state === 'rope', push = (head ? 1.5 : /chest|gut|hips/.test(z) ? 1.9 : 1.2) * Math.min(2.2, power) * (e.D.boss ? 0.6 : 1); if (roped) letGo(e);   /* 0.21.0: carried off his feet by the round, along the ground, never up */
  e.state = 'fall'; e.t = 0; e.aimT = 0; e.aw = 0;
  e.fall = { nm, dur: (clipLen(e.c, nm) - from) / ts, t: 0, vx: dir.x * push, vz: dir.z * push, rest: 0, thud: false };
  if (roped) { e.fall.vx = dir.x * 0.5 + e.sw.vx * 0.5; e.fall.vz = dir.z * 0.5 + e.sw.vz * 0.5; if (e.lift > 0.15) e.fall.air = clamp(0.4 * e.fall.dur / Math.sqrt(2 * e.lift / 15), 0.2, 1) }   /* air: the clip runs slower while he drops, so he is only half way down in it when he lands */
  if (e.y > 0.5) { e.fall.vx = 0; e.fall.vz = 0 }   /* up on a container or the deck: no sliding off into thin air */
  play(e.c, nm, { once: true, fade: 0.1, ts }); if (from && act) act.time = from;
  /* 0.21.0: nothing holds him up any more: the head whips, the arms are thrown out and trail behind the body */
  { const b = e.c.zbone, k = 0.7 + 0.3 * Math.min(2, power); kick(e, b.head, side, (head ? 23 : -11) * k); kick(e, b.chest, side, 9 * k); kick(e, b.uarmL, side, rnd(-20, -12) * k); kick(e, b.uarmR, side, rnd(-20, -12) * k); kick(e, b.armL, UP, rnd(8, 16)); kick(e, b.armR, UP, rnd(-16, -8)); if (!roped && e.state !== 'hatch') lean(e, dir, (head ? 2 : 2.6) * k, rnd(-2, 2)) }
  if (e.gun) { const g = e.gun; e.gun = null; S.attach(g); FLY.push({ m: g, vx: rnd(-1, 1) + dir.x, vy: 2.5, vz: rnd(-1, 1) + dir.z, w: rnd(6, 12), t: 0 }) }
}

// ---------- the aim: the gun arm swings onto the camera, then the wrist lines the barrel up (layered over the pistol idle) ----------
const _a = new V3(), _u = new V3(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function worldTurn(b, q) { b.parent.getWorldQuaternion(_pq); b.quaternion.premultiply(_pq).premultiply(q).premultiply(_pq.invert()); b.updateMatrixWorld(true) }
/* swing a chain so its end lies on the line from its root to a target */
function swing(root, end, tgt, w) { root.getWorldPosition(_a); end.getWorldPosition(_b); _u.subVectors(_b, _a).normalize(); _w.subVectors(tgt, _a).normalize();
  _q2.setFromUnitVectors(_u, _w); worldTurn(root, _qi.identity().slerp(_q2, w)) }
/* 0.3.0: the two-hand hold, built from joint positions: the grip goes out in front of the chest at face height on the line to the
   cop's chest, both arms reach it by two-bone IK (elbows out and down), the support hand cups under the grip, and the pistol is
   turned about 12 degrees off the line so its length shows instead of a dot pointing at the camera */
const _tg = new V3();
const _S = new V3(), _E = new V3(), _H = new V3(), _G = new V3(), _ad = new V3(), _pl = new V3(), _up = new V3(), _gz = new V3(), _tw = new V3(), TURN = 12 * Math.PI / 180;
function ik2(up, lo, end, tgt, pole, w) { if (!up || !lo || !end || w < 0.01) return;
  up.getWorldPosition(_S); lo.getWorldPosition(_E); end.getWorldPosition(_H);
  const a = _S.distanceTo(_E), b = _E.distanceTo(_H); _ad.subVectors(tgt, _S); const c = clamp(_ad.length(), Math.abs(a - b) + 1e-3, a + b - 1e-3); _ad.normalize();
  const ca = clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _pl.copy(pole).addScaledVector(_ad, -pole.dot(_ad)).normalize();
  const el = _G.copy(_S).addScaledVector(_ad, a * ca).addScaledVector(_pl, a * sa);
  swing(up, lo, el, w); const t2 = _E.copy(_S).addScaledVector(_ad, c); swing(lo, end, t2, w) }
/* 0.8.9: the hands. Read once a character from his bind pose: which way each hand's fingers point, which way the palm faces, and the axis every finger
   joint bends round. The clips left the fingers spread, so the gun lay on an open hand with the other one floating under it */
/* 0.8.11: the dealer's left wrist joint sits in the middle of his palm: metres from that joint to the real wrist in the bind pose, then how far
   the hand reaches on along its fingers and up, and how much its fingers curl */
const HANDS = {}, WRIST = {};
function handsOf(key, c) { if (HANDS[key]) return HANDS[key]; const b = c.bn, out = {}; c.root.updateMatrixWorld(true); const P = n => b[n] && b[n].getWorldPosition(new V3());
  for (const sd of ['Right', 'Left']) { const H = P(sd + 'Hand'), M = P(sd + 'HandMiddle1') || P(sd + 'HandIndex1'), I = P(sd + 'HandIndex1'), K = P(sd + 'HandPinky1') || P(sd + 'HandRing1'); if (!H || !I || !K) return HANDS[key] = null; const wo = WRIST[key] && WRIST[key][sd] ? new V3(...WRIST[key][sd].slice(0, 3)).multiplyScalar(c.root.scale.y) : null; if (wo) H.add(wo);
    const fd = M.clone().sub(H).normalize(), ac = K.clone().sub(I); ac.addScaledVector(fd, -ac.dot(fd)).normalize(); const pn = sd === 'Right' ? fd.clone().cross(ac) : ac.clone().cross(fd);
    const hq = b[sd + 'Hand'].getWorldQuaternion(new THREE.Quaternion()).invert(), ax = fd.clone().cross(pn).normalize(), J = [];
    const bend = (n, deg, a = ax) => { const o = b[sd + 'Hand' + n]; if (o) J.push([sd + 'Hand' + n, o.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(a.clone().applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()).invert()), deg * Math.PI / 180))]) };
    const R = sd === 'Right', cu = wo ? WRIST[key][sd][5] : 1; for (const [f, k] of [['Middle', cu], ['Ring', 1.04 * cu], ['Pinky', 1.08 * cu]]) { bend(f + 1, (R ? 62 : 48) * k); bend(f + 2, (R ? 88 : 66) * k); bend(f + 3, (R ? 48 : 34) * k) }
    bend('Index1', R ? 26 : 44 * cu); bend('Index2', R ? 44 : 62 * cu); bend('Index3', R ? 22 : 32 * cu);
    { const T1 = P(sd + 'HandThumb1'), T2 = P(sd + 'HandThumb2'); if (T1 && T2) { const td = T2.sub(T1).normalize(), to = fd.clone().addScaledVector(pn, R ? 0.35 : 0.2).addScaledVector(ac, -0.15).normalize(), q = new THREE.Quaternion().setFromUnitVectors(td, to), an = 2 * Math.acos(Math.min(1, q.w)), a = new V3(q.x, q.y, q.z); if (a.lengthSq() > 1e-6) bend('Thumb1', an * 0.8 * 180 / Math.PI, a.normalize()); bend('Thumb2', R ? 14 : 4); bend('Thumb3', R ? 16 : 4) } }
    out[sd] = { J, wo: wo && wo.clone().applyQuaternion(hq), on: wo && WRIST[key][sd].slice(3, 5), len: M.distanceTo(H) / c.root.scale.y, m: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fd, pn, fd.clone().cross(pn))).premultiply(hq) } }
  /* 0.8.11: the gun belongs about 5 cm behind the knuckles. The dealer's rig has its right wrist joint part-way up the forearm, which left the gun at the heel of his glove */
  { const M = P('RightHandMiddle1'), H = P('RightHand'), G = P('Gun'); if (M && G) { const fd = M.clone().sub(H).normalize(), s = c.root.scale.y, off = -0.049 * s - G.clone().sub(M).dot(fd); if (Math.abs(off) > 0.015 * s) { out.gs = b.Gun.worldToLocal(G.clone().addScaledVector(fd, off)) } } }
  return HANDS[key] = out }
/* 0.19.0: the greys have no finger joints, so the same is read off the hand itself: hanging in the bind pose the fingers point down and the palm turns in and a little forward (measured on the model). palm: a point just off the middle of the palm, in the hand's own frame */
function alienHands(key, c) { if (HANDS[key]) return HANDS[key]; const b = c.bn, out = {}; if (!b.RightHand || !b.LeftHand) return null; c.root.updateMatrixWorld(true);
  for (const [sd, s] of [['Right', 1], ['Left', -1]]) { const fd = new V3(-0.15 * s, -0.98, -0.1).normalize(), pn = new V3(0.88 * s, -0.1, 0.47); pn.addScaledVector(fd, -pn.dot(fd)).normalize(); const hq = b[sd + 'Hand'].getWorldQuaternion(new THREE.Quaternion()).invert();
    out[sd] = { J: [], len: 0.15, palm: fd.clone().multiplyScalar(0.12).addScaledVector(pn, 0.07).applyQuaternion(hq), m: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fd, pn, fd.clone().cross(pn))).premultiply(hq) } }
  return HANDS[key] = out }
function grasp(e, sd, w) { const h = e.c.hands && e.c.hands[sd]; if (!h || w < 0.01) return; for (const [n, q] of h.J) { const b = e.c.bn[n]; if (w > 0.99) b.quaternion.copy(q); else b.quaternion.slerp(q, w) } }
/* turn a hand so its fingers point along fd with the palm facing pn */
const _hm = new THREE.Matrix4(), _hx = new V3(), _hy = new V3(), _hz = new V3(), _hq = new THREE.Quaternion();
function handQ(e, sd, fd, pn) { _hx.copy(fd).normalize(); _hy.copy(pn).addScaledVector(_hx, -pn.dot(_hx)).normalize(); _hz.crossVectors(_hx, _hy);
  return _hq.setFromRotationMatrix(_hm.makeBasis(_hx, _hy, _hz)).multiply(_q2.copy(e.c.hands[sd].m).invert()) }
function turnHand(e, sd, fd, pn, w) { const b = e.c.bn[sd + 'Hand']; handQ(e, sd, fd, pn); b.getWorldQuaternion(_wq); _hq.multiply(_wq.invert()); worldTurn(b, _qi.identity().slerp(_hq, w)) }
/* 0.8.10: the clips stand side-on with the gun shoulder pulled back, so the gun arm had to cut across the chest. The whole body turns from the hips
   until the shoulders are square to the cop (slowly, so a run keeps its swing), the spine takes up what is left, and the neck turns back so the face
   stays where the clip put it. A bone the mixer did not rewrite this frame is put back first, so the turns never pile up */
function square(e, fx, fz, w, dt) { const bn = e.c.bn, L = [bn.Hips, bn.Spine, bn.Spine1, bn.Spine2, bn.Neck], M = e.sqm || (e.sqm = L.map(() => [new THREE.Quaternion(), new THREE.Quaternion(9)]));
  L.forEach((b, i) => { if (!b) return; if (b.quaternion.equals(M[i][1])) b.quaternion.copy(M[i][0]); else M[i][0].copy(b.quaternion) }); e.c.root.updateMatrixWorld(true);
  bn.RightArm.getWorldPosition(_a); bn.LeftArm.getWorldPosition(_b); const x = _a.x - _b.x, z = _a.z - _b.z, rx = -fz, rz = fx;
  const an = clamp(Math.atan2(z * rx - x * rz, x * rx + z * rz), -0.9, 0.9); e.sq = e.sq === undefined ? an : e.sq + (an - e.sq) * Math.min(1, dt * 5);
  const S = [bn.Spine, bn.Spine1, bn.Spine2].filter(Boolean); if (bn.Hips) worldTurn(bn.Hips, _qi.setFromAxisAngle(UP, e.sq * w)); const rest = (an - (bn.Hips ? e.sq : 0)) * w;
  for (const b of S) worldTurn(b, _qi.setFromAxisAngle(UP, rest / S.length)); if (bn.Neck) worldTurn(bn.Neck, _qi.setFromAxisAngle(UP, -an * w));
  L.forEach((b, i) => { if (b) M[i][1].copy(b.quaternion) }) }
/* k: 0 low ready (0.20.0: gun held out at the bottom of the chest, over the top of a 1.2 m cover, muzzle a little down and well to his left, so its side shows), 1 on the cop (0.20.0: lower and with the elbows down, so his face is clear). w: how much of it over the clip */
const _dn = new V3(), _g0 = new V3(), LOW = { out: 0.42, drop: 0.1, side: 0.5, down: 0.24 }, FIREDROP = 0.07;
function hold(e, k, w, wl = w, dt = 0.016) { const bn = e.c.bn, gun = bn.Gun; if (!gun || !bn.RightForeArm || !bn.LeftForeArm || !bn.Spine2 || w < 0.01) return;
  e.c.root.updateMatrixWorld(true); const sc = (e.D.h || 1.8) / 1.8, f = e.face, fx = Math.sin(f), fz = Math.cos(f), rx = -fz, rz = fx;   /* his forward and his right */ square(e, fx, fz, w, dt);
  bn.Spine2.getWorldPosition(_tw); _tw.y += 0.05 * sc;   /* just under the shoulders, so the face stays clear above the gun */
  _up.subVectors(cam.position, _tw); _up.y -= 0.35; _up.normalize();   /* toward the cop's chest */
  const grip = new V3().copy(_tw).addScaledVector(_up, 0.5 * sc); grip.y -= FIREDROP * sc; grip.x += rx * 0.05 * sc; grip.z += rz * 0.05 * sc;
  _g0.set(_tw.x + (fx * LOW.out + rx * 0.08) * sc, _tw.y - (LOW.drop - (e.a.pop ? 0.04 : e.v.gy)) * sc, _tw.z + (fz * LOW.out + rz * 0.08) * sc); grip.lerp(_g0, 1 - k); grip.y += Math.sin(k * Math.PI) * 0.03;
  const lg = e.c.hands ? e.c.hands.Right.len - 0.11 : 0; if (lg > 0.03) { _dn.subVectors(grip, bn.RightArm.getWorldPosition(_a)).normalize(); grip.addScaledVector(_dn, -lg * sc) }   /* a wrist joint set back up the forearm: keep the gun at arm's length, where the other hand reaches */
  ik2(bn.RightArm, bn.RightForeArm, bn.RightHand, grip, _pl.set(rx, -1.2, rz), w);
  /* the wrist: barrel along the aim line turned 12 degrees, slide on top */
  const aim = new V3().copy(_up).applyAxisAngle(UP, TURN); { const sd = LOW.side + e.v.gs; _dn.set(fx * 0.72 - rx * sd, -LOW.down, fz * 0.72 - rz * sd).normalize() } aim.lerp(_dn, 1 - k).normalize();
  gun.getWorldPosition(_b); _u.set(0, 1, 0).applyQuaternion(gun.getWorldQuaternion(_wq)); _q2.setFromUnitVectors(_u, aim); worldTurn(bn.RightHand, _qi.identity().slerp(_q2, w));
  gun.getWorldQuaternion(_wq); _gz.set(0, 0, 1).applyQuaternion(_wq); const want = new V3(0, 1, 0).addScaledVector(aim, -aim.y).normalize(); _gz.addScaledVector(aim, -_gz.dot(aim)).normalize();
  const ang = Math.atan2(new V3().crossVectors(_gz, want).dot(aim), _gz.dot(want)); worldTurn(bn.RightHand, _qi.setFromAxisAngle(aim, ang * w));
  /* the support hand: its palm against the left of the grip, fingers wrapped forward and down over the gun hand's, thumb along the frame */
  if (!e.c.hands || wl < 0.01) return; const gr = new V3().crossVectors(aim, want), fl = new V3().copy(aim).addScaledVector(want, -0.45).addScaledVector(gr, 0.25).normalize();
  gun.getWorldPosition(_b); const sup = _b.clone().addScaledVector(want, -0.045 * sc).addScaledVector(gr, -0.05 * sc).addScaledVector(fl, -e.c.hands.Left.len * sc * 0.62);
  const lp = new V3().copy(gr).addScaledVector(aim, -0.15), wo = e.c.hands.Left.wo; if (wo) sup.addScaledVector(fl, e.c.hands.Left.on[0] * sc).addScaledVector(want, e.c.hands.Left.on[1] * sc).sub(_w.copy(wo).multiplyScalar(sc).applyQuaternion(handQ(e, 'Left', fl, lp)));
  ik2(bn.LeftArm, bn.LeftForeArm, bn.LeftHand, sup, _pl.set(-rx, -1.2, -rz), wl); turnHand(e, 'Left', fl, lp, wl) }

/* 0.19.0: a grey aims with his bare hands. They play the clip of a man with a pistol, which knotted their fingers over the breastbone; the body and the legs keep it, the arms are posed here.
   k 0: elbows bent, both hands open at the waist, turned half in. k 1: both arms out at the cop, palms to him side by side, and the beam starts between them. w: how much of it over the clip */
const _cg = new V3(), _cf = new V3(), _cn = new V3(), _ct = new V3(), _cu = new V3();
function channel(e, k, w, dt) { const bn = e.c.bn; if (w < 0.01 || !e.c.hands || !bn.RightForeArm || !bn.LeftForeArm || !bn.Spine2) return; e.c.root.updateMatrixWorld(true);
  const s = (e.D.h || 1.8) / 1.8, fx = Math.sin(e.face), fz = Math.cos(e.face), rx = -fz, rz = fx; square(e, fx, fz, w, dt); bn.Spine2.getWorldPosition(_ct); _cu.subVectors(cam.position, _ct); _cu.y -= 0.35; _cu.normalize();
  for (const [sd, q] of [['Right', 1], ['Left', -1]]) { const half = (0.25 - 0.09 * k) * q * s, out = 0.34 * s, far = 0.46 * s;
    _cg.set(_ct.x + fx * out, _ct.y - 0.2 * s, _ct.z + fz * out).lerp(_cn.copy(_ct).addScaledVector(_cu, far), k); _cg.y -= 0.1 * s * k; _cg.x += rx * half; _cg.z += rz * half;
    ik2(bn[sd + 'Arm'], bn[sd + 'ForeArm'], bn[sd + 'Hand'], _cg, _cn.set(rx * q * 0.7, -1, rz * q * 0.7), w);
    _cf.set(fx * 0.8, 0.45, fz * 0.8).lerp(_cn.set(_cu.x * 0.5, 0.85, _cu.z * 0.5), k); _cn.set(fx * 0.55 - rx * q * 0.8, 0.1, fz * 0.55 - rz * q * 0.8).lerp(_hp.set(_cu.x - rx * q * 0.2, _cu.y - 0.1, _cu.z - rz * q * 0.2), k); turnHand(e, sd, _cf, _cn, w) } }

/* 0.19.0: he looks at the cop. The clips left the heads bowed or turned aside: over the finished pose the neck, then the head, turn his face onto the camera, no
   further from square than 50 degrees sideways and 25 up or down, while he waits, aims and fires; a hit lets go of it at once, so the reactions stay as they were.
   HEAD0: how each man's head bone lies when he looks straight ahead (his bind pose). headBack and headKeep: whatever was added last frame is taken off before the next */
const HEAD0 = {}, LOOKS = { ready: 1, aim: 1, recoil: 1, pop: 1 }, _he = new THREE.Euler(0, 0, 0, 'YXZ'), _hf = new THREE.Quaternion(), _hd = new THREE.Quaternion();
const headBack = e => { if (e.hm) for (const m of e.hm) if (m.b.quaternion.equals(m.out)) m.b.quaternion.copy(m.raw) }, headKeep = e => { if (e.hm) for (const m of e.hm) m.out.copy(m.b.quaternion) };
function aimHead(e, dt) { const n = e.c.bn.Neck, h = e.c.bn.Head, q0 = HEAD0[e.tpl]; if (!n || !h || n === h || !q0 || e.D.alien || e.D.civ) return;
  if (!e.hm) e.hm = [n, h].map(b => ({ b, raw: new THREE.Quaternion(), out: new THREE.Quaternion() })); for (const m of e.hm) m.raw.copy(m.b.quaternion);
  const on = e.alive && LOOKS[e.state] ? 1 : 0; e.hk += (on - e.hk) * Math.min(1, dt * (on ? 9 : 16)); if (e.hk < 0.01) { e.hy = undefined; return }
  e.c.root.updateMatrixWorld(true); h.getWorldPosition(_a); const dx = cam.position.x - _a.x, dy = cam.position.y - _a.y - 0.08, dz = cam.position.z - _a.z, y = clamp(turn(0, Math.atan2(dx, dz) - e.face, 1), -0.87, 0.87), p = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.44, 0.44), r = Math.min(1, dt * 9);
  if (e.hy === undefined) { e.hy = y; e.hp2 = p } else { e.hy += (y - e.hy) * r; e.hp2 += (p - e.hp2) * r }
  _hf.setFromEuler(_he.set(e.v.hp - e.hp2, e.face + e.hy + e.v.hy, e.v.hr)).multiply(q0);
  for (const [b, k] of [[n, 0.4], [h, 1]]) { b === n ? h.getWorldQuaternion(_wq) : b.getWorldQuaternion(_wq); _hd.copy(_hf).multiply(_wq.invert()); if (_hd.w < 0) _hd.set(-_hd.x, -_hd.y, -_hd.z, -_hd.w); worldTurn(b, _qi.identity().slerp(_hd, k * e.hk)) } }

/* 0.19.0: the dark under their feet. One soft patch below the body and one under each shoe, all of them in the shared blob batch (fx.js): one draw however many men are out.
   Each patch has its own strength: it goes as a foot leaves the ground, on a rope, in a climb or a rise from cover, and as he melts.
   0.21.0: a solid core with a soft edge. The dot alone was already half gone at the edge of the shoe, so all of its dark lay under the shoe. 0.62 for a shoe: the patches blend in screen colour and lie over each other, and 0.78 made two black ovals on pale stone */
let SHA = null; const _so = new THREE.Object3D();
function shadeReady() { const B = FX.blobs; if (!B || SHA) return; SHA = new THREE.InstancedBufferAttribute(new Float32Array(B.im.instanceMatrix.count), 1); SHA.setUsage(THREE.DynamicDrawUsage); B.im.geometry.setAttribute('aDark', SHA);
  const m = B.im.material; m.opacity = 1; m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aDark;varying float vDark;\nvoid main() {\nvDark=aDark;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vDark;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a=smoothstep(0.0,0.6,diffuseColor.a)*vDark;') }; m.customProgramCacheKey = () => 'mendark2'; m.needsUpdate = true }
function patch(x, y, z, sx, sz, ry, a) { const B = FX.blobs; if (a < 0.02 || B.n >= SHA.count) return; _so.position.set(x, y + 0.03, z); _so.rotation.y = ry; _so.scale.set(sx, 1, sz); _so.updateMatrix(); SHA.array[B.n] = Math.min(1, a); B.im.setMatrixAt(B.n++, _so.matrix) }
function stepShade() { if (!SHA) return; const B = FX.blobs; B.begin();
  for (const e of CR) { const b = e.c.bn; if (e.state === 'wait' || e.state === 'gone' || e.state === 'climb' || e.a.hatch || !e.c.root.visible || !b.Hips) continue;
    const k = clamp(e.lift > 0 ? 1 - e.lift / 0.9 : 1 + e.lift / 0.25, 0, 1) * (e.shade < 1 ? e.shade : 1) * clamp(1 - (e.melt || 0) * 1.4, 0, 1); if (k < 0.03) continue; const s = (e.D.h || 1.8) / 1.8, up = e.y > 0.5 ? 0.62 : 1;   /* up on a container the patch stays small: it must not hang over the edge */
    b.Hips.getWorldPosition(_cp); patch(_cp.x, e.y, _cp.z, 1.05 * s * up, 0.85 * s * up, e.face, 0.36 * k);
    if (b.Spine2) { b.Spine2.getWorldPosition(_cp); patch(_cp.x, e.y, _cp.z, 0.9 * s * up, 0.9 * s * up, 0, 0.38 * k * clamp(1.2 - (_cp.y - e.y) / (0.7 * s), 0, 1)) }   /* lying down: the chest and head too */
    for (const sd of ['Left', 'Right']) { const f = b[sd + 'Foot'], t = b[sd + 'ToeBase']; if (!f || !t) continue; f.getWorldPosition(_cp); t.getWorldPosition(_fp); const h = Math.min(_cp.y - (e.c.sole ? e.c.sole[1] : 0.1) * s, _fp.y - (e.c.sole ? e.c.sole[0] : 0.03) * s) - e.y; patch((_cp.x + _fp.x) / 2, e.y, (_cp.z + _fp.z) / 2, (up < 1 ? 0.36 : 0.48) * s, (up < 1 ? 0.56 : 0.74) * s, Math.atan2(_fp.x - _cp.x, _fp.z - _cp.z), 0.62 * k * clamp(1 - h / 0.18, 0, 1)) } }
  SHA.needsUpdate = true; B.end() }

/* 0.11.0: the same support hand for the officer's roll, measured from the gun itself so it stays on whichever way up he is */
export const copHands = (root, bn) => handsOf('cop', { root, bn });
export function twoHands(root, bn, hands) { const gun = bn.Gun; if (!gun || !hands || !bn.LeftForeArm) return; const e = { c: { hands, bn } }, k = root.scale.y; grasp(e, 'Right', 1); grasp(e, 'Left', 1); root.updateMatrixWorld(true);
  gun.getWorldQuaternion(_wq); const aim = new V3(0, 1, 0).applyQuaternion(_wq), want = new V3(0, 0, 1).applyQuaternion(_wq), gr = new V3().crossVectors(aim, want), fl = new V3().copy(aim).addScaledVector(want, -0.45).addScaledVector(gr, 0.25).normalize();
  const sup = gun.getWorldPosition(new V3()).addScaledVector(want, -0.045).addScaledVector(gr, -0.05).addScaledVector(fl, -hands.Left.len * k * 0.62), pole = bn.LeftArm.getWorldPosition(new V3()).sub(bn.RightArm.getWorldPosition(_a)).normalize().addScaledVector(bn.Spine2.getWorldPosition(_b).sub(bn.Hips.getWorldPosition(_a)).normalize(), -0.8);
  ik2(bn.LeftArm, bn.LeftForeArm, bn.LeftHand, sup, pole, 1); turnHand(e, 'Left', fl, new V3().copy(gr).addScaledVector(aim, -0.15), 1) }

// ---------- each frame ----------
const _cp = new V3(), _fq = new THREE.Quaternion();
/* the firebomber's throw: where the clip starts, its speed, when the bottle leaves his hand and when he is done (seconds) */
const THROW = { t0: 0.9, ts: 1, go: 0.62, end: 1.35 };
export function stepCrooks(dt, view) {
  HITLIGHT.value.w = Math.max(0, HITLIGHT.value.w - dt * hlFade);   /* gone in about 110 ms */
  let aiming = 0; for (const e of CR) if (e.state === 'aim') aiming++;
  for (let i = CR.length - 1; i >= 0; i--) { const e = CR[i], c = e.c, a = e.a; e.t += dt;
    const camX = cam.position.x, camZ = cam.position.z, toCam = Math.atan2(camX - e.x, camZ - e.z);
    if (e.state === 'wait') { if (e.t >= 0.35) { e.state = 'enter'; e.t = 0; c.root.visible = true } }
    else if (e.state === 'pop') { e.lift = Math.min(0, e.lift + dt * 4.2); if (e.lift >= 0) { e.state = a.from && !e.arrived ? 'enter' : 'ready'; e.t = 0 }   /* 0.19.0: risen somewhere else than on his mark: he steps out to it */ e.face = turn(e.face, toCam, dt * 10) }
    else if (e.state === 'climb') { const t0 = e.cp; e.cp += dt; climbAt(e); const f = a.from || a.to; e.x = f[0] + e.gx * e.fw; e.z = f[1] + e.gz * e.fw; e.face = Math.atan2(e.gx, e.gz); if (t0 < 0.05 && e.cp >= 0.05 || t0 < CL.a && e.cp >= CL.a) snd('bstep', { vol: 0.5, x: e.x, z: e.z, gap: 0.05 });
      if (c.acts.climb && e.cp <= CL.a + CL.b && c.cur !== c.acts.climb) play(c, 'climb', { fade: 0.15, ts: 1.25 });   /* shaken by a hit or a blast: he finds his grip again */
      if (c.acts.kneel && e.cp > CL.a + CL.b && c.cur !== c.acts.kneel) play(c, 'kneel', { fade: 0.3 }); if (e.gun && e.cp > CLT - CL.d * 0.35) e.gun.visible = true;
      if (e.cp >= CLT) { e.lift = 0; e.ln = 0; e.state = 'enter'; e.t = 0; snd('land', { vol: 0.8, x: e.x, z: e.z }) } }
    else if (e.state === 'hatch') { if (e.t > 0.32) { c.root.visible = true; e.cp += dt; const u = clamp(e.cp / HATCHT, 0, 1); e.lift = HATCH0 * (1 - s01(u) - 0.04 * Math.sin(u * Math.PI * 4) * (1 - u)); if (e.gun && u > 0.8) e.gun.visible = true; if (u >= 1) { e.lift = 0; e.state = 'ready'; e.t = 0; stand(e, 0.25) } } }
    else if (e.state === 'rope') { if (e.t > 0.3) { if (a.glass !== undefined && !e.broke) { e.broke = true; HOOK.onGlass && HOOK.onGlass(a.glass, e) } c.root.visible = true; swingRope(e.sw, dt); e.rv += (Math.min(e.slip ? 7.2 : 5.6, 1.6 + e.lift * 3.2) - e.rv) * Math.min(1, dt * 7); e.lift = Math.max(0, e.lift - dt * e.rv) }
      if (e.lift <= 0.02) { e.lift = 0; e.state = 'enter'; e.t = 0; if (!e.touch) landed(e) } }
    else if (e.state === 'enter') { while (e.pi < e.path.length - 1 && Math.hypot(e.path[e.pi][0] - e.x, e.path[e.pi][1] - e.z) < 0.3) e.pi++;
      const to = e.path[e.pi], dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz), sp = a.run ? 4.2 : 2.2;
      if (L < 0.08) { e.x = to[0]; e.z = to[1]; e.arrived = true; if (e.D.civ) { e.state = a.away ? 'flee' : 'cower'; e.t = 0; if (!a.away) play(c, 'cower', { fade: 0.25 }) } else { e.state = 'ready'; e.t = 0; stand(e, 0.25) } }
      else if (e.D.alien && L > 1.2 && (e.bk = (e.bk ?? 0.45) - dt) <= 0) { const s = Math.min(L - 0.4, rnd(1.7, 2.4)), nx = e.x + dx / L * s, nz = e.z + dz / L * s; e.bk = rnd(0.42, 0.62); blinkFX(e); e.x = nx; e.z = nz; blinkFX(e, 0.8); snd('blink', { vol: 0.6, x: e.x, z: e.z, gap: 0.08 }) }
      else { const s = Math.min(L, sp * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); const n = a.run ? runOf(e) : walkOf(e); play(c, n, { ts: strideTs(c, n, sp * 1.8 / (e.D.h || 1.8)) * (e.bomb && a.run ? 0.86 : 1), fade: e.rk > 0 ? 0.25 : 0.15 }) } }
    else if (e.state === 'ready') { e.face = turn(e.face, toCam, dt * 9);
      /* fair play: a crook only takes aim when the camera can see him (view.seen); hidden too long, he slips away (game.js) */
      /* 0.4.1 (from Dead Man's Hand): the sight check runs 5 times a second per man, not every frame */
      if ((e.losT = (e.losT || 0) - dt) <= 0) { e.losT = 0.2; e.vis = !view.seen || view.seen(e) }
      const vis = e.vis; e.hid = vis ? 0 : (e.hid || 0) + dt;
      if (e.bomb) { if (e.gun && !e.gun.visible && e.cool < 1.1) e.gun.visible = true;
        if ((e.cool -= dt) <= 0 && vis && (!view.canThrow || view.canThrow())) { e.state = 'throw'; e.t = 0; e.thrown = false; if (c.acts.throw) { play(c, 'throw', { once: true, fade: 0.18, ts: THROW.ts }); c.acts.throw.time = THROW.t0 } } }
      else if ((e.cool -= dt) <= 0 && vis && aiming < (view.maxAim || 2)) { e.state = 'aim'; e.aimT = 0; aiming++; snd(e.D.alien ? 'beamup' : 'rack', { vol: 0.25, x: e.x, z: e.z, gap: 0.2 }) } }
    else if (e.state === 'throw') { e.face = turn(e.face, toCam, dt * 12);
      if (!e.thrown && e.t > THROW.go) { e.thrown = true; if (e.gun) { e.gun.getWorldPosition(_cp); e.gun.visible = false } HOOK.onThrow && HOOK.onThrow(_cp.clone()) }
      if (e.t > THROW.end) { e.state = 'ready'; e.t = 0; e.cool = rnd(2.4, 3.2); stand(e, 0.3) } }
    else if (e.state === 'aim') { e.face = turn(e.face, toCam, dt * 12); e.aimT += dt * (view.tellK || 1); if (e.D.alien) { const k = clamp(e.aimT / e.D.tell, 0, 1); if (k > 0.25) { const [A, B] = beamEnds(e, 0.55 - 0.2 * k); aimBeam(A, B, (k - 0.25) / 0.75, e.D.neon) } }
      if (e.aimT >= e.D.tell) fireAt(e) }
    else if (e.state === 'recoil') { if (e.t > 0.4) { e.shots++;
        /* a boss moves to his next mark between volleys */
        if (a.marks && e.shots % 2 === 0) { e.mi = ((e.mi ?? -1) + 1) % a.marks.length; a.to = a.marks[e.mi]; e.path = [a.to]; e.pi = 0; e.state = 'enter'; e.t = 0 }
        else if (a.shots && e.shots >= a.shots && a.from) { e.state = 'leave'; e.t = 0 } else { e.state = 'ready'; e.cool = rnd(0.9, 1.7) * (e.D.boss ? 0.5 : 1); stand(e, 0.2) } } }
    else if (e.state === 'stagger') { if (e.t > (e.stag || 0.5)) { e.knee = 0; e.cool = rnd(0.5, 0.9);
        /* 0.3.0: hit while still stepping out (of a door, a gap): he carries on to his mark instead of standing in the doorway */
        if (a.pop && e.lift < 0) { e.state = 'pop'; e.t = 0; stand(e, 0.3) }   /* 0.19.0: hit before he was up: he finishes rising (he used to stay sunk in the floor) */
        else if (!e.arrived && (!a.pop || a.from) && a.to) { e.state = e.lift < -0.02 ? a.hatch ? 'hatch' : 'climb' : 'enter'; e.t = 0 } else { e.state = 'ready'; stand(e, 0.3) } } }
    else if (e.state === 'leave') { const to = a.from, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz);
      if (L < 0.1) { e.state = 'gone'; e.alive = false } else { const s = Math.min(L, 3.6 * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, runOf(e), { ts: strideTs(c, runOf(e), 3.6) }) } }
    else if (e.state === 'cower') { e.face = turn(e.face, toCam, dt * 6); if (c.cur !== c.acts.cower) play(c, 'cower', { fade: 0.25 }); if (e.t > (a.hold || 3.5) && a.away) { e.state = 'flee'; e.t = 0 } }
    else if (e.state === 'flee') { const to = a.away, dx = to[0] - e.x, dz = to[1] - e.z, L = Math.hypot(dx, dz);
      if (L < 0.1) { e.state = 'gone'; e.alive = false; HOOK.onSaved && HOOK.onSaved(e) } else { const s = Math.min(L, 4.6 * dt); e.x += dx / L * s; e.z += dz / L * s; e.face = turn(e.face, Math.atan2(dx, dz), dt * 14); play(c, 'run_civ', { ts: strideTs(c, 'run_civ', 4.6) }) } }
    else if (e.state === 'surrender') { if (e.D.alien) { if (e.t > 0.9) { blinkFX(e); e.c.root.visible = false; e.state = 'gone' } } else if (e.t > 2.0) vanish(e, e.t - 2.0) }   /* a grey who has given up is taken back in a flash */   /* hands up 2 s, then he melts away where he stands */
    else if (e.state === 'fall') stepFall(e, dt);
    // the shove from hits, sliding off over a quarter second
    if (e.state !== 'fall') { const kx = e.x + e.kb.x * dt * 4, kz = e.z + e.kb.z * dt * 4;
      /* 0.8.3: never shoved more than 0.7 m off his mark, nor into anything solid (the boss could be shot all the way back into his container) */
      /* on his way in: never into cover he was not already in, and not at all up on a container or a roof, where there is an edge to go over */
      if ((!e.arrived || e.state === 'enter') ? e.y < 0.5 && (!solidAt(kx, kz, e.y) || solidAt(e.x, e.z, e.y)) : Math.hypot(kx - a.to[0], kz - a.to[1]) < Math.max(0.7, Math.hypot(e.x - a.to[0], e.z - a.to[1])) && !solidAt(kx, kz, e.y)) { e.x = kx; e.z = kz }
      e.kb.multiplyScalar(Math.max(0, 1 - dt * 9)) }
    /* 0.8.2: shot off the rope: he drops the rest of the way */
    if (e.lift > 0 && e.state !== 'rope') { e.lv += 15 * dt; e.lift = Math.max(0, e.lift - e.lv * dt); if (!e.lift) { e.lv = 0; snd(e.alive ? 'land' : 'drop', { vol: 0.95, x: e.x, z: e.z }); shake(0.05); if (e.fall && e.fall.air) { e.fall.air = 0; e.fall.vx *= 0.3; e.fall.vz *= 0.3 } } }
    /* shot while climbing: he loses his grip and drops back down out of sight */
    if (a.climb && e.fall && e.lift < -0.02 && e.state !== 'gone') { e.lv += 15 * dt; e.lift -= e.lv * dt; if (e.lift < -4) e.state = 'gone' }
    if (e.shade !== undefined && e.shade < 1) { const u = (e.x - e.dr.x) * e.dk[0] + (e.z - e.dr.z) * e.dk[1] + e.dk[3] - 0.12, v = clamp(u / e.dk[2], 0, 1); e.shade = Math.max(e.shade, v * v * (3 - 2 * v)); if (e.gun && !e.bomb) e.gun.visible = e.shade > 0.2 }
    e.flashU.value = e.flashF > 0 ? 0.88 : e.melt > 0 ? 2 + e.melt : e.shade < 1 ? e.shade - 1 : 0; if (e.armM) for (const m of e.armM) m.emissive.setScalar(e.flashU.value >= 2 ? 0 : e.flashU.value); if (e.flashF > 0) e.flashF--;
    /* 0.8.7: out of a container he steps down off its raised floor */
    if (e.dr && e.dr.step) { const u = clamp(((e.x - e.dr.x) * e.dk[0] + (e.z - e.dr.z) * e.dk[1] - 0.02) / 0.3, 0, 1); e.y = e.y0 + e.dr.step * (1 - u * u * (3 - 2 * u)) }
    if (a.hatch) { e.x = a.to[0]; e.z = a.to[1]; e.kb.set(0, 0, 0); if (e.fall) { e.lv += 14 * dt; e.lift -= e.lv * dt; if (e.lift < -3) e.state = 'gone' } }
    else if (a.fy) e.y = a.fy(e.x, e.z);   /* a floor that is not flat: the train's curved roof */
    c.root.position.set(e.x, e.y + e.lift - (e.knee ? 0.22 : 0) - (e.sink || 0), e.z);
    c.root.rotation.order = 'YXZ'; stepLean(e, dt); { const q = e.state !== 'rope' && e.lean, w = e.fall ? clamp(1 - e.fall.t / 0.45, 0, 1) : 1; c.root.rotation.set((e.state === 'climb' ? e.ln || 0 : 0) + (q ? q.x * w : 0), e.face + (q ? q.y * w : 0), q ? q.z * w : 0) }
    if (e.state === 'rope' && c.acts.rope) c.acts.rope.time = 0.13 + 0.11 * Math.sin(e.t * 3.2);
    if (c.mx) c.mx.update(e.fall && e.fall.air ? dt * e.fall.air : dt);
    headBack(e);
    if (e.rk > 0) onRope(e, dt);
    /* on the rope too, once he is low: some poses reached through the floor and he popped up as he landed */
    if (e.alive && (!e.lift || e.state === 'rope' && e.lift < 1.2) && e.state !== 'pop' && e.state !== 'climb' && e.state !== 'hatch') { const d = plant(e); if (e.state === 'rope' && d > 0.005 && !e.touch) { e.touch = true; landed(e) } }
    /* up on a container or the deck: the death clip's travel is shortened so the body stays on its perch */
    if (e.fall && e.y > 0.5 && c.hips && c.hips0) { c.hips.position.x = c.hips0.x + (c.hips.position.x - c.hips0.x) * 0.35; c.hips.position.z = c.hips0.z + (c.hips.position.z - c.hips0.z) * 0.35 }
    // the gun: low ready (muzzle at the ground ahead), raised onto the camera while the ring closes, held through the shot, lowered after
    const want = e.state === 'aim' ? clamp(e.aimT / (e.D.tell * 0.45), 0, 1) : e.state === 'recoil' ? (e.t < 0.25 ? 1 : 0) : 0;
    e.aw += (want - e.aw) * Math.min(1, dt * (want > e.aw ? 9 : 5));
    /* the throw: the arm winds up over the shoulder, then whips forward; between throws it hangs with the clip */
    if (e.bomb && e.alive) { if (e.state === 'throw' && !c.acts.throw && c.bn.RightArm && c.bn.RightHand) { const f = e.face, u = e.t, up = u < 0.45 ? Math.min(1, u / 0.32) : 1, sw = clamp((u - 0.45) / 0.2, 0, 1), a0 = -0.9 + sw * 2.6, dn = clamp((u - 0.75) / 0.3, 0, 1);
        c.root.updateMatrixWorld(true); c.bn.RightArm.getWorldPosition(_tg); _tg.x += Math.sin(f) * Math.sin(a0) * 2; _tg.z += Math.cos(f) * Math.sin(a0) * 2; _tg.y += Math.cos(a0) * 2;
        swing(c.bn.RightArm, c.bn.RightHand, _tg, up * (1 - dn)); kick2(e, sw) }
      if (e.gun) upright(e);
      if (e.gun && e.gun.visible && (e.trT = (e.trT || 0) + dt) > 0.05) { e.trT = 0; _cp.set(0, BTOP, 0); e.gun.children[0].localToWorld(_cp); FX.fire.add({ x: _cp.x, y: _cp.y + 0.05, z: _cp.z, vy: rnd(0.4, 0.8), vx: 0, vz: 0, life: rnd(0.2, 0.35), s0: 0.26, s1: 0.08, c: [1, 0.75, 0.4], a0: 0.95, a1: 0, vr: rnd(-2, 2) }) } }
    else if (e.gun && e.alive && e.state !== 'rope' && e.state !== 'climb' && e.state !== 'hatch') { const k = e.aw * e.aw * (3 - 2 * e.aw), s = (e.D.h || 1.8) / 1.8;
      const wt = e.state === 'stagger' ? 0.25 : e.state === 'enter' || e.state === 'leave' ? (c.acts.swagger ? 0 : 0.6) : 1, wm = e.wm = e.wm === undefined || !c.acts.swagger ? wt : e.wm + (wt - e.wm) * Math.min(1, dt * 7);
      _tg.set(e.x + Math.sin(e.face) * 1.6 * s, e.y + 0.15, e.z + Math.cos(e.face) * 1.6 * s);
      const free = c.acts.swagger ? 0 : 1; e.hl = e.hl === undefined ? 1 : e.hl + ((e.state === 'stagger' ? 0 : 1) - e.hl) * Math.min(1, dt * 9);   /* 0.8.9: a hit knocks the support hand off the gun */
      const hw = free ? (e.state === 'stagger' ? 0.16 : 1) : wm; e.hw = e.hw === undefined ? hw : e.hw + (hw - e.hw) * Math.min(1, dt * 9);
      hold(e, k, e.hw, e.hw * e.hl, dt); grasp(e, 'Right', 1); grasp(e, 'Left', e.hw * e.hl) }
    else if (e.D.alien && e.alive) { const t = LOOKS[e.state] ? 1 : e.state === 'stagger' ? 0.15 : 0; e.hw = e.hw === undefined ? t : e.hw + (t - e.hw) * Math.min(1, dt * (t ? 9 : 14)); channel(e, e.aw * e.aw * (3 - 2 * e.aw), e.hw, dt);
      if (e.state === 'aim' && (e.trT = (e.trT || 0) + dt) > 0.04) { e.trT = 0; const g = clamp(e.aimT / e.D.tell, 0, 1), [A] = beamEnds(e), z = (0.16 + 0.42 * g) * e.D.h / 1.95; FX.glow.add({ x: A[0], y: A[1], z: A[2], life: 0.1, s0: z, s1: z * 0.8, c: e.D.neon, a0: 0.25 + 0.55 * g, a1: 0 }) } }   /* the light gathers between his palms as he aims */
    if (e.state === 'climb') { const o = 1 - s01((e.cp - (CLT - CL.d * 0.75)) / (CL.d * 0.7)), f = a.from || a.to; gripEdge(e, f[0] + e.gx * EDGE, f[1] + e.gz * EDGE, s01(e.cp / 0.12) * o, s01((e.cp - 0.1) / 0.14) * o, e.cp > CL.a + CL.b) }
    else if (e.state === 'hatch' && c.root.visible) { const u = e.cp / HATCHT, o = 1 - s01((u - 0.72) / 0.25); gripEdge(e, e.x + e.gx * 0.34, e.z + e.gz * 0.34, s01((u - 0.1) / 0.15) * o, s01((u - 0.25) / 0.15) * o, false, 0.95) }
    aimHead(e, dt);
    // the springs on the struck bones (after the clip has posed them)
    for (let j = e.kicks.length - 1; j >= 0; j--) { const k = e.kicks[j]; for (let t = dt; t > 1e-5; t -= 0.01) { const h = Math.min(t, 0.01); k.v += (-135 * k.a - 12 * k.v) * h; k.a += k.v * h }
      if (Math.abs(k.a) < 0.002 && Math.abs(k.v) < 0.05) { e.kicks.splice(j, 1); continue } k.b.quaternion.multiply(_fq.setFromAxisAngle(k.ax, clamp(k.a, -1.1, 1.1))) }
    headKeep(e);
    // gone: off the list once out of sight or faded
    if (e.state === 'gone') { drop(e); CR.splice(i, 1) }
  }
  stepRopes(dt); keepApart(dt); stepShade();
  for (let i = FLY.length - 1; i >= 0; i--) { const f = FLY[i]; f.t += dt; f.vy -= 14 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.w * dt; f.m.rotation.z += f.w * 0.6 * dt;
    if (f.m.position.y < 0.05) { f.m.position.y = 0.05; f.vy *= -0.3; f.vx *= 0.5; f.vz *= 0.5; f.w *= 0.4; if (f.t > 0.3 && !f.clink) { f.clink = 1; impact('metal', f.m.position.x, f.m.position.z) } }
    if (f.t > 4) { S.remove(f.m); FLY.splice(i, 1) } }
}
/* the body leans into the throw */
function kick2(e, sw) { const b = e.c.bn.Spine1; if (b) { b.getWorldQuaternion(_q); const ax = _ax.set(Math.cos(e.face), 0, -Math.sin(e.face)).applyQuaternion(_q.invert()).normalize(); b.quaternion.multiply(_fq.setFromAxisAngle(ax, -0.25 + sw * 0.6)) } }
function turn(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * Math.min(1, k) }

/* the fall plays out its clip; the shove slides the body (friction once down); a thud and a pool when the hips reach the ground;
   down and still it lies 3 s, then melts into the ground (never removed mid-fall) */
function stepFall(e, dt) { const f = e.fall, c = e.c; f.t += f.air ? dt * f.air : dt;
  e.x += f.vx * dt; e.z += f.vz * dt; const fr = f.thud ? 6 : 1.5; f.vx *= Math.max(0, 1 - dt * fr); f.vz *= Math.max(0, 1 - dt * fr);
  if (e.y < 0.5 && !(e.lift < -0.02) && f.rest < 1) clearBody(e, dt);
  if (!f.thud && !f.air && c.hips && f.t > 0.25) { c.hips.getWorldPosition(_cp); if (_cp.y - e.y < 0.32 || f.t > f.dur * 0.8) { f.thud = true; snd('drop', { vol: 1, x: e.x, z: e.z }); snd('land', { vol: 0.6, rate: 0.72, x: e.x, z: e.z, gap: 0.05 }); shake(0.05); { const b = c.zbone, r = new V3(Math.cos(e.face), 0, -Math.sin(e.face)), s = rnd(5, 8); kick(e, b.chest, r, s); kick(e, b.head, r, -s); kick(e, b.armL, r, s * 1.4); kick(e, b.armR, r, -s * 1.4) }   /* the jar of landing runs through him */
    for (let j = 0; j < 9; j++) { const q = rnd(0, 6.28), u = rnd(0.5, 1.8); FX.puff.add({ x: _cp.x + Math.cos(q) * 0.35, y: e.y + 0.08, z: _cp.z + Math.sin(q) * 0.35, vx: Math.cos(q) * u + f.vx * 0.4, vy: rnd(0.1, 0.5), vz: Math.sin(q) * u + f.vz * 0.4, life: rnd(0.45, 0.95), s0: 0.25, s1: rnd(0.9, 1.5), c: [0.6, 0.58, 0.54], a0: 0.34, a1: 0, drag: 3.2, fade: 0.08 }) } FX.blood && e.y < 0.5 && !LOOSE.some(f => f(_cp.x, _cp.z)) && FX.blood.add(_cp.x, _cp.z, rnd(0.8, 1.2)) } }
  if (f.t >= f.dur && Math.hypot(f.vx, f.vz) < 0.05) { f.rest += dt; if (f.rest > 3.0) vanish(e, f.vt = (f.vt || 0) + dt) }
}

/* 0.11.1 (Jacob's rule for every game): the dead melt into the ground. The body settles through the floor, slow at first, while it is eaten
   away; it used to blink out. A man who gave up is standing, so he only dissolves */
const MELT = 1.9;
function vanish(e, t) { const k = clamp(t / MELT, 0, 1); const q = e.fall ? clamp((k - 0.3) / 0.7, 0, 1) : k; e.melt = Math.max(0.001, q * q * (3 - 2 * q)); if (e.fall) e.sink = 0.55 * ((e.D.h || 1.8) / 1.8) * k ** 1.35; if (k > 0.5 && !e.noSh) { e.noSh = true; if (e.gun) e.gun.visible = false; e.c.root.traverse(o => { o.castShadow = false }) } if (k >= 1) { e.c.root.visible = false; e.state = 'gone' } }

function fireAt(e) {
  e.state = 'recoil'; e.t = 0; e.aimT = 0; const c = e.c;
  if (e.D.alien) { const [A, B] = beamEnds(e); beam(A, B, e.D.neon, e.D.boss ? 0.5 : 0.34); FX.glow.add({ x: A[0], y: A[1], z: A[2], life: 0.2, s0: 1.5, s1: 0.4, c: e.D.neon, a0: 1, a1: 0 }); flash(A[0], A[1], A[2], 5, 0.16, new THREE.Color(...e.D.neon).getHex(), 9); kick(e, c.zbone.chest, _ax.set(1, 0, 0).applyAxisAngle(UP, e.face), -6); snd('beam', { vol: 0.9, x: e.x, z: e.z, rate: e.D.boss ? 0.8 : 1 }); HOOK.onShot && HOOK.onShot(e); return }
  const g = c.bn.Gun; if (g) { g.getWorldPosition(_cp); _u.set(0, 1, 0).applyQuaternion(g.getWorldQuaternion(_wq)); _cp.addScaledVector(_u, 0.2);
    sparks(_cp.x, _cp.y, _cp.z, 4, [1, 0.8, 0.4], 6); muzzleLight(_cp.x, _cp.y - 1.6, _cp.z) }
  kick(e, c.zbone.armR, _ax.set(1, 0, 0).applyAxisAngle(UP, e.face), -14); kick(e, c.zbone.chest, _ax.set(1, 0, 0).applyAxisAngle(UP, e.face), -3);
  snd('cgun', { vol: 0.9, x: e.x, z: e.z, rate: e.D.boss ? 0.78 : e.D.gun === 'revolver' ? 0.9 : 1 });
  HOOK.onShot && HOOK.onShot(e);
}
