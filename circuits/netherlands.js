// Formula for Victory: THE NETHERLANDS (the circuit in the sand dunes beside the North Sea). 4.259 km, raced clockwise:
// a narrow, twisty, old-fashioned lap that rises and falls with the dunes. A short run from the line to the wide
// right-hand hairpin of Turn 1; a quick right at Turn 2 and straight into Turn 3, The Banked Hairpin, which climbs
// round a dune; over the top of the dunes and down through the fast bends to the far end of the lap; back up to the
// tight Turns 9 and 10; a curving back straight down to the chicane; and The Final Bend, the long right of Turn 14
// that slings the cars on to the main straight. Fourteen corners.
// The centre line comes from OpenStreetMap (see netherlands.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// THE TWO BANKED CORNERS ARE FLAT HERE. At the real circuit Turn 3 and Turn 14 are tilted steeply, like the side of a
// bowl. This game's road is always level from one edge to the other (it only goes up and down along its length), so
// both corners keep their real shape and their real climb, but with no tilt. What makes them special is what stands
// round them: a tall concrete wall round the outside, and grandstands packed up the dunes above it.
// Names: the corners go by their numbers, with a few plain words for the best-known parts. The circuit goes by the
// name of its country. No real company is named anywhere: every board is one of the game's made-up brands.
import { GEO } from './netherlands.geo.js';
import { netherlandsScenery } from './netherlands-scenery.js';

export const NETHERLANDS = {
    id: 'netherlands', name: 'Netherlands', title: 'Dutch Dunes Circuit', country: 'Netherlands', flag: '🇳🇱',
    about: 'Race up and down the sand dunes right beside the sea! This lap is short, narrow and twisty, and it never stays level for long: the road climbs over the dunes and dives down between them, with pale grass and sand on every side. From the high parts you can see the beach and the grey-green waves. The grandstands are built up the sides of the dunes, and they are packed with a huge crowd dressed in orange. Two corners here are famous: Turn 3, The Banked Hairpin, and Turn 14, The Final Bend. At the real circuit they are tilted over like the side of a bowl. In this game they are flat, but they have the same shape, so they are still great fun. There is not much room to overtake, so be brave on the brakes into Turn 1!',
    theme: 'coast', laps: 3, geo: GEO,
    roadFar: 1000,              // (the lap folds back on itself among the dunes, so far-off road is often in view: more than 1000 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 12 m wide (it is a narrow circuit), wider along the main straight
    width: 12,
    widths: [[3830, 170, 14]],
    // The height of the road in metres above the sea: [metres round the lap, height]. The map carries no heights, so
    // these are set by hand from the lie of the place (about 12 m from the lowest part, at the far end of the lap, to
    // the top of the dunes after Turn 3). They are close, not surveyed. The main straight is nearly level. The road
    // rises through Turn 1, dips, then climbs all the way round Turn 3 and on to the top of the dunes; it rolls down
    // through Turns 5 and 6 and drops away through the fast Turn 7 to the lowest part of the lap at Turn 8; it climbs
    // again to Turns 9 and 10, runs downhill along the back straight to the chicane, and stays low round the last
    // two corners. (Along the lap only: the road is never tilted from side to side, not even in the two corners
    // that are banked at the real place.)
    elevation: [[0, 6], [190, 6.5], [260, 7.5], [330, 7], [450, 5.5], [560, 6], [660, 7], [730, 9.5], [800, 12.5], [950, 15.5], [1050, 15], [1150, 12.5], [1300, 10.5],
                [1470, 10.5], [1560, 8], [1680, 5], [1800, 3.5], [1900, 3], [2020, 4], [2120, 6.5], [2200, 9.5], [2300, 12.5], [2400, 14.5], [2480, 14.5], [2600, 12.5],
                [2750, 9], [2900, 6], [2980, 5], [3080, 4.5], [3200, 4], [3400, 3.5], [3520, 4], [3650, 5], [3790, 6], [4100, 6]],
    heliHeight: 44,             // (the helicopter camera in replays flies above the dunes and the grandstands built up them)
    // between the road and the wall: grass 8 m wide with a steel barrier, unless a zone below says otherwise
    runoff: { w: 8, surface: 'grass', barrier: 'steel' },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the main straight: the pit wall on the right, the main grandstand behind a fence on the left
        { from: 4130, to: 150, side: 'R', w: 3, barrier: 'concrete', fence: true },
        { from: 3850, to: 150, side: 'L', w: 5, fence: true },
        // Turn 1: the wide right-hand hairpin at the end of the straight, with a big trap of gravel round the outside
        { from: 140, to: 345, side: 'L', w: 30, surface: 'gravel', tyres: true, blend: 55 },
        { from: 215, to: 305, side: 'R', w: 5 },
        // Turn 2: the quick right before the hairpin
        { from: 540, to: 640, side: 'L', w: 14, surface: 'gravel', blend: 28 },
        // Turn 3, The Banked Hairpin (flat in this game): the left-hander that climbs round a dune. The pits are just
        // behind it, so there is only a strip of asphalt and a tall wall round the outside
        { from: 655, to: 815, side: 'R', w: 11, surface: 'asphalt', barrier: 'concrete', fence: true, tyres: true, blend: 26 },
        { from: 690, to: 770, side: 'L', w: 5 },
        // over the top of the dunes: the back straight comes past close by on the right from here to Turn 6
        { from: 1035, to: 1270, side: 'R', w: 6.5, blend: 30 },
        // Turn 6: the right that follows
        { from: 1250, to: 1370, side: 'L', w: 14, surface: 'gravel', blend: 30 },
        // Turn 7: the very fast right, downhill
        { from: 1455, to: 1735, side: 'L', w: 28, surface: 'gravel', tyres: true, blend: 50 },
        { from: 1520, to: 1660, side: 'R', w: 6 },
        // Turn 8: the sharp right at the far end of the lap
        { from: 1860, to: 1975, side: 'L', w: 22, surface: 'gravel', tyres: true, blend: 32 },
        // Turn 9: the tight right, uphill
        { from: 2075, to: 2235, side: 'L', w: 20, surface: 'gravel', tyres: true, blend: 32 },
        { from: 2125, to: 2190, side: 'R', w: 5 },
        // Turn 10: the left at the top of the climb
        { from: 2300, to: 2495, side: 'R', w: 22, surface: 'gravel', tyres: true, blend: 36 },
        { from: 2350, to: 2450, side: 'L', w: 5 },
        // the back straight: the road over the dunes is close by on the right
        { from: 2590, to: 2810, side: 'R', w: 6.5, blend: 30 },
        // Turns 11 and 12: the chicane at the end of the back straight, right then left
        { from: 2905, to: 3012, side: 'L', w: 18, surface: 'gravel', tyres: true, blend: 30 },
        { from: 3004, to: 3145, side: 'R', w: 16, surface: 'gravel', tyres: true, blend: 26 },
        { from: 3045, to: 3105, side: 'L', w: 5 },
        // Turn 13: the right before the last corner
        { from: 3315, to: 3485, side: 'L', w: 20, surface: 'gravel', tyres: true, blend: 36 },
        { from: 3365, to: 3440, side: 'R', w: 5 },
        // Turn 14, The Final Bend (flat in this game): the long right on to the main straight, with a strip of
        // asphalt and a tall wall all the way round the outside
        { from: 3505, to: 3840, side: 'L', w: 12, surface: 'asphalt', barrier: 'concrete', fence: true, blend: 40 },
        { from: 3560, to: 3760, side: 'R', w: 6 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[150, 'Turn 1'], [545, 'Turn 2'], [690, 'Turn 3: The Banked Hairpin'], [870, 'The Dunes: Turn 4'], [1090, 'Turn 5'], [1260, 'Turn 6'], [1470, 'Turn 7'],
              [1870, 'Turn 8'], [2090, 'Turn 9'], [2310, 'Turn 10'], [2520, 'Back Straight'], [2920, 'Turns 11 and 12'], [3330, 'Turn 13'], [3510, 'Turn 14: The Final Bend'],
              [3900, 'Main Straight']],
    scenery: netherlandsScenery,
    // The far distance (see backdrop.js): a bright, breezy day with big white clouds. The open sea, grey-green, fills
    // the western half of the horizon; on the land side, more dunes under pale grass, the roofs of the seaside town to
    // the south, and flat green country beyond.
    backdrop: {
        id: 'netherlands', sky: 'airfield', haze: 0xd3dde2, seaHaze: 0x7b9a95,
        looks: { sunny: { tint: [1.22, 1.34, 1.6], skySat: 1.5, hazeTop: 6, sunEl: 46, sun: 3.0, sunColor: 0xfff4e2, hemi: 0.95, hemiSky: 0xd2e0ee, hemiGround: 0x8c8462, fog: [340, 1750], grade: [1.0, 1.0, 1.01], sat: 1.06 } },
        horizon: { top: 9, bottom: -3, hazeTop: 1.6, hazeStrength: 0.7, layers: [
            { kind: 'clouds', base: 2.2, height: 4.6, count: 22, size: 1.7, seed: 31 },                                                              // big white clouds, all the way round
            { kind: 'ridge', from: 24, to: 200, height: 1.0, freq: 3, seed: 12, colour: 0x7d95a2, haze: 0.55, floor: 0.4, facets: 0, fade: 10 },        // flat country far inland
            { kind: 'town', from: 118, to: 200, base: 0, height: 0.5, freq: 4, seed: 44, colour: 0xa9856c, haze: 0.45, floor: 0.7, count: 110, cover: 0.85, colours: [0xb9744e, 0xc98a62, 0xe6dccb, 0x9c5f44, 0xd8cbb6], fade: 8 },   // the seaside town, to the south
            { kind: 'ridge', from: 20, to: 204, height: 1.5, freq: 9, seed: 27, colour: 0xa3a56f, haze: 0.14, floor: 0.5, facets: 0.08, scrub: 0.4, fade: 8 },   // more dunes, under pale grass
            { kind: 'sea', from: 206, to: 18 }
        ] }
    }
};
