// The hit effect up close: node tools/qa/impact.mjs <out.png>   one row a hit (near chest, near head, far chest, leg, boss), one column a 60 fps frame after it
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.resolve(process.argv[2]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0); await new Promise(r => srv.once('listening', r));
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errs = [], shots = [];
try { const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } }); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()) }); pg.on('response', r => { if (r.status() === 404) errs.push('404 ' + r.url()) });
  await pg.goto(`http://localhost:${srv.address().port}/index.html#showcase`); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: 60000 });
  await pg.addStyleTag({ content: '#msg{display:none!important}' });
  for (const [st, secs, zone, pick] of [[3, 4.6, 'chest', 'near'], [3, 4.6, 'head', 'near'], [2, 3, 'chest', 'far'], [4, 4, 'legL', 'near'], [5, 4.5, 'chest', 'boss']]) {
    await pg.evaluate(([st, n]) => { const D = __da; D.manual(true); D.bot(false); D.toStop(st); for (let i = 0; i < n; i++) { D.P.lives = 99; D.tick(1 / 60, i === n - 1) } }, [st, Math.round(secs * 60)]);
    const at = await pg.evaluate(([zone, pick]) => { const D = __da, T = D.THREE, cam = D.cam, dist = e => Math.hypot(e.x - cam.position.x, e.z - cam.position.z); cam.updateMatrixWorld(true);
      const L = D.CR.filter(e => e.alive && !e.D.civ && D.seen(e)).sort((a, b) => dist(a) - dist(b)), e = pick === 'boss' ? L.find(e => e.D.boss) || L[0] : pick === 'far' ? L[L.length - 1] : L[0]; if (!e) return null;
      const b = e.c.zb[zone] || (zone === 'legL' ? e.c.zb[Object.keys(e.c.zb).find(k => /leg|thigh|shin/i.test(k))] : 0) || e.c.spine, p = b.getWorldPosition(new T.Vector3()), d = p.clone().sub(cam.position).normalize(); p.addScaledVector(d, -0.16);
      const q = p.clone().project(cam); D.hitCrook({ e, zone, p, t: dist(e) }, d, 1); return { x: (q.x + 1) * 960, y: (1 - q.y) * 540, d: dist(e), k: e.a.k } }, [zone, pick]);
    if (!at) { console.log('nobody at stop', st); continue } console.log(st, zone, at.k, at.d.toFixed(1) + ' m');
    const w = 300, h = 380, clip = { x: Math.min(1920 - w, Math.max(0, at.x - w / 2)), y: Math.min(1080 - h, Math.max(0, at.y - 150)), width: w, height: h }, row = [];
    for (let i = 0; i < 8; i++) { await pg.evaluate(() => __da.tick(1 / 60, true)); row.push((await pg.screenshot({ clip, type: 'jpeg', quality: 88 })).toString('base64')) } shots.push(row) }
  await pg.setContent('<body style="margin:0;background:#111">' + shots.map(r => '<div style="display:flex">' + r.map(b => `<img width=236 style="margin:1px" src="data:image/jpeg;base64,${b}">`).join('') + '</div>').join('')); await pg.screenshot({ path: OUT, fullPage: true });
  console.log('errors', errs) } finally { await br.close(); srv.close() }
