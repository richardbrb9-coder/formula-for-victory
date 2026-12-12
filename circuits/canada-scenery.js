// Formula for Victory: what stands around Canada's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a flat island park in a wide river. The long, straight rowing basin lies beside
// the back straight and behind the pits, with rowing boats on it; a narrow bank of trees divides it from the river.
// Across a channel to the west is a second, wooded island with a giant see-through dome standing among its trees, and
// beyond that the city's glass towers along the far bank. A big modern building with angular glass roofs stands in the
// middle of the lap, two long bridges cross the water, and maples and birches grow behind the walls.
// The ground is one mesh (see australia-scenery.js, which works the same way): the river, the basin and the lagoon
// are hollows in it, with one sheet of water lying in them all. Nothing was downloaded for this circuit, and nothing
// is named: every building, bridge and boat is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]
const STANDS = [
    [4165, -1, 70, 10, 3.5], [4240, -1, 70, 10, 3.5], [4315, -1, 70, 10, 3.5], [31, -1, 70, 10, 3.5], [106, -1, 70, 10, 3.5], [181, -1, 70, 10, 3.5],   // the start straight, opposite the pits
    [338, -1, 50, 8, 4], [612, 1, 50, 7, 4],                                      // the 'S' of Turns 1 and 2
    [846, 1, 50, 7, 4], [1372, -1, 50, 7, 4], [2122, 1, 50, 7, 4],                // the three chicanes
    [2742, 1, 60, 10, 4], [2839, 1, 40, 10, 5], [2916, 1, 60, 10, 4],             // The Hairpin: on the way in, round the outside, and on the way out
    [3520, -1, 60, 8, 4], [3972, -1, 60, 10, 4]                                   // the back straight, and the Final Chicane
];
const BRAKING = [345, 820, 1335, 2105, 2775, 3998];                               // the big stops: Turns 1, 3, 6, 8, 10 (The Hairpin) and 13 (the Final Chicane)
const PITS = { from: 4150, to: 205, front: 26, deep: 54, sections: 5 };           // the pit building: four blocks of five garages, on the left of the start straight
const LANE = [3990, 450];                                                         // the stretch of the lap the pit lane runs beside (the ground is kept level under it)
// Stretches where the bank on the driver's left is kept open, with only a tree here and there, so you can see across
// the water: the 'S', the river straight, the run to The Hairpin, and all along the rowing basin.
const OPEN = [[420, 650], [1740, 2040], [2260, 2700], [2930, 3940]];
// and two on the right, where the big building in the middle of the lap shows over the wall
const OPEN_R = [[2330, 2510], [3200, 3400]];
// The rowing basin, measured from the back straight: t is metres along it (0 where the straight becomes dead straight),
// c is metres to its left. Beyond the basin is a narrow bank (to DYKE), then the river, then the far bank (from EAST).
const BASIN = { t0: -430, t1: 1262, c0: 38, c1: 148 }, DYKE = 192, EAST = 470;
const LAGOON = { t: 1000, c: -200, a: 150, b: 70 };                               // a lagoon in the park, in the middle of the lap
const ISLE = { x0: -590, z0: 60, x1: -420, z1: -900, r: 115 };                    // the wooded island across the channel
const DOME = { u: 0.72, r: 40 };                                                  // the dome: how far along that island, and its radius
const CELL = 12, MW = 620, ME = 540, MN = 380, MS = 400, VERGE = 2, DROP = 0.14, WATER = -0.75, FAR_Y = 0.4, SHORE = 62, BANK = 17;
const GLASS = [[0.62, 0.74, 0.86], [0.7, 0.8, 0.84], [0.86, 0.88, 0.9], [0.56, 0.66, 0.78], [0.8, 0.76, 0.7], [0.66, 0.78, 0.8]];

export function canadaScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    PITS.groups = [L - 154, L - 104, L - 54, -4];

    // =================================================================
    //  THE LIE OF THE LAND: THE ISLAND, THE BASIN AND THE RIVER
    // =================================================================
    const TB = T.box, x0 = TB.minX - MW, z0 = TB.minZ - MN, nx = Math.ceil((TB.maxX - TB.minX + MW + ME) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + MN + MS) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    // the nearest bit of road to any spot, out to 280 m away
    const CELLS = new Map(), CS = 280, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const nearest = (x, z) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); let bd = Infinity, bi = -1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) { const p = samples[i].p, d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } } return { i: bi, dist: Math.sqrt(bd) }; };
    // inside the lap?
    const ring = []; for (let i = 0; i < N; i += 4) ring.push([samples[i].p.x, samples[i].p.z]);
    const inside = (x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    // the back straight's own measure: t along it, c to its left (the basin and the far bank are set out in these)
    const A = at(3400).p, B = at(3960).p, UL = Math.hypot(B.x - A.x, B.z - A.z), U = { x: (B.x - A.x) / UL, z: (B.z - A.z) / UL }, V = { x: U.z, z: -U.x }, alongHd = Math.atan2(-U.z, U.x);
    const tc = (x, z) => [(x - A.x) * U.x + (z - A.z) * U.z, (x - A.x) * V.x + (z - A.z) * V.z], xz = (t, c) => [A.x + U.x * t + V.x * c, A.z + U.z * t + V.z * c];
    // how far the shore lies from each bit of road on its outer side (more where a grandstand or a wide apron stands)
    const shoreGap = (() => { const raw = samples.map(s => inZone(s.d, 2690, 2940) ? 120 : SHORE), W = 50; return raw.map((v, i) => { let sum = 0; for (let j = -W; j <= W; j++) sum += raw[(i + j + N) % N]; return sum / (2 * W + 1); }); })();
    const isleAt = (x, z) => { const ax = ISLE.x1 - ISLE.x0, az = ISLE.z1 - ISLE.z0, u = Math.max(0, Math.min(1, ((x - ISLE.x0) * ax + (z - ISLE.z0) * az) / (ax * ax + az * az))); return ISLE.r + 20 * Math.sin(z * 0.011 + 0.8) - Math.hypot(x - ISLE.x0 - ax * u, z - ISLE.z0 - az * u); };
    // How far inside the land a spot is (metres from the water's edge; less than nothing out on the water), and which
    // piece of land it belongs to: 0 the circuit's island, 1 the wooded island, 2 the city's bank, 3 the far bank to
    // the east, 4 the narrow bank beyond the basin.
    const shoreOf = (x, z, out) => {
        const nr = nearest(x, z), [t, c] = tc(x, z), far = Math.min(nr.dist, 400);
        let f = nr.i < 0 ? -400 : inside(x, z) ? shoreGap[nr.i] + far : shoreGap[nr.i] - far + 7 * Math.sin(x * 0.021 + 1.3) * Math.sin(z * 0.017 + 0.4), kind = 0;
        const strip = Math.min(t - BASIN.t0 + 60, BASIN.t1 + 60 - t, c + 30, DYKE - c); if (strip > f) { f = strip; kind = c > BASIN.c1 - 4 ? 4 : 0; }
        const isle = isleAt(x, z); if (isle > f) { f = isle; kind = 1; }
        const west = x0 + 55 + 18 * Math.sin(z * 0.006 + 2) - x; if (west > f) { f = west; kind = 2; }
        const east = c - EAST + 14 * Math.sin(t * 0.007); if (east > f) { f = east; kind = 3; }
        f = Math.min(f, -Math.min(t - BASIN.t0, BASIN.t1 - t, c - BASIN.c0, BASIN.c1 - c), -(1 - Math.hypot((t - LAGOON.t) / LAGOON.a, (c - LAGOON.c) / LAGOON.b)) * LAGOON.b);
        if (out) out.kind = kind;
        return f;
    };
    // worked out once for every corner of the ground's mesh, and read from that table afterwards
    const shoreGrid = new Float32Array((nx + 1) * (nz + 1)), kindGrid = new Uint8Array((nx + 1) * (nz + 1)), tmp = {};
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { shoreGrid[j * (nx + 1) + i] = shoreOf(x0 + i * CELL, z0 + j * CELL, tmp); kindGrid[j * (nx + 1) + i] = tmp.kind; }
    // (the table is then smoothed a little, twice over: it rounds off the sharp nicks a shore gets where the road bends
    // tightly, and the basin's corners; a straight edge stays exactly where it was)
    for (let pass = 0; pass < 2; pass++) {
        const src = shoreGrid.slice(), g = (i, j) => src[Math.max(0, Math.min(nz, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) shoreGrid[j * (nx + 1) + i] = (4 * g(i, j) + 2 * (g(i - 1, j) + g(i + 1, j) + g(i, j - 1) + g(i, j + 1)) + g(i - 1, j - 1) + g(i + 1, j - 1) + g(i - 1, j + 1) + g(i + 1, j + 1)) / 16;
    }
    const shore = (x, z) => { const fx = Math.max(0, Math.min(nx - 1e-3, (x - x0) / CELL)), fz = Math.max(0, Math.min(nz - 1e-3, (z - z0) / CELL)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => shoreGrid[b * (nx + 1) + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    const kindAt = (x, z) => kindGrid[Math.max(0, Math.min(nz, Math.round((z - z0) / CELL))) * (nx + 1) + Math.max(0, Math.min(nx, Math.round((x - x0) / CELL)))];
    // how far beyond its wall the ground beside the road is kept dead level with it
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const flatBeyond = (s, side) => { if (side > 0 && inZone(s.d, LANE[0], LANE[1])) return Math.max(VERGE + 10, PITS.deep - s.wl + 12); const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 12 : VERGE + 6; };
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    // The height of the ground: level with the road beside it (a touch below), with hardly a rise anywhere (the island
    // was built flat), and dropping over a low bank into the water all round.
    function land(x, z, info) {
        const b = beside(x, z), side = b ? b.side : 1, over = b ? b.clear - flatBeyond(b.s, side) : 200, f = shore(x, z);
        let y = -DROP + (0.4 + 0.4 * Math.sin(x * 0.013 + 0.6) * Math.cos(z * 0.011 + 1.9)) * smooth(0, 70, over);
        y = FAR_Y + (y - FAR_Y) * smooth(0, 200, fromEdge(x, z));
        // (the bank is one steady slope from well above the water's edge to well below it, further than the mesh's squares
        // are wide, so the water's edge comes out as a clean line: dead straight along the basin)
        const rim = WATER + BANK * 0.035; y = f < BANK ? WATER + Math.max(-60, f) * 0.035 : rim + (y - rim) * smooth(BANK, BANK + 30, f);
        if (info) { info.road = over; info.shore = f; }
        return y;
    }
    // the big building in the middle of the lap, and the dome on the other island: where they stand
    const HALL = (() => { const a = at(2410).p, b = at(3290).p; return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }; })();
    const DOME_AT = { x: ISLE.x0 + (ISLE.x1 - ISLE.x0) * DOME.u, z: ISLE.z0 + (ISLE.z1 - ISLE.z0) * DOME.u };
    const NORTH = spot(2839, 1, at(2839).wl + 80);   // (where the road bridge comes down on to the island, beyond The Hairpin)
    const onHall = (x, z, gap = 0) => { const c = Math.cos(alongHd), s = Math.sin(alongHd), dx = x - HALL.x, dz = z - HALL.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < 84 + gap && Math.abs(lz) < 30 + gap; };

    // --- the land itself: one mesh, grass coloured, darker under the trees, stony along the banks ---
    const woods = (x, z) => smooth(0.3, 0.62, 0.5 + 0.5 * Math.sin(x * 0.0085 + 0.7) * Math.sin(z * 0.0105 + 2.1) + 0.25 * Math.sin((x + z) * 0.019));   // (0 open grass, 1 under trees)
    {
        const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6), info = {};
        const c = new THREE.Color(), grass = new THREE.Color(0.82, 0.98, 0.64), wood = new THREE.Color(0.5, 0.68, 0.42), bank = new THREE.Color(0.74, 0.72, 0.62), street = new THREE.Color(0.78, 0.8, 0.74), paved = new THREE.Color(0.86, 0.85, 0.8), edge = new THREE.Color(0.76, 0.84, 0.7);
        let n = 0;
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i, kind = kindGrid[k];
            c.copy(grass).lerp(wood, (kind === 1 ? 0.75 : woods(x, z) * smooth(10, 50, info.road)) * 0.7);
            if (kind === 2) c.lerp(street, 0.7 * smooth(20, 60, info.shore)); if (onHall(x, z, 10)) c.lerp(paved, 0.8);
            c.lerp(bank, smooth(7, 1, info.shore) * 0.85).offsetHSL(0, 0, (Math.random() - 0.5) * 0.025).lerp(edge, smooth(140, 0, fromEdge(x, z)));
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            if (i < nx && j < nz) { idx[n++] = k; idx[n++] = k + nx + 1; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + nx + 1; idx[n++] = k + nx + 2; }
        }
        const mat = SC.photoMat('leafy_grass', 1, 1, 0x9ad070); mat.vertexColors = true;
        // Beyond the edge of that mesh the banks carry on, level, out into the haze (the same grass picture, in the
        // colour the mesh has at its edge); where the river reaches the edge there is no land, and the water carries on.
        const q = new Quads(true), far = 3600, ec = [edge.r, edge.g, edge.b], dry = (i, j) => pos[(j * (nx + 1) + i) * 3 + 1] > WATER + 0.3;
        const flat = (ax, az, bx, bz) => q.add([ax, FAR_Y, az], [bx, FAR_Y, az], [ax, FAR_Y, bz], [bx, FAR_Y, bz], [ax / 9, az / 9, bx / 9, az / 9, ax / 9, bz / 9, bx / 9, bz / 9], ec);
        for (let i = 0; i < nx; i++) { const xa = x0 + i * CELL, xb = xa + CELL; if (dry(i, 0) && dry(i + 1, 0)) flat(xa, z0 - far, xb, z0); if (dry(i, nz) && dry(i + 1, nz)) flat(xa, z1, xb, z1 + far); }
        for (let j = 0; j < nz; j++) { const za = z0 + j * CELL, zb = za + CELL; if (dry(0, j) && dry(0, j + 1)) flat(x0 - far, za, x0, zb); if (dry(nx, j) && dry(nx, j + 1)) flat(x1, za, x1 + far, zb); }
        if (dry(0, 0)) flat(x0 - far, z0 - far, x0, z0); if (dry(nx, 0)) flat(x1, z0 - far, x1 + far, z0); if (dry(0, nz)) flat(x0 - far, z1, x0, z1 + far); if (dry(nx, nz)) flat(x1, z1, x1 + far, z1 + far);
        // (the far banks go into the same mesh as the ground: one thing to draw, not two)
        const nv = pos.length / 3, P2 = new Float32Array(pos.length + q.pos.length), C2 = new Float32Array(P2.length), U2 = new Float32Array(P2.length / 3 * 2), I2 = new Uint32Array(idx.length + q.idx.length);
        P2.set(pos); P2.set(q.pos, pos.length); C2.set(col); C2.set(q.col, col.length); U2.set(uv); U2.set(q.uv, uv.length); I2.set(idx); for (let i = 0; i < q.idx.length; i++) I2[idx.length + i] = q.idx[i] + nv;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('color', new THREE.BufferAttribute(C2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U2, 2));
        g.setIndex(new THREE.BufferAttribute(I2, 1)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; group.add(m);
    }
    // --- the water: one sheet lying in every hollow, and carrying on to the horizon ---
    {
        const q = new Quads(), far = 3600; q.add([x0 - far, WATER, z0 - far], [x1 + far, WATER, z0 - far], [x0 - far, WATER, z1 + far], [x1 + far, WATER, z1 + far]);
        const water = q.mesh(new THREE.MeshStandardMaterial({ color: 0x4f86a0, roughness: 0.12, metalness: 0.45 })); water.receiveShadow = true; water.userData.always = true; group.add(water);
    }

    // --- the grass verge along both sides of the road, and the edge down from it to the land beyond ---
    {
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0x86c462); vergeMat.side = THREE.DoubleSide;
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 1.5;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); }   // (the inside of a tight corner: no room for more)
            const pts = [[side * b, -0.5], [side * a, -0.07], [side * s.hw, -0.07]];
            return side > 0 ? pts : pts.reverse();
        };
        for (let i0 = 0; i0 < N; i0 += N) {   // (all in one piece: on this narrow island most of it is in view at once)
            const g = new Geo(), i1 = N;
            for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }   // (left out of the cars' reflections: the land just beneath it is the same green)
        }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [], laneY = [];
    {
        // The pit lane from the map, wherever it runs outside the track's own wall: it leaves before the Final Chicane,
        // runs behind the pit wall, and cuts inside Turn 1 to join again after Turn 2. (Beside the straight it is
        // moved over a little, clear of the pit wall.)
        for (let i = 0; i < whole.length; i += 2) {
            const b = beside(whole[i], whole[i + 1]); if (!b || b.side < 0) { if (lane.length) break; continue; }
            const push = Math.max(0, b.s.wl + 5 - b.lat), x = whole[i] + b.s.n.x * push, z = whole[i + 1] + b.s.n.z * push;
            if (b.clear > 1.6) { lane.push(x, z); laneY.push(inZone(b.s.d, PITS.from + 16, PITS.to - 16) ? 0 : -0.1); } else if (lane.length > 40) break;
        }
        for (let pass = 0; pass < 3; pass++) for (let i = 1; i < laneY.length - 1; i++) laneY[i] = (laneY[i - 1] + laneY[i] + laneY[i + 1]) / 3;   // (it rises a hand's breadth on to the paddock's asphalt, gently)
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[s.wl + 0.25 + (PITS.deep - s.wl) * ramp, -0.04], [s.wl + 0.25, -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        // (the lane is the same asphalt, and goes into the same mesh as the paddock where it can: one thing to draw)
        if (lane.length >= 4) {
            let k = 0; const lm = ribbon(lane, 8, apronMat, () => laneY[k++], 0.012), A = am.geometry, B = lm.geometry, names = Object.keys(A.attributes);
            if (A.index && B.index && names.length === Object.keys(B.attributes).length && names.every(n => B.attributes[n] && B.attributes[n].itemSize === A.attributes[n].itemSize)) {
                const J = new THREE.BufferGeometry(), na = A.attributes.position.count, ia = A.index.array, ib = B.index.array, idx = new Uint32Array(ia.length + ib.length);
                for (const n of names) { const a = A.attributes[n], b = B.attributes[n], arr = new Float32Array(a.array.length + b.array.length); arr.set(a.array); arr.set(b.array, a.array.length); J.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); }
                idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + na;
                J.setIndex(new THREE.BufferAttribute(idx, 1)); am.geometry = J; A.dispose(); B.dispose();
            } else { lm.userData.always = true; lm.receiveShadow = true; group.add(lm); }
        }
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, 1, 0xC8102E);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, PITS.front); b.position.y -= 0.05; b.userData.far = 850; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, 1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks are then drawn as one building)
        const pod = podiumStand('CANADA', ['#D80621', '#f4f4f0', '#D80621']);
        SC.placeBeside(ctx, pod, -9, PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0xC8102E, 850, 500);

    const props = new Quads(true), noUv = () => [0, 0, 0, 0], NO = [0, 0, 0, 0, 0, 0, 0, 0];
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 180; d < L + 10; d += R(12, 17)) { const p = spot(d, 1, PITS.front + 14.3 + 8 + R(-0.8, 0.8)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    // =================================================================
    //  THE ROWING BASIN: boats, the lines of buoys between the lanes, and the judges' tower at the finish
    // =================================================================
    {
        const shirts = [[0.85, 0.12, 0.12], [0.1, 0.25, 0.6], [0.95, 0.8, 0.1], [0.1, 0.5, 0.3], [0.95, 0.95, 0.95], [0.5, 0.15, 0.5]], hulls = [[0.97, 0.97, 0.94], [0.96, 0.86, 0.3], [0.9, 0.3, 0.2], [0.2, 0.3, 0.5]];
        const lanes = 6, laneW = (BASIN.c1 - BASIN.c0 - 14) / lanes, laneC = k => BASIN.c0 + 7 + laneW * (k + 0.5), W0 = WATER;
        // a racing shell: a long, narrow hull, its crew sitting in a row, and an oar out to each side by turns
        const shell = (t, c, dir, crew) => {
            const [x, z] = xz(t, c), hd = alongHd + (dir > 0 ? 0 : Math.PI), len = 3.4 + crew * 1.85, ca = Math.cos(hd), sa = Math.sin(hd), P = (a, b, y) => [x + a * ca + b * sa, y, z - a * sa + b * ca], shirt = pick(shirts), blade = shirt.map(v => Math.min(1, v * 1.1 + 0.1));
            props.box(x, z, hd, len, 0.62, W0 - 0.2, W0 + 0.22, noUv, pick(hulls), true, [0.7, 1, 0.9]);
            props.add(P(len / 2, -0.31, W0 + 0.22), P(len / 2, 0.31, W0 + 0.22), P(len / 2 + 1.6, 0, W0 + 0.1), P(len / 2 + 1.6, 0, W0 + 0.1), NO, [0.9, 0.9, 0.88]);       // the pointed bow
            props.add(P(-len / 2, 0.31, W0 + 0.22), P(-len / 2, -0.31, W0 + 0.22), P(-len / 2 - 1.2, 0, W0 + 0.1), P(-len / 2 - 1.2, 0, W0 + 0.1), NO, [0.9, 0.9, 0.88]);   // and the stern
            const reach = R(-0.5, 0.5);                                                                          // (where in the stroke the whole crew is: they row together)
            for (let k = 0; k < crew; k++) {
                const a = (k - (crew - 1) / 2) * 1.5, sd = k % 2 ? 1 : -1;
                props.box(x + a * ca, z - a * sa, hd, 0.42, 0.44, W0 + 0.2, W0 + 0.82, noUv, shirt, true, [0.7, 1, 0.85]);
                props.box(x + (a + 0.02) * ca, z - (a + 0.02) * sa, hd, 0.24, 0.24, W0 + 0.82, W0 + 1.06, noUv, [0.86, 0.68, 0.54]);
                props.add(P(a + 0.3, sd * 0.3, W0 + 0.5), P(a + 0.42, sd * 0.3, W0 + 0.5), P(a + 0.3 + reach, sd * 3.3, W0 + 0.1), P(a + 0.42 + reach, sd * 3.3, W0 + 0.1), NO, [0.85, 0.8, 0.7]);           // the oar
                props.add(P(a + 0.2 + reach, sd * 3.3, W0 + 0.12), P(a + 0.52 + reach, sd * 3.3, W0 + 0.12), P(a + 0.2 + reach * 1.1, sd * 3.9, W0 + 0.04), P(a + 0.52 + reach * 1.1, sd * 3.9, W0 + 0.04), NO, blade);   // and its blade
            }
        };
        const want = Math.round(11 * Math.min(1, dens / 0.75)), took = [];
        for (let tries = 0; took.length < want && tries < 400; tries++) {
            const k = Math.floor(R(0, lanes) * R(0.35, 1)), t = R(BASIN.t0 + 60, BASIN.t1 - 60); if (took.some(b => b[0] === k && Math.abs(b[1] - t) < 90)) continue;
            took.push([k, t]); shell(t, laneC(k), k % 2 ? 1 : -1, pick([8, 8, 4, 4, 2, 1]));
        }
        // the buoys between the lanes: white, with a red one every fifth
        for (let k = 0; k <= lanes; k++) for (let t = BASIN.t0 + 40, n = 0; t < BASIN.t1 - 40; t += 20 * 0.75 / Math.min(1, dens), n++) {
            const [x, z] = xz(t, BASIN.c0 + 7 + laneW * k); props.box(x, z, alongHd, 0.34, 0.34, W0 - 0.1, W0 + 0.2, noUv, n % 5 ? [0.96, 0.96, 0.94] : [0.9, 0.2, 0.15]);
        }
        // the judges' tower at the finish, on the far bank beside the last of the lanes, and a low boathouse at each end
        const [jx, jz] = xz(940, BASIN.c1 + 16); props.box(jx, jz, alongHd, 9, 8, -0.6, 15, noUv, [0.93, 0.93, 0.9], false, [0.8, 1, 0.85]); props.box(jx, jz, alongHd, 9.3, 8.3, 9.5, 13.2, noUv, [0.2, 0.28, 0.36], false); props.box(jx, jz, alongHd, 11, 10, 15, 15.6, noUv, [0.75, 0.12, 0.14]);
        for (const [t, c] of [[BASIN.t0 - 26, (BASIN.c0 + BASIN.c1) / 2], [BASIN.t1 + 26, (BASIN.c0 + BASIN.c1) / 2 + 20]]) { const [bx, bz] = xz(t, c); props.box(bx, bz, alongHd, 16, 46, -0.6, 5, noUv, [0.88, 0.86, 0.8], false, [0.8, 1, 0.85]); props.box(bx, bz, alongHd, 17.5, 48, 5, 5.5, noUv, [0.34, 0.4, 0.46]); }
    }
    // =================================================================
    //  THE BRIDGES: a long, low road bridge from the island's far end across the channel and the river to the city,
    //  and a steel girder bridge right across the river beyond the 'S'
    // =================================================================
    {
        const grey = [0.72, 0.73, 0.72], dark = [0.56, 0.57, 0.58], steel = [0.42, 0.5, 0.52];
        // a level deck on piers from (xa, z) to (xb, z), sloping down to the ground over 'ramp' metres at each end that asks for one
        const deck = (xa, xb, z, y, wide, ramp, every, col) => {
            for (let x = xa; x < xb - 1; x += every) {
                const xe = Math.min(xb, x + every), ya = y * Math.min(1, ramp[0] ? (x - xa) / ramp[0] : 1, ramp[1] ? (xb - x) / ramp[1] : 1), yb = y * Math.min(1, ramp[0] ? (xe - xa) / ramp[0] : 1, ramp[1] ? (xb - xe) / ramp[1] : 1);
                const P = (px, pz, py) => [px, py, z + pz];
                props.add(P(x, -wide / 2, ya), P(xe, -wide / 2, yb), P(x, wide / 2, ya), P(xe, wide / 2, yb), NO, col);                                                // the road
                for (const sd of [-1, 1]) { props.add(P(x, sd * wide / 2, ya - 1.6), P(xe, sd * wide / 2, yb - 1.6), P(x, sd * wide / 2, ya + 1.1), P(xe, sd * wide / 2, yb + 1.1), NO, [col.map(v => v * 0.72), col.map(v => v * 0.72), col, col]); }   // its sides and parapets
                props.add(P(x, wide / 2, ya - 1.6), P(xe, wide / 2, yb - 1.6), P(x, -wide / 2, ya - 1.6), P(xe, -wide / 2, yb - 1.6), NO, col.map(v => v * 0.55));           // and its underside
                if (ya > 3) props.box(x, z, 0, 2.6, wide * 0.7, -3.2, ya - 1.6, noUv, dark, false, [0.75, 1, 0.85]);                                                   // a pier
            }
        };
        deck(x0 + 5, NORTH.x + 10, NORTH.z, 7.5, 13, [50, 70], 42, grey);
        // the girder bridge: a higher deck, with a row of steel trusses along each side over the river's main channel
        const zb = TB.maxZ + 250, ya = 13, tall = 11, bay = 15;
        deck(x0 - 60, x1 + 60, zb, ya, 15, [80, 80], 60, dark);
        for (const sd of [-1, 1]) for (let x = x0 + 120; x < x1 - 120; x += bay) {
            const z = zb + sd * 7.6, strut = (xa, y0, xb, y1, w) => { const dx = xb - xa, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, ox = -dy / l * w / 2, oy = dx / l * w / 2; props.add([xa - ox, y0 - oy, z], [xb - ox, y1 - oy, z], [xa + ox, y0 + oy, z], [xb + ox, y1 + oy, z], NO, steel); };
            strut(x, ya + tall, x + bay, ya + tall, 1.1); strut(x, ya, x, ya + tall, 0.8); if (Math.round((x - x0) / bay) % 2) strut(x, ya, x + bay, ya + tall, 0.7); else strut(x, ya + tall, x + bay, ya, 0.7);
        }
    }
    // =================================================================
    //  THE BIG BUILDING IN THE MIDDLE OF THE LAP: pale halls under angular glass roofs
    // =================================================================
    const glassTex = SC.canvasTex(64, 64, (x, w, h) => {
        // one bay of one floor of a glass wall: a wide pane, a pale frame and a band at the floor. It repeats across and up
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#5b7388'; x.fillRect(3, 6, 58, 44); x.fillStyle = '#7f98ac'; x.fillRect(3, 6, 58, 14); x.fillStyle = '#48607a'; x.fillRect(3, 36, 58, 14);
        x.fillStyle = '#e8ecee'; x.fillRect(30, 6, 3, 44); x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, 58, 64, 6);
    });
    const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25, side: THREE.DoubleSide, map: glassTex });
    const glassQ = new Quads(true);   // (the big building and the city's towers are all one thing to draw)
    const bays = (face, fw, fh) => face === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, Math.max(1, Math.round(fw / 3.6)), Math.max(1, Math.round(fh / 3.4))], plain = [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02];
    {
        const q = glassQ, c = Math.cos(alongHd), s = Math.sin(alongHd), P = (lx, lz, y) => [HALL.x + lx * c + lz * s, y, HALL.z - lx * s + lz * c], G = (lx, lz) => { const p = P(lx, lz, 0); return [p[0], p[2]]; };
        const tri = (a, b, e, col) => q.add(a, b, e, e, plain, col), blue = [0.5, 0.72, 0.86], blue2 = [0.38, 0.6, 0.78], blue3 = [0.64, 0.82, 0.9], gold = [0.9, 0.74, 0.36], gold2 = [0.74, 0.58, 0.26], pale = [0.93, 0.92, 0.88], white = [0.97, 0.97, 0.95];
        // the middle hall: three floors of glass, and over it a roof of four glass slopes that meet at a point off to one side
        { const [x, z] = G(0, 0), w = 66, dp = 44, y = 17, ap = P(12, -6, 46), k = [P(-w / 2, -dp / 2, y), P(w / 2, -dp / 2, y), P(w / 2, dp / 2, y), P(-w / 2, dp / 2, y)];
            q.box(x, z, alongHd, w, dp, -1, y, bays, pale, false, [0.84, 1, 0.8]); q.box(x, z, alongHd, w + 3, dp + 3, y, y + 1.2, () => [0.02, 0.02, 0.02, 0.02], white);
            [blue, blue3, blue2, blue].forEach((col, f) => tri(k[f], k[(f + 1) % 4], ap, col)); }
        // one wing: a lower hall under a single glass slope that rises to a sharp edge
        { const [x, z] = G(-58, 4), w = 44, dp = 40, y = 11, top = 29, a = P(-80, -16, y), b = P(-36, -16, y), e = P(-36, 24, top), d = P(-80, 24, top - 9);
            q.box(x, z, alongHd, w, dp, -1, y, bays, white, true, [0.84, 1, 0.8]);
            q.add(a, b, d, e, plain, [blue2, blue2, blue3, blue3]); tri(b, P(-36, 24, y), e, blue); tri(P(-80, 24, y), a, d, blue); q.add(P(-36, 24, y), P(-80, 24, y), e, d, [0, 0, 12, 0, 0, 5, 12, 5], pale); }
        // the other wing: a golden glass block with its top cut off at a slant
        { const [x, z] = G(57, -3), w = 34, dp = 34, y = 20, hi = 33, a = P(40, -20, y), b = P(74, -20, hi), e = P(74, 14, hi - 5), d = P(40, 14, y + 3);
            q.box(x, z, alongHd, w, dp, -1, y, bays, gold, false, [0.8, 1, 0.82]);
            q.add(a, b, d, e, plain, [gold2, gold, gold2, gold]); tri(a, P(74, -20, y), b, gold); tri(P(74, 14, y), d, e, gold2); q.add(P(74, -20, y), P(74, 14, y), b, e, [0, 0, 9, 0, 0, 4, 9, 4], gold); tri(a, d, P(40, 14, y), gold2); }
        // a row of tall white fins along the side that faces the back straight
        for (let k = 0; k < 7; k++) { const lx = -27 + k * 9; q.add(P(lx, -22, -1), P(lx, -29, -1), P(lx, -22, 24 + (k % 3) * 3), P(lx, -24, 15), plain, white); }
    }
    // =================================================================
    //  THE DOME: a giant ball of open framework on the wooded island, with a plain platform inside it
    // =================================================================
    {
        const r = DOME.r, cy = r * 0.52, src = new THREE.IcosahedronGeometry(r, 3), sp = src.attributes.position.array, pos = [], uv = [];
        for (let k = 0; k < sp.length; k += 9) { if ((sp[k + 1] + sp[k + 4] + sp[k + 7]) / 3 < -cy + 0.5) continue; for (let v = 0; v < 9; v++) pos.push(sp[k + v] + (v % 3 === 0 ? DOME_AT.x : v % 3 === 1 ? cy : DOME_AT.z)); uv.push(0, 0, 1, 0, 0.5, 1); }
        src.dispose();
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
        // each three-sided panel is nearly clear, with a pale steel bar along each edge
        const tex = SC.canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(150,186,208,0.2)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(96,116,132,0.97)'; x.lineWidth = 17; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, h); x.lineTo(w, h); x.lineTo(w / 2, 0); x.closePath(); x.stroke(); }, false);
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
        m.userData.far = 1700; m.userData.noProbe = true; m.renderOrder = 2; m.raycast = () => {}; group.add(m);
        props.box(DOME_AT.x, DOME_AT.z, 0.5, 30, 24, -1, 9, noUv, [0.8, 0.8, 0.78], true, [0.8, 1, 0.85]); props.box(DOME_AT.x + 3, DOME_AT.z - 2, 0.5, 16, 14, 9, 17, noUv, [0.72, 0.74, 0.76], true, [0.85, 1, 0.85]);
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => (side > 0 && inZone(d, LANE[0] - 10, LANE[1] + 20)) || onStand(STANDS, L, d, side, 0) });
    // --- The Wall, on the way out of the Final Chicane: a welcome painted along it, in two languages ---
    {
        const q = new Quads(), d0 = 4091, len = 27, n = 9;
        for (let k = 0; k < n; k++) {
            const da = d0 + len * (k + 1) / n, db = d0 + len * k / n, sa = at(da), sb = at(db), u0 = (n - 1 - k) / n, u1 = (n - k) / n, pt = (d, lat, y) => { const p = T.pathAt(d, -lat, 0); return [p.x, p.y + y, p.z]; };
            q.add(pt(da, sa.wr - 0.345, 0.1), pt(db, sb.wr - 0.345, 0.1), pt(da, sa.wr - 0.188, 0.93), pt(db, sb.wr - 0.188, 0.93), [u0, 0, u1, 0, u0, 1, u1, 1]);
        }
        const m = q.mesh(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, map: SC.canvasTex(2048, 64, (x, w, h) => {
            x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h); x.fillStyle = '#16449a'; x.fillRect(0, 0, w, 5); x.fillRect(0, h - 5, w, 5);
            x.font = "900 50px Orbitron, 'Arial Black', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BIENVENUE', w * 0.25, h / 2 + 2); x.fillText('WELCOME', w * 0.75, h / 2 + 2);
            x.fillStyle = '#D80621'; x.fillRect(w / 2 - 12, h / 2 - 12, 24, 24); x.fillRect(40, h / 2 - 12, 24, 24); x.fillRect(w - 64, h / 2 - 12, 24, 24);
        }, false) }));
        m.userData.far = 420; m.userData.noProbe = true; m.raycast = () => {}; group.add(m);
    }

    // =================================================================
    //  THE CITY: glass towers along the far bank to the west, tallest in the middle of town; low blocks to the east
    // =================================================================
    const built = new Set(), bk = (x, z) => Math.round(x / 14) + ':' + Math.round(z / 14);
    {
        const tower = (x, z, hd, w, dp, h) => {
            const col = pick(GLASS), q = glassQ;
            q.box(x, z, hd, w, dp, -1, h, bays, col, true, [0.84, 1, 0.78]);
            q.box(x, z, hd, w * 0.5, dp * 0.5, h, h + 3, () => [0.02, 0.02, 0.02, 0.02], col.map(v => v * 0.7));
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) built.add(bk(x + a * 12, z + b * 12));
        };
        // the city: rows of towers back from the waterfront, rising to a cluster of tall ones
        for (let x = x0 - 420; x < x0 + 12; x += 62) for (let z = z0 - 80; z < z1 + 80; z += 62) {
            if (Math.random() > 0.6) continue;
            const tx = x + R(-14, 14), tz = z + R(-14, 14), town = Math.exp(-(((tz + 260) / 420) ** 2)), back = (x0 - tx) / 420;
            if (tx > x0 + 4 && shore(tx, tz) < 26) continue;
            tower(tx, tz, Math.round(R(0, 2)) * 0.3, R(18, 28), R(16, 24), R(22, 46) + back * R(8, 30) + town * R(28, 96) * (0.5 + back));
        }
        // the far bank to the east: low, pale blocks here and there among the trees
        for (let x = x1 - 420; x < x1 + 260; x += 70) for (let z = z0 - 40; z < z1 + 40; z += 70) {
            const tx = x + R(-18, 18), tz = z + R(-18, 18); if (Math.random() > 0.3) continue;
            if (tx < x1 - 6 ? shore(tx, tz) < 40 || kindAt(tx, tz) !== 3 : tc(tx, tz)[1] < EAST + 50) continue;
            tower(tx, tz, alongHd + Math.round(R(0, 1)) * 1.57, R(16, 26), R(14, 20), R(9, 22));
        }
        { const m = glassQ.mesh(glassMat); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    }

    // =================================================================
    //  THE TREES: maples and birches behind the walls and across the park, thick woods on the other island
    // =================================================================
    {
        const maples = [], birches = [], want = Math.round(6200 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < lane.length; i += 4) if ((lane[i] - x) ** 2 + (lane[i + 1] - z) ** 2 < 13 * 13) return true; return false; };
        const open = (d, side) => (side > 0 ? OPEN : OPEN_R).some(([a, b]) => inZone(d, a, b));
        const free = (x, z, gap) => {
            if (shore(x, z) < 11 || built.has(bk(x, z)) || onHall(x, z, 8) || Math.abs(z - NORTH.z) < 11 && x < NORTH.x + 16 || (x - DOME_AT.x) ** 2 + (z - DOME_AT.z) ** 2 < (DOME.r + 6) ** 2) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side > 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 6) return false;
            return !nearLane(x, z);
        };
        // (a birch is paler and slimmer than a maple; about two trees in five are birches)
        const plant = (x, z, size, shadow, shade) => { const y = land(x, z) - 0.1; if (Math.random() < 0.4) birches.push({ x, z, y, size: size * 0.95, shadow, shade: shade * 1.08, tint: [1.02, 1.1, 0.84] }); else maples.push({ x, z, y, size: size * 1.12, shadow, shade, tint: [0.9, 1.1, 0.78] }); };
        // a loose row behind the walls nearly all the way round (only a tree here and there where the bank is kept open)...
        for (let d = 0; d < L && maples.length + birches.length < want * 0.4; d += 6 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), gapOpen = open(s.d, side); if (gapOpen && (k || Math.random() > 0.3)) continue;
            const p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(24, 48) : R(9, 22))), 0), w = woods(p.x, p.z);
            if (w < 0.3 && Math.random() < 0.45 || !free(p.x, p.z, 8)) continue;
            plant(p.x, p.z, R(0.85, 1.3), k === 0, 0.96);
        }
        // ...a row along the narrow bank beyond the basin...
        for (let t = BASIN.t0 - 40; t < BASIN.t1 + 40; t += R(9, 15) * 0.75 / dens) { const [x, z] = xz(t, (BASIN.c1 + DYKE) / 2 + R(-5, 5)); if (free(x, z, 8)) plant(x, z, R(0.9, 1.3), false, 0.95); }
        // ...clumps across the park with open grass between them, thick woods on the other island, and trees along the far banks
        for (let tries = 0; maples.length + birches.length < want && tries < want * 60; tries++) {
            const x = R(x0 + 20, x1 - 20), z = R(z0 + 20, z1 - 20); if (shore(x, z) < 11) continue;
            const kind = kindAt(x, z), w = woods(x, z);
            if (kind === 0 && w < 0.5 && Math.random() > 0.07 || kind === 4 || kind === 2 && Math.random() > 0.2 || kind === 3 && Math.random() > 0.3) continue;
            const b = beside(x, z);
            if (b && (b.dist < 34 || open(b.s.d, b.side) && b.clear < 70) || !free(x, z, 11)) continue;
            plant(x, z, R(0.9, 1.45), false, kind === 1 ? 0.88 : 0.9 + 0.1 * (1 - w));
        }
        SC.plantTrees(ctx, maples.concat(birches), [['round', 3], ['slim', 2]]);   // (planted together: one set of shadows)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = maples.length + birches.length;
    }
    return { update() {} };
}
