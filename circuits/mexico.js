// Formula for Victory: MEXICO CITY (the circuit in a big, leafy park on the eastern side of the city, more than two
// kilometres above the sea). 4.304 km, raced clockwise: a flat, fast lap with one very long straight. The main
// straight runs for well over a kilometre to the tight right, left, right of Turns 1 to 3; then a straight beside a
// long rowing lake to the slow left and right of Turns 4 and 5 and the hairpin of Turn 6; back up the middle of the
// park to Turn 7 and The Esses, Turns 8 to 11, fast sweeps one way and then the other; a short straight to the right
// of Turn 12, which leads into The Stadium: the road winds right through the middle of a huge round bowl of
// grandstands, round the slow Turns 13 to 16, and comes out on to the last part of a big, wide right-hander, Turn 17,
// which swings on to the main straight. Seventeen corners. (The old, banked last corner is far longer than today's
// lap uses: the lap joins it only for its last part, and in this game it lies flat, like every other road.)
// The centre line comes from OpenStreetMap (see mexico.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the straights and two parts of the lap. The
// circuit goes by the name of its city. No real company or person is named anywhere: every board is one of the game's
// made-up brands.
import { GEO } from './mexico.geo.js';
import { mexicoScenery } from './mexico-scenery.js';

export const MEXICO = {
    id: 'mexico', name: 'Mexico City', title: 'Mexico City Circuit', country: 'Mexico', flag: '🇲🇽',
    about: 'The highest track in the game: it is in a big, leafy park in a giant city more than two kilometres above the sea, where the sky is a deep, clear blue and the sun is very bright. The lap starts with a straight so long that it takes ages to reach the end, with two snowy volcanoes far away in front of you. Then brake hard for Turns 1, 2 and 3: right, left, right. A long rowing lake lies beside the next straight, with lines of buoys and racing boats on it. After the fast, snaking Esses comes the best bit of all: the road drives right inside a huge round stadium, with thousands of people in bright colours cheering from the stands all round you. Look for the tall gum trees, the trees covered in purple blossom, the football pitches, and the endless city of little flat-roofed houses beyond the park.',
    theme: 'park', laps: 3, geo: GEO,
    roadFar: 1000,              // (the lap folds back on itself, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 13 m wide, wider along the main straight and into Turn 1
    width: 13,
    widths: [[4110, 1040, 15]],
    // The height of the road in metres: [metres round the lap, height]. The park is the dry bed of an old lake and is
    // very nearly flat. The map carries no heights, so these are set by hand: the road rises a metre or so through
    // Turns 1 to 3 and comes down again along the lake, and there is one low rise through The Esses. They are
    // close, not surveyed. From before The Stadium to the end of the main straight it is level.
    elevation: [[0, 0], [1000, 0], [1090, 0.6], [1220, 1.3], [1360, 0.8], [1520, 0.1], [1640, 0], [2420, 0], [2540, 0.8], [2680, 1.7], [2800, 1.5], [2930, 0.9], [3040, 0.2], [3140, 0], [4300, 0]],
    heliHeight: 34,             // (higher than at most circuits: the helicopter's camera stays above the top of The Stadium's stands)
    // between the road and the wall: grass 8 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 8, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    podiumAt: 3628,             // (the winners stand on their steps on the road inside The Stadium, not on the main straight)
    zones: [
        // the main straight: the pit wall on the right, as far as the pit lane runs; the long grandstands behind a fence on the left
        { from: 4030, to: 450, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 4130, to: 960, side: 'L', w: 5, fence: true },
        { from: 500, to: 700, side: 'R', w: 5, fence: true },
        // Turn 1: the tight right at the end of the long straight, the hardest stop on the lap. A very wide apron of
        // asphalt straight ahead and round the outside
        { from: 1000, to: 1135, side: 'L', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 55 },
        { from: 1045, to: 1110, side: 'R', w: 5, blend: 30 },
        // Turn 2: the left that follows at once, with asphalt outside it
        { from: 1125, to: 1200, side: 'R', w: 18, surface: 'asphalt', blend: 26 },
        // Turn 3: the right that opens out on to the straight beside the lake, with gravel outside it
        { from: 1185, to: 1320, side: 'L', w: 18, surface: 'gravel', tyres: true, blend: 30 },
        // Turn 4: the slow left at the end of the lake straight
        { from: 1840, to: 1962, side: 'R', w: 24, surface: 'asphalt', tyres: true, fence: true, blend: 45 },
        { from: 1890, to: 1940, side: 'L', w: 5 },
        // Turn 5: the right that follows it
        { from: 1950, to: 2060, side: 'L', w: 18, surface: 'gravel', tyres: true, blend: 26 },
        // Turn 6: the hairpin at the southern end of the lap, with gravel right round the outside
        { from: 2060, to: 2215, side: 'L', w: 22, surface: 'gravel', tyres: true, blend: 34 },
        { from: 2100, to: 2180, side: 'R', w: 5 },
        // Turn 7: the left at the end of the short straight
        { from: 2405, to: 2535, side: 'R', w: 20, surface: 'asphalt', tyres: true, blend: 36 },
        { from: 2450, to: 2500, side: 'L', w: 5 },
        // The Esses, Turns 8 to 11: right, left, right, left. Gravel outside the rights, asphalt outside the lefts
        { from: 2540, to: 2625, side: 'L', w: 15, surface: 'gravel', blend: 24 },
        { from: 2632, to: 2735, side: 'R', w: 15, surface: 'asphalt', blend: 24 },
        { from: 2815, to: 2905, side: 'L', w: 15, surface: 'gravel', blend: 24 },
        { from: 2912, to: 3005, side: 'R', w: 15, surface: 'asphalt', blend: 24 },
        // Turn 12: the right into The Stadium, with a wide apron of asphalt outside it
        { from: 3420, to: 3565, side: 'L', w: 24, surface: 'asphalt', tyres: true, fence: true, blend: 50 },
        { from: 3490, to: 3540, side: 'R', w: 5 },
        // The Stadium. Turn 13: the hairpin left, right under the stands; Turn 14: the right that follows
        { from: 3640, to: 3745, side: 'R', w: 8, surface: 'asphalt', tyres: true, blend: 24 },
        { from: 3670, to: 3725, side: 'L', w: 5 },
        { from: 3730, to: 3800, side: 'L', w: 11, surface: 'asphalt', blend: 18 },
        // Turn 15, the gentle left on the way out of The Stadium, and Turn 16, the tight right on to the last corner
        { from: 3790, to: 3845, side: 'R', w: 10, surface: 'asphalt', blend: 16 },
        { from: 3840, to: 3925, side: 'L', w: 18, surface: 'asphalt', tyres: true, blend: 26 },
        { from: 3865, to: 3905, side: 'R', w: 5 },
        // Turn 17: the long right on to the main straight. A wide band of asphalt and a concrete wall round the outside
        { from: 3930, to: 4125, side: 'L', w: 14, surface: 'asphalt', barrier: 'concrete', fence: true, blend: 30 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[1010, 'Turn 1'], [1150, 'Turns 2 and 3'], [1420, 'Lake Straight'], [1860, 'Turns 4 and 5'], [2070, 'Turn 6'], [2415, 'Turn 7'], [2555, 'The Esses: Turns 8 to 11'],
              [3120, 'Back Straight'], [3450, 'Turn 12'], [3590, 'The Stadium'], [3730, 'Turns 13 to 15'], [3870, 'Turns 16 and 17'], [4130, 'Main Straight']],
    scenery: mexicoScenery,
    // The far distance (see backdrop.js): the bed of a high valley, ringed by mountains, under a very clear, deep
    // blue sky with only a thin, pale haze low down. The low city runs away in every direction; a few taller blocks
    // stand up out of it; and to the east and south-east, beyond the end of the main straight, are two great
    // volcanoes with snow on their tops: one long and jagged, one a tall cone.
    backdrop: {
        id: 'mexico', sky: 'riviera', haze: 0xdfe4ea,
        looks: { sunny: { tint: [0.62, 0.82, 1.34], sunTint: [0.5, 0.7, 1.25], skySat: 1.5, hazeTop: 5, sunEl: 58, sun: 3.7, sunColor: 0xfff4e0, hemi: 0.96, hemiSky: 0xcfe2f8, hemiGround: 0x7a7458, fog: [520, 2900], grade: [1.03, 1.01, 0.97], sat: 1.12 } },
        horizon: { top: 9, bottom: -2, hazeTop: 1.5, hazeStrength: 0.55, layers: [
            { kind: 'ridge', from: 66, to: 106, height: 6.0, freq: 16, seed: 31, colour: 0x4b6498, haze: 0.08, sink: 0.14, sharp: 1.2, floor: 0.62, fade: 13, facets: 0.6, snow: 0.3 },    // the long volcano, snow along its jagged top
            { kind: 'ridge', from: 104, to: 131, height: 8.2, freq: 3, seed: 5, colour: 0x486196, haze: 0.07, sink: 0.14, sharp: 1, floor: 0.93, fade: 13.5, facets: 0.7, snow: 0.36 },      // the tall cone, white at the top
            { kind: 'ridge', height: 3.0, freq: 3, seed: 14, colour: 0x7488a6, haze: 0.26, sink: 0.2, floor: 0.4, facets: 0.3 },                                                    // the mountains that ring the valley, blue with distance
            { kind: 'ridge', height: 1.7, freq: 6, seed: 22, colour: 0x8c8468, haze: 0.2, sink: 0.2, floor: 0.45, facets: 0.2, scrub: 0.4, scrubColour: 0x4f5c3a },                 // lower, dry brown hills
            { kind: 'town', height: 1.15, freq: 2, seed: 9, colour: 0xb8a48e, haze: 0.14, sink: 0.15, floor: 0.82, facets: 0, count: 1500, cover: 0.96, size: 0.5, colours: [0xe0b070, 0xd07848, 0xecd09a, 0xe0a030, 0xcc605c, 0xf0e4cc, 0xb8502c, 0x70aab8] },   // the city: low, flat-roofed houses in warm colours, as far as you can see
            { kind: 'skyline', height: 1.9, count: 110, seed: 17, colour: 0xb9b4ae, haze: 0.28, wide: 0.8 },                                                             // and some taller blocks standing up out of it
            { kind: 'trees', height: 0.62, freq: 12, seed: 6, colour: 0x4f7042, haze: 0.2, floor: 0.45, crown: 0.14 }                                                   // the tops of the park's trees
        ] }
    }
};
