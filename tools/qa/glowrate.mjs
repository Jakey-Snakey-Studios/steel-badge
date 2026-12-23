// effects at different frame rates: live glow copies per police light, and tyre dust per van arrival, at 60, 120 and 165 fps (nothing is drawn)
// node tools/qa/glowrate.mjs     PAGE=next/ for the test page
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), PG = process.env.PAGE || '', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
try { const pg = await br.newPage({ viewport: { width: 640, height: 360 } }); pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto(`http://localhost:${srv.address().port}/${PG}index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await pg.evaluate(() => { __da.start(0); __da.manual(true) });
  for (const fps of [60, 120, 165]) console.log(fps + ' fps', JSON.stringify(await pg.evaluate(async ([fps, PG]) => { const m = JSON.parse(document.querySelector('script[type=importmap]').textContent).imports, at = n => import(m['./' + PG + 'src/' + n] ? new URL(m['./' + PG + 'src/' + n], document.baseURI).href : new URL(PG + 'src/' + n, document.baseURI).href);
    const { FX } = await at('fx.js'), D = __da; D.G.phase = 'test'; D.P.inv = 9e9; let puffs = 0; const add = FX.puff.add; FX.puff.add = function (o) { puffs++; return add.call(this, o) };
    let sum = 0, n = 0; for (let i = 0; i < fps * 4; i++) { D.tick(1 / fps, false); const c = FX.glow.P.filter(p => p.s0 === 1.1).length; if (c) { sum += c; n++ } }
    const seen = FX.glow.P.length; puffs = 0; const v = D.ST.movers.van; if (v) { v.t = -1; D.sendMover('van'); for (let i = 0; i < fps * 5; i++) D.tick(1 / fps, false) } FX.puff.add = add;
    return { lights: (D.ST.lights || []).length, copies: +(sum / Math.max(1, n)).toFixed(2), dust: puffs } }, [fps, PG]))); } finally { await br.close(); srv.close() }
