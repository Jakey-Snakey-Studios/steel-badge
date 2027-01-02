// Episode 3's boss: the armoured truck, as rules only (no graphics, no sound), so it can be tuned and tested before its model arrives.
// The game steps it, moves the model to x/z/yaw, draws the ring on the part named in `aim`, and answers the events handed to `on(name, data)`.
//   ports:  two firing ports take turns; the ring closes on the open one; two hits shut it, three once it is damaged
//   ram:    it backs off, the radiator glows, and it charges; enough hits on the radiator stop it short
//   crew:   at half health four men leave by the back doors, then the roof gun comes up and takes its turn as well
//   between attacks the engine is open and takes double damage. It only starts an attack on screen.
export const PARTS3 = {   /* metres from the truck's centre on the ground, nose +z: [x, y, z, radius]. Measured on the real model (0.16.0). */
  portF: [-1.18, 2.2, 0.95, 0.42], portB: [-1.18, 2.15, -1.3, 0.42], radiator: [0, 1.3, 3.05, 0.6], engine: [-1.0, 1.2, 2.3, 0.6], roof: [0, 3.0, -0.3, 0.5], side: [-1.15, 1.5, -0.4, 1.3], cab: [0, 1.9, 1.9, 0.9] };
const SPOT = { x: 0, z: -103 }, BACK = { x: 0, z: -110 }, RAMZ = -95.0, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => k * k * (3 - 2 * k);
/* how he arrives: along the lane behind the right-hand dock, nose first, then a hard left that brings him round side on. 0.21.0: driven, not eased: full speed down the lane, then the brakes,
   the nose following the curve and the tail stepping out only over the last stretch (it used to turn on the spot while it floated to its mark). len and yaw are walked by distance */
const WAY = [[30, -111.4], [14, -111.4], [-6, -110], [0, -103]], VIN = 17, BRK = 9, TAB = []; { let L = 0, x0 = 0, z0 = 0, y0 = -Math.PI / 2; for (let i = 0; i <= 120; i++) { const k = i / 120, q = 1 - k, b = j => q * q * q * WAY[0][j] + 3 * q * q * k * WAY[1][j] + 3 * q * k * k * WAY[2][j] + k * k * k * WAY[3][j], x = b(0), z = b(1); if (i) { L += Math.hypot(x - x0, z - z0); let y = Math.atan2(x - x0, z - z0); while (y < y0 - 0.5) y += 2 * Math.PI; while (y > y0 + Math.PI) y -= 2 * Math.PI; y0 = y } x0 = x; z0 = z; TAB.push([L, x, z, y0]) } }
const WAYL = TAB[120][0], TBRK = (WAYL - VIN * VIN / (2 * BRK)) / VIN; export const COME = TBRK + VIN / BRK;
export function arrive(t) { const u = clamp(t, 0, COME), s = u < TBRK ? VIN * u : WAYL - 0.5 * BRK * (COME - u) ** 2; let i = 1; while (i < 120 && TAB[i][0] < s) i++; const a = TAB[i - 1], b = TAB[i], k = clamp((s - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1), m = j => a[j] + (b[j] - a[j]) * k, slide = ease(clamp((s / WAYL - 0.58) / 0.42, 0, 1));
  return { x: m(1), z: m(2), yaw: m(3) + (Math.PI / 2 - TAB[120][3]) * slide, done: t >= COME } }
export function newTruck(easy, on = () => {}) { return { easy, on, hp: easy ? 66 : 100, max: easy ? 66 : 100, st: 'enter', t: 0, n: 0, rage: false, ring: 0, aim: null, need: 0, x: WAY[0][0], z: WAY[0][1], yaw: -Math.PI / 2, crew: 0, fx: 0, fz: 0 } }
const go = (T, st) => { T.st = st; T.t = 0; T.ring = 0; T.aim = null; T.fx = T.x; T.fz = T.z; T.fy = T.yaw; T.shot = false };
/* side on: nose to the cop's right, so both ports face him; nose on for the ram */
const SIDE = Math.PI / 2, NOSE = 0;
const move = (T, to, yaw, s) => { const k = ease(clamp(T.t / s, 0, 1)); T.x = T.fx + (to.x - T.fx) * k; T.z = T.fz + (to.z - T.fz) * k; T.yaw = T.fy + (yaw - T.fy) * k; return T.t >= s };
export const damage = (T, part) => part === 'engine' ? 2 : 1;
/* a hit on a part: dmg already scaled by the round; stall seconds from a Stun Arc */
export function hitTruck(T, part, dmg = 1, stall = 0) { if (T.st === 'down' || T.st === 'enter') return false;
  if (stall && T.st !== 'crew') { T.t -= Math.min(stall, T.st === 'ram' ? 0.8 : 0.5) }
  if (part === T.aim && (T.st === 'port' || T.st === 'roof' || T.st === 'warn' || T.st === 'ram') && --T.need <= 0) { const was = T.st; go(T, 'reel'); T.on(was === 'warn' || was === 'ram' ? 'stopped' : was === 'roof' ? 'jammed' : 'shut', part) }
  T.hp -= dmg * damage(T, part);
  if (T.hp <= 0) { T.hp = 0; go(T, 'down'); T.on('down') } else if (!T.rage && T.hp <= T.max / 2) { T.rage = true; go(T, 'crew'); T.crew = 0; T.on('rage') }
  return true }
export function stepTruck(T, dt, seen = true, menUp = 0) { T.t += dt; const E = T.easy, q = T.rage ? 0.85 : 1;
  if (T.st === 'enter') { const w = arrive(T.t); T.x = w.x; T.z = w.z; T.yaw = w.yaw; if (w.done && !T.hold) go(T, 'idle') }
  else if (T.st === 'idle') { move(T, SPOT, SIDE, 0.9); if (T.t > (T.rage ? 1.6 : 2.0) && seen) { const n = T.n++, k = T.rage ? ['roof', 'port', 'warn', 'port'] : ['port', 'port', 'warn']; go(T, k[n % k.length]); T.need = E ? 2 : T.st === 'roof' || T.rage ? 3 : 2; T.aim = T.st === 'port' ? (n % 2 ? 'portB' : 'portF') : T.st === 'roof' ? 'roof' : 'radiator'; if (T.st === 'warn') T.need = 3; T.on(T.st, T.aim) } }
  else if (T.st === 'port' || T.st === 'roof') { const W = (E ? 2.8 : 2.6) * q; T.ring = clamp(T.t / W, 0, 1); if (T.t >= W) { const a = T.aim; go(T, 'burst'); T.on('burst', a) } }
  else if (T.st === 'burst') { if (!T.shot && T.t > 0.18) { T.shot = true; T.on('hit', 'burst') } if (T.t > 0.8) go(T, 'idle') }
  /* 2.8 s from the first glow to the bumper: 1.7 s backing off, 1.1 s of charge. The same hits stop it in either */
  else if (T.st === 'warn') { const W = E ? 2.1 : 1.7; T.ring = clamp(T.t / (W + 1.1), 0, 1); if (move(T, BACK, NOSE, W)) { const n = T.need; go(T, 'ram'); T.need = n; T.aim = 'radiator'; T.ring = W / (W + 1.1); T.on('charge') } }
  else if (T.st === 'ram') { const k = clamp(T.t / 1.1, 0, 1), W = E ? 2.1 : 1.7; T.ring = clamp((W + T.t) / (W + 1.1), 0, 1); T.z = T.fz + (RAMZ - T.fz) * k * k; if (T.t >= 1.1) { go(T, 'reel'); T.on('hit', 'ram') } }
  else if (T.st === 'reel') { if (T.t > 1.4) go(T, 'idle') }
  else if (T.st === 'crew') { move(T, SPOT, SIDE, 1); for (; T.crew < 4 && T.t > 1.1 + T.crew * 0.7; T.crew++) T.on('crew', T.crew); if (T.crew === 4 && T.t > 4 && (menUp === 0 || T.t > 12)) { T.n = 0; T.on('roofup'); go(T, 'idle') } }
  else if (T.st === 'down' && !T.done) { move(T, { x: 3.4, z: SPOT.z - 3 }, SIDE + 0.7, 1.6); if (T.t >= 1.6) { T.done = true; T.on('crash') } }
  return T }
