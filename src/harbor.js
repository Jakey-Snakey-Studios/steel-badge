// Episode 1, Harbor Run: Port Halcyon's container docks in hard afternoon sun.
// Layout (x east, z south; the rail runs north toward -z): the dock gate (z 34-46), the container yard (z 0-30),
// the loading bay and the warehouse (x -15..15, z -6..-34), then the pier (x -6..6, z -38..-76) with the cargo ship
// Meridian Star moored along its west side (deck at 3.05 m) and open water all round.
// 0.2.0 rebuild: every surface is texture-mapped (assets/harbor/tex, built by tools/harbor_tex.py from CC0 photo
// maps plus our own painted signage); props are CC0 Poly Haven models (assets/harbor/props). No two faces share a
// plane: markings sit 2-3 cm proud with polygon offset, panels and boards stand proud of the walls they hang on.
import { THREE, S, R, cam, glowTex, opt, load, retroTextures, TOUCH, clamp } from './core.js';
import { W, addBox, levelBuild, regLevel, bake } from './world.js';
import { ST, shootable, BURN, prepBurn } from './stage.js';
import { setBottle } from './crooks.js';
import { FXL } from './post.js';
import { rigWheels, curve } from './drive.js';

/* 0.8.0: under a roof the open sky doesn't reach: inside the warehouse the sky's light falls away from the two big doors (every lit material, by
   position; walls are asked from the side they face), so the skylight shafts and the lamps do the lighting there */
if (!TOUCH) THREE.ShaderChunk.lights_fragment_end += `
{ vec3 wN=normalize(normal*mat3(viewMatrix)),wP=cameraPosition-vViewPosition*mat3(viewMatrix)+wN*0.9;
float rd=min(min(15.0-abs(wP.x),8.2-wP.y),min(wP.z+34.0,-6.0-wP.z)),rk=smoothstep(0.0,1.0,rd);
rk*=mix(smoothstep(0.0,9.0,min(wP.z+34.0,-6.0-wP.z))*0.75+0.25,1.0,smoothstep(3.0,7.0,abs(wP.x)));float ra=mix(1.0,0.42,rk);
reflectedLight.indirectDiffuse*=ra;reflectedLight.indirectSpecular*=ra; }
`;

const V3 = THREE.Vector3;
const TEX = ['quay', 'asphalt', 'paint', 'cont_red', 'cont_blue', 'cont_green', 'cont_yellow', 'cont_grey', 'cont_orange', 'wh_wall', 'roof', 'rdoor', 'window', 'signs', 'decals',
  'hull', 'wheel', 'deck', 'planks', 'pallet', 'brick', 'ysteel', 'steel', 'rust', 'quaywall', 'fence', 'grate', 'conc', 'water', 'sky', 'skyline', 'bulwark', 'wh_floor', 'wh_in',
  'crate', 'crate2', 'crate3', 'tank', 'sdoor', 'sky2'];
/* 0.8.0: relief and roughness maps (tools/harbor_pbr.py): one set for all six container colours */
const RELIEF = ['asphalt', 'quay', 'planks', 'brick', 'conc', 'grate', 'roof', 'deck', 'pallet', 'cont', 'wh_wall', 'rdoor', 'steel', 'hull', 'water', 'bulwark', 'wh_floor', 'wh_in'], ROUGH = ['asphalt', 'quay', 'planks', 'brick', 'conc', 'grate', 'roof', 'deck', 'pallet', 'cont', 'wh_wall', 'steel', 'bulwark', 'wh_floor'];
const RELOF = n => /^cont_/.test(n) ? 'cont' : n === 'ysteel' ? 'steel' : n === 'quaywall' ? 'conc' : n === 'wheel' ? 'bulwark' : n;   /* the wheelhouse is the same welded plating as the bulwark */
/* CC0 Poly Haven props, decimated to small GLBs with 128-256 px maps (tools: background Blender) */
const PROPS = ['drum_blue', 'drum_red', 'pcrate', 'ibc', 'propane', 'shelves', 'handtruck', 'lifebuoy', 'buoy', 'powerbox', 'hlamp'];
/* 0.19.0: the ones that stand by the rail, at 512-1024 px with their relief (tools/props2.mjs hd; the same size and turn as the small files, which phones keep) */
const PROPS_HD = ['carton', 'tyre', 'jerry', 'seclight', 'ubox', 'trash', 'generator', 'jersey'];
/* 0.19.0: building kits: a factory front, big flanged pipe and roof unit cut small for here (tools/props2.mjs kit), thin pipe and a roller shutter the other episodes load too */
const KITS = { h_front: 'assets/harbor/props/front.glb', h_pipe: 'assets/harbor/props/pipe.glb', h_roofac: 'assets/harbor/props/roofac.glb', h_pipes: 'assets/point/props/pipes.glb', h_shutter: 'assets/line/props/shutter.glb' };
const TX = {}, M = {}, MC = {}; let ROOT = null;

async function loadAll() {
  const TL = new THREE.TextureLoader(), an = 8;
  await Promise.all([
    ...TEX.map(n => TL.loadAsync('assets/harbor/tex/' + n + '.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; TX[n] = t }, () => null)),
    ...(TOUCH ? [] : [...RELIEF.map(n => n + '_n'), ...ROUGH.map(n => n + '_r')]).map(n => TL.loadAsync('assets/harbor/tex/' + n + '.webp').then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; TX[n] = t }, () => null)),
    ...PROPS.map(k => opt('assets/harbor/props/' + k + '.glb').then(g => { M[k] = g })),
    ...PROPS_HD.map(k => opt('assets/harbor/props/' + k + (TOUCH ? '' : '_hd') + '.glb', !TOUCH).then(g => { M[k] = g })), ...(TOUCH ? [] : Object.entries(KITS).map(([k, f]) => opt(f, true).then(g => { M[k] = g }))),
    /* daytime office walls for the far shore (12 storeys of 3 m bays; 8 storeys) */
    ...['b', 'c'].flatMap(k => ['', '_n', '_r'].filter(e => !e || !TOUCH).map(e => TL.loadAsync('assets/tower/tex/fac_' + k + e + '.webp').then(t => { if (!e) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; TX['far_' + k + e] = t }, () => null))),
    opt('assets/harbor/props/ship.glb', !TOUCH).then(g => { M.h_ship = g }),   /* the ship's funnel, mast and hook block, cut from one real ship (tools/harbor_assets.mjs) */
    /* 0.8.0: these keep their relief maps */
    ...['armscrate', 'toolcrate', 'medbox', 'ammobox', 'mag44', 'mag12', 'bottle'].map(k => opt('assets/harbor/props/' + k + '.glb', true).then(g => { M[k] = g })), ...['van', 'suv', 'police'].map(k => opt('assets/harbor/cars/' + k + '.glb', true).then(g => { M[k] = g; if (k === 'van' && g) debadge(g.scene); if (k === 'suv' && g) { const w = []; g.scene.traverse(o => { if (/^Text002/.test(o.name)) w.push(o) }); w.forEach(o => o.removeFromParent()) } /* the maker's name across the hood and tail */ }))]);
}
/* 0.8.0: the yard was hosed down this morning: broad damp patches, darker, with standing water in the lowest spots that mirrors the sky. Worked out
   from the ground's own position in metres, so nothing repeats with the tile */
/* soft: how gradually a puddle starts; rough: how much like a mirror it is (0.04 = still water) */
function wet(m, cut, soft = 0.035, rough = 0.04) { if (TOUCH) return; m.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP=(modelMatrix*vec4(position,1.0)).xz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vGP;float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>', `#include <map_fragment>
float gw=gn(vGP*0.21)*0.62+gn(vGP*0.63+7.0)*0.28+gn(vGP*2.3)*0.10;float damp=smoothstep(${(cut - 0.08).toFixed(2)},${(cut + 0.06).toFixed(2)},gw),pud=smoothstep(${(cut + 0.09).toFixed(2)},${(cut + (0.09 + soft)).toFixed(2)},gw);
diffuseColor.rgb*=(0.86+0.28*gn(vGP*0.09+3.0))*mix(1.0,0.62,damp)*mix(1.0,0.6,pud);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,roughnessFactor*0.55,damp),' + rough.toFixed(3) + ',pud);')
    .replace('#include <normal_fragment_maps>', 'vec3 flatN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flatN,pud*0.97));') };
  m.customProgramCacheKey = () => 'wet' + cut + '|' + soft + '|' + rough }
/* one material per texture (and option set), shared by everything that uses it so bake() merges them */
function mat(n, o = {}) { const k = n + '|' + JSON.stringify(o); if (MC[k]) return MC[k];
  const m = new THREE.MeshStandardMaterial({ map: TX[n] || null, color: o.c ?? 0xffffff, roughness: o.r ?? 0.86, metalness: o.m ?? 0, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, alphaTest: o.at || 0 }); if (n === 'paint') m.alphaToCoverage = true;   /* soft worn edges */
  const rn = RELOF(n); if (TX[rn + '_n']) { m.normalMap = TX[rn + '_n']; const k = o.nk ?? 1; m.normalScale.set(k, k) }
  if (TX[rn + '_r']) { m.roughnessMap = TX[rn + '_r']; m.roughness = Math.min(1, m.roughness * 1.15) }
  /* wc, ws, wr: where the damp starts, how soft a puddle's edge is, how rough its face. The warehouse floor is dry: only soft, dull worn patches */
  const wc = o.wc ?? { asphalt: 0.5, quay: 0.6, deck: 0.6, wh_floor: 0.62 }[n]; if (wc !== undefined) wet(m, wc, o.ws ?? (n === 'wh_floor' ? 0.2 : undefined), o.wr ?? (n === 'wh_floor' ? 0.4 : undefined));
  if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4 } return MC[k] = m }

// ---------- geometry helpers: every piece gets UVs, in metres (tiling) or in atlas pixels (signs, containers) ----------
function add(g, m, cast = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; ROOT.add(o); return o }
/* planar UVs from world position and face normal: walls u = along / su, v = (y - v0) / sv; tops u = x / su, v = z / sv */
function metricUV(g, su, sv = su, v0 = 0) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay > ax && ay > az) { uv[i * 2] = x / su; uv[i * 2 + 1] = -z / su } else if (ax >= az) { uv[i * 2] = (n.getX(i) > 0 ? -z : z) / su; uv[i * 2 + 1] = (y - v0) / sv } else { uv[i * 2] = (n.getZ(i) > 0 ? x : -x) / su; uv[i * 2 + 1] = (y - v0) / sv } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g }
/* an axis-aligned box from its extents, metric UVs; col: true adds collision to its top */
function mbox(x0, x1, y0, y1, z0, z1, m, su = 2, sv = su, o = {}) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  metricUV(g, su, sv, o.v0 || 0); const r = add(g, m, o.cast !== false); if (o.col) { const b = addBox((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, typeof o.col === 'number' ? o.col : y1); if (m.map && (m.map.userData.sf || m.map === TX.brick || m.map === TX.conc)) b.m = m.map.userData.sf || 'stone' } return r }   /* b.m: what a bullet hits (audio.js strike); steel when unset */
/* a box whose six faces map to pixel rects of a 512 atlas: f = { px, nx, py, ny, pz, nz } each [x0, y0, x1, y1]; d = default rect */
const FACE = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
function atlasBox(w, h, d, f, A = 512) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, AW = A.length ? A[0] : A, AH = A.length ? A[1] : A;
  for (let fi = 0; fi < 6; fi++) { const r = f[FACE[fi]] || f.d; for (let j = 0; j < 4; j++) { const i = fi * 4 + j, u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (r[0] + u * (r[2] - r[0])) / AW, 1 - (r[3] - v * (r[3] - r[1])) / AH) } } return g }
function place(g, m, x, y, z, ry = 0, cast = true) { g.rotateY(ry); g.translate(x, y, z); return add(g, m, cast) }
/* a horizontal ground plane at height y (never coplanar with another: each region is used once) */
function ground(x0, x1, z0, z1, y, m, s) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); metricUV(g, s); return add(g, m, false) }
/* a vertical cylinder, UVs scaled to metres */
function cyl(x, z, r, y0, y1, m, su = 2, sv = su, seg = 12, o = {}) { const g = new THREE.CylinderGeometry(o.rt ?? r, r, y1 - y0, seg, 1, !!o.open); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (o.wrap ? 1 : 2 * Math.PI * r / su), uv.getY(i) * (o.wrapV ? 1 : (y1 - y0) / sv));
  g.translate(x, (y0 + y1) / 2, z); return add(g, m, o.cast !== false) }
/* a beam between two points (square section) */
function beam(a, b, t, m, su = 2) { const d = new V3().subVectors(b, a), L = d.length(), g = new THREE.BoxGeometry(t, t, L); metricUV(g, su);
  const o = add(g, m); o.position.copy(a).addScaledVector(d, 0.5); o.lookAt(b); return o }
/* a decal quad (alpha-tested, 2-3 cm proud, polygon offset) from an atlas rect, facing +z before ry */
function decal(n, r, w, h, x, y, z, ry, A = 512) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / A, 1 - (r[3] - uv.getY(i) * (r[3] - r[1])) / A);
  g.rotateY(ry); g.translate(x, y, z); return add(g, mat(n, { at: 0.5, po: true }), false) }
/* a road marking lying flat, 2.5 cm up unless told (y). w runs along x and l along z before the turn; at ry = PI / 2 w runs along z */
function paint(r, w, l, x, z, ry = 0, y = 0.025) { const g = new THREE.PlaneGeometry(w, l), uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (r[0] + uv.getX(i) * (r[2] - r[0])) / 512, 1 - (r[3] - uv.getY(i) * (r[3] - r[1])) / 512);
  g.rotateX(-Math.PI / 2); g.rotateY(ry); g.translate(x, y, z); return add(g, mat('paint', { at: 0.45, po: true, r: 0.8 }), false) }
/* a painted line w wide down x from z0 to z1, in lengths of 8 m or so to keep the wear in proportion */
function lineZ(r, w, x, z0, z1, y) { const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 8)), L = (z1 - z0) / n; for (let i = 0; i < n; i++) paint(r, Math.abs(L), w, x, z0 + (i + 0.5) * L, Math.PI / 2, y) }
const PAINT = { bar: [386, 42, 463, 69], pad: [0, 80, 120, 140], yel: [0, 2, 512, 30], dash: [0, 38, 512, 72], hatch: [0, 80, 512, 140], stop: [0, 150, 256, 250], slow: [256, 150, 512, 250], pier: [0, 260, 256, 360], gate: [256, 260, 512, 360], arrow: [0, 370, 128, 480], box: [136, 376, 504, 504] };
const SIGN = { port: [0, 0, 512, 96], hf: [0, 96, 512, 192], pier: [0, 192, 192, 288], fork: [192, 192, 352, 288], speed: [352, 192, 448, 288], smoke: [448, 192, 512, 288],
  sec: [0, 288, 256, 352], stop: [256, 288, 512, 352], crane: [0, 352, 512, 416], cola: [0, 416, 320, 512], haz: [322, 418, 414, 510], noent: [416, 416, 512, 512] };
/* a sign board d thick, front face (+z before ry) printed, its edges a sliver of the board's own border */
function sign(k, w, h, x, y, z, ry = 0, d = 0.08) { const r = SIGN[k], e = [r[0] + 1, r[1] + 1, r[0] + 3, r[1] + 3];
  return place(atlasBox(w, h, d, { pz: r, d: e }), mat('signs', { r: 0.6 }), x, y, z, ry) }

/* a striped post w x h x d standing on its own origin, built of n short lengths so the stripes keep their 45 degrees. r is a sub-rect of SIGN.haz three stripes (72 px) high, so it meets itself end to end, and 12 px clear of the boards above and below, so their colours never bleed into a joint far off. The sides take a slice as narrow as they are deep and carry the front's stripes on round the corner */
function hazBar(w, h, d, r, n) { return Array.from({ length: n }, (_, i) => { const [a, t, b, e] = r, k = (b - a) * d / w, g = atlasBox(w, h / n, d, { px: [b, t, b + k, e], nx: [a + 24 - k, t, a + 24, e], d: r }); g.translate(0, (i + 0.5) * h / n, 0); return add(g, mat('signs')) }) }
/* a ship's bridge windows: a band w x h of n panes in steel frames on a wall that faces ry; each pane leans a hair its own way, so no two mirror the same piece of sky */
const glassM = () => mat('glass', { c: 0x4a5860, m: 0.8, r: 0.08 });
function winBand(x, y, z, w, h, n, ry) { const fm = mat('steel', { c: 0x8a8f94, r: 0.6, m: 0.3 }), bar = (bw, bh, bd, u, v) => { const g = metricUV(new THREE.BoxGeometry(bw, bh, bd), 1); g.translate(u, v, bd / 2); place(g, fm, x, y, z, ry, false) }, pw = w / n;
  bar(w + 0.14, 0.08, 0.09, 0, h / 2 + 0.03); bar(w + 0.2, 0.07, 0.15, 0, -h / 2 - 0.03); for (let i = 0; i <= n; i++) bar(0.08, h, 0.08, -w / 2 + i * pw, 0);
  for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(pw, h); g.rotateX(((i * 5) % 7 - 3) * 0.004); g.rotateY(((i * 3) % 5 - 2) * 0.007); g.translate(-w / 2 + (i + 0.5) * pw, 0, 0.03); place(g, glassM(), x, y, z, ry, false) } }
/* a porthole: a round steel rim and its glass */
function porthole(x, y, z, ry, r = 0.22) { place(metricUV(new THREE.TorusGeometry(r + 0.02, 0.045, 6, 18), 1), mat('steel', { c: 0xdcdcd4 }), x, y, z, ry, false); const g = new THREE.CircleGeometry(r, 18); g.translate(0, 0, 0.012); place(g, glassM(), x, y, z, ry, false) }

// ---------- props ----------
/* the sealed case the whole chase is about: one prop, the same in every episode, with a green light along its seam */
export function sealedCase() { const g = new THREE.Group(), w = norm('toolcrate', true); if (!w) return g; const s = w.userData.size, k = 0.62 / s.x; w.scale.setScalar(k); w.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(0x4a4f56); o.material.metalness = 0.6; o.material.roughness = 0.35; o.castShadow = true } }); g.add(w);
  const l = new THREE.Mesh(new THREE.BoxGeometry(0.632, 0.014, s.z * k + 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 3, 1.1) })); l.position.y = s.y * k * 0.62; g.add(l); return g }
/* 0.17.0: the van came with its maker's star, a sample number plate and starred hubs: the star pieces are folded away, the plate and hubs painted over */
function debadge(root) { root.updateMatrixWorld(true); const v = new V3(), done = new Set();
  const star = p => Math.abs(p.x) < 0.08 && (p.z > 2.75 && (p.y > -0.46 && p.y < -0.3 && p.z < 2.873 || Math.abs(p.x) < 0.024 && p.y > -0.222 && p.y < -0.179 && p.z < 2.794) || p.z > -2.888 && p.z < -2.8685 && p.y > 0.037 && p.y < 0.152 && Math.abs(p.x) < 0.0605);
  root.traverse(o => { if (!o.isMesh) return; const m = o.material, g = o.geometry, ix = g.index;
    if (ix && /^Porte_(avnt_2_Autre|2_)/.test(o.name)) { const P = g.attributes.position, id = new Map(), par = [], key = i => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); return v.x.toFixed(4) + v.y.toFixed(4) + v.z.toFixed(4) }, first = [], up = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i };
      for (let i = 0; i < P.count; i++) { const k = key(i); if (!id.has(k)) id.set(k, i); first[i] = id.get(k); par[i] = i }
      for (let i = 0; i < ix.count; i += 3) { const a = first[ix.getX(i)]; for (const n of [1, 2]) par[up(first[ix.getX(i + n)])] = up(a) }
      const all = new Map(); for (let i = 0; i < ix.count; i++) { const n = ix.getX(i), r = up(first[n]); v.fromBufferAttribute(P, n).applyMatrix4(o.matrix); all.set(r, all.get(r) !== false && star(v)) }   /* a piece goes only when all of it lies where a star is */
      for (let i = 0; i < ix.count; i += 3) if (all.get(up(first[ix.getX(i)]))) { const n = ix.getX(i); ix.setX(i + 1, n); ix.setX(i + 2, n) } ix.needsUpdate = true }
    if (!m || !m.map || done.has(m) || !/^(Autre|material)$/.test(m.name)) return; done.add(m); const im = m.map.image, c = document.createElement('canvas'), x = c.getContext('2d'), k = im.width / 1024; c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0);
    if (m.name === 'Autre') { x.fillStyle = '#c9ccce'; x.fillRect(77 * k, 78 * k, 126 * k, 36 * k) } else { x.fillStyle = '#3a3b3d'; x.beginPath(); x.arc(625 * k, 200 * k, 34 * k, 0, 7); x.fill() }
    const t = new THREE.CanvasTexture(c); for (const q of ['flipY', 'wrapS', 'wrapT', 'colorSpace', 'channel', 'anisotropy', 'minFilter', 'magFilter']) t[q] = m.map[q]; m.map.dispose(); m.map = t; m.needsUpdate = true }) }
function norm(k, exact = false) { const g = M[k]; if (!g) return null; const o = g.scene.clone(true); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, exact), c = b.getCenter(new V3());
  o.position.sub(new V3(c.x, b.min.y, c.z)); const w = new THREE.Group(); w.add(o); w.userData.size = b.getSize(new V3()); return w }
/* place a model: s = scale (they are real-world size), h = height, len = longest side; box: collision (false, or its height) */
function put(k, x, z, ry = 0, o = {}) { const w = norm(k); if (!w) return null; const s = w.userData.size;
  let k0 = o.s || 1; if (o.len) k0 = o.len / Math.max(s.x, s.z); else if (o.h) k0 = o.h / s.y; w.scale.setScalar(k0);
  w.position.set(x, o.y || 0, z); w.rotation.y = ry; w.traverse(m => { if (m.isMesh) { m.castShadow = o.cast !== false; m.receiveShadow = true } }); ROOT.add(w);
  if (o.box) { w.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(w);
    addBox((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2, 0, typeof o.box === 'number' ? o.box : b.max.y) }
  return w }
/* 0.19.0: one named part of a building kit, turned (x, then y, then z axis) and stretched; it bakes into the scenery with every other copy */
function piece(set, node, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, o = {}) { const g = M[set], n = g && g.scene.getObjectByName(node); if (!n) return null; const w = new THREE.Group(); w.add(n.clone(true)); w.position.set(x, y, z); w.rotation.set(rx, ry, rz); w.scale.set(sx, sy, sz);
  w.traverse(m => { if (m.isMesh) { m.castShadow = o.cast !== false; m.receiveShadow = true; if (o.m) m.material = o.m } }); ROOT.add(w); return w }
/* 0.3.0: real doors. A leaf on a hinge over a dark doorway; it swings out about 0.35 s before a man whose act names it steps through
   (levels.js: door: id). x, z: the doorway's centre on the wall face; ry: the way the door faces (0 = +z); y0: floor height */
export const DOORS = {}; const holeM = new THREE.MeshBasicMaterial({ color: 0x0b0a09 });
/* 0.8.2: o.right hangs the leaf on the other side (the side he isn't walking to); o.geo/o.mat a leaf of its own; o.swing how far it opens; o.bare no frame */
function door(id, x, y0, z, ry, w = 1.0, h = 2.1, o = {}) {
  const c = Math.cos(ry), s = Math.sin(ry), hole = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.08, h + 0.05), holeM);
  hole.position.set(x + s * (0.012 - (o.deep || 0)), y0 + h / 2, z + c * (0.012 - (o.deep || 0))); hole.rotation.y = ry; if (o.deep) { hole.scale.y = 1.12; hole.position.y -= 0.04 } hole.userData.dyn = true; ROOT.add(hole);
  /* the frame: two jambs and a head, steel, proud of the wall */
  if (!o.bare) { const fm = mat('steel', { c: 0x8a8f94, r: 0.6, m: 0.3 }); for (const [dx, wy, hy, yy] of [[-(w / 2 + 0.05), 0.08, h + 0.08, h / 2 + 0.04], [w / 2 + 0.05, 0.08, h + 0.08, h / 2 + 0.04], [0, w + 0.18, 0.08, h + 0.06]]) {
    const g = new THREE.BoxGeometry(wy, hy, 0.06); metricUV(g, 1); g.translate(dx, y0 + yy, 0.03); g.rotateY(ry); g.translate(x, 0, z); add(g, fm, false) } }
  const sd = o.right ? -1 : 1, piv = new THREE.Group(); piv.position.set(x - sd * c * w / 2 + s * 0.035, y0, z + sd * s * w / 2 + c * 0.035); piv.rotation.y = ry;
  const leaf = new THREE.Mesh(o.geo || new THREE.BoxGeometry(w - 0.02, h - 0.02, 0.05), o.mat || mat('sdoor', { r: 0.55, m: 0.25 })); leaf.position.set(sd * w / 2, h / 2, 0); leaf.castShadow = true; leaf.receiveShadow = true; leaf.userData.dyn = true; piv.add(leaf); ROOT.add(piv);
  DOORS[id] = { piv, ry, x, z, a: sd * (o.swing || 1.75), open: 0, want: 0, t: 0 } }
/* 0.8.2: an open container (x, z: the middle of its south end): real walls, roof and floor, end doors that swing right back, and a corrugated
   inside that falls away into the dark, which is where the men come from. Rounds go in through the doorway and stop at the walls */
const DEEP = 2.2, STEP = 0.15;
/* the leaves carry their lettering on the outside only */
function openBox(id, x, z, ci) { const m = mat('cont_' + CC[ci % 6], { r: 0.7, m: 0.15 }), zc = z - 3.03, rm = TX.roof, INK = { red: [1.05, 0.12, 0.09], blue: [0.12, 0.3, 1.0], green: [0.1, 0.55, 0.25], yellow: [1.7, 1.0, 0.12], grey: [1, 1, 1], orange: [1.8, 0.45, 0.1] }[CC[ci % 6]], EDGE = [300, 300, 340, 340], part = (w, h, d, lx, y, lz, f = { ...CF, nx: EDGE }) => { const g = atlasBox(w, h, d, f); g.translate(lx, y, lz); place(g, m, x, 0, zc, Math.PI / 2) };   /* EDGE: plain paint round the open end (nx faces out of it), where the door picture was squashed into white dashes */
  for (const s of [-1, 1]) part(6.06, 2.59, 0.07, 0, 1.295, s * 1.185); part(6.06, 0.07, 2.3, 0, 2.555, 0); part(0.07, 2.52, 2.3, 2.995, 1.26, 0); part(0.1, 0.12, 2.3, -2.98, 2.46, 0, { d: EDGE }); part(0.12, STEP, 2.3, -2.99, STEP / 2, 0, { d: EDGE });   /* 0.8.7: and a steel sill under a raised floor */
  const P = [], U = [], C = [], q = (a, b, c, d, ua, ub, n) => { for (const [p, u, v] of [[a, 0, 1], [b, ub, 1], [c, ub, 0], [a, 0, 1], [c, ub, 0], [d, 0, 0]]) { P.push(...p); U.push(ua + u, v * 0.63); const k = p[2] < -0.1 ? 0 : n; C.push(k, k, k) } };
  const w = 1.145, h = 2.51, l = DEEP + 0.02, u = l / 4;   /* plain painted corrugated steel inside (a 4 m tile), no lettering */
  q([-w, h, 0], [-w, h, -l], [-w, 0.01, -l], [-w, 0.01, 0], 0.02, u, 0.95); q([w, h, 0], [w, h, -l], [w, 0.01, -l], [w, 0.01, 0], 0.02, u, 0.95); q([-w, h, 0], [w, h, 0], [w, h, -l], [-w, h, -l], 0.02, 0.57, 0.7);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals(); const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rm, color: new THREE.Color(...INK), vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.5, normalMap: TX.roof_n || null })); wall.position.set(x, 0, z - 0.02);
  const F = [], FU = [], FC = []; for (const [px, pz] of [[-w, 0], [w, 0], [w, -l], [-w, 0], [w, -l], [-w, -l]]) { F.push(px, STEP - 0.004, pz); FU.push(pz / 1.1, px / 2.6); const k = pz < -0.1 ? 0 : 1; FC.push(k, k, k) }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(FU, 2)); fg.setAttribute('color', new THREE.Float32BufferAttribute(FC, 3));
  fg.computeVertexNormals(); const flr = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: mat('planks').map, color: 0xc9a06a, vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.6 })); flr.position.set(x, 0, z - 0.02);
  for (const o of [wall, flr]) { o.userData.dyn = true; o.receiveShadow = true; ROOT.add(o) }
  addBox(x, z - DEEP - (6.06 - DEEP) / 2, 1.22, (6.06 - DEEP) / 2, 0, 2.6); for (const s of [-1, 1]) addBox(x + s * 1.185, z - DEEP / 2, 0.04, DEEP / 2, 0, 2.6);
  for (const [k, sd] of [['', -1], ['2', 1]]) { const u0 = sd < 0 ? 0 : 128; door(id + k, x + sd * 0.575, STEP, z + 0.005, 0, 1.14, 2.36, { bare: true, deep: DEEP, right: sd > 0, swing: 2.5, mat: m, geo: atlasBox(1.13, 2.36, 0.06, { pz: [u0, 256, u0 + 128, 512], nz: [262, 262, 506, 506], d: [300, 300, 340, 340] }) }) }
  Object.assign(DOORS[id], { x, mate: id + '2', deep: DEEP, step: STEP }); DOORS[id + '2'].mated = true }
export function openDoor(id) { const d = DOORS[id]; if (d) { d.want = 1; d.t = 0; if (d.mate) openDoor(d.mate) } return d }
export function resetDoors() { for (const d of Object.values(DOORS)) { d.open = d.want = 0; d.piv.rotation.y = d.ry } }
/* doors swing out fast (about 0.3 s, eased), stand open 3 s, then swing shut */
export function stepDoors(dt) { for (const d of Object.values(DOORS)) { if (d.want) { d.t += dt; if (d.t > (d.deep || d.mated ? 5.5 : 3.3)) d.want = 0 }
  const k = d.want ? 1 - Math.exp(-dt * 9) : 1 - Math.exp(-dt * 3); const o = d.open + ((d.want ? 1 : 0) - d.open) * k; if (Math.abs(o - d.open) < 1e-5) continue; d.open = o; d.piv.rotation.y = d.ry - o * d.a } }
let SEED = 7; const rnd = () => { SEED = (SEED * 16807) % 2147483647; return (SEED - 1) / 2147483646 };
/* a crate of side s (cover). 0.8.0: a built crate, not a box: the boards sit back behind a proud frame and a diagonal brace, cut exactly where the
   stencilled texture paints them (26 of 256 px of frame, a 14 px half-width brace) */
const CRG = {}; function crateGeo(s) { const key = s.toFixed(3); if (CRG[key]) return CRG[key].clone(); const e = 26 / 256, t = 14 / 256, r = Math.min(0.05, s * 0.04), b = r * 0.35, P = [], U = [], N = [];
  const F = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
  for (const [n, u, v] of F) { const pt = (q) => [0, 1, 2].map(i => u[i] * (q[0] - 0.5) * s + v[i] * (q[1] - 0.5) * s + n[i] * (s / 2 - q[2]));
    const tri = (A, B, C) => { const a3 = pt(A), b3 = pt(B), c3 = pt(C), x = [b3[0] - a3[0], b3[1] - a3[1], b3[2] - a3[2]], y = [c3[0] - a3[0], c3[1] - a3[1], c3[2] - a3[2]], m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...m) || 1;
      for (const [q3, q] of [[a3, A], [b3, B], [c3, C]]) { P.push(...q3); U.push(q[0], q[1]); N.push(m[0] / l, m[1] / l, m[2] / l) } };
    const poly = pts => { for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1]) }, i1 = 1 - e;
    poly([[e, e, r], [i1, e, r], [i1, i1, r], [e, i1, r]]);
    poly([[0, 0, 0], [1, 0, 0], [1, e, 0], [0, e, 0]]); poly([[0, i1, 0], [1, i1, 0], [1, 1, 0], [0, 1, 0]]); poly([[0, e, 0], [e, e, 0], [e, i1, 0], [0, i1, 0]]); poly([[i1, e, 0], [1, e, 0], [1, i1, 0], [i1, i1, 0]]);
    poly([[e, e, 0], [i1, e, 0], [i1, e, r], [e, e, r]]); poly([[i1, i1, 0], [e, i1, 0], [e, i1, r], [i1, i1, r]]); poly([[e, i1, 0], [e, e, 0], [e, e, r], [e, i1, r]]); poly([[i1, e, 0], [i1, i1, 0], [i1, i1, r], [i1, e, r]]);
    const H = [[e, i1 - t], [i1 - t, e], [i1, e], [i1, e + t], [e + t, i1], [e, i1]]; poly(H.map(q => [q[0], q[1], b])); poly([[H[1][0], H[1][1], b], [H[0][0], H[0][1], b], [H[0][0], H[0][1], r], [H[1][0], H[1][1], r]]); poly([[H[4][0], H[4][1], b], [H[3][0], H[3][1], b], [H[3][0], H[3][1], r], [H[4][0], H[4][1], r]]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); CRG[key] = g; return g.clone() }
function crate(x, z, s, y0 = 0, kind = 'crate', col = true, ry = 0) { place(crateGeo(s), mat(kind), x, y0 + s / 2, z, ry); if (col && !y0) addBox(x, z, s / 2, s / 2, ry, s).m = 'wood' }
/* 0.8.0: a fuel drum or gas bottle that goes up when shot (stage.js); it moves, so it isn't baked into the scenery */
const dyn = w => { w.traverse(m => { m.userData.dyn = true }); return w };
function fuel(k, x, z, ry = 0, o = {}) { const w = put(k, x, z, ry, Object.assign({}, o, { box: false })); if (!w) return; dyn(w); w.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(w), c = b.getCenter(new V3()), h = b.getSize(new V3()).multiplyScalar(0.5).addScalar(0.05);
  shootable(k === 'propane' ? 'gas' : 'drum', w, c, h, 1) }
/* a car: s = its real length in metres */
function car(k, x, z, ry, len, o = {}) { const w = norm(k, true); if (!w) return null; const s = w.userData.size; w.scale.setScalar(len / Math.max(s.x, s.z)); w.position.set(x, 0, z);   /* measured point by point: a turned part's box reads bigger than the part, which left the wheels off the ground */ w.rotation.y = ry;
  w.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; if (m.material.transparent) { m.material.depthWrite = false } } }); ROOT.add(w); w.userData.k = len / Math.max(s.x, s.z); return w }
/* 0.8.2: a vehicle's side profile as boxes nose to tail: [from, to (metres along its length, + = nose), height] */
const SUVP = [[-2.35, -2.1, 1.2], [-2.1, 0.45, 1.6], [0.45, 0.8, 1.44], [0.8, 1.7, 1.24], [1.7, 2.2, 1.05]];
function profile(x, z, ry, hw, P) { return P.map(([a, b, h]) => addBox(x + Math.sin(ry) * (a + b) / 2, z + Math.cos(ry) * (a + b) / 2, hw, (b - a) / 2, ry, h)).map(b => (b.m = 'car', b)) }
/* 0.10.0: a field kit a downed man drops (stage.js throws it) */
/* 0.21.0: what a downed man throws up, a different real thing for each round, in its own paint: a magazine with the big round on top, a shotgun magazine, a steel ammo can, a fuel can.
   Bigger than life so they read across a stop. Its own picture lights it a little, so it reads in the dark levels without being tinted */
export function roundModels() { const one = (k, h, metal, lit) => { const w = norm(k, true); if (!w) return null; const s = w.userData.size, q = h / s.y, o = new THREE.Group(); w.scale.setScalar(q); w.position.y = -h / 2; o.add(w);
    o.traverse(m => { if (!m.isMesh) return; m.castShadow = true; const t = m.material = m.material.clone(); t.metalness = Math.min(t.metalness, metal); t.envMapIntensity = 1.5; if (t.map) { t.emissiveMap = t.map; t.emissive = new THREE.Color(lit, lit, lit) } }); return o };
  return { ap: one('mag44', 0.62, 0.7, 0.3), tri: one('mag12', 0.6, 0.35, 0.5), hex: one('ammobox', 0.42, 0.4, 0.3), inc: one(M.jerry_hd ? 'jerry_hd' : 'jerry', 0.6, 0.35, 0.3) } }
export function medKit() { const w = norm('medbox'); if (!w) return null; const o = new THREE.Group(); w.rotation.x = Math.PI / 2; w.position.y = 0.1; o.add(w); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material = m.material.clone(); m.material.metalness = Math.min(m.material.metalness, 0.3); if (!m.material.emissiveMap) m.material.emissive = new THREE.Color(0x2a2a2a) } }); return o }
/* lean: how far it tips back, for one that rests on something; 0 hangs flat, its back on z */
function firstAid(x, y, z, ry = 0, lean = 0.25) { const w = norm('medbox'); if (!w) return; const o = new THREE.Group(); w.rotation.x = Math.PI / 2 - lean; w.scale.setScalar(0.95); w.position.y = 0.24; o.add(w); o.position.set(x, y, z); o.rotation.y = ry; o.traverse(m => { if (m.isMesh) m.castShadow = true }); ROOT.add(dyn(o));
  shootable('med', o, new V3(x, y + 0.25, z), new V3(0.36, 0.3, 0.2)) }
/* a wooden pallet (1.2 x 1.0 x 0.14): three runners and a deck of five boards */
function pallet(x, z, ry = 0, y0 = 0) { const G = new THREE.Group(), m = mat('pallet');
  for (const u of [-0.5, 0, 0.5]) { const b = new THREE.Mesh(metricUV(new THREE.BoxGeometry(1.2, 0.1, 0.1), 1), m); b.position.set(0, 0.05, u * 0.9); G.add(b) }
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(metricUV(new THREE.BoxGeometry(0.2, 0.035, 1.0), 1), m); b.position.set(-0.5 + i * 0.25, 0.1175, 0); G.add(b) }
  G.position.set(x, y0, z); G.rotation.y = ry; G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true } }); ROOT.add(G); return 0.135 }
/* a mooring bollard */
function bollard(x, z, y0 = 0) { cyl(x, z, 0.2, y0, y0 + 0.5, mat('steel', { c: 0x3a3a3a }), 1, 1, 10); cyl(x, z, 0.28, y0 + 0.5, y0 + 0.6, mat('ysteel'), 1, 1, 10) }
/* a lamp post with a security light on an arm */
function lamp(x, z, h = 7, face = 0) { cyl(x, z, 0.1, 0, h, mat('steel'), 1, 2, 8, { rt: 0.07 }); const dx = Math.sin(face), dz = Math.cos(face);
  beam(new V3(x, h - 0.1, z), new V3(x + dx * 1.2, h - 0.1, z + dz * 1.2), 0.08, mat('steel')); put('seclight', x + dx * 1.2, z + dz * 1.2, face, { y: h - 0.62, s: 1.1 }); addBox(x, z, 0.2, 0.2, 0, h) }

// ---------- containers: 6.06 x 2.59 x 2.44, one atlas per colour ----------
const CC = ['red', 'blue', 'green', 'yellow', 'grey', 'orange'];
const CF = { pz: [0, 0, 512, 256], nz: [0, 0, 512, 256], px: [0, 256, 256, 512], nx: [0, 256, 256, 512], py: [256, 256, 512, 512], ny: [256, 256, 512, 512] };
function container(x, y, z, ry, ci) { return place(atlasBox(6.06, 2.59, 2.44, CF), mat('cont_' + CC[ci % 6], { r: 0.7, m: 0.15 }), x, y + 1.295, z, ry) }
/* a container or a stack of them; along: true runs it north-south */
function stack(x, z, n = 1, along = false, pick = 0) { for (let i = 0; i < n; i++) container(x + (i ? (rnd() - 0.5) * 0.12 : 0), i * 2.6, z + (i ? (rnd() - 0.5) * 0.12 : 0), (along ? Math.PI / 2 : 0) + (i ? (rnd() - 0.5) * 0.04 : 0), pick * 2 + i * 3 + (x > 0 ? 1 : 0));
  if (n) addBox(x, z, along ? 1.22 : 3.03, along ? 3.03 : 1.22, 0, 2.6 * n) }

// ---------- a corrugated shed / warehouse shell (walls 0.3 thick, roof, ribbed texture 4 m x 8 m) ----------
function windowBox(x, y, z, w, h, ry) { return place(atlasBox(w, h, 0.07, { pz: [0, 0, 512, 512], d: [4, 4, 8, 8] }, 512), mat('window', { r: 0.25, m: 0.4 }), x, y, z, ry) }
/* y0: what it stands on; far: across the water, so it stops nothing and throws no shadow */
function shed(x0, x1, z0, z1, H0, o = {}) { const wm = mat('wh_wall', { r: 0.7, m: 0.1 }), sv = H0, y0 = o.y0 || 0, H = y0 + H0, cast = !o.far;
  mbox(x0, x1, y0, H, z0, z1, wm, 4, sv, { col: !o.far, v0: y0, cast });
  mbox(x0 - 0.3, x1 + 0.3, H, H + 0.25, z0 - 0.3, z1 + 0.3, mat('roof'), 4, 4, { cast });
  /* a pitched ridge cap so the roof line isn't a flat box */
  const rg = new THREE.CylinderGeometry(0.01, (x1 - x0) / 2 + 0.3, 1.6, 4, 1); rg.rotateY(Math.PI / 4); rg.scale(1, 1, ((z1 - z0) + 0.6) / ((x1 - x0) + 0.6)); metricUV(rg, 4); place(rg, mat('roof'), (x0 + x1) / 2, H + 0.25 + 0.8, (z0 + z1) / 2, 0, cast);
  for (const f of (o.doors || [])) { const [side, u] = f, w = 4.2, h = 4.6;
    if (side === 's') place(atlasBox(w, h, 0.12, { pz: [0, 0, 256, 512], d: [2, 2, 4, 4] }, [256, 512]), mat('rdoor'), u, y0 + h / 2, z1 + 0.04, 0, cast);
    if (side === 'n') place(atlasBox(w, h, 0.12, { pz: [0, 0, 256, 512], d: [2, 2, 4, 4] }, [256, 512]), mat('rdoor'), u, y0 + h / 2, z0 - 0.04, Math.PI);
    if (side === 'e') place(atlasBox(w, h, 0.12, { pz: [0, 0, 256, 512], d: [2, 2, 4, 4] }, [256, 512]), mat('rdoor'), x1 + 0.04, y0 + h / 2, u, Math.PI / 2);
    if (side === 'w') place(atlasBox(w, h, 0.12, { pz: [0, 0, 256, 512], d: [2, 2, 4, 4] }, [256, 512]), mat('rdoor'), x0 - 0.04, y0 + h / 2, u, -Math.PI / 2) }
  for (const f of (o.wins || [])) { const [side, u, y] = f;
    if (side === 's') windowBox(u, y, z1 + 0.035, 3, 1.4, 0); if (side === 'n') windowBox(u, y, z0 - 0.035, 3, 1.4, Math.PI);
    if (side === 'e') windowBox(x1 + 0.035, y, u, 3, 1.4, Math.PI / 2); if (side === 'w') windowBox(x0 - 0.035, y, u, 3, 1.4, -Math.PI / 2) } }

/* 0.8.0: how each car model faces (its nose down +z), its real length, and the van's final turn */
const VANLEN = 6.7, VANF = 0, VANRY = 0.62, SUVF = 0, POLRY = 0.3, HOIST = [-2.6, 4.3, -24.6];
export const SKYK = 3.1;
function skyEnv() { const E = new THREE.Scene(), B = (o) => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.BackSide }, o));
  E.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), B({ map: TX.sky2, color: new THREE.Color().setScalar(SKYK) })));
  E.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), B({ color: new THREE.Color(0.24, 0.23, 0.21) })));
  const P = new THREE.PMREMGenerator(R), t = P.fromScene(E, 0, 0.1, 100).texture; P.dispose(); return t }
export async function buildHarbor() {
  if (ROOT) return ROOT;
  await loadAll();
  const { out, st } = levelBuild(() => {
    ROOT = new THREE.Group(); ROOT.name = 'level-harbor'; SEED = 7;
    W.lampHeads = []; W.fires = []; W.climb = [];
    const quay = mat('quay'), asph = mat('asphalt', { r: 0.95 }), conc = mat('conc', { r: 0.7 }), steel = mat('steel', { r: 0.6, m: 0.3 }), ys = mat('ysteel', { r: 0.6, m: 0.2 }), grate = mat('grate', { r: 0.6, m: 0.4 });
    const wood = mat('planks'), brick = mat('brick'), white = mat('conc', { c: 0xf2f0e8 }), qwall = mat('quaywall'), rust = mat('rust');

    // ---------- ground: one plane per region, nothing overlaps ----------
    ground(-60, -5.5, -6, 60, 0, quay, 4); ground(5.5, 60, -6, 60, 0, quay, 4); ground(-5.5, 5.5, -6, 60, 0, asph, 5);
    ground(-60, -15, -38, -6, 0, quay, 4); ground(15, 60, -38, -6, 0, quay, 4); ground(-15, 15, -38, -34.3, 0, quay, 4); ground(-15, 15, -34.3, -6, 0, mat('wh_floor', { r: 0.8 }), 5);
    /* the quay wall down to the water, a painted coping along its lip, rubber fenders */
    mbox(-60, -6, -1.4, -0.02, -38.6, -38, qwall, 4, 1.4, { v0: -1.4, cast: false }); mbox(6, 60, -1.4, -0.02, -38.6, -38, qwall, 4, 1.4, { v0: -1.4, cast: false });
    mbox(-60.6, -60, -1.4, -0.02, -38.6, 60, qwall, 4, 1.4, { v0: -1.4, cast: false }); mbox(60, 60.6, -1.4, -0.02, -38.6, 60, qwall, 4, 1.4, { v0: -1.4, cast: false });
    for (const [a, b] of [[-60, -6], [6, 60]]) mbox(a, b, -0.02, 0.14, -38.3, -37.9, ys, 2);
    for (let x = -57; x <= 57; x += 6) if (Math.abs(x) > 8) { put('tyre', x, -38.75, 0, { y: -1.0, s: 1.3, cast: false }); bollard(x + 3, -37.2) }
    /* road markings: centre line, the gate box, arrows, words */
    for (let z = 58; z > 4; z -= 6) lineZ(PAINT.bar, 0.18, 0, z, z - 3);
    /* 0.19.0: these ran across the road, not along it (width and length were the wrong way round) */
    for (const x of [-5.2, 5.2]) lineZ(PAINT.yel, 0.16, x, 59.5, -4.5);
    paint(PAINT.stop, 4.4, 1.8, 2.6, 43.2, Math.PI); paint(PAINT.gate, 4.4, 1.8, -2.6, 31, 0); paint(PAINT.slow, 4.4, 1.8, 2.6, 12, 0);
    paint(PAINT.arrow, 1.2, 2.4, -2.6, 26, 0); paint(PAINT.arrow, 1.2, 2.4, -2.6, 0.5, 0); paint(PAINT.box, 7.4, 3.4, 0, -2.4, 0);
    for (const x of [-10.5, 10.5]) paint(PAINT.hatch, 12, 2.2, x, 31.5, Math.PI / 2);
    for (const x of [-10.9, 10.9]) lineZ(PAINT.yel, 0.14, x, -7, -32); for (const x of [-3.4, 3.4]) lineZ(PAINT.yel, 0.12, x, -9.6, -30.6);   /* the truck aisle between the two roller doors */
    paint(PAINT.box, 3.6, 2.4, -6.6, -14.1); paint(PAINT.box, 3.8, 2.5, 6.2, -12.2); paint(PAINT.box, 2.4, 2.2, 9, -27); paint(PAINT.arrow, 1.2, 2.4, 0, -27);
    paint(PAINT.hatch, 7, 2.4, 0, -8.0, 0); paint(PAINT.hatch, 7, 2.4, 0, -32.2, 0);
    paint(PAINT.hatch, 6, 3, 0, -36.2, 0); paint(PAINT.pier, 4, 1.6, 0, -40.5, 0);

    // ---------- sea, sky, a far shore and a skyline ----------
    { const g = new THREE.PlaneGeometry(520, 330); g.rotateX(-Math.PI / 2); g.translate(0, -0.9, -105); metricUV(g, 7);
      const sm = TX.water_n ? new THREE.MeshStandardMaterial({ color: 0x0d3a44, roughness: 0.13, metalness: 0.0, normalMap: TX.water_n, normalScale: new THREE.Vector2(0.55, 0.55) }) : new THREE.MeshStandardMaterial({ map: TX.water, color: 0xffffff, roughness: 0.22, metalness: 0.25 });
      const seaT = { value: 0 }; if (TX.water_n) { sm.envMapIntensity = 1.5; sm.onBeforeCompile = sh => { sh.uniforms.seaT = seaT;   /* two ripple layers crossing, plus a slow swell, fading with distance so the far water doesn't shimmer */
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float seaT;').replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'X').replace('#include <normal_fragment_maps>', `vec2 su=vNormalMapUv;vec3 mapN=(texture2D(normalMap,su+seaT*vec2(0.011,0.017)).xyz+texture2D(normalMap,su*1.7+seaT*vec2(-0.02,0.012)).xyz+texture2D(normalMap,su*0.23+seaT*vec2(0.004,-0.006)).xyz)*2.0-3.0;
mapN.xy*=normalScale*mix(1.0,0.35,smoothstep(20.0,90.0,length(vViewPosition)));normal=normalize(tbn*vec3(mapN.xy,1.6));`) } }
      const sea = new THREE.Mesh(g, sm); sea.receiveShadow = true; sea.userData.dyn = true;
      sea.onBeforeRender = () => { const t = performance.now() / 1000; seaT.value = t; if (sm.map) sm.map.offset.set(t * 0.012, t * 0.02) }; ROOT.add(sea) }
    { const g = new THREE.SphereGeometry(190, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2); const sk = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: TX.sky2 || TX.sky, color: new THREE.Color().setScalar(TX.sky2 ? SKYK : 1), side: THREE.BackSide, fog: false, depthWrite: false }));
      sk.renderOrder = -2; sk.userData.dyn = true; sk.frustumCulled = false; sk.onBeforeRender = () => { sk.position.set(cam.matrixWorld.elements[12], -4, cam.matrixWorld.elements[14]); sk.updateMatrixWorld() }; ROOT.add(sk);
      if (TX.skyline) { const t2 = TX.skyline.clone(); t2.repeat.set(2, 1); t2.offset.x = 0.5; t2.wrapT = THREE.ClampToEdgeWrapping; t2.needsUpdate = true;
        const r = new THREE.Mesh(new THREE.CylinderGeometry(115, 115, 22, 48, 1, true), new THREE.MeshBasicMaterial({ map: t2, side: THREE.BackSide, fog: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));   /* 0.19.0: a photographed city in haze, soft-edged. Blended but still drawn with the solid things, straight after the sky, so whatever is really there covers it */
        r.renderOrder = -1; r.userData.dyn = true; r.frustumCulled = false; r.onBeforeRender = () => { r.position.set(cam.matrixWorld.elements[12], cam.matrixWorld.elements[13] + 2, cam.matrixWorld.elements[14]); r.updateMatrixWorld() }; ROOT.add(r) } }
    /* the far shore across the harbour (z -118..-140): a quay, sheds, towers, two cranes and a moored ship */
    mbox(-170, 170, -1.4, 1.2, -150, -118, quay, 6, 6, { cast: false });
    /* 0.19.0: office blocks with storeys at their true size, a plinth, a parapet and plant on the roof; sheds with doors; two brick factories facing the pier */
    { const con = mat('conc', { c: 0xb9bcbc, r: 0.8 }), Z0 = -147, Z1 = -135;
      for (const [x0, x1, h, f, su, sv] of [[-45, -30, 21, 'far_c', 24, 28], [24, 42, 30, 'far_b', 36, 40], [45, 57, 17.5, 'far_c', 24, 28], [90, 105, 23.33, 'far_b', 36, 40]]) { const y = 1.2 + h;
        mbox(x0, x1, 1.2, y, Z0, Z1, mat(f, { r: 0.75, m: 0.15 }), su, sv, { cast: false, v0: 1.2 }); mbox(x0 - 0.15, x1 + 0.15, 1.2, 4.3, Z0, Z1 + 0.15, brick, 3, 3, { cast: false }); mbox(x0 - 0.2, x1 + 0.2, y, y + 0.8, Z0 - 0.2, Z1 + 0.2, con, 4, 4, { cast: false });
        const xm = (x0 + x1) / 2; mbox(xm - 1.5, xm + 3.5, y + 0.8, y + 3.8, Z1 - 8, Z1 - 3, con, 4, 4, { cast: false }); for (const dx of [-5, -2.6, 5]) put('h_roofac', xm + dx, Z1 - 1.0, 0, { y: y + 0.8 - 0.69, h: 2.0, cast: false }) /* its cable hangs 0.69 m below its feet at this size: that goes down into the roof, the feet stand on it */ }
      for (const [x0, n] of [[-26.6, 8], [2.55, 6]]) { const x1 = x0 + n * 3.15, front = !!M.h_front; mbox(x0, x1, 1.2, 10.2, -146, -132.12, front ? mat('brick', { c: 0xbfaebb }) : mat('wh_wall'), front ? 3 : 4, front ? 3 : 8, { cast: false, v0: 1.2 }); mbox(x0 - 0.15, x1 + 0.15, 10.2, 10.45, -146.2, -131.88, mat('roof'), 4, 4, { cast: false });
        for (let i = 1; i <= n; i++) { for (let k = 0; k < 3; k++) for (const p of ['wall_window_tall_large_01', 'window_tall_large_01']) piece('h_front', p, x0 + i * 3.15, 1.2 + k * 3, -131.9, 0, 0, 0, 1.05, 1, 1, { cast: false }); piece('h_front', 'cornice02_standard_standard_01', x0 + i * 3.15, 9.9, -131.9, 0, 0, 0, 1.05, 2.2, 2.2, { cast: false }) } }
      shed(-94, -74, -146, -132, 10, { y0: 1.2, far: true, doors: [['s', -89], ['s', -79]] }); shed(-72, -48, -146, -132, 9, { y0: 1.2, far: true, doors: [['s', -66], ['s', -54]] }); shed(60, 84, -146, -132, 11, { y0: 1.2, far: true, doors: [['s', 66], ['s', 78]] }) }
    sign('cola', 12, 3.6, -14, 13.4, -133, 0, 0.2); cyl(-18, -133.3, 0.16, 10.4, 15.1, steel, 1, 2, 6); cyl(-10, -133.3, 0.16, 10.4, 15.1, steel, 1, 2, 6);
    { mbox(-62, -22, -0.9, 3.2, -117, -111, mat('hull'), 8, 5.3, { v0: -1.2, cast: false }); mbox(-60, -52, 3.2, 10, -116.4, -111.6, mat('wheel'), 3.4, 3.4, { v0: 3.2, cast: false }); winBand(-56, 8.3, -111.6, 7, 1.2, 5, 0);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) container(-48 + i * 4.1 * (j ? 1 : 1), 3.2 + j * 2.6, -114, Math.PI / 2, i + j * 2) }

    // ---------- 1. the dock gate (z 34-46) ----------
    /* the gatehouse: brick plinth, rendered upper walls, windows all round, a flat roof with an overhang */
    mbox(5, 8, 0, 1.0, 36, 39, brick, 2.4, 1.2, { col: 2.6 }); mbox(5.02, 7.98, 1.0, 2.6, 36.02, 38.98, white, 3);
    mbox(4.7, 8.3, 2.6, 2.85, 35.7, 39.3, steel, 2); mbox(4.62, 8.38, 2.85, 3.0, 35.62, 39.38, mat('ysteel'), 2);
    windowBox(4.985, 1.8, 37.5, 2.2, 1.1, -Math.PI / 2); windowBox(6.5, 1.8, 39.015, 2.0, 1.1, 0); windowBox(6.5, 1.8, 35.985, 2.0, 1.1, Math.PI);
    sign('sec', 2.8, 0.7, 4.56, 3.25, 37.5, -Math.PI / 2, 0.06); sign('stop', 2.4, 0.6, 4.94, 0.55, 37.5, -Math.PI / 2, 0.05);
    put('powerbox', 8.06, 37.0, Math.PI / 2, { y: 1.1 }); put('trash', 8.6, 39.8, 0.4, { h: 0.95 }); put('ubox', 8.7, 35.2, -Math.PI / 2, { box: 1.2 });
    /* the barrier arm, raised: hazard-striped, on its pedestal */
    put('ubox', 4.55, 37.5, -Math.PI / 2, { box: 1.1 });   /* its machine cabinet, 1.12 m high */
    for (const a of hazBar(0.14, 4.2, 0.14, [344, 428, 368, 500], 10)) { a.position.set(4.55, 1.0, 37.5); a.rotation.z = 0.32 }
    /* the gate gantry over the road with the port banner, facing the way in */
    for (const x of [-7.2, 7.2]) mbox(x - 0.22, x + 0.22, 0, 7.9, 39.78, 40.22, ys, 1, 2, { col: 7.9 });
    mbox(-7.5, 7.5, 6.0, 6.35, 39.8, 40.2, ys, 2); sign('port', 10, 1.875, 0, 7.0, 40.28, 0, 0.1); sign('port', 10, 1.875, 0, 7.0, 39.72, Math.PI, 0.1);
    sign('speed', 0.9, 0.9, -6.75, 2.6, 40.25, 0, 0.04); sign('noent', 0.9, 0.9, 6.75, 2.6, 40.25, 0, 0.04);
    /* chain-link fence either side of the gate: posts, rails, mesh */
    for (const [a, b] of [[-34, -7.6], [9, 34]]) { const fm = mat('fence', { at: 0.4, ds: true, m: 0.5, r: 0.5 });
      { const g = new THREE.PlaneGeometry(b - a, 2.3); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (b - a) / 1.6, uv.getY(i) * 2.3 / 1.6); g.translate((a + b) / 2, 1.2, 38); add(g, fm, true) }
      for (let x = a; x <= b + 0.01; x += 3) cyl(x, 38.0, 0.05, 0, 2.45, steel, 1, 1, 6);
      mbox(a, b, 2.33, 2.4, 37.96, 38.04, steel, 2); addBox((a + b) / 2, 38, (b - a) / 2, 0.1, 0, 1.8) }
    put('jersey', -3.4, 33, 0.1, { len: 2, box: true }); put('jersey', 5.4, 31.6, -0.2, { len: 2, box: true });
    fuel('drum_red', -4.9, 26.3, 0.3); put('drum_blue', -5.8, 28.6, 1.2, { box: false }); put('drum_blue', -6.4, 28.0, 0.4, { box: false });
    /* the task force's own car, drawn up inside the gate with its lights going */
    { const w = car('police', -3.7, 41.6, 0, 5.3); if (w) { w.rotation.y = POLRY; ST.lights = [{ x: -3.7, y: 1.5, z: 41.6, dx: 0.42, dz: 0.1 }]; addBox(-3.7, 41.6, 1.0, 2.6, 0.3, 1.3).m = 'car' } }
    for (const [x, z] of [[-12, 44], [12, 44], [-12, 20], [12, 20]]) lamp(x, z, 7, x < 0 ? Math.PI / 2 : -Math.PI / 2);

    // ---------- 2. the container yard (z 0-30) ----------
    stack(-6, 24, 1, false, 0); stack(6.5, 22, 1, false, 1); stack(-9.5, 19, 2, true, 2); stack(10, 17, 2, true, 0);
    stack(-16, 26, 3, true, 1); stack(16.5, 26, 3, true, 2); stack(-22, 18, 2, true, 0); stack(22, 16, 2, true, 1);
    // the stacks (z 0-12): walls of containers two high either side, gaps between them for crooks to step out of
    for (const [x, z, n, p] of [[-8, 10, 2, 0], [-8, 3, 2, 1], [8, 10, 2, 2], [8, 3, 1, 0], [-14, 6, 3, 1], [14, 6, 3, 2]]) stack(x, z, n, true, p);
    /* deep blocks behind, out of play, so the yard reads full */
    for (const [x, z, n] of [[-28, 24, 3], [-28, 16, 2], [-34, 24, 2], [-34, 10, 4], [28, 24, 2], [28, 10, 3], [34, 24, 4], [34, 10, 2], [22, 4, 2], [-40, 24, 3], [40, 10, 3], [-40, 10, 2], [40, 24, 2]]) stack(x, z, n, true, (x * 7 + z) & 3);
    /* the cover props by the lane */
    put('jersey', -2.8, 6.5, 0.15, { len: 2, box: true });
    pallet(12.4, 14.2, 0.3); put('drum_blue', 12.0, 14.0, 0, { y: 0.135 }); put('drum_blue', 12.65, 14.3, 1, { y: 0.135 }); put('drum_red', 12.3, 14.75, 2, { y: 0.135 }); addBox(12.4, 14.4, 0.7, 0.6, 0, 1.05);
    pallet(-12.5, 13.6, 0); for (let i = 0; i < 4; i++) put('carton', -12.8 + (i & 1) * 0.55, 13.4 + (i >> 1) * 0.45, (i * 0.3) % 1, { y: 0.135, s: 1.15 }); put('carton', -12.5, 13.6, 0.2, { y: 0.135 + 0.34 * 1.15 + 0.005, s: 1.15 });
    for (let i = 0; i < 4; i++) put('tyre', 3.2 + i * 0.24, 13.8, 0.1 * (i % 2), { s: 1.2, box: false });
    fuel('propane', -5.6, 6.0, 0.4); fuel('propane', -5.3, 5.6, 1.4); fuel('drum_red', 5.5, 5.3, 0.6); fuel('drum_red', 6.0, 5.9, 2.1);
    /* the gang's stock: arms crates, broken open on the yard floor */
    put('armscrate', 2.2, 7.0, 0.12, { len: 2.1, box: true }); put('toolcrate', 1.95, 7.0, 0.1, { y: 0.725, s: 0.85, box: true }); put('toolcrate', 2.72, 7.02, -0.14, { y: 0.725, s: 0.85, box: true }); /* two tool boxes on the lid, about 1.02 m in all: he is hidden while he crouches (0.85 m) and shows from the belt up */ put('armscrate', 3.9, 9.6, -0.9, { len: 1.6, box: true }); put('toolcrate', -4.7, 9.9, 0.5, { len: 1.1, box: true }); put('toolcrate', -4.5, 10.8, -0.3, { len: 1.1, box: true }); put('jerry', -3.8, 15.9, 0.2); put('handtruck', 4.2, 19.0, -0.6);
    put('generator', -12.8, 22.0, 0.6, { box: true }); put('ubox', 15.2, 12.4, -Math.PI / 2, { box: true });
    /* yard light towers */
    for (const [x, z] of [[-19, 12.5], [19, 12.5], [-25, 33], [25, 31]]) { cyl(x, z, 0.32, 0, 18, steel, 1.5, 3, 10, { rt: 0.22 }); mbox(x - 1.2, x + 1.2, 18, 18.15, z - 0.6, z + 0.6, grate, 1);
      for (const u of [-0.8, 0, 0.8]) put('seclight', x + u, z + 0.35, Math.PI, { y: 17.5, s: 1.4, cast: false }); addBox(x, z, 0.4, 0.4, 0, 18) }
    /* a container on a road trailer, waiting at the yard's edge */
    { const x = -21, z = -1; mbox(x - 1.1, x + 1.1, 0.95, 1.2, z - 6.2, z + 6.2, steel, 2); for (const dz of [-5.2, -4.0, 4.6]) for (const dx of [-1.0, 1.0]) put('tyre', x + dx, z + dz, Math.PI / 2, { s: 1.65, box: false });
      container(x, 1.21, z, Math.PI / 2, 5); addBox(x, z, 1.25, 6.2, 0, 3.8) }
    /* sheds round the yard (corrugated, roller doors, windows, signs) */
    shed(-50, -36, 30, 48, 9, { doors: [['e', 35], ['e', 43]], wins: [['e', 32, 6.5], ['e', 46, 6.5]] }); sign('fork', 2.4, 1.45, -35.88, 3.4, 39, Math.PI / 2, 0.06);
    shed(36, 52, 30, 46, 10, { doors: [['w', 34], ['w', 40]], wins: [['w', 44.2, 7]] }); sign('hf', 9, 1.7, 35.85, 8.0, 38, -Math.PI / 2, 0.1);
    shed(28, 44, 48, 60, 7, { doors: [['n', 36]], wins: [['n', 31, 5], ['n', 41, 5]] });
    /* the fuel tanks to the west and a silo pair to the east */
    for (const [x, z, r, h] of [[-27, 4, 4.4, 9], [-27, -8.5, 4.4, 9], [-36, -2, 3.2, 7]]) { cyl(x, z, r, 0, h, mat('tank', { r: 0.6 }), 1, 1, 20, { wrap: true, wrapV: true }); cyl(x, z, r + 0.15, h, h + 0.25, steel, 2, 1, 20);
      const cg = new THREE.ConeGeometry(r + 0.15, 1.2, 20, 1); metricUV(cg, 3); place(cg, mat('steel', { c: 0xdcdcd4 }), x, h + 0.85, z); addBox(x, z, r, r, 0, h) }
    for (const [x, z] of [[30, 2], [36.5, 2]]) { cyl(x, z, 3, 2.5, 18, mat('tank', { r: 0.6 }), 1, 1, 16, { wrap: true, wrapV: true }); const cg = new THREE.ConeGeometry(3, 2.5, 16, 1); cg.rotateX(Math.PI); metricUV(cg, 3); place(cg, steel, x, 1.25, z, 0, true);
      cyl(x, z, 3.1, 18, 18.3, steel, 2, 1, 16); addBox(x, z, 3, 3, 0, 18) }
    for (const [x, z] of [[27.5, -0.5], [32.5, -0.5], [27.5, 4.5], [32.5, 4.5], [34, -0.5], [39, -0.5], [34, 4.5], [39, 4.5]]) mbox(x - 0.15, x + 0.15, 0, 2.6, z - 0.15, z + 0.15, steel, 1);

    // ---------- 3-4. the warehouse (x -15..15, z -6..-34): Halcyon Freight's bonded store ----------
    const H = 8, wz0 = -6, wz1 = -34, wm = mat('wh_wall', { r: 0.7, m: 0.1 }), wi = mat('wh_in', { r: 0.75 }), wd = mat('wh_in', { r: 0.7, c: 0xa64036 });   /* 0.19.0: the end wall is painted sheet of its own, with the side walls' red band carried round */
    for (const [x0, x1] of [[-15, -3.5], [3.5, 15]]) { mbox(x0, x1, 0, H, wz0 - 0.3, wz0, wm, 4, 8, { col: true }); mbox(x0, x1, 0, 1.2, wz1, wz1 + 0.3, wd, 3, 3, { col: H }); mbox(x0, x1, 1.2, H, wz1, wz1 + 0.3, wi, 3) }
    mbox(-3.5, 3.5, 4.6, H, wz0 - 0.3, wz0, wm, 4, 8); mbox(-3.5, 3.5, 4.6, H, wz1, wz1 + 0.3, wi, 3);
    mbox(-15.3, -15, 0, H, wz1, wz0 - 0.3, wm, 4, 8, { col: true }); mbox(15, 15.3, 0, H, wz1, wz0 - 0.3, wm, 4, 8, { col: true });
    mbox(-15.3, -15, 0, H, wz0 - 0.3, wz0, wm, 4, 8); mbox(15, 15.3, 0, H, wz0 - 0.3, wz0, wm, 4, 8);
    /* door frames (hazard jambs), roller drums, the raised curtains peeking below them */
    for (const zf of [wz0 + 0.076, wz1 - 0.076]) for (const x of [-3.675, 3.675]) for (const a of hazBar(0.35, 4.6, 0.15, [332, 428, 380, 500], 9)) a.position.set(x, 0, zf);
    for (const [zf, ry] of [[wz0 + 0.25, 0], [wz1 - 0.25, Math.PI]]) { const g = new THREE.CylinderGeometry(0.26, 0.26, 7.6, 12); g.rotateZ(Math.PI / 2); metricUV(g, 2); place(g, mat('steel', { c: 0xb4bcc4, r: 0.5, m: 0.4 }), 0, 4.88, zf - (ry ? -0.08 : 0.08), 0); place(atlasBox(7, 0.5, 0.06, { pz: [0, 400, 256, 512], d: [2, 2, 4, 4] }, [256, 512]), mat('rdoor'), 0, 4.35, zf - 0.38 * (ry ? -1 : 1) + (ry ? 0.03 : -0.03), ry) }
    /* front: the company board, windows, a forklift warning, the lamp over the door */
    sign('hf', 11, 2.06, 0, 6.55, wz0 + 0.06, 0, 0.1);
    for (const x of [-10, 10]) windowBox(x, 2.9, wz0 + 0.04, 4, 1.4, 0);
    sign('fork', 1.6, 0.96, -6.0, 2.2, wz0 + 0.03, 0, 0.04); sign('smoke', 0.6, 0.9, 5.6, 2.0, wz0 + 0.03, 0, 0.04);
    for (const x of [-5, 5]) put('seclight', x, wz0 + 0.3, 0, { y: 4.9, s: 1.0, cast: false });
    /* clerestory windows down both sides, inside and out */
    for (let z = -10; z > -32; z -= 6) for (const s of [-1, 1]) { windowBox(s * 15.335, 6.2, z, 3, 1.3, s * Math.PI / 2); windowBox(s * 14.965, 6.2, z, 3, 1.3, -s * Math.PI / 2) }
    /* roof in two halves with a skylight run down the middle; steel trusses under it */
    mbox(-15.45, -2, H, H + 0.3, wz1 - 0.25, wz0 + 0.25, mat('roof'), 4); mbox(2, 15.45, H, H + 0.3, wz1 - 0.25, wz0 + 0.25, mat('roof'), 4);
    /* 0.8.2: the skylight stops short of the end walls, so the roof line runs unbroken seen from the yard and the pier */
    for (const z of [wz0 + 0.25, wz1 + 0.3]) mbox(-2, 2, H, H + 0.3, z - 0.55, z, mat('roof'), 4);
    for (let z = -9; z > -34; z -= 5) { mbox(-15, 15, 7.45, 7.75, z - 0.12, z + 0.12, steel, 2); mbox(-2.05, -1.95, 7.75, 8.0, z - 0.6, z + 0.6, steel, 1); mbox(1.95, 2.05, 7.75, 8.0, z - 0.6, z + 0.6, steel, 1) }
    for (const x of [-2.05, 1.95]) mbox(x, x + 0.1, 7.75, 8.36, wz1 + 0.3, wz0 - 0.3, steel, 2);
    /* the catwalk round three walls at 3.6 m: grating, stringers, posts, kick plates, rails */
    for (const [x0, x1, z0, z1] of [[-15, -11.5, wz1 + 3.5, wz0 - 0.3], [11.5, 15, wz1 + 3.5, wz0 - 0.3], [-15, 15, wz1 + 0.3, wz1 + 3.5]]) mbox(x0, x1, 3.45, 3.6, z0, z1, grate, 1.5);
    for (const x of [-11.62, 11.5]) mbox(x, x + 0.12, 3.15, 3.45, wz1 + 3.5, wz0 - 0.3, steel, 2); mbox(-11.5, 11.5, 3.15, 3.45, wz1 + 3.5, wz1 + 3.62, steel, 2);
    for (let z = wz0 - 2; z > wz1 + 3; z -= 4) for (const x of [-11.62, 11.5]) mbox(x, x + 0.12, 0, 3.15, z - 0.06, z + 0.06, steel, 1, 1);
    for (let x = -11.5; x <= 11.5; x += 4.6) mbox(x - 0.06, x + 0.06, 0, 3.15, wz1 + 3.5, wz1 + 3.62, steel, 1, 1);
    for (const y of [4.05, 4.5]) { mbox(-11.56, -11.46, y, y + 0.07, wz1 + 3.45, wz0 - 0.3, ys, 2); mbox(11.46, 11.56, y, y + 0.07, wz1 + 3.45, wz0 - 0.3, ys, 2); mbox(-11.455, 11.455, y + 0.005, y + 0.075, wz1 + 3.47, wz1 + 3.55, ys, 2) }
    mbox(-11.6, -11.44, 3.6, 3.75, wz1 + 3.5, wz0 - 0.3, ys, 2); mbox(11.44, 11.6, 3.6, 3.75, wz1 + 3.5, wz0 - 0.3, ys, 2); mbox(-11.44, 11.44, 3.6, 3.75, wz1 + 3.44, wz1 + 3.6, ys, 2);
    for (let z = wz0 - 1; z > wz1 + 3.4; z -= 2) for (const x of [-11.54, 11.48]) mbox(x, x + 0.06, 3.75, 4.5, z - 0.03, z + 0.03, ys, 1);
    for (let x = -11; x < 11.4; x += 2) mbox(x - 0.03, x + 0.03, 3.75, 4.5, wz1 + 3.48, wz1 + 3.54, ys, 1);
    /* a stair up to the east catwalk */
    for (let i = 0; i < 12; i++) mbox(9.6, 11.3, i * 0.3 + 0.2, i * 0.3 + 0.28, -13.5 - i * 0.28 - 0.28, -13.5 - i * 0.28, grate, 1);
    for (const x of [9.5, 11.32]) beam(new V3(x + 0.05, 0.15, -13.3), new V3(x + 0.05, 3.5, -17.0), 0.1, steel);
    for (const x of [9.48, 11.4]) beam(new V3(x + 0.02, 1.15, -13.3), new V3(x + 0.02, 4.5, -17.0), 0.05, ys);
    /* racking under the side catwalks, stocked with cartons and crates */
    for (let z = -10; z > -30; z -= 4.6) for (const s of [-1, 1]) { put('shelves', s * 13.3, z, s * Math.PI / 2, { h: 2.6, cast: false }); for (let k = 0; k < 2; k++) put('carton', s * 13.3 + (k - 0.5) * 0.1, z + (k - 0.5) * 0.9, k * 0.4, { y: 0.06 + k * 1.3, s: 1.2, cast: false }) }
    // crates and pallets: cover for the warehouse fight (same spots and sizes as before)
    const CK = ['crate', 'crate3', 'crate2'];
    [[-6, -14, 1.4], [-7.4, -14.2, 1.1], [5.5, -12, 1.4], [7, -12.4, 1.2], [6.2, -12.2, 1.1], [-5, -22, 1.05], [4.5, -24, 1.05], [-9, -26, 1.2], [9, -27, 1.4], [-2.6, -21.4, 1]].forEach(([x, z, s], i) => {
      const y0 = (x === 6.2) ? 1.401 : 0; crate(x, z, s, y0, CK[i % 3], true, (i % 3 - 1) * 0.06) });
    pallet(-9.4, -18, 0.4); put('drum_blue', -9.6, -18.2, 0, { y: 0.135 }); put('drum_blue', -9.0, -17.8, 0, { y: 0.135 }); pallet(9.6, -20.5, -0.2); put('ibc', 9.6, -20.5, 0.1, { y: 0.135, s: 1.6 });
    /* stock stacked under the back catwalk, and the company board over the back door */
    crate(-13.6, -32.6, 1.3, 0, 'crate2', true); crate(-13.6, -32.6, 1.2, 1.301, 'crate2', false, 0.1); crate(-12.1, -32.7, 1.2, 0, 'crate', true, -0.05);
    crate(13.5, -32.5, 1.4, 0, 'crate', true); crate(12.0, -32.8, 1.0, 0, 'crate3', true, 0.1); crate(13.5, -32.5, 1.0, 1.401, 'crate3', false, -0.1);
    for (const x of [-9.2, 9.4]) { pallet(x, -32.8, 0); for (let k = 0; k < 6; k++) put('carton', x - 0.3 + (k % 2) * 0.55, -33.0 + ((k >> 1) % 2) * 0.45, 0.05 * k, { y: 0.135 + (k >> 2) * 0.395, s: 1.15, cast: false }) }
    sign('hf', 6, 1.12, 0, 6.1, -33.64, 0, 0.1);
    /* 0.19.0: two shut loading doors under the catwalk, and the sprinkler main along the wall over it, with a drop to the floor in each corner */
    for (const x of [-5.4, 5.4]) piece('h_shutter', 'rollershutter_door', x, 0, wz1 + 0.301, 0, 0, 0, 2.0, 1.15, 1, { cast: false });
    { const N = 'modular_industrial_pipes_01_pipe0', zp = wz1 + 0.42, L = 28.78 / 15; for (let i = 0; i < 15; i++) piece('h_pipe', N + 2, -14.39 + (i + 0.5) * L, 7.05, zp, 0, 0, Math.PI / 2, 1, L / 1.96, 1, { cast: false });
      for (const s of [-1, 1]) { piece('h_pipe', N + 6, s * 14.6, 7.05, zp, 0, s < 0 ? 0 : Math.PI, 0, 1, 1, 1, { cast: false }); const D = 6.87 / 4; for (let i = 0; i < 4; i++) piece('h_pipe', N + 2, s * 14.6, (i + 0.5) * D, zp, 0, 0, 0, 1, D / 1.96, 1, { cast: false }) } }
    put('handtruck', -3.8, -30.6, 0.7); put('generator', 8.4, -31, 0.2); put('jerry', 8.0, -30.2, 0.9); pallet(-7, -31, 0.1); pallet(-7, -31, 0.1, 0.14); crate(-7, -31, 0.9, 0.28, 'crate2', false);
    for (const z of [-12, -20, -28]) { W.lampHeads.push(0, 7.2, z); for (const x of [-6, 6]) { put('hlamp', x, z, 0, { y: 5.9, h: 1.2, cast: false }); mbox(x - 0.015, x + 0.015, 7.1, 8.0, z - 0.015, z + 0.015, steel, 1) } }
    /* the loading bay in front of the roller door: crates to duck behind, a dock leveller, bollards */
    for (const [x, z, sz] of [[-3.8, -2.6, 0.95], [-5.0, -2.3, 1.1], [4.4, -2.0, 0.95]]) crate(x, z, sz, 0, sz > 1 ? 'crate2' : 'crate');
    for (const x of [-4.2, 4.2]) { cyl(x, -5.2, 0.16, 0, 1.1, ys, 1, 1, 10); addBox(x, -5.2, 0.16, 0.16, 0, 1.1) }
    pallet(-7.8, -3.2, 0.2); pallet(-7.8, -3.2, 0.25, 0.14); pallet(-7.8, -3.2, 0.15, 0.28); pallet(8.0, -3.4, -0.3); put('pcrate', 8.0, -3.4, 0.2, { y: 0.135, s: 1.4 });
    put('trash', 13.6, -4.6, 0); put('ubox', -14.0, -4.6, Math.PI, { box: true });

    // ---------- 5-6. the pier (x -6..6, z -38..-76) and the Meridian Star moored to the west ----------
    mbox(-6, 6, -0.32, -0.001, -76, -38.001, wood, 2.5, 2.5, { cast: false });
    for (let z = -40; z > -76; z -= 4) for (const x of [-5.6, 5.6]) cyl(x, z, 0.22, -1.6, -0.33, mat('pallet', { c: 0x6a5a48 }), 1, 1, 8);
    for (const x of [-5.75, 5.75]) mbox(x - 0.18, x + 0.18, -0.001, 0.22, -76, -38.2, mat('pallet', { c: 0x9a8a70 }), 1.2);
    mbox(-6, 6, -0.001, 0.22, -76.3, -76, mat('pallet', { c: 0x9a8a70 }), 1.2);
    for (let z = -42; z > -76; z -= 6) for (const x of [-5.4, 5.4]) if (!(x > 0 && z === -54)) bollard(x, x < 0 && z === -48 ? -46.6 : z, 0);   /* the west one at -48 stood in the foot of the gangway */
    for (let z = -44; z > -76; z -= 8) for (const x of [-6.05, 6.05]) put('tyre', x, z, Math.PI / 2, { y: -0.9, s: 1.2, cast: false });
    addBox(-6.3, -57, 0.3, 19, 0, 0.6).m = 'wood'; addBox(6.3, -57, 0.3, 19, 0, 0.6).m = 'wood';           /* the pier edges stop rounds low */
    for (const [z, s] of [[-46, 1], [-58, -1], [-70, 1]]) lamp(s * 5.2, z, 6, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    put('lifebuoy', 5.9, -61.4, -Math.PI / 2, { y: 0.9, s: 1.0, cast: false }); mbox(5.92, 6.0, 0.2, 1.8, -61.5, -61.3, mat('rust'), 1); put('lifebuoy', -5.9, -66, Math.PI / 2, { y: 0.9, s: 1.0, cast: false }); mbox(-6.0, -5.92, 0.2, 1.8, -66.1, -65.9, mat('rust'), 1);
    sign('pier', 2.4, 1.2, 2.1, 2.55, -38.5, 0, 0.06); for (const x of [1.5, 2.7]) cyl(x, -38.5, 0.06, 0, 2.05, steel, 1, 1, 6);   /* clear of the back door's jamb and the catwalk post from the warehouse stop */
    // ship: hull from x -22 to -8, a pointed bow at the south (z -39.5), a square stern at the north, the deck at 3.05 m
    { const P = [[-8, -47], [-8, -80], [-10, -84], [-20, -84], [-22, -80], [-22, -47], [-18.6, -40.6], [-15, -39.6], [-11.4, -40.6]];
      const hm = mat('hull', { r: 0.6, m: 0.2 }), bm = mat('bulwark', { r: 0.75 });
      /* walls as quads per edge: outward hull (y -1.2..3.0), bulwark (3.0..4.1, gap for the gangway), inner bulwark face, a cap */
      const pos = [], nor = [], uvs = []; let u = 0; const quad = (ax, az, bx, bz, y0, y1, u0, u1, v0, v1, arr) => { const nx = bz - az, nz = -(bx - ax), l = Math.hypot(nx, nz);
        const n = [-nx / l, 0, -nz / l]; arr.p.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az); for (let i = 0; i < 6; i++) arr.n.push(...n);
        arr.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1) };
      const A = { p: pos, n: nor, u: uvs }, B = { p: [], n: [], u: [] }, C = { p: [], n: [], u: [] };
      for (let i = 0; i < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], L = Math.hypot(bx - ax, bz - az), u1 = u + L / 8;
        /* the shape runs clockwise seen from above, so (dz, -dx) points outward */
        quad(ax, az, bx, bz, -1.2, 3.05, u, u1, 0, 4.25 / 5.3, A);
        if (i === 0) { /* the gangway gap at z -47.6..-49.2 on the pier side */
          const f = t => [ax + (bx - ax) * t, az + (bz - az) * t], t0 = (47.4 - 47) / 33, t1 = (49.4 - 47) / 33;
          /* 0.13.0: and a second one at z -54.6..-56.6, where the cop comes back down */
          const t2 = (54.6 - 47) / 33, t3 = (56.6 - 47) / 33, [c0x, c0z] = f(t0), [c1x, c1z] = f(t1), [c2x, c2z] = f(t2), [c3x, c3z] = f(t3);
          quad(ax, az, c0x, c0z, 3.05, 4.1, u, u + t0 * L / 8, 4.25 / 5.3, 1, A); quad(c1x, c1z, c2x, c2z, 3.05, 4.1, u + t1 * L / 8, u + t2 * L / 8, 4.25 / 5.3, 1, A); quad(c3x, c3z, bx, bz, 3.05, 4.1, u + t3 * L / 8, u1, 4.25 / 5.3, 1, A) }
        else quad(ax, az, bx, bz, 3.05, 4.1, u, u1, 4.25 / 5.3, 1, A);
        u = u1 }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); add(g, hm);
      /* inner bulwark: the same outline pulled in 0.18 m, faces turned inward */
      const cx = -15, cz = -61.8, Q = P.map(([x, z]) => [cx + (x - cx) * (1 - 0.18 / 7), cz + (z - cz) * (1 - 0.18 / 22.5)]);
      for (let i = 0; i < Q.length; i++) { const [ax, az] = Q[(i + 1) % Q.length], [bx, bz] = Q[i]; if (i === 0) { for (const [z0, z1] of [[bz, -47.4], [-49.4, -54.6], [-56.6, az]]) quad(ax, z1, bx, z0, 3.05, 4.1, 0, Math.abs(z1 - z0) / 3, 0, 0.35, B); continue } quad(ax, az, bx, bz, 3.05, 4.1, 0, Math.hypot(bx - ax, bz - az) / 3, 0, 0.35, B) }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); add(g2, bm);
      /* the bulwark cap and the deck (deck shape is the inner outline, at 3.05) */
      const sh = new THREE.Shape(); Q.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
      const dg = new THREE.ShapeGeometry(sh); dg.rotateX(-Math.PI / 2); dg.translate(0, 3.05, 0); metricUV(dg, 8); add(dg, mat('deck', { r: 0.8 }), false);
      /* the cap, edge by edge, left open over both gangways */
      { const v = [], tri = (a, b, c) => v.push(a[0], 4.1, a[1], b[0], 4.1, b[1], c[0], 4.1, c[1]), strip = (a, b, c, d) => { tri(a, c, b); tri(b, c, d) }, on = (p, q, z) => [p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]), z];
        for (let i = 0; i < P.length; i++) { const p = P[i], p2 = P[(i + 1) % P.length], q = Q[i], q2 = Q[(i + 1) % Q.length]; if (i) { strip(p, p2, q, q2); continue } for (const [a, b] of [[null, -47.4], [-49.4, -54.6], [-56.6, null]]) strip(a === null ? p : on(p, p2, a), b === null ? p2 : on(p, p2, b), a === null ? q : on(q, q2, a), b === null ? q2 : on(q, q2, b)) }
        const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const nn = []; for (let k = 0; k < v.length; k += 9) { const up = (v[k + 5] - v[k + 2]) * (v[k + 6] - v[k]) - (v[k + 3] - v[k]) * (v[k + 8] - v[k + 2]); if (up < 0) { for (let m = 0; m < 3; m++) { const t = v[k + 3 + m]; v[k + 3 + m] = v[k + 6 + m]; v[k + 6 + m] = t } } nn.push(0, 1, 0, 0, 1, 0, 0, 1, 0) }
        cg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); metricUV(cg, 2); add(cg, bm, false) }
      /* steel on it: a round rail along the cap (open over both gangways), a post closing each cut end, and tapered stays welded to the plates every 2 m or so */
      { const rm = mat('steel', { c: 0xdcdcd4 }), mid = (i, z) => { const p = [(P[i][0] + Q[i][0]) / 2, (P[i][1] + Q[i][1]) / 2]; return z === undefined ? p : [p[0], z] };
        const rail = ([ax, az], [bx, bz]) => { const L = Math.hypot(bx - ax, bz - az), g = new THREE.CylinderGeometry(0.1, 0.1, L + 0.04, 10), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * L); const o = add(g, rm); o.position.set((ax + bx) / 2, 4.04, (az + bz) / 2); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(bx - ax, 0, bz - az).normalize()) };
        rail(mid(0), mid(0, -47.4)); rail(mid(0, -49.4), mid(0, -54.6)); rail(mid(0, -56.6), mid(1)); for (let i = 1; i < P.length; i++) rail(mid(i), mid((i + 1) % P.length));
        for (const z of [-47.4, -49.4, -54.6, -56.6]) mbox(-8.2, -7.98, 3.05, 4.06, z - 0.04, z + 0.04, rm, 1);
        const stay = (x, z, s) => { const g = new THREE.BoxGeometry(0.17, 1.0, 0.06), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const far = a.getX(i) * s > 0; a.setXYZ(i, x + s * (far ? (a.getY(i) > 0 ? 0.05 : 0.16) : -0.01), 3.55 + a.getY(i), z + a.getZ(i)) } add(metricUV(g, 3, 3, 3.05), bm) };
        for (const z of [-49.7, -52.4, -54.3, -56.9, -58.9, -60.9, -62.9, -65.2, -67.8, -69.5, -71.5, -73.5, -75.5, -77.5, -79.5]) stay(-8.18, z, -1); for (let z = -50; z > -80; z -= 2) stay(-21.82, z, 1) }
      addBox(-15, -62, 7, 22.5, 0, 3.05);
      /* the ship's name and draft marks, painted on the pier side */
      decal('decals', [0, 0, 512, 96], 7.5, 1.4, -7.97, 2.1, -64, Math.PI / 2); decal('decals', [0, 144, 64, 512], 0.6, 3.6, -7.97, 0.9, -53.5, Math.PI / 2); decal('decals', [0, 144, 64, 512], 0.6, 3.6, -7.97, 0.9, -78.5, Math.PI / 2) }
    /* wheelhouse aft: two decks of white plating, glass set in frames all round the bridge, portholes below; on its roof the mast, radar and rails, and the funnel behind, off a real ship */
    { const wh = mat('wheel', { r: 0.6 }); mbox(-20, -10, 3.05, 6.0, -80.5, -72, wh, 3, 3, { v0: 3.05 }); mbox(-21.2, -8.8, 6.0, 9.0, -79.5, -73, wh, 3, 3, { v0: 6.0 });
      winBand(-15, 7.85, -73, 11.6, 1.15, 9, 0); for (const s of [-1, 1]) { winBand(-15 + s * 6.2, 7.85, -76.25, 5.7, 1.15, 4, s * Math.PI / 2); for (let i = 0; i < 5; i++) porthole(-15 + s * 5, 5.0, -73.4 - i * 1.5, s * Math.PI / 2) }
      for (const x of [-19, -17.5, -16, -14.5, -13, -10.5]) porthole(x, 5.0, -72, 0);
      mbox(-21.6, -8.4, 9.0, 9.25, -79.9, -72.6, steel, 2); mbox(-20.4, -9.6, 5.95, 6.05, -80.9, -71.6, steel, 2); addBox(-15, -76.2, 5, 4.2, 0, 9);
      piece('h_ship', 'ship_mast', -15, 9.25, -76.0, 0, 0, 0, 0.68); addBox(-14.84, -76.9, 0.25, 0.25, 0, 14);
      mbox(-17.2, -12.8, 3.05, 5.65, -83.95, -80.5, wh, 3, 3, { v0: 3.05 }); addBox(-15, -82.225, 2.2, 1.725, 0, 5.65); piece('h_ship', 'ship_funnel', -15, 5.65, -81.74, 0, 0, 0, 0.68); addBox(-15, -81.74, 1.73, 2.17, 0, 16.2);   /* it stands on its own deckhouse, so the red casing shows over the wheelhouse and not the exhausts alone */
      for (const x of [-19.5, -10.5]) { cyl(x, -71.6, 0.05, 3.05, 4.6, steel, 1, 1, 6) } sign('noent', 0.7, 0.7, -15, 4.0, -71.97, 0, 0.04) }
    /* deck cargo: containers lashed down the middle, a deck crane, coils of gear */
    for (const [z, n, p] of [[-45.5, 2, 0], [-52, 1, 1], [-58.5, 2, 2]]) for (let i = 0; i < n; i++) container(-15, 3.05 + i * 2.6, z, Math.PI / 2 + (i ? 0.03 : 0), p * 2 + i + 1);
    /* 0.19.0: the deck's walkway lines, hatched keep-clear pads at both gangways and the wheelhouse door */
    { const y = 3.075; lineZ(PAINT.yel, 0.14, -13.45, -50, -70, y); lineZ(PAINT.yel, 0.14, -8.85, -50, -54.4, y); lineZ(PAINT.yel, 0.14, -8.85, -56.8, -70, y);
      for (const z of [-48.4, -55.6]) paint(PAINT.pad, 1.9, 0.95, -8.8, z, Math.PI / 2, y); paint(PAINT.pad, 1.5, 0.75, -11.6, -71.35, 0, y) }
    /* the fire main along the inside of the bulwark: up out of the deck, a valve, down again, held off the plates by brackets; a lifebuoy and a hose cabinet aft of it */
    { const src = M.h_pipes && M.h_pipes.scene.getObjectByName('pipe_200cm_metal'); let red = null; if (src) src.traverse(m => { if (m.isMesh && !red) { red = m.material.clone(); red.color.set(0xb23a2a) } });
      const o = { m: red, cast: false }, x = -8.38, y = 3.45, q = -Math.PI / 2, run = (z0, z1) => { const n = Math.ceil((z0 - z1) / 2 - 0.01), L = (z0 - z1) / n; for (let i = 0; i < n; i++) piece('h_pipes', 'pipe_200cm_metal', x, y, z0 - i * L, q, 0, 0, 1, L / 2, 1, o) };
      for (const [z, s] of [[-57.4, 1], [-67.4, -1]]) { piece('h_pipes', 'pipe_100cm_metal', x, 3.05, z, 0, 0, 0, 1, 0.21, 1, o); piece('h_pipes', 'pipe_turn_long_metal', x, 3.25, z, 0, s * Math.PI / 2, 0, 1, 1, 1, o) }
      run(-57.59, -59.6); piece('h_pipes', 'pipe_valve_large_metal', x, y, -59.6, q, 0, 0, 1, 1, 1, o); run(-60.1, -67.21); for (const z of [-58.5, -61.4, -64.2, -66.6]) piece('h_pipes', 'pipe_support_long_metal', x + 0.203, y, z, q, q, 0, 1, 1, 1, o);
      put('lifebuoy', -8.26, -68.7, -Math.PI / 2, { y: 3.22, s: 1.0, cast: false }); put('ubox', -8.4, -70.4, -Math.PI / 2, { y: 3.05, h: 1.02, cast: false }) }
    /* 0.13.0: the deck is a stop of its own now: its containers stop rounds, and crates give the crew cover */
    for (const [z, n] of [[-45.5, 2], [-52, 1], [-58.5, 2]]) addBox(-15, z, 1.22, 3.03, 0, 3.05 + n * 2.6).m = 'metal';
    for (const [x, z, k] of [[-12.4, -60.6, 0], [-9.3, -62.4, 1]]) { crate(x, z, 1.05, 3.05, CK[k]); addBox(x, z, 0.525, 0.525, 0, 4.1).m = 'wood' }
    { cyl(-18.6, -66, 0.7, 3.05, 7.0, ys, 2, 2, 12); mbox(-19.4, -17.8, 7.0, 8.4, -67.0, -65.0, ys, 2); beam(new V3(-18.6, 7.8, -66), new V3(-13.2, 13.5, -64.5), 0.45, ys); for (const dx of [-0.35, 0.35]) beam(new V3(-13.2 + dx * 0.4, 13.4, -64.5), new V3(-13.2 + dx, 12.1, -64.5), 0.03, steel); piece('h_ship', 'ship_hook', -13.2, 12.2, -64.5, 0, 0, 0, 0.5);   /* hoisted right up: its lowest point is 10.9, over the ropes the crew slide down */ addBox(-18.6, -66, 0.8, 0.8, 0, 7) }
    put('drum_blue', -11.0, -69.2, 0.2, { y: 3.05 }); put('drum_red', -10.4, -69.6, 1.0, { y: 3.05 }); put('ibc', -19.2, -70.0, 0.3, { y: 3.05, s: 1.5 });
    /* the gangway from the pier up to the deck, with hand ropes */
    for (const gz of [-48.4, -55.6]) { const G = new THREE.Group(), L = 4.5, ang = Math.atan2(3.05, 3.2);
      const tr = new THREE.Mesh(metricUV(new THREE.BoxGeometry(L, 0.08, 1.2), 1), grate); G.add(tr);
      for (const s of [-0.6, 0.6]) { const r = new THREE.Mesh(metricUV(new THREE.BoxGeometry(L, 0.05, 0.05), 1), ys); r.position.set(0, 1.0, s); G.add(r); const k = new THREE.Mesh(metricUV(new THREE.BoxGeometry(L, 0.18, 0.04), 1), steel); k.position.set(0, 0.1, s); G.add(k);
        for (const t of [-1.8, 0, 1.8]) { const p = new THREE.Mesh(metricUV(new THREE.BoxGeometry(0.04, 1.0, 0.04), 1), steel); p.position.set(t, 0.5, s); G.add(p) } }
      G.position.set(-6.6, 1.5, gz); G.rotation.z = -ang; G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true } }); ROOT.add(G) }
    /* mooring lines from the ship's rail to the pier bollards */
    for (const [z0, z1] of [[-44, -42], [-72, -78]]) beam(new V3(-8.1, 3.9, z0), new V3(-5.4, 0.5, z1 < -76 ? -75.4 : z1), 0.035, mat('pallet', { c: 0xd8c8a0 }));
    // pier crates and the forklift bay at the end
    [[2.2, -51.6, 1.05], [-3.4, -52, 1.05], [3.5, -66.8, 1.1], [-3.8, -65.6, 1.05], [4.7, -69.8, 1.2]].forEach(([x, z, s], i) => crate(x, z, s, 0, CK[(i + 1) % 3]));
    /* 0.8.2: two containers on the pier for the gang to come out of: one beside the second fight, one at the end that the boss kicks open */
    openBox('pc', 4.5, -52.87, 5);
    openBox('bc', -3.2, -69.57, 0);
    put('jersey', 2.4, -74.6, 0, { len: 1.6, box: true });
    fuel('drum_red', 4.7, -72.6, 0); fuel('drum_red', 4.2, -73.6, 1);
    /* buoys and a channel marker out on the water */
    for (const [x, z] of [[22, -60], [34, -88], [-34, -96], [12, -104]]) put('buoy', x, z, rnd() * 6, { y: -1.4, s: 1.6, cast: false });

    // ---------- ship-to-shore cranes on the east quay, booms out over the water ----------
    { const ys = mat('ysteel', { c: 0xd2bd92, r: 0.75, m: 0.1 }); for (const cx of [26, 46]) { const z0 = -26.5, z1 = -36.5, hw = 7;
      for (const x of [cx - hw, cx + hw]) for (const z of [z0, z1]) { mbox(x - 0.55, x + 0.55, 0.6, 30, z - 0.55, z + 0.55, ys, 2, 4, { col: 30 }); mbox(x - 0.9, x + 0.9, 0, 0.6, z - 1.4, z + 1.4, steel, 1) }
      for (const z of [z0, z1]) { mbox(cx - hw - 0.6, cx + hw + 0.6, 11, 12.2, z - 0.5, z + 0.5, ys, 2); mbox(cx - hw - 0.6, cx + hw + 0.6, 30, 31.4, z - 0.6, z + 0.6, ys, 2) }
      for (const x of [cx - hw, cx + hw]) { mbox(x - 0.45, x + 0.45, 11.2, 12, z1, z0, ys, 2); beam(new V3(x, 12, z0), new V3(x, 30, z1), 0.4, ys); beam(new V3(x, 12, z1), new V3(x, 30, z0), 0.4, ys) }
      /* the boom and back-reach, the A-frame and its stays, the machinery house and the driver's cab */
      for (const x of [cx - 1.6, cx + 1.6]) { mbox(x - 0.5, x + 0.5, 31.4, 32.9, -90, z0 + 16, ys, 2, 2, { cast: true }); beam(new V3(x, 46, z1 + 4), new V3(x, 33, -84), 0.3, steel); beam(new V3(x, 46, z1 + 4), new V3(x, 33, z0 + 15), 0.3, steel) }
      for (const x of [cx - 1.6, cx + 1.6]) beam(new V3(x, 31.4, z0 + 1), new V3(x, 46, z1 + 4), 0.6, ys);
      mbox(cx - 4, cx + 4, 33, 37, z0 + 4, z0 + 13, mat('wh_wall'), 4, 8, { v0: 29 }); sign('crane', 8, 1.0, cx, 35, z0 + 13.06, 0, 0.12);
      mbox(cx - 1.4, cx + 1.4, 28.4, 31.2, -48.5, -45.5, white, 2); windowBox(cx, 29.6, -48.54, 2.4, 1.6, Math.PI); mbox(cx - 1.7, cx + 1.7, 31.2, 31.4, -48.8, -45.2, steel, 1);
      /* the trolley, hoist ropes and spreader shuttle slowly out along the boom (not baked: they move) */
      { const T = new THREE.Group(), parts = [[2.6, 1.0, 3.4, 0, 30.9, 0, ys], ...[-0.9, 0.9].flatMap(x => [-1.5, 1.5].map(z => [0.06, 1, 0.06, x, 0, z, steel])), [2.4, 0.5, 6.1, 0, 0, 0, ys]], rope = [];
        for (const [w, h, d, x, y, z, m] of parts) { const o = new THREE.Mesh(metricUV(new THREE.BoxGeometry(w, h, d), 1), m); o.position.set(x, y, z); o.castShadow = true; o.userData.dyn = true; T.add(o); if (h === 1 && w < 0.1) rope.push(o) }
        const sp = T.children[5], ph = cx * 0.37, ld = new THREE.Mesh(atlasBox(6.06, 2.59, 2.44, CF).rotateY(Math.PI / 2), mat(cx < 40 ? 'cont_blue' : 'cont_red', { r: 0.7, m: 0.15 })); ld.castShadow = ld.receiveShadow = true; ld.userData.dyn = true; T.add(ld);   /* a box of the port's own on the hook; it never comes below 6.1 m */ T.position.set(cx, 0, -60); T.children[0].onBeforeRender = () => { const t = performance.now() / 1000 + ph, u = 0.5 - 0.5 * Math.cos(t * 0.12), lift = 0.5 - 0.5 * Math.cos(t * 0.31);
          T.position.z = -53 - u * 30; sp.position.y = 9 + lift * 18; ld.position.y = sp.position.y - 1.545; for (const r of rope) { r.scale.y = 30.4 - sp.position.y; r.position.y = (30.4 + sp.position.y) / 2 } T.updateMatrixWorld(true) };
        T.children[0].frustumCulled = false; ROOT.add(T) } } }

    // ---------- 0.3.0: doors every gunman can be seen coming out of ----------
    /* the guard hut by the gate lane (the gatehouse proper stands beside the gate, out of the first stop's view): a brick booth, a door facing the rail */
    { const x0 = 4.8, x1 = 7.2, z0 = 25.4, z1 = 27.8, Hh = 2.6;
      mbox(x0, x1, 0, Hh, z0, z0 + 0.15, white, 3); mbox(x0, x0 + 0.15, 0, Hh, z0, z1, white, 3); mbox(x1 - 0.15, x1, 0, Hh, z0, z1, white, 3);
      mbox(x0, 5.5, 0, Hh, z1 - 0.15, z1, white, 3); mbox(6.5, x1, 0, Hh, z1 - 0.15, z1, white, 3); mbox(5.5, 6.5, 2.1, Hh, z1 - 0.15, z1, white, 3);
      /* 0.8.2: the brick base stands proud of the plaster on every side (it lay flush with the west wall and the two flickered through each other), capped with a stone sill */
      for (const [a, b, c, d] of [[x0 - 0.04, x1 + 0.04, z0 - 0.04, z1 - 0.15], [x0 - 0.04, 5.41, z1 - 0.15, z1 + 0.04], [6.59, x1 + 0.04, z1 - 0.15, z1 + 0.04]]) { mbox(a, b, 0, 0.5, c, d, brick, 2.4, 1.2); mbox(a - (a < x0 ? 0.03 : 0), b + (b > x1 ? 0.03 : 0), 0.5, 0.56, c - (c < z0 ? 0.03 : 0), d + (d > z1 ? 0.03 : 0), conc, 2) }
      mbox(x0 - 0.15, x1 + 0.15, Hh, Hh + 0.18, z0 - 0.15, z1 + 0.15, steel, 2);
      windowBox(x0 - 0.01, 1.55, 26.6, 1.4, 0.9, -Math.PI / 2); sign('sec', 1.8, 0.45, 6.0, 2.36, z1 + 0.02, 0, 0.04);
      door('hut', 6.0, 0, z1, 0, 0.9, 2.05, { right: true }); addBox((x0 + x1) / 2, (z0 + z1) / 2, 1.2, 1.2, 0, Hh).m = 'stone' }
    /* the warehouse front: a staff door either side of the roller door */
    door('wh_fw', -7.4, 0, wz0 + 0.005, 0); door('wh_fe', 7.0, 0, wz0 + 0.005, 0, 1.0, 2.1, { right: true });
    /* catwalk-level doors: two in the back wall, one at each back corner of the side walls (men step out onto the catwalk, never up from behind its rails) */
    door('cw_bw', -6, 3.6, wz1 + 0.3, 0, 1.0, 2.05); door('cw_be', 6, 3.6, wz1 + 0.3, 0, 1.0, 2.05, { right: true });
    door('cw_w', -15, 3.6, -31.6, Math.PI / 2, 1.0, 2.05, { right: true }); door('cw_e', 15, 3.6, -31.6, -Math.PI / 2, 1.0, 2.05);
    /* the ship: the wheelhouse door onto the main deck, and the bulwark and deck cargo stop rounds (the hull box alone ended at the deck) */
    door('wheel', -11.6, 3.05, -71.99, 0, 0.9, 2.0);
    addBox(-8.09, -64.7, 0.1, 15.3, 0, 4.1); addBox(-8.09, -47.2, 0.1, 0.2, 0, 4.1);
    for (const [z, n] of [[-45.5, 2], [-52, 1], [-58.5, 2]]) addBox(-15, z, 1.22, 3.03, 0, 3.05 + 2.6 * n);

    // ---------- 0.8.0: the set pieces ----------
    BURN.rust.value = TX.rust; BURN.steel.value = TX.steel; BURN.n = TX.steel_n || null;
    /* the van that comes for the cop at the gate; its cover box switches on when it stops */
    { const w = car('van', 0, 0, 0, VANLEN); if (w) { const k = w.scale.x; w.scale.setScalar(1); const dr = rigWheels(w, /^Cylinder/); w.scale.setScalar(k); dyn(w); const to = [-1.2, 28.7], boxes = profile(to[0], to[1], VANRY, 0.95, [[-2.42, 1.75, 2.5], [1.75, 2.05, 2.1], [2.05, 2.35, 1.72], [2.35, 2.7, 1.43], [2.7, 3.05, 1.3], [3.05, 3.4, 1.1]]); for (const b of boxes) b.on = false; w.visible = false;
      const it = shootable('car', w, new V3(to[0], 1.25, to[1]), new V3(1.9, 1.2, 2.4), 9, { boxes, nose: [1.0, 1.8] }); it.on = false; const sx = Math.sin(VANRY), sz = Math.cos(VANRY), path = curve([[0.05, 4], [0, 10], [to[0] - sx * 8, to[1] - sz * 8], to]), v0 = 18, a = 13; ST.movers.van = { o: w, dr, k, path, v0, a, to, t: -1, T: (path.L - v0 * v0 / (2 * a)) / v0 + v0 / a, boxes, it } } }
    /* the gang's car: one in the yard, one across the end of the pier that the boss fights from */
    { const w = car('suv', 5.9, -1.2, SUVF + 0.25, 4.4); if (w) profile(5.9, -1.2, SUVF + 0.25, 0.95, SUVP) }
    { const w = car('suv', 1.5, -71.4, SUVF + 1.25, 4.4); if (w) { dyn(w); const boxes = profile(1.5, -71.4, SUVF + 1.25, 0.95, SUVP); shootable('car', w, new V3(1.5, 0.8, -71.4), new V3(2.2, 0.8, 1.5), 12, { boxes, nose: [-1.4, 0.4], pier: true }) } }
    fuel('drum_red', 3.35, -6.1 + 0.9, 1.0); fuel('drum_red', -5.9, -24.6, 1.0); fuel('propane', 7.2, -25.8, 0.3); fuel('drum_red', 4.9, -49.7, 0.4); fuel('drum_red', -5.0, -66.6, 2.0);
    firstAid(9, 1.402, -27, 0.25); firstAid(-3.4, 1.052, -52, -0.05);
    put('armscrate', -8.6, -21.6, 0.5, { len: 1.9, box: true }); put('armscrate', -8.5, -21.6, 0.35, { len: 1.9, y: 0.65 }); put('toolcrate', 8.0, -17.4, 0.3, { len: 1.1, box: true }); put('armscrate', 4.8, -62.6, 1.2, { len: 1.8, box: true });
    /* the load on the hoist: three crates on a pallet, slung under the roof beam over the warehouse floor */
    { const G = new THREE.Group(), pm = mat('pallet'), cm = mat('ysteel'), st = mat('steel', { r: 0.5, m: 0.5 }), box = (w, h, d, x, y, z, m, rz = 0, rx = 0) => { const o = new THREE.Mesh(metricUV(new THREE.BoxGeometry(w, h, d), 1), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); G.add(o) };
      for (const z of [-0.6, 0, 0.6]) box(1.7, 0.1, 0.12, 0, 0.05, z, pm); for (let i = 0; i < 7; i++) box(0.2, 0.035, 1.35, -0.75 + i * 0.25, 0.118, 0, pm);
      for (const [x, y, z, s, k, r] of [[-0.42, 0.136, 0, 0.78, 'crate2', 0.05], [0.42, 0.136, 0.08, 0.72, 'crate', -0.08], [0, 0.917, 0, 0.7, 'crate3', 0.2]]) { const o = new THREE.Mesh(crateGeo(s), mat(k)); o.position.set(x, y + s / 2, z); o.rotation.y = r; G.add(o) }
      const top = 2.65; for (const [x, z] of [[-0.82, -0.62], [0.82, -0.62], [-0.82, 0.62], [0.82, 0.62]]) { const L = Math.hypot(x, z, top), o = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 5), st); o.position.set(x / 2, 0.1 + top / 2, z / 2); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(-x, top, -z).normalize()); G.add(o) }
      box(0.2, 0.34, 0.16, 0, 2.86, 0, cm);
      G.position.set(HOIST[0], HOIST[1], HOIST[2]); G.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); ROOT.add(dyn(G));
      const it = shootable('load', G, new V3(HOIST[0], HOIST[1] + 1.4, HOIST[2]), new V3(0.95, 1.7, 0.75), 1, { floor: 0 }); it.c.y = HOIST[1] + 1.4;
      cyl(HOIST[0], HOIST[2], 0.02, HOIST[1] + 3.0, 7.5, st, 1, 1, 6); mbox(HOIST[0] - 0.22, HOIST[0] + 0.22, 7.1, 7.46, HOIST[2] - 0.3, HOIST[2] + 0.3, mat('ysteel'), 1) }
    /* daylight falling through the roof slot: soft slabs along the sun's own slope, and the lamps' glow */
    if (!TOUCH) { const sl = [20 / 26, -16 / 26], pos = [], uv = [], quad = (z, k) => { const y0 = 7.9, a = [[-1.95, y0, z], [1.95, y0, z], [1.95 + sl[0] * y0, 0.02, z + sl[1] * y0], [-1.95 + sl[0] * y0, 0.02, z + sl[1] * y0]], U = [[0, 1], [1, 1], [1, 0], [0, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...a[i]); uv.push(...U[i]) } };
      for (let z = -7.5; z > -33; z -= 0.9) if (((-z - 9) % 5 + 5) % 5 > 0.7) quad(z);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 w;varying float vz;void main(){u=uv;w=position;vec4 p=modelViewMatrix*vec4(position,1.0);vz=-p.z;gl_Position=projectionMatrix*p;}',
        fragmentShader: `varying vec2 u;varying vec3 w;varying float vz;uniform float t;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float e=smoothstep(0.0,0.12,u.x)*smoothstep(1.0,0.88,u.x);float k=e*(0.35+0.65*u.y)*(0.55+0.9*n(w*0.8+vec3(t*0.12,-t*0.05,t*0.07)))*smoothstep(0.6,3.5,vz);gl_FragColor=vec4(vec3(1.0,0.90,0.74)*k*0.014,1.0);}` });
      const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 1; q.userData.dyn = true; q.onBeforeRender = () => { m.uniforms.t.value = performance.now() / 1000 }; ROOT.add(q);
      /* dust hanging in it */
      const N = 420, P = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const y = rnd() * 7, x = (rnd() - 0.5) * 3.8 + sl[0] * (7.9 - y), z = -8 - rnd() * 25; P.set([x, y, z], i * 3) }
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: m.uniforms, vertexShader: 'uniform float t;varying float a;void main(){vec3 p=position;p.x+=sin(t*0.3+p.z*3.0)*0.25;p.y+=sin(t*0.23+p.x*5.0)*0.3;p.z+=cos(t*0.2+p.y*4.0)*0.25;vec4 q=modelViewMatrix*vec4(p,1.0);a=smoothstep(0.5,2.0,-q.z)*smoothstep(22.0,8.0,-q.z)*(0.5+0.5*sin(t*1.3+p.x*20.0));gl_PointSize=clamp(26.0/-q.z,1.0,5.0);gl_Position=projectionMatrix*q;}',
        fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-0.5);gl_FragColor=vec4(vec3(1.0,0.9,0.72)*a*smoothstep(0.5,0.1,r)*0.55,1.0);}' });
      const dp = new THREE.Points(dg, dm); dp.frustumCulled = false; dp.userData.dyn = true; ROOT.add(dp);
      const gl = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(1.0, 0.72, 0.38), transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending }), bm = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(6, 4.6, 2.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      for (const z of [-12, -20, -28]) for (const x of [-6, 6]) for (const [mt, sz] of [[gl, 1.0], [bm, 0.4]]) { const sp = new THREE.Sprite(mt); sp.position.set(x, 6.02, z); sp.scale.setScalar(sz); sp.userData.dyn = true; ROOT.add(sp) } }
    /* a burnt-out car: scorched, rusting metal */
    for (const it of ST.items) if (it.kind === 'car' && it.lv === 'harbor') prepBurn(it.o);   /* made now, so the first blast compiles nothing */
    { const w = norm('bottle'); if (w) { w.scale.setScalar(1.15); w.children[0].position.y -= 0.17; ST.src = w; setBottle(w) } }

    // the arena's edges
    addBox(0, -150, 200, 5, 0, 9); addBox(0, 75, 200, 5, 0, 9); addBox(-150, 0, 5, 200, 0, 9); addBox(150, 0, 5, 200, 0, 9);
    return ROOT;
  });
  retroTextures(out); bake(out, 60); out.visible = false; S.add(out);
  /* 0.8.0: the sky lights the scene: a small environment (sky, sun glow, quay) baked once, so steel, glass, paint and water all have something to mirror */
  if (!TOUCH && TX.sky2) W.skyEnv = skyEnv();
  /* hard afternoon sun from the south-west, a bright sky fill, a pale sea haze matched to the sky's horizon */
  regLevel('harbor', out, st, { hemi: W.skyEnv ? 0.3 : 1.15, moon: W.skyEnv ? 4.6 : 2.7, fog: 0x9fb2c8, lamp: { I: 0, R: 1, col: [1, 1, 1] }, day: true });
  return out;
}
/* 0.9.0: the building helpers, shared with the other episodes. use(root) points them at another level's group and returns the old one */
export const KIT = { TX, M, PAINT, mat, add, mbox, cyl, beam, ground, place, metricUV, atlasBox, decal, paint, lineZ, pallet, piece, norm, put, door, crate, fuel, car, firstAid, dyn, use(r) { const o = ROOT; ROOT = r; return o } };
