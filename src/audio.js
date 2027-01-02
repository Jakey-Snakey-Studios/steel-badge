// Recorded sounds only (Sonniss GDC bundles from Jacob's Game Assets library; see CREDITS.md). Nothing is synthesised.
// 0.17.0 mix: every file is mono, normalised (-16 LUFS target, peaks under -1 dBFS) and preloaded at boot so the first
// shot plays at once. Groups play round-robin (never the same take twice in a row) with small pitch and level changes.
// Buses: sfx and ambience go through the Web Audio graph; music is an <audio> element. Big blasts duck the ambience
// and music for a moment, the way Helldivers-style shooters keep explosions on top.
import { CAM, count } from './core.js';
const AC = new (window.AudioContext || window.webkitAudioContext)();
const master = AC.createGain(); master.gain.value = 0.9;
// a gentle bus compressor keeps a 20-enemy fight from stacking into clipping
const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 6; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.18;
master.connect(comp).connect(AC.destination);
const sfxBus = AC.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);   // headroom: a full fight stays under the bus compressor
const ambBus = AC.createGain(); ambBus.gain.value = 1; ambBus.connect(master);
const BUF = {}, BED = {};
const G = {
  rifle: 6, tail: 4, shell: 4, boom: 2, hitstone: 3, hitmetal: 3, hitcar: 2, hitglass: 2, flesh: 4, bstep: 3, ashot: 2,
  thump: 3,   /* 0.21.0: recorded body blows (Gamemaster Audio), under every hit on a man */
  gun: 8, cgun: 6, head: 4, body: 4, drop: 4, land: 3, plate: 4, bang: 3,   /* 0.15.0: the sound pass (tools/sfx_pass.py) */
  bmetal: 6, bstone: 5, bcar: 3, bric: 6, bpass: 2,   /* 0.8.13: recorded bullet strikes; 0.8.14: real .22 ricochets (tools/bullet_sfx.py) */
};
const ONE = ['shotgun', 'pump', 'rocketgo', 'magout', 'magin', 'dryfire', 'stamp', 'rack', 'pin', 'sub', 'dalert', 'dcharge', 'hurt', 'swish', 'ping', 'click', 'radio', 'crumble', 'jet', 'ship', 'skid', 'vandoor', 'woodcrash', 'carboom', 'drumboom', 'bottle', 'ambcity', 'ambhum', 'ambfire', 'ambwind', 'rotor', 'liftdoor', 'lifthum', 'liftding', 'rxin', 'rxout', 'skylight', 'rhex', 'rap', 'rload', 'rinc', 'rmag', 'rbuck', 'trloop', 'trjolt', 'trbrake', 'trpass', 'thunder', 'trkloop', 'beam', 'blink', 'beamup', 'ufopass', 'ufohum', 'vortex', 'gooey', 'growl'];
/* 0.15.0: takes that began with silence start at the hit (seconds skipped), and takes recorded too quietly are lifted */
const LEAD = { dalert: 0.13, bottle: 0.094, bcar1: 0.03, bcar2: 0.03, bcar3: 0.03, swish: 0.1, rap: 0.034 }, LIFT = { lifthum: 4, liftdoor: 2.2, radio: 1.9, rack: 1.4, shotgun: 2 };
const NAMES = [...ONE, ...Object.entries(G).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => k + (i + 1)))];
export const loadSfx = () => Promise.all(NAMES.map(n => (count.on('.mp3'), fetch('sfx/' + n + '.mp3')).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(d => BUF[n] = d).catch(() => {}).finally(() => count.off('.mp3'))));
const last = {}, recent = {};
function pick(n) { const k = G[n]; if (!k) return n; let i; do { i = 1 + (Math.random() * k | 0) } while (k > 1 && i === last[n]); last[n] = i; return n + i }
// live voices per group, kept as their end times: keeps a horde from turning into a wall of moans. 0.33.2: counted by end
// time, not by the 'ended' event, which Safari can drop when audio is interrupted (the count stuck and the group went silent)
const live = {};
const busy = n => { const a = live[n]; if (!a) return 0; const t = AC.currentTime; for (let i = a.length - 1; i >= 0; i--) if (a[i] <= t) a.splice(i, 1); return a.length };
// n: a file or a group name. x,z: world position (distance falloff, stereo pan by where it sits on screen).
// len: cut the take short with a quick fade (a minigun round is one crack, not the rifle's whole 0.6 s report)
export function snd(n, { vol = 1, rate = 1, det = 0.08, x = null, z = null, gap = 0.03, delay = 0, max = 0, bus = sfxBus, len = 0 } = {}) {
  if (AC.state !== 'running') return null;
  const now = AC.currentTime; if (recent[n] && now - recent[n] < gap) return null;
  if (max && busy(n) >= max) return null;
  const f = pick(n), b = BUF[f]; if (!b) return null; recent[n] = now;
  const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() - .5) * det);
  const g = AC.createGain(); let v = vol * (LIFT[f] || 1) * (1 + (Math.random() - .5) * 0.18);   // about +/-0.8 dB per play
  let out = g;
  if (x !== null) { const dx = x - CAM.x, dz = z - CAM.z, d = Math.hypot(dx, dz);
    v *= 1 / (1 + Math.max(0, d - 6) * 0.07);                                    // gentle inverse falloff past 6 m
    if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = Math.max(-0.75, Math.min(0.75, dx / 20)); g.connect(p); out = p } }
  s.connect(g); out.connect(bus); g.gain.value = v;
  const t0 = now + delay, off = LEAD[f] || 0, whole = (b.duration - off) / s.playbackRate.value, dur = len ? Math.min(len, whole) : whole;
  if (len) { g.gain.setValueAtTime(v, t0); g.gain.setValueAtTime(v, t0 + Math.max(0, dur - 0.035)); g.gain.linearRampToValueAtTime(0, t0 + dur); }
  (live[n] || (live[n] = [])).push(t0 + dur); s.onended = () => { try { out.disconnect() } catch (e) {} };
  if (AUDIO.log) AUDIO.log.push([AUDIO.t, f, +v.toFixed(3), +s.playbackRate.value.toFixed(3), out === g ? 0 : +out.pan.value.toFixed(2), delay, bus === ambBus ? 1 : 0]);
  s.start(t0, off); if (len) s.stop(t0 + dur + 0.01); return s;
}
/* 0.9.0: a sound that keeps going until stopped (the helicopter's rotors): vol(level, pan) each frame */
export function loopSnd(n, v = 0) { if (!BUF[n]) return null; const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : null; s.buffer = BUF[n]; s.loop = true; g.gain.value = v; s.connect(g); if (p) { g.connect(p); p.connect(sfxBus) } else g.connect(sfxBus); s.start();
  return { vol(k, pan = 0) { g.gain.setTargetAtTime(k, AC.currentTime, 0.08); if (p) p.pan.value = pan }, stop() { g.gain.setTargetAtTime(0, AC.currentTime, 0.1); try { s.stop(AC.currentTime + 0.6) } catch (e) {} } } }
// the rifle: a close mechanical crack, a body layer an octave down, and a distant street tail, each from a different take
export function gunshot(pistol) {
  if (pistol) { snd('gun', { vol: 0.8, det: 0.06, gap: 0.02 }); snd('tail', { vol: 0.3, delay: 0.02, gap: 0.05, rate: 1.15 }); return }
  snd('rifle', { vol: 0.85, det: 0.07, gap: 0.02 });
  snd('rifle', { vol: 0.45, rate: 0.62, det: 0.04, gap: 0, delay: 0.004 });  // 0.20.0: more body
  snd('tail', { vol: 0.42, det: 0.06, gap: 0.06, delay: 0.03 });
  if (Math.random() < 0.4) snd('shell', { vol: 0.32, det: 0.15, gap: 0.08, delay: 0.32 + Math.random() * 0.12 });
}
// 0.20.0 heavy weapons. Shotgun: the SPAS-12 blast and its pump (Pole Position). Heavy MG: the rifle takes slowed and
// thickened (no recorded HMG in the library yet). Rocket: the launch cut from Pole Position's Warfare 2 RPG recording.
export function heavyShot(k) {
  if (k === 'shotgun') { snd('shotgun', { vol: 1, det: 0.05, gap: 0.05 }); snd('rifle', { vol: 0.35, rate: 0.5, det: 0.04, gap: 0, delay: 0.003 }); snd('tail', { vol: 0.5, rate: 0.85, delay: 0.03, gap: 0.1 }); /* 0.27.0: auto shotgun, no pump */ duck(0.6, 0.4) }
  else if (k === 'hmg') { snd('rifle', { vol: 0.9, rate: 0.74, det: 0.05, gap: 0.02 }); snd('rifle', { vol: 0.45, rate: 0.46, det: 0.04, gap: 0, delay: 0.004 }); snd('tail', { vol: 0.45, rate: 0.8, det: 0.06, gap: 0.07, delay: 0.03 }); if (Math.random() < 0.5) snd('shell', { vol: 0.3, rate: 0.8, delay: 0.3 + Math.random() * 0.1, gap: 0.06 }) }
  // 0.33.2: every round is a short clipped crack (was the whole 0.6 s take with three voices allowed: about four sounds a second for
  // 25 rounds, uneven, and silent once the voice count stuck); a low layer and the street tail carry the roar
  else if (k === 'mini') { snd('rifle', { vol: 0.62, rate: 0.95, det: 0.1, gap: 0.035, len: 0.11, max: 6 }); snd('rifle', { vol: 0.3, rate: 0.55, det: 0.05, gap: 0, len: 0.16, max: 9, delay: 0.004 }); snd('tail', { vol: 0.3, rate: 0.9, gap: 0.16, delay: 0.02, max: 3 }) }
  else { snd('rocketgo', { vol: 1, det: 0.05, gap: 0.2 }); snd('tail', { vol: 0.5, rate: 0.6, delay: 0.05, gap: 0.2 }); duck(0.55, 0.6) }
}
// a bullet striking something: the surface decides the sound
const SURF = { stone: 'hitstone', metal: 'hitmetal', car: 'hitcar', glass: 'hitglass', flesh: 'flesh', alien: 'flesh' };
export function impact(surf, x, z) { snd(SURF[surf] || 'hitstone', { vol: surf === 'flesh' || surf === 'alien' ? 0.5 : 0.45, x, z, gap: 0.035, max: 4 }); }   /* 0.8.14: no whine here, only bullets ricochet */
/* 0.8.13: a bullet's own strike, told apart from boots landing and guns dropping (impact above). It lands a beat after the shot, further off = later,
   so the gun's crack doesn't cover it, and it carries further than other sounds. A glancing round off steel or concrete whines away */
const STRIKE = { metal: ['bmetal', 1, 0.4], car: ['bcar', 1, 0.25], stone: ['bstone', 1, 0.28], wood: ['bstone', 0.72, 0] };
export function strike(surf, x, z, vol = 1) { const [n, rate, ric] = STRIKE[surf] || STRIKE.stone, d = Math.hypot(x - CAM.x, z - CAM.z), far = 1 + Math.max(0, d - 6) * 0.035, delay = Math.min(0.11, 0.035 + d * 0.0025);
  snd(n, { vol: 0.85 * vol * far, rate, det: 0.12, x, z, gap: 0.03, max: 5, delay }); if (Math.random() < ric) snd('bric', { vol: 0.6 * far, det: 0.16, x, z, gap: 0.12, max: 3, delay: delay + 0.03 }) }
// explosions: the blast, a low distant layer, then everything else ducks under it for a beat
export function blastSound(x, z, big = 1) { snd('bang', { vol: 0.95 * big, x, z, gap: 0.05, det: 0.1 }); snd('crumble', { vol: 0.3 * big, x, z, gap: 0.2, delay: 0.25 }); snd('sub', { vol: 0.7 * big, x, z, gap: 0.1, delay: 0.05 }); duck(0.35, 1.3) }
let duckK = 1;
export function duck(to = 0.35, hold = 1.2) { const t = AC.currentTime; ambBus.gain.cancelScheduledValues(t); ambBus.gain.setValueAtTime(ambBus.gain.value, t);
  ambBus.gain.linearRampToValueAtTime(to, t + 0.03); ambBus.gain.setTargetAtTime(1, t + hold * 0.4, hold * 0.35); duckK = to; duckT = performance.now() + hold * 400 }
let duckT = 0;

// ---------- ambience bed: a filtered distant city, wind gusts, crackling fires and the crash-site hum by position ----------
function loopOn(n, vol) { if (BED[n] || !BUF[n]) return; const s = AC.createBufferSource(); s.buffer = BUF[n]; s.loop = true; const g = AC.createGain(); g.gain.value = vol;
  s.connect(g).connect(ambBus); s.start(); BED[n] = { s, g } }
let gustT = 6;
export function ambience(on) {
  if (!on) { for (const k in BED) { try { BED[k].s.stop() } catch (e) {} } for (const k in BED) delete BED[k]; return }
  if (AC.state !== 'running') return;
  loopOn('ambcity', 0.55); loopOn('ambhum', 0); loopOn('ambfire', 0);
}
// called every frame: hum near the crash site, fire crackle near the nearest fire, the odd wind gust
export function stepAmbience(dt, fires, crash) {
  if (!BED.ambcity) { ambience(true); return }
  const t = AC.currentTime;
  if (BED.ambhum) { const d = Math.hypot(CAM.x - crash[0], CAM.z - crash[1]); BED.ambhum.g.gain.setTargetAtTime(Math.max(0, 1 - d / 26) * 0.7, t, 0.3) }
  if (BED.ambfire && fires) { let d = 1e9; for (const f of fires) { const e = Math.hypot(CAM.x - f.x, CAM.z - f.z) / (f.s || 1); if (e < d) d = e } BED.ambfire.g.gain.setTargetAtTime(Math.max(0, 1 - d / 14) * 0.45, t, 0.3) }
  gustT -= dt; if (gustT <= 0) { gustT = 7 + Math.random() * 9; snd('ambwind', { vol: 0.35, bus: ambBus, x: CAM.x + (Math.random() - 0.5) * 40, z: CAM.z, det: 0.2 }) }
}

// ---------- music: Holst, Mars, the Bringer of War (US Air Force Band recording, public domain), cut to start hot ----------
const TR = { fight: new Audio('music/mars_fight.mp3'), boss: new Audio('music/mars_boss.mp3') };
for (const a of Object.values(TR)) { a.loop = true; a.volume = 0; a.preload = 'auto' }
TR.boss.preload = 'none';   /* 0.5.2: the boss track (1.9 MB) streams when the boss stop starts, so it no longer competes with the models during loading */
let cur = null, want = 0.2, musicOn = true, paused = false;
export function music(name) { if (cur === TR[name]) return; const old = cur; cur = name ? TR[name] : null; if (cur) { cur.playbackRate = 1; cur.currentTime = 0; if (musicOn) cur.play().catch(() => {}) } fade(old, cur) }
let fading = null;
function fade(old, nu) { let t = 0; clearInterval(fading); fading = setInterval(() => { t += 0.05; if (old) old.volume = Math.max(0, want * (1 - t)); if (nu) nu.volume = Math.min(want, want * t); if (t >= 1) { clearInterval(fading); fading = null; if (old) old.pause() } }, 50) }
// music ducks with the ambience (HTML audio volume, so it follows on a 50 ms tick)
setInterval(() => { if (!cur || fading) return; const k = performance.now() < duckT ? 0.45 : 1; const v = want * k; cur.volume += (v - cur.volume) * 0.35 }, 50);
export function unlock() { if (paused || asleep || document.hidden) return; if (AC.state !== 'running') AC.resume(); if (cur && cur.paused && musicOn && !paused) cur.play().catch(() => {}) }
/* 0.10.0: the band drags with the slow motion (speed 1 = normal) */
export function musicSpeed(k) { if (cur && Math.abs(cur.playbackRate - k) > 0.02) { cur.preservesPitch = false; cur.playbackRate = k } }
export function setMusicVol(v) { want = v; if (cur) cur.volume = v }
// 0.33.2: when the page is hidden (home screen, app switcher, lock) every sound stops, in any game state. Before, only a running
// mission paused the audio, so a tap on the pause menu woke it and the fire loop kept playing on the iPhone after leaving the game
let asleep = false;
export function sleepAudio(on) { asleep = on; if (on) { if (AC.state === 'running') AC.suspend(); for (const a of Object.values(TR)) a.pause() } }
// pause and settings (0.16.0): everything stops while paused; sound and music levels persist
export function pauseAudio(on) { paused = on; if (on) { if (AC.state === 'running') AC.suspend(); if (cur) cur.pause() } else if (!asleep && !document.hidden) { AC.resume(); if (cur && musicOn) cur.play().catch(() => {}) } }
export function setSfxVol(v) { master.gain.value = 0.9 * v; uiV = v }
/* 0.15.0: menu sounds (move, confirm, back) play as plain audio elements, so they also work while the pause screen has the mixer asleep */
let uiV = 1; const UIP = {}, UIL = { uimove: 0.35, uiok: 0.6, uiback: 0.6 };
export function uiSnd(n) { if (!uiV || document.hidden) return; const p = UIP[n] || (UIP[n] = { i: 0, a: [0, 1, 2].map(() => new Audio(`sfx/${n}.mp3`)) }), a = p.a[p.i = (p.i + 1) % 3]; a.volume = Math.min(1, UIL[n] * uiV); a.currentTime = 0; const q = a.play(); if (q) q.catch(() => {}) }
export function setMusicOn(on) { musicOn = on; want = on ? 0.2 : 0; if (cur) { cur.volume = want; if (!on) cur.pause(); else if (!paused) cur.play().catch(() => {}) } }
export const AUDIO = { AC, BUF, NAMES, live, log: null, t: 0, bed: BED };
