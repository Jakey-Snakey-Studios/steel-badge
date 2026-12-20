// one-off probe: evaluates a JS expression after boot + start (headless Edge, muted). node tools/qa/probe.mjs "<expr>"
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
try { const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => console.log('pageerror', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  await pg.evaluate(() => __da.start(0)); await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => __da.manual(true));
  console.log(await pg.evaluate(new Function('return (async () => {' + process.argv[2] + '})()')));
  if (process.argv[3]) await pg.screenshot({ path: path.join(import.meta.dirname, 'shots', process.argv[3]) });
} catch (e) { console.log('error', e.message) } finally { await br.close(); srv.close() }
