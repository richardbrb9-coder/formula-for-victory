// Formula for Victory: what stands around Spa. All made in code (plus the shared tree pictures, grandstand and pit
// building parts): the steep wooded hills of the Ardennes, which the road climbs and plunges through, thick pine forest
// on every side, wide run-off areas, the grandstands on the start straight and at the big corners, the pits inside the
// La Source hairpin, and the long old pit building down the hill towards Eau Rouge.
// The ground is one mesh that follows the road's heights (see suzuka-scenery.js, which works the same way); close to
// the road it is always a little below it, and a strip of grass verge along both sides of the road covers the join.
// The pines are painted in code (see paintPines in scenery.js): nothing was downloaded for this circuit.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]. Only where the road
// is close to level: a grandstand is built level, and on a steep hill one end would hang in the air.
const STANDS = [
    [6790, 1, 70, 10, 3.5], [6865, 1, 70, 10, 3.5], [6940, 1, 70, 10, 3.5], [16, 1, 70, 10, 3.5], [91, 1, 70, 10, 3.5],   // the start straight, opposite the pits
    [300, 1, 50, 8, 4],                                                           // round the outside of La Source
    [2300, 1, 60, 7, 4], [2400, -1, 50, 7, 4],                                    // Les Combes, at the top of the hill
    [3850, -1, 60, 7, 4], [3930, -1, 60, 7, 4],                                   // Pouhon
    [4850, 1, 60, 7, 4], [5060, 1, 50, 7, 4],                                     // Campus and Stavelot
    [6600, 1, 60, 8, 4]                                                           // the chicane
];
const BRAKING = [235, 2260, 2850, 4320, 6590];                                    // the big stops: La Source, Les Combes, Bruxelles, Fagnes, the chicane
const PITS = { from: 6745, to: 120, front: 27, deep: 60, groups: [6845, 6895, 6945, -4], sections: 5 };   // the pit building: four blocks of five garages, on the right of the start straight
const OLD_PITS = { from: 470, to: 760, out: 9, deep: 11 };                        // the long old pit building, on the right going down the hill
const CELL = 12, MARGIN = 360, VERGE = 2, FAR_Y = 46, DROP = 0.14;

export function spaScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };

    // =================================================================
    //  THE LIE OF THE LAND
    // =================================================================
    const TB = T.box, x0 = TB.minX - MARGIN, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX - TB.minX + 2 * MARGIN) / CELL), nz = Math.ceil((TB.maxZ - TB.minZ + 2 * MARGIN) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);            // (for the height of the land between the roads: every fifth sample)
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    const flatBeyond = (s, side) => {
        if (side < 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wr + 17);
        if (side < 0 && inZone(s.d, OLD_PITS.from - 20, OLD_PITS.to + 20)) return OLD_PITS.out + OLD_PITS.deep + 12;
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 16 : VERGE + 17;
    };
    const hills = (x, z) => 0.5 + 0.3 * Math.sin(x * 0.0049 + 1.9) * Math.cos(z * 0.0057 + 0.8) + 0.2 * Math.sin(x * 0.011 + z * 0.009 + 0.6);
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next; away from
    // them it rolls up into hills; beside a road it is level with that road (a touch below it); and where one road
    // runs lower than another close by, the lower one wins.
    function land(x, z, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd);
        let y = sy / sw + 64 * hills(x, z) * smooth(60, 330, dist);
        y = FAR_Y + (y - FAR_Y) * smooth(0, 250, fromEdge(x, z));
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

    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)
    // --- the land itself: one mesh, grass coloured, dark under the pines (which is nearly everywhere) ---
    const woods = (x, z) => smooth(0.2, 0.42, 0.5 + 0.5 * Math.sin(x * 0.009 + 0.7) * Math.sin(z * 0.011 + 2.1) + 0.25 * Math.sin((x + z) * 0.019));   // (0 a clearing, 1 thick forest)
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6), info = {};
        const c = new THREE.Color(), grass = new THREE.Color(0.8, 0.94, 0.7), wood = new THREE.Color(0.3, 0.44, 0.3);
        let n = 0;
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i;
            c.copy(grass).lerp(wood, Math.max(woods(x, z), smooth(170, 300, info.dist)) * smooth(16, 60, info.road)).offsetHSL(0, 0, (Math.random() - 0.5) * 0.03);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
            if (i < nx && j < nz) { idx[n++] = k; idx[n++] = k + nx + 1; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + nx + 1; idx[n++] = k + nx + 2; }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
        const mat = SC.photoMat('leafy_grass', 1, 1, 0x9ad070); mat.vertexColors = true;
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; group.add(m);
        // beyond the edge of that mesh the country carries on, level and wooded, out into the haze
        const q = new Quads(), far = 3600, y = FAR_Y;
        q.add([x0 - far, y, z0 - far], [x1 + far, y, z0 - far], [x0 - far, y, z0 + 6], [x1 + far, y, z0 + 6]);
        q.add([x0 - far, y, z1 - 6], [x1 + far, y, z1 - 6], [x0 - far, y, z1 + far], [x1 + far, y, z1 + far]);
        q.add([x0 - far, y, z0], [x0 + 6, y, z0], [x0 - far, y, z1], [x0 + 6, y, z1]);
        q.add([x1 - 6, y, z0], [x1 + far, y, z0], [x1 - 6, y, z1], [x1 + far, y, z1]);
        const fm = q.mesh(new THREE.MeshStandardMaterial({ color: 0x3c6a3c, roughness: 1, side: THREE.DoubleSide })); fm.userData.always = true; group.add(fm);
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
        // the pit lane from the map, as far as it runs beside the start straight (it then curls round inside La Source,
        // where the game has no room for it)
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side < 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 30, PITS.to + 20); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 9, laneMat, roadY, 0.012); lm.userData.always = true; group.add(lm); }
        // the pit building, in blocks that step up the gentle slope with the road
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0x8A1C1C);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks are then drawn as one building)
        const pod = podiumStand('SPA', ['#111111', '#FFD90C', '#EF3340']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, 0x8A1C1C, 1100, 500);

    const props = new Quads(true), noUv = () => [0, 0, 0, 0];
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its lower end)
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    // the old pits, down the hill after La Source: a long, low building in white and red, stepping down with the road
    for (let d = OLD_PITS.from; d < OLD_PITS.to; d += 24) {
        const s = at(d + 12), p = spot(d + 12, -1, s.wr + OLD_PITS.out + OLD_PITS.deep / 2), lowY = Math.min(at(d).p.y, at(d + 24).p.y), hiY = Math.max(at(d).p.y, at(d + 24).p.y);
        props.box(p.x, p.z, p.heading, 23.6, OLD_PITS.deep, lowY - 2, hiY + 4.2, noUv, [0.9, 0.9, 0.88], true, [0.8, 1, 0.85]);
        props.box(p.x, p.z, p.heading, 24.2, OLD_PITS.deep + 1.4, hiY + 4.2, hiY + 4.7, noUv, [0.62, 0.12, 0.12]);
        const f = spot(d + 12, -1, s.wr + OLD_PITS.out - 0.06); for (const o of [-8, -2.6, 2.8, 8.2]) { const c = Math.cos(f.heading), sn = Math.sin(f.heading); props.box(f.x + o * c, f.z - o * sn, f.heading, 4.4, 0.1, hiY + 0.1, hiY + 3.1, noUv, [0.16, 0.18, 0.22], false); }   // garage doors
    }
    // the teams' trucks in the paddock, behind the garages
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = 6820; d < 6820 + 190; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 11 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inZone(d, PITS.from - 10, PITS.to + 40) || side < 0 && inZone(d, OLD_PITS.from - 30, OLD_PITS.to + 30) || onStand(STANDS, L, d, side, 0) });

    // =================================================================
    //  THE FOREST: tall spruce nearly everywhere, right up to the barriers, with a few clearings
    // =================================================================
    {
        const trees = [], bushes = [], want = Math.round(13500 * dens / 0.75), nearLane = (x, z) => { for (let i = 0; i < whole.length; i += 4) if ((whole[i] - x) ** 2 + (whole[i + 1] - z) ** 2 < 14 * 14) return true; return false; };
        const free = (x, z, gap) => {
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(STANDS, L, b.s.d, b.side, b.clear - 6)) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 8) return false;
            if (b.side < 0 && inZone(b.s.d, OLD_PITS.from - 20, OLD_PITS.to + 20) && b.clear < OLD_PITS.out + OLD_PITS.deep + 6) return false;
            return !nearLane(x, z);
        };
        // first, the trees that make the forest's edge: two or three deep behind the barriers, nearly all the way round
        for (let d = 0; d < L && trees.length < want * 0.55; d += 5.2 * 0.75 / dens) for (const side of [1, -1]) for (let k = 0; k < 2; k++) {
            const s = at(d), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + (k ? R(24, 52) : R(10, 24))), 0), w = woods(p.x, p.z);
            if (w < 0.3 || !free(p.x, p.z, 9)) continue;
            trees.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.1, size: R(1.1, 2.0), shadow: k === 0, shade: 0.86 });
        }
        // then the woods behind them, thinning out away from the road (the far hills are painted darker instead)
        for (let tries = 0; trees.length < want && tries < want * 40; tries++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), w = woods(x, z);
            if (w < 0.5 && Math.random() > 0.03) continue;                        // (forest with a few clearings, and the odd tree standing alone)
            const b = beside(x, z);
            if (b && (b.dist < 40 || Math.random() > smooth(300, 120, b.dist)) || !free(x, z, 9)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: R(1.2, 2.2), shadow: false, shade: 0.8 + 0.2 * (1 - w) });
        }
        // a row of low bushes here and there behind the barriers
        for (let d = 0; d < L; d += 7) { const s = at(d); if (Math.random() > 0.16 * dens) continue; for (const side of [1, -1]) { const p = T.pathAt(d, side * (wallOf(s, side) + R(8, 13)), 0); if (free(p.x, p.z, 7)) bushes.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.05, size: R(0.8, 1.2), shadow: false }); } }
        SC.plantTrees(ctx, trees, [['pine', 0.8], ['round', 0.1], ['slim', 0.1]]);
        const before = group.children.length;
        SC.plantTrees(ctx, bushes, SC.TREE_MIX.hedge, false);
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (the bushes and the trees' shadows are left out of the cars' reflections)
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = trees.length + bushes.length;
    }
    return { update() {} };
}
