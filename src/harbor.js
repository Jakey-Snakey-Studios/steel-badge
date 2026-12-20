// Episode 1, Harbor Run: Port Halcyon's container docks in hard afternoon sun.
// Layout (x east, z south; the rail runs north toward -z): the dock gate (z 34-46), the container yard (z 0-30),
// the loading bay and the warehouse (x -15..15, z -6..-34), then the pier (x -6..6, z -38..-76) with the cargo ship
// Meridian Star moored along its west side (deck at 3 m) and open water all round.
import { THREE, S } from './core.js';
import { W, addBox, levelBuild, regLevel, bake } from './world.js';
import { opt } from './core.js';

const V3 = THREE.Vector3;
/* Kenney City Kit Industrial (CC0): containers, tanks, sheds; one shared 512 px colour map, faceted by design */
const FILES = { contA: 'shipping-container-a', contB: 'shipping-container-b', contC: 'shipping-container-c', tank: 'detail-tank', tankL: 'detail-tank-large',
  water: 'water-tower', chim: 'chimney-large', shedA: 'building-a', shedE: 'building-e', shedG: 'building-g', shedK: 'building-k', shedN: 'building-n', shedQ: 'building-q',
  barrier: 'construction-barrier', cone: 'construction-cone', fence: 'fence-1x4', lamp: 'light-square' };
const M = {}; let ROOT = null;

function norm(k) { const g = M[k]; if (!g) return null; const o = g.scene.clone(true); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new V3());
  o.position.sub(new V3(c.x, b.min.y, c.z)); const w = new THREE.Group(); w.add(o); w.userData.size = b.getSize(new V3()); return w }
/* place a model: len = longest side (m), h = height (m); box: collision (false, or its height) */
function put(k, x, z, ry = 0, o = {}) { const w = norm(k); if (!w) return null; const s = w.userData.size;
  let k0 = 1; if (o.len) k0 = o.len / Math.max(s.x, s.z); else if (o.h) k0 = o.h / s.y; w.scale.setScalar(k0);
  w.position.set(x, o.y || 0, z); w.rotation.y = ry; w.traverse(m => { if (m.isMesh) { m.castShadow = o.cast !== false; m.receiveShadow = true } }); ROOT.add(w);
  if (o.box !== false) { w.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(w);
    addBox((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2, 0, typeof o.box === 'number' ? o.box : b.max.y) }
  return w }
/* flat-shaded slabs for the architecture (quay, walls, pier deck, hull): the arcade boards built these from boxes too */
const flat = (col, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: o.r ?? 0.85, metalness: o.m ?? 0, flatShading: true });
function slab(x0, x1, y0, y1, z0, z1, mat, cast = true) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; ROOT.add(m); return m }
function solid(x0, x1, y0, y1, z0, z1, mat) { slab(x0, x1, y0, y1, z0, z1, mat); addBox((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y1) }
/* a container (6.1 x 2.6 m) or a stack of them; along: true runs it north-south (Kenney's containers are long along their own z) */
const CONT = ['contA', 'contB', 'contC'];
function stack(x, z, n = 1, along = false, pick = 0) { for (let i = 0; i < n; i++) put(CONT[(pick + i) % 3], x, z, (along ? 0 : Math.PI / 2) + (i ? (Math.random() - 0.5) * 0.06 : 0), { len: 6.1, y: i * 2.6, box: i ? false : 2.6 * n }) }

export async function buildHarbor() {
  if (ROOT) return ROOT;
  await Promise.all(Object.entries(FILES).map(([k, f]) => opt('assets/harbor/' + f + '.glb').then(g => { M[k] = g })));
  const { out, st } = levelBuild(() => {
    ROOT = new THREE.Group(); ROOT.name = 'level-harbor';
    W.lampHeads = []; W.fires = []; W.climb = [];
    // ---------- palette: sun-bleached concrete, rust, navy steel, safety yellow (Steel Badge's own) ----------
    const quay = flat(0x8e8a80), quayD = flat(0x6f6b62), line = flat(0xe0b22c), sea = flat(0x1f5f86, { r: 0.35 }), seaD = flat(0x184a6a, { r: 0.4 });
    const wallW = flat(0xb8b2a2), wallR = flat(0x8c3b2a), roof = flat(0x5c5a56), steel = flat(0x3c4652, { m: 0.3, r: 0.6 }), wood = flat(0x7a5a3a), hull = flat(0x23324a), hullR = flat(0x8a2c22), deck = flat(0x6a5a46), white = flat(0xd8d6cc), crate = flat(0x9a7a4a), yellow = flat(0xd8a020);

    // ---------- ground and sea ----------
    slab(-60, 60, -0.3, 0, -38, 60, quay, false);                                  /* the quay apron */
    for (let z = 40; z > -36; z -= 8) slab(-0.08, 0.08, 0, 0.01, z - 3, z, line, false);   /* the painted lane down the middle */
    slab(-60, 60, -0.95, -0.9, -140, -38, sea, false); slab(-160, -60, -0.95, -0.9, -140, 60, seaD, false); slab(60, 160, -0.95, -0.9, -140, 60, seaD, false);
    slab(-60, 60, -0.9, 0, -38.6, -38, quayD, false);                                /* the quay wall */
    for (let x = -54; x <= 54; x += 6) if (Math.abs(x) > 7) slab(x - 0.25, x + 0.25, 0, 0.5, -37.7, -37.3, steel);   /* bollards */

    // ---------- 1. the dock gate (z 34-46): a guard hut, the barrier arm, fences off to the sides ----------
    solid(5, 8, 0, 2.6, 36, 39, white); slab(4.8, 8.2, 2.6, 2.85, 35.8, 39.2, roof);
    slab(1, 4.8, 1, 1.12, 37.4, 37.6, yellow, true);                               /* the barrier arm, raised clear of the rail */
    for (const x of [-26, -18, -10]) put('fence', x, 38, 0, { len: 8, box: 1.8 }); for (const x of [14, 22, 30]) put('fence', x, 38, 0, { len: 8, box: 1.8 });
    put('barrier', -3.4, 33, 0.1, { len: 2 }); put('barrier', 3.6, 31, -0.2, { len: 2 }); put('cone', -2.4, 30, 0, { h: 0.7, box: false }); put('cone', 2.4, 28.5, 0, { h: 0.7, box: false });
    for (const [x, z] of [[-12, 44], [12, 44], [-12, 20], [12, 20]]) put('lamp', x, z, 0, { h: 7, box: 0.4 });

    // ---------- 2. the container yard (z 0-30): single boxes for cover near the lane, stacks of two and three behind ----------
    stack(-6, 24, 1, false, 0); stack(6.5, 22, 1, false, 1); stack(-9.5, 19, 2, true, 2); stack(10, 17, 2, true, 0);
    stack(-16, 26, 3, true, 1); stack(16.5, 26, 3, true, 2); stack(-22, 18, 2, true, 0); stack(22, 16, 2, true, 1);
    // the stacks (z 0-12): walls of containers two high either side, gaps between them for crooks to step out of
    for (const [x, z, n, p] of [[-8, 10, 2, 0], [-8, 3, 2, 1], [8, 10, 2, 2], [8, 3, 1, 0], [-14, 6, 3, 1], [14, 6, 3, 2], [8, 3, 0, 0]]) if (n) stack(x, z, n, true, p);
    put('barrier', -2.8, 6.5, 0.15, { len: 2 }); put('tank', 12.5, 14.5, 0, { h: 2.2 });
    put('tankL', -26, 4, 0, { h: 9 }); put('tankL', -26, -8, 0, { h: 9 }); put('water', 28, 4, 0, { h: 16 }); put('chim', 34, -14, 0, { h: 18 });
    put('shedA', -32, 30, Math.PI / 2, { len: 14 }); put('shedK', 34, 28, -Math.PI / 2, { len: 14 }); put('shedQ', 30, 44, Math.PI, { len: 12 }); put('shedN', -34, 46, Math.PI, { len: 12 });

    // ---------- 3-4. the warehouse (x -15..15, z -6..-34): roller door front and back, windows, crates and a catwalk ----------
    const H = 8, wz0 = -6, wz1 = -34;
    // front wall with the roller door (x -3.5..3.5) and two windows
    for (const [x0, x1] of [[-15, -3.5], [3.5, 15]]) solid(x0, x1, 0, H, wz0 - 0.3, wz0, wallW);
    slab(-3.5, 3.5, 4.6, H, wz0 - 0.3, wz0, wallW); slab(-3.6, 3.6, 4.4, 4.6, wz0 - 0.35, wz0 + 0.05, yellow);
    slab(-12, -8, 2.2, 3.6, wz0 - 0.32, wz0 + 0.02, steel); slab(8, 12, 2.2, 3.6, wz0 - 0.32, wz0 + 0.02, steel);   /* dark window panes */
    // back wall with its door (x -3.5..3.5)
    for (const [x0, x1] of [[-15, -3.5], [3.5, 15]]) solid(x0, x1, 0, H, wz1, wz1 + 0.3, wallW); slab(-3.5, 3.5, 4.6, H, wz1, wz1 + 0.3, wallW);
    // side walls, a rust band, the roof (open lights down the middle so the sun gets in)
    solid(-15.3, -15, 0, H, wz1, wz0, wallW); solid(15, 15.3, 0, H, wz1, wz0, wallW);
    slab(-15.35, 15.35, 0, 1.2, wz0 - 0.34, wz0 + 0.02, wallR); slab(-15.35, -14.98, 0, 1.2, wz1, wz0, wallR); slab(14.98, 15.35, 0, 1.2, wz1, wz0, wallR);
    slab(-15.4, -2, H, H + 0.3, wz1 - 0.2, wz0 + 0.2, roof); slab(2, 15.4, H, H + 0.3, wz1 - 0.2, wz0 + 0.2, roof);
    slab(-15, 15, 0, 0.02, wz1, wz0, quayD, false);
    // the catwalk round three walls at 3.6 m, on posts, with a rail
    for (const [x0, x1, z0, z1] of [[-15, -11.5, wz1, wz0], [11.5, 15, wz1, wz0], [-15, 15, wz1 + 0.3, wz1 + 3.5]]) { slab(x0, x1, 3.45, 3.6, z0, z1, steel);
      const inX = x1 - x0 < 5; for (let u = 0; u <= (inX ? z1 - z0 : x1 - x0); u += 4) { const px = inX ? (x0 < 0 ? x1 - 0.2 : x0 + 0.2) : x0 + u, pz = inX ? z0 + u : z1 - 0.2; slab(px - 0.08, px + 0.08, 0, 3.45, pz - 0.08, pz + 0.08, steel) } }
    /* open rails (a top bar and a mid bar) so crooks on the catwalk read from the floor */
    for (const y of [4.5, 4.05]) { slab(-11.56, -11.44, y, y + 0.08, wz1, wz0, yellow); slab(11.44, 11.56, y, y + 0.08, wz1, wz0, yellow); slab(-11.5, 11.5, y, y + 0.08, wz1 + 3.44, wz1 + 3.56, yellow) }
    // crates and pallets: cover for the warehouse fight
    for (const [x, z, s] of [[-6, -14, 1.4], [-7.4, -14.2, 1.1], [5.5, -12, 1.4], [7, -12.4, 1.2], [6.2, -12.2, 1.1], [-5, -22, 1.05], [4.5, -24, 1.05], [-9, -26, 1.2], [9, -27, 1.4], [-2.8, -19, 1]]) {
      const y0 = (x === 6.2) ? 1.4 : 0; slab(x - s / 2, x + s / 2, y0, y0 + s, z - s / 2, z + s / 2, (s > 1.3 ? crate : wood)); if (!y0) addBox(x, z, s / 2, s / 2, 0, s) }
    /* the loading bay in front of the roller door: pallets of crates to duck behind */
    for (const [x, z, sz] of [[-3.8, -2.6, 0.95], [-5.0, -2.3, 1.1], [4.4, -2.0, 0.95]]) { slab(x - sz / 2, x + sz / 2, 0, sz, z - sz / 2, z + sz / 2, crate); addBox(x, z, sz / 2, sz / 2, 0, sz) }
    put('tank', -12, -30, 0, { h: 2.6 }); put('tank', 12.4, -18, 0, { h: 2.4 });
    for (const z of [-12, -20, -28]) W.lampHeads.push(0, 7.2, z);

    // ---------- 5-6. the pier (x -6..6, z -38..-76) and the Meridian Star moored to the west ----------
    slab(-6, 6, -0.25, 0, -76, -38, deck, false);
    for (let z = -40; z > -76; z -= 4) for (const x of [-5.6, 5.6]) slab(x - 0.25, x + 0.25, -1.6, 0, z - 0.25, z + 0.25, wood);
    for (let z = -42; z > -76; z -= 6) for (const x of [-5.6, 5.6]) slab(x - 0.22, x + 0.22, 0, 0.55, z - 0.22, z + 0.22, steel);
    addBox(-6.3, -57, 0.3, 19, 0, 0.6); addBox(6.3, -57, 0.3, 19, 0, 0.6);           /* the pier edges stop rounds low */
    // the ship: hull from x -22 to -8, z -36 to -82, a raked bow at the north, the deck at 3 m, the wheelhouse aft
    { /* the hull outline in plan (x, -z), extruded 4 m up: rotateX(-90deg) maps shape (x, s) at depth d to (x, d, -s) */
      const P = [[-8, -40], [-8, -76], [-11, -83], [-19, -83], [-22, -76], [-22, -40], [-19, -35], [-11, -35]], sh = new THREE.Shape();
      P.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
      const hullG = (d, y0, mat) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
        const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; ROOT.add(m); return m };
      hullG(3.2, -0.2, hull); hullG(0.9, -1.0, hullR);                                 /* navy topsides over a red boot-top at the waterline */
      slab(-21.4, -8.6, 3.0, 3.05, -78, -40, deck, false); addBox(-15, -59, 7, 24, 0, 3.05) }
    slab(-8.4, -8.1, 3.05, 4.1, -76, -40, white); slab(-21.9, -21.6, 3.05, 4.1, -76, -40, white);   /* the deck rails */
    solid(-20, -10, 3.05, 9, -76, -68, white); slab(-20.2, -9.8, 9, 9.25, -76.2, -67.8, steel); slab(-19.5, -10.5, 6.8, 8, -68.05, -67.9, steel);   /* wheelhouse and its windows */
    slab(-15.5, -14.5, 9.25, 13, -72.5, -71.5, hullR);                                 /* the funnel */
    for (const [z, n, p] of [[-45, 2, 0], [-52, 1, 1], [-59, 2, 2]]) for (let i = 0; i < n; i++) put(CONT[(p + i) % 3], -15, z, Math.PI / 2 * 0 + (i ? 0.04 : 0), { len: 6.1, y: 3.05 + i * 2.6, box: false });
    // the gangway from the pier up to the deck
    { /* from the pier edge (x -5, y 0) up to the ship's rail (x -8.2, y 3): 4.4 m long, rising toward -x */
      const m = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 1.2), steel); m.position.set(-6.6, 1.5, -48); m.rotation.z = -Math.atan2(3, 3.2); m.castShadow = true; ROOT.add(m) }
    // pier crates and the forklift bay at the end
    for (const [x, z, s] of [[3.6, -46, 1.05], [-3.4, -52, 1.05], [3.8, -60, 1.1], [-3.6, -64, 1.05], [2.8, -70, 1.2]]) { slab(x - s / 2, x + s / 2, 0, s, z - s / 2, z + s / 2, crate); addBox(x, z, s / 2, s / 2, 0, s) }
    put('barrier', 0, -74.5, 0, { len: 3 });
    // far side of the harbour: tanks and sheds across the water, for a skyline
    for (const [x, z, k, s] of [[40, -70, 'tankL', 10], [52, -60, 'tankL', 8], [-60, -66, 'shedE', 18], [30, -96, 'shedG', 20], [-30, -104, 'chim', 22], [60, -100, 'water', 18]]) put(k, x, z, Math.random() * 6, { [k === 'chim' || k === 'water' || k === 'tankL' ? 'h' : 'len']: s, box: false });

    // the arena's edges
    addBox(0, -150, 200, 5, 0, 9); addBox(0, 75, 200, 5, 0, 9); addBox(-150, 0, 5, 200, 0, 9); addBox(150, 0, 5, 200, 0, 9);
    return ROOT;
  });
  bake(out); out.visible = false; S.add(out);
  /* hard afternoon sun from the south-west, a bright sky fill, a pale sea haze; no lamp pools */
  regLevel('harbor', out, st, { hemi: 1.25, moon: 2.6, fog: 0x9fb8cc, lamp: { I: 0, R: 1, col: [1, 1, 1] }, day: true });
  return out;
}
