// Old look against new on the very same frozen moment: two pages, same random seed, same wave, drawn in turn. ms a frame for drawing only (a 1-pixel read makes the card's share count).
// node tools/qa/gate.mjs "tools/qa/pair.mjs <out dir> 0,2,4"   stops from 0; EP=2 for Episode 2; A=0 B=1 pick the two ?look= settings
import { chromium } from 'playwright-core'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.resolve(process.argv[2]), EP = +(process.env.EP || 1), SET = [process.env.A || '0', process.env.B || '1']; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] }), errs = []; setTimeout(() => { console.log('TIME LIMIT'); process.exit(5) }, 110000).unref();
const mid = l => { const s = [...l].sort((a, b) => a - b); return +s[s.length >> 1].toFixed(2) };
try { const PG = [];
  for (const k of SET) { const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } }); pg.on('pageerror', e => errs.push(k + ': ' + e.message)); pg.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(k + ': ' + m.text().slice(0, 300)));
    await pg.goto(`http://localhost:${srv.address().port}/index.html?look=${k}#showcase`); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: 60000 });
    await pg.evaluate(async ep => { const D = __da; D.manual(true); if (ep > 1) await D.start(ep - 1); D.manual(true); D.bot(false); D.P.inv = 1e9 }, EP); PG.push(pg) }
  for (const s of (process.argv[3] || '0').split(',').map(Number)) {
    const men = []; for (const [i, pg] of PG.entries()) { men.push(await pg.evaluate(async s => { let a = 12345 + s; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
        const D = __da; D.toStop(s); const b = D.G.stopNode.stop.beats, k = b.findIndex(q => q.surge); D.startBeat(k < 0 ? 0 : k); for (let n = 0; n < 420; n++) { D.P.inv = 1e9; D.tick(1 / 60, n % 60 === 59); if (n % 60 === 0) await new Promise(r => setTimeout(r, 1)) } return D.CR.filter(e => e.alive).length }, s));
      await pg.bringToFront(); await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { __da.draw(); requestAnimationFrame(r) }))); await pg.screenshot({ path: `${OUT}/ep${EP}s${s}_${i ? 'new' : 'old'}.jpg`, type: 'jpeg', quality: 88 }) }
    const T = [[], []], run = pg => pg.evaluate(async () => { const g = __da.R.getContext(), px = new Uint8Array(4), one = () => { __da.draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }; for (let i = 0; i < 6; i++) one(); const t = performance.now(); for (let i = 0; i < 8; i++) one(); return (performance.now() - t) / 8 });
    for (let n = 0; n < 16; n++) { for (const i of n % 2 ? [1, 0] : [0, 1]) T[i].push(await run(PG[i])); await new Promise(r => setTimeout(r, 250)) }
    const d = T[0].map((v, i) => T[1][i] - v), self = T[0].map((v, i) => i ? T[0][i] - T[0][i - 1] : 0).slice(1);
    console.log(JSON.stringify({ ep: EP, stop: s, men, [SET[0]]: mid(T[0]), [SET[1]]: mid(T[1]), difference: mid(d), agree: d.filter(v => Math.sign(v) === Math.sign(mid(d))).length + '/' + d.length, sameAgainstItself: mid(self) })) }
  console.log('errors', JSON.stringify(errs.slice(0, 5))) } finally { await br.close(); srv.close() } process.exit(0);
