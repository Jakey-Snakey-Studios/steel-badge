// 0.21.0: a round hits the man you see. The hit areas used to be balls hung on the skeleton, blown up 1.3 times, so the arms holding the gun caught shots meant for the head and chest,
// and a miss was bent onto the middle of a bone. Now the ray is tested against his own skinned triangles, in the pose he is drawn in, and the zone is the bone that triangle hangs on.
import { THREE, CLOCK } from './core.js';
const V3 = THREE.Vector3, _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), _v = new V3(), _g = new V3(), _h = new V3(), _q = new THREE.Quaternion();
/* the zones by number: the head, the three parts of the trunk, then arms, legs and hands */
const ZN = ['head', 'chest', 'gut', 'hips', 'armR', 'armL', 'uarmR', 'uarmL', 'legL', 'legR', 'thighL', 'thighR', 'fist', 'armL'];
const BONE = [[/^(Neck|Head)/, 0], [/^(Spine2|LeftShoulder|RightShoulder)$/, 1], [/^Spine1?$/, 2], [/^Hips$/, 3], [/^(RightHand|Gun)/, 12], [/^LeftHand/, 13], [/^RightForeArm/, 4], [/^LeftForeArm/, 5], [/^RightArm/, 6], [/^LeftArm/, 7], [/^LeftUpLeg/, 10], [/^RightUpLeg/, 11], [/^Left(Leg|Foot|Toe)/, 8], [/^Right(Leg|Foot|Toe)/, 9]];
const zoneOf = b => { for (; b; b = b.parent) { const f = b.isBone && BONE.find(([re]) => re.test(b.name)); if (f) return f[1] } return 3 };
/* what never changes about a mesh, read once for all the men who share it: resting points, bones and weights, triangles, and each point's zone */
const SHAPE = new WeakMap();
function shapeOf(m) { const g = m.geometry; let s = SHAPE.get(g); if (s) return s; const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, bz = m.skeleton.bones.map(zoneOf);
  s = { n, p: new Float32Array(n * 3), i: new Uint16Array(n * 4), w: new Float32Array(n * 4), z: new Uint8Array(n), t: null }; const get = ['getX', 'getY', 'getZ', 'getW'];
  for (let k = 0; k < n; k++) { let b = -1, sum = 0; for (let j = 0; j < 3; j++) s.p[k * 3 + j] = P[get[j]](k); for (let j = 0; j < 4; j++) { const w = W[get[j]](k), i = I[get[j]](k); s.i[k * 4 + j] = i; s.w[k * 4 + j] = w; sum += w; if (w > b) { b = w; s.z[k] = bz[i] } } if (sum > 0) for (let j = 0; j < 4; j++) s.w[k * 4 + j] /= sum }
  const ix = g.index; s.t = ix ? Uint32Array.from({ length: ix.count }, (_, k) => ix.getX(k)) : Uint32Array.from({ length: n }, (_, k) => k); SHAPE.set(g, s); return s }
/* his points in the world, worked out once for each drawn frame he is shot at in */
function pose(e) { const c = e.c, R = c.root; if (!c.sk) { c.sk = []; c.m.traverse(o => { if (o.isSkinnedMesh) c.sk.push({ m: o, s: shapeOf(o), w: null }) }) }
  if (c.skT === CLOCK.t && c.skE === e.t && c.skX === R.position.x && c.skZ === R.position.z && c.skY === R.position.y) return c.sk; c.skT = CLOCK.t; c.skE = e.t; c.skX = R.position.x; c.skY = R.position.y; c.skZ = R.position.z; R.updateMatrixWorld(true);
  for (const k of c.sk) { const { m, s } = k, B = m.skeleton.bones, V = m.skeleton.boneInverses, M = k.M || (k.M = new Float32Array(B.length * 12)), out = k.w || (k.w = new Float32Array(s.n * 3)); _n.multiplyMatrices(m.matrixWorld, m.bindMatrixInverse);
    for (let b = 0; b < B.length; b++) { const a = _m.multiplyMatrices(_n, B[b].matrixWorld).multiply(V[b]).multiply(m.bindMatrix).elements, q = b * 12; M[q] = a[0]; M[q + 1] = a[4]; M[q + 2] = a[8]; M[q + 3] = a[12]; M[q + 4] = a[1]; M[q + 5] = a[5]; M[q + 6] = a[9]; M[q + 7] = a[13]; M[q + 8] = a[2]; M[q + 9] = a[6]; M[q + 10] = a[10]; M[q + 11] = a[14] }
    for (let i = 0; i < s.n; i++) { const x = s.p[i * 3], y = s.p[i * 3 + 1], z = s.p[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let j = i * 4; j < i * 4 + 4; j++) { const w = s.w[j]; if (!w) continue; const q = s.i[j] * 12; X += w * (M[q] * x + M[q + 1] * y + M[q + 2] * z + M[q + 3]); Y += w * (M[q + 4] * x + M[q + 5] * y + M[q + 6] * z + M[q + 7]); Z += w * (M[q + 8] * x + M[q + 9] * y + M[q + 10] * z + M[q + 11]) } out[i * 3] = X; out[i * 3 + 1] = Y; out[i * 3 + 2] = Z } }
  return c.sk }
/* could the ray come near him at all? pad: extra metres for each metre of distance */
function close(e, o, d, maxT, pad) { const b = e.c.hips || e.c.root; b.getWorldPosition(_v).sub(o); const t = _v.dot(d), r = 1.35 * ((e.D.h || 1.8) / 1.8) + pad * Math.max(0, t); return t > -r && t < maxT + r && _v.lengthSq() - t * t < r * r }
/* how close the ray passes to the gun in his hand, as a line from the grip to the muzzle */
function gunT(e, o, d) { const g = e.c.bn.Gun; if (!g || !e.gun || !e.gun.visible) return 0; const s = (e.D.h || 1.8) / 1.8; g.getWorldPosition(_g); _h.set(0, 1, 0).applyQuaternion(g.getWorldQuaternion(_q)); if (e.bomb) _h.set(0, 1, 0); const L = (e.bomb ? 0.24 : 0.2) * s, r = (e.bomb ? 0.1 : 0.05) * s;
  _v.subVectors(_g, o); const b = _h.dot(d), c = _h.dot(_v), f = d.dot(_v), q = 1 - b * b, u = Math.max(0, Math.min(L, q > 1e-5 ? (b * f - c) / q : 0)); _v.addScaledVector(_h, u); const t = _v.dot(d); return t > 0.3 && _v.lengthSq() - t * t < r * r ? t : 0 }
const best = new Float32Array(14);
/* the first thing of his that the ray meets: { zone, t } or null. A hand or arm held in front of him does not save the head or trunk right behind it; only a shot at the gun itself takes the gun */
export function rayBody(e, o, d, maxT) { if (!close(e, o, d, maxT, 0)) return null; best.fill(1e9); const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z;
  for (const { s, w } of pose(e)) { const T = s.t; for (let k = 0; k < T.length; k += 3) { const a = T[k] * 3, b = T[k + 1] * 3, c = T[k + 2] * 3, ax = w[a], ay = w[a + 1], az = w[a + 2], e1x = w[b] - ax, e1y = w[b + 1] - ay, e1z = w[b + 2] - az, e2x = w[c] - ax, e2y = w[c + 1] - ay, e2z = w[c + 2] - az;
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue; const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t < 0.3 || t > maxT) continue; const z = s.z[T[k]]; if (t < best[z]) best[z] = t } }
  const g = e.alive ? gunT(e, o, d) : 0; let z = -1; for (let i = 0; i < 14; i++) if (best[i] < 1e8 && (z < 0 || best[i] < best[z])) z = i; if (z < 0) return g && g < maxT ? { zone: 'fist', t: g } : null;
  let b = -1; for (let i = 0; i < 4; i++) if (best[i] < 1e8 && (b < 0 || best[i] < best[b])) b = i; const reach = 0.85 * ((e.D.h || 1.8) / 1.8);
  if (g && g < maxT && b !== 0 && g < best[z] + 0.12) return { zone: 'fist', t: g }; if (b >= 0 && z > 3 && (z < 8 || z > 11) && best[b] - best[z] < reach) z = b;
  return { zone: ZN[z] === 'fist' && !(e.gun && e.gun.visible) ? 'armR' : ZN[z], t: best[z] } }
/* a shot that just misses: the nearest points of his outline within m (metres for each metre of distance): the head and trunk's first, then an arm's or a leg's. The caller takes the first it can see */
export function nearBody(e, o, d, maxT, m) { if (!close(e, o, d, maxT, m)) return []; const lim = m * m; let r1 = lim, r2 = lim; const A = [0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0];
  for (const { s, w } of pose(e)) for (let i = 0; i < s.n; i++) { const x = w[i * 3] - o.x, y = w[i * 3 + 1] - o.y, z = w[i * 3 + 2] - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0.3 || t > maxT) continue; const q = (x * x + y * y + z * z) / (t * t) - 1, c = s.z[i]; if (c < 4) { if (q < r1) { r1 = q; A[0] = c; A[1] = t; A[2] = x; A[3] = y; A[4] = z } } else if (q < r2) { r2 = q; B[0] = c; B[1] = t; B[2] = x; B[3] = y; B[4] = z } }
  const out = (a, r) => ({ zone: ZN[a[0]] === 'fist' ? 'armR' : ZN[a[0]], t: a[1], r, p: new V3(o.x + a[2], o.y + a[3], o.z + a[4]) }), L = []; if (r1 < lim) L.push(out(A, r1)); if (r2 < lim) L.push(out(B, r2)); return L }
