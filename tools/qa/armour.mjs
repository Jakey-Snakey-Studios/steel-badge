// Rounds on armour through the real trigger: node tools/qa/armour.mjs <out folder>   RUN=swat1,swat,boss,crook   one full picture per 60 fps frame
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.resolve(process.argv[2]);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0); await new Promise(r => srv.once('listening', r));
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errs = [], shots = [];
try { const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } }); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()) }); pg.on('response', r => { if (r.status() === 404) errs.push('404 ' + r.url()) });
  await pg.goto(`http://localhost:${srv.address().port}/index.html#showcase`); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: 60000 });
  await pg.addStyleTag({ content: '#msg{display:none!important}' });
  fs.mkdirSync(OUT, { recursive: true });
  const ALL = { swat1: [3, 4.6, 'near', 1, 9], swat: [3, 4.6, 'near', 8, 9], boss: [5, 6.5, 'boss', 14, 9], crook: [1, 3, 'plain', 1, 9] };
  for (const name of (process.env.RUN || Object.keys(ALL).join(',')).split(',')) { const [st, secs, pick, rounds, gap] = ALL[name];
    await pg.evaluate(([st, n]) => { const D = __da; D.manual(true); D.bot(false); D.toStop(st); D.GUN.ammo = 99; for (let i = 0; i < n; i++) { D.P.lives = 99; D.tick(1 / 60, i === n - 1) } }, [st, Math.round(secs * 60)]);
    const n = rounds * gap + 26, row = []; let last = null, seen = 0;
    for (let i = 0; i < n; i++) {
      const at = await pg.evaluate(([shot, pick, first]) => { const D = __da, T = D.THREE, cam = D.cam, dist = e => Math.hypot(e.x - cam.position.x, e.z - cam.position.z); D.P.lives = 99;
        if (first) { const L = D.CR.filter(e => e.alive && D.seen(e)).sort((a, b) => dist(a) - dist(b)); window.__m = pick === 'boss' ? L.find(e => e.D.boss) : L.find(e => pick === 'near' ? e.D.armour : !e.D.armour) }
        const e = window.__m; if (!e) return null; const p = (e.c.zb.chest || e.c.spine).getWorldPosition(new T.Vector3()), q = p.clone().project(cam), o = { x: (q.x + 1) * 960, y: (1 - q.y) * 540, d: dist(e), k: e.a.tpl || e.a.k };
        if (shot) D.shoot(o.x, o.y); D.tick(1 / 60, true); return o }, [i % gap === 0 && i / gap < rounds, pick, i === 0]);
      if (!at) { console.log(name, 'nobody'); break } last ??= at; if (!i) console.log(name, at.k, at.d.toFixed(1) + ' m');
      const b = await pg.screenshot({ type: 'jpeg', quality: 90 }); fs.writeFileSync(path.join(OUT, `${name}-${String(i).padStart(3, '0')}.jpg`), b) } fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(last)) }
  console.log('errors', errs) } finally { await br.close(); srv.close() }
