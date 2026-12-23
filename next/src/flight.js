// How the gunship flies.  A helicopter has no sideways engine: it goes where its rotor leans.  So the pilot here only asks for a lean, the
// airframe takes a moment to get there, and the lean is what moves it: lean over, slide, lean back the other way to stop, settle level.
// The body hangs under the rotor, so it swings about a point just below the mast (PIVOT), never about its skids.
// No three.js in here, so tools/qa/flight.mjs can check the motion as numbers.
export const PIVOT = 2.3;
const G = 9.8, DRAG = 0.22, cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const newFlight = () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ay: 0, yaw: 0, wy: 0, pit: 0, wp: 0, rol: 0, wr: 0, t: 0 });
/* a second order follow with no overshoot to speak of: k is how quick, in radians a second */
function follow(f, v, w, want, k, max, dt) { const a = cl((want - f[v]) * k * k - f[w] * 2 * 0.9 * k, -max, max); f[w] += a * dt; f[v] += f[w] * dt }
/* the speed to be doing this far out so the stop is gentle */
const speed = (d, top, brake, k = 0.62) => Math.sign(d) * Math.min(top, Math.abs(d) * k, Math.sqrt(2 * brake * Math.abs(d)));
/* goal {x, y, z}, face = heading to hold, o = { top speed, lean limit, k: how eagerly it closes, climb rate } */
export function fly(f, goal, face, o, dt) { while (dt > 1e-6) { const h = Math.min(dt, 1 / 60); dt -= h; step(f, goal, face, o, h) } }
function step(f, goal, face, o, dt) { f.t += dt; const top = o.top || 4, lim = o.lean || 0.26, brake = Math.tan(lim) * G * 0.4;
  /* the hands on the stick: what push is wanted, in the world, then turned into the machine's own forward and side */
  let ax = (speed(goal.x - f.x, top, brake, o.k) - f.vx) * 1.5 + f.vx * DRAG, az = (speed(goal.z - f.z, top, brake, o.k) - f.vz) * 1.5 + f.vz * DRAG;
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), fw = ax * s + az * c, sd = ax * c - az * s;
  follow(f, 'pit', 'wp', cl(Math.atan(fw / G), -lim, lim), 5.2, 3.4, dt); follow(f, 'rol', 'wr', cl(-Math.atan(sd / G), -lim, lim), 5.4, 3.6, dt);
  /* the lean is the push */
  const pf = Math.tan(cl(f.pit, -0.6, 0.6)) * G, ps = -Math.tan(cl(f.rol, -0.6, 0.6)) * G; f.vx += (pf * s + ps * c - f.vx * DRAG) * dt; f.vz += (pf * c - ps * s - f.vz * DRAG) * dt;
  /* height is the collective: slow to bite, never a bounce */
  const wy = cl((speed(goal.y - f.y, o.climb || 2.4, 2.2) - f.vy) * 2.4, -3.2, 5); f.ay += (wy - f.ay) * Math.min(1, dt * 5); f.vy += f.ay * dt;
  /* the tail turns it, at a steady rate */
  let e = face - f.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); f.wy += (cl(e * 1.6, -0.7, 0.7) - f.wy) * Math.min(1, dt * 3.5); f.yaw += f.wy * dt;
  f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt }
/* a hit it has to fly through: a shove, a dropped shoulder and a swing of the nose, once; the pilot does the rest */
export function knock(f, side, k) { f.wr += side * 0.75 * k; f.wp -= 0.28 * k; f.wy += side * 0.35 * k; f.vx -= side * 0.8 * k; f.vy -= 0.7 * k }
/* the way in: up the face of the tower off to one side, then over the edge and a nose-up flare to stop above the pad */
export function enterPath(t) { const u = cl((t - 0.5) / 1.7, 0, 1), k = u * u * (3 - 2 * u); return { x: 13 * (1 - cl(t / 3.4, 0, 1)) ** 1.5, y: t < 3 ? 6 : 4.2, z: -131 + 26 * k } }
export const ENTER = { top: 12, lean: 0.42, climb: 9, k: 0.85 };
