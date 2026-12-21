// Formula for Victory: MADRID (a brand-new circuit round the giant exhibition halls on the north-east edge of the
// capital of Spain, half of it city streets and half of it new race track). About 5.4 km, raced clockwise, twenty-two
// corners. West along the Main Straight, on the road south of the halls, to the tight left and right of Turns 1 and
// 2; through the gentle Turn 3 on to The Avenue, a wide street up the western side of the halls, flat out for most of
// a kilometre; left, right, left round a roundabout at Turns 4, 5 and 6 and under the motorway; up the valley
// through Turns 7 to 11, climbing all the way; round Turn 12, The Banked Bowl, a huge right-hander that turns the
// cars right round at the top of the hill; back down past The Park and its lake through Turns 13 to 17; under the
// motorway again; then The Halls: east along their northern side, south between the car parks, a hairpin at Turn 20,
// and round the outside of the eastern hall by Turns 21 and 22 on to the Main Straight.
// The centre line comes from OpenStreetMap (see madrid.geo.js: the stretches mapped as race track, joined along the
// public and service roads the lap uses). Everything below is set by hand to match the real place: distances are
// metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// THE BANKED BOWL IS FLAT HERE. At the real circuit Turn 12 is tilted steeply, like the side of a bowl. This game's
// road is always level from one edge to the other (it only goes up and down along its length), so the corner keeps
// its real shape and its real climb, but with no tilt. What makes it special is what stands round it: a tall wall
// in Spain's red and yellow round the outside, and a great curved bank of grandstands above it.
// Names: the corners go by their numbers, with a few plain words for parts of the lap. The circuit goes by the name
// of its city. No real company, team, person or building is named anywhere: every board is one of the game's
// made-up brands, and the halls, the towers on the skyline and the aeroplanes are plain shapes with nothing written
// on them.
import { GEO } from './madrid.geo.js';
import { madridScenery } from './madrid-scenery.js';

export const MADRID = {
    id: 'madrid', name: 'Madrid', title: 'Madrid Expo Circuit', country: 'Spain', flag: '🇪🇸',
    about: 'A brand-new track in the capital city of Spain! Half of it is city streets and half of it is new race track, and it goes all the way round a set of giant exhibition halls: long, low buildings so big that you could park aeroplanes inside them. A big airport is just next door, so look up: white passenger planes fly slowly overhead on their way in to land. Brake hard for the tight Turns 1 and 2, go flat out up The Avenue, duck under the motorway and climb the hill to Turn 12, The Banked Bowl: a huge corner that turns you right round, with a great curved wall of grandstands in red and yellow, the colours of Spain. At the real circuit that corner is tilted over like the side of a bowl. In this game it is flat, but it has the same shape, so it is still great fun. Then it is back down past the park and its lake, and round the halls to the finish.',
    theme: 'park', laps: 3, geo: GEO,
    roadFar: 1100,              // (the two halves of the lap run side by side up the valley, so far-off road is often in view: more than 1100 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 13 m wide, wider along the Main Straight past the pits
    width: 13,
    widths: [[5130, 290, 15]],
    // The height of the road in metres: [metres round the lap, height]. The map carries no heights, so these are set
    // by hand from the lie of the place (about 18 m from the lowest part, under the motorway, to the top of The
    // Banked Bowl). They are close, not surveyed. The halls stand on level ground, and The Avenue rises very gently.
    // The road dips to pass under the motorway, climbs all the way up the valley to the bowl, which is highest half
    // way round, comes down again past the park, and dips under the motorway a second time. (Along the lap only: the
    // road is never tilted from side to side, not even in the corner that is banked at the real place.)
    elevation: [[0, 6], [280, 6], [540, 6.5], [900, 7.5], [1300, 8.5], [1420, 7.6], [1500, 5.4], [1570, 5.2], [1700, 7], [1800, 9.5], [1950, 13], [2100, 17], [2250, 20],
                [2370, 21.5], [2600, 23], [2840, 21], [3000, 18.5], [3130, 16], [3250, 14.5], [3400, 12.5], [3550, 11], [3700, 9.5], [3830, 7.5], [3930, 5.2], [4010, 5],
                [4100, 6], [4250, 7], [4600, 7], [5080, 6.2], [5400, 6]],
    heliHeight: 46,             // (the helicopter camera in replays flies above the halls, the motorway and the grandstands round the bowl)
    // between the road and the wall: four metres of asphalt, then concrete blocks with a catch fence on top, as on a
    // street circuit, unless a zone below says otherwise
    runoff: { w: 4, surface: 'asphalt', barrier: 'concrete', fence: true },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: -1, at: 36.5 },
    zones: [
        // the new race track, from the foot of the valley to the second pass under the motorway: grass beside the
        // road and a steel barrier, as at a permanent circuit (the corners below add their gravel)
        { from: 1930, to: 3850, side: 'B', w: 7, surface: 'grass', barrier: 'steel', fence: false, blend: 40 },
        // the Main Straight: the pit wall on the right, as far as the pit lane runs
        { from: 5165, to: 262, side: 'R', w: 3 },
        // Turn 1: the tight left at the end of the Main Straight, with an escape road straight ahead
        { from: 240, to: 322, side: 'R', w: 15, tyres: true, blend: 36 },
        // Turn 2: the tight right that follows
        { from: 328, to: 398, side: 'L', w: 10, tyres: true, blend: 22 },
        // Turn 3: the gentle right on to The Avenue (the pit lane comes back in on the right here)
        { from: 420, to: 540, side: 'L', w: 7, blend: 26 },
        // Turn 4: the hard stop at the end of The Avenue, with an escape road straight ahead across the roundabout
        { from: 1296, to: 1384, side: 'R', w: 14, tyres: true, blend: 36 },
        // Turns 5 and 6: right, then left, round the roundabout (the run-off on the right of Turn 6 runs on to the edge
        // of the motorway, so a car that runs wide on the way out has room before the walls close in)
        { from: 1388, to: 1436, side: 'L', w: 8, blend: 16 },
        { from: 1438, to: 1488, side: 'R', w: 7, blend: 14 },
        // under the motorway: the walls stand between its legs
        { from: 1498, to: 1585, side: 'B', w: 3, blend: 12 },
        // Turn 8: the tight right at the next roundabout
        { from: 1712, to: 1796, side: 'L', w: 10, tyres: true, blend: 26 },
        // Turn 9: the left that follows
        { from: 1800, to: 1884, side: 'R', w: 9, blend: 22 },
        // Turn 10: the right, uphill
        { from: 2050, to: 2150, side: 'L', w: 16, surface: 'gravel', tyres: true, blend: 32 },
        // Turn 11: the long left before the bowl
        { from: 2160, to: 2300, side: 'R', w: 16, surface: 'gravel', blend: 34 },
        // Turn 12, The Banked Bowl (flat in this game): a strip of asphalt and a tall wall all the way round the
        // outside, and a narrow strip of grass on the inside
        { from: 2352, to: 2858, side: 'L', w: 11, surface: 'asphalt', barrier: 'concrete', fence: true, blend: 40 },
        { from: 2400, to: 2810, side: 'R', w: 5.5 },
        // Turn 13: the tight left at the end of the run down from the bowl, with a big trap of gravel straight ahead
        { from: 3070, to: 3206, side: 'R', w: 14, surface: 'gravel', tyres: true, blend: 50 },
        { from: 3130, to: 3190, side: 'L', w: 5 },
        // Turn 14: the right beside The Park
        { from: 3290, to: 3400, side: 'L', w: 15, surface: 'gravel', blend: 32 },
        // Turn 15: the long left
        { from: 3480, to: 3676, side: 'R', w: 15, surface: 'gravel', blend: 36 },
        // Turn 16: the quick left before the last corner of the new track
        { from: 3745, to: 3830, side: 'R', w: 10, blend: 24 },
        // Turn 17: the tight right down towards the motorway
        { from: 3822, to: 3900, side: 'L', w: 12, surface: 'asphalt', barrier: 'concrete', fence: true, tyres: true, blend: 24 },
        // under the motorway again
        { from: 3915, to: 4025, side: 'B', w: 3, blend: 18 },
        // Turn 18: the left on to the road along the northern side of the halls
        { from: 4040, to: 4130, side: 'R', w: 6, blend: 22 },
        // Turn 19: the right, south between the car parks
        { from: 4222, to: 4340, side: 'L', w: 9, blend: 26 },
        // Turn 20: the hairpin left at a road junction (on its inside the wall comes in close to the kerb: the
        // corner is so tight that a wall four metres back would have to fold over itself)
        { from: 4600, to: 4660, side: 'R', w: 5.5, tyres: true, blend: 18 },
        { from: 4626, to: 4668, side: 'L', w: 2.8, blend: 9 },
        // Turn 21: the right round the corner of the eastern hall
        { from: 4756, to: 4838, side: 'L', w: 9, tyres: true, blend: 24 },
        // Turn 22: the right on to the Main Straight
        { from: 5050, to: 5146, side: 'L', w: 10, tyres: true, blend: 28 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[262, 'Turns 1 and 2'], [410, 'Turn 3'], [700, 'The Avenue'], [1320, 'Turns 4, 5 and 6'], [1500, 'Under the Motorway: Turn 7'], [1715, 'Turns 8 and 9'],
              [2050, 'Turns 10 and 11'], [2345, 'Turn 12: The Banked Bowl'], [2900, 'The Park'], [3100, 'Turn 13'], [3290, 'Turn 14'], [3475, 'Turn 15'],
              [3740, 'Turns 16 and 17'], [3900, 'Under the Motorway'], [4045, 'The Halls: Turn 18'], [4215, 'Turn 19'], [4590, 'Turn 20'], [4760, 'Turn 21'], [5060, 'Turn 22'],
              [5250, 'Main Straight']],
    scenery: madridScenery,
    // The far distance (see backdrop.js): a hot, bright, clear day under a deep blue sky. A dry, golden-brown plain
    // runs out to the horizon; blue-grey mountains stand along the north and north-west; and the city lies to the
    // west and south-west, low and pale (its four tallest towers are in the scenery file).
    backdrop: {
        id: 'madrid', sky: 'riviera', haze: 0xd9dcda,
        looks: { sunny: { tint: [0.92, 1.06, 1.5], sunTint: [0.82, 0.95, 1.3], skySat: 1.6, hazeTop: 4.5, sunEl: 58, sun: 3.6, sunColor: 0xfff3da, hemi: 0.95, hemiSky: 0xcfe2f6, hemiGround: 0x8c7a56, fog: [480, 2700], grade: [1.04, 1.01, 0.95], sat: 1.12 } },
        horizon: { top: 9, bottom: -3, hazeTop: 1.6, hazeStrength: 0.62, layers: [
            { kind: 'ridge', from: 286, to: 44, height: 4.4, freq: 5, seed: 41, colour: 0x4f6c9a, haze: 0.1, sink: 0.16, sharp: 1.15, floor: 0.45, facets: 0.3, fade: 24 },      // the mountains, blue-grey, along the north and north-west
            { kind: 'ridge', from: 300, to: 70, height: 1.9, freq: 7, seed: 12, colour: 0x7f8272, haze: 0.22, floor: 0.45, facets: 0.15, fade: 26 },                             // their dry foothills
            { kind: 'ridge', height: 0.7, freq: 3, seed: 5, colour: 0xb39a62, haze: 0.3, floor: 0.6, facets: 0 },                                                             // the golden-brown plain, all the way round
            { kind: 'skyline', from: 196, to: 300, height: 1.7, count: 260, seed: 19, colour: 0x8d95a3, haze: 0.28, fade: 18 },                                               // the city, to the west and south-west
            { kind: 'trees', from: 150, to: 330, height: 0.5, freq: 14, seed: 8, colour: 0x5d7040, haze: 0.2, floor: 0.4, crown: 0.12, fade: 20 }                            // the tops of the nearest trees
        ] }
    }
};
