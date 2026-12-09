// Formula for Victory: the DESERT. Scenery parts for any circuit that stands in a dry, stony desert (the first is
// Bahrain, the second Qatar; a later one only has to call these from its own scenery file). All made in code, plus
// the game's own sand picture and the palm that scenery.js paints. Nothing is downloaded and nothing is named.
//   desertLand(ctx, options)    the ground: one mesh that follows the road's heights (as at Spa and in Austria), stony
//                               flats in two colours and fields of low dunes away from the road, hollows for pools of
//                               water. At night it is bright beside the road and fades into the dark beyond the lights.
//   desertVerge(ctx, options)   the strip of dusty sand along both sides of the road that covers the join with the land
//   new DesertBits(ctx, land)   low rocky outcrops, dry scrub, and oases (a pool with palms round it), each baked into
//                               one thing to draw: rocks(...), scrub(...), oasis(...), then build(ctx). Given the
//                               circuit's own Quads, the rocks and pools go in with its other shapes and cost nothing
//   floodMasts(ctx, options)    tall floodlight masts beside the road, and the even wash of light they throw on it
//   sailStands(ctx, list, ...)  small grandstands under white tent roofs, peaked like sails
// A night race is lit the cheap way the other night circuits are (see jeddah-scenery.js): no extra lights. The
// 'sun' is the glow of the floodlights from above; the sand, the rocks and the plants are simply painted darker the
// further they are from the road.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD } from './common.js';

// the colours of the desert, as they are painted on the sand picture (which is itself pale sand)
export const DESERT = {
    sand: [0.95, 0.86, 0.7],         // open sand beside the road
    dune: [1.0, 0.9, 0.7],           // the paler, more golden sand of the dunes
    stone: [0.7, 0.62, 0.52],        // stony flats: grey-brown gravel and pebbles
    dark: [0.07, 0.1, 0.2],          // how much of each colour is left beyond the floodlights (a little moonlight, bluer)
    rock: [[0.56, 0.47, 0.38], [0.5, 0.43, 0.36], [0.62, 0.52, 0.4], [0.45, 0.4, 0.35]],
    verge: 0xf0dcb8
};
const wallOf = (s, side) => side > 0 ? s.wl : s.wr;
// a number between 0 and 1 for a spot on the map, the same every time (for patterns that must not change from race to race)
const hash = (x, z) => { const q = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return q - Math.floor(q); };

// =====================================================================
//  THE LAND
//  options: cell, margin (how far beyond the lap the mesh reaches), drop (how far below the road the ground beside it
//  is), verge, flatBeyond(sample, side) (how far beyond its wall the ground beside the road is kept level with it),
//  night (true: dark beyond the lights), reach [metres from the road where the light begins to fade, where it is gone],
//  dunes (how high the dunes are, metres), dunesFrom [metres from the road where they begin, where they are full
//  height], wind (the direction the dunes' crests lie across, radians), pools [[x, z, radius], ...] (hollows for water),
//  colours (sand, dune, stone and dark, as in DESERT: another desert's own shades), cover (how much more of the land is
//  dune field and how much less is stony flat: 0 as at first, up to about 0.4 for dunes nearly everywhere), tile (how
//  many metres one copy of the sand picture covers: more for smoother-looking sand).
//  Returns { ground(x, z), light(x, z), beside(x, z), fromEdge(x, z), infield(x, z), dune(x, z), box, pools }.
// =====================================================================
export function desertLand(ctx, o = {}) {
    const { T, group } = ctx, { samples, N } = T;
    const { cell = 12, margin = 360, drop = 0.14, verge = 2, flatBeyond = () => verge + 17, night = ctx.circuit.time === 'night', reach = [50, 300], dunes = 7, dunesFrom = [50, 190], wind = 0.6, pools = [], colours = DESERT, cover = 0, tile = 7 } = o;
    const TB = T.box, x0 = TB.minX - margin, z0 = TB.minZ - margin, nx = Math.ceil((TB.maxX - TB.minX + 2 * margin) / cell), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * margin) / cell), x1 = x0 + nx * cell, z1 = z0 + nz * cell;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);            // (for the height of the land between the roads: every fifth sample)
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // The dunes: long ridges lying across the wind, each with a long gentle slope up and a short steep one down, in
    // fields with stony flats between them. Returns [how much of a dune field this spot is (0 to 1), its height (0 to 1)].
    const cw = Math.cos(wind), sw = Math.sin(wind);
    const dune = (x, z) => {
        const u = x * cw + z * sw, v = -x * sw + z * cw;
        const field = smooth(0.5 - cover, 0.74 - cover, 0.5 + 0.5 * Math.sin(x * 0.0062 + 1.3) * Math.cos(z * 0.0055 + 0.4) + 0.2 * Math.sin((x - z) * 0.0101 + 2));
        let t = u / 96 + 0.42 * Math.sin(v / 150 + 0.7) + 0.15 * Math.sin(v / 47); t -= Math.floor(t);
        const crest = t < 0.72 ? smooth(0, 0.72, t) : smooth(1, 0.72, t);
        return [field, field * (0.22 + 0.78 * crest) * (0.7 + 0.3 * Math.sin(v / 210 + 2.2))];
    };
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next; away from
    // them the dunes rise; beside a road it is level with that road (a touch below it); and where one road runs lower
    // than another close by, the lower one wins. So the land is never above the road beside it.
    function land(x, z, info) {
        let sum = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sum += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), [field, high] = dune(x, z), away = smooth(dunesFrom[0], dunesFrom[1], dist) * smooth(0, 180, fromEdge(x, z));
        let y = sy / sum + dunes * high * away + 0.5 * Math.sin(x * 0.019 + 0.8) * Math.sin(z * 0.023 + 1.9) * smooth(40, 140, dist);
        let near = null, nd = Infinity, low = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < low) low = r.p.y;
        });
        if (near && nd < 30) y = near.p.y - drop + (y - near.p.y + drop) * smooth(0, 30, nd);
        if (low - drop < y) y = low - drop;
        if (info) { info.dist = dist; info.road = nd; info.field = field * away; }
        return y;
    }
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };

    // the hollows for the pools: each is dug a little below the land at its middle, and the water lies just under the rim
    const ponds = pools.map(([x, z, r]) => ({ x, z, r, y: land(x, z) - 0.2 }));
    const W = nx + 1, count = W * (nz + 1), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), uv = new Float32Array(count * 2), lit = new Float32Array(count), idx = new Uint32Array(nx * nz * 6), info = {};
    const { sand, dune: gold, stone, dark } = colours;
    let n = 0;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + i * cell, z = z0 + j * cell, k = j * W + i; let y = land(x, z, info);
        for (const p of ponds) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r * 1.9) y += (Math.min(y, p.y - 0.55) - y) * smooth(p.r * 1.9, p.r * 0.8, d); }
        // (stony flats in patches of two colours, pale sand in the dune fields and right beside the road; a little speckle)
        const patch = smooth(0.35, 0.65, 0.5 + 0.5 * Math.sin(x * 0.0061 + 2.1) * Math.sin(z * 0.0053 + 0.3) + 0.25 * Math.sin((x + z) * 0.013)), nearRoad = smooth(60, 16, info.road), f = Math.max(info.field, nearRoad * 0.6), speck = 0.94 + 0.12 * hash(i, j);
        const k2 = night ? 1 - smooth(reach[0], reach[1], info.dist) : 1; lit[k] = k2;
        for (let c = 0; c < 3; c++) { const flat = stone[c] + (sand[c] - stone[c]) * patch, v = (flat + (gold[c] - flat) * f) * speck; col[k * 3 + c] = v * (k2 + (1 - k2) * dark[c]); }
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; uv[k * 2] = x / tile; uv[k * 2 + 1] = z / tile;
        if (i < nx && j < nz) { idx[n++] = k; idx[n++] = k + W; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + W; idx[n++] = k + W + 1; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const mat = SC.photoMat('coast_sand_01', 1, 1, 0xffffff); mat.vertexColors = true;
    const mesh = new THREE.Mesh(g, mat); mesh.name = 'desertLand'; mesh.receiveShadow = true; mesh.userData.always = true; group.add(mesh);
    // beyond the edge of that mesh the desert carries on out into the haze, at the height and in the colour it has at
    // each point along the edge
    {
        const q = new Quads(true), far = 3600;
        const P = (i, j) => { const k = (j * W + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = (i, j) => { const k = (j * W + i) * 3; return [col[k] * 0.25, col[k + 1] * 0.19, col[k + 2] * 0.12]; };   // (this far mesh has no picture: these are the sand picture's own average colour)
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1), ca = C(i0, j0), cb = C(i1, j1); q.add(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], undefined, [ca, cb, ca, cb]); };
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, 0, -1); out(i, nz, i + 1, nz, 0, 1); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, dz] of [[0, 0, -1, -1], [nx, 0, 1, -1], [0, nz, -1, 1], [nx, nz, 1, 1]]) { const a = P(i, j); q.add(a, [a[0] + dx * far, a[1], a[2]], [a[0], a[1], a[2] + dz * far], [a[0] + dx * far, a[1], a[2] + dz * far], undefined, C(i, j)); }
        const fm = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); fm.name = 'desertFar'; fm.userData.always = true; fm.userData.noProbe = true; group.add(fm);
    }
    const ground = (x, z) => gridHeight(pos, x0, z0, nx, nz, cell, x, z);   // (the height of the land where it is drawn)
    // how brightly a spot is lit (1 beside the road, 0 beyond the lights; always 1 by day), from the same numbers as the land
    const light = (x, z) => { const fi = Math.max(0, Math.min(nx - 1e-6, (x - x0) / cell)), fj = Math.max(0, Math.min(nz - 1e-6, (z - z0) / cell)), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, k = j * W + i; return (lit[k] * (1 - u) + lit[k + 1] * u) * (1 - v) + (lit[k + W] * (1 - u) + lit[k + W + 1] * u) * v; };
    return { ground, light, beside, fromEdge, infield, dune: (x, z) => dune(x, z)[0], box: { x0, z0, x1, z1 }, pools: ponds, night, mesh };
}

// The dusty verge along both sides of the road, under the run-off and a little way beyond the wall, and the bank down
// from it to the land beyond. (The land's own mesh is too coarse to meet the road cleanly: this covers the join.)
export function desertVerge(ctx, { verge = 2, tint = DESERT.verge } = {}) {
    const { T, group } = ctx, { samples, N } = T;
    const mat = SC.photoMat('coast_sand_01', 1, 1, tint); mat.side = THREE.DoubleSide;
    const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
    const prof = (s, i, side) => {
        const wall = wallOf(s, side); let a = wall + verge, b = a + 3, c = a + 9;
        if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }   // (the inside of a tight corner: no room for more)
        const pts = [[side * c, -7], [side * b, -1.3], [side * a, -0.07], [side * s.hw, -0.07]];
        return side > 0 ? pts : pts.reverse();
    };
    for (let i0 = 0; i0 < N; i0 += N) {   // (the whole lap in one piece: one thing for a tablet to draw)
        const g = new Geo(), i1 = Math.min(N, i0 + N);
        for (const side of [1, -1]) sweep(T, g, i0, i1, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
        const m = g.mesh(mat); if (m) { m.name = 'desertVerge'; m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    }
    return mat;
}

// =====================================================================
//  ROCKS, SCRUB AND OASES: each kind is baked into one thing to draw
// =====================================================================
export class DesertBits {
    // solid, glow: the circuit's own Quads for plain-coloured things and for things that shine, if it has them: the rocks,
    // the pools and the little lamps then go in with them and cost nothing more to draw (build() makes only what is its own)
    constructor(ctx, land, { solid = null, glow = null } = {}) { this.T = ctx.T; this.land = land; this.own = { solid: !solid, glow: !glow }; this.solid = solid || new Quads(true); this.plants = new Quads(true); this.water = solid || new Quads(true); this.glow = glow || new Quads(true); this.palms = []; this.counts = { rocks: 0, scrub: 0, palms: 0 }; }
    // a low outcrop of weathered rock: a few squat, many-sided lumps close together, sunk a little into the sand
    outcrop(x, z, size = 1) {
        const L = this.land, k = L.light(x, z), base = DESERT.rock[Math.floor(Math.random() * DESERT.rock.length)], lumps = 2 + Math.floor(Math.random() * 4);
        for (let m = 0; m < lumps; m++) {
            const a = Math.random() * 6.283, far = m ? (1.2 + Math.random() * 2.6) * size : 0, cx = x + Math.cos(a) * far, cz = z + Math.sin(a) * far, w = (m ? 0.9 + Math.random() * 2.2 : 2.2 + Math.random() * 2.6) * size, h = w * (0.28 + Math.random() * 0.3), y = L.ground(cx, cz);
            const sides = size > 1.3 ? 6 : 5, turn = Math.random() * 6.283, tilt = (Math.random() - 0.5) * 0.5, lean = Math.random() * 6.283;
            const ringAt = (r, up) => Array.from({ length: sides }, (_, i) => { const b = turn + i / sides * 6.283, rr = r * (0.78 + 0.34 * hash(cx + i * 3.1, cz + up * 7.7)); return [cx + Math.cos(b) * rr, y + up + Math.cos(b - lean) * tilt * rr * (up > 0 ? 1 : 0), cz + Math.sin(b) * rr]; });
            const rings = [ringAt(w / 2, -0.7), ringAt(w * 0.46, h * 0.45), ringAt(w * 0.27, h)], top = [cx + (Math.random() - 0.5) * w * 0.1, y + h * 1.06, cz + (Math.random() - 0.5) * w * 0.1];
            for (let i = 0; i < sides; i++) {
                const j = (i + 1) % sides, b = turn + (i + 0.5) / sides * 6.283, face = 0.74 + 0.26 * Math.cos(b - 0.9), c = (v, e) => v * e * face * (0.9 + 0.2 * hash(cx + i, cz + m)) * (k + (1 - k) * 0.11);
                this.solid.add(rings[0][i], rings[0][j], rings[1][i], rings[1][j], undefined, [base.map(v => c(v, 0.62)), base.map(v => c(v, 0.62)), base.map(v => c(v, 0.9)), base.map(v => c(v, 0.9))]);
                if (size > 1.3) { this.solid.add(rings[1][i], rings[1][j], rings[2][i], rings[2][j], undefined, base.map(v => c(v, 1.0))); this.solid.add(rings[2][i], rings[2][j], top, top, undefined, base.map(v => c(v, 1.16))); }
                else this.solid.add(rings[1][i], rings[1][j], top, top, undefined, base.map(v => c(v, 1.08)));   // (a small rock: one band fewer)
            }
        }
        this.counts.rocks++;
    }
    // a dry desert bush: two upright pictures crossed, standing on the sand
    bush(x, z, size = 1) {
        const L = this.land, k = L.light(x, z), y = L.ground(x, z) - 0.06, w = (0.9 + Math.random() * 0.9) * size, h = w * (0.6 + Math.random() * 0.3), a = Math.random() * 3.1416, u = Math.floor(Math.random() * 4) / 4, tone = (0.8 + Math.random() * 0.3) * (k + (1 - k) * 0.12), col = [tone, tone, tone];
        // (each picture is put in twice, once facing each way: every face is then lit from above like the sand, whichever side is seen)
        for (const b of [a, a + 1.5708, a + 3.1416, a + 4.7124]) { const dx = Math.cos(b) * w / 2, dz = Math.sin(b) * w / 2; this.plants.add([x - dx, y, z - dz], [x + dx, y, z + dz], [x - dx, y + h, z - dz], [x + dx, y + h, z + dz], [u, 0, u + 0.25, 0, u, 1, u + 0.25, 1], col); }
        this.counts.scrub++;
    }
    // An oasis: the pool that desertLand dug (give the same [x, z, radius]), reeds and bushes at the water's edge and a
    // grove of palms round it. free(x, z): may a palm stand here? lamps: a small warm lamp in the sand under some palms.
    oasis(x, z, r, palms = 16, free = () => true, lamps = true) {
        const L = this.land, p = L.pools.find(q => q.x === x && q.z === z), k = L.light(x, z);
        if (p) { const n = 14, dim = k + (1 - k) * 0.25, wet = L.night ? 0.5 : 1, mid = [0.05 * dim * wet, 0.16 * dim * wet, 0.2 * dim * wet], rim = [0.1 * dim * wet, 0.24 * dim * wet, 0.26 * dim * wet], c = [x, p.y, z];
            for (let i = 0; i < n; i += 2) { const P = j => { const a = j / n * 6.283; return [x + Math.cos(a) * r * 1.7, p.y, z + Math.sin(a) * r * 1.7]; }; this.water.add(c, P(i), P(i + 2), P(i + 1), undefined, [mid, rim, rim, rim]); } }
        for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, d = r * (0.95 + Math.random() * 0.75); this.bush(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.9 + Math.random() * 0.8); }
        for (let i = 0, tries = 0; i < palms && tries < palms * 12; tries++) {
            const a = Math.random() * 6.283, d = r * (1.15 + Math.random() * 1.9), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!free(px, pz)) continue;
            this.palm(px, pz, 0.75 + Math.random() * 0.45, lamps && i % 3 === 0); i++;
        }
    }
    // one palm (the tall palm that scenery.js paints), lit by how near the road it stands; lamp: a little warm lamp at its foot
    palm(x, z, size = 1, lamp = false) {
        const L = this.land, k = L.light(x, z), y = L.ground(x, z);
        // (at night the game dims every tree and turns it blue: a palm under the floodlights is given its own colour back)
        this.palms.push({ x, z, y: y - 0.1, size, shadow: k > 0.5, tint: L.night ? [0.4 + 1.9 * k, 0.4 + 1.65 * k, 0.44 + 0.8 * k] : null });
        if (lamp && L.night) this.glow.box(x + 0.8, z + 0.5, 0, 0.3, 0.3, y - 0.1, y + 0.24, () => [0, 0, 0, 0], [1.7, 1.3, 0.7]);
        this.counts.palms++;
    }
    // a spot for something: beside the road (so many metres beyond its wall, on either side), or anywhere on the land
    spot(roadside, from, to) {
        const box = this.land.box;
        if (Math.random() >= roadside) return [box.x0 + 30 + Math.random() * (box.x1 - box.x0 - 60), box.z0 + 30 + Math.random() * (box.z1 - box.z0 - 60)];
        const T = this.T, d = Math.random() * T.trackLen, side = Math.random() < 0.5 ? 1 : -1, s = T.sampleAt(d), p = T.pathAt(d, side * (wallOf(s, side) + from + (to - from) * Math.random() ** 1.5), 0);
        return [p.x, p.z];
    }
    // rocks scattered where free(x, z) allows: more of them on the stony flats than in the dunes. roadside: how many
    // of them (0 to 1) lie within sight of the road, 10 to 110 m beyond its wall; the rest anywhere
    rocks(n, free, roadside = 0.45) {
        for (let made = 0, tries = 0; made < n && tries < n * 30; tries++) {
            const [x, z] = this.spot(roadside, 10, 110), k = this.land.light(x, z);
            if (k < 0.04 && Math.random() < 0.8 || this.land.dune(x, z) > 0.5 && Math.random() < 0.75 || !free(x, z)) continue;
            this.outcrop(x, z, 0.7 + Math.random() * Math.random() * 1.9); made++;
        }
    }
    // scrub in loose clumps (a desert's bushes grow where a little water gathers), thinning out into the dark
    scrub(n, free, roadside = 0.6) {
        for (let made = 0, tries = 0; made < n && tries < n * 30; tries++) {
            const [x, z] = this.spot(roadside, 5, 90), k = this.land.light(x, z);
            if (k < 0.05 && Math.random() < 0.9 || !free(x, z)) continue;
            const clump = 1 + Math.floor(Math.random() * 4);
            for (let c = 0; c < clump && made < n; c++) { const bx = x + (Math.random() - 0.5) * 9 * (c ? 1 : 0), bz = z + (Math.random() - 0.5) * 9 * (c ? 1 : 0); if (c && !free(bx, bz)) continue; this.bush(bx, bz); made++; }
        }
    }
    // put it all in the scene: the rocks are one thing to draw, the bushes one, the pools one, the palms one (and their shadows)
    build(ctx) {
        const { group } = ctx, add = (m, far) => { m.userData.noProbe = true; if (far) m.userData.far = far; else m.userData.always = true; m.raycast = () => {}; group.add(m); return m; };
        if (this.own.solid && !this.solid.empty) { const m = add(this.solid.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }))); m.name = 'desertRocks'; m.receiveShadow = true; }
        if (!this.plants.empty) {
            const m = add(this.plants.mesh(new THREE.MeshStandardMaterial({ map: scrubPicture(), vertexColors: true, alphaTest: 0.5, roughness: 1 }))); m.name = 'desertScrub';
            const nrm = m.geometry.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);   // (lit like the sand they stand on, whichever way each picture faces)
        }
        if (this.own.solid && !this.water.empty) add(this.water.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.4, side: THREE.DoubleSide }))).name = 'desertPools';
        if (this.own.glow && !this.glow.empty) add(this.glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))).name = 'desertLamps';
        if (this.palms.length) {
            const before = group.children.length;
            SC.plantTrees(ctx, this.palms, [['palm', 1]]);
            for (let i = before; i < group.children.length; i++) if (group.children[i].userData.treeShadows) group.children[i].userData.noProbe = true;
        }
        ctx.treeCount = (ctx.treeCount || 0) + this.palms.length + this.counts.scrub;
        return this.counts;
    }
}
// the picture every bush is cut from: four dry, twiggy desert bushes side by side (straw, grey-green and olive)
let scrubTex = null;
function scrubPicture() {
    if (scrubTex) return scrubTex;
    scrubTex = SC.canvasTex(512, 128, (x, w, h) => {
        x.clearRect(0, 0, w, h); x.lineCap = 'round';
        const tones = [['#8d8a5c', '#b4a970', '#6f7048'], ['#a39a6a', '#c9bb84', '#7f7a50'], ['#7b8560', '#9da578', '#5f6a48'], ['#b09c6c', '#d2c08c', '#8a7a52']];
        for (let b = 0; b < 4; b++) {
            const cx = b * 128 + 64, [mid, pale, deep] = tones[b];
            for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 46; i++) {
                const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, len = 34 + Math.random() * 62, bend = (Math.random() - 0.5) * 30, ex = cx + Math.cos(a) * len * 0.62, ey = h - 3 + Math.sin(a) * len;
                x.strokeStyle = pass === 0 ? deep : pass === 1 ? mid : pale; x.lineWidth = pass === 0 ? 3.4 : pass === 1 ? 2.4 : 1.5;
                x.beginPath(); x.moveTo(cx + (Math.random() - 0.5) * 12, h - 2); x.quadraticCurveTo(cx + Math.cos(a) * len * 0.3 + bend, h - 2 + Math.sin(a) * len * 0.5, Math.max(b * 128 + 5, Math.min(b * 128 + 123, ex)), Math.max(4, ey)); x.stroke();
            }
        }
    }, false);
    scrubTex.anisotropy = 4;
    return scrubTex;
}

// =====================================================================
//  THE FLOODLIGHTS: tall masts beside the road, each with a rack of lamps at its top turned towards the track, and the
//  light they throw on the road: one see-through layer over the road and its run-off, nearly even all the way round
//  (a tall mast lights a long stretch, unlike a street lamp), a little brighter under each mast.
//  options: every (metres between masts), height, place(d, side) -> how far beyond the wall this mast stands, or null
//  for none on that side (the other side is then tried), props and glow (Quads to add the steel and the lamps to),
//  both (true: a mast on each side at every place, facing each other, instead of one on alternate sides), wide and rows
//  (the rack of lamps: how wide it is in metres, and how many rows of lamps it carries).
//  Returns the list of masts: [metres round the lap, side, x, z, height].
// =====================================================================
export function floodMasts(ctx, { every = 78, height = 27, place = () => 2.6, props, glow, pools = true, strength = 0.5, both = false, wide = 4.6, rows = 3 } = {}) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, noUv = () => [0, 0, 0, 0], masts = [], lamps = [];
    const steel = [0.33, 0.35, 0.39], dark = [0.14, 0.15, 0.17], white = [2.3, 2.2, 2.0];
    const count = Math.round(L / every), step = L / count;
    for (let k = 0; k < count; k++) {
        const d = (k + 0.5) * step, s = T.sampleAt(d), stood = [];
        for (let side of both ? [1, -1] : [k % 2 ? 1 : -1]) {
            let out = place(d, side);
            if (out == null) { if (both) continue; side = -side; out = place(d, side); if (out == null) continue; }
            const p = T.pathAt(d, side * (wallOf(s, side) + out), 0), H = height + (out > 12 ? 7 : 0), hd = p.heading + (side > 0 ? Math.PI : 0), y0 = p.y - 4;
            // (hd: the rack faces the road. Its own x runs along the track, its own z away from the road.)
            const c = Math.cos(hd), sn = Math.sin(hd), P = (lx, y, lz) => [p.x + lx * c + lz * sn, p.y + y, p.z - lx * sn + lz * c];
            props.box(p.x, p.z, hd, 0.7, 0.7, y0, p.y + H * 0.5, noUv, steel, false, [0.8, 1, 0.8]); props.box(p.x, p.z, hd, 0.5, 0.5, p.y + H * 0.5, p.y + H, noUv, steel, false, [1, 1, 0.8]);
            // the rack: a dark frame leaning out towards the track, rows of lamps on its face (three, unless told otherwise)
            const w = wide, top = H + 1.5, bot = H - 1.7, lean = 0.9;
            props.add(P(-w / 2, bot, 0.06), P(w / 2, bot, 0.06), P(-w / 2, top, -lean + 0.06), P(w / 2, top, -lean + 0.06), undefined, dark);
            for (let r = 0; r < rows; r++) { const a = (r + 0.12) / rows, b = (r + 0.88) / rows, ya = bot + (top - bot) * a, yb = bot + (top - bot) * b, za = -lean * a - 0.05, zb = -lean * b - 0.05; glow.add(P(-w / 2 + 0.25, ya, za), P(w / 2 - 0.25, ya, za), P(-w / 2 + 0.25, yb, zb), P(w / 2 - 0.25, yb, zb), undefined, white); }
            masts.push([d, side, p.x, p.z, H]); stood.push(side);
        }
        if (stood.length) lamps.push([d, stood.length > 1 ? 0 : stood[0]]);   // (where the light comes from: one side, or 0 for a pair lighting the road from both)
    }
    if (pools && lamps.length) {
        const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
        mat.userData.lightPools = true;
        const COLS = 6, sorted = lamps.slice().sort((a, b) => a[0] - b[0]), nearest = d => { let best = 0, bd = 1e9; sorted.forEach((m, i) => { const e = Math.abs(wrapD(d - m[0], L)); if (e < bd) { bd = e; best = i; } }); return [-1, 0, 1].map(j => sorted[(best + j + sorted.length) % sorted.length]); };
        const spread = (every * 0.62) ** 2 * 2;
        for (let i0 = 0; i0 < N; i0 += N) {   // (the whole lap in one piece, always drawn: one thing to draw, not one for each stretch in sight)
            const g = new Geo(4), i1 = Math.min(N, i0 + N);
            for (let i = i0; i <= i1; i += 2) {
                const s = samples[i % N], base = g.count, close = nearest(s.d);
                for (let j = 0; j <= COLS; j++) {
                    const lat = -s.wr + (s.wl + s.wr) * j / COLS; let a = 0.16;
                    for (const [ld, side] of close) { const dd = wrapD(s.d - ld, L), cx = side * s.hw * 0.5; a += strength * Math.exp(-(dd * dd) / spread) * (0.55 + 0.45 * Math.exp(-((lat - cx) ** 2) / (s.hw * s.hw * 2.4))); }
                    g.pos.push(s.p.x + s.n.x * lat, s.p.y + 0.05, s.p.z + s.n.z * lat); g.col.push(0.25, 0.24, 0.215, Math.min(0.6, a)); g.uv.push(0, 0);
                }
                if (i > i0) g.quadRow(base - COLS - 1, base, COLS + 1, false);
            }
            const m = g.mesh(mat, { renderOrder: 2 }); m.name = 'floodPools'; m.userData.always = true; m.userData.noProbe = true; m.raycast = () => {}; group.add(m);
        }
    }
    return masts;
}

// =====================================================================
//  GRANDSTANDS UNDER SAILS: the usual grandstand (see scenery.js) without its steel roof, under a row of white tent
//  roofs instead, each pulled up to a peak like a sail, on slim white masts.
//  list: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, seat colour], as buildStands
//  takes. props: Quads for the canopies, their masts and the wall along the back. cloth: the colour of the cloth.
// =====================================================================
export function sailStands(ctx, list, props, { seats = 0xCE1126, far = 950, cloth = [0.96, 0.95, 0.92] } = {}) {
    const { T, group } = ctx, noUv = () => [0, 0, 0, 0], made = [];
    for (const [d, side, len, rows, gap, colour] of list) {
        const s = T.sampleAt(d), lat = side * (wallOf(s, side) + gap), st = SC.grandstand(ctx, d, lat, len, rows, colour || seats, false);
        st.userData.far = far; st.userData.noProbe = true; made.push(st);
        // (the stand's own measurements: x along the track, z away from the road, from its front wall)
        const p = T.pathAt(d, lat, 0), hd = p.heading + (lat > 0 ? Math.PI : 0), c = Math.cos(hd), sn = Math.sin(hd), P = (lx, y, lz) => [p.x + lx * c + lz * sn, p.y + y, p.z - lx * sn + lz * c];
        const R = rows >= 9 ? 10 : 7, deep = R * 0.85 + 1.2, back = 1.6 + R * 0.42 + 1.1, bays = Math.max(1, Math.round(len / 10)), eave = back + 2.4, peak = eave + 4.2, z0 = -1.4, z1 = deep + 0.9, zm = (z0 + z1) / 2;
        // the wall along the back, and a footing under the whole stand for where the ground falls away
        const mid = P(0, 0, deep + 0.25); props.box(mid[0], mid[2], hd, bays * 10, 0.3, p.y - 3, p.y + back, noUv, [0.8, 0.78, 0.72], true, [0.6, 1, 0.8]);
        const foot = P(0, 0, deep / 2); props.box(foot[0], foot[2], hd, bays * 10 + 0.6, deep + 0.6, p.y - 4, p.y - 0.02, noUv, [0.62, 0.6, 0.56], false);
        for (let b = 0; b < bays; b++) {
            const xa = (b - bays / 2) * 10, xb = xa + 10, xm = xa + 5, tip = P(xm, peak, zm), shade = (v, k) => v.map(e => e * k);
            // four sloping pieces of cloth up to the peak, each sagging a little along its lower edge (drawn as two halves)
            const edge = [[xa, z0], [xb, z0], [xb, z1], [xa, z1]];
            for (let f = 0; f < 4; f++) {
                const [ax, az] = edge[f], [bx, bz] = edge[(f + 1) % 4], mx = (ax + bx) / 2, mz = (az + bz) / 2, sag = P(mx + (xm - mx) * 0.16, eave - 0.85, mz + (zm - mz) * 0.16), k = [1, 0.84, 0.74, 0.9][f];
                props.add(P(ax, eave, az), sag, tip, tip, undefined, [shade(cloth, k * 0.9), shade(cloth, k * 0.82), shade(cloth, k * 1.04), shade(cloth, k * 1.04)]);
                props.add(sag, P(bx, eave, bz), tip, tip, undefined, [shade(cloth, k * 0.82), shade(cloth, k * 0.9), shade(cloth, k * 1.04), shade(cloth, k * 1.04)]);
            }
            for (const [mx, mz] of b ? [[xb, z0], [xb, z1]] : [[xa, z0], [xa, z1], [xb, z0], [xb, z1]]) { const q = P(mx, 0, mz); props.box(q[0], q[2], hd, 0.22, 0.22, p.y - 1, p.y + eave + 0.5, noUv, [0.86, 0.86, 0.84], false); }
            const q = P(xm, 0, zm); props.box(q[0], q[2], hd, 0.16, 0.16, p.y + peak - 0.1, p.y + peak + 1.5, noUv, [0.86, 0.86, 0.84], false);   // the little spike at the peak
        }
    }
    for (const st of made) { const m = SC.mergeStatic([st]); m.name = 'sailStand'; group.add(m); }
    ctx.standList = [...(ctx.standList || []), ...list];   // (the sponsors' banners want to know where every stand is: see dressing.js)
    return made.length;
}
