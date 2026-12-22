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
// helmet's colours the other way round, and a bright camera on top with a bright edge to the rear wing (pod: see podPlace in race.js): yellow, or
// pink on a car whose paint is too near yellow, or too light, for yellow to show. So a child can tell team-mates apart.
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const PODS = ['#FFE600', '#FF2BD6'];
// (pink where yellow would not show against the paint: a car that is yellow or orange, or very light)
const podFor = t => { const [r, g, b] = rgb(t.paint), y = rgb(PODS[0]); return Math.hypot(r - y[0], g - y[1], b - y[2]) < 150 || (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.72 ? PODS[1] : PODS[0]; };
export function teamDesign(i) {
    const n = FFV.TEAMS.length, k = i % n, t = FFV.TEAMS[k], d = designFor(t, k);
    d.entry = k;
    if (!(i >= n)) return d;
    const e = FFV.entry(i);
    return { ...d, entry: i, second: true, driver: e.driver, number: String(e.number), helmet: [t.stripe, t.paint, t.paint2], pod: podFor(t) };
}
