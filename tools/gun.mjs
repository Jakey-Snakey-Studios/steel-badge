// Steel Badge 0.8.1: the first-person gun, "Cyberpunk pistol" by asdasd1211 (CC BY 4.0), cut down for the game. node tools/gun.mjs
import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const GT = process.env.GT || 'C:/Users/jayda/Downloads/Claude/repos/mech-storm/tools/node_modules', rq = createRequire(GT + '/x.js'), im = n => import(pathToFileURL(rq.resolve(n)));
const { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), F = await im('@gltf-transform/functions'), sharp = (await im('sharp')).default, MO = await im('meshoptimizer');
await MO.MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MO.MeshoptEncoder }), OUT = path.resolve(import.meta.dirname, '../assets/fp/lfg.glb');
const d = await io.read('C:/Users/jayda/Downloads/Game Assets/Models/Guns/Sketchfab (CC BY)/LFG MK2 Cyberpunk Pistol.glb');
await d.transform(F.prune(), F.dedup(), F.flatten(), F.join(), F.weld(), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [2048, 2048], quality: 90, slots: /baseColor|normal/ }), F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 88, slots: /metallic|emissive|occlusion/i }), F.meshopt({ encoder: MO.MeshoptEncoder, level: 'medium' }));
await io.write(OUT, d); console.log((fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB', d.getRoot().listMaterials().map(m => m.getName() + ' e' + m.getEmissiveFactor())); 
