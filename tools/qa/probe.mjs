// Steel Badge free-camera probe: headless Edge, muted. node tools/qa/probe.mjs '[["name", stop, camX, camY, camZ, lookX, lookY, lookZ], ...]' [js-to-evaluate]
// Shots go to tools/qa/shots/probe; the crooks are hidden so the set can be checked for seams and flicker.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots', 'probe'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 960, height: 540 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)) });
const step = s => pg.evaluate(s => { for (let i = 0; i < Math.round(s * 30); i++) __da.tick(1 / 30, true) }, s);
/* views: [name, stop, camx, camy, camz, lookx, looky, lookz] - free camera after the stop is set (crooks cleared) */
const V = JSON.parse(process.argv[2] || '[]');
try { await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  await pg.evaluate(() => __da.start(0)); await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => { __da.manual(true); document.querySelectorAll('#hud,.hud,#vm').forEach(e => e.style.display = 'none') });
  for (const [n, st, ...c] of V) { await pg.evaluate(st => { __da.toStop(st); __da.P.inv = 9999 }, st); await step(0.5);
    await pg.evaluate(([c, hide]) => { const { CR } = __da; for (const e of CR) if (e.c && e.c.root) e.c.root.visible = false; if (c.length) { const cam = __da.cam; cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateMatrixWorld() }
      if (hide) __da.S.traverse(o => { if (o.material && o.material.map && o.material.map.image && o.material.map.image.src && o.material.map.image.src.includes(hide)) o.visible = false }); __da.R.render(__da.S, __da.cam) }, [c.slice(0, 6), c[6]]);
    await pg.screenshot({ path: path.join(OUT, n + '.png') }) }
  if (process.argv[3]) console.log(await pg.evaluate(process.argv[3]));
} catch (e) { console.log('error', e.message) } finally { console.log('errors', errs.join(' | ') || 'none'); await br.close(); srv.close() }
