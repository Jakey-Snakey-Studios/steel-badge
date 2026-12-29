// The Overseer, as rules only (no graphics, no sound), so the fight can be tuned and tested by itself. overseer.js draws it.
//   shield: a wall of one color holds every shot off him. The lamp of the same color, somewhere in the core, feeds it: break the lamp and it drops
//   open:   he reels for seven seconds with his head bare. Take a third of his health there and that shield is gone for good; too slow, and it comes back weaker
//   orb:    a light gathers over one hand while a ring closes on it; enough hits put it out. It only starts on screen
//   crew:   two greys come in with each new shield
export const SHIELDS = ['green', 'violet', 'white'], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function newBoss(easy, on = () => {}) { const max = easy ? 60 : 84; return { easy, on, hp: max, max, st: 'enter', t: 0, sh: 0, lamp: easy ? 4 : 6, ring: 0, need: 0, aim: null, wait: 2.6, n: 0 } }
const go = (B, st) => { B.st = st; B.t = 0; B.ring = 0; B.aim = null };
/* the floor of the third he is on: a bare head never costs him more than that in one go */
const floorHp = B => B.max * (2 - B.sh) / 3;
/* what a shot met: 'lamp0'..'lamp2', 'orb', 'head' or 'body'. Returns what it did */
export function hitBoss(B, part, dmg = 1, stall = 0) { if (B.st === 'down' || B.st === 'enter') return 'none';
  if (stall && B.st === 'orb') B.t -= Math.min(stall, 0.5);
  if (part === 'orb') { if (B.st !== 'orb') return 'none'; if (--B.need <= 0) { B.wait = 2.8; go(B, 'shield'); B.on('broke') } return 'orb' }
  if (part.startsWith('lamp')) { if (+part[4] !== B.sh || B.st === 'open') return 'none'; B.lamp -= dmg; if (B.lamp <= 0) { go(B, 'open'); B.on('bare', B.sh) } return 'lamp' }
  if (B.st !== 'open') return 'shield';
  B.hp = Math.max(floorHp(B), B.hp - dmg * (part === 'head' ? 2 : 1));
  if (B.hp <= floorHp(B) + 1e-6) { if (B.sh === 2) { B.hp = 0; go(B, 'down'); B.on('down') } else { B.sh++; B.lamp = B.easy ? 4 : 6; B.wait = 2.8; go(B, 'shield'); B.on('next', B.sh) } }
  return part }
export function stepBoss(B, dt, seen = true) { B.t += dt; const E = B.easy;
  if (B.st === 'enter') { if (B.t > 2.6 && !B.hold) { go(B, 'shield'); B.on('next', 0) } }
  else if (B.st === 'shield') { if (seen) B.wait -= dt; if (B.wait <= 0 && seen) { go(B, 'orb'); B.aim = 'orb'; B.need = E ? 2 : 3; B.side = B.n++ % 2 ? 1 : -1; B.on('orb', B.side) } }
  else if (B.st === 'orb') { const W = (E ? 3.3 : 3.0) - B.sh * 0.15; B.ring = clamp(B.t / W, 0, 1); if (B.t >= W) { B.wait = 3.4; go(B, 'shield'); B.on('hit') } }
  else if (B.st === 'open') { if (B.t > (E ? 8 : 7)) { B.lamp = E ? 2 : 3; B.wait = 1.6; go(B, 'shield'); B.on('again', B.sh) } }
  else if (B.st === 'down' && !B.done && B.t > 2.4) { B.done = true; B.on('crash') }
  return B }
