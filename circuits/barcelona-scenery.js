// Formula for Victory: what stands around Barcelona's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): a modern circuit on dry, gently rolling hillsides on a hot, sunny spring day.
// Dry ochre grass and reddish earth, umbrella pines in clumps and tall thin cypresses, olive groves and vineyards in
// neat rows on the farmland all round, low scrub, grandstands along the main straight and on every hillside, a long
// pit building with a tall control tower at its far end, and a small town round a church on a hill of its own to the
// north-west. The land falls away to the south, where the sea shows as a pale strip in the haze.
// The ground is one grid of points that follows the road's heights (see hungary-scenery.js, which works the same way:
// here the grass and the bare soil of the plots are two meshes that share those points); close to
// the road it is always a little below it, and a strip of grass verge along both sides of the road covers the join.
// Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]
const STANDS = [
    [4395, 1, 70, 12, 3.5], [4470, 1, 70, 12, 3.5], [4545, 1, 70, 12, 3.5], [4620, 1, 70, 12, 3.5], [35, 1, 70, 12, 3.5], [110, 1, 70, 12, 3.5], [185, 1, 70, 12, 3.5], [260, 1, 70, 12, 3.5],   // the main grandstand, opposite the pits
    [705, 1, 50, 8, 4],                                                           // round the outside of Turn 1
    [1075, 1, 50, 8, 4], [1165, 1, 50, 8, 4],                                     // the hillside outside the long Turn 3
    [1665, 1, 60, 8, 4],                                                          // Turn 4, at the top of the hill
    [2810, 1, 50, 8, 4],                                                          // Turn 9, on the crest
    [3395, -1, 60, 10, 4], [3480, -1, 60, 10, 4],                                 // round the outside of Turn 10
    [3690, 1, 50, 8, 4],                                                          // Turn 12
    [3965, 1, 50, 8, 4],                                                          // Turn 13
    [4252, 1, 60, 10, 4]                                                          // the last corner
];
// grass terraces cut into the slopes, where the crowd stands to watch: [from, to (metres round the lap), side]
const TERRACES = [[1335, 1500, 1], [2950, 3250, -1]];
const TERRACE = { out: 5, tread: 3.2, rise: 0.72, steps: 6 };
const BRAKING = [690, 1960, 3350];                                                // the big stops: Turns 1, 5 and 10
const PITS = { from: 4370, to: 190, front: 27, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the main straight
const TOWER = { at: 49, wide: 9, tall: 31 };                                      // the control tower, at the far end of the garages
// the town on its hill, north-west of the circuit: [x, z] of its church, on the map (metres), and the hill's height and breadth
const VILLAGE = [-270, -300], HILL = { h: 32, r: 118 };
// farmhouses out among the vines: [x, z, which way the house faces]
const FARMS = [[640, -700, 0.4], [-720, 130, 1.1], [690, 300, 2.0], [-640, 760, 0.2], [260, 830, 0.9], [-700, -650, 1.7]];
const CELL = 12, MARGIN = 360, VERGE = 2, DROP = 0.14;
const WALLS = [[0.96, 0.9, 0.76], [0.93, 0.82, 0.62], [0.97, 0.94, 0.86], [0.9, 0.76, 0.58], [0.95, 0.86, 0.7]];
const ROOFS = [[0.5, 0.14, 0.06], [0.44, 0.12, 0.06], [0.56, 0.18, 0.08], [0.4, 0.11, 0.06]];
const BARNS = [[0.8, 0.7, 0.54], [0.72, 0.62, 0.48], [0.86, 0.78, 0.62]];
// the farmland: plots in blocks of BW by BD squares of the ground's grid, with a dusty track one square wide between
// them. Each plot is a vineyard (1), an olive grove (2), ploughed red earth (3) or dry stubble (4)
const BW = 12, BD = 9, VINE = { gap: 3.5, tall: 1.3 }, OLIVE = { gap: 10 };

export function barcelonaScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    PITS.groups = [L - 204, L - 154, L - 104, L - 54, -4];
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
    // the country round about: low hills that roll every way, falling away to the south (towards the sea), and the
    // town's own hill
    const hills = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0047 + 2.3) * Math.cos(z * 0.0044 + 1.2) + 0.2 * Math.sin(x * 0.0085 + z * 0.0105 + 0.6);
    const country = (x, z) => 25 - 21 * smooth(150, 900, z) + (38 * hills(x, z) - 13) * smooth(0, 250, fromEdge(x, z));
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
    // (0 open ground, 1 thick with pines: clumps of them over the hills)
    const woods = (x, z) => { const n = 0.5 + 0.5 * Math.sin(x * 0.0092 + 1.9) * Math.sin(z * 0.0083 + 0.4) + 0.25 * Math.sin((x - z) * 0.016); return smooth(0.62, 0.82, n); };
    // which kind of plot each square of the grid lies in (0 none, 1 vines, 2 olives, 3 ploughed earth, 4 stubble), and
    // the plots themselves: [first column, first row, last column, last row, kind, do its rows run east to west?]
    const cropOf = new Uint8Array(nx * nz), plots = [];
    const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const fieldKind = (i, j) => { const t = dice(Math.floor(i / BW), Math.floor(j / BD)); return t < 0.36 ? 1 : t < 0.62 ? 2 : t < 0.76 ? 3 : t < 0.88 ? 4 : 0; };
    const cropAt = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? 0 : cropOf[j * nx + i]; };
    // --- the land itself: dry ochre grass with patches of redder ground, darker under the pines; and the plots, which
    // are bare earth. Two meshes that share one set of corners: every square of the grid belongs to one or the other ---
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), soil = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), info = {};
        const farmed = new Uint8Array((nx + 1) * (nz + 1));
        const c = new THREE.Color(), dry = new THREE.Color(1.22, 1.08, 1.0), pale = new THREE.Color(0.78, 1.02, 0.7), earth = new THREE.Color(1.7, 0.74, 0.72), wood = new THREE.Color(0.5, 0.68, 0.44);
        const ground4 = [null, new THREE.Color(0.82, 0.46, 0.3), new THREE.Color(0.84, 0.62, 0.4), new THREE.Color(0.86, 0.4, 0.25), new THREE.Color(1.0, 0.86, 0.48), new THREE.Color(0.9, 0.78, 0.56)];
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i, w = woods(x, z), inside = infield(x, z);
            // (dry grass in two colours, in long uneven bands; bare red earth showing through in patches; darker where
            // the pines are, but never right beside the road)
            const bare = smooth(0.5, 0.82, 0.5 + 0.5 * Math.sin(x * 0.017 + 1.3 * Math.sin(z * 0.011)) * Math.cos(z * 0.015 - 0.8));
            c.copy(pale).lerp(dry, smooth(0.25, 0.6, 0.5 + 0.5 * Math.sin(x * 0.013 - z * 0.019 + 2 * Math.sin(z * 0.005)))).lerp(earth, bare * 0.85 * smooth(14, 40, info.road)).lerp(wood, w * (inside ? 0.3 : 0.8) * smooth(16, 60, info.road));
            // farmland: outside the lap, well away from the road, the town, the farms and the pines
            if (!inside && info.road > 36 && fromEdge(x, z) > 30 && w < 0.3 && (x - VILLAGE[0]) ** 2 + (z - VILLAGE[1]) ** 2 > 200 * 200 && !FARMS.some(([fx, fz]) => (fx - x) ** 2 + (fz - z) ** 2 < 62 * 62)) farmed[k] = 1;
            c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.03);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
        }
        // Each plot is a clean rectangle: where the farmland stops short of a block of the grid (near the road, the pines
        // or a farm) the plot shrinks to the biggest rectangle that still fits, or goes if that is too small. Its edge
        // is the dusty track; inside it, the plot's own colour of earth.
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
            plots.push([ci0, cj0, ci1, cj1, kind, dice(bi + 7.3, bj + 1.9) < 0.5]);
        }
        const grassIdx = [], soilIdx = [];
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; (cropOf[j * nx + i] ? soilIdx : grassIdx).push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); }
        const corners = new THREE.BufferAttribute(pos, 3), uvs = new THREE.BufferAttribute(uv, 2);
        for (const [index, colours, photo, tint] of [[grassIdx, col, 'leafy_grass', 0xcbbb96], [soilIdx, soil, 'coast_sand_01', 0xffffff]]) {
            if (!index.length) continue;
            const g = new THREE.BufferGeometry(); g.setAttribute('position', corners); g.setAttribute('color', new THREE.BufferAttribute(colours, 3)); g.setAttribute('uv', uvs);
            g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1)); g.computeVertexNormals();
            const mat = SC.photoMat(photo, 1, 1, tint); mat.vertexColors = true;
            const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; group.add(m);
        }
        // beyond the edge of that mesh the country carries on out into the haze, at the height it has at each point
        // along the edge
        const q = new Quads(true), far = 3600, tint = new THREE.Color(0xcbbb96).multiplyScalar(0.8);
        const P = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = () => [1.1 * tint.r, 1.06 * tint.g, 0.9 * tint.b];   // (one colour of dry grass all the way out: the plots' colours are not carried into the distance)
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1), ca = C(i0, j0), cb = C(i1, j1); q.add(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], undefined, [ca, cb, ca, cb]); };
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, 0, -1); out(i, nz, i + 1, nz, 0, 1); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, dz] of [[0, 0, -1, -1], [nx, 0, 1, -1], [0, nz, -1, 1], [nx, nz, 1, 1]]) { const a = P(i, j); q.add(a, [a[0] + dx * far, a[1], a[2]], [a[0], a[1], a[2] + dz * far], [a[0] + dx * far, a[1], a[2] + dz * far], undefined, C(i, j)); }
        const fm = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); fm.userData.always = true; fm.userData.noProbe = true; group.add(fm);
    }

    // --- the vineyards: row after row of vines, each row an upright strip of leaves on its posts, standing on the
    // ground and following it. Every row of every vineyard is one thing to draw ---
    const olives = [];
    {
        const q = new Quads(), tall = VINE.tall;
        // one row, from (xa, za) to (xb, zb) along a line of the grid, cut where it crosses from one square to the next
        const row = (xa, za, xb, zb) => {
            const len = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(len / CELL)); let prev = null;
            for (let k = 0; k <= n; k++) {
                const x = xa + (xb - xa) * k / n, z = za + (zb - za) * k / n, p = [x, ground(x, z) - 0.25, z], u = len * k / n / 6;
                if (prev) q.add(prev.p, p, [prev.p[0], prev.p[1] + tall + 0.25, prev.p[2]], [p[0], p[1] + tall + 0.25, p[2]], [prev.u, 0, u, 0, prev.u, 1, u, 1]);
                if (prev) q.add(p, prev.p, [p[0], p[1] + tall + 0.25, p[2]], [prev.p[0], prev.p[1] + tall + 0.25, prev.p[2]], [u, 0, prev.u, 0, u, 1, prev.u, 1]);   // (and its other face: see below)
                prev = { p, u };
            }
        };
        for (const [ci0, cj0, ci1, cj1, kind, eastWest] of plots) {
            const xa = x0 + ci0 * CELL, xb = x0 + (ci1 + 1) * CELL, za = z0 + cj0 * CELL, zb = z0 + (cj1 + 1) * CELL, edge = 4.5;
            if (kind === 1) {
                if (eastWest) for (let z = za + edge; z <= zb - edge + 0.01; z += VINE.gap) row(xa + edge, z, xb - edge, z);
                else for (let x = xa + edge; x <= xb - edge + 0.01; x += VINE.gap) row(x, za + edge, x, zb - edge);
            }
            // (an olive grove: the trees stand in straight lines both ways, every one a little different)
            if (kind === 2) for (let z = za + 6; z <= zb - 6 + 0.01; z += OLIVE.gap) for (let x = xa + 6; x <= xb - 6 + 0.01; x += OLIVE.gap) {
                const ox = x + R(-0.7, 0.7), oz = z + R(-0.7, 0.7);
                olives.push({ x: ox, z: oz, y: ground(ox, oz) - 0.1, size: R(1.3, 1.7), shade: R(1.1, 1.3) });
            }
        }
        if (!q.empty) {
            const m = q.mesh(new THREE.MeshStandardMaterial({ map: vineTex(), alphaTest: 0.5, roughness: 1, color: 0x9a9c90 }));
            const nrm = m.geometry.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);                  // (lit from above, like the ground they stand on. Each row has two faces, one for each side, so that both are lit alike: the back of a single face would be dark)
            m.userData.far = 1000; m.userData.noProbe = true; m.userData.crops = true; m.raycast = () => {}; group.add(m);   // (crops: marked for testing)
        }
    }

    // --- the grass verge along both sides of the road, and the bank down from it to the land beyond ---
    const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0xb9b46c); vergeMat.side = THREE.DoubleSide;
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
        // corner and comes back a long way down the straight, where the game has no room for it)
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
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0xAA151B);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the five blocks are then drawn as one building)
        const pod = podiumStand('BARCELONA', ['#AA151B', '#F1BF00', '#AA151B']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0xAA151B, 900, 500);

    const props = new Quads(true), noUv = () => [0, 0, 0, 0];
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its lower end)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the control tower at the far end of the garages: a tall, slim shaft of dark glass between pale floors, a wider
    // look-out room at the top with windows all round, and a mast on its roof
    {
        const p = spot(TOWER.at, -1, PITS.front + TOWER.wide / 2 + 1), y = at(TOWER.at).p.y, w = TOWER.wide, top = y + TOWER.tall;
        props.box(p.x, p.z, p.heading, w, w, y - 1.5, top, noUv, [0.15, 0.19, 0.25], false, [0.8, 1, 0.82]);
        for (let yy = y + 3.4; yy < top - 1; yy += 3.4) props.box(p.x, p.z, p.heading, w + 0.4, w + 0.4, yy, yy + 0.45, noUv, [0.93, 0.93, 0.91], false);
        for (const o of [-1, 1]) for (const e of [-1, 1]) { const c = Math.cos(p.heading), sn = Math.sin(p.heading), lx = o * (w / 2 + 0.1), lz = e * (w / 2 + 0.1); props.box(p.x + lx * c + lz * sn, p.z - lx * sn + lz * c, p.heading, 0.9, 0.9, y - 1.5, top, noUv, [0.9, 0.9, 0.88], false); }   // its four white corner posts
        props.box(p.x, p.z, p.heading, w + 5.4, w + 5.4, top, top + 0.5, noUv, [0.93, 0.93, 0.91]);
        props.box(p.x, p.z, p.heading, w + 4.6, w + 4.6, top + 0.5, top + 3.9, noUv, [0.1, 0.14, 0.2], false, [0.9, 1, 0.82]);
        props.box(p.x, p.z, p.heading, w + 6.4, w + 6.4, top + 3.9, top + 4.4, noUv, [0.95, 0.95, 0.93]);
        props.box(p.x, p.z, p.heading, w + 6, w + 6, top + 3.7, top + 3.9, noUv, [0.22, 0.23, 0.25], false);   // (the roof's underside, in shade)
        props.box(p.x, p.z, p.heading, 2.6, 2.6, top + 4.4, top + 6, noUv, [0.8, 0.8, 0.8]);
        props.box(p.x, p.z, p.heading, 0.3, 0.3, top + 6, top + 12.5, noUv, [0.85, 0.85, 0.86]);
    }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 225; d < L + 10; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 11 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    // --- the town and the farms: pale stone walls and clay-tiled roofs, each standing on the ground where it is drawn ---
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
            house(x, z, hd, 17, 9, 7.5, 4.5, [0.95, 0.88, 0.72], [0.56, 0.2, 0.1]);
            props.box(tx, tz, hd, 5.2, 5.2, y - 3, y + 17, noUv, [0.95, 0.88, 0.72], false, [0.8, 1, 0.86]);
            const e = 3.1, ys = y + 17, tip = P(0, 0, ys + 5.5), cs = [[-e, -e], [e, -e], [e, e], [-e, e]];
            for (let f = 0; f < 4; f++) { const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4]; props.add(P(ax, az, ys), P(bx, bz, ys), tip, tip, undefined, f % 2 ? [0.44, 0.15, 0.08] : [0.58, 0.21, 0.1]); }
        }
        // the town's houses, packed close round the church and down the sides of the hill
        for (let tries = 0, made = 0; made < 78 && tries < 2400; tries++) {
            const a = R(0, 6.283), r = 16 + 96 * Math.sqrt(Math.random()), x = VILLAGE[0] + Math.cos(a) * r * 1.15, z = VILLAGE[1] + Math.sin(a) * r * 0.9;
            if (!clearOf(x, z, 45)) continue;
            house(x, z, Math.round(R(-2, 2)) * 0.4 + 0.5, R(8, 12), R(6.5, 8.5), R(4.2, 7.4), R(2.2, 3.0), pick(WALLS), pick(ROOFS)); made++;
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
    //  THE TREES: umbrella pines in clumps over the hills and along the barriers, tall thin cypresses among them, olive
    //  groves in their rows, low scrub on the open ground
    // =================================================================
    {
        const trees = [], bushes = [], want = Math.round(3500 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            if (cropAt(x, z) || built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (terraceAt(b.s.d, b.side, 14) && b.clear < terraceDeep + 9) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            return !nearLane(x, z);
        };
        // first, the pines behind the barriers: two or three deep wherever a clump comes down to the road
        for (let d = 0; d < L && trees.length < want * 0.3; d += 6.5 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(26, 56) : R(11, 26))), 0), w = woods(p.x, p.z);
            if (w < 0.25 && Math.random() > 0.2 || !free(p.x, p.z, 10)) continue;                                   // (and one here and there where no clump is)
            trees.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(0.85, 1.3), shadow: k === 0, shade: 0.95 });
        }
        // a ring of trees round the town, and a few among its houses
        for (let k = 0; k < 220 * dens / 0.75; k++) {
            const a = R(0, 6.283), r = R(30, 240), x = VILLAGE[0] + Math.cos(a) * r * 1.15, z = VILLAGE[1] + Math.sin(a) * r * 0.9;
            if (r < 170 && Math.random() < 0.65 || !free(x, z, 30)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(0.75, 1.15), shadow: false, shade: 0.95 });
        }
        // then the clumps themselves, and a pine or two standing alone out on the open ground
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.05 || infield(x, z) && Math.random() < 0.55) continue;                 // (fewer inside the lap)
            const b = beside(x, z);
            if (b && (b.dist < 40 || Math.random() > smooth(620, 160, b.dist)) || !free(x, z, 10)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(0.8, 1.4), shadow: b && b.dist < 260, shade: 0.86 + 0.14 * (1 - w) });
        }
        // low scrub: bushes scattered over the open ground, and a row of them here and there behind the barriers
        for (let k = 0, n = Math.round(1200 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), b = beside(x, z);
            if (b && (b.dist < 30 || Math.random() > smooth(520, 120, b.dist)) || !free(x, z, 9)) continue;
            bushes.push({ x, z, y: ground(x, z) - 0.05, size: R(0.3, 0.75), shadow: false, shade: R(0.8, 1) });
        }
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.12 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(8, 13)), 0); if (free(p.x, p.z, 7)) bushes.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.05, size: R(0.8, 1.2), shadow: false }); } }
        SC.plantTrees(ctx, trees, [['umbrella', 0.82], ['slim', 0.18]]);
        const before = group.children.length;
        SC.plantTrees(ctx, olives.concat(bushes), SC.TREE_MIX.hedge, false);   // (the olives and the scrub are the same picture, so they are one thing to draw)
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (the bushes and the trees' shadows are left out of the cars' reflections)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + olives.length + bushes.length;
    }
    return { update() {} };
}

// The vines' picture: a row seen from the side, 6 m of it, which joins up with itself end to end. Posts and a wire,
// each vine's dark stem, and the fresh spring leaves along the wire, with gaps you can see through.
// The picture as a texture. Where the picture is see-through it is given the colour of the leaves (a canvas would leave
// black there), so that a row seen from far away, where the picture is shrunk, stays green instead of going dark.
function vineTex() {
    const W = 512, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); paintVines(x, W, H);
    const src = x.getImageData(0, 0, W, H).data, px = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const a = (j * W + i) * 4, b = ((H - 1 - j) * W + i) * 4, al = src[a + 3] / 255;   // (turned the right way up)
        px[b] = Math.round(src[a] * al + 64 * (1 - al)); px[b + 1] = Math.round(src[a + 1] * al + 94 * (1 - al)); px[b + 2] = Math.round(src[a + 2] * al + 40 * (1 - al)); px[b + 3] = src[a + 3];
    }
    const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
}
function paintVines(x, W, H) {
    let seed = 20261212; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // (its own dice, so the rows are the same every time)
    x.clearRect(0, 0, W, H);
    const lap = (px, f) => { for (const ox of [-W, 0, W]) { x.save(); x.translate(px + ox, 0); f(); x.restore(); } };
    const foot = H * 0.86;                                                                                            // (the ground: the strip stands a little way into it)
    x.fillStyle = '#8c8a80'; x.fillRect(0, H * 0.3, W, 2); x.fillRect(0, H * 0.52, W, 2);                              // the wires
    for (let px = W / 8; px < W; px += W / 4) { x.fillStyle = '#9a8f7c'; x.fillRect(px - 3, H * 0.16, 6, foot - H * 0.16 + 18); }   // the posts
    for (let px = W / 16; px < W; px += W / 8) {                                                                       // each vine: a stem, then its leaves
        const lean = (rnd() - 0.5) * 14;
        x.strokeStyle = '#4a3324'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, foot + 16); x.quadraticCurveTo(px + lean, H * 0.7, px + lean * 0.4, H * 0.5); x.stroke();
        for (let i = 0; i < 46; i++) {
            const lx = px + (rnd() - 0.5) * W / 6.2, ly = H * (0.12 + rnd() * 0.5), r = 7 + rnd() * 7, t = rnd(), sh = 0.72 + 0.4 * (1 - ly / H);
            const g = t < 0.3 ? [48, 76, 34] : t < 0.75 ? [68, 100, 42] : [98, 128, 54];
            lap(lx, () => { x.fillStyle = `rgb(${Math.round(g[0] * sh)},${Math.round(g[1] * sh)},${Math.round(g[2] * sh)})`; x.beginPath(); x.ellipse(0, ly, r, r * 0.8, rnd() * 3, 0, 7); x.fill(); });
        }
    }
}
