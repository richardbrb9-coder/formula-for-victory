// Formula for Victory: a team's car, ready for the car builder (carmodel.js). The racing (race.js) and the Driver Cards'
// pictures (cardart.js) both ask here, so a team's car and its driver's helmet look the same everywhere.
import { DEFAULT, applyPreset } from './carmodel.js';

const FFV = window.FFV;
// t: a team from teams.js (or one of the legends, for the cards). i: its place in the list, which picks the paint pattern
// and finish of a team that has not chosen its own.
export function designFor(t, i) {
    const d = applyPreset({ ...DEFAULT }, 'formula'), own = FFV.PATTERNS[t.pattern];   // (own: a paint pattern chosen on the My teams screen)
    return { ...d, name: t.team, driver: t.driver, teamIdx: i, logo: !t.legend && FFV.logoImage ? FFV.logoImage(t.id) : null, paint: t.paint, stripeColour: t.stripe, paint2: t.paint2, caliper: t.stripe,
        helmet: [t.paint, t.stripe, t.paint2],   // the driver's helmet, in the team's three colours
        livery: own ? own[0] : ['rally', 'endurance', 'gt'][i % 3], twoTone: own ? own[1] : d.twoTone, number: String(t.number), finish: ['gloss', 'metallic', 'gloss'][i % 3], tag: '' };
}
// i: an entry (see teams.js). From 11 up it is the team's SECOND car: the same paint, its own driver and number, the
// helmet's colours the other way round, and a camera pod on top in whichever of the team's other two colours stands
// out most against the paint (pod: see makeRacer in race.js), so a child can tell team-mates apart.
const lum = c => { const n = parseInt(c.slice(1), 16), f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const apart = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function teamDesign(i) {
    const n = FFV.TEAMS.length, k = i % n, t = FFV.TEAMS[k], d = designFor(t, k);
    d.entry = k;
    if (!(i >= n)) return d;
    const e = FFV.entry(i);
    return { ...d, entry: i, second: true, driver: e.driver, number: String(e.number), helmet: [t.stripe, t.paint, t.paint2], pod: apart(t.stripe, t.paint) >= apart(t.paint2, t.paint) ? t.stripe : t.paint2 };
}
