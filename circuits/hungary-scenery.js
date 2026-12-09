// Formula for Victory: what stands around Hungary's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a natural bowl among low, rolling hills on a hot summer day. Dry yellow-green
// grass on the slopes, grass terraces all round for the crowd (from the hillsides you can see most of the lap), oak
// and acacia woods in patches, fields of sunflowers and maize on the farmland beyond, the pits and a glass-fronted
// paddock building along the start straight opposite a long main grandstand, and a village of red-roofed houses on a
// hill of its own to the north-west.
// The ground is one mesh that follows the road's heights (see austria-scenery.js, which works the same way); close to
// the road it is always a little below it, and a strip of grass verge along both sides of the road covers the join.
// Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]
const STANDS = [
    [4160, 1, 70, 12, 3.5], [4235, 1, 70, 12, 3.5], [4310, 1, 70, 12, 3.5], [16, 1, 70, 12, 3.5], [91, 1, 70, 12, 3.5], [166, 1, 70, 12, 3.5],   // the main grandstand, opposite the pits
    [508, 1, 50, 8, 4],                                                           // round the outside of the Turn 1 hairpin
    [1012, -1, 50, 8, 4],                                                         // Turn 2, at the bottom of the valley
    [1915, 1, 50, 8, 4],                                                          // Turn 5, at the top
    [2110, 1, 60, 7, 4],                                                          // before the chicane
    [2985, 1, 50, 8, 4],                                                          // Turn 11
    [3392, 1, 50, 8, 4],                                                          // Turn 12
    [3668, -1, 50, 8, 4],                                                         // the Turn 13 hairpin
    [3945, 1, 60, 9, 4]                                                           // the long last corner
];
// grass terraces cut into the slopes, where the crowd stands to watch: [from, to (metres round the lap), side]
const TERRACES = [[690, 870, 1], [690, 870, -1], [1310, 1590, 1], [1330, 1580, -1], [2690, 2735, 1], [3095, 3290, 1], [3095, 3290, -1]];
const TERRACE = { out: 5, tread: 3.2, rise: 0.72, steps: 6 };
const BRAKING = [470, 940, 3360];                                                 // the big stops: Turns 1, 2 and 12
const PITS = { from: 4090, to: 190, front: 27, deep: 60, sections: 5 };           // the pit building: four blocks of five garages, on the right of the start straight
const HOUSE = { at: 58, len: 44, deep: 14, tall: 11.5 };                          // the paddock building, in line with the garages just past them
// the village on its hill, north-west of the circuit: [x, z] of its church, on the map (metres), and the hill's height and breadth
const VILLAGE = [-335, -215], HILL = { h: 30, r: 125 };
// farms out in the fields: [x, z, which way the house faces]
const FARMS = [[660, -430, 0.4], [-650, 440, 1.1], [330, -790, 2.0], [770, 340, 0.2], [-150, -660, 0.9], [-770, -40, 1.7]];
const CELL = 12, MARGIN = 360, VERGE = 2, DROP = 0.14;
const WALLS = [[0.96, 0.94, 0.86], [0.95, 0.88, 0.7], [0.93, 0.9, 0.8], [0.97, 0.95, 0.9], [0.9, 0.8, 0.62]];
const ROOFS = [[0.46, 0.07, 0.035], [0.4, 0.06, 0.035], [0.52, 0.1, 0.045], [0.35, 0.06, 0.04]];
const BARNS = [[0.74, 0.66, 0.5], [0.66, 0.58, 0.44], [0.8, 0.74, 0.6]];
// the crops: fields in blocks of BW by BD squares of the ground's grid, with a grassy track one square wide between
// them. tall: how high the crop stands; band: which quarter of the crops' picture it uses (0 at the top)
const BW = 13, BD = 9, CROPS = { 1: { tall: 1.8, band: 0 }, 2: { tall: 2.4, band: 2 } };

export function hungaryScenery(ctx) {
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
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands and
    // the terraces, and right across the paddock
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const terraceAt = (d, side, pad = 0) => TERRACES.find(([a, b, ss]) => ss === side && inZone(d, a - pad, b + pad));
    const terraceDeep = TERRACE.out + TERRACE.tread * TERRACE.steps + 4;
    const flatBeyond = (s, side) => {
        if (side < 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wr + 17);
        if (terraceAt(s.d, side)) return terraceDeep + 3;
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 16 : VERGE + 17;
    };
    // the country round about: low hills that roll every way, and the village's own hill
    const hills = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0043 + 1.1) * Math.cos(z * 0.0051 + 0.4) + 0.2 * Math.sin(x * 0.009 - z * 0.011 + 2.3);
    const country = (x, z) => 27 + (42 * hills(x, z) - 15) * smooth(0, 250, fromEdge(x, z));
    const knoll = (x, z) => Math.exp(-((x - VILLAGE[0]) ** 2 + (z - VILLAGE[1]) ** 2) / (2 * HILL.r * HILL.r));
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next (so the
    // middle of the lap is the bowl it really is); away from them it becomes the rolling country; beside a road it is
    // level with that road (a touch below it); and where one road runs lower than another close by, the lower one wins.
    function land(x, z, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), base = sy / sw;
        let y = base + (country(x, z) - base) * smooth(80, 360, dist) + HILL.h * knoll(x, z) * smooth(60, 230, dist);
        let near = null, nd = Infinity, low = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < low) low = r.p.y;
        });
        if (near && nd < 30) y = near.p.y - DROP + (y - near.p.y + DROP) * smooth(0, 30, nd);
        if (low - DROP < y) y = low - DROP;
        if (info) { info.dist = dist; info.road = nd; }
        return y;
    }
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };

    // is a spot inside the lap? (the middle of the bowl is open grass, so that the far side can be seen across it)
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };

    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)
    // (0 open grass, 1 thick wood: woods in patches over the hills)
    const woods = (x, z) => { const n = 0.5 + 0.5 * Math.sin(x * 0.008 + 0.7) * Math.sin(z * 0.0095 + 2.1) + 0.25 * Math.sin((x + z) * 0.017); return smooth(0.6, 0.8, n); };
    // which crop grows in a square of the grid (0 none, 1 sunflowers, 2 maize), and the kind of field each of the
    // grid's corners lies in (3 is a field already cut: golden stubble; 4 the grassy track between two fields)
    const cropOf = new Uint8Array(nx * nz);
    const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const fieldKind = (i, j) => { const t = dice(Math.floor(i / BW), Math.floor(j / BD)); return t < 0.36 ? 1 : t < 0.62 ? 2 : t < 0.82 ? 3 : 0; };
    const cropAt = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : cropOf[j * nx + i]; };
    // --- the land itself: one mesh, dry summer grass, darker under the trees, and the colours of the crops ---
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6), info = {};
        const farmed = new Uint8Array((nx + 1) * (nz + 1));
        const c = new THREE.Color(), dry = new THREE.Color(1.04, 1.0, 0.64), green = new THREE.Color(0.84, 0.96, 0.58), wood = new THREE.Color(0.36, 0.46, 0.28);
        const crops = [null, new THREE.Color(0.78, 0.82, 0.3), new THREE.Color(0.52, 0.72, 0.34), new THREE.Color(1.42, 1.16, 0.56), new THREE.Color(1.02, 0.94, 0.62)];
        let n = 0;
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i, w = woods(x, z), inside = infield(x, z);
            // (dry grass in two colours, in long uneven bands; darker where the woods are, but never right beside the road)
            c.copy(green).lerp(dry, smooth(0.25, 0.6, 0.5 + 0.5 * Math.sin(x * 0.013 - z * 0.019 + 2 * Math.sin(z * 0.005)))).lerp(wood, w * (inside ? 0.12 : 1) * smooth(16, 60, info.road));
            // farmland: outside the lap, well away from the road, the village, the farms and the woods
            if (!inside && info.road > 36 && fromEdge(x, z) > 30 && w < 0.3 && (x - VILLAGE[0]) ** 2 + (z - VILLAGE[1]) ** 2 > 200 * 200 && !FARMS.some(([fx, fz]) => (fx - x) ** 2 + (fz - z) ** 2 < 62 * 62)) farmed[k] = 1;
            c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.03);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            if (i < nx && j < nz) { idx[n++] = k; idx[n++] = k + nx + 1; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + nx + 1; idx[n++] = k + nx + 2; }
        }
        // Each field is a clean rectangle: where the farmland stops short of a block of the grid (near the road, the woods
        // or a farm) the field shrinks to the biggest rectangle that still fits, or goes if that is too small. Its edge
        // is the grassy track; inside it, the field's colour, and the crop if it has one. (Its own dice for the speckle,
        // so that everything placed after the land comes out as it did before.)
        const ok = (i, j) => { const k = j * (nx + 1) + i; return farmed[k] && farmed[k + 1] && farmed[k + nx + 1] && farmed[k + nx + 2]; };
        const paint = (i, j, kind) => { const k = j * (nx + 1) + i; c.copy(crops[kind]).offsetHSL(0, 0, (dice(i + 0.5, j + 0.5) - 0.5) * 0.03); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; };
        for (let bj = 0; bj * BD < nz; bj++) for (let bi = 0; bi * BW < nx; bi++) {
            const ia = bi * BW, ja = bj * BD, iw = Math.min(BW - 1, nx - ia), jd = Math.min(BD - 1, nz - ja);
            const up = new Array(iw).fill(0); let best = null, area = 0;
            for (let b = 0; b < jd; b++) {
                for (let a = 0; a < iw; a++) up[a] = ok(ia + a, ja + b) ? up[a] + 1 : 0;
                for (let a = 0; a < iw; a++) { let h = Infinity; for (let e = a; e < iw && up[e]; e++) { h = Math.min(h, up[e]); const wd = e - a + 1; if (wd >= 4 && h >= 3 && wd * h > area) { area = wd * h; best = [ia + a, ja + b - h + 1, ia + e, ja + b]; } } }
            }
            if (!best) continue;
            const [ci0, cj0, ci1, cj1] = best, kind = fieldKind(ia, ja);
            for (let j = cj0; j <= cj1 + 1; j++) for (let i = ci0; i <= ci1 + 1; i++) {
                const rim = i === ci0 || i === ci1 + 1 || j === cj0 || j === cj1 + 1;
                if (rim) paint(i, j, 4); else if (kind) paint(i, j, kind);
            }
            if (kind === 1 || kind === 2) for (let j = cj0; j <= cj1; j++) for (let i = ci0; i <= ci1; i++) cropOf[j * nx + i] = kind;
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
        const mat = SC.photoMat('leafy_grass', 1, 1, 0xbac478); mat.vertexColors = true;
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; group.add(m);
        // beyond the edge of that mesh the country carries on out into the haze, at the height (and in the colour) it
        // has at each point along the edge
        const q = new Quads(true), far = 3600, tint = new THREE.Color(0xbac478).multiplyScalar(0.8);
        const P = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [col[k] * tint.r, col[k + 1] * tint.g, col[k + 2] * tint.b]; };
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1), ca = C(i0, j0), cb = C(i1, j1); q.add(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], undefined, [ca, cb, ca, cb]); };
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, 0, -1); out(i, nz, i + 1, nz, 0, 1); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, dz] of [[0, 0, -1, -1], [nx, 0, 1, -1], [0, nz, -1, 1], [nx, nz, 1, 1]]) { const a = P(i, j); q.add(a, [a[0] + dx * far, a[1], a[2]], [a[0], a[1], a[2] + dz * far], [a[0] + dx * far, a[1], a[2] + dz * far], undefined, C(i, j)); }
        const fm = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); fm.userData.always = true; fm.userData.noProbe = true; group.add(fm);
    }

    // --- the crops: each field of sunflowers or maize is one low block, standing on the ground: its top the flower
    // heads (or the maize's tassels) seen from above, its sides the plants seen from the side. All one thing to draw ---
    {
        const q = new Quads(true), V = (i, j, up) => { const k = (j * (nx + 1) + i) * 3; return [gridPos[k], gridPos[k + 1] + up, gridPos[k + 2]]; };
        const SIDE = [[0.38, 0.4, 0.34], [0.38, 0.4, 0.34], [0.72, 0.74, 0.66], [0.72, 0.74, 0.66]];
        const has = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz ? cropOf[j * nx + i] : 0;
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
            const kind = cropOf[j * nx + i]; if (!kind) continue;
            const { tall, band } = CROPS[kind], vt = 1 - band * 0.25 - 0.004, vb = vt - 0.242, vs = vb - 0.008, v0 = vs - 0.242;
            q.add(V(i, j, tall), V(i + 1, j, tall), V(i, j + 1, tall), V(i + 1, j + 1, tall), [i, vt, i + 1, vt, i, vb, i + 1, vb]);
            // (a side wherever the next square has no crop, or a different one: in shade, darkest at the foot, so that
            // it reads as plants and not as the wall of a box)
            for (const [di, dj, a, b, u] of [[0, -1, [i + 1, j], [i, j], i], [1, 0, [i + 1, j + 1], [i + 1, j], j], [0, 1, [i, j + 1], [i + 1, j + 1], i], [-1, 0, [i, j], [i, j + 1], j]]) {
                if (has(i + di, j + dj) === kind) continue;
                q.add(V(a[0], a[1], -0.4), V(b[0], b[1], -0.4), V(a[0], a[1], tall), V(b[0], b[1], tall), [u, v0, u + 1, v0, u, vs, u + 1, vs], SIDE);
            }
        }
        if (!q.empty) {
            const m = q.mesh(new THREE.MeshStandardMaterial({ map: SC.canvasTex(512, 2048, paintCrops), vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
            m.receiveShadow = true; m.userData.far = 1700; m.userData.noProbe = true; m.userData.crops = true; m.raycast = () => {}; group.add(m);   // (crops: marked for testing)
        }
    }

    // --- the grass verge along both sides of the road, and the bank down from it to the land beyond ---
    const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0xacba68); vergeMat.side = THREE.DoubleSide;
    {
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 3, c = a + 9;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }   // (the inside of a tight corner: no room for more)
            const pts = [[side * c, -7], [side * b, -1.3], [side * a, -0.07], [side * s.hw, -0.07]];
            return side > 0 ? pts : pts.reverse();
        };
        for (let i0 = 0; i0 < N; i0 += 500) {   // (in long pieces: fewer separate things for a tablet to draw)
            const g = new Geo(), i1 = Math.min(N, i0 + 500);
            for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }   // (left out of the cars' reflections: the land just beneath it is the same colour)
        }
    }

    // --- the grass terraces: broad steps up the bank beside the road, with the crowd standing along each one ---
    {
        const g = new Geo(), people = new Quads(), { out, tread, rise, steps } = TERRACE;
        for (const [from, to, side] of TERRACES) {
            const ia = T.indexAt(from), n = Math.round((((to - from) % L + L) % L) / T.ds);
            // (each end slopes up out of the ground over 24 m)
            const grow = i => Math.min(1, (i - ia) / 12, (ia + n - i) / 12);
            sweep(T, g, ia, ia + n, 2, (s, i) => {
                const w = wallOf(s, side), f = grow(i), pts = [[side * (w + out), -0.1]];
                for (let k = 0; k < steps; k++) pts.push([side * (w + out + k * tread + 0.5), (k + 1) * rise * f], [side * (w + out + (k + 1) * tread), (k + 1) * rise * f]);
                pts.push([side * (w + out + steps * tread + 4), -1.6]);
                return side > 0 ? pts.reverse() : pts;
            }, (q, d, off) => [off / 6, d / 6]);
            // the crowd: an upright strip of people along the back of each step (not on the sloping ends)
            for (let k = 0; k < steps; k++) for (let i = ia + 12; i < ia + n - 12; i += 2) {
                const a = samples[i % N], b = samples[(i + 2) % N], off = k * tread + tread * 0.72 + out, y = (k + 1) * rise, wa = wallOf(a, side) + off, wb = wallOf(b, side) + off, row = Math.floor((i - ia) / 2);
                if ((row * 7 + k * 3) % 11 < 3) continue;   // (gaps in the crowd)
                const pa = [a.p.x + a.n.x * side * wa, a.p.y + y, a.p.z + a.n.z * side * wa], pb = [b.p.x + b.n.x * side * wb, b.p.y + y, b.p.z + b.n.z * side * wb], u = ((row + k) % 4) / 4;
                people.add(pa, pb, [pa[0], pa[1] + 1.85, pa[2]], [pb[0], pb[1] + 1.85, pb[2]], [u, 0, u + 0.25, 0, u, 1, u + 0.25, 1]);
            }
        }
        const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.far = 1300; m.userData.noProbe = true; group.add(m); }
        if (!people.empty) {
            const tex = SC.canvasTex(1024, 128, (x, w, h) => {
                // people standing in a loose row, with gaps between them: legs, a summer shirt, a head and often a sun hat, in every colour
                const shirts = ['#d8362b', '#f2f2ee', '#1f4fa8', '#f0b21c', '#2c8a4a', '#f6f6f0', '#e8742a', '#fadc4a', '#c23a78', '#3aa6c8'], legs = ['#27324a', '#c9b58a', '#4a4f58', '#e8e2d2'], skin = ['#f0c8a4', '#e2b08a', '#c98f66', '#f6d8bc'];
                x.clearRect(0, 0, w, h);
                for (let px = 16; px < w - 16; px += 27 + Math.random() * 26) {
                    const tall = 96 + Math.random() * 26, top = h - tall, wide = 22 + Math.random() * 6;
                    x.fillStyle = pick(legs); x.fillRect(px - wide * 0.36, top + tall * 0.52, wide * 0.3, tall * 0.48); x.fillRect(px + wide * 0.06, top + tall * 0.52, wide * 0.3, tall * 0.48);
                    x.fillStyle = pick(shirts); x.beginPath(); x.roundRect(px - wide / 2, top + tall * 0.17, wide, tall * 0.4, 6); x.fill();
                    x.fillStyle = pick(skin); x.beginPath(); x.arc(px, top + tall * 0.09, tall * 0.085, 0, 7); x.fill();
                    if (Math.random() < 0.6) { x.fillStyle = pick(shirts); x.fillRect(px - tall * 0.12, top, tall * 0.24, tall * 0.06); }
                }
            }, true);
            const pm = people.mesh(new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide })); pm.userData.far = 700; pm.userData.noProbe = true; pm.raycast = () => {}; group.add(pm);
        }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
    const roadY = (x, z) => { const nr = T.near(x, z); return nr.i < 0 ? 0 : samples[nr.i].p.y; };
    {
        // the pit lane from the map, as far as it runs beside the start straight (it leaves the track in the last
        // corner and comes back just before the first, where the game has no room for it)
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side < 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 30, PITS.to + 20); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 30, (ia + n - i) / 45); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 9, laneMat, roadY, 0.012); lm.userData.always = true; group.add(lm); }
        // the pit building, in blocks that follow the road's gentle slope
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0xCE2939);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks are then drawn as one building)
        const pod = podiumStand('HUNGARY', ['#CE2939', '#f4f4f0', '#477050']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0xCE2939, 1100, 500);

    const props = new Quads(true), noUv = () => [0, 0, 0, 0];
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its lower end)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the paddock building: three floors of dark glass between white floors, under a wide flat roof that reaches out
    // over the pit lane side
    {
        const p = spot(HOUSE.at, -1, PITS.front + HOUSE.deep / 2), y = Math.min(at(HOUSE.at - HOUSE.len / 2).p.y, at(HOUSE.at + HOUSE.len / 2).p.y), floor = (HOUSE.tall - 0.5) / 3;
        props.box(p.x, p.z, p.heading, HOUSE.len, HOUSE.deep, y - 1.5, y + HOUSE.tall, noUv, [0.13, 0.17, 0.22], false, [0.75, 1, 0.8]);
        for (let k = 0; k <= 3; k++) props.box(p.x, p.z, p.heading, HOUSE.len + 0.5, HOUSE.deep + 0.5, y + k * floor, y + k * floor + 0.5, noUv, [0.93, 0.93, 0.92], k === 3);
        const r = spot(HOUSE.at, -1, PITS.front + HOUSE.deep / 2 - 2.5);
        props.box(r.x, r.z, r.heading, HOUSE.len + 6, HOUSE.deep + 7, y + HOUSE.tall + 0.9, y + HOUSE.tall + 1.3, noUv, [0.9, 0.9, 0.9]);
        props.box(r.x, r.z, r.heading, HOUSE.len + 5.6, HOUSE.deep + 6.6, y + HOUSE.tall + 0.7, y + HOUSE.tall + 0.88, noUv, [0.2, 0.21, 0.23]);   // (its underside, in shade)
        for (const o of [-1, 1]) for (const e of [-1, 1]) { const c = Math.cos(r.heading), sn = Math.sin(r.heading), lx = o * (HOUSE.len / 2 + 2.2), lz = e * (HOUSE.deep / 2 + 2.6); props.box(r.x + lx * c + lz * sn, r.z - lx * sn + lz * c, r.heading, 0.4, 0.4, y - 1.5, y + HOUSE.tall + 0.9, noUv, [0.8, 0.8, 0.82], false); }   // the roof's four thin posts
    }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 175; d < L + 10; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 11 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    // --- the village and the farms: pale walls and red tiled roofs, each standing on the ground where it is drawn ---
    const built = [];   // (where the buildings are: [x, z, how far to keep the trees away])
    {
        // a house: walls (carried down into the ground, for a slope), a pitched roof with its ridge along the house, a gable at each end
        const house = (x, z, hd, w, dp, tall, roofH, wall, roof) => {
            const y = ground(x, z), c = Math.cos(hd), s = Math.sin(hd), P = (lx, lz, yy) => [x + lx * c + lz * s, yy, z - lx * s + lz * c], h = w / 2 + 0.5, e = dp / 2 + 0.7, y1 = y + tall, y2 = y1 + roofH;
            props.box(x, z, hd, w, dp, y - 3, y1, noUv, wall, false, [0.8, 1, 0.86]);
            props.add(P(-h, -e, y1 - 0.3), P(h, -e, y1 - 0.3), P(-h, 0, y2), P(h, 0, y2), undefined, roof);
            props.add(P(h, e, y1 - 0.3), P(-h, e, y1 - 0.3), P(h, 0, y2), P(-h, 0, y2), undefined, roof.map(v => v * 0.8));
            for (const sx of [-1, 1]) props.add(P(sx * w / 2, -dp / 2, y1), P(sx * w / 2, dp / 2, y1), P(sx * w / 2, 0, y2 - 0.1), P(sx * w / 2, 0, y2 - 0.1), undefined, wall.map(v => v * 0.9));
            // dark windows along both long walls (two rows on a tall house)
            for (const e2 of [-1, 1]) for (let row = 0; row < (tall > 5.4 ? 2 : 1); row++) for (let k = 0, n = Math.floor(w / 3.1); k < n; k++) { const lx = (k - (n - 1) / 2) * 3.1, lz = e2 * (dp / 2 + 0.06), yy = y + 1.1 + row * 2.6; props.add(P(lx - 0.6, lz, yy), P(lx + 0.6, lz, yy), P(lx - 0.6, lz, yy + 1.3), P(lx + 0.6, lz, yy + 1.3), undefined, [0.14, 0.17, 0.22]); }
            built.push([x, z, Math.max(w, dp) / 2 + 5]);
        };
        const clearOf = (x, z, gap) => { if (fromEdge(x, z) < 40 || cropAt(x, z)) return false; const b = beside(x, z); return (!b || b.clear > gap) && !built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + 7) ** 2); };
        // the church at the top of the hill: a pale nave, and a square tower under a low red cap
        {
            const [x, z] = VILLAGE, hd = 0.5, c = Math.cos(hd), s = Math.sin(hd), tx = x - 11 * c, tz = z + 11 * s, y = ground(tx, tz), P = (lx, lz, yy) => [tx + lx * c + lz * s, yy, tz - lx * s + lz * c];
            house(x, z, hd, 17, 9, 7.5, 4.5, [0.97, 0.93, 0.8], [0.5, 0.1, 0.05]);
            props.box(tx, tz, hd, 5.2, 5.2, y - 3, y + 15, noUv, [0.97, 0.93, 0.8], false, [0.8, 1, 0.86]);
            const e = 3.1, ys = y + 15, tip = P(0, 0, ys + 5.5), cs = [[-e, -e], [e, -e], [e, e], [-e, e]];
            for (let f = 0; f < 4; f++) { const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4]; props.add(P(ax, az, ys), P(bx, bz, ys), tip, tip, undefined, f % 2 ? [0.4, 0.08, 0.05] : [0.52, 0.1, 0.05]); }
        }
        // the village's houses, gathered round the church and down the sides of the hill
        for (let tries = 0, made = 0; made < 54 && tries < 1400; tries++) {
            const a = R(0, 6.283), r = 20 + 125 * Math.sqrt(Math.random()), x = VILLAGE[0] + Math.cos(a) * r * 1.15, z = VILLAGE[1] + Math.sin(a) * r * 0.9;
            if (!clearOf(x, z, 45)) continue;
            house(x, z, Math.round(R(-2, 2)) * 0.4 + 0.5, R(8, 12), R(6.5, 8.5), R(3.2, 4.8), R(2.8, 3.8), pick(WALLS), pick(ROOFS)); made++;
        }
        // the farms: a low farmhouse, and a long barn beside it
        for (const [x, z, hd] of FARMS) {
            if (!clearOf(x, z, 45)) continue;
            house(x, z, hd, 14, 8.5, 4.2, 3.6, pick(WALLS), pick(ROOFS));
            const bx = x + Math.cos(hd + 1.2) * 21, bz = z - Math.sin(hd + 1.2) * 21;
            if (clearOf(bx, bz, 45)) house(bx, bz, hd + 1.57, 22, 10.5, 4.8, 4.4, pick(BARNS), pick(ROOFS));
        }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(d, PITS.from - 10, PITS.to + 40) || !!terraceAt(d, side, 12) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE TREES: oak and acacia woods in patches over the hills, a few along the barriers, and open grass in between
    // =================================================================
    {
        const trees = [], bushes = [], want = Math.round(6400 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            if (cropAt(x, z) || built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (terraceAt(b.s.d, b.side, 14) && b.clear < terraceDeep + 9) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            return !nearLane(x, z);
        };
        // first, the trees along the edge of the woods: two or three deep behind the barriers, wherever a wood comes down to the road
        for (let d = 0; d < L && trees.length < want * 0.3; d += 5.2 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(24, 52) : R(10, 24))), 0), w = woods(p.x, p.z);
            if (w < 0.3 || infield(p.x, p.z) || !free(p.x, p.z, 9)) continue;
            trees.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(0.8, 1.35), shadow: k === 0, shade: 0.9 });
        }
        // a ring of trees round the village, and a few among its houses
        for (let k = 0; k < 260 * dens / 0.75; k++) {
            const a = R(0, 6.283), r = R(30, 250), x = VILLAGE[0] + Math.cos(a) * r * 1.15, z = VILLAGE[1] + Math.sin(a) * r * 0.9;
            if (r < 190 && Math.random() < 0.6 || !free(x, z, 30)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(0.7, 1.2), shadow: false, shade: 0.92 });
        }
        // then the woods themselves, and a tree or two standing alone out in the grass
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.035 || infield(x, z) && Math.random() < 0.8) continue;                 // (a clump or two inside the lap, no more)
            const b = beside(x, z);
            if (b && (b.dist < 40 || Math.random() > smooth(560, 160, b.dist)) || !free(x, z, 9)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(0.8, 1.45), shadow: false, shade: 0.82 + 0.18 * (1 - w) });
        }
        // a row of low bushes here and there behind the barriers
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.12 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(8, 13)), 0); if (free(p.x, p.z, 7)) bushes.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.05, size: R(0.8, 1.2), shadow: false }); } }
        SC.plantTrees(ctx, trees, [['round', 0.6], ['slim', 0.28], ['bush_a', 0.12]]);
        const before = group.children.length;
        SC.plantTrees(ctx, bushes, SC.TREE_MIX.hedge, false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (the bushes and the trees' shadows are left out of the cars' reflections)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + bushes.length;
    }
    return { update() {} };
}

// The crops' picture, in four bands from the top: sunflowers from above, sunflowers from the side, maize from above,
// maize from the side. It repeats from left to right (12 m of field to one picture's width); each band is drawn so
// that its own left and right edges join, and the two seen from above also join top to bottom.
function paintCrops(x, W, H) {
    let seed = 20261209; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // (its own dice, so the fields are the same every time)
    const B = H / 4;
    const band = (n, draw) => { x.save(); x.beginPath(); x.rect(0, n * B, W, B); x.clip(); x.translate(0, n * B); draw(); x.restore(); };
    // draws something at (px, py) and again wherever it hangs over an edge (round: top and bottom as well as the sides)
    const lap = (px, py, round, f) => { for (const ox of [-W, 0, W]) for (const oy of round ? [-B, 0, B] : [0]) { x.save(); x.translate(px + ox, py + oy); f(); x.restore(); } };
    const blob = (rx, ry, col, turn = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, rx, ry, turn, 0, 7); x.fill(); };
    // sunflowers from above: rows of yellow heads with dark middles over green leaves
    band(0, () => {
        x.fillStyle = '#42692a'; x.fillRect(0, 0, W, B);
        for (let i = 0; i < 700; i++) { const px = rnd() * W, py = rnd() * B, t = rnd(), a = rnd() * 3; lap(px, py, true, () => blob(7 + t * 8, 4 + t * 4, t < 0.5 ? '#35561f' : '#57833a', a)); }
        for (let row = 0; row < 16; row++) for (let px = rnd() * 12; px < W; px += 19 + rnd() * 8) {
            const py = (row + 0.5) * B / 16 + (rnd() - 0.5) * 9, r = 7.5 + rnd() * 3, gold = rnd() < 0.3 ? '#ffd83a' : '#f7c313';
            lap(px, py, true, () => { blob(r, r, '#e2a90c'); blob(r * 0.9, r * 0.9, gold); blob(r * 0.42, r * 0.42, '#553510'); blob(r * 0.2, r * 0.2, '#75501c'); });
        }
    });
    // sunflowers from the side: stems and broad leaves below, the heads in a thick row along the top
    band(1, () => {
        const g = x.createLinearGradient(0, 0, 0, B); g.addColorStop(0, '#4c7a2e'); g.addColorStop(1, '#213a16'); x.fillStyle = g; x.fillRect(0, 0, W, B);
        for (let i = 0; i < 90; i++) { const px = rnd() * W; x.fillStyle = rnd() < 0.5 ? '#5d8c3a' : '#3d6426'; lap(px, 0, false, () => x.fillRect(-1.2, B * 0.1, 2.4, B * 0.9)); }
        for (let i = 0; i < 420; i++) { const px = rnd() * W, py = B * (0.2 + rnd() * 0.8), t = rnd(), sh = 1 - 0.5 * py / B; lap(px, py, false, () => blob(5 + t * 4, 22 + t * 30, `rgb(${Math.round(84 * sh)},${Math.round(136 * sh)},${Math.round(56 * sh)})`, (rnd() - 0.5) * 0.25)); }
        for (let i = 0; i < 150; i++) {
            const px = rnd() * W, deep = rnd(), py = B * (0.05 + deep * 0.3), r = 5 + (1 - deep) * 2.5 + rnd() * 1.5, dim = 1 - deep * 0.35;
            lap(px, py, false, () => { blob(r, r * 6.2, `rgb(${Math.round(226 * dim)},${Math.round(169 * dim)},12)`); blob(r * 0.88, r * 5.6, `rgb(${Math.round(250 * dim)},${Math.round(200 * dim)},24)`); blob(r * 0.4, r * 2.6, '#553510'); });
        }
    });
    // maize from above: close green rows, with the pale tassels showing
    band(2, () => {
        x.fillStyle = '#35591f'; x.fillRect(0, 0, W, B);
        for (let row = 0; row < 16; row++) { x.fillStyle = 'rgba(28,54,20,0.55)'; x.fillRect(0, row * B / 16, W, 7); }
        for (let i = 0; i < 1500; i++) { const px = rnd() * W, row = Math.floor(rnd() * 16), py = (row + 0.56) * B / 16 + (rnd() - 0.5) * 12, t = rnd(), a = (rnd() - 0.5) * 2.4; lap(px, py, true, () => blob(9 + t * 7, 2.2 + t * 1.6, t < 0.4 ? '#2c5019' : t < 0.8 ? '#467528' : '#5b8c34', a)); }
        for (let i = 0; i < 420; i++) { const px = rnd() * W, row = Math.floor(rnd() * 16), py = (row + 0.56) * B / 16 + (rnd() - 0.5) * 6; lap(px, py, true, () => blob(2.4, 2.4, '#b9ad6e')); }
    });
    // maize from the side: tall stalks, long hanging leaves, tassels along the top
    band(3, () => {
        const g = x.createLinearGradient(0, 0, 0, B); g.addColorStop(0, '#5a8a34'); g.addColorStop(1, '#1f3a16'); x.fillStyle = g; x.fillRect(0, 0, W, B);
        for (let i = 0; i < 130; i++) { const px = rnd() * W; x.fillStyle = rnd() < 0.5 ? '#6c9c40' : '#47742a'; lap(px, 0, false, () => x.fillRect(-1.1, B * 0.05, 2.2, B * 0.95)); }
        for (let i = 0; i < 520; i++) { const px = rnd() * W, py = B * (0.1 + rnd() * 0.9), t = rnd(), sh = 1 - 0.55 * py / B; lap(px, py, false, () => blob(2.6 + t * 1.6, 34 + t * 44, `rgb(${Math.round(104 * sh)},${Math.round(160 * sh)},${Math.round(62 * sh)})`, (rnd() - 0.5) * 0.12)); }
        for (let i = 0; i < 170; i++) { const px = rnd() * W, py = B * (0.01 + rnd() * 0.07); lap(px, py, false, () => blob(1.8, 20, '#d6ca86')); }
    });
}
