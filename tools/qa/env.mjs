// Steel Badge environment QA: headless Edge (RTX), muted. Runs the showcase bot through Harbor Run and grabs a frame
// every N seconds of game time (stops and the rail between them), with draw calls and triangle counts per frame,
// then times 120 real frames at a few spots. node tools/qa/env.mjs [width] [height] [every-seconds] [max-seconds]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots', 'env');
const [W, H, EVERY, MAX] = [+(process.argv[2] || 1280), +(process.argv[3] || 720), +(process.argv[4] || 3), +(process.argv[5] || 150)];
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const errs = [];
const pg = await br.newPage({ viewport: { width: W, height: H } });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 200)) });
pg.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 300)));
const step = (secs, d = true) => pg.evaluate(([s, d]) => { const n = Math.round(s * 30); for (let i = 0; i < n; i++) __da.tick(1 / 30, d && i === n - 1) }, [secs, d]);
try {
  await pg.goto(`http://localhost:${srv.address().port}/index.html#showcase`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  console.log('renderer', await pg.evaluate(() => { const g = __da.R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' }));
  await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => { __da.manual(true); __da.P.inv = 9999 });
  let t = 0, i = 0; const log = [];
  while (t < MAX) { await step(EVERY, false); t += EVERY; await step(1 / 30);
    const s = await pg.evaluate(() => { const r = __da.R.info.render; return { st: __da.G.state, stop: __da.G.stop, ph: __da.G.phase, calls: r.calls, tris: r.triangles, x: __da.cam.position.x.toFixed(1), z: __da.cam.position.z.toFixed(1) } });
    const n = String(i++).padStart(2, '0'); await pg.screenshot({ path: path.join(OUT, `e${n}.png`) });
    log.push(`e${n} t${t} stop${s.stop} ${s.ph} cam(${s.x},${s.z}) calls ${s.calls} tris ${s.tris}`); if (s.st === 'end') break }
  console.log(log.join('\n'));
  /* real frame time: 120 rendered frames at the warehouse and the pier */
  for (const n of [0, 3, 4]) { await pg.evaluate(n => { __da.toStop(n); __da.P.inv = 9999 }, n); await step(1);
    const ms = await pg.evaluate(() => new Promise(res => { const f = []; let last = performance.now(), k = 0; const go = () => { __da.tick(1 / 60, true); const now = performance.now(); f.push(now - last); last = now; if (++k < 120) requestAnimationFrame(go); else res(f) }; requestAnimationFrame(go) }));
    ms.sort((a, b) => a - b); console.log(`stop${n} frame ms median ${ms[60].toFixed(1)} p95 ${ms[114].toFixed(1)} calls ${await pg.evaluate(() => __da.R.info.render.calls)}`) }
} catch (e) { console.log('error', e.message) } finally {
  console.log('console errors/warnings:', errs.length ? '\n  ' + [...new Set(errs)].slice(0, 20).join('\n  ') : 'none');
  await br.close(); srv.close() }
