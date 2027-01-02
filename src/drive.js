// 0.21.0: vehicles that drive instead of sliding. The wheels are cut out of the model so they turn and steer, the body sits on springs above them
// (nose down under the brakes, leaning out of a bend, rocking back as it stops), and the path is driven nose first along its own curve.
import { THREE } from './core.js';
const V3 = THREE.Vector3, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* o: the vehicle's group, nose +z. re: the name of the one mesh that holds all the wheels. Everything else moves into a body group that can lean */
export function rigWheels(o, re) { o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(); let src = null; o.traverse(m => { if (m.isMesh && !src && re.test(m.name)) src = m });
  const body = new THREE.Group(), D = { body, wheels: [], p: 0, pv: 0, r: 0, rv: 0, y: 0, yv: 0, spin: 0 }; for (const c of o.children.slice()) body.add(c); o.add(body); if (!src) return D;
  const g = src.geometry, P = g.attributes.position, ix = g.index, M = new THREE.Matrix4().multiplyMatrices(inv, src.matrixWorld), pts = [], v = new V3(); for (let i = 0; i < P.count; i++) pts.push(v.fromBufferAttribute(P, i).applyMatrix4(M).clone());
  let z0 = 1e9, z1 = -1e9; for (const p of pts) { z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z) } const zm = (z0 + z1) / 2, sets = [[], [], [], []], n = ix ? ix.count : P.count;
  for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, q = pts[a], k = (q.x > 0 ? 1 : 0) + (q.z > zm ? 2 : 0); sets[k].push(a, ix ? ix.getX(i + 1) : i + 1, ix ? ix.getX(i + 2) : i + 2) }
  sets.forEach((L, k) => { if (!L.length) return; const b = new THREE.Box3(); for (const i of L) b.expandByPoint(pts[i]); const c = b.getCenter(new V3()), w = new THREE.Group(), ng = new THREE.BufferGeometry(); for (const a in g.attributes) ng.setAttribute(a, g.attributes[a]); ng.setIndex(L);
    const m = new THREE.Mesh(ng, src.material); m.name = src.name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.makeTranslation(-c.x, -c.y, -c.z).multiply(M); w.position.copy(c); w.rotation.order = 'YXZ'; w.add(m); o.add(w); D.wheels.push({ o: w, r: (b.max.y - b.min.y) / 2, front: k > 1 }) });
  src.removeFromParent(); return D }
/* the body on its springs. ahead: acceleration along the nose, side: sideways (+ = turning left), m/s2 */
export function sway(D, ahead, side, dt) { const P = clamp(-ahead * 0.0042, -0.05, 0.062), Q = clamp(side * 0.0046, -0.075, 0.075), Y = ahead < -2 ? -0.035 : 0;
  for (let t = dt; t > 1e-5; t -= 0.008) { const h = Math.min(t, 0.008); D.pv += ((P - D.p) * 95 - D.pv * 4.6) * h; D.p += D.pv * h; D.rv += ((Q - D.r) * 80 - D.rv * 4.4) * h; D.r += D.rv * h; D.yv += ((Y - D.y) * 120 - D.yv * 6) * h; D.y += D.yv * h }
  D.body.rotation.set(D.p, 0, D.r); D.body.position.y = D.y }
/* ds: metres rolled (nose first is +), steer: front wheel angle, k: world size of one unit of the model */
export function roll(D, ds, steer, k = 1, lim = 0.55) { for (const w of D.wheels) { w.o.rotation.x += ds / (w.r * k); if (w.front) w.o.rotation.y += (clamp(steer, -lim, lim) - w.o.rotation.y) * 0.3 } }
export function still(D) { D.p = D.pv = D.r = D.rv = D.y = D.yv = 0; D.body.rotation.set(0, 0, 0); D.body.position.y = 0; for (const w of D.wheels) w.o.rotation.set(0, 0, 0) }
/* a curve from four points, walked by distance: at(s) gives x, z and the way it points */
export function curve(P) { const N = 96, T = [], q = []; let L = 0; for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, b = k => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k], x = b(0), z = b(1); if (i) L += Math.hypot(x - q[0], z - q[1]); q[0] = x; q[1] = z; T.push([L, x, z]) }
  return { L, at(s) { s = clamp(s, 0, L); let i = 1; while (i < N && T[i][0] < s) i++; const a = T[i - 1], b = T[i], k = (s - a[0]) / Math.max(1e-6, b[0] - a[0]), c = T[Math.max(0, i - 2)], d = T[Math.min(N, i + 1)]; return { x: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k, yaw: Math.atan2(d[1] - c[1], d[2] - c[2]) } } } }
