// Formula for Victory: SINGAPORE (the Marina Bay Street Circuit). 4.94 km, raced anticlockwise through the middle of
// the city, and always at night under floodlights: the first night race there ever was. Tight, square street corners
// between concrete walls, two bridges, and the bay beside you for the last part of the lap.
// The centre line comes from OpenStreetMap (see singapore.geo.js): today's lap, 19 corners. Everything below is set by
// hand: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// No real hotel, building or company is named or copied anywhere here: the landmarks are plain shapes (a big wheel,
// three towers with a long deck across their tops) and every board is one of the game's made-up brands. Corner names
// are the real ones where a corner has one (Sheares, Memorial, the two bridges); the rest are streets or numbers.
import { GEO } from './singapore.geo.js';
import { singaporeScenery } from './singapore-scenery.js';

// the light of a floodlit street at night (see lasvegas.js: the 'sun' is the glow of the floodlights from above), in
// clear weather, and under cloud, rain or snow. Warm, hazy air: the lights of the city hang in it.
const FLOODLIT = { sunEl: 66, sun: 2.4, sunColor: 0xfff3e2, hemi: 1.12, hemiSky: 0xd6dcea, hemiGround: 0x4a5044, env: 0.7, exposure: 1.08, grade: [1.03, 1.01, 1.0], sat: 1.14 };

export const SINGAPORE = {
    id: 'singapore', name: 'Singapore', title: 'Marina Bay Street Circuit', country: 'Singapore', flag: '🇸🇬',
    about: 'A hot, sticky night race through the middle of a city. Square corners between the walls, past the old buildings and under the trees, over two bridges, then along the edge of the bay with a giant wheel turning above the pits and three tall towers across the water.',
    theme: 'city', laps: 3, geo: GEO,
    time: 'night',              // always raced at night (see start in race.js: the menu offers no other time of day)
    floodlit: true,             // (the whole track is lit, so no headlight follows your car)
    // city streets: 12 m, wider on the pit straight and along the two boulevards
    width: 12,
    widths: [[4730, 250, 14], [930, 1600, 13], [3520, 4170, 13]],
    elevation: null,            // reclaimed land beside the bay: flat
    tightWalls: true,           // a street circuit: the camera stays between the walls, and the rivals queue instead of barging
    heliHeight: 48,             // (the helicopter camera in replays flies above the floodlights and the trees)
    roadFar: 1000,              // (far-off road is deep in the hazy night air: more than 1000 m away it is not drawn. See track.js)
    // between the road and the wall: a metre of asphalt, concrete blocks and a catch fence
    runoff: { w: 1.1, surface: 'asphalt', barrier: 'concrete', fence: true },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: 1, at: 36.5 },
    zones: [
        // the pit straight: the pit wall on the left
        { from: 4720, to: 230, side: 'L', w: 1.2, fence: false },
        // Sheares: left, right and a long left. An escape road straight ahead at the first part
        { from: 190, to: 322, side: 'R', w: 9, tyres: true, blend: 32 },
        { from: 262, to: 320, side: 'L', w: 2.2, blend: 10 },
        { from: 322, to: 398, side: 'R', w: 2.2, blend: 10 },
        { from: 330, to: 400, side: 'L', w: 4, tyres: true, blend: 16 },
        { from: 404, to: 510, side: 'L', w: 2.2, blend: 12 },
        { from: 410, to: 520, side: 'R', w: 5, tyres: true, blend: 20 },
        // turn five, onto Raffles Boulevard
        { from: 730, to: 915, side: 'L', w: 7, tyres: true, blend: 28 },
        { from: 790, to: 912, side: 'R', w: 2.2, blend: 12 },
        // Memorial Corner (turn seven): a square left at the end of the fastest part of the lap
        { from: 1570, to: 1692, side: 'R', w: 9, tyres: true, blend: 32 },
        { from: 1650, to: 1690, side: 'L', w: 2.2, blend: 10 },
        // turn eight (right) and turn nine (left)
        { from: 1800, to: 1908, side: 'L', w: 7, tyres: true, blend: 26 },
        { from: 1866, to: 1906, side: 'R', w: 2.2, blend: 10 },
        { from: 1990, to: 2142, side: 'R', w: 7, tyres: true, blend: 26 },
        { from: 2054, to: 2140, side: 'L', w: 2.2, blend: 10 },
        // turn ten, at the end of St Andrew's Road
        { from: 2440, to: 2558, side: 'R', w: 8, tyres: true, blend: 28 },
        { from: 2510, to: 2556, side: 'L', w: 2.2, blend: 10 },
        // the hairpin after the first bridge: the slowest corner on the lap
        { from: 2850, to: 2954, side: 'R', w: 6, tyres: true, blend: 22 },
        { from: 2902, to: 2952, side: 'L', w: 2.4, blend: 10 },
        // turn fourteen, at the end of the second bridge
        { from: 3400, to: 3494, side: 'L', w: 7, tyres: true, blend: 24 },
        { from: 3456, to: 3492, side: 'R', w: 2.2, blend: 10 },
        // turns sixteen and seventeen: right, then left, beside the bay
        { from: 4120, to: 4258, side: 'L', w: 7, tyres: true, blend: 26 },
        { from: 4190, to: 4256, side: 'R', w: 2.2, blend: 10 },
        { from: 4258, to: 4332, side: 'L', w: 2.2, blend: 10 },
        { from: 4262, to: 4340, side: 'R', w: 4, tyres: true, blend: 16 },
        // the last two corners, round the foot of the big wheel
        { from: 4500, to: 4612, side: 'R', w: 7, tyres: true, blend: 26 },
        { from: 4560, to: 4610, side: 'L', w: 2.2, blend: 10 },
        { from: 4656, to: 4712, side: 'L', w: 2.2, blend: 10 }
    ],
    // corner names, shown as you reach them
    corners: [[240, 'Sheares'], [560, 'Republic Boulevard'], [790, 'Turn Five'], [1000, 'Raffles Boulevard'], [1620, 'Memorial Corner'], [1850, 'Turn Eight'], [2040, 'Turn Nine'],
              [2230, "St Andrew's Road"], [2490, 'Turn Ten'], [2670, 'Anderson Bridge'], [2880, 'The Hairpin'], [3040, 'Esplanade Bridge'], [3430, 'Turn Fourteen'], [3620, 'Raffles Avenue'],
              [4170, 'Turn Sixteen'], [4540, 'Last Corners']],
    scenery: singaporeScenery,
    // The far distance (see backdrop.js): the lights of a tall city all round, thick warm haze glowing above them, and
    // open water to the east.
    backdrop: {
        id: 'singapore', sky: 'night', haze: 0x33323c,
        looks: {
            night: { ...FLOODLIT, haze: 0x33323c, seaHaze: 0x18202a, tint: [0.74, 0.78, 0.96], hazeTop: 24, fog: [210, 1350] },
            cloudy: { ...FLOODLIT, sun: 2.2, haze: 0x403c44, seaHaze: 0x1e242e, hazeTop: 36, top: 0x1b1a22, fog: [190, 1150] },      // low cloud lit from below by the city
            rain: { ...FLOODLIT, sun: 2.0, hemi: 1.04, haze: 0x35323c, seaHaze: 0x1a1e28, hazeTop: 42, top: 0x15141c, fog: [125, 780], sat: 1.06 },
            snow: { ...FLOODLIT, sun: 2.0, haze: 0x585462, seaHaze: 0x2c2e3a, hazeTop: 42, top: 0x2a2832, fog: [110, 700], sat: 1.0 }
        },
        horizon: { top: 9, bottom: -3, hazeTop: 1.3, hazeStrength: 0.55, layers: [
            { kind: 'skyline', from: 150, to: 60, height: 2.6, count: 460, seed: 23, colour: 0x2a2c36, haze: 0.3, fade: 16 },                       // the city, on every side but the east
            { kind: 'skyline', from: 190, to: 300, height: 5.6, count: 120, seed: 6, colour: 0x24262f, haze: 0.2, wide: 1.4, fade: 26 },            // the tall towers of the business district, across the river
            { kind: 'sea', from: 62, to: 148 }
        ] }
    }
};
