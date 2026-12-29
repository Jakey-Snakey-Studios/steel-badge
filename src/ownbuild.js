/* 0.17.0: every man keeps his own build. The clips were carried over from Mixamo's stock actors by turning each bone onto the actor's resting
   direction first. That is right for arms and legs (a pose) and wrong where the direction is anatomy: the actor's neck leans 25 degrees forward, his
   shoulders sit lower and his feet slope differently, so every crook got a long craning neck, dropped shoulders and toes in the air.
   This takes exactly that part back out: for those bones the new local turn is K(parent)^-1 * L * K(bone). Plain arrays, so tools/qa/bones.mjs checks the same code. */
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = q => [-q[0], -q[1], -q[2], q[3]], norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) };
const arc = (a, b) => { const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]]; return norm(q) };
/* resting directions of the actors, x his left, y up, z the way he faces (measured from the FBX files, tools/cast/rest_dirs.mjs) */
const PISTOL = { Neck: [-0.002, 0.908, 0.418], Head: [-0.002, 0.908, 0.418], Foot: [0.31, -0.672, 0.672], ToeBase: [0.22, -0.042, 0.975], Shoulder: [0.98, -0.195, -0.037] };
const MAGIC = { Neck: [-0.001, 0.926, 0.378], Head: [-0.001, 0.926, 0.378], Foot: [0.194, -0.59, 0.784], ToeBase: [0.22, -0.042, 0.975], Shoulder: [0.968, -0.249, -0.023] };
const ROPE = { Neck: [-0.005, 0.962, 0.272], Head: [-0.005, 0.962, 0.272], Foot: [0.33, -0.443, 0.834], ToeBase: [0.22, -0.042, 0.975], Shoulder: [0.954, -0.299, -0.019] };
const from = n => /^(idle|walk|run|kneel|hands)$/.test(n) ? PISTOL : /^(hit_p|hit_head|swagger)$/.test(n) ? { ...PISTOL, Shoulder: [0.922, -0.383, -0.062] } : /^rope/.test(n) ? ROPE : MAGIC;
const TO = { Neck: 'Head', Head: 'HeadTop', Shoulder: 'Arm', Foot: 'ToeBase' };
/* rest: bone name -> { p: world position, r: world turn, l: local turn, up: parent name }. Returns the K of each bone for one clip */
export function buildOf(clip, rest) { const src = from(clip), K = {};
  for (const [part, d] of Object.entries(src)) for (const s of part === 'Neck' || part === 'Head' ? [''] : ['Left', 'Right']) { const n = s + part, b = rest[n]; if (!b) continue; const c = TO[part] && rest[(part === 'Neck' || part === 'Head' ? '' : s) + TO[part]];
    const own = c ? norm(c.p.map((x, i) => x - b.p[i])) : norm(mul(mul(b.r, [0, 1, 0, 0]), inv(b.r)).slice(0, 3)), want = norm(s === 'Right' ? [-d[0], d[1], d[2]] : d);
    if (own[0] * want[0] + own[1] * want[1] + own[2] * want[2] < -0.17) continue;   /* the transfer skipped anything over 100 degrees */
    K[n] = mul(mul(inv(b.r), inv(arc(own, want))), b.r) }
  return K }
/* tracks: bone name -> flat array of local turns (changed in place); a bone with no track that needs one is handed to add(name, turn) */
export function ownBuild(clip, rest, tracks, add) { const K = buildOf(clip, rest);
  for (const n of Object.keys(rest)) { const kb = K[n], kp = K[rest[n].up]; if (!kb && !kp) continue; let v = tracks[n]; const lone = !v; if (lone) v = [...rest[n].l];
    for (let i = 0; i < v.length; i += 4) { let q = [v[i], v[i + 1], v[i + 2], v[i + 3]]; if (kp) q = mul(inv(kp), q); if (kb) q = mul(q, kb); const f = i && q[0] * v[i - 4] + q[1] * v[i - 3] + q[2] * v[i - 2] + q[3] * v[i - 1] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) v[i + j] = q[j] * f }
    if (lone && add) add(n, v) } }
