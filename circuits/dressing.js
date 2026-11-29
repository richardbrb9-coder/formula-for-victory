// Formula for Victory: the sponsors' boards round a circuit, the way a race looks on television. Every sponsor is made up
// (see sponsors.js, the one place their names, colours and marks are kept). Everything here shares ONE picture (the
// atlas) and is baked into four things to draw, however many boards there are:
//   1. banners on the track side of the barriers: along the start straight, through every braking zone, in front of the
//      grandstands and (on a street circuit) nearly everywhere, in runs of five of the same sponsor; and covers on the
//      tyre walls. They sit a few centimetres in front of the wall, inside it, so they can never be in the way of the
//      scenery behind, and never on the road or the kerbs.
//   2. taller boards behind the barrier, in runs of three, at the spots each circuit has already cleared for boards;
//      and a few big hoardings on posts beside the grandstands.
//   3. the boards' dark backs and the hoardings' posts.
//   4. big logos painted on the asphalt run-off at the corners that have one (never on grass, gravel or the road).
// On a night race the boards are lit: their picture glows by itself (race.js turns that up in the dark).
// Low graphics: a smaller atlas, banners only where the cameras look most (the start straight and the braking zones,
// every other run), boards on one side only, half the painted logos and no hoardings.
import * as THREE from '../lib/three.module.min.js';
import { KERB_W } from '../track.js';
import * as SP from '../sponsors.js';

const wrapD = (d, L) => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
class Faces {
    constructor() { this.pos = []; this.uv = []; this.idx = []; }
    // four corners: bottom left, bottom right, top left, top right, as seen by whoever reads the board
    add(a, b, c, d, [u0, v0, u1, v1] = [0, 0, 1, 1]) { const k = this.pos.length / 3; this.pos.push(...a, ...b, ...c, ...d); this.uv.push(u0, v0, u1, v0, u0, v1, u1, v1); this.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    get empty() { return !this.idx.length; }
    mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
}
// part of a cell, from fraction a to fraction b across it
const part = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0, u0 + (u1 - u0) * b, v1];

// BANNER: a wall banner's length and the gap to the next; RUN: how many of one sponsor in a row
const BANNER = 3.4, PITCH = 3.5, RUN = 5, BOARD = 4.4, BOARD_PITCH = 4.6;
export function dress(ctx, { skip = () => false, braking = [], every = 78, gap = 0.9, maxBend = 0.003, stands = [] } = {}) {
    const { T, group, circuit: C } = ctx, { samples, N, trackLen: L } = T, low = ctx.quality && ctx.quality.density < 0.6, high = ctx.quality && ctx.quality.density >= 1;
    const { order } = SP.sponsorsFor(C.id), cell = k => SP.cellUV(order[((k % order.length) + order.length) % order.length]);
    const lit = new Faces(), paint = new Faces(), backs = new Faces();
    const at = d => samples[T.indexAt(((d % L) + L) % L)], wallOf = (s, side) => side > 0 ? s.wl : s.wr, sideOf = (s, side) => side > 0 ? s.L : s.R;
    const pt = (d, lat, y) => { const p = T.pathAt(d, lat, 0); return [p.x, p.y + y, p.z]; };

    // ---- 1. banners on the track side of the barriers, and covers on the tyre walls ----
    // where the cameras look: the start straight, the braking zones, in front of the grandstands
    const mainFrom = (() => { let i = 0; while (i < N / 3 && Math.abs(samples[(N - 1 - i) % N].ks) < 0.004) i++; return -i * L / N; })();
    const mainTo = (() => { let i = 0; while (i < N / 3 && Math.abs(samples[i].ks) < 0.004) i++; return i * L / N; })();
    const starring = d => { const w = wrapD(d, L); return (w > mainFrom && w < mainTo) || braking.some(b => { const x = wrapD(d - b, L); return x > -330 && x < 50; }); };
    const byStand = (d, side) => stands.some(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 6);
    // how a banner hangs on each kind of barrier: [metres out from the wall line at its foot, at its top, foot height, top height]
    const HANG = { concrete: [-0.328, -0.171, 0.1, 0.93], steel: [-0.17, -0.17, 0.3, 1.13], tyres: [-0.895, -0.895, 0.03, 0.8] };
    const slots = Math.floor(L / PITCH);
    for (const side of [1, -1]) for (let j = 0; j < slots; j++) {
        const d0 = j * PITCH + (PITCH - BANNER) / 2, d1 = d0 + BANNER, dm = (d0 + d1) / 2, s0 = at(d0), sm = at(dm), s1 = at(d1), o = sideOf(sm, side), run = Math.floor(j / RUN);
        const kind = o.tyres ? 'tyres' : o.barrier === 'concrete' ? 'concrete' : 'steel', bend = Math.abs(sm.ks);
        // the same barrier from end to end, and no sudden step in the wall line
        if (sideOf(s0, side).barrier !== o.barrier || sideOf(s1, side).barrier !== o.barrier || !!sideOf(s0, side).tyres !== !!o.tyres || !!sideOf(s1, side).tyres !== !!o.tyres) continue;
        if (Math.abs(wallOf(s0, side) - wallOf(s1, side)) > 0.25) continue;
        let show;
        if (kind === 'tyres') show = run % 2 === 0 && !low || (low && run % 4 === 0);                 // tyre-wall covers: a run of them, then a run of bare tyres
        else if (bend > 0.012) show = false;                                                        // (not round the tight corners: the kerbs and the apex stay clear to read)
        else if (starring(dm)) show = !low || run % 2 === 0;
        else if (low) show = false;
        else show = byStand(dm, side) || (C.tightWalls ? run % 4 !== 3 : kind === 'concrete' && bend < 0.004);   // (a street circuit: three runs in four, all the way round. Elsewhere: the pit wall and the other concrete walls)
        if (!show) continue;
        const [fo, to, y0, y1] = HANG[kind], uv = cell(run * 2 + (side > 0 ? 0 : 3)), n = bend > 0.02 ? 3 : bend > 0.006 ? 2 : 1;
        for (let q = 0; q < n; q++) {
            const a = d0 + BANNER * q / n, b = d0 + BANNER * (q + 1) / n, wa = wallOf(at(a), side), wb = wallOf(at(b), side);
            // (on the left the words read in the direction you drive; on the right, the other way)
            const [da, db, wA, wB] = side > 0 ? [a, b, wa, wb] : [b, a, wb, wa], f = side > 0 ? [q / n, (q + 1) / n] : [(n - 1 - q) / n, (n - q) / n];
            lit.add(pt(da, side * (wA + fo), y0), pt(db, side * (wB + fo), y0), pt(da, side * (wA + to), y1), pt(db, side * (wB + to), y1), part(uv, f[0], f[1]));
        }
    }

    // ---- 2. taller boards behind the barrier, in runs of three, at the spots this circuit keeps clear for boards ----
    const board = (d, lat, w, y0, y1, uv) => {
        const c = T.pathAt(d, lat, 0), ax = Math.cos(c.heading) * w / 2, az = -Math.sin(c.heading) * w / 2, sg = Math.sign(lat), n = at(d).n, o = 0.07 * sg;
        const p = (k, y) => [c.x + ax * k * sg, c.y + y, c.z + az * k * sg], b = (k, y) => [c.x + ax * k * sg + n.x * o, c.y + y, c.z + az * k * sg + n.z * o];
        lit.add(p(-1, y0), p(1, y0), p(-1, y1), p(1, y1), uv);
        backs.add(b(1, y0 - 2.4), b(-1, y0 - 2.4), b(1, y1 + 0.05), b(-1, y1 + 0.05));   // (the back reaches well into the ground: where the ground falls away behind the barrier, the board still stands on it)
    };
    const nearNumber = d => braking.some(b => [300, 200, 100].some(m => Math.abs(wrapD(d - (b - m), L)) < 9.5));   // (the 300, 200, 100 boards stand here)
    let k = 0;
    for (let d = 40; d < L - 20; d += every) {
        if (Math.abs(at(d).ks) > maxBend) continue;
        const first = k % 2 ? 1 : -1; k++;
        for (const side of low ? [first] : [first, -first]) {
            if ([-BOARD_PITCH - 2.2, 0, BOARD_PITCH + 2.2].some(e => skip(d + e, side) || Math.abs(at(d + e).ks) > maxBend * 1.5) || nearNumber(d)) continue;
            const uv = cell(k * 3 + (side > 0 ? 1 : 5));
            for (const e of [-1, 0, 1]) { const dd = d + e * BOARD_PITCH * (side > 0 ? 1 : -1); board(dd, side * (wallOf(at(dd), side) + gap), BOARD, 1.0, 2.1, uv); }
        }
    }
    // a few big hoardings on posts just past the end of a grandstand, turned a little towards the cars coming. Far enough
    // past it to clear the stand's roof, and never on a street circuit, where the buildings stand right behind the stands
    const placed = [];
    if (!low && !C.tightWalls) {
        const max = high ? 6 : 4, title = SP.cellUV(SP.CELLS.titleBig), race = SP.cellUV(SP.CELLS.race);
        for (const [sd, side, len, , sgap] of stands) {
            if (placed.length >= max) break;
            const d = sd + len / 2 + 16, s = at(d);
            if (Math.abs(s.ks) > 0.006 || skip(d, side) || skip(d + 5, side) || placed.some(d2 => Math.abs(wrapD(d - d2, L)) < 260)) continue;
            if (stands.some(([d2, s2, l2]) => s2 === side && Math.abs(wrapD(d - d2, L)) < l2 / 2 + 7)) continue;   // (another stand is in the way)
            const lat = side * (wallOf(s, side) + (sgap || 3) + 2.2), c = T.pathAt(d, lat, 0), turn = c.heading + side * 0.3, W = 14, y0 = 5, y1 = 8.5;
            const ax = Math.cos(turn) * W / 2, az = -Math.sin(turn) * W / 2, nx = -Math.sin(turn) * side, nz = -Math.cos(turn) * side;   // (n: towards the back of the hoarding)
            const p = (q, y, e = 0) => [c.x + ax * q * side + nx * e, c.y + y, c.z + az * q * side + nz * e];
            lit.add(p(-1, y0), p(1, y0), p(-1, y1), p(1, y1), placed.length % 2 ? race : title);
            backs.add(p(1, y0 - 0.1, 0.1), p(-1, y0 - 0.1, 0.1), p(1, y1 + 0.1, 0.1), p(-1, y1 + 0.1, 0.1));
            for (const q of [-0.7, 0.7]) {   // two square posts
                const a = q - 0.026, b = q + 0.026, e0 = 0.11, e1 = 0.36, yb = -2.5;   // (down into the ground: on a slope too)
                backs.add(p(a, yb, e0), p(b, yb, e0), p(a, y1, e0), p(b, y1, e0)); backs.add(p(a, yb, e1), p(b, yb, e1), p(a, y1, e1), p(b, y1, e1));
                backs.add(p(a, yb, e0), p(a, yb, e1), p(a, y1, e0), p(a, y1, e1)); backs.add(p(b, yb, e0), p(b, yb, e1), p(b, y1, e0), p(b, y1, e1));
            }
            placed.push(d);
        }
    }

    // ---- 4. logos painted on the asphalt run-off, where there is a wide one: read from the track, top towards the wall ----
    {
        const spots = [];
        for (const side of [1, -1]) {
            let from = null;
            for (let i = 0; i <= N; i++) {
                const s = samples[i % N], o = sideOf(s, side), ok = i < N && o.surface === 'asphalt' && o.w >= 8.5;
                if (ok && from == null) from = i;
                if (!ok && from != null) { const len = (i - from) * L / N; if (len >= 26) { const many = len > 150 ? 2 : 1; for (let q = 0; q < many; q++) spots.push([samples[from % N].d + len * (q + 0.5) / many, side, len / many]); } from = null; }
            }
        }
        spots.sort((a, b) => a[0] - b[0]);
        spots.forEach(([d, side, len], q) => {
            if (low && q % 2) return;
            const s = at(d), room = sideOf(s, side).w - KERB_W - 2.6, deep = Math.min(4.6, room), W = Math.min(deep * 4, len - 6); if (deep < 3 || W < 12) return;
            const inner = s.hw + KERB_W + 1.2, uv = q % 3 === 0 ? SP.cellUV(SP.CELLS.titleSwap) : cell(q * 5 + 2), n = Math.max(4, Math.ceil(W / 3));
            for (let j = 0; j < n; j++) {
                const a = d - W / 2 + W * j / n, b = d - W / 2 + W * (j + 1) / n;
                const [da, db] = side > 0 ? [a, b] : [b, a], f = side > 0 ? [j / n, (j + 1) / n] : [(n - 1 - j) / n, (n - j) / n];
                paint.add(pt(da, side * inner, 0.03), pt(db, side * inner, 0.03), pt(da, side * (inner + W / 4), 0.03), pt(db, side * (inner + W / 4), 0.03), part(uv, f[0], f[1]));
            }
        });
    }

    // ---- the picture they all share, and the four things to draw ----
    const size = high ? 2048 : 1024, tex = new THREE.CanvasTexture(SP.atlasFor(C, size)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = low ? 4 : 8;
    // (the fonts were not in yet: draw the atlas again when they are)
    let gone = false; tex.addEventListener('dispose', () => { gone = true; });
    SP.fontsReady.then(() => { if (!gone) { SP.atlasFor(C, size); tex.needsUpdate = true; } });
    const made = { banners: lit.idx.length / 6, painted: paint.idx.length / 6, hoardings: placed.map(Math.round) };   // (kept for testing)
    // (lit from inside at night, but not so brightly that the pale boards flare)
    if (!lit.empty) { const m = lit.mesh(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0x9a9a9a, emissiveIntensity: 0, roughness: 0.62, side: THREE.DoubleSide })); m.userData.sponsors = made; m.raycast = () => {}; group.add(m); }
    if (!paint.empty) {
        const m = paint.mesh(new THREE.MeshStandardMaterial({ map: tex, color: 0xd9d9d9, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
        m.userData.sponsors = true; m.renderOrder = 1; m.raycast = () => {}; group.add(m);
    }
    if (!backs.empty) { const m = backs.mesh(new THREE.MeshStandardMaterial({ color: 0x2a2f39, roughness: 0.8, side: THREE.DoubleSide })); m.castShadow = true; m.raycast = () => {}; group.add(m); }
    ctx.sponsorCount = made;
    return made;
}
