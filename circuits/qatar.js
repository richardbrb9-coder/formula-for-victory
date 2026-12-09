// Formula for Victory: QATAR (the circuit at Lusail, on flat sand at the edge of a new city north of the capital).
// 5.419 km, raced clockwise, and always at night under floodlights so bright and so even that the road looks as it
// does by day. A fast, flowing lap: a start straight a kilometre long, then one medium or fast curve after another
// with hardly a slow corner among them, wide traps of sand outside every one, and strips of watered grass beside
// the road. Sixteen corners.
// The centre line comes from OpenStreetMap (see qatar.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the real corners have no names of their own, only numbers, and so they have here, with a few plain words for
// the straights. The circuit goes by the name of the place it stands in. No real company is named anywhere: every
// board is one of the game's made-up brands.
import { GEO } from './qatar.geo.js';
import { qatarScenery } from './qatar-scenery.js';

// the light of a floodlit track at night (see lasvegas.js: the 'sun' is the glow of the floodlights from above), in
// clear weather, and under cloud, rain or snow: the same lights, with the sky and the haze changed. Whiter, higher
// and stronger than Bahrain's warm lamps: these lights are famous for turning night into day, with hardly a shadow.
const FLOODLIT = { sunEl: 74, sun: 2.6, sunColor: 0xf6f9ff, hemi: 1.22, hemiSky: 0xe0e6f4, hemiGround: 0x857a68, env: 0.75, exposure: 1.08, grade: [1.0, 1.0, 1.02], sat: 1.1 };

export const QATAR = {
    id: 'qatar', name: 'Qatar', title: 'Lusail Desert Circuit', country: 'Qatar', flag: '🇶🇦',
    about: 'A night race on the edge of the desert, under lights so bright that the track is as clear as day. After the long start straight the lap hardly ever slows down: one fast, sweeping curve after another, with wide traps of sand waiting if you run wide. Sixteen corners on flat, pale sand, with strips of green grass beside the road and the towers of a new city glowing on the horizon.',
    theme: 'desert', laps: 3, geo: GEO,
    time: 'night',              // always raced at night (see start in race.js: the menu offers no other time of day)
    floodlit: true,             // (the whole track is lit, so no headlight follows your car)
    // a wide, modern road: 13 m, wider along the start straight
    width: 13,
    widths: [[4960, 500, 15]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, and the place is
    // very nearly flat: these are set by hand, and rise and fall by no more than a metre and a half all the way round.
    elevation: [[0, 2], [600, 2], [1150, 2.8], [1560, 1.6], [2040, 2.9], [2440, 1.8], [3000, 3.1], [3620, 2.2], [4030, 3], [4500, 2.2], [4820, 1.7], [5000, 2]],
    heliHeight: 44,             // (the helicopter camera in replays flies above the floodlight masts)
    // between the road and the wall: a strip of watered grass with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the right (it begins inside the last corner, where the pit lane leaves
        // the track), the main grandstand behind a fence on the left
        { from: 4610, to: 420, side: 'R', w: 2.5, surface: 'asphalt', barrier: 'concrete' },
        { from: 5150, to: 300, side: 'R', fence: true },
        { from: 4990, to: 330, side: 'L', w: 5, surface: 'asphalt', fence: true },
        // Turn 1: a long right at the end of the longest straight, the hardest braking on the lap: paved first, then sand
        { from: 380, to: 560, side: 'L', w: 34, surface: 'asphalt', tyres: true, fence: true, blend: 50 },
        { from: 560, to: 770, side: 'L', w: 30, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 585, to: 665, side: 'R', w: 5 },
        // Turn 2: a left that goes on and on, sand all round the outside
        { from: 800, to: 1040, side: 'R', w: 24, surface: 'gravel', tyres: true, blend: 40 },
        { from: 890, to: 960, side: 'L', w: 5 },
        // Turn 3: an easy right, flat out
        { from: 1070, to: 1270, side: 'L', w: 18, surface: 'gravel', blend: 40 },
        // Turns 4 and 5: two rights at the far northern end, one straight after the other
        { from: 1430, to: 1850, side: 'L', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 1530, to: 1590, side: 'R', w: 5 },
        { from: 1700, to: 1760, side: 'R', w: 5 },
        // Turn 6: the one slow corner, a hairpin to the left, with a wide paved escape road straight ahead
        { from: 1880, to: 2140, side: 'R', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 45 },
        { from: 2000, to: 2055, side: 'L', w: 4 },
        // Turn 7: a long right, more than half a circle
        { from: 2280, to: 2570, side: 'L', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 2390, to: 2490, side: 'R', w: 5 },
        // Turn 8 (a gentle left sweep) and Turn 9 (a quick right at the end of it)
        { from: 2580, to: 2730, side: 'R', w: 14, blend: 35 },
        { from: 2700, to: 2880, side: 'L', w: 22, surface: 'gravel', tyres: true, blend: 35 },
        // Turns 10 and 11: a left, then a very long, fast left sweep with sand outside it all the way
        { from: 2900, to: 3110, side: 'R', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 3090, to: 3410, side: 'R', w: 15, surface: 'gravel', blend: 40 },
        { from: 2965, to: 3030, side: 'L', w: 5 },
        // Turns 12, 13 and 14: three fast rights in a row, the best part of the lap
        { from: 3500, to: 3900, side: 'L', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 3595, to: 3660, side: 'R', w: 5 },
        { from: 3792, to: 3838, side: 'R', w: 5 },
        { from: 3930, to: 4130, side: 'L', w: 24, surface: 'gravel', tyres: true, blend: 40 },
        { from: 4005, to: 4050, side: 'R', w: 5 },
        // Turn 15: a left on to the straight that points at the city
        { from: 4240, to: 4450, side: 'R', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 4320, to: 4375, side: 'L', w: 5 },
        // Turn 16: the last corner, a long right on to the start straight
        { from: 4680, to: 4940, side: 'L', w: 28, surface: 'gravel', tyres: true, fence: true, blend: 45 }
    ],
    // corner names: each is shown from 140 m before its mark here, which is set in or just after its corner, so that a
    // name comes up as you arrive and not while you are still in the corner before (kept at least 140 m apart, so two are
    // never due at once)
    corners: [[600, 'Turn 1'], [930, 'Turn 2'], [1160, 'Turn 3'], [1340, 'Desert Straight'], [1565, 'Turn 4'], [1740, 'Turn 5'], [2035, 'Turn 6'], [2210, 'Back Straight'], [2430, 'Turn 7'],
              [2640, 'Turn 8'], [2790, 'Turn 9'], [3000, 'Turn 10'], [3210, 'Turn 11'], [3630, 'Turn 12'], [3820, 'Turn 13'], [4030, 'Turn 14'], [4350, 'Turn 15'], [4570, 'City Straight'],
              [4820, 'Turn 16'], [5100, 'Start Straight']],
    scenery: qatarScenery,
    // The far distance (see backdrop.js): a clear desert night, with the glow of a city low in the sky. Flat all the
    // way round, with only the low line of far dunes; and to the south the city: a long line of lights, and a cluster
    // of tall towers.
    backdrop: {
        id: 'qatar', sky: 'night', haze: 0x262238,
        looks: {
            night: { ...FLOODLIT, haze: 0x262238, tint: [0.66, 0.72, 1.06], hazeTop: 14, fog: [300, 1900] },
            cloudy: { ...FLOODLIT, sun: 2.4, haze: 0x383642, hazeTop: 32, top: 0x17171f, fog: [230, 1400] },                 // low cloud lit from below by the floodlights and the city
            rain: { ...FLOODLIT, sun: 2.2, hemi: 1.1, haze: 0x2e2f3a, hazeTop: 40, top: 0x12131a, fog: [130, 820], sat: 1.04 },
            snow: { ...FLOODLIT, sun: 2.2, haze: 0x545562, hazeTop: 40, top: 0x26272f, fog: [110, 700], sat: 1.0 }
        },
        horizon: { top: 9, bottom: -3, hazeTop: 1.0, hazeStrength: 0.5, layers: [
            { kind: 'ridge', height: 0.75, freq: 7, seed: 44, colour: 0x5c586e, haze: 0.5, sharp: 0.6, floor: 0.4 },                             // the low line of far dunes, all the way round
            { kind: 'skyline', from: 95, to: 262, height: 1.7, count: 380, seed: 17, colour: 0x262a3a, haze: 0.3, fade: 26 },                    // the city's lights, all along the south
            { kind: 'skyline', from: 150, to: 228, height: 5.6, count: 64, seed: 4, colour: 0x22242f, haze: 0.2, wide: 1.35, fade: 22 },         // its tall towers, close together
            { kind: 'ridge', height: 0.45, freq: 11, seed: 9, colour: 0x2c2c40, haze: 0.2, floor: 0.4 }                                          // the dark edge of the desert, nearer by
        ] }
    }
};
