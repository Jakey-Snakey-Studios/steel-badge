// Steel Badge PC check (0.2.0): headless Edge on the RTX, muted, its own static server; closes both at the end.
// Checks the device tier, mouse and keyboard controls, and measures real-time fps (60 cap) in the self-playing showcase.
// node tools/qa/pc.mjs [width] [height] [query]   e.g. node tools/qa/pc.mjs 1920 1080   |   node tools/qa/pc.mjs 1180 820 tier=touch
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(import.meta.dirname, 'shots');
const [W, H] = [+(process.argv[2] || 1920), +(process.argv[3] || 1080)], QS = process.argv[4] ? '?' + process.argv[4] : '';
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const errs = [], tag = `pc_${W}x${H}${QS ? '_' + process.argv[4].replace(/\W/g, '') : ''}`;
try {
  const pg = await br.newPage({ viewport: { width: W, height: H } });
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 300)));
  pg.on('console', m => { if (m.type() === 'error') errs.push('error: ' + m.text().slice(0, 200)) });
  const base = `http://localhost:${srv.address().port}/index.html${QS}`;
  await pg.goto(base); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  console.log('tier', JSON.stringify(await pg.evaluate(() => { const R = __da.R, g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info');
    return { gpu: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', touch: document.documentElement.classList.contains('touch'), pr: R.getPixelRatio(), aa: g.getContextAttributes().antialias,
      shadow: __da.W.moon && __da.W.moon.shadow.mapSize.x, keysShown: getComputedStyle(document.querySelector('.keys')).display !== 'none' } })));
  await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(OUT, tag + '_title.png') });
  // keyboard: Enter starts from the title
  await pg.mouse.move(W / 2, H / 2); await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => __da.G.state === 'play', null, { timeout: 20000 }); console.log('enter starts: ok');
  await pg.waitForTimeout(2500);
  // mouse: left click fires one round, right click reloads, R reloads, Esc pauses and resumes
  const ctl = {};
  ctl.mag0 = await pg.evaluate(() => __da.GS.mag); await pg.mouse.click(W / 2, H / 2); await pg.waitForTimeout(150); ctl.afterClick = await pg.evaluate(() => __da.GS.mag);
  await pg.mouse.click(W / 2, H / 2, { button: 'right' }); await pg.waitForTimeout(50); ctl.rightReload = await pg.evaluate(() => __da.GS.rel > 0);
  await pg.waitForTimeout(800); await pg.mouse.click(W / 2, H / 2); await pg.waitForTimeout(150);
  await pg.keyboard.press('r'); await pg.waitForTimeout(50); ctl.rReload = await pg.evaluate(() => __da.GS.rel > 0);
  await pg.keyboard.press('Escape'); ctl.escPause = await pg.evaluate(() => __da.G.paused); await pg.screenshot({ path: path.join(OUT, tag + '_pause.png') });
  await pg.keyboard.press('Escape'); ctl.escResume = !(await pg.evaluate(() => __da.G.paused));
  console.log('controls', JSON.stringify(ctl));
  await pg.screenshot({ path: path.join(OUT, tag + '_play.png') });
  // fps: the showcase self-plays in real time; 15 s of rAF frames that drew (the 60 cap skips the rest)
  await pg.goto(base + '#showcase'); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: 150000 });
  await pg.waitForTimeout(3000);
  const f = await pg.evaluate(() => new Promise(res => { const R = __da.R, d0 = R.info.render.frame; let n = 0, tl = performance.now(), dts = []; const t0 = tl;
    const orig = R.render.bind(R); R.render = (s, c) => { const t = performance.now(); dts.push(t - tl); tl = t; n++; return orig(s, c) };
    setTimeout(() => { R.render = orig; const T = (performance.now() - t0) / 1000; dts.sort((a, b) => a - b);
      res({ fps: +(n / T).toFixed(1), p95ms: +dts[Math.floor(dts.length * 0.95)].toFixed(1), worstMs: +dts[dts.length - 1].toFixed(1), pr: R.getPixelRatio(), calls: R.info.render.calls, tris: R.info.render.triangles, texMB: R.info.memory.textures }) }, 15000) }));
  console.log('fps', JSON.stringify(f));
  await pg.screenshot({ path: path.join(OUT, tag + '_showcase.png') });
} catch (e) { console.log('error', e.message) } finally { console.log('errors', errs.length ? errs.join('\n') : 'none'); await br.close(); srv.close() }
