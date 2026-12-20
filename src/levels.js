// Steel Badge episodes. Each carries its own rail, stops and beats; build() makes its world the first time it is played.
// Route nodes: p = [x, z] (x east, z south; the rail runs toward -z). A node with a stop holds the shootouts (beats).
// A beat: look = where the camera faces; acts = who appears and when:
//   { t: seconds into the beat, k: thug | suit | guard | civ | boss, from: [x, z] (hidden start), to: [x, z] (the mark),
//     y: mark height (container tops, catwalks, the ship's deck), pop: rises from a crouch behind cover at the mark,
//     run: moves at a run, away: [x, z] where a civilian runs off to, hold: how long a civilian cowers first,
//     shots: aims before ducking back out the way he came (0 = fights to the end), marks: points a boss moves between,
//     door: a door in harbor.js that swings open 0.35 s before he steps through it (from = just inside it) }
// 0.3.0: every gunman has a visible entrance: a door, a gap, a run in, or a rise from behind solid cover (never from behind see-through rails)
import { buildHarbor } from './harbor.js';

export const LEVELS = [
  { id: 'harbor', name: 'Harbor Run', full: 'Episode 1 · Harbor Run', place: 'Port Halcyon Docks', time: 'Afternoon', clear: 'Docks Secured', build: buildHarbor,
    boss: { name: 'Brick Halloran', sub: 'Black Meridian Dock Boss' },
    route: [
      { p: [0, 46] },
      { p: [0, 36], stop: { name: 'The Gate', beats: [
        { look: [0, 20], acts: [
          { t: 0.4, k: 'thug', from: [-3.4, 21.4], to: [-1.8, 23.6] },   /* 0.4.1: clear of the container's corner */
          { t: 1.3, k: 'thug', from: [6.6, 27.5], to: [3.6, 29.0], door: 'hut' },   /* out of the guard hut (0.4.1: his line now runs through the doorway, not the wall beside it) */
          { t: 2.6, k: 'thug', to: [-4.4, 24.2], y: 2.6, pop: true }] },   /* 0.3.0: marks moved so every gunman fills 14-35% of the screen height */
        { look: [0, 20], acts: [
          { t: 0.9, k: 'thug', from: [1.5, 12.0], to: [2.4, 24.5], run: true },
          { t: 1.6, k: 'thug', to: [3.6, 30.1], pop: true },   /* 0.4.1: rises behind the crate, not inside it */
          { t: 2.4, k: 'suit', from: [-7.6, 13.4], to: [-1.6, 24.2] }] }] } },
      { p: [0, 26] },
      { p: [0, 16], stop: { name: 'The Stacks', beats: [
        { look: [0, 2], acts: [
          { t: 0.3, k: 'thug', from: [-5.2, 0.8], to: [-4.6, 6.4] },
          { t: 0.9, k: 'thug', from: [5.2, 0.6], to: [4.4, 6.2] },
          { t: 1.8, k: 'thug', to: [-8, 4.2], y: 5.2, pop: true },
          { t: 2.4, k: 'thug', to: [7.6, 5.4], y: 2.6, pop: true }] },
        { look: [0, 2], acts: [
          { t: 0.2, k: 'suit', to: [-2.8, 5.7], pop: true },   /* 0.4.1: behind the crate, not inside it */
          { t: 0.8, k: 'thug', from: [6.2, -2.8], to: [5.0, 5.4] },  /* out from behind the Kestrel box's far corner (the old path walked through it) */
          { t: 2.2, k: 'thug', from: [7.6, -2.4], to: [5.6, 1.2] },
          { t: 3.0, k: 'suit', to: [-7.4, 5.6], y: 5.2, pop: true }] }] } },
      { p: [0, 8] },
      { p: [0, 2], stop: { name: 'Loading Bay', beats: [
        { look: [0, -8], acts: [
          { t: 0, k: 'thug', from: [2.6, -8], to: [2.4, -4.2] },
          { t: 1.2, k: 'thug', from: [-2, -9], to: [-2.6, -4.6] },
          { t: 2.0, k: 'suit', to: [-3.8, -3.4], pop: true }] },
        { look: [0, -8], acts: [
          { t: 0.4, k: 'thug', from: [-7.9, -6.6], to: [-4.6, -4.2], door: 'wh_fw' },   /* 0.4.1: lined up so he crosses the wall in the doorway, not beside it */
          { t: 0.9, k: 'thug', from: [7.4, -6.65], to: [4.6, -4.0], door: 'wh_fe' },   /* 0.4.1: likewise */
          { t: 1.6, k: 'guard', from: [0, -10], to: [0.2, -5.2] }] }] } },
      { p: [0, -6] },
      { p: [0, -14], stop: { name: 'The Warehouse', beats: [
        { look: [0, -27], acts: [
          { t: 0.3, k: 'thug', to: [-5, -22.9], pop: true },
          { t: 0.8, k: 'thug', to: [4.5, -24.9], pop: true },
          { t: 1.6, k: 'suit', from: [-6, -34.4], to: [-6, -31.8], y: 3.6, door: 'cw_bw' },
          { t: 2.2, k: 'suit', from: [6, -34.4], to: [6, -31.8], y: 3.6, door: 'cw_be' }] },
        { look: [0, -27], acts: [
          { t: 0.2, k: 'thug', from: [-15.7, -31.6], to: [-12.4, -30.0], y: 3.6, door: 'cw_w' },
          { t: 0.6, k: 'thug', from: [15.7, -31.6], to: [12.4, -30.0], y: 3.6, door: 'cw_e' },
          { t: 1.4, k: 'guard', from: [-9, -29], to: [-3, -25.5] },
          { t: 2.8, k: 'suit', to: [-2.6, -22.3], pop: true }] }] } },
      { p: [0, -30] }, { p: [0, -36] },
      { p: [0, -42], stop: { name: 'The Pier', beats: [
        { look: [-12, -54], acts: [
          { t: 0.3, k: 'thug', to: [-9.2, -47.6], y: 3.05, pop: true },
          { t: 0.9, k: 'thug', to: [-8.8, -49.8], y: 3.05, pop: true },
          { t: 1.6, k: 'suit', to: [-15, -52], y: 5.65, pop: true },
          { t: 2.3, k: 'thug', from: [-4.6, -53.0], to: [-5, -47.6] }   /* 0.4.1: out from behind the pier crate (he used to walk up out of the water over the pier edge) */] },
        { look: [0, -56], acts: [
          { t: 0.3, k: 'thug', to: [3.8, -48.4], pop: true },
          { t: 0.8, k: 'thug', to: [-3.4, -52.9], pop: true },
          { t: 1.5, k: 'guard', from: [4.8, -66], to: [2.2, -61.8] },
          { t: 2.2, k: 'suit', to: [-8.9, -53.0], y: 3.05, pop: true }] }] } },
      { p: [0, -50] },
      { p: [0, -54], stop: { name: 'The Enforcer', beats: [
        { look: [0, -70], boss: true, acts: [
          { t: 1.2, k: 'boss', from: [0, -78], to: [0, -66], marks: [[-2.4, -65], [2.2, -66.5], [0, -63.5]] },
          { t: 4.0, k: 'thug', to: [3.8, -60.9], pop: true },
          { t: 8.0, k: 'thug', to: [-3.6, -64.8], pop: true },
          { t: 12.0, k: 'suit', from: [-12.0, -72.56], to: [-9.0, -69.2], y: 3.05, door: 'wheel' }   /* 0.4.1: through the middle of the wheelhouse door */] }] } }
    ] }
];
