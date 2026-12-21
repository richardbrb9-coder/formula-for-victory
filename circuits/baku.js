// Formula for Victory: BAKU (a street circuit in the capital city of Azerbaijan, on the shore of the Caspian Sea).
// About 6 km, raced anticlockwise: twenty corners, the narrowest piece of road in the game and one of the longest
// flat-out runs. From the line, on the Seafront Straight, to the square left of Turn 1 and the left of Turn 2; west
// along The Boulevard, a wide city street between grand old stone buildings, to the left of Turn 3 and the right of
// Turn 4; through the left and right of Turns 5 and 6 and along a street beside the seafront to the right of Turn 7;
// then The Castle Section: left at Turn 8 into a squeeze between the old town's stone walls, climbing through Turns
// 9, 10 and 11 to the left of Turn 12; round the top of the hill, with The Old Town inside its walls on the left,
// through the gentle Turns 13 and 14; left at Turn 15 and down the hill to the left of Turn 16; and then flat out
// for about two kilometres along the seafront, through the gentle bends of Turns 17 to 20, back to the line.
// The centre line comes from OpenStreetMap (see baku.geo.js). Everything below is set by hand to match the real
// place: distances are metres round the lap from the start line; 'L' and 'R' are the driver's left and right.
// Names: the corners go by their numbers, with a few plain words for parts of the lap. The circuit goes by the name
// of its city. No real company, team, person or building is named anywhere: every board is one of the game's
// made-up brands, and the landmarks (the old town's walls, a round stone tower, three tall towers of glass shaped
// like flames) are plain shapes with nothing written on them.
import { GEO } from './baku.geo.js';
import { bakuScenery } from './baku-scenery.js';

export const BAKU = {
    id: 'baku', name: 'Baku', title: 'Baku City Streets', country: 'Azerbaijan', flag: '🇦🇿',
    about: 'A race through the streets of a city beside a sea so big it looks like an ocean! The walls are right at the edge of the road all the way round. Drive past grand old stone buildings, then hold your breath for The Castle Section: the road squeezes between the walls of an old castle town, so narrow that there is only just room for two cars side by side, and climbs the hill beside its towers. Look for the round stone tower, and three giant glass towers shaped like flames on the hill above the city. Then it is down to the seafront for the longest flat-out blast of all: about two kilometres with your foot down, past the park and the palm trees, all the way to the hard stop at Turn 1.',
    theme: 'park', laps: 3, geo: GEO,
    roadFar: 1100,              // (the two halves of the lap run side by side by the seafront, so far-off road is often in view: more than 1100 m away it is deep in the haze and is not drawn. See track.js)
    // the road: 13 m wide, wider along the seafront past the pits, and much narrower through The Castle Section,
    // where the real road is only about seven and a half metres wide between the old stone walls (here a little
    // more, so that a young driver gets through)
    width: 13,
    // Between Turn 6 and Turn 7 the lap runs up one side of a wide avenue, and on the flat-out run after Turn 19 it
    // comes back down the other side, only about ten metres away: the two roads share the wall down the middle, so
    // each is narrower there.
    widths: [[5300, 330, 15], [2086, 2390, 7.8], [2590, 2700, 8.4], [2730, 2840, 10.5], [4604, 4915, 9.2]],
    // The height of the road in metres above the sea: [metres round the lap, height]. The map carries no heights, so
    // these are set by hand from the lie of the real place: the seafront and the modern city are level; the old town
    // stands on a hill, so the road climbs about twenty metres from Turn 8 to Turn 14 and comes down again from
    // Turn 15 to Turn 16.
    elevation: [[0, 4], [2400, 4], [2550, 5.5], [2640, 9.5], [2800, 15], [3000, 20], [3190, 24], [3400, 26], [3560, 24.5], [3640, 21.5], [3800, 13.5], [3950, 6.5], [4070, 4], [5900, 4]],
    tightWalls: true,           // a street circuit: the camera stays between the walls, and the rivals queue instead of barging
    heliHeight: 50,             // (the helicopter camera in replays flies above the rooftops and the old town's towers)
    // between the road and the wall: nothing but a strip of pavement about a metre wide, concrete blocks and a catch
    // fence on top, unless a zone below says otherwise
    runoff: { w: 1.1, surface: 'asphalt', barrier: 'concrete', fence: true },
    // the pit box painted on the road for 5-lap races (see pitstop.js): on the pit wall's side (1 = the driver's left, -1 = the right), its middle this many metres past the start line
    pit: { side: 1, at: 36.5 },
    zones: [
        // Turn 1: the hard stop at the end of the flat-out run, with an escape road straight ahead
        { from: 168, to: 236, side: 'R', w: 13, tyres: true, blend: 30 },
        // Turn 2: the left that follows
        { from: 514, to: 578, side: 'R', w: 7, blend: 22 },
        // Turn 3: the left at the end of The Boulevard, with an escape road straight ahead
        { from: 1380, to: 1446, side: 'R', w: 12, tyres: true, blend: 28 },
        // Turn 4: the right that follows
        { from: 1600, to: 1676, side: 'L', w: 6, blend: 20 },
        // Turns 5 and 6: left, then right
        { from: 1916, to: 1990, side: 'R', w: 4.5, blend: 16 },
        { from: 1998, to: 2020, side: 'L', w: 4, blend: 12 },
        // the avenue shared with the flat-out run: the wall down the middle is right at the edge of both roads
        { from: 2050, to: 2410, side: 'L', w: 0.15, blend: 14 },
        { from: 4592, to: 4950, side: 'L', w: 0.15, blend: 14 },
        // Turn 7: the tight right towards the old town (no escape road: the flat-out run comes past on the outside)
        { from: 2424, to: 2446, side: 'L', w: 2.5, tyres: true, blend: 8 },
        // The Castle Section: the walls come right in to the edge of the road
        { from: 2575, to: 2850, side: 'B', w: 0.6, blend: 30 },
        // Turn 15: the left at the top of the hill, with an escape road straight ahead
        { from: 3602, to: 3660, side: 'R', w: 9, tyres: true, blend: 24 },
        // Turn 16: the left at the bottom of the hill, on to the seafront
        { from: 3942, to: 4020, side: 'R', w: 10, tyres: true, blend: 26 }
    ],
    // corner names, shown as you reach them (kept at least 140 m apart, so two are never due at once)
    corners: [[185, 'Turn 1'], [525, 'Turn 2'], [760, 'The Boulevard'], [1390, 'Turn 3'], [1608, 'Turn 4'], [1920, 'Turns 5 and 6'], [2385, 'Turn 7'],
              [2565, 'The Castle Section: Turns 8 to 11'], [2765, 'Turn 12'], [2950, 'The Old Town'], [3160, 'Turn 13'], [3380, 'Turn 14'], [3612, 'Turn 15'], [3950, 'Turn 16'],
              [4175, 'Seafront Straight: Turn 17'], [4400, 'Turn 18'], [4550, 'Turn 19'], [4925, 'Turn 20'], [5250, 'Flat Out by the Sea']],
    scenery: bakuScenery,
    // The far distance (see backdrop.js): late afternoon, warm golden light under a clear sky with a few high clouds.
    // The open sea, calm and grey-blue, fills the south-eastern half of the horizon; the city runs along the land
    // side, with low, dry hills behind it.
    backdrop: {
        id: 'baku', sky: 'park', haze: 0xe2d6bf, seaHaze: 0xa9b7c2,
        looks: { sunny: { tint: [1.2, 1.14, 1.06], sunTint: [1.0, 0.82, 0.56], skySat: 1.2, hazeTop: 8, sunEl: 25, sun: 3.0, sunColor: 0xffdcaa, hemi: 0.8, hemiSky: 0xd2def0, hemiGround: 0x7a6a50, fog: [380, 2300], grade: [1.045, 1.0, 0.93], sat: 1.1 } },
        horizon: { top: 9, bottom: -3, hazeTop: 2.0, hazeStrength: 0.65, layers: [
            { kind: 'clouds', base: 3.2, height: 3.4, count: 8, size: 1.0, seed: 14 },                                                         // a few high clouds
            { kind: 'ridge', from: 232, to: 58, height: 2.4, freq: 4, seed: 29, colour: 0xa49880, haze: 0.5, sharp: 1.1, floor: 0.35, fade: 22 },   // low, dry hills behind the city
            { kind: 'skyline', from: 236, to: 54, height: 1.6, count: 320, seed: 9, colour: 0xb7ab98, haze: 0.45, fade: 16 },                    // the city, along the land side
            { kind: 'sea', from: 60, to: 230 }
        ] }
    }
};
