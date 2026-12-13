// Formula for Victory: the list of circuits. Each one is its own data file, loaded only when it is chosen.
// time: 'night' marks a circuit that is always raced at night (the menus show a moon for it).
// To add a circuit: trace it with tools/build_circuit.py, write its data file (see monza.js), and switch it on here.
export const CIRCUITS = [
    { id: 'monza', name: 'Monza', country: 'Italy', flag: '🇮🇹', km: 5.793, blurb: 'The Temple of Speed: long straights through a royal park, three chicanes and the sweeping Parabolica.',
      load: () => import('./monza.js').then(m => m.MONZA) },
    { id: 'silverstone', name: 'Silverstone', country: 'Great Britain', flag: '🇬🇧', km: 5.891, blurb: 'Fast, flowing bends on an old airfield: Copse, Maggotts and Becketts, and the long Hangar Straight.',
      load: () => import('./silverstone.js').then(m => m.SILVERSTONE) },
    { id: 'monaco', name: 'Monaco', country: 'Monaco', flag: '🇲🇨', km: 3.337, blurb: 'Tight streets between the walls: up the hill to the casino, round the slowest hairpin in racing, through the tunnel and along the harbour.',
      load: () => import('./monaco.js').then(m => m.MONACO) },
    { id: 'suzuka', name: 'Suzuka', country: 'Japan', flag: '🇯🇵', km: 5.807, blurb: 'A figure of eight in the wooded hills: the snaking S Curves, the Hairpin, Spoon, and a bridge where the track crosses over itself.',
      load: () => import('./suzuka.js').then(m => m.SUZUKA) },
    { id: 'lasvegas', name: 'Las Vegas', country: 'USA', flag: '🇺🇸', km: 6.201, time: 'night', blurb: 'A night race through a city of lights: walls at the edge of the road, a giant glowing globe, and flat out down the famous Strip.',
      load: () => import('./lasvegas.js').then(m => m.LASVEGAS) },
    { id: 'jeddah', name: 'Jeddah', country: 'Saudi Arabia', flag: '🇸🇦', km: 6.174, time: 'night', blurb: 'The fastest street circuit of all, at night beside the Red Sea: sweeping curves between the walls, a lagoon full of boats, and a giant fountain on the skyline.',
      load: () => import('./jeddah.js').then(m => m.JEDDAH) },
    { id: 'singapore', name: 'Singapore', country: 'Singapore', flag: '🇸🇬', km: 4.94, time: 'night', blurb: 'A hot night race through the city: tight streets between the walls, two bridges, towers full of lights, and a giant wheel turning beside the bay.',
      load: () => import('./singapore.js').then(m => m.SINGAPORE) },
    { id: 'spa', name: 'Spa', country: 'Belgium', flag: '🇧🇪', km: 7.004, blurb: 'The longest lap of all, through the pine forests of the hills: round the La Source hairpin, down and up the steep climb of Eau Rouge, and flat out along the Kemmel Straight.',
      load: () => import('./spa.js').then(m => m.SPA) },
    { id: 'saopaulo', name: 'São Paulo', country: 'Brazil', flag: '🇧🇷', km: 4.309, blurb: 'A short, hilly lap in a bowl on the edge of a giant city: downhill through the S, down to the lake, and all the way back up the long curving climb to the line.',
      load: () => import('./saopaulo.js').then(m => m.SAOPAULO) },
    { id: 'australia', name: 'Australia', country: 'Australia', flag: '🇦🇺', km: 5.278, blurb: 'Fast and flowing through a city park, right round a big lake: palms and gum trees, sailing boats on the water, and the city\'s towers across the park.',
      load: () => import('./australia.js').then(m => m.AUSTRALIA) },
    { id: 'austria', name: 'Austria', country: 'Austria', flag: '🇦🇹', km: 4.318, blurb: 'A short, fast lap on a steep green hillside in the mountains: uphill to the hairpin at the very top, then downhill nearly all the way, through sweeping bends across the meadows.',
      load: () => import('./austria.js').then(m => m.AUSTRIA) },
    { id: 'bahrain', name: 'Bahrain', country: 'Bahrain', flag: '🇧🇭', km: 5.412, time: 'night', blurb: 'A night race in the desert, under hundreds of floodlights: long straights into hard braking, a tight first corner, and nothing but rocks, sand and palm trees beyond the lights.',
      load: () => import('./bahrain.js').then(m => m.BAHRAIN) },
    { id: 'qatar', name: 'Qatar', country: 'Qatar', flag: '🇶🇦', km: 5.419, time: 'night', blurb: 'A fast, flowing night race on the edge of the desert: sweeping curves under lights as bright as day, wide traps of sand, and a new city\'s towers glowing on the horizon.',
      load: () => import('./qatar.js').then(m => m.QATAR) },
    { id: 'hungary', name: 'Hungary', country: 'Hungary', flag: '🇭🇺', km: 4.381, blurb: 'A tight, twisty lap in a sunny bowl among the hills: downhill to the hairpin at Turn 1, bend after bend along the hillside, fields of sunflowers all round, and hardly anywhere to pass.',
      load: () => import('./hungary.js').then(m => m.HUNGARY) },
    { id: 'canada', name: 'Canada', country: 'Canada', flag: '🇨🇦', km: 4.361, blurb: 'Stop and go round an island park in a wide river: long straights, slow chicanes and a very slow hairpin, concrete walls close beside the road, rowing boats on the long lake by the back straight, and a wall right at the edge of the last corner.',
      load: () => import('./canada.js').then(m => m.CANADA) },
    { id: 'barcelona', name: 'Barcelona', country: 'Spain', flag: '🇪🇸', km: 4.657, blurb: 'A bit of everything on dry, sunny hillsides near the sea: a very long straight, a fast right that goes on and on, a hairpin, a blind crest, and a twisty finish, with umbrella pines, olive trees and rows of vines all round.',
      load: () => import('./barcelona.js').then(m => m.BARCELONA) },
    { id: 'china', name: 'China', country: 'China', flag: '🇨🇳', km: 5.451, blurb: 'A giant modern circuit on flat green marshland: The Snail, a first corner that winds in tighter and tighter, a back straight more than a kilometre long into a hairpin, two great wing-shaped bridges over the road, and little houses on stilts over a lake.',
      load: () => import('./china.js').then(m => m.CHINA) },
    { id: 'austin', name: 'Austin', country: 'USA', flag: '🇺🇸', km: 5.513, blurb: 'Up a giant hill to a tight first corner with a view for miles, then down through fast, snaking bends: golden ranch land, red, white and blue stripes beside the road, a very long back straight, and a tall white tower with a red tail.',
      load: () => import('./austin.js').then(m => m.AUSTIN) }
];
// a small picture of a circuit's shape for the menus (only for circuits that are ready)
export const OUTLINES = {};
