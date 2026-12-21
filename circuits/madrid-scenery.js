// Formula for Victory: what stands around Madrid's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a new lap round a set of giant exhibition halls on the north-east edge of the
// city, on a hot, bright, clear day. The halls are long, low and pale, with big glass entrances; wide avenues run
// between concrete walls and catch fences; a motorway on concrete legs crosses the lap twice; a new park with young
// trees, green lawns and a lake lies beside the run down from the top of the hill; the blocks of flats of a new
// district stand to the west; and beyond it all a dry, golden-brown plain runs out to the haze. Two white
// aeroplanes cross the sky, one behind the other, on their way in to the airport next door; four very tall towers
// stand on the western horizon, and blue-grey mountains on the northern one (see madrid.js for those).
// THE BANKED BOWL IS FLAT (see madrid.js): the road at Turn 12 is level from edge to edge, as it is everywhere in this
// game. It is made to look special with scenery only: a tall wall in Spain's red and yellow round the outside, behind
// the barrier, and a great curved bank of grandstands, three storeys high, above it.
// The buildings' outlines are the real ones, from OpenStreetMap (madrid.geo.js carries them): each is a plain shape
// pushed up from its outline, with nothing written on it. Nothing else was downloaded, and nothing is named.
// The ground is one grid of points that follows the road's heights (see barcelona-scenery.js, which works the same
// way): close to the road it is always a little below it, and a paved verge along both sides covers the join.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { tracksideMeta } from '../trackside.js';
import { fogColour } from '../backdrop.js';
import { Quads, smooth, gridHeight, wrapD, inZone, onStand, boards, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const RED = 0xC8102E, YELLOW = 0xFFC400;
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour, storeys]
// (more than one storey: another stand behind and above the first). The stands round The Banked Bowl are added
// to this list when the circuit is built: see BOWL.
const STANDS = [
    [5212, 1, 70, 12, 3.5, RED, 1], [5287, 1, 70, 12, 3.5, YELLOW, 1], [5362, 1, 70, 12, 3.5, RED, 1], [9, 1, 70, 12, 3.5, YELLOW, 1], [84, 1, 70, 12, 3.5, RED, 1], [159, 1, 70, 12, 3.5, YELLOW, 1],   // the main grandstand, opposite the pits
    [470, 1, 40, 8, 4, RED, 1],                                                                    // the way out of Turn 3
    [720, 1, 60, 8, 4, YELLOW, 1], [1180, 1, 60, 8, 4, RED, 1],                                    // The Avenue
    [1290, 1, 50, 8, 4, YELLOW, 1],                                                                // the hard stop for Turn 4
    [1768, 1, 40, 8, 4, RED, 1],                                                                   // Turn 8
    [2098, 1, 50, 8, 4, YELLOW, 2],                                                                // Turn 10, on the climb
    [2230, -1, 50, 8, 4, RED, 1],                                                                  // Turn 11
    [3050, 1, 50, 8, 4, YELLOW, 1],                                                                // the stop for Turn 13
    [3345, 1, 50, 8, 4, YELLOW, 1],                                                                // Turn 14, with its back to The Park
    [3570, -1, 50, 8, 4, RED, 1],                                                                  // Turn 15
    [3862, 1, 40, 8, 4, YELLOW, 1],                                                                // Turn 17
    [4285, 1, 50, 8, 4, RED, 1],                                                                   // Turn 19
    [4500, 1, 60, 8, 4, YELLOW, 1],                                                                // between the car parks
    [4800, 1, 40, 8, 4, RED, 1],                                                                   // Turn 21
    [4960, 1, 60, 8, 4, YELLOW, 1],                                                                // beside the eastern hall
    [5098, 1, 40, 10, 4, RED, 1]                                                                   // Turn 22
];
const BRAKING = [285, 1350, 3120, 4615];                                          // the big stops: Turns 1, 4, 13 and 20
const PITS = { from: 5278, to: 150, front: 21, deep: 36, sections: 5 };           // the pit building: four blocks of five garages, on the right of the Main Straight, in front of the halls
// Turn 12, The Banked Bowl: the tall wall round its outside, from and to (metres round the lap) on this side; and the
// stands above the wall: this long, this many rows and storeys, this far behind the wall
const BOWL = { from: 2362, to: 2848, side: 1, len: 50, rows: 10, storeys: 3, gap: 4.5 };
// The motorway: a line across the map (traced from it, between the two carriageways), how wide the deck is, how high
// its underside and its top are (metres), and the gap between its legs. The lap dips under it twice.
const MOTORWAY = { line: [[-1900, -1010], [-990, -291], [-770, -120], [-645, -62], [-490, -12], [-335, 12], [-4, 30], [188, 39], [650, 60], [1400, 95], [2600, 150]], wide: 36, under: 14.6, top: 16.1, span: 36, reach: 2300 };
// the lake in The Park: its middle, half its length and half its width (metres), and how far it is turned
const LAKE = { x: -215, z: -300, a: 100, b: 58, turn: 0.35, park: 300 };
// the four towers on the western horizon: [metres along their row, how wide, how deep, how tall, turned by]
const TOWERS = { x: -2440, z: -500, row: [[-170, 46, 46, 250, 0.2], [-58, 52, 34, 236, 0], [52, 40, 40, 248, 0.78], [168, 50, 30, 224, 0.1]] };
// the aeroplanes: the line they fly along passes over this spot at this height, in this direction (a compass
// bearing), coming down this many metres for every metre flown; they are this far apart, and this fast (m/s)
const PLANES = { x: 150, z: 310, y: 215, bearing: 62, sink: 0.03, apart: 3400, speed: 72, size: 1.3 };
const CELL = 12, EDGE = 620, FLAT = 18, RISE = 26, DROP = 0.2, VERGE = 2;
const HALL = 2500;                                                                // an outline bigger than this (square metres) is an exhibition hall
const PALE = [[0.93, 0.92, 0.88], [0.9, 0.9, 0.9], [0.95, 0.93, 0.86], [0.86, 0.88, 0.9]];
const FLATS = [[0.92, 0.9, 0.84], [0.84, 0.78, 0.68], [0.78, 0.5, 0.36], [0.95, 0.95, 0.93], [0.74, 0.76, 0.78], [0.86, 0.66, 0.46]];
const PAINTS = [[0.9, 0.9, 0.9], [0.75, 0.1, 0.1], [0.12, 0.25, 0.55], [0.2, 0.2, 0.22], [0.7, 0.72, 0.74], [0.95, 0.75, 0.1]];
const GLASS = [0.15, 0.23, 0.31], CONC = [0.66, 0.66, 0.64], SOFFIT = [0.46, 0.42, 0.74];

// cut an outline ([[x, z], ...], either way round) into triangles: the corners of each, three at a time
function triangles(pts) {
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
    const V = pts.map((p, i) => i); if (area < 0) V.reverse();
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), out = [];
    for (let guard = 0; V.length > 3 && guard < 4000; guard++) {
        let cut = false;
        for (let i = 0; i < V.length && !cut; i++) {
            const ia = V[(i + V.length - 1) % V.length], ib = V[i], ic = V[(i + 1) % V.length], a = pts[ia], b = pts[ib], c = pts[ic], k = cross(a, b, c);
            if (Math.abs(k) < 1e-6) { V.splice(i, 1); cut = true; break; }   // (three corners in a line: the middle one is not needed)
            if (k < 0) continue;
            let ear = true;
            for (const j of V) { if (j === ia || j === ib || j === ic) continue; const p = pts[j]; if (cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0) { ear = false; break; } }
            if (ear) { out.push(ia, ib, ic); V.splice(i, 1); cut = true; }
        }
        if (!cut) break;   // (an outline that crosses itself: what is left is not roofed)
    }
    if (V.length === 3) out.push(V[0], V[1], V[2]);
    return out;
}

export function madridScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density, low = dens < 0.6;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, lap = d => ((d % L) + L) % L;
    let seed = 27182; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R = (a, b) => a + rnd() * (b - a), pick = list => list[Math.floor(rnd() * list.length)], dim = (c, k) => c.map(v => v * k);
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const ST = tracksideMeta().stand, rowsOf = rows => rows >= 9 ? 10 : 7, deepOf = st => rowsOf(st[3]) * ST.tread * st[6] + (st[6] - 1) * 1 + 2;   // (how far back a stand reaches from its front wall)
    PITS.groups = [L - 96, L - 46, 4, 54];
    const inPits = (d, pad = 0) => inZone(lap(d), lap(PITS.from - pad), PITS.to + pad);
    const noUv = () => [0, 0, 0, 0], NO = undefined;

    // the stands round The Banked Bowl: one after another all the way round the outside, as close together as the
    // curve lets them stand (the road bends away from each one's ends), in red and yellow turn by turn
    const stands = STANDS.slice();
    {
        // (where a stand of this size would be at 'd': its middle, the way it faces and how deep it is)
        const deep = rowsOf(BOWL.rows) * ST.tread * BOWL.storeys + BOWL.storeys + 1, place = d => { const s = at(d), p = spot(d, BOWL.side, wallOf(s, BOWL.side) + BOWL.gap + deep / 2); return { p, c: Math.cos(p.heading), s: Math.sin(p.heading) }; };
        // (how far past the far end of the stand at 'a' the nearest corner of the stand at 'b' is, along a's length)
        const past = (a, b) => { let least = Infinity; for (const e of [-1, 1]) for (const f of [-1, 1]) { const x = b.p.x + e * BOWL.len / 2 * b.c + f * deep / 2 * b.s, z = b.p.z - e * BOWL.len / 2 * b.s + f * deep / 2 * b.c; least = Math.min(least, Math.abs((x - a.p.x) * a.c - (z - a.p.z) * a.s) - BOWL.len / 2); } return least; };
        let last = null;
        for (let d = BOWL.from + 30, n = 0; d < BOWL.to - 26; d += 1) {
            const here = place(d); if (last && past(last, here) < 1.2) continue;
            stands.push([d, BOWL.side, BOWL.len, BOWL.rows, BOWL.gap, n++ % 2 ? YELLOW : RED, BOWL.storeys]); last = here;
        }
    }

    // =================================================================
    //  THE BUILDINGS' OUTLINES (from the map), THE MOTORWAY'S LINE AND THE LAKE
    // =================================================================
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    // the motorway's line, rounded off and cut into even steps: [x, z] every 'span' metres
    const mw = [];
    {
        const P = MOTORWAY.line, fine = [];
        for (let i = 0; i < P.length - 1; i++) {
            const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
            for (let u = 0; u < 24; u++) { const t = u / 24, t2 = t * t, t3 = t2 * t; fine.push([0, 1].map(a => 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3))); }
        }
        fine.push(P[P.length - 1]);
        let need = 0;
        for (let i = 0; i < fine.length - 1; i++) {
            const a = fine[i], b = fine[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            while (need <= len) { mw.push([a[0] + (b[0] - a[0]) * need / len, a[1] + (b[1] - a[1]) * need / len]); need += MOTORWAY.span; }
            need -= len;
        }
    }
    // how far a spot is from the middle of the motorway (it runs roughly west to east, so the nearest steps are found by x)
    const mwOff = (x, z) => {
        let lo = 0, hi = mw.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (mw[m][0] < x) lo = m; else hi = m; }
        let best = Infinity;
        for (let i = Math.max(0, lo - 2); i < Math.min(mw.length - 1, lo + 3); i++) {
            const a = mw[i], b = mw[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz)));
            best = Math.min(best, Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t));
        }
        return best;
    };
    // the lake: how far out from its middle a spot is (1 at the water's edge), and a point on its edge pushed 'out' metres further
    const lakeC = Math.cos(LAKE.turn), lakeS = Math.sin(LAKE.turn);
    const lakeAt = (x, z) => { const dx = x - LAKE.x, dz = z - LAKE.z, u = dx * lakeC + dz * lakeS, v = -dx * lakeS + dz * lakeC; return Math.hypot(u / LAKE.a, v / LAKE.b); };
    const lakePt = (ang, out = 0) => { const u = (LAKE.a + out) * Math.cos(ang), v = (LAKE.b + out) * Math.sin(ang); return [LAKE.x + u * lakeC - v * lakeS, LAKE.z + u * lakeS + v * lakeC]; };
    let lakeY = null;   // (the height of the water: set once the lie of the land round it is known)

    // the buildings: each outline with its size, its middle, the box it fits in and how many floors the map gives it
    const inPoly = (pts, x, z) => { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; } return inside; };
    const polyDist = (pts, x, z) => { let best = Infinity; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / ((vx * vx + vz * vz) || 1))); best = Math.min(best, Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t)); } return best; };
    const stats = { buildings: 0, left: [] };
    let builds = ((ctx.circuit.geo.shapes || {}).buildings || []).map(a => {
        const pts = []; for (let i = 1; i < a.length; i += 2) pts.push([a[i], a[i + 1]]);
        let area = 0, cx = 0, cz = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; cx += p[0]; cz += p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
        return { pts, floors: a[0], turn: Math.sign(area) || 1, area: Math.abs(area) / 2, cx: cx / pts.length, cz: cz / pts.length, x0, x1, z0, z1 };
    });
    // a building is left out if it would stand on the road or its run-off, under the motorway, in the pits and
    // paddock, where a grandstand goes, or in the lake
    const standBoxes = stands.map(st => { const [d, side, , , gap] = st, s = at(d), deep = deepOf(st), p = spot(d, side, wallOf(s, side) + gap + deep / 2); return { p, c: Math.cos(p.heading), s: Math.sin(p.heading), len: st[2], deep }; });
    const inStand = (x, z, pad = 0) => standBoxes.some(b => { const dx = x - b.p.x, dz = z - b.p.z; return Math.abs(dx * b.c - dz * b.s) < b.len / 2 + pad && Math.abs(dx * b.s + dz * b.c) < b.deep / 2 + pad; });
    builds = builds.filter(B => {
        const probes = [];
        B.pts.forEach((p, i) => { const q = B.pts[(i + 1) % B.pts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); for (let k = 0; k < n; k++) probes.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
        let why = null;
        for (const [x, z] of probes) {
            const b = beside(x, z);
            if (b && b.clear < 1.2) why = 'the road';
            else if (b && b.side < 0 && inPits(b.s.d, 6) && b.clear < PITS.deep - b.s.wr + 1) why = 'the pits';
            else if (mwOff(x, z) < MOTORWAY.wide / 2 + 3) why = 'the motorway';
            else if (inStand(x, z, 2)) why = 'a grandstand';
            else if (lakeAt(x, z) < 1.5) why = 'the lake';
            if (why) break;
        }
        if (why) stats.left.push([Math.round(B.cx), Math.round(B.cz), Math.round(B.area), why]);
        return !why;
    });
    stats.buildings = builds.length;
    { let least = Infinity; for (const B of builds) for (const [x, z] of B.pts) { const b = beside(x, z); if (b) least = Math.min(least, b.clear); } stats.buildingToWall = +least.toFixed(1); }
    stats.stands = stands.map(st => [...st, deepOf(st)]);   // (for the tests)
    // a quick way to ask "is there a building near this spot?": each is listed under the 80 m squares its box touches
    const BC = 80, bcells = new Map(), bk = (cx, cz) => cx * 100003 + cz;
    for (const B of builds) for (let cx = Math.floor((B.x0 - 70) / BC); cx <= Math.floor((B.x1 + 70) / BC); cx++) for (let cz = Math.floor((B.z0 - 70) / BC); cz <= Math.floor((B.z1 + 70) / BC); cz++) { const k = bk(cx, cz); if (!bcells.has(k)) bcells.set(k, []); bcells.get(k).push(B); }
    // how far a spot is from the nearest building's wall (0 inside one; a long way if none is within 70 m), and which
    const fromBuilding = (x, z, info) => {
        const list = bcells.get(bk(Math.floor(x / BC), Math.floor(z / BC))); let best = 99, who = null; if (!list) return best;
        for (const B of list) { if (x < B.x0 - 70 || x > B.x1 + 70 || z < B.z0 - 70 || z > B.z1 + 70) continue; const d = inPoly(B.pts, x, z) ? 0 : polyDist(B.pts, x, z); if (d < best) { best = d; who = B; } }
        if (info) info.who = who;
        return best;
    };

    // =================================================================
    //  THE LIE OF THE LAND
    // =================================================================
    const TB = T.box, x0 = TB.minX - EDGE, z0 = TB.minZ - EDGE, nx = Math.ceil((TB.maxX + EDGE - x0) / CELL), nz = Math.ceil((TB.maxZ + EDGE - z0) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);            // (for the height of the land between the roads: every fifth sample)
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const standAt = (d, side) => stands.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 9);
    const flatBeyond = (s, side) => {
        if (side < 0 && inPits(s.d)) return Math.max(FLAT, PITS.deep - s.wr + 9);
        const st = standAt(s.d, side); return st ? st[4] + deepOf(st) + 7 : FLAT;
    };
    // the plain: long, low swells every way
    const swell = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0047 + 2.3) * Math.cos(z * 0.0044 + 1.2) + 0.2 * Math.sin(x * 0.0085 + z * 0.0105 + 0.6);
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next; far from
    // them it becomes the gently rolling plain; under the motorway it is kept low; round the lake it is level, and
    // under the water lower still; beside a road it is level with that road (a touch below it); and where one road
    // runs lower than another close by, the lower one wins.
    function land(x, z, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), base = sy / sw, plain = 8.5 + 8 * (swell(x, z) - 0.5);
        let y = base + (plain - base) * smooth(150, 520, dist);
        const off = mwOff(x, z), cap = MOTORWAY.under - 6.2;
        if (off < MOTORWAY.wide / 2 + 36 && y > cap) y = cap + (y - cap) * smooth(MOTORWAY.wide / 2 + 6, MOTORWAY.wide / 2 + 36, off);
        const lk = lakeY == null ? 99 : lakeAt(x, z);
        if (lk < 2.1) { const level = lakeY - 0.15 - 0.9 * smooth(0.98, 0.8, lk); y = level + (y - level) * smooth(1.3, 2.1, lk); }
        let near = null, nd = Infinity, lowest = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < lowest) lowest = r.p.y;
        });
        if (near && nd < RISE) y = near.p.y - DROP + (y - near.p.y + DROP) * smooth(0, RISE, nd);
        if (lowest - DROP < y) y = lowest - DROP;
        if (info) { info.dist = dist; info.road = nd; info.lake = lk; info.mw = off; }
        return y;
    }
    { let y = Infinity; for (let k = 0; k < 48; k++) { const [x, z] = lakePt(k / 48 * Math.PI * 2, 10); y = Math.min(y, land(x, z)); } lakeY = y - 0.25; }
    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)

    // --- the land itself: dry, golden-brown grass over the plain, with paler and redder patches; pale paving round the
    // halls and between the blocks of flats; green lawns in The Park and beside the new race track ---
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), info = {}, bi = {};
        const c = new THREE.Color(), gold = new THREE.Color(1.3, 1.06, 0.62), straw = new THREE.Color(1.42, 1.24, 0.82), earth = new THREE.Color(1.18, 0.86, 0.58), lawn = new THREE.Color(0.5, 0.82, 0.38), lush = new THREE.Color(0.62, 0.84, 0.42), paving = new THREE.Color(1.12, 1.24, 1.5), tarmac = new THREE.Color(0.6, 0.66, 0.82), bed = new THREE.Color(0.4, 0.5, 0.48);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i, s = info.road < 60 ? beside(x, z) : null;
            // (dry grass in two colours, in long uneven bands, with bare earth showing through in patches)
            const band = smooth(0.25, 0.7, 0.5 + 0.5 * Math.sin(x * 0.013 - z * 0.019 + 2 * Math.sin(z * 0.005))), bare = smooth(0.55, 0.85, 0.5 + 0.5 * Math.sin(x * 0.017 + 1.3 * Math.sin(z * 0.011)) * Math.cos(z * 0.015 - 0.8));
            c.copy(gold).lerp(straw, band).lerp(earth, 0.7 * bare);
            // (the grass is watered beside the new race track, and all over The Park)
            const track = s && inZone(s.s.d, 1900, 3880) ? smooth(30, 8, info.road) : 0, park = smooth(LAKE.park, LAKE.park - 90, Math.hypot(x - LAKE.x, z - LAKE.z)) * smooth(6, 30, info.road);
            c.lerp(lush, 0.85 * track).lerp(lawn, 0.92 * park * (0.8 + 0.2 * band));
            // (grey tarmac round the halls, for their yards and car parks; paler paving between the blocks of flats. Both fade
            // out over several squares of the grid, so that no edge shows its steps)
            const near = fromBuilding(x, z, bi);
            if (near < 70 && bi.who) { const hall = bi.who.area > HALL; c.lerp(hall ? tarmac : paving, (hall ? smooth(68, 20, near) : 0.8 * smooth(44, 8, near)) * (1 - park) * smooth(0, 160, fromEdge(x, z))); }   // (none at the edge of the grid, whose colour runs on out to the horizon)
            c.lerp(tarmac, 0.8 * smooth(MOTORWAY.wide / 2 + 14, MOTORWAY.wide / 2, info.mw) * smooth(0, 160, fromEdge(x, z)));   // (shade and bare ground under the motorway)
            c.lerp(bed, smooth(1.0, 0.86, info.lake));
            c.multiplyScalar(1 + (rnd() - 0.5) * 0.05);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
        }
        // beyond the edge of that grid the land carries on out into the haze, at the height (and in the colour) it has
        // at each point along the edge: long flat strips, part of the same mesh (their corners come after the grid's)
        const far = 3600, P = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [col[k], col[k + 1], col[k + 2]]; };
        // (the colour of a strip is the average along a short length of the edge, so that no streaks run out to the horizon)
        const CA = (i, j, di, dj) => { const c = [0, 0, 0]; let n = 0; for (let k = -6; k <= 6; k++) { const a = i + di * k, b = j + dj * k; if (a < 0 || a > nx || b < 0 || b > nz) continue; const e = C(a, b); c[0] += e[0]; c[1] += e[1]; c[2] += e[2]; n++; } return c.map(v => v / n); };
        const xp = [], xc = [], xi = [], n0 = (nx + 1) * (nz + 1);
        const strip = (a, b, c, d, ca, cb) => {
            const k = n0 + xp.length / 3; xp.push(...a, ...b, ...c, ...d); xc.push(...ca, ...cb, ...ca, ...cb);
            const up = (c[2] - a[2]) * (b[0] - a[0]) - (c[0] - a[0]) * (b[2] - a[2]) > 0;   // (so that every strip faces the sky)
            if (up) xi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else xi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        };
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1); strip(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], CA(i0, j0, i1 - i0, j1 - j0), CA(i1, j1, i1 - i0, j1 - j0)); };
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, 0, -1); out(i, nz, i + 1, nz, 0, 1); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, dz] of [[0, 0, -1, -1], [nx, 0, 1, -1], [0, nz, -1, 1], [nx, nz, 1, 1]]) { const a = P(i, j), cc = C(i, j); strip(a, [a[0] + dx * far, a[1], a[2]], [a[0], a[1], a[2] + dz * far], [a[0] + dx * far, a[1], a[2] + dz * far], cc, cc); }
        const nAll = n0 + xp.length / 3, posAll = new Float32Array(nAll * 3), colAll = new Float32Array(nAll * 3), uvAll = new Float32Array(nAll * 2);
        posAll.set(pos); posAll.set(xp, n0 * 3); colAll.set(col); colAll.set(xc, n0 * 3); uvAll.set(uv); for (let k = n0; k < nAll; k++) { uvAll[k * 2] = posAll[k * 3] / 9; uvAll[k * 2 + 1] = posAll[k * 3 + 2] / 9; }
        const index = new Uint32Array(nx * nz * 6 + xi.length); let q = 0;
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; index[q++] = k; index[q++] = k + nx + 1; index[q++] = k + 1; index[q++] = k + 1; index[q++] = k + nx + 1; index[q++] = k + nx + 2; }
        index.set(xi, q);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(posAll, 3)); g.setAttribute('color', new THREE.BufferAttribute(colAll, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvAll, 2));
        g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals();
        const mat = SC.photoMat('coast_sand_01', 1, 1, 0xffffff); mat.vertexColors = true;
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.grid = [nx, nz]; m.userData.madrid = stats; group.add(m);   // (grid: the tests read the land's height from it)
    }

    // --- the verge along both sides of the road, running a little way down behind the walls: pale paving beside the
    // streets, grass beside the new race track (all in one piece: one thing for a tablet to draw) ---
    {
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const g = new Geo(3), PAVE = [0.8, 0.87, 1.06], GRASS = [0.6, 0.82, 0.4];
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 3, c = a + 8;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }   // (the inside of a tight corner: no room for more)
            const pts = [[side * c, -4.5], [side * b, -0.6], [side * a, -0.07], [side * s.hw, -0.07]], green = smooth(1900, 1940, s.d) * smooth(3880, 3840, s.d);
            for (let q = 0; q < 4; q++) g.col.push(...PAVE.map((v, e) => v + (GRASS[e] - v) * green));
            return side > 0 ? pts : pts.reverse();
        };
        for (const side of [1, -1]) sweep(T, g, 0, N, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
        const vergeMat = SC.photoMat('coast_sand_01', 1, 1, 0xffffff); vergeMat.vertexColors = true; vergeMat.side = THREE.DoubleSide;
        const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    {
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each
        // end; and the pit lane along it, just behind the pit wall, a little paler
        const g = new Geo(), lane = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 30, (ia + n - i) / 40); return [[-(s.wr + 0.25), -0.05], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.05]]; }, (q, d, off) => [off / 6, d / 6]);
        sweep(T, lane, ia + 8, ia + n - 8, 4, s => [[-(s.wr + 0.6), -0.035], [-(s.wr + 8.6), -0.035]], (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; am.userData.noProbe = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb0b4ba, 0.9); laneMat.side = THREE.DoubleSide;
        const lm = lane.mesh(laneMat); lm.receiveShadow = true; lm.userData.far = 900; lm.userData.noProbe = true; group.add(lm);
        // the pit building, in blocks that follow the road
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, RED);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        const pod = podiumStand('MADRID', ['#AA151B', '#F1BF00', '#AA151B']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); pod.userData.far = 950; pod.userData.noProbe = true; blocks.push(pod);
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks and the podium are then drawn as one building)
    }
    // The grandstands: the usual ones (see scenery.js), every seat taken, with roofs and seats in red and in yellow,
    // turn by turn. A stand of more than one storey is several stands, each behind and above the one in front (only
    // the last has a roof). Neighbouring stands are baked together and drawn as one.
    {
        const made = [];
        ctx.standList = stands.map(st => [st[0], st[1], st[2], st[3], st[4], st[5]]);   // (the sponsors' banners and hoardings want to know where the stands are: see dressing.js)
        for (const [d, side, len, rows, gap, colour, storeys] of stands) {
            const s = at(d), w = wallOf(s, side), Rr = rowsOf(rows);
            for (let k = 0; k < storeys; k++) {
                const st = SC.grandstand(ctx, d, side * (w + gap + k * (Rr * ST.tread + 1)), len, rows, colour, k === storeys - 1);
                st.position.y += k * (Rr * ST.rise + 0.6);
                st.userData.far = 950; st.userData.noProbe = true; made.push({ st, d });
            }
        }
        // (three lots, each baked into one: the halls' side of the lap, from the hairpin round to The Avenue; the bowl
        // and the climb to it; and the rest)
        const lot = d => d >= 4400 || d < 900 ? 0 : d > 2000 && d < 2900 ? 1 : 2;
        for (let k = 0; k < 3; k++) { const those = made.filter(m => lot(m.d) === k).map(m => m.st); if (those.length) group.add(SC.mergeStatic(those)); }
    }

    const props = new Quads(true);
    const tri = (a, b, c, colour) => props.add(a, b, c, c, NO, colour);   // (three corners: a roof is cut into these)
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its
    // lower end), and the block that carries each upper storey
    for (const st of stands) {
        const [d, side, len, rows, gap, , storeys] = st, sm = at(d), w = wallOf(sm, side), Rr = rowsOf(rows), deep = Rr * ST.tread + 1.6;
        for (let k = 0; k < storeys; k++) { const p = spot(d, side, w + gap + k * (Rr * ST.tread + 1) + deep / 2 - 0.3), lift = k * (Rr * ST.rise + 0.6); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y + lift - 0.02, noUv, [0.46, 0.47, 0.5], false, [0.8, 1, 0.85]); }
    }
    // --- the tall wall round the outside of The Banked Bowl, just behind the barrier: plain concrete below, and Spain's
    // red, yellow and red along the top. (Scenery only: at the real place this corner is banked, and the wall stands
    // at the top of the banking. Here the road in front of it is flat.) ---
    {
        const g = new Geo(), TOP = 4.4, side = BOWL.side;
        const ia = T.indexAt(BOWL.from), n = Math.round(lap(BOWL.to - BOWL.from) / T.ds), grow = i => Math.min(1, (i - ia) / 8, (ia + n - i) / 8);
        sweep(T, g, ia, ia + n, 2, (s, i) => {
            const w = wallOf(s, side) + 1.0, h = Math.max(0.05, TOP * grow(i)), pts = [[side * w, -7], [side * w, h], [side * (w + 0.5), h], [side * (w + 0.5), -7]];
            return side > 0 ? pts.reverse() : pts;
        }, (q, d, off, h) => [d / 5, (h + 7) / (TOP + 7) * 3.1]);
        const tex = SC.canvasTex(256, 256, (x, w, h) => {
            x.fillStyle = '#bdbdb8'; x.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '70,70,70'},0.05)`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 2 + rnd() * 14); }
            x.fillStyle = '#c8102e'; x.fillRect(0, h * 0.02, w, h * 0.4); x.fillStyle = '#ffc400'; x.fillRect(0, h * 0.12, w, h * 0.2); x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h * 0.02); x.fillRect(0, h * 0.42, w, h * 0.02);
            x.fillStyle = 'rgba(40,40,40,0.35)'; x.fillRect(0, 0, 2, h);
        });
        const m = g.mesh(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.far = 1000; m.userData.noProbe = true; m.userData.bowlWall = true; group.add(m);
    }

    // =================================================================
    //  THE HALLS AND THE BLOCKS OF FLATS: every outline from the map, pushed up into a plain shape. A big one is an
    //  exhibition hall: long, low and pale, with a dark band along the top of its walls and, in the middle of each
    //  long side, a tall glass entrance under a flat canopy. A small one is a block of flats or offices, as many
    //  floors high as the map says (or a likely number), with a band of windows along every floor.
    // =================================================================
    {
        for (const B of builds) {
            const { pts, turn } = B, n = pts.length, hall = B.area > HALL;
            let yb = Infinity, yt = -Infinity; for (const [x, z] of pts) { const y = ground(x, z); yb = Math.min(yb, y); yt = Math.max(yt, y); }
            const floors = hall ? 0 : B.floors || (B.area > 900 ? 5 + Math.floor(R(0, 4)) : B.area > 300 ? 4 + Math.floor(R(0, 4)) : 2 + Math.floor(R(0, 2)));
            const H = hall ? (B.area > 12000 ? 17 : 13) + R(0, 1.5) : floors * 3.1 + 0.9, top = yt + H, wall = hall ? pick(PALE) : pick(FLATS), roof = hall ? dim([0.4, 0.41, 0.43], R(0.92, 1.08)) : [0.5, 0.5, 0.49];
            for (let i = 0; i < n; i++) {
                const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < 0.3) continue;
                const ox = turn * dz / len, oz = -turn * dx / len, ux = dx / len, uz = dz / len;                   // (o: straight out from this wall; u: along it)
                const shade = 0.9 + 0.1 * Math.max(-1, Math.min(1, ox * 0.6 + oz * 0.8)), lo = dim(wall, 0.8 * shade), hi = dim(wall, shade);
                const A = turn > 0 ? b : a, Bq = turn > 0 ? a : b;
                props.add([A[0], yb - 3, A[1]], [Bq[0], yb - 3, Bq[1]], [A[0], top, A[1]], [Bq[0], top, Bq[1]], NO, [lo, lo, hi, hi]);
                // something flat on this wall: from 'p' to 'q' metres along it, 'out' metres in front of it, from y0 to y1
                const face = (p, q, out, y0, y1, colour) => { const P = (t, y) => [a[0] + ux * t + ox * out, y, a[1] + uz * t + oz * out]; props.add(P(turn > 0 ? q : p, y0), P(turn > 0 ? p : q, y0), P(turn > 0 ? q : p, y1), P(turn > 0 ? p : q, y1), NO, colour); };
                if (hall) {
                    face(0, len, 0.06, top - 1.6, top - 0.2, dim(wall, 0.62));
                    face(0, len, 0.06, yb - 0.5, yt + 0.9, dim(wall, 0.5));
                    for (let t = 9; t < len - 4; t += 9) face(t - 0.1, t + 0.1, 0.05, yt + 0.9, top - 1.6, dim(wall, 0.8));   // (the joints between its panels)
                    if (len > 40) {
                        const g0 = len * 0.33, g1 = len * 0.67, gy = yt + 8;
                        face(g0, g1, 0.12, yt + 0.1, gy, GLASS);
                        for (let t = g0 + 6; t < g1 - 1; t += 6) face(t - 0.15, t + 0.15, 0.16, yt + 0.1, gy, dim(wall, 0.9));   // (the frames between its panes)
                        const P = (t, out) => [a[0] + ux * t + ox * out, gy + 0.3, a[1] + uz * t + oz * out];
                        props.add(P(g0 - 3, 0), P(g1 + 3, 0), P(g0 - 3, 6), P(g1 + 3, 6), NO, dim(wall, 0.72)); { const U = (t, out) => { const p = P(t, out); return [p[0], gy + 0.24, p[2]]; }; props.add(U(g0 - 3, 0), U(g1 + 3, 0), U(g0 - 3, 6), U(g1 + 3, 6), NO, SOFFIT); } props.add(P(g0 - 3, 6), P(g1 + 3, 6), [P(g0 - 3, 6)[0], gy + 1, P(g0 - 3, 6)[2]], [P(g1 + 3, 6)[0], gy + 1, P(g1 + 3, 6)[2]], NO, dim(wall, 0.95));
                    }
                } else if (len > 5) for (let f = 0; f < floors; f++) face(0.9, len - 0.9, 0.06, yt + 1.3 + f * 3.1, yt + 2.8 + f * 3.1, GLASS);
            }
            // the flat roof, with a low wall round its edge (the outline again, a little higher) on a hall
            const t3 = triangles(pts); let covered = 0;
            for (let k = 0; k < t3.length; k += 3) { const [a, b, c] = [pts[t3[k]], pts[t3[k + 1]], pts[t3[k + 2]]]; tri([a[0], top, a[1]], [c[0], top, c[1]], [b[0], top, b[1]], roof); covered += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; }
            if (Math.abs(covered - B.area) > 0.02 * B.area + 1) (stats.roofGaps = stats.roofGaps || []).push([Math.round(B.cx), Math.round(B.cz), Math.round(B.area), Math.round(covered)]);   // (for the tests: a roof that is not whole)
        }
    }

    // =================================================================
    //  THE MOTORWAY: a concrete deck on legs, with a low wall along each edge and down the middle, and a few cars and
    //  lorries on it. It runs right across the map and on out into the haze both ways. A leg is left out wherever the
    //  road or its run-off is too close, so the lap passes cleanly underneath, twice.
    // =================================================================
    {
        const { wide, under, top } = MOTORWAY; let legs = 0;
        for (let i = 0; i < mw.length - 1; i++) {
            const a = mw[i], b = mw[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (Math.hypot(mx, mz) > MOTORWAY.reach) continue;
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]), hd = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), c = Math.cos(hd), s = Math.sin(hd), O = (along, across) => [mx + along * c + across * s, mz - along * s + across * c];
            props.box(mx, mz, hd, len + 0.4, wide, under, top, noUv, [0.56, 0.56, 0.54], true, [0.62, 1, 0.9]);
            props.box(mx, mz, hd, len + 0.4, wide - 1.2, top, top + 0.04, noUv, [0.21, 0.22, 0.24], true);   // (its top is dark asphalt)
            { const y = under - 0.03, h = len / 2 + 0.2, [ax, az] = O(-h, -wide / 2), [bx, bz] = O(h, -wide / 2), [cx, cz] = O(-h, wide / 2), [dx, dz] = O(h, wide / 2); props.add([ax, y, az], [bx, y, bz], [cx, y, cz], [dx, y, dz], NO, SOFFIT); }   // (its underside, in shade: a cool grey, so the light off the dry ground does not turn it green)
            for (const e of [-1, 0, 1]) { const [px, pz] = O(0, e * (wide / 2 - 0.25)); props.box(px, pz, hd, len + 0.4, e ? 0.5 : 0.7, top, top + 1.0, noUv, [0.8, 0.8, 0.77], true, [0.9, 1, 0.9]); }
            // the legs at the start of this piece: two square columns with a beam across their heads
            const col = [O(-len / 2, -wide * 0.27), O(-len / 2, wide * 0.27)], probes = [-0.5, -0.27, 0, 0.27, 0.5].map(e => O(-len / 2, wide * e));
            if (probes.some(([x, z]) => { const bs = beside(x, z); return bs && bs.clear < 3.5; }) || fromEdge(a[0], a[1]) < 20) continue;
            for (const [x, z] of col) props.box(x, z, hd, 2.3, 2.3, ground(x, z) - 1.5, under - 1.3, noUv, CONC, false, [0.74, 1, 0.86]);
            { const [x, z] = O(-len / 2, 0); props.box(x, z, hd, 2.8, wide - 3, under - 1.3, under, noUv, dim(CONC, 0.96), false, [0.8, 1, 0.86]); }
            legs++;
        }
        // the traffic: each in its own lane, keeping to the right
        for (let i = 2; i < mw.length - 3; i++) {
            const a = mw[i], b = mw[i + 1]; if (Math.hypot(a[0], a[1]) > 1500 || rnd() > 0.7 * Math.min(1, dens / 0.75)) continue;
            const hd = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), c = Math.cos(hd), s = Math.sin(hd), e = rnd() < 0.5 ? -1 : 1, across = e * R(3, wide / 2 - 3), along = R(0, MOTORWAY.span), x = a[0] + along * c + across * s, z = a[1] - along * s + across * c;
            if (rnd() < 0.25) { const col = pick([[0.92, 0.92, 0.92], [0.85, 0.2, 0.16], [0.14, 0.3, 0.6], [0.95, 0.74, 0.1]]); props.box(x, z, hd, 9, 2.5, top + 0.5, top + 3.7, noUv, col, true, [0.8, 1, 0.9]); props.box(x - e * 6 * c, z + e * 6 * s, hd, 2.4, 2.4, top + 0.4, top + 2.8, noUv, [0.84, 0.84, 0.82], true, [0.8, 1, 0.9]); }
            else { props.box(x, z, hd, 4.5, 1.85, top + 0.25, top + 0.9, noUv, pick(PAINTS), true, [0.7, 1, 0.9]); props.box(x + e * 0.25 * c, z - e * 0.25 * s, hd, 2.5, 1.66, top + 0.9, top + 1.46, noUv, GLASS, true); }
        }
        stats.legs = legs;
    }

    // =================================================================
    //  THE CAR PARKS: on the tarmac round the halls, well back from the road, cars stand nose to nose in double rows
    //  with a lane between each pair of rows. Each is two plain boxes, all part of the one mesh.
    // =================================================================
    {
        let cars = 0; const most = 900, keep = 0.92 * Math.min(1, dens / 0.75), bi = {};
        for (let z = z0 + 200; z < z1 - 200 && cars < most; z += 17) for (let x = x0 + 200; x < x1 - 200 && cars < most; x += 2.7) {
            const lot = Math.sin(Math.floor(x / 62) * 12.9898 + Math.floor(z / 68) * 78.233) * 43758.5453, full = lot - Math.floor(lot);
            if (full < 0.9 || Math.abs(x % 62) < 7 || rnd() > keep) continue;   // (only some lots are in use today; a lane runs across every 62 m; and not every bay is taken)
            const near = fromBuilding(x, z, bi); if (near < 9 || near > 52 || !bi.who || bi.who.area < HALL) continue;
            const b = beside(x, z); if (b && b.clear < 16 || mwOff(x, z) < MOTORWAY.wide / 2 + 8 || inStand(x, z, 8) || lakeAt(x, z) < 2.2) continue;
            for (const row of [-2.6, 2.6]) {
                if (rnd() < 0.2 || fromBuilding(x, z + row) < 6) continue;
                const y = ground(x, z + row), col = pick(PAINTS), nose = row < 0 ? 1 : -1;
                props.box(x, z + row, Math.PI / 2, 4.4, 1.8, y + 0.2, y + 0.85, noUv, col, true, [0.7, 1, 0.9]); props.box(x, z + row + nose * 0.3, Math.PI / 2, 2.4, 1.62, y + 0.85, y + 1.4, noUv, GLASS, true);
                cars++;
            }
        }
        stats.parked = cars;
    }

    // =================================================================
    //  THE LAKE in The Park: one flat sheet of water with a clean curved edge (sixty-four straight pieces), a pale
    //  stone kerb right round it and a sandy path round that. Cars never drive on water: it is a long way from any wall.
    // =================================================================
    {
        const n = 64, pos = [LAKE.x, lakeY, LAKE.z], idx = [], ring = k => k / n * Math.PI * 2;
        for (let k = 0; k < n; k++) { const [x, z] = lakePt(ring(k)); pos.push(x, lakeY, z); idx.push(0, 1 + (k + 1) % n, 1 + k); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f6f90, roughness: 0.22, metalness: 0.15 })); water.receiveShadow = true; water.userData.far = 1500; water.userData.noProbe = true; water.userData.lake = true; water.raycast = () => {}; group.add(water);
        const STONE = [0.88, 0.86, 0.8], PATH = [0.9, 0.8, 0.6], kerb = lakeY + 0.12, floor = lakeY - 0.11;
        for (let k = 0; k < n; k++) {
            const a0 = ring(k), a1 = ring(k + 1), P = (ang, out, y) => { const [x, z] = lakePt(ang, out); return [x, y, z]; };
            props.add(P(a0, -0.3, kerb), P(a1, -0.3, kerb), P(a0, 2.0, kerb), P(a1, 2.0, kerb), NO, STONE);
            props.add(P(a0, 2.0, kerb), P(a1, 2.0, kerb), P(a0, 2.0, kerb - 1.2), P(a1, 2.0, kerb - 1.2), NO, dim(STONE, 0.8));
            props.add(P(a1, -0.3, kerb), P(a0, -0.3, kerb), P(a1, -0.3, kerb - 1.2), P(a0, -0.3, kerb - 1.2), NO, dim(STONE, 0.7));
            props.add(P(a0, 7, floor), P(a1, 7, floor), P(a0, 10.5, floor), P(a1, 10.5, floor), NO, PATH);
        }
        let clear = Infinity; for (let k = 0; k < n; k++) { const [x, z] = lakePt(ring(k)), b = beside(x, z); if (b) clear = Math.min(clear, b.clear); }
        stats.lakeToWall = Math.round(clear); stats.lakeY = +lakeY.toFixed(2);
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }

    // =================================================================
    //  FAR AWAY AND OVERHEAD
    // =================================================================
    // The four towers on the western horizon: tall plain shapes a long way beyond everything else, drawn in the
    // colour of the haze (a little darker and bluer), so that they stand out against the sky as far-off things do.
    const towerMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    {
        const q = new Quads(true), y0 = -20;
        for (const [along, w, dp, tall, turn] of TOWERS.row) {
            const z = TOWERS.z + along, shades = [1, 0.86, 0.94, 0.8];
            // (each wall its own shade; a top a little narrower than the tower, so that no two have the same outline)
            for (const [ww, dd, a, b] of [[w, dp, y0, tall * 0.9], [w * 0.8, dp * 0.8, tall * 0.9, tall]]) q.box(TOWERS.x, z, turn, ww, dd, a, b, noUv, [1, 1, 1], true, null);
            const first = q.col.length - 2 * 5 * 4 * 3; for (let f = 0; f < 10; f++) for (let v = 0; v < 4; v++) for (let e = 0; e < 3; e++) q.col[first + (f * 4 + v) * 3 + e] = shades[f % 5 % 4] * (f % 5 === 4 ? 1.04 : 1);
        }
        const m = q.mesh(towerMat); m.userData.always = true; m.userData.noProbe = true; m.userData.towers = true; m.raycast = () => {}; group.add(m);
    }
    // The aeroplanes: two plain white airliners, one a long way behind the other, coming in to land at the airport
    // next door. They are one thing to draw, and it slides slowly along a straight line: when the first has gone into
    // the haze the pair jump back, so the second is now where the first one was.
    const planes = new THREE.Group(), fly = { t: 900 };
    {
        const q = new Quads(true), WHITE = [0.96, 0.96, 0.95], GREY = [0.62, 0.64, 0.68], k = PLANES.size;
        for (const back of [0, -PLANES.apart]) {
            const y = -back * PLANES.sink, B = (x, zz, w, dp, a, b, colour) => q.box(back + x * k, zz * k, 0, w * k, dp * k, y + a * k, y + b * k, noUv, colour, true, [0.86, 1, 0.92]);
            B(0, 0, 36, 4.2, -2.1, 2.1, WHITE); B(19.5, 0, 3.4, 3.2, -1.7, 1.5, WHITE); B(22, 0, 2, 2, -1.2, 0.8, WHITE);        // the body, and its nose
            B(-19.5, 0, 4, 3, -1, 1.9, WHITE); B(-22.5, 0, 2.6, 1.8, 0, 1.8, WHITE);                                             // its tail end
            for (const e of [-1, 1]) { B(0, e * 6.5, 7.5, 9, -1.3, -0.7, WHITE); B(-2, e * 14, 5, 7, -1.1, -0.6, WHITE); B(-3.6, e * 19.5, 3, 4.5, -0.9, -0.5, WHITE); }   // the wings, swept back
            for (const e of [-1, 1]) B(2.5, e * 7, 5, 2.2, -3.3, -1.4, GREY);                                                    // an engine under each
            for (const e of [-1, 1]) B(-20.5, e * 4.5, 3.4, 5.5, 0.6, 1.0, WHITE);                                               // the tailplane
            B(-20, 0, 5.5, 0.6, 1.9, 6.4, WHITE); B(-21.6, 0, 3.4, 0.6, 6.4, 8.6, WHITE);                                         // the fin
            B(4, 0, 27, 4.3, 0.3, 0.75, [0.3, 0.36, 0.44]);                                                                       // a row of windows
        }
        const m = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })); m.raycast = () => {}; m.frustumCulled = false; planes.add(m);
        planes.rotation.y = (90 - PLANES.bearing) * Math.PI / 180;   // (local +x is the way they fly)
        planes.userData.always = true; planes.userData.noProbe = true; planes.userData.planes = true; group.add(planes);
    }
    const flyTo = () => {
        const b = PLANES.bearing * Math.PI / 180, s = (fly.t * PLANES.speed) % PLANES.apart - PLANES.apart * 0.42;   // (metres past the spot the line is drawn through)
        planes.position.set(PLANES.x + Math.sin(b) * s, PLANES.y - PLANES.sink * s, PLANES.z - Math.cos(b) * s);
    };
    flyTo();

    // --- advertising and braking boards ---
    const bowlAt = (d, side) => side === BOWL.side && inZone(lap(d), BOWL.from - 12, BOWL.to + 12);
    const crowded = (d, side) => { const s = at(d), p = T.pathAt(d, side * (wallOf(s, side) + 3), 0); return fromBuilding(p.x, p.z) < 4 || mwOff(p.x, p.z) < MOTORWAY.wide / 2 + 4; };
    const before = group.children.length;
    boards(ctx, { braking: BRAKING, skip: (d, side) => side < 0 && inPits(d, 30) || bowlAt(d, side) || onStand(ctx.standList, L, d, side, 0) || !!standAt(lap(d), side) || crowded(d, side) });
    for (const o of group.children.slice(before)) o.userData.noProbe = true;   // (the marker boards are left out of the cars' reflections: fewer things to draw)

    // =================================================================
    //  WHAT GROWS: young trees in rows along The Avenue and round the lake, and scattered over The Park's lawns; a few
    //  among the blocks of flats and round the halls; and low, dry scrub in clumps over the plain.
    // =================================================================
    {
        const trees = [], tufts = [], DRY = [1.5, 1.3, 0.8], GREEN = [1.0, 1.1, 0.8];
        const free = (x, z, gap) => {
            if (fromEdge(x, z) < 20 || fromBuilding(x, z) < 5 || mwOff(x, z) < MOTORWAY.wide / 2 + 5 || lakeAt(x, z) < 1 + 13 / LAKE.b || inStand(x, z, 6)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (b.side < 0 && inPits(b.s.d, 15) && b.clear < PITS.deep + 4) return false;
            return true;
        };
        const tree = (x, z, size, tint = GREEN) => { if (free(x, z, 5)) trees.push({ x, z, y: ground(x, z) - 0.1, size, shadow: false, shade: R(0.86, 1.0), tint }); };
        // rows along both sides of The Avenue, and along the road north of the halls
        for (const [from, to] of [[560, 1290], [4060, 4200], [4380, 4600]]) for (let d = from; d < to; d += 15 / Math.min(1, dens / 0.75)) for (const side of [1, -1]) { const s = at(d), p = T.pathAt(d, side * (wallOf(s, side) + 7), 0); tree(p.x, p.z, R(0.7, 0.85)); }
        // a ring of them round the lake, outside its path
        for (let k = 0, n = Math.round(46 * Math.min(1, dens / 0.75)); k < n; k++) { const [x, z] = lakePt(k / n * Math.PI * 2, 17); tree(x, z, R(0.7, 0.9)); }
        // The Park: young trees scattered over the lawns, thicker towards the lake
        for (let k = 0, n = Math.round(520 * dens / 0.75); k < n; k++) {
            const a = R(0, Math.PI * 2), r = LAKE.park * Math.sqrt(rnd()), x = LAKE.x + Math.cos(a) * r, z = LAKE.z + Math.sin(a) * r;
            if (lakeAt(x, z) < 1.5) continue;
            tree(x, z, R(0.6, 1.0));
        }
        // among the blocks of flats and round the halls
        for (let k = 0, n = Math.round(1500 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 40, x1 - 40), z = R(z0 + 40, z1 - 40), near = fromBuilding(x, z), b = beside(x, z);
            if (near > 26 || near < 6 || b && b.clear < 9) continue;
            tree(x, z, R(0.65, 0.95));
        }
        // dry scrub over the plain, in clumps
        for (let k = 0, n = Math.round(2600 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), clump = 0.5 + 0.5 * Math.sin(x * 0.021 + 1.7 * Math.sin(z * 0.013)) * Math.sin(z * 0.019 + 0.4);
            if (clump < 0.42 + 0.3 * rnd() || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.park - 40 || fromBuilding(x, z) < 30 || !free(x, z, 12)) continue;
            tufts.push({ x, z, y: ground(x, z) - 0.06, size: R(0.5, 1.2), shadow: false, shade: R(0.7, 0.95), tint: rnd() < 0.6 ? DRY : GREEN });
        }
        const before = group.children.length;
        SC.plantTrees(ctx, trees, [['slim', 0.6], ['round', 0.4]], false);
        SC.plantTrees(ctx, tufts, SC.TREE_MIX.hedge, false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (left out of the cars' reflections)
        ctx.treeCount = trees.length + tufts.length;
    }
    return {
        // the far-off towers take the colour of the haze, whatever the weather and the time of day
        setLook(look, direct) { towerMat.color.copy(fogColour(look, direct)).lerp(new THREE.Color(0.3, 0.38, 0.54).multiply(fogColour(look, direct)), 0.8); },
        update(dt) { fly.t += dt || 0; flyTo(); }
    };
}
