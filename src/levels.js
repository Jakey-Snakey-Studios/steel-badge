// Steel Badge episodes. Each carries its own rail, stops and beats; build() makes its world the first time it is played.
// Route nodes: p = [x, z] (x east, z south; the rail runs toward -z). A node with a stop holds the shootouts (beats).
// A beat: look = where the camera faces; acts = who appears and when:
//   { t: seconds into the beat, k: thug | suit | guard | civ | boss, from: [x, z] (a start the cop can't see), to: [x, z] (the mark),
//     y: mark height (container tops, catwalks, the ship's deck), pop: rises from a crouch behind cover at the mark,
//     run: moves at a run, away: [x, z] where a civilian runs off to, hold: how long a civilian cowers first,
//     shots: aims before ducking back out the way he came (0 = fights to the end), marks: points a boss moves between,
//     door: a door in harbor.js that swings open 0.35 s before he steps through it (no from: he starts just inside it),
//     via: [[x, z], ...] corners he walks round, climb: up over an edge from 2 m below his mark's height, rope: metres he slides down a line }
// 0.8.2: nobody appears in the open: tools/qa/entrance.mjs checks that every man is out of sight when he arrives and walks clear of doors and cover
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
          { t: 0.4, k: 'thug', from: [-4.8, 21.4], via: [[-2.2, 21.6]], to: [-1.6, 26.4] },
          { t: 1.3, k: 'thug', to: [3.6, 29.6], door: 'hut' },
          { t: 2.4, k: 'thug', from: [-4.6, 22.4], to: [-4.4, 24.4], y: 2.6, climb: true }] },
        { look: [0.4, 20], acts: [
          { t: 0.3, k: 'thug', from: [5.2, 19.8], via: [[2.6, 20.0]], to: [2.0, 26.0], run: true },
          { t: 0.9, k: 'suit', from: [-5.0, 21.4], via: [[-2.2, 21.4]], to: [-1.4, 25.4], run: true },
          { t: 1.6, k: 'thug', to: [3.9, 29.6], door: 'hut' },
          { t: 2.6, k: 'thug', from: [-4.2, 22.4], to: [-4.0, 24.2], y: 2.6, climb: true }] },
        { look: [0.8, 20], ev: [{ t: 0.1, k: 'van' }], acts: [
          { t: 2.0, k: 'thug', from: [-1.5, 25.0], via: [[1.0, 26.2]], to: [2.9, 28.4], run: true },
          { t: 2.6, k: 'thug', to: [4.2, 30.4], door: 'hut' },
          { t: 3.3, k: 'suit', from: [5.2, 19.8], via: [[2.6, 20.0]], to: [2.2, 25.4], run: true },
          { t: 4.2, k: 'guard', from: [-1.5, 25.0], via: [[0.8, 25.6]], to: [3.4, 26.4], run: true }] }] } },
      { p: [3.1, 30.2] },
      { p: [3.1, 25.6], look: [-0.6, 14], amb: [
        { t: 0.1, k: 'thug', from: [-5.0, 21.2], via: [[-2.4, 20.8]], to: [-0.8, 19.0] },
        { t: 0.7, k: 'thug', from: [8.0, 13.6], via: [[6.2, 14.6]], to: [2.6, 17.2], run: true }] },
      { p: [1.0, 20.5] },
      { p: [0, 16], stop: { name: 'The Stacks', beats: [
        { look: [0, 2], go: 1.0, acts: [
          { t: 0.3, k: 'thug', via: [[-4.4, 3.6]], to: [-4.6, 7.8], door: 'wh_fw', run: true },
          { t: 0.8, k: 'thug', from: [8.4, 6.5], via: [[6.2, 6.5]], to: [4.6, 7.4] },
          { t: 1.5, k: 'thug', to: [2.2, 5.9], pop: true },
          { t: 2.3, k: 'thug', from: [9.5, 4.8], to: [7.3, 4.8], y: 2.6, climb: true }] },
        { look: [0, 2], go: 2.0, acts: [
          { t: 0.2, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 0.7, k: 'thug', bomb: true, from: [5.4, -7.8], via: [[2.6, -7.6], [1.2, -3.0]], to: [0.4, 5.4], run: true },
          { t: 1.4, k: 'thug', from: [-8.4, 6.5], via: [[-6.2, 6.5]], to: [-5.0, 7.2] },
          { t: 2.4, k: 'thug', from: [8.4, 6.5], via: [[6.2, 6.5], [5.2, 8.0], [2.6, 8.3]], to: [2.0, 10.2], run: true }] },
        { look: [0, 2], go: 2.5, acts: [
          { t: 0.3, k: 'guard', from: [-5.4, -7.8], via: [[-2.6, -7.6], [-1.4, -3.0]], to: [-0.6, 6.4], run: true },
          { t: 0.8, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 1.4, k: 'thug', from: [8.4, 6.5], via: [[6.2, 6.5]], to: [4.1, 6.8] },
          { t: 2.0, k: 'suit', from: [9.5, 3.0], to: [7.0, 3.0], y: 2.6, climb: true },
          { t: 2.6, k: 'thug', from: [-8.4, 6.5], via: [[-6.2, 6.5]], to: [-4.2, 7.7] }] }] } },
      { p: [0, 8] },
      { p: [0, 2], stop: { name: 'Loading Bay', beats: [
        { look: [0, -8], acts: [
          { t: 0, k: 'thug', from: [5.6, -7.9], via: [[2.7, -7.7]], to: [2.2, -4.4], run: true },
          { t: 0.9, k: 'thug', from: [-5.6, -7.9], via: [[-2.7, -7.7]], to: [-2.4, -4.6], run: true },
          { t: 1.8, k: 'suit', to: [-3.8, -3.4], pop: true },
          { t: 2.4, k: 'suit', from: [5.6, -8.2], via: [[2.6, -8.0]], to: [0.4, -5.8] }] },
        { look: [0, -8], acts: [
          { t: 0.4, k: 'thug', to: [-4.3, -4.2], door: 'wh_fw' },
          { t: 0.8, k: 'thug', to: [4.4, -4.2], door: 'wh_fe' },
          { t: 1.4, k: 'guard', tpl: 'guard_swat', from: [0.2, -8.0], to: [0.2, -5.2], rope: 8.0 },
          { t: 2.6, k: 'thug', from: [-5.6, -7.9], via: [[-2.7, -7.7]], to: [-1.8, -3.6], run: true }] },
        { look: [0, -8], go: 1.0, acts: [
          { t: 0.2, k: 'thug', bomb: true, from: [-5.6, -8.4], via: [[-2.8, -8.2]], to: [-1.4, -8.0], run: true },
          { t: 0.8, k: 'suit', from: [5.6, -8.0], via: [[2.8, -7.8]], to: [2.4, -6.8], run: true },
          { t: 1.8, k: 'guard', tpl: 'guard_swat', from: [0.6, -7.8], to: [0.6, -5.4], rope: 8.0 }] }] } },
      { p: [0, -5.4], look: [0, -14], amb: [
        { t: 0.1, k: 'thug', to: [5.4, -13.1], pop: true },
        { t: 0.6, k: 'thug', to: [-6.0, -15.1], pop: true }] },
      { p: [0, -14], stop: { name: 'The Warehouse', beats: [
        { look: [0, -27, 1.9], acts: [
          { t: 0.3, k: 'thug', to: [-5, -22.9], pop: true },
          { t: 0.8, k: 'thug', to: [4.5, -24.9], pop: true },
          { t: 1.2, k: 'guard', tpl: 'guard_swat', from: [0.6, -21.6], to: [0.8, -20.6], rope: 8.0 },
          { t: 1.9, k: 'thug', from: [-5.6, -35.4], via: [[-2.6, -35.2]], to: [-1.6, -25.8], run: true }] },
        { look: [0, -27, 2.4], go: 4.5, acts: [
          { t: 0.3, k: 'suit', to: [-6, -31.4], y: 3.6, door: 'cw_bw' },
          { t: 0.8, k: 'suit', to: [6, -31.4], y: 3.6, door: 'cw_be' },
          { t: 1.4, k: 'guard', tpl: 'guard_swat', from: [-0.8, -25.6], to: [-1.2, -24.0], rope: 8.0 },
          { t: 2.4, k: 'thug', from: [5.6, -35.4], via: [[2.6, -35.2]], to: [2.0, -24.4], run: true }] },
        { look: [0, -30, 2.4], go: 8, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [5.0, -31.2], y: 3.6, door: 'cw_be' },
          { t: 0.6, k: 'thug', to: [-6.2, -31.3], y: 3.6, door: 'cw_w', run: true },
          { t: 1.0, k: 'guard', tpl: 'guard_swat', from: [1.3, -27.4], to: [1.4, -26.6], rope: 8.0 },
          { t: 1.8, k: 'suit', from: [-5.6, -35.4], via: [[-2.6, -35.2]], to: [-1.8, -28.4], run: true },
          { t: 2.6, k: 'suit', from: [5.6, -35.4], via: [[2.6, -35.2]], to: [3.0, -28.4], run: true }] }] } },
      { p: [0, -33], look: [0, -44], amb: [
        { t: 0.1, k: 'thug', from: [-7.4, -36.6], to: [-2.4, -39.6], run: true },
        { t: 0.6, k: 'thug', from: [7.4, -36.6], to: [2.4, -40.0], run: true }] },
      /* 0.8.2: the pier: he pushes up to the men, and they come out of the container, over the pier's edge from a boat, or from behind the crates */
      { p: [0, -42], stop: { name: 'The Pier', beats: [
        { look: [-9, -54, 2.0], go: 2.5, acts: [
          { t: 0.3, k: 'thug', to: [-9.2, -48.6], y: 3.05, pop: true },
          { t: 0.9, k: 'thug', to: [-8.9, -51.4], y: 3.05, pop: true },
          { t: 1.5, k: 'thug', from: [-6.5, -50.3], via: [[-4.8, -50.1]], to: [-3.5, -48.9], climb: true },
          { t: 2.3, k: 'suit', from: [-6.5, -51.0], via: [[-4.8, -50.8]], to: [-2.0, -50.0], climb: true }] },
        { look: [0.6, -56], go: 3.0, acts: [
          { t: 0.3, k: 'thug', to: [3.6, -50.0], door: 'pc' },
          { t: 0.8, k: 'thug', to: [2.2, -52.5], pop: true },
          { t: 1.3, k: 'thug', to: [-3.4, -52.9], pop: true },
          { t: 2.2, k: 'guard', via: [[3.4, -50.3]], to: [1.0, -49.9], door: 'pc', run: true }] },
        { look: [0.4, -56], go: 4.0, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [-3.4, -52.9], pop: true },
          { t: 0.6, k: 'suit', to: [3.2, -50.9], door: 'pc' },
          { t: 1.6, k: 'guard', via: [[3.6, -50.6]], to: [0.9, -50.2], door: 'pc', run: true },
          { t: 2.4, k: 'thug', from: [-6.5, -52.6], via: [[-4.8, -51.2]], to: [-1.6, -50.8], climb: true, run: true }] }] } },
      { p: [0, -50] },
      { p: [0, -60], stop: { name: 'The Enforcer', beats: [
        { look: [0, -70], boss: true, acts: [
          { t: 0.6, k: 'boss', to: [-2.0, -66.6], door: 'bc', marks: [[-2.0, -66.0], [1.9, -66.8], [0, -64.8], [-1.2, -67.4]] },
          { t: 5.0, k: 'thug', to: [3.5, -67.8], pop: true },
          { t: 9.0, k: 'thug', to: [-3.8, -66.5], pop: true },
          { t: 13.0, k: 'suit', from: [6.5, -65.3], to: [3.0, -65.2], climb: true }],
          rage: [
          { t: 0.6, k: 'thug', bomb: true, from: [6.5, -65.3], to: [3.0, -65.0], climb: true },
          { t: 1.7, k: 'guard', from: [-6.5, -64.0], to: [-3.0, -64.0], climb: true },
          { t: 6.0, k: 'suit', to: [3.5, -67.8], pop: true }] }] } }
    ] }
];
