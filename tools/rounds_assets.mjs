// The ammunition box a powered round drops in: Poly Haven's ammo_box (CC0), cut down for the game. node tools/rounds_assets.mjs
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const GT = process.env.GT || 'C:/Users/jayda/Downloads/Claude/repos/mech-storm/tools/node_modules', rq = createRequire(GT + '/x.js'), im = n => import(pathToFileURL(rq.resolve(n)));
const { NodeIO, getBounds } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), F = await im('@gltf-transform/functions'), sharp = (await im('sharp')).default, MO = await im('meshoptimizer');
await MO.MeshoptEncoder.ready; await MO.MeshoptDecoder.ready; await MO.MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MO.MeshoptEncoder, 'meshopt.decoder': MO.MeshoptDecoder });
const d = await io.read('C:/Users/jayda/Downloads/Game Assets/Models/Poly Haven/ammo_box/ammo_box_1k.gltf'), out = path.resolve(import.meta.dirname, '../assets/harbor/props/ammobox.glb');
console.log(JSON.stringify(getBounds(d.getRoot().listScenes()[0])));
await d.transform(F.prune(), F.dedup(), F.weld(), F.simplify({ simplifier: MO.MeshoptSimplifier, ratio: 0.5, error: 0.003 }), F.prune(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 86 }), F.meshopt({ encoder: MO.MeshoptEncoder, level: 'medium' }));
await io.write(out, d); console.log((fs.statSync(out).size / 1e3).toFixed(0) + ' KB');
