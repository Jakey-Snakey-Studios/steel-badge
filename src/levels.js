// Steel Badge episodes. Each carries its own rail, stops and beats; build() makes its world the first time it is played.
// Route nodes: p = [x, z] (x east, z south; the rail runs toward -z). A node with a stop holds the shootouts (beats).
// A beat: look = where the camera faces; acts = who appears and when:
//   { t: seconds into the beat, k: thug | suit | guard | civ | boss, from: [x, z] (hidden start), to: [x, z] (the mark),
//     y: mark height (container tops, catwalks, the ship's deck), pop: rises from a crouch behind cover at the mark,
//     run: moves at a run, away: [x, z] where a civilian runs off to, hold: how long a civilian cowers first,
//     shots: aims before ducking back out the way he came (0 = fights to the end), marks: points a boss moves between }
import { buildHarbor } from './harbor.js';

export const LEVELS = [
  { id: 'harbor', name: 'Harbor Run', full: 'Episode 1 · Harbor Run', place: 'Port Halcyon Docks', time: 'Afternoon', clear: 'Docks Secured', build: buildHarbor,
    boss: { name: 'Brick Halloran', sub: 'Black Meridian Dock Boss' },
    route: [
      { p: [0, 46] },
      { p: [0, 36], stop: { name: 'The Gate', beats: [
        { look: [0, 20], acts: [
          { t: 0.4, k: 'thug', from: [-4, 21.6], to: [-1.8, 23.6] },
          { t: 1.3, k: 'thug', from: [4.6, 20.6], to: [2.6, 22.4] },
          { t: 2.6, k: 'thug', to: [-9.5, 19.6], y: 5.2, pop: true }] },
        { look: [0, 20], acts: [
          { t: 0.2, k: 'civ', from: [-14, 29], to: [-6, 29.5], away: [14, 30], run: true, hold: 0 },
          { t: 0.9, k: 'thug', from: [7.6, 14.4], to: [3.0, 17.0] },
          { t: 1.6, k: 'thug', to: [3.6, 30.6], pop: true },
          { t: 2.4, k: 'suit', from: [-7.6, 13.4], to: [-2.2, 18.6] }] }] } },
      { p: [0, 26] },
      { p: [0, 16], stop: { name: 'The Stacks', beats: [
        { look: [0, 2], acts: [
          { t: 0.3, k: 'thug', from: [-5.2, 0.8], to: [-4.6, 6.4] },
          { t: 0.9, k: 'thug', from: [5.2, 0.6], to: [4.4, 6.2] },
          { t: 1.8, k: 'thug', to: [-8, 4.2], y: 5.2, pop: true },
          { t: 2.4, k: 'thug', to: [8, 2.4], y: 2.6, pop: true }] },
        { look: [0, 2], acts: [
          { t: 0.2, k: 'suit', to: [-2.8, 6.9], pop: true },
          { t: 0.8, k: 'thug', from: [6.2, -2.8], to: [5.4, 3.2] },  /* out from behind the Kestrel box's far corner (the old path walked through it) */
          { t: 1.4, k: 'civ', from: [-11, 1.5], to: [-3, 1.2], away: [-3, -4], run: true, hold: 0.5 },
          { t: 2.2, k: 'thug', from: [7.6, -2.4], to: [5.6, 1.2] },
          { t: 3.0, k: 'suit', to: [-8, 1.6], y: 5.2, pop: true }] }] } },
      { p: [0, 8] },
      { p: [0, 2], stop: { name: 'Loading Bay', beats: [
        { look: [0, -8], acts: [
          /* the hostage: a dock worker cowers at the roller door with a gunman behind him */
          { t: 0, k: 'civ', to: [1.2, -3.2], hold: 99, away: [8, 4], run: true },
          { t: 0, k: 'thug', from: [2.6, -8], to: [2.4, -4.2] },
          { t: 1.2, k: 'thug', from: [-2, -9], to: [-2.6, -4.6] },
          { t: 2.0, k: 'suit', to: [-3.8, -3.4], pop: true }] },
        { look: [0, -8], acts: [
          { t: 0.4, k: 'thug', from: [-9, -3.8], to: [-4.2, -4.6] },
          { t: 0.9, k: 'thug', from: [9, -3.6], to: [4.4, -4.4] },
          { t: 1.6, k: 'guard', from: [0, -10], to: [0.2, -5.2] }] }] } },
      { p: [0, -6] },
      { p: [0, -10], stop: { name: 'The Warehouse', beats: [
        { look: [0, -26], acts: [
          { t: 0.3, k: 'thug', to: [-5, -22.9], pop: true },
          { t: 0.8, k: 'thug', to: [4.5, -24.9], pop: true },
          { t: 1.6, k: 'suit', to: [-6, -31.6], y: 3.6, pop: true },
          { t: 2.2, k: 'suit', to: [6, -31.6], y: 3.6, pop: true }] },
        { look: [0, -26], acts: [
          { t: 0.2, k: 'thug', to: [-12.8, -28], y: 3.6, pop: true },
          { t: 0.6, k: 'thug', to: [12.8, -27], y: 3.6, pop: true },
          { t: 1.4, k: 'guard', from: [-9, -29], to: [-3, -27.5] },
          { t: 2.0, k: 'civ', from: [9, -26], to: [3, -20], away: [3, -8], run: true, hold: 0.4 },
          { t: 2.8, k: 'suit', to: [-2.8, -19.6], pop: true }] }] } },
      { p: [0, -30] }, { p: [0, -36] },
      { p: [0, -42], stop: { name: 'The Pier', beats: [
        { look: [-12, -54], acts: [
          { t: 0.3, k: 'thug', to: [-9.4, -50], y: 3.05, pop: true },
          { t: 0.9, k: 'thug', to: [-9.4, -56], y: 3.05, pop: true },
          { t: 1.6, k: 'suit', to: [-15, -52], y: 5.65, pop: true },
          { t: 2.3, k: 'thug', from: [-7.6, -45.8], to: [-5, -47.6] }] },
        { look: [0, -56], acts: [
          { t: 0.3, k: 'thug', to: [3.6, -46.9], pop: true },
          { t: 0.8, k: 'thug', to: [-3.4, -52.9], pop: true },
          { t: 1.5, k: 'guard', from: [4.8, -66], to: [2.2, -61.8] },
          { t: 2.2, k: 'suit', to: [-10, -60], y: 3.05, pop: true }] }] } },
      { p: [0, -50] },
      { p: [0, -54], stop: { name: 'The Enforcer', beats: [
        { look: [0, -70], boss: true, acts: [
          { t: 1.2, k: 'boss', from: [0, -78], to: [0, -69], marks: [[-2.6, -68], [2.4, -70], [0, -66.5]] },
          { t: 4.0, k: 'thug', to: [3.8, -60.9], pop: true },
          { t: 8.0, k: 'thug', to: [-3.6, -64.8], pop: true },
          { t: 12.0, k: 'suit', to: [-10, -66], y: 3.05, pop: true }] }] } }
    ] }
];
