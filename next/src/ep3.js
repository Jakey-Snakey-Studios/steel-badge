// Episode 3, Midnight Line: route, waves, and the doors and cover they need. Data only; the world is line.js (docs/episode-3.md). tools/qa/ep3check.mjs checks it without graphics. Same shape as levels.js: x from the track's centre line, the
// rail runs toward -z, floor 0 is the platform and the car floor (the yard is a loading apron at the same height).
const T = 'thug', U = 'suit', G = 'guard';
const a = (t, k, to, o) => ({ t, k, to, ...o }), pop = (t, k, to, o) => a(t, k, to, { pop: true, ...o }), door = (t, k, d, to, o) => a(t, k, to, { door: d, run: true, ...o }), climb = (t, k, from, to, o) => a(t, k, to, { from, climb: true, run: true, ...o });

/* name: [x, z, way it faces]; the men start just inside */
export const DOORS3 = {
  tk_l: [-5.6, 43.6, 'x+'], tk_r: [5.6, 42.4, 'x-'],            /* ticket office, staff room */
  c1_l: [-1.35, 14.6, 'x-'], c1_r: [1.35, 14.6, 'x+'],         /* Car 1's side doors, open while it stands at the platform */
  c1_f: [0, 2.4, 'z+'], c2_f: [0, -14, 'z+'], c3_f: [0, -46.8, 'z+'],   /* the end doors, front of each car */
  t2_a: [3.0, -20.4, 'x-'], t2_b: [3.0, -23.8, 'x-'], t2_c: [3.0, -27.2, 'x-'],   /* the second train's side doors, level with the flatcar */
  fr_l: [-6.4, -66.4, 'x+'], fr_r: [6.4, -68.0, 'x-'], sig: [-6.8, -73.6, 'x+']   /* two freight cars in the sidings, the signal box */
};
/* solid cover a man can rise from: [x, z, width, depth, height] */
/* the train's roof, and the cases strapped to it as cover on the way over: only solid while he is up there */
export const Y3 = 3.21, ROOF3 = [[-0.7, 8.1, 0.9, 0.7, 1.05], [0.7, 4.3, 0.9, 0.7, 1.05], [-0.7, -3.5, 0.9, 0.7, 1.05], [0.7, -6.7, 0.9, 0.7, 1.05]]; const Y = Y3;
export const COVER3 = [
  [-3.0, 45.4, 0.9, 1.6, 1.15], [0, 45.4, 0.9, 1.6, 1.15], [3.0, 45.4, 0.9, 1.6, 1.15],   /* ticket gates */
  [-4.4, 27.6, 1.4, 0.9, 1.2], [4.2, 26.4, 1.4, 0.9, 1.2],     /* platform: luggage trolley, vending crate */
  [-0.75, 9.3, 0.8, 0.6, 1.1], [0.75, 7.2, 0.8, 0.6, 1.1],     /* Car 1: stacked cash cases */
  [0.75, -6.4, 0.8, 0.6, 1.1], [-0.75, -8.6, 0.8, 0.6, 1.1],   /* Car 2 */
  [-0.8, -21.6, 1.0, 1.0, 1.2], [0.7, -24.4, 1.0, 1.0, 1.2],   /* flatcar crates */
  [-3.6, -62.6, 1.4, 1.0, 1.2], [3.4, -64.2, 1.4, 1.0, 1.2], [0.2, -69.4, 1.6, 1.0, 1.2],   /* yard */
  [-4.8, -99.0, 1.6, 1.0, 1.2], [4.8, -99.0, 1.6, 1.0, 1.2]    /* depot docks */
];
/* what each stretch leaves a man to stand on: [x0, x1, z far, z near] */
export const ZONES3 = { 'Ticket Hall': [-5.6, 5.6, 40, 50], 'Last Platform': [-5.6, 5.6, 18.4, 34], 'Car 1': [-0.95, 0.95, 2.4, 18], 'Lights Out': [-0.95, 0.95, -14, 1.6], 'The Roof': [-0.95, 0.95, 2, 8], 'Signal Bridge': [-0.95, 0.95, -8, -4], 'Flatcar': [-1.3, 4.8, -30.4, -14.8], 'Rail Yard': [-6.4, 6.4, -84, -50], 'Depot Gate': [-8, 8, -112, -88] };

export const EP3 = { id: 'line', name: 'Midnight Line', full: 'Episode 3 \u00b7 Midnight Line', place: 'Halcyon Elevated', time: 'Night', clear: 'Line Secured', ox: 800, outro: 'Dispatch: The truck is empty. A boat just left the harbor with no lights.',
  boss: { name: 'The Collector', sub: 'Black Meridian Armored Truck' },
  route: [
    { p: [0, 58] },
    { p: [0, 52], stop: { name: 'Ticket Hall', radio: 'Dispatch: The case is on the last train out.', beats: [
      { look: [0, 43], acts: [pop(0.3, T, [-3.0, 44.1]), pop(0.9, T, [3.0, 44.1]), door(1.6, T, 'tk_l', [-1.5, 43.4])] },
      { look: [0, 43], go: 1, acts: [door(0.2, T, 'tk_r', [1.5, 43.2]), pop(0.8, T, [-3.0, 44.1], { bomb: true }), door(1.7, U, 'tk_l', [-1.4, 42.6])] },
      { look: [0, 42], go: 1.5, acts: [pop(0.2, U, [3.0, 44.1]), door(0.7, G, 'tk_l', [-1.6, 44.6]), pop(1.4, U, [0, 44.1])] },
      { look: [0, 42], go: 1.5, surge: true, acts: [pop(0.2, T, [-3.0, 44.1]), pop(0.4, T, [3.0, 44.1]), door(0.8, T, 'tk_r', [1.5, 43.2]), door(3.4, U, 'tk_l', [-1.5, 42.6]), door(3.8, G, 'tk_r', [1.6, 45.0]), pop(4.2, U, [0, 44.1])] }] } },
    { p: [1.5, 45.2] }, { p: [1.5, 41] },
    { p: [0, 35], stop: { name: 'Last Platform', radio: 'Dispatch: They are boarding now. Get on that train.', beats: [
      { look: [0, 22], acts: [door(0.2, T, 'c1_l', [-2.6, 25.4], { via: [[-2.6, 16.0]] }), door(0.8, T, 'c1_r', [2.4, 24.6], { via: [[2.6, 16.0]] }), pop(1.5, U, [-4.4, 26.6])] },
      { look: [0, 22], go: 1.5, acts: [pop(0.3, T, [4.2, 25.4], { bomb: true }), door(0.7, T, 'c1_l', [-1.8, 26.6], { via: [[-2.6, 16.0]] }), door(1.5, T, 'c1_r', [1.6, 25.6], { via: [[2.6, 16.0]] })] },
      { look: [0, 22], go: 3, acts: [door(0.2, G, 'c1_l', [-1.6, 24.4], { via: [[-2.6, 16.0]] }), pop(0.8, U, [4.2, 25.4]), door(1.4, G, 'c1_r', [1.4, 25.2], { via: [[2.6, 16.0]] })] },
      { look: [0, 22], go: 3, surge: true, acts: [door(0.2, T, 'c1_l', [-3.2, 25.0], { via: [[-2.6, 16.0]] }), pop(0.5, T, [4.2, 25.4]), door(0.8, T, 'c1_l', [-2.2, 24.2], { via: [[-2.6, 16.0]] }), door(3.2, G, 'c1_r', [1.4, 25.2], { via: [[2.6, 16.0]] }), door(3.6, G, 'c1_l', [-0.8, 23.4], { via: [[-2.6, 16.0]] }), door(4.4, U, 'c1_r', [2.8, 23.4], { via: [[2.6, 16.0]] })] }] } },
    { fork: [
      { name: 'Through The Cars', sub: 'Tight, Dark And Close', nodes: [
        { p: [0, 19] },
        { p: [0, 16.8], stop: { name: 'Car 1', beats: [
          { look: [0, 6], acts: [pop(0.4, T, [-0.75, 8.4]), door(1.0, T, 'c1_f', [0.5, 9.6])] },
          { look: [0, 6], go: 1, acts: [pop(0.2, U, [0.75, 6.3]), door(0.7, T, 'c1_f', [-0.1, 7.6]), pop(1.8, U, [-0.75, 8.4])] },
          { look: [0, 5], go: 2, acts: [door(0.2, G, 'c1_f', [0, 8.0]), pop(1.0, T, [0.75, 6.3]), pop(1.8, T, [-0.75, 8.4])] },
          { look: [0, 5], go: 2, surge: true, acts: [pop(0.2, T, [-0.75, 8.4]), door(0.5, T, 'c1_f', [0.1, 6.8]), pop(1.2, U, [0.75, 6.3]), door(3.4, G, 'c1_f', [0.25, 9.5]), pop(4.2, U, [-0.75, 8.4])] }] } },
        { p: [0, 2], look: [0, -8] },
        { p: [0, 0.4], stop: { name: 'Lights Out', dark: true, beats: [
          { look: [0, -10], acts: [pop(0.4, T, [0.75, -7.3]), door(1.0, T, 'c2_f', [-0.4, -7.0])] },
          { look: [0, -10], go: 1, acts: [pop(0.2, U, [-0.75, -9.5]), door(1.0, U, 'c2_f', [0.1, -7.6])] },
          { look: [0, -11], go: 2, acts: [door(0.2, G, 'c2_f', [0, -8.0]), pop(0.9, U, [0.75, -7.3]), pop(1.7, U, [-0.75, -9.5])] },
          { look: [0, -11], go: 2, surge: true, acts: [pop(0.2, U, [0.75, -7.3]), pop(0.6, U, [-0.75, -9.5]), door(1.0, G, 'c2_f', [0, -8.4]), door(3.6, G, 'c2_f', [-0.3, -7.0])] }] } },
      ] },
      { name: 'Over The Roof', sub: 'Wind, Rain And Low Bridges', nodes: [
        { p: [0, 19.6, 0], look: [0, 6, 5] }, { p: [0, 17.6, 3.25], look: [0, 4, 4.8] },
        { p: [0, 15.4, 3.25], look: [0, 4, 4.7], stop: { name: 'The Roof', radio: 'Dispatch: Low bridges ahead. Keep your head down.', beats: [
          { look: [0, 4, 4.5], acts: [pop(0.4, T, [-0.7, 7.2], { y: Y }), climb(1.1, T, [2.15, 5.4], [0.8, 5.4], { y: Y })] },
          { look: [0, 4, 4.5], go: 1, acts: [climb(0.2, T, [-2.15, 5.2], [-0.8, 5.2], { y: Y }), pop(1.0, U, [0.7, 3.4], { y: Y }), climb(1.9, G, [2.15, 7.4], [0.8, 7.2], { y: Y })] },
          { look: [0, 3, 4.5], go: 2, surge: true, acts: [pop(0.2, T, [-0.7, 7.2], { y: Y }), climb(0.7, T, [2.15, 6.0], [0.8, 6.0], { y: Y }), pop(1.3, U, [0.7, 3.4], { y: Y }), climb(3.4, G, [-2.15, 5.6], [-0.25, 5.6], { y: Y }), climb(4.0, G, [2.15, 7.0], [0.25, 7.0], { y: Y })] }] } },
        { p: [0, 2.6, 3.25], look: [0, -9, 4.6], stop: { name: 'Signal Bridge', beats: [
          { look: [0, -8, 4.5], acts: [climb(0.2, T, [2.15, -5.2], [0.8, -5.2], { y: Y }), pop(0.9, T, [-0.7, -4.4], { y: Y, bomb: true })] },
          { look: [0, -8, 4.5], go: 1, acts: [pop(0.2, U, [0.7, -7.6], { y: Y }), climb(0.8, U, [-2.15, -6.4], [-0.8, -6.4], { y: Y }), climb(1.6, G, [2.15, -4.6], [0.8, -4.6], { y: Y })] },
          { look: [0, -9, 4.5], go: 2, surge: true, acts: [pop(0.2, U, [-0.7, -4.4], { y: Y }), climb(0.6, T, [2.15, -5.4], [0.8, -5.4], { y: Y }), pop(1.2, T, [0.7, -7.6], { y: Y, bomb: true }), climb(3.4, G, [-2.15, -6.0], [-0.3, -6.0], { y: Y }), climb(3.9, G, [2.15, -4.8], [0.25, -4.8], { y: Y })] }] } },
        { p: [0, -13.4, 3.25], look: [0, -24, 1.4] }
      ] }
    ] },
    { p: [0, -14.4], look: [0, -24] },
    { p: [0, -15.6], stop: { name: 'Flatcar', radio: 'Dispatch: Second train closing on your right.', beats: [
      { look: [1.4, -25], ev: [{ t: 0, k: 'train2' }], acts: [door(1.8, T, 't2_a', [3.4, -21.0]), door(2.2, T, 't2_b', [3.5, -24.4]), door(2.7, T, 't2_c', [3.6, -27.8])] },
      { look: [1.2, -25], acts: [pop(0.2, T, [-0.8, -22.6], { bomb: true }), door(0.8, U, 't2_a', [3.4, -21.0]), door(1.4, U, 't2_b', [3.5, -24.4])] },
      { look: [0, -26], go: 1.5, ev: [{ t: 0, k: 'train2off' }], acts: [climb(0.3, G, [-2.0, -26.2], [-0.9, -26.0]), climb(1.0, G, [2.0, -21.6], [0.9, -21.6]), pop(1.8, T, [0.7, -25.4])] },
      { look: [1.2, -25], go: 1.5, surge: true, ev: [{ t: 0, k: 'train2' }], acts: [door(1.8, T, 't2_a', [3.4, -21.0]), door(2.0, T, 't2_b', [3.5, -24.4]), door(2.3, T, 't2_c', [3.6, -27.8]), climb(4.4, G, [-2.0, -26.2], [-0.9, -26.0]), climb(4.8, G, [2.0, -23.0], [0.6, -22.4]), pop(5.4, U, [-0.8, -22.6])] }] } },
    /* the tunnel: no stop, two men come at him through the strobing car */
    { p: [0, -31] },
    { p: [0, -33], look: [0, -45], amb: [door(0.1, T, 'c3_f', [-0.4, -41.0]), door(0.9, U, 'c3_f', [0.5, -42.6])] },
    { p: [0, -47.6] },
    { p: [0, -54], stop: { name: 'Rail Yard', radio: 'Dispatch: Loose freight car on your right. Shoot the coupling pin.', beats: [
      { look: [0, -66], acts: [pop(0.3, T, [-3.6, -63.6]), pop(0.8, T, [3.4, -65.2]), door(1.5, T, 'fr_l', [-1.6, -63.4])] },
      { look: [0, -66], go: 2, acts: [door(0.2, G, 'fr_r', [1.6, -64.4]), pop(0.8, U, [-3.6, -63.6]), door(1.6, U, 'sig', [-1.4, -66.2])] },
      { look: [0, -67], go: 3, ev: [{ t: 0.5, k: 'pin' }], acts: [door(0.3, T, 'fr_r', [2.2, -67.2]), door(0.6, G, 'fr_l', [-1.6, -64.6]), pop(1.2, T, [3.4, -65.2], { bomb: true }), pop(2.0, T, [0.2, -70.4])] },
      { look: [0, -67], go: 3, surge: true, acts: [pop(0.2, T, [-3.6, -63.6]), pop(0.5, T, [3.4, -65.2]), pop(0.9, T, [0.2, -70.4]), door(3.4, G, 'fr_l', [-1.6, -64.6]), door(3.7, G, 'fr_r', [1.6, -65.6]), door(4.2, U, 'sig', [-1.2, -68.0])] },
      { look: [0, -67], go: 4, mid: { name: 'The Yardmaster', sub: 'Black Meridian Night Crew' }, acts: [door(0.4, 'heavy', 'fr_r', [1.0, -66.4], { marks: [[1.0, -66.4], [-1.6, -67.6], [2.4, -68.2]] }), pop(5, T, [-3.6, -63.6]), pop(9, U, [3.4, -65.2])], rage: [pop(0.6, T, [3.4, -65.2], { bomb: true }), door(1.8, G, 'fr_l', [-1.8, -65.0])] }] } },
    { p: [0, -82] },
    /* the crew who pile out of the truck's back doors are the boss's own (truck.js, event 'crew') */
    { p: [0, -90], stop: { name: 'Depot Gate', radio: 'Dispatch: Truck at the gate. That is their pickup.', beats: [
      { look: [0, -103, 1.6], boss: true, acts: [a(0.4, 'truck')], rage: [pop(0.6, T, [-4.8, -100.0], { bomb: true }), pop(1.4, U, [4.8, -100.0])] }] } }
  ] };
