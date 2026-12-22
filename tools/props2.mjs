// Steel Badge: 0.8.0 CC0 Poly Haven props with their relief maps kept (arms crates, first-aid box, bottle). node tools/props2.mjs
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const GT = process.env.GT || 'C:/Users/jayda/Downloads/Claude/repos/mech-storm/tools/node_modules', rq = createRequire(GT + '/x.js'), im = n => import(pathToFileURL(rq.resolve(n)));
const { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), F = await im('@gltf-transform/functions'), sharp = (await im('sharp')).default, MO = await im('meshoptimizer');
await MO.MeshoptEncoder.ready; await MO.MeshoptDecoder.ready; await MO.MeshoptSimplifier.ready;
const SRC = 'C:/Users/jayda/Downloads/Game Assets/Models/Poly Haven/', OUT = path.resolve(import.meta.dirname, '../assets/harbor/props');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MO.MeshoptEncoder, 'meshopt.decoder': MO.MeshoptDecoder });
for (const [dir, out, size, ratio, err] of [['wooden_military_crate', 'armscrate', 1024, 0.2, 0.004], ['wooden_crate_01', 'toolcrate', 1024, 0.35, 0.004], ['medical_box', 'medbox', 512, 0.5, 0.003], ['wine_bottles_01', 'bottle', 256, 0.25, 0.01]]) {
  const f = fs.readdirSync(SRC + dir).find(n => n.endsWith('.gltf')), d = await io.read(SRC + dir + '/' + f), root = d.getRoot();
  console.log(out, root.listNodes().map(n => n.getName()).join(','));
  if (out === 'bottle') { const N = root.listNodes().filter(n => n.getMesh()); N.slice(1).forEach(n => n.dispose()) }
  await d.transform(F.prune(), F.dedup(), F.flatten(), F.join(), F.weld(), F.simplify({ simplifier: MO.MeshoptSimplifier, ratio, error: err }), F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 86 }), F.meshopt({ encoder: MO.MeshoptEncoder, level: 'medium' }));
  await io.write(path.join(OUT, out + '.glb'), d); let t = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; console.log(out, (fs.statSync(path.join(OUT, out + '.glb')).size / 1e6).toFixed(2) + ' MB', t + ' tris') }
