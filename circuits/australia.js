// Formula for Victory: AUSTRALIA (the Albert Park Circuit, Melbourne). 5.278 km, raced clockwise: park roads right
// round a big lake, flat, fast and flowing. Today's layout, with 14 corners.
// The centre line comes from OpenStreetMap (see australia.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: nearly every corner here is really named after a racing driver, and this game names no real driver. So the
// corners go by their numbers, as they also do in real life, and only the names that belong to the park itself are
// used: Aughtie Drive and Lakeside Drive (the park's two roads) and Marina (the corner by the boat sheds).
// No real company is named anywhere: every board is one of the game's made-up brands.
import { GEO } from './australia.geo.js';
import { australiaScenery } from './australia-scenery.js';

export const AUSTRALIA = {
    id: 'australia', name: 'Australia', title: 'Albert Park Circuit', country: 'Australia', flag: '🇦🇺',
    about: 'Park roads right round a big lake, in the middle of a city by the sea. It is flat, fast and flowing: a quick chicane after the start, up Aughtie Drive under the palms and gum trees, then flat out down Lakeside Drive with the water beside you and sailing boats out on the lake.',
    theme: 'park', laps: 3, geo: GEO,
    // the road: 13 m wide, wider along the start straight
    width: 13,
    widths: [[4960, 330, 15]],
    // the park is as good as flat
    elevation: null,
    heliHeight: 30,
    // between the road and the wall: a grass verge 7 m wide with a concrete wall (these are park roads, closed off for
    // the race), unless a zone below says otherwise
    runoff: { w: 7, surface: 'grass', barrier: 'concrete' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the right, the grandstands behind a fence on the left
        { from: 4950, to: 320, side: 'R', w: 3, fence: true },
        { from: 4960, to: 300, side: 'L', w: 5, fence: true },
        // Turns 1 and 2: a quick right and left. Gravel outside the first, asphalt outside the second
        { from: 300, to: 470, side: 'L', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 352, to: 398, side: 'R', w: 5 },
        { from: 420, to: 585, side: 'R', w: 14, surface: 'asphalt', blend: 30 },
        // Turn 3: the hardest braking on the lap, a tight right at the end of Aughtie Drive. Then Turn 4, left
        { from: 990, to: 1160, side: 'L', w: 30, surface: 'gravel', tyres: true, fence: true, blend: 50 },
        { from: 1088, to: 1140, side: 'R', w: 5 },
        { from: 1200, to: 1310, side: 'R', w: 14, surface: 'gravel', tyres: true, blend: 28 },
        { from: 1430, to: 1530, side: 'L', w: 14, surface: 'asphalt', blend: 28 },                       // Turn 5, a fast right
        // Marina (Turn 6, a tight right) and Turn 7, left, on to Lakeside Drive
        { from: 1790, to: 1935, side: 'L', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 1930, to: 2050, side: 'R', w: 12, surface: 'asphalt', blend: 20 },
        { from: 2068, to: 2320, side: 'L', w: 12 },                                                    // Turn 8: a long, long right
        // Lakeside Drive: flat out, curving all the way, with the lake just over the wall on the right
        { from: 2330, to: 3220, side: 'R', w: 5, fence: true },
        { from: 2330, to: 3290, side: 'L', w: 6, fence: true },
        // Turns 9 and 10: a very fast left and right
        { from: 3230, to: 3385, side: 'R', w: 22, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 3415, to: 3505, side: 'L', w: 16, surface: 'asphalt', tyres: true, blend: 26 },
        // Turn 11, a tight right, and Turn 12, a faster one
        { from: 4060, to: 4200, side: 'L', w: 30, surface: 'gravel', tyres: true, fence: true, blend: 50 },
        { from: 4158, to: 4186, side: 'R', w: 5 },
        { from: 4370, to: 4510, side: 'L', w: 18, surface: 'asphalt', tyres: true, blend: 36 },
        // Turn 13 (a tight left) and Turn 14 (right), back on to the start straight
        { from: 4575, to: 4725, side: 'R', w: 22, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 4660, to: 4708, side: 'L', w: 5 },
        { from: 4770, to: 4915, side: 'L', w: 16, surface: 'asphalt', tyres: true, blend: 30 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[330, 'Turn 1'], [660, 'Aughtie Drive'], [1060, 'Turn 3'], [1870, 'Marina'], [2440, 'Lakeside Drive'], [3290, 'Turn 9'], [4130, 'Turn 11'], [4640, 'Turn 13']],
    scenery: australiaScenery,
    // The far distance (see backdrop.js): a flat city by the sea under a big bright sky. The tall towers of the middle of
    // town stand to the north, a lower city runs all the way round, and the park's trees close the view nearer by.
    backdrop: {
        id: 'australia', sky: 'airfield', haze: 0xcfdde6,
        looks: { sunny: { tint: [1.26, 1.38, 1.62], skySat: 1.5, hazeTop: 6, sunEl: 46, sun: 3.0, sunColor: 0xfff4e0, hemi: 0.85, hemiSky: 0xcfe0f0, hemiGround: 0x5a6644, fog: [300, 1550], grade: [1.01, 1.0, 0.99], sat: 1.1 } },
        horizon: { top: 9, bottom: -2, hazeTop: 1.6, hazeStrength: 0.7, layers: [
            { kind: 'skyline', height: 1.7, count: 320, seed: 5, colour: 0xa7b1bb, haze: 0.5 },                                       // the city, low and wide, all the way round
            { kind: 'skyline', from: 328, to: 38, height: 6.2, count: 90, seed: 9, colour: 0x8fa2b6, haze: 0.36, wide: 1.5, fade: 16 },    // the tall towers of the middle of town, to the north
            { kind: 'trees', height: 0.9, freq: 15, seed: 8, colour: 0x4a6b44, haze: 0.2, floor: 0.4, crown: 0.14 }                    // the park's trees
        ] }
    }
};
