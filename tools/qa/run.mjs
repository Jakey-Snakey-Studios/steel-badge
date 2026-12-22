// Steel Badge QA: headless Edge (RTX), muted, its own static server; closes both at the end.
// node tools/qa/run.mjs [width] [height] [mode]   mode: stops (default) | bot | mech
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
/* the browser cache off through CDP, or stale models get served */
{ const cdp = await pg.context().newCDPSession(pg); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }) }
/* the Dead Man's Hand bot checks, run in the page every 10 ticks: dead men still standing 4 s after death, men aiming with no gun,
   a crook taking aim while off screen or behind cover, living men inside a prop's box (expanded 0.18 m), two living men closer than 0.45 m */
const CHK = { twins: new Set(), standing: new Set(), nogun: new Set(), unfair: new Set(), inprop: new Set(), overlap: new Set() };
const CHECK = () => { const { CR, W, seen, G } = __da, out = { twins: [], standing: [], nogun: [], unfair: [], inprop: [], overlap: [] }, at = 'stop' + G.stop + ' beat' + G.beat;
  const L = CR.filter(e => e.alive && e.state !== 'wait' && e.state !== 'gone');
  for (const e of CR) { const id = at + ' ' + e.k + '@' + (e.a.to || []).join(',');
    if (e.fall && e.fall.t > 4 && e.c.hips) { const v = e.c.hips.getWorldPosition(e.c.hips.position.clone()); if (v.y - e.y > 0.8) out.standing.push(id + ' hips ' + (v.y - e.y).toFixed(2)) }
    if (e.state === 'aim' && !e.gun && !e.D.civ) out.nogun.push(id);
    if (e.state === 'aim' && e.aimT < 0.1 && !seen(e)) out.unfair.push(id) }
  for (const e of L) for (const b of W.boxes) { if (!b.on || e.y >= b.h - 0.1) continue; if (e.a.door && e.a.from && Math.hypot(e.x - e.a.from[0], e.z - e.a.from[1]) < 1.3) continue;   /* stepping out of his doorway */ const ox = e.x - b.cx, oz = e.z - b.cz, lx = ox * b.c - oz * b.s, lz = ox * b.s + oz * b.c;
    if (Math.abs(lx) < b.hx + 0.18 && Math.abs(lz) < b.hz + 0.18) out.inprop.push(at + ' ' + e.k + '@' + (e.a.to || []).join(',') + ' box ' + b.cx.toFixed(1) + ',' + b.cz.toFixed(1)) }
  for (const k of new Set(L.map(e => e.tpl))) { const n = L.filter(e => e.tpl === k && e.k === 'thug').length; if (n > 1) out.twins.push(at + ' ' + k + ' x' + n) }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 0.45) out.overlap.push(at + ' ' + a.k + '@' + (a.a.to || []).join(',') + ' / ' + b.k + '@' + (b.a.to || []).join(',')) }
  return out };
/* deterministic runs: Math.random is a seeded generator, and the game is stepped by hand at 1/60 s */
await pg.addInitScript(() => { let s = 1234567; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 } });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 200)) });
pg.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 300)));
pg.on('response', r => { if (r.status() >= 400) f404.push(r.status() + ' ' + r.url().slice(-80)) });
const tag = `${W}x${H}`, shot = n => pg.screenshot({ path: path.join(OUT, `${tag}_${n}.png`) });
const step = (secs, d = true) => pg.evaluate(([s, d]) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) __da.tick(1 / 60, d && i >= n - 2) }, [secs, d]);
/* each standing gunman's height on screen (feet to the top of the head) as a share of the screen height */
const heights = () => pg.evaluate(async () => { const T = await import('three'); const { CR, cam } = __da, a = new T.Vector3(), b = new T.Vector3(), out = [];
  for (const e of CR) { if (!e.alive || e.D.civ || !(e.state === 'ready' || e.state === 'aim') || !e.c.zb.head) continue; a.set(e.x, e.y, e.z); e.c.zb.head.getWorldPosition(b); b.y += 0.14 * (e.D.h ? e.D.h / 1.8 : 1);
    const pa = a.clone().project(cam), pb = b.clone().project(cam); if (pa.z > 1 || Math.abs(pb.x) > 1.05) continue; out.push({ k: e.k, at: (e.a.to || []).join(','), y: e.y, pct: Math.round(Math.abs(pb.y - pa.y) / 2 * 1000) / 10 }) } return out });
try {
  const url = `http://localhost:${srv.address().port}/${process.env.PAGE || ''}index.html` + (MODE === 'bot' ? '#showcase' : '');
  await pg.goto(url); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  console.log('renderer', await pg.evaluate(() => { const g = __da.R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' }));
  if (MODE !== 'bot') { await pg.waitForTimeout(600); await shot('00_title'); console.log('title', await pg.evaluate(() => document.querySelector('.logo').textContent + ' | ' + document.title)) }
  if (MODE === 'bot') {
    /* the showcase self-plays: run it for up to 6 minutes of game time, logging each stop */
    await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => __da.manual(true));
    /* a fourth argument starts the run at that stop */ if (process.argv[5]) await pg.evaluate(n => { __da.toStop(n) }, +process.argv[5]);
    let lastStop = -2, t = 0, seq = 0, burstDone = false; const log = [], perf = {}, hts = {};
    fs.mkdirSync(path.join(OUT, 'seq'), { recursive: true }); for (const f of fs.readdirSync(path.join(OUT, 'seq'))) fs.unlinkSync(path.join(OUT, 'seq', f));
    while (t < 300) {
      /* every tick drawn and timed (a 1-pixel read makes the GPU finish), 2 s of game time per chunk */
      for (let c = 0; c < 4; c++) { const r = await pg.evaluate(CK => { const chk = eval('(' + CK + ')'), ms = [], bad = {}; for (let i = 0; i < 30; i++) { ms.push(__da.timedTick()); if (i % 10 === 9) for (const [k, v] of Object.entries(chk())) (bad[k] = bad[k] || []).push(...v) } return { ms, stop: __da.G.stop, bad } }, CHECK.toString());
        for (const [k, v] of Object.entries(r.bad)) for (const x of v) CHK[k].add(x);
        const P = perf[r.stop] || (perf[r.stop] = { max: 0, n: 0, sum: 0, over: 0 }); for (const m of r.ms) { P.max = Math.max(P.max, m); P.n++; P.sum += m; if (m > 16.7) P.over++ }
        for (const h of await heights()) { const k = 'stop' + r.stop + ' ' + h.k + '@' + h.at + (h.y ? ' y' + h.y : ''); hts[k] = Math.max(hts[k] || 0, h.pct) } }
      await pg.waitForTimeout(350);   /* keeps the card near a 60 fps load: flat out it ran hot */
      t += 2; if (t % 4 === 0) await pg.screenshot({ path: path.join(OUT, 'seq', `f${String(seq++).padStart(3, '0')}.png`) });
      const s = await pg.evaluate(() => ({ st: __da.G.state, stop: __da.G.stop, beat: __da.G.beat, ph: __da.G.phase, cr: __da.CR.map(e => e.k[0] + ':' + e.state + (e.alive && !__da.seen(e) ? '(hid)' : '')).join(' '), slip: __da.G.slipped || 0, acc: __da.G.shots ? Math.round(__da.G.hits / __da.G.shots * 100) : 0, lives: __da.P.lives, score: __da.G.score, k: __da.G.kills, d: __da.G.disarms, civ: __da.CR.filter(e => e.D.civ && !e.alive && e.state === 'fall').length }));
      if (s.stop !== lastStop) { lastStop = s.stop; await step(0.04); await shot(`bot_stop${s.stop}`) }
      /* a real-speed burst: 48 consecutive 1/60 s frames during the loading-bay fight */
      if (s.stop === 2 && !burstDone && s.ph === 'stop') { burstDone = true; const BD = path.join(OUT, 'burst'); fs.mkdirSync(BD, { recursive: true }); for (const f of fs.readdirSync(BD)) fs.unlinkSync(path.join(BD, f));
        for (let i = 0; i < 48; i++) { await pg.evaluate(() => __da.tick(1 / 60, true)); await pg.screenshot({ path: path.join(BD, `b${String(i).padStart(2, '0')}.png`) }) } }
      if (t % 10 === 0) console.log('  .. ' + t + 's', await pg.evaluate(() => { const i = __da.R.info, m = performance.memory; return 'heap ' + Math.round(m.usedJSHeapSize / 1e6) + ' MB geo ' + i.memory.geometries + ' tex ' + i.memory.textures + ' prog ' + i.programs.length + ' CR ' + __da.CR.length + ' s ' + __da.G.s.toFixed(1) + ' ' + __da.G.phase + (__da.G.amb ? ' amb' : '') }));
      if (t % 10 === 0) log.push(`${t}s ${s.st} stop${s.stop} beat${s.beat} ${s.ph} lives${s.lives} score${s.score} kills${s.k} dis${s.d} slip${s.slip} acc${s.acc} | ${s.cr}`);
      if (s.st === 'end') { await step(0.1); await shot('bot_end'); log.push('END at ' + t + 's'); break } }
    console.log(log.join('\n'));
    console.log('frame ms per stop (max / mean / frames over 16.7 ms):'); for (const [k, P] of Object.entries(perf)) console.log(`  stop${k}: max ${P.max.toFixed(1)} mean ${(P.sum / P.n).toFixed(1)} over ${P.over}/${P.n}`);
    console.log('enemy screen height at marks (% of screen, max seen):'); for (const [k, v] of Object.entries(hts)) console.log(`  ${k}: ${v}%${v < 14 ? '  << too far' : v > 35 ? '  << too close' : ''}`);
    console.log('bot checks:'); for (const [k, v] of Object.entries(CHK)) console.log(`  ${k}: ${v.size ? v.size + '\n    ' + [...v].slice(0, 12).join('\n    ') : 'none'}`);
    console.log('end stats', await pg.evaluate(() => document.querySelector('#eS') && document.querySelector('#eS').innerText.replace(/\n/g, ' ') + ' | ' + document.querySelector('#eR').innerText.replace(/\n/g, ' ')));
  } else if (MODE === 'stage') { const PART = process.argv[5];
    /* 0.8.0: every set piece, set off by a real shot from the camera; each prints what it did */
    await pg.evaluate(() => { __da.start(0) }); await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => __da.manual(true));
    const clear = () => pg.evaluate(() => { for (const e of __da.CR) { e.alive = false; e.state = 'gone' } __da.G.acts = []; __da.G.evs = []; __da.P.inv = 0; __da.P.lives = 4; __da.GS.mag = 6 });
    const men = l => pg.evaluate(l => l.map(a => { const e = __da.spawnCrook(Object.assign({ k: 'thug' }, a)); e.state = 'ready'; e.cool = 99; return 1 }).length, l);
    const at = (f, a) => pg.evaluate(([f, a]) => { const p = eval('(' + f + ')')(a); __da.GS.mag = 6; __da.GS.cd = 0; __da.GS.rel = 0; __da.aimAt(p.x, p.y, p.z); __da.AIM.fresh = true; __da.tick(1 / 60) }, [f.toString(), a]);
    const say = async n => console.log(n, JSON.stringify(await pg.evaluate(() => ({ kills: __da.G.kills, lives: __da.P.lives, score: __da.G.score, bottles: __da.ST.bottles.length, blasts: __da.ST.stats.blasts, boss: __da.G.boss && __da.G.boss.hp, on: __da.ST.items.filter(i => !i.on).map(i => i.kind).join() }))));
    const near = a => { const it = __da.ST.items.filter(i => i.kind === a[0]).sort((p, q) => Math.hypot(p.c.x - a[1], p.c.z - a[2]) - Math.hypot(q.c.x - a[1], q.c.z - a[2]))[0]; return it.c };
    const at0 = async n => { await pg.evaluate(n => __da.toStop(n), n); await clear(); await step(0.6) };
    if (PART !== 'boss') {
    await at0(1); await men([{ to: [4.6, 6.6] }, { to: [5.0, 7.6] }]); await step(0.3); await at(near, ['drum', 5.5, 5.3]); await step(0.16); await shot('st_drum'); await step(0.5); await shot('st_drum2'); await say('drum');
    await clear(); await step(0.1); await men([{ bomb: true, to: [0.4, 5.4] }]); await pg.evaluate(() => { __da.CR[__da.CR.length - 1].cool = 0 }); await step(0.4); await shot('st_wind'); await step(0.9); await shot('st_bottle'); await say('thrown'); await at(() => __da.ST.bottles[0].p); await step(0.08); await shot('st_burst'); await say('shot down');
    await clear(); await men([{ bomb: true, to: [0.4, 5.4] }]); await step(0.4); await at(() => { const g = __da.CR[__da.CR.length - 1].gun; return g.getWorldPosition(g.position.clone()) }); await step(0.1); await shot('st_hand'); await say('in hand');
    await clear(); await men([{ bomb: true, to: [0.4, 5.4] }]); await pg.evaluate(() => { __da.CR[__da.CR.length - 1].cool = 0 }); await step(2.5); await shot('st_burn'); await say('let through');
    await at0(0); await pg.evaluate(() => __da.sendMover('van')); await step(0.9); await shot('st_van'); await step(1.2); await men([{ to: [2.9, 27.8] }, { to: [2.0, 24.8] }]); for (let i = 0; i < 9; i++) { await at(near, ['car', -1.2, 28.7]); await step(0.12) } await step(0.1); await shot('st_vanboom'); await step(1.5); await shot('st_vanburnt'); await say('van');
    await at0(3); await men([{ to: [-1.8, -25.6] }, { to: [-3.4, -25.4] }]); await step(0.3); await at(near, ['load', 0, -24]); await step(0.75); await shot('st_load'); await step(0.8); await shot('st_load2'); await say('load'); await at(near, ['med', 9, -27]); await say('first aid'); }
    await pg.evaluate(() => __da.toStop(5)); await pg.evaluate(() => { __da.P.inv = 0; __da.G.acts = [{ t: 999, k: 'thug', to: [0, -60] }]; const e = __da.spawnCrook({ k: 'boss', to: [0, -68.5] }); __da.G.boss = e; e.state = 'ready'; e.cool = 9 }); await step(0.3); for (let i = 0; i < 12; i++) { await at(near, ['car', 1.5, -71.4]); await step(0.1) } await step(0.1); await shot('st_suv'); await say('boss car');
    await pg.evaluate(() => { __da.start(0) }); await step(0.3); console.log('after restart, spent set pieces:', await pg.evaluate(() => __da.ST.items.filter(i => !i.on).map(i => i.kind).join() || 'none') + ', bottles ' + await pg.evaluate(() => __da.ST.bottles.length)); await shot('st_restart');
    await pg.evaluate(() => { document.querySelector('#pQuit').click(); document.querySelector('#bCred').click() }); await pg.waitForTimeout(500); await shot('st_credits'); await pg.evaluate(() => { document.querySelector('#cClose').click(); document.querySelector('#bNew').click() }); await pg.waitForTimeout(300); await shot('st_news');
  } else {
    await pg.evaluate(() => { __da.start(0) }); await pg.waitForFunction(() => __da.G.state === 'play'); await pg.evaluate(() => __da.manual(true));
    await step(1.5); await shot('01_start');
    const N = await pg.evaluate(() => __da.STOPS.length);
    const ONLY = (process.argv[5] || '').split(',').filter(Boolean).map(Number);
    for (let n = 0; n < N; n++) { if (ONLY.length && !ONLY.includes(n)) continue;
      const beats = await pg.evaluate(n => { __da.toStop(n); __da.P.inv = 999; return __da.ROUTE[__da.STOPS[n]].stop.beats.length }, n);
      for (let b = 0; b < beats; b++) {
        if (b) await pg.evaluate(b => { for (const e of __da.CR) if (e.alive) { e.alive = false; e.state = 'gone' } __da.G.acts = []; __da.G.phase = 'gap'; __da.G.gapT = 0 }, b);
        await step(b ? 5.2 : 4.5);
        /* report every actor: where it stands, whether its chest is on screen and visible from the camera (not behind cover) */
        const rep = await pg.evaluate(async () => { const T = await import('three'); const { CR, cam, crookRay } = __da; const v = new T.Vector3(), out = [];
          for (const e of CR) { if (!e.c.spine) continue; e.c.spine.getWorldPosition(v); const p = v.clone().project(cam); const d = v.clone().sub(cam.position).normalize(); const h = crookRay(cam.position, d, 200);
            out.push(`${e.k}@${e.x.toFixed(1)},${(e.y).toFixed(1)},${e.z.toFixed(1)} ${e.state} scr(${p.x.toFixed(2)},${p.y.toFixed(2)}) ${Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1 ? 'ON' : 'OFF'} ray:${h ? (h.e === e ? 'hit-' + h.zone : 'other') : 'none'} ${__da.seen(e) ? 'SEEN' : 'HIDDEN'}`) }
          return out });
        console.log(`stop${n} beat${b}:`, rep.join(' | '));
        console.log('  heights %:', (await heights()).map(h => h.k + '@' + h.at + ' ' + h.pct).join(' | '));
        await shot(`stop${n}_beat${b}`);
      }
    }
    if (MODE === 'mech') {
      /* mechanics: rings, a head shot that kills, a juggle on the falling body, a civilian penalty, lives HUD, boss bar, the end tally */
      const r = await pg.evaluate(() => { __da.toStop(0); __da.P.inv = 0; return 1 }); await step(3.2);
      const m = await pg.evaluate(async () => { const T = await import('three'); const { CR, cam, G, P } = __da, v = new T.Vector3(), res = {};
        const aim = CR.find(e => e.state === 'aim') || CR.find(e => e.alive && !e.D.civ && e.state === 'ready');
        res.ringCount = [...document.querySelectorAll('.lock')].filter(l => l.style.display === 'block').length;
        if (aim) { aim.c.zb.head.getWorldPosition(v); __da.aimAt(v.x, v.y, v.z); res.target = aim.k + ' ' + aim.state; const k0 = G.kills, hs0 = G.hs; __da.AIM.fresh = true; __da.tick(1 / 30);
          res.headKill = G.kills - k0 === 1 && G.hs - hs0 === 1; res.fallState = aim.state;
          for (let i = 0; i < 6; i++) __da.tick(1 / 30);
          aim.c.spine.getWorldPosition(v); __da.aimAt(v.x, v.y, v.z); const j0 = aim.juggle; __da.GS.mag = 6; __da.GS.cd = 0; __da.AIM.fresh = true; __da.tick(1 / 30); res.juggle = aim.juggle - j0; res.inScene = !!aim.c.root.parent }
        return res });
      console.log('mech', JSON.stringify(m)); await step(0.05); await shot('mech_juggle');
      await step(1.5); console.log('body after 1.5 s:', await pg.evaluate(() => __da.CR.filter(e => e.fall).map(e => e.state + ' ' + e.fall.nm + ' t' + e.fall.t.toFixed(2) + '/' + e.fall.dur.toFixed(2) + ' rest' + e.fall.rest.toFixed(1)).join(', ')));
      /* an enemy shot costs a life */
      const lv = await pg.evaluate(() => { const { P, CR } = __da; P.inv = 0; const l0 = P.lives; const e = __da.spawnCrook({ k: 'thug', to: [0, 30] }); e.state = 'aim'; e.aimT = 99; __da.tick(1 / 30); __da.tick(1 / 30); return [l0, P.lives, document.querySelectorAll('#hpb i.x').length] });
      console.log('enemy shot lives', lv); await step(0.1); await shot('mech_hurt');
      /* a civilian hit costs a life */
      const cv = await pg.evaluate(() => { const { P, CR, G } = __da; P.inv = 0; const l0 = P.lives; const c = __da.spawnCrook({ k: 'civ', to: [1, 31] }); __da.tick(1 / 30); const v = new (c.c.spine.position.constructor)(); c.c.spine.getWorldPosition(v); __da.aimAt(v.x, v.y, v.z); __da.GS.mag = 6; __da.GS.cd = 0; __da.AIM.fresh = true; __da.tick(1 / 30); return [l0, P.lives, document.getElementById('msgT').textContent] });
      console.log('civilian', cv); await step(0.3); await shot('mech_civ');
      /* boss bar */
      await pg.evaluate(() => { __da.toStop(__da.STOPS.length - 1); __da.P.inv = 999; __da.P.lives = 5 }); await step(3);
      const bb = await pg.evaluate(() => { const b = __da.G.boss; if (!b) return 'no boss'; b.hp = b.max * 0.4; __da.tick(1 / 30); __da.tick(1 / 30); __da.tick(1 / 30); return [document.getElementById('boss').className, document.getElementById('bossI').style.width, document.getElementById('bossN').textContent] });
      console.log('boss bar', bb); await shot('mech_boss');
      const bk = await pg.evaluate(() => { const b = __da.G.boss; b.hp = 0.5; const v = new (b.c.spine.position.constructor)(); b.c.spine.getWorldPosition(v); __da.aimAt(v.x, v.y, v.z); __da.GS.mag = 6; __da.GS.cd = 0; __da.GS.rel = 0; __da.AIM.fresh = true; __da.tick(1 / 30); return [__da.G.boss === null, __da.G.phase] });
      console.log('boss kill', bk); await step(4); await step(4);
      console.log('state', await pg.evaluate(() => __da.G.state + ' | ' + document.getElementById('eS').innerText.replace(/\n/g, ' ') + ' | rank ' + document.getElementById('eR').innerText.replace(/\n/g, ' ')));
      await shot('mech_end');
    }
  }
} catch (e) { console.log('error', e.message) } finally {
  console.log('console errors/warnings:', errs.length ? '\n  ' + [...new Set(errs)].slice(0, 20).join('\n  ') : 'none');
  console.log('failed requests:', f404.length ? [...new Set(f404)].join(', ') : 'none');
  await br.close(); srv.close() }
