// Formula for Victory: CHINA (the circuit built on flat, drained marshland north-west of Shanghai). 5.451 km, raced
// clockwise: a big modern circuit with a shape like no other. The main straight leads to Turns 1 and 2, one long
// right-hander that winds in tighter and tighter like a snail's shell and climbs a few metres as it goes, before the
// road flicks left through Turns 3 and 4 and runs down again. A straight to the hairpin at Turn 6, the fast esses of
// Turns 7 and 8, the slow lefts of Turns 9 and 10, and then Turns 11 to 13: a slow left and a long, long right that
// opens out on to the back straight. That is more than a kilometre, flat out, to the hairpin at Turn 14, and one
// last left at Turn 16 brings you back to the line. Sixteen corners.
// The centre line comes from OpenStreetMap (see china.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the straights and one nickname for the long
// first corner. The circuit goes by the name of its city. No real company is named anywhere: every board is one of
// the game's made-up brands.
import { GEO } from './china.geo.js';
import { chinaScenery } from './china-scenery.js';

export const CHINA = {
    id: 'china', name: 'China', title: 'Shanghai Circuit', country: 'China', flag: '🇨🇳',
    about: 'A huge modern circuit on flat green land that used to be marsh, on a mild, hazy spring day. The lap starts under a giant grandstand, between two great wing-shaped bridges that reach right over the road. Then comes The Snail: Turns 1 and 2 are one long right-hander that winds in tighter and tighter, so you have to keep slowing down all the way round before the road flicks left and lets you go. There is a hairpin, a pair of fast sweeping bends, and a long corner that opens out on to the back straight, which is more than a kilometre long. Keep your foot down, then brake as late as you dare for the hairpin at Turn 14: it is the best place to pass. Look for the little houses on stilts over the lake behind the pits, the long straight canals, and the tall towers of the city far away in the haze.',
    theme: 'forest', laps: 3, geo: GEO,
    roadFar: 1000,              // (the lap folds back on itself, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 13 m wide, wider along the main straight and the back straight
    width: 13,
    widths: [[5130, 380, 15], [3560, 4660, 15]],
    // The height of the road in metres: [metres round the lap, height]. The land was marsh and is nearly dead flat; the
    // circuit was built up a few metres in places so that the crowd can see. The map carries no heights, so these are
    // set by hand: the road climbs about five metres round the long first corner and comes down again through Turns
    // 3 and 4, and there are two low rises, at Turns 7 and 8 and round Turns 11 to 13. They are close, not surveyed.
    elevation: [[0, 0], [380, 0], [470, 0.9], [560, 2.6], [650, 4.2], [730, 5], [800, 4.7], [880, 3.2], [960, 1.6], [1050, 0.5], [1150, 0], [1700, 0], [1850, 0.8], [1980, 1.8],
                [2200, 1.8], [2350, 0.9], [2480, 0.2], [2600, 0], [2950, 0], [3080, 0.9], [3200, 2], [3400, 2.2], [3520, 1.2], [3650, 0.3], [3760, 0], [5300, 0]],
    heliHeight: 21,             // (lower than at other circuits: the helicopter's camera passes under the two wing bridges, never through them)
    // between the road and the wall: grass 8 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 8, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the main straight: the pit wall on the right, the giant main grandstand behind a fence on the left
        { from: 5160, to: 210, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 5150, to: 260, side: 'L', w: 5, fence: true },
        // Turns 1 and 2, The Snail: a long right that keeps tightening. A very wide apron of asphalt round the outside
        // of the way in, and gravel beyond it where the corner is tightest
        { from: 370, to: 590, side: 'L', w: 26, surface: 'asphalt', tyres: true, blend: 55 },
        { from: 600, to: 775, side: 'L', w: 20, surface: 'gravel', tyres: true, blend: 26 },
        { from: 430, to: 760, side: 'R', w: 5, blend: 40 },
        // Turns 3 and 4: the flick left out of the spiral, and the longer left that follows, back down the slope
        { from: 780, to: 900, side: 'R', w: 13, surface: 'gravel', blend: 18 },
        { from: 905, to: 1040, side: 'R', w: 16, surface: 'asphalt', blend: 30 },
        { from: 760, to: 1010, side: 'L', w: 5, blend: 24 },
        // Turn 6: the hairpin at the far western end, with gravel right round the outside
        { from: 1420, to: 1600, side: 'L', w: 26, surface: 'gravel', tyres: true, blend: 50 },
        { from: 1485, to: 1560, side: 'R', w: 5 },
        // Turns 7 and 8: the fast esses, a long left and then a long right
        { from: 1840, to: 2120, side: 'R', w: 22, surface: 'asphalt', blend: 45 },
        { from: 2140, to: 2400, side: 'L', w: 22, surface: 'gravel', blend: 40 },
        // Turns 9 and 10: two slow lefts, one after the other
        { from: 2410, to: 2520, side: 'R', w: 18, surface: 'gravel', tyres: true, blend: 28 },
        { from: 2535, to: 2660, side: 'R', w: 18, surface: 'asphalt', blend: 30 },
        { from: 2440, to: 2620, side: 'L', w: 5 },
        // Turn 11: the slow left at the end of the short straight
        { from: 2960, to: 3100, side: 'R', w: 22, surface: 'gravel', tyres: true, blend: 40 },
        { from: 3035, to: 3085, side: 'L', w: 5 },
        // Turns 12 and 13: the long right that opens out on to the back straight
        { from: 3110, to: 3560, side: 'L', w: 24, surface: 'asphalt', blend: 45 },
        { from: 3150, to: 3470, side: 'R', w: 6 },
        // Turn 14: the hairpin at the end of the back straight, the hardest stop on the lap. A very wide apron of
        // asphalt straight ahead and round the outside; the kink of Turn 15 follows at once
        { from: 4600, to: 4850, side: 'L', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 60 },
        { from: 4640, to: 4800, side: 'R', w: 5, blend: 40 },
        // Turn 16: the last corner, a left on to the main straight, with asphalt outside it where the pit lane leaves
        { from: 5040, to: 5150, side: 'R', w: 16, surface: 'asphalt', blend: 36 },
        { from: 5075, to: 5125, side: 'L', w: 5 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[390, 'Turns 1 and 2: The Snail'], [770, 'Turns 3 and 4'], [1230, 'Turn 5'], [1440, 'Turn 6'], [1830, 'Turn 7'], [2150, 'Turn 8'], [2420, 'Turns 9 and 10'],
              [3010, 'Turn 11'], [3150, 'Turns 12 and 13'], [3600, 'Back Straight'], [4620, 'Turn 14'], [4790, 'Turn 15'], [5050, 'Turn 16'], [5200, 'Main Straight']],
    scenery: chinaScenery,
    // The far distance (see backdrop.js): dead flat country under a pale, hazy spring sky. Tall apartment towers stand
    // in clumps all the way round, tallest to the east and south-east, with low suburbs between them, flat fields
    // in front, and lines of trees along the canals.
    backdrop: {
        id: 'china', sky: 'riviera', haze: 0xdfe3e2,
        looks: { sunny: { tint: [1.2, 1.24, 1.3], hazeTop: 13, sunEl: 50, sun: 2.9, sunColor: 0xfff2dc, hemi: 0.98, hemiSky: 0xdde6ee, hemiGround: 0x6e7064, fog: [260, 1500], grade: [1.01, 1.0, 0.98], sat: 1.02, skySat: 0.8 } },
        horizon: { top: 9, bottom: -2, hazeTop: 3.2, hazeStrength: 0.86, layers: [
            { kind: 'skyline', height: 2.3, count: 320, seed: 11, colour: 0xb4bcc4, haze: 0.62 },                                                   // the city's towers, far off, all the way round
            { kind: 'skyline', from: 40, to: 170, height: 4.4, count: 150, seed: 5, colour: 0xa3aebb, haze: 0.5, wide: 0.9, fade: 22 },               // the tall ones to the east and south-east
            { kind: 'skyline', from: 250, to: 330, height: 3.4, count: 70, seed: 23, colour: 0xa9b3bd, haze: 0.54, wide: 0.9, fade: 18 },             // and a new town to the west
            { kind: 'fields', height: 0.5, freq: 3, seed: 37, rows: 2, haze: 0.42, floor: 0.7, crown: 0.09, colours: [0x9fb86a, 0xd9cf5a, 0x86a860, 0xb9bf6a, 0x7f9a58, 0xe0d560], hedge: 0x5a7448 },   // flat fields, some of them yellow with flowers
            { kind: 'trees', height: 0.6, freq: 14, seed: 4, colour: 0x5d7c50, haze: 0.3, floor: 0.45, crown: 0.12 }                                 // the lines of trees along the canals
        ] }
    }
};
