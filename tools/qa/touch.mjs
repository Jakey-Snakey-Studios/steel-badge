// touch check: boots at iPad and phone sizes with touch, starts by tap, taps a crook, reports errors
// node tools/qa/touch.mjs   (EP=2: the same in Episode 2)
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots'); const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const UA = { ipad: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1', phone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' };
try { for (const [n, w, h] of [['ipad', 1133, 744], ['phone', 844, 390]]) {
  const cx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: UA[n] }), pg = await cx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 200))); pg.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url().slice(-60)));
  await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await pg.screenshot({ path: path.join(OUT, `touch_${n}_title.png`) }); await pg.tap('#bPlay'); await pg.waitForFunction(() => __da.G.state === 'play', null, { timeout: 8000 }); if (process.env.EP) await pg.evaluate(async n => { __da.manual(true); await __da.start(n - 1) }, +process.env.EP);
  await pg.evaluate(() => { __da.manual(true); __da.toStop(0); __da.P.inv = 99; for (let i = 0; i < 240; i++) __da.tick(1 / 60, i > 237) });
  const p = await pg.evaluate(async () => { const T = await import('three'), e = __da.CR.find(e => e.alive && __da.seen(e)); const v = e.c.spine.getWorldPosition(new T.Vector3()).project(__da.cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight } });
  await pg.touchscreen.tap(p.x, p.y); await pg.evaluate(() => { for (let i = 0; i < 6; i++) __da.tick(1 / 60, i > 3) }); await pg.screenshot({ path: path.join(OUT, `touch_${n}_play.png`) });
  console.log(n, JSON.stringify(await pg.evaluate(() => ({ shots: __da.G.shots, hits: __da.G.hits, tex: __da.R.info.memory.textures }))), 'errors:', errs.join(' | ') || 'none'); await cx.close() }
} catch (e) { console.log('FAILED', e.message.slice(0, 300)) } finally { await br.close(); srv.close() }
