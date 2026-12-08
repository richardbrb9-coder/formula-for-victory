// Formula for Victory: BAHRAIN (the circuit at Sakhir, in the desert in the middle of the island). 5.412 km, raced
// clockwise, and always at night under floodlights. A wide, modern track on flat, stony ground: long straights into
// heavy braking, a tight first corner, a fast twisting section out at the back, and a gentle rise in the middle of the
// lap. Fifteen corners.
// The centre line comes from OpenStreetMap (see bahrain.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: several of the real corners are named after people, and this game names nobody. So every corner goes by its
// number, as they also do in real life, with a few plain words for the straights. The circuit goes by the name of the
// place it stands in. No real company is named anywhere: every board is one of the game's made-up brands.
import { GEO } from './bahrain.geo.js';
import { bahrainScenery } from './bahrain-scenery.js';

// the light of a floodlit track at night (see lasvegas.js: the 'sun' is the glow of the floodlights from above), in
// clear weather, and under cloud, rain or snow: the same lights, with the sky and the haze changed. Warm white lamps
// over pale sand, under a clear, dark blue desert sky.
const FLOODLIT = { sunEl: 66, sun: 2.4, sunColor: 0xfff5e8, hemi: 1.08, hemiSky: 0xd4dcf2, hemiGround: 0x6a5a44, env: 0.7, exposure: 1.08, grade: [1.03, 1.0, 1.01], sat: 1.12 };

export const BAHRAIN = {
    id: 'bahrain', name: 'Bahrain', title: 'Sakhir Desert Circuit', country: 'Bahrain', flag: '🇧🇭',
    about: 'A night race in the desert, under hundreds of floodlights. The track is wide and smooth, with long straights that end in very hard braking: the tight first corner is the best place of all to overtake. Out at the back the road twists and climbs a gentle rise between the rocks and the sand, then drops down the back straight. Fifteen corners, and nothing but dark desert beyond the lights.',
    theme: 'desert', laps: 3, geo: GEO,
    time: 'night',              // always raced at night (see start in race.js: the menu offers no other time of day)
    floodlit: true,             // (the whole track is lit, so no headlight follows your car)
    // a wide, modern road: 13 m, wider along the start straight
    width: 13,
    widths: [[4900, 470, 15]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand: the place is nearly flat, with one gentle rise in the middle of the lap. The road climbs a little from the
    // Turn 8 hairpin to Turns 9 and 10, runs gently down the back straight to Turn 11, climbs again through Turns 11
    // and 12 to its highest point at Turn 13 (about 11 m above the start line), and comes back down along the straight
    // that follows. They are close, not surveyed.
    elevation: [[0, 3], [1250, 3], [1450, 5], [1900, 4.5], [2100, 5], [2400, 11], [2530, 11.5], [2650, 9.5], [3200, 4], [3330, 5.5], [3600, 11.5], [3850, 14.5],
                [4000, 13.5], [4600, 4], [4800, 3]],
    heliHeight: 48,             // (the helicopter camera in replays flies above the floodlight masts)
    // between the road and the wall: a wide strip of asphalt with a steel barrier, unless a zone below says otherwise
    runoff: { w: 8, surface: 'asphalt', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the right, the main grandstand behind a fence on the left
        { from: 4960, to: 400, side: 'R', w: 2.5, barrier: 'concrete', fence: true },
        { from: 4920, to: 370, side: 'L', w: 5, fence: true },
        // Turn 1: a tight right at the end of the longest straight, the hardest braking on the lap, with a very wide
        // asphalt run-off all round the outside. Turn 2 (left) and Turn 3 (a flat-out right kink) follow at once.
        { from: 400, to: 600, side: 'L', w: 36, tyres: true, fence: true, blend: 50 },
        { from: 505, to: 575, side: 'R', w: 5 },
        { from: 585, to: 700, side: 'R', w: 20, tyres: true, blend: 30 },
        { from: 610, to: 665, side: 'L', w: 5 },
        { from: 690, to: 800, side: 'L', w: 13, blend: 30 },
        // Turn 4: a wide right at the end of the second straight, with a sandy trap outside it
        { from: 1210, to: 1450, side: 'L', w: 32, surface: 'gravel', tyres: true, fence: true, blend: 50 },
        { from: 1320, to: 1405, side: 'R', w: 5 },
        // Turns 5, 6 and 7: left, right, left, quickly, out at the back of the lap
        { from: 1520, to: 1650, side: 'R', w: 15, blend: 30 },
        { from: 1650, to: 1765, side: 'L', w: 16, blend: 30 },
        { from: 1775, to: 1895, side: 'R', w: 18, surface: 'gravel', tyres: true, blend: 30 },
        // Turn 8: a hairpin to the right
        { from: 1930, to: 2165, side: 'L', w: 32, tyres: true, fence: true, blend: 50 },
        { from: 2040, to: 2120, side: 'R', w: 5 },
        // Turns 9 and 10: a long left over the top of the rise that tightens and tightens: easy to lock a wheel
        { from: 2350, to: 2610, side: 'R', w: 28, tyres: true, fence: true, blend: 45 },
        { from: 2495, to: 2575, side: 'L', w: 5 },
        // Turn 11: a long left at the bottom of the back straight, climbing, with sand outside it
        { from: 3230, to: 3510, side: 'R', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 3300, to: 3460, side: 'L', w: 6 },
        // Turn 12: a fast right, still climbing
        { from: 3520, to: 3760, side: 'L', w: 16, blend: 35 },
        // Turn 13: a right over the highest point of the lap, on to the long straight
        { from: 3780, to: 4020, side: 'L', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 45 },
        { from: 3870, to: 3960, side: 'R', w: 5 },
        // Turns 14 and 15: hard on the brakes for a right, then a second right on to the start straight
        { from: 4600, to: 4800, side: 'L', w: 32, tyres: true, fence: true, blend: 50 },
        { from: 4705, to: 4760, side: 'R', w: 5 },
        { from: 4790, to: 4900, side: 'L', w: 14, blend: 30 }
    ],
    // corner names: each is shown from 140 m before its mark here, which is set in or just after its corner, so that a
    // name comes up as you arrive and not while you are still in the corner before (kept at least 140 m apart, so two are
    // never due at once)
    corners: [[500, 'Turn 1'], [690, 'Turn 2'], [835, 'Turn 3'], [1370, 'Turn 4'], [1620, 'Turn 5'], [1770, 'Turn 6'], [1915, 'Turn 7'], [2100, 'Turn 8'], [2460, 'Turn 9'],
              [2640, 'Turn 10'], [2800, 'Back Straight'], [3300, 'Turn 11'], [3620, 'Turn 12'], [3920, 'Turn 13'], [4180, 'Desert Straight'], [4740, 'Turn 14'], [4890, 'Turn 15'],
              [5060, 'Start Straight']],
    scenery: bahrainScenery,
    // The far distance (see backdrop.js): a clear, dark blue desert night full of stars. Low rocky hills far off all
    // the way round, and the lights of a town along the northern horizon.
    backdrop: {
        id: 'bahrain', sky: 'night', haze: 0x1b2440,
        looks: {
            night: { ...FLOODLIT, haze: 0x1b2440, tint: [0.6, 0.72, 1.1], hazeTop: 11, fog: [280, 1650] },
            cloudy: { ...FLOODLIT, sun: 2.2, haze: 0x343442, hazeTop: 32, top: 0x16171f, fog: [220, 1300] },                 // low cloud lit from below by the floodlights
            rain: { ...FLOODLIT, sun: 2.0, hemi: 1.0, haze: 0x2c2e3a, hazeTop: 40, top: 0x12131a, fog: [130, 800], sat: 1.05 },
            snow: { ...FLOODLIT, sun: 2.0, haze: 0x525462, hazeTop: 40, top: 0x26272f, fog: [110, 700], sat: 1.0 }
        },
        horizon: { top: 9, bottom: -3, hazeTop: 1.0, hazeStrength: 0.45, layers: [
            { kind: 'ridge', height: 1.9, freq: 4, seed: 31, colour: 0x565a78, haze: 0.5, sharp: 1.3, floor: 0.3 },                              // low rocky hills, far out in the desert all the way round
            { kind: 'ridge', from: 120, to: 250, height: 3.0, freq: 6, seed: 12, colour: 0x4a4c66, haze: 0.38, sharp: 1.6, floor: 0.25, fade: 30 },   // a higher line of bare hills to the south
            { kind: 'skyline', from: 300, to: 70, height: 1.5, count: 300, seed: 5, colour: 0x24283a, haze: 0.28, fade: 26 },                    // the lights of a town along the northern horizon
            { kind: 'ridge', height: 0.8, freq: 9, seed: 7, colour: 0x2a2c40, haze: 0.2, floor: 0.4 }                                           // the dark edge of the desert, nearer by
        ] }
    }
};
