// Steel Badge, Meridian Point: the world and its set pieces. A run in by patrol boat, then one line along -z: the jetty, the pipe yard on the left or
// the gantries on the right, the control room, the flare deck, and the Chairman's pad at the end of it with nothing behind but the sea and the storm.
// While he is on the water the whole plant stands far off and comes to him (the same trick as the train); the boxes he can hit there are off until he lands.
// Real assets: Poly Haven pipes, facade, pier, fire escape, desk and floodlights (CC0), a patrol boat, gunship, tower crane and scaffolding (CC BY). See CREDITS.md
import { THREE, S, R, cam, opt, TOUCH, clamp, rnd, shake, CLOCK, hitStop } from './core.js';
import { W, addBox, levelBuild, regLevel, bake } from './world.js';
import { KIT, buildHarbor } from './harbor.js';
import { ST, shootable } from './stage.js';
import { blastCrooks } from './crooks.js';
import { FX, sparks, shockwave, airBlast, explosion, flash } from './fx.js';
import { snd, loopSnd } from './audio.js';
import { loadLineArt, haloPoints, dot } from './line.js';
import { COVER4, GANTRY4, DOORS4, Y4 } from './ep4.js';

export const OX4 = 2400; const V3 = THREE.Vector3, { TX, M, dyn } = KIT, P2 = Math.PI / 2;
const AMBER = 0xffb45a, RED = 0xff3a1c, COOL = 0xcfe6ff, FLAME = 0xff8a34, SEA = -0.55, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- helpers in the stage's own coordinates ----------
const mt = (n, o) => KIT.mat('l_' + n, o), pt = (n, o) => KIT.mat('p_' + n, o);
const box = (x0, x1, y0, y1, z0, z1, m, su = 2, sv = su, o) => KIT.mbox(OX4 + x0, OX4 + x1, y0, y1, z0, z1, m, su, sv, o);
const floor = (x0, x1, z0, z1, y, m, s) => KIT.ground(OX4 + x0, OX4 + x1, z0, z1, y, m, s);
const cyl = (x, z, r, y0, y1, m, su, sv, seg, o) => KIT.cyl(OX4 + x, z, r, y0, y1, m, su, sv, seg, o);
const put = (k, x, z, ry, o) => KIT.put(M['p_' + k] ? 'p_' + k : M['l_' + k] ? 'l_' + k : k, OX4 + x, z, ry, o);
const beam = (a, b, t, m) => KIT.beam(new V3(OX4 + a[0], a[1], a[2]), new V3(OX4 + b[0], b[1], b[2]), t, m);
const solid = (x, z, hx, hz, h, m = 'metal') => { const b = addBox(OX4 + x, z, hx, hz, 0, h); b.m = m; return b };
const GM = {}, glowM = (c, i) => GM[c + '|' + i] || (GM[c + '|' + i] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
const glow = (x0, x1, y0, y1, z0, z1, c, i = 1) => box(x0, x1, y0, y1, z0, z1, glowM(c, i), 1, 1, { cast: false });
let cur = null; const zone = g => { cur = g; KIT.use(g) }, HAL = new Map();
function halo(x, y, z, s, c, i = 1) { if (!HAL.has(cur)) HAL.set(cur, []); const q = new THREE.Color(c).multiplyScalar(i); HAL.get(cur).push([OX4 + x, y, z, s, q.r, q.g, q.b]) }
const PM = {}; function pool(x, z, r, c, i = 0.3, y = 0.02) { const k = c + '|' + i, m = PM[k] || (PM[k] = new THREE.MeshBasicMaterial({ map: dot(), color: new THREE.Color(c).multiplyScalar(i), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), g = new THREE.PlaneGeometry(r * 2, r * 2); g.rotateX(-P2); g.translate(OX4 + x, y, z); const o = KIT.add(g, m, false); o.userData.dyn = true; o.renderOrder = 1; return o }
/* a prop stretched to stand exactly where its cover is: width, height, depth */
function fit(k, x, z, w, h, d, y = 0, ry = 0) { const id = M['p_' + k] ? 'p_' + k : M['l_' + k] ? 'l_' + k : k, o = KIT.norm(id, true); if (!o) return null; const s = o.userData.size, t = Math.abs(Math.sin(ry)) > 0.7; o.scale.set((t ? d : w) / s.x, h / s.y, (t ? w : d) / s.z); o.position.set(OX4 + x, y, z); o.rotation.y = ry; o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); cur.add(o); return o }

// ---------- parts laid many times: one draw call each ----------
const KP = {}, RUN = new Map(); const _e = new THREE.Euler(), _p = new V3(), _s = new V3(), _q = new THREE.Quaternion();
function parts(k) { const g = M['p_' + k]; if (!g) return; g.scene.updateMatrixWorld(true); const seen = n => { while (n && n !== g.scene) { if (n.name && n.parent && (n.parent === g.scene || n.parent.name === 'Scene' || !n.parent.name)) return n.name; n = n.parent } return '' }; g.scene.traverse(o => { if (o.isMesh) (KP[seen(o) || o.name] ||= []).push(o) }) }
/* t: [x, y, z, turn x, y, z, size x, y, z] */
function lay(n, t, cast = true) { if (!RUN.has(cur)) RUN.set(cur, new Map()); const m = RUN.get(cur), k = n + (cast ? '|1' : '|0'); if (!m.has(k)) m.set(k, { n, cast, l: [] }); const [x, y, z, a = 0, b = 0, c = 0, sx = 1, sy = sx, sz = sx] = t; m.get(k).l.push(new THREE.Matrix4().compose(_p.set(OX4 + x, y, z).clone(), _q.setFromEuler(_e.set(a, b, c, 'YXZ')).clone(), _s.set(sx, sy, sz).clone())) }
function lays() { const t = new THREE.Matrix4(); for (const [g, m] of RUN) for (const { n, cast, l } of m.values()) for (const o of KP[n] || []) { const I = new THREE.InstancedMesh(o.geometry, o.material, l.length); l.forEach((q, i) => I.setMatrixAt(i, t.multiplyMatrices(q, o.matrixWorld))); I.castShadow = cast; I.receiveShadow = true; I.computeBoundingSphere(); g.add(I) } RUN.clear() }
/* a run of real pipe with its flanges, from a to b (one of x, y, z changes). r: its radius */
const BIG = 'modular_industrial_pipes_01_pipe02', SHORT = 'modular_industrial_pipes_01_pipe01', TH = 'pipe_200cm_metal';
function run(a, b, r, cast = true, n = BIG) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), k = n === TH ? r / 0.05 : r / 0.1, own = n === BIG ? 1.955 : n === SHORT ? 0.86 : 2, c = Math.max(1, Math.round(L / (own * Math.min(k, 2.6)))), s = L / c / own, ax = Math.abs(d[1]) > L * 0.9 ? 'y' : Math.abs(d[0]) > L * 0.9 ? 'x' : 'z', off = n === TH ? 0 : 0.5;
  for (let i = 0; i < c; i++) { const u = (i + off) / c; lay(n, [a[0] + d[0] * u, a[1] + d[1] * u, a[2] + d[2] * u, ax === 'z' ? Math.sign(d[2]) * P2 : 0, 0, ax === 'x' ? -Math.sign(d[0]) * P2 : 0, k, s, k], cast) } }

// ---------- steel ----------
const steel = () => mt('girder', { r: 0.6, m: 0.5 }), dark = () => KIT.mat('steel', { c: 0x1c2024, r: 0.5, m: 0.5 }), yel = () => KIT.mat('ysteel');
/* a handrail along x or z: posts, a top bar and a knee bar */
function rail(x0, z0, x1, z1, y = 0) { const m = yel(), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6)), t = 0.025; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; box(x - t, x + t, y, y + 1.08, z - t, z + t, m, 1) } for (const h of [1.05, 0.55]) box(Math.min(x0, x1) - t, Math.max(x0, x1) + t, y + h - t, y + h + t, Math.min(z0, z1) - t, Math.max(z0, z1) + t, m, 1) }
function stairs(x, w, z0, z1, y0, y1) { const n = Math.round(Math.abs(y1 - y0) / 0.24), g = KIT.mat('grate', { r: 0.6, m: 0.4 }), s = steel(), ye = yel(); for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + (y1 > y0 ? 1 : 0)) / n, a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; box(x - w / 2, x + w / 2, y - 0.05, y, Math.min(a, b), Math.max(a, b) + 0.03, g, 1) }
  for (const d of [-1, 1]) { const X = x + d * (w / 2 + 0.05); beam([X, y0 - 0.02, z0], [X, y1 - 0.02, z1], 0.16, s); beam([X, y0 + 1.05, z0], [X, y1 + 1.05, z1], 0.05, ye); for (let i = 0; i <= 5; i++) { const k = i / 5, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k; box(X - 0.025, X + 0.025, y, y + 1.05, z - 0.025, z + 0.025, ye, 1) } } }
/* a steel deck on legs, with its edge beams */
function deck(x0, x1, z0, z1, y, legs = true) { const s = steel(); box(x0, x1, y - 0.06, y, z0, z1, mt('walk', { r: 0.5, m: 0.45 }), 1.6); for (const x of [x0 + 0.08, x1 - 0.08]) box(x - 0.08, x + 0.08, y - 0.36, y - 0.06, z0, z1, s, 1.6); for (const z of [z0 + 0.08, z1 - 0.08, (z0 + z1) / 2]) box(x0, x1, y - 0.32, y - 0.06, z - 0.08, z + 0.08, s, 1.6); if (legs) for (const x of [x0 + 0.12, x1 - 0.12]) for (const z of [z0 + 0.12, z1 - 0.12]) { box(x - 0.12, x + 0.12, 0, y - 0.36, z - 0.12, z + 0.12, s, 1.6); solid(x, z, 0.14, 0.14, y - 0.3) } }
/* a pipe rack: a frame every six metres and the runs that lie on it */
function rack(x0, x1, z0, z1, H, P) { const s = steel(); for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / Math.max(1, Math.round((z1 - z0) / 6))) { for (const x of [x0, x1]) { box(x - 0.13, x + 0.13, 0, H[H.length - 1] + 0.3, z - 0.13, z + 0.13, s, 1.6); solid(x, z, 0.15, 0.15, H[0]) } for (const h of H) box(x0, x1, h - 0.24, h, z - 0.1, z + 0.1, s, 1.6) } for (const [x, h, r] of P) run([x, h + r, z0 - 1], [x, h + r, z1 + 1], r, false) }
const vessel = (x, z, w, h, ry = 0) => { const o = fit('silo', x, z, w, h, w, 0, ry); if (o) solid(x, z, w * 0.36, w * 0.36, h); return o };
/* a storage tank: painted plates, a stair rail round the top */
function tank(x, z, r, h) { cyl(x, z, r, 0, h, KIT.mat('tank', { r: 0.6, m: 0.25, c: 0xb4bcb8 }), Math.PI * r / 2, h, 48); cyl(x, z, r + 0.08, h, h + 0.18, steel(), 2, 1, 48); cyl(x, z, r + 0.02, h + 0.18, h + 1.1, KIT.mat('roof', { c: 0x8c9490, r: 0.7 }), 3, 3, 48, { rt: 0.6 }); solid(x, z, r * 0.8, r * 0.8, h) }
function lamp(x, z, h, s = 1, c = AMBER) { cyl(x, z, 0.08, 0, h, steel(), 1, 2, 10, { rt: 0.06 }); box(Math.min(x, x + s * 0.9), Math.max(x, x + s * 0.9), h - 0.06, h, z - 0.04, z + 0.04, steel(), 1); bulb(x + s * 0.9, h - 0.12, z, c); pool(x + s * 0.9, z, 3.4, c, 0.24) }
const bulb = (x, y, z, c = AMBER, k = 1) => { box(x - 0.16, x + 0.16, y, y + 0.1, z - 0.12, z + 0.12, dark(), 1); glow(x - 0.13, x + 0.13, y - 0.02, y, z - 0.1, z + 0.1, c, 3); halo(x, y - 0.06, z, 2.6 * k, c, 0.6) };

let ROOT = null, SKYM = null, ENV = null, SEAM = null, SCRM = null; const Z = {}, PLANT = ['J', 'Y', 'C', 'F'], LAND = [], SHIPB = [], BOAT = [], VALVE = [], SCRN = [], VENT = [], BEAC = [];
export const PAD = { x: 0, z: -107, r: 10 }; export const GLASSW = { panes: [], spots: [], box: null, x: 4.4, z: -93.4, h: 3.1, slot: new V3(OX4 + 3.55, 1.45, -93.3) };

// ---------- the water, his boat and theirs ----------
function sea() { zone(Z.S); const g = new THREE.PlaneGeometry(700, 640); g.rotateX(-P2); g.translate(OX4, SEA, -60); KIT.metricUV(g, 7); const m = SEAM = new THREE.MeshStandardMaterial({ color: 0x1b2f31, roughness: 0.2, metalness: 0, normalMap: TX.water_n || null, normalScale: new THREE.Vector2(0.75, 0.75), envMapIntensity: 1.25 }), o = new THREE.Mesh(g, m); o.userData.dyn = true; o.receiveShadow = true; Z.S.add(o);
  /* his own boat: he stands in the gunner's ring at the bow, so all he sees of it is the foredeck, the ring and the rails */
  zone(Z.B); const w = KIT.norm('p_boat', true); if (w) { w.children[0].position.set(0, 0, 0); w.scale.setScalar(1.5); w.position.set(OX4, -1.755, 102.5); w.rotation.y = -P2; w.traverse(q => { if (q.isMesh) q.receiveShadow = q.castShadow = true }); dyn(w); Z.B.add(w) } }
/* the chase boats: they come up from behind and hold off his bows, stern on, two men in the well behind their cargo and a fuel drum on the transom */
function boats() { for (const s of [-1, 1]) { const G = new THREE.Group(), x = OX4 + s * 6.15, z = s < 0 ? 89.7 : 88.5, w = KIT.norm('p_boat', true); dyn(G); G.position.set(x, 0, z); Z.S.add(G); if (w) { w.children[0].position.set(0, 0, 0); w.scale.setScalar(1.5); w.position.set(0, -1.12, -5.5); w.rotation.y = -P2; w.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true }); G.add(w) }
    const back = KIT.use(G), a = cur; cur = G; for (const d of [-0.86, 0.86]) { KIT.crate(d, 0.86, 0.62, 0, 'crate2', false, d * 0.1); KIT.crate(d + 0.02, 0.86, 0.5, 0.62, 'crate2', false, -d * 0.1) } KIT.put('drum_red', 0, 1.0, 0.4, {}); KIT.use(back); cur = a; dyn(G); G.visible = false;
    const b = { s, g: G, x, z, st: 'off', t: 0, hp: 2, box: solid(s * 6.2, s < 0 ? 90.6 : 89.4, 1.3, 0.25, 1.1) }; b.box.on = false; SHIPB.push(b.box); b.it = shootable('lamp', G, new V3(x, 0.5, z + 1.0), new V3(0.34, 0.5, 0.34), 1, { slack: 0.2, fn() { hitBoat(b) } }); b.it.on = false; BOAT.push(b) } }
function hitBoat(b) { if (b.st !== 'on') return; sparks(b.x, 0.7, b.z + 1.3, 12, [1, 0.8, 0.4], 9); if (--b.hp > 0) return; explosion(b.x, b.z + 0.6, 1.3, { loud: false }); snd('carboom', { vol: 0.9, x: b.x, z: b.z }); snd('sub', { vol: 0.8 }); shake(0.35); hitStop(0.05); const n = blastCrooks(b.x, 0.9, b.z, 3.0); ST.hook.onBlast && ST.hook.onBlast({ kind: 'boat', x: b.x }, n); b.fire = true; leave(b) }
const leave = b => { if (b.st === 'off' || b.st === 'away') return; b.st = 'away'; b.t = 0; b.it.on = false; b.box.on = false; W.dirty = true };
function stepBoats(dt, v) { for (const b of BOAT) { if (b.st === 'off') continue; b.t += dt; const g = b.g, T = 1.4; let x = b.x, z = b.z, y = RM ? 0 : Math.sin(CLOCK.t * 1.7 + b.s) * 0.04, r = 0;
    if (b.st === 'in') { const k = clamp(b.t / T, 0, 1), e = (1 - k) ** 2; x += b.s * e * 7; z += e * 44; r = -b.s * e * 0.35; if (k === 1) { b.st = 'on'; b.t = 0; b.it.on = b.box.on = true; W.dirty = true } }
    else if (b.st === 'away') { const k = b.t; x += b.s * k * k * 3.4; z += k * k * (b.fire ? 5 : 2.2) - (b.fire ? 0 : k * 3); r = b.s * Math.min(1, k * 0.5) * -0.5; y -= b.fire ? k * k * 0.12 : 0; if (k > 4) { b.st = 'off'; g.visible = false; continue } if (b.fire && Math.random() < CLOCK.k) FX.smoke.add({ x: x + rnd(-0.5, 0.5), y: 1.2, z: z + 0.6, vx: rnd(-.4, .4), vy: rnd(1.4, 2.6), vz: rnd(0.5, 2), life: rnd(0.9, 1.7), s0: 1, s1: 3.4, c: [0.13, 0.13, 0.13], a0: 0.6, a1: 0, vr: rnd(-.4, .4) }) }
    g.position.set(x, y, z); g.rotation.set(RM ? 0 : Math.sin(CLOCK.t * 1.3 + b.s) * 0.012, r, 0);
    /* the wake off each stern */
    if (v > 2 && Math.random() < CLOCK.k * 0.9) FX.puff.add({ x: x + rnd(-1.6, 1.6), y: SEA + 0.1, z: z + 1.7, vx: rnd(-1.2, 1.2), vy: rnd(0.5, 1.7), vz: v * 0.5, life: rnd(0.4, 0.8), s0: 0.4, s1: 1.8, c: [0.78, 0.86, 0.86], a0: 0.4, a1: 0, drag: 1.2 }) } }

// ---------- the jetty ----------
const slot = (n, k) => COVER4.filter(c => c[5] === k)[n];
function goods(c) { const [x, z, w, d, h] = c, s = h / 2; KIT.crate(OX4 + x - w / 2 + h / 2, z, h, 0, 'crate', false); for (const i of [0, 1]) KIT.crate(OX4 + x + w / 2 - (w - h + 0.12) / 2, z + 0.05, w - h + 0.12, i * (w - h + 0.12), 'crate2', false, 0.05 - i * 0.12); solid(x, z, w / 2, Math.max(d, h) / 2, h, 'wood') }
function jetty() { zone(Z.J); const pl = KIT.mat('planks', { c: 0x8a8478, r: 0.75 }), co = KIT.mat('quay', { r: 0.6, c: 0x9aa4a2 }), wall = KIT.mat('quaywall'), s = steel();
  /* the wooden landing he ties up to, on its own piles */
  for (let i = 0; i < 8; i++) for (const d of [-1, 1]) lay(`modular_wooden_pier_section_0${2 + (i + (d > 0 ? 1 : 0)) % 2}`, [d * 1.25 - 0.95, -2.67, 94.2 - i * 3, 0, 0, 0, 1, 1, 1], false);
  floor(-2.4, 2.4, 72, 97.2, -0.012, pl, 2); box(-2.4, 2.4, -0.3, -0.02, 97, 97.2, pl, 2); for (const x of [-1.7, 1.7]) { const b = KIT.norm('tyre'); if (b) { b.rotation.x = P2; b.position.set(OX4 + x, -0.35, 97.3); cur.add(b) } }
  /* the concrete head of the jetty, where the crane works */
  box(-6, 6, -2.4, 0, 43.6, 72, co, 4); box(-6.02, 6.02, -2.6, -0.5, 43.6, 72.02, wall, 4, 2, { cast: false }); for (const d of [-1, 1]) { box(d * 6 - 0.12, d * 6 + 0.12, 0, 0.16, 44, 72, yel(), 2); for (const z of [70, 56.6, 49]) { cyl(d * 5.55, z, 0.2, 0, 0.48, KIT.mat('steel', { c: 0x33363a }), 1, 1, 14); cyl(d * 5.55, z, 0.28, 0.48, 0.58, yel(), 1, 1, 14) } }
  goods(slot(0, 'crate')); goods(slot(1, 'crate')); { const [x, z, w, d, h] = slot(0, 'drums'); box(x - w / 2, x + w / 2, 0.02, 0.14, z - d / 2, z + d / 2, KIT.mat('pallet'), 1); for (const u of [-0.63, 0, 0.63]) KIT.put(u ? 'drum_blue' : 'drum_red', OX4 + x + u, z + 0.1, u * 3, { y: 0.14 }); solid(x, z, w / 2, d / 2, h) }
  put('ibc', -5.0, 52.6, 0.1, { h: 1.15, box: true }); put('ibc', -5.0, 51.2, -0.05, { h: 1.15, box: true }); put('armscrate', 5.0, 67.2, P2 + 0.1, { len: 1.7, box: true }); put('armscrate', 5.0, 67.2, P2 - 0.06, { len: 1.7, y: 0.62 }); put('lifebuoy', -5.7, 66.4, P2, { y: 0.9 }); KIT.fuel('drum_red', OX4 + 5.1, 58.0, 0.4); KIT.fuel('drum_red', OX4 - 5.2, 59.0, 1); KIT.firstAid(OX4 + 5.2, 0.62 * 2 + 0.02, 67.0, -0.6);
  for (const [x, z, d] of [[-5.7, 69, 1], [5.7, 64.6, -1], [-5.7, 55, 1], [5.7, 47.4, -1]]) lamp(x, z, 5.6, d);
  /* containers and a gate at the shore end, so the men who run in from there come out from behind something */
  for (const [x, z, c, n] of [[4.75, 46.2, 'blue', 2], [-4.75, 46.2, 'grey', 1]]) { for (let k = 0; k < n; k++) KIT.place(KIT.atlasBox(6.06, 2.59, 2.44, CF), KIT.mat('cont_' + c, { r: 0.6, m: 0.2 }), OX4 + x, k * 2.6 + 1.295, z, 0); solid(x, z, 3.03, 1.22, n * 2.6) }
  /* the tower crane and what hangs from it */
  { const w = KIT.norm('p_crane', true); if (w) { w.children[0].position.set(0, 1.06 * 1, 0); w.scale.setScalar(0.9); w.position.set(OX4 + 15, -0.9, 40); w.rotation.y = Math.atan2(-(59 - 40), -2.2 - 15); w.traverse(q => { if (q.isMesh) q.castShadow = true }); cur.add(w) } }
  { const G = new THREE.Group(), a = cur, back = KIT.use(G); cur = G; const pm = KIT.mat('pallet'); for (const z of [-0.6, 0, 0.6]) KIT.mbox(-0.9, 0.9, 0, 0.1, z - 0.06, z + 0.06, pm, 1); for (let i = 0; i < 7; i++) KIT.mbox(-0.9 + i * 0.26, -0.68 + i * 0.26, 0.1, 0.135, -0.68, 0.68, pm, 1); KIT.crate(-0.42, 0, 0.8, 0.135, 'crate2', false, 0.05); KIT.crate(0.44, 0.05, 0.74, 0.135, 'crate', false, -0.08); KIT.crate(0, 0, 0.72, 0.93, 'crate3', false, 0.2);
    const st = dark(); for (const x of [-0.85, 0.85]) for (const z of [-0.62, 0.62]) KIT.beam(new V3(x, 0.1, z), new V3(0, 2.9, 0), 0.022, st); KIT.mbox(-0.12, 0.12, 2.8, 3.1, -0.1, 0.1, yel(), 1); KIT.mbox(-0.012, 0.012, 3.1, 24, -0.012, 0.012, st, 1, 1, { cast: false }); KIT.use(back); cur = a; G.position.set(OX4 - 2.2, 6.4, 59); dyn(G); cur.add(G);
    const it = shootable('load', G, new V3(OX4 - 2.2, 7.6, 59), new V3(0.95, 1.6, 0.75), 1, { floor: 0 }); it.c.y = 7.6; Z.load = G } }
const CF = { pz: [0, 0, 512, 256], nz: [0, 0, 512, 256], px: [0, 256, 256, 512], nx: [0, 256, 256, 512], py: [256, 256, 512, 512], ny: [256, 256, 512, 512] };

// ---------- the plant: pipe yard, gantries ----------
/* a red pressure valve on a riser: three hits and it lets go, a jet of steam that throws anyone near it off his feet */
function valve(i, x, z, d) { run([x, 0, z], [x, 1.02, z], 0.17, true, SHORT); run([x, 1.9, z], [x, 5.4, z], 0.17, true); const G = new THREE.Group(); for (const o of KP.pipe_valve_large_metal || []) { const m = o.material.clone(); m.color.set(0xff3020); m.emissive = new THREE.Color(0xff2008); m.emissiveIntensity = 0; const q = new THREE.Mesh(o.geometry, m); q.applyMatrix4(o.matrixWorld); q.castShadow = true; G.add(q) } G.scale.set(3.0, 1.8, 3.0); G.position.set(OX4 + x, 1.0, z); G.rotation.y = d; dyn(G); cur.add(G);
  const v = { g: G, x: OX4 + x, z, t: 0, st: 'cold', hp: 2, d }; v.it = shootable('lamp', G, new V3(v.x + Math.sin(d) * 0.3, 1.45, z + Math.cos(d) * 0.3), new V3(0.42, 0.5, 0.42), 1, { slack: 0.35, fn() { hitValve(v) } }); v.it.on = false; VALVE.push(v) }
function hitValve(v) { if (v.st !== 'hot') return; sparks(v.x, 1.5, v.z, 12, [1, 0.7, 0.4], 9); snd('hitmetal', { vol: 0.8, x: v.x, z: v.z }); if (--v.hp > 0) return; v.st = 'blow'; v.t = 0; v.it.on = false; snd('drumboom', { vol: 0.9, x: v.x, z: v.z }); snd('jet', { vol: 0.8, x: v.x, z: v.z }); shake(0.3); hitStop(0.05); shockwave(v.x, v.z, 5); const n = blastCrooks(v.x, 0.9, v.z, 3.9); ST.hook.onBlast && ST.hook.onBlast({ kind: 'steam' }, n) }
function stepValves(dt) { for (const v of VALVE) { v.t += dt; const e = v.st === 'hot' ? 0.6 + 0.5 * Math.sin(v.t * 9) : v.st === 'blow' ? Math.max(0, 1 - v.t) : 0; v.g.traverse(o => { if (o.isMesh) o.material.emissiveIntensity = e });
    if (v.st === 'hot') { FX.glow.add({ x: v.x, y: 1.5, z: v.z + 0.3, life: CLOCK.h, s0: 1.5 + e * 0.5, c: [1, 0.25, 0.1], a0: 0.35 + e * 0.2, a1: 0.35 }); if (Math.random() < CLOCK.k * 0.4) FX.puff.add({ x: v.x, y: 1.6, z: v.z, vx: rnd(-1, 1), vy: rnd(1, 2), vz: rnd(-1, 1), life: 0.6, s0: 0.15, s1: 0.8, c: [0.9, 0.92, 0.92], a0: 0.4, a1: 0, drag: 2 }) }
    if (v.st === 'blow' && v.t < 1.8) for (let i = 0; i < 3; i++) if (Math.random() < CLOCK.k) { const a = rnd(0, 6.28), u = rnd(4, 11) * (1 - v.t / 2.4); FX.puff.add({ x: v.x, y: rnd(1, 1.7), z: v.z, vx: Math.cos(a) * u, vy: rnd(0, 3), vz: Math.sin(a) * u, life: rnd(0.5, 1.2), s0: 0.5, s1: 3.2, c: [0.92, 0.95, 0.95], a0: 0.5, a1: 0, drag: 2.4 }) } } }
function ground() { zone(Z.Y); const co = KIT.mat('asphalt', { r: 0.7, c: 0x9aa4a4 }), wall = KIT.mat('quaywall'); floor(-58, 58, -38, 44, 0, co, 5); box(-58, 58, -2.6, -0.02, 43.7, 44, wall, 4, 2, { cast: false }); for (const d of [-1, 1]) { box(d * 58 - 0.2, d * 58 + 0.2, -2.6, 0.1, -38, 44, wall, 4, 2, { cast: false }); for (let x = 10; x < 56; x += 7) box(d * x - 0.06, d * x + 0.06, 0, 1.1, 43.2, 43.3, yel(), 1); box(Math.min(d * 7, d * 57), Math.max(d * 7, d * 57), 1.02, 1.1, 43.2, 43.3, yel(), 1) }
  /* the skyline of the plant: storage tanks, columns, all of it well clear of the ways he walks */
  for (const [x, z, r, h] of [[-36, 24, 8, 10], [-38, 4, 8, 10], [-37, -18, 7, 9], [38, 20, 8, 10], [36, -2, 7, 9], [39, -22, 8, 10]]) tank(x, z, r, h);
  for (const [x, z, w, h, a] of [[-22, 30, 3.4, 15, 0], [-23, 17, 4.2, 20, 2], [-21, 3, 3.2, 13, 4], [22, 30, 3.6, 17, 1], [21, 12, 4.4, 22, 3], [23, -6, 3.4, 14, 5], [1.4, 21.5, 3.0, 12.5, 2.4], [0.2, 13.4, 2.4, 9.5, 1]]) vessel(x, z, w, h, a);
  for (const [x, z, h] of [[-22, 30, 14.4], [21, 12, 21], [1.4, 21.5, 12]]) { halo(x + 1.6, h, z + 1.2, 3.2, RED, 0.9); glow(x + 1.55, x + 1.65, h - 0.05, h + 0.05, z + 1.15, z + 1.25, RED, 4) } for (const [x, y, z] of [[-20.4, 8, 18.6], [-20.2, 13, 18.4], [-19.6, 6, 4.4], [19.0, 7, 13.6], [19.0, 14, 13.8], [21.0, 6, -4.6], [-30, 9, 20], [31, 9, 16]]) halo(x, y, z, 3, AMBER, 0.75);
  for (const s of [-1, 1]) rack(s * 26.5, s * 30, -30, 38, [6.2, 8.0], [[s * 27.3, 6.2, 0.22], [s * 28.2, 6.2, 0.3], [s * 29.2, 6.2, 0.18], [s * 27.6, 8, 0.3], [s * 28.8, 8, 0.22]]) }
function yard() { zone(Z.Y); const pm = KIT.mat('steel', { c: 0x59646a, r: 0.5, m: 0.4 });
  /* the rack he walks under, and the steam that leaks out of it */
  rack(-15.7, -2.9, 8, 38, [5.0, 6.6], [[-14.8, 5, 0.24], [-13.9, 5, 0.17], [-12.6, 5, 0.32], [-5.9, 5, 0.32], [-4.7, 5, 0.2], [-3.8, 5, 0.24], [-14.2, 6.6, 0.32], [-10.6, 6.6, 0.2], [-8.6, 6.6, 0.28], [-6.6, 6.6, 0.2], [-4.2, 6.6, 0.32]]);
  /* two containers narrow the way in: the men wait behind them */
  for (const [x, z, c] of [[-13.8, 28.6, 'orange'], [-5.0, 28.4, 'grey']]) { KIT.place(KIT.atlasBox(6.06, 2.59, 2.44, CF), KIT.mat('cont_' + c, { r: 0.6, m: 0.2 }), OX4 + x, 1.295, z, P2); solid(x, z, 1.22, 3.03, 2.6) }
  for (const k of [0, 1]) { const [x, z, w, d, h] = slot(k, 'manifold'); box(x - w / 2, x + w / 2, 0, 0.12, z - d / 2, z + d / 2, dark(), 1); box(x - w / 2 + 0.05, x + w / 2 - 0.05, 0.12, h - 0.04, z - 0.12, z + 0.02, pm, 1.2); for (const y of [0.36, 0.82]) run([x - w / 2 + 0.05, y, z + 0.22], [x + w / 2 - 0.05, y, z + 0.22], 0.1, true, TH); for (const u of [-0.75, 0, 0.75]) { lay('pipe_valve_large_metal', [x + u, 0.34, z + 0.26, 0, 0, 0, 1.0, 1.0, 1.0]); run([x + u, 0.1, z - 0.26], [x + u, h, z - 0.26], 0.09, true, TH) } solid(x, z, w / 2, d / 2, h) }
  { const [x, z, w, d, h] = slot(0, 'pump'); box(x - w / 2, x + w / 2, 0, 0.14, z - d / 2, z + d / 2, KIT.mat('conc'), 2); fit('generator', x, z, w * 0.94, h - 0.14, d * 0.9, 0.14); solid(x, z, w / 2, d / 2, h) }
  valve(0, -4.7, 21.2, -0.7); valve(1, -14.1, 22.4, 0.7);
  for (const z of [34, 27, 19, 11]) { bulb(-9, 4.7, z); pool(-9, z, 3.4, AMBER, 0.2) } for (const [x, z] of [[-14.6, 17.4], [-3.6, 15.4], [-14.4, 11]]) VENT.push([x, 0.2, z]);
  KIT.fuel('drum_red', OX4 - 3.9, 17.6, 0.5); KIT.fuel('propane', OX4 - 13.9, 18.6, 0.3); KIT.firstAid(OX4 - 14.6, 0, 14.4, 0.6); put('ibc', -14.4, 9.6, 0.1, { h: 1.15, box: true });
  for (const z of [12.4, 16.6]) run([-15.2, 0.4, z], [-15.2, 5, z], 0.2) }
function gantry() { zone(Z.Y); const Y = Y4, ye = yel(); stairs(9, 2.4, 41.4, 34, 0, Y); deck(4, 14, 8.4, 34, Y); for (const x of [4.12, 13.88]) for (const z of [21, 28]) { box(x - 0.12, x + 0.12, 0, Y - 0.36, z - 0.12, z + 0.12, steel(), 1.6); solid(x, z, 0.14, 0.14, Y - 0.3) }
  /* handrails all round, open only where men come over the edge */
  rail(4.05, 34, 7.7, 34, Y); rail(10.3, 34, 13.95, 34, Y); for (const x of [4.05, 13.95]) { rail(x, 33.9, x, 24.6, Y); rail(x, 21.4, x, 8.5, Y) } rail(4.05, 8.45, 5.9, 8.45, Y); rail(8.5, 8.45, 13.95, 8.45, Y); stairs(7.2, 2.4, 8.4, 1.0, Y, 0);
  for (const [x, z, w, d, h] of GANTRY4) { fit('ubox2', x, z, w, h, d, Y); solid(x, z, w / 2, d / 2, Y + h) }
  /* the walk over his head: the ropes hang from it */
  deck(4, 14, 20.4, 23.4, Y + 6, false); for (const x of [4.12, 13.88]) for (const z of [20.5, 23.3]) box(x - 0.1, x + 0.1, Y, Y + 5.7, z - 0.1, z + 0.1, steel(), 1.6); rail(4, 23.35, 14, 23.35, Y + 6); rail(4, 20.45, 14, 20.45, Y + 6);
  for (const [x, z] of [[4.4, 31], [13.6, 27], [4.4, 17], [13.6, 12]]) { box(x - 0.04, x + 0.04, Y, Y + 3, z - 0.04, z + 0.04, steel(), 1); bulb(x, Y + 2.95, z) } for (const x of [6, 12]) bulb(x, Y + 5.55, 22, COOL);
  run([14.8, 0, 26], [14.8, 14, 26], 0.3); run([14.8, 0, 15], [14.8, 14, 15], 0.3); run([3.1, 0, 28], [3.1, 11, 28], 0.24); KIT.firstAid(OX4 + 13.5, Y, 16.4, -0.6); KIT.fuel('propane', OX4 + 5.0, 12.4, 0.4); { const f = ST.items[ST.items.length - 1]; f.o.position.y += Y; f.p0 = f.o.position.clone(); f.c.y += Y } VENT.push([12.8, Y, 10]);
  /* under the deck: tanks of paint and pallets, so the space below is not bare */ put('pcrate', 11, 18, 0.2, { h: 1.0, box: true }); put('ibc', 6.4, 24, 0.1, { h: 1.15, box: true }) }

// ---------- the control room ----------
const quad4 = (g, i) => { const uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 2) + uv.getX(k)) / 2, 1 - ((i >> 1) + 1 - uv.getY(k)) / 2); return g };
function screen(w, x, y, z, ry, i) { const g = quad4(new THREE.PlaneGeometry(w, w * 0.5625), i); const m = SCRM.clone(), o = new THREE.Mesh(g, m); o.position.set(OX4 + x, y, z); o.rotation.y = ry; o.userData.dyn = true; cur.add(o); const n = Math.sin(ry), c = Math.cos(ry); box(x - Math.abs(c) * (w / 2 + 0.05) - Math.abs(n) * 0.04 - n * 0.05, x + Math.abs(c) * (w / 2 + 0.05) + Math.abs(n) * 0.04 - n * 0.05, y - w * 0.29, y + w * 0.29, z - Math.abs(n) * (w / 2 + 0.05) - Math.abs(c) * 0.04 - c * 0.05, z + Math.abs(n) * (w / 2 + 0.05) + Math.abs(c) * 0.04 - c * 0.05, dark(), 1);
  const q = { o, m, on: true }; q.it = shootable('lamp', o, new V3(OX4 + x, y, z), new V3(Math.abs(c) * w / 2 + 0.06, w * 0.28, Math.abs(n) * w / 2 + 0.06), 1, { fn() { if (!q.on) return; q.on = false; q.it.on = false; m.color.setScalar(0.03); snd('hitglass', { vol: 0.8, x: OX4 + x, z }); snd('zap', { vol: 0.4, x: OX4 + x, z }); sparks(OX4 + x + n * 0.2, y, z + c * 0.2, 18, [0.7, 0.9, 1], 8); flash(OX4 + x + n, y, z + c, 4, 0.12, 0x9fd8ff, 6); ST.hook.onScreen && ST.hook.onScreen() } }); SCRN.push(q) }
function control() { zone(Z.C); const br = mt('brick'), pn = pt('panel', { r: 0.6, m: 0.2 }), fl = mt('floor', { r: 0.35, c: 0x9aa8ac }), s = steel(), H = 4.4, dk = dark();
  /* the brick shell from the facade kit, with its tall windows, front and back */
  for (const [x, z, a] of [[-1.7, -5, 0], [-4.85, -5, 0], [8, -5, 0], [4.85, -5, 0], [1.7, -31, 2], [4.85, -31, 2], [-8, -31, 2], [-4.85, -31, 2]]) for (const n of ['wall_window_tall_large_01', 'window_tall_large_01']) lay(n, [x, 0, z, 0, a * P2, 0, 1.05, H / 3, 1]);
  for (const z of [-5.2, -30.98]) { box(-1.72, 1.72, 2.7, H, z, z + 0.18, br, 2.4); box(-8.2, 8.2, H, H + 0.35, z - 0.08, z + 0.26, mt('platform', { r: 0.7 }), 3); for (const d of [-1, 1]) { box(d * 1.72 - 0.09, d * 1.72 + 0.09, 0, 2.8, z - 0.06, z + 0.24, s, 1.6); solid(d * 4.85, z + 0.1, 3.15, 0.14, H, 'stone') } box(-1.8, 1.8, 2.66, 2.8, z - 0.06, z + 0.24, s, 1.6); solid(0, z + 0.1, 1.7, 0.14, 0, 'stone').on = false }
  for (const d of [-1, 1]) { box(d * 8 - 0.14, d * 8 + 0.14, 0, H, -31, -5, br, 2.4); box(d * 7.84 - 0.03, d * 7.84 + 0.03, 0.9, H, -30.8, -5.2, pn, 2.2, 2.2, { cast: false }); box(d * 7.8 - 0.04, d * 7.8 + 0.04, 0, 0.9, -30.8, -5.2, dk, 2, 2, { cast: false }); solid(d * 8.1, -18, 0.24, 13, H, 'stone') }
  floor(-7.9, 7.9, -31, -5, 0.006, fl, 2.4); box(-8.2, 8.2, H, H + 0.3, -31.1, -4.9, KIT.mat('roof', { c: 0x7c8684, r: 0.8 }), 4); box(-7.9, 7.9, H - 0.06, H - 0.02, -30.9, -5.1, pt('ceiling', { r: 0.95 }), 2.4, 2.4, { cast: false });
  for (const z of [-9, -14.5, -20, -25.5]) for (const x of [-4.6, 0, 4.6]) { glow(x - 0.62, x + 0.62, H - 0.085, H - 0.065, z - 0.32, z + 0.32, COOL, 2.4); halo(x, H - 0.1, z, 2.2, COOL, 0.22) }
  /* the operators' desks, each with its two monitors turned to the man behind it */
  for (const k of [0, 1, 2]) { const [x, z, w, d, h] = slot(k, 'console'); fit('desk', x, z, w, 0.82, d, 0, Math.PI); for (const u of [-0.52, 0.52]) { box(x + u - 0.36, x + u + 0.36, 0.9, 1.3, z - 0.02, z + 0.03, dk, 1); box(x + u - 0.05, x + u + 0.05, 0.8, 0.95, z - 0.02, z + 0.02, dk, 1); const g = quad4(new THREE.PlaneGeometry(0.66, 0.36), (k * 2 + (u > 0 ? 1 : 0)) % 4); g.rotateY(Math.PI); g.translate(OX4 + x + u, 1.1, z - 0.026); KIT.add(g, SCRM, false).userData.dyn = true } solid(x, z, w / 2, d / 2, h) }
  /* the wall of screens either side of the way out: every one of them can be shot out */
  for (const [x, i] of [[-6.1, 0], [-3.5, 1], [3.5, 3], [6.1, 2]]) screen(2.4, x, 2.5, -30.6, 0, i); for (const [z, i] of [[-11, 3], [-15.4, 1]]) { screen(2.4, -7.7, 2.3, z, P2, i); screen(2.4, 7.7, 2.3, z, -P2, (i + 1) % 4) }
  for (const [x, z, r] of [[-7.3, -8.4, P2], [7.3, -26.6, -P2], [-7.3, -26.4, P2]]) put('ubox2', x, z, r, { h: 1.9, box: true }); KIT.firstAid(OX4 + 7.76, 1.35, -9.0, -P2); KIT.firstAid(OX4 - 7.76, 1.35, -28.4, P2);
  for (const [id, r] of [['ct_l', P2], ['ct_r', -P2]]) { const [x, z] = DOORS4[id]; KIT.door(id, OX4 + x - Math.sign(x) * 0.03, 0, z, r, 1.05, 2.15); bulb(x - Math.sign(x) * 0.14, 2.5, z, RED, 0.8) }
  for (const x of [-7.2, 7.2]) for (const z of [-6.4, -29.2]) { cyl(x, z, 0.09, H - 0.32, H - 0.08, glowM(RED, 2.2), 1, 1, 14, { cast: false }); BEAC.push([OX4 + x, H - 0.3, z]) }
  /* on its roof, seen from the gantries */ zone(Z.Y); for (const [x, z] of [[-4, -12], [3.4, -17], [-2.4, -25]]) { box(x - 1.1, x + 1.1, H + 0.42, H + 1.7, z - 0.8, z + 0.8, mt('corr', { c: 0x9aa6a8, r: 0.5, m: 0.3 }), 1.2); cyl(x, z, 0.55, H + 1.7, H + 1.8, dk, 1, 1, 24) } run([-7.4, H + 0.8, -30], [-7.4, H + 0.8, -6], 0.24, false); run([6.6, H + 0.8, -30], [6.6, H + 0.8, -6], 0.3, false) }

// ---------- the flare deck and the pad ----------
const FTIP = new V3(OX4 - 27, 30.6, -118);
function flareDeck() { zone(Z.F); const s = steel(), dk = dark(), wk = KIT.mat('deck', { r: 0.55, m: 0.3, c: 0x8e9a9a }), wall = KIT.mat('quaywall');
  box(-13, 13, -0.4, 0, -70, -37.8, wk, 2.4); box(-13, 13, -2.8, -0.4, -70, -37.8, s, 3, 2, { cast: false }); for (const d of [-1, 1]) { rail(d * 12.9, -38.2, d * 12.9, -69.8); for (const z of [-44, -58]) { cyl(d * 12, z, 0.5, -3, -0.4, wall, 3, 2, 18) } }
  for (const k of [0, 1]) { const [x, z, w, d, h] = slot(k, 'exchanger'); box(x - w / 2, x + w / 2, 0, 0.24, z - d / 2, z + d / 2, KIT.mat('conc'), 2); for (const u of [-0.7, 0.7]) box(x + u - 0.1, x + u + 0.1, 0.24, 0.5, z - 0.36, z + 0.36, s, 1); run([x - w / 2, 0.72, z], [x + w / 2, 0.72, z], 0.43, true, SHORT); solid(x, z, w / 2, d / 2, h); run([x + w * 0.3, 1.1, z - 0.2], [x + w * 0.3, 5.0, z - 0.2], 0.12, true, TH) }
  { const [x, z, w, d, h] = slot(0, 'generator'); fit('generator', x, z, w, h, d); solid(x, z, w / 2, d / 2, h) }
  /* the stair towers the men come out of */
  for (const [id, d, r] of [['fl_l', -1, P2], ['fl_r', 1, -P2]]) { const [x, z] = DOORS4[id], X = d * 10.3; box(Math.min(x, d * 12), Math.max(x, d * 12), 0, 3.2, z - 1.7, z + 1.7, mt('corr', { c: 0x8f9c9e, r: 0.5, m: 0.35 }), 1.2); box(X - 1.9, X + 1.9, 3.2, 3.36, z - 1.8, z + 1.8, s, 1.6); solid(X, z, 1.7, 1.7, 3.2); KIT.door(id, OX4 + x - d * 0.02, 0, z, r, 1.05, 2.15); bulb(x - d * 0.16, 2.5, z) }
  /* the pipe bridge over the deck: the ropes hang from it */
  deck(-12.6, 12.6, -54.6, -51.4, 7.2, true); rail(-12.6, -51.45, 12.6, -51.45, 7.2); rail(-12.6, -54.55, 12.6, -54.55, 7.2); for (const [z, r] of [[-52, 0.2], [-53, 0.28], [-54, 0.2]]) run([-12.6, 6.5 - r, z], [12.6, 6.5 - r, z], r, false); for (const x of [-8, 0, 8]) bulb(x, 6.0, -51.5, AMBER, 1.2);
  KIT.fuel('drum_red', OX4 + 7.6, -50.2, 0.3); KIT.fuel('drum_red', OX4 - 8.0, -49.4, 1.3); KIT.fuel('propane', OX4 + 2.6, -61.6, 0.2); KIT.firstAid(OX4 + 8.4, 0, -45.6, -0.4); for (const [x, z] of [[-10.6, -47], [10.8, -61]]) VENT.push([x, 0.1, z]);
  for (const d of [-1, 1]) { put('ibc', d * 11.4, -42.4, 0.1 * d, { h: 1.15, box: true }); rack(d * 14.6, d * 17.6, -68, -39, [4.4], [[d * 15.2, 4.4, 0.3], [d * 16.2, 4.4, 0.22], [d * 17.0, 4.4, 0.3]]); for (const [x, z] of [[d * 11.6, -48.6], [d * 11.6, -65]]) lamp(x, z, 5.2, -d) }
  /* the flare: a lattice mast standing in the sea, and the pipe that feeds it */
  { const x = FTIP.x - OX4, z = FTIP.z; for (const a of [0, 1, 2]) { const q = a * 2.094, c = Math.cos(q), n = Math.sin(q); beam([x + c * 3, -3, z + n * 3], [x + c * 0.5, 28, z + n * 0.5], 0.26, s); const q2 = q + 2.094, c2 = Math.cos(q2), n2 = Math.sin(q2); for (let i = 0; i < 8; i++) { const y0 = i * 3.5 - 2, y1 = y0 + 3.5, r0 = 3 - (y0 + 3) * 0.0806, r1 = 3 - (y1 + 3) * 0.0806; beam([x + c * r0, y0, z + n * r0], [x + c2 * r1, y1, z + n2 * r1], 0.11, s); beam([x + c * r1, y1, z + n * r1], [x + c2 * r1, y1, z + n2 * r1], 0.11, s) } } run([x, -2, z], [x, 30, z], 0.3, false); cyl(x, z, 0.5, 29.4, 30.6, dk, 1, 1, 18, { rt: 0.62 }); halo(x, 32, z, 40, FLAME, 0.6); halo(x, 32, z, 14, 0xffd08a, 0.9) } }
function pad() { zone(Z.F); const s = steel(), wk = KIT.mat('deck', { r: 0.55, m: 0.3, c: 0x8e9a9a }), wall = KIT.mat('quaywall'), co = KIT.mat('conc', { c: 0x8e9898, r: 0.65 }), dk = dark(), { x: px, z: pz, r } = PAD;
  box(-5.5, 5.5, -0.4, 0, -88, -70, wk, 2.4); box(-5.5, 5.5, -1.4, -0.4, -88, -70, s, 3, 2, { cast: false }); for (const d of [-1, 1]) rail(d * 5.4, -70.2, d * 5.4, -87.8); for (const z of [-74, -82]) for (const d of [-1, 1]) { cyl(d * 4.6, z, 0.45, -3, -0.4, wall, 3, 2, 18); lamp(d * 5.1, z, 4.6, -d) }
  box(-12, 12, -0.5, 0, -119, -88, co, 4); box(-12, 12, -2.8, -0.5, -119, -88, wall, 4, 2, { cast: false }); for (const d of [-1, 1]) { rail(d * 11.9, -88.1, d * 11.9, -96); rail(Math.min(d * 5.4, d * 11.9), -88.1, Math.max(d * 5.4, d * 11.9), -88.1) }
  { const g = new THREE.CircleGeometry(r, 64); g.rotateX(-P2); g.translate(OX4 + px, 0.012, pz); KIT.add(g, pt('helipad', { r: 0.7 }), false) } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = Math.cos(a) * (r + 0.3), z = pz + Math.sin(a) * (r + 0.3); if (z < -118.6 || Math.abs(x) > 11.8) continue; glow(x - 0.06, x + 0.06, 0.02, 0.12, z - 0.06, z + 0.06, 0x7dffb0, 3); halo(x, 0.12, z, 1.1, 0x7dffb0, 0.5) }
  for (const k of [0, 1]) { const [x, z, w, d, h] = slot(k, 'barrier'); fit('jersey', x, z, w, h, d * 0.72); solid(x, z, w / 2, d / 2, h, 'stone') }
  /* his office: an armored glass front in a steel frame. Behind it a carpet, his desk, and the case. The glass is his first defence */
  const { x: gx, z: gz, h: gh } = GLASSW; const G = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: 0x9fc4c0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.2, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide }); GLASSW.g = G; cur.add(G); const a = cur, back = KIT.use(G);
  for (let i = 0; i < 3; i++) { const x0 = -gx + 0.1 + i * (gx * 2 - 1.5) / 3, x1 = x0 + (gx * 2 - 1.5) / 3 - 0.12, o = box(x0, x1, 0.16, gh, gz - 0.04, gz + 0.04, gm, 2, 2, { cast: false }), c = new V3(OX4 + (x0 + x1) / 2, 1.7, gz + 0.05); o.renderOrder = 3; GLASSW.panes.push(o); GLASSW.spots.push(c); box(x1 + 0.01, x1 + 0.11, 0, gh, gz - 0.09, gz + 0.09, s, 1) }
  { const x0 = 3.0, x1 = gx; box(x0, x1, 0, 1.2, gz - 0.1, gz + 0.1, dk, 1.2); box(x0, x1, 1.7, gh, gz - 0.1, gz + 0.1, dk, 1.2) } box(-gx - 0.02, -gx + 0.1, 0, gh, gz - 0.09, gz + 0.09, s, 1); box(gx - 0.05, gx + 0.08, 0, gh + 0.12, gz - 0.09, gz + 0.09, s, 1); box(-gx, gx, gh, gh + 0.14, gz - 0.1, gz + 0.1, s, 1.6); box(-gx, gx, 0, 0.16, gz - 0.1, gz + 0.1, s, 1.6); KIT.use(back); cur = a; dyn(G);
  GLASSW.box = solid(0, gz, gx, 0.12, gh, 'glass'); box(-3.6, 2.2, 0.004, 0.02, -98.4, -94.0, KIT.mat('pallet', { c: 0x3a1614, r: 0.95 }), 2, 2, { cast: false });
  for (const d of [-1, 1]) { box(d * gx - 0.25 + d * 0.3, d * gx + 0.25 + d * 0.3, 0, gh + 0.3, gz - 0.25, gz + 0.25, co, 2); solid(d * (gx + 0.3), gz, 0.26, 0.26, gh); bulb(d * (gx + 0.3), gh - 0.3, gz + 0.36, COOL) } }

// ---------- the plant from the water, the closing beam ----------
const TUBE = 'varying vec3 n; varying vec3 v; varying vec2 u; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }';
let BEAM = null; function beacon() { zone(ROOT); const g = new THREE.CylinderGeometry(2.6, 0.35, 260, 40, 1, true); g.translate(0, 130, 0); BEAM = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: TUBE, fragmentShader: 'uniform float t,k; varying vec3 n; varying vec3 v; varying vec2 u; void main(){ float f=abs(dot(normalize(n),normalize(v))); float b=0.8+0.2*sin(u.y*160.0-t*22.0); gl_FragColor=vec4(vec3(0.42,1.0,0.72)*(0.25+f*f*1.3)*b*k,1.0); }' })); BEAM.userData.dyn = true; BEAM.renderOrder = 5; BEAM.visible = false; BEAM.frustumCulled = false; ROOT.add(BEAM) }

// ---------- the ride in ----------
const FAR = 230, NEAR = 86, STATE = { st: 'sail', t: 0, d: FAR, v: 15, on: false }; export const VOYAGE = STATE; let POSZ = null, FL = 0;
const boxes = on => { for (const b of LAND) if (b.on !== on && b.hold !== true) { b.on = on; W.dirty = true } STATE.on = on };
/* while the plant is still out at sea nothing on it can be hit */
let LITS = null; const targets = on => { LITS ||= ST.items.filter(it => { if (it.lv !== 'point' || VALVE.some(v => v.it === it)) return false; for (let o = it.o; o; o = o.parent) if (PLANT.some(k => Z[k] === o)) return true; return false }); for (const it of LITS) it.on = on };
function shift(d) { if (POSZ === d) return; POSZ = d; for (const k of PLANT) Z[k].position.z = -d }
export function resetPoint() { if (!ROOT) return; Object.assign(STATE, { st: 'sail', t: 0, d: FAR, v: 15, beam: 0 }); for (const b of BOAT) { Object.assign(b, { st: 'off', t: 0, hp: 2, fire: false }); b.g.visible = b.it.on = b.box.on = false } for (const v of VALVE) { Object.assign(v, { st: 'cold', t: 0, hp: 2 }); v.it.on = false } for (const q of SCRN) { q.on = q.it.on = true; q.m.color.setScalar(1.15) } BEAM.visible = false; glassUp(true); boxes(false); targets(false); shift(FAR); Z.B.visible = true; if (STATE.hum) { STATE.hum.stop(); STATE.hum = null } if (STATE.roar) { STATE.roar.stop(); STATE.roar = null } }
export function glassUp(on) { if (on) for (const p of GLASSW.panes) if (p.userData.m0) p.material = p.userData.m0; GLASSW.g.visible = on; GLASSW.box.hold = !on; if (GLASSW.box.on !== on) { GLASSW.box.on = on; W.dirty = true } }
export const showAllPoint = () => { for (const k in Z) Z[k].visible = true; for (const b of BOAT) b.g.visible = true; BEAM.visible = true };
/* events the waves call for */
export function pointEvent(k) { if (/^boat[lr]$/.test(k)) { const b = BOAT[k === 'boatl' ? 0 : 1]; if (b.st === 'on' || b.st === 'in') return; Object.assign(b, { st: 'in', t: 0, hp: 2, fire: false }); b.g.visible = true; b.g.position.set(b.x + b.s * 7, 0, b.z + 44); snd('ship', { vol: 0.5, x: b.x, z: b.z, gap: 1 }) }
  else if (/^valve/.test(k)) { const v = VALVE[+k[5]]; if (v.st === 'hot') return; Object.assign(v, { st: 'hot', t: 0, hp: 2 }); v.it.on = true; snd('dalert', { vol: 0.4, x: v.x, z: v.z }) }
  else if (k === 'crane') snd('dalert', { vol: 0.5, x: OX4 - 2.2, z: 59 }) }
/* the case is open: a shaft of light goes up through the storm */
export function openBeacon(x, y, z) { STATE.beam = 0.001; BEAM.visible = true; BEAM.position.set(x, y, z) }
/* every frame. z: how far along the rail he is. Returns true while the boat comes in */
export function stepPoint(dt, z) { const s = STATE; s.t += dt; SKYM.position.set(cam.position.x, -4, cam.position.z); let hold = false;
  if (s.st === 'sail') { s.d = Math.max(NEAR, s.d - dt * 3.2); s.v = 15; if (z < 99.3) { s.st = 'land'; s.t = 0; s.d0 = s.d; for (const b of BOAT) leave(b) } }
  /* six seconds in to the landing: fast at first, then the engine is cut and she drifts the last of it */
  if (s.st === 'land') { hold = true; const T = 6.2, k = clamp(s.t / T, 0, 1), d = s.d0 * (1 - k) ** 2.2; s.v = Math.max(0, (s.d - d) / Math.max(dt, 1e-3)); s.d = d; if (k === 1) { s.st = 'shore'; s.t = 0; s.v = 0; s.d = 0; boxes(true); targets(true); shake(0.16); snd('woodcrash', { vol: 0.35 }); snd('land', { vol: 0.6 }) } }
  shift(s.d); Z.B.visible = z > 60; stepBoats(dt, s.v); stepValves(dt);
  s.way = (s.way || 0) + s.v * dt; if (SEAM.normalMap) SEAM.normalMap.offset.set(CLOCK.t * 0.006, s.way / 7 + CLOCK.t * 0.004);
  if (!s.hum && s.st !== 'shore') s.hum = loopSnd('ship', 0); if (s.hum) { s.hum.vol(s.st === 'shore' ? Math.max(0, 0.3 - s.t * 0.2) : 0.12 + Math.min(1, s.v / 16) * 0.3); if (s.st === 'shore' && s.t > 2) { s.hum.stop(); s.hum = null } }
  /* spray over the bow */
  if (s.v > 4) for (const q of [-1, 1]) if (Math.random() < CLOCK.k * 0.8) FX.puff.add({ x: OX4 + q * rnd(1.4, 2.4), y: SEA + 0.15, z: rnd(97, 99.6), vx: q * rnd(1.5, 4), vy: rnd(1.2, 3.2), vz: s.v * 0.45, life: rnd(0.35, 0.7), s0: 0.25, s1: 1.4, c: [0.8, 0.88, 0.88], a0: 0.42, a1: 0, drag: 1 });
  /* the flare: it burns the whole time, and lights the deck beneath it */
  const near = cam.position.z < -30; if ((FL -= dt) <= 0) { FL = 0.05; const x = FTIP.x, y = FTIP.y, fz = FTIP.z - s.d, big = 1 + 0.25 * Math.sin(CLOCK.t * 2.3) + rnd(-0.15, 0.15); FX.fire.add({ x: x + rnd(-0.4, 0.4), y: y + 1.2, z: fz, vx: rnd(1.5, 3.4), vy: rnd(5, 8), vz: rnd(-0.6, 0.6), life: rnd(0.7, 1.15), s0: 2.8 * big, s1: 5.4 * big, c: [1, 0.62, 0.26], a0: 0.95, a1: 0, vr: rnd(-1.4, 1.4) }); if (near) FX.smoke.add({ x: x + 3, y: y + 8, z: fz, vx: rnd(2, 4), vy: rnd(2, 4), vz: 0, life: rnd(2, 3.4), s0: 3, s1: 9, c: [0.1, 0.1, 0.1], a0: 0.32, a1: 0, vr: rnd(-.3, .3) }) }
  if (near && !s.roar) s.roar = loopSnd('ambfire', 0); if (s.roar) s.roar.vol(near ? clamp((-30 - cam.position.z) / 30, 0, 1) * 0.35 * (s.beam ? Math.max(0, 1 - s.beam / 5) : 1) : 0);
  /* steam from the drains, and the alarm lamps in the control room */
  for (const [x, y, vz] of VENT) if (s.st === 'shore' && Math.abs(vz - z) < 26 && Math.random() < CLOCK.k * 0.3) FX.puff.add({ x: OX4 + x + rnd(-.2, .2), y, z: vz, vx: rnd(-.3, .5), vy: rnd(0.8, 1.6), vz: rnd(-.3, .3), life: rnd(1.4, 2.4), s0: 0.4, s1: 2.4, c: [0.8, 0.85, 0.85], a0: 0.2, a1: 0, drag: 0.6 });
  if (z < 2 && z > -34) { const k = RM ? 0.5 : 0.5 + 0.5 * Math.sin(CLOCK.t * 5); for (const [x, y, bz] of BEAC) FX.glow.add({ x, y, z: bz, life: CLOCK.h, s0: 1.6 + k * 1.2, c: [1, 0.18, 0.1], a0: 0.15 + k * 0.5, a1: 0.15 }) }
  if (s.beam) { s.beam += dt; BEAM.material.uniforms.t.value = CLOCK.t; BEAM.material.uniforms.k.value = clamp(s.beam / 0.8, 0, 1) * (0.85 + 0.15 * Math.sin(CLOCK.t * 11)); if (Math.random() < CLOCK.k * 0.5) FX.glow.add({ x: BEAM.position.x + rnd(-1, 1), y: rnd(0, 4), z: BEAM.position.z + rnd(-1, 1), vy: rnd(6, 14), life: 0.7, s0: 0.2, s1: 0.05, c: [0.4, 1, 0.7], a0: 0.9, a1: 0 }) }
  return hold }
/* the boat is the only narrow place he dives in */
export const roomAt4 = p => p.z > 96 ? [OX4 - 1.8, OX4 + 1.8] : null;

// ---------- light and sky ----------
const HAZE = new THREE.Color(0x4d5a5c), SKY4 = 1.35;
const skyMat = k => new THREE.MeshBasicMaterial({ map: TX.p_sky, color: new THREE.Color().setScalar(k), side: THREE.BackSide, fog: false, depthWrite: false });
function envMap() { const E = new THREE.Scene(), B = o => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide }, o)), d = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 16, 0, Math.PI * 2, 0, P2), skyMat(2.0)); d.rotation.y = P2; E.add(d); E.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 12, 0, Math.PI * 2, P2, P2), B({ color: 0x141b1c, side: THREE.BackSide })));
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, o = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), B({ color: new THREE.Color(1, 0.66, 0.3).multiplyScalar(3) })); o.position.set(Math.cos(a) * 26, 3 + (i * 5 % 9), Math.sin(a) * 26); o.lookAt(0, 2, 0); E.add(o) } { const o = new THREE.Mesh(new THREE.CircleGeometry(4, 30), B({ color: new THREE.Color(1, 0.5, 0.18).multiplyScalar(7) })); o.position.set(-12, 14, -34); o.lookAt(0, 0, 0); E.add(o) }
  const P = new THREE.PMREMGenerator(R), t = P.fromScene(E, 0.01, 0.1, 100).texture; P.dispose(); return t }

const SETS = ['pipes', 'bigpipes', 'pier', 'facade'], PROPS = ['boat', 'vtol', 'crane', 'silo', 'buoy', 'desk', 'flood'];
export async function buildPoint() { if (ROOT) return ROOT; await buildHarbor(); const L = new THREE.TextureLoader(), t1 = (n, f, srgb) => L.loadAsync(f + '.webp').then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TX['p_' + n] = t }, () => null), T = 'assets/tower/tex/';
  await Promise.all([loadLineArt(), t1('sky', 'assets/point/tex/sky', true), t1('screens', 'assets/point/tex/screens', true), t1('helipad', T + 'helipad', true), t1('panel', T + 'panel', true), t1('ceiling', T + 'ceiling', true), ...(TOUCH ? [] : [t1('panel_n', T + 'panel_n'), t1('panel_r', T + 'panel_r')]), ...SETS.concat(PROPS).map(k => opt('assets/point/props/' + k + '.glb', true).then(g => { M['p_' + k] = g }))]);
  if (TX.p_sky) TX.p_sky.wrapT = THREE.ClampToEdgeWrapping; SETS.forEach(parts); SCRM = new THREE.MeshBasicMaterial({ map: TX.p_screens, color: new THREE.Color(1.15, 1.15, 1.15) }); ST.lv = 'point'; let prev = null;
  const { out, st } = levelBuild(() => { ROOT = new THREE.Group(); ROOT.name = 'level-point'; prev = KIT.use(ROOT); W.lampHeads = []; W.fires = []; W.climb = []; for (const k of ['S', 'B', ...PLANT]) { Z[k] = new THREE.Group(); Z[k].name = k; ROOT.add(Z[k]) }
    sea(); boats(); jetty(); ground(); yard(); gantry(); control(); flareDeck(); pad(); LAND.push(...W.boxes.filter(b => !SHIPB.includes(b) && b.h > 0)); lays(); for (const [g, l] of HAL) g.add(haloPoints(l)); HAL.clear(); beacon();
    { const d = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 16, 0, Math.PI * 2, 0, P2), skyMat(SKY4)), b = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 8, 0, Math.PI * 2, P2, P2), new THREE.MeshBasicMaterial({ color: HAZE, side: THREE.BackSide, fog: false, depthWrite: false })), g = new THREE.Group(); d.rotation.y = P2; d.renderOrder = b.renderOrder = -5; g.add(d, b); dyn(g); SKYM = g; ROOT.add(g) }
    return ROOT });
  KIT.use(prev); ST.lv = 'harbor'; for (const k of PLANT) bake(Z[k], 40);
  out.visible = false; S.add(out); if (!TOUCH) ENV = envMap(); resetPoint();
  regLevel('point', out, st, { hemi: TOUCH ? 1.2 : 1.0, moon: TOUCH ? 1.2 : 1.5, fog: HAZE.getHex(), lamp: { I: 0, R: 1, col: [1, 1, 1] }, day: true, env: ENV, envK: 1.0, sunCol: 0xd4e0de, sun: [-14, 26, 16], sky: 0x9fb0b0, ground: 0x4c5048, near: 34, far: 250,
    rooms: [[34, 98, 4.6, 0xffc684, 10], [4, 34, 4.0, 0xffbd74, 16], [-32, 4, 3.6, 0xdcecff, 22], [-72, -32, 5.0, 0xff9a4c, 26], [-124, -72, 5.0, 0xffa860, 20]] });
  return out }
