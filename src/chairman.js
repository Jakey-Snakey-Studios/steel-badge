// The Chairman, as rules only (no graphics, no sound), so the fight can be tuned and tested by itself; another file will draw it. Seventy-six points in all, in three parts.
//   glass: he stands behind armored glass. One marked spot at a time takes the hits; break all three and the wall falls (24 points)
//          he fires through a slot beside it: the ring closes on the slot, enough hits shut it. Two guards at the start, two more at the second spot
//   ship:  his gunship lifts over the pad and covers him. Its two engines take the damage, one open at a time (30 points); its chin gun shoots, and can be stopped the same way
//   pad:   he is alone with the case open in his hand (22 points). Each pulse of light throws a ring of force unless the case is hit enough while it gathers
// It never starts an attack off screen, and never two at once.
export const PART4 = [['glass', 24], ['ship', 30], ['pad', 22]], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const SPOTS = 3, SAFE = { glass: 'slot', ship: 'gun', pad: 'case' };
export function newChair(easy, on = () => {}) { const k = easy ? 0.66 : 1; return { easy, on, k, max: 76 * k, hp: 76 * k, part: 0, left: 24 * k, st: 'enter', t: 0, ring: 0, need: 0, aim: null, wait: 2.4, spot: 0, eng: 0, n: 0 } }
const go = (B, st) => { B.st = st; B.t = 0; B.ring = 0; B.aim = null }, name = B => PART4[B.part][0];
/* what may be hurt right now: 'spot0'..'spot2', 'eng0'/'eng1' or 'case' */
export const open4 = B => B.st === 'enter' || B.st === 'turn' || B.st === 'down' ? null : name(B) === 'glass' ? 'spot' + B.spot : name(B) === 'ship' ? 'eng' + B.eng : 'case';
/* a shot met `part`; dmg already scaled by the round, stall seconds from a Stun Arc. Returns what it did */
export function hitChair(B, part, dmg = 1, stall = 0) { if (B.st === 'enter' || B.st === 'turn' || B.st === 'down') return 'none'; if (stall && B.st === 'attack') B.t -= Math.min(stall, 0.5);
  let did = 'none'; if (B.st === 'attack' && part === B.aim) { did = 'stop'; if (--B.need <= 0) { B.wait = 3.4; go(B, 'fight'); B.on('stopped', name(B)) } }
  if (part !== open4(B)) return did;
  const d = Math.min(B.left, dmg * (name(B) === 'glass' ? 1.2 : name(B) === 'ship' ? 1.5 : 1)); B.left -= d; B.hp = Math.max(0, B.hp - d); const all = PART4[B.part][1] * B.k;
  if (name(B) === 'glass') { const s = Math.min(SPOTS - 1, Math.floor((1 - B.left / all) * SPOTS + 1e-6)); if (s > B.spot && B.left > 0) { B.spot = s; B.on('crack', s); if (s === 1) B.on('guards', 2) } }
  if (name(B) === 'ship' && !B.eng && B.left <= all / 2 && B.left > 0) { B.eng = 1; B.on('smoke', 0) }
  if (B.left <= 1e-6) { if (B.part === 2) { B.hp = 0; go(B, 'down'); B.on('down') } else { B.on(name(B) === 'glass' ? 'shatter' : 'shipdown'); B.part++; B.left = PART4[B.part][1] * B.k; B.wait = 2.2; go(B, 'turn') } }
  return 'hurt' }
export function stepChair(B, dt, seen = true) { B.t += dt; const E = B.easy, p = name(B);
  if (B.st === 'enter') { if (B.t > 2.2 && !B.hold) { go(B, 'fight'); B.on('guards', 2) } }
  else if (B.st === 'turn') { if (B.t > 3.0) { go(B, 'fight'); B.on('part', B.part) } }   /* the walk between parts: nobody shoots */
  else if (B.st === 'fight') { if (seen) B.wait -= dt; if (B.wait <= 0 && seen) { go(B, 'attack'); B.n++; B.aim = SAFE[p]; B.need = E ? 2 : 3; B.on('attack', p) } }
  else if (B.st === 'attack') { const W = (E ? 3.5 : 3.3) - B.part * 0.1; B.ring = clamp(B.t / W, 0, 1); if (B.t >= W) { B.wait = 3.8 - B.part * 0.2; go(B, 'fight'); B.on('hit', p) } }
  else if (B.st === 'down' && !B.done && B.t > 2.4) { B.done = true; B.on('crash') }
  return B }
