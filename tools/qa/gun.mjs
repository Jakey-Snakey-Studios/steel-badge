// Steel Badge viewmodel check: headless Edge (RTX), muted. Aims the pistol around the screen, fires, and steps through the reload.
// node tools/qa/gun.mjs [width] [height]   -> shots/gun_*.png
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots');
const [W, H] = [+(process.argv[2] || 1280), +(process.argv[3] || 720)], MODE = process.argv[4] || 'stops';
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const errs = [], f404 = [];
const pg = await br.newPage({ viewport: { width: W, height: H } });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 200)) });
pg.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 300)));
pg.on('response', r => { if (r.status() >= 400) f404.push(r.status() + ' ' + r.url().slice(-80)) });
const tag = `${W}x${H}`, shot = n => pg.screenshot({ path: path.join(OUT, `gun_${tag}_${n}.png`) });
const step = (secs, d = true) => pg.evaluate(([s, d]) => { const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) __da.tick(1 / 60, d && i === n - 1) }, [secs, d]);
try {
  await pg.goto(`http://localhost:${srv.address().port}/index.html${process.env.VMQ ? '?vm=' + process.env.VMQ : ''}`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  await pg.evaluate(() => { __da.start(0) }); await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => { __da.manual(true); __da.toStop(Number(new URLSearchParams(location.search).get('s') || 0)); __da.P.inv = 999 });
  const aim = (fx, fy) => pg.evaluate(([fx, fy]) => { __da.AIM.x = innerWidth * fx; __da.AIM.y = innerHeight * fy }, [fx, fy]);
  for (const [n, fx, fy] of [['c', 0.5, 0.5], ['l', 0.04, 0.5], ['r', 0.96, 0.5], ['tl', 0.05, 0.06], ['br', 0.95, 0.94], ['bl', 0.05, 0.94], ['t', 0.5, 0.04]]) { await aim(fx, fy); await step(0.8); await shot('aim_' + n);
    /* 0.3.0: how far the bore points off the aim line: angle between the barrel (eject port to muzzle) and the line from the muzzle to the aim point 14 m out */
    console.log('bore', n, await pg.evaluate(async () => { const T = await import('three'), { VMG, cam, AIM } = __da, v = VMG.pistol, m = new T.Vector3(), e = new T.Vector3(); if (!v) return 'new viewmodel';
      v.tip.getWorldPosition(m); v.eject.getWorldPosition(e); const bore = m.clone().sub(e).normalize(); const rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2(AIM.x / innerWidth * 2 - 1, -(AIM.y / innerHeight) * 2 + 1), cam);
      const tgt = rc.ray.origin.clone().addScaledVector(rc.ray.direction, 14), want = tgt.sub(m).normalize(); return 'off ' + T.MathUtils.radToDeg(bore.angleTo(want)).toFixed(1) + ' deg, rest fix ' + (__da.VIEW.boreFix || 0).toFixed(1) + ' deg' })) }
  await aim(0.5, 0.45); await step(0.6);
  await pg.evaluate(() => { __da.G.botShot = true }); await step(1 / 60); await shot('fire0'); await step(3 / 60); await shot('fire1'); await step(10 / 60); await shot('fire2');
  for (const p of [0.12, 0.3, 0.55, 0.75, 0.92]) { await pg.evaluate(p => { __da.GS.mag = 2; __da.GS.rel = __da.GUN.pistol.reload * (1 - p) }, p); await step(1 / 60); await pg.evaluate(p => { __da.GS.rel = __da.GUN.pistol.reload * (1 - p) }, p); await step(1 / 60); await shot('rel' + Math.round(p * 100)) }
  const st = await pg.evaluate(() => { const T = __da.VMG.pistol; return { has: !!T, vis: __da.VM.visible } }); console.log('vm', JSON.stringify(st));
} catch (e) { console.log('FAIL', e.message) }
console.log('errors', errs.length ? errs.join('\n') : 'none'); console.log('failed requests', f404.length ? f404.join('\n') : 'none');
await br.close(); srv.close();
