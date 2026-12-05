// Formula for Victory: what stands around Australia's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): flat parkland round a big lake, with sailing boats out on the water, rows of
// palms along the park's roads, gum trees over the grass, mown sports fields, and a wall of glass towers along the far
// side of the park, with the middle of the city on the skyline behind them.
// The ground is one mesh (see spa-scenery.js, which works the same way); the lake is a hollow in it, with one sheet of
// water lying in the hollow. Nothing was downloaded for this circuit, and nothing is named: every building and boat is
// a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]
const STANDS = [
    [5180, 1, 70, 10, 3.5], [5255, 1, 70, 10, 3.5], [30, 1, 70, 10, 3.5], [105, 1, 70, 10, 3.5], [180, 1, 70, 10, 3.5],   // the start straight, opposite the pits
    [392, 1, 60, 8, 4], [1090, 1, 50, 8, 4], [1876, 1, 50, 7, 4],                 // Turn 1, Turn 3, Marina
    [2700, 1, 60, 7, 4], [3468, 1, 50, 7, 4],                                     // Lakeside Drive, Turn 10
    [4162, 1, 60, 8, 4], [4662, -1, 50, 7, 4], [4850, 1, 50, 7, 4]                // Turn 11, Turn 13, Turn 14
];
const BRAKING = [345, 1080, 1885, 3305, 4150, 4650];                              // the big stops: Turns 1, 3, 6 (Marina), 9, 11 and 13
const PITS = { from: 4990, to: 300, front: 27, deep: 60, sections: 5 };           // the pit building: four blocks of five garages, on the right of the start straight
// How far the lake's shore lies from the road, round the lap: [from, to, metres]. It comes right up to Lakeside Drive;
// everywhere else there is parkland between (the paddock, sports fields, a golf course).
const SHORE = [[2150, 3330, 36], [3330, 3520, 62], [3520, 4200, 130], [4200, 4950, 150], [4950, 350, 108], [350, 1900, 190], [1900, 2150, 110]];
// mown sports fields in the park: [x, z, half-length, half-width, turned by]
const FIELDS = [[-520, -30, 62, 46, 0.75], [-640, -470, 58, 44, 0.1], [-420, -700, 60, 44, -0.55], [560, 640, 90, 34, -0.5], [420, 520, 84, 30, -0.75]];
const CELL = 12, MARGIN = 360, VERGE = 2, DROP = 0.14, WATER = -0.75, FAR_Y = 0.4;
const GLASS = [[0.62, 0.74, 0.86], [0.7, 0.8, 0.84], [0.86, 0.88, 0.9], [0.56, 0.66, 0.78], [0.8, 0.76, 0.7], [0.66, 0.78, 0.8]];

export function australiaScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    PITS.groups = [L - 154, L - 104, L - 54, -4];

    // =================================================================
    //  THE LIE OF THE LAND, AND THE LAKE
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    // the nearest bit of road to any spot, out to 280 m away
    const CELLS = new Map(), CS = 280, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const nearest = (x, z) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); let bd = Infinity, bi = -1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) { const p = samples[i].p, d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; bi = i; } } } return { i: bi, dist: Math.sqrt(bd) }; };
    // inside the lap (the circuit runs right round the lake)?
    const ring = []; for (let i = 0; i < N; i += 4) ring.push([samples[i].p.x, samples[i].p.z]);
    const inside = (x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    // how far the shore is from each bit of road (the list above, with the steps between its parts smoothed out)
    const shoreGap = (() => { const raw = samples.map(s => (SHORE.find(([a, b]) => inZone(s.d, a, b)) || [0, 0, 150])[2]), W = 70; return raw.map((v, i) => { let sum = 0; for (let j = -W; j <= W; j++) sum += raw[(i + j + N) % N]; return sum / (2 * W + 1); }); })();
    // How far out into the lake a spot is (metres from the shore; less than nothing on dry land): worked out once for
    // every corner of the ground's mesh, and read from that table afterwards.
    const lakeGrid = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * CELL, z = z0 + j * CELL, nr = nearest(x, z); lakeGrid[j * (nx + 1) + i] = !inside(x, z) ? -Math.min(nr.dist, 300) : nr.i < 0 ? 140 : nr.dist - shoreGap[nr.i]; }
    const lake = (x, z) => { const fx = Math.max(0, Math.min(nx - 1e-3, (x - x0) / CELL)), fz = Math.max(0, Math.min(nz - 1e-3, (z - z0) / CELL)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => lakeGrid[b * (nx + 1) + a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
    // how far beyond its wall the ground beside the road is kept dead level with it
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const flatBeyond = (s, side) => { if (side < 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 10, PITS.deep - s.wr + 12); const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 12 : VERGE + 6; };
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    // The height of the ground: level with the road beside it (a touch below), rolling very gently across the park,
    // and dropping over a low bank into the lake.
    function land(x, z, info) {
        const b = beside(x, z), side = b ? b.side : 1, over = b ? b.clear - flatBeyond(b.s, side) : 200, sd = lake(x, z);
        let y = -DROP + (0.55 + 0.55 * Math.sin(x * 0.013 + 0.6) * Math.cos(z * 0.011 + 1.9)) * smooth(0, 60, over);
        y = FAR_Y + (y - FAR_Y) * smooth(0, 200, fromEdge(x, z));
        if (sd > -10) y = sd < -2 ? y + (-0.4 - y) * smooth(-10, -2, sd) : -0.4 - 2.4 * Math.min(1, (sd + 2) / 14);   // (a steady slope, so the water's edge comes out as a smooth line)
        if (info) { info.road = over; info.lake = sd; }
        return y;
    }
    const inField = (x, z) => { for (const [fx, fz, a, b, turn] of FIELDS) { const c = Math.cos(turn), s = Math.sin(turn), u = (x - fx) * c - (z - fz) * s, v = (x - fx) * s + (z - fz) * c; if ((u / a) ** 2 + (v / b) ** 2 < 1) return true; } return false; };

    // --- the land itself: one mesh, grass coloured, darker under the trees, paler where it is mown ---
    const woods = (x, z) => smooth(0.3, 0.62, 0.5 + 0.5 * Math.sin(x * 0.0085 + 0.7) * Math.sin(z * 0.0105 + 2.1) + 0.25 * Math.sin((x + z) * 0.019));   // (0 open grass, 1 under trees)
    const city = (x, z) => inside(x, z) ? 0 : smooth(170, 260, nearest(x, z).dist);                                            // (how far a spot is into the streets beyond the park)
    {
        const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6), info = {};
        const c = new THREE.Color(), grass = new THREE.Color(0.84, 0.96, 0.66), wood = new THREE.Color(0.5, 0.66, 0.42), mown = new THREE.Color(0.98, 1.06, 0.7), bank = new THREE.Color(0.7, 0.7, 0.5), street = new THREE.Color(0.76, 0.8, 0.72), edge = new THREE.Color(0.78, 0.84, 0.7);
        let n = 0;
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i;
            c.copy(grass).lerp(wood, woods(x, z) * smooth(10, 50, info.road) * 0.7); if (inField(x, z)) c.copy(mown);
            c.lerp(bank, smooth(-9, 0, info.lake) * 0.8).lerp(street, city(x, z) * 0.7).offsetHSL(0, 0, (Math.random() - 0.5) * 0.025).lerp(edge, smooth(140, 0, fromEdge(x, z)));
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            if (i < nx && j < nz) { idx[n++] = k; idx[n++] = k + nx + 1; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + nx + 1; idx[n++] = k + nx + 2; }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
        const mat = SC.photoMat('leafy_grass', 1, 1, 0x9ad070); mat.vertexColors = true;
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; group.add(m);
        // beyond the edge of that mesh the city carries on, level, out into the haze (the same grass picture, in the colour the mesh has at its edge)
        const q = new Quads(true), far = 3600, y = FAR_Y, ec = [edge.r, edge.g, edge.b], flat = (ax, az, bx, bz) => q.add([ax, y, az], [bx, y, az], [ax, y, bz], [bx, y, bz], [ax / 9, az / 9, bx / 9, az / 9, ax / 9, bz / 9, bx / 9, bz / 9], ec);
        flat(x0 - far, z0 - far, x1 + far, z0); flat(x0 - far, z1, x1 + far, z1 + far); flat(x0 - far, z0, x0, z1); flat(x1, z0, x1 + far, z1);
        const fm = q.mesh(mat); fm.userData.always = true; group.add(fm);
    }
    // --- the lake: one sheet of still water lying in its hollow ---
    {
        const q = new Quads(), b = TB; q.add([b.minX, WATER, b.minZ], [b.maxX, WATER, b.minZ], [b.minX, WATER, b.maxZ], [b.maxX, WATER, b.maxZ]);
        const water = q.mesh(new THREE.MeshStandardMaterial({ color: 0x5b8fa2, roughness: 0.1, metalness: 0.45 })); water.receiveShadow = true; water.userData.always = true; group.add(water);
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
        for (let i0 = 0; i0 < N; i0 += 500) {   // (in long pieces: fewer separate things for a tablet to draw)
            const g = new Geo(), i1 = Math.min(N, i0 + 500);
            for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }   // (left out of the cars' reflections: the land just beneath it is the same green)
        }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
    {
        // the pit lane from the map, as far as it runs beside the start straight
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side < 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 30, PITS.to + 20); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 9, laneMat, () => 0, 0.012); lm.userData.always = true; group.add(lm); }
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0x0B5D4E);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks are then drawn as one building)
        const pod = podiumStand('AUSTRALIA', ['#012169', '#f4f4f0', '#E4002B']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0x0B5D4E, 1100, 500);

    const props = new Quads(true), noUv = () => [0, 0, 0, 0];
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 180; d < L + 10; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 11 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    // --- the sailing boats out on the lake: a hull, a mast and two sails each ---
    const boats = [];
    {
        const hulls = [[0.95, 0.95, 0.93], [0.12, 0.2, 0.42], [0.82, 0.14, 0.12], [0.96, 0.96, 0.9], [0.1, 0.45, 0.5]], sails = [[1, 1, 0.97], [1, 1, 0.97], [0.98, 0.95, 0.86], [0.95, 0.3, 0.22], [0.2, 0.5, 0.9], [1, 0.82, 0.2]];
        const want = Math.round(30 * Math.min(1, dens / 0.75)), wind = 0.6;
        for (let tries = 0; boats.length < want && tries < 4000; tries++) {
            const x = R(TB.minX, TB.maxX), z = R(TB.minZ, TB.maxZ); if (lake(x, z) < 26 || boats.some(b => (b.x - x) ** 2 + (b.z - z) ** 2 < 38 * 38)) continue;
            const hd = wind + (Math.random() < 0.5 ? 0 : Math.PI) + R(-0.5, 0.5), len = R(7, 11.5), c = Math.cos(hd), s = Math.sin(hd), P = (a, b, y) => [x + a * c + b * s, y, z - a * s + b * c], sail = pick(sails), dark = sail.map(v => v * 0.86), mh = len * 1.35;
            boats.push({ x, z });
            props.box(x, z, hd, len, len * 0.3, WATER - 0.3, WATER + 0.55, noUv, pick(hulls), true, [0.75, 1, 0.9]);
            props.box(x + c * len * 0.08, z - s * len * 0.08, hd, len * 0.3, len * 0.2, WATER + 0.55, WATER + 0.95, noUv, [0.9, 0.9, 0.88]);                 // the cabin
            props.box(x + c * len * 0.12, z - s * len * 0.12, hd, 0.14, 0.14, WATER + 0.5, WATER + mh, noUv, [0.82, 0.82, 0.8], false);                      // the mast
            const swing = R(0.12, 0.3) * (Math.random() < 0.5 ? 1 : -1) * len;                                                                              // (the boom swings out to one side)
            props.add(P(len * 0.1, 0, WATER + 1.3), P(-len * 0.44, swing, WATER + 1.35), P(len * 0.1, 0, WATER + mh), P(len * 0.1, 0, WATER + mh), [0, 0, 0, 0, 0, 0, 0, 0], [dark, sail, sail, sail]);           // the mainsail
            props.add(P(len * 0.5, 0, WATER + 0.75), P(len * 0.14, swing * 0.35, WATER + 0.95), P(len * 0.14, 0, WATER + mh * 0.86), P(len * 0.14, 0, WATER + mh * 0.86), [0, 0, 0, 0, 0, 0, 0, 0], [dark, sail, sail, sail]);   // the jib
        }
        // two boat sheds and a jetty on the shore by Marina
        const sh = spot(1990, -1, 0), toLake = (() => { for (let o = 20; o < 300; o += 3) { const p = spot(1990, -1, o); if (lake(p.x, p.z) > 0) return o; } return 0; })();
        if (toLake) {
            for (const k of [-1, 1]) { const p = spot(1990 + k * 13, -1, toLake - 9); props.box(p.x, p.z, p.heading, 14, 9, -0.6, 4.2, noUv, k < 0 ? [0.86, 0.84, 0.78] : [0.7, 0.8, 0.86], false, [0.8, 1, 0.85]); props.box(p.x, p.z, p.heading, 15, 10, 4.2, 4.6, noUv, [0.3, 0.36, 0.42]); }
            const p = spot(1990, -1, toLake + 9); props.box(p.x, p.z, sh.heading + Math.PI / 2, 22, 2.4, WATER - 0.6, WATER + 0.5, noUv, [0.6, 0.47, 0.34]);
        }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(d, PITS.from - 10, PITS.to + 40) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE CITY: a wall of glass towers along the far side of the park (and a few beyond its other edges)
    // =================================================================
    const built = new Set(), bk = (x, z) => Math.round(x / 14) + ':' + Math.round(z / 14);
    {
        const chunks = new Map(), chunk = (x, z) => { const k = Math.floor(x / 600) + ':' + Math.floor(z / 600); if (!chunks.has(k)) chunks.set(k, new Quads(true)); return chunks.get(k); };
        const tower = (x, z, hd, w, dp, h) => {
            const col = pick(GLASS), q = chunk(x, z);
            q.box(x, z, hd, w, dp, -1, h, (face, fw, fh) => face === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, Math.max(1, Math.round(fw / 3.6)), Math.max(1, Math.round(fh / 3.4))], col, true, [0.84, 1, 0.78]);
            q.box(x, z, hd, w * 0.5, dp * 0.5, h, h + 3, () => [0.02, 0.02, 0.02, 0.02], col.map(v => v * 0.7));
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) built.add(bk(x + a * 12, z + b * 12));
        };
        // along the far side of Lakeside Drive: two rows, the back row taller
        for (let d = 2060; d < 3560; d += R(38, 54)) for (let row = 0; row < 2; row++) {
            if (Math.random() < 0.18) continue;
            const s = at(d), p = spot(d + R(-8, 8), 1, s.wl + 150 + row * 62 + R(-10, 14)); if (beside(p.x, p.z) && beside(p.x, p.z).clear < 110) continue;
            tower(p.x, p.z, p.heading, R(18, 28), R(16, 24), R(34, 62) + row * R(14, 40) + (Math.random() < 0.14 ? R(26, 46) : 0));
        }
        // and scattered beyond the park's other edges, lower
        for (let x = x0 + 50; x < x1 - 50; x += 64) for (let z = z0 + 50; z < z1 - 50; z += 64) {
            const tx = x + R(-16, 16), tz = z + R(-16, 16); if (inside(tx, tz) || Math.random() > 0.3 || built.has(bk(tx, tz))) continue;
            const nr = nearest(tx, tz); if (nr.dist < 215) continue;
            tower(tx, tz, Math.round(R(0, 3)) * 0.4, R(16, 26), R(14, 22), R(14, 40) + (Math.random() < 0.1 ? R(20, 40) : 0));
        }
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.25, side: THREE.DoubleSide, map: SC.canvasTex(64, 64, (x, w, h) => {
            // one bay of one floor of a glass tower: a wide pane, a pale frame and a band at the floor. It repeats across and up
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#5b7388'; x.fillRect(3, 6, 58, 44); x.fillStyle = '#7f98ac'; x.fillRect(3, 6, 58, 14); x.fillStyle = '#48607a'; x.fillRect(3, 36, 58, 14);
            x.fillStyle = '#e8ecee'; x.fillRect(30, 6, 3, 44); x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, 58, 64, 6);
        }) });
        for (const q of chunks.values()) if (!q.empty) { const m = q.mesh(mat); m.receiveShadow = true; m.userData.far = 1700; m.userData.noProbe = true; group.add(m); }
    }

    // =================================================================
    //  THE TREES: rows of palms along the park's roads, gum trees over the grass
    // =================================================================
    {
        const trees = [], palms = [], bushes = [], want = Math.round(5200 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            if (lake(x, z) > -5 || inField(x, z) || built.has(bk(x, z))) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            return !nearLane(x, z);
        };
        // palms: a row along each side of Aughtie Drive, along the far side of Lakeside Drive, and behind the pits
        const row = (from, to, side, every, out) => { for (let d = from; d < to; d += every) { const s = at(d); if (Math.abs(s.ks) > 0.006) continue; const p = T.pathAt(d, side * (wallOf(s, side) + out), 0); if (free(p.x, p.z, 5)) palms.push({ x: p.x, z: p.z, y: land(p.x, p.z) - 0.1, size: R(1.0, 1.3) }); } };
        row(560, 1060, 1, 21, 7); row(560, 1060, -1, 21, 7); row(2330, 3300, 1, 23, 8); row(1300, 1850, 1, 24, 7); row(3520, 4100, -1, 24, 7); row(L - 200, L + 290, -1, 18, PITS.deep + 12);
        // gum trees and others: a loose row behind the walls nearly all the way round...
        for (let d = 0; d < L && trees.length < want * 0.45; d += 6 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(28, 56) : R(13, 28))), 0), w = woods(p.x, p.z);
            if (w < 0.3 && Math.random() < 0.6 || !free(p.x, p.z, 11)) continue;
            trees.push({ x: p.x, z: p.z, y: land(p.x, p.z) - 0.1, size: R(0.85, 1.35), shadow: k === 0, shade: 0.96 });
        }
        // ...and clumps across the park, with open grass between them; a few along the streets beyond
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.07) continue;
            if (Math.random() < city(x, z) * 0.75) continue;
            const b = beside(x, z);
            if (b && b.dist < 36 || !free(x, z, 11)) continue;
            trees.push({ x, z, y: land(x, z) - 0.1, size: R(0.9, 1.45), shadow: false, shade: 0.9 + 0.1 * (1 - w) });
        }
        // a row of low bushes here and there behind the walls
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.18 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(6, 10)), 0); if (free(p.x, p.z, 5)) bushes.push({ x: p.x, z: p.z, y: land(p.x, p.z) - 0.05, size: R(0.8, 1.2), shadow: false }); } }
        SC.plantTrees(ctx, trees, [['gum', 0.56], ['round', 0.26], ['slim', 0.18]]);
        SC.plantTrees(ctx, palms, [['palm', 1]]);
        const before = group.children.length;
        SC.plantTrees(ctx, bushes, SC.TREE_MIX.hedge, false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (the bushes and the trees' shadows are left out of the cars' reflections)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + palms.length + bushes.length;
    }
    return { update() {} };
}
