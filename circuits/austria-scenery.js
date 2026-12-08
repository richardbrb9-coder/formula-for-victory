// Formula for Victory: what stands around Austria's circuit. All made in code (plus the shared tree pictures,
// grandstand and pit building parts): one big green hillside, which the road climbs to the hairpin at the top and
// comes down again; bright mountain meadows round the lap, pine forest on the slopes above it, grass terraces for the
// crowd cut into the hill, the pits and a glass-fronted paddock building along the start straight, and a village with
// its church and a few farms on the floor of the valley below.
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
    [4040, 1, 70, 10, 3.5], [4115, 1, 70, 10, 3.5], [4190, 1, 70, 10, 3.5], [4265, 1, 70, 10, 3.5], [34, 1, 70, 10, 3.5], [109, 1, 70, 10, 3.5],   // the start straight, opposite the pits
    [1262, 1, 50, 8, 4],                                                          // round the outside of the Turn 3 hairpin, at the top of the hill
    [2085, 1, 50, 8, 4],                                                          // Turn 4
    [2895, -1, 50, 7, 4],                                                         // Turn 7, at the bottom of the infield
    [3300, 1, 60, 7, 4], [3375, 1, 60, 7, 4],                                     // the straight behind the paddock
    [3650, 1, 50, 7, 4]                                                           // Turn 9
];
// grass terraces cut into the hillside, where the crowd stands to watch: [from, to (metres round the lap), side]
const TERRACES = [[262, 408, 1], [520, 850, 1], [1430, 1890, 1]];                 // outside Turn 1, beside the climb, above the top straight
const TERRACE = { out: 5, tread: 3.2, rise: 0.72, steps: 5 };
const BRAKING = [300, 1240, 2060, 2530];                                          // the big stops: Turns 1, 3, 4 and 6
const PITS = { from: 3990, to: 190, front: 27, deep: 60, sections: 5 };           // the pit building: four blocks of five garages, on the right of the start straight
const HOUSE = { at: 58, len: 44, deep: 14, tall: 11.5 };                          // the paddock building, in line with the garages just past them
// the village on the floor of the valley, below the last two corners: [x, z] of its church, on the map (metres)
const VILLAGE = [705, 455];
// farms out in the meadows: [x, z, which way the house faces]
const FARMS = [[-330, 575, 0.3], [235, 590, -0.2], [905, 150, 1.2], [835, -270, 0.9], [-790, 170, 2.0], [-170, -640, 0.1]];
const CELL = 12, MARGIN = 360, VERGE = 2, DROP = 0.14;
const WALLS = [[0.95, 0.94, 0.9], [0.92, 0.9, 0.82], [0.96, 0.92, 0.8], [0.9, 0.88, 0.84]];
const ROOFS = [[0.4, 0.1, 0.07], [0.33, 0.1, 0.07], [0.25, 0.13, 0.1], [0.17, 0.17, 0.19]];
const TIMBER = [[0.42, 0.29, 0.19], [0.36, 0.25, 0.17], [0.47, 0.33, 0.21]];

export function austriaScenery(ctx) {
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
    // how far up the hillside a spot is: the whole place slopes up to the north-west, from the valley floor in the
    // south-east (below the last corners and the start straight) to the forest above the hairpin
    const up = (x, z) => -0.8 * z - 0.6 * x;
    const slope = (x, z) => { const u = up(x, z), v = 26 + 0.05 * u; return 2.5 + 4 * Math.log(1 + Math.exp((v - 2.5) / 4)) + 0.00007 * Math.max(0, u - 250) ** 2; };   // (levels out into the valley floor, steepens above the circuit)
    const hills = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0049 + 1.9) * Math.cos(z * 0.0057 + 0.8) + 0.2 * Math.sin(x * 0.011 + z * 0.009 + 0.6);
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next; away from
    // them it becomes the hillside itself, rolling more the higher it goes; beside a road it is level with that road (a
    // touch below it); and where one road runs lower than another close by, the lower one wins.
    function land(x, z, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), base = sy / sw;
        let y = base + (slope(x, z) - base) * smooth(110, 420, dist) + 46 * hills(x, z) * smooth(60, 330, dist) * smooth(-350, 450, up(x, z)) * smooth(0, 250, fromEdge(x, z));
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

    // is a spot inside the lap? (the infield is open meadow, so that the hill can be seen across it)
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };

    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)
    // --- the land itself: one mesh, bright meadow grass, dark under the pines ---
    // (0 open meadow, 1 thick forest: forest all over the upper slopes, and in patches lower down)
    const woods = (x, z) => { const n = 0.5 + 0.5 * Math.sin(x * 0.009 + 0.7) * Math.sin(z * 0.011 + 2.1) + 0.25 * Math.sin((x + z) * 0.019); return Math.max(smooth(400, 640, up(x, z) + 240 * (n - 0.5)), smooth(0.66, 0.86, n)); };
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6), info = {};
        const c = new THREE.Color(), grass = new THREE.Color(0.84, 0.98, 0.66), mown = new THREE.Color(0.94, 1.0, 0.62), wood = new THREE.Color(0.3, 0.44, 0.3);
        let n = 0;
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i;
            // (meadows in two greens, in long strips the way hay is cut; forest where the woods are, but never right beside the road)
            c.copy(grass).lerp(mown, smooth(0.2, 0.5, 0.5 + 0.5 * Math.sin(x * 0.021 + z * 0.034 + 2 * Math.sin(z * 0.006)))).lerp(wood, woods(x, z) * (infield(x, z) ? 0.12 : 1) * smooth(16, 60, info.road)).offsetHSL(0, 0, (Math.random() - 0.5) * 0.03);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            if (i < nx && j < nz) { idx[n++] = k; idx[n++] = k + nx + 1; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + nx + 1; idx[n++] = k + nx + 2; }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
        const mat = SC.photoMat('leafy_grass', 1, 1, 0x9ad070); mat.vertexColors = true;
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; group.add(m);
        // beyond the edge of that mesh the country carries on out into the haze, at the height (and in the colour) it
        // has at each point along the edge: high and wooded to the north-west, the flat valley floor to the south-east
        const q = new Quads(true), far = 3600, tint = new THREE.Color(0x9ad070).multiplyScalar(0.8);
        const P = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [col[k] * tint.r, col[k + 1] * tint.g, col[k + 2] * tint.b]; };
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1), ca = C(i0, j0), cb = C(i1, j1); q.add(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], undefined, [ca, cb, ca, cb]); };
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, 0, -1); out(i, nz, i + 1, nz, 0, 1); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, dz] of [[0, 0, -1, -1], [nx, 0, 1, -1], [0, nz, -1, 1], [nx, nz, 1, 1]]) { const a = P(i, j); q.add(a, [a[0] + dx * far, a[1], a[2]], [a[0], a[1], a[2] + dz * far], [a[0] + dx * far, a[1], a[2] + dz * far], undefined, C(i, j)); }
        const fm = q.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); fm.userData.always = true; fm.userData.noProbe = true; group.add(fm);
    }

    // --- the grass verge along both sides of the road, and the bank down from it to the land beyond ---
    const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0x86c462); vergeMat.side = THREE.DoubleSide;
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
            const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }   // (left out of the cars' reflections: the land just beneath it is the same green)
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
                // people standing in a loose row, with gaps between them: legs, a coat, a head and now and then a cap, in every colour
                const coats = ['#d8362b', '#f2f2ee', '#1f4fa8', '#f0b21c', '#2c8a4a', '#20242c', '#e8742a', '#8a8f98', '#c23a78', '#3aa6c8'], legs = ['#27324a', '#1d1f24', '#4a4f58', '#5a4a3a'], skin = ['#f0c8a4', '#e2b08a', '#c98f66', '#f6d8bc'];
                x.clearRect(0, 0, w, h);
                for (let px = 16; px < w - 16; px += 27 + Math.random() * 26) {
                    const tall = 96 + Math.random() * 26, top = h - tall, wide = 22 + Math.random() * 6;
                    x.fillStyle = pick(legs); x.fillRect(px - wide * 0.36, top + tall * 0.52, wide * 0.3, tall * 0.48); x.fillRect(px + wide * 0.06, top + tall * 0.52, wide * 0.3, tall * 0.48);
                    x.fillStyle = pick(coats); x.beginPath(); x.roundRect(px - wide / 2, top + tall * 0.17, wide, tall * 0.4, 6); x.fill();
                    x.fillStyle = pick(skin); x.beginPath(); x.arc(px, top + tall * 0.09, tall * 0.085, 0, 7); x.fill();
                    if (Math.random() < 0.4) { x.fillStyle = pick(coats); x.fillRect(px - tall * 0.09, top, tall * 0.18, tall * 0.07); }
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
        // the pit lane from the map, as far as it runs beside the start straight (it leaves the track before the last
        // corner and comes back after the first, where the game has no room for it)
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side < 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 30, PITS.to + 20); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 9, laneMat, roadY, 0.012); lm.userData.always = true; group.add(lm); }
        // the pit building, in blocks that follow the road's gentle slope
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0xC8102E);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks are then drawn as one building)
        const pod = podiumStand('AUSTRIA', ['#C8102E', '#f4f4f0', '#C8102E']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0xC8102E, 1100, 500);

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
    // --- the village and the farms: white walls and steep dark roofs, each standing on the ground where it is drawn ---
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
        const clearOf = (x, z, gap) => { if (fromEdge(x, z) < 40) return false; const b = beside(x, z); return (!b || b.clear > gap) && !built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + 7) ** 2); };
        // the church: a nave, and a tower with a tall pointed spire
        {
            const [x, z] = VILLAGE, hd = 0.35, c = Math.cos(hd), s = Math.sin(hd), tx = x - 11 * c, tz = z + 11 * s, y = ground(tx, tz), P = (lx, lz, yy) => [tx + lx * c + lz * s, yy, tz - lx * s + lz * c];
            house(x, z, hd, 17, 9, 8, 5, [0.96, 0.95, 0.9], [0.4, 0.2, 0.15]);
            props.box(tx, tz, hd, 5.2, 5.2, y - 3, y + 17, noUv, [0.96, 0.95, 0.9], false, [0.8, 1, 0.86]);
            const e = 2.9, ys = y + 17, tip = P(0, 0, ys + 12), cs = [[-e, -e], [e, -e], [e, e], [-e, e]];
            for (let f = 0; f < 4; f++) { const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4]; props.add(P(ax, az, ys), P(bx, bz, ys), tip, tip, undefined, f % 2 ? [0.3, 0.33, 0.3] : [0.38, 0.42, 0.38]); }
        }
        // the village's houses, gathered round the church
        for (let tries = 0, made = 0; made < 30 && tries < 900; tries++) {
            const a = R(0, 6.283), r = 22 + 150 * Math.sqrt(Math.random()), x = VILLAGE[0] + Math.cos(a) * r * 1.2, z = VILLAGE[1] + Math.sin(a) * r * 0.85;
            if (!clearOf(x, z, 45)) continue;
            house(x, z, Math.round(R(-2, 2)) * 0.4 + 0.35, R(9, 14), R(7.5, 9.5), R(4.6, 6.6), R(3.2, 4.6), pick(WALLS), pick(ROOFS)); made++;
        }
        // the farms: a white farmhouse, and a long timber barn beside it
        for (const [x, z, hd] of FARMS) {
            if (!clearOf(x, z, 45)) continue;
            house(x, z, hd, 13, 9, 5.6, 4.2, pick(WALLS), pick(ROOFS));
            const bx = x + Math.cos(hd + 1.2) * 21, bz = z - Math.sin(hd + 1.2) * 21;
            if (clearOf(bx, bz, 45)) house(bx, bz, hd + 1.57, 22, 10.5, 5.2, 5, pick(TIMBER), pick(ROOFS));
        }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(d, PITS.from - 10, PITS.to + 40) || !!terraceAt(d, side, 12) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE TREES: pine forest over the upper slopes, in patches lower down, and open meadow in between
    // =================================================================
    {
        const trees = [], bushes = [], want = Math.round(8200 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            if (built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (terraceAt(b.s.d, b.side, 14) && b.clear < terraceDeep + 9) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            return !nearLane(x, z);
        };
        // first, the trees along the edge of the woods: two or three deep behind the barriers, wherever the forest comes down to the road
        for (let d = 0; d < L && trees.length < want * 0.4; d += 5.2 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(24, 52) : R(10, 24))), 0), w = woods(p.x, p.z);
            if (w < 0.3 || infield(p.x, p.z) || !free(p.x, p.z, 9)) continue;
            trees.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(1.1, 2.0), shadow: k === 0, shade: 0.86 });
        }
        // then the woods themselves, and a tree or two standing alone out in the meadows
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.012 || infield(x, z) && Math.random() < 0.85) continue;                 // (a clump or two in the infield, no more)
            const b = beside(x, z);
            if (b && (b.dist < 40 || Math.random() > smooth(520, 160, b.dist)) || !free(x, z, 9)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(1.2, 2.2), shadow: false, shade: 0.8 + 0.2 * (1 - w) });
        }
        // a row of low bushes here and there behind the barriers
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.12 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(8, 13)), 0); if (free(p.x, p.z, 7)) bushes.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.05, size: R(0.8, 1.2), shadow: false }); } }
        SC.plantTrees(ctx, trees, [['pine', 0.84], ['round', 0.1], ['slim', 0.06]]);
        const before = group.children.length;
        SC.plantTrees(ctx, bushes, SC.TREE_MIX.hedge, false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (the bushes and the trees' shadows are left out of the cars' reflections)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + bushes.length;
    }
    return { update() {} };
}
