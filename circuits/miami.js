// Formula for Victory: MIAMI (a temporary circuit laid out round a giant stadium and its car parks, on flat ground in
// the north of the city, in Florida). 5.412 km, raced anticlockwise: nineteen corners, three long straights and one
// very slow, twisty part. From the main straight, beside the stadium, to the right of Turn 1 and the left and right
// of Turns 2 and 3; a long curve round the far side of the stadium to the left of Turns 4 and 5 and the right of Turn
// 6; round The Marina, a pretend harbour painted on the ground, with real boats standing on it, through the long left
// of Turns 7 and 8; back along the southern edge through the kink of Turn 9 and the long, gentle left of Turn 10 to
// the hard stop for Turn 11; round the right of Turn 12 and the left of Turn 13, under a raised motorway; up a little
// rise to The Chicane, Turns 14 and 15, the slowest corners on the lap; left at Turn 16, under the motorway again, on
// to the Back Straight, well over a kilometre of it; the hairpin of Turn 17; and Turns 18 and 19 on to the main
// straight.
// The centre line comes from OpenStreetMap (see miami.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the straights and two parts of the lap. The
// circuit goes by the name of its city. No real company, team or person is named anywhere: every board is one of the
// game's made-up brands, and the stadium is a plain shape with nothing written on it.
import { GEO } from './miami.geo.js';
import { miamiScenery } from './miami-scenery.js';

export const MIAMI = {
    gridGap22: 6.8,   // twenty-two cars on the grid stand 6.8 m apart here, not 8: the start straight is 158 m long (see GRID in race.js)
    id: 'miami', name: 'Miami', title: 'Miami Stadium Circuit', country: 'USA', flag: '🇺🇸',
    about: 'A race round a giant stadium in the hot Florida sun! For one weekend the stadium\'s enormous car parks are turned into a racing track, with concrete walls and tall fences all the way round and palm trees everywhere. Look for The Marina: the water is only blue paint on the ground, but the big white boats standing on it are real. There are bright beach huts and striped sunshades, a swimming pool, and a motorway up on concrete legs that you drive right underneath. Brake hard for Turn 1, creep through The Chicane, the slowest, twistiest bit of the lap, then go flat out down a back straight more than a kilometre long, all the way to the hairpin at Turn 17.',
    theme: 'park', laps: 3, geo: GEO,
    roadFar: 1000,              // (the lap folds back on itself, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 13 m wide, wider along the main straight and into Turn 1
    width: 13,
    widths: [[5250, 300, 15]],
    // The height of the road in metres: [metres round the lap, height]. The car parks are flat. The map carries no
    // heights, so these are set by hand: the one rise on the lap is a low hump at The Chicane, a metre and a half
    // high. Everywhere else the road is level.
    elevation: [[0, 0], [3200, 0], [3290, 0.7], [3375, 1.5], [3440, 1.2], [3520, 0.4], [3600, 0], [5400, 0]],
    heliHeight: 34,             // (the helicopter's camera stays well above the raised motorway)
    // between the road and the wall: four metres of asphalt, then concrete blocks with a catch fence on top, as on a
    // street circuit, unless a zone below says otherwise
    runoff: { w: 4, surface: 'asphalt', barrier: 'concrete', fence: true },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the main straight: the pit wall on the right, as far as the pit lane runs
        { from: 5230, to: 330, side: 'R', w: 3 },
        // Turn 1: the right at the end of the main straight, with a wide apron of asphalt straight ahead
        { from: 215, to: 365, side: 'L', w: 24, blend: 50 },
        // Turn 2: the left that follows (the pit lane comes back in on the right here)
        { from: 372, to: 445, side: 'R', w: 10, blend: 24 },
        // Turn 3: the right that opens out into the long curve round the stadium
        { from: 440, to: 580, side: 'L', w: 12, blend: 28 },
        // Turns 4 and 5: two lefts, one after the other
        { from: 965, to: 1105, side: 'R', w: 18, blend: 40 },
        // Turn 6: the right towards The Marina
        { from: 1140, to: 1262, side: 'L', w: 13, blend: 28 },
        // Turns 7 and 8: the long left round The Marina
        { from: 1285, to: 1600, side: 'R', w: 10, blend: 30 },
        // Turn 11: the hard stop at the end of the long curve, with the widest apron on the lap
        { from: 2930, to: 3072, side: 'R', w: 22, blend: 55 },
        // Turn 12: the long right that turns you nearly all the way round
        { from: 3082, to: 3222, side: 'L', w: 12, blend: 26 },
        // Turn 13: the left under the motorway
        { from: 3245, to: 3318, side: 'R', w: 8, blend: 20 },
        // The Chicane, Turns 14 and 15: left, then right, between the walls
        { from: 3332, to: 3374, side: 'R', w: 9, blend: 16 },
        { from: 3372, to: 3420, side: 'L', w: 7, blend: 14 },
        // (on the inside of each of them the wall comes in close to the kerb: these two corners are so tight that a
        // wall four metres back would have to fold over itself)
        { from: 3342, to: 3382, side: 'L', w: 2.8, blend: 9 },
        { from: 3384, to: 3410, side: 'R', w: 2.8, blend: 9 },
        // Turn 16: the tight left on to the Back Straight
        { from: 3452, to: 3518, side: 'R', w: 9, blend: 18 },
        // Turn 17: the hairpin at the end of the Back Straight, with a very wide apron straight ahead
        { from: 4690, to: 4872, side: 'R', w: 26, blend: 60 },
        // Turn 18: the left that follows (the pit lane leaves the track on the right on the way out of it)
        { from: 4915, to: 5010, side: 'R', w: 10, blend: 26 },
        // Turn 19: the long right on to the main straight
        { from: 5072, to: 5215, side: 'L', w: 8, blend: 30 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[235, 'Turn 1'], [385, 'Turns 2 and 3'], [760, 'Stadium Curve'], [975, 'Turns 4 and 5'], [1130, 'Turn 6'], [1285, 'The Marina: Turns 7 and 8'], [1640, 'Palm Straight'],
              [2050, 'Turn 9'], [2300, 'Turn 10'], [2940, 'Turn 11'], [3095, 'Turns 12 and 13'], [3300, 'The Chicane: Turns 14 and 15'], [3455, 'Turn 16'], [3640, 'Back Straight'],
              [4710, 'Turn 17'], [4900, 'Turn 18'], [5060, 'Turn 19'], [5250, 'Main Straight']],
    scenery: miamiScenery,
    // The far distance (see backdrop.js): flat land under a hot, bright, vivid blue sky with a few puffy white
    // clouds. A low city runs all the way round, with the tall towers of the middle of town far off to the south.
    backdrop: {
        id: 'miami', sky: 'riviera', haze: 0xd3e6f2,
        looks: { sunny: { tint: [0.9, 1.06, 1.5], sunTint: [0.8, 0.95, 1.35], skySat: 1.55, hazeTop: 5, sunEl: 62, sun: 3.7, sunColor: 0xfff6e4, hemi: 0.98, hemiSky: 0xcfe6fa, hemiGround: 0x8a8c80, fog: [520, 2800], grade: [1.03, 1.01, 0.98], sat: 1.14 } },
        horizon: { top: 9, bottom: -2, hazeTop: 1.5, hazeStrength: 0.6, layers: [
            { kind: 'clouds', base: 3.0, height: 3.8, count: 11, size: 1.0, seed: 27 },                                                    // a few puffy white clouds
            { kind: 'skyline', height: 1.4, count: 300, seed: 8, colour: 0xb4bcc6, haze: 0.5 },                                           // the low city, all the way round
            { kind: 'skyline', from: 150, to: 212, height: 4.6, count: 100, seed: 21, colour: 0x93a6ba, haze: 0.4, wide: 1.4, fade: 16 },    // the tall towers of the middle of town, far off to the south
            { kind: 'trees', height: 0.7, freq: 15, seed: 12, colour: 0x4d7448, haze: 0.2, floor: 0.4, crown: 0.14 }                       // the tops of the nearest trees
        ] }
    }
};
