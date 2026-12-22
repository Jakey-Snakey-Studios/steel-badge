// Builds the hidden test page: next/ = this checkout's page and src, plus its own copy of every asset that differs from the live game on
// origin/main. New assets are shared from the root (nothing live asks for them). The live index.html and src are never part of it.
// node tools/next.mjs [out folder, default next/]
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
const R = path.resolve(import.meta.dirname, '..'), out = path.resolve(R, process.argv[2] || 'next');
const v = fs.readFileSync(R + '/src/game.js', 'utf8').match(/VERSION = '([^']+)'/)[1], tag = v + '-' + Date.now().toString(36);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out + '/src', { recursive: true });
for (const f of fs.readdirSync(R + '/src').filter(f => f.endsWith('.js'))) fs.copyFileSync(`${R}/src/${f}`, `${out}/src/${f}`);
const changed = execSync('git diff --name-only --diff-filter=M origin/main -- assets music sfx lib', { cwd: R, encoding: 'utf8' }).split('\n').filter(Boolean);
for (const f of changed) { fs.mkdirSync(path.dirname(`${out}/${f}`), { recursive: true }); fs.copyFileSync(`${R}/${f}`, `${out}/${f}`) }
const imp = { three: './lib/three.module.min.js', 'three/addons/': './lib/jsm/' }; for (const f of fs.readdirSync(out + '/src')) imp['./next/src/' + f] = `./next/src/${f}?v=${tag}`;
let h = fs.readFileSync(R + '/index.html', 'utf8'); const swap = (a, b) => { if (!h.match(a)) throw new Error('not found: ' + a); h = h.replace(a, b) };
swap('<meta charset="utf-8">', '<meta charset="utf-8"><base href="../"><meta name="robots" content="noindex">');
swap(/<script type="importmap">.*?<\/script>/, '<script type="importmap">' + JSON.stringify({ imports: imp }) + '</script>');
/* the assets that differ from the live game load from next/ */
swap(/<script type="module" src="src\/game\.js[^"]*"><\/script>/, `<script type="module">import * as THREE from 'three'; const own = new Set(${JSON.stringify(changed)}); THREE.DefaultLoadingManager.setURLModifier(u => own.has(u) ? 'next/' + u + '?v=${tag}' : u); import('./next/src/game.js')</script>`);
swap('<title>Steel Badge</title>', '<title>Steel Badge (Test Page)</title>');
fs.writeFileSync(out + '/index.html', h); console.log('next', tag, 'own assets:', changed.length);
