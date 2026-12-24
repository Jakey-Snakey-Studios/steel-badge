// Old look against new, one copy in video memory at a time (Episode 2 does not fit twice): old, new, old, new, each loaded fresh on the same seeded moment. ms a frame, drawing only.
// node tools/qa/seq.mjs <out dir> 0,3   same settings as pair.mjs; MEM=3300 starts only when others use less video memory than that
import { chromium } from './card.mjs'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.resolve(process.argv[2]), EP = +(process.env.EP || 1), SET = [process.env.A || '0', process.env.B || '1']; fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] }), errs = [];
setTimeout(() => { console.log('TIME LIMIT'); process.exit(5) }, (+(process.env.LIMIT || 240) - 5) * 1000).unref();
const mid = l => { const s = [...l].sort((a, b) => a - b); return +s[s.length >> 1].toFixed(2) };
try {
  const stops = (process.argv[3] || '0').split(',').map(Number);
  for (const [n, k] of [SET[0], SET[1], SET[0], SET[1]].entries()) {
    const pg = await br.newPage({ viewport: { width: 1920, height: 1080 } });
    pg.on('pageerror', e => errs.push(k + ': ' + e.message)); pg.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(k + ': ' + m.text().slice(0, 300)));
    await pg.goto(`http://localhost:${srv.address().port}/index.html?look=${k}#showcase`); await pg.waitForFunction(() => window.__ready && __da.G.state === 'play', null, { timeout: 60000 });
    await pg.evaluate(async ep => { const D = __da; D.manual(true); if (ep > 1) await D.start(ep - 1); D.manual(true); D.bot(false); D.P.inv = 1e9 }, EP);
    for (const s of stops) {
      const men = await pg.evaluate(async s => {
        let a = 12345 + s; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
        const D = __da; D.toStop(s); const b = D.G.stopNode.stop.beats, k = b.findIndex(q => q.surge); D.startBeat(k < 0 ? 0 : k);
        for (let n = 0; n < 420; n++) { D.P.inv = 1e9; D.tick(1 / 60, n % 60 === 59); if (n % 60 === 0) await new Promise(r => setTimeout(r, 1)) }
        return D.CR.filter(e => e.alive).length }, s);
      await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { __da.draw(); requestAnimationFrame(r) })));
      if (n < 2) await pg.screenshot({ path: `${OUT}/ep${EP}s${s}_${n ? 'new' : 'old'}.jpg`, type: 'jpeg', quality: 88 });
      const T = [];
      for (let i = 0; i < 10; i++) {
        T.push(await pg.evaluate(async () => { const g = __da.R.getContext(), px = new Uint8Array(4), one = () => { __da.draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }; for (let i = 0; i < 6; i++) one(); const t = performance.now(); for (let i = 0; i < 8; i++) one(); return (performance.now() - t) / 8 }));
        await new Promise(r => setTimeout(r, 250)) }
      console.log(JSON.stringify({ ep: EP, stop: s, pass: n + 1, look: k, men, ms: mid(T), best: +Math.min(...T).toFixed(2) })) }
    await pg.close(); await new Promise(r => setTimeout(r, 1500)) }
  console.log('errors', JSON.stringify(errs.slice(0, 5)))
} finally { await br.close(); srv.close() }
process.exit(0);
