// Steel Badge, Episode 2: Tower Siege. The Halcyon Trust tower, one continuous ride: the plaza and the lobby (zone A), a lift to the trading
// floor and the deposit vault (zone B), a second lift to the roof and its helipad (zone C). The lifts have doors at both ends, so the cop
// walks in on one floor and out on the next with no cut; the zone he has left is switched off while the doors are shut.
// The level is built 400 m east of the docks (OX), so each level's indoor light (worked out from world position) never reaches the other.
import { THREE, S, R, cam, opt, TOUCH, clamp, rnd, shake } from './core.js';
import { W, addBox, levelBuild, regLevel, bake, LV } from './world.js';
import { KIT, buildHarbor } from './harbor.js';
import { ST } from './stage.js';
import { snd } from './audio.js';

export const OX = 400; const V3 = THREE.Vector3, { TX, M, dyn } = KIT;
/* indoor light: the sky's fill drops off under a roof, and the ceiling's own lamps take over (warm in the lobby and vault, cool on the trading floor) */
if (!TOUCH) THREE.ShaderChunk.lights_fragment_end += `
{ vec3 tN=normalize(normal*mat3(viewMatrix)),tP=cameraPosition-vViewPosition*mat3(viewMatrix)+tN*0.5; if(tP.x>300.0&&tP.y>-1.0){ float tx=abs(tP.x-400.0),up=0.42+0.58*max(tN.y,0.0);
float lo=smoothstep(0.0,0.8,min(min(13.6-tx,7.4-tP.y),min(tP.z+12.4,26.4-tP.z))),li=smoothstep(0.0,0.3,min(1.9-tx,min(-12.0-tP.z,tP.z+15.2))),l2=smoothstep(0.0,0.3,min(1.9-tx,min(-61.6-tP.z,tP.z+64.8)));
float of=smoothstep(0.0,0.6,min(min(12.4-tx,3.9-tP.y),min(tP.z+42.1,-15.0-tP.z))),vt=smoothstep(0.0,0.6,min(min(7.6-tx,3.9-tP.y),min(tP.z+61.8,-42.0-tP.z)));
float k=1.0; k=mix(k,0.34+0.4*smoothstep(12.0,26.0,tP.z),lo); k=mix(k,0.26+0.5*smoothstep(6.0,12.0,tx),of); k=mix(k,0.10,vt); k=mix(k,0.12,max(li,l2));
vec3 lamp=vec3(1.0,0.80,0.56)*0.62*lo+vec3(0.86,0.95,1.0)*0.62*of+vec3(1.0,0.76,0.48)*0.52*vt+vec3(1.0,0.86,0.66)*0.75*max(li,l2);
reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*k+material.diffuseColor*lamp*up; reflectedLight.indirectSpecular*=mix(1.0,k,0.75); } }
`;
const TEX = ['stone', 'stonewall', 'darkstone', 'panel', 'wood', 'carpet', 'plaster', 'gravel', 'roofconc', 'brushed', 'fac_a', 'fac_b', 'fac_c', 'fac_d', 'fac_e'], FLAT = ['liftdoor', 'boxes', 'ceiling', 'ceiling_e', 'signs', 'helipad', 'screens', 'sky'];
const PROPS = ['heli', 'armchair', 'lowtable', 'plant', 'plant_tall', 'desk', 'drawers', 'sideboard', 'cctv', 'extinguisher', 'duct', 'alarm', 'wetfloor', 'aircon', 'ductround', 'planter', 'flood'];
async function loadAll() { const TL = new THREE.TextureLoader(), t1 = (n, srgb) => TL.loadAsync('assets/tower/tex/' + n + '.webp').then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TX['t_' + n] = t }, () => null);
  await Promise.all([...TEX.map(n => t1(n, true)), ...FLAT.map(n => t1(n, true)), ...(TOUCH ? [] : [...TEX.flatMap(n => [n + '_n', n + '_r']), 'boxes_n'].map(n => t1(n, false))), ...PROPS.map(k => opt('assets/tower/props/' + k + '.glb', true).then(g => { M['t_' + k] = g }))]);
  for (const [k, l] of [['stone', ['stone', 'stonewall', 'darkstone', 'plaster', 'gravel', 'roofconc']], ['wood', ['panel', 'wood', 'carpet']]]) for (const n of l) if (TX['t_' + n]) TX['t_' + n].userData.sf = k;   /* what a bullet hits */
  TX.t_sky.wrapT = THREE.ClampToEdgeWrapping }

// ---------- helpers in the tower's own coordinates (x from the building's centre line) ----------
const mt = (n, o) => KIT.mat('t_' + n, o);
const box = (x0, x1, y0, y1, z0, z1, m, su = 2, sv = su, o) => KIT.mbox(OX + x0, OX + x1, y0, y1, z0, z1, m, su, sv, o);
const floor = (x0, x1, z0, z1, y, m, s) => KIT.ground(OX + x0, OX + x1, z0, z1, y, m, s);
const cyl = (x, z, r, y0, y1, m, su, sv, seg, o) => KIT.cyl(OX + x, z, r, y0, y1, m, su, sv, seg, o);
const put = (k, x, z, ry, o) => KIT.put(M['t_' + k] ? 't_' + k : k, OX + x, z, ry, o);
const glow = (x0, x1, y0, y1, z0, z1, c, i = 1) => { const k = c + '|' + i, m = GM[k] || (GM[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); return box(x0, x1, y0, y1, z0, z1, m, 1, 1, { cast: false }) }; const GM = {};
let GLASS = null;
function pane(w, h, x, y, z, ry = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), GLASS); o.position.set(OX + x, y, z); o.rotation.y = ry; o.userData.dyn = true; o.renderOrder = 2; KIT.add(o.geometry, GLASS, false).removeFromParent(); cur.add(o); return o }
let cur = null; const zone = g => { cur = g; KIT.use(g) };
/* a quad cut from the sign atlas (512 grid), or the screens (4 x 4) */
const SIGN = { trust: [0, 2, 512, 72], floor: [0, 80, 256, 144], vault: [256, 80, 512, 144], exit: [0, 152, 128, 184], roof: [128, 152, 320, 184], n41: [320, 152, 384, 216], nL: [384, 152, 448, 216], nR: [448, 152, 512, 216], rotor: [0, 192, 128, 256], recep: [128, 192, 316, 256], b0: [0, 264, 166, 328], b1: [170, 264, 336, 328], b2: [340, 264, 506, 328] };
const quadUV = (g, r, A) => { const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / A, 1 - (r[3] - uv.getY(i) * (r[3] - r[1])) / A); return g };
let SGN = null, SCR = null;
function sign(k, w, x, y, z, ry = 0) { const r = SIGN[k], g = quadUV(new THREE.PlaneGeometry(w, w * (r[3] - r[1]) / (r[2] - r[0])), r, 512); g.rotateY(ry); g.translate(OX + x, y, z); return KIT.add(g, SGN, false) }
let scrN = 0;
function screen(w, h, x, y, z, ry = 0, i = scrN++ * 7 % 16) { const g = quadUV(new THREE.PlaneGeometry(w, h), [(i % 4) * 256 + 4, (i >> 2) * 256 + 4, (i % 4) * 256 + 252, (i >> 2) * 256 + 252], 1024); g.rotateY(ry); g.translate(OX + x, y, z); return KIT.add(g, SCR, false) }
/* a desk monitor: a thin black case on a stalk, facing dir (1 = +z) */
function monitor(x, z, dir) { const m = KIT.mat('steel', { c: 0x1c1e22, r: 0.5 }); box(x - 0.29, x + 0.29, 0.98, 1.36, z - 0.018, z + 0.018, m); box(x - 0.03, x + 0.03, 0.79, 1.0, z - 0.03, z + 0.03, m); box(x - 0.13, x + 0.13, 0.785, 0.8, z - 0.09, z + 0.09, m); screen(0.55, 0.345, x, 1.17, z + dir * 0.021, dir > 0 ? 0 : Math.PI) }
/* two desks face to face with a 1.3 m screen of carpet board between them: solid cover that a man can rise from */
function desks(x, z) { const b = mt('carpet', { c: 0xb8c4d8 }), al = mt('brushed', { r: 0.5, m: 0.6 }); put('desk', x, z + 0.55, Math.PI, { len: 2 }); put('desk', x, z - 0.55, 0, { len: 2 });
  box(x - 1.05, x + 1.05, 0.05, 1.28, z - 0.03, z + 0.03, b, 1); box(x - 1.07, x + 1.07, 1.28, 1.32, z - 0.045, z + 0.045, al); for (const s of [-1, 1]) box(x + s * 1.06 - 0.03, x + s * 1.06 + 0.03, 0, 1.32, z - 0.045, z + 0.045, al);
  monitor(x - 0.45, z + 0.36, 1); monitor(x + 0.35, z + 0.36, 1); monitor(x - 0.3, z - 0.36, -1); addBox(OX + x, z, 1.05, 1.0, 0, 0.82).m = 'wood'; addBox(OX + x, z, 1.05, 0.05, 0, 1.3).m = 'wood' }
/* a stone planter with real plants: waist-high cover */
function planter(x, z, w = 3, d = 1, plants = 2) { const m = mt('stonewall', { c: 0xd8d0c4 }); box(x - w / 2, x + w / 2, 0, 0.82, z - d / 2, z + d / 2, m, 2.4, 2.4, { col: 0.9 }); box(x - w / 2 - 0.05, x + w / 2 + 0.05, 0.82, 0.9, z - d / 2 - 0.05, z + d / 2 + 0.05, mt('darkstone', { r: 0.5 }), 2); box(x - w / 2 + 0.12, x + w / 2 - 0.12, 0.9, 0.905, z - d / 2 + 0.12, z + d / 2 - 0.12, KIT.mat('t_gravel', { c: 0x5a4a38 }), 1, 1, { cast: false });
  for (let i = 0; i < plants; i++) put('plant', x + (i - (plants - 1) / 2) * (w / plants), z, i * 2.1, { h: 0.85, y: 0.62 }) }
function column(x, z, h, y0 = 0) { const m = mt('stonewall', { r: 0.7 }), d = mt('darkstone', { r: 0.5 }); cyl(x, z, 0.46, y0, y0 + h, m, 2.4, 2.4, 28); cyl(x, z, 0.6, y0, y0 + 0.28, d, 2, 2, 28); cyl(x, z, 0.58, y0 + h - 0.3, y0 + h, d, 2, 2, 28); addBox(OX + x, z, 0.46, 0.46, 0, h).m = 'stone' }

// ---------- the two lifts ----------
export const LIFTS = [];
function leaf(x0, x1, z, m) { const g = new THREE.BoxGeometry(x1 - x0, 2.5, 0.05), uv = g.attributes.uv, l = x0 < 0; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (l ? 0 : 0.5)); const o = new THREE.Mesh(g, m); o.position.set(OX + (x0 + x1) / 2, 1.25, z); o.castShadow = o.receiveShadow = true; o.userData.dyn = true; return o }
function lift(id, zIn, zOut, G, a, b) { const root = new THREE.Group(); G.add(root); zone(root); const br = mt('brushed', { c: 0xd8cbb0, r: 0.45, m: 0.55 }), pn = mt('panel', { r: 0.6 }), W2 = 1.55, dm = mt('liftdoor', { r: 0.42, m: 0.6 });
  box(-W2 - 0.1, -W2, 0, 2.75, zOut, zIn, pn, 1.6, 1.6, { col: 3.6 }); box(W2, W2 + 0.1, 0, 2.75, zOut, zIn, pn, 1.6, 1.6, { col: 3.6 }); box(-W2, W2, 2.7, 2.8, zOut, zIn, br); floor(-W2, W2, zOut, zIn, 0.004, mt('darkstone', { r: 0.6 }), 1.6);
  for (const s of [-1, 1]) { box(s * (W2 - 0.05) - 0.03, s * (W2 - 0.05) + 0.03, 0.92, 0.97, zOut + 0.35, zIn - 0.35, br); glow(s * (W2 - 0.18) - 0.05, s * (W2 - 0.18) + 0.05, 2.66, 2.69, zOut + 0.2, zIn - 0.2, 0xffe6bd, 2.4) }
  box(-0.4, 0.4, 2.52, 2.68, zOut + 0.06, zOut + 0.1, KIT.mat('steel', { c: 0x111214 }));
  const D = {}; for (const [k, z] of [['in', zIn], ['out', zOut]]) { D[k] = [leaf(-1.3, 0, z + (k === 'in' ? 0.02 : -0.02), dm), leaf(0, 1.3, z + (k === 'in' ? 0.02 : -0.02), dm)]; root.add(...D[k]); for (const s of [-1, 1]) box(s * 1.42 - 0.13, s * 1.42 + 0.13, 0, 2.75, z - 0.09, z + 0.09, br); box(-1.55, 1.55, 2.5, 2.75, z - 0.09, z + 0.09, br) }
  /* light sweeping past the door gap while the car climbs */
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.93, 0.78).multiplyScalar(2.2), transparent: true })); strip.position.set(OX, 1, zOut + 0.02); strip.userData.dyn = true; strip.visible = false; root.add(strip);
  LIFTS.push({ id, zIn, zOut, D, a, b, in: 1, out: 0, t: -1, strip, root }) }
const setDoors = (l) => { for (const k of ['in', 'out']) { const o = l[k]; l.D[k][0].position.x = OX - 0.65 - o * 1.22; l.D[k][1].position.x = OX + 0.65 + o * 1.22 } };

let ROOT = null, ZN = {}, HELI = null, SKYM = null, ENV = null; export const towerHeli = () => HELI;
const SKYK = 2.1, HAZE = new THREE.Color(0xc9b0a4);
function envMap() { const E = new THREE.Scene(), B = o => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.BackSide }, o)); const d = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), B({ map: TX.t_sky, color: new THREE.Color().setScalar(SKYK) })); d.rotation.y = SKYRY; E.add(d);
  E.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), B({ color: new THREE.Color(0.2, 0.17, 0.15) }))); const P = new THREE.PMREMGenerator(R), t = P.fromScene(E, 0, 0.1, 100).texture; P.dispose(); return t }
const SKYRY = 2.5;   /* the sunset glow sits ahead and to the left of the roof, the photographed towers across the front */

export async function buildTower() {
  if (ROOT) return ROOT; await buildHarbor(); await loadAll();
  GLASS = new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  SGN = new THREE.MeshStandardMaterial({ map: TX.t_signs, roughness: 0.45, metalness: 0.15, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  SCR = new THREE.MeshBasicMaterial({ map: TX.t_screens, color: new THREE.Color(1.5, 1.5, 1.5) });
  ST.lv = 'tower'; let prev = null;
  const { out, st } = levelBuild(() => {
    ROOT = new THREE.Group(); ROOT.name = 'level-tower'; prev = KIT.use(ROOT); W.lampHeads = []; W.fires = []; W.climb = [];
    for (const k of ['A', 'B', 'C', 'city']) { ZN[k] = new THREE.Group(); ZN[k].name = k; ROOT.add(ZN[k]) }
    const stone = mt('stone', { r: 0.9 }), sw = mt('stonewall', { r: 0.8 }), dark = mt('darkstone', { r: 0.7 }), pan = mt('panel', { r: 0.7 }), wood = mt('wood', { r: 0.7 }), plas = mt('plaster'), br = mt('brushed', { r: 0.5, m: 0.6 }), brass = mt('brushed', { c: 0xd2a860, r: 0.4, m: 0.75 }), steel = KIT.mat('steel', { r: 0.6, m: 0.3 }), blk = KIT.mat('steel', { c: 0x2a2c30, r: 0.55, m: 0.3 });
    const facade = n => mt('fac_' + n, { r: 0.75, m: 0.15 });

    // ================= zone A: the plaza and the lobby =================
    zone(ZN.A);
    floor(-60, 60, 45, 80, 0, KIT.mat('asphalt', { r: 0.95 }), 5); floor(-24, 24, 26, 45, 0.0, dark, 3.2); box(-24, 24, -0.02, 0.1, 44.85, 45.15, KIT.mat('conc', { c: 0xb8b4aa }), 2); floor(-60, -24, -40, 45, 0, KIT.mat('conc'), 3); floor(24, 60, -40, 45, 0, KIT.mat('conc'), 3);
    /* the tower over the entrance, and its neighbours across the square */
    box(-16, 16, 7.8, 92, -16, 25.6, facade('d'), 26, 34, { v0: 7.8 }); box(-50, -25, 0, 52, -6, 42, facade('a'), 24, 30); box(25, 50, 0, 60, -8, 40, facade('b'), 26, 32); box(-60, 60, 0, 46, -52, -40, facade('e'), 30, 34); box(-22, -17, 0, 24, -22, -16, facade('c'), 22, 26); box(17, 23, 0, 30, -24, -17, facade('c'), 22, 26);
    /* the canopy and its columns, the bank's name across the front */
    box(-16, 16, 6.9, 7.8, 25.6, 31, br, 3); box(-16.05, 16.05, 6.75, 6.9, 25.6, 31.05, blk, 3); for (const x of [-12, -4.6, 4.6, 12]) { glow(x - 0.35, x + 0.35, 6.73, 6.75, 27.9, 28.6, 0xffe2b0, 2.6); } sign('trust', 9.5, 0, 7.35, 31.02);
    for (const x of [-13.4, -7.2, 7.2, 13.4]) column(x, 29.6, 6.75);
    /* the glass front: mullions every 1.9 m, a transom at 3 m, the doorway left open where the gang drove the doors in */
    for (let i = 0; i <= 14; i++) { const x = -13.3 + i * 1.9; if (Math.abs(x) < 2.2) continue; box(x - 0.045, x + 0.045, 0, 6.9, 25.9, 26.1, blk) } box(-13.3, 13.3, 2.96, 3.08, 25.88, 26.12, blk); box(-13.3, 13.3, 6.7, 6.9, 25.88, 26.12, blk); for (const s of [-1, 1]) { box(s * 7.8 - 5.5, s * 7.8 + 5.5, 0, 0.16, 25.88, 26.12, blk); pane(10.9, 2.8, s * 7.85, 1.56, 26); pane(10.9, 3.62, s * 7.85, 4.89, 26) } pane(4.5, 3.62, 0, 4.89, 26);
    box(-16, -13.3, 0, 7.8, 25.6, 26.2, sw, 2.4, 2.4, { col: 7 }); box(13.3, 16, 0, 7.8, 25.6, 26.2, sw, 2.4, 2.4, { col: 7 });
    planter(-5.6, 35.4); planter(5.6, 35.4); planter(-10.5, 31.6, 2.6); planter(10.5, 31.6, 2.6); KIT.put('jersey', OX - 2.6, 32.6, 0.12, { len: 1.7, box: true }); KIT.put('jersey', OX + 2.9, 31.8, -0.1, { len: 1.7, box: true });
    { const w = KIT.car('police', OX - 8.6, 42.6, 0.95, 5.1); if (w) addBox(OX - 8.6, 42.6, 1.0, 2.4, 0.95, 1.4).m = 'car' } { const w = KIT.car('van', OX + 9.4, 38.4, 1.15, 6.4); if (w) addBox(OX + 9.4, 38.4, 1.1, 3.0, 1.15, 2.3).m = 'car' }
    KIT.fuel('propane', OX + 6.4, 33.0, 0.4); KIT.fuel('drum_red', OX - 8.0, 32.4); for (const x of [-13.2, 13.2]) put('cctv', x, 31.05, Math.PI, { h: 0.4, y: 6.1, cast: false });
    for (const x of [-19, 19]) { cyl(x, 40, 0.09, 0, 6.4, blk, 1, 2, 10); glow(x - 0.28, x + 0.28, 6.3, 6.42, 39.72, 40.28, 0xffdfae, 2) }

    /* the lobby: 27 m wide, 7 m high, polished stone, a mezzanine over the lifts */
    floor(-13.3, 13.3, -12, 26, 0.004, stone, 4.8); floor(-1.7, 1.7, -11.6, 25.4, 0.012, mt('carpet', { c: 0xffb0a8 }), 1.5); box(-13.3, 13.3, 6.9, 7.1, -12, 25.6, plas, 3, 3, { cast: true });
    for (const s of [-1, 1]) { box(s * 13.45 - 0.15, s * 13.45 + 0.15, 0, 7, -12, 25.6, sw, 2.4, 2.4, { col: 7 }); box(s * 13.28 - 0.04, s * 13.28 + 0.04, 0, 1.15, -12, 25.6, pan, 1.15); box(s * 13.25 - 0.06, s * 13.25 + 0.06, 1.15, 1.22, -12, 25.6, brass);
      for (const z of [20, 12, 4]) { column(s * 6.6, z, 6.9); put('plant_tall', s * 12.2, z - 3.4, z, { h: 2.1 }) }
      glow(s * 9.9 - 0.12, s * 9.9 + 0.12, 6.84, 6.9, -5, 24.6, 0xffe0b2, 2.6); glow(s * 3.4 - 0.12, s * 3.4 + 0.12, 6.84, 6.9, -5, 24.6, 0xffe0b2, 2.6);
      put('armchair', s * 10.2, 17.4, -s * 0.9, { h: 0.95, box: 0.8 }); put('armchair', s * 10.4, 14.4, -s * 2.1, { h: 0.95, box: 0.8 }); put('lowtable', s * 9.2, 15.9, 0.2, {}); }
    for (let z = 23; z > -5; z -= 4.6) box(-13.3, 13.3, 6.6, 6.9, z - 0.18, z + 0.18, wood, 2);
    const desk = (x0, x1, z) => { box(x0, x1, 0, 1.08, z - 0.4, z + 0.4, pan, 1.08, 1.08, { col: 1.15 }); box(x0 - 0.08, x1 + 0.08, 1.08, 1.15, z - 0.5, z + 0.5, dark, 2); box(x0, x1, 0.12, 0.17, z + 0.4, z + 0.42, brass); glow(x0 + 0.1, x1 - 0.1, 1.045, 1.065, z + 0.41, z + 0.43, 0xffd79a, 2) };
    desk(2.6, 6.9, 7.2); desk(-6.9, -2.6, 7.2); sign('recep', 1.5, 4.75, 0.66, 7.63); monitor(4.0, 7.0, -1); monitor(5.6, 7.0, -1); put('wetfloor', 2.2, 14.6, 0.5, {});
    box(-13.3, 13.3, 3.3, 3.6, -12, -5.6, plas, 3); box(-13.3, 13.3, 3.24, 3.3, -12, -5.6, wood, 2, 2, { cast: false }); box(-13.3, 13.3, 3.2, 4.45, -5.62, -5.5, pan, 1.25, 1.25, { v0: 3.2 }); box(-13.3, 13.3, 4.45, 4.53, -5.68, -5.44, brass, 2); for (const x of [-9, -4.4, 4.4, 9]) glow(x - 0.3, x + 0.3, 3.215, 3.235, -9.3, -8.7, 0xffe0b2, 2.6);
    for (const x of [-9.8, 9.8]) column(x, -5.9, 3.2);
    { const y1 = 6.9; box(-13.3, -1.55, 0, 3.3, -12.4, -12, pan, 1.65, 1.65, { col: 7 }); box(1.55, 13.3, 0, 3.3, -12.4, -12, pan, 1.65, 1.65, { col: 7 }); box(-1.55, 1.55, 2.75, 3.3, -12.4, -12, pan, 1.65); box(-13.3, 13.3, 3.3, y1, -12.4, -12, sw, 2.4) }
    for (const x of [-6, 6]) { box(x - 1.42, x + 1.42, 0, 2.7, -12, -11.93, brass, 2); const g = new THREE.PlaneGeometry(2.6, 2.5); g.translate(OX + x, 1.25, -11.92); KIT.add(g, mt('liftdoor', { r: 0.42, m: 0.6 }), false); sign('nL', 0.42, x, 2.98, -11.95) } sign('nL', 0.42, 0, 3.0, -11.95); sign('trust', 8, 0, 5.7, -11.95); sign('exit', 0.8, 12, 2.5, -11.95);
    KIT.door('lob_l', OX - 13.29, 0, 10.6, Math.PI / 2, 1.05, 2.15); KIT.door('lob_r', OX + 13.29, 0, 10.6, -Math.PI / 2, 1.05, 2.15); KIT.door('mez_l', OX - 9.6, 3.6, -11.99, 0, 1.05, 2.15); KIT.door('mez_r', OX + 9.6, 3.6, -11.99, 0, 1.05, 2.15);
    KIT.firstAid(OX + 11.6, 1.5, -11.7); put('extinguisher', -11.6, -11.7, 0, { h: 0.55, y: 0.9 });
    lift('up1', -12.4, -15, ROOT, 'A', 'B');

    // ================= zone B: floor 41, the trading floor and the vault =================
    zone(ZN.B); const wall = (x0, x1, z0, z1, m = plas, y0 = 0, y1 = 3.4, col = 4) => box(x0, x1, y0, y1, z0, z1, m, 2.4, 2.4, y0 ? {} : { col });
    floor(-12.2, 12.2, -42, -15, 0.004, mt('carpet'), 2); const ceil = mt('ceiling', { r: 0.95 }); if (ceil.emissiveMap === null) { ceil.emissive = new THREE.Color(0.55, 0.55, 0.55); ceil.emissiveMap = TX.t_ceiling; ceil.emissiveMap = TX.t_ceiling_e; ceil.emissiveIntensity = 4.4 }
    box(-12.4, 12.4, 3.4, 3.7, -42.2, -15, ceil, 2.4); wall(-12.4, -1.55, -15, -14.8, plas); wall(1.55, 12.4, -15, -14.8, plas); wall(-1.55, 1.55, -15, -14.8, plas, 2.75);
    for (const s of [-1, 1]) { box(s * 12.2 - 0.12, s * 12.2 + 0.12, 0, 0.5, -42, -15, plas, 2, 2, { col: 0.5 }); box(s * 12.2 - 0.16, s * 12.2 + 0.16, 0.5, 0.56, -42, -15, br); box(s * 12.2 - 0.12, s * 12.2 + 0.12, 3.05, 3.4, -42, -15, plas, 2); for (let z = -42; z <= -15; z += 2.7) box(s * 12.2 - 0.07, s * 12.2 + 0.07, 0.5, 3.1, z - 0.06, z + 0.06, blk); pane(27, 2.52, s * 12.2, 1.8, -28.5, Math.PI / 2);
      for (const z of [-20.2, -31.2]) { box(s * 9.9 - 0.35, s * 9.9 + 0.35, 0, 3.4, z - 0.35, z + 0.35, plas, 2, 2, { col: 3.4 }) }
      for (const z of [-24.4, -29.4, -34.6]) { desks(s * 3.7, z); desks(s * 7.4, z) } put('plant', s * 11.2, -16.2, 1, { h: 1.1 }); put('drawers', s * 11, -41.2, 0, { h: 0.9 }); }
    wall(-12.4, -1.9, -42.4, -42, pan); wall(1.9, 12.4, -42.4, -42, pan); wall(-1.9, 1.9, -42.4, -42, pan, 2.6);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { box(s * (3.4 + i * 1.75) - 0.86, s * (3.4 + i * 1.75) + 0.86, 2.18, 3.22, -42, -41.9, blk); screen(1.62, 0.96, s * (3.4 + i * 1.75), 2.7, -41.89) } sign('vault', 1.7, 0, 3.0, -41.98); sign('floor', 2.2, 0, 3.05, -24.0); box(-1.15, 1.15, 2.74, 3.36, -24.06, -24.02, blk);
    KIT.door('off_l', OX - 9.6, 0, -41.99, 0, 1.05, 2.15); KIT.door('off_r', OX + 9.6, 0, -41.99, 0, 1.05, 2.15); put('alarm', -2.3, -41.95, 0, { h: 0.22, y: 1.6, cast: false }); KIT.fuel('propane', OX + 9.6, -27.2, 0.3);
    /* the vault: box doors floor to ceiling, a steel gate frame, the haul on trolleys */
    const bx = mt('boxes', { r: 0.42, m: 0.55 }); if (TX.t_boxes_n) { bx.normalMap = TX.t_boxes_n } floor(-7.4, 7.4, -61.6, -42.4, 0.004, dark, 2.4); box(-7.6, 7.6, 3.4, 3.7, -61.8, -42.4, br, 2.4);
    for (const s of [-1, 1]) { box(s * 7.5 - 0.1, s * 7.5 + 0.1, 0, 3.4, -61.6, -42.4, bx, 3.4, 3.4, { col: 4 }); for (const z of [-45, -50.2, -55.4]) glow(s * 3.6 - 0.9, s * 3.6 + 0.9, 3.36, 3.4, z - 0.12, z + 0.12, 0xffd9a0, 3); box(s * 7.35 - 0.06, s * 7.35 + 0.06, 0, 0.14, -61.6, -42.4, brass) }
    for (const z of [-47.6, -53.4, -59]) for (const s of [-1, 1]) box(s * 7.2 - 0.22, s * 7.2 + 0.22, 0, 3.4, z - 0.22, z + 0.22, br, 2);
    wall(-7.6, -1.55, -61.8, -61.6, bx); wall(1.55, 7.6, -61.8, -61.6, bx); wall(-1.55, 1.55, -61.8, -61.6, br, 2.75); sign('roof', 1.6, 0, 3.0, -61.58);
    for (const s of [-1, 1]) { box(s * 2.0 - 0.14, s * 2.0 + 0.14, 0, 3.4, -42.9, -42.4, brass, 1); }
    for (const [x, z, k] of [[-3.6, -50.4, 0], [3.4, -49.2, 1], [-3.2, -56.2, 1], [3.8, -56.6, 0]]) { box(x - 1.0, x + 1.0, 0, 0.92, z - 0.42, z + 0.42, wood, 1.6, 1.6, { col: 0.95 }); box(x - 1.06, x + 1.06, 0.92, 0.97, z - 0.48, z + 0.48, brass); KIT.put('armscrate', OX + x + (k ? 0.3 : -0.3), z, k * 0.3, { len: 0.9, y: 0.97 }) }
    KIT.door('vlt_l', OX - 4.8, 0, -61.59, 0, 1.05, 2.15); KIT.door('vlt_r', OX + 4.8, 0, -61.59, 0, 1.05, 2.15); KIT.firstAid(OX + 6.6, 1.35, -46.2, -Math.PI / 2);
    lift('up2', -61.8, -64.6, ROOT, 'B', 'C');

    // ================= zone C: the roof =================
    zone(ZN.C); const grv = mt('gravel'), rc = mt('roofconc'), wh = KIT.mat('conc', { c: 0xe8e4da });
    floor(-17, 17, -96, -64.6, 0, grv, 3); floor(-1.6, 1.6, -96, -64.7, 0.02, rc, 3); floor(-17, 17, -124, -96, 0, rc, 4);
    box(-3, 3, 0, 3.6, -64.6, -61.9, wh, 3); for (const s of [-1, 1]) { box(s * 17.2 - 0.2, s * 17.2 + 0.2, -3, 1.05, -124.4, -61, wh, 3, 3, { col: 1.05 }); box(s * 17.2 - 0.27, s * 17.2 + 0.27, 1.05, 1.13, -124.5, -61, br, 2) } box(-17.4, 17.4, -3, 1.05, -124.4, -124, wh, 3, 3, { col: 1.05 }); box(-17.5, 17.5, 1.05, 1.13, -124.5, -123.93, br, 2);
    /* the stair head on the left, plant on the right: ducts, chillers, a water tank on a steel stand */
    box(-14.5, -8.5, 0, 3.1, -86, -80, wh, 3, 3, { col: 3.1 }); box(-14.7, -8.3, 3.1, 3.3, -86.2, -79.8, br, 2); KIT.door('roof', OX - 10.6, 0, -79.99, 0, 1.05, 2.15); sign('roof', 1.5, -10.6, 2.55, -79.96); glow(-12.4, -12.1, 2.3, 2.5, -79.98, -79.9, 0xffd9a0, 2.4);
    for (const [x, z, r] of [[5.2, -74.4, 0], [-4.8, -76.6, 0], [6.6, -81.4, 0], [-5.0, -84.6, 0]]) { box(x - 1.25, x + 1.25, 0, 0.16, z - 0.7, z + 0.7, steel, 2); box(x - 1.15, x + 1.15, 0.16, 1.18, z - 0.6, z + 0.6, br, 1.4, 1.4, { col: 1.2 }); for (let i = 0; i < 6; i++) box(x - 1.05, x + 1.05, 0.28 + i * 0.14, 0.34 + i * 0.14, z + 0.6, z + 0.63, blk); cyl(x - 0.5, z, 0.42, 1.18, 1.26, blk, 1, 1, 20); cyl(x + 0.55, z, 0.42, 1.18, 1.26, blk, 1, 1, 20) }
    box(9.2, 10.4, 0.5, 1.5, -95, -70, br, 2, 2, { col: 1.5 }); for (let z = -94; z < -70; z += 4) { box(9.1, 10.5, 0, 0.5, z - 0.08, z + 0.08, blk); box(9.14, 10.46, 0.46, 1.54, z - 0.05, z + 0.05, steel) }
    { const x = 13.4, z = -88; for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) box(x + a - 0.09, x + a + 0.09, 0, 2.4, z + b - 0.09, z + b + 0.09, blk); cyl(x, z, 1.9, 2.4, 5.4, KIT.mat('planks', { c: 0xb08a66 }), 2, 2, 28); cyl(x, z, 2.05, 5.4, 6.4, blk, 2, 2, 28, { rt: 0.1 }); for (const y of [2.9, 3.9, 4.9]) cyl(x, z, 1.93, y, y + 0.07, steel, 1, 1, 28) }
    cyl(-14.6, -92, 0.12, 0, 9.5, steel, 1, 2, 8, { rt: 0.05 }); glow(-14.68, -14.52, 9.5, 9.7, -92.08, -91.92, 0xff3020, 4); for (const x of [-7, 7]) put('ductround', x * 1.7, -68.5, 0.4, { h: 1.3 });
    KIT.put('jersey', OX - 2.6, -95.4, 0.1, { len: 1.7, box: true }); KIT.put('jersey', OX + 2.8, -95.0, -0.12, { len: 1.7, box: true }); KIT.fuel('drum_red', OX + 4.4, -82.6); KIT.fuel('drum_red', OX + 3.9, -83.4); KIT.fuel('propane', OX - 3.2, -78.0, 0.3); KIT.firstAid(OX - 7.4, 0, -94.6, 0.3);
    /* the helipad, raised a step, ringed with lamps */
    { cyl(0, -109, 10.6, 0, 0.28, rc, 4, 1, 56); const g = new THREE.CircleGeometry(10.45, 64); g.rotateX(-Math.PI / 2); g.translate(OX, 0.29, -109); KIT.add(g, mt('helipad', { r: 0.8 }), false); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const x = Math.cos(a) * 10.3, z = -109 + Math.sin(a) * 10.3; cyl(x, z, 0.09, 0.28, 0.4, blk, 1, 1, 10); glow(x - 0.05, x + 0.05, 0.4, 0.47, z - 0.05, z + 0.05, 0x7dffa8, 2.6) } }
    sign('rotor', 1.3, -5.6, 0.62, -123.9);
    for (const [k, x, z, ry, y] of [['b1', -28, -118, 0.7, 8]]) { sign(k, 14, x, y, z, ry) }
    /* the boss */
    { const w = KIT.norm('t_heli', false); if (w) { w.name = 'gunship'; w.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); if (o.material.color) o.material.color.multiplyScalar(0.55); o.material.roughness = Math.max(0.42, Math.min(0.8, o.material.roughness)) } }); dyn(w); w.visible = false; HELI = { o: w, main: w.getObjectByName('main'), tail: w.getObjectByName('tail') }; ZN.C.add(w) } }

    // ================= the city, seen from floor 41 and the roof =================
    zone(ZN.city); let s = 31; const q = () => (s = s * 16807 % 2147483647) / 2147483647, F4 = ['a', 'b', 'c', 'd', 'e'];
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + q() * 0.1, d = 52 + q() * 95, w = 11 + q() * 13, l = 11 + q() * 13, top = -34 + q() * 30 + (q() > 0.86 ? 16 : 0), x = Math.cos(a) * d, z = -62 + Math.sin(a) * (d + 32); if (Math.abs(x) < 30 && z < 10 && z > -132) continue; const n = F4[i % 5]; box(x - w, x + w, -130, top, z - l, z + l, facade(n), 26, 32, { cast: false }); box(x - w * 0.4, x + w * 0.3, top, top + 3 + q() * 3, z - l * 0.4, z + l * 0.4, rc, 3, 3, { cast: false }); box(x - w - 0.3, x + w + 0.3, top - 0.2, top + 0.7, z - l - 0.3, z + l + 0.3, wh, 3, 3, { cast: false }) }
    /* the sky travels with the camera; the haze below the horizon closes the drop to the streets */
    zone(ROOT); { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.SphereGeometry(185, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: TX.t_sky, color: new THREE.Color().setScalar(SKYK), side: THREE.BackSide, fog: false, depthWrite: false })), b = new THREE.Mesh(new THREE.SphereGeometry(185, 48, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: HAZE, side: THREE.BackSide, fog: false, depthWrite: false })); d.rotation.y = SKYRY; d.renderOrder = b.renderOrder = -10; d.userData.dyn = b.userData.dyn = true; g.add(d, b); SKYM = g; ROOT.add(g) }
    addBox(OX, 90, 200, 5, 0, 9); addBox(OX, -170, 200, 5, 0, 9); addBox(OX - 90, -40, 5, 200, 0, 9); addBox(OX + 90, -40, 5, 200, 0, 9);
    return ROOT;
  });
  KIT.use(prev); ST.lv = 'harbor';
  for (const g of [ZN.A, ZN.B, ZN.C, ZN.city, ...LIFTS.map(l => l.root)]) bake(g, 60);
  out.visible = false; S.add(out); if (!TOUCH) ENV = envMap(); resetTower();
  regLevel('tower', out, st, { hemi: TOUCH ? 1.1 : 0.28, moon: TOUCH ? 2.4 : 4.4, fog: HAZE.getHex(), lamp: { I: 0, R: 1, col: [1, 1, 1] }, day: true, env: ENV, envK: 0.6, sunCol: 0xffc992, sun: [-24, 17, 10], sky: 0xd8c4c8, ground: 0x6d5a4c, near: 60, far: 260,
    rooms: [[-11, 24, 5.6, 0xffd29a, 10], [-41, -16, 2.9, 0xe6f0ff, 7], [-61, -43, 2.9, 0xffc27a, 9]] });
  return out;
}
/* everything on, for the one hidden draw that readies it */
export const showAllTower = () => { for (const k in ZN) ZN[k].visible = true; if (HELI) HELI.o.visible = true };
export function showZones(...l) { for (const k of ['A', 'B', 'C']) ZN[k].visible = l.includes(k); ZN.city.visible = !l.includes('A') || l.length > 1 }
export function resetTower() { for (const l of LIFTS) { l.in = 1; l.out = 0; l.t = -1; l.strip.visible = false; setDoors(l) } if (ZN.A) showZones('A') }
/* every frame. s: the camera's z. Returns true while a lift is carrying the cop (the rail waits) */
export function stepTower(dt, z) { if (SKYM) { SKYM.position.set(cam.position.x, 0, cam.position.z) } let hold = false;
  for (const l of LIFTS) { const mid = l.zIn - 1.15;
    if (l.t < 0 && z <= mid + 0.05 && z > l.zOut) { l.t = 0; snd('liftdoor', { vol: 0.8 }) }
    if (l.t < 0 && z < l.zOut) { l.t = 99; l.in = 0; l.out = 1; showZones(l.b); setDoors(l) }   /* QA: jumped past it */
    if (l.t >= 0 && l.t < 90) { const t0 = l.t; l.t += dt; const t = l.t; if (t < 4.3) hold = true;
      l.in = 1 - clamp(t / 0.9, 0, 1) ** 1.5; if (t0 < 1.0 && t >= 1.0) { showZones(l.b); shake(0.16); snd('lifthum', { vol: 0.8 }); l.strip.visible = true } if (t > 1.0 && t < 3.6) { const k = (t * 2.4) % 1; l.strip.position.y = 2.5 - k * 2.5; l.strip.material.opacity = Math.sin(k * Math.PI) } if (t0 < 3.6 && t >= 3.6) { l.strip.visible = false; shake(0.12); snd('liftding', { vol: 0.8 }); snd('liftdoor', { vol: 0.8, delay: 0.25 }) }
      l.out = clamp((t - 3.8) / 0.9, 0, 1); l.out = l.out * l.out * (3 - 2 * l.out); if (t > 5) { l.t = 99; l.in = 0; l.out = 1 } setDoors(l) } }
  return hold }
