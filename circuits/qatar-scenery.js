// Formula for Victory: what stands around Qatar's circuit, which is always raced at night. All made in code (plus the
// shared grandstand and pit building parts, the sand and grass pictures and the palm): flat, pale desert at the edge
// of a new city, under floodlights so many and so even that the road is as bright as by day.
// The desert itself comes from desert.js, as Bahrain's does, but it is made to look like another place: smooth, pale
// sand in low dunes with hardly a rock; strips of watered grass beside the road; floodlight masts in facing pairs,
// lower and closer together, each with one long bar of lamps; a long, low pit building under a white roof that rises
// and falls like a wave, and the main grandstand opposite under another; ordinary roofed grandstands at the corners;
// and to the south the city: a cluster of tall towers full of lights, cranes still building more of them, and the
// lamps of the road that leads there.
// The night is made the cheap way the other night circuits are (see jeddah-scenery.js): no extra lights; windows and
// lamps simply glow. Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, smooth, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';
import { desertLand, desertVerge, DesertBits, floodMasts, DESERT } from './desert.js';

const MAROON = 0x8A1538;
// this desert's own colours (see DESERT in desert.js): paler and smoother, with the stony flats nearly as pale as the sand
const PALE = { ...DESERT, sand: [1.12, 1.12, 1.15], dune: [1.2, 1.2, 1.23], stone: [1.02, 1.01, 1.02] };
// the main grandstand: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]. One long
// stand in eight parts, opposite the pits, under one long roof.
const MAIN = [[5062, 1, 70, 10, 3.5], [5137, 1, 70, 10, 3.5], [5212, 1, 70, 10, 3.5], [5287, 1, 70, 10, 3.5], [5362, 1, 70, 10, 3.5], [20, 1, 70, 10, 3.5], [95, 1, 70, 10, 3.5], [170, 1, 70, 10, 3.5]];
// the grandstands at the corners, each under its own steel roof (the same kind of list)
const STANDS = [
    [612, 1, 60, 7, 4],                                                           // round the outside of Turn 1
    [2036, -1, 50, 7, 4],                                                         // the Turn 6 hairpin
    [2440, 1, 50, 7, 4],                                                          // Turn 7
    [3002, -1, 50, 7, 4],                                                         // Turn 10
    [3640, 1, 50, 7, 4],                                                          // Turn 12
    [4818, 1, 60, 7, 4]                                                           // the last corner
];
const BRAKING = [545, 1515, 1985, 2355, 3575, 4755];                              // the big stops: Turns 1, 4, 6, 7, 12 and 16
const PITS = { from: 5090, to: 250, front: 25, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the start straight
const LANE = 4625;                                                                // where the pit lane leaves the track, inside the last corner
// the city's towers, to the south: [x, z, width, height, kind]. On the map (metres, x east, z south). kind: 0 a plain
// tower, 1 one that steps in half way up, 2 one with a spire, 3 one with a crown of coloured light
const CITY = [[-640, 1780, 34, 150, 0], [-560, 1920, 40, 210, 3], [-470, 1700, 30, 120, 1], [-390, 1840, 36, 250, 2], [-300, 1980, 44, 180, 0], [-230, 1720, 28, 140, 3],
              [-150, 1870, 38, 290, 2], [-60, 1760, 32, 170, 1], [20, 1940, 42, 230, 3], [100, 1700, 30, 130, 0], [180, 1820, 36, 200, 2], [270, 1980, 40, 160, 1],
              [350, 1740, 30, 110, 0], [440, 1900, 36, 190, 3], [530, 1780, 30, 140, 1]];
const CRANES = [[-520, 1640, 95, 0.5], [60, 1620, 110, 2.4], [400, 1660, 90, 4.1]];   // tower cranes among them: [x, z, height, which way the arm points]
const VERGE = 2;

export function qatarScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const noUv = () => [0, 0, 0, 0];
    const props = new Quads(true), glow = new Quads(true);              // (props: plain-coloured things, lit like everything else; glow: things that shine)
    PITS.groups = [L - 176, L - 126, L - 76, L - 26, 24];
    const ALL = [...MAIN, ...STANDS];
    const standAt = (d, side) => ALL.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    // (a number generator of its own for the city, so that the same towers stand there in every race)
    let seed = 20240; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    // =================================================================
    //  THE DESERT (see desert.js): the land, the verge beside the road, and the grass
    // =================================================================
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const flatBeyond = (s, side) => {
        if (side < 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wr + 17);
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 18 : VERGE + 17;
    };
    // low dunes nearly everywhere, lit a long way out from the road
    const land = desertLand(ctx, { verge: VERGE, flatBeyond, colours: PALE, cover: 0.3, dunes: 6, dunesFrom: [45, 150], wind: 1.15, reach: [80, 400], tile: 12 });
    const { ground, beside } = land;
    desertVerge(ctx, { verge: VERGE, tint: 0xfffaf0 });
    // the grass: wherever the strip between the road and its wall is grass (see 'runoff' in qatar.js), it is laid over the
    // sand as one piece for the whole lap: watered lawn, as green as a golf course under the lights
    {
        const g = new Geo(), mat = SC.photoMat('leafy_grass', 1, 1, 0x80d45c);
        sweep(T, g, 0, N, 2, s => s.L.surface === 'grass' ? [[s.wl, -0.035], [s.hw, -0.035]] : null, (q, d, off) => [off / 5, d / 5]);
        sweep(T, g, 0, N, 2, s => s.R.surface === 'grass' ? [[-s.hw, -0.035], [-s.wr, -0.035]] : null, (q, d, off) => [off / 5, d / 5]);
        const m = g.mesh(mat); if (m) { m.name = 'grassStrips'; m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.raycast = () => {}; group.add(m); }
    }

    // A long roof that rises and falls like a wave, in white, with a line of light along the edge nearest the road.
    // from, len: where it starts round the lap and how long it is; side; near, far: how far its two long edges are from
    // the middle of the road; hNear, hFar: how high each edge is; wave, every: how high the waves are and how long;
    // dip: how far each end sweeps down; posts: how far out its columns stand.
    const waveRoof = ({ from, len, side, near, far, hNear, hFar, wave = 2.2, every = 70, phase = 0, dip = 6, posts = [] }) => {
        const n = Math.round(len / 5), y0 = at(from + len / 2).p.y, white = [0.97, 0.97, 0.95], light = [1.9, 1.85, 1.7];
        const end = u => dip * (1 - smooth(0, 34, Math.min(u, len - u))) ** 2;
        const curve = (u, t) => hNear + (hFar - hNear) * t + wave * Math.sin(u / every * 6.2832 + phase + t * 1.1) + 1.1 * Math.sin(t * Math.PI) - end(u);
        // (it is made of two flat strips side by side, folded along the middle: the height anywhere across it is on those strips)
        const H = (u, t) => t < 0.5 ? curve(u, 0) + (curve(u, 0.5) - curve(u, 0)) * t * 2 : curve(u, 0.5) + (curve(u, 1) - curve(u, 0.5)) * (t * 2 - 1);
        const pt = (u, t, lift = 0) => { const p = T.pathAt(from + u, side * (near + (far - near) * t), 0); return [p.x, y0 + H(u, t) + lift, p.z]; };
        for (let i = 0; i < n; i++) {
            const u0 = i * len / n, u1 = (i + 1) * len / n;
            for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) {
                // (shaded by how each piece tilts, so the waves show from the road)
                const k = 0.84 + 0.16 * Math.cos((u0 + u1) / 2 / every * 6.2832 + phase + t0 * 1.1 + 0.6) - (t0 ? 0.05 : 0);
                props.add(pt(u0, t0), pt(u1, t0), pt(u0, t1), pt(u1, t1), undefined, white.map(v => v * k));
                // (its underside, a little below: pale in the light that comes up off the road, not dark as the lamps overhead would leave it)
                glow.add(pt(u0, t0, -0.07), pt(u1, t0, -0.07), pt(u0, t1, -0.07), pt(u1, t1, -0.07), undefined, [0.6 * k, 0.6 * k, 0.63 * k]);
            }
            glow.add(pt(u0, 0, -0.5), pt(u1, 0, -0.5), pt(u0, 0, 0.02), pt(u1, 0, 0.02), undefined, light);
            props.add(pt(u0, 1, -0.5), pt(u1, 1, -0.5), pt(u0, 1), pt(u1, 1), undefined, white.map(v => v * 0.7));
            // lamps under the roof, pointing down
            if (i % 3 === 1) for (const t of [0.3, 0.7]) { const a = pt(u0 + 0.6, t - 0.03, -0.12), b = pt(u1 - 0.6, t - 0.03, -0.12), c = pt(u0 + 0.6, t + 0.03, -0.12), d = pt(u1 - 0.6, t + 0.03, -0.12); glow.add(a, b, c, d, undefined, [1.5, 1.45, 1.3]); }
        }
        for (let u = 12; u < len - 8; u += 20) for (const out of posts) {
            const t = (out - near) / (far - near), p = T.pathAt(from + u, side * out, 0);
            props.box(p.x, p.z, p.heading, 0.55, 0.55, y0 - 2, y0 + H(u, t) - 0.05, noUv, [0.9, 0.9, 0.88], false, [0.8, 1, 0.85]);
        }
    };

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
    const roadY = (x, z) => { const nr = T.near(x, z); return nr.i < 0 ? 0 : samples[nr.i].p.y; };
    {
        // the pit lane from the map: from where it leaves the track inside the last corner, all along the start straight
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side < 0 && b.clear > 1.6 && inZone(b.s.d, LANE, PITS.to + 70); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        // (the apron and the pit lane are one piece of tarmac to draw: each is painted its own shade)
        const tarmac = SC.photoMat('asphalt_02', 1, 1, 0xffffff, 0.9), pieces = []; tarmac.side = THREE.DoubleSide;
        const shade = (m, c) => { const n = m.geometry.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)); m.receiveShadow = true; pieces.push(m); };
        shade(g.mesh(tarmac), [1.34, 1.35, 1.38]);
        if (lane.length >= 4) shade(ribbon(lane, 8, tarmac, roadY, 0.012), [1.12, 1.13, 1.16]);
        { const m = SC.mergeStatic(pieces); m.name = 'tarmac'; m.userData.always = true; group.add(m); }
        // the pit building, in blocks that follow the road (no tower on its roof here: the long roof goes over everything)
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, 0xf2f2ee).map(o => ({ ...o, tower: null }));
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the five blocks are then drawn as one building)
        const pod = podiumStand('QATAR', ['#8A1538', '#f4f4f0', '#8A1538']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
        // the wave roof over the whole building, from well before it to well after, reaching out over the pit lane
        waveRoof({ from: L - 232, len: 312, side: -1, near: PITS.front - 6, far: PITS.front + 19, hNear: 19.5, hFar: 15.5, wave: 2.3, every: 78, phase: 0.4, dip: 9, posts: [PITS.front - 3.4, PITS.front + 17.5] });
    }
    // the corner grandstands, under their own roofs
    buildStands(ctx, STANDS, MAROON, 900, 300);
    // the main grandstand: its eight parts without their own roofs, drawn as one, with a concrete footing and a tall
    // back wall with a band of lit windows, all under one wave roof
    {
        const parts = [];
        for (const [d, side, len, rows, gap] of MAIN) {
            const s = at(d), st = SC.grandstand(ctx, d, side * (wallOf(s, side) + gap), len, rows, MAROON, false); st.userData.far = 1100; st.userData.noProbe = true; parts.push(st);
            const deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(s, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 5.2, deep, p.y - 4, p.y - 0.02, noUv, [0.64, 0.64, 0.65], false);
            const q = spot(d, side, wallOf(s, side) + gap + deep + 1.2);
            props.box(q.x, q.z, q.heading, len + 5.2, 0.5, q.y - 3, q.y + 11.4, noUv, [0.9, 0.89, 0.86], true, [0.62, 1, 0.85]);
            // (the windows of the hall behind the seats, seen from the road over the top row, and from behind)
            const c = Math.cos(q.heading), sn = Math.sin(q.heading), P = (lx, y, lz) => [q.x + lx * c + lz * sn, q.y + y, q.z - lx * sn + lz * c];
            for (const lz of [-0.3, 0.3]) for (let k = -3; k <= 3; k++) glow.add(P(k * 10 - 4.2, 7.9, lz), P(k * 10 + 4.2, 7.9, lz), P(k * 10 - 4.2, 10.3, lz), P(k * 10 + 4.2, 10.3, lz), undefined, [1.25, 1.12, 0.85]);
        }
        const m = SC.mergeStatic(parts); m.name = 'mainStand'; group.add(m);
        ctx.standList = [...(ctx.standList || []), ...MAIN];   // (the sponsors' banners want to know where every stand is: see dressing.js)
        const s0 = at(0), back = wallOf(s0, 1) + 3.5 + 10 * 0.9 + 1.6 + 1.2;
        waveRoof({ from: L - 398, len: 608, side: 1, near: wallOf(s0, 1) + 0.6, far: back + 1.6, hNear: 19, hFar: 12.6, wave: 1.9, every: 86, phase: 2.2, dip: 5, posts: [back + 0.9] });
    }

    const built = [];   // (where the buildings are: [x, z, how far to keep everything else away])
    // the paddock, behind the garages: the teams' trucks, and a row of low white buildings with glass fronts
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 200; d < L + 45; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 9 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
        for (let d = L - 205; d < L + 50; d += 32) {
            const w = R(22, 27), dp = R(9, 12), tall = pick([4.4, 4.4, 7.8]), p = spot(d, -1, PITS.deep + 8 + dp / 2), c = Math.cos(p.heading), sn = Math.sin(p.heading), y = Math.min(at(d - 12).p.y, at(d + 12).p.y);
            props.box(p.x, p.z, p.heading, w, dp, y - 3, y + tall, noUv, [0.93, 0.93, 0.91], true, [0.7, 1, 0.85]);
            for (let fl = 0; fl < Math.round(tall / 3.6); fl++) { const lz = -dp / 2 - 0.06, P = (a, yy) => [p.x + a * c + lz * sn, y + yy, p.z - a * sn + lz * c], y0 = 0.9 + fl * 3.5, k = R(0.8, 1.15); glow.add(P(-w / 2 + 1.2, y0), P(w / 2 - 1.2, y0), P(-w / 2 + 1.2, y0 + 2.2), P(w / 2 - 1.2, y0 + 2.2), undefined, [0.95 * k, 1.1 * k, 1.3 * k]); }
            built.push([p.x, p.z, w / 2 + 5]);
        }
    }

    // =================================================================
    //  THE FLOODLIGHTS (see desert.js): a pair of masts facing each other across the road every 58 m, each with one long
    //  bar of lamps, and the light they throw on the road: brighter and more even than anywhere else
    // =================================================================
    const inPits = (d, side) => side < 0 && inZone(d, PITS.from - 30, PITS.to + 40), byLane = (d, side) => side < 0 && inZone(d, LANE - 15, PITS.to + 70);
    const masts = floodMasts(ctx, { props, glow, both: true, every: 58, height: 20, wide: 7.6, rows: 2, strength: 0.56, place: (d, side) => {
        if (inPits(d, side)) return null;                                                                             // (never in the paddock: the roof's own lamps light it)
        if (byLane(d, side)) return 13;                                                                               // (beyond the pit lane)
        const st = standAt(d, side); if (st) return st[4] + (st[3] >= 9 ? 10 : 7) * 0.9 + 6.4;                         // (behind a grandstand, and taller)
        return Math.abs(at(d).ks) > 0.012 && Math.sign(at(d).ks) === side ? null : 2.6;                               // (not on the inside of a tight corner, where there is no room)
    } });
    for (const [, , x, z] of masts) built.push([x, z, 2.5]);

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => byLane(d, side) || onStand(ALL, L, d, side, 0) || masts.some(([md, ms]) => ms === side && Math.abs(wrapD(d - md, L)) < 7) });

    // =================================================================
    //  THE CITY, to the south: tall towers full of lights, cranes building more, and the road there
    // =================================================================
    {
        const y = ground(0, land.box.z1 - 1) - 4, faces = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]];
        const crowns = [[0.4, 2.3, 2.6], [2.6, 0.7, 2.0], [2.6, 1.9, 0.6], [2.4, 2.4, 2.6], [0.6, 2.6, 1.5]];
        // one block of a tower: dark walls, and on each side a few tall strips of lit windows broken into lengths
        const block = (x, z, a, w, y0, y1) => {
            const c = Math.cos(a), sn = Math.sin(a), P = (lx, yy, lz) => [x + lx * c + lz * sn, y + yy, z - lx * sn + lz * c];
            props.box(x, z, a, w, w, y + y0, y + y1, noUv, [0.05, 0.055, 0.08], true, [0.7, 1, 0.8]);
            const strips = Math.max(4, Math.floor(w / 4.6)), sw = w / strips;
            for (const [ax, az, nx, nz] of faces) {
                const F = (u, yy) => P(ax * u + nx * (w / 2 + 0.3), yy, az * u + nz * (w / 2 + 0.3));
                for (let k = 0; k < strips; k++) {
                    const u0 = -w / 2 + k * sw + sw * 0.26, u1 = u0 + sw * 0.48;
                    for (let yy = y0 + 4 + rnd() * 14; yy < y1 - 6;) { const len = Math.min(y1 - 4 - yy, 5 + rnd() * 24), lit = 0.5 + rnd() * 0.75, col = rnd() < 0.72 ? [1.0 * lit, 0.8 * lit, 0.46 * lit] : [0.66 * lit, 0.84 * lit, 1.05 * lit]; glow.add(F(u0, yy), F(u1, yy), F(u0, yy + len), F(u1, yy + len), undefined, col); yy += len + 4 + rnd() * 20; }
                }
            }
            return P;
        };
        for (const [x, z, w, h, kind] of CITY) {
            const a = rnd() * 1.57, crown = crowns[Math.floor(rnd() * crowns.length)];
            if (kind === 1) { block(x, z, a, w, -4, h * 0.58); block(x, z, a, w * 0.68, h * 0.58, h); }
            else block(x, z, a, w, -4, h);
            if (kind === 2) { props.box(x, z, a, w * 0.5, w * 0.5, y + h, y + h + 12, noUv, [0.06, 0.065, 0.09], true); props.box(x, z, a, 1.6, 1.6, y + h + 12, y + h + 58, noUv, [0.1, 0.1, 0.12], false); glow.box(x, z, a, 3.4, 3.4, y + h + 58, y + h + 61, noUv, [2.8, 0.25, 0.2]); }
            if (kind === 3) glow.box(x, z, a, w + 1.2, w + 1.2, y + h - 7, y + h - 2.5, noUv, crown, false);
            if (kind === 0) glow.box(x, z, a, 3, 3, y + h, y + h + 2.6, noUv, [2.8, 0.25, 0.2]);
        }
        // the cranes: a slim mast, a long arm and a short one behind it, red lamps at the top and the tip
        for (const [x, z, h, a] of CRANES) {
            const steel = [0.2, 0.19, 0.16], c = Math.cos(a), sn = Math.sin(a);
            props.box(x, z, a, 3, 3, y, y + h + 8, noUv, steel, false);
            props.box(x + c * 22, z - sn * 22, a, 76, 2.2, y + h, y + h + 2.4, noUv, steel, true);
            glow.box(x, z, a, 3, 3, y + h + 8, y + h + 10, noUv, [2.8, 0.25, 0.2]); glow.box(x + c * 59, z - sn * 59, a, 2.4, 2.4, y + h + 2.4, y + h + 4.2, noUv, [2.8, 0.25, 0.2]);
            glow.box(x + c * 22, z - sn * 22, a, 70, 0.5, y + h - 0.5, y + h, noUv, [1.5, 1.3, 0.9], false);
        }
        // the road to the city, seen only as its two lines of lamps
        for (let k = 0; k < 30; k++) for (const e of [-9, 9]) { const z = land.box.z1 - 250 + k * 34, x = 430 + e + 60 * Math.sin(k * 0.16), yy = ground(Math.min(x, land.box.x1 - 1), Math.min(z, land.box.z1 - 1)); props.box(x, z, 0, 0.3, 0.3, yy - 1, yy + 10, noUv, [0.2, 0.2, 0.22], false); glow.box(x, z, 0, 1.3, 0.6, yy + 10, yy + 10.4, noUv, [1.9, 1.5, 0.9]); }
    }

    // =================================================================
    //  ROWS OF FLAGS: the country's own flag (maroon, with a white band at the pole whose edge is cut into points), each
    //  on a tall white pole, all blowing the same way
    // =================================================================
    {
        const maroon = [0.5, 0.07, 0.2], white = [0.95, 0.95, 0.93], wind = 0.5, wc = Math.cos(wind), ws = Math.sin(wind), W = 4.2, Hf = 2.4, teeth = 5;
        const flag = (x, z, y, tall) => {
            props.box(x, z, 0, 0.2, 0.2, y - 1, y + tall, noUv, [0.88, 0.88, 0.86], false, [0.8, 1, 0.8]);
            // (the cloth hangs a little further down and to one side towards its free end)
            const F = (u, v) => [x + wc * W * u + ws * 0.5 * u * u, y + tall - 0.15 - Hf * (1 - v) - 0.5 * u * u, z - ws * W * u + wc * 0.5 * u * u];
            props.add(F(0, 0), F(0.3, 0), F(0, 1), F(0.3, 1), undefined, white);
            props.add(F(0.42, 0), F(1, 0), F(0.42, 1), F(1, 1), undefined, maroon);
            for (let k = 0; k < teeth; k++) { const v0 = k / teeth, v1 = (k + 1) / teeth, vm = (v0 + v1) / 2; props.add(F(0.3, v0), F(0.3, v1), F(0.42, vm), F(0.42, vm), undefined, white); props.add(F(0.42, v0), F(0.42, vm), F(0.3, v0), F(0.3, v0), undefined, maroon); props.add(F(0.42, vm), F(0.42, v1), F(0.3, v1), F(0.3, v1), undefined, maroon); }
            built.push([x, z, 3]);
        };
        // [from, to (metres round the lap), side, how far beyond the wall, metres between them]: beside the way out of the
        // pits, along the City Straight, and behind the sand at the hairpin
        for (const [from, to, side, out, gap] of [[330, 500, -1, 7, 17], [4455, 4660, 1, 6, 17], [2140, 2260, -1, 6, 17], [1300, 1430, 1, 6, 17]])
            for (let d = from; d <= to; d += gap) { const p = spot(d, side, wallOf(at(d), side) + out); flag(p.x, p.z, p.y, 12.5); }
    }

    // =================================================================
    //  A LITTLE SCRUB, A FEW ROCKS, A FEW PALMS
    // =================================================================
    {
        const bits = new DesertBits(ctx, land, { solid: props, glow });   // (the rocks are baked in with everything else)
        const nearLine = (line, x, z, r) => { for (let i = 0; i < line.length; i += 2) if ((line[i] - x) ** 2 + (line[i + 1] - z) ** 2 < r * r) return true; return false; };
        const free = (x, z, gap) => {
            if (land.fromEdge(x, z) < 30 || built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(ALL, L, b.s.d, b.side, b.clear - 9)) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 50, PITS.to + 50) && b.clear < PITS.deep + 24) return false;
            return !nearLine(whole, x, z, 14);
        };
        // palms: one neat row behind the paddock, and no others
        for (let d = L - 215; d < L + 60; d += 21) { const p = spot(d, -1, PITS.deep + 27 + R(-0.6, 0.6)); if (free(p.x, p.z, 8)) bits.palm(p.x, p.z, R(0.85, 1.05), true); }
        bits.rocks(Math.round(36 * dens / 0.75), (x, z) => free(x, z, 12), 0.25);
        bits.scrub(Math.round(520 * dens / 0.75), (x, z) => free(x, z, 6), 0.5);
        bits.build(ctx);
    }

    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.name = 'props'; m.castShadow = false; m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    { const m = glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = 'glow'; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    return { update() {} };
}
