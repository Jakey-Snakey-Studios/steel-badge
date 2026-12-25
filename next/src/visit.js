// Steel Badge, The Visitors: the world and its set pieces. One street plan along -z: Blackout Avenue, Abduction Square, then the station on the left or
// the roofs on the right, the quay, and the mothership. The ship is not above the quay: he stands still in the beam while the city sinks away, and in the
// white of the beam the city is put away and the ship is put in its place (the same trick as the lifts and the train).
// Real assets: Midnight Line's street pictures, the harbor's props and cars, the Modular SciFi MegaKit (CC0) for the ship, four saucers (CC BY). See CREDITS.md
import { THREE, S, R, cam, opt, TOUCH, clamp, rnd, shake, CLOCK, hitStop } from './core.js';
import { W, addBox, levelBuild, regLevel, bake } from './world.js';
import { KIT, buildHarbor } from './harbor.js';
import { ST, shootable } from './stage.js';
import { CR, blastCrooks, loadGreys } from './crooks.js';
import { FX, sparks, shockwave, airBlast, explosion, beam, flash } from './fx.js';
import { snd, loopSnd } from './audio.js';
import { loadLineArt, haloPoints, dot } from './line.js';
import { COVER5, ROOF5, SHIP5, Y5 } from './ep5.js';

export const OX5 = 1600; const V3 = THREE.Vector3, { TX, M, dyn } = KIT;
const GREEN = 0x3dff8c, VIOLET = 0xa45cff, WHITE = 0xe8f4ff, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- helpers in the stage's own coordinates ----------
const mt = (n, o) => KIT.mat('l_' + n, o);
const box = (x0, x1, y0, y1, z0, z1, m, su = 2, sv = su, o) => KIT.mbox(OX5 + x0, OX5 + x1, y0, y1, z0, z1, m, su, sv, o);
const floor = (x0, x1, z0, z1, y, m, s) => KIT.ground(OX5 + x0, OX5 + x1, z0, z1, y, m, s);
const cyl = (x, z, r, y0, y1, m, su, sv, seg, o) => KIT.cyl(OX5 + x, z, r, y0, y1, m, su, sv, seg, o);
const put = (k, x, z, ry, o) => KIT.put(M['l_' + k] ? 'l_' + k : k, OX5 + x, z, ry, o);
const solid = (x, z, hx, hz, h, m = 'metal') => { const b = addBox(OX5 + x, z, hx, hz, 0, h); b.m = m; return b };
const GM = {}, glowM = (c, i) => GM[c + '|' + i] || (GM[c + '|' + i] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) }));
const glow = (x0, x1, y0, y1, z0, z1, c, i = 1) => box(x0, x1, y0, y1, z0, z1, glowM(c, i), 1, 1, { cast: false });
let cur = null; const zone = g => { cur = g; KIT.use(g) }, HAL = new Map();
function halo(x, y, z, s, c, i = 1) { if (!HAL.has(cur)) HAL.set(cur, []); const q = new THREE.Color(c).multiplyScalar(i); HAL.get(cur).push([OX5 + x, y, z, s, q.r, q.g, q.b]) }
const PM = {}; function pool(x, z, r, c, i = 0.3, y = 0.02) { const k = c + '|' + i, m = PM[k] || (PM[k] = new THREE.MeshBasicMaterial({ map: dot(), color: new THREE.Color(c).multiplyScalar(i), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), g = new THREE.PlaneGeometry(r * 2, r * 2); g.rotateX(-Math.PI / 2); g.translate(OX5 + x, y, z); const o = KIT.add(g, m, false); o.userData.dyn = true; o.renderOrder = 1; return o }
/* metres one tile of each front covers (as in line.js). LIT: the far city, in five districts that come back on one after another at the end */
const NT = { n_a: 76, n_b: 51, n_c: 100, n_d: 100, n_e: 38 }, NEAR = ['n_e', 'n_b', 'n_a', 'n_e', 'n_b'], NIGHT = ['n_a', 'n_b', 'n_c', 'n_d', 'n_e'], LIT = [], DK = {};
const dark = n => DK[n] || (DK[n] = mt(n, { r: 0.42, m: 0.1, c: 0xb8c4d8 }));
const lit = i => { if (LIT[i]) return LIT[i]; const n = NIGHT[i % 5], m = mt(n, { r: 0.7 }).clone(); m.emissive = new THREE.Color(1, 1, 1); m.emissiveMap = TX['l_' + n + '_e']; m.emissiveIntensity = 0; m.userData.n = n; return LIT[i] = m };
const CF = { pz: [0, 0, 512, 256], nz: [0, 0, 512, 256], px: [0, 256, 256, 512], nx: [0, 256, 256, 512], py: [256, 256, 512, 512], ny: [256, 256, 512, 512] };
const container = (x, y, z, ry, c) => { KIT.place(KIT.atlasBox(6.06, 2.59, 2.44, CF), KIT.mat('cont_' + c, { r: 0.6, m: 0.2 }), OX5 + x, y + 1.295, z, ry) };
const SIGN = { line: [0, 0, 512, 60], tickets: [0, 66, 250, 116], plat: [256, 66, 512, 116], out: [0, 178, 160, 218], bm: [40, 350, 472, 394], volt: [0, 224, 250, 280] }; let SGN = null;
function sign(k, w, x, y, z, ry = 0) { const r = SIGN[k], g = new THREE.PlaneGeometry(w, w * (r[3] - r[1]) / (r[2] - r[0])), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / 512, 1 - (r[3] - uv.getY(i) * (r[3] - r[1])) / 512); g.rotateY(ry); g.translate(OX5 + x, y, z); return KIT.add(g, SGN, false) }

// ---------- light beams: a soft tube, brighter at its edge, with slow bands running up it ----------
const TUBE = `varying vec3 n; varying vec3 v; varying vec2 u; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }`;
function tube(r0, r1, h, c, k = 1) { const g = new THREE.CylinderGeometry(r0, r1, h, 40, 1, true); g.translate(0, h / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: k }, c: { value: new THREE.Color(c) } }, vertexShader: TUBE,
    fragmentShader: 'uniform float t,k; uniform vec3 c; varying vec3 n; varying vec3 v; varying vec2 u; void main(){ float f=abs(dot(normalize(n),normalize(v))); float b=0.75+0.25*sin(u.y*34.0-t*5.0); float e=smoothstep(0.0,0.35,f)*(0.35+0.65*f); gl_FragColor=vec4(c*e*b*k*(0.35+0.65*u.y)*0.55,1.0); }' });
  const o = new THREE.Mesh(g, m); o.userData.dyn = true; o.renderOrder = 4; o.castShadow = false; return o }

let ROOT = null, SKYM = null, ENV = null, MOTHER = null, SHAFT = null; const Z = {}, SHIPB = [], CITYB = [], LAMPS = [];
export const visitLamps = () => LAMPS;

// ---------- the city ----------
const FRONT = (x0, x1, top, z0, z1, n) => { box(x0, x1, 0, top, z0, z1, dark(n), NT[n], NT[n], { cast: false }); box(x0 - 0.18, x1 + 0.18, top, top + 0.4, z0 - 0.1, z1 + 0.1, mt('girder', { r: 0.6, m: 0.5 }), 2, 2, { cast: false }) };
function streetLamp(x, z) { const gi = mt('girder', { r: 0.6, m: 0.5 }), s = -Math.sign(x), dk = KIT.mat('steel', { c: 0x15171b, r: 0.6, m: 0.4 }); cyl(x, z, 0.09, 0, 6.4, gi, 1, 2, 10, { rt: 0.06 }); box(Math.min(x, x + s * 1.5), Math.max(x, x + s * 1.5), 6.3, 6.4, z - 0.05, z + 0.05, gi, 1); box(x + s * 1.5 - 0.32, x + s * 1.5 + 0.32, 6.2, 6.34, z - 0.14, z + 0.14, dk, 1) }
/* a shop front: a brick pier each side, a rolled-down shutter or a black window, a dead sign over it */
function shop(d, z, i) { const x = d * 8.2, br = mt('brick'), gi = mt('girder', { r: 0.6, m: 0.5 }), dk = KIT.mat('steel', { c: 0x0d1016, r: 0.18, m: 0.3 }), a = Math.min(x, x - d * 0.34), b = Math.max(x, x - d * 0.34), f = x - d * 0.12, f0 = Math.min(x, f), f1 = Math.max(x, f);
  box(a, b, 0.14, 3.9, z - 0.45, z + 0.45, br, 2.4); box(a, b, 3.2, 3.9, z + 0.45, z + 3.95, br, 2.4); box(Math.min(x, x - d * 0.5), Math.max(x, x - d * 0.5), 3.9, 4.06, z - 0.45, z + 3.95, gi, 1.6);
  if (i % 3 === 1) box(f0, f1, 0.14, 3.2, z + 0.45, z + 3.95, mt('corr', { c: [0x6f7f94, 0x7d6a5c, 0x5f7a70][i % 3], r: 0.5, m: 0.3 }), 1.2); else { box(f0, f1, 0.14, 0.75, z + 0.45, z + 3.95, br, 2.4); box(f0, f1, 0.75, 3.2, z + 0.45, z + 3.95, dk, 1); for (const q of [0.45, 1.6, 2.75, 3.9]) box(Math.min(f, f - d * 0.06), Math.max(f, f - d * 0.06), 0.75, 3.2, z + q - 0.04, z + q + 0.04, gi, 1) }
  if (i % 2) { const s = box(Math.min(x - d * 0.36, x - d * 0.42), Math.max(x - d * 0.36, x - d * 0.42), 3.28, 3.82, z + 0.8, z + 3.6, KIT.mat('steel', { c: 0x2a3444, r: 0.4, m: 0.4 }), 1) } if (i % 4 === 2) box(Math.min(x, x - d * 1.3), Math.max(x, x - d * 1.3), 3.0, 3.08, z + 0.5, z + 3.9, mt('corr', { c: 0x4d6a78, r: 0.5, m: 0.3 }), 1.2) }
const CARH = { van: 2.2, suv: 1.55, police: 1.35 };
function wreck(k, x, z, ry, len, h = CARH[k]) { const b = addBox(OX5 + x, z, 0.96, len / 2 - 0.05, ry, h); b.m = 'car'; return KIT.car(k, OX5 + x, z, ry, len) }
function city() { zone(Z.S); let s = 91; const q = () => (s = s * 16807 % 2147483647) / 2147483647, as = KIT.mat('asphalt', { r: 0.8, c: 0x9aa4b4 }), pv = mt('platform', { r: 0.5, c: 0xa8b0bc }), kerb = mt('platform', { c: 0x8c9098, r: 0.6 });
  floor(-5.4, 5.4, 34, 92, 0, as, 5); floor(-18, 18, 4, 34, 0, as, 5); floor(-3.5, 3.5, -40, 4, 0, as, 5);
  for (const d of [-1, 1]) { const a = Math.min(d * 5.4, d * 8.2), b = Math.max(d * 5.4, d * 8.2); box(a, b, 0, 0.14, 34, 92, pv, 3, 3, { cast: false }); box(d * 5.4 - 0.12, d * 5.4 + 0.12, 0, 0.16, 34, 92, kerb, 2, 2, { cast: false }); }
  for (let z = 88; z > 36; z -= 5) box(-0.07, 0.07, 0.004, 0.012, z - 2.2, z, KIT.mat('conc', { c: 0xb8bcc0 }), 2, 2, { cast: false });
  /* the avenue's fronts, close both sides, then the square's, further back */
  for (const d of [-1, 1]) { for (let z = 34, i = 0; z < 90; i++) { const w = 9 + q() * 7, top = 11 + q() * 15; FRONT(d < 0 ? -20 : 8.2, d < 0 ? -8.2 : 20, top, z, z + w - 0.12, NEAR[(i * 2 + (d > 0 ? 1 : 0)) % 5]); z += w }
    for (let z = 36, i = 0; z < 90; z += 4.4, i++) shop(d, z, i + (d > 0 ? 2 : 0));
    for (let z = 4.2, i = 0; z < 33; i++) { const w = Math.min(34 - z, 9 + q() * 5), top = 12 + q() * 14; FRONT(d < 0 ? -30 : 18, d < 0 ? -18 : 30, top, z, z + w - 0.12, NEAR[(i * 2 + (d > 0 ? 3 : 0)) % 5]); z += w }
    solid(d * 14.1, 62.5, 5.9, 28.5, 12, 'stone'); solid(d * 24, 19, 6, 15, 12, 'stone'); for (const z of [80, 64, 46]) streetLamp(d * 5.9, z); streetLamp(d * 13, 30); streetLamp(d * 13, 8);
    /* taller blocks behind both ways across */ FRONT(d < 0 ? -34 : 15.4, d < 0 ? -15.4 : 34, 16 + q() * 6, -37, 4, NEAR[d > 0 ? 1 : 2]) }
  FRONT(-20, 20, 18, 90, 96, 'n_b');
  /* cars left where the power died, one with its hazard lights still going */
  for (const [x, z, w, d, , k] of COVER5) if (k === 'car') wreck(w > d ? 'suv' : x < 0 ? 'police' : 'suv', x, z, w > d ? Math.PI / 2 + 0.08 : x < 0 ? 0.06 : -0.05, 4.5, 1.35);
  wreck('van', -6.4, 71.5, 0.3, 5.6); wreck('suv', 6.2, 43.2, 2.9, 4.4); wreck('police', 12.2, 27.5, 1.9, 4.8); wreck('suv', -12.4, 27, 0.8, 4.4);
  for (const [x, z, , , , k] of COVER5) if (k === 'jersey') { put('jersey', x, z, 0, { len: 2.6 }); solid(x, z, 1.3, 0.35, 1.05, 'stone') }
  /* the way between the two routes is shut: two wrecks nose to nose */
  wreck('van', -1.4, 1.6, 1.3, 5.6); wreck('police', 1.9, 0.2, 1.9, 4.8); for (const x of [-2.2, 0.4, 2.8]) put('jersey', x, 3.6, 0.1 * x, { len: 2.4 }); solid(0, 1.6, 3.5, 2, 2.2, 'metal');
  KIT.firstAid(OX5 + 8.08, 1.4, 52.4, -Math.PI / 2); KIT.fuel('propane', OX5 + 5.0, 49.0, 0.4); KIT.fuel('drum_red', OX5 - 5.9, 17.4); KIT.fuel('drum_red', OX5 + 7.6, 19.4);
  put('ubox', -7.6, 55.4, Math.PI / 2, { h: 1.5 }); put('bin', 6.4, 60.4, 0.2, { h: 0.95 }); put('bench', -7.4, 64, Math.PI / 2, { len: 1.8 }) }

function subway() { const tile = mt('tile', { r: 0.35 }), fl = mt('floor', { r: 0.4 }), gi = mt('girder', { r: 0.6, m: 0.55 }), co = mt('corr', { r: 0.5, m: 0.4 }), br = mt('brick'), dk = KIT.mat('steel', { c: 0x1c1f24, r: 0.5, m: 0.5 });
  zone(Z.S); /* the station's own front, and its back onto the quay */
  for (const z of [4, -36.3]) { box(-15.4, -11.4, 0, 13, z - 0.3, z, br, 2.4); box(-6.6, -3.5, 0, 13, z - 0.3, z, br, 2.4); box(-11.4, -6.6, 3.3, 13, z - 0.3, z, br, 2.4) } box(-3.8, -3.5, 0, 13, -36.3, 4, br, 2.4); box(-15.4, -3.5, 13, 13.4, -36.4, 4.1, gi, 2, 2, { cast: false });
  /* offices over the station: the same dark windows as the street, on the front and down the side he passes */
  { const m = lit(4), n = NT.n_e; box(-15.44, -3.44, 4.5, 13, 4, 4.07, m, n, n); box(-3.5, -3.43, 4.5, 13, -36.3, 4.07, m, n, n); box(-15.5, -3.38, 4.32, 4.52, -36.3, 4.16, KIT.mat('conc', { c: 0x8a929e, r: 0.7 }), 2, 2) }
  box(-11.8, -6.2, 3.3, 3.5, 4, 5.4, co, 2); sign('line', 4.2, -9, 3.95, 4.03); glow(-11.3, -6.7, 3.24, 3.3, 4.3, 4.38, GREEN, 0.7); halo(-9, 3.2, 4.6, 5, GREEN, 0.3); pool(-9, 6.4, 3.6, GREEN, 0.2);
  solid(-13.4, 3.85, 2, 0.2, 13, 'stone'); solid(-5.05, 3.85, 1.5, 0.2, 13, 'stone'); solid(-3.65, -16, 0.2, 20, 13, 'stone'); solid(-15, -16, 0.4, 20, 13, 'stone');
  zone(Z.B); floor(-14.7, -3.8, -36.3, 4, 0.004, fl, 2.4); box(-14.8, -14.55, 0, 3.9, -36, 3.7, tile, 2, 2, { col: 0 }); box(-3.95, -3.8, 0, 3.9, -36, 3.7, tile, 2); box(-14.7, -3.8, 3.86, 3.96, -36, 3.7, co, 2.4, 2.4, { cast: false });
  for (const z of [-3, -8.5, -14, -19.5, -25, -30.5]) { box(-14.7, -3.8, 3.5, 3.86, z - 0.1, z + 0.1, gi, 1.6); for (const x of [-13.6, -4.7]) { box(x - 0.16, x + 0.16, 0, 3.5, z - 0.16, z + 0.16, gi, 1); solid(x, z, 0.18, 0.18, 3.5) } }
  /* emergency lamps: every other one dead, and their light coming up the far stairs */
  for (let i = 0; i < 6; i++) { const z = 1 - i * 6, x = i % 2 ? -6.4 : -11.6; box(x - 0.1, x + 0.1, 3.4, 3.48, z - 1.1, z + 1.1, dk, 1, 1, { cast: false }); if (i % 3 !== 1) { glow(x - 0.06, x + 0.06, 3.38, 3.4, z - 1, z + 1, 0xffd9a0, 2.6); halo(x, 3.36, z, 2.4, 0xffd9a0, 0.45); pool(x, z, 2.6, 0xffd9a0, 0.22) } }
  for (const z of [-12, -24, -33]) { glow(-3.97, -3.95, 2.5, 2.62, z - 0.3, z + 0.3, 0xff2a18, 3); halo(-4.05, 2.56, z, 1.4, 0xff2a18, 0.6) } pool(-9, -33, 5, GREEN, 0.4); pool(-6.4, -21, 3.4, GREEN, 0.28); halo(-9, 2.2, -36, 7, GREEN, 0.5);
  sign('plat', 2.4, -9, 3.05, -13.88); sign('tickets', 2.0, -14.53, 2.6, -6, Math.PI / 2); sign('out', 1.2, -3.97, 2.7, -17, -Math.PI / 2); put('bench', -13.9, -4.5, Math.PI / 2, { len: 1.8 }); put('bench', -4.4, -26.5, -Math.PI / 2, { len: 1.8 }); put('bin', -4.5, -6.4, 0, { h: 0.95 }); KIT.firstAid(OX5 - 4.02, 1.4, -5.2, -Math.PI / 2); KIT.fuel('drum_red', OX5 - 12.8, -15.4);
  /* two transformer cabinets by the left wall: the syndicate's men come out from behind them */
  for (const x of [-13.9, -12.85]) { const u = put('ubox2', x, -18.6, 0, { h: 2.15 }); if (u) u.scale.set(1.12, 2.15 / 1.12, 1.9) } solid(-13.3, -18.6, 1.1, 0.42, 2.15);
  for (const [x, z, w, d, h] of COVER5.slice(6, 9)) crates(x, z, w, d, h) }
function crates(x, z, w, d, h, y = 0) { const s = Math.min(h / 2, w - h + 0.1); /* one big crate the full height, two small ones stacked beside it */ KIT.crate(OX5 + x - w / 2 + h / 2, z, h, y, 'crate', false); for (const i of [0, 1]) KIT.crate(OX5 + x + w / 2 - s / 2 + i * 0.02, z + 0.04, s, y + i * s, 'crate2', false, 0.06 - i * 0.14); solid(x, z, w / 2, d / 2, y + h, 'wood') }

function roofs() { zone(Z.S); const br = mt('brick'), ro = KIT.mat('conc', { c: 0x8a929e, r: 0.7 }), gi = mt('girder', { r: 0.6, m: 0.5 }), co = mt('corr', { c: 0xb0bac4, r: 0.5, m: 0.3 }), dk = KIT.mat('steel', { c: 0x1a1c20, r: 0.5, m: 0.5 }), Y = Y5;
  box(3.5, 15.2, 0, Y - 0.02, -36, 0.9, br, 2.4); floor(3.5, 15.2, -36, 0.9, Y, ro, 3); solid(9.35, -17.55, 5.85, 18.4, Y - 0.05, 'stone');
  for (const x of [3.62, 15.08]) box(x - 0.14, x + 0.14, Y, Y + 0.55, -36, 0.9, br, 2.4); for (const [a, b] of [[3.5, 7.7], [10.3, 15.2]]) { box(a, b, Y, Y + 0.55, 0.7, 0.95, br, 2.4); } box(8.4, 15.2, Y, Y + 0.55, -36.1, -35.8, br, 2.4);
  /* steel stairs up from the square and down to the quay */
  for (let i = 0; i < 17; i++) { const y = (i + 1) * Y / 17, z = 8.4 - i * 0.44; box(7.9, 10.1, y - 0.05, y, z - 0.44, z, co, 1, 1); } for (const x of [7.85, 10.15]) { KIT.beam(new V3(OX5 + x, 0.1, 8.5), new V3(OX5 + x, Y, 0.95), 0.12, gi); KIT.beam(new V3(OX5 + x, 1.1, 8.5), new V3(OX5 + x, Y + 1, 0.95), 0.05, gi); for (let i = 0; i < 6; i++) { const k = i / 5; box(x - 0.025, x + 0.025, k * Y, k * Y + 1.05, 8.45 - k * 7.4, 8.5 - k * 7.4, gi, 1) } }
  for (let i = 0; i < 14; i++) { const y = Y - i * Y / 14; box(5.0, 8.2, y - 0.06, y, -36 - (i + 1) * 0.4, -36 - i * 0.4, co, 1, 1) }
  /* what stands on a roof: air units, vents, a water tank, a dead billboard */
  for (const [x, z, w, d, h] of ROOF5) { box(x - w / 2, x + w / 2, Y + 0.12, Y + h, z - d / 2, z + d / 2, co, 1.2); box(x - w / 2 - 0.04, x + w / 2 + 0.04, Y + h, Y + h + 0.05, z - d / 2 - 0.04, z + d / 2 + 0.04, gi, 1); for (const a of [-0.36, 0.36]) box(x + a * w - 0.06, x + a * w + 0.06, Y, Y + 0.12, z - d / 2, z + d / 2, dk, 1); cyl(x, z, 0.4, Y + h + 0.05, Y + h + 0.12, dk, 1, 1, 24); solid(x, z, w / 2, d / 2, Y + h) }
  for (const [x, z] of [[4.8, -23], [13.6, -27]]) { cyl(x, z, 0.28, Y, Y + 1.0, gi, 1, 1, 16); cyl(x, z, 0.42, Y + 1.0, Y + 1.25, gi, 1, 1, 16) } for (const a of [-1, 1]) for (const b of [-1, 1]) box(12.6 + a * 0.9 - 0.07, 12.6 + a * 0.9 + 0.07, Y, Y + 2.2, -32 + b * 0.9 - 0.07, -32 + b * 0.9 + 0.07, gi, 1); cyl(12.6, -32, 1.35, Y + 2.2, Y + 4.8, KIT.mat('planks', { c: 0x6a5a4c }), 2, 2, 24); cyl(12.6, -32, 1.5, Y + 4.8, Y + 5.6, gi, 1, 1, 24, { rt: 0.1 });
  KIT.firstAid(OX5 + 14.9, Y + 0.9, -6.5, -Math.PI / 2); sign('volt', 0.6, 11.2, Y + 0.6, -10.18) }

function quay() { zone(Z.Q); const qm = KIT.mat('quay', { r: 0.7, c: 0xa8b2c0 }), wall = KIT.mat('quaywall'), ys = KIT.mat('ysteel'), gi = mt('girder', { r: 0.6, m: 0.5 });
  floor(-44, 44, -82, -36.3, 0, qm, 4); box(-44, 44, -2.4, -0.02, -82.6, -82, wall, 4, 1.4, { cast: false }); box(-44, 44, -0.02, 0.16, -82.3, -81.9, ys, 2);
  const C = ['red', 'blue', 'green', 'grey', 'orange', 'yellow']; let i = 0; for (const d of [-1, 1]) for (const [x, z, n] of [[11.4, -46, 2], [11.8, -49.2, 3], [18.4, -46.4, 3], [18.8, -52, 2], [14.4, -72.4, 1], [21.2, -71, 2]]) for (let k = 0; k < n; k++) container(d * x + (k % 2) * 0.1, k * 2.6, z, 0, C[i++ * 5 % 6]);
  for (const d of [-1, 1]) { solid(d * 13.6, -47.5, 5.4, 3, 5.2); solid(d * 14.4, -72.4, 3.1, 1.3, 2.6); for (const z of [-56, -68]) { cyl(d * 10.4, z, 0.13, 0, 8.4, gi, 1, 2, 10, { rt: 0.08 }); box(d * 10.4 - 0.7, d * 10.4 + 0.7, 8.3, 8.6, z - 0.12, z + 0.12, gi, 1) } for (let x = 4; x < 42; x += 6) { cyl(d * x, -81, 0.2, 0, 0.5, KIT.mat('steel', { c: 0x3a3a3a }), 1, 1, 12); cyl(d * x, -81, 0.28, 0.5, 0.6, ys, 1, 1, 12) } }
  for (const [x, z, w, d, h] of COVER5.slice(9)) crates(x, z, w, d, h); KIT.fuel('drum_red', OX5 + 5.4, -63); KIT.fuel('drum_red', OX5 - 5.6, -64.6); KIT.fuel('propane', OX5 + 1.9, -65.6, 0.4); KIT.firstAid(OX5 - 6.4, 0, -55.4, 0.5); wreck('van', 7.6, -53.4, 2.5, 5.6);
  /* where the beam stands: a ring burnt into the quay */
  pool(0, -72, 7, GREEN, 0.55); { const g = new THREE.RingGeometry(3.0, 3.2, 72); g.rotateX(-Math.PI / 2); g.translate(OX5, 0.03, -72); const o = KIT.add(g, glowM(GREEN, 1.6), false); o.userData.dyn = true }
  { const g = new THREE.PlaneGeometry(700, 420); g.rotateX(-Math.PI / 2); g.translate(OX5, -1.4, -292); KIT.metricUV(g, 9); const m = new THREE.MeshStandardMaterial({ color: 0x0a1a24, roughness: 0.16, metalness: 0, normalMap: TX.water_n || null, normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.3 }), o = new THREE.Mesh(g, m); o.userData.dyn = true; o.onBeforeRender = () => { if (m.normalMap) m.normalMap.offset.set(CLOCK.t * 0.004, CLOCK.t * 0.007) }; Z.Q.add(o) } }

/* the skyline across the water and behind him */
function skyline() { zone(Z.F); let s = 41; const q = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const x = -190 + i * 15 + q() * 7, m = lit(i % 5), n = NT[m.userData.n] * 0.8, top = 14 + q() * 58 * (1 - Math.abs(i - 13) / 22); box(x - 6.5, x + 6.5, -2, top, -206 - q() * 26, -194, m, n, n, { cast: false }) }
  for (let i = 0; i < 12; i++) { const m = lit((i + 2) % 5), n = NT[m.userData.n] * 0.8; for (const d of [-1, 1]) { const x = d * (62 + q() * 26), z = -70 + i * 15; box(x - 8, x + 8, -2, 20 + q() * 44, z, z + 12, m, n, n, { cast: false }) } } }

// ---------- the ship, from the MegaKit ----------
const KP = {}; const PAL = { MI_Trim_03: 0x9a92c0, MI_Trim_02: 0x565a74, MI_Trim_01: 0x4a4e62, MI_Trim_03_Dark: 0x34304a, MI_Trim_03_Cables_Blue: 0x3a7a68 };
function kitPieces() { const g = M.v_kit; if (!g) return; const seen = new Map(); g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!seen.has(m)) { let n = m; if (/Light/.test(m.name)) n = glowM(GREEN, 2.6); else if (/Decal/.test(m.name)) n = glowM(VIOLET, 1.8); else if (/Glass/.test(m.name)) n = glowM(GREEN, 0.5); else if (/Padded/.test(m.name)) { n = m.clone(); n.map = null; n.color.set(0x4a2f86); n.roughness = 0.5; n.metalness = 0.1; n.emissive && n.emissive.set(0) } else { n = m.clone(); n.color.set(PAL[m.name] || 0x808898); n.metalness = Math.min(0.5, m.metalness); n.envMapIntensity = 1.5 } seen.set(m, n) } if (o.geometry.attributes.color) o.geometry.deleteAttribute('color'); o.material = seen.get(m); o.material.vertexColors = false; o.castShadow = o.receiveShadow = true });
  for (const c of g.scene.children.length === 1 && !/_/.test(g.scene.children[0].name) ? g.scene.children[0].children : g.scene.children) KP[c.name] = c }
function pc(n, x, y, z, ry = 0, s = 1) { const p = KP[n]; if (!p) return null; const o = new THREE.Group(), c = p.clone(true); o.add(c); o.position.set(OX5 + x, y, z); o.rotation.y = ry; o.scale.setScalar(s); cur.add(o); return o }
export const CORE = { x: 0, z: -121, r: 15 };
function ship() { zone(Z.X); const n0 = W.boxes.length, dk = KIT.mat('steel', { c: 0x14121e, r: 0.45, m: 0.5 }), P = Math.PI, hw = 4.2;
  /* the hall he comes up into: 32 m, walls both sides with doors, low mist, a lit gutter each side */
  for (let z = -68; z > -105; z -= 4) { for (const x of [-4, 0, 4]) pc(x ? 'Platform_Metal' : 'Platform_CenterPlate', x, 0, z); const k = (-z / 4) % 3 | 0; for (const d of [-1, 1]) { const ry = d < 0 ? 0 : P, x = d * (hw - 1.6); pc(k === 1 ? 'WallAstra_Straight_Window' : k ? 'WallAstra_Straight_Divided' : 'WallAstra_Straight', d * (hw - (k === 1 ? 2 : 1.6)), 0, z, ry); pc('TopAstra_Straight', d * (hw - 2), 0, z, ry); pc('BottomMetal_Straight', d * (hw - 2), 0.004, z, ry); pc('Column_Astra', d * (hw - 0.1), 0, z - 2, d < 0 ? P / 2 : -P / 2);
      glow(d * 3.62 - 0.03, d * 3.62 + 0.03, 0.02, 0.05, z - 1.8, z + 1.8, k === 1 ? VIOLET : GREEN, 2.4); if (k === 1) { pool(d * 2.6, z, 2.2, GREEN, 0.3); halo(d * 4.0, 1.7, z, 3.4, GREEN, 0.35) } } }
  box(-3.2, 3.2, 4.9, 5.2, -106, -66, dk, 2, 2, { cast: false }); glow(-0.05, 0.05, 4.86, 4.9, -104, -67, WHITE, 2.2); for (let z = -70; z > -104; z -= 6) halo(0, 4.8, z, 2.6, WHITE, 0.35);
  box(-6, 6, 0, 5.2, -66.2, -66, dk, 2, 2); pc('Door_Frame_Square', 0, 0, -104.6, 0, 1); for (const d of [-1, 1]) { SHIPB.push(solid(d * 4.7, -86, 0.45, 20, 5)); } SHIPB.push(solid(0, -66, 6, 0.3, 5));
  for (const [x, z, w, d, h] of SHIP5) { const a = pc('Prop_Crate3', x, 0.5, z, 0.05 * x); a && a.scale.set(w, 1, d); pc('Prop_Vent_Wide', x, 1.0, z); glow(x - 0.42, x + 0.42, 0.46, 0.52, z + d / 2, z + d / 2 + 0.012, x ? GREEN : VIOLET, 3); SHIPB.push(solid(x, z, w / 2, d / 2, h)) }
  for (const [x, z, r] of [[-3.3, -78, 0], [3.3, -94, 0], [3.3, -79, 1]]) pc(r ? 'Prop_Computer' : 'Prop_Barrel_Large', x, 0, z, r ? -P / 2 : 0);
  /* the core: a round room, a ring of columns, the plinth, and the three lamps that feed his shields */
  const { r, z: cz } = CORE, N = Math.round(2 * P * r / 4); { const g = new THREE.CircleGeometry(r + 2, 72); g.rotateX(-P / 2); g.translate(OX5, -0.01, cz); KIT.metricUV(g, 3); KIT.add(g, KIT.mat('steel', { c: 0x4a4866, r: 0.4, m: 0.5 }), false) }
  for (let gx = -16; gx <= 16; gx += 4) for (let gz = -16; gz <= 16; gz += 4) if (Math.hypot(gx, gz) < r + 1.5 && cz + gz < -104.5) pc((gx + gz) % 8 ? 'Platform_Metal' : 'Platform_X', gx, 0, cz + gz);
  for (let i = 0; i < N; i++) { const a = i / N * 2 * P + P / 2, ox = -Math.cos(a), oz = Math.sin(a); if (oz > 0.965) continue; const w = i % 3 === 1 ? 'WallAstra_Straight_Window' : 'WallAstra_Straight', e = i % 3 === 1 ? 2 : 1.6; pc(w, ox * (r - e), 0, cz + oz * (r - e), a); pc('TopAstra_Straight', ox * (r - 2), 0, cz + oz * (r - 2), a); const b = a + P / N; pc('Column_Astra', -Math.cos(b) * (r - 0.15), 0, cz + Math.sin(b) * (r - 0.15), b + P / 2); if (i % 3 === 1) halo(ox * (r - 0.4), 1.7, cz + oz * (r - 0.4), 3.6, i % 2 ? GREEN : VIOLET, 0.4) }
  { const g = new THREE.SphereGeometry(r + 1, 48, 12, 0, P * 2, 0, P / 2); g.scale(1, 0.62, 1); g.translate(OX5, 4.6, cz); const o = KIT.add(g, new THREE.MeshStandardMaterial({ color: 0x2a2440, roughness: 0.5, metalness: 0.4, side: THREE.BackSide }), false); o.receiveShadow = true }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * P * 2, pts = []; for (let k = 0; k <= 14; k++) { const e = k / 14 * 1.36; pts.push(new V3(OX5 + Math.cos(a) * Math.cos(e) * (r + 0.7), 4.7 + Math.sin(e) * (r + 0.7) * 0.62, cz + Math.sin(a) * Math.cos(e) * (r + 0.7))) } const cv = new THREE.CatmullRomCurve3(pts); KIT.add(new THREE.TubeGeometry(cv, 28, 0.16, 8), dk, false); const p2 = pts.map(p => new V3(OX5 + (p.x - OX5) * 0.98, p.y - 0.14, cz + (p.z - cz) * 0.98)); KIT.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p2), 28, 0.035, 6), glowM(i % 2 ? VIOLET : GREEN, 1.6), false) }
  for (const [ra, y, c] of [[3.1, 14.0, WHITE], [8.2, 12.6, VIOLET]]) { const g = new THREE.TorusGeometry(ra, 0.09, 10, 72); g.rotateX(P / 2); g.translate(OX5, y, cz); KIT.add(g, glowM(c, 2.2), false) } halo(0, 13.6, cz, 11, VIOLET, 0.5);
  for (const [ra, c, i] of [[6.4, GREEN, 1.8], [10.6, VIOLET, 1.5], [3.4, WHITE, 1.4]]) { const g = new THREE.RingGeometry(ra, ra + 0.08, 96); g.rotateX(-P / 2); g.translate(OX5, 0.02, cz); const o = KIT.add(g, glowM(c, i), false); o.userData.dyn = true } pc('Platform_Round1', 0, 0.02, cz, 0, 1.05); pool(0, cz, 9, VIOLET, 0.4, 0.2);
  for (const [i, x, z, c] of [[0, -7.0, cz + 2.6, GREEN], [1, 7.0, cz + 2.6, VIOLET], [2, 0, cz - 7.5, WHITE]]) { const h = i === 2 ? 5.6 : 2.6; pc('Column_Pipes', x, 0, z, 0, h / 5); const G = new THREE.Group(), b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.4) })), cage = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.07, 12, 48), dk); cage.rotation.x = P / 2; G.add(b, cage); for (const q of [0, P / 2]) { const c2 = cage.clone(); c2.rotation.set(0, q + 0.4, 0); G.add(c2) } G.position.set(OX5 + x, h + 0.75, z); dyn(G); Z.X.add(G); LAMPS.push({ g: G, b, c: new THREE.Color(c), p: G.position }) }
  for (const d of [-1, 1]) { SHIPB.push(solid(d * 10.5, cz + 13.2, 6.2, 0.5, 6)) } SHIPB.push(solid(0, cz - r, 14, 0.5, 6)); for (const d of [-1, 1]) SHIPB.push(solid(d * r, cz, 0.5, 14, 6));
  for (const b of W.boxes.slice(n0)) if (!SHIPB.includes(b)) SHIPB.push(b) }

// ---------- the saucers ----------
const SC = []; function saucer(k, size) { const w = KIT.norm('v_ufo_' + k, true); if (!w) return new THREE.Group(); const s = w.userData.size, g = new THREE.Group(), f = size / Math.max(s.x, s.z); w.scale.setScalar(f); w.position.y = -s.y * f * 0.5; g.add(w); w.traverse(o => { if (o.isMesh) { o.castShadow = false; const m = o.material = o.material.clone(); m.envMapIntensity = 1.8; m.roughness = Math.max(0.25, Math.min(m.roughness, 0.5)); if (m.emissive && m.emissiveMap) { m.emissive.set(GREEN); m.emissiveIntensity = 3 } } });
  const u = new THREE.Mesh(new THREE.SphereGeometry(size * 0.13, 24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(GREEN).multiplyScalar(2.6) })); u.scale.y = 0.4; u.position.y = -s.y * f * 0.46; g.add(u); g.userData.eye = u; const N = 14, L = new THREE.Group(); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = new THREE.Mesh(new THREE.SphereGeometry(size * 0.018, 8, 6), glowM(i % 2 ? VIOLET : GREEN, 3)); b.position.set(Math.cos(a) * size * 0.44, -s.y * f * 0.12, Math.sin(a) * size * 0.44); L.add(b) } g.add(L); g.userData.ring = L; dyn(g); g.visible = false; return g }
/* the two that lift cars: { g, beam, car, x, z, st: off|in|lift|drop|away } */
const LIFT = [], CHASE = [];
function saucers() { zone(Z.S); for (const [i, x, z, k] of [[0, -5.6, 14.6, 'suv'], [1, 5.8, 13.2, 'police']]) { const g = saucer('scout', 7.5), b = tube(0.9, 2.5, 9.4, GREEN), car = KIT.norm(k, true), cg = new THREE.Group(); if (car) { car.scale.setScalar(4.5 / Math.max(car.userData.size.x, car.userData.size.z)); cg.add(car) } cg.position.set(OX5 + x, 0, z); cg.rotation.y = i ? 2.2 : 0.7; dyn(cg); b.position.set(OX5 + x, 0, z); b.visible = false; Z.S.add(g, b, cg);
    const l = { g, b, car: cg, x: OX5 + x, z, ry: cg.rotation.y, st: 'off', t: 0, y: 0, vy: 0, hp: 3 }; l.it = shootable('lamp', g, new V3(l.x, 9.6, z), new V3(1.2, 0.9, 1.2), 1, { slack: 60, fn() { hitLift(l) } }); boxOf(l, false); /* made here, while the level's own list of boxes is open */ LIFT.push(l) }
  for (let i = 0; i < 3; i++) { const g = saucer(i === 1 ? 'raider' : 'scout', i === 1 ? 7 : 6); Z.S.add(g); const c = { g, i, st: 'off', t: 0, hp: 4, v: new V3() }; c.it = shootable('lamp', g, new V3(), new V3(2.6, 1.1, 2.6), 1, { slack: 90, fn() { hitChase(c) } }); CHASE.push(c) }
  const p = saucer('scout', 9), pb = tube(0.5, 3.4, 13, WHITE, 0.7); p.add(pb); pb.position.y = -13.4; Z.S.add(p); SC.push({ g: p, t: 99 });
  zone(Z.K); MOTHER = saucer('carrier', 96); MOTHER.position.set(OX5, 47, -72); MOTHER.visible = true; Z.K.add(MOTHER); belly(MOTHER); SHAFT = tube(2.6, 3.4, 47 + EYEY + 1, GREEN, 0.9); SHAFT.position.set(OX5, 0, -72); Z.K.add(SHAFT) }
function belly(m) { m.updateMatrixWorld(true); const rc = new THREE.Raycaster(), up = new V3(0, 1, 0), at = new V3(), hull = []; m.children[0].traverse(o => { if (o.isMesh) { o.material.color.multiplyScalar(1.6); o.material.side = THREE.DoubleSide; hull.push(o) } }); const pos = m.position, y = (x, z) => { rc.set(at.set(pos.x + x, pos.y - 60, pos.z + z), up); const h = rc.intersectObjects(hull, false)[0]; return h ? h.point.y - pos.y : null };
  for (const [ra, n, w, c, i] of [[9, 16, 1.5, WHITE, 1.6], [17, 28, 1.7, GREEN, 1.8], [27, 40, 1.9, VIOLET, 1.6], [37, 60, 1.4, GREEN, 1.8], [44, 80, 0.8, WHITE, 1.6]]) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, 0.25, w * 0.42), glowM(c, i), n), M4 = new THREE.Matrix4(); let k = 0; for (let q = 0; q < n; q++) { if (q % 8 === 7) continue; const a = q / n * 6.2832, x = Math.cos(a) * ra, z = Math.sin(a) * ra, h = y(x, z); if (h === null) continue; M4.makeRotationY(-a + Math.PI / 2); M4.setPosition(x, h - 0.08, z); im.setMatrixAt(k++, M4) } im.count = k; im.frustumCulled = false; im.userData.dyn = true; m.userData.ring.add(im) }
  const e = y(0.1, 0.1); if (e !== null) { m.userData.eye.position.y = e; EYEY = e } }
let EYEY = -12;
/* a car lying in the square again is something to stand behind, and to walk round */
function boxOf(l, on) { l.box ||= Object.assign(addBox(l.x, l.z, 0.96, 2.2, l.ry, 1.5), { m: 'car' }); if (l.box.on !== on) { l.box.on = on; W.dirty = true } }
function hitLift(l) { if (l.st !== 'lift') return; sparks(l.x, l.it.c.y - 0.5, l.z, 12, [0.4, 1, 0.6], 8); snd('gooey', { vol: 0.5, x: l.x, z: l.z, gap: 0.05 }); if (--l.hp > 0) return; l.st = 'drop'; l.t = 0; l.vy = 0; l.b.visible = false; hitStop(0.04); snd('hitcar', { vol: 0.8, x: l.x, z: l.z }); flash(l.x, 8, l.z, 7, 0.2, GREEN, 16); ST.hook.onSaucer && ST.hook.onSaucer('car') }
function hitChase(c) { if (c.st !== 'fly') return; const p = c.g.position; sparks(p.x, p.y, p.z, 12, [0.5, 1, 0.7], 9); if (--c.hp > 0) return; c.st = 'fall'; c.t = 0; c.v.set(c.v.x * 0.6, 1.5, c.v.z * 0.6); airBlast({ x: p.x, y: p.y, z: p.z, life: 0.7, s0: 5, s1: 7, r: 0, f0: 0, f1: 25, a0: 1, a1: 0, fade: 0.4 }); snd('carboom', { vol: 0.8, x: p.x, z: p.z }); shake(0.25); hitStop(0.05); ST.hook.onSaucer && ST.hook.onSaucer('down') }
function stepSaucers(dt) { const spin = g => { if (g.userData.ring) g.userData.ring.rotation.y += dt * 2.4 };
  for (const l of LIFT) { l.t += dt; l.it.on = l.st === 'lift'; if (l.st === 'off') continue; spin(l.g); const hy = 10.2; let y = hy, ox = 0, oz = 0;
    if (l.st === 'in') { const k = clamp(l.t / 1.3, 0, 1), e = (1 - k) ** 2; y = hy + e * 26; ox = e * (l.x < OX5 ? -40 : 40); oz = -e * 30; if (k === 1) { l.st = 'lift'; l.t = 0; l.b.visible = true; snd('beamup', { vol: 0.7, x: l.x, z: l.z }) } }
    if (l.st === 'lift') { l.y = Math.min(6.4, l.y + dt * 0.42); l.car.rotation.set(Math.sin(l.t * 1.3) * 0.12, l.car.rotation.y + dt * 0.3, Math.sin(l.t * 0.9) * 0.14); l.b.material.uniforms.t.value = CLOCK.t; l.b.material.uniforms.k.value = Math.min(1, l.t * 3); if (Math.random() < CLOCK.k * 0.4) FX.glow.add({ x: l.x + rnd(-1.6, 1.6), y: rnd(0.2, 2), z: l.z + rnd(-1.6, 1.6), vy: rnd(2, 4), life: rnd(0.6, 1.1), s0: 0.16, s1: 0.04, c: [0.4, 1, 0.6], a0: 0.8, a1: 0 }); if (l.y >= 6.4 && l.t > 15) { l.st = 'away'; l.t = 0; l.gone = true } }
    if (l.st === 'drop') { if (l.y > 0) { l.vy += 15 * dt; l.y -= l.vy * dt; if (l.y <= 0) { l.y = 0; l.car.rotation.x = 0; l.car.rotation.z = 0; shake(0.45); snd('hitcar', { vol: 1, x: l.x, z: l.z }); snd('sub', { vol: 0.8 }); shockwave(l.x, l.z, 6); sparks(l.x, 0.4, l.z, 26, [1, 0.8, 0.4], 11); const n = blastCrooks(l.x, 0.9, l.z, 5.2); ST.hook.onBlast && ST.hook.onBlast({ kind: 'load' }, n); l.box.cx = l.x; l.box.c = Math.cos(l.car.rotation.y); l.box.s = Math.sin(l.car.rotation.y); boxOf(l, true); l.st = 'away'; l.t = 0 } } }
    if (l.st === 'away') { const k = l.t / 1.6; y = hy + k * k * 40; oz = -k * k * 60; if (l.gone) l.car.visible = false; l.b.visible = false; if (k >= 1) { l.st = 'off'; l.g.visible = false } }
    l.car.position.y = l.y; l.g.position.set(l.x + ox + Math.sin(l.t * 1.1) * 0.25, y + Math.sin(l.t * 1.7) * 0.15, l.z + oz); l.g.rotation.z = Math.sin(l.t * 1.4) * 0.04; l.it.c.set(l.g.position.x, l.g.position.y - 0.9, l.g.position.z) }
  for (const c of CHASE) { c.t += dt; c.it.on = c.st === 'fly' && c.t > 0; if (c.st === 'off') continue; spin(c.g); const p = c.g.position;
    if (c.st === 'fly') { const k = (c.t - 0.2) / 11, a = k * 6.283 * 1.5 + c.i * 2.1, x = OX5 + 9 + Math.sin(a) * (15 - c.i), y = 12.5 + c.i * 2.1 + Math.sin(a * 1.7) * 1.6, z = -40 + Math.cos(a) * 12 + (k < 0.1 ? -(1 - k * 10) * 60 : 0); c.v.set((x - p.x) / Math.max(dt, 1e-3), 0, (z - p.z) / Math.max(dt, 1e-3)).clampLength(0, 16); p.set(x, y, z); c.g.rotation.z = -clamp(c.v.x * 0.03, -0.4, 0.4); c.g.visible = c.t > 0; c.it.c.copy(p); if (k >= 1) { c.st = 'leave'; c.t = 0 } }
    else if (c.st === 'leave') { p.y += dt * 24 * c.t; p.z -= dt * 50 * c.t; if (c.t > 1.6) { c.st = 'off'; c.g.visible = false } }
    else if (c.st === 'fall') { c.v.y -= 11 * dt; p.addScaledVector(c.v, dt); c.g.rotation.x += dt * 1.2; c.g.rotation.z += dt * 0.8; if (Math.random() < CLOCK.k) FX.smoke.add({ x: p.x, y: p.y, z: p.z, vx: rnd(-.5, .5), vy: rnd(0.5, 1.5), vz: 0, life: rnd(0.8, 1.6), s0: 1.2, s1: 3.6, c: [0.14, 0.16, 0.15], a0: 0.6, a1: 0, vr: rnd(-.5, .5) }); if (p.y < 1.5) { explosion(p.x, p.z, 1.6, { loud: true }); c.st = 'off'; c.g.visible = false } } }
  { const s = SC[0]; if (s) { s.t += dt; const k = s.t / 3.4; s.g.visible = k < 1; if (k < 1) { s.g.position.set(OX5 + Math.sin(k * 5) * 2.2, 13.6, -30 + k * 150); spin(s.g); s.g.children[s.g.children.length - 1].material.uniforms.t.value = CLOCK.t } } } }

// ---------- events the waves call for ----------
let FEUD = 0; export function visitEvent(k) { if (k === 'pass') { SC[0].t = 0; snd('ufopass', { vol: 0.8, gap: 1 }) }
  else if (/^lift/.test(k)) { let l = LIFT[+k[4]]; if (l.gone) l = LIFT[1 - k[4]]; /* a car they already carried off does not come back */ if (l.st === 'off' && !l.gone) { boxOf(l, false); Object.assign(l, { st: 'in', t: 0, y: 0, vy: 0, hp: 3, gone: false }); l.g.visible = l.car.visible = true; snd('ufopass', { vol: 0.6, x: l.x, z: l.z, gap: 1 }) } }
  else if (k === 'chase') { for (const c of CHASE) if (c.st === 'off') { c.st = 'fly'; c.t = -c.i * 0.8; c.hp = 4; c.g.position.set(OX5 + 9, 16, -110); c.g.rotation.set(0, 0, 0) } snd('ufopass', { vol: 0.7, gap: 1 }) } else if (k === 'feud') FEUD = 1 }
/* down in the station the two sides thin each other out: once per wave a grey burns down one of the syndicate's men */
function feud() { const g = CR.find(e => e.alive && e.D.alien && e.state !== 'enter'), m = CR.find(e => e.alive && !e.D.alien && !e.D.civ && e.state !== 'enter'); if (!g || !m) return; FEUD = 0; const A = g.c.zb.chest.getWorldPosition(new V3()), B = m.c.zb.chest.getWorldPosition(new V3()); beam(A.toArray(), B.toArray(), g.D.neon, 0.3, 0.26); snd('beam', { vol: 0.8, x: g.x, z: g.z }); flash(B.x, B.y, B.z, 6, 0.16, GREEN, 8); blastCrooks(m.x, m.y + 0.9, m.z, 0.3) }

// ---------- the ride up and the end ----------
const STATE = { st: 'city', t: 0, hum: null, lights: 0 }; export const TRIP = STATE;
const setShip = on => { let c = false; for (const b of SHIPB) if (b.on !== on) { b.on = on; c = true } for (const b of CITYB) if (b.on === on) { b.on = !on; c = true } if (c) W.dirty = true };
function see(k) { Z.S.visible = k === 'city'; Z.Q.visible = Z.F.visible = Z.K.visible = k !== 'ship'; Z.X.visible = k === 'ship'; }
export function resetVisit() { if (!ROOT) return; Object.assign(STATE, { st: 'city', t: 0, lights: 0 }); if (STATE.hum) { STATE.hum.stop(); STATE.hum = null } for (const m of LIT) m.emissiveIntensity = 0; for (const k of ['S', 'Q', 'F']) Z[k].position.set(0, 0, 0); FEUD = 0;
  for (const l of LIFT) { Object.assign(l, { st: 'off', t: 0, y: 0, gone: false }); l.g.visible = l.b.visible = false; l.car.visible = true; l.car.position.y = 0; l.car.rotation.set(0, l.ry, 0); boxOf(l, true) } for (const c of CHASE) { c.st = 'off'; c.g.visible = false } SC[0].t = 99; SC[0].g.visible = false; MOTHER.position.set(OX5, 47, -72); SHAFT.visible = true; SHAFT.position.y = 0; SHAFT.scale.set(1, 1, 1); SHAFT.material.uniforms.k.value = 0.9; setShip(false); see('city'); Z.B.visible = false }
export const showAllVisit = () => { for (const k in Z) Z[k].visible = true; for (const l of LIFT) l.g.visible = l.b.visible = true; for (const c of CHASE) c.g.visible = true; SC[0].g.visible = true };
/* the last picture: he is back on the quay, the ship climbs away, and the far city lights up a district at a time */
export function visitHome() { STATE.st = 'home'; STATE.t = 0; snd('vortex', { vol: 0.9 }) }
const white = k => { if (k > 0.01) FX.glow.add({ x: cam.position.x, y: cam.position.y, z: cam.position.z - 1.2, life: CLOCK.h, s0: 9, c: [k, k * 1.1, k * 1.05], a0: 1, a1: 1 }) };
/* every frame. z: how far along the rail he is. Returns true while the beam carries him */
export function stepVisit(dt, z) { const s = STATE; s.t += dt; SKYM.position.set(cam.position.x, -3, cam.position.z); let hold = false; stepSaucers(dt); if (FEUD) feud();
  if (MOTHER.visible && Z.K.visible) { MOTHER.userData.ring.rotation.y += dt * 0.12; SHAFT.material.uniforms.t.value = CLOCK.t }
  Z.B.visible = s.st === 'city' && z < 36 && z > -44 && cam.position.x < OX5 + 3;
  if (s.st === 'city') { if (z < -40 && !s.hum) s.hum = loopSnd('ufohum', 0); if (s.hum) s.hum.vol(clamp((-40 - z) / 30, 0, 1) * 0.4); if (z < -71.6) { s.st = 'lift'; s.t = 0; snd('vortex', { vol: 0.9 }); shake(0.2) } }
  /* six seconds: the quay falls away below, then the light takes everything. With Reduce Motion there is no fall, only the light */
  if (s.st === 'lift') { hold = true; const k = clamp(s.t / 5.6, 0, 1), y = RM ? 0 : -58 * k * k; for (const q of ['S', 'Q', 'F']) Z[q].position.y = y; MOTHER.position.y = 47 + y * 0.55; SHAFT.position.y = y; SHAFT.material.uniforms.k.value = 0.9 + k * 2; white(clamp((s.t - (RM ? 1.2 : 4.2)) / 1.2, 0, 1) * 1.6);
    if (Math.random() < CLOCK.k * 0.8) FX.glow.add({ x: OX5 + rnd(-2.4, 2.4), y: cam.position.y - 3, z: -72 + rnd(-3, 0), vy: rnd(-9, -5), life: 0.8, s0: 0.12, s1: 0.05, c: [0.5, 1, 0.7], a0: 0.8, a1: 0 });
    if (s.t > 5.6) { s.st = 'ship'; s.t = 0; see('ship'); setShip(true); shake(0.15); if (s.hum) s.hum.vol(0.5) } }
  if (s.st === 'ship') { white(clamp(1 - s.t / 0.9, 0, 1) * 1.6); hold = s.t < 0.7; if (Math.random() < CLOCK.k * 0.5) FX.puff.add({ x: OX5 + rnd(-3.4, 3.4), y: 0.12, z: z - rnd(2, 16), vx: rnd(-.2, .2), vy: 0.05, vz: rnd(-.2, .2), life: rnd(1.6, 2.6), s0: 1.0, s1: 2.6, c: [0.3, 0.42, 0.44], a0: 0.16, a1: 0, drag: 0.5, fade: 0.4 }) }
  if (s.st === 'home') { if (s.t < 1) white(s.t * 1.8); else if (!s.back) { s.back = true; see('home'); setShip(false); for (const q of ['Q', 'F']) Z[q].position.set(0, 0, q === 'F' ? -60 : -30); MOTHER.position.set(OX5, 36, -176); SHAFT.visible = false; if (s.hum) { s.hum.stop(); s.hum = null } }
    if (s.back) { white(clamp(1 - (s.t - 1) / 1.4, 0, 1) * 1.8); const k = Math.max(0, s.t - 1.4); /* it goes away faster than it climbs, so it stays in the picture to the end */ MOTHER.position.y = 36 + k * k * 13; MOTHER.position.z = -176 - k * k * 22; LIT.forEach((m, i) => { m.emissiveIntensity = clamp((s.t - 2.0 - i * 0.55) / 0.3, 0, 1) * 1.25 }) } } else s.back = false;
  return hold }
/* the lamp that rides ahead of him: the station's, or none out in the street */
/* the ship's hall is the only narrow place he dives in */
export const roomAt5 = p => STATE.st === 'ship' && p.z < -66 && p.z > -100 ? [OX5 - 3.6, OX5 + 3.6] : null;
export const roomK5 = z => STATE.st === 'ship' ? 1 : z > -36 && z < 5 && cam.position.x < OX5 - 3 && cam.position.y < 3 ? 0.85 + (Math.sin(CLOCK.t * 13) > 0.96 && !RM ? -0.5 : 0) : 0;

// ---------- light and sky ----------
const HAZE = new THREE.Color(0x0e1a24);
/* Midnight Line's sky with the glow of the city taken out of it: only the clouds' light and dark are kept, cold blue above, a little green low down */
const deadSky = () => new THREE.ShaderMaterial({ uniforms: { map: { value: TX.l_sky } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform sampler2D map; varying vec2 u; void main(){ vec3 s=texture2D(map,u).rgb; float l=dot(s,vec3(0.3,0.5,0.2)); vec3 c=mix(vec3(0.42,1.0,0.86),vec3(0.42,0.68,1.25),smoothstep(0.0,0.4,u.y)); gl_FragColor=vec4(c*min(l,0.09)*0.95,1.0); }' });
function envMap() { const E = new THREE.Scene(), B = o => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide }, o)); E.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), deadSky())); E.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), B({ color: 0x05080a, side: THREE.BackSide })));
  const C = [[0.24, 1, 0.55], [0.64, 0.36, 1], [0.8, 0.92, 1], [0.24, 1, 0.55]]; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, o = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + i % 3, 1.4 + i % 4), B({ color: new THREE.Color(...C[i * 3 % 4]).multiplyScalar(2.8) })); o.position.set(Math.cos(a) * 26, 3 + (i * 5 % 12), Math.sin(a) * 26); o.lookAt(0, 2, 0); E.add(o) }
  { const o = new THREE.Mesh(new THREE.CircleGeometry(12, 40), B({ color: new THREE.Color(0.35, 0.9, 0.6).multiplyScalar(1.3) })); o.position.set(0, 30, -14); o.lookAt(0, 0, 0); E.add(o) } const P = new THREE.PMREMGenerator(R), t = P.fromScene(E, 0.02, 0.1, 100).texture; P.dispose(); return t }

export async function buildVisit() { if (ROOT) return ROOT; await buildHarbor();
  await Promise.all([loadLineArt(), loadGreys(), ...['kit', 'ufo_scout', 'ufo_raider', 'ufo_carrier'].map(k => opt('assets/visit/' + k + '.glb', true).then(g => { M['v_' + k] = g }))]);
  SGN = new THREE.MeshStandardMaterial({ map: TX.l_signs, roughness: 0.5, metalness: 0.1, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); kitPieces(); ST.lv = 'visit'; let prev = null;
  const { out, st } = levelBuild(() => { ROOT = new THREE.Group(); ROOT.name = 'level-visit'; prev = KIT.use(ROOT); W.lampHeads = []; W.fires = []; W.climb = []; for (const k of ['S', 'B', 'Q', 'F', 'K', 'X']) { Z[k] = new THREE.Group(); Z[k].name = k; ROOT.add(Z[k]) }
    city(); subway(); roofs(); quay(); skyline(); CITYB.push(...W.boxes); ship(); saucers(); zone(ROOT); for (const [g, l] of HAL) g.add(haloPoints(l)); HAL.clear();
    { const d = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), deadSky()), b = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: HAZE, side: THREE.BackSide, fog: false, depthWrite: false })), g = new THREE.Group(); d.renderOrder = b.renderOrder = -5; g.add(d, b); dyn(g); SKYM = g; ROOT.add(g) }
    return ROOT });
  KIT.use(prev); ST.lv = 'harbor'; for (const k of ['S', 'B', 'Q', 'F', 'X']) bake(Z[k], 60);
  out.visible = false; S.add(out); if (!TOUCH) ENV = envMap(); resetVisit();
  regLevel('visit', out, st, { hemi: TOUCH ? 1.3 : 1.2, moon: TOUCH ? 1.5 : 2.0, fog: HAZE.getHex(), lamp: { I: 0, R: 1, col: [1, 1, 1] }, day: true, env: ENV, envK: 1.0, sunCol: 0x9adfc8, sun: [-10, 28, -12], sky: 0x6f93a8, ground: 0x4a5a5c, near: 30, far: 230,
    rooms: [[-104, -66, 3.8, 0xb8ffe0, 20], [-138, -104, 6.5, 0xc8b4ff, 40], [-36, 4, 3.0, 0xffdfb4, 15, -9]] });
  return out }
