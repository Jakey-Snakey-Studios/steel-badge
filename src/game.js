// Steel Badge: an original on-rails light-gun cop shooter in a mid-90s faceted low-poly arcade style.
// Port Halcyon Task Force vs. the Black Meridian syndicate. The camera rides a set rail and stops for each shootout;
// the cursor (mouse, light gun, touch or pad) is the aim. Crooks step out of cover, a lock-on ring closes before each
// one fires, hits land where they strike (crooks.js). This file is the rail, the cop's pistol and the arcade layer.
// Built on the studio's light-gun engine (core, world, fx, audio, cast); the level is harbor.js, the episode levels.js.
import { OFF, TOUCH, THREE, $, S, R, cam, glowTex, SHOWCASE, opt, rnd, clamp, CLOCK, CAM, LOAD, loadBegin, loadEnd, draw, stepLater, clearLater, later, shake, hitStop, shotCam, timeScale, lowerRes, fullRes, POST } from './core.js';
import { loadSfx, setMusicOn, setMusicVol, setSfxVol, snd, uiSnd, strike as bulletHit, music, musicSpeed, unlock, pauseAudio, ambience, stepAmbience } from './audio.js';
import { initFX, explosion, carBlast, stepFX, beginFX, clearFX, FX, sparks, dust, muzzleLight, burst, armourHit, warmFX, loadShared, SHARE, hitStar } from './fx.js';
import { LEVELS } from './levels.js';
import { openDoor, resetDoors, stepDoors, DOORS, medKit, ammoBox } from './harbor.js';
import { PIC } from './post.js';
import { W, LV, useLevel, lights, rayCover3, stepWorld } from './world.js';
import { play } from './cast.js';
import { SP, KINDS, css as roundCss, roundHooks, fireRound, bang, pickCap, takeCap, countKill, countBoss, dropCap, load as loadRound, stepRounds, resetRounds } from './rounds.js';
import { ST, stageHooks, pickStage, hitStage, handBottle, throwBottle, bottlesUp, stepStage, sendMover, resetStage, dropKit } from './stage.js';
import { buildLine, stepLine, resetLine, showAllLine, trainEvent, sway, roomK, RIDE, openHatch, roomAt } from './line.js';
import { startTruck } from './collector.js';
import { stepVisit, resetVisit, showAllVisit, visitEvent, roomK5, roomAt5 } from './visit.js';
import { startOverseer, warmOverseer } from './overseer.js';
import { stepPoint, resetPoint, showAllPoint, pointEvent, roomAt4 } from './point.js';
import { startChairman, warmChairman, caseShot } from './baron.js';
import { OX, LIFTS, stepTower, resetTower, showAllTower, smashSky } from './tower.js';
import { enterRun, drawTop, setupBoard } from './board.js';
import { H as HELI, heliHooks, heliPart, startHeli, resetHeli, calmHeli, stepHeli, pickHeli, hitHeli, warmRocket } from './heli.js';
import { createCabinet } from './cabinet.js';
import { SCN, startScene, stepScene, skipScene, endScene } from './scenes.js';
import { RX, COP, loadCop, warmCop, startReflex, stepReflex, stepCine, skipCine, resetReflex, reflexOn, charge, slowRound, wake } from './reflex.js';
import { loadCrooks, spawnCrook, stepCrooks, crookRay, hitCrook, crooksLeft, clearCrooks, CR, crookHooks, HIT } from './crooks.js';

export const VERSION = '0.20.4';
export const CHANGES = [
  ['0.20.4 Gun Found', 'An X-Gunner is a mouse and a game controller in one. Its resting stick no longer pulls the crosshair to the middle of the screen: the aim follows the gun.', 'A light gun in stick mode now has a crosshair on the menus too.', 'With several of our games open, the gun\u2019s kick goes to the one you are playing.'],
  ['0.20.3 Menus That Fit', 'The title screen fits every window, also with the big light gun buttons.', 'With a calibrated light gun, the plate that turns gold is now always the one your shot presses.'],
  ['0.20.1 Gun Kick', 'Gun Kick has its own row in Settings: connect an X-Gunner, turn the kick on or off, and try each weapon.', 'High-Ex and Triple Shot kick twice. With two players, only your own gun kicks for your shots.'],
  ['0.20.0 Light Gun Standard', 'One Light Gun Mode for all our shooters: a crosshair from the title on, no mouse pointer, no gun in hand, full screen and a thin border. Turn it on in Settings.', 'Calibration: shoot five marks once, and every shooter on the site uses it.', 'Near misses count: bigger hit areas on heads and bodies.', 'The same impact star on every hit as in Dead Man\u2019s Hand.', 'A laser sight.', 'One pull is one shot, up to ten a second, in step with an X-Gunner in single or rapid fire. An X-Gunner can kick with every shot.'],
  ['0.19.0', 'New crooks: 15 people with faces, cloth and shadows of their own, from the two suits to Brick Halloran and the Chairman.', 'Harbor Run: a real steel deck, a worn warehouse floor and a city across the water.', 'Tower Siege: a furnished lobby and trading floor, and a rooftop with proper plant.', 'Midnight Line: brick house fronts along the track and a real depot at the end.', 'Meridian Point: a building behind the final fight, sea haze and a bow on your boat.', 'The Visitors: a shoreline under the skyline and a dead train in the subway.', 'New title pictures on the main menu and for episodes 2 to 5.'],
  ['0.18.1', 'The Visitors has a new mothership, with a lit glass dome and plated hull.', 'Saucer hulls can be read against the night sky.'],
  ['0.18.0', 'Two new episodes: Meridian Point, a storm-bound island terminal, and The Visitors, when saucers come over the city.', 'The five episodes now join into one campaign, with a camera shot as each begins and ends, and credits.', 'Two players: a second light gun or controller joins at any time.', 'Bosses make an entrance and show you where to shoot.'],
  ['0.17.0', 'Midnight Line, reworked: air units, hatches and ladders on the train roof, and a proper rail yard.', 'Crooks climb out of hatches and over the edge of the roof.', 'On the train you slide and roll along the car, never off its side.', 'Necks and feet are right on every crook.', 'A calmer camera: less tilt in a dive, and a real climb down from the train roof.'],
  ['0.16.0', 'Episode 3, Midnight Line: board the last train at night, fight through the cars or over the roof, and stop an armored truck at the depot.', 'Short radio messages carry the story between fights.', 'A best rank and a loading picture for the new episode.'],
  ['0.15.0', 'New recorded sounds: eight different shots for your gun, separate gunfire for the crooks, bigger explosions, and a different hit for heads, bodies and armor.', 'Your gun turns and moves with the crosshair.', 'Crooks on ropes swing when hit, and fall properly when shot off.'],
  ['0.14.1', 'Small text in a wider typeface that is easier to read from a distance, and a shorter How To Play.'],
  ['0.14.0', 'A loading bar that tracks the real progress, and a Try Again screen when a download fails.', 'Heavy waves and bosses arrive on a striped warning plate with an alarm.', 'Music and Sound Effects each have their own volume in Settings.', 'Bigger recorded explosions, fire and smoke.', 'Sharper picture, with worn surfaces and deeper contact shadows.', 'Smoother: effects no longer stall the picture the first time they appear.'],
  ['0.13.0', 'Pick Your Route: each episode splits once, and a shot chooses the way.', 'Four new stops: The Deck, The Far Pier, Stair Head and Pump House.', 'Two new mid-bosses, and beating one gives a badge back.', 'Hard mode, and a Top 10 with your initials.'],
  ['0.12.0', 'Powered rounds: shoot the ammunition box a crook drops and your gun loads High-Ex, Incendiary, Armor Piercing, Ricochet, Stun Arc or Triple Shot for a few shots.', 'Every stop now ends with a heavy wave, and its first man down always drops a powered round.'],
  ['0.11.1', 'The gunship flies like a real helicopter: it leans to move, flares to stop and hangs under its rotor. A stray billboard over the helipad is gone.', 'The dead melt into the ground instead of blinking out.'],
  ['0.11.0 Room To Move', 'The bank tower rebuilt inside: stone, walnut and black marble, brass that shines, lamps that throw pools of light and floors that mirror the room. The vault has real steel deposit boxes, gold, cash and two great doors',
    'SWAT men crash through the lobby skylight on their ropes, and hold on when you hit them', 'Your officer has a new finish: midnight blue armor, a struck metal badge, and both hands on the pistol in the roll',
    'Reflex: rounds push rings through the air, dust hangs still, your brass floats, and colors split at the edges of the visor', 'The gunship has worn, riveted armor, dark glass and rotors that blur', 'Every round that lands on armor now shows a full hit star'],
  ['0.10.0 Reflex', 'Reflex: clean shooting fills a meter under your badges. When it is full, the next shot that would have hit you becomes a dive: the camera cuts outside to show the officer leap, roll or slide clear, then you are back behind the gun with the world in slow motion and your trigger at full speed',
    'It fires by itself, also when you are outnumbered. Pull the trigger to cut the dive short and get straight to shooting. Takedowns in Reflex pay double',
    'Your officer on screen for the first time: Port Halcyon Police armor, shield and visor',
    'Badges grow back: takedowns rebuild a lost badge (headshots and disarms count double), and the more you have lost, the quicker it goes. A stop cleared without a hit gives one back, and when you are down to two, a downed man drops a field kit: shoot it', 'The gunship\'s rockets now stay on screen all the way in, so every one can be shot down'],
  ['0.9.1', 'New title screen, menus and HUD: a navy slab with the harbor in full view beside it', 'A new heavy italic typeface that looks the same on every computer, phone and iPad', 'Settings, How To Play and Credits each have their own screen', 'Each episode has its own button on the title screen: shoot the one you want', 'Your rank is pinned up as a gold badge at the end', 'Bigger text everywhere, and it grows with your screen', 'Arrow keys and Enter work in every menu'],
  ['0.9.0', 'Episode 2, Tower Siege: storm the Halcyon Trust tower from the plaza to the roof', 'Five shootouts, two lift rides, and a gunship over the helipad: break its gun runs, shoot its rockets down and hit the engines'],
  ['0.8.14', 'Real ricochets: recorded .22 rounds whining off steel, concrete and cars'],
  ['0.8.13', 'Bullets sound like what they hit: steel, concrete and car bodies, from real recordings', 'The cop moves faster between fights and when pushing up', 'The title screen says so when the browser is using the slow graphics chip'],
  ['0.8.12', 'Smoother: far less wasted work in every frame, same picture'],
  ['0.8.11', 'The tattooed dealer holds his gun properly, with both hands round the grip'],
  ['0.8.10', 'Crooks stand square to you with their elbows out, so their gun arms no longer cut through their chests'],
  ['0.8.9', 'Full sharpness on scaled Windows screens: the game was dropping to two thirds of its pixels as it loaded', 'Every crook grips his gun with closed fingers and a proper support hand, aiming or at the ready'],
  ['0.8.8', 'Rounds on SWAT and the boss now burst into white needles and an orange glow that build up the faster you hit them, so you can tell who is armored'],
  ['0.8.7', 'Bigger arcade hits with long sparks, sized against Time Crisis; containers get a raised steel and timber floor; every boot stands on the ground'],
  ['0.8.6', 'The dock boss struts out with his feet planted, and the masked firebomber carries his bottle upright and throws it overhand'],
  ['0.8.5', 'Hits now flash a crisp arcade star that lights up the crook, not a fireball, sparks and bullet streaks finally show, and your first shot no longer floods the screen'],
  ['0.8.4', 'The SWAT men slide down their ropes with a real climbing animation, guns away until they land'],
  ['0.8.3', 'Brick Halloran strides out of his container without a stutter, out of real shadow', 'Only the SWAT men come down on ropes, with a better grip',
    'Fights are closer again at the stacks, the warehouse and the pier', 'Crooks no longer walk through each other, and bodies no longer lie through crates'],
  ['0.8.2', 'Crooks never appear out of thin air: they come out of doors and open containers, slide down ropes from the warehouse roof, climb over edges, or step round real cover',
    'The pier and boss fights are closer: you push right up to them, and Brick Halloran kicks his way out of a container',
    'Shots go past the van and the car where you can see past them', 'Nobody walks through an open door any more', 'Fixed the flickering brick on the guard hut and the gap in the warehouse roof line',
    'A new gun: a big futuristic police sidearm, with no hand or grip in the way', 'No more 60 fps cap: the game draws as fast as your screen does', 'The gun fires on the click itself, clicks made during a reload are kept, and hits no longer hold the trigger', 'Police lights and tire dust look the same at any frame rate', 'The crosshair and gun follow the mouse without lag, and the walk between fights is quicker'],
  ['0.8.1', 'Phones and iPads load smaller pictures, so the game should no longer run out of memory and close', 'PC graphics are unchanged, and a touchscreen PC now gets the full PC picture'],
  ['0.8.0', 'The docks relit: a real afternoon sky, sunlight and deep shadows, wet ground that mirrors the sky, ribbed steel, built crates, moving water, and a warehouse lit by its skylight and lamps',
    'Shoot the scenery: fuel drums and gas bottles blow up and take the crooks beside them, and the load hanging in the warehouse drops on whoever is under it',
    'Firebombers: shoot the bottle out of the air, or out of his hand, before it reaches you',
    'A van crashes the gate, crooks ambush you between stops, and every fight is fuller and closer',
    'First-aid boxes: shoot one to win a life back',
    'Brick Halloran fights beside his car. Burn it to hurt him. At half health he shoots faster and calls in the rest of his crew'],
  ['0.7.0 Impact', 'A new muzzle flash that bursts out of the barrel and lights your gloves, and hits now throw an arcade hit spark instead of flashing the crook white'],
  ['0.6.3', 'The crosshair sits exactly where your shot goes again (since 0.6.1 it drifted away from the aim toward the bottom right)'],
  ['0.6.2', 'The pointer stays visible on menus; it hides only in play once a controller or light gun is used'],
  ['0.6.1 Bigger Targets', 'Crooks stand larger on screen, lock-on rings are bigger with thicker lines, the crosshair is bigger, and far crooks are easier to hit'],
  ['0.6.0 New Faces', 'Four new crooks join the gang: a balaclava robber, a mohawked thug, a tattooed dealer in shades and a masked gangster'],
  ['0.5.4 Undercover', 'The crooks are back to their 0.5.2 look (the 0.5.3 masks and shades are gone)'],
  ['0.5.3 Hard Cases', 'The crooks look the part: a black ski mask, a beanie, a red bandana, dark sunglasses and leather gloves across the gang'],
  ['0.5.2 Quick Draw', 'Loads faster: about 8 MB less to download before you can play (the first-person hands are a quarter of the size, same look, and the boss music arrives when the boss does)',
    'The left sleeve no longer shows when you aim to the right'],
  ['0.5.1 Sharp Again', 'A new first-person pistol: gloved hands with real fire and reload animations, held low so the crosshair stays clear',
    'Full resolution and full-detail textures again, with a sharper cast', 'No more civilians: everyone on the docks is a target'],
  ['0.5.0 Fair Play', 'Easy mode on the title screen: longer lock-on rings, one crook aims at a time, bigger hit areas, longer safety after a hit, and the gun reloads itself',
    'Fair play: a crook only takes aim when he is on screen and you can see him clearly',
    'Bodies lie a moment, then blink out, slowly at first and quicker at the end. Crooks who give up blink out too',
    'Running crooks no longer skate: their feet match the ground',
    'Nobody rises from inside a crate or walks through the wall beside a door, and the pier gunman steps out from behind a crate instead of out of the water'],
  ['0.4.0 Arcade', 'A new cast: suited gunmen, dock thugs, SWAT-armored guards, a hi-vis dock boss and five different hostages',
    'The mid-90s arcade look: the scene draws at 384 lines with hard pixels and sharp low-resolution textures'],
  ['0.3.0 Sharper', 'Every hit now flashes the crook white for an instant and throws a small bright starburst where the round lands. Juggles still jolt and shove a falling body, with no launch into the air, and bodies stay about 3 seconds before they sink away',
    'Points pop up in a short list under your score instead of over the crooks',
    'No more red screen when you are shot: the glass cracks at the edge of the screen and you hear the hit',
    'The lock-on ring counts down from blue through green and yellow to red, sized to the crook, and every crook takes between 1.2 and 1.7 seconds to fire',
    'Real doors: crooks step out of the guard hut, the warehouse side doors, doors onto the catwalks and the ship\'s wheelhouse, and the door swings open just before they come through. Nobody pops up from behind the catwalk railings any more',
    'Sharper docks: signs, containers, walls and road paint are four times as detailed, and faces and clothes are twice as sharp',
    'Crooks hold their guns properly in both hands, fingers closed round the grip, turned so you can see the gun. Guards wear helmets and vests, and the boss is bigger and armored',
    'Your pistol now points straight at the crosshair',
    'Smoother: a steady 60 frames a second, everything prepared during loading, and shots can no longer pass through walls behind low cover',
    'Fixed: the hostage and one of the civilians could have their head turned into their chest'],
  ['0.2.0 Rebuilt', 'A realistic, fully textured cast: crooks, suits, dock workers and civilians, with hit reactions and deaths that follow where and from which side each round lands',
    'The docks rebuilt and fully textured: container stacks, gantry cranes, the warehouse, the pier and the cargo ship, with our own company signage',
    'No more flicker on walls, decks and signs',
    'A proper service pistol held in both hands: the slide kicks back on every shot, brass flies from the port, the muzzle flashes at the barrel, and the empty magazine drops out on a reload',
    'Fixed: the dock worker was missing his head',
    'Smaller character files, so the game loads faster'],
  ['0.1.0 Harbor Run', 'Episode 1: Harbor Run. Detectives Mara Vance and Theo Ruiz of the Port Halcyon Task Force break up a Black Meridian gun deal at the docks: the gate, the container stacks, the loading bay, the warehouse, the pier and the cargo ship',
    'Six stops on the rail. Crooks step out of doors and gaps, pop up from behind containers and crates, and take aim from the stacks, the catwalk and the ship\'s deck',
    'A lock-on ring closes on every crook about to fire, green to yellow to red. Hit him first and the shot is broken',
    'Hits land where they strike: a head snaps back, a shoulder spins, a knee buckles, a gut shot doubles him over. Keep shooting a falling body for a juggle bonus; bodies stay until they have hit the ground',
    'Shoot the gun out of a crook\'s hand to disarm him for a big bonus.',
    'Your service pistol holds six rounds: shoot off the screen or right click to reload. Five badges of life, arcade continues',
    'Boss: Brick Halloran, the Black Meridian dock boss, on the pier. A rank for accuracy, headshots and disarms at the end']
];

// ---------- the arcade state ----------
export const G = { state: 'load', score: 0, chain: 0, chainT: 0, maxMult: 1, shots: 0, hits: 0, hs: 0, kills: 0, disarms: 0, lost: 0, conts: 0, stop: -1, beat: -1, phase: 'move',
  s: 0, acts: [], beatT: 0, stopTaken: 0, contT: 0, boss: null, bot: SHOWCASE, manual: false, paused: false, t0: 0, speedK: 0, stopNode: null, botShot: false, botCd: 0 };
const SET = { lg: false, xh: true, easy: false, hard: false, mus: 4, sfx: 4 };
try { for (const k of ['mus', 'sfx']) { const v = localStorage.getItem('sb_' + k); if (/^[0-4]$/.test(v || '')) SET[k] = +v } } catch (e) {}
try { SET.lg = JSSGun.on; SET.xh = localStorage.getItem('sb_xh') !== '0'; SET.easy = localStorage.getItem('sb_easy') === '1'; SET.hard = !SET.easy && localStorage.getItem('sb_hard') === '1' } catch (e) {}
document.documentElement.classList.toggle('sc', SHOWCASE);
if (SHOWCASE) document.documentElement.classList.add('sc-wait');
/* the cop: five lives (badges), a short invulnerability after each hit */
/* 0.18.0 two players: each has his own badges, aim and gun. P, AIM and GS are the ones whose turn it is: player 1's, except inside as(1, ...) */
const cop = on => ({ x: 0, z: 0, vx: 0, vz: 0, lives: 5, max: 5, inv: 0, dead: false, heal: 0, on, score: 0, cont: 0 });
const PL = [cop(true), cop(false)]; let P = PL[0], CUR = 0, SHOT = -1;   /* SHOT: whose bullet is in the air right now (-1 nobody's: the points go to the team only) */
const up = i => PL[i].on && !PL[i].dead, two = () => PL[1].on, allDown = () => !up(0) && !up(1);
function as(i, fn) { if (i === CUR) return fn(); const p = CUR; CUR = i; P = PL[i]; AIM = AIMS[i]; GS = GSS[i]; try { return fn() } finally { CUR = p; P = PL[p]; AIM = AIMS[p]; GS = GSS[p] } }
const each = fn => [0, 1].forEach(i => { if (up(i)) as(i, fn) });
let CAB = null;

// ---------- the route (one per episode, see levels.js): the camera's rail. A node with a stop holds the shootouts (beats) ----------
let LVL = LEVELS[0], ROUTE = [], STOPS = [], SEGL = [], ROUTE_LEN = 0;
/* 0.13.0: a route may split: { fork: [{ name, sub, nodes }, ...] }. Both ways have the same number of stops, so everything before the split keeps its place. FORKI: the node he halts at */
let FORKI = -1, FORKS = null;
function setRoute(L, way = 0) { LVL = L; FORKI = -1; FORKS = null; ROUTE = L.route.flatMap((n, i) => { if (!n.fork) return [n]; FORKI = i - 1; FORKS = n.fork; return n.fork[way].nodes }); STOPS = ROUTE.map((n, i) => n.stop ? i : -1).filter(i => i >= 0); SEGL.length = 0; ROUTE_LEN = 0;
  for (let i = 0; i < ROUTE.length; i++) { ROUTE[i].s = ROUTE_LEN; if (i < ROUTE.length - 1) { const a = ROUTE[i].p, b = ROUTE[i + 1].p, l = Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)); SEGL.push(l); ROUTE_LEN += l } }
  W.rail = ROUTE.map(n => n.p) }
setRoute(LEVELS[0]);
function routeAt(s, out) { s = clamp(s, 0, ROUTE_LEN); for (let i = 0; i < SEGL.length; i++) { const n = ROUTE[i]; if (s <= n.s + SEGL[i] || i === SEGL.length - 1) { const k = SEGL[i] ? (s - n.s) / SEGL[i] : 0, a = n.p, b = ROUTE[i + 1].p;
  out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; out.y = (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * k; { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.tx = (b[0] - a[0]) / l; out.tz = (b[1] - a[1]) / l } return out } } return out }

// ---------- the gun: the cop's service pistol. Six rounds, one shot per pull, reload by shooting off the screen ----------
const GUN = { pistol: { name: 'Service Pistol', mag: 6, cd: JSSGun.gap(1), reload: 0.55, kick: 0.9, spread: 0.0015 } };
const GSS = [0, 1].map(() => ({ w: 'pistol', mag: 6, cd: 0, rel: 0 })); let GS = GSS[0];
function setGun(w) { GS.w = w; GS.cd = 0.2; GS.rel = 0; GS.mag = GUN[w].mag; hudAmmo() }

// ---------- input: the cursor IS the aim (mouse, lightgun or touch). Off-screen shots reload ----------
const AIMS = [0.5, 0.62].map(k => ({ x: innerWidth * k, y: innerHeight * 0.55, down: false, out: false, fresh: false })); let AIM = AIMS[0];
/* the powered round belongs to whoever shot the box; if he is out, his partner has it */
let ROWN = 0; const round = () => SP.k && (!two() || ROWN === CUR || !up(ROWN)) ? SP.k : null;
const edge = (x, y) => x <= 1 || y <= 1 || x >= innerWidth - 2 || y >= innerHeight - 2;
addEventListener('pointermove', e => { AIM.x = e.clientX; AIM.y = e.clientY; AIM.out = edge(e.clientX, e.clientY); placeXH() });   /* 0.8.1: the crosshair moves with the mouse at the screen's own rate (it waited for the 60 fps game frame) */
addEventListener('pointerdown', e => {
  unlock(); AIM.x = e.clientX; AIM.y = e.clientY; AIM.out = edge(e.clientX, e.clientY);
  if (G.state === 'cont' && e.button === 0 && !e.target.closest('.btn')) { if (G.contT < 9.2) again(0); return }
  if (G.state !== 'play' || G.paused) return;
  if (P.dead) { if (two() && P.cont < 9.2) again(0); return }
  if (e.button === 2 || AIM.out) { startReload(); return }
  if (e.button === 1 || e.button === 3 || e.button === 4) { e.preventDefault(); return }
  if (e.button === 0) { AIM.down = true; AIM.fresh = true; AIM.at = performance.now(); if (!G.manual) stepGun(0) }   /* 0.8.1: the shot goes off on the click itself, not on the next frame */
});
addEventListener('pointerup', e => { if (e.button === 0) AIM.down = false });
addEventListener('pointercancel', () => AIM.down = false);
document.addEventListener('mouseleave', () => { AIM.out = true });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('auxclick', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.repeat) return; const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') { if (sheet()) return; if (G.state === 'play') G.paused ? resume() : pause(); return }
  if (G.state !== 'play' || G.paused) return;
  if (k === 'r') startReload();
});
addEventListener('blur', () => { AIM.down = false; if (G.state === 'play' && !G.paused && !G.bot) pause() });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !G.paused && !G.bot) pause() });

// ---------- game controller: the sticks steer the crosshair (like the bot drives AIM), RT shoots (one round per pull) ----------
// Menus use the Studio Pad Kit (jss-pad.js). The pad only takes over while it was the last thing used: a mouse,
// lightgun, touch or key hands control straight back. Attract demos (#showcase) never read the pad.
const PADS = { on: false, prev: [], fire: false };
function getPad() {
  if (SHOWCASE) return null;
  if (window.JSSPAD && !two()) return JSSPAD.pad();
  const ps = navigator.getGamepads ? navigator.getGamepads() : []; let b = null; for (const g of ps) if (g && g.connected && !skipPad(g) && (!b || g.timestamp > b.timestamp)) b = g; return b;
}
/* the guns, and player 2's controller during a fight, are read by cabinet.js */
const skipPad = p => !!CAB && (CAB.calibrating() || CAB.isGun(p) || p.index === CAB.dev[1] && (G.state === 'play' && !G.paused || G.state === 'cont' && two()));
function padOff() { if (!PADS.on) return; PADS.on = false; JSSGun.pad(false); if (PADS.fire) { PADS.fire = false; AIM.down = false } document.documentElement.classList.remove('padxh') }
addEventListener('pointermove', e => { if (e.isTrusted && Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) > 2) padOff() });
addEventListener('pointerdown', e => { if (e.isTrusted) padOff() }, true);
addEventListener('keydown', e => { if (e.isTrusted) padOff() }, true);
function stick(x, y) { const m = Math.hypot(x, y), dz = 0.15; if (m < dz) return [0, 0]; const n = Math.min(1, (m - dz) / (1 - dz)), v = 0.25 * n + 2 * n * n * n; return [x / m * v, y / m * v] }  // screen heights per second: fine near the centre, fast at full tilt
function stepPad(rdt, ate) {
  const gp = getPad(); if (!gp) { padOff(); PADS.prev = []; return }
  const held = gp.buttons.map(b => b.pressed || b.value > 0.5), edge = i => !ate && held[i] && !PADS.prev[i];
  const a = gp.axes, l = stick(a[0] || 0, a[1] || 0), r = stick(a[2] || 0, a[3] || 0);
  if (held.some(Boolean) || l[0] || l[1] || r[0] || r[1]) { if (G.state === 'play' && !G.paused) PADS.idx = gp.index; if (!PADS.on) { PADS.on = true; JSSGun.pad(true); document.documentElement.classList.add('padxh') } }
  if (edge(9)) {   // Start: pause and resume (the kit leaves Start to us), or start from the title
    if (sheet()) ; else if (G.state === 'play' && !G.bot) G.paused ? resume() : pause();
    else if (G.state === 'title' && $('bPlay').style.display !== 'none') { unlock(); CAB ? CAB.press(0) : start() }
  }
  if (PADS.on && G.state === 'play' && !G.paused && !G.bot) {
    const dt = Math.min(0.05, rdt), sp = innerHeight * dt;
    if (l[0] || l[1] || r[0] || r[1]) { AIM.x = clamp(AIM.x + (l[0] + r[0]) * sp, 3, innerWidth - 4); AIM.y = clamp(AIM.y + (l[1] + r[1]) * sp, 3, innerHeight - 4); AIM.out = false }
    const rt = !!(gp.buttons[7] && (gp.buttons[7].pressed || gp.buttons[7].value > 0.35));
    if (rt && !PADS.fire) { unlock(); AIM.down = true; AIM.fresh = true } else if (!rt && PADS.fire) AIM.down = false;
    PADS.fire = rt;
    if (edge(2) || edge(4)) startReload();
  } else if (G.state === 'cont' && edge(7)) again(0);   // shoot to continue
  else if (PADS.fire) { PADS.fire = false; AIM.down = false }
  PADS.prev = held;
}
window.JSS_PAD = {
  skip: p => skipPad(p),
  sheet: () => sheet(),
  playing: () => G.state === 'play' && !G.paused,
  start: () => {},   // stepPad() handles Start
  anyA: () => { if (G.state === 'cont') again(0) },
  back: () => {
    if (sheet()) return true;
    if (G.state === 'play' && G.paused) { resume(); return true }
    return true;   // the title, continue and end screens have nothing to go back to
  }
};

// ---------- the view: a first-person camera on the rail, the service pistol in hand ----------
const EYE = 1.62, VIEW = { x: 0, z: 0, y: 0, tx: 0, tz: -1, lx: 0, ly: 1.4, lz: -10, bob: 0, kick: 0, fov: 60 };
/* 0.17.0: the skies of the newer levels hang 300 m out, past the old limit, so only their corners ever showed */
let FARP = 220;
function fitFPS() { cam.near = 0.2; cam.far = FARP;   /* 0.8.0: was 0.04 to 140 (the gun has its own pass now); a longer near plane stops far walls shimmering */  const a = innerWidth / innerHeight; cam.fov = clamp(50 * (1.78 / Math.max(1.2, a)) ** 0.45, 45, 72); VIEW.fov = cam.fov; cam.updateProjectionMatrix();
  /* 0.6.1 Bigger Targets (from Dead Man's Hand 0.15.2): a tighter view (56 to 50 at 16:9), ring lines and the crosshair grow with the screen, far crooks keep a fair hit area */
  HIT.tf = Math.tan(VIEW.fov * Math.PI / 360); const ds = document.documentElement.style, lk = Math.max(1, innerHeight / 540); ds.setProperty('--lk', lk.toFixed(3)); ds.setProperty('--xs', (1.25 * Math.max(1, innerHeight / 1080)).toFixed(3)) }
addEventListener('resize', fitFPS); fitFPS();
const VMP = [0.1, -0.09, -0.34], VMS = 1;  /* where the grip sits in front of the eye (low right, two hands on the gun); the GLB's Grip node overrides it, since the model is built in the camera frame at true scale */
const VMTURN = 0.75;   /* 0.4.1 */ const VMH0 = (new URLSearchParams(location.search).get('vm') || '0.42,0.6,1.15,0.07,-0.06').split(',').map(Number), _q2 = new THREE.Quaternion(), _e2 = new THREE.Euler();
const VMTURN_OLD = 0.4;   /* 0.3.0: 60% of the way onto the aim point: on the crosshair near the centre, short of it at the screen edges so the sleeves stay out of view */ const VM = new THREE.Group(), VMH = new THREE.Group(), VMG = {}; let vmFlash = null;
const FLASHT = new THREE.TextureLoader().load('assets/fx3/muzzle_star.webp'); FLASHT.colorSpace = THREE.SRGBColorSpace; FLASHT.repeat.set(0.25, 0.25);
/* the viewmodel: a textured M1911-pattern service pistol in a plain-clothes detective's hands (charcoal suit sleeves, white shirt cuffs,
   adult hands from the cast's suit man), thumbs-forward two-hand grip. Built in Blender by tools/fp/build_fp.py: Mixamo pistol-idle finger
   grip, the gun fitted into the right fist, both arms brought to it with two-bone IK, forearm twist, and the GLB is
   in the camera frame (eye at the origin, -Z ahead, +Y up). Nodes: armR, armL (moves for the reload), frame, slide (recoils), mag (drops),
   Muzzle, Eject, Grip (the pivot: VMH sits there, so recoil and the reload cant turn about the hand) */
const FPG = {}; const loadFP = () => opt('assets/fp/lfg.glb', true).then(h => { if (h) { FPG.hands = h; return } return opt('assets/fp/fp_pistol.glb').then(g => { if (g) FPG.pistol = g.scene }) });
/* 0.4.1 viewmodel: "FPS pistol animations" by Cransh (CC BY 4.0): gloved hands and a pistol with idle, fire and reload clips.
   Drawn in its own pass with its own 50 degree camera (the game camera is about 30 degrees, far too narrow for hands); the old arms are retired */
const VM2 = { on: false, S: null, cam: null, hold: null, mx: null, act: {}, flash: null, ft: 0, gx: 0, gy: 0, tx: 0, ty: 0, bore: 0 };
/* 0.8.1 (Jacob: "i dont want to see the hand. make the gun look like the lightgun model/judge dredd/big futuristic pistol"): one big sci-fi sidearm and
   nothing holding it, "Cyberpunk pistol" by asdasd1211 (CC BY 4.0). Still its own scene, camera and pass; recoil and reload are moved in code.
   GP (?gun=x,y,z,yaw,length): where it's held in front of the eye, how far it turns to show its side, how long it is */
const GD = 1.5;   /* how far out the barrel's line meets the cursor's, in the gun's own picture */
const GP = (new URLSearchParams(location.search).get('gun') || '0.13,-0.192,-0.35,0.03,0.31').split(',').map(Number);
function buildVM2(g) {
  const V = VM2; V.S = new THREE.Scene(); V.cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.01, 10);
  V.S.add(new THREE.HemisphereLight(0xdfe8ff, 0x5a5048, 1.1)); const k = new THREE.DirectionalLight(0xfff0dd, 3.0); k.position.set(-1.2, 2, 1.2); V.S.add(k); const k2 = new THREE.DirectionalLight(0x9fc4ff, 1.1); k2.position.set(1.5, 0.6, -1); V.S.add(k2); if (W.skyEnv) { V.S.environment = W.skyEnv; V.S.environmentIntensity = 0.7 }
  V.hold = new THREE.Group(); V.S.add(V.hold); const b = new THREE.Box3().setFromObject(g.scene), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), kk = GP[4] / sz.x;
  /* the model lies along x with its muzzle at -x; the pivot is the grip, so the muzzle climbs about it */
  const m = V.gun = new THREE.Group(), tn = new THREE.Group(); g.scene.position.sub(new THREE.Vector3(b.max.x - sz.x * 0.2, c.y, c.z)); tn.add(g.scene); tn.rotation.y = -Math.PI / 2; tn.scale.setScalar(kk); m.add(tn); m.rotation.order = 'YXZ'; V.hold.add(m);
  V.em = []; m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; if (o.material.emissiveMap) { o.material.emissive.setScalar(1); o.material.emissiveIntensity = 1.6; V.em.push(o.material) } } });
  V.rec = 0; V.rv = 0; V.S.updateMatrixWorld(true);   /* measured square-on; poseGun holds it from here */
  b.setFromObject(m, true);
  let mz = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y - (b.max.y - b.min.y) * 0.18, b.min.z - 0.01);
  /* 0.7.0: the bore from the gun's own vertices (the box guess sat halfway down the slide): the front-most 12 mm of the gun, the top half of it */
  { const P = [], v = new THREE.Vector3(); m.traverse(o => { if (!o.isMesh || !o.material || o.material.name === 'arms') return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (v.z < b.min.z + 0.012) P.push(v.clone()) } });
    if (P.length > 3) { let y0 = 1e9, y1 = -1e9, x = 0; for (const p of P) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); x += p.x } const top = P.filter(p => p.y > (y0 + y1) / 2); let tx = 0, ty = 0; for (const p of top) { tx += p.x; ty += p.y } mz = new THREE.Vector3(tx / top.length, ty / top.length, b.min.z - 0.004) } }
  m.worldToLocal(mz); V.mz = mz.clone(); V.bore = mz.y;
  /* 0.7.0 muzzle flash (Jacob: "fix the muzzle flash, make it better"). The old one was one flat star drawn over everything, so from behind
     the gun it sat on the slide like a sticker. Now it is a group at the muzzle: a small star drawn just ahead of the muzzle, a forward flame cone, a white-hot core, a soft warm glow, and a real light on the gloves and gun */
  const F = V.flash = new THREE.Group(); F.position.copy(mz).add(new THREE.Vector3(0, 0, -0.03));   /* just in front of the muzzle */ F.visible = false; m.add(F);
  const ST = FLASHT.clone(); ST.needsUpdate = true; ST.repeat.set(0.25, 0.25); V.st = ST;
  const add = (o, ro) => { o.renderOrder = ro; o.frustumCulled = false; F.add(o); return o };
  V.star = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: ST, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, depthTest: false })), 9);
  V.core = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff4d8, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })), 10);
  V.glow = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff8a30, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })), 8);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 256, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(0.25, 'rgba(255,210,90,0.95)'); gr.addColorStop(0.65, 'rgba(255,120,30,0.55)'); gr.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 256); g.bezierCurveTo(-4, 190, 14, 80, 32, 0); g.bezierCurveTo(50, 80, 68, 190, 32, 256); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, depthTest: false }), geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0); geo.rotateX(-Math.PI / 2);
    V.cone = new THREE.Group(); for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(geo, m); p.rotation.z = i * Math.PI / 2; p.renderOrder = 9; p.frustumCulled = false; V.cone.add(p) } F.add(V.cone) }
  V.light = new THREE.PointLight(0xffa050, 0, 0.9, 2); V.light.position.copy(mz).add(new THREE.Vector3(0, 0, 0.03));   /* a little behind the muzzle, so it falls on the slide and gloves */ m.add(V.light); poseGun(0);   /* always in the scene, so firing never recompiles a shader */
  V.on = true;
  POST.f = () => { if (!VM.visible) return; V.cam.aspect = cam.aspect; V.cam.updateProjectionMatrix(); const ac = R.autoClear; R.autoClear = false; R.clearDepth(); R.render(V.S, V.cam); R.autoClear = ac };
}
/* the gun's pose: kicked back and up by a stiff spring, and on a reload dipped out of the way, rolled over and snapped back */
function poseGun(rdt) { const V = VM2, m = V.gun; for (let t = rdt; t > 0; t -= 0.004) { const h = Math.min(t, 0.004); V.rv += (-V.rec * 620 - V.rv * 38) * h; V.rec += V.rv * h } const r = V.rec, q = GS.rel > 0 ? clamp(1 - GS.rel / GUN.pistol.reload, 0, 1) : 0, d = Math.sin(Math.min(1, q * 1.25) * Math.PI) ** 0.8;
  const sl = q > 0.55 && q < 0.8 ? Math.sin((q - 0.55) / 0.25 * Math.PI) : 0;   /* the slap as the fresh magazine goes home */
  m.position.set(GP[0] - d * 0.02, GP[1] - d * 0.03 + r * 0.012 + sl * 0.012, GP[2] + r * 0.05 + d * 0.03); m.rotation.set(r * 0.3 + d * 0.42, GP[3] + d * 0.4, -r * 0.05 + d * 0.22); for (const e of V.em) e.emissiveIntensity = 1.6 + Math.max(0, r) * 3 }
function stepVM2(rdt) { const V = VM2; if (!V.on) return; poseGun(rdt);
  /* 0.15.0 (Jacob: "make the gun follow the mouse cursor"): the barrel points along the line that ends under the crosshair, wherever that is, and the grip slides across with it.
     It is low and to the right in the middle, so the target stays clear, and the grip stays below the picture */
  const nx = clamp(AIM.x / innerWidth * 2 - 1, -1, 1), ny = clamp(1 - AIM.y / innerHeight * 2, -1, 1), k = 1 - Math.exp(-rdt * 34), m = V.gun, th = Math.tan(V.cam.fov * Math.PI / 360), tw = th * V.cam.aspect;
  V.gx += (nx * Math.min(0.13, tw * 0.17) - V.gx) * k; V.gy += ((ny > 0 ? ny * 0.012 : ny * 0.03) - V.gy) * k; V.tx += (nx - V.tx) * k; V.ty += (ny - V.ty) * k;
  V.hold.position.set(V.gx, V.gy + Math.sin(VIEW.bob * 2) * 0.003 * G.speedK, 0);
  if (!OFF.has('gun')) { const dx = V.tx * tw * GD - GP[0] - V.gx, dy = V.ty * th * GD - GP[1] - V.gy - V.bore, dz = GD + GP[2]; m.rotation.y += clamp(Math.atan2(-dx, dz), -0.75, 0.75); m.rotation.x += clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.3, 0.52) }
  stepFlash(rdt) }
/* 0.8.5: also run as the shot is fired: a first shot fired after the gun's step was drawn one frame at the sprites' own size, a metre wide */
function stepFlash(rdt) { const V = VM2;
  if (V.flash.visible) { V.ft -= rdt; const k = Math.max(0, V.ft / V.fd), o = 1 - k;   /* k runs 1 to 0 over the flash */
    V.star.material.opacity = Math.min(1, k * 1.6); V.star.scale.setScalar(V.fs * (0.85 + o * 0.45));
    V.core.material.opacity = k; V.core.scale.setScalar(V.fs * 0.45 * (1 - o * 0.5));
    V.glow.material.opacity = 0.5 * k; V.glow.scale.setScalar(V.fs * (3 + o));
    V.cone.scale.set(V.fs * 0.55, V.fs * (1.5 + o * 0.8), V.fs * 0.55); V.cone.children.forEach(m => m.material.opacity = k);
    V.light.intensity = 5 * k * k; if (V.ft <= 0) { V.flash.visible = false; V.light.intensity = 0 } } }
function vm2Fire() { const V = VM2; if (!V.on) return; V.rv += 26;
  V.flash.visible = true; V.fd = V.ft = rnd(0.05, 0.065); V.fs = rnd(0.06, 0.075); V.star.material.rotation = rnd(0, 6.28); V.cone.rotation.z = rnd(0, 1.57);
  { const f = (Math.random() * 15) | 0; V.st.offset.set((f % 4) * 0.25, 0.75 - ((f / 4) | 0) * 0.25) }   /* a fresh star each shot (frame 16 is the thin one, left out) */
  V.star.position.set(0, 0, -0.012); V.cone.position.set(0, 0, 0); stepFlash(0) }
function vm2Reload() {}   /* poseGun follows GS.rel */
const VMR = { slide: null, slide0: null, slideAx: null, mag: null, mag0: null, armL: null, armL0: null, slideT: 0, shells: [], shellGeo: null, shellMat: null };
function buildVM() {
  S.add(cam); cam.add(VM); VM.add(VMH); VMH.rotation.order = 'XYZ';
  if (FPG.pistol) { const g = FPG.pistol;
    g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 5; const mt = m.material; mt.transparent = false; mt.opacity = 1; mt.alphaTest = 0; mt.side = THREE.FrontSide;
      if (/arm/.test(m.name) || /arm/.test(m.parent && m.parent.name)) { const sk = /skin/i.test(mt.name); mt.metalness = 0; mt.roughness = sk ? 0.72 : 0.9; mt.envMapIntensity = sk ? 0.3 : 0.3; if (sk) mt.color.setRGB(0.56, 0.4, 0.31) } else { mt.envMapIntensity = 1.4 } mt.needsUpdate = true } });
    const n = k => g.getObjectByName(k), gp = n('Grip'); if (gp) { g.position.copy(gp.position).negate(); VMP[0] = gp.position.x; VMP[1] = gp.position.y; VMP[2] = gp.position.z; VIEW.gx = undefined } VMH.add(g); VMH.scale.setScalar(VMS);
    /* 0.3.0: the model's barrel sat tilted up and left at rest. Turn the whole hand-and-gun about the grip so the bore (eject port to muzzle)
       runs straight down -Z of the hold; stepView then turns the hold onto the aim line, so the sights sit on it */
    { const m = n('Muzzle'), e = n('Eject'); if (m && e) { VMH.updateMatrixWorld(true); const a = VMH.worldToLocal(m.getWorldPosition(new THREE.Vector3())), b = VMH.worldToLocal(e.getWorldPosition(new THREE.Vector3()));
      const bore = a.sub(b).normalize(), qc = new THREE.Quaternion().setFromUnitVectors(bore, FWD); g.quaternion.premultiply(qc); g.position.applyQuaternion(qc); VIEW.boreFix = THREE.MathUtils.radToDeg(bore.angleTo(FWD)) } }
    VMR.slide = n('slide'); VMR.slide0 = VMR.slide ? VMR.slide.position.clone() : null; { const m = n('Muzzle'), e = n('Eject'); VMR.slideAx = m && e ? m.position.clone().sub(e.position).normalize() : new THREE.Vector3(0, 0, -1) } VMR.mag = n('mag'); VMR.mag0 = VMR.mag ? VMR.mag.position.clone() : null; VMR.armL = n('armL'); VMR.armL0 = VMR.armL ? VMR.armL.position.clone() : null;
    VMG.pistol = { g, tip: n('Muzzle') || g, eject: n('Eject') || g } }
  vmFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: FLASHT, color: 0xffffff, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
  vmFlash.renderOrder = 9; vmFlash.visible = false; vmFlash.userData.t = 0; VM.add(vmFlash);
  /* spent brass: a small pool of casings thrown from the ejection port, in camera space so they read at any turn */
  VMR.shellGeo = new THREE.CylinderGeometry(0.0034, 0.0034, 0.012, 8); VMR.shellGeo.rotateZ(Math.PI / 2);
  VMR.shellMat = new THREE.MeshStandardMaterial({ color: 0xd0a24a, metalness: 0.85, roughness: 0.3 });
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(VMR.shellGeo, VMR.shellMat); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.userData = { t: 0, v: new THREE.Vector3(), w: new THREE.Vector3() }; cam.add(m); VMR.shells.push(m) }
  VM.visible = !SET.lg;
  if (FPG.hands) buildVM2(FPG.hands);
}
const _ej = new THREE.Vector3(), _wk = new THREE.Vector3();
function ejectShell() { const v = VMG[GS.w]; if (!v || !VM.visible) return; const m = VMR.shells.find(s => !s.visible) || VMR.shells[0];
  v.eject.updateMatrixWorld(true); cam.worldToLocal(v.eject.getWorldPosition(_ej)); m.position.copy(_ej); m.visible = true; m.userData.t = 0.7;
  m.userData.v.set(rnd(0.9, 1.4), rnd(1.1, 1.6), rnd(0.05, 0.35)); m.userData.w.set(rnd(-30, 30), rnd(-30, 30), rnd(10, 25)) }
function stepShells(dt) { if (RX.k > 0.05) dt *= 1 - 0.7 * RX.k;   /* 0.11.0: in Reflex the brass hangs in the air with everything else */
  for (const m of VMR.shells) { if (!m.visible) continue; const u = m.userData; if ((u.t -= dt) <= 0) { m.visible = false; continue }
  u.v.y -= 9.8 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt; m.rotation.z += u.w.z * dt } }
/* the reload (GS.rel, 0.55 s): the gun cants in, the empty magazine drops free, the support hand goes down for a fresh one, seats it, the slide snaps home */
function stepReloadPose(p) { const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };
  const on = p >= 0, cant = on ? sm(0, 0.15, p) * (1 - sm(0.8, 1, p)) : 0, away = !on ? 0 : p < 0.45 ? sm(0.08, 0.3, p) : 1 - sm(0.45, 0.8, p);
  VMH.rotation.z = cant * 0.22; VMH.rotation.y = cant * 0.12; VMH.position.set(-cant * 0.012, cant * 0.025, cant * 0.03);
  if (VMR.mag && VMR.mag0) { let y = 0, vis = true; if (on && p < 0.45) { const t = p * 0.55; y = -14 * t * t; vis = p < 0.3 } else if (on) y = -0.2 * away;
    VMR.mag.position.set(VMR.mag0.x, VMR.mag0.y + y, VMR.mag0.z); VMR.mag.visible = vis }
  if (VMR.armL && VMR.armL0) VMR.armL.position.set(VMR.armL0.x - away * 0.04, VMR.armL0.y - away * 0.36, VMR.armL0.z + away * 0.1);
  if (on && p > 0.86 && p < 0.97) VMR.slideT = Math.max(VMR.slideT, 0.03) }
const _ndc = new THREE.Vector2(), RC = new THREE.Raycaster(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), QI = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, -1);
function aimDir(sx, sy, out) { _ndc.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); RC.setFromCamera(_ndc, cam); return out.copy(RC.ray.direction) }
function stepView(dt, rdt) {
  /* where the camera wants to look: along the rail when moving, at the beat when stopped; it leans a little toward the aim */
  const st = G.stopNode, b = st && G.phase !== 'move' ? st.stop.beats[Math.max(0, G.beat)] : null;
  let tx, tz, ty = 1.5 + VIEW.y; const al = !b && G.amb && G.amb.look;
  if (b) { tx = b.look[0]; tz = b.look[1]; ty = b.look[2] || 1.5 + VIEW.y } else if (al) { tx = al[0]; tz = al[1] } else if (G.vw) { tx = G.vw[0]; tz = G.vw[1]; ty = G.vw[2] || ty; /* 0.17.0: walking up to the point he was looking at used to tip the view down and round to it (over the gap between the cars, at the head of a ladder): from nine metres on it stays that far ahead of him and comes level. A point set close by, a ladder's rungs, is meant */
    if (G.vw !== VIEW.vw) { VIEW.vw = G.vw; VIEW.far = /^(line|visit|point)$/.test(LVL.id) && Math.hypot(tx - VIEW.x, tz - VIEW.z) > 6 } const ah = (tx - VIEW.x) * VIEW.tx + (tz - VIEW.z) * VIEW.tz; if (VIEW.far && ah < 9) { const q = 9 - ah, w = clamp(q / 9, 0, 1); tx += VIEW.tx * q * 0.5; tz += VIEW.tz * q; ty += (VIEW.y + 1.35 - ty) * w } } else { tx = VIEW.x + VIEW.tx * 12; tz = VIEW.z + VIEW.tz * 12 }
  if (b && HELI.on) { const p = HELI.p; tx = b.look[0] + clamp(p.x - b.look[0], -9, 9) * 0.7; tz = p.z; ty = clamp(p.y * 0.75 + 0.6, 1.2, 5) }
  /* 0.8.0: the view leans a little toward the men still standing, slowly enough that it never pulls an aim off */
  if (b || al) { let n = 0, sx2 = 0; for (const e of RX.k > 0 ? RX.seen : CR) if (e.alive && !e.D.civ && !e.D.heli && e.state !== 'wait') { n++; sx2 += Math.atan2(e.x - VIEW.x, Math.max(1, VIEW.z - e.z)) } const L = Math.max(4, VIEW.z - tz), w = n ? clamp(sx2 / n, -0.5, 0.5) * (RX.k > 0 ? 0.75 : 0.22) * L : 0; VIEW.lean = (VIEW.lean || 0) + (w - (VIEW.lean || 0)) * (1 - Math.exp(-rdt * (RX.k > 0 ? 3.5 : 1.1))); tx += VIEW.lean } else VIEW.lean = 0;
  const k = 1 - Math.exp(-rdt * (b ? 3.4 : 4.2)); VIEW.lx += (tx - VIEW.lx) * k; VIEW.ly += (ty - VIEW.ly) * k; VIEW.lz += (tz - VIEW.lz) * k;
  CAM.trauma = Math.max(0, CAM.trauma - rdt * 1.6); const s = CAM.trauma * CAM.trauma, t = CLOCK.t * 31;
  const sx = s * 0.16 * (Math.sin(t * 1.3) + Math.sin(t * 2.9) * 0.5), sy = s * 0.12 * Math.cos(t * 1.7);
  const by = Math.sin(VIEW.bob * 2) * 0.035 * G.speedK, bx = Math.cos(VIEW.bob) * 0.025 * G.speedK;
  VIEW.kick *= Math.exp(-rdt * 14);
  /* the last badge gone: he goes down over half a second, and gets up as smoothly */
  VIEW.fall = clamp((VIEW.fall || 0) + (allDown() ? rdt / 0.55 : -rdt / 0.4), 0, 1); const down = VIEW.fall * VIEW.fall * (3 - 2 * VIEW.fall);
  cam.position.set(VIEW.x + bx + sx, VIEW.y + EYE + by + sy - 0.9 * down, VIEW.z);
  if (RX.k > 0) cam.position.add(RX.off);   /* 0.10.0: down on the floor in a Reflex */
  cam.lookAt(VIEW.lx, VIEW.ly + VIEW.kick * 0.5 - 1.2 * down, VIEW.lz);
  /* sway toward the aim: up to about 3 degrees each way */
  const ax = clamp(AIM.x / innerWidth * 2 - 1, -1, 1), ay = clamp(AIM.y / innerHeight * 2 - 1, -1, 1); VIEW.swx = (VIEW.swx || 0) + (ax - (VIEW.swx || 0)) * k; VIEW.swy = (VIEW.swy || 0) + (ay - (VIEW.swy || 0)) * k;
  if (G.state === 'play') { cam.rotateY(-VIEW.swx * 0.05); cam.rotateX(-VIEW.swy * 0.03) }
  /* 0.8.0: he banks into a turn and rolls a touch with each step */
  { const yaw = Math.atan2(VIEW.lx - VIEW.x, VIEW.z - VIEW.lz), dy = VIEW.yaw === undefined ? 0 : (yaw - VIEW.yaw) / Math.max(rdt, 1e-3); VIEW.yaw = yaw; VIEW.bank = (VIEW.bank || 0) + (clamp(-dy * 0.05, -0.035, 0.035) - (VIEW.bank || 0)) * (1 - Math.exp(-rdt * 5)) }
  cam.rotateZ(s * 0.03 * Math.sin(t * 2.3) + 0.07 * down + VIEW.bank + Math.cos(VIEW.bob) * 0.004 * G.speedK + RX.roll + (LVL.id === 'line' ? sway() : 0));
  if (CAM.shot > 0) { CAM.shot -= rdt; if (CAM.shot <= 0) document.documentElement.classList.remove('shot') }
  const f = VIEW.fov * (CAM.shot > 0 ? 0.86 : 1); if (Math.abs(cam.fov - f) > 0.05) { cam.fov += (f - cam.fov) * (1 - Math.exp(-rdt * 10)); cam.updateProjectionMatrix() }
  cam.updateMatrixWorld();
  CAM.x = VIEW.x; CAM.z = VIEW.z;
  aimDir(AIM.x, AIM.y, _d); _p.copy(_d).transformDirection(cam.matrixWorldInverse);
  /* the gun follows the cursor part of the way (kept low right and on screen) and its barrel turns onto the aim point */
  { const hy = -VMP[2] * Math.tan(cam.fov * Math.PI / 360), hx = hy * cam.aspect, nx = clamp(AIM.x / innerWidth * 2 - 1, -1, 1), ny = clamp(1 - AIM.y / innerHeight * 2, -1, 1), kg = 1 - Math.exp(-rdt * 12);
    if (VIEW.gx === undefined) { VIEW.gx = VMP[0]; VIEW.gy = VMP[1] }
    /* 0.4.1: a classic FPS hold: low right, the barrel nearly parallel to the view (it read as pointing up when it converged on a point 14 m out),
       turned a little in so the slide's side shows, following the cursor only slightly. VMH0 = [x, y (screen halves), z push, yaw, roll] */
    VIEW.gx += (clamp(hx * VMH0[0] + nx * hx * 0.08, hx * 0.1, hx * 0.7) - VIEW.gx) * kg; VIEW.gy += (clamp(-hy * VMH0[1] + ny * hy * 0.06, -hy * 0.95, -hy * 0.3) - VIEW.gy) * kg;
    VM.position.set(VIEW.gx + bx * 0.4, VIEW.gy + by * 0.4, VMP[2] * VMH0[2] + VIEW.kick * 0.06);
    _q.setFromUnitVectors(FWD, _p.normalize()).slerp(QI, VMTURN); _q2.setFromEuler(_e2.set(0, VMH0[3], VMH0[4])); _q.multiply(_q2); VM.quaternion.slerp(_q, 1 - Math.exp(-rdt * 18)) }  /* 0.3.0: the bore turns onto the aim point 14 m out (a slight inward cant from the low-right hold), so the barrel lines up with the crosshair */
  const rp = GS.rel > 0 ? clamp(1 - GS.rel / GUN.pistol.reload, 0, 1) : -1;
  stepReloadPose(rp); VMH.rotation.x = VIEW.kick * 0.55;  /* muzzle climb about the grip */
  if (VMR.slide) { VMR.slideT = Math.max(0, VMR.slideT - rdt); const k = VMR.slideT > 0 ? Math.min(1, VMR.slideT / 0.03) : 0; VMR.slide.position.copy(VMR.slide0).addScaledVector(VMR.slideAx, -(GS.mag <= 0 && GS.rel <= 0 ? 1 : k) * 0.024) }  /* slide back along the bore on each shot, locked back on empty */
  stepShells(rdt);
  if (vmFlash.visible && (vmFlash.userData.t -= rdt) <= 0) vmFlash.visible = false;
  stepVM2(rdt);
}
/* 0.8.5: the gun on screen has its own scene and camera: its barrel tip is carried over to the same screen spot, 1.3 m into the world */
function muzzleWorld(out) { if (two()) { cam.updateMatrixWorld(true); return out.set(CUR ? 0.62 : -0.62, -1, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(1.3).add(cam.position) } if (VM2.on && VM2.flash) { VM2.flash.updateWorldMatrix(true, false); VM2.cam.updateMatrixWorld(true); VM2.flash.getWorldPosition(out).project(VM2.cam); out.z = 0.5; cam.updateMatrixWorld(true); out.unproject(cam).sub(cam.position).normalize(); return out.multiplyScalar(1.3).add(cam.position) }
  const v = VMG[GS.w]; if (!v || !VM.visible) return out.copy(cam.position).addScaledVector(_d, 0.6).setY(cam.position.y - 0.2); v.tip.updateMatrixWorld(true); return v.tip.getWorldPosition(out) }

// ---------- shooting: hitscan from the camera through the cursor onto the crooks' hit zones; a light aim assist ----------
const _o = new THREE.Vector3(), _dir = new THREE.Vector3(), _mz = new THREE.Vector3(), _sp = new THREE.Vector3(), _bw = new THREE.Vector3();
/* the nearest armed crook's chest on screen within a small ring of the cursor (bigger in Lightgun Mode); never a civilian */
const ASSIST = [['head', 0.13], ['chest', 0.22], ['gut', 0.2], ['hips', 0.18]];
function assist(sx, sy) {
  /* 0.20.0 (Jacob: Steel Badge needs more generous hit boxes): head, chest, gut and hips all pull a near miss in, not only the middle of the chest, and only from a man the camera can see */
  const L = []; for (const e of CR) { if (!e.alive || e.D.civ || e.state === 'wait' || !e.c.zb) continue; for (const [n, r] of ASSIST) { const b = e.c.zb[n]; if (!b) continue; b.getWorldPosition(_bw); const d = _bw.distanceTo(cam.position); _sp.copy(_bw).project(cam); if (_sp.z > 1) continue;
      L.push([(_sp.x + 1) / 2 * innerWidth, (1 - _sp.y) / 2 * innerHeight, r / (d * HIT.tf) * innerHeight / 2, { e, p: _bw.clone() }]) } }
  for (let i = 0; i < 4; i++) { const h = JSSGun.near(sx, sy, L); if (!h) return null; if (seen(h.e)) return h.p; for (let k = L.length - 1; k >= 0; k--) if (L[k][3].e === h.e) L.splice(k, 1) }
  return null;
}
/* 0.20.1 what an X-Gunner feels: one thump for the service pistol, a heavier one for a powered round, a double one for the two biggest */
const KICK = () => { const r = round(); return !r ? 'pistol' : r === 'hex' || r === 'tri' ? 'shotgun' : 'magnum' };
function fire() {
  const g = GUN[GS.w]; G.shots++; if (!G.bot) JSSGun.shot(KICK(), CUR);
  muzzleWorld(_mz);
  aimDir(AIM.x, AIM.y, _dir); _o.copy(cam.position);
  if (g.spread) { _dir.x += rnd(-g.spread, g.spread); _dir.y += rnd(-g.spread, g.spread); _dir.z += rnd(-g.spread, g.spread); _dir.normalize() }
  if (G.phase === 'fork') { if (G.forkT > 0.4) { snd('gun', { vol: 0.7, det: 0.05 }); if (VM2.on && !two()) vm2Fire(); VIEW.kick += g.kick * 0.16; xh('hit'); G.hits++; pickWay(AIM.x < innerWidth / 2 ? 0 : 1) } else G.shots--; return }
  /* 0.12.0: a box in the air is always hit first; with a powered round loaded the shot is rounds.js's */
  if (pickCap(_o, aimDir(AIM.x, AIM.y, _p))) { G.hits++; JSSGun.impact(AIM.x, AIM.y); takeCap(); snd('gun', { vol: 0.7, det: 0.05 }); if (VM2.on && !two()) vm2Fire(); VIEW.kick += g.kick * 0.16; xh('hit'); return }
  if (round()) { const K = KINDS[SP.k]; let r = scanDry(_o, _dir); if (!r) { const a = assist(AIM.x, AIM.y); if (a) _dir.copy(a).sub(cam.position).normalize() }
    if (VM2.on && !two()) { vm2Fire(); VM2.rv += 14 * K.kick; VM2.fs *= 1.5 } if (fireRound(_o, _dir, _mz)) { G.hits++; G.chain++; G.chainT = 2.6; xh('hit') }
    if (RX.k > 0.3) wake(_mz, _wk.copy(cam.position).addScaledVector(_dir, 12)); muzzleLight(_mz.x, _mz.y - 1.6, _mz.z); VIEW.kick += g.kick * 0.16 * K.kick; VMR.slideT = 0.06; ejectShell(); hudAmmo(); return }
  let h = scan(_o, _dir, true, true);
  if (!h) { const a = assist(AIM.x, AIM.y); if (a) { _dir.copy(a).sub(cam.position).normalize(); h = scan(cam.position, _dir, false, false) } }
  if (!h) scan(_o, aimDir(AIM.x, AIM.y, _dir), false, true, true);  /* a miss: the strike lands on what was under the cursor */
  if (h && !h.e.D.civ) { G.hits++; G.chain++; G.chainT = 2.6; xh('hit') }
  if (RX.k > 0.3) wake(_mz, _wk.copy(cam.position).addScaledVector(_dir, 12));
  /* feel: the recorded shot, flash, light, kick */
  snd('gun', { vol: 0.85, det: 0.05, gap: 0.02 }); snd('tail', { vol: 0.28, delay: 0.02, gap: 0.05, rate: 1.15 });
  if (VM2.on && !two()) vm2Fire();
  if (VM.visible && vmFlash && !VM2.on) { vmFlash.visible = true; vmFlash.userData.t = 0.045; vmFlash.material.rotation = rnd(0, 6.28); { const f = (Math.random() * 16) | 0; FLASHT.offset.set((f % 4) * 0.25, 0.75 - ((f / 4) | 0) * 0.25) } vmFlash.scale.setScalar(0.11);
    const v = VMG[GS.w]; if (v) { v.tip.updateMatrixWorld(true); vmFlash.position.copy(VM.worldToLocal(v.tip.getWorldPosition(_p))) } }
  muzzleLight(_mz.x, _mz.y - 1.6, _mz.z);
  VIEW.kick += g.kick * 0.16; VMR.slideT = 0.06; ejectShell();
  if (Math.random() < 0.5) snd('shell', { vol: 0.16, delay: 0.25, gap: 0.08 });
}
/* is anything worth shooting on this ray? */
function scanDry(o, d) { const c = rayCover3(o, d, 120), t = c ? c.t : 120, h = crookRay(o, d, t); return h || pickStage(o, d, t) || (HELI.on && pickHeli(o, d, t, HIT.k)) }
/* one ray: the crooks' hit zones unless cover, a wall or the ground is closer. Returns the crook hit (or null).
   dry: only report, no hit (the miss pass draws the strike on the surface) */
function scan(o, d, tracerOn, strike, surfaceOnly = false) {
  let stopT = 120, prop = null;
  { const c = rayCover3(o, d, 120); if (c) { stopT = c.t; prop = c.box } }   /* 0.3.0: the nearest solid the round really enters (never through a wall behind low cover) */
  if (d.y < 0) { const tg = -o.y / d.y; if (tg < stopT) { stopT = tg; prop = null } }
  const h = surfaceOnly ? null : crookRay(o, d, stopT);
  /* 0.8.0: a drum, a firebomb, the hoist or a first-aid box, if it's nearer than the man behind it */
  if (!surfaceOnly) { const q = pickStage(o, d, h ? h.t : stopT); if (q) { hitStar(o.x + d.x * q.t, o.y + d.y * q.t, o.z + d.z * q.t); hitStage(q, o, d); if (tracerOn && Math.random() < 0.5) tracer(o, d, q.t); return { e: { D: {} }, stage: true } } }
  /* 0.9.0: the gunship, or a rocket on its way in */
  if (!surfaceOnly && HELI.on) { const q = pickHeli(o, d, h ? h.t : stopT, HIT.k); if (q) { hitStar(o.x + d.x * q.t, o.y + d.y * q.t, o.z + d.z * q.t); hitHeli(q, o, d); if (tracerOn && Math.random() < 0.5) tracer(o, d, q.t); return { e: { D: {} }, stage: true } } }
  if (h) { hitCrook(h, d, 1, 1); if (tracerOn && Math.random() < 0.5) tracer(o, d, h.t); return h }
  if (strike && stopT < 120) {  /* the round reached a surface: a debris kick off cover, dust off the ground */
    const x = o.x + d.x * stopT, y = o.y + d.y * stopT, z = o.z + d.z * stopT;
    if (prop) { sparks(x, y, z, 4, [1, 0.85, 0.55], 6); sparks(x, y, z, 3, [0.55, 0.5, 0.45], 4); dust(x, z, -d.x, -d.z); bulletHit(prop.m || 'metal', x, z) }
    else { dust(x, z, -d.x, -d.z); sparks(x, y + 0.02, z, 3, [0.7, 0.66, 0.6], 4); bulletHit(z < -38 && Math.abs(x) < 6 ? 'wood' : 'stone', x, z, 0.8) }
    if (tracerOn && Math.random() < 0.5) tracer(o, d, stopT) }
  return null;
}
function tracer(o, d, t) { t = Math.min(t, 60); FX.lines.add({ A: [_mz.x, _mz.y, _mz.z], B: [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t], life: 0.05, w: 0.018, c: [1, 0.88, 0.6], slide: true }) }
/* 0.20.0 a laser sight: a red beam from the gun to what the shot would hit, with a dot on it that turns white on a man. With two players each has his own colour */
const _lo = new THREE.Vector3(), _ld = new THREE.Vector3(), _lm = new THREE.Vector3();
function laserSight() { if (G.state !== 'play' || G.paused || P.dead || AIM.out || SCN.on || RX.st === 'cine' || G.fin) return; aimDir(AIM.x, AIM.y, _ld); _lo.copy(cam.position);
  const c = rayCover3(_lo, _ld, 90); let t = c ? c.t : 90; if (_ld.y < 0) t = Math.min(t, -_lo.y / _ld.y); const h = crookRay(_lo, _ld, t); if (h) t = h.t;
  if (showGun()) muzzleWorld(_lm); else _lm.set(two() ? (CUR ? 0.62 : -0.62) : 0.12, -1.02, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(1.3).add(cam.position);
  const x = _lo.x + _ld.x * t, y = _lo.y + _ld.y * t, z = _lo.z + _ld.z * t, col = CUR ? [0.25, 0.5, 1] : [1, 0.14, 0.08];
  FX.lasers.add({ A: [_lm.x, _lm.y, _lm.z], B: [x, y, z], life: CLOCK.h, w: 0.012 + t * 0.0009, c: col, a: 1 }); FX.glow.add({ x: x - _ld.x * 0.1, y: y - _ld.y * 0.1, z: z - _ld.z * 0.1, life: CLOCK.h, s0: 0.1 + t * 0.014, s1: 0.1 + t * 0.014, c: h ? [1, 1, 1] : col, a0: 1, a1: 1 }) }
function startReload() { if (round() || GS.rel > 0 || GS.mag === GUN[GS.w].mag || P.dead) return; GS.rel = GUN[GS.w].reload; if (!two()) vm2Reload(GS.rel); snd('magout', { vol: 0.7 }); snd('magin', { vol: 0.8, delay: GS.rel * 0.55 }); hudAmmo() }
const shotBy = () => { SHOT = CUR; try { fire() } finally { SHOT = -1 } };
function stepGun(dt) {
  if (SCN.on) { if (AIM.fresh) skipScene(); AIM.fresh = G.botShot = false; return }   /* the trigger cuts a camera shot short too */
  if (RX.st === 'cine') { if (AIM.fresh) skipCine(); AIM.fresh = G.botShot = false; return }   /* the trigger cuts the dive short */
  GS.cd -= dt;
  if (GS.rel > 0) { GS.rel -= dt; if (GS.rel <= 0) { GS.rel = 0; GS.mag = GUN[GS.w].mag; snd('rack', { vol: 0.5 }); hudAmmo() } }
  /* semi-auto: one round per pull of the trigger (a fresh press), never on a held button */
  const pull = AIM.fresh || G.botShot; G.botShot = false;
  /* 0.8.1: a click made while the gun is busy is kept for up to 0.35 s and fires the moment it's ready (it used to be thrown away) */
  if (AIM.fresh && !P.dead && (GS.cd > 0 || GS.rel > 0) && performance.now() - (AIM.at || 0) < (GS.rel > 0 ? 350 : 200)) return;
  AIM.fresh = false;
  if (pull && !P.dead && GS.cd <= 0 && GS.rel <= 0) {
    if (round()) { const k = SP.k; shotBy(); GS.cd = KINDS[k].cd }
    else if (GS.mag <= 0) { snd('dryfire', { vol: 0.8, gap: 0.2 }); startReload() }
    else { shotBy(); GS.cd = GUN[GS.w].cd; GS.mag--; hudAmmo(); if (SET.easy && GS.mag === 0) startReload() }
  }
}

// ---------- score, combo, popups, lives ----------
const mult = () => Math.min(8, 1 + Math.floor(G.chain / 6));
function addScore(n) { G.score += n; if (SHOT >= 0) PL[SHOT].score += n; G.scoreDirty = true }
const _hp = new THREE.Vector3();
function headOf(e, up = 0.35) { const b = e.c.zb && e.c.zb.head; if (b) return b.getWorldPosition(_hp).setY(_hp.y + up); return _hp.set(e.x, e.y + 2, e.z) }
crookHooks({
  onKill(e, z, p) { if (G.state !== 'play') return; G.kills++; const hs = z === 'head'; if (hs) G.hs++; const m = e.D.boss ? 1 : mult(), pts = Math.round(e.D.score * (hs ? 1.5 : 1)) * m; addScore(pts); earn(hs ? 2 : 1); if (reflexOn()) { RX.kills++; addScore(pts) } if (!e.D.boss) { kitFrom(e); countKill(e, G.phase === 'stop' && (crooksLeft() > 0 || G.acts.length > 0 || (G.stopNode && G.beat + 1 < G.stopNode.stop.beats.length))) }   /* the boss's bounty is flat, never combo-multiplied */
    pop('+' + pts + (hs ? ' Headshot' : ''), hs ? 'hs' : ''); xh('kill'); if (e.D.mid) midDown(e); else if (e.D.boss) bossDown(e) },
  onHit(e, z, p) { if (e.D.boss) { G.hpDirty = true; bossHit();
    /* 0.8.0: at half health the boss loses his temper: quicker on the trigger, and the rest of his crew pile in */
    const b = G.stopNode && G.stopNode.stop.beats[G.beat]; if (!e.rage && e.hp > 0 && e.hp < e.max * 0.5) { e.rage = true; e.D = Object.assign({}, e.D, { tell: 1.0 }); shake(0.3); snd('radio', { vol: 0.6 }); if (b && b.rage) for (const a of b.rage) G.acts.push(Object.assign({}, a, { t: G.beatT + a.t })); G.acts.sort((x, y) => x.t - y.t) } } },
  onDisarm(e) { if (G.state !== 'play') return; G.disarms++; const pts = 1000 * mult(); addScore(pts); earn(2); if (reflexOn()) { RX.kills++; addScore(pts) } pop('+' + pts + (e.D.alien ? ' Stunned' : ' Disarm'), 'big'); xh('kill'); snd('ping', { vol: 0.5 }) },
  onJuggle(e, n, p) { if (G.state !== 'play') return; const pts = 100 * n; addScore(pts); pop('+' + pts + ' Juggle \u00d7' + n, 'jg') },
  onCivilian(e) { loseLife(true); banner('Civilian Down', 'Hold Your Fire') },
  onSaved(e) { if (G.state !== 'play') return; addScore(500); pop('+500 Civilian Safe', 'big') },
  onThrow(p) { if (G.state === 'play') throwBottle(p, SET.easy ? 2.4 : SET.hard ? 1.35 : 1.6) },
  onHandBottle(p) { handBottle(p) },
  onHatch(id) { openHatch(id) },
  onDoor(id) { snd('click', { vol: 0.35, gap: 0.1 }); return openDoor(id) },
  onShot(e) { loseLife(false, e) },
  onGlass(i, e) { smashSky(i, e.x, e.z); snd('skylight', { vol: 0.95, x: e.x, z: e.z, gap: 0.05 }); shake(0.1) }
});
/* 0.12.0: a powered round goes in: the gun's lights, its flash and the ammo row take its colour, and the magazine under it is full */
function tintGun(k) { const V = VM2; if (!V.on || CUR) return; const c = k ? KINDS[k].c : null; for (const m of V.em) c ? m.emissive.setRGB(c[0] * 3, c[1] * 3, c[2] * 3) : m.emissive.setScalar(1);
  c ? V.glow.material.color.setRGB(...c) : V.glow.material.color.set(0xff8a30); c ? V.light.color.setRGB(...c) : V.light.color.set(0xffa050); for (const p of V.cone.children) c ? p.material.color.setRGB(...c.map(v => 0.35 + v * 0.65)) : p.material.color.set(0xffffff) }
roundHooks({
  onLoad(k) { ROWN = CUR; GS.rel = 0; GS.mag = GUN[GS.w].mag; GS.cd = 0.12; tintGun(k); hudAmmo(); G.known = G.known || {}; if (!G.known[k]) { G.known[k] = 1; banner(KINDS[k].name, KINDS[k].say) } else pop(KINDS[k].name, 'big') },   /* the big title only the first time each one is met */
  onEmpty() { tintGun(null); GS.mag = GUN[GS.w].mag; GS.rel = 0; snd('rack', { vol: 0.5, delay: 0.1 }); hudAmmo() },
  onMulti(k, n) { if (G.state !== 'play') return; const pts = 500 * n; addScore(pts); pop('+' + pts + ' ' + KINDS[k].name + ' \u00d7' + n, 'big') }
});
/* 0.8.0: what the stage pays */
stageHooks({
  onSaucer(k) { if (G.state !== 'play') return; const pts = (k === 'down' ? 2500 : 1500) * mult(); addScore(pts); earn(2); pop('+' + pts + (k === 'down' ? ' Saucer Down' : ' Beam Broken'), 'big'); xh('kill') },
  onScreen() { if (G.state !== 'play') return; addScore(200); pop('+200 Screen') },
  onBlast(it, n) { if (G.state !== 'play') return; if (it.kind === 'boat') G.acts = G.acts.filter(a => Math.abs(a.to[0] - it.x) > 3); /* the men still below on a sunk boat go down with it */ if (n > 1 || n && (it.kind === 'steam' || it.kind === 'boat')) { const pts = 500 * n; addScore(pts); if (it.kind === 'steam' || it.kind === 'boat') earn(n); pop('+' + pts + (it.kind === 'load' ? ' Drop' : it.kind === 'steam' ? ' Steam' : it.kind === 'boat' ? ' Boat Sunk' : ' Blast') + ' \u00d7' + n, 'big') } },
  onBottle(n, hand) { if (G.state !== 'play') return; const pts = (hand ? 1000 : 500) * mult(); addScore(pts); earn(1); pop('+' + pts + ' Firebomb', 'big') },
  onMed() { if (G.state !== 'play') return; if (P.lives < P.max) heal('+1 Badge'); else { addScore(2000); pop('+2000 First Aid', 'big') } },
  onBurn() { loseLife(false) }
});
/* 0.9.0: what the gunship pays and costs */
heliHooks({
  onHit(e) { G.hpDirty = true; bossHit(); const b = LVL.id === 'point' && G.stopNode && G.stopNode.stop.beats[G.beat]; if (b && b.rage && e && !e.rage && e.hp > 0 && e.hp < e.max * 0.5) { e.rage = true; for (const a of b.rage) G.acts.push(Object.assign({}, a, { t: G.beatT + a.t })); G.acts.sort((x, y) => x.t - y.t) } },
  onBreak(k) { if (G.state !== 'play') return; const pts = 1000 * mult(); addScore(pts); pop('+' + pts + (k === 'shut' ? ' Port Shut' : k === 'stopped' ? ' Charge Stopped' : k === 'orb' ? ' Orb Broken' : k === 'case' ? ' Pulse Broken' : ' Gun Jammed'), 'big'); xh('kill'); earn(3); const s = Math.random() < 0.5 ? -1 : 1; if (lowest() <= 2 && G.kitBoss !== (HELI.rage ? 2 : 1)) { const o = medKit(); if (o && dropKit(o, VIEW.x + s * 3.4, 0.6, VIEW.z - 9)) G.kitBoss = HELI.rage ? 2 : 1 } },
  onRocket() { if (G.state !== 'play') return; const pts = 500 * mult(); addScore(pts); pop('+' + pts + ' Rocket', 'big'); earn(2) },
  onBare(i, t = 'Shield Down', s = 'Shoot The Head') { if (G.state !== 'play') return; addScore(2000); pop('+2000 ' + t, 'big'); banner(t, s) },
  onPart(t, s) { snd('radio', { vol: 0.6 }); banner(t, s, true); if (lowest() <= 2 && !ST.kit) { const o = medKit(); o && dropKit(o, VIEW.x + (Math.random() < 0.5 ? -3.2 : 3.2), 0.6, VIEW.z - 9) } },
  onShield(i) { snd('radio', { vol: 0.6 }); banner(i === 2 ? 'White Shield' : 'Violet Shield', 'Find Its Lamp') },
  onRage() { snd('radio', { vol: 0.6 }); banner(HELI.e.D.truck ? 'Back Doors Open' : 'Engines Burning', HELI.e.D.truck ? 'Crew Coming Out' : 'Finish It') },
  onShot() { loseLife(false) }, onRocketHit() { loseLife(false) },
  onDown(e) { if (G.state !== 'play') return; G.kills++; addScore(e.D.score + 10000); pop('+' + (e.D.score + 10000).toLocaleString() + (e.D.label ? ' ' + e.D.label : e.D.truck ? ' Truck' : ' Gunship'), 'big'); xh('kill'); G.boss = null; G.phase = 'done'; G.acts.length = 0; giveUp(); $('boss').classList.remove('on'); banner('Boss Down', '+' + (e.D.score + 10000).toLocaleString()) },
  onCrash() { finish(2.6) }
});
/* 0.10.0 staying alive (Jacob: "more ways to regenerate health, not too much but enough ... in proportion to hits"). Takedowns earn a lost badge back
   (9 points: a kill 1, a headshot or disarm 2), and each further badge lost makes that a third quicker; a stop cleared without a hit gives one back;
   and down to the last two, one man per stop drops a field kit. The same clean shooting fills the Reflex meter */
function heal(t) { if (P.lives >= P.max || P.dead) return; P.lives++; G.healed = (G.healed || 0) + 1; G.hpDirty = true; pop(t, 'hl'); snd('ping', { vol: 0.5, rate: 0.8 }) }
function earn(n) { if (G.state !== 'play' || P.dead) return; if (charge(n, SET.easy)) { snd('dcharge', { vol: 0.5, rate: 1.2 }); pop('Reflex Ready', 'rx') }
  const miss = P.max - P.lives; if (!miss) { P.heal = 0; return } P.heal += n * (1 + (miss - 1) / 3) / (SET.easy ? 7 : SET.hard ? 12 : 9); if (P.heal >= 1) { P.heal = 0; heal('Badge Restored') } G.hpDirty = true }
/* every fifth hit on a boss counts as a takedown */
function bossHit() { G.bossN = (G.bossN || 0) + 1; if (G.bossN % 5 === 0) earn(1); const s = Math.random() < 0.5 ? -1 : 1; countBoss(VIEW.x + s * 3.2, 0.8, VIEW.z - 9) }
const lowest = () => Math.min(...PL.filter((p, i) => up(i)).map(p => p.lives), 9);
function kitFrom(e) { if (lowest() > 2 || G.kitStop === G.stop || G.phase !== 'stop' || ST.kit) return; const o = medKit(); if (o && dropKit(o, e.x, (e.y || 0) + 1.2, e.z)) G.kitStop = G.stop }
/* the men who are up and in view, for the dive */
const upMen = () => CR.filter(e => e.alive && !e.D.civ && e.state !== 'wait' && e.state !== 'gone' && e.c.spine);
function dive(by) { if (!(RX.m >= 1) || SCN.on || reflexOn() || allDown() || G.phase === 'done' || LIFTS.some(l => l.t >= 0 && l.t < 90)) return false; const men = upMen(), h = HELI.on && HELI.st !== 'down'; if (!men.length && !h) return false;
  if (h) men.push(HELI.e);
  if (!startReflex(men, cam.position, { x: VIEW.lx, z: VIEW.lz }, by, SET.easy, LVL.id === 'line' ? roomAt : LVL.id === 'visit' ? roomAt5 : LVL.id === 'point' ? roomAt4 : null, LVL.id === 'line' && G.stop === 5 || LVL.id === 'harbor' && G.stop === 5 ? 2.05 : 0)) return false; each(() => { GS.rel = 0; GS.mag = GUN[GS.w].mag; hudAmmo() }); G.dives = (G.dives || 0) + 1; if (G.dives === 1) banner('Reflex', 'Time Slows, Your Gun Does Not'); return true }
/* outnumbered: two or more in view and one of them well into his aim; or the boss about to fire */
function stepDive() { if (RX.st === 'fp' && CLOCK.f % 6 === 0) { RX.seen = upMen().filter(seen); RX.vis = RX.seen.length > 0 || (HELI.on && HELI.st !== 'down') || bottlesUp() > 0 || !!ST.kit }
  if (RX.m < 1) RX.wait = 0; else if (G.phase === 'stop' && !reflexOn()) RX.wait = (RX.wait || 0) + (CLOCK.sd || 0);   /* the longer it has been ready, the less it takes */
  if (RX.m < 1 || reflexOn() || G.phase !== 'stop' || (CLOCK.f & 7)) return; if (HELI.on && HELI.ring > 0.75 && HELI.n > 2) { dive(null); return } const men = upMen(), a = men.find(e => e.state === 'aim' && e.aimT / e.D.tell > (e.D.boss ? 0.75 : Math.max(0.12, 0.6 - RX.wait * 0.08))); if (!a) return; if (a.D.boss || men.filter(seen).length >= 2) dive(null) }
/* with two on the street the crooks share their shots out, one each in turn; a civilian costs the one who hit him */
function loseLife(civ, by) { if (SCN.on || G.fin) return; if (!two()) { hurt(civ, by); return } const L = [0, 1].filter(up); if (!L.length) return; as(civ && SHOT >= 0 && up(SHOT) ? SHOT : L[(G.turn = (G.turn || 0) + 1) % L.length], () => hurt(civ, by)) }
function hurt(civ, by) {
  if (G.state !== 'play' || P.dead || G.phase === 'done') return; if (!civ && P.inv > 0) return; if (!civ && (reflexOn() || dive(by))) return;
  P.lives--; G.lost++; G.stopTaken++; G.chain = 0; G.chainT = 0; P.inv = SET.easy ? 2.0 : 1.2; G.hpDirty = true;
  /* 0.3.0: no red screen. The glass cracks at one screen edge (a different spot each time), with the recorded hit and a glass crack */
  { const h = $('hurt'), k = (G.lost * 5 + 2) % 8, X = [0.02, 0.5, 0.98, 0.98, 0.98, 0.5, 0.02, 0.02][k], Y = [0.08, 0.04, 0.08, 0.5, 0.92, 0.96, 0.92, 0.5][k], sz = Math.min(innerWidth, innerHeight) * 0.34;
    h.style.left = (X * innerWidth - sz / 2) + 'px'; h.style.top = (Y * innerHeight - sz / 2) + 'px'; h.style.transform = 'rotate(' + (k * 47) + 'deg)';
    h.classList.remove('on'); void h.offsetWidth; h.classList.add('on') }
  snd('hurt', { vol: 0.8, gap: 0.2 }); snd('hitglass' + (1 + (G.lost & 1)), { vol: 0.55, gap: 0.2 }); shake(0.3);
  if (P.lives <= 0) { P.lives = 0; P.dead = true; AIM.down = false; if (allDown()) later(1.1, () => { if (G.state === 'play' && allDown() && !G.fin) contScreen() }); else { P.cont = 9.99; hudAmmo(); as(1 - CUR, hudAmmo) } }
}
function midDown(e) { G.boss = null; $('boss').classList.remove('on'); shotCam(e.x, e.z, 0.9); snd('sub', { vol: 0.6 }); each(() => { P.heal = 0; heal('Badge Restored') }) }
function bossDown(e) {
  G.boss = null; G.phase = 'done'; G.acts.length = 0; $('boss').classList.remove('on'); shotCam(e.x, e.z, 1.4); addScore(10000); banner('Boss Down', '+10,000');
  /* the rest of his crew give up on the spot */
  giveUp();
  finish(2.6);
}
function giveUp() { for (const o of CR) if (o.alive && !o.D.civ) { o.alive = false; o.state = 'surrender'; o.t = 0; o.aimT = 0; play(o.c, 'hands', { once: true, fade: 0.1 }) } }
/* 0.3.0 (genre rule): the score popup is a short line in a stack under the score, about 0.9 s, never at the crook. Newest on top, four at most */
function pop(text, cls = '') { const box = $('pops'), d = document.createElement('div'); d.className = 'pop ' + cls; d.textContent = text.replace(/^\+(\d{4,})/, (_, n) => '+' + (+n).toLocaleString()); box.prepend(d); while (box.children.length > (performance.now() - banT < 2300 ? HELI.on ? 1 : 2 : 4)) box.lastChild.remove(); setTimeout(() => d.remove(), 900) }
const xhT = [0, 0]; function xh(c) { const i = SHOT < 0 ? CUR : SHOT, el = $(i ? 'xh2' : 'xh'); el.classList.remove('hit', 'kill'); el.classList.add(c); xhT[i] = c === 'kill' ? 0.16 : 0.07 }

// ---------- the director: the rail moves, stops, and each stop runs its beats. A beat is a script of acts (levels.js) ----------
const _r = {};
const MET = new Set();
function reveal(R) { G.rev = null; MET.add(LVL.id); if (!startScene('boss', R, LVL.ox || 0)) return; snd(R.snd[0], { vol: R.snd[1] }); snd('sub', { vol: 0.5, gap: 0 }); later(R.say, () => { if (G.state === 'play' && G.boss) banner(LVL.boss.name, LVL.boss.sub) }) }
function startBeat(i) {
  const b = G.stopNode.stop.beats[i]; G.beat = i; G.beatT = 0; G.acts = b.acts.slice().sort((a, c) => a.t - c.t); G.evs = (b.ev || []).slice(); G.goal = Math.max(G.s, G.stopNode.s + (b.go || 0));   /* go: metres past the stop the cop has pushed up to by this beat */
  if (b.surge) { SP.left = 1; banner('Heavy Wave', 'Watch For Powered Rounds', true); snd('dalert', { vol: 0.4 }) }
  if (b.mid) { banner(b.mid.name, b.mid.sub, true); snd('dalert', { vol: 0.4 }); $('bossN').textContent = b.mid.name; shake(0.2) }
  if (b.boss) { const B = LVL.boss || { name: 'Boss', sub: '' }; snd('dalert', { vol: 0.4 }); music('boss'); $('bossN').textContent = B.name;
    /* his entrance plays once a visit: after a lost fight he is simply there */
    if (LVL.reveal && !MET.has(LVL.id)) G.rev = LVL.reveal; else { banner(B.name, B.sub, true); shake(0.3) } }
}
/* 0.16.0: a radio message: a small plate with the text, no voice, up for as long as it takes to read */
function radio(t) { if (!t) return; let el = $('rad'); if (!el) { el = document.createElement('div'); el.id = 'rad'; el.innerHTML = '<b>Radio</b><span></span>'; $('hud').append(el) } el.lastChild.textContent = t.replace(/^Dispatch: /, ''); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); snd('radio', { vol: 0.5, gap: 0.5 }) }
function startStop(ni) {
  G.stopNode = ROUTE[ni]; G.phase = 'stop'; G.stop = STOPS.indexOf(ni); G.stopTaken = 0;
  $('stL').textContent = 'Stop ' + (G.stop + 1) + ' Of ' + STOPS.length; $('st').textContent = G.stopNode.stop.name;
  banner(G.stopNode.stop.name, 'Stop ' + (G.stop + 1)); post(G.stopNode.stop.name); startBeat(0); radio(G.stopNode.stop.radio);
}
/* 0.13.0: which way? Two boards, left and right: a shot in either half of the screen picks that one. Nobody shoots back. No answer in 7 s: the way he didn't go last time */
const FORKT = 7, wayKey = () => 'sb_way_' + LVL.id;
function otherWay() { try { return localStorage.getItem(wayKey()) === '0' ? 1 : 0 } catch (e) { return 0 } }
function startFork() { G.phase = 'fork'; G.forkT = 0; FORKS.forEach((f, i) => { const el = $('fork' + i); el.querySelector('b').textContent = f.name; el.querySelector('span').textContent = f.sub }); $('fork').classList.add('on'); snd('radio', { vol: 0.5 }) }
function pickWay(i) { if (G.phase !== 'fork') return; const name = FORKS[i].name; try { if (!G.bot && !G.manual) localStorage.setItem(wayKey(), String(i)) } catch (e) {} setRoute(LVL, i); G.forked = true; { const nx = ROUTE[FORKI + 1]; G.vw = nx && nx.look || null } G.way = i; G.phase = 'move'; G.moveT0 = CLOCK.t; $('fork').classList.remove('on'); $('st').textContent = name; $('stL').textContent = 'Route'; snd('ping', { vol: 0.5 }) }
/* civilians still on the scene when a beat clears run off to safety (a hostage is freed) */
function freeCivilians() { for (const e of CR) if (e.alive && e.D.civ && e.state === 'cower') { if (!e.a.away) e.a.away = [e.x + (e.x < VIEW.x ? -10 : 10), e.z + 4]; e.t = 1e3; e.a = Object.assign({}, e.a, { hold: 0 }) } }
/* 0.8.13 (Jacob: feels slow when moving): metres a second between fights (was 6) and pushing up during one (was 1.7) */
const RUN = 8, PUSH = 3;
function stepDirector(dt) {
  const ride = LVL.id === 'tower' && stepTower(dt, VIEW.z), held = (LVL.id === 'line' ? stepLine(dt, VIEW.z) : LVL.id === 'visit' ? stepVisit(dt, VIEW.z) : LVL.id === 'point' && stepPoint(dt, VIEW.z)) || SCN.on;   /* a lift is carrying him, or a camera shot is on: the rail waits */
  if (ride) { const i = LIFTS.findIndex(l => l.t >= 0 && l.t < 90), k = clamp((LIFTS[i].t - 1) / 2.5, 0, 1), n = Math.round(i ? 41 + k * 7 : 1 + k * 40), t = n >= 48 ? 'Roof' : 'Floor ' + n; if ($('st').textContent !== t) { $('st').textContent = t; $('stL').textContent = 'Going Up' } }
  if (G.phase === 'move') {
    const next = ROUTE[STOPS[G.stop + 1]], split = FORKS && !G.forked && ROUTE.indexOf(next) > FORKI, goal = split ? ROUTE[FORKI].s : next ? next.s : ROUTE_LEN;
    /* 0.8.0: ambushes on the move: a route point with amb sends men out as the cop passes; he slows to a walk and holds up 1.5 m on until they're down */
    if (G.ambI === undefined) G.ambI = 0; for (; G.ambI < ROUTE.length && ROUTE[G.ambI].s <= G.s + 0.01; G.ambI++) { const n = ROUTE[G.ambI]; if (n.amb) { G.amb = { s: n.s, look: n.look, t: 0 }; G.ambA = n.amb.slice() } G.vw = !n.amb && n.look || null; G.cap = n.sp || 99; if (n.thud) { shake(n.thud === true ? 0.1 : n.thud); snd('land', { vol: 0.7, gap: 0.2 }) } }   /* 0.13.0: a point can carry its own view, for walks past a blank wall */
    let cap = Math.min(RUN, G.cap || 99);   /* sp on a route point: how fast he goes from there (up a ladder, over a gap) */ if (G.amb) { G.amb.t += dt; while (G.ambA.length && G.ambA[0].t <= G.amb.t) spawnCrook(G.ambA.shift()); if (!G.ambA.length && crooksLeft() === 0) { G.amb = null; G.moveT0 = CLOCK.t } else cap = 2.2 * clamp((G.amb.s + 1.5 - G.s) / 0.6, 0, 1) }
    if (held) { cap = 0; G.sp = 0 }
    if (LVL.id === 'tower') { if (ride) { cap = 0; G.sp = 0 } else for (const l of LIFTS) { const d = VIEW.z - (l.zIn - 1.15); if (l.t < 0 && d > -0.1) cap = Math.min(cap, Math.max(0.8, d * 2.4)) } }   /* he slows to step into a lift */
    const left = goal - G.s, want = Math.min(cap, RUN * clamp(Math.min(left / 2, (CLOCK.t - G.moveT0) / (G.stop < 0 ? 0.7 : 0.18)), G.stop < 0 ? 0.04 : 0.2, 1)); G.sp = (G.sp || 0) + (want - (G.sp || 0)) * Math.min(1, dt * 9); const sp = G.sp; G.speedK = sp / 5.2;
    G.s = Math.min(goal, G.s + sp * dt); VIEW.bob += dt * sp * 1.5;
    if (G.s >= goal - 0.02 && !G.amb) { if (split) startFork(); else if (next) startStop(ROUTE.indexOf(next)); else finish(0.1) }
  } else if (G.phase === 'stop') {
    /* pushing up during a fight: a steady walk to the beat's mark */
    { const l = G.goal - G.s, sp = allDown() ? 0 : Math.min(PUSH, l * 2.2 + 0.02); if (l > 0.01) { G.s = Math.min(G.goal, G.s + sp * dt); VIEW.bob += dt * sp * 1.7 } G.speedK += ((l > 0.05 ? sp / 5.2 * 1.4 : 0) - G.speedK) * Math.min(1, dt * 5); G.sp = 0 }
    while (G.evs && G.evs.length && G.evs[0].t <= G.beatT) { const v = G.evs.shift(); if (v.k === 'van') sendMover('van'); else if (/^train2/.test(v.k)) trainEvent(v.k); else if (LVL.id === 'visit') visitEvent(v.k); else if (LVL.id === 'point') pointEvent(v.k) }
    if (G.rev && !reflexOn() && !allDown()) reveal(G.rev);   /* a dive still running is let finish first */
    if (!allDown() && !G.rev) { G.beatT += dt;
      /* the acts come on cue (0.5 s after the camera settles on the beat) */
      while (G.acts.length && G.acts[0].t + 0.5 <= G.beatT) { const a = G.acts.shift(), e = a.k === 'heli' ? startHeli(SET.easy) : a.k === 'truck' ? startTruck(SET.easy) : a.k === 'overseer' ? startOverseer(SET.easy) : a.k === 'chairman' ? startChairman(SET.easy) : spawnCrook(a); if (a.k === 'boss' || a.k === 'heli' || a.k === 'truck' || a.k === 'heavy' || a.k === 'warden' || a.k === 'overseer' || a.k === 'chairman') { G.boss = e; $('boss').classList.add('on'); G.hpDirty = true } } }
    if (!G.acts.length && crooksLeft() === 0 && !G.boss && !bottlesUp()) {
      freeCivilians();
      if (G.beat + 1 < G.stopNode.stop.beats.length) { G.phase = 'gap'; G.gapT = 0.5 }
      else { const bonus = 1000 * (G.stop + 1) + (G.stopTaken === 0 ? 2000 : 0); addScore(bonus); if (G.stopTaken === 0) each(() => heal('Flawless: Badge Restored')); banner(G.stopTaken === 0 ? 'Flawless' : 'Clear', '+' + bonus.toLocaleString()); snd('radio', { vol: 0.5 });
        if (G.stop === STOPS.length - 1) finish(1.8); else { G.phase = 'move'; G.moveT0 = CLOCK.t; G.stopNode = null } }
    }
  } else if (G.phase === 'fork') { G.forkT += dt; G.sp = 0; G.speedK *= Math.exp(-dt * 8); const left = Math.max(0, FORKT - G.forkT); $('forkI').style.width = (left / FORKT * 100) + '%'; if (!left || G.bot && G.forkT > 0.8) pickWay(G.bot ? G.botWay ?? (Math.random() * 2 | 0) : otherWay())
  } else if (G.phase === 'gap') { if ((G.gapT -= dt) <= 0) { G.phase = 'stop'; startBeat(G.beat + 1) } }
  routeAt(G.s, _r); VIEW.x = _r.x; VIEW.z = _r.z; VIEW.y = _r.y; RX.fy = _r.y; VIEW.tx += (_r.tx - VIEW.tx) * Math.min(1, dt * 4); VIEW.tz += (_r.tz - VIEW.tz) * Math.min(1, dt * 4);
  for (const p of PL) { p.x = VIEW.x; p.z = VIEW.z }
}

// ---------- states ----------
/* warn: the striped warning plate, for a heavy wave or a boss */
let banT = -1e9;   /* while a banner is up only two pop-ups fit above it */
function banner(t, s = '', warn = false) { banT = performance.now(); { const box = $('pops'); while (box.children.length > (HELI.on ? 1 : 2)) box.lastChild.remove() } $('msg').classList.toggle('warn', warn); $('msgT').textContent = t; $('msgS').textContent = s; const m = $('msg'); m.classList.remove('on'); void m.offsetWidth; m.classList.add('on') }
const post = cap => { if (SHOWCASE) try { parent.postMessage({ jssCap: cap }, '*') } catch (e) {} };
export function start(li = 0) { return startLevel(li, true) }
/* load (the first time) and enter an episode. fresh: a new run (score and stats reset); otherwise the run carries on */
const lvLoad = li => { const L = LEVELS[li]; if (!L || !L.build) return Promise.resolve(); if (!L.ready) { if (li) loadBegin(L.id); L.ready = L.build().then(r => { if (li) loadEnd(); return r }, e => { L.ready = null; throw e }) } return L.ready };
const paint = (ms = 40) => new Promise(r => setTimeout(r, ms));
/* a load that fails says so and offers another go, instead of a loading screen that never ends */
function loadFailed(again) { $('errB').onclick = () => { $('err').classList.remove('on'); again() }; $('err').classList.add('on') }
async function startLevel(li, fresh) {
  const L = LEVELS[li]; if (!L) return; G.lv = li;
  if (L.build && (!LV.all[L.id] || (li > 0 && !L.warmed))) { const slow = !LV.all[L.id]; G.state = 'load'; fadeTo(1, L.full || L.name, true); bar(LOAD.k * 0.75);
    try { await lvLoad(li) } catch (e) { console.error('episode', e); /* a pair stays a pair, with their guns, when they try again */ const duo = PL[1].on, out = PL[0].out, d1 = CAB ? CAB.dev[1] : null, pi = PADS.idx; toTitle(); loadFailed(() => { if (!fresh) { PL[1].on = G.duo = duo; PL[0].out = out; if (CAB && duo) CAB.dev[1] = d1; PADS.idx = pi } startLevel(li, fresh) }); return }
    if (G.state !== 'load') return; bar(0.75, 'Getting Ready'); await paint(slow ? 260 : 60) }
  endScene(false); $('roll').classList.remove('on'); G.fin = false; G.tEnd = 0; resetStage(); resetHeli();   /* what burned in the last episode goes out before its world is put away */
  const moved = LV.cur !== L.id; useLevel(L.id); ST.lv = L.id; resetTower(); resetLine(); resetVisit(); resetPoint(); dayLook(); setRoute(L);
  if (li > 0 && !L.warmed) { L.warmed = true; await warmLevel(L); bar(1, 'Ready'); await paint(180) }
  clearCrooks(); clearFX(); clearLater(); resetDoors(); resetStage(); if (LVL.id === 'point') resetPoint(); resetRounds(fresh); if (fresh) tintGun(null); G.amb = null; VIEW.vw = null; G.vw = null; G.ambA = []; G.ambI = 0; G.goal = 0; G.evs = []; G.sp = 0;
  if (fresh) { PL[0].on = true; PL[1].on = !!G.duo; for (const p of PL) p.score = 0; ROWN = 0 }
  for (const p of PL) Object.assign(p, { x: ROUTE[0].p[0], z: ROUTE[0].p[1], lives: p.max, inv: 1.2, dead: false, heal: 0, cont: 0 }); if (fresh) PL[0].out = false; else if (PL[0].out && two()) Object.assign(PL[0], { dead: true, lives: 0 });   /* player 1 walked away: he stays out until he presses Start */ duoLook(); const m0 = fresh ? 0 : RX.m; resetReflex(); RX.m = m0; G.kitStop = -1; G.kitBoss = 0; G.bossN = 0;
  if (fresh) Object.assign(G, { score: 0, maxMult: 1, shots: 0, hits: 0, hs: 0, kills: 0, disarms: 0, lost: 0, conts: 0, healed: 0, dives: 0, t0: CLOCK.t, runFrom: li });
  Object.assign(G, { state: 'play', chain: 0, chainT: 0, stop: -1, beat: -1, phase: 'move', rev: null, s: 0, acts: [], beatT: 0, stopTaken: 0, boss: null, paused: false, moveT0: CLOCK.t, speedK: 0, stopNode: null, scoreDirty: true, hpDirty: true,
    lv0: { score: G.score, kills: G.kills, hs: G.hs, disarms: G.disarms, shots: G.shots, hits: G.hits, lost: G.lost, conts: G.conts, t: CLOCK.t } });
  G.forked = false; $('fork').classList.remove('on'); $('rad') && $('rad').classList.remove('on'); routeAt(0, _r); VIEW.x = _r.x; VIEW.z = _r.z; VIEW.y = RX.fy = 0; VIEW.tx = _r.tx; VIEW.tz = _r.tz; VIEW.lx = VIEW.x + _r.tx * 12; VIEW.ly = 1.5; VIEW.lz = VIEW.z + _r.tz * 12;
  if (moved) { cam.position.set(VIEW.x, EYE, VIEW.z); cam.lookAt(VIEW.lx, VIEW.ly, VIEW.lz); cam.updateMatrixWorld(); readyShaders(); R.shadowMap.needsUpdate = true }
  $('stL').textContent = L.place; $('st').textContent = L.time; for (const i of [1, 0]) as(i, () => setGun('pistol')); for (const id of ['title', 'end', 'cont', 'pause', 'tally', 'err']) $(id).classList.remove('on'); $('boss').classList.remove('on');
  $('hud').classList.add('on'); document.body.classList.add('play'); ambience(true); music('fight'); banner(L.name, 'Episode ' + (li + 1) + ' \u00b7 ' + L.place); post(L.place + ', ' + L.time);
  document.documentElement.classList.remove('sc-wait'); hud(true); fadeTo(0); startScene('open', L.open, L.ox || 0, () => { G.lv0.t = G.moveT0 = CLOCK.t; G.sp = 0 });   /* his time counts from when he can move */
}
/* 0.9.0: an episode loaded after boot gets the same hidden first draw as the first one: every mesh and door once, so nothing stalls mid-fight */
/* 0.11.0: shaders depend on where they draw. The world goes into the picture's own buffer, so they are readied for that: they used to be readied for the screen, never used, and built again on the first draw */
function readyShaders() { R.setRenderTarget(POST.rt ? POST.rt() : null); R.compile(S, cam); R.setRenderTarget(null) }
/* the first real draw, a slice of the scene at a time, so the bar keeps moving while the graphics card builds its shaders. A slice is hidden by its layer, which leaves its children and the lights alone */
async function drawSlices(all, from, to, n = 16) { const mask = all.map(o => o.layers.mask); for (const o of all) o.layers.mask = 0; await paint(20); readyShaders();
  /* the card builds the shaders side by side: count the finished ones, so the bar shows that wait too */
  { const p = R.info.programs, t0 = performance.now(), mid = from + (to - from) * 0.6; for (;;) { let r = 0; for (const q of p) if (q.isReady()) r++; bar(from + (mid - from) * r / Math.max(1, p.length), 'Getting Ready'); if (r >= p.length || performance.now() - t0 > 20000) break; await paint(30) } from = mid }
  for (let i = 0; i < n; i++) { const a = Math.floor(all.length * i / n), b = Math.floor(all.length * (i + 1) / n); for (let q = a; q < b; q++) all[q].layers.mask = mask[q]; R.shadowMap.needsUpdate = true; draw(); for (let q = a; q < b; q++) all[q].layers.mask = 0; bar(from + (to - from) * (i + 1) / n, 'Getting Ready'); await paint(0) }
  all.forEach((o, i) => o.layers.mask = mask[i]) }
async function warmLevel(L) { G.warm = true; const root = LV.all[L.id].root, off = [], hid = [], bossOff = [], keep = []; steadyMats(root); if (L.id === 'tower') showAllTower(); if (L.id === 'line') showAllLine(); if (L.id === 'visit') showAllVisit(); if (L.id === 'point') showAllPoint(); const rk = warmRocket(), n = L.route[0].p; rk.position.set(n[0], 1.5, n[1] - 6); S.add(rk);
  const boss = L.id === 'point' ? warmChairman() : L.id === 'visit' ? warmOverseer() : []; for (const b of boss) { b.visible = true; S.add(b); b.traverse(o => { if (o.isMesh) { if (o.frustumCulled) { o.frustumCulled = false; bossOff.push(o) } off.push(o) } }) }
  root.traverse(o => { if ((o.isMesh || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; off.push(o) } if (o.isMesh && !o.visible) { o.visible = true; hid.push(o) } });
  cam.position.set(n[0], EYE, n[1]); cam.lookAt(n[0], 1.5, n[1] - 10); cam.updateMatrixWorld(); warmFX(n[0], 1.5, n[1] - 5); await drawSlices(off, 0.76, 0.98); R.shadowMap.needsUpdate = true; draw();
  for (const b of boss) { S.remove(b); b.visible = false; b.traverse(o => { if (o.isMesh && !bossOff.includes(o)) keep.push(o) }) } for (const o of off) if (!keep.includes(o)) o.frustumCulled = true; for (const o of hid) o.visible = false; clearFX(); FX.rings.clear(); S.remove(rk); resetTower(); resetLine(); resetVisit(); resetPoint(); resetHeli(); if (HELI.o) HELI.o.visible = false; else root.traverse(o => { if (o.name === 'gunship') o.visible = false }); G.warm = false }
function fadeTo(on, text = '', load = false, li = G.lv) { const f = $('fade'); f.classList.toggle('on', !!on); f.classList.toggle('load', load); f.style.backgroundImage = load && LEVELS[G.lv].pic ? 'linear-gradient(rgba(13,27,46,.62),rgba(13,27,46,.82)),url(' + LEVELS[G.lv].pic + ')' : ''; if (on) { $('fadeT').textContent = text; $('fadeL').textContent = text && LEVELS[li].lead || '' } }
/* one bar, two places: the title while the game starts, and the plate between episodes */
function bar(k, say = 'Loading') { for (const q of ['ld', 'fl']) { $(q + 'B').style.transform = `scaleX(${k})`; $(q + 'N').textContent = Math.floor(k * 100) + '%'; $(q + 'S').textContent = say } $('ld').setAttribute('aria-valuenow', Math.floor(k * 100)) }
function contScreen() { G.state = 'cont'; G.contT = 9.99; AIM.down = false; $('cont').classList.add('on'); document.body.classList.remove('play'); if (G.bot) later(1.5, doContinue) }
/* a trigger or a Start button on the countdown: through the coin slot when there is one */
function again(i) { CAB ? CAB.press(i) : doContinue(i) }
/* player i is back on his feet: his own points are halved (the team's score goes down by what he lost) */
function revive(i) { const p = PL[i]; p.out = false; if (i) G.duo = true; p.on = true; p.dead = false; p.lives = p.max; p.heal = 0; p.inv = 2.5; p.cont = 0; as(i, () => setGun('pistol')); G.hpDirty = G.scoreDirty = true; duoLook() }
/* player i steps in: a new man, or one whose countdown was running */
function joinIn(i) { if (G.state === 'cont') { doContinue(i); return } if (G.state !== 'play' || up(i)) return; const p = PL[i], back = p.on && p.dead; if (i) G.duo = true; if (back) { G.conts++; const cut = Math.ceil(p.score / 2); p.score -= cut; G.score = Math.max(0, G.score - cut) } else p.score = 0; revive(i); snd('radio', { vol: 0.6 }); banner('Player ' + (i + 1) + (back ? ' Back In' : ' Joins')) }
function doContinue(i = 0) { if (G.state !== 'cont') return; G.conts++; G.score = Math.floor(G.score * 0.5); PL.forEach(p => p.score = Math.floor(p.score * 0.5)); $('cont').classList.remove('on'); document.body.classList.add('play'); G.state = 'play';
  revive(i); { const o = PL[1 - i]; if (o.on) o.cont = 9.99 }
  /* the crooks lower their guns and start their count again */
  for (const e of CR) if (e.state === 'aim') { e.state = 'ready'; e.aimT = 0; e.cool = rnd(1.2, 1.8); play(e.c, 'idle', { fade: 0.2 }) }
  calmHeli(); banner('Back In', 'Score Halved') }
const tm = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function endScreen(won) {
  if (won) keepBest(); G.state = 'end'; document.body.classList.remove('play'); $('hud').classList.remove('on'); $('cont').classList.remove('on'); AIM.down = false; ambience(false); music(null);
  const acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0, secs = Math.round(CLOCK.t - G.t0);
  const grade = rankOf(acc, G.kills + G.disarms ? (G.hs + G.disarms) / (G.kills + G.disarms) : 0, G.lost, G.conts, won);
  $('eH').textContent = won ? LVL.clear : 'Game Over'; $('eT').textContent = (two() ? 'Team Score ' : 'Final Score ') + G.score.toLocaleString() + duoScore(); $('eR').innerHTML = '<small>Rank</small>' + grade;
  $('eS').innerHTML = [['Takedowns', G.kills], ['Headshots', G.hs], ['Disarms', G.disarms], ['Accuracy', acc + '%'], ['Badges Lost', G.lost], ['Time', tm(secs)]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('end').classList.add('on'); post(won ? LVL.clear : 'Game Over'); snd('stamp', { vol: 0.9, delay: 0.38 }); if (G.bot && SHOWCASE) later(5, start);
  if (!G.bot && !G.manual) later(won ? 1.6 : 1.1, () => { if (G.state === 'end') enterRun(G.score, SET.easy ? 'e' : SET.hard ? 'h' : 'n', G.lv + 1) });
  try { const b = +localStorage.getItem('sb_best') || 0; if (G.score > b) localStorage.setItem('sb_best', G.score) } catch (e) {}
}
/* 0.18.0 the episode is won: the last radio line, the closing shot, then the score. wait: seconds before the shot, for the boss to finish falling. Nothing can hurt him from here on */
function finish(wait) { if (G.fin) return; G.fin = true; G.tEnd = CLOCK.t; G.phase = 'done'; for (const p of PL) if (p.on && p.dead && !p.out) { p.dead = false; p.lives = 1; p.cont = 0; G.hpDirty = true }   /* the boss fell while a man was going down: the episode is still won */ const C = LVL.close, d = C ? C.wait ?? wait : wait;
  if (LVL.outro) later(C ? d + 0.5 : 1.2, () => radio(LVL.outro));
  later(C || !LVL.outro ? d : 5.4, () => { if (G.state !== 'play') return; if (!C) { win(); return } resetReflex(false); startScene('close', LVL.id === 'point' ? caseShot(C) : C, LVL.ox || 0, () => { $('roll').classList.remove('on'); win() }); if (C.roll) later(C.roll, () => { if (SCN.on) $('roll').classList.add('on') }) }) }
function win() { if (G.state !== 'play') return; if (LEVELS[G.lv + 1]) tally(); else endScreen(true) }
/* the rank: accuracy, the share of clean takedowns (headshots and disarms), lives lost, continues */
const rankOf = (acc, clean, lost, conts, won) => { const gp = acc * 0.5 + clean * 100 * 0.3 + Math.max(0, 100 - lost * 20) * 0.2 - conts * 12; return !won ? 'D' : gp >= 62 ? 'S' : gp >= 50 ? 'A' : gp >= 38 ? 'B' : 'C' };
/* 0.12.0: the best rank and score for each episode are kept, and shown on its button */
const ORD = 'DCBAS';
function keepBest() { const a = G.lv0, kills = G.kills - a.kills, dis = G.disarms - a.disarms, shots = G.shots - a.shots, k = rankOf(shots ? Math.round((G.hits - a.hits) / shots * 100) : 0, kills + dis ? (G.hs - a.hs + dis) / (kills + dis) : 0, G.lost - a.lost, G.conts - a.conts, true), pts = G.score - a.score, key = 'sb_ep_' + LVL.id;
  if (G.bot || G.manual) return; try { const o = JSON.parse(localStorage.getItem(key) || '{}'); if (!o.r || ORD.indexOf(k) > ORD.indexOf(o.r)) o.r = k; o.s = Math.max(o.s || 0, pts); localStorage.setItem(key, JSON.stringify(o)) } catch (e) {} showBest() }
function showBest() { LEVELS.forEach((L, i) => { let o = {}; try { o = JSON.parse(localStorage.getItem('sb_ep_' + L.id) || '{}') } catch (e) {} const el = i ? document.querySelector(`[data-lv="${i}"] small`) : $('bPlay').querySelector('small'); if (el) el.textContent = 'Episode ' + (i + 1) + (/^[SABCD]$/.test(o.r) ? ' \u00b7 Best Rank ' + o.r : '') }) }
/* the tally after each episode (its own stats and rank), then the ride on to the next */
function tally() {
  keepBest(); G.state = 'tally'; document.body.classList.remove('play'); $('hud').classList.remove('on'); AIM.down = false; music(null); ambience(false);
  const a = G.lv0, kills = G.kills - a.kills, hs = G.hs - a.hs, dis = G.disarms - a.disarms, shots = G.shots - a.shots, hits = G.hits - a.hits, acc = shots ? Math.round(hits / shots * 100) : 0, secs = Math.round((G.tEnd || CLOCK.t) - a.t), lost = G.lost - a.lost;
  $('tH').textContent = LVL.clear; $('tT').textContent = 'Episode ' + (G.lv + 1) + ' \u00b7 ' + LVL.name + duoScore(); $('tR').innerHTML = '<small>Rank</small>' + rankOf(acc, kills + dis ? (hs + dis) / (kills + dis) : 0, lost, G.conts - a.conts, true);
  $('tS').innerHTML = [['Takedowns', kills], ['Headshots', hs], ['Disarms', dis], ['Accuracy', acc + '%'], ['Badges Lost', lost], ['Time', tm(secs)]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  const N = LEVELS[G.lv + 1]; $('tN').textContent = 'Next \u00b7 Episode ' + (G.lv + 2) + ' \u00b7 ' + N.name;
  setTimeout(() => lvLoad(G.lv + 1).catch(() => {}), 700);   /* the next episode loads while the score is up */
  $('tally').classList.add('on'); post(LVL.clear); G.tallyT = G.bot ? 2.5 : 15; snd('radio', { vol: 0.5, delay: 0.6 }); snd('stamp', { vol: 0.9, delay: 0.38 });
}
function nextLevel() { if (G.state !== 'tally') return; G.state = 'ride'; $('tally').classList.remove('on'); const n = G.lv + 1, N = LEVELS[n];
  fadeTo(1, N.full || N.name, false, n); setTimeout(() => { if (G.state === 'ride') startLevel(n, false) }, N.lead && !G.bot ? 3200 : 900) }
export function pause() { if (G.state !== 'play') return; G.paused = true; AIM.down = false; $('pause').classList.add('on'); document.body.classList.remove('play'); pauseAudio(true); document.documentElement.classList.add('paused') }
export function resume() { G.paused = false; $('pause').classList.remove('on'); document.body.classList.add('play'); pauseAudio(false); document.documentElement.classList.remove('paused'); last = performance.now() }
function toTitle() { $('fork').classList.remove('on'); PADS.idx = -1; document.documentElement.classList.remove('paused'); PL[0].out = false; if (CAB) CAB.release(); endScene(false); $('roll').classList.remove('on'); PL[0].on = true; PL[1].on = G.duo = false; duoLook(); resetReflex(); resetRounds(true); tintGun(null); G.state = 'title'; G.paused = false; clearCrooks(); clearFX(); clearLater(); resetStage(); resetHeli(); resetTower(); resetLine(); resetVisit(); resetPoint(); useLevel(LEVELS[0].id); ST.lv = LEVELS[0].id; dayLook(); setRoute(LEVELS[0]); fadeTo(0); ['pause', 'end', 'cont', 'tally'].forEach(i => $(i).classList.remove('on')); $('hud').classList.remove('on'); $('boss').classList.remove('on'); document.body.classList.remove('play'); ambience(false); music(null); pauseAudio(false); $('title').classList.add('on') }

// ---------- daylight: warm-white sun, sky-blue fill, a hazy sky the colour of the fog; the engine's night torch stays off ----------
function dayLook() {
  const L = LV.all[LV.cur], m = L && L.mood; if (!m || !m.day) return;
  const env = m.env || (LV.cur === 'harbor' ? W.skyEnv : null);
  if (W.hemi) { W.hemi.color.setHex(m.sky || 0xbcd6f2); W.hemi.groundColor.setHex(m.ground || 0x8a7b62) }
  if (W.moon) { W.moon.color.setHex(0xfff0d6); const sc = W.moon.shadow.camera; Object.assign(sc, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 130 }); sc.updateProjectionMatrix(); W.moon.shadow.mapSize.setScalar(TOUCH ? 1024 : 2048); if (W.moon.shadow.map) { W.moon.shadow.map.dispose(); W.moon.shadow.map = null } }
  if (W.torch) { W.torch.visible = false; W.torch.intensity = 0 } if (W.heroL) W.heroL.intensity = 0;
  FARP = LV.cur === 'harbor' || LV.cur === 'tower' ? 220 : 340; cam.far = FARP; cam.updateProjectionMatrix();
  S.background = new THREE.Color(m.fog); S.fog = new THREE.Fog(m.fog, m.near || (env ? 40 : 34), m.far || (env ? 230 : 120)); R.toneMappingExposure = 1.05;
  S.environment = env; W.sunOff = m.sun || undefined; if (m.sunCol && W.moon) W.moon.color.setHex(m.sunCol);
  if (env) { S.environment = env; S.environmentIntensity = m.envK || 0.62; W.moon.color.setHex(m.sunCol || 0xffe6c0); W.moon.shadow.mapSize.setScalar(+(location.search.match(/[?&]sh=(\d+)/) || [])[1] || 3072); W.moon.shadow.bias = -0.0003; W.moon.shadow.normalBias = 0.025; W.sunOff = m.sun || [-20, 26, 16] }
}

// ---------- HUD ----------
let hudN = 0, shT = 1;
function hudAmmo() { if (CUR) { hudAmmo2(); return } const g = GUN[GS.w], el = $('amb'), sp = round(); $('amw').classList.toggle('sp', !!sp);
  if (sp) { const n = KINDS[sp].n; if (el.children.length !== n) el.innerHTML = '<i></i>'.repeat(n); for (let i = 0; i < n; i++) el.children[i].classList.toggle('x', i >= SP.n); $('amw').style.setProperty('--rc', roundCss(sp)); $('amw').classList.remove('empty'); $('wn').textContent = KINDS[sp].name; $('rl').classList.remove('on'); return }
  if (el.children.length !== g.mag) el.innerHTML = '<i></i>'.repeat(g.mag);
  for (let i = 0; i < g.mag; i++) el.children[i].classList.toggle('x', GS.rel > 0 || i >= GS.mag);
  $('amw').classList.toggle('empty', GS.mag === 0); $('wn').textContent = g.name; const dry = GS.mag === 0 && GS.rel <= 0; if (dry) reloadHint(); $('rl').classList.toggle('on', dry) }
/* player 2's row: rounds, and the name of what is loaded */
function hudAmmo2() { const sp = round(), n = sp ? KINDS[sp].n : GUN[GS.w].mag, el = $('amb2'); if (el.children.length !== n) el.innerHTML = '<i></i>'.repeat(n); for (let i = 0; i < n; i++) el.children[i].classList.toggle('x', sp ? i >= SP.n : GS.rel > 0 || i >= GS.mag); $('p2a').classList.toggle('sp', !!sp); if (sp) $('p2a').style.setProperty('--rc', roundCss(sp)); $('wn2').textContent = sp ? KINDS[sp].name : GS.mag === 0 && GS.rel <= 0 ? 'Reload' : GUN[GS.w].name; $('p2a').classList.toggle('empty', !sp && GS.mag === 0) }
const duoScore = () => two() ? ' \u00b7 Player 1 ' + PL[0].score.toLocaleString() + ' \u00b7 Player 2 ' + PL[1].score.toLocaleString() : '';
/* one player's screen or two's: colours, places, whose gun is drawn */
function duoLook() { document.body.classList.toggle('two', two()); document.body.classList.toggle('cab', !!CAB && CAB.set.mode); G.hpDirty = G.scoreDirty = true }
const badges = (el, p) => { if (el.children.length !== p.max) el.innerHTML = '<i></i>'.repeat(p.max); for (let i = 0; i < p.max; i++) { const q = el.children[i]; q.classList.toggle('x', i >= p.lives); q.style.setProperty('--f', i === p.lives ? (p.heal * 100).toFixed(0) + '%' : '0%') } };
/* a partner who is down counts in his own corner while the other fights on */
function stepDuo(dt) { if (!two()) return; for (const [i, id] of [[0, 'ct1'], [1, 'ct2']]) { const p = PL[i]; let t = ''; if (p.dead && p.on) { if (!allDown() && (p.cont -= dt) <= 0) { p.cont = 0; if (i) { p.on = G.duo = false; duoLook() } else p.out = true } t = p.cont > 0 ? 'Continue? ' + Math.floor(p.cont) : 'Press Start' } const el = $(id); if (el.textContent !== t) el.textContent = t } }
/* the way to reload with what is in the player's hand */
function reloadHint() { const t = TOUCH ? 'Tap The Edge Of The Screen' : PADS.on ? (window.JSSPAD && JSSPAD.ps ? 'Press Square' : 'Press X') : SET.lg ? 'Shoot Off The Screen' : 'Right Click Or Press R', el = $('rlH'); if (el.textContent !== t) el.textContent = t }
function hud(force) {
  if (CAB && !CAB.set.free) { const t = 'Credits ' + CAB.set.credits; if ($('cabC').textContent !== t) $('cabC').textContent = t }
  if (G.scoreDirty || force) { $('sc').textContent = G.score.toLocaleString(); if (two()) { $('sc1').textContent = PL[0].score.toLocaleString(); $('sc2').textContent = PL[1].score.toLocaleString() } G.scoreDirty = false }
  const m = mult(); if (m > G.maxMult) G.maxMult = m; $('cb').textContent = '\u00d7' + m + ' Combo'; $('cb').classList.toggle('on', m >= 2); $('cbar').firstChild.style.width = (G.chainT / 2.6 * 100) + '%';
  if (G.hpDirty || force) { badges($('hpb'), PL[0]); if (two()) badges($('hpb2'), PL[1]);
    $('p2h').classList.toggle('lowhp', PL[1].lives === 1); $('hpw').classList.toggle('lowhp', P.lives === 1); $('low').classList.toggle('on', P.lives === 1); G.hpDirty = false }
  if (G.boss) $('bossI').style.width = Math.max(0, G.boss.hp / G.boss.max * 100) + '%';
  if (force) { hudAmmo(); if (two()) as(1, hudAmmo) }
  { const f = RX.st === 'off' ? RX.m : RX.st === 'out' ? RX.m : RX.st === 'cine' ? 1 : 1 - RX.t / RX.dur, r = $('rxw'); $('rxi').style.width = (f * 100).toFixed(1) + '%'; r.classList.toggle('rdy', RX.st === 'off' && RX.m >= 1); r.classList.toggle('go', reflexOn()) }
}
/* lock-on rings: a ring closes on each crook taking aim, at his chest; green to yellow to red as it closes. Hit him first to break the shot */
const LOCKS = []; const lockEl = n => { let el = LOCKS[n]; if (!el) { el = document.createElement('div'); el.className = 'lock'; el.appendChild(document.createElement('b')); for (let q = 0; q < 4; q++) el.appendChild(document.createElement('i')); document.body.appendChild(el); LOCKS.push(el) } return el };
function stepLocks() { let n = 0;
  if (G.state === 'play') for (const e of CR) { if (e.state !== 'aim' || !e.alive || !e.c.spine) continue; e.c.spine.getWorldPosition(_sp); _sp.project(cam); if (_sp.z > 1) continue;
    const el = lockEl(n++);
    /* 0.3.0 (measured): the sight appears large and zooms onto him in about 0.15 s, stays sized to him (about his chest-to-head span), and counts down
       cyan, green, yellow-green, yellow, orange, red; he fires on red */
    const k = clamp(e.aimT / e.D.tell, 0, 1), zin = clamp(e.aimT / 0.15, 0, 1); let hpx = 60;
    if (e.c.zb.head) { e.c.zb.head.getWorldPosition(_bw); _bw.project(cam); hpx = Math.abs(_bw.y - _sp.y) / 2 * innerHeight }
    const S = Math.min(innerWidth, innerHeight), sz = clamp(hpx * 3.35, S * 0.18, S * 0.4) * (1 + (1 - zin) * (1 - zin) * 2.2), col = `hsl(${Math.round(190 * (1 - k) * (1 - k * 0.15))},95%,${k > 0.92 ? 50 : 56}%)`;
    el.style.display = 'block'; el.style.width = el.style.height = sz + 'px'; el.style.borderColor = col; el.style.color = col;
    el.style.transform = `translate(${(_sp.x + 1) / 2 * innerWidth - sz / 2}px,${(1 - _sp.y) / 2 * innerHeight - sz / 2}px)`; el.classList.toggle('hot', k > 0.85);
    /* the diagonal spikes close in as time runs down */
    for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2, r = sz * (0.62 - 0.2 * k); el.children[q + 1].style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${a}rad)` } }
  /* 0.9.0: the ring closing on the gunship's chin gun: break it before it's red */
  if (G.state === 'play' && HELI.on && HELI.ring > 0) { heliPart('gun', _sp).project(cam); if (_sp.z < 1) { const el = lockEl(n++), k = HELI.ring, S = Math.min(innerWidth, innerHeight), sz = S * 0.24 * (1 + (1 - clamp(HELI.t / 0.15, 0, 1)) ** 2 * 2), col = `hsl(${Math.round(190 * (1 - k) * (1 - k * 0.15))},95%,${k > 0.92 ? 50 : 56}%)`;
    el.style.display = 'block'; el.style.width = el.style.height = sz + 'px'; el.style.borderColor = el.style.color = col; el.classList.toggle('hot', k > 0.85); el.style.transform = `translate(${(_sp.x + 1) / 2 * innerWidth - sz / 2}px,${(1 - _sp.y) / 2 * innerHeight - sz / 2}px)`;
    for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2, r = sz * (0.62 - 0.2 * k); el.children[q + 1].style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${a}rad)` } } }
  for (const o of G.state === 'play' ? ST.bottles.concat(HELI.rk) : []) { if (o.dead) continue; _sp.copy(o.p).project(cam); if (_sp.z > 1) continue; const el = lockEl(n++), k = clamp(o.t / o.T, 0, 1), S = Math.min(innerWidth, innerHeight), sz = S * (0.12 + 0.12 * k);
    el.style.display = 'block'; el.style.width = el.style.height = sz + 'px'; el.style.borderColor = el.style.color = k > 0.6 ? 'hsl(0,95%,52%)' : 'hsl(28,95%,54%)'; el.classList.toggle('hot', k > 0.6);
    el.style.transform = `translate(${(_sp.x + 1) / 2 * innerWidth - sz / 2}px,${(1 - _sp.y) / 2 * innerHeight - sz / 2}px)`; for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2, r = sz * (0.62 - 0.2 * k); el.children[q + 1].style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${a}rad)` } }
  /* 0.10.0: a green ring on a field kit: this one is for shooting */
  if (G.state === 'play' && ST.kit) { _sp.copy(ST.kit.p).project(cam); if (_sp.z < 1) { const el = lockEl(n++), S = Math.min(innerWidth, innerHeight), sz = S * (0.15 + 0.012 * Math.sin(ST.kit.t * 7)); el.style.display = 'block'; el.style.width = el.style.height = sz + 'px'; el.style.borderColor = el.style.color = 'hsl(140,90%,58%)'; el.classList.remove('hot'); el.style.transform = `translate(${(_sp.x + 1) / 2 * innerWidth - sz / 2}px,${(1 - _sp.y) / 2 * innerHeight - sz / 2}px)`; for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2, r = sz * 0.5; el.children[q + 1].style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${a}rad)` } } }
  for (let i = n; i < LOCKS.length; i++) LOCKS[i].style.display = 'none' }
function placeXH() { $('xh').style.transform = `translate(${AIMS[0].x}px,${AIMS[0].y}px) scale(var(--xs,1))`; if (two()) $('xh2').style.transform = `translate(${AIMS[1].x}px,${AIMS[1].y}px) scale(var(--xs,1))` }
function stepXH(dt) { placeXH();   /* scale after the move, so a bigger crosshair stays centred on the aim (0.6.3) */ for (const i of [0, 1]) if (xhT[i] > 0 && (xhT[i] -= dt) <= 0) $(i ? 'xh2' : 'xh').classList.remove('hit', 'kill') }

// ---------- the showcase bot: takes the crook whose ring is closest to closing (else the nearest), squeezes off a round when on him; never fires at a civilian ----------
function stepBot(dt) {
  G.botCd -= dt; if (GS.mag === 0 && GS.rel <= 0) startReload();
  let best = null, bs = -1e9;
  for (const e of CR) { if (!e.alive || e.D.civ || e.state === 'wait' || e.state === 'pop' && e.lift < -0.4) continue; const b = Math.random() < 0.002 ? e.c.zb.fist : (e.c.zb.head && e.state === 'aim' ? e.c.zb.head : e.c.spine); if (!b) continue;
    b.getWorldPosition(_sp); _sp.project(cam); if (_sp.z > 1 || Math.abs(_sp.x) > 0.95 || Math.abs(_sp.y) > 0.95) continue;
    const s = (e.state === 'aim' ? 10 + e.aimT / e.D.tell : 0) - Math.hypot(e.x - VIEW.x, e.z - VIEW.z) * 0.05; if (s > bs) { bs = s; best = _sp.clone() } }
  /* 0.19.0: at the Overseer a grey taking aim comes before the lamp, as a person would play it; the orb still comes first. botOld is for tests */
  if (HELI.on && HELI.st !== 'down' && HELI.st !== 'enter' && !(LVL.id === 'visit' && bs > 9 && HELI.st !== 'gun' && !G.botOld)) { heliPart(HELI.st === 'gun' ? 'gun' : CLOCK.t % 2 < 1 ? 'engL' : 'engR', _sp).project(cam); if (_sp.z < 1 && Math.abs(_sp.x) < 0.95 && Math.abs(_sp.y) < 0.95) best = _sp.clone() }
  for (const o of ST.bottles.concat(HELI.rk)) if (!o.dead && o.t > 0.45) { _sp.copy(o.p).project(cam); if (_sp.z < 1) best = _sp.clone() }   /* a firebomb in the air comes first */
  if (ST.kit && ST.kit.t > 0.7) { _sp.copy(ST.kit.p).project(cam); if (_sp.z < 1) best = _sp.clone() }
  if (SP.cap && SP.cap.t > 0.7) { _sp.copy(SP.cap.p).project(cam); if (_sp.z < 1 && Math.abs(_sp.x) < 0.95) best = _sp.clone() }
  if (!best) { AIM.x += (innerWidth / 2 - AIM.x) * dt * 2; AIM.y += (innerHeight * 0.55 - AIM.y) * dt * 2; return }
  const tx = (best.x + 1) / 2 * innerWidth, ty = (1 - best.y) / 2 * innerHeight, k = 1 - Math.exp(-dt * 10 / (G.botK || 1)); AIM.x += (tx - AIM.x) * k; AIM.y += (ty - AIM.y) * k;
  if (Math.hypot(tx - AIM.x, ty - AIM.y) < 18 && G.botCd <= 0 && GS.mag > 0) {
    aimDir(AIM.x, AIM.y, _dir); const h = crookRay(cam.position, _dir, 120); if (h && h.e.D.civ) return;
    G.botShot = true; G.botCd = rnd(0.2, 0.34) * (G.botK || 1) }
}

/* can the camera see this crook's chest or head past cover? 0.4.1 (the Virtua Cop fairness rule, from Dead Man's Hand): the point must also
   be on screen, so nobody starts a shot from off-screen or from behind cover */
const _sd = new THREE.Vector3(), _sp2 = new THREE.Vector3();
function seen(e) { for (const b of [e.c.spine, e.c.zb && e.c.zb.head]) { if (!b) continue; b.getWorldPosition(_bw); const o = cam.position;
    _sp2.copy(_bw).project(cam); if (_sp2.z > 1 || Math.abs(_sp2.x) > 0.92 || Math.abs(_sp2.y) > 0.92) continue; _sd.subVectors(_bw, o); const L = _sd.length(); if (L < 0.5) return true;
    _sd.divideScalar(L); if (!rayCover3(o, _sd, L - 0.3)) return true } return false }
const VIEWK = { maxAim: 2, tellK: 1, seen, canThrow: () => bottlesUp() < 1 };
/* the watchdog: a crook stuck out of sight for 4 s slips away (no score, no stall); the boss is moved to his next mark instead */
function watchCrooks() { for (const e of CR) { if (!e.alive || e.D.civ || (e.hid || 0) < 4) continue; e.hid = 0;
  if (e.D.boss && e.a.marks) { e.mi = ((e.mi ?? -1) + 1) % e.a.marks.length; e.a.to = e.a.marks[e.mi]; e.path = [e.a.to]; e.pi = 0; e.state = 'enter'; e.t = 0 } else { e.alive = false; e.state = 'gone'; G.slipped = (G.slipped || 0) + 1 } } }

// ---------- the frame ----------
const showGun = () => !SET.lg && !two() && !P.dead && RX.st !== 'cine' && !SCN.on && !G.fin;
let last = performance.now(), perfT = 0, perfA = [];
function tick(rdt, doDraw = true) {
  CLOCK.f = (CLOCK.f || 0) + 1;
  let dt = Math.min(0.05, rdt); if (G.state === 'play') { stepReflex(dt, crooksLeft() + (HELI.on && HELI.st !== 'down' ? 1 : 0)); if (RX.done !== undefined) { if (RX.done > 1) { addScore(500 * RX.done); pop('+' + 500 * RX.done + ' Reflex \u00d7' + RX.done, 'rx') } RX.done = undefined; for (const p of PL) p.inv = Math.max(p.inv, 0.8) } } else if (reflexOn()) resetReflex(false);
  CAM.rx = (CAM.rx || 0) + (RX.k - (CAM.rx || 0)) * Math.min(1, rdt * 9); CAM.rush = (CAM.rush || 0) + ((RX.st === 'cine' ? 0.8 : 0) - (CAM.rush || 0)) * Math.min(1, rdt * 14); musicSpeed(1 - 0.35 * CAM.rx); if (CAM.stop > 0) { CAM.stop -= dt; dt *= 0.08 } const sdt = dt * timeScale();
  CLOCK.sd = sdt; CLOCK.t += sdt; CLOCK.k = Math.min(1, sdt * 60); CLOCK.h = Math.min(0.03, sdt * 1.8); stepLater(); beginFX();
  if (G.state === 'play') {
    stepDirector(sdt);
    stepView(sdt, rdt); stepScene(rdt, cam, VIEW.fov); if (G.bot) stepBot(rdt); stepGun(rdt); if (two()) as(1, () => { stepGun(rdt); laserSight() }); laserSight(); stepDuo(rdt); stepDive();   /* 0.8.1: the gun runs on real time: the little freeze on each hit used to hold the trigger too */
   
    stepCrooks(sdt, VIEWK); stepHeli(sdt); if ((CLOCK.f & 15) === 0) watchCrooks();
    if ((G.chainT -= sdt) <= 0) { G.chainT = 0; G.chain = 0 }
    if (++hudN % 3 === 0 || G.hpDirty) hud();
    for (const p of PL) if (p.inv > 0) p.inv -= sdt; VM.visible = showGun();
  } else if (G.state === 'cont') { stepView(sdt, rdt); G.contT -= rdt; { const c = String(Math.max(0, Math.floor(G.contT))), el = $('cN'); if (el.textContent !== c) { el.textContent = c; el.classList.remove('tk'); void el.offsetWidth; el.classList.add('tk') } } if (G.contT <= 0) endScreen(false) }
  else if (G.state === 'tally') { G.tallyT -= rdt; $('tC').textContent = 'Continue In ' + Math.max(0, Math.ceil(G.tallyT)); if (G.tallyT <= 0) nextLevel() }
  else if (G.state === 'ride' || G.state === 'load') {}
  else { G.speedK = 0; stepTitleCam() }
  if (SCN.on) stepWorld(sdt, SCN.look.x, SCN.look.z); else stepWorld(sdt, VIEW.x + VIEW.tx * 10, VIEW.z + VIEW.tz * 10); stepFX(sdt);
  if (G.state === 'play') stepAmbience(sdt, W.fires, [-999, -999]);
  stepXH(rdt); stepLocks();
  stepDoors(sdt); if (G.state === 'play') { stepStage(sdt); stepRounds(sdt) } stepRoom(rdt);
  if (G.state === 'play') stepCine(rdt, sdt, VIEW.fov);
  if (doDraw) { shT += rdt; if (shT > 0.021 || !R.shadowMap.enabled) { shT = 0; R.shadowMap.needsUpdate = true } draw() }
}
/* 0.8.0: a warm lamp pool that rides ahead of the cop while he's under the warehouse roof */
const ROOMS0 = [[-36, 6, 5.6, 0xffc27a, 11]];   /* from z, to z, height, colour, strength */
function stepRoom(dt) { if (!W.skyEnv || !W.heroL) return; const z = cam.position.z, m = LV.all[LV.cur].mood, r = (m.rooms || ROOMS0).find(q => z > q[0] - 2 && z < q[1] + 1), l = W.heroL; l.distance = 24; l.decay = 1.5;
  if (r) { l.color.setHex(r[3]); l.position.set((LVL.ox || 0) + (r[5] || 0), r[2], clamp(z - 9, r[0] + 5, r[1] - 5)) } { const vs = LV.cur === 'visit', ln = LV.cur === 'line' || vs, q = vs ? roomK5(z) : ln ? roomK(z) : 1; l.intensity += ((r ? r[4] * q : 0) - l.intensity) * Math.min(1, dt * (ln && q !== 1 ? 22 : 3)) } }
/* the title screen: a slow look in through the dock gate */
function stepTitleCam() { const t = CLOCK.t * 0.05; VIEW.x = 3 + Math.sin(t) * 1.2; VIEW.z = 44; VIEW.tx = 0; VIEW.tz = -1;
  VIEW.y = 0; cam.position.set(VIEW.x, EYE + 0.6, VIEW.z); cam.lookAt(Math.sin(t * 0.7) * 5, 2, 18); cam.updateMatrixWorld(); CAM.x = VIEW.x; CAM.z = VIEW.z; VM.visible = false }
/* 0.8.1 (Jacob: 100+ fps): no 60 fps cap in this game. It draws at the screen's own rate, up to 170, on a fixed clock so the frames stay evenly spaced; ?fps=60 brings a cap back. */
let capAt = 0;
const FPSCAP = clamp(+(new URLSearchParams(location.search).get('fps') || 170), 30, 360);
function frame(now) { requestAnimationFrame(frame); if (G.manual || G.warm) return;
  if (now < capAt - 1) return; capAt = now - capAt > 100 ? now + 1000 / FPSCAP : capAt + 1000 / FPSCAP;
  const raw = (now - last) / 1000; last = now; stepPad(raw, CAB && CAB.poll(raw)); if (G.paused) return;
  const n = Math.min(4, Math.max(1, Math.ceil(raw / (1 / 60) - 0.01))), st = Math.min(raw, 4 / 60) / n; for (let i = 0; i < n; i++) tick(st, i === n - 1);
  if (G.state === 'play') VM.visible = showGun();
  /* 0.8.9: the title screen's speed check. It used to average in the loading time as one very slow frame, so every scaled display (125% and up)
     lost a third of its pixels before the first shot and never got them back. Now stalls don't count, the middle frame of 3 s decides, and a fast screen gets full sharpness back */
  else if (G.state === 'title' && raw < 0.1 && !document.hidden) { perfT += raw; perfA.push(raw); if (perfT > 3) { const m = perfA.sort((a, b) => a - b)[perfA.length >> 1]; if (m > 1 / 40) lowerRes(); else if (m < 1 / 55) fullRes(); perfT = 0; perfA = [] } }
  if (STAT) STAT(raw) }
/* the test page (or ?stats) shows frames a second, the size drawn and the graphics chip by the version number */
const STAT = /\/next\/|[?&]stats/.test(location.href) && (() => { let t = 0, n = 0, w = 0; const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), chip = ((x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '').match(/RTX \d+|Intel|Radeon|Apple/) || ['?'])[0], el = $('ver');
  return raw => { t += raw; n++; w = Math.max(w, raw); if (t < 1) return; el.textContent = `v${VERSION} \u00b7 ${Math.round(n / t)} fps \u00b7 slowest ${Math.round(w * 1000)} ms \u00b7 ${g.drawingBufferWidth}x${g.drawingBufferHeight} \u00b7 ${chip}`; t = n = w = 0 } })();

/* 0.8.13: some browser windows (the one inside the Claude app, for one) draw on the laptop's slow built-in chip: say so on the title screen */
{ const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); if (!TOUCH && x && /Intel|SwiftShader|Basic Render/.test(g.getParameter(x.UNMASKED_RENDERER_WEBGL))) $('slow').style.display = 'block' }

// ---------- title buttons and settings ----------
function applySet() { document.documentElement.classList.toggle('lg', SET.lg); document.documentElement.classList.toggle('noxh', !SET.xh);
  $('bXH').textContent = SET.xh ? 'On' : 'Off';
  for (const [k, b] of [['mus', 'bMus'], ['sfx', 'bSfx']]) { $(b).textContent = SET[k] ? SET[k] * 25 + '%' : 'Off'; try { localStorage.setItem('sb_' + k, SET[k]) } catch (e) {} }
  setMusicOn(SET.mus > 0); setMusicVol(0.05 * SET.mus); setSfxVol(SET.sfx / 4); if (window.JSS_CFG) JSS_CFG.uiVol = 0;   /* 0.15.0: the game plays its own menu sounds (uiSnd) */
  /* 0.4.1 Easy mode (from Dead Man's Hand, for Jakey): lock-on rings take two thirds longer, one crook aims at a time, hit areas bigger still,
     2 s safe after a hit, and the gun reloads itself when empty. Normal is unchanged */
  if (/[?&]easy\b/.test(location.search)) { SET.easy = true; SET.hard = false } else if (/[?&]normal\b/.test(location.search)) SET.easy = SET.hard = false; else if (/[?&]hard\b/.test(location.search)) { SET.hard = true; SET.easy = false }
  /* 0.13.0 Hard: rings close a third quicker, three may aim at once, bottles come sooner and badges take longer to earn back */
  VIEWK.tellK = SET.easy ? 0.6 : SET.hard ? 1.35 : 1; VIEWK.maxAim = SET.easy ? 1 : SET.hard ? 3 : 2; HIT.k = SET.easy ? 1.6 : 1.3; for (const b of $('bEZ').children) { const on = b.dataset.ez === (SET.easy ? '1' : SET.hard ? '2' : '0'); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on) }
  try { localStorage.setItem('sb_xh', SET.xh ? '1' : '0'); localStorage.setItem('sb_easy', SET.easy ? '1' : '0'); localStorage.setItem('sb_hard', SET.hard ? '1' : '0') } catch (e) {} }
/* 0.20.0 the studio's one light gun mode (lib/jss-lightgun.js): no gun in hand, the shared crosshair, pace, impact and calibration */
JSSGun.hook({ playing: () => G.state === 'play' && !G.paused && !G.bot, changed: on => { SET.lg = on; applySet() }, own: '#xh', grow: '.btn,.seg button,#iniG button' });
for (const [k, b] of [['mus', 'bMus'], ['sfx', 'bSfx']]) $(b).onclick = () => { SET[k] = (SET[k] + 4) % 5; applySet() };
/* 0.18.0 the cabinet: guns, coins, Start buttons and the show between games (cabinet.js) */
/* player 1's controller, also after he has touched the mouse: the one he last played this game with */
const p1idx = () => { if (PADS.idx >= 0) return PADS.idx; if (!PADS.on) return -1; const g = getPad(); return g ? g.index : -1 };
const readyEps = () => LEVELS.map((L, i) => i).filter(i => !i || LEVELS[i].ready && LEVELS[i].warmed);
function showTime(k) { const was = G.demo; G.demo = k === 'demo'; document.body.classList.toggle('demo', G.demo || k === 'board');
  if (k === 'demo') { const L = readyEps(); G.bot = true; if (!CAB.set.mode) { setSfxVol(0); setMusicOn(false) } G.duo = false; start(L[Math.random() * L.length | 0]); return true }
  if (was) { G.bot = SHOWCASE; CAB.set.mode || applySet() } if (G.state !== 'title') toTitle(); sheet(); if (k === 'board') { drawTop(); $('top').classList.add('on') } return true }
function setupCab() { CAB = createCabinet({ key: 'sb', state: () => G.state === 'play' && G.paused ? 'pause' : G.state, joined: up,
    /* the same moment of grace the mouse has: a man still firing as he goes down does not spend his continue. Nobody joins once the episode is won */
    held: i => G.state === 'cont' ? G.contT >= 9.2 : G.state === 'play' && (G.fin || allDown() || PL[i].on && PL[i].dead && PL[i].cont >= 9.2), busy: () => TOUCH || $('err').classList.contains('on') || G.warm || document.hidden || !!SHEETS.find(i => $(i).classList.contains('on')) && !document.body.classList.contains('demo'), p1pad: p1idx,
    start(i) { unlock(); G.duo = i === 1; start(0) }, join(i) { unlock(); joinIn(i) }, pause() { if (sheet()) return; if (G.state === 'play') G.paused ? resume() : pause() },
    aim(i, x, y, out) { const a = AIMS[i]; if (Math.hypot(x - a.x, y - a.y) > 3) { /* 0.20.4: one gun in stick mode moves the shared crosshair, so it also shows on the menus */ if (i || two()) JSSGun.pad(true); else { JSSGun.pad(false); dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y })) } } a.x = x; a.y = y; a.out = out }, fire(i) { unlock(); if (G.paused) return; as(i, () => { AIM.fresh = true; AIM.at = performance.now(); if (!G.manual) stepGun(0) }) }, reload(i) { if (G.state === 'play' && !G.paused && up(i)) as(i, startReload) },
    attract: showTime, sound: () => uiSnd('uiok'), notice(t) { if (G.state === 'play' && !G.paused) banner(t); else { const el = $('cabN'); el.textContent = t; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on') } }, lost(i) { if (G.state === 'play' && !G.paused && up(i)) { pause(); const el = $('cabN'); el.textContent = 'Player ' + (i + 1) + ' Is Unplugged'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on') } }, calibrated: applyCab });
  /* automated tests and touch screens never fall into the demo; ?show=5 brings it on after 5 s */
  const q = +(new URLSearchParams(location.search).get('show') || 0); if (q) CAB.idle = q; else if (navigator.webdriver || TOUCH) CAB.idle = 0; applyCab() }
function applyCab() { const s = CAB.set; $('bCab').textContent = s.mode ? 'On' : 'Off'; $('bCoin').textContent = s.free ? 'Free Play' : '1 Coin A Game'; $('bBord').textContent = s.border ? 'On' : 'Off'; $('cabC').textContent = s.free ? 'Free Play' : 'Credits ' + s.credits; duoLook() }
$('bCab').onclick = () => { CAB.set.mode = !CAB.set.mode; CAB.save(); applyCab() }; $('bCoin').onclick = () => { CAB.set.free = !CAB.set.free; CAB.save(); applyCab() }; $('bBord').onclick = () => { CAB.border(!CAB.set.border); applyCab() };
$('bCal1').onclick = () => CAB.calibrate(0); $('bCal2').onclick = () => CAB.calibrate(1);
if (!SHOWCASE) setupCab();
$('bXH').onclick = () => { SET.xh = !SET.xh; applySet() };
$('bEZ').onclick = e => { const b = e.target.closest('[data-ez]'); if (b) { SET.easy = b.dataset.ez === '1'; SET.hard = b.dataset.ez === '2'; applySet() } };
/* a new game costs each player a coin when the machine takes coins */
const paid = () => !CAB || CAB.pay(G.duo ? 2 : 1), begin = li => { unlock(); if (paid()) start(li) };
$('bPlay').onclick = () => begin(0);
$('bAgain').onclick = () => begin(G.runFrom || 0);
$('lvRow').parentElement.classList.toggle('many', LEVELS.length > 2); $('lvRow').innerHTML = LEVELS.slice(1).map((L, i) => `<button class="btn r" data-lv="${i + 1}"><small>Episode ${i + 2}</small>${L.name}</button>`).join('');
showBest();
$('lvRow').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b) begin(+b.dataset.lv) });
setupBoard();
$('bNext').onclick = nextLevel; $('bMenu').onclick = toTitle; $('bCont').onclick = () => again(0);
$('pResume').onclick = resume; $('pRestart').onclick = () => { if (paid()) { resume(); start(G.lv || 0) } }; $('pQuit').onclick = toTitle;
/* 0.8.0: the artists whose CC BY work is in play (full list with links: CREDITS.md) */
const CREDITS = [['Characters', 'Microsoft Rocketbox (MIT); moves by Adobe Mixamo; "Grey Alien Idle" by ShaxerTakkuY'], ['Saucers And Ship', '"ufo" by SilkTouch; "UfoV2" by Batuhan13; "UFO" by Manicartes; Modular SciFi MegaKit by Quaternius'], ['First-Person Gun', '"Cyberpunk Pistol" by asdasd1211'], ['Gunship', '"AH-1W Supercobra Attack Helicopter" by MirzaArrafiERV_45'], ['Vehicles', '"Mercedes Benz Sprinter 2006" by Max; "Range Rover Evoque" by minghauLoh; "Generic Civil Service Vehicles Pack" by Comrade1280; "BOPE Caveirao Armored Truck" by 42manako'], ['Trains', '"Subway Car" by crow; "Subway Car (R62A)" by Subin'], ['Meridian Point', '"Patrol Boat PBR MK2" by Savy; "Heavy VTOL Gunship" by kirikom9000; "Tower Crane" by Chamodp'],
  ['Effects', '"Machine Gun Muzzle Flash Test Effect" by maxi.ariani; Unity Labs flipbooks (CC0); Kenney'], ['Props, Sky And Surfaces', '"Cargo Ship" by hungry_drifter; "Retro Office Props" by YJ_; "Chesterfield Sofa" by Mark Peters; "Vending Machine" by AtTheSpeedOf; "Woodpile" by apariciosilva3D (CC BY 4.0); Poly Haven; ambientCG; Quaternius (CC0)'], ['Sound', 'Sonniss GDC Bundles; audible-edge, Thimras, Red Library, FunWithSound (CC0)'], ['Music', 'Holst, "Mars", United States Air Force Heritage of America Band'], ['Lettering', 'Sofia Sans; IBM Plex Sans Condensed (SIL Open Font License)']];
/* 0.9.0 sheets (Settings, How To Play, What's New, Credits) open over the title or the pause screen; Back, B or Esc closes the one on top */
const SHEETS = ['ini', 'top', 'cab', 'set', 'how', 'changes', 'cred'], lst = (h, l) => `<h4>${h}</h4><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
function sheet() { const id = SHEETS.find(i => $(i).classList.contains('on')); if (!id) return false; $(id).classList.remove('on'); return true }
/* 0.14.0: a long list gets a More button, so a trigger can page through it; after the last page it starts over */
function moreFor(s) { const back = s.parentElement.querySelector('[data-back]'); let m = s.parentElement.querySelector('.more'); if (!m) { m = document.createElement('button'); m.className = 'btn more'; m.textContent = 'More'; const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:calc(1.2*var(--u))'; back.replaceWith(row); row.append(back, m); m.addEventListener('click', () => { const end = s.scrollTop + s.clientHeight >= s.scrollHeight - 4; s.scrollTo({ top: end ? 0 : s.scrollTop + s.clientHeight * 0.85, behavior: 'smooth' }) }) } m.style.display = s.scrollHeight > s.clientHeight + 4 ? '' : 'none' }
/* 0.15.0: menu sounds: a tick when the pointer or the pad moves to a button, a confirm, and a softer one for going back */
const btnOf = e => { const b = e.target.closest && e.target.closest('button,.btn,[role=button]'); return b && !b.disabled && b.closest('.scr') ? b : null }; let lastBtn = null;
for (const k of ['pointerover', 'focusin']) document.addEventListener(k, e => { const b = btnOf(e); if (b && b !== lastBtn && navigator.userActivation?.hasBeenActive !== false && e.pointerType !== 'touch') uiSnd('uimove'); lastBtn = b });
document.addEventListener('click', e => { const b = btnOf(e); if (b) uiSnd(b.matches('[data-back],#pQuit') ? 'uiback' : 'uiok') }, true);
document.addEventListener('click', e => { const o = e.target.closest && e.target.closest('[data-open]'); if (o) { sheet(); if (o.dataset.open === 'top') drawTop(); $(o.dataset.open).classList.add('on'); const s = $(o.dataset.open).querySelector('.scroll'); if (s) { s.scrollTop = 0; moreFor(s) } } else if (e.target.closest && e.target.closest('[data-back]')) sheet() });
$('chgB').innerHTML = CHANGES.map(c => lst(c[0], c.slice(1))).join('');
/* a model is credited where it can be seen: not for an episode this build does not have */
const hasEp = id => LEVELS.some(L => L.id === id), OWED = CREDITS.filter(c => c[0] !== 'Saucers And Ship' && c[0] !== 'Meridian Point' || hasEp(c[0] === 'Meridian Point' ? 'point' : 'visit')).map(c => c[0] === 'Characters' && !hasEp('visit') ? [c[0], c[1].replace(/; "Grey Alien Idle"[^;]*/, '')] : c);
$('credB').innerHTML = OWED.map(c => lst(c[0], [c[1]])).join('') + '<p style="margin-top:1.4em">Sketchfab models by the named artists are used under CC BY 4.0 (creativecommons.org/licenses/by/4.0), resized and retextured for the game.</p>';
$('roll').firstChild.innerHTML = '<h2>Steel <b>Badge</b></h2><p>A Jakey Snakey Studios Game</p>' + OWED.map(c => `<p><b>${c[0]}</b>${c[1]}</p>`).join('') + '<p><b>Thank You For Playing</b>Port Halcyon is safe tonight.</p>';
$('pz').onclick = () => { if (G.state === 'play' && !G.paused) pause() };
if (TOUCH) { $('bCont').textContent = 'Tap To Continue'; $('hAim').textContent = 'Tap to shoot.'; $('hRel').textContent = 'Tap the edge of the screen. Easy reloads by itself.' }
$('ver').textContent = 'v' + VERSION; applySet();

// ---------- steady materials ----------
/* 0.8.12: three.js re-checks a material in full (its whole shader recipe) whenever something about it looks different from the last draw. Three things
   made that happen 131 times a frame: lights the effects pass couldn't see, two-sided glass drawn in two goes, and one material shared by meshes with
   and without tangents. Lights now show on every layer, glass draws in one go, and each kind of mesh gets its own copy */
function steadyMats(root) { const kinds = new Map();
  root.traverse(o => { if (o.isLight) o.layers.enableAll(); if (!o.isMesh || !o.material) return;
    const g = o.geometry.attributes, kind = [o.isSkinnedMesh, o.isInstancedMesh, !!o.instanceColor, !!g.tangent, !!g.color, o.receiveShadow].join();
    const fix = m => { if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; let k = kinds.get(m); if (!k) kinds.set(m, k = new Map([[kind, m]])); if (!k.has(kind)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; /* clone() leaves these behind */ k.set(kind, c) }; return k.get(kind) };
    o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material) }) }

/* the combo line used to fade in over the score's blurred drop shadow, which made the browser redraw the score a slower way: a 30 to 40 ms stall on the first combo.
   The combo now shows at once, spent rounds go dark at once, and the figures use a plain text shadow */
for (const id of ['cb', 'cbar']) $(id).style.transition = 'none';
for (const id of ['sc', 'st']) { $(id).style.filter = 'none'; $(id).style.textShadow = '0 2px 7px rgba(0,0,0,.75)' }
{ const st = document.createElement('style'); st.textContent = '#amb i{transition:none!important}'; document.head.appendChild(st) }
/* the lettering, badges and rings are drawn by the browser on the same graphics card, and the first of each kind stalled the picture 35 to 65 ms mid-fight.
   So every kind is shown once while the game is still loading, too faint to see: numbers, pop-ups in each colour, banner, boss bar, reload sign, powered rounds, rings at three sizes, cracked glass */
async function warmHud() { const zz = ms => new Promise(r => setTimeout(r, ms)), faint = [$('hud'), $('hurt'), $('low'), $('fork'), $('capl'), $('xh')].filter(Boolean), was = faint.map(e => e.style.opacity);
  for (const e of faint) e.style.opacity = '0.004'; hud(true); for (const id of ['hud', 'boss', 'fork', 'hurt', 'cb', 'rl']) $(id).classList.add('on'); $('rxw').classList.add('rdy'); $('rxi').style.width = '60%'; $('cbar').firstChild.style.width = '60%';
  if ($('capl')) $('capl').style.display = 'block'; $('sc').textContent = '1,234,567,890'; banner('Boss Down Badge', 'Episode 1', true);
  const rings = [[0.18, 190], [0.3, 60], [0.4, 0]].map(([s, h], i) => { const el = lockEl(i), S = Math.min(innerWidth, innerHeight) * s; el.style.opacity = '0.004'; el.style.display = 'block'; el.style.width = el.style.height = S + 'px'; el.style.borderColor = el.style.color = `hsl(${h},95%,54%)`; el.style.transform = `translate(${innerWidth * 0.3 + i * 90}px,${innerHeight * 0.3}px)`; el.classList.toggle('hot', i > 1);
    for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; el.children[q + 1].style.transform = `translate(${Math.cos(a) * S * 0.6}px,${Math.sin(a) * S * 0.6}px) rotate(${a}rad)` } return el });
  pop('+1,234 Headshot'); pop('+5,678 High-Ex \u00d72', 'big'); pop('Reflex Ready', 'rx'); pop('+90 Juggle \u00d73', 'jg'); await zz(140);
  xh('hit'); $('hpw').classList.add('lowhp'); for (const i of $('hpb').children) i.style.setProperty('--f', '40%'); $('hpb').lastChild.classList.add('x'); const amw = $('amw'); amw.style.setProperty('--rc', '#ff7a1a'); amw.classList.add('sp'); $('amb').firstChild.classList.add('x'); await zz(140);
  xh('kill'); document.body.classList.add('cine'); await zz(60); document.body.classList.remove('cine'); await zz(100);
  for (const id of ['hud', 'boss', 'fork', 'hurt', 'cb', 'rl', 'msg']) $(id).classList.remove('on'); $('hpw').classList.remove('lowhp'); $('rxw').classList.remove('rdy'); amw.classList.remove('sp'); $('xh').classList.remove('hit', 'kill'); $('pops').textContent = ''; $('msgT').textContent = $('msgS').textContent = ''; $('msg').classList.remove('warn');
  if ($('capl')) $('capl').style.display = 'none'; for (const el of rings) { el.style.display = 'none'; el.style.opacity = ''; el.classList.remove('hot') } faint.forEach((e, i) => e.style.opacity = was[i]); hud(true) }

// ---------- boot ----------
/* a tip under the loading bar, a new one every four seconds */
let tipT = 0; const TIPS = ['Shoot a crook before his ring turns red.', 'Shoot the gun out of his hand for a big bonus.', 'Clear a stop without a hit to win a badge back.', 'Shoot the ammunition box a crook drops.', 'Fuel drums take the crooks beside them.'];
function tips() { let i = Math.random() * TIPS.length | 0; const f = () => $('ldT').textContent = TIPS[i++ % TIPS.length]; f(); tipT = setInterval(f, 4000) }
(async () => {
  W.R = R; LOAD.onProg = k => { if (!window.__ready || G.state === 'load') bar(k * 0.75) }; tips();
  S.fog = new THREE.Fog(S.fog.color.getHex(), 34, 120);
  loadBegin(LEVELS[0].id); initFX(); lights();
  await Promise.all([loadShared(), lvLoad(0), loadCrooks(), loadSfx(), loadFP()]); await loadCop(FPG.hands && FPG.hands.scene); loadEnd(); bar(0.75, 'Getting Ready'); await paint();
  useLevel(LEVELS[0].id); dayLook();
  R.shadowMap.autoUpdate = false;  /* the sun's shadows redraw every other frame */
  W.P = P; W.EN = []; buildVM();
  steadyMats(S);
  /* 0.3.0 warm-up, behind the loading screen: every cast model (each template, the armoured guard and the boss), every effect, the doors
     open, and EVERY mesh drawn once with frustum culling off (textures reach the GPU on first draw, shaders compile on first use: either is
     a stall mid-fight), then the first shadow pass. Lights are made once at boot and never added or removed after */
  const warm = [...['hood', 'crew', 'tee', 'track', 'jacket', 'shave', 'beanie'].map(n => ['thug', 'rb_' + n]), ['suit', 'rb_suit'], ['suit', 'rb_pin'], ...['mask', 'beret', 'visor', 'vest'].map(n => ['guard', 'rb_' + n]), ['boss', 'rb_boss']]
    .map(([k, tpl], i) => spawnCrook({ k, tpl, to: [-6 + i * 1.2, 30] }));
  for (const e of warm) { e.flashU.value = 0.5; if (e.armM) for (const m of e.armM) m.emissive.setScalar(0.5) }
  /* 0.8.0: the van, a firebomber and the burnt-out paint are drawn once too */
  { const e = spawnCrook({ k: 'thug', bomb: true, to: [7.5, 30] }); warm.push(e) } for (const m of Object.values(ST.movers)) m.o.visible = true; const soot = ST.soot.map(m => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), m); o.castShadow = o.receiveShadow = true; o.position.set(0, 1, 30); S.add(o); return o });
  if (VMG.pistol) VMG.pistol.g.visible = true; vmFlash.visible = true; const vmOn = VM.visible; if (VM2.on) { VM.visible = true; VM2.flash.visible = true }   /* 0.8.0: the muzzle flash is drawn once here, so the first shot no longer stalls */
  sparks(0, 1, 30, 4); burst(0, 1.4, 30, 0.5); armourHit(null, 0, 1.4, 30, 8); for (const id in DOORS) openDoor(id); stepDoors(0.5); warmCop(true); CAM.rx = 0; { const k = medKit(); if (k) dropKit(k, 1, 1.4, 30) } SP.src = ammoBox(); dropCap(-1, 1.4, 30, 'hex');
  cam.position.set(3, EYE, 44); cam.lookAt(0, 1.4, 18); cam.updateMatrixWorld();
  bar(0.78, 'Getting Ready'); await paint(); warmFX(0, 1.4, 30);
  { const culled = []; S.traverse(o => { if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && o.frustumCulled) { o.frustumCulled = false; culled.push(o) } });
    await drawSlices(culled, 0.78, 0.96); R.shadowMap.needsUpdate = true; draw(); for (const o of culled) o.frustumCulled = true }
  clearCrooks(); clearFX(); FX.rings.clear(); resetDoors(); resetStage(); if (LVL.id === 'point') resetPoint(); resetRounds(true); warmCop(false); soot.forEach(o => S.remove(o)); vmFlash.visible = false; if (VM2.on) { VM.visible = vmOn; VM2.flash.visible = false }
  R.shadowMap.needsUpdate = true; draw();   /* the first real shadow pass, now that everything is placed */
  bar(0.97, 'Getting Ready'); await warmHud(); bar(1, 'Ready'); await paint(260);
  clearInterval(tipT); $('ld').style.display = 'none'; $('title').classList.add('in'); $('boot').classList.add('off'); setTimeout(() => $('boot').remove(), 700);
  for (const l of LEVELS) if (l.pic) new Image().src = l.pic;   /* the next episode's loading picture is ready before it is needed */
  G.state = 'title'; window.__ready = true; requestAnimationFrame(frame);
  if (SHOWCASE) start();
})().catch(e => { console.error('boot', e); loadFailed(() => location.reload()) });

// ---------- test hook ----------
window.__da = { MET, SCN, PL, AIMS, GSS, as, joinIn, up, get CAB() { return CAB }, showTime, SHARE, FX, burstAt: { explosion, carBlast, bang }, endScreen, SP, KINDS, resetRounds, loadRound, dropCap, takeCap, fireRound, RX, COP, startReflex, resetReflex, dive, earn, heal, loseLife, startBeat, HELI, LIFTS, stepTower, stepHeli, ST, pickStage, hitStage, sendMover, throwBottle, resetStage, G, P, CR, W, R, S, cam, VIEW, AIM, GS, GUN, VM, VMH, VMG, VMP, VMR, get ROUTE() { return ROUTE }, get STOPS() { return STOPS }, LEVELS, LV, start, nextLevel, ui: { tally, endScreen, contScreen, fadeTo, pause, banner, hud, pop }, tick: (dt, d = true) => tick(dt, d), draw, fire, setGun, startReload, spawnCrook, crookRay, hitCrook, startStop, seen, THREE, rayCover3, routeAt, stepCrooks, clearCrooks, stepStage,
  manual(on) { G.manual = on },
  /* QA: one 1/60 s step and draw, timed through a 1-pixel read so the GPU's share counts too (ms) */
  timedTick(dt = 1 / 60) { const g = R.getContext(), px = new Uint8Array(4), t0 = performance.now(); tick(dt, true); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t0 }, bot(on) { G.bot = on }, aimAt(x, y, z) { _sp.set(x, y, z).project(cam); AIM.x = (_sp.x + 1) / 2 * innerWidth; AIM.y = (1 - _sp.y) / 2 * innerHeight },
  /* jump the rail to stop n (0-based) and start its first beat */
  way(i) { setRoute(LVL, i); G.forked = true; G.way = i }, get FORKS() { return FORKS }, get FORKI() { return FORKI },
  toStop(n) { endScene(false); G.fin = false; const ni = STOPS[n]; if (ni > FORKI) G.forked = true; $('fork').classList.remove('on'); clearCrooks(); G.amb = null; G.vw = !ROUTE[ni].amb && ROUTE[ni].look || null; G.ambA = []; G.ambI = ni + 1; G.acts = []; G.boss = null; $('boss').classList.remove('on'); G.stop = n - 1; G.s = ROUTE[ni].s; startStop(ni); routeAt(G.s, _r); VIEW.x = _r.x; VIEW.z = _r.z; VIEW.y = RX.fy = _r.y; const b = ROUTE[ni].stop.beats[0]; VIEW.lx = b.look[0]; VIEW.lz = b.look[1] },
  shoot(x, y) { AIM.x = x; AIM.y = y; AIM.fresh = true } };
/* 21 Dec: pointer rule. body.play marks live play (it is dropped on pause, continue, results and title); jss-pad.js hides the pointer only then, and only once a controller or light gun is used. */
new MutationObserver(() => { window.jssCursor && jssCursor.play(document.body.classList.contains('play')) }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
