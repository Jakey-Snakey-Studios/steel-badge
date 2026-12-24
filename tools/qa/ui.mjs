/* Every screen, pictured at 1080p, with checks: the loading bar only goes forward, nothing is cut off, settings work, keys and Back work.
   node tools/qa/ui.mjs OUT [w h]   TITLE=1 only saves a still of the harbor (for the loading screen).  FONT=<css file> tries other lettering */
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = process.argv[2], W = +process.argv[3] || 1920, H = +process.argv[4] || 1080; fs.mkdirSync(OUT, { recursive: true });
const M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
let block = null; const css = process.env.FONT ? fs.readFileSync(process.env.FONT, 'utf8') : '';
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); if (block && block.test(p)) { r.writeHead(503); r.end(); return }
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { console.log('missing', p); r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': M[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errs = [], url = `http://localhost:${srv.address().port}/index.html`;
const page = async () => { const pg = await br.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(90000); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !block) errs.push(m.text().slice(0, 160)) });
  if (css) await pg.addInitScript(c => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = c; document.head.appendChild(s) }), css); return pg };
const forward = l => { const n = l.map(b => parseInt(b[1])); return (n.every((v, i) => !i || v >= n[i - 1]) ? 'only forward ' : 'WENT BACK ') + JSON.stringify(l.filter((_, i) => i % Math.ceil(l.length / 20) === 0 || i > l.length - 5)) };
try {
  const pg = await page();
  await pg.addInitScript(() => { window.__bar = []; const t0 = performance.now(); setInterval(() => { const e = document.getElementById('ldN'); if (e && !window.__ready) { const v = e.textContent + ' ' + document.getElementById('ldS').textContent, l = window.__bar.at(-1); if (!l || l[1] !== v) window.__bar.push([Math.round(performance.now() - t0), v]) } }, 15) });
  const shot = n => pg.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 88 }), ev = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms);
  /* lettering running out of its box or off the screen */
  const cut = async n => console.log(n, 'cut off:', await ev(() => { const bad = []; for (const e of document.querySelectorAll('.scr.on *, #hud.on *')) { if (e.childElementCount || !e.textContent.trim() || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || e.closest('.scroll') || e.matches('#hpw .lb')) continue;
    const r = e.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || (e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).display !== 'inline')) bad.push((e.id || e.className || e.tagName) + ':' + e.textContent.slice(0, 24)) } return bad.join(' | ') || 'none' }));
  await pg.goto(url, { waitUntil: 'commit' }); await pg.waitForFunction(() => /^[3-6]\d%/.test(document.getElementById('ldN')?.textContent || ''), null, { polling: 10, timeout: 30000 }).catch(() => {}); await shot('01-loading');
  await pg.waitForFunction(() => window.__ready); console.log('chip', await ev(() => { const g = __da.R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x.UNMASKED_RENDERER_WEBGL) }));
  console.log('bar', forward(await ev(() => window.__bar)), await ev(() => JSON.stringify(localStorage))); await wait(1100);
  if (process.env.TITLE) { await pg.addStyleTag({ content: '.scr,#ver,#jssBack{display:none!important}' }); await pg.screenshot({ path: OUT + '/title.png' }); throw 'title saved' }
  await shot('02-title'); await cut('title'); await pg.keyboard.press('ArrowDown'); console.log('first key lands on', await ev(() => document.activeElement.id));
  for (const [o, f] of [['how', '03'], ['set', '04'], ['top', '05'], ['changes', '06'], ['cred', '07']]) { await pg.click(`#title [data-open=${o}]`); await wait(350); await shot(f + '-' + o); await cut(o); await pg.keyboard.press('Escape'); if (await ev(o => document.getElementById(o).classList.contains('on'), o)) console.log('ESCAPE DID NOT CLOSE', o) }
  await pg.click('#title [data-open=set]'); for (const b of ['#bXH', '#bMus', '#bSfx']) await pg.click(b); console.log('settings after one click each:', await ev(() => ['bXH', 'bMus', 'bSfx'].map(i => document.getElementById(i).textContent).join() + ' click volume ' + JSS_CFG.uiVol)); await pg.click('#set [data-back]');
  await pg.click('#bPlay'); await wait(500); console.log('crosshair off, in play:', await ev(() => getComputedStyle(document.getElementById('xh')).display)); await ev(() => { __da.manual(true) }); await shot('08-banner'); await cut('play');
  await pg.keyboard.press('Escape'); await wait(350); await shot('09-pause'); await cut('pause'); await pg.click('#pause [data-open=set]'); await pg.click('#bXH'); await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape'); console.log('Escape twice resumes:', await ev(() => !__da.G.paused));
  const hudShot = async (n, f, ms = 420) => { await ev(f); await wait(ms); await shot(n); await cut(n) };
  await hudShot('10-warning', () => { __da.ui.banner('Heavy Wave', 'Watch For Powered Rounds', true) });
  await hudShot('11-boss', () => { document.getElementById('boss').classList.add('on'); document.getElementById('bossN').textContent = 'Brick Halloran'; __da.ui.banner('Brick Halloran', 'Black Meridian Dock Boss', true) });
  await hudShot('12-last', () => { document.getElementById('msg').classList.remove('on'); __da.P.lives = 1; __da.GS.mag = 0; __da.G.score = 123450; __da.G.scoreDirty = __da.G.hpDirty = true; __da.ui.hud(true); __da.ui.pop('+2000 Disarm', 'big') }, 120);
  await ev(() => { document.getElementById('boss').classList.remove('on'); __da.ui.contScreen(); __da.tick(1 / 60) }); await wait(400); await shot('13-continue'); await cut('continue'); await ev(() => { document.getElementById('cont').classList.remove('on') });
  await ev(() => { Object.assign(__da.G, { kills: 98, hs: 31, disarms: 12, shots: 210, hits: 171, lost: 2, state: 'play' }); __da.ui.tally(); __da.tick(1 / 60) }); await wait(700); await shot('14-tally'); await cut('tally');
  await ev(() => { document.getElementById('tally').classList.remove('on'); __da.G.state = 'play'; __da.ui.endScreen(false) }); await wait(700); await shot('15-end'); await cut('end'); await pg.close();
  if (!css) {
    /* Episode 2 on a fresh page: its own loading plate */
    const p2 = await page(); await p2.goto(url); await p2.waitForFunction(() => window.__ready); await p2.waitForTimeout(500);
    await p2.evaluate(() => { window.__b2 = []; const t0 = performance.now(); setInterval(() => { const v = document.getElementById('flN').textContent + ' ' + document.getElementById('flS').textContent, l = __b2.at(-1); if ((!l || l[1] !== v) && __da.G.state === 'load') __b2.push([Math.round(performance.now() - t0), v]) }, 15) });
    await p2.click('[data-lv="1"]'); await p2.waitForTimeout(700); await p2.screenshot({ path: OUT + '/16-ep2-load.jpg', type: 'jpeg', quality: 88 }); await p2.waitForFunction(() => __da.G.state === 'play'); console.log('episode 2 bar', forward(await p2.evaluate(() => __b2)), await p2.evaluate(() => JSON.stringify(localStorage)));
    await p2.waitForTimeout(900); await p2.screenshot({ path: OUT + '/17-ep2.jpg', type: 'jpeg', quality: 88 }); await p2.close();
    /* a load that fails: the message, then Try Again works */
    const p3 = await page(); await p3.goto(url); await p3.waitForFunction(() => window.__ready); block = /assets\/tower\//; await p3.click('[data-lv="1"]'); const said = await p3.waitForFunction(() => document.getElementById('err').classList.contains('on'), null, { timeout: 25000 }).then(() => true, () => false);
    console.log('a failed load says so:', said, await p3.evaluate(() => __da.G.state)); await p3.waitForTimeout(400); await p3.screenshot({ path: OUT + '/18-failed.jpg', type: 'jpeg', quality: 88 }); block = null;
    if (said) { await p3.click('#errB'); console.log('Try Again plays:', await p3.waitForFunction(() => __da.G.state === 'play' && __da.G.lv === 1, null, { timeout: 60000 }).then(() => true, () => false)) } await p3.close() }
} catch (e) { console.log('stopped:', String(e).slice(0, 400)) } finally { console.log('errors', JSON.stringify(errs)); await br.close(); srv.close() }
