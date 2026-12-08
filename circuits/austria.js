// Formula for Victory: AUSTRIA (the circuit at Spielberg, in the mountains of Styria). 4.318 km, raced clockwise: a
// short, fast lap on a steep green hillside. Uphill from the start to the tight first corner, on up the long climb to
// the hairpin at the very top, back across the hillside and down, through the sweeping left-handers at the bottom, and
// round two fast downhill right-handers on to the start straight. Ten corners, and hardly a level metre.
// The centre line comes from OpenStreetMap (see austria.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: every corner here is really named after a company or a racing driver, and this game names neither. So the
// corners go by their numbers, as they also do in real life, with a few plain words for the hill itself. The circuit
// goes by the name of its village. No real company is named anywhere: every board is one of the game's made-up brands.
import { GEO } from './austria.geo.js';
import { austriaScenery } from './austria-scenery.js';

export const AUSTRIA = {
    id: 'austria', name: 'Austria', title: 'Spielberg Circuit', country: 'Austria', flag: '🇦🇹',
    about: 'A short, fast lap on a steep green hillside in the mountains. Uphill from the start to the tight first corner, then up and up to the hairpin at the very top, with the whole valley spread out below you. From there it is downhill nearly all the way: sweeping bends across the meadows and two fast right-handers back to the line. Only ten corners, so every one counts.',
    theme: 'forest', laps: 3, geo: GEO,
    // the road: 12 m wide, wider along the start straight
    width: 12,
    widths: [[3950, 230, 14]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand from the circuit's well-known profile (about 65 m from its lowest point, on the start straight, to its
    // highest, at the Turn 3 hairpin), measured from a little below the lowest point. They are close, not surveyed.
    // The start straight is at the bottom. The road climbs steeply to Turn 1, keeps climbing all the way to Turn 3 at
    // the top, runs downhill along the top straight to Turn 4, carries on down through Turn 6 to the lowest corner of
    // the infield at Turn 7, rises a little along the back of the paddock to Turn 9, and drops through Turns 9 and 10
    // to the straight.
    elevation: [[0, 4], [150, 5], [230, 9], [330, 21], [420, 28], [700, 41], [950, 53.5], [1150, 64.5], [1250, 69], [1290, 69.5], [1400, 66], [1700, 55], [2000, 45],
                [2090, 42], [2300, 35], [2520, 28], [2620, 24], [2800, 17], [2900, 14], [3050, 14], [3200, 17], [3500, 21], [3620, 21], [3720, 17], [3850, 11],
                [3960, 7], [4150, 4.5]],
    heliHeight: 34,
    // between the road and the wall: grass 9 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the right, the long grandstand behind a fence on the left
        { from: 3990, to: 200, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 4010, to: 190, side: 'L', w: 5, fence: true },
        // Turn 1: a tight right at the top of the first climb, with a wide asphalt run-off all round the outside
        { from: 225, to: 425, side: 'L', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 45 },
        { from: 285, to: 365, side: 'R', w: 5 },
        // Turn 2: only a kink to the left on the way up the hill, with a strip of asphalt outside it
        { from: 890, to: 1040, side: 'R', w: 13, surface: 'asphalt', blend: 30 },
        // Turn 3: the hairpin at the top, the slowest corner and the hardest braking on the lap
        { from: 1140, to: 1345, side: 'L', w: 34, surface: 'asphalt', tyres: true, fence: true, blend: 50 },
        { from: 1230, to: 1295, side: 'R', w: 5 },
        // Turn 4: a downhill right at the end of the top straight, with a big gravel trap outside it, and the long
        // curve that follows
        { from: 1950, to: 2150, side: 'L', w: 30, surface: 'gravel', tyres: true, fence: true, blend: 50 },
        { from: 2055, to: 2115, side: 'R', w: 5 },
        { from: 2160, to: 2330, side: 'L', w: 14, surface: 'asphalt', blend: 30 },
        // Turns 6 and 7: two sweeping left-handers, downhill across the meadows
        { from: 2470, to: 2690, side: 'R', w: 22, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 2800, to: 2985, side: 'R', w: 22, surface: 'asphalt', tyres: true, fence: true, blend: 36 },
        // Turn 8: a fast right, back on to the straight behind the paddock
        { from: 3000, to: 3170, side: 'L', w: 16, surface: 'asphalt', tyres: true, blend: 30 },
        // Turns 9 and 10: two fast right-handers, downhill all the way to the start straight
        { from: 3540, to: 3735, side: 'L', w: 28, surface: 'asphalt', tyres: true, fence: true, blend: 45 },
        { from: 3625, to: 3680, side: 'R', w: 5 },
        { from: 3790, to: 3955, side: 'L', w: 24, surface: 'asphalt', tyres: true, fence: true, blend: 40 },
        { from: 3840, to: 3890, side: 'R', w: 5 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[250, 'Turn 1'], [560, 'The Hill'], [920, 'Turn 2'], [1180, 'Turn 3'], [1400, 'Top Straight'], [1990, 'Turn 4'], [2480, 'Turn 6'], [2790, 'Turn 7'],
              [2990, 'Turn 8'], [3560, 'Turn 9'], [3790, 'Turn 10'], [4010, 'Start Straight']],
    scenery: austriaScenery,
    // The far distance (see backdrop.js): a ring of mountains all the way round under a clear summer sky. High grey
    // peaks to the north with a little old snow in the gullies, dark wooded mountains nearer by, and pine woods on
    // the lower slopes.
    backdrop: {
        id: 'austria', sky: 'airfield', haze: 0xcbdbe6,
        looks: { sunny: { tint: [1.2, 1.32, 1.58], skySat: 1.4, hazeTop: 8, sunEl: 48, sun: 3.0, sunColor: 0xfff3de, hemi: 0.85, hemiSky: 0xcbe0f2, hemiGround: 0x52663c, fog: [300, 1600], grade: [1.0, 1.01, 0.99], sat: 1.12 } },
        horizon: { top: 14, bottom: -3, hazeTop: 2.0, hazeStrength: 0.7, layers: [
            { kind: 'ridge', from: 280, to: 100, height: 10.5, freq: 7, seed: 23, colour: 0x6f8399, haze: 0.5, sharp: 2.0, floor: 0.22, fade: 30, facets: 0.8, snow: 0.07 },   // the high peaks to the north: grey rock, the last of the snow at the very top
            { kind: 'ridge', height: 7.2, freq: 3, seed: 37, colour: 0x67849a, haze: 0.46, sharp: 1.3, floor: 0.4, facets: 0.4 },                                     // mountains all the way round the valley, blue with distance
            { kind: 'ridge', height: 5, freq: 5, seed: 8, colour: 0x446a52, haze: 0.32, floor: 0.45, facets: 0.3 },                                                  // nearer mountains, dark with forest
            { kind: 'trees', height: 2.8, freq: 9, seed: 15, colour: 0x2e5536, haze: 0.22, floor: 0.5, crown: 0.16 },                                                // pine woods on the lower slopes
            { kind: 'trees', height: 1.5, freq: 15, seed: 3, colour: 0x25492c, haze: 0.12, floor: 0.55, crown: 0.2 }                                                 // the nearest woods
        ] }
    }
};
