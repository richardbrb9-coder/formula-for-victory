// Formula for Victory: what stands around Mexico City's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a circuit inside a big, leafy city park, high in a mountain valley, on a bright,
// very clear day. Tall gum trees and trees covered in purple blossom, mown lawns and football pitches; a very long,
// dead straight rowing lake beside one of the straights, with lines of buoys between its lanes and racing boats on it;
// The Stadium, a huge round bowl of grandstands in two tiers, packed with people in blocks of bright colours, which
// the road drives right through, with a winners' stage on the lawn in the middle of it; long grandstands beside the
// main straight and round Turn 1; a pit building; and, beyond the park's edge, the city: street after street of low,
// flat-roofed houses in warm colours, with a few taller blocks among them.
// The ground is one grid of points (see china-scenery.js and canada-scenery.js, which work the same way): beside the
// road it follows the road's height, a touch below it; the rowing lake is a hollow in it with a sheet of water lying
// in it, and its banks are one steady slope, so the water's edge is a clean straight line. The park is one clean
// rectangle of that grid and the city is everything outside it, so the park's edge is dead straight too, and the
// city's houses stand in square blocks along straight streets. Nothing was downloaded for this circuit, and nothing
// is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const GREEN = 0x0B7A4B, RED = 0xC8242B, PINK = 0xD81B78;
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour]
const STANDS = [
    [4226, 1, 70, 12, 3.5, GREEN], [4301, 1, 70, 12, 3.5, GREEN], [73, 1, 70, 12, 3.5, GREEN], [148, 1, 70, 12, 3.5, GREEN], [223, 1, 70, 12, 3.5, GREEN], [298, 1, 70, 12, 3.5, GREEN],   // the main grandstand, opposite the pits
    [560, -1, 70, 10, 4, PINK], [636, -1, 70, 10, 4, PINK],                       // on the right, beyond the end of the pit lane
    [770, 1, 70, 10, 4, RED], [846, 1, 70, 10, 4, RED], [922, 1, 60, 10, 4, RED],   // the long run down to Turn 1
    [1036, 1, 50, 10, 4, GREEN], [1102, 1, 44, 10, 4, GREEN],                     // round the outside of Turn 1
    [1262, 1, 50, 8, 4, PINK],                                                    // Turn 3
    [1996, 1, 44, 8, 4, RED],                                                     // round the outside of Turn 5
    [2140, 1, 50, 8, 4, GREEN],                                                   // the Turn 6 hairpin
    [2682, -1, 50, 8, 4, PINK], [2862, 1, 50, 8, 4, RED],                         // The Esses
    [3326, 1, 56, 8, 4, GREEN],                                                   // the way in to The Stadium
    [3990, 1, 50, 8, 4, RED], [4062, 1, 50, 8, 4, PINK]                           // round the outside of the last corner
];
const BRAKING = [1052, 1892, 3492];                                               // the big stops: Turns 1, 4 and 12
const PITS = { from: -104, to: 196, front: 27, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the main straight
// The Stadium: a round bowl. Where its middle is on the map (metres), how far from the middle its front row is, and
// how many pieces the ring is made in. Its two tiers, measured outwards from the front row: [from, height, to, height].
const BOWL = { x: -584, z: -324, r: 112, seg: 72, low: [0, 2.4, 14, 10.6], high: [17, 12.8, 32, 27.5], back: 34, top: 29 };
const STAGE = { x: -562, z: -296 };                                               // the winners' stage, on the lawn inside it
// The rowing lake, measured along the straight beside it (from d0 to d1 round the lap): t is metres along that line
// from d0, c is metres to its left. It is far longer than the straight.
const LAKE = { d0: 1420, d1: 1860, t0: -385, t1: 418, c0: 45, c1: 115, lanes: 6 };
// football pitches: [x, z (metres on the map), which way the long side runs (0 east to west, 1 north to south), size (1 if left out)]. The first, a small one, is inside The Stadium.
const PITCHES = [[-622, -300, 0, 0.9], [-336, -300, 0], [-170, -300, 0], [236, -252, 0], [420, -190, 0], [450, 110, 1], [-300, 40, 0], [-300, 128, 0], [-440, 40, 0], [-440, 128, 0], [-640, 330, 1], [60, 420, 0]];
const PITCH = [96, 62];
// The city's streets: blocks of BX by BZ metres (each a whole number of the ground's squares), with a street between
// each and the next. The park is a rectangle of PARK blocks by PARK blocks, with its north-west corner near this spot on
// the map (moved to the nearest lines of the ground's grid): so the streets meet the park's edge squarely. How far
// beyond the edge of the ground's grid the houses go on. And where taller blocks of flats stand: [x, z, how many,
// storeys' height, 0 along x or 1 along z]
const BX = 84, BZ = 60, STREET = 12, BEYOND = 260, PARK = { x: -900, z: -690, across: 23, down: 23 };
const FLATS = [[-1010, -420, 3, 34, 1], [-990, 250, 2, 42, 1], [-520, -800, 3, 30, 0], [120, -810, 2, 46, 0], [660, -790, 3, 36, 0], [1080, -330, 2, 40, 1], [1090, 330, 3, 32, 1], [520, 810, 3, 38, 0], [-160, 800, 2, 44, 0], [-760, 790, 3, 30, 0], [-1020, 620, 2, 36, 1], [1070, -700, 2, 30, 0]];
const CELL = 12, MARGIN = 400, VERGE = 2, DROP = 0.14, WATER = -0.5, BANK = 10, SLOPE = 0.03, GUARD = 19;
// The houses' walls: warm colours, with a turquoise and a green among them; and their flat roofs. (Written as they
// should look on screen; 'lin' turns them into the numbers a mesh's corners want, a little darker for the strong sun.)
const lin = c => c.map(v => Math.pow(v, 2.2) * 0.72);
const WARM = [[0.8, 0.36, 0.22], [0.88, 0.62, 0.2], [0.93, 0.85, 0.68], [0.86, 0.45, 0.5], [0.68, 0.26, 0.18], [0.85, 0.7, 0.5], [0.3, 0.62, 0.68], [0.92, 0.76, 0.25], [0.5, 0.66, 0.42], [0.92, 0.9, 0.85], [0.9, 0.5, 0.2], [0.86, 0.56, 0.44]].map(lin);
const TOPS = [[0.6, 0.58, 0.55], [0.5, 0.48, 0.46], [0.62, 0.36, 0.26], [0.7, 0.66, 0.6], [0.56, 0.5, 0.42]].map(lin);
// the blocks of colour in The Stadium's crowd, and on its walls
const BRIGHT = [[0.92, 0.16, 0.5], [0.98, 0.78, 0.1], [0.1, 0.62, 0.36], [0.16, 0.5, 0.86], [0.96, 0.46, 0.1], [0.95, 0.95, 0.92], [0.82, 0.14, 0.16], [0.5, 0.26, 0.7]];

export function mexicoScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const lap = d => ((d % L) + L) % L;
    PITS.groups = [L - 54, -4, 46, 96, 146];
    // the rowing lake's own measure: t metres along it, c metres to its left
    const LA = at(LAKE.d0).p, LB = at(LAKE.d1).p, LL = Math.hypot(LB.x - LA.x, LB.z - LA.z), UX = (LB.x - LA.x) / LL, UZ = (LB.z - LA.z) / LL, VX = UZ, VZ = -UX, alongHd = Math.atan2(-UZ, UX);
    const tc = (x, z) => [(x - LA.x) * UX + (z - LA.z) * UZ, (x - LA.x) * VX + (z - LA.z) * VZ], xz = (t, c) => [LA.x + UX * t + VX * c, LA.z + UZ * t + VZ * c];

    // =================================================================
    //  THE LIE OF THE LAND: FLAT, WITH A LONG STRAIGHT LAKE IN IT
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // the park's edges, on lines of the grid: [first column, last column, first row, last row] of its squares
    const pk0 = Math.round((PARK.x - x0) / CELL), pk2 = Math.round((PARK.z - z0) / CELL), PK = [pk0, pk0 + PARK.across * BX / CELL, pk2, pk2 + PARK.down * BZ / CELL];
    const PX0 = x0 + PK[0] * CELL, PX1 = x0 + PK[1] * CELL, PZ0 = z0 + PK[2] * CELL, PZ1 = z0 + PK[3] * CELL;
    const parkIn = (x, z) => Math.min(x - PX0, PX1 - x, z - PZ0, PZ1 - z);   // (how far inside the park a spot is: less than nothing, out in the city)
    // the pit lane from the map, wherever it runs outside the track's own wall (see THE PITS below)
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]); if (b && b.clear > 1.6) lane.push(whole[i], whole[i + 1]); else if (lane.length > 40) break; else lane.length = 0; }
    const laneBox = [Infinity, -Infinity, Infinity, -Infinity]; for (let i = 0; i < lane.length; i += 2) { laneBox[0] = Math.min(laneBox[0], lane[i]); laneBox[1] = Math.max(laneBox[1], lane[i]); laneBox[2] = Math.min(laneBox[2], lane[i + 1]); laneBox[3] = Math.max(laneBox[3], lane[i + 1]); }
    const laneDist = (x, z) => { if (x < laneBox[0] - 60 || x > laneBox[1] + 60 || z < laneBox[2] - 60 || z > laneBox[3] + 60) return 999; let b = Infinity; for (let i = 0; i < lane.length; i += 2) { const d = (lane[i] - x) ** 2 + (lane[i + 1] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const inPits = (d, pad = 0) => inZone(lap(d), lap(PITS.from - pad), PITS.to + pad);
    const flatBeyond = (s, side) => {
        if (side < 0 && inPits(s.d, 26)) return PITS.deep - s.wr + 8;
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 14 : VERGE + 16;
    };
    // how far a spot is beyond the level ground beside the nearest road or the pit lane (less than nothing: on it)
    const beyond = (x, z) => { const b = beside(x, z), over = b ? b.clear - flatBeyond(b.s, b.side) : 200; return Math.min(over, laneDist(x, z) - 9); };
    // is a spot inside the lap?
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };
    const bowlDist = (x, z) => Math.hypot(x - BOWL.x, z - BOWL.z);

    // --- the water: how far from the water's edge each corner of the grid is (metres; less than nothing out on the
    // water). The lake is a long rectangle: its edges are straight lines and stay so. No water close to a road ---
    const shoreGrid = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + i * CELL, z = z0 + j * CELL, [t, c] = tc(x, z), f = -Math.min(t - LAKE.t0, LAKE.t1 - t, c - LAKE.c0, LAKE.c1 - c);
        shoreGrid[j * (nx + 1) + i] = Math.max(Math.max(-60, Math.min(60, f)), BANK + 1 - beyond(x, z), 60 - fromEdge(x, z));
    }
    const grid2 = (table, x, z) => { const fx = Math.max(0, Math.min(nx - 1e-3, (x - x0) / CELL)), fz = Math.max(0, Math.min(nz - 1e-3, (z - z0) / CELL)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => table[b * (nx + 1) + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    const shore = (x, z) => fromEdge(x, z) < 0 ? 60 : grid2(shoreGrid, x, z);

    // The height of the ground at any spot: beside a road it is level with that road (a touch below it); between two
    // roads it slopes from one's height to the other's, and where one runs lower than another close by, the lower one
    // wins; everywhere else it is flat; and it runs down a low bank into the water.
    function land(x, z, f, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd);
        let y = sy / sw * smooth(150, 50, dist) - DROP;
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
    let gridPos = null;
    const ground = (x, z) => fromEdge(x, z) < 0 ? -DROP : gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);
    const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    // the football pitches that have room where they are asked for: [x, z, half-length along x, half-length along z]
    const pitches = [];
    for (const [px, pz, turn, size = 1] of PITCHES) {
        const hx = (turn ? PITCH[1] : PITCH[0]) / 2 * size, hz = (turn ? PITCH[0] : PITCH[1]) / 2 * size; let ok = true;
        for (let a = -1; a <= 1 && ok; a += 0.5) for (let b = -1; b <= 1 && ok; b += 0.5) { const x = px + a * (hx + 8), z = pz + b * (hz + 8), bs = beside(x, z); if (bs && bs.clear < 12 || beyond(x, z) < 4 || shore(x, z) < 20 || parkIn(x, z) < 20) ok = false; }
        if (ok) pitches.push([px, pz, hx, hz, turn]);
    }
    const onPitch = (x, z, pad = 0) => pitches.some(([px, pz, hx, hz]) => Math.abs(x - px) < hx + pad && Math.abs(z - pz) < hz + pad);
    // (0 open lawn, 1 a thick clump of trees)
    const woods = (x, z) => { const n = 0.5 + 0.5 * Math.sin(x * 0.0091 + 0.6) * Math.sin(z * 0.0087 + 2.2) + 0.25 * Math.sin((x + z) * 0.017 + 1); return smooth(0.5, 0.8, n); };

    // --- the land itself: the park's lawns in two greens, in broad bands, a little drier and paler away from the
    // road, darker under the trees and muddy along the water's edge; and the city's ground, pale and dusty. Two
    // meshes that share one set of corners: every square of the grid belongs to one or the other, and the park is one
    // rectangle of squares ---
    {
        const NV = (nx + 1) * (nz + 1), pos = gridPos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), town = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), info = {};
        const c = new THREE.Color(), lawn = new THREE.Color(0.78, 1.0, 0.6), lawn2 = new THREE.Color(0.9, 1.08, 0.64), dry = new THREE.Color(1.02, 1.0, 0.62), shade = new THREE.Color(0.56, 0.74, 0.46), bank = new THREE.Color(0.66, 0.68, 0.46);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, k = j * (nx + 1) + i, f = shoreGrid[k], y = land(x, z, f, info);
            c.copy(lawn).lerp(lawn2, smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.012))).lerp(dry, 0.55 * smooth(0.5, 0.85, 0.5 + 0.5 * Math.sin(x * 0.0083 + 1.3 * Math.sin(z * 0.0071)) * Math.cos(z * 0.0079 - 0.8)) * smooth(30, 110, info.road));
            c.lerp(shade, 0.5 * woods(x, z) * smooth(20, 70, info.road)).lerp(bank, smooth(8, 1, f) * 0.8).offsetHSL(0, 0, (Math.random() - 0.5) * 0.022);
            const g = 0.93 + 0.07 * dice(i + 0.5, j + 0.5);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            town[k * 3] = 0.6 * g; town[k * 3 + 1] = 0.57 * g; town[k * 3 + 2] = 0.54 * g;
        }
        const grassIdx = [], townIdx = [];
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; (i >= PK[0] && i < PK[1] && j >= PK[2] && j < PK[3] ? grassIdx : townIdx).push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
        {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(grassIdx), 1)); g.computeVertexNormals();
            const mat = SC.photoMat('leafy_grass', 1, 1, 0x93cc6e); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.grid = [nx, nz]; group.add(m);
        }
        // Beyond the edge of the grid the city's flat ground carries on, level, out into the haze. It goes into the
        // same mesh as the city's ground inside the grid: one thing to draw, not two. (The grid's points come first.)
        const q = new Quads(true), far = 3600, ec = [0.58, 0.55, 0.52];
        const flat = (ax, az, bx, bz) => q.add([ax, -DROP, az], [bx, -DROP, az], [ax, -DROP, bz], [bx, -DROP, bz], [ax / 9, az / 9, bx / 9, az / 9, ax / 9, bz / 9, bx / 9, bz / 9], ec);
        flat(x0 - far, z0 - far, x1 + far, z0); flat(x0 - far, z1, x1 + far, z1 + far); flat(x0 - far, z0, x0, z1); flat(x1, z0, x1 + far, z1);
        const P2 = new Float32Array(pos.length + q.pos.length), C2 = new Float32Array(P2.length), U2 = new Float32Array(P2.length / 3 * 2), I2 = new Uint32Array(townIdx.length + q.idx.length);
        P2.set(pos); P2.set(q.pos, pos.length); C2.set(town); C2.set(q.col, town.length); U2.set(uv); U2.set(q.uv, uv.length); I2.set(townIdx); for (let i = 0; i < q.idx.length; i++) I2[townIdx.length + i] = q.idx[i] + NV;
        {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('color', new THREE.BufferAttribute(C2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U2, 2));
            g.setIndex(new THREE.BufferAttribute(I2, 1)); g.computeVertexNormals();
            const mat = SC.photoMat('coast_sand_01', 1, 1, 0xdcd6cc); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.town = true; group.add(m);
        }
    }
    // --- the water: one sheet lying in the lake's hollow ---
    {
        const q = new Quads(), a = xz(LAKE.t0 - 4, LAKE.c0 - 4), b = xz(LAKE.t1 + 4, LAKE.c0 - 4), c = xz(LAKE.t0 - 4, LAKE.c1 + 4), d = xz(LAKE.t1 + 4, LAKE.c1 + 4);
        q.add([a[0], WATER, a[1]], [b[0], WATER, b[1]], [c[0], WATER, c[1]], [d[0], WATER, d[1]]);
        const water = q.mesh(new THREE.MeshStandardMaterial({ color: 0x4f88ac, roughness: 0.2, metalness: 0.3, side: THREE.DoubleSide })); water.receiveShadow = true; water.userData.always = true; water.userData.water = true; group.add(water);
    }

    // --- the grass verge along both sides of the road, and the bank down from it to the land beyond ---
    {
        const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0x86c466); vergeMat.side = THREE.DoubleSide;
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 2.5, c = a + 7;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }
            const pts = [[side * c, -3], [side * b, -0.9], [side * a, -0.07], [side * s.hw, -0.07]];
            return side > 0 ? pts : pts.reverse();
        };
        for (let i0 = 0; i0 < N; i0 += 700) {
            const g = new Geo(), i1 = Math.min(N, i0 + 700);
            for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
        }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    {
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), from = lap(PITS.from - 20), ia = T.indexAt(from), n = Math.round((((PITS.to + 20 - from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 26, (ia + n - i) / 36); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        // the pit lane from the map: it leaves the track on the inside of the last corner, runs behind the pit wall and
        // joins again half-way down the main straight. The same asphalt, in the same mesh as the paddock where it can be
        if (lane.length >= 4) {
            const lm = ribbon(lane, 7, apronMat, () => -0.07, 0.012), A = am.geometry, B = lm.geometry, names = Object.keys(A.attributes);
            if (A.index && B.index && names.length === Object.keys(B.attributes).length && names.every(n => B.attributes[n] && B.attributes[n].itemSize === A.attributes[n].itemSize)) {
                const J = new THREE.BufferGeometry(), na = A.attributes.position.count, ja = A.index.array, jb = B.index.array, idx = new Uint32Array(ja.length + jb.length);
                for (const n of names) { const a = A.attributes[n], b = B.attributes[n], arr = new Float32Array(a.array.length + b.array.length); arr.set(a.array); arr.set(b.array, a.array.length); J.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); }
                idx.set(ja); for (let i = 0; i < jb.length; i++) idx[ja.length + i] = jb[i] + na;
                J.setIndex(new THREE.BufferAttribute(idx, 1)); am.geometry = J; A.dispose(); B.dispose();
            } else { lm.userData.always = true; lm.receiveShadow = true; group.add(lm); }
        }
        // the pit building, in five blocks
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, GREEN);
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));
        const pod = podiumStand('MEXICO CITY', ['#006847', '#f4f4f0', '#CE1126']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, GREEN, 900, 500);

    // Everything else that is built: 'props' are plain coloured faces; 'glass' are faces with rows of windows on them
    // (one small picture, repeated); 'crowd' are the blocks of people in The Stadium (one picture, repeated).
    const props = new Quads(true), glass = new Quads(true), crowd = new Quads(true), noUv = () => [0, 0, 0, 0], NO = [0, 0, 0, 0, 0, 0, 0, 0];
    const dim = (c, k) => c.map(v => v * k);
    const builtOn = [];
    // a concrete footing under every grandstand (the road rises a little in places, and a stand is level)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = PITS.from + 30; d < PITS.to - 22; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 9 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }

    // =================================================================
    //  THE STADIUM: a round bowl in two tiers. The ring is made in pieces; a piece is left out wherever the road, its
    //  run-off or the pit lane comes too close, which opens the two gaps the road drives in and out through. Each
    //  piece: a wall along the front, the lower tier, a walkway, the upper tier, and a tall wall round the back,
    //  painted a bright colour. The crowd is one block to each piece of each tier, each block in its own colour.
    // =================================================================
    {
        const B = BOWL, da = Math.PI * 2 / B.seg, P = (a, r, y) => [B.x + Math.cos(a) * (B.r + r), y, B.z + Math.sin(a) * (B.r + r)];
        const [l0, y0, l1, y1] = B.low, [h0, y2, h1, y3] = B.high, conc = [0.74, 0.74, 0.73], pale = [0.92, 0.91, 0.88];
        const keep = [];
        for (let k = 0; k < B.seg; k++) {
            let ok = true;
            for (const f of [0, 0.5, 1]) for (const r of [-1.5, 5, 12, 20, 28, B.back + 1.5]) { const [x, , z] = P((k + f) * da, r, 0), b = beside(x, z); if (b && b.clear < 1.2 || laneDist(x, z) < 8) ok = false; }
            keep.push(ok);
        }
        // (a piece standing alone between two gaps would look like a tooth: it goes too)
        for (let k = 0; k < B.seg; k++) if (keep[k] && !keep[(k + 1) % B.seg] && !keep[(k + B.seg - 1) % B.seg]) keep[k] = false;
        const ends = (a, tone) => {
            props.add(P(a, l0, -1), P(a, l1, -1), P(a, l0, y0), P(a, l1, y1), NO, dim(conc, tone));
            props.add(P(a, l1, -1), P(a, h0, -1), P(a, l1, y1), P(a, h0, y2), NO, dim(conc, tone));
            props.add(P(a, h0, -1), P(a, h1, -1), P(a, h0, y2), P(a, h1, y3), NO, dim(conc, tone));
            props.add(P(a, h1, -1), P(a, B.back, -1), P(a, h1, y3), P(a, B.back, B.top), NO, dim(conc, tone));
        };
        const slopeLow = Math.hypot(l1 - l0, y1 - y0), slopeHigh = Math.hypot(h1 - h0, y3 - y2);
        for (let k = 0; k < B.seg; k++) {
            if (!keep[k]) continue;
            const a0 = k * da, a1 = a0 + da, hue = BRIGHT[(k * 3 + Math.floor(k / 9)) % BRIGHT.length], hue2 = BRIGHT[(k * 5 + 2) % BRIGHT.length], lit = 0.86 + 0.14 * Math.abs(Math.cos(a0 + 0.9)), wall = BRIGHT[Math.floor(k / 4) * 3 % BRIGHT.length].map(c => 0.5 + 0.34 * c);
            // the front wall, white with a band of colour along its top
            props.add(P(a1, l0, -1), P(a0, l0, -1), P(a1, l0, y0 - 0.7), P(a0, l0, y0 - 0.7), NO, [dim(pale, 0.82), dim(pale, 0.82), pale, pale]);
            props.add(P(a1, l0, y0 - 0.7), P(a0, l0, y0 - 0.7), P(a1, l0, y0 + 0.5), P(a0, l0, y0 + 0.5), NO, hue);
            // the lower tier's concrete, the walkway behind it, and the wall up to the upper tier
            props.add(P(a1, l0, y0 - 0.12), P(a0, l0, y0 - 0.12), P(a1, l1, y1 - 0.12), P(a0, l1, y1 - 0.12), NO, pale);
            props.add(P(a1, l1, y1), P(a0, l1, y1), P(a1, h0, y1), P(a0, h0, y1), NO, dim(conc, 0.9));
            props.add(P(a1, h0, y1), P(a0, h0, y1), P(a1, h0, y2 + 0.5), P(a0, h0, y2 + 0.5), NO, [dim(hue2, 0.8), dim(hue2, 0.8), hue2, hue2]);
            // the upper tier's concrete, the rim, and the tall wall round the back
            props.add(P(a1, h0, y2 - 0.12), P(a0, h0, y2 - 0.12), P(a1, h1, y3 - 0.12), P(a0, h1, y3 - 0.12), NO, pale);
            props.add(P(a1, h1, y3), P(a0, h1, y3), P(a1, h1, B.top), P(a0, h1, B.top), NO, dim(pale, 0.9));
            props.add(P(a1, h1, B.top), P(a0, h1, B.top), P(a1, B.back, B.top), P(a0, B.back, B.top), NO, dim(conc, 0.95));
            props.add(P(a0, B.back, -1), P(a1, B.back, -1), P(a0, B.back, B.top - 4.5), P(a1, B.back, B.top - 4.5), NO, [dim(wall, 0.72 * lit), dim(wall, 0.72 * lit), dim(wall, lit), dim(wall, lit)]);
            props.add(P(a0, B.back, B.top - 4.5), P(a1, B.back, B.top - 4.5), P(a0, B.back, B.top), P(a1, B.back, B.top), NO, dim(hue, lit));
            // on the outside of that wall: a dark plinth with the gates, two dark bands of openings where the
            // walkways are, and a pale concrete pillar at the edge of every piece (all in the same mesh, so nothing
            // more to draw)
            const skin = B.back + 0.06, shade = c => [dim(c, 0.8 * lit), dim(c, 0.8 * lit), dim(c, lit), dim(c, lit)];
            props.add(P(a0, skin, -1), P(a1, skin, -1), P(a0, skin, 2.8), P(a1, skin, 2.8), NO, shade(dim(conc, 0.55)));
            for (const [b0, b1] of [[y1 - 1.2, y1 + 1.4], [y2 + 2.4, y2 + 5]]) props.add(P(a0, skin, b0), P(a1, skin, b0), P(a0, skin, b1), P(a1, skin, b1), NO, shade(dim(wall, 0.42)));
            for (const a of keep[(k + 1) % B.seg] ? [a0] : [a0, a1]) {
                const w = 0.7 / (B.r + B.back), out = B.back + 0.9, col = dim(pale, 0.95 * lit);
                props.add(P(a - w, out, -1), P(a + w, out, -1), P(a - w, out, B.top - 4.5), P(a + w, out, B.top - 4.5), NO, col);
                props.add(P(a - w, B.back, -1), P(a - w, out, -1), P(a - w, B.back, B.top - 4.5), P(a - w, out, B.top - 4.5), NO, dim(col, 0.8));
                props.add(P(a + w, out, -1), P(a + w, B.back, -1), P(a + w, out, B.top - 4.5), P(a + w, B.back, B.top - 4.5), NO, dim(col, 0.8));
            }
            // the crowd: one block of people on each tier, with an aisle between it and the next piece's
            const e = 0.045 * da;
            for (const [ra, ya, rb, yb, slope, tint] of [[l0 + 0.4, y0 + 0.1, l1 - 0.5, y1 - 0.1, slopeLow, hue], [h0 + 0.5, y2 + 0.1, h1 - 0.5, y3 - 0.1, slopeHigh, hue2]]) {
                const wide = (B.r + (ra + rb) / 2) * (da - 2 * e), across = Math.max(4, Math.round(wide / 0.5)) / 32, up = Math.max(4, Math.round(slope / 0.9)) / 16, u = Math.floor(R(0, 32)) / 32, v = Math.floor(R(0, 16)) / 16;
                const front = tint.map(c => 0.1 + 0.86 * Math.pow(c, 1.6)), rear = front.map(c => c * 0.8);
                crowd.add(P(a1 - e, ra, ya), P(a0 + e, ra, ya), P(a1 - e, rb, yb), P(a0 + e, rb, yb), [u, v, u + across, v, u, v + up, u + across, v + up], [front, front, rear, rear]);
            }
            if (!keep[(k + B.seg - 1) % B.seg]) ends(a0, 0.72);
            if (!keep[(k + 1) % B.seg]) ends(a1, 0.86);
            // a flag on a pole on the rim of every third piece
            if (k % 3 === 1) { const [fx, , fz] = P(a0, h1 + 1, 0), col = BRIGHT[(k * 7 + 1) % BRIGHT.length]; props.box(fx, fz, 0, 0.22, 0.22, B.top, B.top + 6.2, noUv, [0.86, 0.86, 0.87], false); props.add([fx, B.top + 4.3, fz], [fx + 2.6 * Math.cos(a0 + 1.7), B.top + 4.3, fz + 2.6 * Math.sin(a0 + 1.7)], [fx, B.top + 6.1, fz], [fx + 2.6 * Math.cos(a0 + 1.7), B.top + 6.1, fz + 2.6 * Math.sin(a0 + 1.7)], NO, col); }
        }
        ctx.bowlKept = keep.filter(Boolean).length;
        // the winners' stage on the lawn inside the bowl, facing the road: a deck with three steps for the top three,
        // a tall board behind it in three bands of colour, and a flat roof on four posts
        const { x: sx, z: sz } = STAGE, hd = -Math.PI / 2, sy = -DROP;
        props.box(sx, sz, hd, 17, 8, sy - 1, sy + 1.3, noUv, [0.3, 0.31, 0.34], true, [0.75, 1, 0.85]);
        props.box(sx - 3.6, sz, hd, 18, 0.5, sy - 1, sy + 7.4, noUv, [0.15, 0.16, 0.19], true, [0.8, 1, 0.9]);
        [[0.0, 0.41, 0.28], [0.95, 0.95, 0.93], [0.8, 0.07, 0.15]].forEach((col, n) => props.box(sx - 3.28, sz + (n - 1) * 5.4, hd, 5.4, 0.12, sy + 3.3, sy + 6.9, noUv, col, false));
        for (const [lx, top, col] of [[0, 2.55, [0.98, 0.78, 0.16]], [-3.5, 2.15, [0.82, 0.84, 0.87]], [3.5, 1.85, [0.8, 0.52, 0.3]]]) props.box(sx + 0.4, sz + lx, hd, 3.1, 2.3, sy + 1.3, sy + top, noUv, col, true, [0.8, 1, 0.9]);
        for (const a of [-8.6, 8.6]) for (const b of [-3.6, 3.9]) props.box(sx + b, sz + a, hd, 0.4, 0.4, sy - 1, sy + 8.6, noUv, [0.88, 0.88, 0.89], false);
        props.box(sx + 0.15, sz, hd, 18.6, 9.2, sy + 8.6, sy + 9.1, noUv, [0.93, 0.93, 0.91], true, [0.7, 1, 0.9]);
        builtOn.push([sx, sz, 14]);
    }

    // =================================================================
    //  THE ROWING LAKE: racing boats, the lines of buoys between the lanes, a judges' tower at the finish and a
    //  boathouse at each end
    // =================================================================
    {
        const shirts = [[0.85, 0.12, 0.12], [0.1, 0.25, 0.6], [0.95, 0.8, 0.1], [0.1, 0.5, 0.3], [0.95, 0.95, 0.95], [0.85, 0.1, 0.5]], hulls = [[0.97, 0.97, 0.94], [0.96, 0.86, 0.3], [0.9, 0.3, 0.2], [0.2, 0.3, 0.5]];
        const laneW = (LAKE.c1 - LAKE.c0 - 10) / LAKE.lanes, laneC = k => LAKE.c0 + 5 + laneW * (k + 0.5), W0 = WATER;
        // a racing shell: a long, narrow hull, its crew sitting in a row, and an oar out to each side by turns
        const shell = (t, c, dir, crew) => {
            const [x, z] = xz(t, c), hd = alongHd + (dir > 0 ? 0 : Math.PI), len = 3.4 + crew * 1.85, ca = Math.cos(hd), sa = Math.sin(hd), P = (a, b, y) => [x + a * ca + b * sa, y, z - a * sa + b * ca], shirt = pick(shirts), blade = shirt.map(v => Math.min(1, v * 1.1 + 0.1));
            props.box(x, z, hd, len, 0.62, W0 - 0.2, W0 + 0.22, noUv, pick(hulls), true, [0.7, 1, 0.9]);
            props.add(P(len / 2, -0.31, W0 + 0.22), P(len / 2, 0.31, W0 + 0.22), P(len / 2 + 1.6, 0, W0 + 0.1), P(len / 2 + 1.6, 0, W0 + 0.1), NO, [0.9, 0.9, 0.88]);
            props.add(P(-len / 2, 0.31, W0 + 0.22), P(-len / 2, -0.31, W0 + 0.22), P(-len / 2 - 1.2, 0, W0 + 0.1), P(-len / 2 - 1.2, 0, W0 + 0.1), NO, [0.9, 0.9, 0.88]);
            const reach = R(-0.5, 0.5);
            for (let k = 0; k < crew; k++) {
                const a = (k - (crew - 1) / 2) * 1.5, sd = k % 2 ? 1 : -1;
                props.box(x + a * ca, z - a * sa, hd, 0.42, 0.44, W0 + 0.2, W0 + 0.82, noUv, shirt, true, [0.7, 1, 0.85]);
                props.box(x + (a + 0.02) * ca, z - (a + 0.02) * sa, hd, 0.24, 0.24, W0 + 0.82, W0 + 1.06, noUv, [0.8, 0.6, 0.46]);
                props.add(P(a + 0.3, sd * 0.3, W0 + 0.5), P(a + 0.42, sd * 0.3, W0 + 0.5), P(a + 0.3 + reach, sd * 3.3, W0 + 0.1), P(a + 0.42 + reach, sd * 3.3, W0 + 0.1), NO, [0.85, 0.8, 0.7]);
                props.add(P(a + 0.2 + reach, sd * 3.3, W0 + 0.12), P(a + 0.52 + reach, sd * 3.3, W0 + 0.12), P(a + 0.2 + reach * 1.1, sd * 3.9, W0 + 0.04), P(a + 0.52 + reach * 1.1, sd * 3.9, W0 + 0.04), NO, blade);
            }
        };
        const want = Math.round(12 * Math.min(1, dens / 0.75)), took = [];
        for (let tries = 0; took.length < want && tries < 400; tries++) {
            const k = Math.floor(R(0, LAKE.lanes)), t = R(LAKE.t0 + 50, LAKE.t1 - 50); if (took.some(b => b[0] === k && Math.abs(b[1] - t) < 90)) continue;
            took.push([k, t]); shell(t, laneC(k), k % 2 ? 1 : -1, pick([8, 8, 4, 4, 2, 1]));
        }
        // the buoys between the lanes: white, with a red one every fifth
        for (let k = 0; k <= LAKE.lanes; k++) for (let t = LAKE.t0 + 30, n = 0; t < LAKE.t1 - 30; t += 16 * 0.75 / Math.min(1, dens), n++) {
            const [x, z] = xz(t, LAKE.c0 + 5 + laneW * k); props.box(x, z, alongHd, 0.5, 0.5, W0 - 0.1, W0 + 0.34, noUv, n % 5 ? [0.97, 0.97, 0.95] : [0.92, 0.2, 0.15]);
        }
        // the judges' tower at the finish, on the far bank; a low boathouse at each end; and a jetty beside each
        const [jx, jz] = xz(LAKE.t1 - 70, LAKE.c1 + 18); props.box(jx, jz, alongHd, 9, 8, -0.6, 15, noUv, [0.94, 0.93, 0.9], false, [0.8, 1, 0.85]); props.box(jx, jz, alongHd, 9.3, 8.3, 9.5, 13.2, noUv, [0.2, 0.28, 0.36], false); props.box(jx, jz, alongHd, 11, 10, 15, 15.6, noUv, [0.84, 0.1, 0.46]);
        builtOn.push([jx, jz, 12]);
        for (const [t, e] of [[LAKE.t0 - 26, -1], [LAKE.t1 + 26, 1]]) {
            const c = (LAKE.c0 + LAKE.c1) / 2 + 14, [bx, bz] = xz(t, c), b = beside(bx, bz);
            if (b && b.clear < 22) continue;
            props.box(bx, bz, alongHd, 16, 44, -0.6, 5, noUv, [0.93, 0.8, 0.62], false, [0.8, 1, 0.85]); props.box(bx, bz, alongHd, 17.5, 46, 5, 5.5, noUv, [0.78, 0.38, 0.26]);
            const [px, pz] = xz(t - e * 20, c - 20); props.box(px, pz, alongHd, 22, 3, -0.7, -0.14, noUv, [0.62, 0.52, 0.4], true, [0.7, 1, 0.9]);
            builtOn.push([bx, bz, 30]);
        }
    }

    // =================================================================
    //  THE FOOTBALL PITCHES: mown in stripes, with white lines and a goal at each end. They lie on the ground and
    //  follow it; all of them are one thing to draw
    // =================================================================
    {
        const q = new Quads(), NA = 6, NB = 4;
        for (const [px, pz, hx, hz, turn] of pitches) {
            const G = (a, b) => { const x = px + (a * 2 - 1) * hx, z = pz + (b * 2 - 1) * hz; return [x, ground(x, z) + 0.035, z]; }, na = turn ? NB : NA, nb = turn ? NA : NB;
            for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) {
                const a0 = i / na, a1 = (i + 1) / na, b0 = j / nb, b1 = (j + 1) / nb, uvs = turn ? [b0, a0, b0, a1, b1, a0, b1, a1] : [a0, b0, a1, b0, a0, b1, a1, b1];
                q.add(G(a0, b0), G(a1, b0), G(a0, b1), G(a1, b1), uvs);
            }
            // the goals: two posts and a bar
            for (const e of [-1, 1]) {
                const gx = turn ? px : px + e * (hx - 2.6), gz = turn ? pz + e * (hz - 2.6) : pz, gy = ground(gx, gz);
                for (const o of [-3.66, 3.66]) props.box(turn ? gx + o : gx, turn ? gz : gz + o, 0, 0.14, 0.14, gy - 0.2, gy + 2.44, noUv, [0.96, 0.96, 0.96], false);
                props.box(gx, gz, turn ? 0 : Math.PI / 2, 7.4, 0.14, gy + 2.36, gy + 2.5, noUv, [0.96, 0.96, 0.96]);
            }
        }
        if (!q.empty) {
            const tex = SC.canvasTex(512, 320, (x, w, h) => {
                // the picture: a border of plain grass, the pitch in ten mown stripes, and its lines in white
                x.fillStyle = '#5f9a44'; x.fillRect(0, 0, w, h);
                const mx = 26, my = 22, pw = w - 2 * mx, ph = h - 2 * my;
                for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#62a548' : '#559640'; x.fillRect(mx + pw * i / 10, my, pw / 10 + 1, ph); }
                x.strokeStyle = '#f3f5ee'; x.lineWidth = 3; x.strokeRect(mx, my, pw, ph);
                x.beginPath(); x.moveTo(w / 2, my); x.lineTo(w / 2, h - my); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, ph * 0.15, 0, 7); x.stroke();
                for (const e of [0, 1]) { const bx = e ? w - mx - pw * 0.16 : mx; x.strokeRect(bx, h / 2 - ph * 0.3, pw * 0.16, ph * 0.6); x.strokeRect(e ? w - mx - pw * 0.055 : mx, h / 2 - ph * 0.14, pw * 0.055, ph * 0.28); }
            }, false);
            const m = q.mesh(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
            m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.pitches = pitches.length; m.raycast = () => {}; group.add(m);
        }
    }

    // =================================================================
    //  THE CITY: street after street of low, flat-roofed houses in warm colours, in square blocks, all round the
    //  park and on beyond the edge of the ground's grid; and a few taller blocks of flats. Each side of the park is
    //  one thing to draw
    // =================================================================
    {
        const sides = [new Quads(true), new Quads(true), new Quads(true), new Quads(true)], shadeH = [0.78, 1, 0.84];
        const flatAt = (x, z, pad) => FLATS.some(([fx, fz, n, , turn]) => Math.abs(x - fx) < (turn ? 16 : n * 20) + pad && Math.abs(z - fz) < (turn ? n * 20 : 16) + pad);
        const house = (q, x, z, w, dp, h, tank) => {
            const col = dim(pick(WARM), R(0.9, 1.04)), roof = dim(pick(TOPS), R(0.94, 1.06));
            q.box(x, z, 0, w, dp, -1, h, noUv, col, false, shadeH);
            q.add([x - w / 2, h, z - dp / 2], [x + w / 2, h, z - dp / 2], [x - w / 2, h, z + dp / 2], [x + w / 2, h, z + dp / 2], undefined, roof);
            if (tank) q.box(x + R(-0.25, 0.25) * w, z + R(-0.25, 0.25) * dp, 0, 1.4, 1.4, h, h + 1.5, noUv, [0.13, 0.13, 0.15], true);
        };
        const out = dens >= 0.7 ? BEYOND : 0, fill = dens >= 0.7 ? 1 : 0.62;
        for (let bj = -Math.ceil((PZ0 - z0 + out) / BZ); PZ0 + bj * BZ < z1 + out; bj++) for (let bi = -Math.ceil((PX0 - x0 + out) / BX); PX0 + bi * BX < x1 + out; bi++) {
            if (bi >= 0 && bi < PARK.across && bj >= 0 && bj < PARK.down) continue;
            const bx = PX0 + bi * BX, bz = PZ0 + bj * BZ, ax = bx + STREET / 2, az = bz + STREET / 2, ex = bx + BX - STREET / 2, ez = bz + BZ - STREET / 2, cx = (ax + ex) / 2, cz = (az + ez) / 2;
            const q = sides[cz < PZ0 ? 0 : cz > PZ1 ? 1 : cx < PX0 ? 2 : 3], close = ax >= x0 && ex <= x1 && az >= z0 && ez <= z1;
            if (close) {
                // near the park: two rows of houses, back to back, each house its own width, depth, height and colour
                for (const row of [0, 1]) for (let x = ax; x < ex - 7;) {
                    const w = Math.min(R(8, 15), ex - x), dp = R(13, 20), z = row ? ez - dp / 2 - R(0, 2) : az + dp / 2 + R(0, 2), h = pick([3.1, 3.3, 6.2, 6.4, 6.6, 9.4]) + R(0, 0.5);
                    if (Math.random() < fill && !flatAt(x + w / 2, z, 12)) house(q, x + w / 2, z, w - R(0.3, 1.4), dp, h, dens >= 1 && Math.random() < 0.3);
                    x += w;
                }
            } else {
                // further out: six bigger blocks to a street block, which is all that can be told apart from here
                for (const row of [0, 1]) for (let n = 0; n < 3; n++) { const w = (ex - ax) / 3, x = ax + w * (n + 0.5), dp = R(17, 22), z = row ? ez - dp / 2 : az + dp / 2; if (!flatAt(x, z, 14)) house(q, x, z, w - R(1, 4), dp, pick([3.2, 6.3, 6.5, 9.5]) + R(0, 0.6), false); }
            }
        }
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
        for (const q of sides) { if (q.empty) continue; const m = q.mesh(mat); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.city = true; m.raycast = () => {}; group.add(m); }
        // the taller blocks: slabs of flats with rows of windows, a lift room on each roof
        const flats = (f, fw, fh) => f === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, Math.max(1, Math.round(fw / 4.2)), Math.max(1, Math.round(fh / 3.1))];
        for (const [fx, fz, n, tall, turn] of FLATS) for (let k = 0; k < n; k++) {
            const o = (k - (n - 1) / 2) * 40, x = turn ? fx : fx + o, z = turn ? fz + o : fz, h = tall * R(0.8, 1.1), col = dim(pick(WARM), 1.02), hd = turn ? Math.PI / 2 : 0;
            if (parkIn(x, z) > -24) continue;
            glass.box(x, z, hd, 30, 14, -1, h, flats, col, true, [0.84, 1, 0.8]);
            props.box(x, z, hd, 8, 6, h, h + 3.6, noUv, dim(col, 0.8)); props.box(x, z, hd, 31, 15, h - 0.1, h + 0.6, noUv, pick(TOPS), false);
        }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.props = true; group.add(m); }
    if (!glass.empty) {
        const tex = SC.canvasTex(64, 64, (x, w, h) => {
            // one bay of one floor of a wall: a wide dark window with a paler top, and a thin shadow under the floor. It repeats across and up
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#566a7c'; x.fillRect(8, 12, 48, 34); x.fillStyle = '#7a92a6'; x.fillRect(8, 12, 48, 11); x.fillStyle = '#e9ecee'; x.fillRect(31, 12, 3, 34); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 58, 64, 6);
        });
        const m = glass.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1, side: THREE.DoubleSide, map: tex })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m);
    }
    {
        const tex = SC.canvasTex(512, 256, (x, w, h) => {
            // the crowd in their seats, seen from in front: row upon row of heads and shoulders in every colour, with an empty seat here and there
            const shirts = ['#e23a6e', '#f6f6f0', '#1f8a52', '#f0b21c', '#2c6fc0', '#f6f6f0', '#e8742a', '#fadc4a', '#d8362b', '#3aa6c8', '#f2f2ee', '#7a48b0'], skin = ['#e8c09a', '#d6a67e', '#b9845c', '#f0d0b0', '#a87650'];
            x.fillStyle = '#8f9298'; x.fillRect(0, 0, w, h);
            for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) {
                const px = i * 16 + 8, py = j * 16;
                x.fillStyle = '#c9cbd0'; x.fillRect(px - 6, py + 4, 12, 11);
                if (Math.random() < 0.06) continue;
                x.fillStyle = pick(shirts); x.fillRect(px - 5, py + 7, 10, 9); x.fillStyle = pick(skin); x.beginPath(); x.arc(px, py + 5, 3.4, 0, 7); x.fill();
                if (Math.random() < 0.4) { x.fillStyle = pick(shirts); x.fillRect(px - 3.6, py + 1, 7.2, 2.6); }
            }
        });
        const m = crowd.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, map: tex })); m.receiveShadow = true; m.userData.far = 1300; m.userData.noProbe = true; m.userData.crowd = true; m.raycast = () => {}; group.add(m);
    }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => side < 0 && inPits(d, 40) || onStand(STANDS, L, d, side, 0) || (p => bowlDist(p.x, p.z) > BOWL.r - 14 && bowlDist(p.x, p.z) < BOWL.r + BOWL.back + 6)(T.pathAt(d, side * (wallOf(at(d), side) + 3), 0)) });

    // =================================================================
    //  THE TREES: tall gum trees and round, leafy ones, in rows behind the barriers, in clumps all over the park and
    //  thick along its edge; and, among them, trees covered in purple blossom
    // =================================================================
    {
        const trees = [], purple = [], want = Math.round(2500 * dens / 0.75);
        const free = (x, z, gap) => {
            if (parkIn(x, z) < 5 || shore(x, z) < 6 || onPitch(x, z, 7) || builtOn.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            if (bowlDist(x, z) < BOWL.r + BOWL.back + 9 || laneDist(x, z) < 13) return false;
            const [t, c] = tc(x, z); if (c > 0 && c < LAKE.c0 + 2 && t > LAKE.t0 - 25 && t < LAKE.t1 + 25) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side < 0 && inPits(b.s.d, 24) && b.clear < PITS.deep + 6) return false;
            return true;
        };
        const JAC = [1.6, 0.85, 4.0], JAC2 = [1.95, 0.9, 3.4];
        const plant = (x, z, size, shadow, shade = 1) => {
            if (Math.random() < 0.17) purple.push({ x, z, y: ground(x, z) - 0.1, size: size * R(0.72, 0.92), shadow, shade: 1, tint: Math.random() < 0.6 ? JAC : JAC2 });
            else trees.push({ x, z, y: ground(x, z) - 0.1, size, shadow, shade, tint: [0.98, 1.06, 0.84] });
        };
        const step = 12 * 0.75 / Math.max(0.3, dens);
        // a row behind the barrier, both sides, wherever there is room, with a second row behind it on the straights
        for (let d = 0; d < L; d += step) for (const side of [1, -1]) {
            const s = at(d), straight = Math.abs(s.ks) < 0.0012;
            for (const o of straight ? [15, 29] : [17]) { const p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + o + R(-2, 2)), 0); if (free(p.x, p.z, 10)) plant(p.x, p.z, R(0.62, 0.95), o < 20); }
        }
        // a row along the far bank of the rowing lake, and a few at each end of it
        for (let t = LAKE.t0 - 20; t < LAKE.t1 + 20; t += step * 1.3) { const [x, z] = xz(t, LAKE.c1 + 16 + R(-2, 2)); if (free(x, z, 10)) plant(x, z, R(0.7, 1.0), false); }
        // a thick belt just inside the park's edge, which hides the foot of the city
        for (let k = 0, n = Math.round(700 * dens / 0.75); k < n; k++) {
            const e = Math.floor(R(0, 4)), u = Math.random(), in0 = R(8, 46), x = e === 0 ? PX0 + in0 : e === 1 ? PX1 - in0 : PX0 + u * (PX1 - PX0), z = e === 2 ? PZ0 + in0 : e === 3 ? PZ1 - in0 : PZ0 + u * (PZ1 - PZ0);
            if (free(x, z, 12)) plant(x, z, R(0.8, 1.2), false, 0.92);
        }
        // then the clumps, and trees standing alone on the lawns
        for (let tries = 0; trees.length + purple.length < want && tries < want * 40; tries++) {
            const x = R(PX0 + 8, PX1 - 8), z = R(PZ0 + 8, PZ1 - 8), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.1) continue;
            const b = beside(x, z); if (b && b.dist < 34 || !free(x, z, 12)) continue;
            plant(x, z, R(0.9, 1.5), !!b && b.dist < 240, 0.88 + 0.12 * (1 - w));
        }
        // and a few in the city's streets
        for (let k = 0, n = Math.round(260 * dens / 0.75); k < n; k++) {
            const x = PX0 + Math.round(R(-3, PARK.across + 2)) * BX + R(-3, 3), z = R(z0 + 10, z1 - 10), x2 = R(x0 + 10, x1 - 10), z2 = PZ0 + Math.round(R(-4, PARK.down + 4)) * BZ + R(-3, 3), [tx, tz] = k % 2 ? [x, z] : [x2, z2];
            if (parkIn(tx, tz) < -10 && fromEdge(tx, tz) > 6) trees.push({ x: tx, z: tz, y: -DROP - 0.1, size: R(0.45, 0.7), shadow: false, shade: 0.95 });
        }
        SC.plantTrees(ctx, trees, [['gum', 0.5], ['round', 0.36], ['slim', 0.14]]);
        SC.plantTrees(ctx, purple, [['round', 1]]);
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + purple.length;
    }
    return { update() {} };
}
