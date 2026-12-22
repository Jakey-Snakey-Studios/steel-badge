// Steel Badge, Tower Siege (Episode 2): the boss helicopter and the office props, cut down for the game. node tools/tower_assets.mjs
// Helicopter: "AH-1W Supercobra Attack Helicopter" by MirzaArrafiERV_45 (CC BY 4.0). Props: Poly Haven (CC0). See CREDITS.md
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const GT = process.env.GT || 'C:/Users/jayda/Downloads/Claude/repos/mech-storm/tools/node_modules', rq = createRequire(GT + '/x.js'), im = n => import(pathToFileURL(rq.resolve(n)));
const { NodeIO, getBounds } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), F = await im('@gltf-transform/functions'), sharp = (await im('sharp')).default, MO = await im('meshoptimizer');
await MO.MeshoptEncoder.ready; await MO.MeshoptDecoder.ready; await MO.MeshoptSimplifier.ready;
const LIB = 'C:/Users/jayda/Downloads/Game Assets/Models/', OUT = path.resolve(import.meta.dirname, '../assets/tower/props'); fs.mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MO.MeshoptEncoder, 'meshopt.decoder': MO.MeshoptDecoder });
const tris = r => { let t = 0; for (const m of r.listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3; return Math.round(t) };
const done = async (d, out) => { const f = path.join(OUT, out + '.glb'); await io.write(f, d); console.log(out, (fs.statSync(f).size / 1e6).toFixed(2) + ' MB', tris(d.getRoot()) + ' tris', d.getRoot().listNodes().filter(n => n.getMesh()).map(n => n.getName()).join(',').slice(0, 120)) };
const ONLY = process.argv[2];
/* the helicopter: three nodes (body, main, tail); each rotor's node sits on its own hub, so the game only has to turn it */
if (!ONLY || ONLY === 'heli') {
  const d = await io.read(LIB + 'Sketchfab Vehicles/Helicopters/AH-1W Supercobra.glb'), root = d.getRoot(), scene = root.listScenes()[0]; for (const a of root.listAnimations()) a.dispose();
  await d.transform(F.flatten(), F.prune());
  const N = root.listNodes().filter(n => n.getMesh()), info = N.map(n => { const b = getBounds(n); return { n, c: b.min.map((v, i) => (v + b.max[i]) / 2), s: b.max.map((v, i) => v - b.min[i]), rotor: /rotor/.test(n.getMesh().listPrimitives()[0].getMaterial()?.getName() || '') } });
  if (process.argv[3] === 'list') { for (const i of info.filter(i => i.rotor)) console.log(i.n.getName(), 'c', i.c.map(v => v.toFixed(2)).join(' '), 's', i.s.map(v => v.toFixed(2)).join(' ')); const b = getBounds(scene); console.log('all', b.min, b.max); process.exit() }
  const long = b => b.s.indexOf(Math.max(...b.s)), blades = info.filter(i => i.rotor).sort((a, b) => Math.max(...b.s) - Math.max(...a.s)).slice(0, 2), ax = long(blades[0]);
  const hub = blades[0].c.map((v, i) => (v + blades[1].c[i]) / 2), ends = getBounds(scene), tailEnd = Math.abs(ends.max[ax] - hub[ax]) > Math.abs(ends.min[ax] - hub[ax]) ? ends.max[ax] : ends.min[ax];
  const grp = i => !i.rotor ? 'body' : Math.abs(i.c[ax] - tailEnd) < 3 ? 'tail' : 'main', G = {};
  for (const k of ['body', 'main', 'tail']) { const l = info.filter(i => grp(i) === k), lo = [0, 1, 2].map(a => Math.min(...l.map(i => i.c[a] - i.s[a] / 2))), hi = [0, 1, 2].map(a => Math.max(...l.map(i => i.c[a] + i.s[a] / 2)));
    G[k] = { l, o: k === 'body' ? [0, 0, 0] : k === 'main' ? hub : lo.map((v, a) => (v + hi[a]) / 2) }; console.log(k, l.length, 'pivot', G[k].o.map(v => v.toFixed(2)).join(' ')) }
  for (const [k, g] of Object.entries(G)) { const P = d.createNode(k).setTranslation(g.o); scene.addChild(P); for (const i of g.l) { const t = i.n.getTranslation(); i.n.setTranslation(t.map((v, a) => v - g.o[a])); P.addChild(i.n) } }
  /* bake each part into its group's space and join it there */
  for (const g of Object.values(G)) for (const i of g.l) { F.transformMesh(i.n.getMesh(), i.n.getMatrix()); i.n.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) }
  await d.transform(F.dedup(), F.join({ keepNamed: false }), F.weld(), F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [2048, 2048], quality: 88 }), F.meshopt({ encoder: MO.MeshoptEncoder, level: 'medium' }));
  console.log(root.listMaterials().map(m => m.getName() + ':' + m.getAlphaMode()).join(' ')); await done(d, 'heli');
}
/* the props: relief maps kept */
for (const [dir, out, size, ratio, err] of [['modern_arm_chair_01', 'armchair', 1024, 0.5, 0.003], ['modern_coffee_table_01', 'lowtable', 512, 0.6, 0.003], ['potted_plant_01', 'plant_tall', 1024, 0.35, 0.01], ['potted_plant_02', 'plant', 512, 0.4, 0.01], ['metal_office_desk', 'desk', 1024, 0.6, 0.003], ['drawer_cabinet', 'drawers', 512, 0.6, 0.003],
  ['modern_wooden_cabinet', 'sideboard', 1024, 0.6, 0.003], ['security_camera_01', 'cctv', 512, 0.4, 0.004], ['korean_fire_extinguisher_01', 'extinguisher', 512, 0.4, 0.004], ['modular_airduct_rectangular_01', 'duct', 1024, 0.8, 0.002], ['fire_alarm', 'alarm', 256, 0.4, 0.005], ['WetFloorSign_01', 'wetfloor', 512, 0.6, 0.003],
  ['exterior_aircon_unit', 'aircon', 1024, 0.5, 0.004], ['modular_airduct_circular_01', 'ductround', 1024, 0.5, 0.004], ['planter_box_01', 'planter', 1024, 0.6, 0.004], ['flood_lights', 'flood', 512, 0.5, 0.004]]) {
  if (ONLY && ONLY !== out && ONLY !== 'props') continue;
  const f = fs.readdirSync(LIB + 'Poly Haven/' + dir).find(n => n.endsWith('.gltf')), d = await io.read(LIB + 'Poly Haven/' + dir + '/' + f);
  await d.transform(F.prune(), F.dedup(), F.weld(), F.simplify({ simplifier: MO.MeshoptSimplifier, ratio, error: err }), F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 86 }), F.meshopt({ encoder: MO.MeshoptEncoder, level: 'medium' }));
  await done(d, out);
}
