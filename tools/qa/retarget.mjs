// node tools/retro/retarget.mjs <source glb> <target glb> <out glb>   (paths relative to the repo root)
// Headless Edge (muted). Copies the source cast's clips onto a PSX People rig; see retarget.html.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'); /* runner lives in tools/qa for playwright */
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const [src, tgt, dst] = process.argv.slice(2);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11'] });
try {
  const pg = await br.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/tools/retro/retarget.html?src=/${src}&tgt=/${tgt}`);
  await pg.waitForFunction(() => window.__ready || document.title === 'x', null, { timeout: 60000 }).catch(() => {});
  if (errs.length) throw new Error(errs.join('\n'));
  const [b64, info] = await pg.evaluate(() => [window.__glb, window.__info]);
  fs.writeFileSync(path.join(ROOT, dst), Buffer.from(b64, 'base64')); console.log(dst, JSON.stringify(info), (fs.statSync(path.join(ROOT, dst)).size / 1024 | 0) + ' KB');
} finally { await br.close(); srv.close(); }
