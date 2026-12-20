// Steel Badge cast GLB trim (lossless to the eye): drops clips the game never plays, translation and scale tracks that only repeat the bone's rest value,
// and keys that linear interpolation already reproduces (0.05 deg / 0.1 mm), then repacks the binary.
/* rotation tracks are always kept (the hit springs and aim turns add onto what the clip writes each frame) */
// node tools/cast/trim.mjs assets/cast/*.glb
import fs from 'node:fs';
const DROP = new Set(['kneel']), TOLQ = 0.0005, TOLT = 0.0001;
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), jl = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + jl)), bin = b.slice(20 + jl + 8);
  const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 }, CS = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const raw = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], n = N[a.type], cs = CS[a.componentType], st = v.byteStride || n * cs, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = Buffer.alloc(a.count * n * cs);
    for (let k = 0; k < a.count; k++) bin.copy(out, k * n * cs, o + k * st, o + k * st + n * cs); return out };
  const fl = i => { const r = raw(i); return new Float32Array(r.buffer, r.byteOffset, r.length / 4).slice() };
  const before = b.length; let keys0 = 0, keys1 = 0, tr0 = 0, tr1 = 0;
  J.animations = J.animations.filter(a => !DROP.has(a.name));
  const newAcc = [], put = (arr, type, extra) => { newAcc.push({ data: Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), type, extra }); return -newAcc.length };
  for (const an of J.animations) { const keep = [], samp = [];
    for (const c of an.channels) { tr0++; const s = an.samplers[c.sampler], node = J.nodes[c.target.node], T = fl(s.input), O = fl(s.output), n = O.length / T.length;
      const rest = c.target.path === 'rotation' ? (node.rotation || [0, 0, 0, 1]) : c.target.path === 'scale' ? (node.scale || [1, 1, 1]) : (node.translation || [0, 0, 0]);
      const tol = c.target.path === 'rotation' ? TOLQ : TOLT; keys0 += T.length;
      let still = true; for (let k = 0; k < T.length && still; k++) for (let q = 0; q < n; q++) { let d = Math.abs(O[k * n + q] - rest[q]); if (c.target.path === 'rotation') d = Math.min(d, Math.abs(-O[k * n + q] - rest[q]) + (q === 3 ? 0 : 0)); if (d > tol) { still = false; break } }
      if (still && c.target.path !== 'rotation') continue;
      /* greedy key reduction: keep a key unless the line between the last kept key and the next reproduces it */
      const ki = [0]; for (let k = 1; k < T.length - 1; k++) { const a = ki[ki.length - 1], z = k + 1; let bad = false;
        for (let m = a + 1; m <= k && !bad; m++) { const u = (T[m] - T[a]) / (T[z] - T[a]); let v = []; for (let q = 0; q < n; q++) v.push(O[a * n + q] + (O[z * n + q] - O[a * n + q]) * u);
          if (n === 4) { const l = Math.hypot(...v); v = v.map(x => x / l) } for (let q = 0; q < n; q++) if (Math.abs(v[q] - O[m * n + q]) > tol) { bad = true; break } }
        if (bad) ki.push(k) }
      if (T.length > 1) ki.push(T.length - 1); keys1 += ki.length; tr1++;
      const T2 = new Float32Array(ki.map(k => T[k])), O2 = new Float32Array(ki.length * n); ki.forEach((k, i) => { for (let q = 0; q < n; q++) O2[i * n + q] = O[k * n + q] });
      samp.push({ input: put(T2, 'SCALAR', { min: [T2[0]], max: [T2[T2.length - 1]] }), output: put(O2, n === 4 ? 'VEC4' : 'VEC3'), interpolation: s.interpolation || 'LINEAR' });
      keep.push({ sampler: samp.length - 1, target: c.target }) }
    an.channels = keep; an.samplers = samp }
  /* repack: every accessor not used by animations is copied as-is; animation accessors are the new ones; images keep their bytes */
  const usedOld = new Set(); const mark = x => { if (x !== undefined && x >= 0) usedOld.add(x) };
  for (const m of J.meshes) for (const p of m.primitives) { for (const k in p.attributes) mark(p.attributes[k]); mark(p.indices); for (const t of p.targets || []) for (const k in t) mark(t[k]) }
  for (const s of J.skins || []) mark(s.inverseBindMatrices);
  const chunks = [], views = [], acc = [], remap = new Map(); let off = 0;
  const addView = (buf, target) => { const pad = (4 - off % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad } views.push(Object.assign({ buffer: 0, byteOffset: off, byteLength: buf.length }, target ? { target } : {})); chunks.push(buf); off += buf.length; return views.length - 1 };
  [...usedOld].sort((a, b) => a - b).forEach(i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView]; const r = raw(i); const nv = addView(r, v.target); const na = Object.assign({}, a, { bufferView: nv, byteOffset: 0 }); acc.push(na); remap.set(i, acc.length - 1) });
  newAcc.forEach((x, k) => { const nv = addView(x.data); acc.push(Object.assign({ bufferView: nv, componentType: 5126, count: x.data.length / 4 / (N[x.type]), type: x.type }, x.extra || {})); remap.set(-(k + 1), acc.length - 1) });
  for (const im of J.images || []) if (im.bufferView !== undefined) { const v = J.bufferViews[im.bufferView]; im.bufferView = addView(bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)) }
  const R = x => remap.get(x);
  for (const m of J.meshes) for (const p of m.primitives) { for (const k in p.attributes) p.attributes[k] = R(p.attributes[k]); if (p.indices !== undefined) p.indices = R(p.indices); for (const t of p.targets || []) for (const k in t) t[k] = R(t[k]) }
  for (const s of J.skins || []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = R(s.inverseBindMatrices);
  for (const an of J.animations) for (const s of an.samplers) { s.input = R(s.input); s.output = R(s.output) }
  J.accessors = acc; J.bufferViews = views; let B = Buffer.concat(chunks); const bp = (4 - B.length % 4) % 4; if (bp) B = Buffer.concat([B, Buffer.alloc(bp)]); J.buffers = [{ byteLength: B.length }];
  let S = Buffer.from(JSON.stringify(J)); const sp = (4 - S.length % 4) % 4; if (sp) S = Buffer.concat([S, Buffer.alloc(sp, 0x20)]);
  const H = Buffer.alloc(12), CJ = Buffer.alloc(8), CB = Buffer.alloc(8); H.writeUInt32LE(0x46546C67, 0); H.writeUInt32LE(2, 4); H.writeUInt32LE(12 + 8 + S.length + 8 + B.length, 8);
  CJ.writeUInt32LE(S.length, 0); CJ.writeUInt32LE(0x4E4F534A, 4); CB.writeUInt32LE(B.length, 0); CB.writeUInt32LE(0x004E4942, 4);
  const out = Buffer.concat([H, CJ, S, CB, B]); fs.writeFileSync(f, out);
  console.log(f.split(/[\\/]/).pop(), (before / 1024 | 0) + ' KB ->', (out.length / 1024 | 0) + ' KB', 'tracks', tr0, '->', tr1, 'keys', keys0, '->', keys1);
}
