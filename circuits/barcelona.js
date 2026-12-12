// Formula for Victory: BARCELONA (the circuit at Montmeló, among dry hills a little way north of the city). 4.657 km,
// raced clockwise: a modern circuit with a bit of everything. A very long main straight, gently downhill to the
// right-left of Turns 1 and 2; the long, fast right of Turn 3; up the hill to the wide right of Turn 4 and down to the
// left-hand hairpin at Turn 5; down through the middle of the lap and up The Climb to the fast right of Turn 9, over
// a crest; the back straight down to the slow left of Turn 10; and a twisty last part that ends with two fast
// right-handers on to the straight. Fourteen corners.
// The centre line comes from OpenStreetMap (see barcelona.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the straights. The circuit goes by the name of
// its town. No real company is named anywhere: every board is one of the game's made-up brands.
import { GEO } from './barcelona.geo.js';
import { barcelonaScenery } from './barcelona-scenery.js';

export const BARCELONA = {
    id: 'barcelona', name: 'Barcelona', title: 'Montmeló Circuit', country: 'Spain', flag: '🇪🇸',
    about: 'A lap with a bit of everything, on dry sunny hillsides not far from the sea. It starts with a very long straight, gently downhill, so there is plenty of time to slip past before the right-left of Turns 1 and 2. Then comes Turn 3, a fast right that seems to go on for ever, a climb to the top of the hill, and a hairpin on the way back down. The Climb takes you up to Turn 9, a fast right over a crest where you cannot see the way out. After the back straight the lap turns slow and twisty, and it ends with two quick right-handers back on to the straight. Umbrella pines, olive trees and rows of vines grow all round, and there are grandstands on every hillside.',
    theme: 'forest', laps: 3, geo: GEO,
    roadFar: 1000,              // (the lap folds back on itself, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 12 m wide, wider along the main straight
    width: 12,
    widths: [[4330, 690, 14]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand from the lie of the place (about 28 m from the lowest point, between Turns 7 and 8, to the crest at Turn 9).
    // They are close, not surveyed. The main straight runs gently downhill to Turn 1. The road climbs through Turns 2
    // and 3 to the top of the first hill at Turn 4, drops through the Turn 5 hairpin to the lowest part of the lap at
    // Turn 7, climbs steeply to the crest at Turn 9, runs downhill along the back straight to Turn 10, climbs again
    // through Turn 12, and comes down through the last two corners to the straight.
    elevation: [[0, 20], [300, 17], [600, 13.5], [700, 12.5], [780, 12.8], [860, 14.5], [960, 16.5], [1100, 20], [1260, 24], [1400, 27], [1550, 30.5], [1680, 33], [1800, 31.5],
                [1900, 27.5], [1990, 23.5], [2080, 20], [2200, 16.5], [2320, 13.5], [2420, 11], [2480, 10.5], [2550, 13], [2640, 20], [2730, 28], [2800, 34], [2850, 37.5],
                [2900, 38.5], [2960, 37.5], [3100, 33.5], [3250, 29], [3350, 26.5], [3450, 24.5], [3540, 25], [3620, 28], [3700, 32], [3780, 34], [3880, 33], [3960, 30.5],
                [4100, 27.5], [4250, 25], [4400, 23], [4550, 21.2]],
    heliHeight: 34,
    // between the road and the wall: grass 9 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the main straight: the pit wall on the right, the long main grandstand behind a fence on the left
        { from: 4390, to: 200, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 4370, to: 420, side: 'L', w: 5, fence: true },
        // Turn 1: the hard stop at the end of the straight, with a very wide trap of gravel round the outside
        { from: 620, to: 810, side: 'L', w: 32, surface: 'gravel', tyres: true, blend: 55 },
        { from: 705, to: 765, side: 'R', w: 5 },
        // Turn 2: the left that follows at once
        { from: 775, to: 905, side: 'R', w: 15, surface: 'gravel', blend: 30 },
        { from: 800, to: 850, side: 'L', w: 5 },
        // Turn 3: the long, fast right, uphill all the way round
        { from: 925, to: 1300, side: 'L', w: 26, surface: 'gravel', blend: 50 },
        { from: 1040, to: 1220, side: 'R', w: 6 },
        // Turn 4: the wide right at the top of the hill
        { from: 1530, to: 1810, side: 'L', w: 28, surface: 'gravel', blend: 50 },
        { from: 1630, to: 1760, side: 'R', w: 5 },
        // Turn 5: the downhill left-hand hairpin
        { from: 1940, to: 2100, side: 'R', w: 16, surface: 'gravel', tyres: true, blend: 35 },
        { from: 2010, to: 2065, side: 'L', w: 5 },
        // Turn 6: only a kink to the left
        { from: 2200, to: 2330, side: 'R', w: 13, blend: 30 },
        // Turns 7 and 8: left, then right, at the foot of The Climb
        { from: 2385, to: 2500, side: 'R', w: 18, surface: 'gravel', blend: 28 },
        { from: 2490, to: 2600, side: 'L', w: 17, surface: 'gravel', blend: 28 },
        // Turn 9: the fast right over the crest
        { from: 2710, to: 2905, side: 'L', w: 26, surface: 'gravel', blend: 45 },
        { from: 2790, to: 2860, side: 'R', w: 6 },
        // Turns 10 and 11: the slow left at the end of the back straight, and the left kink out of it
        { from: 3300, to: 3580, side: 'R', w: 28, surface: 'gravel', tyres: true, blend: 50 },
        { from: 3420, to: 3540, side: 'L', w: 5 },
        // Turn 12: the long uphill right
        { from: 3585, to: 3800, side: 'L', w: 22, surface: 'gravel', blend: 36 },
        { from: 3660, to: 3760, side: 'R', w: 5 },
        // Turn 13: the first of the two fast rights
        { from: 3885, to: 4040, side: 'L', w: 22, surface: 'gravel', blend: 36 },
        // Turn 14: the last corner, flat out on to the straight, with asphalt outside it
        { from: 4160, to: 4345, side: 'L', w: 22, surface: 'asphalt', fence: true, blend: 40 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[640, 'Turns 1 and 2'], [925, 'Turn 3'], [1540, 'Turn 4'], [1950, 'Turn 5'], [2190, 'Turn 6'], [2380, 'Turns 7 and 8'], [2560, 'The Climb'], [2715, 'Turn 9'],
              [2920, 'Back Straight'], [3320, 'Turn 10'], [3480, 'Turn 11'], [3625, 'Turn 12'], [3890, 'Turn 13'], [4160, 'Turn 14'], [4350, 'Main Straight']],
    scenery: barcelonaScenery,
    // The far distance (see backdrop.js): dry hills to the north and west under a hot, clear spring sky, a line of
    // higher blue hills behind them, and to the south the land falling away to a pale strip of sea, nearly lost in
    // the haze.
    backdrop: {
        id: 'barcelona', sky: 'riviera', haze: 0xe4dcc8,
        looks: { sunny: { tint: [1.3, 1.34, 1.48], hazeTop: 9, sunEl: 54, sun: 3.4, sunColor: 0xfff0d0, hemi: 0.92, hemiSky: 0xd4e2ee, hemiGround: 0x8a7350, fog: [320, 1750], grade: [1.04, 1.01, 0.94], sat: 1.1 } },
        horizon: { top: 9, bottom: -3, hazeTop: 2.4, hazeStrength: 0.78, layers: [
            { kind: 'ridge', from: 232, to: 108, height: 4.2, freq: 3, seed: 53, colour: 0x6f88a6, haze: 0.5, floor: 0.4, facets: 0.15, fade: 20 },                        // far blue hills to the north and west
            { kind: 'ridge', from: 112, to: 232, height: 0.62, freq: 1, seed: 7, colour: 0x2f7fd0, haze: 0.0, floor: 1, facets: 0, fade: 9 },                              // the sea, a pale strip far off to the south
            { kind: 'ridge', from: 222, to: 122, height: 2.5, freq: 5, seed: 23, colour: 0x8f8a5c, haze: 0.3, floor: 0.45, facets: 0.2, scrub: 0.5, fade: 22 },           // nearer hills: dry grass, scrub and pines
            { kind: 'town', from: 150, to: 196, base: 0, height: 0.5, freq: 4, seed: 31, colour: 0xb7ab8c, haze: 0.5, floor: 0.7, count: 90, cover: 0.8, colours: [0xe9dfc8, 0xd9c7a4, 0xf0e8d8, 0xc98f6a], fade: 8 },   // a far-off town on the plain before the sea
            { kind: 'fields', from: 236, to: 104, height: 1.3, freq: 4, seed: 37, rows: 3, haze: 0.3, floor: 0.55, crown: 0.1, colours: [0xc9a868, 0xb8a060, 0x8f9a55, 0xb6744a, 0xd6bb7c, 0x7f8f50, 0xa9683f], hedge: 0x55683a, fade: 18 },   // dry fields, vines and red earth
            { kind: 'trees', from: 250, to: 90, height: 0.8, freq: 12, seed: 9, colour: 0x4f6a3e, haze: 0.16, floor: 0.5, crown: 0.15, fade: 14 }                           // the nearest pines
        ] }
    }
};
