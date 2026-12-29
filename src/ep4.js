// Meridian Point: route, waves and the cover they need. Data only; the world comes later in point.js (docs/story-and-stages.md, Stage 4).
// Same shape as ep3.js and ep5.js: x from the pier's centre line, the rail runs toward -z, floor 0 is the patrol boat's deck, the jetty and the plant's ground.
const T = 'thug', U = 'suit', G = 'guard';
const a = (t, k, to, o) => ({ t, k, to, ...o }), pop = (t, k, to, o) => a(t, k, to, { pop: true, ...o }), run = (t, k, from, to, o) => a(t, k, to, { from, run: true, ...o }), door = (t, k, d, to, o) => a(t, k, to, { door: d, run: true, ...o }), climb = (t, k, from, to, o) => a(t, k, to, { from, climb: true, run: true, ...o }), rope = (t, k, to, h, o) => a(t, k, to, { rope: h, ...o });

/* the catwalks he crosses on the high way */
export const Y4 = 5.2; const Y = Y4;
/* what each piece of cover is, and why it is there: [x, z, width, depth, height, what] */
export const COVER4 = [
  [-6.2, 90.6, 2.6, 0.5, 1.1, 'gunwale'], [6.2, 89.4, 2.6, 0.5, 1.1, 'gunwale'],                                     /* The Crossing: the near rails of the two chase boats */
  [-3.4, 61.6, 1.6, 1.2, 1.2, 'crate'], [3.2, 60.2, 1.9, 1.0, 1.15, 'drums'], [-0.6, 57.2, 1.6, 1.2, 1.0, 'crate'],   /* The Jetty: stores just landed, a drum pallet, more stores under the crane */
  [-12.2, 22.6, 2.4, 0.9, 1.15, 'manifold'], [-6.4, 20.8, 2.0, 0.9, 1.15, 'pump'], [-9.8, 18.0, 2.4, 0.9, 1.0, 'manifold'],   /* The Pipe Yard: valve manifolds and a pump on its plinth */
  [-4.4, -18.6, 2.2, 0.9, 1.1, 'console'], [4.4, -18.6, 2.2, 0.9, 1.1, 'console'], [0, -24.0, 2.6, 0.9, 1.1, 'console'],       /* The Control Room: operators' desks */
  [-5.6, -51.4, 2.4, 0.9, 1.2, 'exchanger'], [5.4, -53.0, 2.4, 0.9, 1.2, 'exchanger'], [0, -57.6, 2.0, 1.1, 1.15, 'generator'],  /* The Flare Deck: heat exchangers, the standby generator */
  [-6.4, -94.0, 2.2, 0.9, 1.1, 'barrier'], [6.4, -94.0, 2.2, 0.9, 1.1, 'barrier']                                    /* the roof pad: blast barriers */
];
export const GANTRY4 = [[6.6, 21.0, 1.4, 0.8, 1.15], [11.6, 19.2, 1.4, 0.8, 1.15], [9.0, 14.4, 1.6, 0.8, 1.15]];   /* The Gantries: a pair of single cabinets, a double cabinet, a generator */
export const DOORS4 = { ct_l: [-7.8, -21.4, 'x+'], ct_r: [7.8, -20.2, 'x-'], fl_l: [-8.6, -56.2, 'x+'], fl_r: [8.6, -55.0, 'x-'] };   /* control room side doors; stair towers on the flare deck */
export const ZONES4 = { 'The Crossing': [-8.4, 8.4, 84, 92], 'The Jetty': [-5.2, 5.2, 50, 66], 'Pipe Yard': [-14.4, -3.8, 9, 27], 'The Gantries': [4, 14, 9, 27], 'Control Room': [-7.4, 7.4, -29, -14], 'Flare Deck': [-8.4, 8.4, -64, -46], "The Chairman's Office": [-9, 9, -104, -90] };

export const EP4 = { id: 'point', name: 'Meridian Point', full: 'Episode 4 \u00b7 Meridian Point', lead: 'The truck was empty. The case is on its way to an island refinery.', place: 'Halcyon Sound', time: 'Dawn Storm', clear: 'Refinery Taken', ox: 2400, outro: 'Dispatch: Vance, what was in that case? Something just answered it.',
    /* 0.18.0 the camera as he arrives and as he leaves (scenes.js) */
    open: { keys: [{ t: 0, p: [9, 5.2, 119], l: [0, 1.6, 96] }, { t: 2.4, p: [6.6, 4.2, 112], l: [0, 2.2, 84] }, { t: 4.6, p: [3.4, 2.9, 102], l: [0, 2.6, 66] }] },
    close: { wait: 1.2, keys: [{ t: 0, p: [0, 2.2, -85], l: [0, 3.4, -100] }, { t: 2.6, p: [-3, 2.5, -90], l: [0, 6, -100] }, { t: 7, p: [-6, 4, -93], l: [0, 34, -104] }] },
    
  /* a lit office at the edge of the pad, one man in it with the case, then the glass that has to break first */
  reveal: { say: 1.6, weak: 2.8, T: 4.4, snd: ['thunder', 0.7], keys: [{ t: 0, p: [0, 1.62, -84], l: [0, 1.6, -94] }, { t: 1.6, p: [2.4, 0.9, -87.4], l: [-0.7, 1.7, -95.2] }, { t: 2.7, p: [1.2, 1.2, -89.4], l: [-0.8, 1.3, -95.2], f: 38 }, { t: 3.5, p: [0.2, 1.4, -88.8], l: [-3.0, 1.7, -93.4], f: 42 }] },
  boss: { name: 'The Chairman', sub: 'Black Meridian' },
  route: [
    /* out on the water: he stands in the bow, the sea goes by, the chase boats draw level and drop back (events boatl, boatr, boatoff) */
    { p: [0, 101.2] },
    { p: [0, 100], stop: { name: 'The Crossing', radio: 'Dispatch: One boat, one badge. Good luck.', beats: [
      { look: [-3, 88], ev: [{ t: 0, k: 'boatl' }], acts: [pop(1.6, T, [-6.9, 89.7]), pop(2.2, T, [-5.4, 89.7])] },
      { look: [3, 88], ev: [{ t: 0, k: 'boatr' }], acts: [pop(1.6, T, [5.4, 88.5]), pop(2.1, G, [6.9, 88.5])] },
      { look: [0, 87], surge: true, ev: [{ t: 0, k: 'boatl' }, { t: 3.8, k: 'boatr' }], /* a boat he has just sunk needs four seconds to be gone before the next one comes */ acts: [pop(1.4, T, [-6.9, 89.7]), pop(4.8, T, [6.9, 88.5]), pop(5.3, U, [5.4, 88.5], { bomb: true }), pop(5.4, G, [-5.4, 89.7]), pop(8.4, U, [6.9, 88.5])] }] } },
    { p: [0, 84] }, { p: [0, 76] },
    { p: [0, 70], stop: { name: 'The Jetty', radio: 'Dispatch: They are refining nothing here. It is a lab.', beats: [
      { look: [0, 58], acts: [pop(0.3, T, [-3.4, 60.5]), pop(0.9, T, [3.2, 59.2]), climb(1.4, G, [-6.4, 63.0], [-1.7, 63.4])] },
      { look: [0, 58], go: 1.5, acts: [climb(0.2, T, [6.4, 61.8], [2.0, 62.4]), pop(0.9, U, [-3.4, 60.5], { bomb: true }), run(1.6, T, [3.6, 43.6], [1.0, 57.4], { via: [[0.9, 44.0]] })] },
      { look: [0, 57], go: 3, surge: true, ev: [{ t: 0.5, k: 'crane' }], acts: [pop(0.2, T, [-3.4, 60.5]), climb(0.5, G, [6.4, 62.2], [1.6, 62.0]), pop(1.0, U, [-0.6, 56.1]), climb(3.4, G, [-6.4, 63.2], [-1.4, 62.75]), pop(3.9, T, [3.2, 59.2]), run(4.4, U, [3.6, 43.6], [1.4, 58.4], { via: [[0.9, 44.0]] })] }] } },
    { p: [1.0, 58] }, { p: [1.8, 54.2] }, { p: [0, 46], look: [0, 30, 3] },
    { fork: [
      { name: 'Pipe Yard', sub: 'Low, Hot And Full Of Steam', nodes: [
        { p: [0, 43.2] }, { p: [-9, 38.6] },
        { p: [-9, 33], stop: { name: 'Pipe Yard', radio: 'Dispatch: Those red valves are under pressure.', beats: [
          { look: [-9, 20], ev: [{ t: 0.5, k: 'valve0' }], acts: [pop(0.3, T, [-12.2, 21.6]), run(0.9, T, [-4.0, 24.4], [-8.4, 23.6]), pop(1.5, T, [-6.9, 19.8])] },
          { look: [-9, 20], go: 2.6, acts: [run(0.2, G, [-14.2, 24.6], [-10.4, 23.8]), pop(0.8, U, [-6.9, 19.8], { bomb: true }), pop(1.6, T, [-9.8, 17.0])] },
          { look: [-9, 19], go: 3.2, surge: true, ev: [{ t: 0.3, k: 'valve1' }], acts: [pop(0.2, T, [-12.2, 21.6]), run(0.6, T, [-4.0, 23.2], [-8.3, 22.4]), pop(1.0, U, [-9.8, 17.0]), run(3.2, G, [-14.2, 24.6], [-10.2, 23.4]), pop(3.7, T, [-6.9, 19.8]), run(4.2, G, [-4.0, 22.8], [-6.3, 22.6])] }] } },
        { p: [-9, 26] }, { p: [-8.0, 21] }, { p: [-7.4, 15] }, { p: [-9, 8] }, { p: [0, 0], look: [0, -14] }
      ] },
      { name: 'The Gantries', sub: 'High, Narrow And In The Wind', nodes: [
        { p: [0, 43.2, 0], look: [9, 30, 4] }, { p: [9, 41.6, 0], look: [9, 30, 4] }, { p: [9, 34, Y], sp: 3.4, look: [9, 20, Y + 1.2] },
        { p: [9, 32.4, Y], stop: { name: 'The Gantries', radio: 'Dispatch: Do not look down.', beats: [
          { look: [9, 20, Y + 1.2], acts: [pop(0.3, T, [6.6, 20.0], { y: Y }), rope(0.9, G, [9.6, 22.6], 4.5, { y: Y }), pop(1.6, T, [11.6, 18.2], { y: Y })] },
          { look: [9, 20, Y + 1.2], go: 3.2, acts: [climb(0.2, T, [14.4, 22.4], [12.2, 22.4], { y: Y }), rope(0.9, G, [8.0, 21.8], 4.5, { y: Y }), pop(1.6, U, [9.0, 13.4], { y: Y, bomb: true })] },
          { look: [9, 19, Y + 1.2], go: 3.2, surge: true, acts: [pop(0.2, T, [6.6, 20.0], { y: Y }), rope(0.5, G, [9.8, 22.4], 4.5, { y: Y }), climb(1.1, T, [3.6, 22.8], [5.8, 22.8], { y: Y }), pop(3.2, U, [11.6, 18.2], { y: Y }), rope(3.7, G, [8.2, 21.4], 4.5, { y: Y }), climb(4.3, T, [14.4, 22.4], [12.4, 22.4], { y: Y })] }] } },
        { p: [9, 24, Y] }, { p: [9.0, 18.4, Y] }, { p: [7.2, 15.6, Y] }, { p: [7.2, 8.5, Y], sp: 3, look: [3, -12, 3] }, { p: [7.2, 0.8, 0], look: [0, -14] }, { p: [0, -2], look: [0, -14] }
      ] }
    ] },
    { p: [0, -4] },
    { p: [0, -10.3], stop: { name: 'Control Room', radio: 'Dispatch: That alarm is for you.', beats: [
      { look: [0, -21], acts: [pop(0.3, U, [-4.8, -19.6]), pop(0.8, U, [4.8, -19.6]), door(1.4, G, 'ct_l', [-1.6, -17.6], { via: [[-2.4, -20.6]] })] },
      { look: [0, -21], go: 1, acts: [door(0.2, G, 'ct_r', [1.8, -17.4], { via: [[2.4, -20.4]] }), pop(0.8, U, [0, -25.0]), door(1.6, T, 'ct_l', [-2.4, -21.6])] },
      { look: [0, -21], go: 2, surge: true, acts: [pop(0.2, U, [-4.8, -19.6]), pop(0.5, U, [4.8, -19.6]), door(1.0, G, 'ct_r', [1.6, -17.8], { via: [[2.4, -20.4]] }), door(3.4, G, 'ct_l', [-1.6, -17.2], { via: [[-2.4, -20.6]] }), pop(3.9, U, [0, -25.0]), door(4.4, T, 'ct_r', [2.8, -22.6])] },
      { look: [0, -21], go: 2.2, mid: { name: 'The Engineer', sub: 'Black Meridian Works' }, acts: [door(0.4, 'heavy', 'ct_r', [0.6, -18.4], { via: [[2.2, -20.4]], marks: [[0.6, -18.4], [-1.8, -18.8], [2.0, -19.0]] }), pop(5, T, [-4.8, -19.6]), pop(9, U, [4.8, -19.6])], rage: [pop(0.6, U, [0, -25.0], { bomb: true }), door(1.4, G, 'ct_l', [-4.0, -22.8])] }] } },
    { p: [0, -20] }, { p: [2.6, -24] }, { p: [0, -30] }, { p: [0, -36] },
    { p: [0, -41], stop: { name: 'Flare Deck', beats: [
      { look: [0, -54], acts: [pop(0.3, T, [-5.6, -52.4]), pop(0.7, T, [5.4, -54.0]), door(1.2, G, 'fl_l', [-1.8, -53.0]), rope(1.9, G, [1.6, -52.0], 5.5)] },
      { look: [0, -54], go: 2, acts: [rope(0.2, G, [-2.6, -53.4], 5.5), door(0.7, U, 'fl_r', [2.2, -53.6]), pop(1.3, T, [-5.6, -52.4], { bomb: true }), pop(1.9, U, [0, -58.7])] },
      { look: [0, -55], go: 3, surge: true, acts: [pop(0.2, T, [-5.6, -52.4]), pop(0.4, T, [5.4, -54.0]), rope(0.8, G, [-2.6, -51.6], 5.5), rope(3.4, G, [1.6, -53.8], 5.5), door(3.8, U, 'fl_l', [-3.0, -55.0]), pop(4.4, U, [0, -58.7])] }] } },
    { p: [0, -54] }, { p: [2.2, -58] }, { p: [0, -66] }, { p: [0, -78], look: [0, -92, 2] },
    /* the Chairman's three parts are rules of their own (chairman.js, to come); his guards come as its event 'guards' */
    { p: [0, -84], stop: { name: "The Chairman's Office", radio: 'Dispatch: Whatever is in that case, do not let him open it.', beats: [
      { look: [0, -98, 1.6], boss: true, acts: [a(-0.5, 'chairman')], rage: [pop(0.6, U, [-6.4, -95.0], { bomb: true }), pop(1.4, G, [6.4, -95.0])] }] } }
  ] };
