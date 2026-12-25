// Short camera shots that join the episodes: one as he arrives, one as he leaves (docs/story-and-stages.md). A trigger cuts either of them short.
// A shot is a list of keys { t, p: [x, y, z], l: [x, y, z], f }: at second t the camera is at p, looking at l, with view angle f.
// x is counted from the episode's own centre line, like its route. An arrival ends in the player's own eyes; a closing shot holds its last key.
import { THREE, clamp } from './core.js';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, LAND = 1.1;
export const SCN = { on: false, kind: '', t: 0, T: 0, k: null, ox: 0, end: null, look: new THREE.Vector3(), at: { p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 50 }, cut: null };
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _q = new THREE.Quaternion(), _live = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
/* a smooth path through uneven key times: each key's speed is the slope between its neighbours, the first and last use their own side */
export function along(K, t, get) { const n = K.length; if (n === 1 || t <= K[0].t) return get(K[0]); if (t >= K[n - 1].t) return get(K[n - 1]);
  let i = 0; while (t >= K[i + 1].t) i++; const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h, v = j => { const q = K[Math.max(0, j - 1)], r = K[Math.min(n - 1, j + 1)]; return (get(r) - get(q)) / (r.t - q.t) }, m0 = v(i) * h, m1 = v(i + 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * get(b) + (u3 - u2) * m1 }
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) };
export function startScene(kind, d, ox = 0, end = null) { if (!d || !d.keys || !d.keys.length) return false; const K = d.keys;
  Object.assign(SCN, { cut: null, on: true, kind, t: 0, min: kind !== 'close' ? 0.5 : d.roll ? d.roll + 2 : 1.6, k: RM ? [K[kind === 'open' ? 0 : kind === 'boss' ? Math.floor(K.length * 0.67) : K.length - 1]] : K, T: d.T || K[K.length - 1].t, ox, end }); SCN.weak = d.weak || 0; if (RM && kind !== 'close') SCN.T = Math.min(SCN.T, 1.8); document.body.classList.add('scene'); return true }
/* run: carry on with what comes after it. Off for a level change, where nothing should */
export function endScene(run = true) { if (!SCN.on) return; const f = SCN.end; SCN.on = false; SCN.end = null; document.body.classList.remove('scene'); if (run && f) f() }
/* a boss's entrance ('boss') leaves the player's eyes like a closing shot and lands like an arrival. He may not start his fight until it is over; late in it his weak spot lights up */
export const entering = () => SCN.on && SCN.kind === 'boss', weakShown = () => entering() && SCN.t > SCN.weak && !SCN.cut;
/* a man still firing at the boss must not cut the closing shot; the credits can be cut once they are rolling */
export function skipScene() { if (!SCN.on || SCN.t <= SCN.min || SCN.cut) return; if (SCN.kind !== 'close' && !RM) SCN.cut = { t: SCN.t, p: null }; else endScene() }   /* an arrival cut short glides into his eyes instead of jumping there */
/* after the player's own view is set (cam holds it): put the camera where the shot wants it. True while the shot has it */
export function stepScene(rdt, cam, fov) { if (!SCN.on) return false; SCN.t += rdt; const t = SCN.t; if (t >= SCN.T) { if (SCN.kind !== 'close') { setFov(cam, fov); endScene(); return false } endScene(); }
  const K = SCN.k; if (!K) return false; _live.p.copy(cam.position); _live.q.copy(cam.quaternion);
  if (SCN.cut) { const c = SCN.cut; if (!c.p) { c.p = SCN.at.p.clone(); c.q = SCN.at.q.clone(); c.f = SCN.at.f } const w = ease((t - c.t) / 0.35); if (w >= 1) { setFov(cam, fov); endScene(); return false } cam.position.lerpVectors(c.p, _live.p, w); cam.quaternion.copy(c.q).slerp(_live.q, w); setFov(cam, c.f + (fov - c.f) * w); cam.updateMatrixWorld(); return true }
  _p.set(along(K, t, k => k.p[0]) + SCN.ox, along(K, t, k => k.p[1]), along(K, t, k => k.p[2])); _l.set(along(K, t, k => k.l[0]) + SCN.ox, along(K, t, k => k.l[1]), along(K, t, k => k.l[2])); SCN.look.copy(_l);
  cam.position.copy(_p); cam.up.set(0, 1, 0); cam.lookAt(_l); let f = along(K, t, k => k.f || fov);
  if (SCN.kind !== 'close' && !RM) { const w = ease((t - (SCN.T - LAND)) / LAND); if (w > 0) { _q.copy(cam.quaternion).slerp(_live.q, w); cam.quaternion.copy(_q); cam.position.lerp(_live.p, w); f += (fov - f) * w } }
  /* a closing shot eases out of the player's own view instead of cutting away from it */
  if (SCN.kind !== 'open' && !RM && t < LAND) { const w = 1 - ease(t / LAND); cam.quaternion.slerp(_live.q, w); cam.position.lerp(_live.p, w); f += (fov - f) * w }
  setFov(cam, f); cam.updateMatrixWorld(); SCN.at.p.copy(cam.position); SCN.at.q.copy(cam.quaternion); SCN.at.f = f; return true }
function setFov(cam, f) { if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix() } }
