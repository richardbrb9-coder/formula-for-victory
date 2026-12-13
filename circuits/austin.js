// Formula for Victory: AUSTIN (the circuit in the rolling ranch country south-east of the city, in Texas). 5.513 km,
// raced anticlockwise: a modern circuit built over real hills. The main straight ends in a very steep climb to Turn 1,
// a tight left-hander at the very top of the hill and the highest point of the lap. From there the road plunges down
// through Turn 2 into The Esses, Turns 3 to 6, fast sweeps one way and then the other; on through Turns 7 to 10 to the
// hairpin at Turn 11; back along a straight about 1.2 km long to the slow left of Turn 12; through The Stadium, the
// slow Turns 12 to 15 with grandstands close all round; round the long right of Turns 16 to 18, which wraps round a
// tall observation tower and an open-air theatre; and through Turns 19 and 20 on to the main straight. Twenty corners.
// The centre line comes from OpenStreetMap (see austin.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for the straights and two parts of the lap. The
// circuit goes by the name of its city. No real company is named anywhere: every board is one of the game's made-up
// brands. (The game's id for this circuit is 'austin': other circuits in the same country have ids of their own.)
import { GEO } from './austin.geo.js';
import { austinScenery } from './austin-scenery.js';

export const AUSTIN = {
    id: 'austin', name: 'Austin', title: 'Texas Hill Circuit', country: 'USA', flag: '🇺🇸',
    about: 'A big, wide circuit on rolling ranch land, under a huge blue sky on a warm, sunny autumn day. The lap starts with a giant hill: the road climbs so steeply to Turn 1 that all you can see is sky, and then turns sharp left right at the top, where you can see for miles. Then it plunges down into The Esses, fast bends that snake left and right and left again. After the hairpin at Turn 11 comes a back straight more than a kilometre long: keep your foot down, then brake hard for Turn 12, the best place to pass. The Stadium is slow and twisty, with grandstands close all round, and then one long, long right-hander sweeps round a tall white tower with a red tail. Look for the red, white and blue stripes painted beside the road, the golden grass, the oak trees and cactus, and a red barn far away across the fields.',
    theme: 'forest', laps: 3, geo: GEO,
    roadFar: 1000,              // (the lap folds back on itself, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 13 m wide, wider along the main straight, wider still up the hill and round Turn 1, and wider along
    // the back straight
    width: 13,
    widths: [[5250, 400, 15], [400, 620, 17], [2540, 3600, 15]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set by
    // hand from the lie of the place (about 40 m from the lowest point, at Turn 20, to the top of the hill at Turn 1).
    // They are close, not surveyed. The main straight rises gently past the pits, then very steeply over its last
    // 250 m to Turn 1. The road drops away through Turn 2 and on down through The Esses, rises to a crest at Turn 9,
    // falls to the Turn 11 hairpin, dips along the back straight and rises again to Turn 12, runs nearly level
    // through The Stadium, rises a little round Turns 16 to 18, and falls through Turn 19 to Turn 20.
    elevation: [[0, 5.5], [130, 7], [220, 9.5], [300, 16], [380, 26], [450, 35], [500, 40], [530, 41], [570, 39.5], [650, 34], [750, 28], [850, 23.5], [950, 20.5], [1050, 19],
                [1200, 17.5], [1350, 16], [1500, 14.5], [1600, 15], [1700, 13.5], [1780, 14], [1850, 16.5], [1950, 16], [2050, 14], [2200, 11], [2350, 9], [2440, 10],
                [2520, 9.5], [2700, 7], [2950, 4], [3200, 4.5], [3450, 7], [3620, 9.5], [3700, 9], [3850, 7.5], [4000, 6.5], [4160, 6], [4300, 7.5], [4450, 9.5],
                [4600, 10], [4750, 8.5], [4900, 6], [5000, 4], [5100, 2.2], [5200, 1], [5300, 2.5], [5400, 4]],
    heliHeight: 34,
    // between the road and the wall: grass 9 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 9, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: 1, at: 36.5 },
    zones: [
        // the main straight: the pit wall on the left, the long main grandstand behind a fence on the right
        { from: 5275, to: 240, side: 'L', w: 3, barrier: 'concrete', fence: true },
        { from: 5265, to: 300, side: 'R', w: 5, fence: true },
        // Turn 1: the tight left at the top of the hill. A very wide apron of asphalt, painted in stripes, straight
        // ahead and right round the outside
        { from: 400, to: 610, side: 'R', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 60 },
        { from: 480, to: 565, side: 'L', w: 5, blend: 40 },
        // Turn 2: the fast right on the way down the hill
        { from: 690, to: 880, side: 'L', w: 22, surface: 'asphalt', blend: 45 },
        { from: 730, to: 840, side: 'R', w: 6 },
        // The Esses, Turns 3 to 6: left, right, left, and a long right that tightens. Striped asphalt outside the lefts,
        // gravel outside the rights
        { from: 985, to: 1085, side: 'R', w: 16, surface: 'asphalt', blend: 30 },
        { from: 1100, to: 1180, side: 'L', w: 16, surface: 'gravel', blend: 24 },
        { from: 1190, to: 1285, side: 'R', w: 16, surface: 'asphalt', blend: 24 },
        { from: 1305, to: 1520, side: 'L', w: 22, surface: 'gravel', blend: 36 },
        // Turns 7 to 9: left, a longer right, and a sharp left over a crest
        { from: 1575, to: 1670, side: 'R', w: 18, surface: 'asphalt', blend: 28 },
        { from: 1705, to: 1825, side: 'L', w: 18, surface: 'gravel', blend: 26 },
        { from: 1832, to: 1920, side: 'R', w: 20, surface: 'asphalt', blend: 28 },
        // Turn 10: only a kink to the left, downhill
        { from: 2015, to: 2105, side: 'R', w: 14, blend: 30 },
        // Turn 11: the hairpin at the far end of the lap, with striped asphalt right round the outside
        { from: 2340, to: 2545, side: 'R', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 60 },
        { from: 2425, to: 2500, side: 'L', w: 5 },
        // Turn 12: the slow left at the end of the back straight, the hardest stop on the lap
        { from: 3540, to: 3725, side: 'R', w: 30, surface: 'asphalt', tyres: true, fence: true, blend: 60 },
        { from: 3615, to: 3680, side: 'L', w: 5 },
        // The Stadium, Turns 13 to 15: two slow rights, then a long left that tightens to a hairpin
        { from: 3835, to: 3925, side: 'L', w: 15, surface: 'gravel', tyres: true, blend: 22 },
        { from: 3940, to: 4030, side: 'L', w: 14, surface: 'asphalt', blend: 22 },
        { from: 4050, to: 4215, side: 'R', w: 22, surface: 'asphalt', tyres: true, blend: 34 },
        { from: 4125, to: 4190, side: 'L', w: 5 },
        // Turns 16 to 18: one long right with three apexes, round the tower. Striped asphalt all the way round the
        // outside
        { from: 4335, to: 4740, side: 'L', w: 24, surface: 'asphalt', blend: 50 },
        { from: 4390, to: 4690, side: 'R', w: 6 },
        // Turn 19: the downhill left
        { from: 4850, to: 4990, side: 'R', w: 24, surface: 'asphalt', tyres: true, blend: 45 },
        { from: 4900, to: 4950, side: 'L', w: 5 },
        // Turn 20: the last corner, a slow left on to the main straight
        { from: 5110, to: 5262, side: 'R', w: 24, surface: 'asphalt', tyres: true, blend: 45 },
        { from: 5185, to: 5240, side: 'L', w: 5 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[410, 'Turn 1'], [700, 'Turn 2'], [970, 'The Esses: Turns 3 to 6'], [1560, 'Turn 7'], [1700, 'Turn 8'], [1840, 'Turn 9'], [2010, 'Turn 10'], [2380, 'Turn 11'],
              [2540, 'Back Straight'], [3580, 'Turn 12'], [3730, 'The Stadium'], [3880, 'Turns 13 and 14'], [4040, 'Turn 15'], [4320, 'Turns 16 to 18'], [4870, 'Turn 19'],
              [5140, 'Turn 20'], [5290, 'Main Straight']],
    scenery: austinScenery,
    // The far distance (see backdrop.js): rolling ranch country that runs away to a flat horizon under a big, clear
    // blue autumn sky, with a few small clouds. Low golden rises, dark lines of oak trees, and nothing tall anywhere.
    backdrop: {
        id: 'austin', sky: 'riviera', haze: 0xe3ddd0,
        looks: { sunny: { tint: [1.22, 1.34, 1.6], skySat: 1.35, hazeTop: 7, sunEl: 44, sun: 3.4, sunColor: 0xffedcc, hemi: 0.92, hemiSky: 0xcfe0f2, hemiGround: 0x8f7a4c, fog: [340, 1800], grade: [1.04, 1.01, 0.95], sat: 1.1 } },
        horizon: { top: 9, bottom: -3, hazeTop: 2.0, hazeStrength: 0.74, layers: [
            { kind: 'clouds', base: 3.2, height: 3.4, count: 9, size: 0.8, seed: 19 },                                                                    // a few small fair-weather clouds
            { kind: 'ridge', height: 0.9, freq: 2, seed: 41, colour: 0x8494a6, haze: 0.5, floor: 0.55, facets: 0 },                                       // the far edge of the plain, blue with distance
            { kind: 'ridge', height: 1.25, freq: 4, seed: 23, colour: 0xb09a5e, haze: 0.34, floor: 0.5, facets: 0.1, scrub: 0.5, scrubColour: 0x4a5a34 },  // low golden rises, dotted with oaks
            { kind: 'fields', height: 0.75, freq: 3, seed: 37, rows: 2, haze: 0.3, floor: 0.6, crown: 0.1, colours: [0xd2b76a, 0xc4a85e, 0xb9a868, 0xa9a05c, 0xdcc47c, 0x9c9a58], hedge: 0x4c5c36 },   // dry pasture, fenced into big paddocks
            { kind: 'trees', height: 0.5, freq: 11, seed: 9, colour: 0x4d6038, haze: 0.18, floor: 0.4, crown: 0.14 }                                      // the nearest lines of oaks
        ] }
    }
};
