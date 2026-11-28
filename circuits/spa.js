// Formula for Victory: SPA (the Circuit de Spa-Francorchamps, Belgium). 7.004 km, raced clockwise: the longest lap in
// the game, through the pine forests of the Ardennes hills. Round the La Source hairpin straight after the start, down
// the hill, through Eau Rouge and up the steep climb of Raidillon, on up the long Kemmel Straight to the top of the
// circuit at Les Combes, then all the way down through Pouhon and the fast sweeps to Stavelot, and back up through
// Blanchimont to the chicane.
// The centre line comes from OpenStreetMap (see spa.geo.js). Everything below is set by hand to match the real place:
// distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Corner names are the real ones, except the right-hander after Campus, which is really named after a racing driver
// (this game names no real driver): here it goes by the old name of that part of the lap, Stavelot. No real company
// is named anywhere: every board is one of the game's made-up brands.
import { GEO } from './spa.geo.js';
import { spaScenery } from './spa-scenery.js';

export const SPA = {
    id: 'spa', name: 'Spa', title: 'Circuit de Spa-Francorchamps', country: 'Belgium', flag: '🇧🇪',
    about: 'The longest lap in the game, through the pine forests of the Belgian hills. Round the La Source hairpin, down the hill and up the steep climb of Eau Rouge and Raidillon, flat out up the Kemmel Straight to the top of the circuit, then all the way down again through Pouhon and Blanchimont. It is famous for rain, but here the car grips just the same.',
    theme: 'forest', laps: 3, geo: GEO,
    // the road: 12 m wide, wider on the start straight and up the Kemmel Straight, narrower through the chicane
    width: 12,
    widths: [[6740, 200, 14], [1230, 2230, 13], [6590, 6730, 10.5]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand from the circuit's well-known profile (about 100 m from its lowest point, at Stavelot, to its highest, at
    // Les Combes), measured from a little below the lowest point. They are close, not surveyed. From the start the road
    // rises a touch to La Source, drops 35 m to Eau Rouge, climbs 40 m in 270 m up Raidillon (the steepest hill in the
    // game), carries on up the Kemmel Straight to Les Combes, then runs downhill for nearly three kilometres through
    // Bruxelles, Pouhon and Fagnes to Stavelot, and climbs back through Blanchimont to the chicane.
    elevation: [[0, 52], [250, 55], [330, 53], [600, 38], [850, 20], [930, 18], [1000, 24], [1100, 44], [1200, 58], [1400, 70], [1800, 88], [2250, 107], [2350, 108],
                [2500, 104], [2600, 101], [2860, 90], [3040, 78], [3230, 66], [3450, 50], [3660, 36], [4030, 26], [4330, 19], [4600, 12], [4800, 7], [5000, 4],
                [5130, 4], [5400, 9], [5700, 17], [6050, 31], [6400, 43], [6600, 48], [6720, 50]],
    heliHeight: 34,
    roadFar: 1100,              // (a section of road more than 1100 m away is deep in the haze: it is not drawn. See track.js)
    // between the road and the wall: grass 9 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the start straight: the pit wall on the right, the grandstand behind a fence on the left
        { from: 6740, to: 190, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 6760, to: 170, side: 'L', w: 5, fence: true },
        // La Source: a wide asphalt run-off all round the outside of the hairpin, a narrow verge inside
        { from: 180, to: 400, side: 'L', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 45 },
        { from: 210, to: 340, side: 'R', w: 5 },
        // down the hill past the old pits: a wall on the right
        { from: 420, to: 820, side: 'R', w: 4, barrier: 'concrete', blend: 30 },
        // Eau Rouge and Raidillon: asphalt on the outside of each part, and gravel at the top
        { from: 860, to: 990, side: 'R', w: 16, surface: 'asphalt', tyres: true, blend: 30 },
        { from: 990, to: 1130, side: 'L', w: 20, surface: 'asphalt', tyres: true, fence: true, blend: 30 },
        { from: 1130, to: 1250, side: 'R', w: 16, surface: 'gravel', tyres: true, blend: 30 },
        // Les Combes (right, left) and Malmedy (right): the hardest braking on the lap, at the top of the hill
        { from: 2180, to: 2360, side: 'L', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 50 },
        { from: 2350, to: 2450, side: 'R', w: 18, surface: 'gravel', tyres: true, blend: 30 },
        { from: 2480, to: 2620, side: 'L', w: 18, surface: 'gravel', tyres: true, blend: 30 },
        // Bruxelles: the long downhill right-hander, gravel all round the outside
        { from: 2800, to: 3070, side: 'L', w: 26, surface: 'gravel', tyres: true, fence: true, blend: 40 },
        { from: 2880, to: 3030, side: 'R', w: 6 },
        { from: 3120, to: 3260, side: 'R', w: 18, surface: 'gravel', tyres: true, blend: 30 },
        // Pouhon: the fast double left, with a huge asphalt run-off outside
        { from: 3620, to: 4070, side: 'R', w: 34, surface: 'asphalt', tyres: true, fence: true, blend: 60 },
        // Fagnes: right, then left
        { from: 4300, to: 4490, side: 'L', w: 20, surface: 'gravel', tyres: true, blend: 36 },
        { from: 4480, to: 4640, side: 'R', w: 20, surface: 'gravel', tyres: true, blend: 36 },
        // Campus and Stavelot: two right-handers at the bottom of the circuit
        { from: 4750, to: 4920, side: 'L', w: 24, surface: 'asphalt', tyres: true, fence: true, blend: 40 },
        { from: 4970, to: 5160, side: 'L', w: 18, surface: 'gravel', tyres: true, blend: 36 },
        // Blanchimont: flat out, asphalt outside
        { from: 5960, to: 6170, side: 'R', w: 22, surface: 'asphalt', tyres: true, fence: true, blend: 40 },
        // the chicane: right then left. An escape road straight ahead, asphalt on the way out
        { from: 6500, to: 6660, side: 'L', w: 22, surface: 'asphalt', tyres: true, blend: 40 },
        { from: 6650, to: 6740, side: 'R', w: 12, surface: 'asphalt', blend: 22 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[220, 'La Source'], [850, 'Eau Rouge'], [1000, 'Raidillon'], [1300, 'Kemmel Straight'], [2230, 'Les Combes'], [2490, 'Malmedy'], [2830, 'Bruxelles'],
              [3120, "Speaker's Corner"], [3620, 'Pouhon'], [4290, 'Fagnes'], [4760, 'Campus'], [4960, 'Stavelot'], [5940, 'Blanchimont'], [6560, 'The Chicane']],
    scenery: spaScenery,
    // The far distance (see backdrop.js): dark wooded hills all round under a soft northern sky, with higher blue
    // hills behind them.
    backdrop: {
        id: 'spa', sky: 'airfield', haze: 0xc6d5dc,
        looks: { sunny: { tint: [1.14, 1.26, 1.5], skySat: 1.3, hazeTop: 9, sunEl: 42, sun: 2.7, sunColor: 0xfff1dc, hemi: 0.82, hemiSky: 0xc8dcee, hemiGround: 0x4c5c3a, fog: [280, 1500], grade: [0.99, 1.01, 1.0], sat: 1.08 } },
        horizon: { top: 9, bottom: -3, hazeTop: 2.2, hazeStrength: 0.75, layers: [
            { kind: 'ridge', height: 4.4, freq: 3, seed: 31, colour: 0x7890a6, haze: 0.6, sharp: 1.2, floor: 0.35, facets: 0.3 },      // the high Ardennes, blue with distance
            { kind: 'ridge', height: 3.4, freq: 5, seed: 12, colour: 0x4f7460, haze: 0.42, floor: 0.45, facets: 0.3 },                // rounded wooded hills all the way round
            { kind: 'trees', height: 2.5, freq: 9, seed: 4, colour: 0x2f5637, haze: 0.26, floor: 0.55, crown: 0.16 },                  // far pine woods
            { kind: 'trees', height: 1.6, freq: 15, seed: 17, colour: 0x244a2c, haze: 0.14, floor: 0.6, crown: 0.2 }                   // nearer pine woods
        ] }
    }
};
