// Steel Badge cast lineup: headless Edge (RTX), muted. Spawns chosen characters in a row in front of the camera at stop 0,
// puts each in a state (idle | aim | hands | die | dieh | cower | run | hit), steps time, and screenshots the row.
// node tools/qa/cast.mjs '[["merc_a","thug","aim"],["suit","suit","idle"]]' [secs] [name] [dist]
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots', 'cast'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)) });
const ROW = JSON.parse(process.argv[2] || '[]'), SECS = +(process.argv[3] || 1.2), NAME = process.argv[4] || 'lineup', DIST = +(process.argv[5] || 4.2);
try { await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  await pg.evaluate(() => __da.start(0)); await pg.waitForFunction(() => __da.G.state === 'play');
  const out = await pg.evaluate(async ([ROW, SECS, DIST]) => { const M = await import('./src/crooks.js'), T = await import('three'); __da.manual(true);
    document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.querySelector || !e.querySelector('canvas')) e.style.visibility = 'hidden' });
    __da.toStop(0); __da.P.inv = 9999; for (let i = 0; i < 15; i++) __da.tick(1 / 30, false);
    M.clearCrooks(); __da.G.acts = []; __da.G.phase = 'done';
    const cam = __da.cam, d = new T.Vector3(); cam.getWorldDirection(d); d.y = 0; d.normalize(); const sx = new T.Vector3(-d.z, 0, d.x);
    const p0 = cam.position.clone(), n = ROW.length, log = [];
    const es = ROW.map(([key, k, mode], i) => { const keep = M.DEF[k].tpl; M.DEF[k].tpl = [key]; const off = (i - (n - 1) / 2) * 1.25;
      const x = p0.x + d.x * DIST + sx.x * off, z = p0.z + d.z * DIST + sx.z * off; const e = M.spawnCrook({ k, to: [x, z], from: [x, z] }); M.DEF[k].tpl = keep;
      e.D = Object.assign({}, e.D, { tell: 60 }); e.mode = mode; return e });
    const hit = (e, zone, dir) => { const b = e.c.zb[zone] || e.c.zb.chest, p = b.getWorldPosition(new T.Vector3()); M.hitCrook({ e, zone, p, t: 3 }, dir || p.clone().sub(cam.position).normalize(), e.mode === 'hit' ? 1 : 99) };
    for (let f = 0; f < Math.round(SECS * 30); f++) {
      for (const e of es) { if (f === 3) { if (e.mode === 'die') hit(e, 'chest'); if (e.mode === 'dieh') hit(e, 'head'); if (e.mode === 'hands') hit(e, 'fist'); if (e.mode === 'hit') { e.hp = 99; hit(e, 'chest') } if (e.mode === 'cower') { e.state = 'cower'; e.a.hold = 99 } if (e.mode === 'run') { e.state = 'flee'; e.a.away = [e.x + sx.x * 40, e.z + sx.z * 40] } }
        if (e.mode === 'aim' && e.state === 'ready') { e.state = 'aim'; e.aimT = 40 } if (e.mode === 'idle' && e.state === 'aim') { e.state = 'ready'; e.aimT = 0; e.cool = 99 } }
      __da.tick(1 / 30, false) }
    cam.position.copy(p0); cam.lookAt(p0.x + d.x * 10, p0.y - 0.35, p0.z + d.z * 10); cam.updateMatrixWorld(); __da.R.render(__da.S, cam);
    for (const e of es) { const g = e.c.bn.Gun, gp = new T.Vector3(), q = new T.Quaternion(); let dot = 0; if (g) { g.getWorldPosition(gp); const y = new T.Vector3(0, 1, 0).applyQuaternion(g.getWorldQuaternion(q)); dot = y.dot(cam.position.clone().sub(gp).normalize()) }
      log.push(`${e.k}/${e.mode}: ${e.state} gun:${!!e.gun} aw:${(e.aw || 0).toFixed(2)} barrel.toCam:${dot.toFixed(2)} gunPos:${gp.toArray().map(v => v.toFixed(2))} clip:${e.c.cur && e.c.cur.getClip().name}`) }
    return log }, [ROW, SECS, DIST]);
  await pg.screenshot({ path: path.join(OUT, NAME + '.png') }); console.log(out.join('\n'));
} catch (e) { console.log('error', e.message) } finally { console.log('errors', errs.join(' | ') || 'none'); await br.close(); srv.close() }
