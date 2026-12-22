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
    /* 0.8.0: fuller, closer waves. go: metres up the rail the cop pushes on during a beat; ev: a set piece; amb: men who come out while he walks;
       bomb: a firebomber (shoot the bottle in the air or in his hand); run marks inside 7 m are rushers, one at most per beat; rage: the boss's crew at half health */
    route: [
      { p: [0, 46] },
      { p: [0, 36], stop: { name: 'The Gate', beats: [
        { look: [0, 20], acts: [
          { t: 0.4, k: 'thug', from: [-2.2, 20.6], to: [-1.8, 25.6] },
          { t: 1.3, k: 'thug', from: [6.6, 27.5], to: [3.6, 29.4], door: 'hut' },
          { t: 2.4, k: 'thug', to: [-4.4, 24.4], y: 2.6, pop: true }] },
        { look: [0.4, 20], acts: [
          { t: 0.3, k: 'thug', from: [1.5, 14.0], to: [2.0, 26.0], run: true },
          { t: 0.9, k: 'suit', from: [-1.6, 15.0], to: [-1.4, 24.6], run: true },
          { t: 1.6, k: 'thug', from: [6.6, 27.5], to: [3.9, 29.2], door: 'hut' },
          { t: 2.6, k: 'thug', to: [-4.0, 24.2], y: 2.6, pop: true }] },
        { look: [0.8, 20], ev: [{ t: 0.1, k: 'van' }], acts: [
          { t: 2.0, k: 'thug', from: [2.4, 20.6], to: [2.9, 27.8] },
          { t: 2.6, k: 'thug', from: [6.6, 27.5], to: [4.2, 30.0], door: 'hut' },
          { t: 3.3, k: 'suit', from: [1.6, 20.4], to: [2.0, 24.8] },
          { t: 4.2, k: 'guard', from: [2.6, 21.4], to: [3.1, 25.0], run: true }] }] } },
      { p: [3.1, 30.2] },
      { p: [3.1, 25.6], look: [-0.6, 14], amb: [
        { t: 0.1, k: 'thug', from: [-4.6, 19.8], to: [-1.0, 18.8] },
        { t: 0.7, k: 'thug', from: [4.8, 13.4], to: [2.6, 17.2] }] },
      { p: [1.0, 20.5] },
      { p: [0, 16], stop: { name: 'The Stacks', beats: [
        { look: [0, 2], acts: [
          { t: 0.3, k: 'thug', from: [-6.0, 0.4], to: [-4.2, 7.6] },
          { t: 0.8, k: 'thug', from: [5.2, 1.4], to: [4.6, 6.6] },
          { t: 1.5, k: 'thug', to: [2.2, 5.9], pop: true },
          { t: 2.3, k: 'thug', to: [7.3, 4.8], y: 2.6, pop: true }] },
        { look: [0, 2], acts: [
          { t: 0.2, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 0.7, k: 'thug', bomb: true, from: [0.6, -3.5], to: [0.4, 5.4], run: true },
          { t: 1.6, k: 'thug', from: [-6.0, 0.4], to: [-5.0, 7.0] },
          { t: 2.6, k: 'thug', from: [4.0, -4.0], to: [1.6, 9.6], run: true }] },
        { look: [0, 2], go: 1.5, acts: [
          { t: 0.3, k: 'guard', from: [-0.6, -4.6], to: [-0.8, 6.2], run: true },
          { t: 0.8, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 1.4, k: 'thug', from: [5.2, 1.4], to: [5.0, 7.6] },
          { t: 2.0, k: 'suit', to: [7.3, 4.4], y: 2.6, pop: true },
          { t: 2.6, k: 'thug', from: [-6.0, 0.4], to: [-4.0, 7.4] }] }] } },
      { p: [0, 8] },
      { p: [0, 2], stop: { name: 'Loading Bay', beats: [
        { look: [0, -8], acts: [
          { t: 0, k: 'thug', from: [2.2, -9.5], to: [2.2, -4.4] },
          { t: 0.9, k: 'thug', from: [-2, -9], to: [-2.4, -4.6] },
          { t: 1.8, k: 'suit', to: [-3.8, -3.4], pop: true },
          { t: 2.4, k: 'suit', from: [3.0, -10.5], to: [0.4, -5.8] }] },
        { look: [0, -8], acts: [
          { t: 0.4, k: 'thug', from: [-7.9, -6.6], to: [-4.5, -4.3], door: 'wh_fw' },
          { t: 0.8, k: 'thug', from: [7.4, -6.65], to: [4.6, -4.3], door: 'wh_fe' },
          { t: 1.4, k: 'guard', from: [0, -12], to: [0.2, -5.2] },
          { t: 2.6, k: 'thug', from: [-2.4, -9.5], to: [-1.8, -3.6], run: true }] },
        { look: [0, -8], go: 1.0, acts: [
          { t: 0.2, k: 'thug', bomb: true, from: [-1.2, -14], to: [-1.4, -8.4], run: true },
          { t: 0.8, k: 'suit', from: [2.4, -13], to: [2.2, -7.4], run: true },
          { t: 1.8, k: 'guard', from: [0.6, -14], to: [0.6, -5.8], run: true }] }] } },
      { p: [0, -5.4], look: [0, -14], amb: [
        { t: 0.1, k: 'thug', to: [5.4, -13.1], pop: true },
        { t: 0.6, k: 'thug', to: [-6.0, -15.1], pop: true }] },
      { p: [0, -14], stop: { name: 'The Warehouse', beats: [
        { look: [0, -27, 1.9], acts: [
          { t: 0.3, k: 'thug', to: [-5, -22.9], pop: true },
          { t: 0.8, k: 'thug', to: [4.5, -24.9], pop: true },
          { t: 1.4, k: 'thug', from: [-1.4, -31.5], to: [-1.6, -25.8] },
          { t: 1.9, k: 'thug', from: [-3.4, -31.5], to: [-3.5, -25.6] }] },
        { look: [0, -27, 2.4], go: 3, acts: [
          { t: 0.3, k: 'suit', from: [-6, -34.4], to: [-6, -31.4], y: 3.6, door: 'cw_bw' },
          { t: 0.8, k: 'suit', from: [6, -34.4], to: [6, -31.4], y: 3.6, door: 'cw_be' },
          { t: 1.4, k: 'guard', from: [-9, -29.6], to: [-3.4, -26.4] },
          { t: 2.6, k: 'thug', from: [7.0, -29.4], to: [2.0, -23.6], run: true }] },
        { look: [0, -30, 2.4], go: 6, acts: [
          { t: 0.2, k: 'thug', bomb: true, from: [6, -34.4], to: [5.0, -31.2], y: 3.6, door: 'cw_be' },
          { t: 0.6, k: 'thug', from: [-15.7, -31.6], to: [-7.6, -31.3], y: 3.6, door: 'cw_w', run: true },
          { t: 1.0, k: 'guard', from: [1.8, -37], to: [1.4, -28.6], run: true },
          { t: 1.8, k: 'suit', from: [-2.0, -37], to: [-1.8, -29.4], run: true },
          { t: 2.6, k: 'suit', from: [7.0, -29.4], to: [3.9, -28.0], run: true }] }] } },
      { p: [0, -33], look: [0, -44], amb: [
        { t: 0.1, k: 'thug', from: [-7.4, -36.6], to: [-2.4, -39.6], run: true },
        { t: 0.6, k: 'thug', from: [7.4, -36.6], to: [2.4, -40.0], run: true }] },
      { p: [0, -42], stop: { name: 'The Pier', beats: [
        { look: [-9, -54, 2.2], acts: [
          { t: 0.3, k: 'thug', to: [-9.2, -48.6], y: 3.05, pop: true },
          { t: 0.9, k: 'thug', to: [-8.9, -51.4], y: 3.05, pop: true },
          { t: 1.5, k: 'thug', from: [-4.6, -53.2], to: [-3.6, -49.4] },
          { t: 2.3, k: 'suit', to: [-9.0, -53.6], y: 3.05, pop: true }] },
        { look: [0, -56], acts: [
          { t: 0.3, k: 'thug', to: [3.7, -47.4], pop: true },
          { t: 0.8, k: 'thug', from: [2.7, -61.2], to: [3.4, -51.2], run: true },
          { t: 1.3, k: 'thug', to: [-3.4, -52.9], pop: true },
          { t: 2.0, k: 'guard', from: [0.6, -64], to: [0.8, -53.4], run: true }] },
        { look: [-2, -56, 1.8], go: 3, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [-9.0, -53.2], y: 3.05, pop: true },
          { t: 0.6, k: 'suit', from: [2.4, -64], to: [2.4, -54.6], run: true },
          { t: 1.2, k: 'guard', from: [-1.4, -65], to: [-1.2, -55.6], run: true },
          { t: 2.0, k: 'thug', from: [0.6, -65], to: [0.6, -51.6], run: true }] }] } },
      { p: [0, -50] },
      { p: [0, -54], stop: { name: 'The Enforcer', beats: [
        { look: [0, -70], boss: true, acts: [
          { t: 1.2, k: 'boss', from: [-1.2, -73.6], to: [-1.6, -66.5], marks: [[-2.0, -65], [2.2, -66.5], [0, -63.5], [-1.4, -67.6]] },
          { t: 5.0, k: 'thug', to: [3.8, -61.0], pop: true },
          { t: 9.0, k: 'thug', to: [-3.6, -65.0], pop: true },
          { t: 13.0, k: 'suit', from: [-12.0, -72.56], to: [-9.0, -66.0], y: 3.05, door: 'wheel' }],
          rage: [
          { t: 0.6, k: 'thug', bomb: true, to: [-9.0, -62.6], y: 3.05, pop: true },
          { t: 1.4, k: 'guard', from: [4.5, -74.4], to: [3.1, -64.4], run: true },
          { t: 5.0, k: 'suit', to: [3.8, -61.0], pop: true }] }] } }
    ] }
];
