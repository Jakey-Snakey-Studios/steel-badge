// Steel Badge episodes. Each carries its own rail, stops and beats; build() makes its world the first time it is played.
// Route nodes: p = [x, z] (x east, z south; the rail runs toward -z). A node with a stop holds the shootouts (beats).
// A beat: look = where the camera faces; acts = who appears and when:
//   { t: seconds into the beat, k: thug | suit | guard | civ | boss, from: [x, z] (a start the cop can't see), to: [x, z] (the mark),
//     y: mark height (container tops, catwalks, the ship's deck), pop: rises from a crouch behind cover at the mark (with a from: he rises there, then steps out to the mark),
//     run: moves at a run, away: [x, z] where a civilian runs off to, hold: how long a civilian cowers first,
//     stance: idle (wide leg to the left of the screen) or idle_m (to the right), for a man with little cover on one side,
//     shots: aims before ducking back out the way he came (0 = fights to the end), marks: points a boss moves between,
//     door: a door in harbor.js that swings open 0.35 s before he steps through it (no from: he starts just inside it),
//     via: [[x, z], ...] corners he walks round, climb: up over an edge from 2 m below his mark's height, rope: metres he slides down a line }
// 0.8.2: nobody appears in the open: tools/qa/entrance.mjs checks that every man is out of sight when he arrives and walks clear of doors and cover
// 0.3.0: every gunman has a visible entrance: a door, a gap, a run in, or a rise from behind solid cover (never from behind see-through rails)
// 0.12.0: surge: a stop's last wave, two groups of three; its first man down always drops a powered round (rounds.js)
import { buildHarbor } from './harbor.js';
import { buildTower, OX } from './tower.js';
import { buildLine } from './line.js';
import { EP3 } from './ep3.js';
import { buildVisit } from './visit.js';
import { EP5 } from './ep5.js';
import { buildPoint } from './point.js';
import { EP4 } from './ep4.js';

export const LEVELS = [
  { id: 'harbor', name: 'Harbor Run', full: 'Episode 1 · Harbor Run', outro: 'Dispatch: The shipping papers name one address. Halcyon Trust, downtown.',
    /* 0.18.0 the camera as he arrives and as he leaves (scenes.js) */
    open: { keys: [{ t: 0, p: [5, 17, 68], l: [2, 5, -10] }, { t: 1.8, p: [3.4, 11.5, 61], l: [1, 4, 5] }, { t: 4.4, p: [0, 2.4, 49], l: [0, 1.7, 34] }] },
    close: { wait: 2, keys: [{ t: 0, p: [0.4, 2.2, -60.4], l: [-0.8, 0.7, -66.5] }, { t: 2.4, p: [3.5, 6, -59], l: [-0.5, 1.2, -69] }, { t: 6.2, p: [8, 14, -60], l: [0, 6, -135] }] },
    place: 'Port Halcyon Docks', time: 'Afternoon', clear: 'Docks Secured', build: buildHarbor,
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
          { t: 4.2, k: 'guard', from: [-1.5, 25.0], via: [[0.8, 26.3]], to: [2.7, 26.4], run: true }] },   /* 0.21.0: in the gap between the other two, not behind one of them */
        { look: [0.8, 20], surge: true, acts: [
          { t: 0.2, k: 'thug', from: [-1.5, 25.0], via: [[1.0, 26.2]], to: [2.9, 28.4], run: true },
          { t: 0.7, k: 'thug', to: [4.2, 30.4], door: 'hut' },
          { t: 1.2, k: 'suit', from: [5.2, 19.8], via: [[2.6, 20.0]], to: [2.2, 25.4], run: true },
          { t: 3.6, k: 'thug', from: [-1.5, 25.0], to: [1.3, 27.2], run: true },
          { t: 4.0, k: 'guard', from: [-1.5, 25.0], via: [[0.8, 26.1]], to: [2.7, 26.4], run: true }] }] } },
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
          { t: 2.3, k: 'thug', from: [9.62, 4.8], to: [7.3, 4.8], y: 2.6, climb: true }] },
        { look: [0, 2], go: 2.0, acts: [
          { t: 0.2, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 0.7, k: 'thug', bomb: true, from: [5.4, -7.8], via: [[2.6, -7.6], [1.2, -3.0]], to: [0.4, 5.4], run: true },
          { t: 1.4, k: 'thug', from: [-8.4, 6.5], via: [[-6.2, 6.5]], to: [-5.0, 7.2] },
          { t: 2.4, k: 'thug', from: [8.4, 6.5], via: [[6.2, 6.5], [5.2, 8.0], [2.6, 8.3]], to: [2.0, 10.2], run: true }] },
        { look: [0, 2], go: 2.5, acts: [
          { t: 0.3, k: 'guard', from: [-5.4, -7.8], via: [[-2.6, -7.6], [-1.4, -3.0]], to: [-0.6, 6.4], run: true },
          { t: 0.8, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 1.4, k: 'thug', from: [8.4, 6.5], via: [[6.2, 6.5]], to: [4.1, 6.8] },
          { t: 2.0, k: 'suit', from: [9.62, 3.0], to: [7.0, 3.0], y: 2.6, climb: true },
          { t: 2.6, k: 'thug', from: [-8.4, 6.5], via: [[-6.2, 6.5]], to: [-4.2, 7.7] }] },
        { look: [0, 2], go: 2.5, surge: true, acts: [
          { t: 0.2, k: 'thug', to: [2.2, 5.9], pop: true },
          { t: 0.5, k: 'suit', to: [-2.8, 5.7], pop: true },
          { t: 1.0, k: 'guard', from: [-5.4, -7.8], via: [[-2.6, -7.6], [-1.4, -3.0]], to: [-0.6, 6.4], run: true },
          { t: 3.4, k: 'thug', from: [8.4, 6.5], via: [[6.2, 6.5]], to: [4.1, 6.8], run: true },
          { t: 3.8, k: 'thug', from: [-8.4, 6.5], via: [[-6.2, 6.5]], to: [-4.2, 7.7], run: true },
          { t: 4.4, k: 'suit', from: [9.62, 3.0], to: [7.0, 3.0], y: 2.6, climb: true }] }] } },
      { p: [0, 8] },
      { p: [0, 2], stop: { name: 'Loading Bay', beats: [
        { look: [0, -8], acts: [
          { t: 0, k: 'thug', from: [5.6, -7.9], via: [[2.7, -7.7]], to: [2.2, -4.4], run: true },
          { t: 0.9, k: 'thug', from: [-5.6, -7.9], via: [[-2.7, -7.7]], to: [-2.4, -4.6], run: true },
          { t: 1.8, k: 'suit', to: [-3.9, -3.4], pop: true, stance: 'idle' },   /* 0.21.0: the crate only reaches 0.3 m past him on his gun side, so his wide leg goes the other way */
          { t: 2.4, k: 'suit', from: [5.6, -8.2], via: [[2.6, -8.0]], to: [0.4, -5.8] }] },
        { look: [0, -8], acts: [
          { t: 0.4, k: 'thug', to: [-4.3, -4.2], door: 'wh_fw' },
          { t: 0.8, k: 'thug', to: [4.4, -4.2], door: 'wh_fe' },
          { t: 1.4, k: 'guard', tpl: 'rb_mask', from: [0.2, -8.0], to: [0.2, -5.2], rope: 8.0 },
          { t: 2.6, k: 'thug', from: [-5.6, -7.9], via: [[-2.7, -7.7]], to: [-1.8, -3.6], run: true }] },
        { look: [0, -8], go: 1.0, acts: [
          { t: 0.2, k: 'thug', bomb: true, from: [-5.6, -8.4], via: [[-2.8, -8.2]], to: [-1.4, -8.0], run: true },
          { t: 0.8, k: 'suit', from: [5.6, -8.0], via: [[2.8, -7.8]], to: [2.4, -6.8], run: true },
          { t: 1.8, k: 'guard', tpl: 'rb_mask', from: [0.6, -7.8], to: [0.6, -5.4], rope: 8.0 }] },
        { look: [0, -8], go: 1.0, surge: true, acts: [
          { t: 0.2, k: 'thug', to: [-3.1, -4.4], door: 'wh_fw' },
          { t: 0.4, k: 'thug', to: [3.2, -4.4], door: 'wh_fe' },
          { t: 1.0, k: 'guard', tpl: 'rb_mask', from: [0.2, -8.0], to: [0.2, -5.2], rope: 8.0 },
          { t: 3.4, k: 'thug', from: [5.6, -7.9], via: [[2.7, -7.7]], to: [1.9, -5.6], run: true },
          { t: 3.7, k: 'thug', from: [-5.6, -7.9], via: [[-2.7, -7.7]], to: [-1.6, -5.7], run: true },
          { t: 4.4, k: 'suit', from: [5.6, -8.2], via: [[2.6, -8.0]], to: [1.2, -6.8], run: true }] }] } },
      { p: [0, -5.4], look: [0, -14], amb: [
        { t: 0.1, k: 'thug', to: [5.4, -13.1], pop: true },
        { t: 0.6, k: 'thug', to: [-6.0, -15.1], pop: true }] },
      { p: [0, -14], stop: { name: 'The Warehouse', beats: [
        { look: [0, -27, 1.9], acts: [
          { t: 0.3, k: 'thug', to: [-5, -22.9], pop: true },
          { t: 0.8, k: 'thug', to: [4.5, -24.9], pop: true },
          { t: 1.2, k: 'guard', tpl: 'rb_mask', from: [0.0, -21.6], to: [0.1, -20.6], rope: 8.0 },
          { t: 1.9, k: 'thug', from: [-5.6, -35.4], via: [[-2.6, -35.2]], to: [-1.6, -25.8], run: true }] },
        { look: [0, -27, 2.4], go: 4.5, acts: [
          { t: 0.3, k: 'suit', to: [-6, -31.4], y: 3.6, door: 'cw_bw' },
          { t: 0.8, k: 'suit', to: [6, -31.4], y: 3.6, door: 'cw_be' },
          { t: 1.4, k: 'guard', tpl: 'rb_mask', from: [-0.8, -25.6], to: [-1.2, -24.0], rope: 8.0 },
          { t: 2.4, k: 'thug', from: [5.6, -35.4], via: [[2.6, -35.2]], to: [2.0, -24.4], run: true }] },
        { look: [0, -30, 2.4], go: 8, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [5.0, -31.2], y: 3.6, door: 'cw_be' },
          { t: 0.6, k: 'thug', to: [-6.2, -31.3], y: 3.6, door: 'cw_w', run: true },
          { t: 1.0, k: 'guard', tpl: 'rb_mask', from: [-0.5, -27.4], to: [-0.6, -26.6], rope: 8.0 },
          { t: 1.8, k: 'suit', from: [-5.6, -35.4], via: [[-2.6, -35.2]], to: [-1.8, -28.4], run: true },
          { t: 2.6, k: 'suit', from: [5.6, -35.4], via: [[2.6, -35.2]], to: [3.0, -29.4], run: true }] },
        { look: [0, -30, 2.4], go: 8, surge: true, acts: [
          { t: 0.2, k: 'thug', to: [5.0, -31.2], y: 3.6, door: 'cw_be' },
          { t: 0.5, k: 'suit', from: [-5.6, -35.4], via: [[-2.6, -35.2]], to: [-1.8, -28.4], run: true },
          { t: 0.9, k: 'suit', from: [5.6, -35.4], via: [[2.6, -35.2]], to: [3.0, -29.4], run: true },
          { t: 3.4, k: 'guard', tpl: 'rb_mask', from: [-0.5, -27.4], to: [-0.6, -26.6], rope: 8.0 },
          { t: 3.8, k: 'thug', to: [-6.2, -31.3], y: 3.6, door: 'cw_w', run: true },
          { t: 4.2, k: 'thug', from: [-5.6, -35.4], via: [[-2.6, -35.2]], to: [0.8, -29.6], run: true }] }] } },
      { p: [0, -33], look: [0, -44], amb: [
        { t: 0.1, k: 'thug', from: [-7.4, -36.6], to: [-2.4, -39.6], run: true },
        { t: 0.6, k: 'thug', from: [7.4, -36.6], to: [2.4, -40.0], run: true }] },
      /* 0.8.2: the pier: he pushes up to the men, and they come out of the container, over the pier's edge from a boat, or from behind the crates */
      { p: [0, -42], stop: { name: 'The Pier', beats: [
        { look: [-9, -54, 2.0], go: 2.5, acts: [
          { t: 0.3, k: 'thug', tpl: 'rb_beanie', to: [-9.2, -48.6], y: 3.05, pop: true },
          { t: 0.9, k: 'thug', tpl: 'rb_tee', to: [-8.6, -51.4], y: 3.05, pop: true },
          { t: 1.5, k: 'thug', from: [-6.4, -50.3], via: [[-4.8, -50.1]], to: [-3.5, -48.9], climb: true },
          { t: 2.3, k: 'suit', from: [-6.4, -51.0], via: [[-4.8, -50.8]], to: [-2.0, -50.0], climb: true }] },
        { look: [0.6, -56], go: 3.0, acts: [
          { t: 0.3, k: 'thug', to: [3.6, -50.0], door: 'pc' },
          { t: 0.8, k: 'thug', to: [2.2, -52.5], pop: true },
          { t: 1.3, k: 'thug', to: [-3.4, -52.9], pop: true },
          { t: 2.2, k: 'guard', via: [[3.4, -50.3]], to: [1.0, -49.9], door: 'pc', run: true }] },
        { look: [0.4, -56], go: 4.0, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [-3.4, -52.9], pop: true },
          { t: 0.6, k: 'suit', to: [3.2, -50.9], door: 'pc' },
          { t: 1.6, k: 'guard', via: [[3.6, -50.6]], to: [0.9, -50.2], door: 'pc', run: true },
          { t: 2.4, k: 'thug', from: [-6.4, -52.6], via: [[-4.8, -51.2]], to: [-1.6, -50.8], climb: true, run: true }] },
        { look: [0.4, -56], go: 4.0, surge: true, acts: [
          { t: 0.2, k: 'thug', to: [2.2, -52.5], pop: true },
          { t: 0.5, k: 'suit', to: [-3.4, -52.9], pop: true },
          { t: 0.9, k: 'thug', to: [3.2, -50.9], door: 'pc' },
          { t: 3.4, k: 'thug', from: [-6.4, -52.6], via: [[-4.8, -51.2]], to: [-1.6, -50.8], climb: true, run: true },
          { t: 3.8, k: 'guard', via: [[3.6, -50.6]], to: [0.9, -50.2], door: 'pc', run: true },
          { t: 4.6, k: 'thug', from: [-6.4, -51.0], via: [[-4.8, -50.8]], to: [-2.2, -49.4], climb: true }] }] } },
      /* 0.13.0: he halts at the end of the pier and picks a way: up onto the ship, or on along the pier */
      { p: [0, -46.2] },
      { fork: [
        { name: 'Board The Ship', sub: 'Fight Across The Deck', nodes: [
          { p: [-4.6, -48.4, 0], look: [-12.4, -58, 4.2] }, { p: [-8.5, -48.4, 3.05], look: [-11, -64, 4.4] },
          { p: [-10.6, -51.6, 3.05], look: [-8, -66, 4.2], stop: { name: 'The Deck', beats: [
            { look: [-11.4, -66, 4.4], go: 1.5, acts: [
              { t: 0.3, k: 'thug', y: 3.05, to: [-12.4, -61.5], pop: true },
              { t: 0.8, k: 'thug', y: 3.05, to: [-9.3, -63.3], pop: true },
              { t: 1.4, k: 'suit', y: 3.05, to: [-11.0, -65.0], door: 'wheel', run: true }] },
            { look: [-11.4, -66, 4.4], go: 2.5, acts: [
              { t: 0.2, k: 'thug', y: 3.05, from: [-15.4, -63.4], to: [-12.7, -62.9], run: true },
              { t: 0.8, k: 'thug', y: 3.05, bomb: true, to: [-9.3, -63.3], pop: true },
              { t: 1.4, k: 'guard', tpl: 'rb_mask', y: 3.05, from: [-13.2, -65.0], to: [-11.4, -64.2], rope: 6.5 },
              { t: 2.2, k: 'suit', y: 3.05, to: [-10.2, -66.0], door: 'wheel', run: true }] },
            { look: [-11.4, -66, 4.4], go: 3, surge: true, acts: [
              { t: 0.2, k: 'thug', y: 3.05, to: [-12.4, -61.5], pop: true },
              { t: 0.5, k: 'suit', y: 3.05, to: [-9.3, -63.3], pop: true },
              { t: 0.9, k: 'guard', y: 3.05, to: [-10.9, -64.2], door: 'wheel', run: true },
              { t: 3.6, k: 'thug', y: 3.05, from: [-15.4, -63.4], to: [-12.9, -63.2], run: true },
              { t: 4.0, k: 'guard', tpl: 'rb_mask', y: 3.05, from: [-13.2, -65.0], to: [-11.6, -65.2], rope: 6.5 }] },
            { look: [-11.2, -66, 4.4], go: 4, mid: { name: 'The Foreman', sub: 'Black Meridian Dock Crew' }, acts: [
              { t: 0.4, k: 'heavy', y: 3.05, to: [-10.9, -63.6], door: 'wheel', marks: [[-10.9, -63.2], [-12.7, -64.4], [-10.4, -65.2]] },
              { t: 5.0, k: 'thug', y: 3.05, to: [-12.4, -61.5], pop: true },
              { t: 9.0, k: 'guard', tpl: 'rb_mask', y: 3.05, from: [-13.2, -65.0], to: [-12.6, -66.0], rope: 6.5 }], rage: [
              { t: 0.6, k: 'thug', y: 3.05, bomb: true, to: [-9.3, -63.3], pop: true },
              { t: 1.6, k: 'suit', y: 3.05, from: [-15.4, -63.4], to: [-13.0, -62.9], run: true }] }] } },
          { p: [-10.6, -55.6, 3.05], look: [0, -67, 2.6] }, { p: [-8.3, -55.6, 3.05], look: [0, -68, 1.8] }, { p: [-4.6, -55.6, 0], look: [0, -70] }, { p: [0, -57.4] }] },
        { name: 'Stay On The Pier', sub: 'They Come Over The Sides', nodes: [
          { p: [0, -50.5], stop: { name: 'The Far Pier', beats: [
            { look: [0, -64], acts: [
              { t: 0.3, k: 'thug', from: [6.4, -59.8], to: [2.7, -59.6], climb: true },
              { t: 0.8, k: 'thug', from: [-6.4, -57.2], to: [-3.2, -57.0], climb: true },
              { t: 1.6, k: 'suit', from: [6.4, -61.4], to: [1.2, -60.8], climb: true, run: true }] },
            { look: [0, -64], go: 1, acts: [
              { t: 0.2, k: 'thug', bomb: true, from: [-6.4, -62.0], to: [-2.4, -61.6], climb: true },
              { t: 0.7, k: 'guard', from: [6.4, -60.0], to: [1.4, -59.0], climb: true, run: true },
              { t: 1.3, k: 'thug', to: [3.5, -67.8], pop: true },
              { t: 2.0, k: 'thug', from: [-6.4, -58.9], to: [-0.8, -58.6], climb: true, run: true }] },
            { look: [0, -64], go: 2, surge: true, acts: [
              { t: 0.2, k: 'thug', from: [6.4, -59.7], to: [2.6, -59.5], climb: true },
              { t: 0.4, k: 'thug', from: [-6.4, -58.9], to: [-2.9, -58.6], climb: true },
              { t: 0.9, k: 'suit', from: [6.4, -61.4], to: [0.6, -60.8], climb: true, run: true },
              { t: 3.4, k: 'guard', from: [-6.4, -61.4], to: [-1.4, -61.2], climb: true, run: true },
              { t: 3.8, k: 'thug', to: [-3.8, -66.5], pop: true },
              { t: 4.2, k: 'thug', from: [6.4, -64.4], to: [2.7, -63.6], climb: true }] },
            { look: [0, -64], go: 3, mid: { name: 'The Foreman', sub: 'Black Meridian Dock Crew' }, acts: [
              { t: 0.4, k: 'heavy', from: [6.4, -60.6], to: [0.8, -61.0], climb: true, marks: [[0.8, -61.4], [-2.2, -62.4], [2.4, -62.8]] },
              { t: 5.0, k: 'thug', from: [-6.4, -61.4], to: [-3.0, -60.8], climb: true },
              { t: 9.0, k: 'guard', from: [6.4, -64.6], to: [3.2, -64.4], climb: true }], rage: [
              { t: 0.6, k: 'thug', bomb: true, from: [-6.4, -63.4], to: [-3.2, -63.6], climb: true },
              { t: 1.6, k: 'suit', to: [3.5, -67.8], pop: true }] }] } },
          { p: [0, -57.4] }] }] },
      { p: [0, -60], stop: { name: 'The Enforcer', beats: [
        { look: [0, -70], boss: true, acts: [
          { t: 0.6, k: 'boss', to: [-2.0, -66.6], door: 'bc', marks: [[-2.0, -66.0], [1.9, -66.8], [0, -64.8], [-1.2, -67.4]] },
          { t: 5.0, k: 'thug', to: [3.5, -67.8], pop: true },
          { t: 9.0, k: 'thug', to: [-3.8, -66.5], pop: true },
          { t: 13.0, k: 'suit', from: [6.4, -65.3], to: [3.0, -65.2], climb: true }],
          rage: [
          { t: 0.6, k: 'thug', bomb: true, from: [6.4, -65.3], to: [3.0, -65.0], climb: true },
          { t: 1.7, k: 'guard', from: [-6.4, -64.0], to: [-3.0, -64.0], climb: true },
          { t: 6.0, k: 'suit', to: [3.5, -67.8], pop: true }] }] } }
    ] },
  /* Episode 2 (0.9.0): one ride from the plaza to the roof, two lifts between. x from the tower's centre line; shifted to its place in the world below */
  { id: 'tower', name: 'Tower Siege', pic: 'next/assets/tower.webp?v=0.19.0-my7cta2z', full: 'Episode 2 \u00b7 Tower Siege', lead: 'The shipping papers from the docks name one address: the Halcyon Trust bank.', place: 'Halcyon Trust Tower', time: 'Sunset', clear: 'Tower Secured', outro: 'Dispatch: One case is missing from the vault. It is on its way to the last train.',
    /* 0.18.0 the camera as he arrives and as he leaves (scenes.js) */
    open: { keys: [{ t: 0, p: [12, 6, 78], l: [0, 66, 8] }, { t: 2.2, p: [6, 5, 68], l: [0, 26, 20] }, { t: 4.6, p: [0, 2.4, 56], l: [0, 2.2, 32] }] },
    close: { wait: 2.2, keys: [{ t: 0, p: [0, 2.4, -92], l: [1.5, 1.4, -110] }, { t: 2.6, p: [6, 7, -95], l: [1.5, 1.6, -110] }, { t: 6.6, p: [10, 14, -96], l: [-10, 9, -160] }] },
    build: buildTower, ox: OX,
    boss: { name: 'Black Kite', sub: 'Black Meridian Gunship' },
    route: [
      { p: [0, 53] },
      { p: [0, 44], stop: { name: 'The Plaza', beats: [
        { look: [0, 33], acts: [
          { t: 0.3, k: 'thug', to: [-5.6, 34.4], pop: true },
          { t: 0.9, k: 'thug', to: [5.2, 34.4], pop: true },
          { t: 1.5, k: 'thug', from: [-7.8, 28.6], via: [[-6.2, 28.2], [-4.9, 30.8], [-4.4, 33.7]], to: [-0.8, 35.4], run: true }] },
        { look: [0, 32], go: 3, acts: [
          { t: 0.3, k: 'thug', bomb: true, to: [-4.6, 34.4], pop: true },
          { t: 0.9, k: 'guard', tpl: 'rb_mask', from: [0.2, 31.7], to: [0.2, 33.6], rope: 6.7 },
          { t: 1.7, k: 'suit', to: [4.6, 34.4], pop: true },
          { t: 2.5, k: 'thug', from: [7.8, 28.6], via: [[6.2, 28.2], [5.1, 30.8], [4.6, 33.7]], to: [2.0, 35.0], run: true }] },
        { look: [0, 30, 1.8], go: 6, acts: [
          { t: 0.2, k: 'guard', tpl: 'rb_mask', from: [-1.6, 31.7], to: [-0.9, 33.0], rope: 6.7 },
          { t: 0.6, k: 'guard', tpl: 'rb_vest', from: [1.7, 31.7], to: [1.5, 32.9], rope: 6.7 },
          { t: 1.5, k: 'thug', from: [-7.9, 28.7], via: [[-6.2, 28.2]], to: [-4.6, 31.2], run: true },
          { t: 2.3, k: 'suit', from: [7.9, 28.7], via: [[6.2, 28.2]], to: [4.6, 31.0], run: true }] },
        { look: [0, 30, 1.8], go: 6, surge: true, acts: [
          { t: 0.2, k: 'thug', from: [-7.9, 28.7], via: [[-6.2, 28.2]], to: [-4.6, 31.2], run: true },
          { t: 0.5, k: 'suit', from: [7.9, 28.7], via: [[6.2, 28.2]], to: [4.6, 31.0], run: true },
          { t: 1.0, k: 'guard', tpl: 'rb_mask', from: [-1.6, 31.7], to: [-0.9, 33.0], rope: 6.7 },
          { t: 3.4, k: 'guard', tpl: 'rb_vest', from: [1.7, 31.7], to: [1.5, 32.9], rope: 6.7 },
          { t: 3.8, k: 'thug', from: [-7.9, 28.7], via: [[-6.2, 28.2]], to: [-2.6, 30.2], run: true },
          { t: 4.2, k: 'thug', from: [7.9, 28.7], via: [[6.2, 28.2]], to: [2.8, 30.0], run: true }] }] } },
      { p: [0, 28] },
      { p: [0, 16.2], stop: { name: 'The Lobby', beats: [
        { look: [0, 6, 1.7], acts: [
          { t: 0.3, k: 'thug', to: [-4.6, 6.2], pop: true },
          { t: 0.8, k: 'thug', to: [4.2, 6.2], pop: true },
          { t: 1.4, k: 'suit', to: [-4.0, 10.4], door: 'lob_l', run: true },
          { t: 2.2, k: 'thug', to: [4.0, 10.4], door: 'lob_r', run: true }] },
        { look: [0, 5, 1.7], go: 1.2, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [5.6, 6.2], pop: true },
          { t: 0.5, k: 'thug', via: [[-8.4, 9.9]], to: [-1.7, 10.0], door: 'lob_l', run: true },
          { t: 1.3, k: 'suit', to: [-3.6, 6.2], pop: true },
          { t: 2.0, k: 'guard', via: [[8.4, 9.9]], to: [1.6, 9.4], door: 'lob_r', run: true }] },
        { look: [0, -5, 2.4], go: 11.2, acts: [
          { t: 0.6, k: 'guard', tpl: 'rb_mask', from: [-1.75, -5.12], to: [-1.5, -3.4], rope: 5.7, glass: 0 },
          { t: 1.0, k: 'suit', from: [-10.7, -6.8], via: [[-8.4, -7.2]], to: [-4.2, -3.4], run: true },
          { t: 1.5, k: 'thug', from: [10.7, -6.8], via: [[8.4, -7.2]], to: [4.4, -2.8], run: true },
          { t: 2.0, k: 'guard', tpl: 'rb_vest', from: [1.65, -5.12], to: [1.4, -3.2], rope: 5.7, glass: 1 },
          { t: 2.8, k: 'suit', from: [10.7, -6.8], via: [[8.4, -7.2], [6.0, -5.2]], to: [2.9, -4.6], run: true }] },
        { look: [0, -5, 2.4], go: 11.2, surge: true, acts: [
          { t: 0.2, k: 'suit', from: [-10.7, -6.8], via: [[-8.4, -7.2]], to: [-4.2, -3.4], run: true },
          { t: 0.4, k: 'thug', from: [10.7, -6.8], via: [[8.4, -7.2]], to: [4.4, -2.8], run: true },
          { t: 1.0, k: 'guard', tpl: 'rb_mask', from: [-1.75, -5.12], to: [-1.5, -3.4], rope: 5.7 },
          { t: 3.4, k: 'guard', tpl: 'rb_vest', from: [1.65, -5.12], to: [1.4, -3.2], rope: 5.7 },
          { t: 3.8, k: 'thug', from: [-10.7, -6.8], via: [[-8.4, -7.2]], to: [-2.9, -5.2], run: true },
          { t: 4.2, k: 'suit', from: [10.7, -6.8], via: [[8.4, -7.2], [6.0, -5.2]], to: [2.9, -4.6], run: true }] }] } },
      { p: [0, -13.55] },
      { p: [0, -17], stop: { name: 'Trading Floor', beats: [
        { look: [0, -28], acts: [
          { t: 0.3, k: 'thug', to: [-3.7, -25.75], pop: true },
          { t: 0.9, k: 'thug', to: [3.9, -25.75], pop: true },
          { t: 1.6, k: 'thug', from: [10.8, -20.5], via: [[10.8, -21.4], [8.0, -21.7]], to: [3.1, -21.8], run: true },
          { t: 2.4, k: 'suit', to: [-5.0, -25.75], pop: true }] },
        { look: [0, -30], go: 3, acts: [
          { t: 0.0, k: 'guard', via: [[-9.4, -38.4], [-0.6, -37.8]], to: [-0.4, -26.6], door: 'off_l', run: true },
          { t: 0.4, k: 'thug', bomb: true, to: [3.6, -25.75], pop: true },
          { t: 1.2, k: 'suit', to: [-3.9, -25.75], pop: true },
          { t: 2.0, k: 'suit', to: [7.2, -30.75], pop: true }] },
        { look: [0, -35], go: 8, acts: [
          { t: 0.0, k: 'guard', via: [[9.4, -38.4], [0.8, -37.8]], to: [0.6, -31.4], door: 'off_r', run: true },
          { t: 0.4, k: 'thug', to: [-3.9, -30.75], pop: true },
          { t: 1.0, k: 'suit', to: [3.9, -30.75], pop: true },
          { t: 1.8, k: 'guard', via: [[-9.4, -38.4], [-1.0, -37.8]], to: [-1.0, -32.4], door: 'off_l', run: true }] },
        { look: [0, -35], go: 8, surge: true, acts: [
          { t: 0.2, k: 'thug', to: [-3.9, -30.75], pop: true },
          { t: 0.5, k: 'suit', to: [3.9, -30.75], pop: true },
          { t: 0.8, k: 'guard', via: [[9.4, -38.4], [0.8, -37.8]], to: [0.6, -31.4], door: 'off_r', run: true },
          { t: 3.0, k: 'guard', via: [[-9.4, -38.4], [-1.0, -37.8]], to: [-1.0, -32.4], door: 'off_l', run: true },
          { t: 3.6, k: 'suit', via: [[9.4, -38.4], [2.0, -37.8]], to: [2.0, -33.6], door: 'off_r', run: true }] }] } },
      { p: [0, -36] },
      { p: [0, -43.6], stop: { name: 'The Vault', beats: [
        { look: [0, -54], acts: [
          { t: 0.3, k: 'thug', to: [-3.6, -51.3], pop: true },
          { t: 0.9, k: 'thug', to: [3.4, -50.1], pop: true },
          { t: 1.6, k: 'suit', to: [1.6, -57.6], door: 'vlt_r' }] },
        { look: [0, -55], go: 2, acts: [
          { t: 0.2, k: 'guard', via: [[-1.4, -59.2]], to: [-1.0, -52.4], door: 'vlt_l', run: true },
          { t: 0.8, k: 'thug', bomb: true, to: [3.2, -50.1], pop: true },
          { t: 1.5, k: 'suit', to: [-3.4, -51.3], pop: true },
          { t: 2.2, k: 'guard', via: [[1.4, -59.2]], to: [1.2, -53.6], door: 'vlt_r', run: true }] },
        { look: [0, -57], go: 5, acts: [
          { t: 0.2, k: 'suit', to: [-3.2, -57.1], pop: true },
          { t: 0.7, k: 'guard', via: [[1.0, -59.2]], to: [0.7, -54.4], door: 'vlt_r', run: true },
          { t: 1.4, k: 'suit', to: [3.8, -57.5], pop: true },
          { t: 2.2, k: 'guard', via: [[-1.2, -59.2]], to: [-0.9, -55.4], door: 'vlt_l', run: true }] },
        { look: [0, -57], go: 5, surge: true, acts: [
          { t: 0.2, k: 'suit', to: [3.8, -57.5], pop: true },
          { t: 0.5, k: 'suit', to: [-3.2, -57.1], pop: true },
          { t: 0.9, k: 'guard', via: [[1.0, -59.2]], to: [0.7, -54.4], door: 'vlt_r', run: true },
          { t: 3.2, k: 'guard', via: [[-1.2, -59.2]], to: [-0.9, -55.4], door: 'vlt_l', run: true },
          { t: 4.2, k: 'thug', to: [1.6, -57.6], door: 'vlt_r' }] }] } },
      { p: [0, -62.95] },
      /* 0.13.0: out of the lift, he picks a side of the roof before the push to the pad */
      { p: [0, -66.4] },
      { fork: [
        { name: 'Stair Head', sub: 'The Roof Team Is Coming Up', nodes: [
          { p: [-6.5, -67.4], look: [-11, -80] }, { p: [-11.6, -68.6], look: [-4, -82], stop: { name: 'Stair Head', beats: [
            { look: [-11, -80], acts: [
              { t: 0.3, k: 'thug', to: [-13.7, -77.4], pop: true },
              { t: 0.8, k: 'thug', to: [-7.8, -76.6], pop: true },
              { t: 1.4, k: 'suit', to: [-11.2, -78.0], door: 'roof' }] },
            { look: [-11, -80], go: 1.5, acts: [
              { t: 0.2, k: 'guard', to: [-10.6, -76.6], door: 'roof', run: true },
              { t: 0.7, k: 'thug', bomb: true, to: [-13.7, -77.4], pop: true },
              { t: 1.6, k: 'suit', to: [-7.8, -76.6], pop: true },
              { t: 2.4, k: 'thug', to: [-12.2, -76.2], door: 'roof', run: true }] },
            { look: [-11, -80], go: 2, surge: true, acts: [
              { t: 0.2, k: 'thug', to: [-7.8, -76.6], pop: true },
              { t: 0.5, k: 'suit', to: [-13.7, -77.4], pop: true },
              { t: 0.9, k: 'guard', to: [-10.6, -76.6], door: 'roof', run: true },
              { t: 3.4, k: 'thug', to: [-12.2, -76.2], door: 'roof', run: true },
              { t: 4.2, k: 'guard', to: [-11.2, -78.0], door: 'roof', run: true }] },
            { look: [-11, -80], go: 2.5, mid: { name: 'The Captain', sub: 'Black Meridian Roof Team' }, acts: [
              { t: 0.4, k: 'heavy', to: [-10.6, -76.6], door: 'roof', marks: [[-10.6, -76.6], [-12.2, -76.2], [-11.2, -78.0]] },
              { t: 5.0, k: 'thug', to: [-13.7, -77.4], pop: true },
              { t: 9.0, k: 'suit', to: [-7.8, -76.6], pop: true }], rage: [
              { t: 0.6, k: 'thug', bomb: true, to: [-7.8, -76.6], pop: true },
              { t: 1.8, k: 'guard', to: [-12.2, -76.2], door: 'roof', run: true }] }] } },
          { p: [-11.6, -71.2], look: [0, -80] }, { p: [-5.5, -68.4], look: [0, -80] }] },
        { name: 'Water Tank', sub: 'The Pump House Is Theirs', nodes: [
          { p: [6.5, -67.4], look: [13.4, -80] }, { p: [13.0, -68.6], look: [5, -82], stop: { name: 'Pump House', beats: [
            { look: [13.4, -80], acts: [
              { t: 0.3, k: 'thug', to: [11.7, -77.0], pop: true },
              { t: 0.8, k: 'thug', to: [15.3, -78.2], pop: true },
              { t: 1.4, k: 'suit', to: [13.2, -78.6], door: 'pump' }] },
            { look: [13.4, -80], go: 1.5, acts: [
              { t: 0.2, k: 'guard', to: [13.4, -76.6], door: 'pump', run: true },
              { t: 0.7, k: 'thug', bomb: true, to: [11.7, -77.0], pop: true },
              { t: 1.6, k: 'suit', to: [15.3, -78.2], pop: true },
              { t: 2.4, k: 'thug', to: [14.2, -75.4], door: 'pump', run: true }] },
            { look: [13.4, -80], go: 2, surge: true, acts: [
              { t: 0.2, k: 'thug', to: [15.3, -78.2], pop: true },
              { t: 0.5, k: 'suit', to: [11.7, -77.0], pop: true },
              { t: 0.9, k: 'guard', to: [13.4, -76.6], door: 'pump', run: true },
              { t: 3.4, k: 'thug', to: [14.2, -75.4], door: 'pump', run: true },
              { t: 4.2, k: 'guard', to: [13.2, -78.6], door: 'pump', run: true }] },
            { look: [13.4, -80], go: 2.5, mid: { name: 'The Captain', sub: 'Black Meridian Roof Team' }, acts: [
              { t: 0.4, k: 'heavy', to: [13.4, -76.6], door: 'pump', marks: [[13.4, -76.6], [14.2, -75.4], [13.2, -78.6]] },
              { t: 5.0, k: 'thug', to: [11.7, -77.0], pop: true },
              { t: 9.0, k: 'suit', to: [15.3, -78.2], pop: true }], rage: [
              { t: 0.6, k: 'thug', bomb: true, to: [15.3, -78.2], pop: true },
              { t: 1.8, k: 'guard', to: [14.2, -75.4], door: 'pump', run: true }] }] } },
          { p: [13.0, -71.2], look: [0, -80] }, { p: [5.5, -68.4], look: [0, -80] }] }] },
      { p: [0, -67], stop: { name: 'Roof Access', beats: [
        { look: [0, -78], acts: [
          { t: 0.3, k: 'thug', to: [5.2, -75.5], pop: true },
          { t: 0.9, k: 'thug', to: [-4.8, -77.7], pop: true },
          { t: 1.6, k: 'suit', to: [-6.9, -78.4], door: 'roof' }] },
        { look: [0, -81], go: 2, acts: [
          { t: 0.2, k: 'thug', bomb: true, to: [5.0, -75.5], pop: true },
          { t: 0.6, k: 'guard', via: [[-8.6, -78.6]], to: [-1.2, -79.4], door: 'roof', run: true },
          { t: 1.4, k: 'suit', to: [6.4, -82.5], pop: true },
          { t: 2.2, k: 'thug', to: [-4.8, -77.7], pop: true }] },
        { look: [0, -84], go: 7, acts: [
          { t: 0.2, k: 'guard', from: [-10.4, -87.0], via: [[-7.2, -87.0], [-2.4, -86.8]], to: [-1.6, -82.8], run: true },
          { t: 0.7, k: 'suit', from: [6.5, -82.5], via: [[5.0, -82.3]], to: [4.7, -81.6], pop: true },
          { t: 1.3, k: 'suit', to: [-5.0, -85.7], pop: true },
          { t: 2.0, k: 'guard', via: [[-8.0, -79.2]], to: [-2.2, -80.6], door: 'roof', run: true }] },
        { look: [0, -84], go: 7, surge: true, acts: [
          { t: 0.2, k: 'suit', from: [6.5, -82.5], via: [[5.0, -82.3]], to: [4.7, -81.6], pop: true },
          { t: 0.5, k: 'thug', to: [-5.0, -85.7], pop: true },
          { t: 0.9, k: 'guard', from: [-10.4, -87.0], via: [[-7.2, -87.0], [-2.4, -86.8]], to: [-1.6, -82.8], run: true },
          { t: 3.2, k: 'guard', via: [[-8.0, -79.2]], to: [-2.2, -80.6], door: 'roof', run: true },
          { t: 3.8, k: 'thug', from: [-10.4, -87.0], via: [[-7.2, -87.0], [-2.4, -86.8]], to: [0.8, -84.6], run: true }] }] } },
      { p: [0, -91.5], stop: { name: 'The Helipad', beats: [
        { look: [0, -109, 3.4], boss: true, acts: [{ t: 0.4, k: 'heli' }] }] } }
    ] },
  { ...EP3, pic: 'next/assets/line.webp?v=0.19.0-my7cta2z', build: buildLine },
  { ...EP4, pic: 'next/assets/point.webp?v=0.19.0-my7cta2z', build: buildPoint },
  { ...EP5, pic: 'next/assets/visit.webp?v=0.19.0-my7cta2z', build: buildVisit }
];
/* an episode built off to one side (ox): move its route and everybody in it there */
for (const L of LEVELS) if (L.ox) { const all = L.route.flatMap(n => n.fork ? n.fork.flatMap(f => f.nodes) : [n]), mv = p => { if (p) p[0] += L.ox }, act = a => { mv(a.from); mv(a.to); (a.via || []).forEach(mv); (a.marks || []).forEach(mv) };
  for (const n of all) { mv(n.p); mv(n.look); (n.amb || []).forEach(act); if (n.stop) for (const b of n.stop.beats) { mv(b.look); b.acts.forEach(act); (b.rage || []).forEach(act) } } }
