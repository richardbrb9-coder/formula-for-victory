// Formula for Victory: what stands around China's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a big modern circuit on dead flat land that used to be marsh, on a mild, hazy
// spring day. A giant main grandstand in two tiers under a row of round white roofs like lotus leaves; two great
// wing-shaped bridges that span the road from the grandstand to the pits, one at each end of the pit straight, each
// standing on a pair of glass towers; a paddock of little pavilions on stilts over a lake behind the pits, joined by
// plank walkways; flat lawns, long straight drainage canals, ponds with reed beds, and rows of young trees; fields of
// yellow flowers and green crops beyond the fence; and, further off, estates of tall apartment towers and low houses.
// The ground is one grid of points (see barcelona-scenery.js and canada-scenery.js, which work the same way): beside
// the road it follows the road's height, a touch below it; the lake, the ponds and the canals are hollows in it with
// one sheet of water lying in them all. The canals run along the grid's own lines and the lake's banks are one steady
// slope, so every water's edge is a clean straight line. Nothing was downloaded for this circuit, and nothing is
// named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// The main grandstand, on the left of the main straight: from..to are metres from the start line. A lower tier of
// six ordinary stands without their roofs, and behind and above them one long upper tier under the round roofs.
const MAIN = { from: -257, to: 188, lower: 6, rows: 12, gap: 3.5, tier: [27.5, 9, 51.5, 25], back: 57, top: 27.5, leaves: 10, leafR: 26.5, leafAt: 45 };
// the two wing bridges: metres from the start line; from how far right of the road's middle to how far left; how long
// they are along the road, how thick, how high their underside is at each end, and how much higher in the middle
const WINGS = [-276, 236], WING = { right: 60, left: 64, chord: 34, thick: 6.6, under: 26.5, bow: 5 };
// the other grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]
const STANDS = [
    [452, 1, 60, 10, 4], [528, 1, 60, 10, 4], [668, 1, 50, 8, 4],                 // round the outside of The Snail
    [1512, 1, 50, 8, 4],                                                          // the Turn 6 hairpin
    [2262, 1, 50, 8, 4],                                                          // Turn 8
    [3040, -1, 50, 8, 4], [3310, 1, 60, 8, 4],                                    // Turn 11, and the long Turn 13
    [4545, 1, 70, 10, 4], [4662, 1, 60, 10, 4], [4752, 1, 50, 10, 4], [4950, 1, 60, 8, 4]   // the Turn 14 hairpin: the way in, round the outside, and the way out
];
const BRAKING = [400, 1462, 3028, 4662];                                          // the big stops: Turns 1, 6, 11 and 14
const PITS = { from: -232, to: 190, front: 27, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the main straight
// The lake behind the pits, measured from the start line: t is metres along the main straight, c metres to its right.
// And the pavilions that stand in it on stilts: rows at these c, every 'step' metres from t0 to t1.
const LAKE = { t0: -262, t1: 196, c0: 84, c1: 268 }, HUTS = { rows: [106, 138, 170], t0: -214, t1: 150, step: 33, spines: [122, 154], stubs: [-180, -50, 84] };
// ponds: [x, z (metres on the map), half-length east to west, half-length north to south]
const PONDS = [[-470, -300, 105, 62], [-640, 70, 46, 80], [330, -345, 125, 62], [735, 300, 70, 110], [-690, 560, 95, 55], [-158, -452, 50, 44]];
// long, straight waters beside two of the straights, 40 m wide: [from, to (metres round the lap), side (1 left), from how far beyond the road's middle, to how far]
const STRIPS = [[3720, 4470, 1, 50, 90], [2700, 2915, 1, 50, 90]];
// canals, 12 m wide, along the lines of the ground's grid: [x, from z, to z] and [z, from x, to x] (metres on the map, moved to the nearest line)
const CANALS_NS = [[-800, -900, 900], [228, -900, 120], [760, -900, 900]], CANALS_EW = [[-668, -1100, 1100], [-168, -1100, 1100], [640, -1100, 1100]];
// estates of apartment towers: [x, z, across, deep, storeys' height, which way they face]
const ESTATES = [[400, -470, 4, 3, 78, 0.2], [650, -230, 3, 4, 92, 0.2], [840, 70, 3, 3, 70, -0.1], [130, -760, 5, 2, 64, 0.2], [-330, -800, 4, 2, 58, 0], [900, 470, 3, 3, 84, -0.1], [-930, -260, 3, 3, 60, 0.3], [-560, 800, 4, 2, 52, 0]];
// low houses in rows: [x, z, rows, houses in a row, which way]
const VILLAGES = [[560, -560, 4, 9, 0.2], [860, -130, 5, 6, 0.2], [-120, -700, 3, 8, 0.1], [-760, -560, 4, 7, 0], [-900, 180, 4, 6, 0.3], [330, 760, 4, 9, 0], [-240, 720, 3, 8, 0]];
const CELL = 12, MARGIN = 400, VERGE = 2, DROP = 0.14, WATER = -0.46, BANK = 18, SLOPE = 0.0165, GUARD = 28;
const BW = 13, BD = 9;                                                            // the farmland's plots: blocks of this many squares of the grid, with a bank one square wide between them
const WALLS = [[0.93, 0.9, 0.84], [0.9, 0.86, 0.8], [0.86, 0.88, 0.9], [0.94, 0.86, 0.8], [0.88, 0.9, 0.86], [0.95, 0.93, 0.9]];
const ROOFS = [[0.56, 0.2, 0.14], [0.36, 0.38, 0.42], [0.5, 0.24, 0.18], [0.3, 0.34, 0.4]];

export function chinaScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const lap = d => ((d % L) + L) % L;
    PITS.groups = [L - 204, L - 154, L - 104, L - 54, -4];
    // the main grandstand's lower tier, as a list like STANDS
    const LOWER = []; for (let k = 0; k < MAIN.lower; k++) LOWER.push([lap(MAIN.from + 35 + k * (MAIN.to - MAIN.from - 70) / (MAIN.lower - 1)), 1, 70, MAIN.rows, MAIN.gap]);
    const ALL_STANDS = [...LOWER, ...STANDS];
    // the main straight's own measure: t metres along it from the start line, c metres to its right, h metres above it
    const S0 = samples[0], UX = S0.t.x, UZ = S0.t.z, HD = S0.heading;
    const tc = (x, z) => [(x - S0.p.x) * UX + (z - S0.p.z) * UZ, -((x - S0.p.x) * S0.n.x + (z - S0.p.z) * S0.n.z)];
    const xz = (t, c) => [S0.p.x + UX * t - S0.n.x * c, S0.p.z + UZ * t - S0.n.z * c], P3 = (t, c, h) => [S0.p.x + UX * t - S0.n.x * c, S0.p.y + h, S0.p.z + UZ * t - S0.n.z * c];

    // =================================================================
    //  THE LIE OF THE LAND: FLAT, WITH WATER IN IT
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);            // (for the height of the land between the roads: every fifth sample)
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // the pit lane from the map, wherever it runs outside the track's own wall (see THE PITS below)
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]); if (b && b.clear > 1.6) lane.push(whole[i], whole[i + 1]); else if (lane.length > 40) break; else lane.length = 0; }
    const laneBox = [Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < lane.length; i += 2) { laneBox[0] = Math.min(laneBox[0], lane[i]); laneBox[1] = Math.max(laneBox[1], lane[i]); laneBox[2] = Math.min(laneBox[2], lane[i + 1]); laneBox[3] = Math.max(laneBox[3], lane[i + 1]); }
    const laneDist = (x, z) => { if (x < laneBox[0] - 60 || x > laneBox[1] + 60 || z < laneBox[2] - 60 || z > laneBox[3] + 60) return 999; let b = Infinity; for (let i = 0; i < lane.length; i += 2) { const d = (lane[i] - x) ** 2 + (lane[i + 1] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
    // how far beyond its wall the ground beside the road is kept level with it: right under the main grandstand and
    // the wings' feet, across the paddock, and behind every other stand
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const inMain = (d, pad = 0) => inZone(lap(d), lap(WINGS[0] - 30 - pad), WINGS[1] + 30 + pad);
    const flatBeyond = (s, side) => {
        if (side < 0 && inZone(s.d, lap(WINGS[0] - 26), WINGS[1] + 26)) return PITS.deep - s.wr + 8;
        if (side > 0 && inMain(s.d)) return WING.left + 14 - s.wl;
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 14 : VERGE + 16;   // (more than one square of the grid from corner to corner, so that no square that reaches the road has a corner on higher ground)
    };
    // how far a spot is beyond the level ground beside the nearest road or the pit lane (less than nothing: on it)
    const beyond = (x, z) => { const b = beside(x, z), over = b ? b.clear - flatBeyond(b.s, b.side) : 200; return Math.min(over, laneDist(x, z) - 9); };
    // is a spot inside the lap?
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };

    // --- the water: how far from the water's edge each corner of the grid is (metres; less than nothing out on the
    // water). The lake and the ponds first, rounded off a little; then the canals, which lie exactly along the grid's
    // lines; and no water at all close to a road, a stand, the paddock or the pit lane ---
    const line = (v, o) => Math.round((v - o) / CELL) * CELL + o;        // (the nearest line of the grid)
    const canalsNS = CANALS_NS.map(([x, a, b]) => [line(x, x0), a, b]), canalsEW = CANALS_EW.map(([z, a, b]) => [line(z, z0), a, b]);
    const shoreGrid = new Float32Array((nx + 1) * (nz + 1)), overGrid = new Float32Array((nx + 1) * (nz + 1));
    const strips = STRIPS.map(([da, db, side, c0, c1]) => { const a = at(da).p, b = at(db).p, len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len; return { a, ux, uz, vx: uz * side, vz: -ux * side, len, c0, c1 }; });
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + i * CELL, z = z0 + j * CELL, [t, c] = tc(x, z);
        let f = -Math.min(t - LAKE.t0, LAKE.t1 - t, c - LAKE.c0, LAKE.c1 - c);
        for (const [px, pz, a, b] of PONDS) f = Math.min(f, (Math.hypot((x - px) / a, (z - pz) / b) - 1) * Math.min(a, b) + 5 * Math.sin(x * 0.03 + 1.1) * Math.sin(z * 0.027 + 0.3));
        for (const q of strips) { const dx = x - q.a.x, dz = z - q.a.z, st = dx * q.ux + dz * q.uz, sc = dx * q.vx + dz * q.vz; f = Math.min(f, -Math.min(st, q.len - st, sc - q.c0, q.c1 - sc)); }
        shoreGrid[j * (nx + 1) + i] = Math.max(-60, Math.min(60, f)); overGrid[j * (nx + 1) + i] = beyond(x, z);
    }
    for (let pass = 0; pass < 2; pass++) {
        const src = shoreGrid.slice(), g = (i, j) => src[Math.max(0, Math.min(nz, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) shoreGrid[j * (nx + 1) + i] = (4 * g(i, j) + 2 * (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1)) + g(i - 1, j - 1) + g(i + 1, j - 1) + g(i - 1, j + 1) + g(i + 1, j + 1)) / 16;
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + i * CELL, z = z0 + j * CELL, k = j * (nx + 1) + i; let f = shoreGrid[k];
        for (const [cx, a, b] of canalsNS) if (z > a && z < b) f = Math.min(f, Math.max(Math.abs(x - cx) - CELL / 2, a + 30 - z, z - b + 30));
        for (const [cz, a, b] of canalsEW) if (x > a && x < b) f = Math.min(f, Math.max(Math.abs(z - cz) - CELL / 2, a + 30 - x, x - b + 30));
        shoreGrid[k] = Math.max(f, BANK + 1 - overGrid[k], 60 - fromEdge(x, z));
    }
    // (a scrap of water too small to be a pond, left where the level ground beside the roads has cut a canal short, is filled in)
    {
        const seen = new Uint8Array(shoreGrid.length);
        for (let k0 = 0; k0 < shoreGrid.length; k0++) {
            if (seen[k0] || shoreGrid[k0] >= 0) continue;
            const part = [k0]; seen[k0] = 1;
            for (let n = 0; n < part.length; n++) { const k = part[n], i = k % (nx + 1), j = (k - i) / (nx + 1); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i2 = i + a, j2 = j + b, k2 = j2 * (nx + 1) + i2; if (i2 >= 0 && i2 <= nx && j2 >= 0 && j2 <= nz && !seen[k2] && shoreGrid[k2] < 0) { seen[k2] = 1; part.push(k2); } } }
            if (part.length < 7) for (const k of part) shoreGrid[k] = 6;
        }
    }
    const grid2 = (table, x, z) => { const fx = Math.max(0, Math.min(nx - 1e-3, (x - x0) / CELL)), fz = Math.max(0, Math.min(nz - 1e-3, (z - z0) / CELL)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => table[b * (nx + 1) + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    const shore = (x, z) => fromEdge(x, z) < 0 ? 60 : grid2(shoreGrid, x, z);

    // The height of the ground at any spot: beside a road it is level with that road (a touch below it); between two
    // roads it slopes from one's height to the other's, and where one runs lower than another close by, the lower one
    // wins; everywhere else it is flat, with hardly a ripple; and it runs down a low bank into the water.
    function land(x, z, f, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd);
        let y = sy / sw * smooth(150, 50, dist) - DROP + 0.22 * (1 + Math.sin(x * 0.013 + 0.6) * Math.cos(z * 0.011 + 1.9)) * smooth(30, 120, dist);
        let near = null, nd = Infinity, low = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < low) low = r.p.y;
        });
        if (near && nd < 30) y = near.p.y - DROP + (y - near.p.y + DROP) * smooth(0, 30, nd);
        if (low - DROP < y) y = low - DROP;
        const ld = laneDist(x, z); if (ld < 30) y = -DROP + (y + DROP) * smooth(9, 30, ld);
        y = -DROP + (y + DROP) * smooth(0, 150, fromEdge(x, z));
        const rim = WATER + BANK * SLOPE; y = f < BANK ? WATER + Math.max(-40, f) * SLOPE : rim + (y - rim) * smooth(BANK, GUARD, f);
        if (info) { info.dist = dist; info.road = Math.min(nd, ld - 9); }
        return y;
    }
    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => fromEdge(x, z) < 0 ? -DROP : gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)

    // where the buildings beyond the fence stand: [x, z, how far to keep everything else away]
    const built = [];
    for (const [x, z, na, nb] of ESTATES) built.push([x, z, Math.max(na * 58, nb * 74) / 2 + 40]);
    for (const [x, z, rows, n] of VILLAGES) built.push([x, z, Math.max(rows * 26, n * 16) / 2 + 30]);
    const onBuilt = (x, z, pad = 0) => built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + pad) ** 2);

    // which kind of plot each square of the grid lies in (0 none, 1 yellow flowers, 2 a green crop, 3 wet ploughed
    // earth, 4 a flooded paddy), as barcelona-scenery.js has them
    const cropOf = new Uint8Array(nx * nz);
    const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const fieldKind = (i, j) => { const t = dice(Math.floor(i / BW), Math.floor(j / BD)); return t < 0.34 ? 1 : t < 0.62 ? 2 : t < 0.76 ? 3 : t < 0.9 ? 4 : 0; };
    const cropAt = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : cropOf[j * nx + i]; };
    // --- the land itself: mown lawn near the road, rougher and paler grass further off, muddy green along the water's
    // edge; and the farmland's plots. Two meshes that share one set of corners: every square of the grid belongs to one
    // or the other ---
    {
        const NV = (nx + 1) * (nz + 1), pos = gridPos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), soil = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), info = {}, farmed = new Uint8Array(NV);
        const c = new THREE.Color(), lawn = new THREE.Color(0.8, 1.0, 0.62), lawn2 = new THREE.Color(0.9, 1.06, 0.66), rough = new THREE.Color(0.9, 0.94, 0.6), marsh = new THREE.Color(0.66, 0.8, 0.5), bank = new THREE.Color(0.62, 0.66, 0.46), edge = new THREE.Color(0.84, 0.92, 0.62);
        const ground4 = [null, new THREE.Color(0.98, 0.84, 0.14), new THREE.Color(0.42, 0.62, 0.26), new THREE.Color(0.46, 0.37, 0.28), new THREE.Color(0.46, 0.58, 0.6), new THREE.Color(0.5, 0.56, 0.36)];
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, k = j * (nx + 1) + i, f = shoreGrid[k], y = land(x, z, f, info), inside = infield(x, z);
            // (lawn in two greens, in broad bands; rougher, yellower grass away from the road; a damp, darker green
            // in patches; mud and reeds' green beside the water)
            c.copy(lawn).lerp(lawn2, smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.012))).lerp(rough, 0.75 * smooth(40, 130, info.road)).lerp(marsh, 0.6 * smooth(0.55, 0.85, 0.5 + 0.5 * Math.sin(x * 0.009 + 1.3 * Math.sin(z * 0.007)) * Math.cos(z * 0.008 - 0.8)) * smooth(30, 90, info.road));
            c.lerp(bank, smooth(9, 1, f) * 0.8).offsetHSL(0, 0, (Math.random() - 0.5) * 0.022).lerp(edge, smooth(150, 0, fromEdge(x, z)));
            // farmland: outside the lap, well away from the road, the water and the buildings
            if (!inside && info.road > 55 && f > 30 && fromEdge(x, z) > 40 && !onBuilt(x, z, 20)) farmed[k] = 1;
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
        }
        // Each plot is a clean rectangle: where the farmland stops short of a block of the grid (near the road, the water
        // or a building) the plot shrinks to the biggest rectangle that still fits, or goes if that is too small. Its
        // edge is a grassy bank; inside it, the plot's own colour.
        const ok = (i, j) => { const k = j * (nx + 1) + i; return farmed[k] && farmed[k + 1] && farmed[k + nx + 1] && farmed[k + nx + 2]; };
        const paint = (i, j, kind) => { const k = j * (nx + 1) + i; c.copy(ground4[kind]).offsetHSL(0, 0, (dice(i + 0.5, j + 0.5) - 0.5) * 0.03); soil[k * 3] = c.r; soil[k * 3 + 1] = c.g; soil[k * 3 + 2] = c.b; };
        for (let bj = 0; bj * BD < nz; bj++) for (let bi = 0; bi * BW < nx; bi++) {
            const ia = bi * BW, ja = bj * BD, iw = Math.min(BW - 1, nx - ia), jd = Math.min(BD - 1, nz - ja), kind = fieldKind(ia, ja);
            if (!kind) continue;
            const up = new Array(iw).fill(0); let best = null, area = 0;
            for (let b = 0; b < jd; b++) {
                for (let a = 0; a < iw; a++) up[a] = ok(ia + a, ja + b) ? up[a] + 1 : 0;
                for (let a = 0; a < iw; a++) { let h = Infinity; for (let e = a; e < iw && up[e]; e++) { h = Math.min(h, up[e]); const wd = e - a + 1; if (wd >= 4 && h >= 3 && wd * h > area) { area = wd * h; best = [ia + a, ja + b - h + 1, ia + e, ja + b]; } } }
            }
            if (!best) continue;
            const [ci0, cj0, ci1, cj1] = best;
            for (let j = cj0; j <= cj1 + 1; j++) for (let i = ci0; i <= ci1 + 1; i++) paint(i, j, i === ci0 || i === ci1 + 1 || j === cj0 || j === cj1 + 1 ? 5 : kind);
            for (let j = cj0; j <= cj1; j++) for (let i = ci0; i <= ci1; i++) cropOf[j * nx + i] = kind;
        }
        const grassIdx = [], soilIdx = [];
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; (cropOf[j * nx + i] ? soilIdx : grassIdx).push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
        // Beyond the edge of that mesh the flat land carries on, level, out into the haze (the same grass picture, in the
        // colour the mesh has at its edge). It goes into the same mesh as the grass: one thing to draw, not two.
        const q = new Quads(true), far = 3600, ec = [edge.r, edge.g, edge.b];
        const flat = (ax, az, bx, bz) => q.add([ax, -DROP, az], [bx, -DROP, az], [ax, -DROP, bz], [bx, -DROP, bz], [ax / 9, az / 9, bx / 9, az / 9, ax / 9, bz / 9, bx / 9, bz / 9], ec);
        flat(x0 - far, z0 - far, x1 + far, z0); flat(x0 - far, z1, x1 + far, z1 + far); flat(x0 - far, z0, x0, z1); flat(x1, z0, x1 + far, z1);
        const P2 = new Float32Array(pos.length + q.pos.length), C2 = new Float32Array(P2.length), U2 = new Float32Array(P2.length / 3 * 2), I2 = new Uint32Array(grassIdx.length + q.idx.length);
        P2.set(pos); P2.set(q.pos, pos.length); C2.set(col); C2.set(q.col, col.length); U2.set(uv); U2.set(q.uv, uv.length); I2.set(grassIdx); for (let i = 0; i < q.idx.length; i++) I2[grassIdx.length + i] = q.idx[i] + NV;
        {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('color', new THREE.BufferAttribute(C2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U2, 2));
            g.setIndex(new THREE.BufferAttribute(I2, 1)); g.computeVertexNormals();
            const mat = SC.photoMat('leafy_grass', 1, 1, 0x9ccf74); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.grid = [nx, nz]; group.add(m);   // (the grid's points come first: the tests read the land's height from them)
        }
        if (soilIdx.length) {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(soil, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(soilIdx), 1)); g.computeVertexNormals();
            const mat = SC.photoMat('coast_sand_01', 1, 1, 0xffffff); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.plots = true; group.add(m);
        }
    }
    // --- the water: one sheet lying in every hollow ---
    {
        const q = new Quads(); q.add([x0, WATER, z0], [x1, WATER, z0], [x0, WATER, z1], [x1, WATER, z1]);
        const water = q.mesh(new THREE.MeshStandardMaterial({ color: 0x5f8fa8, roughness: 0.22, metalness: 0.28 })); water.receiveShadow = true; water.userData.always = true; water.userData.water = true; group.add(water);
    }

    // --- the grass verge along both sides of the road, and the bank down from it to the land beyond ---
    {
        const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0x8cc86a); vergeMat.side = THREE.DoubleSide;
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 2.5, c = a + 7;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }   // (the inside of a tight corner: no room for more)
            const pts = [[side * c, -3], [side * b, -0.9], [side * a, -0.07], [side * s.hw, -0.07]];
            return side > 0 ? pts : pts.reverse();
        };
        for (let i0 = 0; i0 < N; i0 += 700) {   // (in long pieces: fewer separate things for a tablet to draw)
            const g = new Geo(), i1 = Math.min(N, i0 + 700);
            for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }   // (left out of the cars' reflections: the land just beneath it is the same green)
        }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    {
        // the paddock: asphalt from the pit wall right across to behind the garages, from one wing bridge to the other,
        // narrowing to nothing at each end
        const g = new Geo(), from = lap(WINGS[0] - 20), ia = T.indexAt(from), n = Math.round((((WINGS[1] + 20 - from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 26, (ia + n - i) / 36); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        // the pit lane from the map: it leaves the track before the last corner, crosses the grass to the paddock, runs
        // behind the pit wall and joins again at Turn 1. The same asphalt, in the same mesh as the paddock where it can
        // be: one thing to draw
        if (lane.length >= 4) {
            const lm = ribbon(lane, 9, apronMat, () => -0.07, 0.012), A = am.geometry, B = lm.geometry, names = Object.keys(A.attributes);
            if (A.index && B.index && names.length === Object.keys(B.attributes).length && names.every(n => B.attributes[n] && B.attributes[n].itemSize === A.attributes[n].itemSize)) {
                const J = new THREE.BufferGeometry(), na = A.attributes.position.count, ja = A.index.array, jb = B.index.array, idx = new Uint32Array(ja.length + jb.length);
                for (const n of names) { const a = A.attributes[n], b = B.attributes[n], arr = new Float32Array(a.array.length + b.array.length); arr.set(a.array); arr.set(b.array, a.array.length); J.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); }
                idx.set(ja); for (let i = 0; i < jb.length; i++) idx[ja.length + i] = jb[i] + na;
                J.setIndex(new THREE.BufferAttribute(idx, 1)); am.geometry = J; A.dispose(); B.dispose();
            } else { lm.userData.always = true; lm.receiveShadow = true; group.add(lm); }
        }
        // the pit building, in five blocks
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0xC8242B);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the five blocks are then drawn as one building)
        const pod = podiumStand('CHINA', ['#DE2910', '#FFDE00', '#DE2910']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0xC8242B, 900, 500);
    // the main grandstand's lower tier: six ordinary stands without their roofs, drawn as one
    {
        const made = [];
        for (const [d, side, len, rows, gap] of LOWER) { const s = at(d), st = SC.grandstand(ctx, d, side * (wallOf(s, side) + gap), len, rows, 0xC8242B, false); st.userData.far = 1100; st.userData.noProbe = true; made.push(st); }
        group.add(SC.mergeStatic(made));
        ctx.standList = ALL_STANDS;   // (the sponsors' banners want to know where every stand is: see dressing.js)
    }

    // Everything else that is built: 'props' are plain coloured faces; 'glass' are faces with rows of windows on them
    // (one small picture, repeated). Two things to draw for all of it.
    const props = new Quads(true), glass = new Quads(true), noUv = () => [0, 0, 0, 0], NO = [0, 0, 0, 0, 0, 0, 0, 0];
    const bays = (face, fw, fh) => face === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, Math.max(1, Math.round(fw / 3.6)), Math.max(1, Math.round(fh / 3.3))];
    const dim = (c, k) => c.map(v => v * k);
    // a concrete footing under every ordinary grandstand (the road slopes in places, and a stand is level)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }

    // =================================================================
    //  THE MAIN GRANDSTAND: the upper tier, the halls under it, the wall along its back, and the row of round white
    //  roofs, each a shallow dish on a mast, like lotus leaves
    // =================================================================
    const crowd = new Quads(true);
    {
        const [la, ya, lb, yb] = MAIN.tier, G = (t, l, h) => P3(t, -l, h), len = MAIN.to - MAIN.from, nb = Math.round(len / 10), bw = len / nb;
        const conc = [0.74, 0.75, 0.76], pale = [0.9, 0.9, 0.88], red = [0.74, 0.14, 0.14];
        // the sloping tier: its concrete (which shows as the aisles between the blocks of seats), and its underside
        props.add(G(MAIN.from, la, ya - 0.12), G(MAIN.to, la, ya - 0.12), G(MAIN.from, lb, yb - 0.12), G(MAIN.to, lb, yb - 0.12), NO, pale);
        props.add(G(MAIN.to, la, ya - 0.9), G(MAIN.from, la, ya - 0.9), G(MAIN.to, lb, yb - 0.9), G(MAIN.from, lb, yb - 0.9), NO, [dim(conc, 0.62), dim(conc, 0.62), dim(conc, 0.5), dim(conc, 0.5)]);
        // its front edge: a deep band with a red stripe, and a rail
        props.add(G(MAIN.to, la, ya - 2.6), G(MAIN.from, la, ya - 2.6), G(MAIN.to, la, ya + 0.9), G(MAIN.from, la, ya + 0.9), NO, [dim(pale, 0.8), dim(pale, 0.8), pale, pale]);
        props.add(G(MAIN.to, la - 0.06, ya - 1.5), G(MAIN.from, la - 0.06, ya - 1.5), G(MAIN.to, la - 0.06, ya - 0.5), G(MAIN.from, la - 0.06, ya - 0.5), NO, red);
        // the two ends, closed in
        for (const t of [MAIN.from, MAIN.to]) { props.add(G(t, la, -1), G(t, lb, -1), G(t, la, ya), G(t, lb, yb), NO, [dim(conc, 0.8), dim(conc, 0.8), conc, conc]); props.add(G(t, lb, -1), G(t, MAIN.back, -1), G(t, lb, MAIN.top), G(t, MAIN.back, MAIN.top), NO, conc); }
        // the halls under the tier (glass along the front, set back in its shade) and the tall wall along the back
        { const [x, z] = xz((MAIN.from + MAIN.to) / 2, -(la + 3 + lb) / 2); glass.box(x, z, HD, len - 1, lb - la - 3, -1, ya - 1, bays, [0.5, 0.56, 0.62], false, [0.7, 0.85, 0.8]); }
        { const [x, z] = xz((MAIN.from + MAIN.to) / 2, -(lb + MAIN.back) / 2); glass.box(x, z, HD, len, MAIN.back - lb, -1, MAIN.top, bays, [0.86, 0.87, 0.88], true, [0.8, 1, 0.84]); }
        // the crowd: one sloping block of seats to each bay, with an aisle between blocks and a walkway half-way up
        for (let b = 0; b < nb; b++) for (const [fa, fb] of [[0.02, 0.46], [0.54, 0.98]]) {
            const ta = MAIN.from + b * bw + 0.55, tb = MAIN.from + (b + 1) * bw - 0.55, l0 = la + (lb - la) * fa, l1 = la + (lb - la) * fb, y0 = ya + (yb - ya) * fa, y1 = ya + (yb - ya) * fb, u = Math.floor(R(0, 8)) / 8, v = Math.floor(R(0, 4)) / 4, sh = 1 - 0.3 * fa;
            crowd.add(G(tb, l0, y0), G(ta, l0, y0), G(tb, l1, y1), G(ta, l1, y1), [u, v, u + 0.625, v, u, v + 0.75, u + 0.625, v + 0.75], [[sh, sh, sh], [sh, sh, sh], [sh - 0.14, sh - 0.14, sh - 0.14], [sh - 0.14, sh - 0.14, sh - 0.14]]);
        }
        // the roofs: ten round dishes, a little higher and lower by turns so that each overlaps the next, each on a mast
        // that stands on the back wall, with two struts up to its rim
        const NS = 12, white = [0.97, 0.97, 0.95], below = [1.5, 1.34, 1.62];
        for (let k = 0; k < MAIN.leaves; k++) {
            const t = MAIN.from + (k + 0.5) * len / MAIN.leaves, hub = 33.5 + (k % 2) * 2.4, rim = hub + 2.6, r = MAIN.leafR, cl = MAIN.leafAt, cen = G(t, cl, hub);
            for (let i = 0; i < NS; i++) {
                const a0 = i / NS * 6.2832, a1 = (i + 1) / NS * 6.2832, pa = G(t + Math.cos(a0) * r, cl + Math.sin(a0) * r, rim), pb = G(t + Math.cos(a1) * r, cl + Math.sin(a1) * r, rim), sh = i % 2 ? 0.93 : 1;
                props.add(pa, pb, cen, cen, NO, [dim(white, sh), dim(white, sh), dim(white, sh * 0.86), dim(white, sh * 0.86)]);
                props.add(G(t + Math.cos(a1) * r, cl + Math.sin(a1) * r, rim - 0.2), G(t + Math.cos(a0) * r, cl + Math.sin(a0) * r, rim - 0.2), G(t, cl, hub - 0.2), G(t, cl, hub - 0.2), NO, [dim(below, sh), dim(below, sh), dim(below, sh * 0.8), dim(below, sh * 0.8)]);   // its underside, in its own shade
                props.add(G(t + Math.cos(a0) * r, cl + Math.sin(a0) * r, rim - 0.7), G(t + Math.cos(a1) * r, cl + Math.sin(a1) * r, rim - 0.7), pa, pb, NO, dim(white, 0.8));   // the rim's edge
            }
            const ml = (lb + MAIN.back) / 2, [mx, mz] = xz(t, -ml), mh = hub + (rim - hub) * (ml - cl) / r;
            props.box(mx, mz, HD, 1.5, 1.5, MAIN.top, mh, noUv, [0.8, 0.81, 0.83], false, [0.8, 1, 0.8]);
            for (const o of [-1, 1]) { const top = G(t + o * r * 0.55, cl - r * 0.35, hub + (rim - hub) * 0.65), foot = G(t, ml, MAIN.top + 1); props.add([foot[0], foot[1] - 0.25, foot[2]], [top[0], top[1] - 0.25, top[2]], [foot[0], foot[1] + 0.25, foot[2]], [top[0], top[1] + 0.25, top[2]], NO, [0.72, 0.73, 0.75]); }
        }
    }

    // =================================================================
    //  THE TWO WING BRIDGES: a long hall shaped like an aeroplane's wing, high over the road from the grandstand to
    //  the pits, bowed up a little in the middle, standing on a glass tower at each end
    // =================================================================
    {
        const NSPAN = 14, NP = 12, white = [0.95, 0.95, 0.94], under = [1.02, 0.92, 1.1], band = [0.2, 0.27, 0.35], glassy = [0.52, 0.64, 0.74];
        for (const d of WINGS) {
            const ringAt = i => { const f = i / NSPAN, l = -WING.right + (WING.left + WING.right) * f, lift = WING.under + WING.bow * (1 - (2 * f - 1) ** 2), pts = [];
                for (let j = 0; j < NP; j++) { const a = j / NP * 6.2832, ca = Math.cos(a), sa = Math.sin(a); pts.push(P3(d + ca * WING.chord / 2, -l, lift + WING.thick / 2 + sa * Math.pow(Math.abs(sa), 0.35) * WING.thick / 2)); }
                return pts; };
            let prev = ringAt(0);
            for (let i = 1; i <= NSPAN; i++) {
                const cur = ringAt(i);
                for (let j = 0; j < NP; j++) {
                    const j2 = (j + 1) % NP, mid = (j + 0.5) / NP * 6.2832, edge = Math.abs(Math.cos(mid)) > 0.8, col = edge ? band : Math.sin(mid) > 0 ? white : under;
                    props.add(prev[j], cur[j], prev[j2], cur[j2], NO, col);
                }
                prev = cur;
            }
            // its two ends, closed in
            for (const i of [0, NSPAN]) { const r = ringAt(i), c = [0, 0, 0]; for (const p of r) { c[0] += p[0] / NP; c[1] += p[1] / NP; c[2] += p[2] / NP; } for (let j = 0; j < NP; j++) props.add(r[j], r[(j + 1) % NP], c, c, NO, dim(white, 0.86)); }
            // the towers it stands on: one beyond the end of the grandstand, one in the paddock at the end of the pits
            for (const [l, w, dp] of [[WING.left - 9, 15, 20], [-(WING.right - 8), 13, 18]]) {
                const [x, z] = xz(d, -l);
                glass.box(x, z, HD, dp, w, -1, WING.under + 1.2, bays, glassy, false, [0.74, 1, 0.82]);
                props.box(x, z, HD, dp + 1.2, w + 1.2, WING.under + 1.2, WING.under + 1.9, noUv, white);
            }
        }
    }

    // =================================================================
    //  THE PADDOCK ON THE LAKE: rows of small pavilions on stilts, with plank walkways between them and to the shore
    // =================================================================
    {
        const wood = [0.6, 0.5, 0.38], wall = [0.95, 0.94, 0.9], tile = [0.3, 0.33, 0.37], post = [0.4, 0.36, 0.3], deckY = 0.45;
        const inLake = (t, c) => { const [x, z] = xz(t, c); return shore(x, z) < -7; };
        const walk = (ta, ca, tb, cb, wide) => { const [x, z] = xz((ta + tb) / 2, (ca + cb) / 2), along = Math.abs(tb - ta) > Math.abs(cb - ca); props.box(x, z, HD, along ? Math.abs(tb - ta) : wide, along ? wide : Math.abs(cb - ca), deckY - 0.3, deckY, noUv, wood, true, [0.6, 1, 0.8]); };
        const hut = (t, c) => {
            const [x, z] = xz(t, c), w = 13, P = (a, b, h) => P3(t + a, c + b, h);
            for (const a of [-1, 1]) for (const b of [-1, 1]) { const [sx, sz] = xz(t + a * 5.4, c + b * 5.4); props.box(sx, sz, HD, 0.5, 0.5, WATER - 0.6, deckY - 0.3, noUv, post, false); }
            props.box(x, z, HD, w, w, deckY - 0.3, deckY, noUv, wood, true, [0.6, 1, 0.8]);
            glass.box(x, z, HD, 9.6, 9.6, deckY, deckY + 3.5, (f, fw, fh) => f === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, 3, 1], wall, false, [0.86, 1, 0.9]);
            // a low roof with four slopes and wide eaves
            const e = 6.3, y1 = deckY + 3.4, y2 = deckY + 6.1, tip = P(0, 0, y2), cs = [[-e, -e], [e, -e], [e, e], [-e, e]];
            for (let f = 0; f < 4; f++) { const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4]; props.add(P(ax, az, y1), P(bx, bz, y1), tip, tip, NO, dim(tile, f % 2 ? 0.82 : 1.08)); }
        };
        const spots = [];
        for (const c of HUTS.rows) for (let t = HUTS.t0; t <= HUTS.t1 + 0.01; t += HUTS.step) if (inLake(t, c)) { hut(t, c); spots.push([t, c]); }
        // a walkway along the water between each pair of rows, a stub from it to every pavilion, and three to the shore
        HUTS.spines.forEach((c, n) => {
            const ts = spots.filter(s => s[1] === HUTS.rows[n] || s[1] === HUTS.rows[n + 1]).map(s => s[0]); if (!ts.length) return;
            walk(Math.min(...ts) - 4, c, Math.max(...ts) + 4, c, 2.6);
            for (const [t, cc] of spots) if (cc === HUTS.rows[n] || cc === HUTS.rows[n + 1]) walk(t, c, t, cc + (cc < c ? 6.5 : -6.5), 2.2);
        });
        for (const t of HUTS.stubs) { let c = HUTS.rows[0] - 6.5; while (c > PITS.deep && shore(...xz(t, c)) < 3) c -= 2; walk(t, c - 2, t, HUTS.rows[0] - 6.5, 2.6); }
    }

    // =================================================================
    //  BEYOND THE FENCE: estates of tall apartment towers, all alike and all facing the same way, and low houses in rows
    // =================================================================
    {
        const flats = (f, fw, fh) => f === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, Math.max(1, Math.round(fw / 4.2)), Math.max(1, Math.round(fh / 3.1))];
        for (const [ex, ez, na, nb, tall, hd] of ESTATES) {
            const col = pick(WALLS), c = Math.cos(hd), s = Math.sin(hd), cap = pick(ROOFS);
            for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) {
                const lx = (a - (na - 1) / 2) * 58 + (b % 2) * 14, lz = (b - (nb - 1) / 2) * 74, x = ex + lx * c + lz * s, z = ez - lx * s + lz * c, h = tall * R(0.86, 1.1);
                glass.box(x, z, hd, 30, 15, -1, h, flats, dim(col, R(0.94, 1.04)), true, [0.84, 1, 0.8]);
                props.box(x, z, hd, 9, 7, h, h + 4, noUv, dim(col, 0.8)); props.box(x, z, hd, 31, 16, h - 0.1, h + 0.7, noUv, cap, false);
            }
        }
        for (const [vx, vz, rows, n, hd] of VILLAGES) {
            const c = Math.cos(hd), s = Math.sin(hd);
            for (let a = 0; a < rows; a++) for (let b = 0; b < n; b++) {
                if (Math.random() < 0.12) continue;
                const lx = (b - (n - 1) / 2) * 16, lz = (a - (rows - 1) / 2) * 26, x = vx + lx * c + lz * s, z = vz - lx * s + lz * c, w = 13, dp = 10, y1 = R(8.5, 10.5), y2 = y1 + 3, wallC = pick(WALLS), roof = pick(ROOFS), P = (px, pz, y) => [x + px * c + pz * s, y, z - px * s + pz * c];
                glass.box(x, z, hd, w, dp, -1, y1, flats, wallC, false, [0.84, 1, 0.84]);
                props.add(P(-w / 2 - 0.4, -dp / 2 - 0.5, y1 - 0.2), P(w / 2 + 0.4, -dp / 2 - 0.5, y1 - 0.2), P(-w / 2 - 0.4, 0, y2), P(w / 2 + 0.4, 0, y2), NO, roof);
                props.add(P(w / 2 + 0.4, dp / 2 + 0.5, y1 - 0.2), P(-w / 2 - 0.4, dp / 2 + 0.5, y1 - 0.2), P(w / 2 + 0.4, 0, y2), P(-w / 2 - 0.4, 0, y2), NO, dim(roof, 0.8));
                for (const sx of [-1, 1]) props.add(P(sx * w / 2, -dp / 2, y1), P(sx * w / 2, dp / 2, y1), P(sx * w / 2, 0, y2 - 0.1), P(sx * w / 2, 0, y2 - 0.1), NO, dim(wallC, 0.9));
            }
        }
    }
    // little flat bridges where the paths cross the canals
    {
        const deck = [0.8, 0.8, 0.78];
        for (const [cx, a, b] of canalsNS) for (let z = Math.max(a, z0) + 150; z < Math.min(b, z1) - 100; z += 290) if (shore(cx, z) < -3) { props.box(cx, z, 0, 22, 5, -0.5, 0.25, noUv, deck, true, [0.7, 1, 0.8]); for (const o of [-1, 1]) props.box(cx, z + o * 2.4, 0, 22, 0.25, 0.25, 1.15, noUv, [0.93, 0.93, 0.9], true); }
        for (const [cz, a, b] of canalsEW) for (let x = Math.max(a, x0) + 190; x < Math.min(b, x1) - 100; x += 310) if (shore(x, cz) < -3) { props.box(x, cz, 0, 5, 22, -0.5, 0.25, noUv, deck, true, [0.7, 1, 0.8]); for (const o of [-1, 1]) props.box(x + o * 2.4, cz, 0, 0.25, 22, 0.25, 1.15, noUv, [0.93, 0.93, 0.9], true); }
    }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 225; d < L + 10; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 9 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    {
        const tex = SC.canvasTex(64, 64, (x, w, h) => {
            // one bay of one floor of a wall: a wide dark window with a paler top, and a thin shadow under the floor. It repeats across and up
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#566a7c'; x.fillRect(8, 12, 48, 34); x.fillStyle = '#7a92a6'; x.fillRect(8, 12, 48, 11); x.fillStyle = '#e9ecee'; x.fillRect(31, 12, 3, 34); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 58, 64, 6);
        });
        const m = glass.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15, side: THREE.DoubleSide, map: tex })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m);
    }
    {
        const tex = SC.canvasTex(512, 256, (x, w, h) => {
            // the crowd in their seats, seen from in front: row upon row of heads and shoulders in every colour, with an empty seat here and there
            const shirts = ['#d8362b', '#f2f2ee', '#1f4fa8', '#f0b21c', '#2c8a4a', '#f6f6f0', '#e8742a', '#fadc4a', '#c23a78', '#3aa6c8', '#d8362b', '#f2f2ee'], skin = ['#f0c8a4', '#e2b08a', '#c98f66', '#f6d8bc'];
            x.fillStyle = '#3a3f49'; x.fillRect(0, 0, w, h);
            for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) {
                const px = i * 16 + 8, py = j * 16;
                x.fillStyle = '#7a2024'; x.fillRect(px - 6, py + 4, 12, 11);
                if (Math.random() < 0.1) continue;
                x.fillStyle = pick(shirts); x.fillRect(px - 5, py + 7, 10, 9); x.fillStyle = pick(skin); x.beginPath(); x.arc(px, py + 5, 3.4, 0, 7); x.fill();
                if (Math.random() < 0.35) { x.fillStyle = pick(shirts); x.fillRect(px - 3.6, py + 1, 7.2, 2.6); }
            }
        });
        const m = crowd.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, map: tex })); m.receiveShadow = true; m.userData.far = 1100; m.userData.noProbe = true; m.raycast = () => {}; group.add(m);
    }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(lap(d), lap(WINGS[0] - 20), WINGS[1] + 30) || onStand(ALL_STANDS, L, d, side, 0) });

    // =================================================================
    //  THE REED BEDS: clumps of tall reeds standing in the shallows all along the water's edge. Each clump is two
    //  upright strips, crossed; all of them are one thing to draw
    // =================================================================
    const nearHut = (x, z) => { const [t, c] = tc(x, z); return t > LAKE.t0 - 10 && t < LAKE.t1 + 10 && c > PITS.deep && c < HUTS.rows[HUTS.rows.length - 1] + 14; };
    {
        const q = new Quads(true), want = Math.round(1500 * Math.min(1, dens / 0.75));
        const clump = (x, z, w, tall, sh) => {
            const a = R(0, 3.14), y = WATER - 0.2, u = Math.floor(R(0, 4)) / 4, col = [sh, sh, sh];
            for (const b of [a, a + 1.57]) { const dx = Math.cos(b) * w / 2, dz = Math.sin(b) * w / 2; q.add([x - dx, y, z - dz], [x + dx, y, z + dz], [x - dx, y + tall, z - dz], [x + dx, y + tall, z + dz], [u, 0, u + 0.25, 0, u, 1, u + 0.25, 1], col); }
        };
        // (every square of the grid that the water's edge runs through is tried a few times)
        const cells = []; for (let j = 5; j < nz - 5; j++) for (let i = 5; i < nx - 5; i++) { const k = j * (nx + 1) + i, a = shoreGrid[k], b = shoreGrid[k + 1], c = shoreGrid[k + nx + 1], e = shoreGrid[k + nx + 2]; if (Math.min(a, b, c, e) < 2.6 && Math.max(a, b, c, e) > -2.2) cells.push([i, j]); }
        let made = 0;
        for (let pass = 0; pass < 14 && made < want; pass++) for (const [i, j] of cells) {
            const x = x0 + (i + Math.random()) * CELL, z = z0 + (j + Math.random()) * CELL, f = shore(x, z);
            if (f > 2.6 || f < -2.2 || nearHut(x, z) || made >= want) continue;
            const b = beside(x, z); if (b && Math.random() > smooth(900, 250, b.dist) || !b && Math.random() < 0.8) continue;
            // (reeds grow in beds: thick along some stretches of bank, none along others)
            if (0.5 + 0.5 * Math.sin(x * 0.031 + 0.4) * Math.sin(z * 0.027 + 1.7) < 0.4) continue;
            clump(x, z, R(3.2, 5), R(1.7, 2.6), R(1.05, 1.35)); made++;
        }
        if (!q.empty) {
            const m = q.mesh(new THREE.MeshStandardMaterial({ map: reedTex(), alphaTest: 0.5, roughness: 1, vertexColors: true, side: THREE.DoubleSide }));
            const nrm = m.geometry.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);   // (lit from above, like the ground they stand in)
            m.userData.far = 800; m.userData.noProbe = true; m.userData.reeds = true; m.raycast = () => {}; group.add(m);
        }
    }

    // =================================================================
    //  THE TREES: young ones, planted in straight rows along the canals, round the lake and the ponds and behind the
    //  barriers, with a few clumps of older ones out among the houses
    // =================================================================
    {
        const trees = [], want = Math.round(2600 * dens / 0.75);
        const free = (x, z, gap) => {
            if (fromEdge(x, z) > 0 && (shore(x, z) < 5 || cropAt(x, z)) || nearHut(x, z)) return false;
            if (laneDist(x, z) < 13) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side > 0 && inMain(b.s.d, 20) && b.clear < WING.left + 22) return false;
            if (b.side < 0 && inMain(b.s.d, 20) && b.clear < PITS.deep + 6) return false;
            return true;
        };
        const young = (x, z, shadow = true) => { if (free(x, z, 9)) trees.push({ x, z, y: ground(x, z) - 0.1, size: R(0.5, 0.68), shadow, shade: R(1.0, 1.12), tint: [0.96, 1.08, 0.8] }); };
        const step = 13 * 0.75 / Math.max(0.3, dens);
        // a row along each bank of every canal...
        for (const [cx, a, b] of canalsNS) for (let z = Math.max(a, z0) + 40; z < Math.min(b, z1) - 40; z += step) if (shore(cx, z) < 0) for (const o of [-1, 1]) young(cx + o * 15, z, false);
        for (const [cz, a, b] of canalsEW) for (let x = Math.max(a, x0) + 40; x < Math.min(b, x1) - 40; x += step) if (shore(x, cz) < 0) for (const o of [-1, 1]) young(x, cz + o * 15, false);
        // ...a row along the far shore of the lake and one down each of its ends...
        for (let t = LAKE.t0 - 14; t < LAKE.t1 + 14; t += step) young(...xz(t, LAKE.c1 + 14));
        for (let c = LAKE.c0 + 20; c < LAKE.c1 + 14; c += step) { young(...xz(LAKE.t0 - 14, c)); young(...xz(LAKE.t1 + 14, c)); }
        // ...one along the far bank of each of the long waters beside the straights...
        for (const q of strips) for (let st = 0; st < q.len; st += step) young(q.a.x + q.ux * st + q.vx * (q.c1 + 12), q.a.z + q.uz * st + q.vz * (q.c1 + 12), false);
        // ...a ring round each pond...
        for (const [px, pz, pa, pb] of PONDS) for (let a = 0; a < 6.283; a += step / Math.max(pa, pb)) young(px + Math.cos(a) * (pa + 22), pz + Math.sin(a) * (pb + 22), false);
        // ...and a row behind the barrier, both sides, wherever there is room, with a second row behind it on the straights
        for (let d = 0; d < L; d += step * 1.1) for (const side of [1, -1]) {
            const s = at(d), st = Math.abs(s.ks) < 0.0012;
            if ([34, 50, 66, 82, 100].some(o => { const p = T.pathAt(d, side * (wallOf(s, side) + o), 0); return shore(p.x, p.z) < 0; })) continue;   // (no trees between the road and the water: you can see across it)
            for (const out of st ? [16, 30] : [18]) { const p = T.pathAt(d, side * (wallOf(s, side) + out), 0); if (shore(p.x, p.z) > 8) young(p.x, p.z, out < 20); }
        }
        // older trees: in clumps among the houses and the towers, and a few standing alone out on the flat
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 - 150, x1 + 150), z = R(z0 - 150, z1 + 150), town = onBuilt(x, z, 60);
            if (!town && Math.random() > 0.05 || infield(x, z)) continue;
            const b = beside(x, z); if (b && b.dist < 60 || !free(x, z, 12)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(0.8, 1.25), shadow: false, shade: 0.92 });
        }
        SC.plantTrees(ctx, trees, [['round', 3], ['slim', 2]]);
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length;
    }
    return { update() {} };
}

// The reeds' picture: four clumps side by side, each a fan of thin upright stems and long leaves, some with a brown
// seed head. Where the picture is see-through it is given the colour of the reeds (a canvas would leave black there),
// so that a clump seen from far away, where the picture is shrunk, stays green instead of going dark.
function reedTex() {
    const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); let seed = 20261213; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // (its own dice, so the reeds are the same every time)
    x.clearRect(0, 0, W, H); x.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
        const cx = k * 128 + 64;
        for (let i = 0; i < 74; i++) {
            const bx = cx + (rnd() - 0.5) * 92, tall = H * (0.5 + rnd() * 0.46), lean = (rnd() - 0.5) * 30, t = rnd(), g = t < 0.3 ? [86, 112, 52] : t < 0.7 ? [122, 142, 66] : [168, 164, 92];
            x.strokeStyle = `rgb(${g[0]},${g[1]},${g[2]})`; x.lineWidth = 1.6 + rnd() * 2.2;
            x.beginPath(); x.moveTo(bx, H); x.quadraticCurveTo(bx + lean * 0.2, H - tall * 0.6, bx + lean, H - tall); x.stroke();
            if (rnd() < 0.3) { x.strokeStyle = '#6e5234'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(bx + lean * 0.86, H - tall * 0.93); x.lineTo(bx + lean, H - tall); x.stroke(); }
        }
    }
    const src = x.getImageData(0, 0, W, H).data, px = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = (j * W + i) * 4, b = ((H - 1 - j) * W + i) * 4, al = src[a + 3] / 255;   // (turned the right way up)
        px[b] = Math.round(src[a] * al + 118 * (1 - al)); px[b + 1] = Math.round(src[a + 1] * al + 138 * (1 - al)); px[b + 2] = Math.round(src[a + 2] * al + 64 * (1 - al)); px[b + 3] = src[a + 3];
    }
    const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
}
