// The Visitors: route, waves and the cover they need. Data only; the world is visit.js, the last fight overseer.js (docs/story-and-stages.md, Stage 5).
// Same shape as ep3.js: x from the street's centre line, the rail runs toward -z, floor 0 is the street, the quay and the ship's deck.
const T = 'thug', U = 'suit', G = 'guard', A = 'grey', V = 'greyv';
/* the avenue's pavement is 14 cm above the road: feet step down off the kerb */
const kerb = x => 0.14 * Math.min(1, Math.max(0, (Math.abs(x) - 5.15) / 0.3));
const a = (t, k, to, o) => ({ t, k, to, ...o }), pop = (t, k, to, o) => a(t, k, to, { pop: true, ...o }), run = (t, k, from, to, o) => a(t, k, to, { from, run: true, ...o });

/* the roof he crosses on the way over: the height of its deck */
/* the syndicate's men in the station come round the cabinets by the wall (a getter: levels.js moves every list it finds, so each man needs his own) */
const KIOSK = { get via() { return [[-11.5, -19.7]] } };
export const Y5 = 4.6; const Y = Y5;
/* solid cover: [x, z, width, depth, height, what it is] */
export const COVER5 = [
  [-3.2, 58.4, 1.9, 4.4, 1.35, 'car'], [3.3, 56.2, 1.9, 4.4, 1.35, 'car'], [1.6, 50.0, 4.4, 1.9, 1.35, 'car'],      /* Blackout Avenue: cars left where they died */
  [-5.2, 23.4, 2.6, 1.0, 1.1, 'jersey'], [5.2, 22.2, 2.6, 1.0, 1.1, 'jersey'], [0, 18.6, 2.6, 1.0, 1.1, 'jersey'],  /* Abduction Square: concrete barriers */
  [-11.4, -9.6, 1.6, 0.9, 1.15, 'crate'], [-6.6, -11.2, 1.5, 0.8, 1.2, 'tools'], [-9.2, -15.6, 1.6, 0.72, 1.11, 'arms'],   /* The Subway */
  [-3.4, -57.3, 1.36, 1.36, 1.07, 'drums'], [3.4, -58.6, 1.6, 1.0, 1.2, 'crate'], [0.2, -62.8, 1.75, 0.78, 1.21, 'arms']         /* The Docks Again */
];
export const ROOF5 = [[6.8, -9.4, 1.6, 1.2, 1.15], [11.2, -10.8, 1.6, 1.2, 1.15], [9.0, -15.6, 1.8, 1.2, 1.15]];
export const SHIP5 = [[-2.2, -84.6, 1.0, 1.0, 1.1], [2.2, -86.0, 1.0, 1.0, 1.1], [0, -90.4, 1.0, 1.0, 1.1]];
/* what each stretch leaves him to stand on: [x0, x1, z far, z near] */
export const ZONES5 = { 'Blackout Avenue': [-7.6, 7.6, 42, 62], 'Abduction Square': [-14, 14, 10, 28], 'The Subway': [-14, -4, -24, -4], 'The Rooftops': [4, 14.6, -26, -4], 'The Docks Again': [-9, 9, -69, -52], 'Inside': [-3.6, 3.6, -101, -80], 'The Core': [-9, 9, -130, -112] };

export const EP5 = { id: 'visit', name: 'The Visitors', full: 'Episode 5 \u00b7 The Visitors', lead: 'The case was a beacon. The next night, something answers it.', place: 'Port Halcyon', time: 'Blackout', clear: 'City Restored', ox: 1600, outro: 'Dispatch: Lights are coming back, street by street. Come home, Vance.',
    /* 0.18.0 the camera as he arrives and as he leaves (scenes.js) */
    open: { keys: [{ t: 0, p: [-3.4, 20, 87], l: [0, 42, -72] }, { t: 2.4, p: [-2, 11, 84], l: [0, 28, -60] }, { t: 4.8, p: [0, 2.4, 78.4], l: [0, 2.4, 50] }] },
    close: { wait: 2.4, roll: 5.5, T: 24, keys: [{ t: 0, p: [0, 2, -106], l: [0, 30, -190] }, { t: 2, p: [0, 6, -105], l: [0, 24, -200] }, { t: 5.5, p: [0, 16, -100], l: [0, 10, -200] }, { t: 24, p: [5, 24, -84], l: [-4, 13, -200] }] },
    
  /* the floor hums, he comes down out of the dark, seen from knee height, then the lamp that holds his first shield */
  reveal: { say: 2.0, weak: 3.0, T: 4.8, snd: ['sub', 0.8], keys: [{ t: 0, p: [0, 1.62, -106], l: [0, 4, -122] }, { t: 1.6, p: [2.4, 0.8, -109.6], l: [0, 6.0, -121] }, { t: 2.9, p: [2.0, 0.75, -110.6], l: [0, 3.4, -121] }, { t: 3.8, p: [1.6, 1.2, -107.6], l: [-3.0, 3.0, -120], f: 50 }] },
  boss: { name: 'The Overseer', sub: 'Three Shields, Three Lamps' },
  route: [
    { p: [0, 76] },
    { p: [0, 65.6], stop: { name: 'Blackout Avenue', radio: 'Dispatch: Power is out citywide. And there is something over the harbor.', beats: [
      { look: [0, 54], ev: [{ t: 0, k: 'pass' }], acts: [run(0.8, A, [-6.8, 50.5], [-1.2, 59.4], { via: [[-1.2, 55.2]], fy: kerb }), run(1.5, A, [6.8, 49.6], [1.2, 58.4], { via: [[1.4, 53.2]], fy: kerb })] },
      { look: [0, 54], go: 1, acts: [pop(0.2, A, [-4.3, 55.6]), run(0.8, A, [-2.4, 46.0], [0.6, 59.6]), run(1.6, A, [-7.0, 46.0], [-1.6, 54.8], { fy: kerb })] },
      { look: [0, 52], go: 2.5, ev: [{ t: 0.5, k: 'pass' }], acts: [run(0.2, A, [-7.0, 47.4], [-1.0, 54.4], { fy: kerb }), pop(0.8, V, [3.3, 53.4]), run(1.5, A, [-2.4, 44.0], [0.3, 56.6])] },
      { look: [0, 52], go: 2.5, surge: true, acts: [pop(0.2, A, [-4.3, 55.6]), run(0.5, A, [-2.4, 44.0], [0.4, 56.8]), pop(0.9, A, [3.3, 53.4]), run(3.4, V, [-7.0, 46.0], [-0.4, 54.8], { fy: kerb }), run(3.9, A, [-2.4, 43.0], [-1.6, 52.6]), pop(4.4, A, [2.4, 48.6])] }] } },
    { p: [0.6, 62], look: [0.5, 46] }, { p: [0, 54.6], look: [0, 40] }, { p: [-3.6, 50.4], look: [0, 36] }, { p: [0, 45] },
    { p: [0, 33], stop: { name: 'Abduction Square', radio: 'Dispatch: They are lifting cars. Shoot the light under the saucer.', beats: [
      { look: [0, 18, 3], ev: [{ t: 0, k: 'lift0' }], acts: [run(1.4, A, [-9.4, 16.0], [-2.6, 22.4]), run(2.2, A, [9.4, 15.0], [2.6, 21.2])] },
      { look: [0, 18, 2.4], go: 1, acts: [pop(0.2, A, [-5.2, 22.4]), pop(0.7, A, [5.2, 21.2]), run(1.4, V, [-3.4, 12.0], [-0.4, 22.6])] },
      { look: [0, 18, 3], go: 2, ev: [{ t: 0, k: 'lift1' }], acts: [run(0.8, A, [9.4, 14.0], [2.4, 23.0]), pop(1.4, A, [0, 17.6]), run(2.0, A, [-9.0, 13.0], [-2.4, 20.6])] },
      { look: [0, 18, 2.4], go: 2, surge: true, ev: [{ t: 0, k: 'lift0' }], acts: [pop(0.2, A, [-5.2, 22.4]), pop(0.5, A, [5.2, 21.2]), run(1.0, A, [9.0, 13.0], [1.8, 23.2]), run(3.4, V, [-9.0, 13.0], [-1.8, 22.6]), run(3.8, A, [3.5, 11.0], [3.4, 20.4]), pop(4.4, V, [0, 17.6])] }] } },
    { p: [0, 26] }, { p: [2.6, 18.8] }, { p: [0, 11.5], look: [0, -4, 2.6] },
    { fork: [
      { name: 'The Subway', sub: 'Everybody Shoots Everybody', nodes: [
        { p: [-9, 7] },
        { p: [-9, 0], stop: { name: 'The Subway', radio: 'Dispatch: Black Meridian is down there too. They are not friends.', beats: [
          { look: [-9, -14], ev: [{ t: 2.4, k: 'feud' }], acts: [pop(0.2, T, [-11.4, -10.6]), run(0.8, A, [-5.4, -22.0], [-7.6, -13.6]), run(1.4, T, [-13.3, -20.4], [-9.8, -11.6], KIOSK)] },
          { look: [-9, -14], go: 1.5, ev: [{ t: 2.6, k: 'feud' }], acts: [run(0.2, A, [-12.8, -21.0], [-10.6, -13.0]), pop(0.8, U, [-6.6, -12.2]), run(1.5, A, [-5.2, -21.0], [-8.4, -10.4])] },
          { look: [-9, -15], go: 2.5, ev: [{ t: 2.6, k: 'feud' }], acts: [run(0.2, G, [-13.3, -20.4], [-9.8, -10.6], KIOSK), pop(0.7, A, [-11.4, -10.6]), run(1.4, V, [-5.2, -21.0], [-7.4, -13.8]), pop(2.0, T, [-9.2, -16.6], { bomb: true })] },
          { look: [-9, -15], go: 2.5, surge: true, ev: [{ t: 4.2, k: 'feud' }], acts: [pop(0.2, A, [-6.6, -12.2]), pop(0.5, T, [-11.4, -10.6]), run(1.0, U, [-13.3, -20.4], [-10.1, -10.8], KIOSK), run(3.4, V, [-5.0, -21.0], [-7.7, -12.6]), run(3.9, G, [-13.3, -20.4], [-11.2, -14.8], KIOSK), pop(4.4, A, [-9.2, -16.6])] }] } },
        { p: [-9, -7] }, { p: [-7.4, -13.4] }, { p: [-7.4, -17] }, { p: [-9, -20] }, { p: [-9, -36], look: [0, -48] }, { p: [0, -43], look: [0, -58] }] },
      { name: 'The Rooftops', sub: 'Under The Saucers', nodes: [
        { p: [9, 8.6, 0], look: [9, -4, 5.4] }, { p: [9, 1.6, Y] },
        { p: [9, 0, Y], look: [9, -14, 6], stop: { name: 'The Rooftops', radio: 'Dispatch: Three contacts over the roofs. Bring one down.', beats: [
          { look: [9, -14, 7], ev: [{ t: 0, k: 'chase' }], acts: [pop(1.0, A, [6.8, -10.6], { y: Y }), run(1.7, A, [13.6, -18.0], [10.2, -13.2], { y: Y })] },
          { look: [9, -14, 6.4], go: 1.5, acts: [run(0.2, A, [4.6, -19.0], [8.2, -12.0], { y: Y }), pop(0.8, V, [11.2, -12.0], { y: Y }), run(1.5, A, [13.8, -20.0], [10.6, -14.6], { y: Y })] },
          { look: [9, -15, 7], go: 2.5, ev: [{ t: 0, k: 'chase' }], acts: [pop(0.8, A, [6.8, -10.6], { y: Y }), run(1.3, V, [13.8, -19.0], [9.0, -11.6], { y: Y }), pop(2.0, A, [9.0, -16.8], { y: Y })] },
          { look: [9, -15, 6.4], go: 2.5, surge: true, acts: [pop(0.2, A, [6.8, -10.6], { y: Y }), pop(0.5, A, [11.2, -12.0], { y: Y }), run(1.0, A, [4.8, -20.0], [8.4, -12.4], { y: Y }), run(3.4, V, [13.6, -20.0], [9.6, -11.4], { y: Y }), run(3.9, V, [4.6, -18.0], [7.2, -13.6], { y: Y }), pop(4.4, A, [9.0, -16.8], { y: Y })] }] } },
        { p: [9, -7, Y] }, { p: [9, -12.6, Y] }, { p: [6.6, -15.6, Y] }, { p: [9, -20, Y] }, { p: [6.6, -33, Y], look: [0, -60, 4] }, { p: [6.6, -36, Y], sp: 5, look: [0, -60, 3] }, { p: [6.6, -41.7, 0], sp: 5, look: [0, -58] }, { p: [0, -43.4], look: [0, -58] }] }
    ] },
    { p: [0, -49.4], stop: { name: 'The Docks Again', radio: 'Dispatch: They want the beacon. So take it to them.', beats: [
      { look: [0, -60, 2.2], acts: [pop(0.3, A, [-3.4, -58.5]), pop(0.8, A, [3.4, -59.7]), run(1.5, A, [-8.4, -66.0], [-0.8, -57.0])] },
      { look: [0, -60], go: 1.5, acts: [run(0.2, A, [8.4, -66.0], [1.2, -57.6], { via: [[1.9, -60.2]] }), pop(0.8, V, [0.2, -63.9]), run(1.5, A, [-8.4, -65.0], [-1.4, -59.8])] },
      { look: [0, -61], go: 2.5, surge: true, acts: [pop(0.2, A, [-3.4, -58.5]), pop(0.5, A, [3.4, -59.7]), run(1.0, V, [8.4, -66.0], [0.9, -58.0]), run(3.4, A, [-8.4, -65.0], [-1.8, -61.0]), pop(4.0, V, [0.2, -63.9]), run(4.6, A, [8.4, -64.0], [2.6, -62.2])] },
      { look: [0, -61], go: 3, mid: { name: 'The Warden', sub: 'Keeper Of The Beam' }, acts: [run(0.4, 'warden', [-3.0, -68.4], [-0.6, -60.0], { marks: [[-0.6, -60.0], [-2.0, -61.0], [2.0, -61.4]] }), pop(5, A, [-3.4, -58.5]), pop(9, V, [3.4, -59.7])], rage: [pop(0.6, A, [3.4, -59.7]), run(1.8, V, [-8.4, -65.0], [-2.6, -63.4])] }] } },
    { p: [-1.8, -61] }, { p: [-1.8, -64.4] }, { p: [0, -67] }, { p: [0, -72], look: [0, -86, 2] },
    { p: [0, -78.8], stop: { name: 'Inside', radio: 'Dispatch: Vance, that ship is leaving with you on it.', beats: [
      { look: [0, -88], acts: [run(0.4, A, [-2.6, -88.6], [-0.9, -84.0]), run(1.0, A, [2.4, -89.4], [0.8, -85.4])] },
      { look: [0, -88], go: 1.5, acts: [pop(0.2, A, [-2.2, -85.7]), pop(0.8, V, [2.55, -87.1]), run(1.6, A, [-2.4, -99.0], [-0.2, -86.4])] },
      { look: [0, -89], go: 2.5, acts: [run(0.2, V, [-3.0, -99.0], [-0.6, -87.2]), pop(0.9, A, [2.55, -87.1]), pop(1.6, A, [0, -91.5]), run(2.2, A, [3.0, -98.0], [0.9, -86.0])] },
      { look: [0, -89], go: 2.5, surge: true, acts: [pop(0.2, A, [-2.2, -85.7]), pop(0.5, A, [2.55, -87.1]), run(1.0, V, [-2.4, -99.0], [-1.2, -86.2]), run(3.4, V, [3.0, -99.0], [1.1, -87.4]), run(3.8, A, [-3.0, -99.0], [0, -88.6], { via: [[-1.0, -91.4], [-0.9, -89.4]] })] }] } },
    { p: [0, -84] }, { p: [1.6, -90.4] }, { p: [0, -97] },
    { p: [0, -106], stop: { name: 'The Core', radio: 'Dispatch: Three shields, three lamps. Break the one that matches.', beats: [
      { look: [0, -122, 3.6], boss: true, acts: [{ t: 0.4, k: 'overseer' }] }] } }
  ] };
