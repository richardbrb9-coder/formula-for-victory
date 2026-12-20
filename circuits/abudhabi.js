// Formula for Victory: ABU DHABI (a modern circuit on a flat, sandy island of hotels and marinas beside the capital of
// the United Arab Emirates). 5.281 km, raced anticlockwise, and always as the last light goes: the race starts at
// twilight and the whole lap is floodlit. Sixteen corners. From the Main Straight to the left of Turn 1; through the
// fast sweeps of Turns 2, 3 and 4 to the hairpin at Turn 5, the northern end of the lap; down the Back Straight, more
// than a kilometre of it, to the hard stop for the tight left and right of Turns 6 and 7; along a second long straight
// through the gentle Turn 8 to the long left of Turn 9, half a circle at the south-eastern tip; back beside The
// Marina, full of white yachts, through the slow Turns 10, 11 and 12; under The Hotel, a long building that stands
// right across the road with a glowing roof that slowly changes colour, between Turns 13 and 14; and round Turns 15
// and 16 on to the Main Straight.
// The centre line comes from OpenStreetMap (see abudhabi.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the straights and two parts of the lap. The
// circuit goes by the name of its city. No real company, team or person is named anywhere: every board is one of the
// game's made-up brands, and the hotel, the dome and the towers are plain shapes with nothing written on them.
import { GEO } from './abudhabi.geo.js';
import { abudhabiScenery } from './abudhabi-scenery.js';

// the light of a floodlit track as night falls (see lasvegas.js: the 'sun' is the glow of the floodlights from above),
// in clear weather, and under cloud, rain or snow: the same lights, with the sky and the haze changed. Bright, even,
// white lamps over pale sand: the road is as clear as by day.
const FLOODLIT = { sunEl: 72, sun: 2.6, sunColor: 0xfff8ee, hemi: 1.2, hemiSky: 0xdfe4f6, hemiGround: 0x84765e, env: 0.75, exposure: 1.08, grade: [1.02, 1.0, 1.01], sat: 1.12 };

export const ABUDHABI = {
    id: 'abudhabi', name: 'Abu Dhabi', title: 'Abu Dhabi Marina Circuit', country: 'UAE', flag: '🇦🇪',
    about: 'A race at twilight on a sandy island by the sea! It starts as the sun goes down, with an orange glow along the edge of a deep blue sky, and hundreds of floodlights make the track as bright as day. Brake hard for Turn 1, sweep up to the hairpin, then go flat out down a back straight more than a kilometre long. The last part is slow and twisty, round a marina full of white yachts. Best of all, you drive right underneath a giant hotel that stands across the road like a bridge, with a glowing roof that slowly changes colour as you race.',
    theme: 'desert', laps: 3, geo: GEO,
    time: 'night',              // always raced as night falls (see start in race.js: the menu offers no other time of day)
    floodlit: true,             // (the whole track is lit, so no headlight follows your car)
    roadFar: 1000,              // (the lap folds back on itself, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // a wide, modern road: 13 m, wider along the main straight and into Turn 1
    width: 13,
    widths: [[5030, 280, 15]],
    // The height of the road in metres: [metres round the lap, height]. The island is flat. The map carries no heights,
    // so these are set by hand: a gentle rise of two and a half metres up to the hairpin at Turn 5 and back down along
    // the Back Straight. Everywhere else, and all round The Marina, the road is level.
    elevation: [[0, 0], [420, 0], [800, 1.2], [1180, 2.5], [1420, 2.5], [1900, 1.2], [2380, 0], [5200, 0]],
    heliHeight: 58,             // (the helicopter camera in replays flies above the floodlight masts and the hotel's roof)
    // between the road and the wall: a wide strip of asphalt with a steel barrier, unless a zone below says otherwise
    runoff: { w: 8, surface: 'asphalt', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the Main Straight: the pit wall on the right, the main grandstand behind a fence on the left
        { from: 5010, to: 150, side: 'R', w: 2.5, barrier: 'concrete', fence: true },
        { from: 5040, to: 170, side: 'L', w: 5, fence: true },
        // Turn 1: a left at the end of the Main Straight, with a very wide apron of asphalt straight ahead
        { from: 190, to: 330, side: 'R', w: 30, tyres: true, fence: true, blend: 40 },
        { from: 222, to: 282, side: 'L', w: 5 },
        // Turn 2: a fast left
        { from: 430, to: 560, side: 'R', w: 20, tyres: true, blend: 35 },
        { from: 462, to: 520, side: 'L', w: 5 },
        // Turn 3: a long right that goes on and on, with a trap of sand outside it
        { from: 580, to: 800, side: 'L', w: 20, surface: 'gravel', tyres: true, blend: 35 },
        { from: 610, to: 770, side: 'R', w: 5 },
        // Turn 4: a gentle left, flat out
        { from: 850, to: 1000, side: 'R', w: 13, blend: 35 },
        // Turn 5: the hairpin at the northern end, with a very wide apron straight ahead
        { from: 1160, to: 1370, side: 'R', w: 34, tyres: true, fence: true, blend: 50 },
        { from: 1262, to: 1332, side: 'L', w: 4.5 },
        // Turns 6 and 7: the hard stop at the end of the Back Straight. A tight left, then a tight right
        { from: 2390, to: 2525, side: 'R', w: 34, tyres: true, fence: true, blend: 55 },
        { from: 2484, to: 2514, side: 'L', w: 4 },
        { from: 2530, to: 2630, side: 'L', w: 18, tyres: true, blend: 24 },
        { from: 2546, to: 2580, side: 'R', w: 4 },
        // Turn 8: a long, gentle left on to the second straight, with sand outside it
        { from: 2690, to: 2900, side: 'R', w: 15, surface: 'gravel', blend: 35 },
        // Turn 9: the long left at the south-eastern tip, half a circle
        { from: 3430, to: 3750, side: 'R', w: 22, tyres: true, fence: true, blend: 45 },
        { from: 3500, to: 3725, side: 'L', w: 5 },
        // The Marina and The Hotel, Turns 10 to 14: concrete walls with a catch fence, closer to the road, as on a
        // street circuit, with a little more room on the outside of each corner
        { from: 3800, to: 4530, side: 'L', w: 4, barrier: 'concrete', fence: true, blend: 40 },
        { from: 3800, to: 3960, side: 'R', w: 4, barrier: 'concrete', blend: 40 },
        { from: 3961, to: 4530, side: 'R', w: 4, barrier: 'concrete', fence: true, blend: 1 },
        { from: 4050, to: 4120, side: 'L', w: 10, blend: 22 },
        { from: 4180, to: 4250, side: 'L', w: 13, blend: 20 },
        { from: 4296, to: 4352, side: 'R', w: 9, blend: 14 },
        { from: 4436, to: 4510, side: 'R', w: 11, blend: 16 },
        // Turn 15: a right, with room outside it
        { from: 4665, to: 4790, side: 'L', w: 16, tyres: true, blend: 30 },
        { from: 4700, to: 4760, side: 'R', w: 5 },
        // Turn 16: the last corner, a tight right on to the Main Straight (the pit lane leaves the track on the right
        // on the way in)
        { from: 4885, to: 5010, side: 'L', w: 18, tyres: true, fence: true, blend: 30 }
    ],
    // corner names: each is shown from 140 m before its mark here, which is set in or just after its corner (kept at
    // least 140 m apart, so two are never due at once)
    corners: [[250, 'Turn 1'], [495, 'Turn 2'], [690, 'Turn 3'], [925, 'Turn 4'], [1295, 'Turn 5'], [1500, 'Back Straight'], [2505, 'Turns 6 and 7'], [2790, 'Turn 8'],
              [3050, 'South Straight'], [3600, 'Turn 9'], [3945, 'The Marina: Turn 10'], [4085, 'Turn 11'], [4225, 'Turn 12'], [4365, 'The Hotel: Turns 13 and 14'],
              [4725, 'Turn 15'], [4950, 'Turn 16'], [5120, 'Main Straight']],
    scenery: abudhabiScenery,
    // The far distance (see backdrop.js): the last of the sunset. A deep blue sky with the first stars, fading to a band
    // of orange along the horizon all the way round. The open sea to the east; a low, dark shore with the lights of a
    // city along the south-west, and a group of tall towers there; low dunes to the north.
    backdrop: {
        id: 'abudhabi', sky: 'night', haze: 0x7c4a3a,
        looks: {
            night: { ...FLOODLIT, haze: 0x7c4a3a, seaHaze: 0x2a2c40, tint: [0.62, 0.92, 1.9], hazeTop: 12, fog: [330, 2100] },
            cloudy: { ...FLOODLIT, sun: 2.4, haze: 0x40363c, seaHaze: 0x1e2230, hazeTop: 32, top: 0x18171f, fog: [230, 1400] },              // low cloud lit from below by the floodlights
            rain: { ...FLOODLIT, sun: 2.2, hemi: 1.1, haze: 0x302e3a, seaHaze: 0x1a1c28, hazeTop: 40, top: 0x12131a, fog: [130, 820], sat: 1.04 },
            snow: { ...FLOODLIT, sun: 2.2, haze: 0x545562, seaHaze: 0x2a2c3a, hazeTop: 40, top: 0x26272f, fog: [110, 700], sat: 1.0 }
        },
        horizon: { top: 9, bottom: -3, hazeTop: 1.0, hazeStrength: 0.4, layers: [
            { kind: 'ridge', from: 280, to: 30, height: 0.8, freq: 7, seed: 23, colour: 0x4a3c46, haze: 0.45, sharp: 0.6, floor: 0.4, fade: 20 },      // low dunes far to the north
            { kind: 'skyline', from: 170, to: 290, height: 1.5, count: 320, seed: 11, colour: 0x26283a, haze: 0.3, fade: 24 },                         // the lights of the city, along the mainland's shore
            { kind: 'skyline', from: 205, to: 262, height: 5.0, count: 60, seed: 6, colour: 0x22242f, haze: 0.22, wide: 1.35, fade: 20 },              // its tall towers, close together
            { kind: 'sea', from: 32, to: 168 }
        ] }
    }
};
