// Visual Editor capture: the showcase bot plays the episode at steady 1/60 s steps; 4 s bursts of the whole screen (HUD and rings included)
// node tools/qa/review.mjs <out dir> [bursts=10] [gap seconds=9] [start stop]   PAGE=next/ for the test page.
// SW=1 draws on the processor at the size that is saved, for when the graphics card is busy.  BOSS=n leaves the gunship n health when the last spot starts.
// EP=2 for Episode 2; a spot's 4th number starts a Reflex dive after the wait (0 to 3: which move).
// SPOTS=0:0,0:2,... captures one burst at each stop:beat instead (stop and beat from 0), Q=jpeg quality (default 66).  Writes index.json, burst-N.json
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.resolve(process.argv[2]), N = +(process.argv[3] || 10), GAP = +(process.argv[4] || 9), FR = +(process.env.FR || 240), W = 1920, H = 1080, SW = !!process.env.SW; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
/* the card is shared: wait while it is hot, give up at the studio's limits */
const cool = async () => { if (SW) return; for (let i = 0; i < 60; i++) { const [c, m] = execFileSync('nvidia-smi', ['--query-gpu=temperature.gpu,memory.used', '--format=csv,noheader,nounits']).toString().split(',').map(Number); if (c >= 85 || m > 6500) { if (i > 5) throw new Error(`stopped: ${c} C, ${m} MB`) } else if (c <= 78) return; await new Promise(r => setTimeout(r, 3000)) } throw new Error('the card stayed hot') };
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', ...(SW ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11']), '--ignore-gpu-blocklist'] }), errs = [];
try { const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SW ? 0.5 : 1 }); pg.on('pageerror', e => errs.push(e.message)); const cdp = await pg.context().newCDPSession(pg);
  await pg.goto(`http://localhost:${srv.address().port}/${process.env.PAGE || ''}index.html#showcase`); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: SW ? 300000 : 60000 });
  console.log(await pg.evaluate(() => { const g = __da.R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x.UNMASKED_RENDERER_WEBGL) }));
  if (process.env.EP) await pg.evaluate(async e => { __da.manual(true); await __da.start(e - 1); __da.manual(true) }, +process.env.EP);
  await pg.evaluate(n => { __da.manual(true); if (n) __da.toStop(n) }, +(process.argv[5] || 0)); await pg.waitForTimeout(1500);   /* let the loading cover fade first: slowed halfway, it never leaves */
  await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.2 });   /* the HUD's own animations run on real time: slowed to about match */
  const bursts = []; let t = 0, T = Date.now();
  const SP = process.env.SPOTS ? process.env.SPOTS.split(',').map(q => q.split(':').map(Number)) : null, TOT = SP ? SP.length : N;
  if (process.env.HOLD) await pg.evaluate(() => __da.bot(false));   /* HOLD=1: nobody shoots, to watch how the crooks move */
  if (SP) await pg.addStyleTag({ content: '#msg{display:none!important}' });   /* the stop's title runs on real time and would hang over every slow-captured burst */
  while (bursts.length < TOT) {
    if (SP) await pg.evaluate(([st, bt, sk, dv]) => { const D = __da, G = D.G; D.toStop(st); D.P.lives = D.P.max; if (bt) { const n = G.stopNode, b = n.stop.beats[bt]; G.beat = bt; G.beatT = 0; G.acts = b.acts.slice().sort((x, y) => x.t - y.t); G.evs = (b.ev || []).slice(); G.goal = n.s + (b.go || 0); G.s = n.s + (n.stop.beats[bt - 1].go || 0); D.VIEW.lx = b.look[0]; D.VIEW.lz = b.look[1] } document.querySelectorAll('.banner,#ban').forEach(e => e.classList.remove('on')); for (let i = 0; i < Math.round((sk ?? 0.5) * 60); i++) D.tick(1 / 60, i % 10 === 0); D.resetReflex && D.resetReflex(); if (dv !== undefined) { D.RX.uses = dv; D.RX.m = 1; D.G.dives = 2; D.dive(null) } }, SP[bursts.length]);
    if (process.env.BOSS && bursts.length === TOT - 1) await pg.evaluate(n => { const e = __da.HELI.e; if (e) e.hp = Math.min(e.hp, n) }, +process.env.BOSS);
    const fr = [], t0 = Math.round(t * 1000); let s;
    for (let i = 0; i < FR; i++) { if (i % 60 === 0) await cool(); s = await pg.evaluate(() => { __da.tick(1 / 60, true); const G = __da.G; return { st: G.state, stop: G.stop, ph: G.phase, k: G.kills, lv: G.lives, en: __da.CR.filter(e => e.alive).length, z: +__da.cam.position.z.toFixed(2) } });
      const p = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: +(process.env.Q || 66), clip: { x: 0, y: 0, width: W, height: H, scale: SW ? 1 : 0.5 } }); t += 1 / 60;
      fr.push({ t: Math.round(i * 1000 / 60), x: s.z, y: 0, a: s.ph, en: s.en, d: 'data:image/jpeg;base64,' + p.data }) }
    if (fr.reduce((n, f) => n + f.d.length, 0) / FR < 12000) throw new Error('blank frames: something covers the picture');
    bursts.push({ t0, n: FR, x0: fr[0].x, x1: fr[FR - 1].x }); fs.writeFileSync(`${OUT}/burst-${bursts.length}.json`, JSON.stringify({ t0, fr })); console.log('burst', bursts.length, 'game', (t0 / 1000).toFixed(0) + 's', JSON.stringify(s), ((Date.now() - T) / 1000).toFixed(0) + 's', (fs.statSync(`${OUT}/burst-${bursts.length}.json`).size / 1e6).toFixed(1) + ' MB');
    if (s.st === 'end' && !SP) break;
    if (!SP) for (let i = 0; i < GAP * 60 && s.st !== 'end'; i += 30) { s.st = await pg.evaluate(() => { for (let i = 0; i < 30; i++) __da.tick(1 / 60, i === 29); return __da.G.state }); t += 0.5; await pg.waitForTimeout(60) } }
  fs.writeFileSync(OUT + '/index.json', JSON.stringify({ kind: 'visual-editor-capture', v: 2, game: 'Steel Badge', url: 'https://jakey-snakey-studios.github.io/steel-badge/next/', captured: new Date().toLocaleString('sv').slice(0, 16) + ' (bot playthrough, steady 60 fps)', W: W / 2, H: H / 2, bursts, marks: [], errors: errs.slice(0, 5) })); console.log('done', bursts.length, 'errors', errs);
} finally { await br.close(); srv.close() }
