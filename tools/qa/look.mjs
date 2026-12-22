// Steel Badge lookbook runner: headless Edge (RTX), muted. node tools/qa/look.mjs <name> '<items json>' [res] [cam json] [fov]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots', 'look'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const [name, items, res = '0', cam = '[0,1.6,6,0,1,0]', fov = '40'] = process.argv.slice(2);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  fs.writeFileSync(path.join(OUT, '_items.json'), items); const q = new URLSearchParams({ src: '/tools/qa/shots/look/_items.json', res, cam, fov });
  await pg.goto(`http://localhost:${srv.address().port}/tools/qa/look.html?${q}`); await pg.waitForFunction(() => window.__ready, null, { timeout: 12000 });
  const info = await pg.evaluate(() => window.__info);
  await pg.screenshot({ path: path.join(OUT, name + '.png') });
  for (const i of info) console.log(path.basename(i.p), i.tris + ' tris', i.tex.join(','), JSON.stringify(i.size), i.clips.length ? i.clips.length + ' clips: ' + i.clips.slice(0, 14).join(' ') : '');
  if (errs.length) console.log('ERR', errs.slice(0, 3));
} finally { await br.close(); srv.close(); }
