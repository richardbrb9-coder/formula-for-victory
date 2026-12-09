// Formula for Victory: HUNGARY (the circuit near the village of Mogyoród, in the hills east of the capital). 4.381 km,
// raced clockwise: a tight, twisty lap in a natural bowl among dry summer hills. Gently downhill along the start
// straight to the hairpin at Turn 1, on down to the floor of the valley, up the far side, round the winding middle of
// the lap along the hillside, back down across the valley, and up through the long last corner to the line.
// Fourteen corners, short straights, and very few places to pass.
// The centre line comes from OpenStreetMap (see hungary.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, as they do in real life, with a few plain words for the straights. The
// circuit goes by the name of its village. No real company is named anywhere: every board is one of the game's
// made-up brands.
import { GEO } from './hungary.geo.js';
import { hungaryScenery } from './hungary-scenery.js';

export const HUNGARY = {
    id: 'hungary', name: 'Hungary', title: 'Mogyoród Circuit', country: 'Hungary', flag: '🇭🇺',
    about: 'A tight, twisty lap in a sunny bowl among the hills, on a hot summer day. Gently downhill from the start to the hairpin at Turn 1, down to the bottom of the valley and up the other side. Then one bend after another along the hillside, with hardly a straight to catch your breath, before the road drops back across the valley and climbs through the long last corner to the line. It is very hard to pass here, so a good start matters. The crowd sits on the grassy slopes all round, and can see nearly the whole lap.',
    theme: 'forest', laps: 3, geo: GEO,
    // the road: 12 m wide, wider along the start straight
    width: 12,
    widths: [[4080, 420, 14]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand from the lie of the place (about 35 m from the floor of the valley to the top of the far hillside). They are
    // close, not surveyed. The start straight is on the valley's south-western side and runs gently downhill to Turn 1.
    // The road drops through the hairpin to its lowest point before Turn 2, climbs through Turns 2 and 3 and on up the
    // far side to Turn 4, is highest at Turn 5, rises and falls a little along the hillside as far as Turn 11, runs
    // down across the valley to Turns 12 and 13, and climbs through Turn 14 back to the straight.
    elevation: [[0, 28], [200, 26], [440, 22.5], [500, 20.5], [560, 17.5], [640, 14.5], [760, 11], [860, 9.5], [940, 10], [1010, 11.5], [1090, 13.5], [1160, 15.5], [1240, 17.5],
                [1400, 24], [1560, 31], [1680, 36.5], [1760, 39], [1850, 41.5], [1940, 43.5], [2000, 44], [2120, 43], [2250, 41], [2320, 40.5], [2440, 39], [2520, 39.5],
                [2600, 40.5], [2700, 39], [2790, 36.5], [2880, 34], [2970, 32], [3040, 29.5], [3200, 21.5], [3340, 15], [3420, 12.5], [3520, 10], [3620, 10], [3700, 11.5],
                [3800, 16], [3900, 21], [4000, 26], [4080, 29], [4200, 29.5]],
    heliHeight: 34,
    // between the road and the wall: grass 9 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the right, the long main grandstand behind a fence on the left
        { from: 4110, to: 200, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 4130, to: 190, side: 'L', w: 5, fence: true },
        // Turn 1: the downhill hairpin at the end of the straight, the hardest braking on the lap, with a wide trap
        // of gravel all round the outside
        { from: 395, to: 650, side: 'L', w: 30, surface: 'gravel', tyres: true, fence: true, blend: 50 },
        { from: 470, to: 545, side: 'R', w: 5 },
        // Turn 2: a long left at the bottom of the valley
        { from: 900, to: 1105, side: 'R', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 965, to: 1050, side: 'L', w: 5 },
        // Turn 3: a quick right on to the climb
        { from: 1130, to: 1290, side: 'L', w: 16, surface: 'asphalt', tyres: true, blend: 30 },
        // Turn 4: a fast left over the top of the climb, with a strip of asphalt outside it
        { from: 1620, to: 1770, side: 'R', w: 20, surface: 'asphalt', tyres: true, fence: true, blend: 36 },
        // Turn 5: a long right at the highest point of the lap
        { from: 1800, to: 2045, side: 'L', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 1880, to: 1960, side: 'R', w: 5 },
        // Turns 6 and 7: the chicane, right then left
        { from: 2185, to: 2285, side: 'L', w: 18, surface: 'asphalt', tyres: true, blend: 28 },
        { from: 2262, to: 2350, side: 'R', w: 16, surface: 'gravel', tyres: true, blend: 26 },
        // Turns 8 and 9: left, then right, one straight after the other
        { from: 2412, to: 2535, side: 'R', w: 18, surface: 'gravel', tyres: true, fence: true, blend: 28 },
        { from: 2545, to: 2675, side: 'L', w: 20, surface: 'gravel', tyres: true, fence: true, blend: 30 },
        // Turn 10: only a kink to the left
        { from: 2745, to: 2850, side: 'R', w: 14, surface: 'asphalt', blend: 28 },
        // Turn 11: a fast right at the end of the hillside
        { from: 2895, to: 3065, side: 'L', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        // Turn 12: a square right at the bottom of the hill
        { from: 3315, to: 3465, side: 'L', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 3365, to: 3415, side: 'R', w: 5 },
        // Turn 13: the tight left-hand hairpin on the valley floor
        { from: 3565, to: 3765, side: 'R', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 3625, to: 3705, side: 'L', w: 5 },
        // Turn 14: the long, long right, uphill all the way round to the straight
        { from: 3810, to: 4095, side: 'L', w: 28, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 3900, to: 4010, side: 'R', w: 5 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[420, 'Turn 1'], [900, 'Turn 2'], [1130, 'Turn 3'], [1340, 'The Climb'], [1610, 'Turn 4'], [1810, 'Turn 5'], [2190, 'Turns 6 and 7'], [2400, 'Turn 8'],
              [2545, 'Turn 9'], [2740, 'Turn 10'], [2890, 'Turn 11'], [3080, 'Valley Straight'], [3320, 'Turn 12'], [3570, 'Turn 13'], [3810, 'Turn 14'], [4100, 'Start Straight']],
    scenery: hungaryScenery,
    // The far distance (see backdrop.js): low rolling hills all the way round under a hot, hazy summer sky. Farmland in
    // strips of yellow, gold and green on the nearer slopes, woods along the tops, and far off to the west the towers
    // of a big city, nearly lost in the haze.
    backdrop: {
        id: 'hungary', sky: 'riviera', haze: 0xe0ddc6,
        looks: { sunny: { tint: [1.28, 1.34, 1.5], hazeTop: 9, sunEl: 56, sun: 3.3, sunColor: 0xfff1d2, hemi: 0.9, hemiSky: 0xd4e2ee, hemiGround: 0x7c7646, fog: [300, 1650], grade: [1.03, 1.01, 0.95], sat: 1.1 } },
        horizon: { top: 9, bottom: -3, hazeTop: 2.4, hazeStrength: 0.78, layers: [
            { kind: 'ridge', from: 304, to: 236, height: 3.4, freq: 3, seed: 41, colour: 0x8c9c94, haze: 0.62, floor: 0.45, facets: 0.15, fade: 16 },                       // far hills, pale with the heat (they fall away to the west)
            { kind: 'skyline', from: 244, to: 296, base: 0.75, height: 2.5, count: 130, seed: 12, colour: 0x9aa3ad, haze: 0.6, wide: 0.9, fade: 12 },                         // the city, far off to the west
            { kind: 'ridge', from: 310, to: 230, height: 2.4, freq: 5, seed: 19, colour: 0x8a9a62, haze: 0.4, floor: 0.5, facets: 0.2, fade: 18 },                          // nearer hills, dry grass
            { kind: 'fields', height: 1.5, freq: 4, seed: 27, rows: 3, haze: 0.3, floor: 0.55, crown: 0.1, colours: [0xe2c23a, 0xd9c98a, 0x8fae55, 0x6f9a48, 0xe8cf5c, 0xb9a86a, 0xa8b860], hedge: 0x4a6a3a },   // farmland: sunflowers, stubble and maize
            { kind: 'trees', height: 0.9, freq: 12, seed: 5, colour: 0x4a6a3c, haze: 0.16, floor: 0.5, crown: 0.15 }                                                        // the nearest woods
        ] }
    }
};
