// Formula for Victory: CANADA (the circuit on Île Notre-Dame, a flat man-made island in the wide river at Montreal).
// 4.361 km, raced clockwise: a 'stop-go' lap of long straights and slow chicanes on the roads of an island park, with
// concrete walls close beside the road nearly all the way round. South along the start straight to the 'S' of Turns 1
// and 2, north up the island's river side through three chicanes to the very slow hairpin at the far end, then flat out
// down the long back straight beside the rowing basin to the final chicane, with its wall right at the edge of the road.
// The centre line comes from OpenStreetMap (see canada.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the rest (The Hairpin, Back Straight, Final
// Chicane, The Wall). The circuit goes by the name of its island. No real person, building or company is named
// anywhere: the landmarks are plain shapes, and every board is one of the game's made-up brands.
import { GEO } from './canada.geo.js';
import { canadaScenery } from './canada-scenery.js';

export const CANADA = {
    id: 'canada', name: 'Canada', title: 'Île Notre-Dame Circuit', country: 'Canada', flag: '🇨🇦',
    about: 'A race round an island park in the middle of a wide river, on a sunny day in early summer. It is all long straights and slow corners: flat out, brake hard, flick through a chicane and go again. Concrete walls stand close beside the road nearly all the way, so there is no room for a mistake. Look for the giant see-through dome on the next island, the city\'s towers across the water, the very slow hairpin at the far end, and the rowing boats on the long, straight lake beside the back straight. Then comes the final chicane, where the wall on the way out is right at the edge of the road. Do not touch it!',
    theme: 'park', laps: 3, geo: GEO,
    // park roads: 12 m wide, wider along the start straight
    width: 12,
    widths: [[4110, 330, 14]],
    // the island was built flat
    elevation: null,
    tightWalls: true,           // the walls are close, as on a street circuit: the camera stays between them, and the rivals queue instead of barging
    heliHeight: 34,
    // between the road and the wall: three metres of grass, then concrete blocks with a catch fence, unless a zone
    // below says otherwise
    runoff: { w: 3, surface: 'grass', barrier: 'concrete', fence: true },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: 1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the left, the grandstands behind a fence on the right
        { from: 4135, to: 300, side: 'L', w: 2, fence: false },
        { from: 4150, to: 280, side: 'R', w: 4, fence: true },
        // Turns 1 and 2, the 'S': a left, then a long right that turns you nearly all the way round. Asphalt outside
        // both (the pit lane comes back in on the left after Turn 2)
        { from: 285, to: 425, side: 'R', w: 14, surface: 'asphalt', tyres: true, blend: 36 },
        { from: 405, to: 585, side: 'L', w: 13, surface: 'asphalt', tyres: true, blend: 30 },
        // Turns 3 and 4: the first chicane, right then left
        { from: 780, to: 885, side: 'L', w: 9, surface: 'asphalt', tyres: true, blend: 26 },
        { from: 872, to: 962, side: 'R', w: 8, tyres: true, blend: 24 },
        // Turn 5: a fast right, flat out
        { from: 1085, to: 1230, side: 'L', w: 6, tyres: true, blend: 30 },
        // Turns 6 and 7: left, then right, on to the straight along the river
        { from: 1295, to: 1425, side: 'R', w: 10, surface: 'asphalt', tyres: true, blend: 28 },
        { from: 1412, to: 1560, side: 'L', w: 9, tyres: true, blend: 26 },
        // Turns 8 and 9: another chicane, right then left
        { from: 2055, to: 2165, side: 'L', w: 10, surface: 'asphalt', tyres: true, blend: 28 },
        { from: 2150, to: 2272, side: 'R', w: 8, tyres: true, blend: 24 },
        // Turn 10, The Hairpin: the slowest corner on the lap, with a wide apron of asphalt round the outside
        { from: 2715, to: 2905, side: 'L', w: 22, surface: 'asphalt', tyres: true, blend: 45 },
        // Turns 13 and 14, the Final Chicane: right, then left. Asphalt straight ahead on the way in (where the pit
        // lane leaves the track), and on the way out the wall stands right at the edge of the road
        { from: 3945, to: 4048, side: 'L', w: 12, surface: 'asphalt', blend: 30 },
        { from: 4046, to: 4128, side: 'R', w: 1.7, blend: 14 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[330, 'Turns 1 and 2'], [800, 'Turns 3 and 4'], [1060, 'Turn 5'], [1320, 'Turns 6 and 7'], [1640, 'River Straight'], [2090, 'Turns 8 and 9'],
              [2735, 'Turn 10: The Hairpin'], [2930, 'Turn 11'], [3140, 'Back Straight'], [3310, 'Turn 12'], [3950, 'Final Chicane'], [4095, 'The Wall']],
    scenery: canadaScenery,
    // The far distance (see backdrop.js): a wide, flat river plain under a big clear sky. A low city runs all the way
    // round beyond the water; to the west stand the tall towers of the middle of town, with one long wooded hill
    // rising behind them; the near banks are lined with trees.
    backdrop: {
        id: 'canada', sky: 'riviera', haze: 0xcfdde8,
        looks: { sunny: { tint: [1.28, 1.36, 1.52], hazeTop: 8, sunEl: 54, sun: 3.2, sunColor: 0xfff4de, hemi: 0.88, hemiSky: 0xcfe0f2, hemiGround: 0x5a6a48, fog: [320, 1700], grade: [1.0, 1.0, 1.0], sat: 1.1 } },
        horizon: { top: 9, bottom: -2, hazeTop: 1.6, hazeStrength: 0.7, layers: [
            { kind: 'ridge', from: 236, to: 316, height: 4.6, freq: 1, seed: 7, colour: 0x6f8a72, haze: 0.5, floor: 0.5, rough: 1.6, fade: 26 },      // the long wooded hill behind the city
            { kind: 'skyline', height: 1.5, count: 300, seed: 6, colour: 0xa9b3bd, haze: 0.52 },                                                  // the low city beyond the river, all the way round
            { kind: 'skyline', from: 228, to: 322, height: 4.4, count: 110, seed: 13, colour: 0x8fa2b6, haze: 0.4, wide: 1.4, fade: 16 },            // the tall towers of the middle of town, to the west
            { kind: 'trees', height: 0.8, freq: 15, seed: 4, colour: 0x4a6e46, haze: 0.22, floor: 0.4, crown: 0.14 }                               // the trees along the banks
        ] }
    }
};
