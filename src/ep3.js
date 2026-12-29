// Episode 3, Midnight Line: route, waves, and the doors and cover they need. Data only; the world is line.js (docs/episode-3.md). tools/qa/ep3check.mjs checks it without graphics. Same shape as levels.js: x from the track's centre line, the
// rail runs toward -z, floor 0 is the platform and the car floor (the yard is a loading apron at the same height).
const T = 'thug', U = 'suit', G = 'guard';
const a = (t, k, to, o) => ({ t, k, to, ...o }), pop = (t, k, to, o) => a(t, k, to, { pop: true, ...o }), door = (t, k, d, to, o) => a(t, k, to, { door: d, run: true, ...o }), climb = (t, k, from, to, o) => a(t, k, to, { from, climb: true, run: true, ...o });

/* round the end of the parked cars on the left, down the walkway between the rows on the right, from behind the van */
const left = (t, k, to, o) => a(t, k, to, { from: [-9.6, -68.3], via: [[-7.2, -67.6]], run: true, ...o }), right = (t, k, to, o) => a(t, k, to, { from: [11.5, -72.6], via: [[11.2, -69.2], [6.6, -66.8]], run: true, ...o }), van = (t, k, to, o) => a(t, k, to, { from: [2.0, -75.6], via: [[0.2, -75.2]], run: true, ...o });
/* out of a car's end door and round the grab pole that stands in the middle of the aisle just past it */
const car1 = (t, k, to, o) => door(t, k, 'c1_f', to, { via: [[-0.36, 5.2]], ...o }), car2 = (t, k, to, o) => door(t, k, 'c2_f', to, { via: [[0.36, -11.4]], ...o });
/* name: [x, z, way it faces]; the men start just inside */
export const DOORS3 = {
  tk_l: [-5.6, 43.6, 'x+'], tk_r: [5.6, 42.4, 'x-'],            /* ticket office, staff room */
  c1_l: [-1.35, 14.6, 'x-'], c1_r: [1.35, 14.6, 'x+'],         /* Car 1's side doors, open while it stands at the platform */
  c1_f: [0, 2.4, 'z+'], c2_f: [0, -14, 'z+'], c3_f: [0, -46.8, 'z+'],   /* the end doors, front of each car */
  t2_a: [3.0, -20.4, 'x-'], t2_b: [3.0, -23.8, 'x-'], t2_c: [3.0, -27.2, 'x-'],   /* the second train's side doors, level with the flatcar */
  sig: [-6.8, -73.6, 'x+']   /* the yard office */
};
/* solid cover a man can rise from: [x, z, width, depth, height] */
/* 0.17.0: the train's roof as it really is (measured from the model): a smooth curve, 3.21 m up on the centre line and falling away to the gutters; Car 1 from 17.9 to
   2.53, Car 2 from 1.27 to -14.1, the rubber gangway between them a step lower. On it: two pairs of air units per car, and a crew hatch beside each */
export const Y3 = 3.21; const CURVE = [[0, 3.21], [0.36, 3.19], [0.68, 3.12], [0.88, 3.04], [1.08, 2.92], [1.28, 2.79], [1.42, 2.64]];
export const roofY = x => { x = Math.min(1.42, Math.abs(x)); for (let i = 1; i < CURVE.length; i++) if (x <= CURVE[i][0]) { const [a, p] = CURVE[i - 1], [b, q] = CURVE[i]; return p + (q - p) * (x - a) / (b - a) } return 2.64 };
/* the air units: [x, z, width, length, height over the roof] */
export const ROOF3 = [[-0.52, 12.0, 0.94, 1.84, 0.5], [-0.52, 6.0, 0.94, 1.84, 0.5], [0.52, -3.4, 0.94, 1.84, 0.5], [0.52, -9.2, 0.94, 1.84, 0.5]];
/* the hatches: a man stands on the ladder inside, waist-deep */
export const HATCH3 = { h1: [-0.5, 9.0], h2: [-0.5, 3.7], h3: [0.5, -5.9], h4: [0.5, -11.6] }, HATCHDEEP = 0.83;
const roofAt = x => roofY(x - 800);   /* the game asks in world metres; levels.js moves this episode 800 m east (ox) */
const ED = 0.4, C1 = 2.53, C2 = -14.1;   /* the front edges of the two cars, and how far below them a climber stands */
const hatch = (t, k, id, o) => a(t, k, [...HATCH3[id]], { hatch: id, y: Y3 - HATCHDEEP, ...o }), over = (t, k, end, x, to, o) => climb(t, k, [x, end - ED], to, { fy: roofAt, y: roofY(x), ...o });
export const COVER3 = [
  [-3.0, 45.4, 0.9, 1.6, 1.15], [0, 45.4, 0.9, 1.6, 1.15], [3.0, 45.4, 0.9, 1.6, 1.15],   /* ticket gates */
  [-4.4, 27.6, 1.4, 0.9, 1.2], [4.1, 26.4, 1.2, 1.2, 1.2],     /* platform: cartons on a pallet, one big crate */
  [-0.75, 9.3, 0.8, 0.6, 1.1], [0.75, 7.2, 0.8, 0.6, 1.1],     /* Car 1: stacked wooden cases */
  [0.75, -6.4, 0.8, 0.6, 1.1], [-0.75, -8.6, 0.8, 0.6, 1.1],   /* Car 2 */
  [-0.9, -21.6, 1.2, 1.2, 1.2], [0.7, -24.4, 1.0, 1.0, 1.2],   /* flatcar: a crate, a banded load with a generator */
  [-2.3, -61.81, 2.4, 2.5, 1.15], [2.2, -64.2, 1.9, 0.5, 1.2], [1.9, -72.0, 2.0, 5.2, 2.1],   /* yard: a bundle of old ties, the relay cabinets, the crew's van */
  [-6.6, -99.0, 1.9, 0.7, 1.1], [6.6, -99.0, 1.9, 0.7, 1.1]    /* depot: road barriers */
];
/* what each stretch leaves a man to stand on: [x0, x1, z far, z near] */
export const ZONES3 = { 'Ticket Hall': [-5.6, 5.6, 40, 50], 'Last Platform': [-5.6, 5.6, 18.4, 34], 'Car 1': [-0.95, 0.95, 2.4, 18], 'Lights Out': [-0.95, 0.95, -14, 1.6], 'The Roof': [-1, 1, 2.6, 10], 'Signal Bridge': [-1, 1, -12, -4], 'Flatcar': [-1.3, 4.8, -30.4, -14.8], 'Rail Yard': [-6.4, 6.4, -84, -50], 'Depot Gate': [-8, 8, -112, -88] };

export const EP3 = { id: 'line', name: 'Midnight Line', full: 'Episode 3 \u00b7 Midnight Line', lead: 'They left the gold and took one sealed case. It leaves town on the last train.', place: 'Halcyon Elevated', time: 'Night', clear: 'Line Secured', ox: 800, outro: 'Dispatch: The truck is empty. A boat just left the harbor with no lights.',
    /* 0.18.0 the camera as he arrives and as he leaves (scenes.js) */
    open: { keys: [{ t: 0, p: [2.8, 3, 60], l: [-0.6, 1.2, 46] }, { t: 2, p: [1.6, 2.6, 59.6], l: [0, 2.9, 41] }, { t: 4, p: [0, 1.8, 58.6], l: [0, 1.6, 46] }] },
    close: { wait: 2.6, keys: [{ t: 0, p: [-0.6, 2.4, -91], l: [3.4, 1.3, -106] }, { t: 2.8, p: [-5, 4, -95], l: [3.4, 1.2, -106] }, { t: 6.8, p: [-7.5, 11, -97], l: [6, 3, -140] }] },
    
  /* the truck is heard at the gate, seen low across the yard, then the open engine that hurts it most */
  reveal: { say: 2.0, weak: 3.0, T: 4.6, snd: ['skid', 0.7], keys: [{ t: 0, p: [0, 1.62, -90], l: [7, 1.6, -107] }, { t: 1.4, p: [-2.6, 0.8, -93.6], l: [6, 1.7, -108] }, { t: 2.8, p: [-2.4, 0.75, -95.0], l: [0.8, 1.9, -103] }, { t: 3.7, p: [-0.4, 1.0, -96.2], l: [2.7, 1.4, -101.8], f: 42 }] },
  boss: { name: 'The Collector', sub: 'Black Meridian Armored Truck' },
  route: [
    { p: [0, 58] },
    { p: [0, 52], stop: { name: 'Ticket Hall', radio: 'Dispatch: The case is on the last train out.', beats: [
      { look: [0, 43], acts: [pop(0.3, T, [-3.2, 44.1]), pop(0.9, T, [3.2, 44.1]), door(1.6, T, 'tk_l', [-1.5, 43.4])] },
      { look: [0, 43], go: 1, acts: [door(0.2, T, 'tk_r', [1.5, 43.2]), pop(0.8, T, [-3.2, 44.1], { bomb: true }), door(1.7, U, 'tk_l', [-1.4, 42.6])] },
      { look: [0, 42], go: 1.5, acts: [pop(0.2, U, [3.2, 44.1]), door(0.7, G, 'tk_l', [-1.6, 44.6], { kneel: true }), pop(1.4, U, [0, 44.1])] },
      { look: [0, 42], go: 1.5, surge: true, acts: [pop(0.2, T, [-3.2, 44.1]), pop(0.4, T, [3.2, 44.1]), door(0.8, T, 'tk_r', [1.1, 43.2]), door(3.4, U, 'tk_l', [-1.5, 42.6]), door(3.8, G, 'tk_r', [2.1, 45.0], { via: [[1.9, 43.5]] }), pop(4.2, U, [0, 44.1])] }] } },
    { p: [1.5, 45.2] }, { p: [1.5, 41] },
    { p: [0, 35], stop: { name: 'Last Platform', radio: 'Dispatch: They are boarding now. Get on that train.', beats: [
      { look: [0, 22], acts: [door(0.2, T, 'c1_l', [-2.6, 25.4], { via: [[-2.6, 16.0]] }), door(0.8, T, 'c1_r', [2.4, 24.6], { via: [[2.6, 16.0]] }), pop(1.5, U, [-4.6, 26.6])] },
      { look: [0, 22], go: 1.5, acts: [pop(0.3, T, [4.2, 25.4], { bomb: true }), door(0.7, T, 'c1_l', [-1.8, 26.6], { via: [[-2.6, 16.0]] }), door(1.5, T, 'c1_r', [1.6, 25.6], { via: [[2.6, 16.0]] })] },
      { look: [0, 22], go: 3, acts: [door(0.2, G, 'c1_l', [-1.6, 24.4], { via: [[-2.6, 16.0]] }), pop(0.8, U, [4.2, 25.4]), door(1.4, G, 'c1_r', [1.4, 25.2], { via: [[2.6, 16.0]] })] },
      { look: [0, 22], go: 3, surge: true, acts: [door(0.2, T, 'c1_l', [-3.2, 25.0], { via: [[-2.6, 16.0]] }), pop(0.5, T, [4.2, 25.4]), door(0.8, T, 'c1_l', [-2.2, 24.2], { via: [[-2.6, 16.0]] }), door(3.2, G, 'c1_r', [1.4, 25.2], { via: [[2.6, 16.0]], kneel: true }), door(3.6, G, 'c1_l', [-0.8, 23.4], { via: [[-2.6, 16.0], [-2.4, 18.9]] }), door(4.4, U, 'c1_r', [2.8, 23.4], { via: [[2.6, 16.0]] })] }] } },
    { fork: [
      { name: 'Through The Cars', sub: 'Tight, Dark And Close', nodes: [
        /* he keeps off the centre line, where the car's grab poles stand (x 0, z 15.2, 10.2, 5.2, -1.4, -6.4, -11.4), and steps round the stacks between them; through the doorways he is back in the middle. Car 1's stop is just past the first pole */
        { p: [0, 19], look: [0, 6] }, { p: [0, 17.5], look: [0, 6] }, { p: [0.36, 16.0], look: [0, 6] },
        { p: [0.36, 15.0], stop: { name: 'Car 1', beats: [
          { look: [0, 6], acts: [pop(0.4, T, [-0.88, 8.4]), car1(1.0, T, [0.5, 9.6], { via: [[-0.36, 5.2], [-0.1, 8.0]] })] },
          { look: [0, 6], go: 0.4, acts: [pop(0.2, U, [0.88, 6.3]), car1(0.7, T, [-0.1, 7.6]), pop(1.8, U, [-0.88, 8.4])] },
          { look: [0, 5], go: 1.4, acts: [car1(0.2, G, [0, 8.0]), pop(1.0, T, [0.88, 6.3]), pop(1.8, T, [-0.88, 8.4])] },
          { look: [0, 5], go: 1.4, surge: true, acts: [pop(0.2, T, [-0.88, 8.4]), car1(0.5, T, [0.05, 6.8]), pop(1.2, U, [0.88, 6.3]), car1(3.4, G, [0.45, 8.9], { via: [[-0.36, 5.2], [-0.55, 6.8], [-0.1, 8.0]], kneel: true }), pop(4.2, U, [-0.88, 8.4])] }] } },
        { p: [0.36, 9.8], look: [0, -4] }, { p: [0.02, 8.0], look: [0, -4] }, { p: [-0.34, 6.6], look: [0, -4] }, { p: [-0.34, 4.8], look: [0, -8] }, { p: [0, 3.2], look: [0, -8] }, { p: [0, 1.6], look: [0, -8] },
        { p: [0.36, 0.4], stop: { name: 'Lights Out', dark: true, beats: [
          { look: [0, -10], acts: [pop(0.4, T, [0.88, -7.3]), car2(1.0, T, [-0.4, -7.0], { via: [[0.36, -11.4], [0, -7.9]] })] },
          { look: [0, -10], go: 1, acts: [pop(0.2, U, [-0.88, -9.5]), car2(1.0, U, [0.1, -7.6])] },
          { look: [0, -11], go: 2, acts: [car2(0.2, G, [0, -8.0]), pop(0.9, U, [0.88, -7.3]), pop(1.7, U, [-0.88, -9.5])] },
          { look: [0, -11], go: 2, surge: true, acts: [pop(0.2, U, [0.88, -7.3]), pop(0.6, U, [-0.88, -9.5]), car2(1.0, G, [0.2, -8.4]), car2(3.6, G, [-0.34, -7.2], { via: [[0.36, -11.4], [0, -7.9]], kneel: true })] }] } },
        { p: [0.36, -2.0], look: [0, -14] }, { p: [-0.32, -5.4], look: [0, -14] }, { p: [-0.32, -6.7], look: [0, -14] }, { p: [0.3, -8.4], look: [0, -18] }, { p: [0.36, -11.8], look: [0, -22] }, { p: [0, -13.3], look: [0, -24] }, { p: [0, -14.4], look: [0, -24] }
      ] },
      { name: 'Over The Roof', sub: 'Wind, Rain And No Railing', nodes: [
        /* up the ladder on the end of Car 1, along the walkway beside the air units, over the gangway, and down the ladder at the far end onto the flatcar */
        { p: [0.95, 19.3, 0], look: [0.95, 17.6, 2.2] }, { p: [0.95, 18.6, 0], sp: 1.5, look: [0.95, 17.4, 2.9] }, { p: [0.95, 18.5, 1.7], sp: 2.2, look: [0.7, 14, 3.9] }, { p: [0.75, 17.5, 3.1], look: [0.2, 6, 4.4] },
        { p: [0.42, 15.6, 3.19], look: [0, 4, 4.5], stop: { name: 'The Roof', radio: 'Dispatch: They are coming up through the hatches. Stay on the roof.', beats: [
          { look: [0, 5, 4.4], acts: [hatch(0.3, T, 'h1'), over(1.0, T, C1, 0.7, [0.7, 6.6])] },
          { look: [0, 5, 4.4], go: 0.8, acts: [over(0.2, T, C1, 0.25, [0.4, 7.4]), hatch(1.0, U, 'h2'), over(1.7, G, C1, 0.85, [0.8, 5.2], { kneel: true })] },
          { look: [0, 4, 4.4], go: 0.8, surge: true, acts: [hatch(0.2, T, 'h1'), over(0.5, T, C1, 0.7, [0.75, 7.2]), hatch(1.2, U, 'h2', { bomb: true }), over(3.2, G, C1, 0.2, [0.15, 5.8]), over(3.7, G, C1, 0.85, [0.54, 4.5], { kneel: true })] }] } },
        /* over the gangway: to the middle first, then straight across at a walk */ { p: [0, 4.4, 3.21], sp: 2.2, look: [0, -16, 4.2] }, { p: [0, 1.9, 3.27], sp: 2.2, look: [0, -16, 4.2] }, { p: [0, 0.7, 3.21], sp: 2.6, look: [0, -16, 4.2] },
        { p: [-0.42, -0.9, 3.19], look: [0, -9, 4.4], stop: { name: 'Signal Bridge', beats: [
          { look: [0, -8, 4.4], acts: [hatch(0.2, T, 'h3', { bomb: true }), over(0.6, T, C2, -0.7, [-0.7, -7.4])] },
          { look: [0, -8, 4.4], go: 0.6, acts: [over(0.2, U, C2, -0.25, [-0.35, -6.8]), hatch(0.9, U, 'h4'), over(1.5, G, C2, -0.85, [-0.8, -9.0], { kneel: true })] },
          { look: [0, -9, 4.4], go: 0.4, surge: true, acts: [hatch(0.2, U, 'h3'), over(0.5, T, C2, -0.7, [-0.75, -7.6]), hatch(1.3, T, 'h4', { bomb: true }), over(3.4, G, C2, -0.2, [-0.3, -8.4]), over(3.9, G, C2, -0.85, [-0.9, -6.2], { kneel: true })] }] } },
        /* down the end ladder: he looks at the floor he is going to, climbs, and only then looks up */ { p: [-0.42, -12.8, 3.19], sp: 2.4, look: [-0.1, -18.5, 1.0] }, { p: [-0.42, -13.95, 3.1], sp: 1.5, look: [-0.1, -18.5, 1.0] }, { p: [-0.42, -14.75, 1.6], sp: 1.8, thud: 0.02, look: [-0.1, -18.5, 1.0] }, { p: [-0.3, -15.0, 0], thud: 0.04, look: [0, -24, 1.4] }
      ] }
    ] },
    { p: [0, -16.4], stop: { name: 'Flatcar', radio: 'Dispatch: Second train on your right. The case is on it.', beats: [
      { look: [1.4, -25], ev: [{ t: 0, k: 'train2' }], acts: [door(1.8, T, 't2_a', [3.4, -21.0]), door(2.2, T, 't2_b', [3.5, -24.4]), door(2.7, T, 't2_c', [3.6, -27.8])] },
      { look: [1.2, -25], acts: [pop(0.2, T, [-0.9, -22.6], { bomb: true }), door(0.8, U, 't2_a', [3.4, -21.0]), door(1.4, U, 't2_b', [3.5, -24.4])] },
      { look: [0, -26], go: 1.5, ev: [{ t: 0, k: 'train2off' }], acts: [climb(0.3, G, [-2.0, -26.2], [-0.2, -26.0]), climb(1.0, G, [2.0, -22.4], [0.9, -22.4], { kneel: true }), pop(1.8, T, [0.7, -25.4])] },
      { look: [1.2, -25], go: 1.5, surge: true, ev: [{ t: 0, k: 'train2' }], acts: [door(1.8, T, 't2_a', [3.1, -21.8]), door(2.0, T, 't2_b', [3.5, -24.4]), door(2.3, T, 't2_c', [3.6, -27.8]), climb(4.4, G, [-2.0, -26.2], [-0.2, -26.0]), climb(4.8, G, [2.0, -23.0], [0.6, -22.4]), pop(5.4, U, [-0.9, -22.6])] }] } },
    /* the tunnel: no stop, two men come at him through the strobing car */
    { p: [0, -31] },
    { p: [0, -33], look: [0, -45], amb: [door(0.1, T, 'c3_f', [-0.4, -41.0]), door(0.9, U, 'c3_f', [0.5, -42.6])] },
    { p: [0, -47.6] },
    /* 0.17.0: they come from where a man would in a yard: round the ends of the parked cars, from behind the van, out of the yard office */
    { p: [0, -55.5], stop: { name: 'Rail Yard', radio: 'Dispatch: Loose car on your right. Shoot the red lamp on its chock.', beats: [
      { look: [0, -66], acts: [pop(0.3, T, [-3.0, -63.4]), pop(0.8, T, [2.7, -64.9]), left(1.2, T, [-1.2, -65.4], { from: [-11.2, -66.0], via: [[-11.2, -68.8], [-7.4, -68.4]] })] },
      { look: [0, -66], go: 2, acts: [right(0.2, G, [1.0, -66.6], { kneel: true }), pop(0.8, U, [-1.6, -63.4]), door(1.6, U, 'sig', [-1.9, -67.2])] },
      { look: [0, -67], go: 3, ev: [{ t: 0.5, k: 'pin' }], acts: [right(0.3, T, [3.4, -67.6]), left(0.6, G, [-1.4, -65.6]), pop(1.4, T, [2.0, -64.9], { bomb: true }), van(1.8, T, [-0.2, -69.4])] },
      { look: [0, -67], go: 3, surge: true, acts: [pop(0.2, T, [-3.0, -63.4]), pop(0.5, T, [2.7, -64.9]), van(0.8, T, [-0.2, -69.4]), left(3.0, G, [-1.4, -65.4]), right(3.3, G, [1.2, -66.4]), door(4.2, U, 'sig', [-2.4, -68.0])] },
      { look: [0, -67], go: 3, mid: { name: 'The Yardmaster', sub: 'Black Meridian Night Crew' }, acts: [van(0.4, 'heavy', [0.0, -66.6], { marks: [[0.0, -66.6], [-1.8, -67.4], [0.4, -68.6]] }), pop(5, T, [-3.0, -63.4]), pop(9, U, [2.7, -64.9])], rage: [pop(0.6, T, [2.0, -64.9], { bomb: true }), left(1.4, G, [-2.6, -65.4])] }] } },
    { p: [-0.5, -68.6] }, { p: [-0.5, -75.2] }, { p: [0, -82] },
    /* the crew who pile out of the truck's back doors are the boss's own (truck.js, event 'crew') */
    { p: [0, -90], stop: { name: 'Depot Gate', radio: 'Dispatch: Truck at the gate. That is their pickup.', beats: [
      { look: [0, -103, 1.6], boss: true, acts: [a(0.4, 'truck')], rage: [pop(0.6, T, [-6.5, -99.9], { bomb: true }), pop(1.4, U, [6.5, -99.9])] }] } }
  ] };
