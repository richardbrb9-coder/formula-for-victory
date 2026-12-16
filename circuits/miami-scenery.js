// Formula for Victory: what stands around Miami's circuit. All made in code (plus the shared palm tree picture,
// grandstand and pit building parts): a temporary circuit laid out round a giant stadium and its car parks, on flat
// ground under a hot, bright sun. The stadium: a big oval bowl with a white canopy roof floating over its stands and a
// playing field inside, with nothing written on it anywhere. Wide grey car parks with painted bays and rows of parked
// cars, cut into clean rectangles by strips of lawn; tall palm trees everywhere; The Marina, a pretend harbour: two
// flat patches of blue paint on the ground, with real white boats standing on them and a wooden boardwalk round the
// edge; a beach club with a patch of sand, a swimming pool, bright beach huts and striped sunshades; a motorway up
// on concrete legs along the eastern side, which the lap passes under twice; grandstands with roofs in three bright
// colours; a pit building; and, beyond the edge of the site, street after street of low, pale buildings.
// The ground is one grid of points (see mexico-scenery.js and china-scenery.js, which work the same way): beside the
// road it follows the road's height, a touch below it. Every square of the grid is lawn, car park or town, and the car
// parks and the site are whole rectangles of squares, so every edge is dead straight. Nothing was downloaded for
// this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const AQUA = 0x12B5C0, CORAL = 0xF0597A, SUN = 0xF4B41A;
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour]
const STANDS = [
    [5290, 1, 70, 12, 3.5, AQUA], [5365, 1, 70, 12, 3.5, AQUA], [32, 1, 70, 12, 3.5, AQUA], [107, 1, 70, 12, 3.5, AQUA],   // the main grandstand, opposite the pits
    [268, 1, 46, 10, 4, CORAL], [326, 1, 40, 10, 4, CORAL],                       // round the outside of Turn 1
    [860, 1, 60, 8, 4, SUN],                                                      // the long curve round the stadium
    [1040, -1, 44, 8, 4, AQUA],                                                   // Turns 4 and 5
    [1470, -1, 46, 8, 4, CORAL],                                                  // round the outside of The Marina
    [1780, -1, 60, 8, 4, SUN], [1960, 1, 60, 8, 4, AQUA],                         // Palm Straight
    [2620, -1, 60, 8, 4, CORAL],                                                  // the long, gentle Turn 10
    [2905, 1, 56, 10, 4, CORAL], [2968, 1, 56, 10, 4, SUN],                       // the beach club's stands, at the stop for Turn 11
    [3800, 1, 70, 10, 4, SUN], [4250, -1, 70, 10, 4, AQUA],                       // the Back Straight
    [4630, 1, 70, 10, 4, CORAL], [4705, 1, 70, 10, 4, CORAL],                     // the stop for the Turn 17 hairpin
    [4822, -1, 46, 10, 4, AQUA]                                                   // round the outside of the hairpin
];
const BRAKING = [285, 3015, 4795];                                                // the big stops: Turns 1, 11 and 17
const PITS = { from: -120, to: 180, front: 27, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the main straight
// The stadium: an oval bowl. Where its middle is on the map (metres), which way its long side runs (the same way as
// the main straight), half its length and half its width at the front row, and how many pieces the ring is made in.
// Its two tiers, measured outwards from the front row: [from, height, to, height]; its outside wall; and its canopy:
// [inner edge, height, outer edge, height].
const BOWL = { x: -167, z: -4, turn: 0.541, a: 70, b: 46, seg: 64, low: [0, 2.2, 22, 13], high: [24, 15.5, 48, 34], back: 52, top: 36, roof: [13, 45, 61, 39.5], plaza: 68 };
// The Marina's two basins of painted water: [x from, x to, z from, z to] on the map (each is drawn a little smaller
// if a wall turns out to be too close), and how wide the boardwalk round each is
const BASINS = [[-710, -578, 110, 170], [-438, -302, 134, 190]], WALK = 5;
// the beach club, inside the eastern end of the lap: its patch of sand and its swimming pool
const BEACH = { x0: 452, x1: 556, z0: -76, z1: 36, pool: [480, 528, -34, -6] };
// the raised motorway: it runs north to south along this line on the map, this wide; the underside and the top of its
// deck (metres above the ground); the gap between its legs; and how far north and south it goes on
const ROAD = { x: 688, wide: 17, under: 10.4, top: 11.9, span: 34, reach: 1700 };
// The town's streets: blocks of BX by BZ metres (each a whole number of the ground's squares), with a street between
// each and the next. The stadium's site is a rectangle of SITE blocks by SITE blocks, with its north-west corner near
// this spot on the map (moved to the nearest lines of the ground's grid): so the streets meet the site's edge
// squarely. How far beyond the edge of the ground's grid the buildings go on. And where taller blocks stand: [x, z,
// how many, height, 0 along x or 1 along z]
const BX = 84, BZ = 60, STREET = 12, BEYOND = 260, SITE = { x: -882, z: -420, across: 21, down: 14 };
const FLATS = [[-1010, -300, 2, 30, 1], [-1000, 260, 2, 38, 1], [-420, -560, 2, 28, 0], [220, -570, 2, 40, 0], [1010, 330, 3, 32, 1], [420, 580, 3, 36, 0], [-260, 570, 2, 42, 0], [-760, 560, 2, 28, 0]];
// The car parks: the site is cut into blocks LW squares wide and LD squares deep; the last square each way stays lawn,
// so there is a strip of grass between each car park and the next. A car park is a whole number of bands deep (a band
// is three squares, which is two double rows of bays). A bay is BAY metres wide; a double row of bays and the lane
// beside it are ROWS metres deep.
const LW = 11, LD = 10, BAY = 3, ROWS = 18;
const CELL = 12, MARGIN = 400, VERGE = 2, DROP = 0.14;
// Colours are written as they should look on screen; 'lin' turns them into the numbers a mesh's corners want, a little
// darker for the strong sun.
const lin = c => c.map(v => Math.pow(v, 2.2) * 0.72);
const PASTEL = [[0.96, 0.95, 0.92], [0.96, 0.95, 0.92], [0.98, 0.8, 0.78], [0.7, 0.9, 0.86], [0.99, 0.92, 0.68], [0.74, 0.86, 0.96], [0.93, 0.88, 0.8], [0.97, 0.74, 0.6], [0.86, 0.94, 0.8]].map(lin);
const TOPS = [[0.72, 0.72, 0.7], [0.6, 0.6, 0.6], [0.82, 0.8, 0.76], [0.66, 0.62, 0.58], [0.8, 0.5, 0.4]].map(lin);
const BRIGHT = [[0.94, 0.3, 0.46], [0.98, 0.76, 0.12], [0.1, 0.7, 0.74], [0.2, 0.5, 0.9], [0.97, 0.5, 0.14], [0.95, 0.95, 0.92], [0.5, 0.8, 0.3], [0.6, 0.34, 0.76]];
const WHITE = [0.93, 0.94, 0.95], GLASS = [0.1, 0.14, 0.2], CONC = [0.72, 0.72, 0.71], PALE = [0.9, 0.9, 0.88], TIMBER = [0.6, 0.44, 0.28], WATER = lin([0.1, 0.62, 0.92]), WAVE = lin([0.5, 0.84, 0.98]), SAND = lin([0.96, 0.86, 0.6]), POOL = lin([0.3, 0.86, 0.94]);
const PAINTS = [[0.93, 0.93, 0.93], [0.93, 0.93, 0.93], [0.93, 0.93, 0.93], [0.72, 0.74, 0.76], [0.72, 0.74, 0.76], [0.1, 0.1, 0.11], [0.1, 0.1, 0.11], [0.36, 0.38, 0.4], [0.62, 0.08, 0.07], [0.1, 0.2, 0.46], [0.74, 0.68, 0.54], [0.1, 0.42, 0.5]];

export function miamiScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const lap = d => ((d % L) + L) % L;
    PITS.groups = [L - 70, -20, 30, 80, 130];

    // =================================================================
    //  THE LIE OF THE LAND: FLAT
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // the site's edges, on lines of the grid: [first column, last column, first row, last row] of its squares
    const pk0 = Math.round((SITE.x - x0) / CELL), pk2 = Math.round((SITE.z - z0) / CELL), PK = [pk0, pk0 + SITE.across * BX / CELL, pk2, pk2 + SITE.down * BZ / CELL];
    const PX0 = x0 + PK[0] * CELL, PX1 = x0 + PK[1] * CELL, PZ0 = z0 + PK[2] * CELL, PZ1 = z0 + PK[3] * CELL;
    const siteIn = (x, z) => Math.min(x - PX0, PX1 - x, z - PZ0, PZ1 - z);   // (how far inside the site a spot is: less than nothing, out in the town)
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
    // the stadium's own measure: u metres along its long side, v across it; and is a spot inside the oval that lies
    // r metres outside the front row?
    const BC = Math.cos(BOWL.turn), BS = Math.sin(BOWL.turn);
    const bowlUV = (x, z) => [(x - BOWL.x) * BC + (z - BOWL.z) * BS, -(x - BOWL.x) * BS + (z - BOWL.z) * BC];
    const inBowl = (x, z, r) => { const [u, v] = bowlUV(x, z); return (u / (BOWL.a + r)) ** 2 + (v / (BOWL.b + r)) ** 2 < 1; };
    // the basins that have room where they are asked for, each drawn in by two metres a side until no wall is nearer
    // than its boardwalk and a little more
    const basins = [];
    for (const [a, b, c, d] of BASINS) {
        let r = [a, b, c, d];
        for (let n = 0; n < 12; n++) {
            let ok = true;
            for (let f = 0; f <= 1 && ok; f += 0.05) for (const [x, z] of [[r[0] + (r[1] - r[0]) * f, r[2]], [r[0] + (r[1] - r[0]) * f, r[3]], [r[0], r[2] + (r[3] - r[2]) * f], [r[1], r[2] + (r[3] - r[2]) * f]]) { const bs = beside(x, z); if (bs && bs.clear < WALK + 3.5) ok = false; }
            if (ok) break;
            r = [r[0] + 2, r[1] - 2, r[2] + 2, r[3] - 2];
        }
        if (r[1] - r[0] > 60 && r[3] - r[2] > 30) basins.push(r);
    }
    const basinPad = (x, z) => { let m = 999; for (const [a, b, c, d] of basins) m = Math.min(m, Math.max(a - x, x - b, c - z, z - d)); return m; };   // (how far outside the nearest basin: less than nothing, on the paint)
    const beachPad = (x, z) => Math.max(BEACH.x0 - x, x - BEACH.x1, BEACH.z0 - z, z - BEACH.z1);
    const underRoad = (x, pad = 0) => Math.abs(x - ROAD.x) < ROAD.wide / 2 + pad;

    // The height of the ground at any spot: beside a road it is level with that road (a touch below it); between two
    // roads it slopes from one's height to the other's, and where one runs lower than another close by, the lower one
    // wins; everywhere else it is flat.
    function land(x, z, info) {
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
        if (info) { info.dist = dist; info.road = Math.min(nd, ld - 9); }
        return y;
    }
    let gridPos = null;
    const ground = (x, z) => fromEdge(x, z) < 0 ? -DROP : gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);
    const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    // which squares of the grid are car park, and the car parks themselves: [first column, first row, last column, last row]
    const lotOf = new Uint8Array(nx * nz), lots = [];
    const lotPad = (x, z) => { let m = 999; for (const [a, b, c, d] of lots) m = Math.min(m, Math.max(x0 + a * CELL - x, x - x0 - (c + 1) * CELL, z0 + b * CELL - z, z - z0 - (d + 1) * CELL)); return m; };

    // --- the land itself: bright lawn, in broad bands of two greens, a little paler away from the road; the car
    // parks, grey with white bays painted on them; and the town's ground, pale and dusty. Three meshes that share one
    // set of corners: every square of the grid belongs to one of them, and the site and each car park are whole
    // rectangles of squares ---
    {
        const NV = (nx + 1) * (nz + 1), pos = gridPos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), town = new Float32Array(NV * 3), uv = new Float32Array(NV * 2), bays = new Float32Array(NV * 2), parked = new Uint8Array(NV), info = {};
        const c = new THREE.Color(), lawn = new THREE.Color(0.74, 1.04, 0.56), lawn2 = new THREE.Color(0.88, 1.12, 0.6), dry = new THREE.Color(0.98, 1.04, 0.6);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, k = j * (nx + 1) + i, y = land(x, z, info);
            c.copy(lawn).lerp(lawn2, smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.012))).lerp(dry, 0.4 * smooth(0.5, 0.85, 0.5 + 0.5 * Math.sin(x * 0.0083 + 1.3 * Math.sin(z * 0.0071)) * Math.cos(z * 0.0079 - 0.8)) * smooth(30, 110, info.road));
            c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.022);
            const g = 0.93 + 0.07 * dice(i + 0.5, j + 0.5);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            bays[k * 2] = (x - PX0) / (4 * BAY); bays[k * 2 + 1] = (z - PZ0) / ROWS;
            town[k * 3] = 0.62 * g; town[k * 3 + 1] = 0.61 * g; town[k * 3 + 2] = 0.6 * g;
            if (info.road > 8 && siteIn(x, z) >= CELL && !inBowl(x, z, BOWL.plaza + 14) && basinPad(x, z) > WALK + 16 && beachPad(x, z) > 14 && !underRoad(x, 11)) parked[k] = 1;
        }
        // Each car park is a clean rectangle: where the ground that can be parked on stops short of a block (near the
        // road, the stadium or the edge of the site) the car park shrinks to the biggest rectangle that still fits,
        // or goes if that is too small. So no car park has a stepped edge. It is always a whole number of bands
        // deep, and its bays are painted from its own northern edge, so they start and finish at its edges.
        const sq = (i, j) => { const k = j * (nx + 1) + i; return parked[k] && parked[k + 1] && parked[k + nx + 1] && parked[k + nx + 2]; };
        for (let bj = 0; PK[2] + 1 + bj * LD < PK[3]; bj++) for (let bi = 0; PK[0] + 1 + bi * LW < PK[1]; bi++) {
            const ia = PK[0] + 1 + bi * LW, ja = PK[2] + 1 + bj * LD, iw = Math.min(LW - 1, PK[1] - ia), jd = Math.min(LD - 1, PK[3] - ja);
            const up = new Array(iw).fill(0); let best = null, area = 0;
            for (let b = 0; b < jd; b++) {
                for (let a = 0; a < iw; a++) up[a] = sq(ia + a, ja + b) ? up[a] + 1 : 0;
                for (let a = 0; a < iw; a++) { let h = Infinity; for (let e = a; e < iw && up[e]; e++) { h = Math.min(h, up[e]); const wd = e - a + 1, bands = Math.floor(h / 3); if (wd >= 4 && bands && wd * bands > area) { area = wd * bands; best = [ia + a, ja + b - bands * 3 + 1, ia + e, ja + b]; } } }
            }
            if (!best) continue;
            for (let j = best[1]; j <= best[3]; j++) for (let i = best[0]; i <= best[2]; i++) lotOf[j * nx + i] = 1;
            for (let j = best[1]; j <= best[3] + 1; j++) for (let i = best[0]; i <= best[2] + 1; i++) bays[(j * (nx + 1) + i) * 2 + 1] = (j - best[1]) * CELL / ROWS;
            lots.push(best);
        }
        const grassIdx = [], lotIdx = [], townIdx = [];
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; (lotOf[j * nx + i] ? lotIdx : i >= PK[0] && i < PK[1] && j >= PK[2] && j < PK[3] ? grassIdx : townIdx).push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
        const corners = new THREE.BufferAttribute(pos, 3);
        {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', corners); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(grassIdx), 1)); g.computeVertexNormals();
            const mat = SC.photoMat('leafy_grass', 1, 1, 0x93cc6e); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.grid = [nx, nz]; group.add(m);
        }
        if (lotIdx.length) {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', corners); g.setAttribute('uv', new THREE.BufferAttribute(bays, 2));
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(lotIdx), 1)); g.computeVertexNormals();
            const tex = SC.canvasTex(256, 384, (x, w, h) => {
                // the picture: four bays across, and down it a row of bays, a second row nose to nose with it, and the lane beside them
                x.fillStyle = '#74777b'; x.fillRect(0, 0, w, h);
                for (let i = 0; i < 2600; i++) { const v = 96 + Math.random() * 44; x.fillStyle = `rgba(${v},${v},${v + 3},0.5)`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
                for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(40,42,46,0.1)'; x.beginPath(); x.ellipse(Math.random() * w, h * (0.02 + Math.random() * 0.56), 9, 16, 0, 0, 7); x.fill(); }
                const deep = h * 11 / ROWS; x.fillStyle = '#eef0ee';
                for (let i = 0; i < 4; i++) x.fillRect(i * w / 4 - 1.5, 3, 3, deep - 6);
                x.fillRect(w - 1.5, 3, 1.5, deep - 6); x.fillRect(0, deep / 2 - 1.5, w, 3);
            });
            tex.anisotropy = 8;
            const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.lots = lots.length; m.raycast = () => {}; group.add(m);
        }
        // Beyond the edge of the grid the town's flat ground carries on, level, out into the haze. It goes into the
        // same mesh as the town's ground inside the grid: one thing to draw, not two. (The grid's points come first.)
        const q = new Quads(true), far = 3600, ec = [0.6, 0.59, 0.58];
        const flat = (ax, az, bx, bz) => q.add([ax, -DROP, az], [bx, -DROP, az], [ax, -DROP, bz], [bx, -DROP, bz], [ax / 9, az / 9, bx / 9, az / 9, ax / 9, bz / 9, bx / 9, bz / 9], ec);
        flat(x0 - far, z0 - far, x1 + far, z0); flat(x0 - far, z1, x1 + far, z1 + far); flat(x0 - far, z0, x0, z1); flat(x1, z0, x1 + far, z1);
        const P2 = new Float32Array(pos.length + q.pos.length), C2 = new Float32Array(P2.length), U2 = new Float32Array(P2.length / 3 * 2), I2 = new Uint32Array(townIdx.length + q.idx.length);
        P2.set(pos); P2.set(q.pos, pos.length); C2.set(town); C2.set(q.col, town.length); U2.set(uv); U2.set(q.uv, uv.length); I2.set(townIdx); for (let i = 0; i < q.idx.length; i++) I2[townIdx.length + i] = q.idx[i] + NV;
        {
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('color', new THREE.BufferAttribute(C2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U2, 2));
            g.setIndex(new THREE.BufferAttribute(I2, 1)); g.computeVertexNormals();
            const mat = SC.photoMat('coast_sand_01', 1, 1, 0xdcd9d4); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.town = true; group.add(m);
        }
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
        for (let i0 = 0; i0 < N; i0 += N) {
            const g = new Geo(), i1 = N;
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
        // the pit lane from the map: it leaves the track on the way out of Turn 18, runs behind the pit wall and
        // joins again at Turn 2. The same asphalt, in the same mesh as the paddock where it can be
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
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, AQUA);
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));
        const pod = podiumStand('MIAMI', ['#B22234', '#f4f4f0', '#3C3B6E']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, AQUA, 900, 2800);   // (the site is small and flat, and the lap folds back on itself, so most of the stands are in view from everywhere: they are all baked together, which is far fewer things to draw)

    // Everything else that is built: 'props' are plain coloured faces standing up; 'flats' are plain coloured patches
    // painted on the ground (the pretend water, the sand, the pool, the stadium's field and the paving round it);
    // and 'town' is everything beyond the site's edge.
    const props = new Quads(true), flats = new Quads(true), town = new Quads(true), noUv = () => [0, 0, 0, 0], NO = [0, 0, 0, 0, 0, 0, 0, 0];
    const dim = (c, k) => c.map(v => v * k), G0 = -DROP;
    const patch = (ax, az, bx, bz, lift, colour) => flats.add([ax, G0 + lift, az], [bx, G0 + lift, az], [ax, G0 + lift, bz], [bx, G0 + lift, bz], NO, colour);
    const builtOn = [];
    // a concrete footing under every grandstand (the road rises a little at The Chicane, and a stand is level)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = PITS.from + 30; d < PITS.to - 22; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 9 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    // a little hut with a pointed roof in two colours (a beach hut, a cabana): x, z, which way it faces, its walls' colour and its roof's
    const hut = (x, z, hd, wall, roof, size = 3.6) => {
        const h = size / 2 + 0.35, c = Math.cos(hd), s = Math.sin(hd), P = (a, b, y) => [x + a * c + b * s, y, z - a * s + b * c], top = P(0, 0, G0 + 4.3), eave = G0 + 2.6;
        props.box(x, z, hd, size, size, G0 - 0.3, eave, noUv, wall, false, [0.82, 1, 0.88]);
        props.box(x - (size / 2 + 0.02) * s, z - (size / 2 + 0.02) * c, hd, 1.1, 0.06, G0, G0 + 2.1, noUv, dim(roof, 0.8), false);
        [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]].forEach(([ax, az, bx, bz], n) => props.add(P(ax, az, eave), P(bx, bz, eave), top, top, NO, n % 2 ? WHITE : roof));
    };
    // a sunshade on a pole, in stripes of white and one colour, with a sun bed under it
    const shade = (x, z, colour) => {
        const top = [x, G0 + 2.75, z], e = G0 + 2.2, r = 1.5;
        props.box(x, z, 0, 0.09, 0.09, G0, G0 + 2.7, noUv, [0.85, 0.85, 0.86], false);
        for (let n = 0; n < 6; n++) { const a0 = n * Math.PI / 3, a1 = a0 + Math.PI / 3; props.add([x + Math.cos(a0) * r, e, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, e, z + Math.sin(a1) * r], top, top, NO, n % 2 ? WHITE : colour); }
        props.box(x + 1.1, z + 0.5, 0.3, 1.9, 0.62, G0 + 0.18, G0 + 0.34, noUv, WHITE, true);
    };

    // =================================================================
    //  THE STADIUM: an oval bowl with two tiers of seats in blocks of bright colours, a tall outside wall with pale
    //  pillars and dark bands of openings, a white canopy roof floating over the stands (open in the middle, over the
    //  field), four white masts at its corners, a striped field inside and pale paving all round. Nothing is written
    //  on it anywhere.
    // =================================================================
    {
        const B = BOWL, da = Math.PI * 2 / B.seg, y00 = G0 - 1;
        const P = (a, r, y) => { const u = Math.cos(a) * (B.a + r), v = Math.sin(a) * (B.b + r); return [B.x + u * BC - v * BS, y, B.z + u * BS + v * BC]; };
        const [l0, y0, l1, y1] = B.low, [h0, y2, h1, y3] = B.high, [r0, ry0, r1, ry1] = B.roof;
        for (let k = 0; k < B.seg; k++) {
            const a0 = k * da, a1 = a0 + da, hue = lin(BRIGHT[(k * 3 + Math.floor(k / 8)) % BRIGHT.length]), hue2 = lin(BRIGHT[(k * 5 + 2) % BRIGHT.length]), lit = 0.84 + 0.16 * Math.abs(Math.cos(a0 + B.turn + 0.9));
            // the wall round the field, the lower tier, the walkway, the upper tier and the rim
            props.add(P(a1, l0, y00), P(a0, l0, y00), P(a1, l0, y0), P(a0, l0, y0), NO, dim(PALE, 0.8));
            props.add(P(a1, l0, y0), P(a0, l0, y0), P(a1, l1, y1), P(a0, l1, y1), NO, [hue, hue, dim(hue, 0.8), dim(hue, 0.8)]);
            props.add(P(a1, l1, y1), P(a0, l1, y1), P(a1, h0, y1), P(a0, h0, y1), NO, dim(CONC, 0.9));
            props.add(P(a1, h0, y1), P(a0, h0, y1), P(a1, h0, y2), P(a0, h0, y2), NO, dim(CONC, 0.7));
            props.add(P(a1, h0, y2), P(a0, h0, y2), P(a1, h1, y3), P(a0, h1, y3), NO, [hue2, hue2, dim(hue2, 0.8), dim(hue2, 0.8)]);
            props.add(P(a1, h1, y3), P(a0, h1, y3), P(a1, B.back, B.top), P(a0, B.back, B.top), NO, dim(CONC, 0.95));
            // the outside wall: a dark plinth with the gates, pale panels, two dark bands of openings where the
            // walkways are, a band of colour along the top, and a pale pillar at the edge of every piece
            const out = B.back, skin = out + 0.08, wall = c => [dim(c, 0.78 * lit), dim(c, 0.78 * lit), dim(c, lit), dim(c, lit)];
            props.add(P(a0, out, y00), P(a1, out, y00), P(a0, out, B.top - 3), P(a1, out, B.top - 3), NO, wall(PALE));
            props.add(P(a0, out, B.top - 3), P(a1, out, B.top - 3), P(a0, out, B.top), P(a1, out, B.top), NO, dim(lin(BRIGHT[2]), lit));
            props.add(P(a0, skin, y00), P(a1, skin, y00), P(a0, skin, G0 + 4.2), P(a1, skin, G0 + 4.2), NO, wall(dim(CONC, 0.5)));
            for (const [b0, b1] of [[11, 14.5], [21, 24.5]]) props.add(P(a0, skin, b0), P(a1, skin, b0), P(a0, skin, b1), P(a1, skin, b1), NO, wall(dim(CONC, 0.42)));
            {
                const w = 0.8 / (B.b + out), o = out + 1.1, colr = dim(WHITE, 0.95 * lit);
                props.add(P(a0 - w, o, y00), P(a0 + w, o, y00), P(a0 - w, o, ry1 - 0.3), P(a0 + w, o, ry1 - 0.3), NO, colr);
                props.add(P(a0 - w, out, y00), P(a0 - w, o, y00), P(a0 - w, out, ry1 - 0.3), P(a0 - w, o, ry1 - 0.3), NO, dim(colr, 0.8));
                props.add(P(a0 + w, o, y00), P(a0 + w, out, y00), P(a0 + w, o, ry1 - 0.3), P(a0 + w, out, ry1 - 0.3), NO, dim(colr, 0.8));
            }
            // the canopy: a white roof sloping up towards the middle, with a deep white edge outside and inside
            props.add(P(a0, r1, ry1), P(a1, r1, ry1), P(a0, r0, ry0), P(a1, r0, ry0), NO, [dim(WHITE, 0.92), dim(WHITE, 0.92), WHITE, WHITE]);
            props.add(P(a0, r1, ry1 - 1.8), P(a1, r1, ry1 - 1.8), P(a0, r1, ry1), P(a1, r1, ry1), NO, dim(WHITE, lit));
            props.add(P(a1, r0, ry0 - 2.2), P(a0, r0, ry0 - 2.2), P(a1, r0, ry0), P(a0, r0, ry0), NO, dim(WHITE, 0.86));
            // the grass round the field, and the paving round the outside
            flats.add(P(a0, 0, G0 + 0.05), P(a1, 0, G0 + 0.05), [B.x, G0 + 0.05, B.z], [B.x, G0 + 0.05, B.z], NO, lin([0.3, 0.56, 0.26]));
            flats.add(P(a0, out, G0 + 0.05), P(a1, out, G0 + 0.05), P(a0, B.plaza, G0 + 0.05), P(a1, B.plaza, G0 + 0.05), NO, lin(k % 2 ? [0.84, 0.82, 0.78] : [0.8, 0.78, 0.74]));
        }
        // the four masts, one at each corner, each with two stays down to the canopy
        for (const a of [0.66, Math.PI - 0.66, Math.PI + 0.66, -0.66]) {
            const [mx, , mz] = P(a, r1 + 3, 0), top = G0 + 66;
            props.box(mx, mz, -B.turn, 2.6, 2.6, y00, top, noUv, WHITE, true, [0.8, 1, 0.86]);
            for (const e of [-0.3, 0.3]) { const t = P(a + e, r0 + 4, ry0 - 0.6), w = 0.5; props.add([mx - w, top - 1, mz], [mx + w, top - 1, mz], [t[0] - w, t[1], t[2]], [t[0] + w, t[1], t[2]], NO, dim(WHITE, 0.9)); }
        }
        // the field: mown in ten bands, a coloured end at each end, white lines across it
        const F = (u, v, lift) => [B.x + u * BC - v * BS, G0 + lift, B.z + u * BS + v * BC], band = (u0, u1, v, lift, colour) => flats.add(F(u0, -v, lift), F(u1, -v, lift), F(u0, v, lift), F(u1, v, lift), NO, colour);
        for (let n = 0; n < 10; n++) band(-45.7 + n * 9.14, -45.7 + (n + 1) * 9.14, 24.4, 0.1, lin(n % 2 ? [0.36, 0.66, 0.3] : [0.42, 0.72, 0.34]));
        band(-54.8, -45.7, 24.4, 0.1, lin([0.16, 0.36, 0.7])); band(45.7, 54.8, 24.4, 0.1, lin([0.78, 0.2, 0.2]));
        for (let n = 0; n <= 10; n++) band(-45.7 + n * 9.14 - 0.18, -45.7 + n * 9.14 + 0.18, 24.4, 0.15, PALE);
        for (const v of [-24.4, 24.4]) flats.add(F(-54.8, v - 0.2, 0.15), F(54.8, v - 0.2, 0.15), F(-54.8, v + 0.2, 0.15), F(54.8, v + 0.2, 0.15), NO, PALE);
        for (const u of [-54.8, 54.8]) band(u - 0.2, u + 0.2, 24.4, 0.15, PALE);
        ctx.bowlKept = B.seg;
    }

    // =================================================================
    //  THE MARINA: flat blue paint on the ground, with paler streaks for waves, a wooden boardwalk round each basin,
    //  short jetties out from it, white boats standing in rows on the 'water', and beach huts along the far side
    // =================================================================
    {
        const stripes = [[0.1, 0.2, 0.46], [0.08, 0.5, 0.56], [0.75, 0.12, 0.14], [0.12, 0.14, 0.18], [0.94, 0.62, 0.1]];
        // a motor yacht: a white hull with a band of colour low down and a pointed bow, a cabin with a dark band of
        // windows, on the bigger ones a second cabin on top, and a short mast. 'hd': which way its bow points
        const yacht = (x, z, hd, len) => {
            const beam = len * 0.27, c = Math.cos(hd), s = Math.sin(hd), P = (a, b, y) => [x + a * c + b * s, y, z - a * s + b * c], O = a => [x + a * c, z - a * s];
            const hl = len * 0.8, back = -len / 2, front = back + hl, deck = G0 + 2.1, mid = O(back + hl / 2), stripe = pick(stripes), cl = len * 0.42, cab = O(back + hl * 0.46);
            props.box(mid[0], mid[1], hd, hl, beam, G0, G0 + 0.8, noUv, stripe, false, [0.8, 1, 0.9]);
            props.box(mid[0], mid[1], hd, hl, beam, G0 + 0.8, deck, noUv, WHITE, true, [0.88, 1, 0.9]);
            const tip = P(len / 2, 0, deck), keel = P(len / 2 - 1.7, 0, G0);
            for (const sd of [1, -1]) props.add(P(front, sd * beam / 2, G0), keel, P(front, sd * beam / 2, deck), tip, NO, sd > 0 ? WHITE : dim(WHITE, 0.88));
            props.add(P(front, -beam / 2, deck), P(front, beam / 2, deck), tip, tip, NO, WHITE);
            props.box(cab[0], cab[1], hd, cl, beam * 0.74, deck, deck + 1.8, noUv, WHITE, true, [0.9, 1, 0.92]);
            props.box(cab[0], cab[1], hd, cl + 0.12, beam * 0.74 + 0.12, deck + 0.65, deck + 1.35, noUv, GLASS, false);
            // (a sloping dark windscreen down the front of the cabin, and a sloping white back to it, so that from any side it is a boat and not a block)
            { const ac = back + hl * 0.46, cf = ac + cl / 2, cr = ac - cl / 2, w = beam * 0.37;
                props.add(P(cf + 1.6, -w, deck), P(cf + 1.6, w, deck), P(cf, -w, deck + 1.8), P(cf, w, deck + 1.8), NO, GLASS);
                for (const sd of [1, -1]) props.add(P(cf, sd * w, deck), P(cf + 1.6, sd * w, deck), P(cf, sd * w, deck + 1.8), P(cf + 1.6, sd * w, deck), NO, dim(WHITE, 0.9));
                props.add(P(cr - 1.3, w, deck), P(cr - 1.3, -w, deck), P(cr, w, deck + 1.8), P(cr, -w, deck + 1.8), NO, dim(WHITE, 0.86));
                for (const sd of [1, -1]) props.add(P(cr - 1.3, sd * w, deck), P(cr, sd * w, deck), P(cr - 1.3, sd * w, deck), P(cr, sd * w, deck + 1.8), NO, dim(WHITE, 0.9));
            }
            let top = deck + 1.8;
            if (len > 15) { const up = O(back + hl * 0.4); props.box(up[0], up[1], hd, cl * 0.56, beam * 0.6, top, top + 1.25, noUv, WHITE, true, [0.9, 1, 0.92]); props.box(up[0], up[1], hd, cl * 0.56 + 0.12, beam * 0.6 + 0.12, top + 0.45, top + 0.95, noUv, GLASS, false); top += 1.25; }
            props.box(cab[0], cab[1], hd, 0.16, 0.16, top, top + 3.4, noUv, [0.84, 0.84, 0.86], false);
            props.add([cab[0], top + 2.5, cab[1]], [cab[0] - 1.5 * c, top + 2.5, cab[1] + 1.5 * s], [cab[0], top + 3.3, cab[1]], [cab[0] - 1.5 * c, top + 3.3, cab[1] + 1.5 * s], NO, lin(pick(BRIGHT)));
        };
        const roofs = [BRIGHT[0], BRIGHT[1], BRIGHT[2], BRIGHT[3], BRIGHT[4]].map(lin);
        basins.forEach(([a, b, c, d], n) => {
            patch(a, c, b, d, 0.05, WATER);
            for (let k = 0, want = Math.round((b - a) * (d - c) / 110); k < want; k++) { const x = R(a + 4, b - 10), z = R(c + 2, d - 2), w = R(3, 7); patch(x, z, x + w, z + 0.32, 0.1, WAVE); }
            // the boardwalk: four wooden decks round the basin, and its white kerb at the water's edge
            const deck = G0 + 0.32, wood = (x, z, w, dp) => props.box(x, z, 0, w, dp, G0 - 0.3, deck, noUv, TIMBER, true, [0.7, 1, 0.9]);
            wood((a + b) / 2, c - WALK / 2, b - a + 2 * WALK, WALK); wood((a + b) / 2, d + WALK / 2, b - a + 2 * WALK, WALK); wood(a - WALK / 2, (c + d) / 2, WALK, d - c); wood(b + WALK / 2, (c + d) / 2, WALK, d - c);
            builtOn.push([a - WALK - 2, b + WALK + 2, c - WALK - 2, d + WALK + 2]);
            // the boats: a row along each long side, stern to the boardwalk, with a jetty between every two; and one
            // or two out in the middle, on their way in
            const gap = 9.5 / Math.min(1, dens / 0.75) + (dens < 0.6 ? 3 : 0), count = Math.floor((b - a - 6) / gap), x00 = (a + b) / 2 - (count - 1) * gap / 2, room = (d - c) / 2 - 6;
            for (let k = 0; k < count; k++) for (const e of [-1, 1]) {
                const len = Math.min(room, R(12, 21)), x = x00 + k * gap + R(-0.4, 0.4), z = e < 0 ? c + 1 + len / 2 : d - 1 - len / 2;
                if (Math.random() < 0.9) yacht(x, z, e < 0 ? -Math.PI / 2 : Math.PI / 2, len);
                if (k % 2 === 0 && k < count - 1) props.box(x00 + (k + 0.5) * gap, e < 0 ? c + 6 : d - 6, 0, 1.5, 12, G0 - 0.3, deck, noUv, dim(TIMBER, 1.08), true, [0.7, 1, 0.9]);
            }
            if (d - c > 46) for (let k = 0; k < 2; k++) yacht(a + (b - a) * (0.3 + 0.4 * k) + R(-8, 8), (c + d) / 2 + R(-2, 2), R(-0.2, 0.2) + (k ? Math.PI : 0), R(10, 14));
            // beach huts in rows beside the boardwalk, facing the water: only where the road is a good way off, so
            // that from the road the boats are never hidden behind them
            const huts = (x, z, hd, k) => { const bs = beside(x, z); if (!bs || bs.clear > 36) hut(x, z, hd, pick(PASTEL), roofs[(k + n) % roofs.length]); };
            for (let x = a + 4, k = 0; x < b - 3; x += 6.2, k++) { huts(x, c - WALK - 3.2, Math.PI, k); huts(x, d + WALK + 3.2, 0, k + 2); }
            for (let z = c + 3, k = 0; z < d - 2; z += 6.2, k++) { huts(a - WALK - 3.2, z, -Math.PI / 2, k + 1); huts(b + WALK + 3.2, z, Math.PI / 2, k + 3); }
        });
        ctx.basins = basins.length;
    }

    // =================================================================
    //  THE BEACH CLUB: a patch of sand with a swimming pool in the middle of it, rows of beach huts along two sides,
    //  and striped sunshades with sun beds all over the sand
    // =================================================================
    {
        const { x0: a, x1: b, z0: c, z1: d, pool } = BEACH, roofs = [BRIGHT[0], BRIGHT[2], BRIGHT[1], BRIGHT[4]].map(lin);
        patch(a, c, b, d, 0.05, SAND);
        patch(pool[0] - 1.6, pool[2] - 1.6, pool[1] + 1.6, pool[3] + 1.6, 0.09, lin([0.92, 0.92, 0.9])); patch(pool[0], pool[2], pool[1], pool[3], 0.13, POOL);
        for (let k = 0; k < 14; k++) { const x = R(pool[0] + 2, pool[1] - 7), z = R(pool[2] + 1.5, pool[3] - 1.5); patch(x, z, x + R(2, 5), z + 0.26, 0.17, lin([0.78, 0.96, 0.99])); }
        for (let x = a + 5; x < b - 3; x += 6.4) { hut(x, c + 4, Math.PI, pick(PASTEL), roofs[Math.round(x / 6.4) % roofs.length]); hut(x, d - 4, 0, pick(PASTEL), roofs[(Math.round(x / 6.4) + 2) % roofs.length]); }
        const step = 7.5 / Math.min(1, dens / 0.75);
        for (let x = a + 8; x < b - 6; x += step) for (let z = c + 13; z < d - 11; z += step) {
            if (x > pool[0] - 5 && x < pool[1] + 5 && z > pool[2] - 5 && z < pool[3] + 5) continue;
            shade(x + R(-1.2, 1.2), z + R(-1.2, 1.2), roofs[Math.floor(R(0, roofs.length))]);
        }
        builtOn.push([a - 2, b + 2, c - 2, d + 2]);
    }

    // =================================================================
    //  THE RAISED MOTORWAY: a concrete deck on legs, with a low wall along each edge and a few cars and lorries on
    //  it. A leg is left out wherever the road, its run-off or the pit lane is too close, so the lap passes cleanly
    //  underneath, twice. It runs on, north and south, out into the haze.
    // =================================================================
    {
        const { x, wide, under, top, span, reach } = ROAD, deckCol = [0.5, 0.5, 0.49];
        let legs = 0;
        for (let z = -reach; z < reach; z += span) {
            const zc = z + span / 2;
            props.box(x, zc, 0, wide, span, G0 + under, G0 + top, noUv, deckCol, true, [0.62, 1, 0.9]);
            // (its top is dark asphalt, with a pale line down the middle)
            props.box(x, zc, 0, wide - 0.8, span, G0 + top, G0 + top + 0.04, noUv, [0.2, 0.21, 0.23], true);
            props.box(x, zc, 0, 0.3, span, G0 + top + 0.04, G0 + top + 0.07, noUv, [0.62, 0.62, 0.58], true);
            for (const e of [-1, 1]) props.box(x + e * (wide / 2 - 0.2), zc, 0, 0.4, span, G0 + top, G0 + top + 1.0, noUv, dim(PALE, 0.96), true, [0.9, 1, 0.9]);
            // the leg at the northern end of this piece: a square column with a wide head under the deck
            let clear = true;
            for (const [ox, oz] of [[0, 0], [-wide / 2, 0], [wide / 2, 0], [-wide / 4, 1.5], [wide / 4, -1.5]]) { const bs = beside(x + ox, z + oz); if (bs && bs.clear < 3.5 || laneDist(x + ox, z + oz) < 8) clear = false; }
            if (!clear) continue;
            props.box(x, z, 0, 2.4, 2.4, G0 - 1.5, G0 + under - 1.3, noUv, CONC, false, [0.74, 1, 0.86]);
            props.box(x, z, 0, wide - 2.5, 2.8, G0 + under - 1.3, G0 + under, noUv, dim(CONC, 0.96), false, [0.8, 1, 0.86]);
            if (Math.abs(z) < 700) builtOn.push([x - 5, x + 5, z - 5, z + 5]);
            legs++;
        }
        // the traffic: each in its own lane, one lane each way either side of the middle
        for (let z = -900; z < 900; z += R(26, 70) / Math.min(1, dens / 0.75)) {
            const e = Math.random() < 0.5 ? -1 : 1, lorry = Math.random() < 0.25, col = lorry ? pick([[0.92, 0.92, 0.92], [0.85, 0.2, 0.16], [0.14, 0.3, 0.6], [0.95, 0.74, 0.1]]) : pick(PAINTS), cx = x + e * R(2.2, 5.6);
            if (lorry) { props.box(cx, z, 0, 2.5, 9, G0 + top + 0.5, G0 + top + 3.7, noUv, col, true, [0.8, 1, 0.9]); props.box(cx, z + e * 6, 0, 2.4, 2.4, G0 + top + 0.4, G0 + top + 2.8, noUv, dim(WHITE, 0.9), true, [0.8, 1, 0.9]); }
            else { props.box(cx, z, 0, 1.85, 4.5, G0 + top + 0.25, G0 + top + 0.9, noUv, col, true, [0.7, 1, 0.9]); props.box(cx, z - e * 0.25, 0, 1.66, 2.5, G0 + top + 0.9, G0 + top + 1.46, noUv, GLASS, true); }
        }
        ctx.roadLegs = legs;
    }
    const onBuilt = (x, z, pad = 0) => builtOn.some(([a, b, c, d]) => x > a - pad && x < b + pad && z > c - pad && z < d + pad);

    // =================================================================
    //  THE CAR PARKS: cars and pick-up trucks in the painted bays, nose to nose in double rows, with a lane to drive
    //  along between each pair of rows. Busier near the stadium. They are all in the same one thing to draw as the town
    //  beyond the site
    // =================================================================
    {
        const fieldAt = () => town;
        const car = (q, x, z, hd, y) => {
            const truck = Math.random() < 0.3, col = pick(PAINTS), len = truck ? 5.3 : 4.5, top = y + (truck ? 1.12 : 0.9), roof = top + (truck ? 0.72 : 0.56), c = Math.cos(hd), s = Math.sin(hd), off = truck ? 0.55 : -0.25, cl = truck ? 1.9 : 2.5, cx = x + off * c, cz = z - off * s;
            q.box(x, z, hd, len, 1.85, y + 0.25, top, noUv, col, true, [0.62, 1, 0.9]);
            q.box(cx, cz, hd, cl, 1.66, top, roof, noUv, GLASS, false);
            const P = (lx, lz) => [cx + lx * c + lz * s, roof, cz - lx * s + lz * c]; q.add(P(-cl / 2, -0.83), P(cl / 2, -0.83), P(-cl / 2, 0.83), P(cl / 2, 0.83), undefined, col);
        };
        let baysInAll = 0; for (const [ci0, cj0, ci1, cj1] of lots) baysInAll += (ci1 - ci0 + 1) * 4 * (cj1 - cj0 + 1) * CELL / ROWS * 2;
        const share = Math.min(0.7, 2400 * dens / Math.max(1, baysInAll)); let cars = 0;
        for (const [ci0, cj0, ci1, cj1] of lots) {
            const xa = x0 + ci0 * CELL, xb = x0 + (ci1 + 1) * CELL, za = z0 + cj0 * CELL, zb = z0 + (cj1 + 1) * CELL, busy = share * (0.45 + 1.5 * dice(ci0 + 0.3, cj0 + 0.8)) * (inBowl((xa + xb) / 2, (za + zb) / 2, 330) ? 1.5 : 0.75);
            for (let z = za; z < zb - 1; z += ROWS) for (const row of [0, 1]) {
                const full = busy * R(0.3, 1.7);
                for (let x = xa + BAY / 2; x < xb; x += BAY) {
                    if (Math.random() > full) continue;
                    const cz = z + ROWS - 8.15 + row * 5.3; car(fieldAt(x, cz), x, cz, row ? Math.PI / 2 : -Math.PI / 2, ground(x, cz) - 0.04); cars++;
                }
            }
        }
        ctx.parkedCars = cars;
    }

    // =================================================================
    //  THE TOWN: street after street of low, pale buildings, in square blocks, all round the site and on beyond the
    //  edge of the ground's grid: small houses, bigger flat sheds with a band of colour, and a few taller blocks
    //  with dark bands of windows. All of it is one thing to draw
    // =================================================================
    {
        const shadeH = [0.8, 1, 0.86], q = town;
        const flatAt = (x, z, pad) => FLATS.some(([fx, fz, n, , turn]) => Math.abs(x - fx) < (turn ? 16 : n * 20) + pad && Math.abs(z - fz) < (turn ? n * 20 : 16) + pad);
        const house = (x, z, w, dp, h, band) => {
            if (underRoad(x, w / 2 + 3)) return;
            const col = dim(pick(PASTEL), R(0.9, 1.04)), roof = dim(pick(TOPS), R(0.94, 1.06));
            q.box(x, z, 0, w, dp, -1, h, noUv, col, false, shadeH);
            q.add([x - w / 2, h, z - dp / 2], [x + w / 2, h, z - dp / 2], [x - w / 2, h, z + dp / 2], [x + w / 2, h, z + dp / 2], undefined, roof);
            if (band) q.box(x, z, 0, w + 0.2, dp + 0.2, h - 1.5, h - 0.5, noUv, lin(pick(BRIGHT)), false);
        };
        const out = dens >= 0.7 ? BEYOND : 0, fill = dens >= 0.7 ? 0.9 : 0.6;
        for (let bj = -Math.ceil((PZ0 - z0 + out) / BZ); PZ0 + bj * BZ < z1 + out; bj++) for (let bi = -Math.ceil((PX0 - x0 + out) / BX); PX0 + bi * BX < x1 + out; bi++) {
            if (bi >= 0 && bi < SITE.across && bj >= 0 && bj < SITE.down) continue;
            const bx = PX0 + bi * BX, bz = PZ0 + bj * BZ, ax = bx + STREET / 2, az = bz + STREET / 2, ex = bx + BX - STREET / 2, ez = bz + BZ - STREET / 2, cx = (ax + ex) / 2, cz = (az + ez) / 2;
            const close = ax >= x0 && ex <= x1 && az >= z0 && ez <= z1;
            if (close && dice(bi + 0.2, bj + 0.7) < 0.4) {
                // a block of sheds and shops: two or three wide, flat buildings, each with a band of colour
                for (let n = 0, k = dice(bi, bj) < 0.5 ? 2 : 3; n < k; n++) { const w = (ex - ax) / k, x = ax + w * (n + 0.5), dp = R(26, ez - az - 4); if (!flatAt(x, cz, 12)) house(x, cz + R(-2, 2), w - R(2, 5), dp, R(5, 8.5), true); }
            } else if (close) {
                // near the site: two rows of houses, back to back, each house its own width, depth, height and colour
                for (const row of [0, 1]) for (let x = ax; x < ex - 7;) {
                    const w = Math.min(R(9, 16), ex - x), dp = R(13, 20), z = row ? ez - dp / 2 - R(0, 2) : az + dp / 2 + R(0, 2), h = pick([3.1, 3.3, 3.4, 6.2, 6.4]) + R(0, 0.5);
                    if (Math.random() < fill && !flatAt(x + w / 2, z, 12)) house(x + w / 2, z, w - R(0.6, 2.4), dp, h, false);
                    x += w;
                }
            } else {
                // further out: six bigger blocks to a street block, which is all that can be told apart from here
                for (const row of [0, 1]) for (let n = 0; n < 3; n++) { const w = (ex - ax) / 3, x = ax + w * (n + 0.5), dp = R(17, 22), z = row ? ez - dp / 2 : az + dp / 2; if (!flatAt(x, z, 14)) house(x, z, w - R(1, 4), dp, pick([3.2, 3.4, 6.3, 6.5]) + R(0, 0.6), false); }
            }
        }
        // the taller blocks: pale slabs with a dark band of windows on every floor, and a lift room on each roof
        for (const [fx, fz, n, tall, turn] of FLATS) for (let k = 0; k < n; k++) {
            const o = (k - (n - 1) / 2) * 40, x = turn ? fx : fx + o, z = turn ? fz + o : fz, h = tall * R(0.8, 1.1), col = dim(pick(PASTEL), 1.02), hd = turn ? Math.PI / 2 : 0;
            if (siteIn(x, z) > -24 || underRoad(x, 24)) continue;
            q.box(x, z, hd, 30, 14, -1, h, noUv, col, true, [0.84, 1, 0.8]);
            for (let y = 2.2; y < h - 1.6; y += 3.2) q.box(x, z, hd, 30.2, 14.2, y, y + 1.5, noUv, [0.16, 0.22, 0.3], false);
            q.box(x, z, hd, 8, 6, h, h + 3.6, noUv, dim(col, 0.8)); q.box(x, z, hd, 31, 15, h - 0.1, h + 0.6, noUv, pick(TOPS), false);
        }
        const m = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.city = true; m.raycast = () => {}; group.add(m);
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.props = true; group.add(m); }
    { const m = flats.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.flats = true; m.raycast = () => {}; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => side < 0 && inPits(d, 40) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE TREES: tall palms everywhere. In rows behind the barriers, round the stadium, along the boardwalks, round
    //  the beach club, along the strips of lawn between the car parks, along the edge of the site, and some in the
    //  town's streets. They are all one kind of tree, so they are all one thing to draw
    // =================================================================
    {
        const palms = [];
        const free = (x, z, gap) => {
            if (siteIn(x, z) < 4 || onBuilt(x, z, 1.5) || inBowl(x, z, BOWL.back + 5) || laneDist(x, z) < 13 || underRoad(x, 3) || lotPad(x, z) < 2.5) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side < 0 && inPits(b.s.d, 24) && b.clear < PITS.deep + 6) return false;
            return true;
        };
        const palm = (x, z, size, shadow = true) => { if (free(x, z, 5)) palms.push({ x, z, y: ground(x, z) - 0.1, size, shadow, tint: [1.0, 1.08, 0.86] }); };
        const step = 13 * 0.75 / Math.max(0.3, dens);
        // a row behind the barrier, both sides, wherever there is room (but not in front of The Marina: from the road
        // you look straight across the lawn at the boats)
        for (let d = 0; d < L; d += step) for (const side of [1, -1]) { const s = at(d), p = T.pathAt(d, side * (wallOf(s, side) + 8.5 + R(-0.8, 0.8)), 0); if (basinPad(p.x, p.z) > 55) palm(p.x, p.z, R(0.85, 1.25)); }
        // a ring round the stadium, at the edge of its paving
        for (let k = 0, n = Math.round(70 * Math.min(1, dens / 0.75)); k < n; k++) { const a = k / n * Math.PI * 2, u = Math.cos(a) * (BOWL.a + BOWL.plaza + 4), v = Math.sin(a) * (BOWL.b + BOWL.plaza + 4); palm(BOWL.x + u * BC - v * BS, BOWL.z + u * BS + v * BC, R(1.0, 1.35)); }
        // along the boardwalks, and round the beach club
        for (const [a, b, c, d] of basins) for (let x = a - WALK - 6; x <= b + WALK + 6; x += step * 0.8) for (const z of [c - WALK - 9, d + WALK + 9]) { const b = beside(x, z); if (!b || b.clear > 40) palm(x + R(-1, 1), z + R(-1, 1), R(0.9, 1.3)); }
        for (let x = BEACH.x0 - 5; x <= BEACH.x1 + 5; x += step * 0.7) for (const z of [BEACH.z0 - 5, BEACH.z1 + 5]) palm(x, z + R(-1, 1), R(0.9, 1.3));
        for (let z = BEACH.z0 + 6; z < BEACH.z1 - 4; z += step * 0.7) for (const x of [BEACH.x0 - 5, BEACH.x1 + 5]) palm(x + R(-1, 1), z, R(0.9, 1.3));
        for (let k = 0; k < 9; k++) { const x = R(BEACH.x0 + 8, BEACH.x1 - 8), z = R(BEACH.z0 + 12, BEACH.z1 - 12); if (x < BEACH.pool[0] - 4 || x > BEACH.pool[1] + 4 || z < BEACH.pool[2] - 4 || z > BEACH.pool[3] + 4) palms.push({ x, z, y: -DROP - 0.1, size: R(0.8, 1.1), shadow: true, tint: [1.0, 1.08, 0.86] }); }
        // round every car park, on the strips of lawn between them
        for (const [ci0, cj0, ci1, cj1] of lots) {
            const xa = x0 + ci0 * CELL - 5, xb = x0 + (ci1 + 1) * CELL + 5, za = z0 + cj0 * CELL - 5, zb = z0 + (cj1 + 1) * CELL + 5, e = step * 1.5;
            for (let x = xa; x <= xb; x += e) { palm(x, za + R(-0.6, 0.6), R(0.85, 1.2), false); palm(x, zb + R(-0.6, 0.6), R(0.85, 1.2), false); }
            for (let z = za + e; z < zb; z += e) { palm(xa + R(-0.6, 0.6), z, R(0.85, 1.2), false); palm(xb + R(-0.6, 0.6), z, R(0.85, 1.2), false); }
        }
        // a belt just inside the site's edge, which hides the foot of the town
        for (let k = 0, n = Math.round(420 * dens / 0.75); k < n; k++) {
            const e = Math.floor(R(0, 4)), u = Math.random(), in0 = R(6, 20), x = e === 0 ? PX0 + in0 : e === 1 ? PX1 - in0 : PX0 + u * (PX1 - PX0), z = e === 2 ? PZ0 + in0 : e === 3 ? PZ1 - in0 : PZ0 + u * (PZ1 - PZ0);
            if (!free(x, z, 12)) continue;
            palms.push({ x, z, y: ground(x, z) - 0.1, size: R(0.8, 1.35), shadow: false, tint: [1.0, 1.08, 0.86] });
        }
        // a few on the open lawns
        for (let k = 0, n = Math.round(260 * dens / 0.75); k < n; k++) { const x = R(PX0 + 30, PX1 - 30), z = R(PZ0 + 30, PZ1 - 30), b = beside(x, z); if (b && b.dist < 30) continue; palm(x, z, R(0.9, 1.4), !!b && b.dist < 200); }
        // and some in the town's streets
        for (let k = 0, n = Math.round(240 * dens / 0.75); k < n; k++) {
            const x = PX0 + Math.round(R(-3, SITE.across + 2)) * BX + R(-3, 3), z = R(z0 + 10, z1 - 10), x2 = R(x0 + 10, x1 - 10), z2 = PZ0 + Math.round(R(-4, SITE.down + 4)) * BZ + R(-3, 3), [tx, tz] = k % 2 ? [x, z] : [x2, z2];
            if (siteIn(tx, tz) < -10 && fromEdge(tx, tz) > 6 && !underRoad(tx, 4)) palms.push({ x: tx, z: tz, y: -DROP - 0.1, size: R(0.7, 1.0), shadow: false, tint: [1.0, 1.08, 0.86] });
        }
        SC.plantTrees(ctx, palms, [['palm', 1]]);
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = palms.length;
    }
    return { update() {} };
}
