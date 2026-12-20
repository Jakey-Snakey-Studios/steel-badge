// node tools/qa/fp.mjs probe <src> [name] [cam json] [fov] [clip] [t]   |   node tools/qa/fp.mjs export <src> <out> [tex]
// Headless Edge (RTX), muted. Paths relative to the repo root, or absolute (served under /abs/).
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); const f = p.startsWith('/abs/') ? p.slice(5) : path.join(ROOT, p);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const [mode, src, a3, a4, a5, a6, a7] = process.argv.slice(2);
const url = s => path.isAbsolute(s) ? '/abs/' + s.replace(/\\/g, '/') : '/' + s;
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11'] });
try {
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  const q = new URLSearchParams({ src: url(src), mode });
  if (mode === 'probe') { if (a4) q.set('cam', a4); if (a5) q.set('fov', a5); if (a6) q.set('clip', a6); if (a7) q.set('t', a7) } else if (a4) q.set('tex', a4);
  await pg.goto(`http://localhost:${srv.address().port}/tools/retro/fp.html?${q}`);
  await pg.waitForFunction(() => window.__ready, null, { timeout: 120000 }).catch(() => {});
  if (errs.length) throw new Error(errs.join('\n'));
  const info = await pg.evaluate(() => window.__info); console.log(JSON.stringify(info));
  if (mode === 'probe') { const o = path.join(import.meta.dirname, 'shots', 'fp_' + (a3 || 'probe') + '.png'); await pg.screenshot({ path: o }); console.log(o) }
  else { const b64 = await pg.evaluate(() => window.__glb); fs.writeFileSync(path.join(ROOT, a3), Buffer.from(b64, 'base64')); console.log(a3, (fs.statSync(path.join(ROOT, a3)).size / 1024 | 0) + ' KB') }
} finally { await br.close(); srv.close(); }
