// Steel Badge gun-hold and hit-flash check: headless Edge (RTX), muted. Lines up a thug, a suit, a guard and the boss 5-6 m in front of
// the camera at the loading bay, mid-aim (rings hidden), and shoots one to catch the white flash and starburst.
// node tools/qa/hold.mjs -> shots/hold_*.png
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = [];
pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
const step = s => pg.evaluate(s => { for (let i = 0; i < Math.round(s * 60); i++) __da.tick(1 / 60, true) }, s);
try {
  await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  await pg.evaluate(() => { __da.start(0) }); await pg.waitForFunction(() => __da.G.state === 'play');
  await pg.addStyleTag({ content: '.lock,#msg,#xh{visibility:hidden!important}' });
  await pg.evaluate(() => { __da.manual(true); __da.toStop(2); __da.P.inv = 999; __da.G.acts = []; for (const e of __da.CR) { __da.S.remove(e.c.root) } __da.CR.length = 0; __da.VM.visible = false;
    const L = [['thug', 'merc_a', -2.2], ['suit', 'mafia', -0.9], ['guard', 'merc_d', 0.4], ['boss', 'merc_b', 1.9]];
    for (const [k, tpl, x] of L) { const e = __da.spawnCrook({ k, tpl, to: [x, -3.4] }); e.D = Object.assign({}, e.D, { tell: 99 }); e.state = 'aim'; e.aimT = 50; e.cool = 99 } });
  await step(1.2); await pg.evaluate(() => { __da.SET_LG = 1 }); await pg.screenshot({ path: path.join(OUT, 'hold_line.png') });
  /* a hit: the white flash and the starburst, a frame after the shot */
  await pg.evaluate(async () => { const T = await import('three'); const e = __da.CR[0], v = new T.Vector3(); e.c.spine.getWorldPosition(v); const d = v.clone().sub(__da.cam.position).normalize(); const h = __da.crookRay(__da.cam.position, d, 99); if (h) __da.hitCrook(h, d, 0.2, 1); __da.tick(1 / 60, true) });
  await pg.screenshot({ path: path.join(OUT, 'hold_flash.png') });
  console.log('fingers', await pg.evaluate(() => __da.CR.map(e => e.k + ':' + Object.keys(e.c.bn).filter(n => /RightHand(Index|Middle)/.test(n)).length).join(' ')));
} catch (e) { console.log('FAIL', e.message) }
console.log('errors', errs.length ? errs.join('\n') : 'none'); await br.close(); srv.close();
