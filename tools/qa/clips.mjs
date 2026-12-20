// Steel Badge clip check: headless Edge (RTX), muted, cache off. For every cast template:
//  - one-shot clips (die, hit, hands): hips height and pose drift between the second-last key and the very end (a wrapped last key snaps the body back up)
//  - walk and run clips: the stride speed the game uses (userData.speed) against the planted-foot slide speed (userData.foot)
// node tools/qa/clips.mjs
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0].split('#')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d) }) }).listen(0);
const br = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const errs = [];
try {
  const pg = await br.newPage({ viewport: { width: 640, height: 360 } });
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  pg.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  await pg.goto(`http://localhost:${srv.address().port}/index.html`); await pg.waitForFunction(() => window.__ready, null, { timeout: 150000 });
  const rep = await pg.evaluate(async () => {
    const T = await import('three'); const SU = await import('three/addons/utils/SkeletonUtils.js'); const out = [];
    for (const [key, t] of Object.entries(window.__TPL)) { if (!t || !t.clips || !t.clips.idle) continue;
      const m = SU.clone(t.scene); m.scale.multiplyScalar(t.k); m.position.y = t.y; const g = new T.Group(); g.add(m); g.updateMatrixWorld(true);
      let hips = null; m.traverse(o => { if (!hips && o.isBone && /Hips$/.test(o.name)) hips = o }); const mx = new T.AnimationMixer(m), v = new T.Vector3(), seen = new Set();
      for (const [n, c] of Object.entries(t.clips)) { if (seen.has(c) || n.includes('|')) continue; seen.add(c);
        if (/^(die|hit|hands)/.test(n)) { const a = mx.clipAction(c); a.reset().play(); a.setLoop(T.LoopOnce); a.clampWhenFinished = true;
          const tr = c.tracks.find(q => q.name.endsWith('.quaternion')), tk = tr && tr.times.length > 1 ? tr.times[tr.times.length - 2] : c.duration * 0.97;
          mx.setTime(tk); g.updateMatrixWorld(true); hips.getWorldPosition(v); const y0 = v.y; mx.setTime(c.duration + 0.5); g.updateMatrixWorld(true); hips.getWorldPosition(v); const y1 = v.y;
          a.stop(); if (/^die/.test(n) && (y1 > 0.8 || Math.abs(y1 - y0) > 0.15) || Math.abs(y1 - y0) > 0.15) out.push(`${key} ${n}: hips ${y0.toFixed(2)} -> end ${y1.toFixed(2)}  << SNAP`) }
        else if (/walk|run/i.test(n)) out.push(`${key} ${n}: speed ${(c.userData?.speed || 0).toFixed(2)} foot ${(c.userData?.foot || 0).toFixed(2)}`) }
      mx.uncacheRoot(m) }
    return out });
  console.log(rep.join('\n') || 'no snaps');
} catch (e) { console.log('error', e.message) } finally { console.log('page errors:', errs.join(' | ') || 'none'); await br.close(); srv.close() }
