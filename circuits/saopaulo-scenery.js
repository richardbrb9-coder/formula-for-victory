// Formula for Victory: what stands around São Paulo's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a natural bowl that the road drops into and climbs out of, lakes in the infield,
// lush trees and palms, and the giant city pressing in on every side: tower blocks, and hillsides covered in small
// houses painted every colour, stacked one above another.
// The ground is one mesh that follows the road's heights (see spa-scenery.js, which works the same way); close to the
// road it is always a little below it, and a strip of grass verge along both sides of the road covers the join.
// Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]. Only where the road
// is close to level: a grandstand is built level, and on a steep hill one end would hang in the air.
const STANDS = [
    [4120, -1, 70, 10, 3.5], [4195, -1, 70, 10, 3.5], [4270, -1, 70, 10, 3.5], [47, -1, 70, 10, 3.5], [122, -1, 70, 10, 3.5],   // the long stand opposite the pits
    [900, -1, 60, 8, 4], [975, -1, 60, 8, 4],                                     // beside the Reta Oposta
    [1730, -1, 50, 7, 4],                                                         // by the lake, after the Descida do Lago
    [3222, -1, 50, 7, 4]                                                          // round the outside of Junção
];
const BRAKING = [235, 1335, 1955, 2255, 2675, 3190];                              // the big stops: the S, Descida do Lago, Ferradura, Laranjinha, Bico de Pato, Junção
const PITS = { from: 4040, to: 215, front: 27, deep: 60, sections: 5 };           // the pit building: four blocks of five garages, on the left of the start straight
// the lakes in the infield: [x, z, half-width east to west, half-width north to south], on the map (metres)
const LAKES = [[200, -105, 62, 50], [60, 130, 85, 58], [-60, 300, 42, 30]];
// the hillsides covered in little houses, just outside the circuit: [x, z, how far across], on the map (metres). East of
// the Reta Oposta, south of the S, and north of Junção
const SLOPES = [[480, -10, 270], [-10, 730, 250], [170, -700, 240]];
const CELL = 12, MARGIN = 360, VERGE = 2, FAR_Y = 44, DROP = 0.14;
// the little houses' paint
const PAINT = [[0.16, 0.42, 0.78], [0.95, 0.72, 0.12], [0.9, 0.34, 0.5], [0.2, 0.62, 0.36], [0.9, 0.88, 0.82], [0.95, 0.46, 0.1], [0.08, 0.66, 0.62], [0.5, 0.32, 0.72], [0.84, 0.2, 0.16]];
const BRICK = [[0.7, 0.36, 0.24], [0.76, 0.42, 0.28], [0.62, 0.33, 0.24], [0.74, 0.5, 0.36]];
const TOWER = [[0.95, 0.94, 0.9], [0.9, 0.86, 0.76], [0.82, 0.86, 0.9], [0.88, 0.8, 0.72], [0.76, 0.8, 0.82], [0.96, 0.9, 0.8]];

export function saopauloScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    PITS.groups = [L - 154, L - 104, L - 54, -4];

    // =================================================================
    //  THE LIE OF THE LAND
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);            // (for the height of the land between the roads: every fifth sample)
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // The city stands outside the whole circuit: 'beyond' says how far a spot is outside the smallest outline with no
    // dents that can be drawn round the lap (so the pockets of land between two parts of the track are never built on).
    const hull = (() => {
        const pts = ix.map(i => [samples[i].p.x, samples[i].p.z]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
        for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
        for (const p of pts.slice().reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
        const h = lo.slice(0, -1).concat(up.slice(0, -1));
        return h.map((a, i) => { const b = h[(i + 1) % h.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0], a[1], (b[1] - a[1]) / len, -(b[0] - a[0]) / len]; });
    })();
    const beyond = (x, z) => { let m = -Infinity; for (const [ax, az, nx, nz] of hull) m = Math.max(m, (x - ax) * nx + (z - az) * nz); return m; };
    const lakeAt = (x, z) => { let best = null, e = Infinity; for (const k of LAKES) { const v = Math.hypot((x - k[0]) / k[2], (z - k[1]) / k[3]); if (v < e) { e = v; best = k; } } return { e, lake: best }; };
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const flatBeyond = (s, side) => {
        if (side > 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wl + 17);
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 16 : VERGE + 17;
    };
    // which parts of the city are hillsides of little houses (the rest is tower blocks): 0 none, rising to 1 at the top of a hillside
    const favela = (x, z) => { let f = 0; for (const [hx, hz, r] of SLOPES) f = Math.max(f, 1 - Math.hypot(x - hx, z - hz) / r); return f; };
    const hills = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0061 + 0.9) * Math.cos(z * 0.0053 + 2.2) + 0.2 * Math.sin(x * 0.012 - z * 0.01 + 1.7);
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next, dipping
    // towards each lake; outside the circuit it climbs into the hills the city is built on; beside a road it is level
    // with that road (a touch below it); and where one road runs lower than another close by, the lower one wins.
    // (dry: without the lakes' hollows, to find out how high each lake's water can stand.)
    function land(x, z, info, dry) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), out = beyond(x, z), lk = lakeAt(x, z);
        let y = sy / sw + (8 + 34 * hills(x, z)) * smooth(30, 300, out) + 26 * smooth(0.05, 0.7, favela(x, z)) * smooth(20, 120, out) + 6 * hills(x, z) * smooth(60, 200, dist) * (1 - smooth(-20, 30, out));
        y -= 6 * smooth(2.4, 1.0, lk.e);                                      // the ground dips towards each lake
        y = FAR_Y + (y - FAR_Y) * smooth(0, 250, fromEdge(x, z));
        let near = null, nd = Infinity, low = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < low) low = r.p.y;
        });
        if (near && nd < 30) y = near.p.y - DROP + (y - near.p.y + DROP) * smooth(0, 30, nd);
        if (low - DROP < y) y = low - DROP;
        if (!dry && lk.e < 1.05 && nd > 8) y = Math.min(y, lk.lake.wy + 0.4 - 3 * Math.min(1, (1.05 - lk.e) / 0.35));   // the lake's hollow
        if (info) { info.dist = dist; info.road = nd; info.out = out; info.lake = lk.e; }
        return y;
    }
    // each lake's water stands just below the lowest point of its shore
    for (const k of LAKES) { let m = Infinity; for (let a = 0; a < 48; a++) m = Math.min(m, land(k[0] + Math.cos(a / 48 * 6.2832) * k[2], k[1] + Math.sin(a / 48 * 6.2832) * k[3], null, true)); k.wy = m - 0.4; }
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };

    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)
    // --- the land itself: one mesh, grass coloured, darker under the trees, bare earth among the houses ---
    const woods = (x, z) => smooth(0.3, 0.6, 0.5 + 0.5 * Math.sin(x * 0.011 + 0.7) * Math.sin(z * 0.013 + 2.1) + 0.25 * Math.sin((x + z) * 0.021));   // (0 open grass, 1 thick trees)
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6), info = {};
        const c = new THREE.Color(), grass = new THREE.Color(0.82, 0.96, 0.66), wood = new THREE.Color(0.42, 0.6, 0.36), earth = new THREE.Color(0.92, 0.74, 0.58), street = new THREE.Color(0.74, 0.76, 0.72), bank = new THREE.Color(0.6, 0.66, 0.42), edge = new THREE.Color(0.78, 0.8, 0.7);
        let n = 0;
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i;
            c.copy(grass).lerp(wood, woods(x, z) * smooth(16, 60, info.road) * 0.8).lerp(bank, smooth(1.25, 1.0, info.lake) * 0.7);
            c.lerp(favela(x, z) > 0.04 ? earth : street, smooth(40, 80, info.out) * 0.85).offsetHSL(0, 0, (Math.random() - 0.5) * 0.03).lerp(edge, smooth(140, 0, fromEdge(x, z)));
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
    // --- the lakes: still water, a little below the grass round them ---
    {
        const pos = [], idx = [];
        for (const k of LAKES) { const [cx, cz, rx, rz] = k, b = pos.length / 3; pos.push(cx, k.wy, cz); for (let a = 0; a < 40; a++) pos.push(cx + Math.cos(a / 40 * 6.2832) * rx * 1.04, k.wy, cz + Math.sin(a / 40 * 6.2832) * rz * 1.04); for (let a = 0; a < 40; a++) idx.push(b, b + 1 + (a + 1) % 40, b + 1 + a); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const water = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3f7f96, roughness: 0.25, metalness: 0.12 })); water.receiveShadow = true; water.userData.always = true; group.add(water);
    }

    // --- the grass verge along both sides of the road, and the bank down from it to the land beyond ---
    {
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0x86c462); vergeMat.side = THREE.DoubleSide;
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 3, c = a + 9;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }   // (the inside of a tight corner: no room for more)
            const pts = [[side * c, -7], [side * b, -1.3], [side * a, -0.07], [side * s.hw, -0.07]];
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
    const roadY = (x, z) => { const nr = T.near(x, z); return nr.i < 0 ? 0 : samples[nr.i].p.y; };
    {
        // the pit lane from the map, as far as it runs beside the start straight (it then follows the S round and comes
        // out on the back straight, where the game has no need of it)
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side > 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 30, PITS.to + 20); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[s.wl + 0.25 + (PITS.deep - s.wl) * ramp, -0.04], [s.wl + 0.25, -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 9, laneMat, roadY, 0.012); lm.userData.always = true; group.add(lm); }
        // the pit building, in blocks that step up the gentle slope with the road
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, 1, 0x0B6B3A);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, 1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks are then drawn as one building)
        const pod = podiumStand('SÃO PAULO', ['#009739', '#FEDD00', '#012169']);
        SC.placeBeside(ctx, pod, -9, PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0x0B6B3A, 1100, 500);

    const props = new Quads(true), noUv = () => [0, 0, 0, 0];
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its lower end)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        // (only where the paddock's ground is really there: behind the pits' far end the land drops away to the infield
        // road at Ferradura, and a truck there would hang in the air above its gravel)
        const level = (x, z, y) => [[0, 0], [5, 5], [-5, 5], [5, -5], [-5, -5]].every(([a, b]) => Math.abs(land(x + a, z + b) - y) < 0.8);
        for (let d = L - 180; d < L + 10; d += R(12, 17)) { const p = spot(d, 1, PITS.front + 14.3 + 11 + R(-1, 1)); if (level(p.x, p.z, p.y)) props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    // a little wooden jetty on the biggest lake
    { const k = LAKES[1], hd = 0.5; for (let i = 0; i < 4; i++) props.box(k[0] - k[2] * 0.82 + Math.cos(hd) * i * 4, k[1] + k[3] * 0.3 - Math.sin(hd) * i * 4, hd, 4.2, 1.8, k.wy - 0.8, k.wy + 0.45, noUv, [0.56, 0.42, 0.3]); }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(d, PITS.from - 10, PITS.to + 40) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE CITY: tower blocks, and hillsides of little painted houses. Each kind is one picture; the small parts are
    //  cut up by area, so far-off ones are not drawn.
    // =================================================================
    const built = new Set(), bk = (x, z) => Math.round(x / 14) + ':' + Math.round(z / 14);
    {
        const chunked = () => { const m = new Map(); return { at: (x, z) => { const k = Math.floor(x / 480) + ':' + Math.floor(z / 480); if (!m.has(k)) m.set(k, new Quads(true)); return m.get(k); }, all: m }; };
        const houses = chunked(), towers = chunked(), okSpot = (x, z, clear) => { if (fromEdge(x, z) < 30) return false; const b = beside(x, z); return !b || b.clear > clear; };
        // a flat roof (or anything else level): one face, w by dp, turned by 'heading'
        const lid = (q, x, z, hd, w, dp, y, uv, col) => { const c = Math.cos(hd), s = Math.sin(hd), P = (lx, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c], h = w / 2, e = dp / 2; q.add(P(-h, -e), P(h, -e), P(-h, e), P(h, e), uv, col); };
        // the little houses: one or two rooms of block and brick, some painted, each with a tin or tile roof, built
        // wherever there is room up the hillside, with a second (and sometimes a third) built on top of the first
        const plainUv = [0.01, 0.985, 0.01, 0.985, 0.01, 0.985, 0.01, 0.985], roofs = [[0.34, 0.36, 0.38], [0.46, 0.24, 0.16], [0.28, 0.3, 0.33], [0.48, 0.43, 0.37], [0.4, 0.2, 0.14], [0.52, 0.29, 0.18]];
        const house = (q, x, z, hd, w, dp, y0, y1, colour) => {
            q.box(x, z, hd, w, dp, y0, y1, f => { const t = Math.floor(Math.random() * 4); return [t / 4 + 0.006, 0.01, (t + 1) / 4 - 0.006, 0.99]; }, colour, false, [0.8, 1, 0.82]);
            lid(q, x, z, hd, w + 0.5, dp + 0.5, y1 + 0.06, plainUv, pick(roofs));
        };
        const STEP = 8.6, chance = 0.62 * Math.min(1.2, dens / 0.75);
        for (let x = x0 + 30; x < x1 - 30; x += STEP) for (let z = z0 + 30; z < z1 - 30; z += STEP) {
            const out = beyond(x, z); if (out < 38 || out > 330) continue;
            const f = favela(x, z); if (f < 0.03 || Math.random() > chance * smooth(0, 0.16, f)) continue;
            const hx = x + R(-1.6, 1.6), hz = z + R(-1.6, 1.6); if (!okSpot(hx, hz, 36)) continue;
            const y = land(hx, hz), hd = Math.round(R(-1, 1) * 2) * 0.22 + 0.4 * Math.sin(x * 0.01), w = R(5, 7.4), dp = R(4.6, 6.8), h1 = R(2.7, 3.3), q = houses.at(hx, hz), bare = Math.random() < 0.42;
            house(q, hx, hz, hd, w, dp, y - 2.2, y + h1, bare ? pick(BRICK) : pick(PAINT));
            if (Math.random() < 0.42) { const w2 = w * R(0.7, 1), d2 = dp * R(0.7, 1), h2 = R(2.5, 3); house(q, hx + R(-0.5, 0.5), hz + R(-0.5, 0.5), hd, w2, d2, y + h1 + 0.06, y + h1 + h2, Math.random() < 0.5 ? pick(BRICK) : pick(PAINT));
                if (Math.random() < 0.25) house(q, hx, hz, hd, w2 * 0.7, d2 * 0.75, y + h1 + h2 + 0.06, y + h1 + h2 + 2.5, pick(PAINT)); }
            built.add(bk(hx, hz));
        }
        // the tower blocks: tall, pale and plain, with rows of windows; taller the further from the circuit they stand
        const GAP = 46;
        for (let x = x0 + 40; x < x1 - 40; x += GAP) for (let z = z0 + 40; z < z1 - 40; z += GAP) {
            const tx = x + R(-9, 9), tz = z + R(-9, 9), out = beyond(tx, tz); if (out < 72 || out > 330) continue;
            const f = favela(tx, tz); if (f > 0.02 || Math.random() > 0.62) continue;
            if (!okSpot(tx, tz, 60)) continue;
            const y = land(tx, tz), w = R(15, 26), dp = R(13, 21), h = R(26, 54) + out * 0.11 + (Math.random() < 0.12 ? R(20, 40) : 0), hd = Math.round(R(0, 3)) * 0.4, col = pick(TOWER), q = towers.at(tx, tz);
            q.box(tx, tz, hd, w, dp, y - 4, y + h, (face, fw, fh) => face === 4 ? [0.02, 0.02, 0.02, 0.02] : [0, 0, Math.max(1, Math.round(fw / 4)), Math.max(1, Math.round(fh / 3.2))], col, true, [0.82, 1, 0.8]);
            q.box(tx + R(-3, 3), tz + R(-3, 3), hd, 5, 4, y + h, y + h + 2.6, () => [0.02, 0.02, 0.02, 0.02], col.map(v => v * 0.8));   // the lift room and water tank on the roof
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) built.add(bk(tx + a * 12, tz + b * 12));
        }
        const houseMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, map: SC.canvasTex(256, 64, (x, w, h) => {
            // four kinds of wall, white so that each house's own colour shows: a door and a window, two windows, bare blocks, a window with a shutter
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
            for (let t = 0; t < 4; t++) {
                const u = t * 64;
                if (t === 2) { x.strokeStyle = 'rgba(60,30,20,0.28)'; x.lineWidth = 1; for (let r = 6; r < 64; r += 6) { x.beginPath(); x.moveTo(u, r + 0.5); x.lineTo(u + 64, r + 0.5); x.stroke(); for (let c = (r / 6) % 2 ? 0 : 6; c < 64; c += 12) { x.beginPath(); x.moveTo(u + c + 0.5, r - 6); x.lineTo(u + c + 0.5, r); x.stroke(); } } }
                x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(u, 56, 64, 8);                                    // damp at the foot of the wall
                x.fillStyle = '#2c3640'; if (t === 0) { x.fillRect(u + 9, 30, 14, 34); x.fillRect(u + 36, 22, 18, 16); } else if (t === 1) { x.fillRect(u + 8, 22, 16, 16); x.fillRect(u + 40, 22, 16, 16); } else if (t === 2) x.fillRect(u + 24, 24, 16, 14); else { x.fillRect(u + 22, 20, 20, 18); x.fillStyle = '#7a4a32'; x.fillRect(u + 20, 20, 5, 18); }
                x.fillStyle = 'rgba(255,255,255,0.5)'; if (t === 0) x.fillRect(u + 36, 29, 18, 1.5); else if (t === 1) { x.fillRect(u + 8, 29, 16, 1.5); x.fillRect(u + 40, 29, 16, 1.5); }
            }
        }, false) });
        const towerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, map: SC.canvasTex(64, 64, (x, w, h) => {
            // one bay of one floor: a window with a balcony rail under it. It repeats across and up every tower
            x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#39485a'; x.fillRect(12, 12, 40, 26); x.fillStyle = '#5d7388'; x.fillRect(12, 12, 40, 9);
            x.fillStyle = '#c9c9c4'; x.fillRect(8, 40, 48, 4); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 60, 64, 4); x.fillStyle = '#ffffff'; x.fillRect(31, 12, 2, 26);
        }) });
        for (const [list, mat] of [[houses, houseMat], [towers, towerMat]]) for (const q of list.all.values()) if (!q.empty) { const m = q.mesh(mat); m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }
    }

    // =================================================================
    //  THE TREES: lush and green right round the circuit and among the lakes, with palms here and there
    // =================================================================
    {
        const trees = [], palms = [], bushes = [], want = Math.round(7000 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            if (lakeAt(x, z).e < (gap > 8.5 ? 2.1 : 1.4) || built.has(bk(x, z))) return false;   // (open grass round each lake, so the water shows from the road; only the palms stand near it)
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side > 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            return !nearLane(x, z);
        };
        // first, a row or two behind the barriers nearly all the way round
        for (let d = 0; d < L && trees.length < want * 0.5; d += 5 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(24, 50) : R(10, 24))), 0), w = woods(p.x, p.z);
            if (w < 0.25 && Math.random() < 0.45 || favela(p.x, p.z) > 0 && Math.random() < 0.75 || !free(p.x, p.z, 9)) continue;
            trees.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(0.9, 1.5), shadow: k === 0, shade: 0.94 });
        }
        // then clumps over the infield and the hills, thinning out among the buildings
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z), out = beyond(x, z);
            if (w < 0.5 && Math.random() > 0.1) continue;
            if (out > 40 && Math.random() > (favela(x, z) > 0.02 ? 0.06 : 0.4)) continue;
            const b = beside(x, z);
            if (b && b.dist < 34 || !free(x, z, 9)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(1.0, 1.7), shadow: false, shade: 0.86 + 0.14 * (1 - w) });
        }
        // palms: in a row behind the pits, round the lakes, and here and there beside the road
        for (let d = L - 190; d < L + 60; d += 15) { const p = spot(d, 1, PITS.deep + 12 + R(-1, 1)); if (free(p.x, p.z, 8)) palms.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(0.95, 1.2) }); }   // (not where that row would cross the infield road at Ferradura)
        for (const k of LAKES) for (let a = 0; a < 6.28; a += R(0.3, 0.6)) { const x = k[0] + Math.cos(a) * (k[2] * 1.4 + R(2, 10)), z = k[1] + Math.sin(a) * (k[3] * 1.4 + R(2, 10)); if (Math.random() < 0.5 && free(x, z, 8.5)) palms.push({ x, z, y: ground(x, z) - 0.1, size: R(0.85, 1.25) }); }
        for (let d = 0; d < L; d += 31) { if (Math.random() > 0.45) continue; const side = Math.random() < 0.5 ? 1 : -1, s = at(d), p = T.pathAt(d, side * (wallOf(s, side) + R(9, 16)), 0); if (free(p.x, p.z, 8)) palms.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(0.85, 1.2) }); }
        // a row of low bushes here and there behind the barriers
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.2 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(8, 13)), 0); if (free(p.x, p.z, 7)) bushes.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.05, size: R(0.8, 1.2), shadow: false }); } }
        SC.plantTrees(ctx, trees, [['round', 0.54], ['slim', 0.34], ['bush_a', 0.12]]);
        SC.plantTrees(ctx, palms, [['palm', 1]]);
        const before = group.children.length;
        SC.plantTrees(ctx, bushes, SC.TREE_MIX.hedge, false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (the bushes and the trees' shadows are left out of the cars' reflections)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + palms.length + bushes.length;
    }
    return { update() {} };
}
