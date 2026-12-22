// Every entrance in an episode, checked: is the man out of sight when he arrives (behind something solid, off screen, down behind an edge, on a rope, inside a door)?
// Does his way to the mark keep clear of cover and open doors? Can the cop see him at the mark? And does the van's hit shape match the van?
// node tools/qa/entrance.mjs [shots dir]   headless Edge on the RTX, no real-time run
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = process.argv[2]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errs = [];
try { const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`http://localhost:${srv.address().port}/index.html#showcase`); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: 60000 });
  const res = await pg.evaluate(async () => { const D = __da; D.manual(true); const { rayCover3, W, THREE: T } = D, out = [];
    D.G.bot = false; const V = (x, y, z) => new T.Vector3(x, y, z);
    const vis = (x, y, z) => { const o = D.cam.position, p = V(x, y, z), n = p.clone().project(D.cam); if (n.z > 1 || Math.abs(n.x) > 1 || Math.abs(n.y) > 1) return false; const d = p.sub(o), L = d.length(); d.divideScalar(L); return !rayCover3(o, d, L - 0.02) };
    const inBox = (x, z, r, y) => W.boxes.find(b => { if (!b.on || b.h < y + 0.4 || b.h === 0.6) return false; const dx = x - b.cx, dz = z - b.cz, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; return Math.abs(lx) < b.hx + r && Math.abs(lz) < b.hz + r });
    const run = (name, acts, ti) => { for (const a0 of acts) { D.G.lives = 9; const a = Object.assign({}, a0), e = D.spawnCrook(a), y = e.y; let bad = [];
        const start = a.pop ? 'pop' : a.climb ? 'climb' : a.rope ? 'rope' : a.door ? 'door' : 'walk';
        if (start === 'walk' || start === 'climb') for (const h of [0.3, 1.0, 1.7]) for (const s of [-0.25, 0.25]) if (y + e.lift + h > 0 && vis(e.x + s, y + e.lift + h, e.z)) bad.push('seen at start, height ' + h);
        /* walk him in with time stopped for everyone else, watching for walls */
        let t = 0, clip = new Set(), last = null; while (e.state !== 'ready' && t < 9) { D.stepCrooks(1 / 30, { maxAim: 0, seen: () => true }); t += 1 / 30; last = e.state; if (e.state === 'enter' && !(a.door && e.pi === 0)) { const b = inBox(e.x, e.z, 0.22, y); if (b) clip.add([b.cx.toFixed(1), b.cz.toFixed(1)].join()) } }
        const seen = D.seen(e), dist = Math.hypot(e.x - D.cam.position.x, e.z - D.cam.position.z), tall = (e.D.h || 1.8) / (2 * dist * Math.tan(D.cam.fov * Math.PI / 360));
        out.push([name, a.k, start, a.to.join(), 'in ' + t.toFixed(1) + 's', dist.toFixed(1) + ' m', (tall * 100).toFixed(0) + '% tall', seen ? '' : 'NOT SEEN AT MARK', [...new Set(bad)].length ? 'VISIBLE START ' + bad.length + '/6' : '', clip.size ? 'WALKS THROUGH ' + [...clip].join(' ') : ''].join(' | ')); D.clearCrooks() } };
    const pose = (s, look) => { D.G.s = s; D.routeAt(s, D.VIEW); const r = {}; D.routeAt(s, r); D.VIEW.x = r.x; D.VIEW.z = r.z; D.cam.position.set(r.x, 1.62, r.z); D.cam.lookAt(look[0], look[2] || 1.5, look[1]); D.cam.updateMatrixWorld(true) };
    /* shot on the way in: off the rope, off the edge, in the doorway. Dead or only hit, he must end on the ground and never hang in the air */
    { const at = s => D.ROUTE.filter(n => n.stop)[s], st = at(2); pose(st.s, st.stop.beats[1].look); const V0 = new T.Vector3(0, 0, -1);
      for (const [nm, a, wait] of [['rope', { k: 'guard', from: [0.2, -8], to: [0.2, -5.2], rope: 8 }, 0.7], ['climb', { k: 'thug', from: [3, -8], to: [3, -6], climb: true }, 0.35], ['door', { k: 'thug', to: [-4.3, -4.2], door: 'wh_fw' }, 0.7]]) for (const kill of [false, true]) { const e = D.spawnCrook(a); for (let t = 0; t < wait; t += 1 / 60) D.stepCrooks(1 / 60, { maxAim: 0 });
        const l0 = e.lift, p = e.c.spine.getWorldPosition(new T.Vector3()); if (kill) e.hp = 1; D.hitCrook({ e, zone: 'chest', p, t: 5 }, V0, 1); let low = 9; for (let t = 0; t < 4; t += 1 / 60) { D.stepCrooks(1 / 60, { maxAim: 0 }); low = Math.min(low, e.lift) }
        out.push(`shot on the ${nm} at ${l0.toFixed(1)} m, ${kill ? 'killed' : 'wounded'}: ends ${e.state}, height ${e.lift.toFixed(2)} ${Math.abs(e.lift) > 0.01 && nm !== 'climb' ? 'HANGS' : ''}`); D.clearCrooks() } }
    D.clearCrooks(); let i = 0; for (const n of D.ROUTE) { if (n.amb) { pose(n.s, n.look); run('amb ' + n.p, n.amb) } if (n.stop) { let bi = 0; for (const b of n.stop.beats) { bi++; if (b.ev) { D.sendMover('van'); for (let k = 0; k < 120; k++) D.stepStage(1 / 60) } pose(n.s + (b.go || 0), b.look); run(n.stop.name + ' ' + bi, b.acts); if (b.rage) run(n.stop.name + ' rage', b.rage);
          if (b.ev) { /* the van: rays over the screen, its real triangles against its boxes */
            const it = D.ST.items.find(q => q.kind === 'car' && q.boxes === D.ST.movers.van.boxes), rc = new T.Raycaster(); it.o.updateMatrixWorld(true); let both = 0, air = 0, low = 0, thru = 0; const ex = [];
            for (let u = -0.6; u <= 0.4; u += 0.02) for (let v = -0.7; v <= 0.5; v += 0.025) { rc.setFromCamera(new T.Vector2(u, v), D.cam); const m = rc.intersectObject(it.o, true).length > 0, c = !!rayCover3(rc.ray.origin, rc.ray.direction, 60, it.boxes); if (m && c) both++; else if (c) { if (rc.ray.origin.y + rc.ray.direction.y * rayCover3(rc.ray.origin, rc.ray.direction, 60, it.boxes).t < 0.6) low++; else air++ } else if (m) thru++ } out.push(`van: ${both} rays on it, ${air} blocked by empty air, ${low} under its sills, ${thru} pass through its edge`) } } } }
    return out });
  console.log(res.join('\n')); console.log('errors', errs);
} finally { await br.close(); srv.close() }
