// Formula for Victory: what stands around Bahrain's circuit, which is always raced at night. All made in code (plus the
// shared grandstand and pit building parts, the sand picture and the palm): a flat, stony desert under floodlights.
// Pale sand beside the road that fades into the dark beyond the lights, low outcrops of rock, fields of dunes and
// dry scrub, a few oases of palms round a pool, tall floodlight masts all the way round, the long main grandstand
// opposite the pits, small grandstands under white tent roofs at the corners, a tall square tower with a curved roof
// beside the start straight, and a long empty strip of tarmac (a drag strip) beside the back straight.
// The desert itself comes from desert.js, which any later desert circuit can use the same way: this file only says
// where things go. The night is made the cheap way the other night circuits are (see jeddah-scenery.js): no extra
// lights; windows and lamps simply glow.
// Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { Quads, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';
import { desertLand, desertVerge, DesertBits, floodMasts, sailStands } from './desert.js';

const RED = 0xCE1126;
// the main grandstand: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]. One long
// stand in seven parts, opposite the pits.
const STANDS = [[5038, 1, 70, 10, 3.5], [5113, 1, 70, 10, 3.5], [5188, 1, 70, 10, 3.5], [5263, 1, 70, 10, 3.5], [5338, 1, 70, 10, 3.5], [5, 1, 70, 10, 3.5], [80, 1, 70, 10, 3.5]];
// the small grandstands under white tent roofs, round the lap (the same kind of list)
const SAILS = [
    [522, 1, 50, 7, 4],                                                           // round the outside of Turn 1
    [1345, 1, 50, 7, 4],                                                          // Turn 4
    [2072, 1, 50, 7, 4],                                                          // the Turn 8 hairpin
    [2548, -1, 50, 7, 4],                                                         // Turn 10, at the top of the rise
    [2890, 1, 60, 7, 4],                                                          // half way down the back straight
    [3380, -1, 50, 7, 4],                                                         // Turn 11
    [3925, 1, 50, 7, 4],                                                          // Turn 13, the highest point
    [4722, 1, 50, 7, 4]                                                           // Turn 14
];
const BRAKING = [495, 1310, 2030, 2480, 3235, 4700];                              // the big stops: Turns 1, 4, 8, 10, 11 and 14
const PITS = { from: 5080, to: 250, front: 27, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the start straight
const TOWER = { at: 96, out: 37, wide: 12, tall: 40 };                            // the tall square tower, just past the garages
const STRIP = { from: 2575, to: 3215, wide: 13 };                                 // the drag strip: an empty strip of tarmac on the right of the back straight
// the oases: [x, z, the pool's radius, palms]. On the map (metres, x east, z south): two inside the lap, three outside
const OASES = [[170, -300, 13, 20], [-70, 120, 11, 16], [120, 420, 12, 18], [-560, 250, 13, 18], [300, 345, 12, 16]];
const VERGE = 2;

export function bahrainScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const noUv = () => [0, 0, 0, 0];
    const props = new Quads(true), glow = new Quads(true);              // (props: plain-coloured things, lit like everything else; glow: things that shine)
    PITS.groups = [L - 176, L - 126, L - 76, L - 26, 24];
    const ALL = [...STANDS, ...SAILS];
    const standAt = (d, side) => ALL.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);

    // =================================================================
    //  THE DESERT (see desert.js): the land, the verge beside the road
    // =================================================================
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, right
    // across the paddock, and under the drag strip
    const flatBeyond = (s, side) => {
        if (side < 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wr + 17);
        if (side < 0 && inZone(s.d, STRIP.from - 30, STRIP.to + 30)) return 52 - s.wr;
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 16 : VERGE + 17;
    };
    const land = desertLand(ctx, { verge: VERGE, flatBeyond, pools: OASES.map(([x, z, r]) => [x, z, r]) });
    const { ground, beside } = land;
    desertVerge(ctx, { verge: VERGE });

    // =================================================================
    //  THE PITS, THE PODIUM AND THE GRANDSTANDS
    // =================================================================
    const whole = ctx.circuit.geo.extras.pitlane[0], lane = [], strip = [];
    const roadY = (x, z) => { const nr = T.near(x, z); return nr.i < 0 ? 0 : samples[nr.i].p.y; };
    {
        // the pit lane from the map, as far as it runs beside the start straight
        for (let i = 0; i < whole.length; i += 2) { const b = beside(whole[i], whole[i + 1]), on = b && b.side < 0 && b.clear > 1.6 && inZone(b.s.d, PITS.from - 60, PITS.to + 60); if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break; }
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end
        const g = new Geo(), ia = T.indexAt(PITS.from), n = Math.round((((PITS.to - PITS.from) % L + L) % L) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 45, (ia + n - i) / 45); return [[-(s.wr + 0.25), -0.04], [-(s.wr + 0.25 + (PITS.deep - s.wr) * ramp), -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        // (the apron, the pit lane and the drag strip are one piece of tarmac to draw: each is painted its own shade.
        // The apron is paler than by day: the paddock is floodlit too)
        const tarmac = SC.photoMat('asphalt_02', 1, 1, 0xffffff, 0.9), pieces = []; tarmac.side = THREE.DoubleSide;
        const shade = (m, c) => { const n = m.geometry.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); m.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3)); m.receiveShadow = true; pieces.push(m); };
        shade(g.mesh(tarmac), [1.3, 1.31, 1.34]);
        if (lane.length >= 4) shade(ribbon(lane, 8, tarmac, roadY, 0.012), [1.12, 1.13, 1.16]);
        // the drag strip: the part of the mapped line that runs beside the back straight, as a plain strip of darker tarmac
        const drag = ctx.circuit.geo.extras.dragstrip[0];
        for (let i = 0; i < drag.length; i += 2) { const b = beside(drag[i], drag[i + 1]); if (b && b.side < 0 && inZone(b.s.d, STRIP.from, STRIP.to) && b.clear > STRIP.wide / 2 + 1.5 && b.clear < 40) strip.push(drag[i], drag[i + 1]); }
        if (strip.length >= 4) {
            if (strip[1] > strip[strip.length - 1]) { const r = []; for (let i = strip.length - 2; i >= 0; i -= 2) r.push(strip[i], strip[i + 1]); strip.length = 0; strip.push(...r); }   // (always laid from north to south)
            shade(ribbon(strip, STRIP.wide, tarmac, roadY, -0.05), [1.05, 1.05, 1.08]);
        }
        { const m = SC.mergeStatic(pieces); m.name = 'tarmac'; m.userData.always = true; group.add(m); }
        // the pit building, in blocks that follow the road
        const blocks = [];
        const rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, -1, RED);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, -PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, -1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the five blocks are then drawn as one building)
        const pod = podiumStand('BAHRAIN', ['#CE1126', '#f4f4f0', '#CE1126']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
    }
    buildStands(ctx, STANDS, RED, 1100, 600);
    // a concrete footing under each part of the main grandstand
    for (const [d, side, len, rows, gap] of STANDS) { const sm = at(d), deep = rows * 0.9 + 1.6, p = spot(d, side, wallOf(sm, side) + gap + deep / 2 - 0.3); props.box(p.x, p.z, p.heading, len + 0.8, deep, p.y - 4, p.y - 0.02, noUv, [0.62, 0.63, 0.65], false); }
    sailStands(ctx, SAILS, props, { seats: RED, far: 900 });

    const built = [];   // (where the buildings are: [x, z, how far to keep everything else away])
    // =================================================================
    //  THE TOWER: tall and square, pale as the sand, a strip of glass up the middle of each side, a glass-walled top
    //  floor wider than the shaft, and a curved white roof over it
    // =================================================================
    {
        const p = spot(TOWER.at, -1, TOWER.out), y = p.y, c = Math.cos(p.heading), sn = Math.sin(p.heading), P = (lx, yy, lz) => [p.x + lx * c + lz * sn, y + yy, p.z - lx * sn + lz * c];
        const W = TOWER.wide, H = TOWER.tall, wall = [0.86, 0.81, 0.72], glass = [0.07, 0.09, 0.13], white = [0.93, 0.92, 0.89];
        props.box(p.x, p.z, p.heading, W, W, y - 3, y + H, noUv, wall, false, [0.72, 1, 0.86]);
        props.box(p.x, p.z, p.heading, W + 5, W + 5, y - 3, y + 4.2, noUv, wall.map(v => v * 0.92), true, [0.75, 1, 0.86]);          // a wider entrance hall at its foot
        // each side: [which way it faces: its own x and z] a dark strip of glass, and floor by floor a lit window in it
        const faces = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]], floors = Math.floor((H - 6) / 3.5);
        for (const [ax, az, nx, nz] of faces) {
            const F = (u, yy, e) => P(ax * u + nx * (W / 2 + e), yy, az * u + nz * (W / 2 + e));
            props.add(F(-2.6, 5, 0.06), F(2.6, 5, 0.06), F(-2.6, H - 0.8, 0.06), F(2.6, H - 0.8, 0.06), undefined, glass);
            for (let f = 0; f < floors; f++) { if (Math.random() < 0.3) continue; const y0 = 5.6 + f * 3.5, warm = Math.random() < 0.75, k = R(0.7, 1.25), col = warm ? [1.5 * k, 1.15 * k, 0.7 * k] : [1.05 * k, 1.2 * k, 1.45 * k], a = Math.random() < 0.25 ? R(-2.3, 0) : -2.3, b = Math.random() < 0.25 ? R(0.4, 2.3) : 2.3; glow.add(F(a, y0, 0.1), F(b, y0, 0.1), F(a, y0 + 2.3, 0.1), F(b, y0 + 2.3, 0.1), undefined, col); }
            glow.add(F(-W / 2 - 2.3, 0.4, 2.55), F(W / 2 + 2.3, 0.4, 2.55), F(-W / 2 - 2.3, 3.4, 2.55), F(W / 2 + 2.3, 3.4, 2.55), undefined, [1.25, 1.0, 0.62]);   // the glass doors of the hall
        }
        // the top: a slab, a ring of lit glass, another slab, and the curved roof reaching out beyond them
        const hw = W / 2 + 4, y1 = H + 0.9, y2 = H + 6.6, y3 = H + 7.4;
        props.box(p.x, p.z, p.heading, hw * 2 + 1, hw * 2 + 1, y + H - 0.2, y + y1, noUv, white, true, [0.7, 1, 0.9]);
        props.box(p.x, p.z, p.heading, hw * 2, hw * 2, y + y1, y + y2, noUv, glass, false);
        props.box(p.x, p.z, p.heading, hw * 2 + 1, hw * 2 + 1, y + y2, y + y3, noUv, white, false, [0.8, 1, 0.9]);
        for (const [ax, az, nx, nz] of faces) {
            const F = (u, yy, e) => P(ax * u + nx * (hw + e), yy, az * u + nz * (hw + e));
            for (let k = 0; k < 6; k++) { const a = -hw + 0.35 + k * (hw * 2 - 0.7) / 6 + 0.12, b = a + (hw * 2 - 0.7) / 6 - 0.24, lit = R(0.85, 1.2); glow.add(F(a, y1 + 0.5, 0.05), F(b, y1 + 0.5, 0.05), F(a, y2 - 0.4, 0.05), F(b, y2 - 0.4, 0.05), undefined, [1.2 * lit, 1.05 * lit, 0.78 * lit]); }
        }
        // (the roof: a low arch from side to side, in ten strips, closed by an upright piece at each end; its underside in shade)
        const half = hw + 2.6, rise = 4.6, arc = t => y3 + 0.2 + rise * (1 - t * t), strips = 10;
        props.add(P(-half, y3 + 0.15, -half), P(half, y3 + 0.15, -half), P(-half, y3 + 0.15, half), P(half, y3 + 0.15, half), undefined, [0.3, 0.3, 0.32]);
        for (let i = 0; i < strips; i++) {
            const t0 = -1 + 2 * i / strips, t1 = -1 + 2 * (i + 1) / strips, k = 0.82 + 0.2 * (1 - Math.abs(t0 + t1) / 2), col = white.map(v => v * k);
            props.add(P(-half, arc(t0), t0 * half), P(half, arc(t0), t0 * half), P(-half, arc(t1), t1 * half), P(half, arc(t1), t1 * half), undefined, col);
            for (const e of [-1, 1]) props.add(P(e * half, y3 + 0.2, t0 * half), P(e * half, y3 + 0.2, t1 * half), P(e * half, arc(t0), t0 * half), P(e * half, arc(t1), t1 * half), undefined, white.map(v => v * 0.8));
        }
        for (const e of [-1, 1]) glow.add(P(-half, y3 + 0.2, e * half), P(half, y3 + 0.2, e * half), P(-half, y3 + 0.5, e * half), P(half, y3 + 0.5, e * half), undefined, [1.6, 1.3, 0.8]);   // a line of warm light along the roof's two low edges
        // a mast on top, with a red lamp for aeroplanes
        props.box(p.x, p.z, p.heading, 0.3, 0.3, y + y3 + rise, y + y3 + rise + 7, noUv, [0.3, 0.3, 0.33], false); glow.box(p.x, p.z, p.heading, 0.8, 0.8, y + y3 + rise + 7, y + y3 + rise + 7.8, noUv, [2.6, 0.25, 0.2]);
        built.push([p.x, p.z, W / 2 + 12]);
    }
    // the paddock, behind the garages: the teams' trucks, and a row of low flat-roofed buildings the colour of sand,
    // with warm light in their windows
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 200; d < L + 45; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 11 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
        const walls = [[0.86, 0.8, 0.7], [0.8, 0.74, 0.64], [0.9, 0.86, 0.78]];
        for (let d = L - 205; d < L + 50; d += 30) {
            const w = R(20, 25), dp = R(9, 12), tall = pick([4.2, 4.2, 7.6]), p = spot(d, -1, PITS.deep + 8 + dp / 2), c = Math.cos(p.heading), sn = Math.sin(p.heading), y = Math.min(at(d - 12).p.y, at(d + 12).p.y);
            props.box(p.x, p.z, p.heading, w, dp, y - 3, y + tall, noUv, pick(walls), true, [0.72, 1, 0.85]);
            for (let fl = 0; fl < Math.round(tall / 3.6); fl++) for (let k = 0, n = Math.floor(w / 4); k < n; k++) { if (Math.random() < 0.35) continue; const lx = (k - (n - 1) / 2) * 4, lz = -dp / 2 - 0.06, P = (a, yy) => [p.x + a * c + lz * sn, y + yy, p.z - a * sn + lz * c], y0 = 1.1 + fl * 3.5; glow.add(P(lx - 1.2, y0), P(lx + 1.2, y0), P(lx - 1.2, y0 + 1.6), P(lx + 1.2, y0 + 1.6), undefined, pick([[1.4, 1.1, 0.65], [1.2, 0.95, 0.6], [1.0, 1.1, 1.3]])); }
            built.push([p.x, p.z, w / 2 + 5]);
        }
    }

    // =================================================================
    //  THE FLOODLIGHTS (see desert.js): a tall mast every 78 m, on alternate sides, and the light they throw on the road
    // =================================================================
    const inPits = (d, side) => side < 0 && inZone(d, PITS.from - 30, PITS.to + 40);
    const masts = floodMasts(ctx, { props, glow, place: (d, side) => {
        if (inPits(d, side) || side < 0 && inZone(d, STRIP.from - 20, STRIP.to + 20)) return null;                    // (never in the paddock or on the drag strip: the other side has the mast)
        const st = standAt(d, side); if (st) return st[4] + (st[3] >= 9 ? 10 : 7) * 0.85 + 4.5;                        // (behind a grandstand, and taller)
        return Math.abs(at(d).ks) > 0.012 && Math.sign(at(d).ks) === side ? null : 2.6;                               // (not on the inside of a tight corner, where there is no room)
    } });
    for (const [, , x, z] of masts) built.push([x, z, 2.5]);

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => inPits(d, side) || side < 0 && inZone(d, STRIP.from - 10, STRIP.to + 10) || onStand(ALL, L, d, side, 0) || masts.some(([md, ms]) => ms === side && Math.abs(wrapD(d - md, L)) < 7) });

    // =================================================================
    //  ROCKS, SCRUB, PALMS AND OASES
    // =================================================================
    {
        const bits = new DesertBits(ctx, land, { solid: props, glow });   // (the rocks and the pools are baked in with everything else)
        const nearLine = (line, x, z, r) => { for (let i = 0; i < line.length; i += 2) if ((line[i] - x) ** 2 + (line[i + 1] - z) ** 2 < r * r) return true; return false; };
        const free = (x, z, gap) => {
            if (land.fromEdge(x, z) < 30 || built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            if (OASES.some(([ox, oz, r]) => (ox - x) ** 2 + (oz - z) ** 2 < (r * 1.85) ** 2)) return false;           // (not in the water)
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(ALL, L, b.s.d, b.side, b.clear - 7)) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 20, PITS.to + 20) && b.clear < PITS.deep + 24) return false;
            return !nearLine(whole, x, z, 14) && !nearLine(strip, x, z, STRIP.wide / 2 + 3);
        };
        for (const [x, z, r, n] of OASES) bits.oasis(x, z, r, Math.round(n * Math.min(1, dens / 0.75)), (px, pz) => free(px, pz, 12));
        // palms: a row behind the paddock, a row behind the main grandstand, and a few round the tower
        for (let d = L - 215; d < L + 60; d += 15) { const p = spot(d, -1, PITS.deep + 26 + R(-1, 1)); if (free(p.x, p.z, 8)) bits.palm(p.x, p.z, R(0.8, 1.05), true); }
        for (let d = L - 400; d < 130; d += 22) { const p = spot(d, 1, wallOf(at(d), 1) + 3.5 + 10 * 0.9 + 15 + R(-1, 1)); if (free(p.x, p.z, 8)) bits.palm(p.x, p.z, R(0.8, 1.05), true); }
        for (const [dd, out] of [[TOWER.at + 16, TOWER.out + 15], [TOWER.at - 15, TOWER.out + 17], [TOWER.at + 22, TOWER.out - 2]]) { const p = spot(dd, -1, out); if (free(p.x, p.z, 8)) bits.palm(p.x, p.z, R(0.9, 1.1), true); }
        bits.rocks(Math.round(300 * dens / 0.75), (x, z) => free(x, z, 9));
        // (a few bigger outcrops where the road climbs over the rise, close enough to see well)
        for (const [d, side, out, size] of [[2250, 1, 26, 1.7], [2310, -1, 24, 1.4], [2700, 1, 24, 1.6], [3560, 1, 34, 1.9], [3640, -1, 24, 1.5], [3760, -1, 26, 1.8], [4120, 1, 22, 1.6], [4260, -1, 22, 1.4], [1560, 1, 28, 1.5], [1880, 1, 22, 1.5], [960, -1, 22, 1.5], [1100, 1, 22, 1.7]]) {
            const p = spot(d, side, wallOf(at(d), side) + out); if (free(p.x, p.z, 9)) bits.outcrop(p.x, p.z, size);
        }
        bits.scrub(Math.round(1500 * dens / 0.75), (x, z) => free(x, z, 5));
        bits.build(ctx);
    }
    // a road far out in the desert, seen only as its line of lamps
    for (let k = 0; k < 44; k++) { const x = land.box.x1 - 70 + 26 * Math.sin(k * 0.21), z = land.box.z0 + 60 + k * 42, y = ground(Math.min(x, land.box.x1 - 1), z); props.box(x, z, 0, 0.25, 0.25, y - 1, y + 9, noUv, [0.2, 0.2, 0.22], false); glow.box(x, z, 0, 1.1, 0.5, y + 9, y + 9.4, noUv, [1.9, 1.45, 0.8]); }

    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.name = 'props'; m.castShadow = false; m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    { const m = glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = 'glow'; m.userData.always = true; m.userData.noProbe = true; group.add(m); }
    return { update() {} };
}
