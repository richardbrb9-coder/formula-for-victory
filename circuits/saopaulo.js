// Formula for Victory: SÃO PAULO (the Autódromo de Interlagos, Brazil). 4.309 km, raced ANTICLOCKWISE: a short, busy
// lap in a natural bowl on the edge of the city. Downhill through the S straight after the start, round the Curva do
// Sol, along the Reta Oposta and down to the lake, then up and down through the twisty infield, down the Mergulho to
// Junção at the bottom of the bowl, and all the way back up the long curving climb to the line.
// The centre line comes from OpenStreetMap (see saopaulo.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Corner names are the real ones, except the S after the start, which is really named after a racing driver (this game
// names no real driver), so here it is plainly 'The S'. No real company is named anywhere: every board is one of the
// game's made-up brands.
import { GEO } from './saopaulo.geo.js';
import { saopauloScenery } from './saopaulo-scenery.js';

export const SAOPAULO = {
    id: 'saopaulo', name: 'São Paulo', title: 'Autódromo de Interlagos', country: 'Brazil', flag: '🇧🇷',
    about: 'A short, hilly lap in a bowl on the edge of a giant city, raced anticlockwise. Downhill through the S straight after the start, along the back straight and down to the lake, up and down through the twisty infield, then all the way back up the long curving climb to the line. It is famous for sudden rain, but here the car grips just the same.',
    theme: 'forest', laps: 3, geo: GEO,
    // the road: 12 m wide, wider along the start straight
    width: 12,
    widths: [[4000, 240, 14]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand from the circuit's well-known profile (about 43 m from its lowest point, at Junção, to its highest, at the
    // first corner), measured from a little below the lowest point. They are close, not surveyed. The start straight is
    // at the top. The S plunges downhill, the road keeps falling gently along the Reta Oposta and down the Descida do
    // Lago to the lake, climbs to Ferradura and Laranjinha, dips to Pinheirinho, rises to Bico de Pato, dives down the
    // Mergulho to Junção, and then climbs for a whole kilometre, curving left all the way, back up to the line.
    elevation: [[0, 46], [230, 47], [300, 44.5], [400, 38.5], [480, 35.5], [600, 33], [760, 31], [1000, 25], [1330, 18], [1450, 13], [1640, 8], [1800, 10],
                [1960, 18], [2170, 24], [2260, 25], [2380, 21], [2520, 17], [2700, 22], [2790, 24], [2900, 19], [3040, 10], [3200, 5], [3270, 4], [3400, 8],
                [3560, 15], [3700, 23], [3900, 33], [4100, 42], [4250, 45.5]],
    heliHeight: 32,
    // between the road and the wall: grass 9 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: 1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the left, the long grandstand behind a fence on the right
        { from: 4010, to: 215, side: 'L', w: 3, barrier: 'concrete', fence: true },
        { from: 4040, to: 200, side: 'R', w: 5, fence: true },
        // The S: left and downhill (a big asphalt run-off outside), then right, then...
        { from: 205, to: 400, side: 'R', w: 26, surface: 'asphalt', tyres: true, fence: true, blend: 40 },
        { from: 250, to: 360, side: 'L', w: 5 },
        { from: 385, to: 480, side: 'L', w: 15, surface: 'asphalt', tyres: true, blend: 26 },
        // ...the Curva do Sol, a long left that never seems to end
        { from: 490, to: 770, side: 'R', w: 18, surface: 'asphalt', tyres: true, fence: true, blend: 40 },
        // the Descida do Lago: two left-handers, downhill to the lake. The hardest braking on the lap
        { from: 1240, to: 1460, side: 'R', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 50 },
        { from: 1490, to: 1670, side: 'R', w: 20, surface: 'gravel', tyres: true, blend: 36 },
        // Ferradura (the horseshoe): a long double right, uphill
        { from: 1930, to: 2190, side: 'L', w: 24, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 1990, to: 2140, side: 'R', w: 6 },
        // Laranjinha (right) and Pinheirinho (a tight left)
        { from: 2225, to: 2370, side: 'L', w: 16, surface: 'gravel', tyres: true, blend: 28 },
        { from: 2270, to: 2345, side: 'R', w: 5 },
        { from: 2365, to: 2540, side: 'R', w: 16, surface: 'gravel', tyres: true, blend: 28 },
        { from: 2400, to: 2500, side: 'L', w: 5 },
        // Bico de Pato (the duck's bill): the slowest corner, a tight right
        { from: 2650, to: 2800, side: 'L', w: 14, surface: 'asphalt', tyres: true, blend: 28 },
        { from: 2695, to: 2775, side: 'R', w: 5 },
        // Mergulho (the dive): a fast left, plunging downhill
        { from: 2840, to: 3050, side: 'R', w: 18, surface: 'gravel', tyres: true, blend: 40 },
        // Junção, at the bottom of the bowl: get it right, because the climb to the line starts here
        { from: 3140, to: 3300, side: 'R', w: 26, surface: 'asphalt', tyres: true, fence: true, blend: 40 },
        { from: 3205, to: 3265, side: 'L', w: 5 },
        // the climb (Café, Subida dos Boxes, Arquibancadas): flat out between the walls, curving left all the way up
        { from: 3420, to: 4010, side: 'B', w: 5, barrier: 'concrete', fence: true, blend: 40 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[235, 'The S'], [480, 'Curva do Sol'], [800, 'Reta Oposta'], [1310, 'Descida do Lago'], [1940, 'Ferradura'], [2230, 'Laranjinha'], [2375, 'Pinheirinho'],
              [2655, 'Bico de Pato'], [2840, 'Mergulho'], [3175, 'Junção'], [3340, 'Café'], [3560, 'Subida dos Boxes'], [3880, 'Arquibancadas']],
    scenery: saopauloScenery,
    // The far distance (see backdrop.js): a huge city all the way round under a warm, hazy sky. Towers stand along the
    // whole horizon, with low green hills behind them to the south.
    backdrop: {
        id: 'saopaulo', sky: 'riviera', haze: 0xd8dcd6,
        looks: { sunny: { tint: [1.28, 1.34, 1.5], hazeTop: 9, sunEl: 48, sun: 3.0, sunColor: 0xfff0d6, hemi: 0.8, hemiSky: 0xc8dcf2, hemiGround: 0x6a6a4c, fog: [270, 1450], grade: [1.03, 1.01, 0.96], sat: 1.12 } },
        horizon: { top: 9, bottom: -3, hazeTop: 2.2, hazeStrength: 0.7, layers: [
            { kind: 'ridge', from: 100, to: 290, height: 3.2, freq: 3, seed: 14, colour: 0x7f97a0, haze: 0.6, floor: 0.4, facets: 0.2 },      // low hills far to the south, blue with distance
            { kind: 'skyline', height: 3.6, count: 150, colour: 0xa9b2bb, wide: 1.0 },                                                 // the city: towers all the way round
            { kind: 'trees', height: 1.1, freq: 13, seed: 6, colour: 0x3b6a3c, haze: 0.2, floor: 0.5, crown: 0.16 }                      // the tops of the nearer trees
        ] }
    }
};
