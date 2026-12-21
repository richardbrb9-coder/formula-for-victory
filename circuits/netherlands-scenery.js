// Formula for Victory: what stands around the Netherlands' circuit. All made in code (plus the shared bush and tree
// pictures, grandstand and pit building parts): a narrow lap squeezed into rolling sand dunes beside the North Sea, on
// a bright, breezy day. Pale sand and marram grass over every dune, low dark scrub in the hollows; a wide, pale beach
// and a grey-green sea with lines of surf to the west; a seaside town of brick houses, blocks of flats and a few
// hotels to the south, with a red and white lighthouse; and grandstands built up the sides of the dunes all round
// the lap, packed with a crowd dressed in orange.
// THE TWO BANKED CORNERS ARE FLAT (see netherlands.js): the road at Turn 3 and Turn 14 is level from edge to edge, as
// it is everywhere in this game. They are made to look special with scenery only: a tall orange and white wall round
// the outside of each, behind the barrier, and two-storey grandstands above it.
// The ground is one grid of points that follows the road's heights (see barcelona-scenery.js, which works the same
// way): close to the road it is always a little below it, and a strip of grass verge along both sides of the road
// covers the join. The dunes rise behind the barriers. The shore is one dead straight line, and the beach is a flat
// slope down into the water, so the water's edge has no steps in it.
// Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { tracksideMeta } from '../trackside.js';
import { seaFogColour } from '../backdrop.js';
import { Quads, smooth, gridHeight, wrapD, inZone, onStand, boards, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const ORANGE = 0xFF6D00;
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour, storeys]
// (two storeys: a second stand behind and above the first, as if built up the side of the dune)
const STANDS = [
    [3849, 1, 70, 12, 3.5, ORANGE, 1], [3999, 1, 70, 12, 3.5, ORANGE, 1], [4074, 1, 70, 12, 3.5, ORANGE, 1], [4149, 1, 70, 12, 3.5, ORANGE, 1], [4224, 1, 70, 12, 3.5, ORANGE, 1], [40, 1, 70, 12, 3.5, ORANGE, 1],   // the main grandstand, opposite the pits, with its back to the sea (and a gap in it: the way down to the beach)
    [205, 1, 50, 8, 4, ORANGE, 2], [258, 1, 50, 8, 4, ORANGE, 2], [311, 1, 50, 8, 4, ORANGE, 2],       // all round the outside of Turn 1
    [648, 1, 40, 8, 4, ORANGE, 1],                                                                 // on the way in to Turn 3, The Banked Hairpin
    [818, -1, 50, 8, 4, ORANGE, 2],                                                               // on the way out of it
    [960, 1, 50, 8, 4, ORANGE, 2],                                                                 // the top of the dunes
    [1560, 1, 50, 8, 4, ORANGE, 2], [1622, 1, 50, 8, 4, ORANGE, 1],                                // the fast Turn 7
    [1915, 1, 40, 8, 4, ORANGE, 1],                                                                // Turn 8
    [2160, 1, 40, 8, 4, ORANGE, 1],                                                                // Turn 9
    [2382, -1, 50, 8, 4, ORANGE, 2], [2440, -1, 50, 8, 4, ORANGE, 1],                              // Turn 10, at the top of the climb
    [2975, 1, 40, 8, 4, ORANGE, 1],                                                                // the chicane
    [3230, 1, 50, 8, 4, ORANGE, 1],                                                                // the short straight after it
    [3400, 1, 50, 8, 4, ORANGE, 2],                                                                // Turn 13
    [3655, 1, 50, 10, 4, ORANGE, 2], [3710, 1, 50, 10, 4, ORANGE, 2], [3765, 1, 50, 10, 4, ORANGE, 2]   // all the way round the outside of Turn 14, The Final Bend
];
const BRAKING = [185, 680, 1890, 2105, 2955];                                     // the big stops: Turns 1, 3, 8, 9 and the chicane
const PITS = { from: 4175, to: 150, front: 24, deep: 45, sections: 5 };           // the pit building: four blocks of five garages, on the right of the main straight
// the tall wall round the outside of the two corners that are banked at the real place: [from, to (metres round the lap), side]
const BOWLS = [[668, 806, -1], [3516, 3822, 1]];
const GAP_AT = 3924;                                                              // the gap in the main grandstand: a sandy way through the dunes to the beach
const VIEW_AT = 3475;                                                             // and where the dunes are low before the last corner, straight ahead of the cars: a view of the beach and the sea
const CELL = 12, WEST = 650, NORTH = 600, SOUTH = 700, EAST = 300, FLAT = 10, RISE = 22, DROP = 0.2, VERGE = 2;
const SHORE = 265;                                                                // how far the water's edge is from the middle of the main straight
const BRICK = [[0.62, 0.3, 0.2], [0.7, 0.36, 0.24], [0.55, 0.27, 0.19], [0.74, 0.44, 0.3], [0.8, 0.74, 0.64]];
const TILES = [[0.5, 0.2, 0.12], [0.22, 0.23, 0.26], [0.6, 0.27, 0.14], [0.3, 0.3, 0.33]];
const FLATS = [[0.86, 0.84, 0.78], [0.8, 0.74, 0.64], [0.7, 0.4, 0.28], [0.9, 0.9, 0.88], [0.76, 0.8, 0.84]];
const HUTS = [[0.95, 0.95, 0.93], [0.2, 0.45, 0.72], [0.85, 0.2, 0.16], [0.98, 0.8, 0.2], [0.25, 0.62, 0.5], [1, 0.43, 0]];

export function netherlandsScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density, low = dens < 0.6;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, lap = d => ((d % L) + L) % L;
    let seed = 31416; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R = (a, b) => a + rnd() * (b - a), pick = list => list[Math.floor(rnd() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const seaFog = { value: new THREE.Color(0x9fb2ae) };
    const ST = tracksideMeta().stand, rowsOf = rows => rows >= 9 ? 10 : 7, deepOf = st => rowsOf(st[3]) * ST.tread * st[6] + (st[6] - 1) * 1 + 2;   // (how far back a stand reaches from its front wall)
    PITS.groups = [L - 46, 4, 54, 104];
    const inPits = (d, pad = 0) => inZone(lap(d), lap(PITS.from - pad), PITS.to + pad);

    // =================================================================
    //  THE LIE OF THE LAND
    // =================================================================
    // The shore: one dead straight line, parallel to the main straight and SHORE metres to its left. 'inland' is how
    // far a spot is from the water's edge (less than nothing: out in the sea); 'along' is how far along the shore.
    const SA = at(3900).p, SB = at(100).p, SL = Math.hypot(SB.x - SA.x, SB.z - SA.z), ux = (SB.x - SA.x) / SL, uz = (SB.z - SA.z) / SL, lx = uz, lz = -ux;   // (l: to the left of the way you drive, which is towards the sea)
    const inland = (x, z) => SHORE - ((x - SA.x) * lx + (z - SA.z) * lz), along = (x, z) => (x - SA.x) * ux + (z - SA.z) * uz;
    const shorePt = (a, inl) => [SA.x + ux * a + lx * (SHORE - inl), SA.z + uz * a + lz * (SHORE - inl)];
    // the two ways through the dunes to the beach, where the dunes are low: each a line from a spot on the road ([x, z, the way it runs])
    const WAYS = [(s => [s.p.x, s.p.z, lx, lz])(at(GAP_AT)), (s => [s.p.x, s.p.z, s.t.x, s.t.z])(at(VIEW_AT))];
    // how far a spot is from the nearer of them (metres to one side of its line; a long way if it is behind where the line starts)
    const offWay = (x, z) => Math.min(...WAYS.map(([wx, wz, dx, dz]) => { const t = (x - wx) * dx + (z - wz) * dz, o = Math.abs((x - wx) * dz - (z - wz) * dx); return t < -20 ? 999 : o; }));
    // the town: everything south of the last corner (and a little way round to the south-east)
    const TOWN_Z = T.box.maxZ + 95, townAt = (x, z) => smooth(TOWN_Z - 30, TOWN_Z + 40, z - 0.12 * Math.max(0, x - 100));

    const TB = T.box, x0 = TB.minX - WEST, z0 = TB.minZ - NORTH, nx = Math.ceil((TB.maxX + EAST - x0) / CELL), nz = Math.ceil((TB.maxZ + SOUTH - z0) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 5) ix.push(i);            // (for the height of the land between the roads: every fifth sample)
    const CELLS = new Map(), CS = 110, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 9);
    const flatBeyond = (s, side) => {
        if (side < 0 && inPits(s.d)) return Math.max(FLAT, PITS.deep - s.wr + 9);
        const st = standAt(s.d, side); return st ? st[4] + deepOf(st) + 7 : FLAT;
    };
    // is a spot inside the lap? (the dunes there are lower, so that the far side of the lap can be seen across them)
    const ring = []; for (let i = 0; i < N; i += 8) ring.push(samples[i].p);
    const infield = (x, z) => { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside; } return inside; };
    // the dunes: humps and hollows every way, 0 (the floor of a hollow) to 1 (a crest)
    const dune = (x, z) => {
        const a = 1 - Math.abs(Math.sin(x * 0.027 + 1.9 * Math.sin(z * 0.012 + 0.6))), b = 1 - Math.abs(Math.sin(z * 0.031 + 1.6 * Math.sin(x * 0.014 + 2.1)));   // (two sets of long ridges, crossing)
        const c = 0.5 + 0.5 * Math.sin((x + z) * 0.061 + 2.0) * Math.sin((x - z) * 0.053 + 0.7);
        return 0.5 * a * a + 0.34 * b * b + 0.16 * c;
    };
    // the beach: a flat slope up out of the water (so the water's edge is a straight line), then nearly level sand
    const beach = sd => sd <= 30 ? Math.max(-3, sd * 0.05) : 1.5 + (sd - 30) * 0.018;
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next, with the
    // dunes heaped on top (lower inside the lap, in the town and along the way to the beach); towards the shore the
    // dunes end and the beach runs down into the sea; beside a road it is level with that road (a touch below it);
    // and where one road runs lower than another close by, the lower one wins.
    function land(x, z, info) {
        let sw = 0, sy = 0, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 160) * (d2 + 160)); sw += w; sy += w * p.y; if (d2 < bd) bd = d2; }
        const dist = Math.sqrt(bd), sd = inland(x, z), town = townAt(x, z), du = dune(x, z);
        const base = sy / sw + (5 - sy / sw) * smooth(120, 420, dist);                                          // (far from the road the land settles at about five metres above the sea)
        const way = smooth(26, 80, offWay(x, z));                                                             // (the ways through to the beach: the dunes are low along them)
        // (inland, beyond the far end of the lap, the dunes are higher: nothing there is between the track and the sea.
        // Near the edge of the grid they settle again, so the land beyond it carries on at its old height)
        const high = smooth(1060, 1260, sd) * smooth(20, 140, fromEdge(x, z));
        const inside = infield(x, z), amp = (inside ? 6 : 13) * (1 + 0.7 * high) * (1 - 0.9 * town) * (0.1 + 0.9 * way);
        let y = base + amp * du - 1.2 * town;
        // (between the main straight and the beach the dunes are kept lower, so that the sea shows over them from the high parts of the lap)
        const cap = 8.5 + 6 * smooth(SHORE - 40, SHORE + 150, sd) + 10 * high; if (y > cap - 2) y = cap - 2 + 2 * (1 - Math.exp(-(y - cap + 2) / 2));
        y = beach(sd) + (y - beach(sd)) * smooth(92, 160, sd);
        let near = null, nd = Infinity, lowest = Infinity;
        roadsNear(x, z, r => {
            const dx = x - r.p.x, dz = z - r.p.z, d = Math.sqrt(dx * dx + dz * dz), side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, over = d - wallOf(r, side) - flatBeyond(r, side);
            if (over < nd) { nd = over; near = r; }
            if (over < 0 && r.p.y < lowest) lowest = r.p.y;
        });
        // (a bank of sand runs along behind the barriers nearly all the way round, where the dunes were cut through for the road)
        if (near && nd < 90) y += (inside ? 2.4 : 4.2) * smooth(4, RISE + 6, nd) * smooth(90, 44, nd) * way * (1 - town) * smooth(120, 190, sd);
        if (near && nd < RISE) y = near.p.y - DROP + (y - near.p.y + DROP) * smooth(0, RISE, nd);
        if (lowest - DROP < y) y = lowest - DROP;
        if (info) { info.dist = dist; info.road = nd; info.sd = sd; info.town = town; info.dune = du; }
        return y;
    }
    // where a spot is beside the track: which part of the lap, which side, and how far beyond the wall
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    let gridPos = null;   // (the land mesh's corners: see ground)
    const ground = (x, z) => gridHeight(gridPos, x0, z0, nx, nz, CELL, x, z);   // (the height of the land where it is drawn)

    // --- the sea: grey-green, with long low waves, out to the horizon ---
    {
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: 0x74918a, roughness: 0.4, metalness: 0.1, map: SC.canvasTex(256, 256, (x, w, h) => {
            x.fillStyle = '#b4c6c0'; x.fillRect(0, 0, w, h);
            for (let i = 0; i < 520; i++) { x.strokeStyle = `rgba(${rnd() < 0.55 ? '255,255,255' : '50,84,80'},${0.05 + rnd() * 0.12})`; x.lineWidth = 1 + rnd() * 1.4; const u = rnd() * w, v = rnd() * h, len = 12 + rnd() * 38; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + len / 2, v - 1 - rnd() * 3, u + len, v); x.stroke(); }
        }) }));
        sea.material.map.repeat.set(300, 300); sea.material.map.rotation = Math.atan2(ux, -uz);                  // (the waves lie along the shore)
        sea.rotation.x = -Math.PI / 2; sea.position.set((TB.minX + TB.maxX) / 2, 0, (TB.minZ + TB.maxZ) / 2); sea.receiveShadow = true; sea.userData.always = true; sea.userData.noProbe = true; sea.raycast = () => {}; group.add(sea);
        // far out, the sea fades into its own hazy grey-green (not the pale haze of the sky), so there is a sea horizon;
        // the painted horizon carries on in the same colour beyond the end of this sheet of water (see 'sea' in netherlands.js)
        sea.material.onBeforeCompile = sh => {
            sh.uniforms.seaFog = seaFog;
            sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 seaFog;')
                .replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, seaFog, smoothstep( fogNear, fogFar, vFogDepth ) );\n#endif');
        };
    }
    // the surf: three long lines of white foam along the shore, each rolling slowly in (one thing to draw)
    const surf = [];
    {
        const q = new Quads(), a0 = along(x0, z1) - 200, a1 = along(x1, z0) + 200, step = 60;
        [[-1.5, 5, 0], [-21, 6, 0.37], [-47, 5, 0.71]].forEach(([inl, wide, shift]) => {
            for (let a = a0; a < a1; a += step) {
                const [ax, az] = shorePt(a, inl), [bx, bz] = shorePt(a + step, inl), [cx, cz] = shorePt(a, inl - wide), [dx, dz] = shorePt(a + step, inl - wide), u0 = a / 40 + shift, u1 = (a + step) / 40 + shift;
                q.add([ax, 0.06, az], [bx, 0.06, bz], [cx, 0.06, cz], [dx, 0.06, dz], [u0, 0, u1, 0, u0, 1, u1, 1]);
            }
        });
        const tex = SC.canvasTex(512, 64, (x, w, h) => {
            x.clearRect(0, 0, w, h);
            for (let i = 0; i < 150; i++) { const u = rnd() * w, v = h * (0.5 + (rnd() - 0.5) * (0.3 + 0.6 * rnd())), r = 3 + rnd() * 9; x.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.5})`; for (const o of [-w, 0, w]) { x.beginPath(); x.ellipse(u + o, v, r * 2.2, r * 0.6, 0, 0, 7); x.fill(); } }
        });
        const m = q.mesh(new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.35, color: 0xf2f6f4, side: THREE.DoubleSide })); m.userData.always = true; m.userData.noProbe = true; m.raycast = () => {}; group.add(m); surf.push(m, tex);
    }

    // --- the land itself: sand, with marram grass over the dunes (thinner on their crests, where the bare sand shows),
    // dark scrub in the hollows, clean pale sand on the beach, and trodden ground in the town ---
    {
        const pos = gridPos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), info = {};
        const c = new THREE.Color(), sand = new THREE.Color(1.42, 1.32, 1.1), marram = new THREE.Color(0.8, 0.82, 0.5), lush = new THREE.Color(0.56, 0.72, 0.36), scrub = new THREE.Color(0.42, 0.5, 0.3), strand = new THREE.Color(1.22, 1.16, 1.0), wet = new THREE.Color(0.8, 0.77, 0.66), bed = new THREE.Color(0.42, 0.52, 0.48), street = new THREE.Color(0.66, 0.66, 0.62);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = j * (nx + 1) + i, du = info.dune;
            // (bare sand along the crests and in wind-blown patches; marram grass over the rest; darker in the hollows)
            const blown = smooth(0.38, 0.7, 0.5 + 0.5 * Math.sin(x * 0.047 + 2 * Math.sin(z * 0.021)) * Math.sin(z * 0.043 + 1.5 * Math.sin(x * 0.019 + 1))), bare = Math.max(smooth(0.3, 0.62, du), 0.95 * blown) * smooth(3, 16, info.road);
            const hollow = smooth(0.26, 0.08, du) * smooth(12, 40, info.road);
            c.copy(marram).lerp(sand, bare).lerp(lush, 0.55 * smooth(13, 3, info.road)).lerp(scrub, 0.6 * hollow);
            c.lerp(street, 0.75 * info.town);
            c.lerp(strand, smooth(150, 100, info.sd)).lerp(wet, smooth(14, 2, info.sd)).lerp(bed, smooth(0, -14, info.sd));
            c.lerp(strand, 0.85 * (1 - smooth(8, 34, offWay(x, z))) * smooth(14, 40, info.road));   // (the sandy ways to the beach)
            c.offsetHSL(0, 0, (rnd() - 0.5) * 0.03);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = x / 9; uv[k * 2 + 1] = z / 9;
        }
        // beyond the edge of that grid the land carries on out into the haze, at the height (and in the colour) it has
        // at each point along the edge: long flat strips, part of the same mesh (their corners come after the grid's)
        const far = 3600, P = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; }, C = (i, j) => { const k = (j * (nx + 1) + i) * 3; return [col[k], col[k + 1], col[k + 2]]; };
        // (the colour of a strip is the average along a short length of the edge, so that no streaks run out to the horizon)
        const CA = (i, j, di, dj) => { const c = [0, 0, 0]; let n = 0; for (let k = -6; k <= 6; k++) { const a = i + di * k, b = j + dj * k; if (a < 0 || a > nx || b < 0 || b > nz) continue; const e = C(a, b); c[0] += e[0]; c[1] += e[1]; c[2] += e[2]; n++; } return c.map(v => v / n); };
        const xp = [], xc = [], xi = [], n0 = (nx + 1) * (nz + 1);
        const strip = (a, b, c, d, ca, cb) => {
            const k = n0 + xp.length / 3; xp.push(...a, ...b, ...c, ...d); xc.push(...ca, ...cb, ...ca, ...cb);
            const up = (c[2] - a[2]) * (b[0] - a[0]) - (c[0] - a[0]) * (b[2] - a[2]) > 0;   // (so that every strip faces the sky)
            if (up) xi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else xi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        };
        const out = (i0, j0, i1, j1, dx, dz) => { const a = P(i0, j0), b = P(i1, j1); strip(a, b, [a[0] + dx * far, a[1], a[2] + dz * far], [b[0] + dx * far, b[1], b[2] + dz * far], CA(i0, j0, i1 - i0, j1 - j0), CA(i1, j1, i1 - i0, j1 - j0)); };
        // (to the north and the south it carries on in the direction of the shore, so the water's edge stays one straight line)
        const sx = ux / Math.abs(uz), sz = Math.sign(uz);
        for (let i = 0; i < nx; i++) { out(i, 0, i + 1, 0, sx, sz); out(i, nz, i + 1, nz, -sx, -sz); }
        for (let j = 0; j < nz; j++) { out(0, j, 0, j + 1, -1, 0); out(nx, j, nx, j + 1, 1, 0); }
        for (const [i, j, dx, kx, kz] of [[0, 0, -1, sx, sz], [nx, 0, 1, sx, sz], [0, nz, -1, -sx, -sz], [nx, nz, 1, -sx, -sz]]) { const a = P(i, j), cc = C(i, j); strip(a, [a[0] + dx * far, a[1], a[2]], [a[0] + kx * far, a[1], a[2] + kz * far], [a[0] + (dx + kx) * far, a[1], a[2] + kz * far], cc, cc); }
        const nAll = n0 + xp.length / 3, posAll = new Float32Array(nAll * 3), colAll = new Float32Array(nAll * 3), uvAll = new Float32Array(nAll * 2);
        posAll.set(pos); posAll.set(xp, n0 * 3); colAll.set(col); colAll.set(xc, n0 * 3); uvAll.set(uv); for (let k = n0; k < nAll; k++) { uvAll[k * 2] = posAll[k * 3] / 9; uvAll[k * 2 + 1] = posAll[k * 3 + 2] / 9; }
        const index = new Uint32Array(nx * nz * 6 + xi.length); let q = 0;
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; index[q++] = k; index[q++] = k + nx + 1; index[q++] = k + 1; index[q++] = k + 1; index[q++] = k + nx + 1; index[q++] = k + nx + 2; }
        index.set(xi, q);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(posAll, 3)); g.setAttribute('color', new THREE.BufferAttribute(colAll, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvAll, 2));
        g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeVertexNormals();
        const mat = SC.photoMat('coast_sand_01', 1, 1, 0xffffff); mat.vertexColors = true;
        const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.always = true; m.userData.grid = [nx, nz]; group.add(m);   // (grid: the tests read the land's height from it)
    }

    // --- the grass verge along both sides of the road, running a little way into the foot of the dunes ---
    const vergeMat = SC.photoMat('leafy_grass', 1, 1, 0xb4c07a); vergeMat.side = THREE.DoubleSide;
    {
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const prof = (s, i, side) => {
            const wall = wallOf(s, side); let a = wall + VERGE, b = a + 3, c = a + 8;
            if (Math.sign(s.ks) === side) { const cap = Math.max(wall + 0.4, 0.85 / Math.max(kMax(i % N), 1e-4)); a = Math.min(a, cap); b = Math.min(b, cap + 0.2); c = Math.min(c, cap + 0.4); }   // (the inside of a tight corner: no room for more)
            const pts = [[side * c, -4.5], [side * b, -0.6], [side * a, -0.07], [side * s.hw, -0.07]];
            return side > 0 ? pts : pts.reverse();
        };
        // (all in one piece: one thing for a tablet to draw)
        const g = new Geo();
        for (const side of [1, -1]) sweep(T, g, 0, N, 2, (s, i) => prof(s, i, side), (q, d, off) => [off / 6, d / 6]);
        const m = g.mesh(vergeMat); if (m) { m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    }

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    {
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each
        // end; and the pit lane along it, just behind the pit wall (where the map has it), a little paler
        const g = new Geo(), lane = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 30, (ia + n - i) / 40); return [[-(s.wr + 0.25), -0.05], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.05]]; }, (q, d, off) => [off / 6, d / 6]);
        sweep(T, lane, ia + 8, ia + n - 8, 4, s => [[-(s.wr + 0.6), -0.035], [-(s.wr + 8.6), -0.035]], (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.always = true; am.userData.noProbe = true; group.add(am);
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb0b4ba, 0.9); laneMat.side = THREE.DoubleSide;
        const lm = lane.mesh(laneMat); lm.receiveShadow = true; lm.userData.far = 900; lm.userData.noProbe = true; group.add(lm);
        // the pit building, in blocks that follow the road
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, ORANGE);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        const pod = podiumStand('NETHERLANDS', ['#AE1C28', '#FFFFFF', '#21468B']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); pod.userData.far = 950; pod.userData.noProbe = true; blocks.push(pod);
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the four blocks and the podium are then drawn as one building)
    }
    // The grandstands. Every seat is taken by somebody in orange: the crowd's own pictures (see scenery.js), washed
    // over with orange, are this circuit's own material. A two-storey stand is two stands, the second behind and
    // above the first (which then has no roof of its own). Neighbouring stands are baked together and drawn as one.
    {
        const CROWD = { w: 2048, h: 400, gap: 8, n: 3 };   // (the same picture layout as the shared crowd's, so the stands' strips fit it)
        const cv = document.createElement('canvas'); cv.width = CROWD.w; cv.height = CROWD.n * CROWD.h + (CROWD.n - 1) * CROWD.gap; const x = cv.getContext('2d');
        const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
        const orange = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }); orange.userData.orangeCrowd = true;
        let gone = false; map.addEventListener('dispose', () => { gone = true; });
        const loader = new THREE.ImageLoader();
        for (let k = 0; k < CROWD.n; k++) loader.load(new URL(`../stands/crowd_${k + 1}.webp`, import.meta.url).href, img => {
            if (gone) return;
            const y = k * (CROWD.h + CROWD.gap); x.globalCompositeOperation = 'source-over'; x.drawImage(img, 0, y, CROWD.w, CROWD.h);
            // (most of the crowd turns orange; a few keep their own colours, as in any crowd)
            x.globalCompositeOperation = 'source-atop';
            for (let u = 0; u < CROWD.w; u += 16) { const keep = Math.sin(u * 12.9898 + k * 78.233) * 43758.5453; x.fillStyle = (keep - Math.floor(keep)) < 0.07 ? 'rgba(255,255,255,0.2)' : `rgba(255,${104 + Math.round(34 * Math.sin(u * 0.37 + k))},0,0.8)`; x.fillRect(u, y, 16, CROWD.h); }
            x.globalCompositeOperation = 'source-over'; map.needsUpdate = true;
        });
        const made = [], inOrange = st => st.traverse(o => { if (o.isInstancedMesh && o.material.alphaTest === 0.5 && o.material.map && o.material.map.isCanvasTexture) o.material = orange; });
        ctx.standList = STANDS.map(st => [st[0], st[1], st[2], st[3], st[4], st[5]]);   // (the sponsors' banners and hoardings want to know where the stands are: see dressing.js)
        for (const [d, side, len, rows, gap, colour, storeys] of STANDS) {
            const s = at(d), w = wallOf(s, side), Rr = rowsOf(rows);
            for (let k = 0; k < storeys; k++) {
                const st = SC.grandstand(ctx, d, side * (w + gap + k * (Rr * ST.tread + 1)), len, rows, colour, k === storeys - 1);
                st.position.y += k * (Rr * ST.rise + 0.6); inOrange(st);
                st.userData.far = 950; st.userData.noProbe = true; made.push({ st, d });
            }
        }
        // (two lots, each baked into one: the last corner, the main straight, Turn 1 and Turn 3, which all lie side by side; and the rest of the lap)
        const lot = d => d >= 3600 || d < 1200 ? 0 : 1;
        for (let k = 0; k < 2; k++) { const those = made.filter(m => lot(m.d) === k).map(m => m.st); if (those.length) group.add(SC.mergeStatic(those)); }
    }

    const props = new Quads(true), noUv = () => [0, 0, 0, 0];
    // a concrete footing under every grandstand (the road slopes, and a stand is level: this fills the gap at its
    // lower end), and the block that carries a second storey
    for (const st of STANDS) {
        const [d, side, len, rows, gap, , storeys] = st, sm = at(d), w = wallOf(sm, side), Rr = rowsOf(rows), deep = Rr * ST.tread + 1.6;
        for (let k = 0; k < storeys; k++) { const p = spot(d, side, w + gap + k * (Rr * ST.tread + 1) + deep / 2 - 0.3), lift = k * (Rr * ST.rise + 0.6); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y + lift - 0.02, noUv, [0.62, 0.63, 0.65], false, [0.8, 1, 0.85]); }
    }
    // --- the tall wall round the outside of Turn 3 and Turn 14, just behind the barrier: plain concrete below, a
    // band of orange and a white top. (Scenery only: at the real place these two corners are banked, and the wall
    // stands at the top of the banking. Here the road in front of it is flat.) ---
    {
        const g = new Geo(), TOP = 3.3;
        for (const [from, to, side] of BOWLS) {
            const ia = T.indexAt(from), n = Math.round(lap(to - from) / T.ds), grow = i => Math.min(1, (i - ia) / 8, (ia + n - i) / 8);
            sweep(T, g, ia, ia + n, 2, (s, i) => {
                const w = wallOf(s, side) + 1.0, h = Math.max(0.05, TOP * grow(i)), pts = [[side * w, -7], [side * w, h], [side * (w + 0.5), h], [side * (w + 0.5), -7]];
                return side > 0 ? pts.reverse() : pts;
            }, (q, d, off, h) => [d / 5, (h + 7) / (TOP + 7) * 3.1]);
        }
        const tex = SC.canvasTex(256, 256, (x, w, h) => {
            x.fillStyle = '#b9bcbc'; x.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '70,70,70'},0.05)`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 2 + rnd() * 14); }
            x.fillStyle = '#ff6d00'; x.fillRect(0, h * 0.1, w, h * 0.3); x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h * 0.1); x.fillRect(0, h * 0.4, w, h * 0.035);
            x.fillStyle = 'rgba(40,40,40,0.35)'; x.fillRect(0, 0, 2, h);
        });
        const m = g.mesh(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide })); m.receiveShadow = true; m.userData.far = 1000; m.userData.noProbe = true; m.userData.bowlWall = true; group.add(m);
    }

    // --- the town, the hotels on the seafront, the lighthouse and the beach huts: brick walls and tiled roofs, each
    // standing on the ground where it is drawn ---
    const built = [];   // (where the buildings are: [x, z, how far to keep the bushes away])
    {
        // a house: walls (carried down into the ground), a pitched roof with its ridge along the house, a gable at each end
        const house = (x, z, hd, w, dp, tall, roofH, wall, roof) => {
            const y = ground(x, z), c = Math.cos(hd), s = Math.sin(hd), P = (px, pz, yy) => [x + px * c + pz * s, yy, z - px * s + pz * c], h = w / 2 + 0.4, e = dp / 2 + 0.6, y1 = y + tall, y2 = y1 + roofH;
            props.box(x, z, hd, w, dp, y - 3, y1, noUv, wall, false, [0.8, 1, 0.86]);
            props.add(P(-h, -e, y1 - 0.3), P(h, -e, y1 - 0.3), P(-h, 0, y2), P(h, 0, y2), undefined, roof);
            props.add(P(h, e, y1 - 0.3), P(-h, e, y1 - 0.3), P(h, 0, y2), P(-h, 0, y2), undefined, roof.map(v => v * 0.8));
            for (const sx of [-1, 1]) props.add(P(sx * w / 2, -dp / 2, y1), P(sx * w / 2, dp / 2, y1), P(sx * w / 2, 0, y2 - 0.1), P(sx * w / 2, 0, y2 - 0.1), undefined, wall.map(v => v * 0.9));
            for (const e2 of [-1, 1]) for (let row = 0; row < (tall > 5.4 ? 2 : 1); row++) for (let k = 0, n = Math.floor(w / 3.1); k < n; k++) { const px = (k - (n - 1) / 2) * 3.1, pz = e2 * (dp / 2 + 0.06), yy = y + 1.1 + row * 2.7; props.add(P(px - 0.6, pz, yy), P(px + 0.6, pz, yy), P(px - 0.6, pz, yy + 1.35), P(px + 0.6, pz, yy + 1.35), undefined, [0.16, 0.19, 0.24]); }
            built.push([x, z, Math.max(w, dp) / 2 + 4]);
        };
        // a block of flats or a hotel: a tall box with a flat roof, a band of dark glass along every floor of its two
        // long sides (and a pale balcony rail under each on a hotel)
        const block = (x, z, hd, w, dp, floors, wall, hotel) => {
            const y = ground(x, z), c = Math.cos(hd), s = Math.sin(hd), P = (px, pz, yy) => [x + px * c + pz * s, yy, z - px * s + pz * c], top = y + floors * 3.1 + 0.8;
            props.box(x, z, hd, w, dp, y - 3, top, noUv, wall, true, [0.82, 1, 0.84]);
            props.box(x, z, hd, w + 0.5, dp + 0.5, top, top + 0.35, noUv, [0.9, 0.9, 0.88]);
            props.box(x + (w * 0.25) * c, z - (w * 0.25) * s, hd, 4, 4, top + 0.35, top + 2.6, noUv, wall.map(v => v * 0.85));
            for (const e2 of [-1, 1]) for (let f = 0; f < floors; f++) {
                const pz = e2 * (dp / 2 + 0.07), yy = y + 1.5 + f * 3.1, a = -w / 2 + 1, b = w / 2 - 1, A = e2 > 0 ? b : a, B = e2 > 0 ? a : b;
                props.add(P(A, pz, yy), P(B, pz, yy), P(A, pz, yy + 1.5), P(B, pz, yy + 1.5), undefined, [0.15, 0.2, 0.26]);
                if (hotel) props.add(P(A, pz + e2 * 0.9, yy - 0.9), P(B, pz + e2 * 0.9, yy - 0.9), P(A, pz + e2 * 0.9, yy + 0.1), P(B, pz + e2 * 0.9, yy + 0.1), undefined, [0.95, 0.95, 0.93]);
            }
            built.push([x, z, Math.max(w, dp) / 2 + 5]);
        };
        const clearOf = (x, z, gap, room = 6) => { if (fromEdge(x, z) < 40 || inland(x, z) < 150) return false; const b = beside(x, z); return (!b || b.clear > gap) && !built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < (r + room) ** 2); };
        // the streets run with the shore and square to it
        const hd0 = Math.atan2(-uz, ux), street = () => hd0 + (rnd() < 0.5 ? 0 : Math.PI / 2);
        // the hotels: a row of them along the seafront, facing the sea
        for (let k = 0; k < 5; k++) { const a = along(-470, TOWN_Z + 70) - 30 - k * 78, [x, z] = shorePt(a, 185 + (k % 2) * 14); if (townAt(x, z) > 0.9 && clearOf(x, z, 60)) block(x, z, hd0, R(40, 56), 15, 6 + Math.floor(R(0, 4)), pick(FLATS.slice(0, 2).concat([FLATS[3]])), true); }
        // blocks of flats, here and there through the town
        for (let tries = 0, made = 0; made < 30 && tries < 1200; tries++) {
            const x = R(x0 + 120, x1 - 60), z = R(TOWN_Z + 50, z1 - 60);
            if (townAt(x, z) < 0.95 || !clearOf(x, z, 70, 14)) continue;
            block(x, z, street(), R(26, 44), R(12, 15), 3 + Math.floor(R(0, 5)), pick(FLATS), false); made++;
        }
        // the houses: brick, under steep tiled roofs, in streets
        for (let tries = 0, made = 0, want = low ? 230 : 420; made < want && tries < 12000; tries++) {
            const x = R(x0 + 60, x1 - 40), z = R(TOWN_Z + 12, z1 - 40);
            if (townAt(x, z) < 0.8 || !clearOf(x, z, 50, 3)) continue;
            house(x, z, street(), R(8, 15), R(7, 8.5), R(5.4, 7.6), R(3.2, 4.4), pick(BRICK), pick(TILES)); made++;
        }
        // the lighthouse, on the last dune before the town: a tall tower in red and white hoops, a dark lantern and a red cap
        {
            const [x, z] = shorePt(along(-560, TOWN_Z - 60), 176), y = ground(x, z);
            for (let k = 0; k < 6; k++) { const w = 7.4 - k * 0.62; props.box(x, z, hd0 + 0.4, w, w, y - 3 + (k ? 3 : 0) + k * 4.4, y + (k + 1) * 4.4, noUv, k % 2 ? [0.95, 0.95, 0.93] : [0.8, 0.14, 0.12], false, [0.86, 1, 0.82]); }
            props.box(x, z, hd0 + 0.4, 5.6, 5.6, y + 26.4, y + 26.8, noUv, [0.9, 0.9, 0.88]);
            props.box(x, z, hd0 + 0.4, 3.2, 3.2, y + 26.8, y + 29.6, noUv, [0.16, 0.2, 0.24], false);
            props.box(x, z, hd0 + 0.4, 4.2, 4.2, y + 29.6, y + 30.2, noUv, [0.75, 0.13, 0.11]);
            props.box(x, z, hd0 + 0.4, 1.6, 1.6, y + 30.2, y + 31.6, noUv, [0.75, 0.13, 0.11]);
            built.push([x, z, 9]);
        }
        // the beach huts: a long row of little painted huts at the top of the beach, each with a pitched roof
        for (let a = along(x0, z1) + 260, end = along(x1, z0) - 520, k = 0; a < end; a += 4.4, k++) {
            if (k % 14 > 10) continue;                                   // (in rows, with gaps; and the way down from the circuit is left open)
            const [x, z] = shorePt(a, 86); if (fromEdge(x, z) < 30 || offWay(x, z) < 16) continue;
            const y = ground(x, z), c = Math.cos(hd0), s = Math.sin(hd0), P = (px, pz, yy) => [x + px * c + pz * s, yy, z - px * s + pz * c], col = HUTS[(k * 7 + Math.floor(k / 3)) % HUTS.length];
            props.box(x, z, hd0, 3.2, 3.6, y - 1, y + 2.5, noUv, col, false, [0.85, 1, 0.86]);
            props.add(P(-1.8, -2, y + 2.4), P(-1.8, 2, y + 2.4), P(0, -2, y + 3.7), P(0, 2, y + 3.7), undefined, [0.3, 0.3, 0.33]); props.add(P(1.8, 2, y + 2.4), P(1.8, -2, y + 2.4), P(0, 2, y + 3.7), P(0, -2, y + 3.7), undefined, [0.24, 0.24, 0.27]);
            for (const e of [-1, 1]) props.add(P(-1.6, e * 1.8, y + 2.5), P(1.6, e * 1.8, y + 2.5), P(0, e * 1.8, y + 3.6), P(0, e * 1.8, y + 3.6), undefined, col.map(v => v * 0.9));
        }
    }
    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; group.add(m); }

    // --- advertising and braking boards ---
    const bowlAt = (d, side) => BOWLS.some(([a, b, ss]) => ss === side && inZone(lap(d), a - 12, b + 12));
    const before = group.children.length;
    boards(ctx, { braking: BRAKING, skip: (d, side) => side < 0 && inPits(d, 30) || bowlAt(d, side) || onStand(ctx.standList, L, d, side, 0) || !!standAt(lap(d), side) });
    for (const o of group.children.slice(before)) o.userData.noProbe = true;   // (the marker boards are left out of the cars' reflections: fewer things to draw)

    // =================================================================
    //  WHAT GROWS: tufts of pale marram grass all over the dunes, dark scrub in the hollows and along the barriers,
    //  and a few wind-bent trees in the town and inland. (No tall trees in the dunes: the wind off the sea sees to that.)
    // =================================================================
    {
        const tufts = [], trees = [], PALE = [2.5, 1.9, 1.5], DARK = [0.74, 0.86, 0.62];
        const free = (x, z, gap) => {
            if (fromEdge(x, z) < 20 || built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            const st = standAt(b.s.d, b.side); if (st && b.clear < st[4] + deepOf(st) + 5) return false;
            if (b.side < 0 && inPits(b.s.d, 15) && b.clear < PITS.deep + 4) return false;
            return true;
        };
        // marram grass: thick over the dunes, thinning out on to the beach
        for (let k = 0, n = Math.round(9000 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), sd = inland(x, z), b = beside(x, z);
            if (sd < 98 || rnd() > smooth(98, 150, sd) || townAt(x, z) > 0.4 || b && rnd() > smooth(700, 150, b.dist) || !free(x, z, 5)) continue;
            if (offWay(x, z) < 12 && (!b || b.clear > 14)) continue;                                    // (the sandy ways to the beach are bare)
            tufts.push({ x, z, y: ground(x, z) - 0.04, size: R(0.28, 0.6), shadow: false, shade: R(0.85, 1.05), tint: PALE });
        }
        // a fringe of it along the foot of the dunes, just behind the barriers
        for (let d = 0; d < L; d += 5 * 0.75 / dens) for (const side of [1, -1]) {
            const s = at(d), p = T.pathAt(d + R(-2, 2), side * (wallOf(s, side) + R(5, 16)), 0);
            if (free(p.x, p.z, 4.5)) tufts.push({ x: p.x, z: p.z, y: ground(p.x, p.z) - 0.04, size: R(0.22, 0.4), shadow: false, shade: R(0.9, 1.05), tint: PALE });
        }
        // scrub: low dark bushes, thick in the hollows between the dunes
        for (let k = 0, n = Math.round(2600 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 30, x1 - 30), z = R(z0 + 30, z1 - 30), b = beside(x, z);
            if (inland(x, z) < 165 || townAt(x, z) > 0.3 || dune(x, z) > 0.34 + 0.2 * rnd() || b && (b.dist < 22 || rnd() > smooth(650, 140, b.dist)) || !free(x, z, 8)) continue;
            tufts.push({ x, z, y: ground(x, z) - 0.06, size: R(0.5, 1.1), shadow: false, shade: R(0.72, 0.9), tint: DARK });
        }
        // trees: along the town's streets, and a few low ones in the shelter of the dunes inland
        for (let k = 0, n = Math.round(420 * dens / 0.75); k < n; k++) {
            const x = R(x0 + 40, x1 - 40), z = R(z0 + 40, z1 - 40), town = townAt(x, z);
            if (inland(x, z) < 260 || (town < 0.9 ? x < 380 || dune(x, z) > 0.3 : rnd() < 0.35) || !free(x, z, 40)) continue;
            trees.push({ x, z, y: ground(x, z) - 0.1, size: town > 0.9 ? R(0.7, 1.0) : R(0.55, 0.8), shadow: false, shade: 0.9 });
        }
        const before = group.children.length;
        SC.plantTrees(ctx, trees, [['round', 1]], false);
        SC.plantTrees(ctx, tufts, SC.TREE_MIX.hedge, false);   // (the grass and the scrub are the same picture, so they are one thing to draw)
        for (let i = before; i < group.children.length; i++) group.children[i].userData.noProbe = true;        // (left out of the cars' reflections)
        ctx.treeCount = trees.length + tufts.length;
    }
    let t = 0;
    return {
        setLook(look, direct) { seaFog.value.copy(seaFogColour(look, direct)); },   // (the sea's haze changes with the weather)
        // the surf rolls in: each line of foam slides a few metres up the beach and back, and along the shore
        update(dt) { t += dt || 0; const k = Math.sin(t * 0.7) * 2.2; surf[0].position.set(-lx * k, 0, -lz * k); surf[1].offset.x = t * 0.02; }
    };
}
