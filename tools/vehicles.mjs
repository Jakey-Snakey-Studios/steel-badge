// Steel Badge: the library's Sketchfab vehicles cut down for the docks (dedup, join, 1K WebP textures, meshopt). Authors in CREDITS.md.
// node tools/vehicles.mjs  (borrows glTF Transform from another studio repo: set GT to a node_modules folder that has it)
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const GT = process.env.GT || 'C:/Users/jayda/Downloads/Claude/repos/mech-storm/tools/node_modules', rq = createRequire(GT + '/x.js'), im = n => import(pathToFileURL(rq.resolve(n)));
const { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), F = await im('@gltf-transform/functions'), sharp = (await im('sharp')).default, MO = await im('meshoptimizer');
await MO.MeshoptEncoder.ready; await MO.MeshoptDecoder.ready; await MO.MeshoptSimplifier.ready;
const SRC = 'C:/Users/jayda/Downloads/Game Assets/Models/Vehicles and City/Fleet Sources/', OUT = path.resolve(import.meta.dirname, '../assets/harbor/cars'); fs.mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MO.MeshoptEncoder, 'meshopt.decoder': MO.MeshoptDecoder });
for (const [src, out, size, ratio, keep] of [['mercedes_benz_sprinter_2006', 'van', 1024, 1], ['range_rover_evoque', 'suv', 1024, 1], ['generic_civil_service_vehicles_pack', 'police', 1024, 1, /^police_sedan/]]) {
  const d = await io.read(SRC + src + '.glb'), root = d.getRoot(); for (const a of root.listAnimations()) a.dispose();
  if (keep) { console.log(root.listNodes().filter(n => n.getMesh()).map(n => n.getName() + ':' + n.getMesh().listPrimitives().map(p => p.getMaterial()?.getName()).join('+')).join(' | ').slice(0, 1500));
    for (const n of root.listNodes()) { const m = n.getMesh(); if (m && !keep.test(n.getName())) n.setMesh(null) } }
  await d.transform(F.prune(), F.dedup(), F.flatten(), F.join({ keepNamed: false }), F.weld(), F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 88 }), F.meshopt({ encoder: MO.MeshoptEncoder, level: 'medium' }));
  await io.write(path.join(OUT, out + '.glb'), d); console.log(out, (fs.statSync(path.join(OUT, out + '.glb')).size / 1e6).toFixed(2) + ' MB', root.listMaterials().map(m => m.getName()).join(','));
}
