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
bool rm=false;
#ifdef USE_ENVMAP
rm=envMapIntensity>7.5;   /* a room's own surface: told by its reflection strength (RK), so it needs no shader of its own */
#endif
if(rm){
/* 0.11.0 (Jacob: "improve the flat feel"): what a room gives off comes from a picture of the room itself, and the lamps throw pools instead of one even wash */
float y=tP.y,ax=abs(tN.x),az=abs(tN.z),pool=0.0; vec3 pc=vec3(1.0,0.78,0.50);
if(lo>0.0){ float dz=mod(tP.z+4.0,8.0)-4.0,v=abs(y-2.75); pool+=ax*step(12.4,tx)*1.5*exp(-dz*dz/(0.10+0.34*v*v))*exp(-v*0.62);
 float dx=mod(tP.x-400.0+1.1,2.2)-1.1,w=3.24-y; if(w>0.0&&tP.z<-5.0)pool+=az*1.25*exp(-dx*dx/(0.05+0.24*w))*exp(-w*0.55); if(y>4.5&&tP.z<-11.0)pool+=1.0*exp(-(6.9-y)*0.8);
 float sx=min(abs(tx-3.4),abs(tx-9.9)); pool+=max(-tN.y,0.0)*0.8*exp(-sx*1.5)+max(tN.y,0.0)*0.30*exp(-sx*sx*0.5); pool+=max(tN.y,0.0)*0.7*exp(-((tP.x-400.0)*(tP.x-400.0)*0.09+(tP.z+6.5)*(tP.z+6.5)*0.10)); }
if(vt>0.0){ pc=vec3(1.0,0.91,0.78); float dz=mod(tP.z+45.0+2.6,5.2)-2.6,d=abs(tx-3.6); pool+=ax*0.95*exp(-dz*dz*0.42)*(0.35+0.65*smoothstep(0.0,3.3,y))+max(tN.y,0.0)*0.55*exp(-(dz*dz+d*d)*0.45)+max(-tN.y,0.0)*0.5*exp(-(dz*dz+d*d)*0.9)+az*0.4*smoothstep(0.0,3.3,y); }
if(of>0.0){ pool+=0.10*up; pc=vec3(0.86,0.95,1.0); }
reflectedLight.indirectDiffuse+=material.diffuseColor*(vec3(1.0,0.84,0.66)*0.10*lo+vec3(0.92,0.96,1.0)*0.12*vt+vec3(0.86,0.95,1.0)*0.24*of+pc*pool); if(tN.y>0.7)reflectedLight.indirectSpecular*=2.4; } else {
vec3 lamp=vec3(1.0,0.80,0.56)*0.62*lo+vec3(0.86,0.95,1.0)*0.62*of+vec3(1.0,0.76,0.48)*0.52*vt+vec3(1.0,0.86,0.66)*0.75*max(li,l2);
reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*k+material.diffuseColor*lamp*up; reflectedLight.indirectSpecular*=mix(1.0,k,0.75); } } }
`;
/* reflections in a room are taken from where the surface is, not from the middle of the room */
if (!TOUCH) THREE.ShaderChunk.envmap_physical_pars_fragment = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );', `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
if(envMapIntensity>7.5){ vec3 rP=cameraPosition-vViewPosition*mat3(viewMatrix),RC,RA,RB; if(rP.z>-13.0){RC=vec3(400.0,2.4,9.0);RA=vec3(386.7,0.0,-12.0);RB=vec3(413.3,6.9,26.0);}else if(rP.z>-42.2){RC=vec3(400.0,1.8,-28.5);RA=vec3(387.8,0.0,-42.0);RB=vec3(412.2,3.4,-15.0);}else{RC=vec3(400.0,1.8,-52.0);RA=vec3(392.6,0.0,-61.6);RB=vec3(407.4,3.4,-42.4);}
vec3 q=max((RB-rP)/reflectVec,(RA-rP)/reflectVec); reflectVec=normalize(rP+reflectVec*max(0.0,min(min(q.x,q.y),q.z))-RC); }`);
/* the rooms: middle, low corner, high corner. Each one is photographed once at load and its own surfaces mirror that */
const ROOMS = [[[0, 2.4, 9], [-13.3, 0, -12], [13.3, 6.9, 26]], [[0, 1.8, -28.5], [-12.2, 0, -42], [12.2, 3.4, -15]], [[0, 1.8, -52], [-7.4, 0, -61.6], [7.4, 3.4, -42.4]]].map(([c, a, b]) => ({ c, a, b, mats: new Map() }));
const _rb = new THREE.Box3(), _rc = new V3();
function roomMats(G) { if (TOUCH) return; G.updateMatrixWorld(true); G.traverse(o => { if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.transparent) return; for (let p = o; p; p = p.parent) if (p.userData.dyn) return; _rb.setFromObject(o).getCenter(_rc); _rc.x -= OX;
    const r = ROOMS.find(r => ['x', 'y', 'z'].every((k, i) => _rc[k] > r.a[i] - 0.45 && _rc[k] < r.b[i] + 0.45)); if (!r) return; let m = r.mats.get(o.material); if (!m) { m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; r.mats.set(o.material, m) } o.material = m }) }
/* the photographs are taken once, by tools/rooms.mjs (?rooms=1), and shipped as pictures: taking them at load cost ten seconds of shader building. Run it again, twice, after changing a room: the second go sees the first one's reflections */
const RK = 8, SHOOT = /[?&]rooms=1/.test(location.search);
async function roomPhotos() { if (TOUCH) return; const P = new THREE.PMREMGenerator(R);
  await Promise.all(ROOMS.map(async (r, i) => { const im = await fetch(`assets/tower/tex/room${i}.webp`).then(q => q.ok ? q.blob() : null).then(b => b && createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(() => null); if (!im) return; const N = im.height;
    const t = new THREE.CubeTexture(Array.from({ length: 6 }, (_, f) => { const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').drawImage(im, f * N, 0, N, N, 0, 0, N, N); return c })); t.colorSpace = THREE.SRGBColorSpace; t.isRenderTargetTexture = true; t.needsUpdate = true; r.env = P.fromCubemap(t).texture; t.dispose(); im.close() })); P.dispose() }
function lendPhotos() { for (const r of ROOMS) if (r.env) for (const m of r.mats.values()) { m.envMap = r.env; m.envMapIntensity = RK } }
function photographRooms() { const E = new THREE.Scene(), par = ROOT.parent, vis = ROOT.visible; ROOT.visible = true; E.environment = ENV; E.environmentIntensity = 0.6; E.add(new THREE.HemisphereLight(0xd8c4c8, 0x6d5a4c, 0.28)); E.add(ROOT); const N = 256, tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; showZones('A', 'B'); const out = [];
  ROOMS.forEach((r, i) => { const rt = new THREE.WebGLCubeRenderTarget(N, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.1, 220, rt); E.add(cc); cc.position.set(OX + r.c[0], r.c[1], r.c[2]); cc.update(R, E);
    const h = new Uint16Array(N * N * 4), c = document.createElement('canvas'); c.width = N * 6; c.height = N; const g = c.getContext('2d'); for (let f = 0; f < 6; f++) { R.readRenderTargetPixels(rt, 0, 0, N, N, h, f); const I = g.createImageData(N, N); for (let k = 0; k < N * N * 4; k++) { const v = Math.min(1, THREE.DataUtils.fromHalfFloat(h[k]) / RK); I.data[k] = k % 4 === 3 ? 255 : 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) + 0.5 } g.putImageData(I, f * N, 0) } out[i] = c.toDataURL('image/png'); E.remove(cc); rt.dispose() });
  window.__rooms = out; R.toneMapping = tm; par ? par.add(ROOT) : ROOT.removeFromParent(); ROOT.visible = vis }
const TEX = ['stone', 'stonewall', 'darkstone', 'panel', 'wood', 'carpet', 'plaster', 'gravel', 'roofconc', 'brushed', 'marble', 'walnut', 'carpettile', 'fac_a', 'fac_b', 'fac_c', 'fac_d', 'fac_e'], FLAT = ['liftdoor', 'vaultbox', 'ceiling', 'ceiling_e', 'signs', 'helipad', 'screens', 'sky', 'art', 'rotor'];
const PROPS = ['heli', 'armchair', 'lowtable', 'plant', 'plant_tall', 'desk', 'drawers', 'sideboard', 'cctv', 'extinguisher', 'duct', 'alarm', 'wetfloor', 'aircon', 'ductround', 'planter', 'flood'];
async function loadAll() { const TL = new THREE.TextureLoader(), t1 = (n, srgb) => TL.loadAsync('assets/tower/tex/' + (n === 'sky' ? 'skyb' : n) + '.webp').then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TX['t_' + n] = t }, () => null);
  await Promise.all([...TEX.map(n => t1(n, true)), ...FLAT.map(n => t1(n, true)), ...(TOUCH ? [] : [...TEX.filter(n => !/^(marble|walnut|carpettile)$/.test(n)).flatMap(n => [n + '_n', n + '_r']), 'walnut_n', 'vaultbox_n', 'vaultbox_r', 'heli1_n', 'heli1_r', 'heli2_n', 'heli2_r'].map(n => t1(n, false))), ...PROPS.map(k => opt('assets/tower/props/' + k + '.glb', true).then(g => { M['t_' + k] = g }))]);
  for (const [k, l] of [['stone', ['stone', 'stonewall', 'darkstone', 'plaster', 'gravel', 'roofconc', 'marble']], ['wood', ['panel', 'wood', 'walnut', 'carpet', 'carpettile']]]) for (const n of l) if (TX['t_' + n]) TX['t_' + n].userData.sf = k;   /* what a bullet hits */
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
  monitor(x - 0.45, z + 0.36, 1); monitor(x + 0.35, z + 0.36, 1); monitor(x - 0.3, z - 0.36, -1); clutter(x, z); addBox(OX + x, z, 1.05, 1.0, 0, 0.82).m = 'wood'; addBox(OX + x, z, 1.05, 0.05, 0, 1.3).m = 'wood' }
/* what a desk collects: keyboards, paper, folders, a mug */
let clN = 3; function clutter(x, z) { const q = () => (clN = clN * 16807 % 2147483647) / 2147483647, pl = KIT.mat('steel', { c: 0x25272b, r: 0.6 }), pa = KIT.mat('conc', { c: 0xf0eee6, r: 0.95 }), C = [0x9a2f2c, 0x2f5f8a, 0xc9a23a, 0x3f7a58]; for (const [a, b] of [[-0.45, 0.72], [0.35, 0.72], [-0.3, -0.72]]) box(x + a - 0.2, x + a + 0.2, 0.785, 0.805, z + b - 0.065, z + b + 0.065, pl);
  for (let i = 0; i < 5; i++) { const X = x + (q() - 0.5) * 1.7, Z = z + (i % 2 ? 1 : -1) * (0.45 + q() * 0.4), h = 0.01 + q() * 0.05; if (i < 3) box(X - 0.105, X + 0.105, 0.785, 0.785 + h, Z - 0.148, Z + 0.148, pa); else if (i === 3) box(X - 0.12, X + 0.12, 0.785, 0.815, Z - 0.16, Z + 0.16, KIT.mat('conc', { c: C[(q() * 4) | 0], r: 0.7 })); else cyl(X, Z, 0.04, 0.785, 0.88, KIT.mat('conc', { c: C[(q() * 4) | 0], r: 0.35 }), 1, 1, 16) } }
/* the vault's two steel doors, standing open on the trading floor side: stepped edges, locking bolts, a spoked wheel */
function vaultDoors(brass, br) { const st = mt('brushed', { c: 0xb8bec6, r: 0.36, m: 0.85 }), dk = KIT.mat('steel', { c: 0x3a3e44, r: 0.5, m: 0.6 }), pr = KIT.use(new THREE.Group()); KIT.use(pr);
  for (const s of [-1, 1]) { const G = new THREE.Group(), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o }, bx = (w, h, d, x, y, z, m) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x * s, y, z); KIT.metricUV(g, 2); return add(g, m) }, cy = (r, l, x, y, z, m, ax, n = 24) => { const g = new THREE.CylinderGeometry(r, r, l, n); if (ax === 'x') g.rotateZ(Math.PI / 2); else if (ax === 'z') g.rotateX(Math.PI / 2); g.translate(x * s, y, z); return add(g, m) };
    bx(1.8, 2.52, 0.16, 0.92, 1.3, 0.08, st); bx(1.64, 2.36, 0.12, 0.92, 1.3, 0.22, st); bx(1.48, 2.2, 0.05, 0.92, 1.3, 0.30, dk); for (const y of [0.35, 0.85, 1.35, 1.85, 2.3]) { cy(0.045, 0.34, 1.8, y, 0.2, brass, 'x'); cy(0.03, 1.2, 0.95, y, 0.335, st, 'x', 12) } for (const y of [0.5, 2.1]) cy(0.08, 0.36, 0.0, y, 0.08, dk, 'y');
    const t = new THREE.TorusGeometry(0.34, 0.025, 12, 40); t.translate(0.98 * s, 1.3, 0.48); add(t, brass); cy(0.07, 0.22, 0.98, 1.3, 0.42, brass, 'z'); for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(0.016, 0.016, 0.42, 10); g.translate(0, 0.21, 0); g.rotateZ(i * 6.283 / 5); g.translate(0.98 * s, 1.3, 0.48); add(g, brass) } for (const y of [1.75]) cy(0.09, 0.05, 0.98, y, 0.35, brass, 'z', 32);
    G.position.set(OX + s * 1.95, 0, -41.98); G.rotation.y = -s * 1.15; cur.add(G); addBox(OX + s * 2.35, -41.2, 0.25, 0.8, 0, 2.5).m = 'metal' } }
/* a stone planter with real plants: waist-high cover */
function planter(x, z, w = 3, d = 1, plants = 2) { const m = mt('stonewall', { c: 0xd8d0c4 }); box(x - w / 2, x + w / 2, 0, 0.82, z - d / 2, z + d / 2, m, 2.4, 2.4, { col: 0.9 }); box(x - w / 2 - 0.05, x + w / 2 + 0.05, 0.82, 0.9, z - d / 2 - 0.05, z + d / 2 + 0.05, mt('darkstone', { r: 0.5 }), 2); box(x - w / 2 + 0.12, x + w / 2 - 0.12, 0.9, 0.905, z - d / 2 + 0.12, z + d / 2 - 0.12, KIT.mat('t_gravel', { c: 0x5a4a38 }), 1, 1, { cast: false });
  for (let i = 0; i < plants; i++) put('plant', x + (i - (plants - 1) / 2) * (w / plants), z, i * 2.1, { h: 0.85, y: 0.62 }) }
function column(x, z, h, y0 = 0) { const m = mt('stonewall', { r: 0.6 }), d = mt('marble', { r: 0.22 }), b = mt('brushed', { c: 0xe6bc74, r: 0.4, m: 0.75 }); cyl(x, z, 0.46, y0, y0 + h, m, 2.9, 4.2, 40); cyl(x, z, 0.62, y0, y0 + 0.3, d, 2, 2, 40); cyl(x, z, 0.5, y0 + 0.3, y0 + 0.38, b, 2, 2, 40); cyl(x, z, 0.485, y0 + 1.14, y0 + 1.2, b, 2, 2, 40);
  cyl(x, z, 0.5, y0 + h - 0.62, y0 + h - 0.56, b, 2, 2, 40); cyl(x, z, 0.52, y0 + h - 0.32, y0 + h, d, 2, 2, 40, { rt: 0.72 }); addBox(OX + x, z, 0.46, 0.46, 0, h).m = 'stone' }
/* a framed print on a wall that faces dx (+1 / -1 along x) or +z (0): 0 to 3 picks the picture */
let ARTM = null; function art(i, w, x, y, z, dx) { const b = mt('brushed', { c: 0xe6bc74, r: 0.4, m: 0.75 }), t = 0.06, h = w; const f = (a0, a1, y0, y1, d0, d1, m) => dx ? box(x + Math.min(d0 * dx, d1 * dx), x + Math.max(d0 * dx, d1 * dx), y0, y1, z + a0, z + a1, m) : box(x + a0, x + a1, y0, y1, z + d0, z + d1, m);
  f(-w / 2 - t, w / 2 + t, y - h / 2 - t, y - h / 2, 0, 0.07, b); f(-w / 2 - t, w / 2 + t, y + h / 2, y + h / 2 + t, 0, 0.07, b); f(-w / 2 - t, -w / 2, y - h / 2, y + h / 2, 0, 0.07, b); f(w / 2, w / 2 + t, y - h / 2, y + h / 2, 0, 0.07, b);
  ARTM ||= new THREE.MeshStandardMaterial({ map: TX.t_art, roughness: 0.25 }); const g = quadUV(new THREE.PlaneGeometry(w, h), [(i % 2) * 512 + 3, (i >> 1) * 512 + 3, (i % 2) * 512 + 509, (i >> 1) * 512 + 509], 1024); if (dx) g.rotateY(dx * Math.PI / 2); g.translate(OX + x + (dx ? dx * 0.03 : 0), y, z + (dx ? 0 : 0.03)); KIT.add(g, ARTM, false) }
/* bars of bullion, stacked crosswise */
function gold(x, y, z, n, rows = 3) { const m = mt('brushed', { c: 0xffc04a, r: 0.3, m: 0.95 }); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(0.044, 0.06, 0.24, 4, 1); g.rotateY(Math.PI / 4); g.rotateX(Math.PI / 2); g.scale(1, 0.62, 1); if (r % 2) g.rotateY(Math.PI / 2); const o = (i - (n - 1) / 2) * 0.1; g.translate(OX + x + (r % 2 ? 0 : o), y + 0.027 + r * 0.056, z + (r % 2 ? o : 0)); KIT.add(g, m) } }
/* bundled notes */
function cash(x, y, z, a, b, c) { const m = KIT.mat('conc', { c: 0x9fb38a, r: 0.9 }), w = KIT.mat('conc', { c: 0xe8dfc4, r: 0.8 }); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c - ((i + j) % 2); k++) { const X = x + (i - (a - 1) / 2) * 0.17, Z = z + (j - (b - 1) / 2) * 0.085, Y = y + k * 0.031; box(X - 0.08, X + 0.08, Y, Y + 0.03, Z - 0.036, Z + 0.036, m); box(X - 0.018, X + 0.018, Y - 0.0005, Y + 0.0315, Z - 0.0365, Z + 0.0365, w) } }

// ---------- 0.11.0 (Jacob: "smash through a roof window?"): the lobby's skylight, eight panes that break under the men on ropes ----------
const SKYP = []; let SHARD = null;
function skylight(x0, x1, z0, z1, brass, plas) { const nx = 4, nz = 2, w = (x1 - x0) / nx, d = (z1 - z0) / nz, m = new THREE.MeshStandardMaterial({ color: 0xbfd8e2, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.42, emissive: 0xffe6c4, emissiveIntensity: 0.32, envMapIntensity: 2, depthWrite: false, side: THREE.DoubleSide });
  for (const [a, b, c, e] of [[x0 - 0.14, x0, z0 - 0.14, z1 + 0.14], [x1, x1 + 0.14, z0 - 0.14, z1 + 0.14], [x0, x1, z0 - 0.14, z0], [x0, x1, z1, z1 + 0.14]]) { box(a, b, 6.82, 6.98, c, e, brass); box(a, b, 7.1, 7.76, c, e, plas) }
  for (let i = 1; i < nx; i++) box(x0 + i * w - 0.03, x0 + i * w + 0.03, 6.86, 6.98, z0, z1, brass); box(x0, x1, 6.86, 6.98, (z0 + z1) / 2 - 0.03, (z0 + z1) / 2 + 0.03, brass);
  glow(x0, x1, 7.72, 7.74, z0, z1, 0xffe9cc, 2.6);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, d - 0.06), m); o.rotation.x = Math.PI / 2; o.position.set(OX + x0 + (i + 0.5) * w, 6.92, z0 + (j + 0.5) * d); o.userData.dyn = true; o.renderOrder = 2; cur.add(o); SKYP.push(o) }
  /* daylight falling through it */
  const g = document.createElement('canvas'); g.width = 64; g.height = 128; const c = g.getContext('2d'), I = c.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const k = (y * 64 + x) * 4, u = Math.sin((x + 0.5) / 64 * Math.PI) ** 1.5 * (1 - y / 128) ** 1.6; I.data[k] = I.data[k + 1] = I.data[k + 2] = 255 * u; I.data[k + 3] = 255 } c.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(g), bm = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1, 0.88, 0.68).multiplyScalar(0.16), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const [z, W0] of [[z1 - 0.5, 7.4], [(z0 + z1) / 2, 6.6]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(W0, z > z1 - 1 ? 6.7 : 3.2), bm); o.position.set(OX, z > z1 - 1 ? 3.45 : 5.2, z); o.userData.dyn = true; o.renderOrder = 3; cur.add(o) } }
function shards() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.35, 0.5, 0, -0.2, -0.05, 0, 0.55], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0xd4ecf4, roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 3, emissive: 0x9fc4d4, emissiveIntensity: 0.34 }), 340); im.count = 0; im.frustumCulled = false; im.renderOrder = 3; ROOT.add(im); return { im, C: [], o: new THREE.Object3D() } }
export function smashSky(i, x, z) { const p = SKYP.filter(o => o.visible).sort((a, b) => Math.hypot(a.position.x - x, a.position.z - z) - Math.hypot(b.position.x - x, b.position.z - z))[0]; if (!p) return; p.visible = false; SHARD ||= shards();
  for (let k = 0; k < 170; k++) { if (SHARD.C.length >= 340) SHARD.C.shift(); const u = rnd(-0.75, 0.75), v = rnd(-1, 1), big = k < 48; SHARD.C.push({ x: p.position.x + u, y: 6.92, z: p.position.z + v, vx: u * rnd(0.6, 2.2), vy: rnd(-3.5, 0.4), vz: v * rnd(0.3, 1.4) + rnd(0, 1.6), a: rnd(0, 6), b: rnd(0, 6), wa: rnd(-11, 11), wb: rnd(-11, 11), s: big ? rnd(0.3, 0.62) : rnd(0.07, 0.2), t: 0 }) } }
function stepShards(dt) { const S0 = SHARD; if (!S0) return; if (!S0.C.length) { S0.im.count = 0; return } let n = 0; const o = S0.o; for (let i = S0.C.length - 1; i >= 0; i--) if (S0.C[i].t > 7) S0.C.splice(i, 1);
  for (const c of S0.C) { c.t += dt; if (!c.rest) { c.vy -= 9.8 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.wa * dt; c.b += c.wb * dt; const f = c.z < -5.5 ? 3.62 : 0.03; if (c.y < f && c.vy < 0) { c.y = f; if (c.s > 0.17) c.s *= 0.55; c.vy *= -0.24; c.vx = c.vx * 0.6 + rnd(-0.5, 0.5); c.vz = c.vz * 0.6 + rnd(-0.5, 0.5); if (Math.abs(c.vy) < 0.5) { c.rest = true; c.a = 0 } } }
    o.position.set(OX * 0 + c.x, c.y, c.z); o.rotation.set(c.rest ? 0 : c.a, c.b, 0); o.scale.setScalar(c.s * (c.t > 6 ? 7 - c.t : 1)); o.updateMatrix(); S0.im.setMatrixAt(n++, o.matrix) } S0.im.count = n; S0.im.instanceMatrix.needsUpdate = true }
/* the rotors: how much of the blades shows (0 to 1), and how strong the smear is */
const ROT = { u: [], d: [] };
export function towerRotor(b, a) { for (const r of ROT.u) { r.hub.getWorldPosition(r.uHub.value); r.uB.value = b } for (const d of ROT.d) { d.material.opacity = a; if (d.userData.back) d.rotation[d.userData.ax] += 0.61 } }
function rotors() { for (const [k, ax, r0] of [['main', 'y', 1.1], ['tail', 'x', 0.22]]) { const h = HELI[k]; if (!h) continue; const uHub = { value: new V3() }, uB = { value: 1 }; const uR = { value: r0 }; ROT.u.push({ hub: h, uHub, uB }); h.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(h).getSize(new V3()), D = Math.max(s.x, s.y, s.z);
    h.traverse(o => { if (!o.isMesh) return; const m = o.material; m.transparent = true; m.onBeforeCompile = q => { q.uniforms.uHub = uHub; q.uniforms.uB = uB; q.uniforms.uR = uR; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHW=(modelMatrix*vec4(position,1.0)).xyz;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHW;uniform vec3 uHub;uniform float uB;uniform float uR;').replace('#include <alphatest_fragment>', `diffuseColor.a*=mix(1.0,uB,smoothstep(uR,uR*1.7,distance(vHW,uHub)));\n#include <alphatest_fragment>`) }; m.customProgramCacheKey = () => 'rotor' });
    for (const back of [0, 1]) { const g = new THREE.PlaneGeometry(D * 1.02, D * 1.02); if (ax === 'y') g.rotateX(-Math.PI / 2); else g.rotateY(Math.PI / 2); const d = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: TX.t_rotor, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0x6e6a66 })); d.userData = { back, ax, dyn: true }; d.renderOrder = 4; d.position[ax] = back * 0.03 + (ax === 'y' ? s.y * 0.2 : 0); h.add(d); ROT.d.push(d) } } }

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
  if (ROOT) return ROOT; await buildHarbor(); await Promise.all([loadAll(), roomPhotos()]);
  GLASS = new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.16, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  SGN = new THREE.MeshStandardMaterial({ map: TX.t_signs, roughness: 0.45, metalness: 0.15, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  SCR = new THREE.MeshBasicMaterial({ map: TX.t_screens, color: new THREE.Color(1.5, 1.5, 1.5) });
  ST.lv = 'tower'; let prev = null;
  const { out, st } = levelBuild(() => {
    ROOT = new THREE.Group(); ROOT.name = 'level-tower'; prev = KIT.use(ROOT); W.lampHeads = []; W.fires = []; W.climb = [];
    for (const k of ['A', 'B', 'C', 'city']) { ZN[k] = new THREE.Group(); ZN[k].name = k; ROOT.add(ZN[k]) }
    const stone = mt('stone', { r: 0.9 }), sw = mt('stonewall', { r: 0.8 }), dark = mt('darkstone', { r: 0.7 }), pan = mt('panel', { r: 0.7 }), wood = mt('wood', { r: 0.7 }), plas = mt('plaster'), br = mt('brushed', { r: 0.5, m: 0.6 }), brass = mt('brushed', { c: 0xe6bc74, r: 0.4, m: 0.75 }), steel = KIT.mat('steel', { r: 0.6, m: 0.3 }), blk = KIT.mat('steel', { c: 0x2a2c30, r: 0.55, m: 0.3 });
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
    const mar = mt('marble', { r: 0.2 }), wal = mt('walnut', { r: 0.42 }); floor(-13.3, 13.3, -12, 26, 0.004, mt('stone', { r: 0.62, nk: 0.5 }), 7.2);
    /* a marble border with brass lines round the runner, and a deep blue runner with a gold edge */
    for (const s of [-1, 1]) { floor(Math.min(s * 2.0, s * 2.7), Math.max(s * 2.0, s * 2.7), -11.6, 25.4, 0.010, mar, 2.4); for (const x of [1.96, 2.7]) floor(s * x - 0.02, s * x + 0.02, -11.6, 25.4, 0.013, brass, 2); floor(s * 1.56 - 0.035, s * 1.56 + 0.035, -11.6, 25.4, 0.018, KIT.mat('conc', { c: 0xb98a3c, r: 0.9 }), 1); } floor(-1.7, 1.7, -11.6, 25.4, 0.014, mt('carpet', { c: 0x9fb0e0 }), 1.5);
    /* the ceiling, with a glass skylight let into it over the front of the mezzanine */
    { const c = [-3.3, 3.3, -9.2, -4.8]; box(-13.3, 13.3, 6.9, 7.1, c[3], 25.6, plas, 3); box(-13.3, 13.3, 6.9, 7.1, -12, c[2], plas, 3); box(-13.3, c[0], 6.9, 7.1, c[2], c[3], plas, 3); box(c[1], 13.3, 6.9, 7.1, c[2], c[3], plas, 3); skylight(...c, brass, plas) }
    for (const s of [-1, 1]) { box(s * 13.45 - 0.15, s * 13.45 + 0.15, 0, 7, -12, 25.6, mt('stonewall', { r: 0.7, c: 0xf4eee6 }), 5.4, 5.4, { col: 7 }); box(s * 13.26 - 0.05, s * 13.26 + 0.05, 0.22, 1.15, -12, 25.6, wal, 2.4, 0.93, { v0: 0.22 }); box(s * 13.24 - 0.08, s * 13.24 + 0.08, 0, 0.22, -12, 25.6, mar, 2); box(s * 13.23 - 0.08, s * 13.23 + 0.08, 1.15, 1.22, -12, 25.6, brass); box(s * 13.2 - 0.12, s * 13.2 + 0.12, 6.5, 6.9, -12, 25.6, wal, 2.4);
      /* stone piers with a brass up-and-down light on each, and the bank's own photographs between them */
      for (const z of [24, 16, 8, 0]) { box(s * 13.16 - 0.16, s * 13.16 + 0.16, 1.22, 6.5, z - 0.55, z + 0.55, mt('stonewall', { r: 0.6, c: 0xe2d8ca }), 5.4); cyl(s * 12.86, z, 0.1, 2.5, 3.0, brass, 1, 1, 20); glow(s * 12.86 - 0.07, s * 12.86 + 0.07, 3.0, 3.012, z - 0.07, z + 0.07, 0xffdca0, 4); glow(s * 12.86 - 0.07, s * 12.86 + 0.07, 2.488, 2.5, z - 0.07, z + 0.07, 0xffdca0, 4) }
      art(s > 0 ? 0 : 1, 2.3, s * 13.3, 3.5, 20, -s); art(s > 0 ? 3 : 2, 2.3, s * 13.3, 3.5, 4, -s); art(s > 0 ? 1 : 0, 2.3, s * 13.3, 3.5, -4.0, -s);
      for (const z of [20, 12, 4]) { column(s * 6.6, z, 6.9); put('plant_tall', s * 12.2, z - 3.4, z, { h: 2.1 }) }
      glow(s * 9.9 - 0.12, s * 9.9 + 0.12, 6.84, 6.9, -5, 24.6, 0xffe0b2, 2.6); glow(s * 3.4 - 0.12, s * 3.4 + 0.12, 6.84, 6.9, -5, 24.6, 0xffe0b2, 2.6);
      put('armchair', s * 10.2, 17.4, -s * 0.9, { h: 0.95, box: 0.8 }); put('armchair', s * 10.4, 14.4, -s * 2.1, { h: 0.95, box: 0.8 }); put('lowtable', s * 9.2, 15.9, 0.2, {}); }
    for (let z = 23; z > -5; z -= 4.6) box(-13.3, 13.3, 6.52, 6.9, z - 0.17, z + 0.17, wal, 0.76, 2.4); for (const x of [-6.6, 0, 6.6]) box(x - 0.17, x + 0.17, 6.58, 6.9, -4.6, 25.6, wal, 2.4);
    const desk = (x0, x1, z) => { box(x0, x1, 0.14, 1.06, z - 0.4, z + 0.4, wal, 2.15, 0.92, { col: 1.15, v0: 0.14 }); box(x0 - 0.02, x1 + 0.02, 0, 0.14, z - 0.42, z + 0.42, mar, 2); box(x0 - 0.12, x1 + 0.12, 1.08, 1.16, z - 0.52, z + 0.54, mar, 2.2); box(x0, x1, 0.14, 0.17, z + 0.4, z + 0.42, brass); for (let i = 0; i <= 4; i++) { const x = x0 + (x1 - x0) * i / 4; box(x - 0.02, x + 0.02, 0.14, 1.04, z + 0.4, z + 0.425, brass) } glow(x0 + 0.1, x1 - 0.1, 1.045, 1.065, z + 0.41, z + 0.43, 0xffd79a, 2) };
    desk(2.6, 6.9, 7.2); desk(-6.9, -2.6, 7.2); sign('recep', 1.5, 4.75, 0.66, 7.63); monitor(4.0, 7.0, -1); monitor(5.6, 7.0, -1); put('wetfloor', 3.4, 14.6, 0.5, {}); for (const s of [-1, 1]) for (const z of [13.2, 11.4, 9.6]) { cyl(s * 2.35, z, 0.16, 0.01, 0.035, brass, 1, 1, 24); cyl(s * 2.35, z, 0.026, 0.03, 0.96, brass, 1, 1, 12); cyl(s * 2.35, z, 0.045, 0.94, 1.0, brass, 1, 1, 16); if (z > 10) { let p = null; for (let i = 0; i <= 10; i++) { const u = i / 10, q = new V3(OX + s * 2.35, 0.9 - 0.95 * u * (1 - u), z - 1.8 * u); if (p) KIT.beam(p, q, 0.032, KIT.mat('conc', { c: 0x5a1020, r: 0.95 })); p = q } } }
    box(-13.3, 13.3, 3.3, 3.6, -12, -5.6, plas, 3); box(-13.3, 13.3, 3.24, 3.3, -12, -5.6, plas, 3, 3, { cast: false }); /* the gallery front: a marble band, walnut boards between brass fins, a brass rail */ box(-13.3, 13.3, 3.14, 3.42, -5.66, -5.46, mar, 2.2); box(-13.3, 13.3, 3.42, 4.4, -5.6, -5.52, wal, 2.6, 0.98, { v0: 3.42 }); for (let i = -10; i <= 10; i++) box(i * 1.3 - 0.022, i * 1.3 + 0.022, 3.42, 4.4, -5.52, -5.47, brass, 1); box(-13.3, 13.3, 4.4, 4.5, -5.68, -5.42, brass, 2); for (const x of [-9, -4.4, 4.4, 9]) glow(x - 0.3, x + 0.3, 3.215, 3.235, -9.3, -8.7, 0xffe0b2, 2.6);
    for (const x of [-9.8, 9.8]) column(x, -5.9, 3.2);
    { const y1 = 6.9; box(-13.3, -1.55, 0, 3.3, -12.4, -12, wal, 3.3, 3.3, { col: 7 }); box(1.55, 13.3, 0, 3.3, -12.4, -12, wal, 3.3, 3.3, { col: 7 }); box(-1.55, 1.55, 2.75, 3.3, -12.4, -12, wal, 3.3); box(-13.3, 13.3, 3.3, y1, -12.4, -12, mt('stonewall', { r: 0.7, c: 0xf4eee6 }), 5.4); /* marble round each lift, a skirting, brass lines */ for (const x of [-6, 0, 6]) { for (const s of [-1, 1]) box(x + s * 1.86 - 0.34, x + s * 1.86 + 0.34, 0, 3.24, -12, -11.9, mar, 2.2); box(x - 1.52, x + 1.52, 2.76, 3.24, -12, -11.9, mar, 2.2) } for (const [a, b] of [[-13.3, -8.2], [-3.8, -2.2], [2.2, 3.8], [8.2, 13.3]]) { box(a, b, 0, 0.22, -12, -11.94, mar, 2); box(a, b, 0.22, 0.25, -12, -11.93, brass); box(a, b, 2.3, 2.33, -12, -11.97, brass) } art(3, 1.15, -11.2, 1.55, -11.97, 0) }
    for (const x of [-6, 6]) { box(x - 1.42, x + 1.42, 0, 2.7, -12, -11.93, brass, 2); const g = new THREE.PlaneGeometry(2.6, 2.5); g.translate(OX + x, 1.25, -11.92); KIT.add(g, mt('liftdoor', { r: 0.42, m: 0.6 }), false); sign('nL', 0.42, x, 3.0, -11.88) } sign('nL', 0.42, 0, 3.02, -11.88); sign('trust', 8, 0, 5.5, -11.95); sign('exit', 0.8, 12, 2.5, -11.95);
    KIT.door('lob_l', OX - 13.29, 0, 10.6, Math.PI / 2, 1.05, 2.15); KIT.door('lob_r', OX + 13.29, 0, 10.6, -Math.PI / 2, 1.05, 2.15); KIT.door('mez_l', OX - 9.6, 3.6, -11.99, 0, 1.05, 2.15); KIT.door('mez_r', OX + 9.6, 3.6, -11.99, 0, 1.05, 2.15);
    KIT.firstAid(OX + 11.6, 1.5, -11.7); put('extinguisher', -11.6, -11.7, 0, { h: 0.55, y: 0.9 });
    lift('up1', -12.4, -15, ROOT, 'A', 'B');

    // ================= zone B: floor 41, the trading floor and the vault =================
    zone(ZN.B); const wall = (x0, x1, z0, z1, m = plas, y0 = 0, y1 = 3.4, col = 4) => box(x0, x1, y0, y1, z0, z1, m, 2.4, 2.4, y0 ? {} : { col });
    floor(-12.2, 12.2, -42, -15, 0.004, mt('carpettile', { r: 0.95 }), 4.8); const ceil = mt('ceiling', { r: 0.95 }); if (ceil.emissiveMap === null) { ceil.emissive = new THREE.Color(0.55, 0.55, 0.55); ceil.emissiveMap = TX.t_ceiling; ceil.emissiveMap = TX.t_ceiling_e; ceil.emissiveIntensity = 4.4 }
    box(-12.4, 12.4, 3.4, 3.7, -42.2, -15, ceil, 2.4); wall(-12.4, -1.55, -15, -14.8, plas); wall(1.55, 12.4, -15, -14.8, plas); wall(-1.55, 1.55, -15, -14.8, plas, 2.75);
    for (const s of [-1, 1]) { box(s * 12.2 - 0.12, s * 12.2 + 0.12, 0, 0.5, -42, -15, plas, 2, 2, { col: 0.5 }); box(s * 12.2 - 0.16, s * 12.2 + 0.16, 0.5, 0.56, -42, -15, br); box(s * 12.2 - 0.12, s * 12.2 + 0.12, 3.05, 3.4, -42, -15, plas, 2); for (let z = -42; z <= -15; z += 2.7) box(s * 12.2 - 0.07, s * 12.2 + 0.07, 0.5, 3.1, z - 0.06, z + 0.06, blk); pane(27, 2.52, s * 12.2, 1.8, -28.5, Math.PI / 2);
      for (const z of [-20.2, -31.2]) { box(s * 9.9 - 0.35, s * 9.9 + 0.35, 0, 3.4, z - 0.35, z + 0.35, plas, 2, 2, { col: 3.4 }) }
      for (const z of [-24.4, -29.4, -34.6]) { desks(s * 3.7, z); desks(s * 7.4, z) } put('plant', s * 11.2, -16.2, 1, { h: 1.1 }); put('drawers', s * 11, -41.2, 0, { h: 0.9 }); }
    { const wl = (a, b, y0, col) => box(a, b, y0, 3.4, -42.4, -42, mt('walnut', { r: 0.42 }), 3.4, 3.4, col ? { col: 4 } : {}); wl(-12.4, -1.9, 0, 1); wl(1.9, 12.4, 0, 1); wl(-1.9, 1.9, 2.6) } vaultDoors(brass, br); box(-1.95, 1.95, -0.02, 0.022, -42.5, -41.9, brass, 2);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { box(s * (3.4 + i * 1.75) - 0.86, s * (3.4 + i * 1.75) + 0.86, 2.18, 3.22, -42, -41.9, blk); screen(1.62, 0.96, s * (3.4 + i * 1.75), 2.7, -41.89) } sign('vault', 1.7, 0, 3.0, -41.98); sign('floor', 2.2, 0, 3.05, -24.0); box(-1.15, 1.15, 2.74, 3.36, -24.06, -24.02, blk);
    KIT.door('off_l', OX - 9.6, 0, -41.99, 0, 1.05, 2.15); KIT.door('off_r', OX + 9.6, 0, -41.99, 0, 1.05, 2.15); put('alarm', -2.3, -41.95, 0, { h: 0.22, y: 1.6, cast: false }); KIT.fuel('propane', OX + 9.6, -27.2, 0.3);
    /* the vault: box doors floor to ceiling, a steel gate frame, the haul on trolleys */
    const bx = mt('vaultbox', { r: 0.9, m: 0.72, nk: 1.3 }), stl = mt('brushed', { c: 0x9aa2ac, r: 0.4, m: 0.8 }); floor(-7.4, 7.4, -61.6, -42.4, 0.004, mt('stone', { r: 0.4, c: 0x6a717d, nk: 0.5 }), 7.2); for (const s of [-1, 1]) { floor(s * 6.75 - 0.6, s * 6.75 + 0.6, -61.6, -42.4, 0.009, mt('marble', { r: 0.2 }), 2.4); floor(s * 6.13 - 0.02, s * 6.13 + 0.02, -61.6, -42.4, 0.012, brass, 2) } box(-7.6, 7.6, 3.4, 3.7, -61.8, -42.4, plas, 3);
    for (let z = -43.4; z > -61; z -= 2.6) box(-7.5, 7.5, 3.22, 3.4, z - 0.1, z + 0.1, stl, 2); for (const x of [-5.6, 0, 5.6]) box(x - 0.1, x + 0.1, 3.26, 3.4, -61.6, -42.4, stl, 2);
    for (const s of [-1, 1]) { box(s * 7.5 - 0.1, s * 7.5 + 0.1, 0, 3.4, -61.6, -42.4, bx, 3.4, 3.4, { col: 4, v0: 0 }); for (const z of [-45, -50.2, -55.4]) { glow(s * 3.6 - 0.9, s * 3.6 + 0.9, 3.17, 3.2, z - 0.1, z + 0.1, 0xffe2b4, 3.4); box(s * 3.6 - 0.98, s * 3.6 + 0.98, 3.2, 3.26, z - 0.18, z + 0.18, stl); } box(s * 7.35 - 0.06, s * 7.35 + 0.06, 0, 0.14, -61.6, -42.4, brass) }
    for (const z of [-47.6, -53.4, -59]) for (const s of [-1, 1]) box(s * 7.2 - 0.22, s * 7.2 + 0.22, 0, 3.4, z - 0.22, z + 0.22, stl, 2);
    box(-7.6, -1.55, 0, 3.4, -61.8, -61.6, bx, 3.4, 3.4, { col: 4 }); box(1.55, 7.6, 0, 3.4, -61.8, -61.6, bx, 3.4, 3.4, { col: 4 }); wall(-1.55, 1.55, -61.8, -61.6, stl, 2.75); sign('roof', 1.6, 0, 3.0, -61.58);
    for (const s of [-1, 1]) { box(s * 2.0 - 0.14, s * 2.0 + 0.14, 0, 3.4, -42.9, -42.4, brass, 1); }
    for (const [x, z, k] of [[-3.6, -50.4, 0], [3.4, -49.2, 1], [-3.2, -56.2, 1], [3.8, -56.6, 0]]) { /* counting tables: a steel cabinet under a marble top, with the haul laid out on them */
      box(x - 0.98, x + 0.98, 0.1, 0.9, z - 0.4, z + 0.4, KIT.mat('steel', { c: 0x4a5058, r: 0.42, m: 0.7 }), 1.6, 1.6, { col: 0.95 }); box(x - 0.94, x + 0.94, 0, 0.1, z - 0.36, z + 0.36, blk); for (let i = 0; i < 4; i++) { const X = x - 0.735 + i * 0.49; box(X - 0.225, X + 0.225, 0.16, 0.84, z + 0.4, z + 0.415, stl, 1); box(X - 0.06, X + 0.06, 0.7, 0.725, z + 0.415, z + 0.44, brass) } box(x - 1.06, x + 1.06, 0.9, 0.97, z - 0.48, z + 0.48, mt('marble', { r: 0.2 }), 2);
      const a = k ? 0.42 : -0.42; KIT.put('armscrate', OX + x + a, z - 0.05, k * 0.3, { len: 0.8, y: 0.97 }); gold(x - a * 0.7, 0.97, z + 0.1, 5, 4); cash(x - a * 1.75, 0.97, z + 0.12, 2, 4, 4) }
    /* bullion on low pallets against the walls */
    for (const [x, z] of [[-6.3, -47.0 + 1.4], [6.3, -51.4], [-6.3, -57.2], [6.3, -57.4]]) { box(x - 0.45, x + 0.45, 0, 0.12, z - 0.6, z + 0.6, KIT.mat('planks', { r: 0.9 }), 1.2); for (const d of [-0.3, 0.3]) for (const e of [-0.2, 0.2]) gold(x + e, 0.12, z + d, 4, d > 0 === e > 0 ? 7 : 5) }
    KIT.door('vlt_l', OX - 4.8, 0, -61.59, 0, 1.05, 2.15); KIT.door('vlt_r', OX + 4.8, 0, -61.59, 0, 1.05, 2.15); KIT.firstAid(OX + 6.6, 1.35, -46.2, -Math.PI / 2);
    lift('up2', -61.8, -64.6, ROOT, 'B', 'C');

    // ================= zone C: the roof =================
    zone(ZN.C); const grv = mt('gravel'), rc = mt('roofconc'), wh = KIT.mat('conc', { c: 0xe8e4da });
    floor(-17, 17, -96, -64.6, 0, grv, 3); floor(-1.6, 1.6, -96, -64.7, 0.02, rc, 3); floor(-17, 17, -124, -96, 0, rc, 4);
    box(-3, 3, 0, 3.6, -64.6, -61.9, wh, 3); for (const s of [-1, 1]) { box(s * 17.2 - 0.2, s * 17.2 + 0.2, -3, 1.05, -124.4, -61, wh, 3, 3, { col: 1.05 }); box(s * 17.2 - 0.27, s * 17.2 + 0.27, 1.05, 1.13, -124.5, -61, br, 2) } box(-17.4, 17.4, -3, 1.05, -124.4, -124, wh, 3, 3, { col: 1.05 }); box(-17.5, 17.5, 1.05, 1.13, -124.5, -123.93, br, 2);
    /* the stair head on the left, plant on the right: ducts, chillers, a water tank on a steel stand */
    box(-14.5, -8.5, 0, 3.1, -86, -80, wh, 3, 3, { col: 3.1 }); box(-14.7, -8.3, 3.1, 3.3, -86.2, -79.8, br, 2); KIT.door('roof', OX - 10.6, 0, -79.99, 0, 1.05, 2.15); sign('roof', 1.5, -10.6, 2.55, -79.96); glow(-12.4, -12.1, 2.3, 2.5, -79.98, -79.9, 0xffd9a0, 2.4);
    for (const [x, z, r] of [[5.2, -74.4, 0], [-4.8, -76.6, 0], [6.6, -81.4, 0], [-5.0, -84.6, 0]]) { box(x - 1.25, x + 1.25, 0, 0.16, z - 0.7, z + 0.7, steel, 2); box(x - 1.15, x + 1.15, 0.16, 1.18, z - 0.6, z + 0.6, br, 1.4, 1.4, { col: 1.2 }); for (let i = 0; i < 6; i++) box(x - 1.05, x + 1.05, 0.28 + i * 0.14, 0.34 + i * 0.14, z + 0.6, z + 0.63, blk); cyl(x - 0.5, z, 0.42, 1.18, 1.26, blk, 1, 1, 20); cyl(x + 0.55, z, 0.42, 1.18, 1.26, blk, 1, 1, 20) }
    box(9.2, 10.4, 0.5, 1.5, -95, -70, br, 2, 2, { col: 1.5 }); for (let z = -94; z < -70; z += 4) { for (const lx of [9.2, 10.24]) { box(lx, lx + 0.16, 0.06, 0.5, z - 0.08, z + 0.08, steel); box(lx - 0.12, lx + 0.28, 0, 0.06, z - 0.2, z + 0.2, steel) } box(9.14, 10.46, 0.46, 1.54, z - 0.05, z + 0.05, steel) }
    { const x = 13.4, z = -88; for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) box(x + a - 0.09, x + a + 0.09, 0, 2.4, z + b - 0.09, z + b + 0.09, blk); cyl(x, z, 1.9, 2.4, 5.4, KIT.mat('planks', { c: 0xb08a66 }), 2, 2, 28); cyl(x, z, 2.05, 5.4, 6.4, blk, 2, 2, 28, { rt: 0.1 }); for (const y of [2.9, 3.9, 4.9]) cyl(x, z, 1.93, y, y + 0.07, steel, 1, 1, 28) }
    cyl(-14.6, -92, 0.12, 0, 9.5, steel, 1, 2, 8, { rt: 0.05 }); glow(-14.68, -14.52, 9.5, 9.7, -92.08, -91.92, 0xff3020, 4); for (const x of [-7, 7]) put('ductround', x * 1.7, -65.4, 0.4, { h: 1.3 });
    /* 0.13.0: the two ways round the roof: gear the gang flew in, and a pump house in front of the water tank */
    for (const [x, z, s] of [[-13.6, -76.4, 1.1], [-8.4, -75.6, 1.1], [11.7, -76.0, 1.1], [15.2, -77.2, 1.1]]) KIT.crate(OX + x, z, s);
    box(11.0, 16.6, 0, 2.8, -84.4, -81, wh, 3, 3, { col: 2.8 }); box(10.8, 16.8, 2.8, 3.0, -84.6, -80.8, br, 2); KIT.door('pump', OX + 13.4, 0, -80.99, 0, 1.05, 2.15); glow(11.7, 12.0, 2.2, 2.4, -80.98, -80.9, 0xffd9a0, 2.4);
    KIT.put('jersey', OX - 2.6, -95.4, 0.1, { len: 1.7, box: true }); KIT.put('jersey', OX + 2.8, -95.0, -0.12, { len: 1.7, box: true }); KIT.fuel('drum_red', OX + 4.4, -82.6); KIT.fuel('drum_red', OX + 3.9, -83.4); KIT.fuel('propane', OX - 3.2, -78.0, 0.3); KIT.firstAid(OX - 7.4, 0, -94.6, 0.3);
    /* the helipad, raised a step, ringed with lamps */
    { cyl(0, -109, 10.6, 0, 0.28, rc, 4, 1, 56); const g = new THREE.CircleGeometry(10.45, 64); g.rotateX(-Math.PI / 2); g.translate(OX, 0.29, -109); KIT.add(g, mt('helipad', { r: 0.8 }), false); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; const x = Math.cos(a) * 10.3, z = -109 + Math.sin(a) * 10.3; cyl(x, z, 0.09, 0.28, 0.4, blk, 1, 1, 10); glow(x - 0.05, x + 0.05, 0.4, 0.47, z - 0.05, z + 0.05, 0x7dffa8, 2.6) } }
    sign('rotor', 1.3, -5.6, 0.62, -123.9);
    /* the boss */
    { const w = KIT.norm('t_heli', false); if (w) { w.name = 'gunship'; w.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); const m = o.material, k = /hull_01/.test(m.name) ? 'heli1' : /hull_02/.test(m.name) && m.map ? 'heli2' : null;
      /* 0.11.0 (Jacob: "improve texture/shading"): it was flat dark paint. Now the panel lines and rivets have relief, worn edges catch the sunset, and the canopy is dark glass that mirrors the sky */
      if (k && !TOUCH) { m.color.setRGB(0.52, 0.56, 0.62); m.normalMap = TX['t_' + k + '_n']; m.normalScale.set(1.5, 1.5); m.roughnessMap = m.metalnessMap = TX['t_' + k + '_r']; m.roughness = 1; m.metalness = 0.85; m.envMap = null; m.userData.k = 1.5 }
      else if (/Glass/.test(m.name)) { m.map = null; m.color.setHex(0x0c1418); m.roughness = 0.05; m.metalness = 0.6; m.emissive.setHex(0x241206) } else { if (m.color) m.color.multiplyScalar(0.5); m.roughness = 0.5; m.metalness = 0.4 } } }); dyn(w); w.visible = false; HELI = { o: w, main: w.getObjectByName('main'), tail: w.getObjectByName('tail') }; rotors(); ZN.C.add(w) } }

    // ================= the city, seen from floor 41 and the roof =================
    zone(ZN.city); let s = 31; const q = () => (s = s * 16807 % 2147483647) / 2147483647, F4 = ['a', 'b', 'c', 'd', 'e'];
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + q() * 0.1, d = 52 + q() * 95, w = 11 + q() * 13, l = 11 + q() * 13, top = -34 + q() * 30 + (q() > 0.86 ? 16 : 0), x = Math.cos(a) * d, z = -62 + Math.sin(a) * (d + 32); if (Math.abs(x) < 30 && z < 10 && z > -132) continue; const n = F4[i % 5]; box(x - w, x + w, -130, top, z - l, z + l, facade(n), 26, 32, { cast: false }); box(x - w * 0.4, x + w * 0.3, top, top + 3 + q() * 3, z - l * 0.4, z + l * 0.4, rc, 3, 3, { cast: false }); box(x - w - 0.3, x + w + 0.3, top - 0.2, top + 0.7, z - l - 0.3, z + l + 0.3, wh, 3, 3, { cast: false }) }
    /* the sky travels with the camera; the haze below the horizon closes the drop to the streets */
    zone(ROOT); { const g = new THREE.Group(), d = new THREE.Mesh(new THREE.SphereGeometry(185, 64, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: TX.t_sky, color: new THREE.Color().setScalar(SKYK), side: THREE.BackSide, fog: false, depthWrite: false })), b = new THREE.Mesh(new THREE.SphereGeometry(185, 48, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: HAZE, side: THREE.BackSide, fog: false, depthWrite: false })); d.rotation.y = SKYRY; d.renderOrder = b.renderOrder = -10; d.userData.dyn = b.userData.dyn = true; g.add(d, b); SKYM = g; ROOT.add(g) }
    addBox(OX, 90, 200, 5, 0, 9); addBox(OX, -170, 200, 5, 0, 9); addBox(OX - 90, -40, 5, 200, 0, 9); addBox(OX + 90, -40, 5, 200, 0, 9);
    return ROOT;
  });
  KIT.use(prev); ST.lv = 'harbor';
  roomMats(ZN.A); roomMats(ZN.B); for (const g of [ZN.A, ZN.B, ZN.C, ZN.city, ...LIFTS.map(l => l.root)]) bake(g, 60);
  out.visible = false; S.add(out); if (!TOUCH) { ENV = envMap(); lendPhotos(); if (SHOOT) photographRooms() } resetTower();
  regLevel('tower', out, st, { hemi: TOUCH ? 1.1 : 0.28, moon: TOUCH ? 2.4 : 4.4, fog: HAZE.getHex(), lamp: { I: 0, R: 1, col: [1, 1, 1] }, day: true, env: ENV, envK: 0.6, sunCol: 0xffc992, sun: [-24, 17, 10], sky: 0xd8c4c8, ground: 0x6d5a4c, near: 60, far: 260,
    rooms: [[-11, 24, 5.6, 0xffd29a, 10], [-41, -16, 2.9, 0xe6f0ff, 7], [-61, -43, 2.9, 0xffc27a, 9]] });
  return out;
}
/* everything on, for the one hidden draw that readies it */
export const showAllTower = () => { SHARD ||= shards(); SHARD.im.count = 1;   /* the glass is drawn once here, so breaking it doesn't stall */ for (const k in ZN) ZN[k].visible = true; if (HELI) HELI.o.visible = true };
export function showZones(...l) { for (const k of ['A', 'B', 'C']) ZN[k].visible = l.includes(k); ZN.city.visible = !l.includes('A') || l.length > 1 }
export function resetTower() { for (const p of SKYP) p.visible = true; if (SHARD) { SHARD.C.length = 0; SHARD.im.count = 0 } for (const l of LIFTS) { l.in = 1; l.out = 0; l.t = -1; l.strip.visible = false; setDoors(l) } if (ZN.A) showZones('A') }
/* every frame. s: the camera's z. Returns true while a lift is carrying the cop (the rail waits) */
export function stepTower(dt, z) { if (SKYM) { SKYM.position.set(cam.position.x, 0, cam.position.z) } let hold = false; stepShards(dt);
  for (const l of LIFTS) { const mid = l.zIn - 1.15;
    if (l.t < 0 && z <= mid + 0.05 && z > l.zOut) { l.t = 0; snd('liftdoor', { vol: 0.8 }) }
    if (l.t < 0 && z < l.zOut) { l.t = 99; l.in = 0; l.out = 1; showZones(l.b); setDoors(l) }   /* QA: jumped past it */
    if (l.t >= 0 && l.t < 90) { const t0 = l.t; l.t += dt; const t = l.t; if (t < 4.3) hold = true;
      l.in = 1 - clamp(t / 0.9, 0, 1) ** 1.5; if (t0 < 1.0 && t >= 1.0) { showZones(l.b); shake(0.16); snd('lifthum', { vol: 0.8 }); l.strip.visible = true } if (t > 1.0 && t < 3.6) { const k = (t * 2.4) % 1; l.strip.position.y = 2.5 - k * 2.5; l.strip.material.opacity = Math.sin(k * Math.PI) } if (t0 < 3.6 && t >= 3.6) { l.strip.visible = false; shake(0.12); snd('liftding', { vol: 0.8 }); snd('liftdoor', { vol: 0.8, delay: 0.25 }) }
      l.out = clamp((t - 3.8) / 0.9, 0, 1); l.out = l.out * l.out * (3 - 2 * l.out); if (t > 5) { l.t = 99; l.in = 0; l.out = 1 } setDoors(l) } }
  return hold }
