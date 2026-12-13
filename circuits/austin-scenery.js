// Formula for Victory: what stands around Austin's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a big modern circuit on rolling ranch land in the Texas hill country, on a
// bright, warm autumn day. Dry golden grass with pale limestone showing through, live oaks and mesquite scattered
// over it, prickly pear, column cactus and yucca, cattle fences, and a red barn with its silo and wind pump away to the
// south-east. Grandstands on the hilltop at Turn 1, along the main straight and close round The Stadium; a long pit
// building with a control tower; a tall, slim white observation tower with a red canopy sweeping down its back to
// the stage of an open-air theatre, inside the long right of Turns 16 to 18; big car parks, full of cars in rows,
// well away from the track; and wide asphalt run-off painted in bold red, white and blue stripes.
// The ground is one grid of points that follows the road's heights (see hungary-scenery.js and barcelona-scenery.js,
// which work the same way: here the grass and the pale gravel of the car parks are two meshes that share those
// points); close to the road it is always a little below it, and a strip of verge along both sides of the road
// covers the join.
// Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep, KERB_W } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const RED = 0xB22234, BLUE = 0x24408E;
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour]
const STANDS = [
    [5380, -1, 70, 12, 3.5, BLUE], [5455, -1, 70, 12, 3.5, BLUE], [32, -1, 70, 12, 3.5, BLUE], [107, -1, 70, 12, 3.5, BLUE], [182, -1, 70, 12, 3.5, BLUE], [257, -1, 70, 12, 3.5, BLUE],   // the main grandstand, opposite the pits
    [476, -1, 44, 10, 4, RED], [522, -1, 50, 10, 4, RED], [566, -1, 44, 10, 4, RED],   // on the hilltop, round the outside of Turn 1
    [785, 1, 50, 8, 4, BLUE],                                                     // the outside of Turn 2, on the way down
    [1238, -1, 50, 8, 4, RED],                                                    // The Esses
    [2460, -1, 50, 8, 4, BLUE],                                                   // the Turn 11 hairpin
    [3598, -1, 50, 10, 4, RED], [3650, -1, 44, 10, 4, RED],                       // round the outside of Turn 12
    [3768, 1, 70, 10, 4, BLUE], [3815, -1, 50, 8, 4, BLUE],                       // The Stadium: both sides of the short straight
    [3884, 1, 44, 8, 4, RED], [3978, 1, 50, 8, 4, RED],                           // Turns 13 and 14
    [4166, -1, 44, 10, 4, BLUE],                                                  // Turn 15
    [4430, 1, 60, 8, 4, RED], [4592, 1, 60, 8, 4, RED],                           // the long right of Turns 16 to 18
    [4926, -1, 50, 8, 4, BLUE],                                                   // Turn 19
    [5216, -1, 44, 8, 4, RED]                                                     // the last corner
];
const BRAKING = [440, 2400, 3600];                                                // the big stops: Turns 1, 11 and 12
const PITS = { from: 5285, to: 215, front: 27, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the left of the main straight
const CONTROL = { at: 49, wide: 9, tall: 27 };                                    // the control tower, at the far end of the garages
// the observation tower, inside the long right of Turns 16 to 18: where round the lap it stands opposite, how far beyond
// the wall, and how tall it is. The open-air theatre lies beyond it, further from the road.
const TOWER = { at: 4520, out: 92, tall: 75 };
const THEATRE = { stage: 31, inner: 16, steps: 10, tread: 6, rise: 0.45, half: 0.92 };
// the ranch, south-east of The Esses: [x, z] of its barn, on the map (metres), and smaller farmsteads further out: [x, z, which way the house faces]
const RANCH = [170, 175], STEADS = [[-640, -600, 0.3], [840, 140, 1.2], [40, 660, 0.5], [760, -760, 2.0]];
// the car parks: [x from, x to, z from, z to] on the map. Each is cut into blocks of BW by BD squares of the ground's
// grid with a strip of grass between them
const PARKS = [[-70, 500, -730, -440], [-900, -470, 380, 720], [-1200, -990, -250, 170]];
const BW = 11, BD = 8, FG = 24;
const CELL = 12, MARGIN = 360, VERGE = 2, DROP = 0.14;
const GLASS = [0.1, 0.13, 0.17], STONE = [0.8, 0.77, 0.69], WOOD = [0.36, 0.3, 0.24], WHITE = [0.93, 0.94, 0.95], CANOPY = [0.8, 0.1, 0.09];
const PAINTS = [[0.93, 0.93, 0.93], [0.93, 0.93, 0.93], [0.93, 0.93, 0.93], [0.72, 0.74, 0.76], [0.72, 0.74, 0.76], [0.1, 0.1, 0.11], [0.1, 0.1, 0.11], [0.36, 0.38, 0.4], [0.62, 0.08, 0.07], [0.1, 0.2, 0.46], [0.74, 0.68, 0.54], [0.16, 0.3, 0.2]];

export function austinScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    PITS.groups = [L - 204, L - 154, L - 104, L - 54, -4];
    // where the tower stands, which way the theatre lies from it (away from the road), and the level ground they share
    const tw = (() => { const s = at(TOWER.at), o = s.wr + TOWER.out; return { x: s.p.x - s.n.x * o, z: s.p.z - s.n.z * o, ax: -s.n.x, az: -s.n.z, y: s.p.y - 0.4 }; })();
    const PAD = { x: tw.x + tw.ax * 52, z: tw.z + tw.az * 52, flat: 88, edge: 135 };
    // =================================================================
    //  THE LIE OF THE LAND
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const flatBeyond = (s, side) => {
        if (side > 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wl + 17);
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 16 : VERGE + 17;
    };
    // the country round about: broad, low swells of ranch land that roll every way and level off towards the horizon
    const hills = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0041 + 1.1) * Math.cos(z * 0.0046 + 0.7) + 0.2 * Math.sin(x * 0.0079 - z * 0.0093 + 2.4);
    const country = (x, z) => 7 + (22 * hills(x, z) - 9) * smooth(0, 280, fromEdge(x, z));
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next (so the
    // hill at Turn 1 is a real hill, and the land falls away from it on every side); away from them it becomes the
    // rolling country; the tower and the theatre stand on level ground of their own; beside a road it is level with
    // that road (a touch below it); and where one road runs lower than another close by, the lower one wins.
    function land(x, z, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), base = sy / sw;
        let y = base + (country(x, z) - base) * smooth(80, 380, dist);
        const pd = Math.hypot(x - PAD.x, z - PAD.z); if (pd < PAD.edge) y += (tw.y - y) * smooth(PAD.edge, PAD.flat, pd);
        let near = null, nd = Infinity, low = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < low) low = r.p.y;
        });
        if (near && nd < 30) y = near.p.y - DROP + (y - near.p.y + DROP) * smooth(0, 30, nd);
        if (low - DROP < y) y = low - DROP;
        if (info) { info.dist = dist; info.road = nd; info.pad = pd; }
        return y;
    }
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    // is a spot inside the lap?
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };

    let gridPos = null;
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);
    // (0 open grass, 1 a thick clump of oaks) and (0 grass, 1 bare pale limestone)
    const woods = (x, z) => { const n = 0.5 + 0.5 * Math.sin(x * 0.0087 + 0.6) * Math.sin(z * 0.0091 + 2.2) + 0.25 * Math.sin((x + z) * 0.017 + 1); return smooth(0.6, 0.84, n); };
    const rocky = (x, z) => smooth(0.5, 0.8, 0.5 + 0.5 * Math.sin(x * 0.019 + 1.6 * Math.sin(z * 0.013 + 0.4)) * Math.cos(z * 0.017 - 1.1));
    const inPark = (x, z) => PARKS.some(([xa, xb, za, zb]) => x >= xa && x <= xb && z >= za && z <= zb);
    const nearFarm = (x, z, r) => (x - RANCH[0]) ** 2 + (z - RANCH[1]) ** 2 < (r + 60) ** 2 || STEADS.some(([fx, fz]) => (fx - x) ** 2 + (fz - z) ** 2 < r * r);
    const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    // which squares of the grid are car park, and the car parks themselves: [first column, first row, last column, last row]
    const lotOf = new Uint8Array(nx * nz), lots = [];
    const lotAt = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : lotOf[j * nx + i]; };
    const open = new Uint8Array((nx + 1) * (nz + 1));
    // --- the land itself: dry golden grass in long uneven bands, greener in the hollows, pale where the limestone
    // shows, darker under the oaks; and the car parks, which are pale gravel. Two meshes that share one set of
    // corners: every square of the grid belongs to one or the other ---
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), grit = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), info = {};
        const parked = new Uint8Array((nx + 1) * (nz + 1));
        const c = new THREE.Color(), gold = new THREE.Color(1.2, 1.1, 0.7), straw = new THREE.Color(1.3, 1.24, 1.0), green = new THREE.Color(0.72, 0.94, 0.5), lime = new THREE.Color(1.75, 1.68, 1.5), shade = new THREE.Color(0.6, 0.7, 0.42);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i, w = woods(x, z), inside = infield(x, z);
            c.copy(straw).lerp(gold, smooth(0.3, 0.7, 0.5 + 0.5 * Math.sin(x * 0.012 - z * 0.017 + 2 * Math.sin(z * 0.0047)))).lerp(green, 0.75 * smooth(0.5, 0.85, 0.5 + 0.5 * Math.sin(x * 0.0063 + 2.1) * Math.sin(z * 0.0071 + 0.3) + 0.2 * Math.sin(x * 0.021 + z * 0.016)))
                .lerp(lime, rocky(x, z) * 0.8 * smooth(14, 40, info.road)).lerp(shade, w * (inside ? 0.3 : 0.6) * smooth(16, 60, info.road));
            c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.03);
            if (!inside && info.road > 62 && fromEdge(x, z) > 40 && inPark(x, z) && !nearFarm(x, z, 70)) parked[k] = 1;
            if (!inside && info.road > 50 && fromEdge(x, z) > 24 && info.pad > PAD.edge && !inPark(x, z) && !nearFarm(x, z, 80)) open[k] = 1;
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
        }
        // Each car park is a clean rectangle: where the ground that can be parked on stops short of a block of the grid
        // (near the road, or at the edge of its field) the car park shrinks to the biggest rectangle that still fits,
        // or goes if that is too small. So no car park has a stepped edge.
        const ok = (i, j) => { const k = j * (nx + 1) + i; return parked[k] && parked[k + 1] && parked[k + nx + 1] && parked[k + nx + 2]; };
        for (let bj = 0; bj * BD < nz; bj++) for (let bi = 0; bi * BW < nx; bi++) {
            const ia = bi * BW, ja = bj * BD, iw = Math.min(BW - 1, nx - ia), jd = Math.min(BD - 1, nz - ja);
            const up = new Array(iw).fill(0); let best = null, area = 0;
            for (let b = 0; b < jd; b++) {
                for (let a = 0; a < iw; a++) up[a] = ok(ia + a, ja + b) ? up[a] + 1 : 0;
                for (let a = 0; a < iw; a++) { let h = Infinity; for (let e = a; e < iw && up[e]; e++) { h = Math.min(h, up[e]); const wd = e - a + 1; if (wd >= 5 && h >= 4 && wd * h > area) { area = wd * h; best = [ia + a, ja + b - h + 1, ia + e, ja + b]; } } }
            }
            if (!best) continue;
            const [ci0, cj0, ci1, cj1] = best;
            for (let j = cj0; j <= cj1 + 1; j++) for (let i = ci0; i <= ci1 + 1; i++) { const k = j * (nx + 1) + i, v = 0.9 + 0.06 * dice(i + 0.5, j + 0.5); grit[k * 3] = v; grit[k * 3 + 1] = v * 0.98; grit[k * 3 + 2] = v * 0.93; }
            for (let j = cj0; j <= cj1; j++) for (let i = ci0; i <= ci1; i++) lotOf[j * nx + i] = 1;
            lots.push(best);
        }
        const grassIdx = [], lotIdx = [];
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; (lotOf[j * nx + i] ? lotIdx : grassIdx).push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
        const corners = new THREE.BufferAttribute(pos, 3), uvs = new THREE.BufferAttribute(uv, 2);
        for (const [index, colours, photo, tint] of [[grassIdx, col, 'leafy_grass', 0xcdbf94], [lotIdx, grit, 'coast_sand_01', 0xf2efe8]]) {
            if (!index.length) continue;
            const g = new THREE.BufferGeometry(); g.setAttribute('position', corners); g.setAttribute('color', new THREE.BufferAttribute(colours, 3)); g.setAttribute('uv', uvs);
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1)); g.computeVertexNormals();
            const mat = SC.photoMat(photo, 1, 1, tint); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.grid = [nx, nz]; group.add(m);
        }
        // beyond the edge of that mesh the country carries on out into the haze, level, at the height it has at each
        // point along the edge
        const q = new Quads(true), far = 3600, tint = new THREE.Color(0xcdbf94).multiplyScalar(0.8);
        const P = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = () => [1.22 * tint.r, 1.08 * tint.g, 0.8 * tint.b];
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1), ca = C(), cb = C(); q.add(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], undefined, [ca, cb, ca, cb]); };
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, 0, -1); out(i, nz, i + 1, nz, 0, 1); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, dz] of [[0, 0, -1, -1], [nx, 0, 1, -1], [0, nz, -1, 1], [nx, nz, 1, 1]]) { const a = P(i, j); q.add(a, [a[0] + dx * far, a[1], a[2]], [a[0], a[1], a[2] + dz * far], [a[0] + dx * far, a[1], a[2] + dz * far], undefined, C()); }
        const fm = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); fm.userData.always = true; fm.userData.noProbe = true; group.add(fm);
    }

    // --- the verge along both sides of the road (kept watered, so a little greener than the land), and the bank down
    // from it to the land beyond ---
    const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0xb9b56c); vergeMat.side = THREE.DoubleSide;
    {
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 3, c = a + 9;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }
            const pts = [[side * c, -7], [side * b, -1.3], [side * a, -0.07], [side * s.hw, -0.07]];
            return side > 0 ? pts : pts.reverse();
        };
        for (let i0 = 0; i0 < N; i0 += 500) {
            const g = new Geo(), i1 = Math.min(N, i0 + 500);
            for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
        }
    }

    // --- the painted run-off: every asphalt apron is painted in bold bands of red, white and blue that run along
    // beside the road, from just beyond the kerb to just short of the wall. Paint only: it lies a hair above the
    // asphalt the track itself lays there, and changes nothing about how that asphalt drives ---
    {
        const g = new Geo(), BAND = 7.2;
        for (const side of [1, -1]) sweep(T, g, 0, N, 1, s => {
            const o = side > 0 ? s.L : s.R, a = s.hw + KERB_W + 0.35, b = wallOf(s, side) - (o.tyres ? 1.3 : 0.75);
            if (o.surface !== 'asphalt' || b - a < 2.5) return null;
            return side > 0 ? [[b, 0.011], [a, 0.011]] : [[-a, 0.011], [-b, 0.011]];
        }, (q, d, off) => [(Math.abs(off)) / BAND, d / 14.4]);
        const tex = SC.canvasTex(256, 512, (x, w, h) => {
            // across the picture: red, white, blue, white (one band of each: 7.2 m in all); worn and dusty, with tyre rubber dragged along it
            const bands = [['#c2282d', 0, 0.34], ['#eeece6', 0.34, 0.5], ['#27448f', 0.5, 0.84], ['#eeece6', 0.84, 1]];
            for (const [fill, a, b] of bands) { x.fillStyle = fill; x.fillRect(Math.round(a * w), 0, Math.round((b - a) * w) + 1, h); }
            for (let i = 0; i < 2600; i++) { const v = Math.random() < 0.5 ? 255 : 30; x.fillStyle = `rgba(${v},${v},${v},${0.03 + Math.random() * 0.06})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 2 + Math.random() * 12); }
            for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(20,20,22,${0.05 + Math.random() * 0.09})`; const px = Math.random() * w; x.fillRect(px, 0, 2 + Math.random() * 5, h); }
        });
        const m = g.mesh(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1.5 }));
        if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.stripes = true; m.raycast = () => {}; group.add(m); }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
    const roadY = (x, z) => { const nr = T.near(x, z); return nr.i < 0 ? 0 : samples[nr.i].p.y; };
    {
        // the pit lane from the map, as far as it runs beside the main straight (it leaves the track before the last
        // corner and comes back half-way up the hill, where the game has no room for it)
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side > 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 20, PITS.to + 20); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 30, (ia + n - i) / 45); return [[s.wl + 0.25 + (PITS.deep - s.wl) * ramp, -0.04], [s.wl + 0.25, -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 6, laneMat, roadY, 0.012); lm.userData.always = true; group.add(lm); }
        // the pit building, in blocks that step up the road's gentle slope
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, 1, RED);
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, 1));
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));
        const pod = podiumStand('AUSTIN', ['#B22234', '#f4f4f0', '#3C3B6E']);
        SC.placeBeside(ctx, pod, -9, PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, BLUE, 900, 500);

    const props = new Quads(true), far = new Quads(true), noUv = () => [0, 0, 0, 0];
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its lower end)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 5, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the control tower at the far end of the garages: a slim shaft of dark glass between pale floors, a wider look-out
    // room at the top with windows all round, and a mast on its roof
    {
        const p = spot(CONTROL.at, 1, PITS.front + CONTROL.wide / 2 + 1), y = at(CONTROL.at).p.y, w = CONTROL.wide, top = y + CONTROL.tall;
        props.box(p.x, p.z, p.heading, w, w, y - 1.5, top, noUv, [0.15, 0.19, 0.25], false, [0.8, 1, 0.82]);
        for (let yy = y + 3.4; yy < top - 1; yy += 3.4) props.box(p.x, p.z, p.heading, w + 0.4, w + 0.4, yy, yy + 0.45, noUv, [0.93, 0.93, 0.91], false);
        for (const o of [-1, 1]) for (const e of [-1, 1]) { const c = Math.cos(p.heading), sn = Math.sin(p.heading), lx = o * (w / 2 + 0.1), lz = e * (w / 2 + 0.1); props.box(p.x + lx * c + lz * sn, p.z - lx * sn + lz * c, p.heading, 0.9, 0.9, y - 1.5, top, noUv, [0.9, 0.9, 0.88], false); }
        props.box(p.x, p.z, p.heading, w + 5.4, w + 5.4, top, top + 0.5, noUv, [0.93, 0.93, 0.91]);
        props.box(p.x, p.z, p.heading, w + 4.6, w + 4.6, top + 0.5, top + 3.9, noUv, [0.1, 0.14, 0.2], false, [0.9, 1, 0.82]);
        props.box(p.x, p.z, p.heading, w + 6.4, w + 6.4, top + 3.9, top + 4.4, noUv, [0.7, 0.12, 0.12]);
        props.box(p.x, p.z, p.heading, w + 6, w + 6, top + 3.7, top + 3.9, noUv, [0.22, 0.23, 0.25], false);
        props.box(p.x, p.z, p.heading, 2.6, 2.6, top + 4.4, top + 6, noUv, [0.8, 0.8, 0.8]);
        props.box(p.x, p.z, p.heading, 0.3, 0.3, top + 6, top + 12.5, noUv, [0.85, 0.85, 0.86]);
    }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 225; d < L + 10; d += R(12, 17)) { const p = spot(d, 1, PITS.front + 14.3 + 11 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }

    // =================================================================
    //  THE TOWER AND THE OPEN-AIR THEATRE
    // =================================================================
    // The tower: a slim lift shaft inside a ring of eight white steel tubes, with a landing every seven metres, a
    // glass look-out room near the top and a mast above it. Down its back sweeps a canopy of red tubes, close against
    // the shaft high up and flaring out at the bottom into a roof over the theatre's stage. The theatre is a fan of
    // broad lawn terraces, each a step higher than the last, with pale stone walls between them.
    const builtOn = [];
    {
        const q = new Quads(true), { x: tx, z: tz, y: y0, ax, az } = tw, H = TOWER.tall, hd = Math.atan2(-az, ax), nxp = az, nzp = -ax;
        q.box(tx, tz, hd, 4.2, 4.2, y0 - 2, y0 + H - 7, noUv, [0.74, 0.79, 0.84], false, [0.82, 1, 0.84]);
        for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; q.box(tx + Math.cos(a) * 5.2, tz + Math.sin(a) * 5.2, hd, 0.5, 0.5, y0 - 2, y0 + H - 6, noUv, WHITE, false, [0.86, 1, 0.84]); }
        for (let yy = y0 + 7; yy < y0 + H - 12; yy += 7) for (const turn of [0, Math.PI / 4]) q.box(tx, tz, hd + turn, 9.9, 9.9, yy, yy + 0.3, noUv, WHITE);
        for (const turn of [0, Math.PI / 4]) {
            q.box(tx, tz, hd + turn, 12.4, 12.4, y0 + H - 10.6, y0 + H - 10, noUv, WHITE);
            q.box(tx, tz, hd + turn, 11, 11, y0 + H - 10, y0 + H - 6.8, noUv, [0.16, 0.24, 0.33], false, [0.9, 1, 0.84]);
            q.box(tx, tz, hd + turn, 13, 13, y0 + H - 6.8, y0 + H - 6.3, noUv, WHITE);
        }
        q.box(tx, tz, hd, 2.4, 2.4, y0 + H - 6.3, y0 + H - 4, noUv, [0.82, 0.83, 0.85]);
        q.box(tx, tz, hd, 0.36, 0.36, y0 + H - 4, y0 + H, noUv, [0.86, 0.86, 0.87]);
        // the red canopy: nine ribs fanned out towards the theatre. t runs from the top of a rib (0) to its foot (1)
        const RIBS = 9, SEG = 14, FAN = 0.95, rib = (k, t) => { const a = (k / (RIBS - 1) - 0.5) * 2 * FAN * (0.35 + 0.65 * t), out = 6.2 + 29 * Math.pow(t, 3.1), dx = Math.cos(a) * ax + Math.sin(a) * nxp, dz = Math.cos(a) * az + Math.sin(a) * nzp; return [tx + dx * out, y0 + H - 4.5 - (H - 15.5) * Math.pow(t, 0.82), tz + dz * out, dx, dz]; };
        for (let k = 0; k < RIBS; k++) for (let j = 0; j < SEG; j++) {
            const a = rib(k, j / SEG), b = rib(k, (j + 1) / SEG), wd = 0.42, sx = -a[4] * wd, sz = a[3] * wd;
            q.add([a[0] - sx, a[1], a[2] - sz], [a[0] + sx, a[1], a[2] + sz], [b[0] - sx, b[1], b[2] - sz], [b[0] + sx, b[1], b[2] + sz], undefined, CANOPY);
            q.add([a[0], a[1] - wd, a[2]], [a[0], a[1] + wd, a[2]], [b[0], b[1] - wd, b[2]], [b[0], b[1] + wd, b[2]], undefined, CANOPY.map(v => v * 0.82));
            // (from two thirds of the way down, the ribs are joined into one sweeping roof)
            if (k < RIBS - 1 && j / SEG >= 0.62) { const c = rib(k + 1, j / SEG), e = rib(k + 1, (j + 1) / SEG), tone = CANOPY.map(v => v * (0.86 + 0.14 * (k % 2))); q.add([a[0], a[1], a[2]], [c[0], c[1], c[2]], [b[0], b[1], b[2]], [e[0], e[1], e[2]], undefined, tone); }
        }
        // the stage under the canopy: a dark deck with a back wall, and four slim masts that hold the canopy's edge up
        const S = THEATRE, sx = tx + ax * S.stage, sz = tz + az * S.stage;
        q.box(sx, sz, hd, 13, 34, y0 - 2, y0 + 1.3, noUv, [0.17, 0.18, 0.21], true, [0.8, 1, 0.86]);
        q.box(sx - ax * 6, sz - az * 6, hd, 0.6, 30, y0 + 1.3, y0 + 7.5, noUv, [0.13, 0.14, 0.17], true, [0.85, 1, 0.9]);
        for (const e of [-15.5, -5.5, 5.5, 15.5]) q.box(sx + ax * 5.6 + nxp * e, sz + az * 5.6 + nzp * e, hd, 0.4, 0.4, y0 - 1, y0 + 12.5, noUv, WHITE, false);
        // the lawn terraces: rings of a fan, centred on the front of the stage, each ring a step higher
        const cx = sx + ax * 4, cz = sz + az * 4, ARC = 14, pt = (r, a, y) => [cx + (Math.cos(a) * ax + Math.sin(a) * nxp) * r, y, cz + (Math.cos(a) * az + Math.sin(a) * nzp) * r];
        const lawnA = [0.17, 0.27, 0.08], lawnB = [0.2, 0.3, 0.09];
        for (let k = 0; k < S.steps; k++) {
            const r0 = S.inner + k * S.tread, r1 = r0 + S.tread, y = y0 + 0.05 + k * S.rise, yb = k ? y - S.rise : y0 - 1;
            for (let j = 0; j < ARC; j++) {
                const a0 = (j / ARC - 0.5) * 2 * S.half, a1 = ((j + 1) / ARC - 0.5) * 2 * S.half;
                q.add(pt(r0, a1, y), pt(r0, a0, y), pt(r1, a1, y), pt(r1, a0, y), undefined, k % 2 ? lawnA : lawnB);
                q.add(pt(r0, a1, yb), pt(r0, a0, yb), pt(r0, a1, y), pt(r0, a0, y), undefined, STONE.map(v => v * 0.9));
                if (k === S.steps - 1) q.add(pt(r1, a0, y0 - 2.5), pt(r1, a1, y0 - 2.5), pt(r1, a0, y), pt(r1, a1, y), undefined, STONE.map(v => v * 0.92));
            }
            for (const e of [-1, 1]) q.add(pt(r0, e * S.half, y0 - 2.5), pt(r1, e * S.half, y0 - 2.5), pt(r0, e * S.half, y), pt(r1, e * S.half, y), undefined, STONE.map(v => v * 0.86));
        }
        const m = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 2600; m.userData.noProbe = true; m.userData.tower = true; group.add(m);
        builtOn.push([tx, tz, 16], [cx + ax * 40, cz + az * 40, 62]);
    }

    // =================================================================
    //  THE RANCH, THE FENCES, THE ROCKS AND THE CAR PARKS (all one thing to draw, with the parked cars apart)
    // =================================================================
    {
        // a building: walls (carried down into the ground, for a slope), a pitched roof with its ridge along it, a gable at each end
        const house = (x, z, hd, w, dp, tall, roofH, wall, roof, windows = true) => {
            const y = ground(x, z), c = Math.cos(hd), s = Math.sin(hd), P = (lx, lz, yy) => [x + lx * c + lz * s, yy, z - lx * s + lz * c], h = w / 2 + 0.5, e = dp / 2 + 0.7, y1 = y + tall, y2 = y1 + roofH;
            far.box(x, z, hd, w, dp, y - 3, y1, noUv, wall, false, [0.8, 1, 0.86]);
            far.add(P(-h, -e, y1 - 0.3), P(h, -e, y1 - 0.3), P(-h, 0, y2), P(h, 0, y2), undefined, roof);
            far.add(P(h, e, y1 - 0.3), P(-h, e, y1 - 0.3), P(h, 0, y2), P(-h, 0, y2), undefined, roof.map(v => v * 0.8));
            for (const sx of [-1, 1]) far.add(P(sx * w / 2, -dp / 2, y1), P(sx * w / 2, dp / 2, y1), P(sx * w / 2, 0, y2 - 0.1), P(sx * w / 2, 0, y2 - 0.1), undefined, wall.map(v => v * 0.9));
            if (windows) for (const e2 of [-1, 1]) for (let k = 0, n = Math.floor(w / 3.1); k < n; k++) { const lx = (k - (n - 1) / 2) * 3.1, lz = e2 * (dp / 2 + 0.06), yy = y + 1.1; far.add(P(lx - 0.6, lz, yy), P(lx + 0.6, lz, yy), P(lx - 0.6, lz, yy + 1.3), P(lx + 0.6, lz, yy + 1.3), undefined, [0.14, 0.17, 0.22]); }
            builtOn.push([x, z, Math.max(w, dp) / 2 + 5]);
            return { y, P };
        };
        const TIN = [[0.74, 0.76, 0.77], [0.66, 0.68, 0.7], [0.52, 0.2, 0.14], [0.36, 0.44, 0.38]], WALLS = [[0.94, 0.93, 0.88], [0.9, 0.86, 0.76], [0.84, 0.8, 0.7], [0.96, 0.95, 0.93]];
        const clearOf = (x, z, gap) => { if (fromEdge(x, z) < 40 || lotAt(x, z)) return false; const b = beside(x, z); return (!b || b.clear > gap) && !builtOn.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + 7) ** 2); };
        // the barn: tall red walls, a pale tin roof, a big white-framed door in the end that faces the track
        const [bx, bz] = RANCH, bhd = 0.5;
        {
            const { y, P } = house(bx, bz, bhd, 26, 13, 7.2, 5.4, [0.6, 0.13, 0.1], TIN[0], false);
            for (const e of [-1, 1]) { const lx = e * 13.07; far.add(P(lx, -3.2, y), P(lx, 3.2, y), P(lx, -3.2, y + 5.2), P(lx, 3.2, y + 5.2), undefined, [0.93, 0.92, 0.88]); far.add(P(lx + e * 0.03, -2.7, y), P(lx + e * 0.03, 2.7, y), P(lx + e * 0.03, -2.7, y + 4.7), P(lx + e * 0.03, 2.7, y + 4.7), undefined, [0.44, 0.1, 0.08]); }
            // the silo beside it: an eight-sided tin drum under a low cone
            const sx = bx + Math.cos(bhd) * 6 - Math.sin(bhd) * 13, sz = bz - Math.sin(bhd) * 6 - Math.cos(bhd) * 13, sy = ground(sx, sz), rr = 3.1, ring = k => [sx + Math.cos(k * Math.PI / 4) * rr, sz + Math.sin(k * Math.PI / 4) * rr];
            for (let k = 0; k < 8; k++) { const [x1a, z1a] = ring(k), [x2a, z2a] = ring(k + 1), tone = 0.72 + 0.22 * Math.abs(Math.cos(k * Math.PI / 4 + 0.6)); far.add([x2a, sy - 2, z2a], [x1a, sy - 2, z1a], [x2a, sy + 14, z2a], [x1a, sy + 14, z1a], undefined, [tone, tone, tone * 1.02]); far.add([x1a, sy + 14, z1a], [x2a, sy + 14, z2a], [sx, sy + 16.2, sz], [sx, sy + 16.2, sz], undefined, [tone * 0.9, tone * 0.9, tone * 0.92]); }
            builtOn.push([sx, sz, 7]);
        }
        // the ranch house, white under a tin roof, two sheds and a round water tank
        house(bx - 44, bz + 22, bhd + 0.2, 15, 9, 3.6, 2.6, WALLS[0], TIN[2]);
        house(bx + 30, bz + 30, bhd + 1.57, 18, 8, 3.4, 1.6, [0.7, 0.72, 0.73], TIN[1], false);
        house(bx - 10, bz + 44, bhd, 10, 6, 2.8, 1.4, WOOD.map(v => v * 1.15), TIN[1], false);
        // the wind pump: a slim steel mast, a wheel of blades at its top and a tail vane
        {
            const wx = bx - 26, wz = bz - 22, wy = ground(wx, wz), top = wy + 11;
            for (const [ox, oz] of [[1, 0], [0, 1]]) far.add([wx - ox * 1.1, wy - 0.5, wz - oz * 1.1], [wx + ox * 1.1, wy - 0.5, wz + oz * 1.1], [wx - ox * 0.16, top, wz - oz * 0.16], [wx + ox * 0.16, top, wz + oz * 0.16], undefined, [0.62, 0.64, 0.66]);
            for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, b = a + 0.42, r0 = 0.3, r1 = 1.9, p = (r, t) => [wx + 0.3, top + Math.sin(t) * r, wz + Math.cos(t) * r]; far.add(p(r0, a), p(r0, b), p(r1, a), p(r1, b), undefined, [0.8, 0.81, 0.82]); }
            far.add([wx - 0.2, top - 0.5, wz], [wx - 2.6, top - 0.7, wz], [wx - 0.2, top + 0.5, wz], [wx - 2.6, top + 0.7, wz], undefined, [0.62, 0.14, 0.1]);
            builtOn.push([wx, wz, 5]);
        }
        // smaller farmsteads far out: a house and a tin shed
        for (const [x, z, hd] of STEADS) {
            if (!clearOf(x, z, 60)) continue;
            house(x, z, hd, 14, 8.5, 3.6, 2.8, pick(WALLS), pick(TIN));
            const ox = x + Math.cos(hd + 1.2) * 22, oz = z - Math.sin(hd + 1.2) * 22;
            if (clearOf(ox, oz, 60)) house(ox, oz, hd + 1.57, 20, 10, 4.4, 3.2, pick([[0.6, 0.13, 0.1], [0.7, 0.72, 0.73], WOOD]), pick(TIN), false);
        }
        // --- cattle fences: two rails on posts, standing on the ground and following it. fence(points): a run of
        // fence through points a few metres apart ---
        const fence = pts => {
            for (let k = 0; k < pts.length; k++) {
                const a = pts[k], b = pts[k + 1], o = b || pts[k - 1], len = Math.hypot(o[0] - a[0], o[2] - a[2]) || 1, ux = (o[0] - a[0]) / len * 0.09, uz = (o[2] - a[2]) / len * 0.09;
                far.add([a[0] - ux, a[1] - 0.3, a[2] - uz], [a[0] + ux, a[1] - 0.3, a[2] + uz], [a[0] - ux, a[1] + 1.3, a[2] - uz], [a[0] + ux, a[1] + 1.3, a[2] + uz], undefined, WOOD);
                if (b) for (const h of [0.5, 1.05]) far.add([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], [a[0], a[1] + h + 0.13, a[2]], [b[0], b[1] + h + 0.13, b[2]], undefined, WOOD.map(v => v * 1.12));
            }
        };
        const gp = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [gridPos[k], gridPos[k + 1], gridPos[k + 2]]; }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        // long straight fences along lines of the ground's grid, a paddock's width apart, with gaps: only over open
        // country outside the lap
        for (let i = FG; i < nx; i += FG) { let run = []; for (let j = 0; j <= nz; j++) { const on = j < nz && open[j * (nx + 1) + i] && open[(j + 1) * (nx + 1) + i] && dice(i * 0.37 + 1.3, Math.floor(j / FG) + 0.7) < 0.55; if (on) { const a = gp(i, j), b = gp(i, j + 1); if (!run.length) run.push(a); run.push(mid(a, b), b); } else if (run.length) { fence(run); run = []; } } }
        for (let j = FG; j < nz; j += FG) { let run = []; for (let i = 0; i <= nx; i++) { const on = i < nx && open[j * (nx + 1) + i] && open[j * (nx + 1) + i + 1] && dice(Math.floor(i / FG) + 2.9, j * 0.53 + 0.2) < 0.55; if (on) { const a = gp(i, j), b = gp(i + 1, j); if (!run.length) run.push(a); run.push(mid(a, b), b); } else if (run.length) { fence(run); run = []; } } }
        // the ranch's own paddock, beside the barn, with a few long-horned cattle in it
        {
            const c = Math.cos(bhd), s = Math.sin(bhd), P = (lx, lz) => { const x = bx + lx * c + lz * s, z = bz - lx * s + lz * c; return [x, ground(x, z), z]; }, x0p = 24, x1p = 132, z0p = -52, z1p = 20, run = [];
            for (let lx = x0p; lx <= x1p; lx += 6) run.push(P(lx, z0p)); for (let lz = z0p + 6; lz <= z1p; lz += 6) run.push(P(x1p, lz)); for (let lx = x1p - 6; lx >= x0p; lx -= 6) run.push(P(lx, z1p)); for (let lz = z1p - 6; lz >= z0p; lz -= 6) run.push(P(x0p, lz));
            fence(run);
            const coats = [[0.52, 0.3, 0.16], [0.36, 0.2, 0.12], [0.86, 0.82, 0.74], [0.16, 0.14, 0.13], [0.62, 0.4, 0.22]];
            for (let k = 0; k < 16; k++) {
                const [x, y, z] = P(R(x0p + 8, x1p - 8), R(z0p + 8, z1p - 8)), hd = R(0, 6.283), ch = Math.cos(hd), sh = Math.sin(hd), coat = pick(coats), hx = x + ch * 1.35, hz = z - sh * 1.35;
                far.box(x, z, hd, 2.2, 0.8, y + 0.62, y + 1.45, noUv, coat, true, [0.8, 1, 0.9]);
                far.box(x, z, hd, 1.8, 0.5, y - 0.1, y + 0.62, noUv, coat.map(v => v * 0.6), false);
                far.box(hx, hz, hd, 0.6, 0.45, y + 0.85, y + 1.4, noUv, coat.map(v => v * 0.9), true);
                far.add([hx - sh * 1.1, y + 1.42, hz - ch * 1.1], [hx + sh * 1.1, y + 1.42, hz + ch * 1.1], [hx - sh * 1.25, y + 1.62, hz - ch * 1.25], [hx + sh * 1.25, y + 1.62, hz + ch * 1.25], undefined, [0.92, 0.9, 0.82]);
            }
            builtOn.push([bx + 78 * c - 16 * s, bz - 78 * s - 16 * c, 62]);
        }
        // --- limestone: low pale ledges and boulders where the rock shows through the grass ---
        for (let k = 0, n = Math.round(330 * dens), made = 0; k < n * 30 && made < n; k++) {
            const x = R(x0 + 40, x1 - 40), z = R(z0 + 40, z1 - 40);
            if (rocky(x, z) < 0.55 || !clearOf(x, z, 22)) continue;
            const b = beside(x, z); if (b && Math.random() > smooth(520, 90, b.dist)) continue;
            const y = ground(x, z), w = R(1.6, 5.5), tone = R(0.9, 1.06);
            far.box(x, z, R(0, 3.14), w, R(1.2, 3), y - 1, y + R(0.15, 0.6), noUv, STONE.map(v => v * tone), true, [0.74, 1, 0.86]); made++;
        }
        { const m = far.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.ranch = true; m.raycast = () => {}; group.add(m); }

        // --- the car parks: cars and pick-up trucks in facing rows, nose to nose, with a lane to drive along between
        // each pair of rows. Each field of car parks is one thing to draw ---
        const fields = PARKS.map(() => new Quads(true)), fill = Math.min(0.82, 0.62 + 0.2 * dens);
        const car = (q, x, z, hd, y) => {
            const truck = Math.random() < 0.3, col = pick(PAINTS), len = truck ? 5.5 : 4.5, top = y + (truck ? 1.12 : 0.9), roof = top + (truck ? 0.72 : 0.56), c = Math.cos(hd), s = Math.sin(hd), off = truck ? 0.55 : -0.25, cl = truck ? 1.9 : 2.5, cx = x + off * c, cz = z - off * s;
            q.box(x, z, hd, len, 1.85, y + 0.25, top, noUv, col, true, [0.62, 1, 0.9]);
            q.box(cx, cz, hd, cl, 1.66, top, roof, noUv, GLASS, false);
            const P = (lx, lz) => [cx + lx * c + lz * s, roof, cz - lx * s + lz * c]; q.add(P(-cl / 2, -0.83), P(cl / 2, -0.83), P(-cl / 2, 0.83), P(cl / 2, 0.83), undefined, col);
        };
        for (const [ci0, cj0, ci1, cj1] of lots) {
            const xa = x0 + ci0 * CELL + 7, xb = x0 + (ci1 + 1) * CELL - 7, za = z0 + cj0 * CELL + 7, zb = z0 + (cj1 + 1) * CELL - 7, f = Math.max(0, PARKS.findIndex(([pa, pb, pc, pd]) => (xa + xb) / 2 >= pa && (xa + xb) / 2 <= pb && (za + zb) / 2 >= pc && (za + zb) / 2 <= pd));
            const alongX = xb - xa >= zb - za, len = alongX ? xb - xa : zb - za, wide = alongX ? zb - za : xb - xa, empty = dice(ci0 + 0.3, cj0 + 0.8) * 0.3;
            for (let v = 2.6; v + 10.4 <= wide + 0.01; v += 17.6) for (const row of [0, 1]) for (let u = 1.4; u <= len - 1.4; u += 2.75) {
                if (Math.random() > fill - empty * (u / len)) continue;
                const w = v + 2.5 + row * 5.3, x = alongX ? xa + u : xa + w, z = alongX ? za + w : za + u;
                car(fields[f], x, z, (alongX ? Math.PI / 2 : 0) + (row ? Math.PI : 0), ground(x, z) - 0.04);
            }
        }
        const carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 });
        for (const q of fields) { if (q.empty) continue; const m = q.mesh(carMat); m.userData.far = 1150; m.userData.noProbe = true; m.userData.parked = true; m.raycast = () => {}; group.add(m); }
    }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(d, PITS.from - 10, PITS.to + 40) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE TREES AND THE CACTUS: live oaks, alone and in clumps, mesquite and low scrub over the open grass, and
    //  prickly pear, column cactus and yucca on the dry, stony ground
    // =================================================================
    {
        const oaks = [], brush = [], cactus = [], want = Math.round(2500 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            if (lotAt(x, z) || builtOn.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side > 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            return !nearLane(x, z);
        };
        const OAK = [0.84, 0.92, 0.66], MESQUITE = [1.04, 1.06, 0.62], SAGE = [0.92, 0.96, 0.74];
        // first, oaks behind the barriers here and there, so that the road is never bare for long
        for (let d = 0; d < L && oaks.length < want * 0.22; d += 9 * 0.75 / dens) for (const side of [1, -1]) {
            const s = at(d), p = T.pathAt(d + R(-4, 4), side * (wallOf(s, side) + R(13, 48)), 0), w = woods(p.x, p.z);
            if (w < 0.2 && Math.random() > 0.3 || !free(p.x, p.z, 12)) continue;
            oaks.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(0.6, 1.0), shadow: true, shade: 0.95, tint: OAK });
        }
        // a few big old oaks round the ranch and along the edges of the car parks
        for (let k = 0; k < 26; k++) { const a = R(0, 6.283), r = R(30, 110), x = RANCH[0] + Math.cos(a) * r, z = RANCH[1] + Math.sin(a) * r; if (free(x, z, 30)) oaks.push({ x, z, y: ground(x, z) - 0.1, size: R(0.9, 1.25), shadow: false, shade: 0.92, tint: OAK }); }
        // then the clumps, and oaks standing alone all over the open country
        for (let tries = 0; oaks.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.13 || infield(x, z) && Math.random() < 0.5) continue;
            const b = beside(x, z);
            if (b && (b.dist < 36 || Math.random() > smooth(680, 160, b.dist)) || !free(x, z, 12)) continue;
            oaks.push({ x, z, y: ground(x, z) - 0.1, size: R(0.7, 1.35), shadow: b && b.dist < 260, shade: 0.86 + 0.14 * (1 - w), tint: OAK });
        }
        // mesquite and scrub: scattered over the open ground, thickest on the stony parts
        for (let k = 0, n = Math.round(2100 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), b = beside(x, z);
            if (b && (b.dist < 28 || Math.random() > smooth(560, 110, b.dist)) || Math.random() > 0.35 + 0.65 * rocky(x, z) || !free(x, z, 9)) continue;
            const big = Math.random() < 0.45;
            brush.push({ x, z, y: ground(x, z) - 0.05, size: big ? R(1.3, 2.2) : R(0.35, 0.8), shadow: false, shade: R(0.82, 1), tint: big ? MESQUITE : SAGE });
        }
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.1 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(8, 13)), 0); if (free(p.x, p.z, 7)) brush.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.05, size: R(0.7, 1.1), shadow: false, tint: SAGE }); } }
        // cactus: clumps close enough to the road to be seen, and more on the stony ground
        for (let d = 0; d < L; d += 11 * 0.75 / dens) for (const side of [1, -1]) {
            if (Math.random() > 0.55) continue;
            const s = at(d), p = T.pathAt(d + R(-5, 5), side * (wallOf(s, side) + R(7, 30)), 0);
            if (free(p.x, p.z, 6.5)) cactus.push([p.x, ground(p.x, p.z), p.z]);
        }
        for (let k = 0, n = Math.round(520 * dens / 0.75), made = 0; k < n * 20 && made < n; k++) {
            const x = R(x0 + 40, x1 - 40), z = R(z0 + 40, z1 - 40), b = beside(x, z);
            if (rocky(x, z) < 0.3 || b && (b.dist < 24 || Math.random() > smooth(420, 80, b.dist)) || !free(x, z, 8)) continue;
            cactus.push([x, ground(x, z), z]); made++;
        }
        SC.plantTrees(ctx, oaks, [['round', 1]]);
        const before = group.children.length;
        SC.plantTrees(ctx, brush, [['bush_b', 0.5], ['bush_a', 0.5]], false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        // every cactus is two upright cards crossed, cut from one picture of four plants; all of them are one thing to draw.
        // Each card is made twice, once facing each way, and every corner is told that up is up: the sun then lights both
        // faces alike (a single card seen from behind would be black)
        const q = new Quads();
        for (const [x, y, z] of cactus) {
            const kind = Math.floor(Math.random() * 4), tall = kind === 3 ? R(2.2, 3.1) : kind === 2 ? R(1.9, 2.8) : R(1.2, 1.9), wide = tall * (kind === 3 ? 0.62 : 1), turn = R(0, 3.14), u0 = kind / 4, u1 = u0 + 0.25;
            for (const a of [turn, turn + 1.571]) { const dx = Math.cos(a) * wide / 2, dz = Math.sin(a) * wide / 2; q.add([x - dx, y - 0.12, z - dz], [x + dx, y - 0.12, z + dz], [x - dx, y + tall, z - dz], [x + dx, y + tall, z + dz], [u0, 0, u1, 0, u0, 1, u1, 1]); q.add([x + dx, y - 0.12, z + dz], [x - dx, y - 0.12, z - dz], [x + dx, y + tall, z + dz], [x - dx, y + tall, z - dz], [u1, 0, u0, 0, u1, 1, u0, 1]); }
        }
        if (!q.empty) {
            const m = q.mesh(new THREE.MeshStandardMaterial({ map: cactusTex(), alphaTest: 0.5, roughness: 1, color: 0x848a72 }));
            const nrm = m.geometry.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
            m.userData.always = true; m.userData.noProbe = true; m.userData.cactus = true; m.raycast = () => {}; group.add(m);
        }
        ctx.treeCount = oaks.length + brush.length + cactus.length;
    }
    return { update() {} };
}

// The cactus picture: four plants side by side, each seen from the side. Two clumps of prickly pear (a few flat oval
// pads standing upright, more growing out of their tops, with clear gaps between them and red fruit on some), a
// column cactus with two arms, and one yucca (a ball of sword-shaped leaves with a tall stalk of pale flowers). Every
// pad and column has a darker rim, so the plants keep their shapes from far off. Where the picture is see-through it
// is given the plants' own green (a canvas would leave black there), so that a clump seen from far away, where the
// picture is shrunk, stays green.
function cactusTex() {
    const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); paintCactus(x, W, H);
    const src = x.getImageData(0, 0, W, H).data, px = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = (j * W + i) * 4, b = ((H - 1 - j) * W + i) * 4, al = src[a + 3] / 255;
        px[b] = Math.round(src[a] * al + 96 * (1 - al)); px[b + 1] = Math.round(src[a + 1] * al + 124 * (1 - al)); px[b + 2] = Math.round(src[a + 2] * al + 70 * (1 - al)); px[b + 3] = src[a + 3];
    }
    const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    return t;
}
function paintCactus(x, W, H) {
    let seed = 20261213; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    x.clearRect(0, 0, W, H);
    const cell = W / 4, foot = H * 0.97, green = tone => `rgb(${Math.round(80 * tone)},${Math.round(130 * tone)},${Math.round(66 * tone)})`;
    // one pad of prickly pear, standing up from its foot at (cx, cy) and leaning by turn: a tall oval with a dark rim,
    // a pale shine down one side and a few specks of spines. It gives back the spot at the top of the pad.
    const paddle = (cx, cy, w, h, turn, tone) => {
        x.save(); x.translate(cx, cy); x.rotate(turn);
        x.fillStyle = green(tone * 0.5); x.beginPath(); x.ellipse(0, -h / 2, w / 2 + 1.8, h / 2 + 1.8, 0, 0, 7); x.fill();
        x.fillStyle = green(tone); x.beginPath(); x.ellipse(0, -h / 2, w / 2, h / 2, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(176,210,124,0.5)'; x.beginPath(); x.ellipse(-w * 0.17, -h * 0.55, w * 0.16, h * 0.3, 0, 0, 7); x.fill();
        x.fillStyle = 'rgba(240,236,200,0.9)'; for (let i = 0; i < 6; i++) x.fillRect((rnd() - 0.5) * w * 0.6, -h * (0.15 + rnd() * 0.7), 1.5, 1.5);
        x.restore();
        return [cx + Math.sin(turn) * h * 0.92, cy - Math.cos(turn) * h * 0.92];
    };
    const fruit = (fx, fy) => { x.fillStyle = '#b02a4a'; for (let f = -1; f <= 1; f++) { x.beginPath(); x.ellipse(fx + f * 5, fy + Math.abs(f) * 2, 2.8, 3.6, 0, 0, 7); x.fill(); } };
    // a clump of prickly pear: big pads standing upright from the ground with gaps between them, a smaller one or two
    // growing from the top of each and leaning out, and fruit on some of the top pads. [where, height, width, lean]
    const clump = (mx, base) => {
        for (const [dx, h, w, turn] of base) {
            const tone = 0.85 + rnd() * 0.15, [tx, ty] = paddle(mx + dx, foot, w, h, turn, tone);
            const lean = turn + (dx < 0 ? -1 : dx > 0 ? 1 : rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.2), up = h * (0.62 + rnd() * 0.12);
            const [ux, uy] = paddle(tx, ty + 3, w * 0.8, up, lean, tone + 0.08);
            if (rnd() < 0.6) fruit(ux, uy + 2);
        }
    };
    clump(cell * 0.5, [[-36, 46, 28, -0.22], [0, 56, 33, 0.04], [35, 42, 27, 0.28]]);
    clump(cell * 1.5, [[-24, 58, 34, -0.12], [26, 50, 30, 0.18]]);
    // the column cactus: a tall upright stem with a rounded top, an arm out to each side that turns up, darker ribs
    // down every part and a dark rim round it all
    {
        const mx = cell * 2.5, capsule = (l, t, w, b) => { x.beginPath(); x.moveTo(l, b); x.lineTo(l, t + w / 2); x.arc(l + w / 2, t + w / 2, w / 2, Math.PI, 0); x.lineTo(l + w, b); x.closePath(); x.fill(); };
        const parts = [[mx - 11, foot - 116, 22, foot], [mx - 40, foot - 84, 16, foot - 44], [mx + 22, foot - 98, 15, foot - 62]];
        const elbows = [[mx - 40, foot - 60, 40, 16], [mx + 4, foot - 77, 33, 15]];
        x.fillStyle = green(0.45);
        for (const [l, t, w, b] of parts) capsule(l - 1.8, t - 1.8, w + 3.6, b + (b < foot ? 1.8 : 0));
        for (const [l, t, w, h] of elbows) x.fillRect(l - 1.8, t - 1.8, w + 3.6, h + 3.6);
        x.fillStyle = green(0.92);
        for (const [l, t, w, b] of parts) capsule(l, t, w, b);
        for (const [l, t, w, h] of elbows) x.fillRect(l, t, w, h);
        x.strokeStyle = green(0.66); x.lineWidth = 1.3;
        for (const [l, t, w, b] of parts) for (const f of [0.3, 0.55, 0.8]) { x.beginPath(); x.moveTo(l + w * f, t + w * 0.4); x.lineTo(l + w * f, b); x.stroke(); }
        x.fillStyle = 'rgba(176,210,124,0.45)';
        for (const [l, t, w, b] of parts) x.fillRect(l + w * 0.12, t + w * 0.5, w * 0.12, b - t - w * 0.6);
    }
    // the yucca
    const mx = cell * 3.5, cy = H * 0.66;
    x.strokeStyle = '#6a6a48'; x.lineWidth = 5; x.beginPath(); x.moveTo(mx, foot + 4); x.lineTo(mx, cy); x.stroke();
    x.strokeStyle = '#8a8f60'; x.lineWidth = 3; x.beginPath(); x.moveTo(mx, cy); x.lineTo(mx + 2, H * 0.1); x.stroke();
    for (let i = 0; i < 46; i++) { const a = -Math.PI * (0.04 + 0.92 * (i / 45)), len = 26 + rnd() * 12, tone = 0.75 + rnd() * 0.4; x.strokeStyle = `rgb(${Math.round(96 * tone)},${Math.round(128 * tone)},${Math.round(84 * tone)})`; x.lineWidth = 3.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(mx, cy); x.lineTo(mx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.9 + 6); x.stroke(); }
    for (let i = 0; i < 30; i++) { const t = rnd(), yy = H * (0.06 + 0.3 * t), wd = 3 + 9 * Math.sin(Math.PI * (0.15 + 0.85 * t)); x.fillStyle = rnd() < 0.5 ? '#f3efd9' : '#e4dfc0'; x.beginPath(); x.ellipse(mx + 1 + (rnd() - 0.5) * wd * 2, yy, 3.2, 4, 0, 0, 7); x.fill(); }
}
