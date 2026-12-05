// Formula for Victory: what stands around the Singapore circuit, which is always raced at night. All made in code (plus
// the shared grandstand and pit building parts): a river that runs out into a wide bay, two bridges that carry the
// track over the water (one under a white steel arch), tall towers full of lit windows, old white buildings with
// arcades, big shady trees and palms, a giant wheel that turns beside the pits, a pair of spiky domes, and, across
// the bay, three tall towers with one long deck laid across their tops.
// THE LANDMARKS ARE PLAIN SHAPES AND EVERY NAME ON EVERY BOARD IS MADE UP. No real company or building is named.
// The night is made the same cheap way as Las Vegas and Jeddah (see lasvegas-scenery.js): no extra lights. The pools of
// light under the floodlights are one see-through layer over the road; windows and lamps simply glow. The grass is
// bright beside the road and fades into the dark a few metres out (painted into its corners' colours).
// Everything is baked into a few big pieces, cut up by area so a tablet only draws what is in view.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo } from '../track.js';
import { seaFogColour } from '../backdrop.js';
import { Quads, wrapD, inZone, buildStands, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const PAVE = 3.2, VERGE = 11;                                           // the pavement behind the wall, and the lit grass beyond it
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]
const STANDS = [[4790, -1, 70, 10, 3], [4865, -1, 70, 10, 3], [4, -1, 70, 10, 3], [79, -1, 70, 10, 3], [154, -1, 70, 10, 3],   // the pit straight, opposite the pits
    [640, -1, 60, 7, 3], [1150, 1, 70, 7, 3], [2290, 1, 70, 7, 3], [2365, 1, 70, 7, 3], [3840, 1, 70, 7, 3], [3915, 1, 70, 7, 3], [3990, 1, 70, 7, 3]];
const BRAKING = [262, 790, 1650, 2510, 2900, 3456, 4190];              // the big stops
const PITS = { from: 4760, to: 110, front: 21, back: 4745, sections: 5 };   // the pit building, on the left of the pit straight
const WHEEL = { d: 4470, out: 118, r: 62, hub: 70 };                    // the big wheel: beside this part of the lap, this far to the driver's left
const TOWERS = { x: 170, z: 800, gap: 96, w: 62, dp: 26, floors: 52 };  // the three towers across the bay, and the deck on top of them
const DOMES = [[-318, 60, 26], [-262, 86, 21]];                         // the two spiky domes, in the corner between the second bridge and Raffles Avenue: [x, z, radius]
const WATER = -3.4, LAND = -0.12;
const LAMP_EVERY = 44;
// The water, as one outline on the map (x east, z south, metres): the river coming in from the west, under both
// bridges, opening into the bay, which runs on to the open sea in the east. Set by hand round the mapped track.
const SHORE = [[-1114, 555], [-621, 286], [-490, 133], [-400, 128], [-250, 128], [-170, 140], [-84, 150], [330, 172], [352, 215], [395, 255], [640, 270], [720, 250], [790, 215], [800, -480],
    [2700, -480], [2700, 660], [-290, 660], [-392, 560], [-412, 500], [-416, 340], [-470, 336], [-593, 338], [-1086, 607]];

export function singaporeScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    const noUv = () => [0, 0, 0, 0];
    // plain-coloured things (lit like everything else) and things that shine, each cut up by area
    const chunked = () => { const m = new Map(); return { at: (x, z) => { const k = Math.floor(x / 520) + ':' + Math.floor(z / 520); if (!m.has(k)) m.set(k, new Quads(true)); return m.get(k); }, all: m }; };
    const props = chunked(), glow = chunked();

    // =================================================================
    //  THE SHAPE OF THE LAND: the river and the bay
    // =================================================================
    const inWater = (x, z) => { let c = false; for (let i = 0, j = SHORE.length - 1; i < SHORE.length; j = i++) { const [xi, zi] = SHORE[i], [xj, zj] = SHORE[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const isWater = (x, z, pad = 0) => inWater(x, z) || (pad > 0 && [[pad, 0], [-pad, 0], [0, pad], [0, -pad]].some(([a, b]) => inWater(x + a, z + b)));
    const overWater = samples.map(s => inWater(s.p.x, s.p.z));          // which parts of the lap are on a bridge
    const bridgeNear = i => { for (let j = -6; j <= 6; j++) if (overWater[(i + j + N) % N]) return true; return false; };
    // how far the nearest OTHER piece of road is on the driver's left, and on the right (the streets fold back beside
    // each other)
    const gapL = new Float32Array(N).fill(400), gapR = new Float32Array(N).fill(400);
    for (let i = 0; i < N; i += 2) {
        const s = samples[i]; let bl = 400, br = 400;
        for (let j = 0; j < N; j += 2) {
            if (Math.abs(wrapD((j - i) * T.ds, L)) < 160) continue;
            const q = samples[j].p, dx = q.x - s.p.x, dz = q.z - s.p.z, far = Math.max(bl, br); if (Math.abs(dx) > far || Math.abs(dz) > far) continue;
            const h = Math.hypot(dx, dz); if (dx * s.n.x + dz * s.n.z > 0) bl = Math.min(bl, h); else br = Math.min(br, h);
        }
        gapL[i] = gapL[(i + 1) % N] = bl; gapR[i] = gapR[(i + 1) % N] = br;
    }

    // --- the land (dark beyond the lights), with the water cut out of it, and the water under everything ---
    let seaFog = { value: new THREE.Color(0x18202a) };
    {
        const b = T.box, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, FAR = 5200, ZA = cz - FAR, ZB = cz + FAR;
        // The land is laid in strips running north to south, each broken where the water is and cut into pieces about
        // 110 m long. (One big flat shape with a hole in it makes long thin slivers, which flicker through the road
        // when seen from high above in replays: see jeddah-scenery.js.) A strip's edges are lines of constant x: one
        // every 12 m near the track, wider further out, and one through every corner of the shore's outline, so that
        // between two neighbouring lines the shore never turns a corner.
        const xs = new Set(SHORE.map(p => p[0]));
        for (let x = -1500; x <= 2760; x += (x > b.minX - 300 && x < b.maxX + 300 ? 12 : 105)) xs.add(Math.round(x));
        const X = [...xs].sort((p, q) => p - q), G = []; for (let z = b.minZ - 700; z < b.maxZ + 900; z += 110) G.push(z);
        const cuts = x => { const out = []; for (let i = 0, j = SHORE.length - 1; i < SHORE.length; j = i++) { const [xi, zi] = SHORE[i], [xj, zj] = SHORE[j]; if ((xi > x) !== (xj > x)) out.push(zi + (x - xi) / (xj - xi) * (zj - zi)); } return out.sort((p, q) => p - q); };
        const pos = [], idx = [];
        const quad = (xa, za0, za1, xb, zb0, zb1) => { const k = pos.length / 3; pos.push(xa, LAND, za0, xb, LAND, zb0, xa, LAND, za1, xb, LAND, zb1); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); };
        const strip = (xa, za0, za1, xb, zb0, zb1) => {
            const mid = G.filter(z => z > Math.max(za0, zb0) + 8 && z < Math.min(za1, zb1) - 8), A = [za0, ...mid, za1], B = [zb0, ...mid, zb1];
            for (let k = 0; k < A.length - 1; k++) quad(xa, A[k], A[k + 1], xb, B[k], B[k + 1]);
        };
        for (let k = 0; k < X.length - 1; k++) {
            const xa = X[k], xb = X[k + 1]; if (xb - xa < 0.01) continue;
            const ca = [ZA, ...cuts(xa + 0.001), ZB], cb = [ZA, ...cuts(xb - 0.001), ZB]; if (ca.length !== cb.length) continue;
            for (let m = 0; m < ca.length - 1; m += 2) strip(xa, ca[m], ca[m + 1], xb, cb[m], cb[m + 1]);
        }
        quad(cx - FAR, ZA, ZB, X[0], ZA, ZB); quad(X[X.length - 1], ZA, ZB, cx + FAR, ZA, ZB);   // and on to the west and the east
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        const land = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1f2420, roughness: 0.95, side: THREE.DoubleSide })); land.receiveShadow = true; land.userData.always = true; land.userData.noProbe = true; group.add(land);
        // the quay walls: down from the land to the water, all along the shore
        const stone = [0.3, 0.3, 0.29];
        for (let i = 0; i < SHORE.length; i++) {
            const p = SHORE[i], q = SHORE[(i + 1) % SHORE.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 60));
            for (let k = 0; k < n; k++) { const a = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], c = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n]; if (Math.abs(a[0]) > 1700 || Math.abs(c[0]) > 1700) continue;
                props.at(a[0], a[1]).add([a[0], WATER - 0.3, a[1]], [c[0], WATER - 0.3, c[1]], [a[0], LAND, a[1]], [c[0], LAND, c[1]], undefined, stone); }
        }
        // the water: dark and glassy, fading into its own colour far out (not the glow of the sky), as at Monaco
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(FAR * 2, FAR * 2), new THREE.MeshStandardMaterial({ color: 0x0d2029, roughness: 0.2, metalness: 0.4, map: SC.canvasTex(256, 256, (x, w, h) => {
            x.fillStyle = '#9fb4c0'; x.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) { const u = Math.random() * w, v = Math.random() * h, l = 6 + Math.random() * 22; x.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(20,40,60,0.22)'; x.lineWidth = 1; x.beginPath(); x.moveTo(u, v); x.lineTo(u + l, v + (Math.random() - 0.5) * 2); x.stroke(); }
        }) }));
        sea.material.map.repeat.set(FAR / 9, FAR / 9);
        sea.rotation.x = -Math.PI / 2; sea.position.set(cx, WATER, cz); sea.userData.always = true; sea.userData.noProbe = true; group.add(sea);
        sea.material.onBeforeCompile = sh => {
            sh.uniforms.seaFog = seaFog;
            sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 seaFog;')
                .replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, seaFog, smoothstep( fogNear, fogFar, vFogDepth ) );\n#endif');
        };
    }

    // --- the pavement behind each wall and the lit grass beyond it, all the way round (on a bridge: the footpath only) ---
    {
        const grass = SC.photoMat('leafy_grass', 1, 1, 0xffffff); grass.vertexColors = true;
        const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
        const paved = [0.5, 0.49, 0.47], lit = [0.5, 0.74, 0.36], dark = [0.03, 0.045, 0.03];
        // (how far out each strip may reach: to the middle of the gap to the next street, and less on the inside of a
        // tight corner. Returns [how far, how dark its far edge is, 0 to 1]. See jeddah-scenery.js.)
        const reach = (s, i, side) => {
            const wall = wallOf(s, side), pv = wall + PAVE; let out = pv + VERGE, dim = 1;
            const gap = (side > 0 ? gapL : gapR)[i]; if (gap / 2 + 0.5 < out) { out = gap / 2 + 0.5; dim = 0.45; }
            if (Math.sign(s.ks) === side) { const tight = Math.max(wall + 0.6, 0.86 / Math.max(kMax(i), 1e-4)); if (tight < out) { out = tight; dim = 1; } }
            if (bridgeNear(i)) { out = Math.min(out, wall + 2.1); dim = 1; }
            out = Math.max(out, wall + 0.6);
            return [out, Math.min(1, (out - Math.min(out, pv)) / VERGE) * dim];
        };
        for (let i0 = 0; i0 < N; i0 += 400) {
            const g = new Geo(3), i1 = Math.min(N, i0 + 400);
            for (const side of [1, -1]) {
                let prev = -1;
                for (let i = i0; i <= i1; i += 2) {
                    const s = samples[i % N], wall = wallOf(s, side), [out, fade] = reach(s, i % N, side), pv = Math.min(out, wall + PAVE), base = g.count, br = bridgeNear(i % N);
                    const end = lit.map((v, k) => v + (dark[k] - v) * fade);
                    // across: the pavement, its kerb, then the grass running out into the dark
                    for (const [off, h, col] of [[wall + 0.2, 0.13, paved], [pv, 0.13, paved], [pv, br ? 0.13 : LAND + 0.05, br ? paved : lit], [out, br ? 0.13 : LAND + (side > 0 ? 0.03 : 0.042), br ? paved : end]]) {
                        const x = s.p.x + s.n.x * off * side, z = s.p.z + s.n.z * off * side; g.pos.push(x, s.p.y + h, z); g.uv.push(x / 5, z / 5); g.col.push(...col);
                    }
                    if (prev >= 0) g.quadRow(prev, base, 4, side > 0);
                    prev = base;
                }
            }
            const m = g.mesh(grass); m.receiveShadow = true; m.userData.far = 560; m.userData.noProbe = true; group.add(m);
        }
    }

    // =================================================================
    //  THE BRIDGES: wherever the road is over the water it gets a deck with a lit edge, on piers; the first bridge
    //  (over the river) also gets its white steel arches
    // =================================================================
    {
        const concrete = [0.42, 0.42, 0.41], pier = [0.3, 0.3, 0.3], runs = [];
        for (let i = 0; i < N; i++) if (bridgeNear(i) && !bridgeNear((i - 1 + N) % N)) { let j = i; while (bridgeNear((j + 1) % N) && j - i < N) j++; runs.push([i, j]); }
        for (const [i0, i1] of runs) {
            for (let i = i0; i < i1; i += 2) {
                const a = samples[i % N], b = samples[Math.min(i + 2, i1) % N];
                for (const side of [1, -1]) {
                    const oa = (wallOf(a, side) + 2.1) * side, ob = (wallOf(b, side) + 2.1) * side, A = [a.p.x + a.n.x * oa, a.p.z + a.n.z * oa], B = [b.p.x + b.n.x * ob, b.p.z + b.n.z * ob];
                    props.at(A[0], A[1]).add([A[0], -1.5, A[1]], [B[0], -1.5, B[1]], [A[0], 0.13, A[1]], [B[0], 0.13, B[1]], undefined, concrete);                      // the edge of the deck
                    props.at(A[0], A[1]).add([A[0], 0.13, A[1]], [B[0], 0.13, B[1]], [A[0], 1.15, A[1]], [B[0], 1.15, B[1]], undefined, [0.24, 0.25, 0.27]);            // a parapet
                    glow.at(A[0], A[1]).add([A[0], 1.15, A[1]], [B[0], 1.15, B[1]], [A[0], 1.27, A[1]], [B[0], 1.27, B[1]], undefined, [1.5, 1.25, 0.8]);               // with a line of warm light along its top
                }
                const la = wallOf(a, 1) + 2.1, ra = -(wallOf(a, -1) + 2.1), lb = wallOf(b, 1) + 2.1, rb = -(wallOf(b, -1) + 2.1);
                props.at(a.p.x, a.p.z).add([a.p.x + a.n.x * ra, -1.5, a.p.z + a.n.z * ra], [a.p.x + a.n.x * la, -1.5, a.p.z + a.n.z * la], [b.p.x + b.n.x * rb, -1.5, b.p.z + b.n.z * rb], [b.p.x + b.n.x * lb, -1.5, b.p.z + b.n.z * lb], undefined, [0.12, 0.12, 0.12]);   // its underside
                if ((i - i0) % 14 === 6 && overWater[i % N]) props.at(a.p.x, a.p.z).box(a.p.x, a.p.z, a.heading, 2.2, a.wl + a.wr + 2, WATER - 0.4, -1.5, noUv, pier, false);   // a pier every 28 m
            }
        }
        // the old steel bridge over the river: an arched white truss each side of the road, tied together overhead
        const span = runs.map(([a, b]) => [a, b, samples[a % N].d]).find(r => r[2] > 2500 && r[2] < 2900);
        if (span) {
            const white = [0.92, 0.93, 0.95], i0 = span[0] + 4, i1 = span[1] - 4, n = i1 - i0, H = 9.5;
            const beam = (p, q, w = 0.28, col = white) => { const dx = q[0] - p[0], dz = q[2] - p[2], len = Math.hypot(dx, dz) || 1, ox = -dz / len * w / 2, oz = dx / len * w / 2, Q = props.at(p[0], p[2]);
                Q.add([p[0] - ox, p[1], p[2] - oz], [p[0] + ox, p[1], p[2] + oz], [q[0] - ox, q[1], q[2] - oz], [q[0] + ox, q[1], q[2] + oz], undefined, col);                           // (two flat faces at right angles: it reads as a girder from any side)
                Q.add([p[0], p[1] - w / 2, p[2]], [p[0], p[1] + w / 2, p[2]], [q[0], q[1] - w / 2, q[2]], [q[0], q[1] + w / 2, q[2]], undefined, col.map(v => v * 0.82)); };
            const top = k => 2.2 + (H - 2.2) * Math.sin(Math.PI * k / n), P = (i, side, y) => { const s = samples[i % N], o = (wallOf(s, side) + 1.2) * side; return [s.p.x + s.n.x * o, y, s.p.z + s.n.z * o]; };
            for (const side of [1, -1]) for (let k = 0; k < n; k += 3) {
                const a = i0 + k, b = i0 + Math.min(n, k + 3), ka = k, kb = Math.min(n, k + 3);
                beam(P(a, side, top(ka)), P(b, side, top(kb)), 0.42); beam(P(a, side, 1.3), P(b, side, 1.3), 0.3);          // the arch, and the rail along its foot
                beam(P(a, side, 1.3), P(a, side, top(ka)), 0.22); beam((k / 3) % 2 ? P(a, side, 1.3) : P(a, side, top(ka)), (k / 3) % 2 ? P(b, side, top(kb)) : P(b, side, 1.3), 0.18);   // posts and cross-braces
            }
            for (let k = 6; k <= n - 6; k += 6) if (top(k) > 6.4) beam(P(i0 + k, 1, top(k)), P(i0 + k, -1, top(k)), 0.34);   // tied together overhead, where there is headroom
        }
    }

    // =================================================================
    //  THE FLOODLIGHTS: a pole every 44 m, on alternate sides, and the pool of light under each one
    // =================================================================
    const lampAt = [];   // [metres round the lap, side]
    for (let d = 20, k = 0; d < L - 20; d += LAMP_EVERY, k++) lampAt.push([d, k % 2 ? 1 : -1]);
    {
        const steel = [0.2, 0.21, 0.24], white = [3.2, 3.0, 2.6];
        for (const [d, side] of lampAt) {
            const s = at(d), out = wallOf(s, side) + 1.3, p = T.pathAt(d, side * out, 0), q = T.pathAt(d, side * (out - 3.6), 0), H = 12.5, pr = props.at(p.x, p.z), gl = glow.at(p.x, p.z);
            pr.box(p.x, p.z, p.heading, 0.32, 0.32, 0, H, noUv, steel, false);
            // the arm reaching out over the road, and the lamp at its end (two glowing faces: underneath and towards the road)
            const a = [p.x, H - 0.2, p.z], b = [q.x, H + 0.5, q.z], w = 0.16, tx = s.t.x * w, tz = s.t.z * w;
            pr.add([a[0] - tx, a[1], a[2] - tz], [a[0] + tx, a[1], a[2] + tz], [b[0] - tx, b[1], b[2] - tz], [b[0] + tx, b[1], b[2] + tz], undefined, steel);
            const lx = s.t.x * 1.5, lz = s.t.z * 1.5, nx = s.n.x * side * 0.55, nz = s.n.z * side * 0.55, y = H + 0.42;
            gl.add([q.x - lx - nx, y, q.z - lz - nz], [q.x + lx - nx, y, q.z + lz - nz], [q.x - lx + nx, y + 0.12, q.z - lz + nz], [q.x + lx + nx, y + 0.12, q.z + lz + nz], undefined, white);
            gl.add([q.x - lx - nx, y, q.z - lz - nz], [q.x + lx - nx, y, q.z + lz - nz], [q.x - lx - nx, y + 0.5, q.z - lz - nz], [q.x + lx - nx, y + 0.5, q.z + lz - nz], undefined, white);
        }
        // the pools of light: one see-through layer over the road and its edges, brightest under each lamp
        const pools = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
        pools.userData.lightPools = true;
        const COLS = 6, nearLamps = d => { const k = Math.round((d - 20) / LAMP_EVERY); return [k - 1, k, k + 1].map(j => lampAt[(j + lampAt.length) % lampAt.length]); };
        for (let i0 = 0; i0 < N; i0 += 200) {
            const g = new Geo(4), i1 = Math.min(N, i0 + 200);
            for (let i = i0; i <= i1; i += 2) {
                const s = samples[i % N], base = g.count, lamps = nearLamps(s.d);
                for (let j = 0; j <= COLS; j++) {
                    const lat = -s.wr + (s.wl + s.wr) * j / COLS; let a = 0.02;
                    for (const [ld, side] of lamps) { const dd = wrapD(s.d - ld, L), c = side * s.hw * 0.4; a += 0.52 * Math.exp(-(dd * dd) / 170) * (0.45 + 0.55 * Math.exp(-((lat - c) ** 2) / (s.hw * s.hw * 1.3))); }
                    g.pos.push(s.p.x + s.n.x * lat, s.p.y + 0.05, s.p.z + s.n.z * lat); g.col.push(0.25, 0.235, 0.2, Math.min(0.6, a)); g.uv.push(0, 0);
                }
                if (i > i0) g.quadRow(base - COLS - 1, base, COLS + 1, false);
            }
            const m = g.mesh(pools, { renderOrder: 2 }); m.userData.far = 460; m.raycast = () => {}; group.add(m);
        }
    }

    // =================================================================
    //  BUILDINGS: every wall is drawn from one picture (and one more for the light its windows give out): eight
    //  kinds of wall side by side across it, each eight floors high and repeated up the building
    // =================================================================
    const GLASS = 0, TEAL = 1, OFFICE = 2, HOTEL = 3, COLONIAL = 4, SHOPS = 5, FLATS = 6, FINS = 7, KINDS = 8, FLOORS = 8;
    const [wallPic, lightPic] = paintWalls(KINDS, FLOORS);
    const facade = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.05, map: wallPic, emissiveMap: lightPic, emissive: 0xffffff, emissiveIntensity: 1, side: THREE.DoubleSide });
    const chunks = new Map(), chunkAt = (x, z) => { const key = Math.floor(x / 520) + ':' + Math.floor(z / 520); if (!chunks.has(key)) chunks.set(key, new Quads(true)); return chunks.get(key); };
    // one block: a box standing on the ground, 'floors' high. Each wall is cut into strips one picture wide, and is
    // brightest near the street (lit from below by the lamps), darker towards the roof.
    function block(b) {
        const q = chunkAt(b.x, b.z), fh = b.fh || 3.4, c = Math.cos(b.heading), s = Math.sin(b.heading), P = (lx, lz, y) => [b.x + lx * c + lz * s, y, b.z - lx * s + lz * c];
        const h = b.w / 2, e = b.dp / 2, y0 = b.y0 || 0, y1 = y0 + b.floors * fh, corners = [[-h, -e], [h, -e], [h, e], [-h, e]], tint = b.tint || [1, 1, 1], G = 0.012, dim = Math.max(0.3, 1 - b.floors * 0.03);
        for (let f = 0; f < 4; f++) {
            const [ax, az] = corners[f], [bx, bz] = corners[(f + 1) % 4], len = f % 2 ? b.dp : b.w, n = Math.max(1, Math.round(len / (b.tile || 13))), shade = f % 2 ? 0.8 : 1;
            for (let k = 0; k < n; k++) {
                const t0 = k / n, t1 = (k + 1) / n, flip = Math.random() < 0.5, v0 = Math.floor(Math.random() * FLOORS) / FLOORS, v1 = v0 + b.floors / FLOORS;
                const u0 = (b.kind + (flip ? 1 - G : G)) / KINDS, u1 = (b.kind + (flip ? G : 1 - G)) / KINDS, lo = tint.map(v => v * shade), hi = lo.map(v => v * dim);
                q.add(P(ax + (bx - ax) * t0, az + (bz - az) * t0, y0), P(ax + (bx - ax) * t1, az + (bz - az) * t1, y0), P(ax + (bx - ax) * t0, az + (bz - az) * t0, y1), P(ax + (bx - ax) * t1, az + (bz - az) * t1, y1), [u0, v0, u1, v0, u0, v1, u1, v1], [lo, lo, hi, hi]);
            }
        }
        const u = (b.kind + 0.004) / KINDS; q.add(P(-h, -e, y1), P(h, -e, y1), P(-h, e, y1), P(h, e, y1), [u, 0.5, u, 0.5, u, 0.5, u, 0.5], [0.22, 0.23, 0.25]);   // the roof (a plain part of the picture)
        return { P, top: y1 };
    }
    // a line of light round a tower's top, and a red lamp on its roof for aeroplanes
    function crown(b, top, colour) {
        const c = Math.cos(b.heading), s = Math.sin(b.heading), P = (lx, lz, y) => [b.x + lx * c + lz * s, y, b.z - lx * s + lz * c], h = b.w / 2 + 0.15, e = b.dp / 2 + 0.15, gl = glow.at(b.x, b.z);
        const cs = [[-h, -e], [h, -e], [h, e], [-h, e]]; for (let f = 0; f < 4; f++) { const [ax, az] = cs[f], [bx, bz] = cs[(f + 1) % 4]; gl.add(P(ax, az, top - 1.1), P(bx, bz, top - 1.1), P(ax, az, top), P(bx, bz, top), undefined, colour); }
        gl.box(b.x, b.z, b.heading, 0.9, 0.9, top + 2.2, top + 3.1, noUv, [2.6, 0.25, 0.2]); props.at(b.x, b.z).box(b.x, b.z, b.heading, 0.3, 0.3, top, top + 2.2, noUv, [0.2, 0.2, 0.22], false);
    }
    // which ground is already taken (4 m squares), so nothing is built on top of anything else
    const taken = new Set(), tk = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4);
    const footprint = (x, z, heading, w, dp, pad = 0) => { const c = Math.cos(heading), s = Math.sin(heading), pts = []; for (let lx = -w / 2 - pad; lx <= w / 2 + pad + 0.01; lx += Math.min(3.5, (w + pad * 2) / 2)) for (let lz = -dp / 2 - pad; lz <= dp / 2 + pad + 0.01; lz += Math.min(3.5, (dp + pad * 2) / 2)) pts.push([x + lx * c + lz * s, z - lx * s + lz * c]); return pts; };
    const mark = pts => pts.forEach(([x, z]) => taken.add(tk(x, z)));
    const isFree = (pts, minClear) => pts.every(([x, z]) => { if (taken.has(tk(x, z)) || isWater(x, z, 6)) return false; const b = beside(x, z); return !b || b.clear >= minClear; });

    // --- things with a place of their own go down first ---
    buildStands(ctx, STANDS, 0xB3202A, 900);
    for (const [d, side, len, rows, gap] of STANDS) { const s = at(d), deep = rows * 0.9 + 6, p = spot(d, side, wallOf(s, side) + gap + deep / 2); mark(footprint(p.x, p.z, p.heading, len + 6, deep, 2)); }
    // the pits: the pit lane (from the map, as far as it runs beside the pit straight), the pit building and the podium
    {
        const whole = ctx.circuit.geo.extras.pitlane[0], lane = [];
        for (let i = 0; i < whole.length; i += 2) {
            const b = beside(whole[i], whole[i + 1]), on = b && b.side > 0 && b.clear > 1.6 && (b.s.d > 4660 || b.s.d < 240);
            if (on) lane.push(whole[i], whole[i + 1]); else if (lane.length) break;
        }
        const laneMat = SC.photoMat('asphalt_02', 1, 1, 0xb4b8be, 0.9); laneMat.side = THREE.DoubleSide;
        if (lane.length >= 4) { const lm = ribbon(lane, 8, laneMat, () => 0, 0.012); lm.userData.always = true; group.add(lm); }
        for (let i = 0; i < whole.length; i += 2) mark(footprint(whole[i], whole[i + 1], 0, 12, 12));
        const blocks = [];
        const rowOpts = pitRowOptions(L, [-126, -76, -26, 24, 74].map(k => (k + L) % L), PITS.sections, 1, 0xB3202A);   // (the canopy's colour, stairs at the free ends, the race-control tower)
        for (const [n, k] of [-126, -76, -26, 24, 74].entries()) { const d = k < 0 ? L + k : k, b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, PITS.front); b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); const p = spot(d, 1, PITS.front + 7); mark(footprint(p.x, p.z, p.heading, 54, 20, 3)); }
        blocks.push(...SC.pitWallStands(ctx, 1));   // (the pit wall's little stands share the building's materials, so they are baked in with it)
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));   // (the five blocks are then drawn as one building)
        const pod = podiumStand('SINGAPORE', ['#EF3340', '#f4f4f0']);
        SC.placeBeside(ctx, pod, -9, PITS.front); group.add(SC.mergeStatic([pod]));
        // the paddock behind: pale asphalt, and the teams' trucks
        const g = new Geo(), ia = T.indexAt(PITS.back), n = Math.round(300 / T.ds);
        for (let i = ia, prev = -1; i <= ia + n; i += 4) {
            const s = samples[i % N], base = g.count;
            for (const off of [PITS.front + 52, s.wl + 0.2]) { const x = s.p.x + s.n.x * off, z = s.p.z + s.n.z * off; g.pos.push(x, -0.03, z); g.uv.push(off / 6, i * T.ds / 6); }
            if (prev >= 0) g.quadRow(prev, base, 2, false); prev = base;
        }
        const am = g.mesh(SC.photoMat('asphalt_02', 1, 1, 0x8f9298, 0.9)); am.receiveShadow = true; am.userData.always = true; group.add(am);
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = PITS.back + 10; d < PITS.back + 280; d += R(12, 17)) { const big = Math.random() < 0.6, p = spot(d, 1, PITS.front + 14.3 + (big ? 20 : 14) + R(-1, 1)); props.at(p.x, p.z).box(p.x, p.z, p.heading + (big ? Math.PI / 2 : 0), big ? 16 : 7, big ? 3 : 9, 0, big ? 4.1 : 3.2, noUv, pick(cols)); }
        for (let d = PITS.back; d < PITS.back + 300; d += 8) { const p = spot(d, 1, PITS.front + 30); mark(footprint(p.x, p.z, p.heading, 10, 50, 0)); }
    }

    // =================================================================
    //  THE BIG WHEEL: it stands beside the pits and turns slowly, its rim and its cabins shining
    // =================================================================
    let wheel = null;
    {
        const w = spot(WHEEL.d, 1, WHEEL.out), mount = new THREE.Group(), parts = new THREE.Group(), lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.5, 2.6) }), steel = new THREE.MeshStandardMaterial({ color: 0xd9dde4, roughness: 0.5, metalness: 0.3 });
        mount.position.set(w.x, WHEEL.hub, w.z); mount.rotation.y = w.heading + Math.PI / 2 + 0.5;
        wheel = new THREE.Group(); mount.add(wheel); wheel.add(parts);
        for (const z of [-1.6, 1.6]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL.r, 0.34, 5, 64), lit); rim.position.z = z; parts.add(rim); }
        const SP = 28, spokes = new THREE.InstancedMesh(new THREE.BoxGeometry(WHEEL.r, 0.14, 0.14).translate(WHEEL.r / 2, 0, 0), steel, SP * 2), cabins = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.9, 1.9, 5.2, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.7, 1.2) }), SP);
        const m = new THREE.Matrix4(), e = new THREE.Euler(), qn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
        for (let k = 0; k < SP; k++) {
            const a = k / SP * Math.PI * 2; e.set(0, 0, a); qn.setFromEuler(e);
            for (const [n, z] of [[0, -1.6], [1, 1.6]]) { m.compose(v.set(0, 0, z), qn, one); spokes.setMatrixAt(k * 2 + n, m); }
            m.makeTranslation(Math.cos(a) * (WHEEL.r + 2.3), Math.sin(a) * (WHEEL.r + 2.3), 0); cabins.setMatrixAt(k, m);
        }
        parts.add(spokes, cabins);
        parts.add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 5, 14).rotateX(Math.PI / 2), steel));
        const merged = SC.mergeStatic([parts]); merged.children.forEach(o => { o.castShadow = false; }); wheel.add(merged);
        mount.userData.far = 1700; mount.userData.noProbe = true; group.add(mount);
        // its legs (two leaning frames), and the round building at its foot
        const c = Math.cos(mount.rotation.y), s = Math.sin(mount.rotation.y), P = (lx, ly, lz) => [w.x + lx * c + lz * s, ly, w.z - lx * s + lz * c], pr = props.at(w.x, w.z);
        for (const z of [-4.5, 4.5]) for (const foot of [-26, 26]) { const a = P(foot - 0.9, 0, z * 2.2), b = P(foot + 0.9, 0, z * 2.2), t0 = P(-0.9, WHEEL.hub, z * 0.6), t1 = P(0.9, WHEEL.hub, z * 0.6); pr.add(a, b, t0, t1, undefined, [0.82, 0.84, 0.88]); }
        for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.2832, a1 = (k + 1) / 16 * 6.2832, r = 30, A = P(Math.cos(a0) * r, 0, Math.sin(a0) * r * 0.7), B = P(Math.cos(a1) * r, 0, Math.sin(a1) * r * 0.7); const At = [A[0], 9, A[2]], Bt = [B[0], 9, B[2]], C = P(0, 9, 0);
            pr.add(A, B, At, Bt, undefined, [0.3, 0.32, 0.36]); pr.add(At, Bt, C, C, undefined, [0.22, 0.24, 0.27]); if (k % 2) glow.at(w.x, w.z).add([A[0], 3.2, A[2]], [B[0], 3.2, B[2]], [A[0], 5, A[2]], [B[0], 5, B[2]], undefined, [1.3, 1.05, 0.6]); }
        mark(footprint(w.x, w.z, mount.rotation.y, 76, 56, 4));
    }

    // =================================================================
    //  ACROSS THE BAY: three tall towers with one long deck across their tops, like a ship in the sky
    // =================================================================
    {
        const { x, z, gap, w, dp, floors } = TOWERS, fh = 3.6, top = floors * fh, pr = props.at(x, z), gl = glow.at(x, z);
        for (const k of [-1, 0, 1]) { block({ x: x + k * gap, z, heading: 0, w, dp, floors, kind: HOTEL, fh, tile: 12.4, tint: [1, 1, 1] }); mark(footprint(x + k * gap, z, 0, w + 20, dp + 30)); }
        // the deck: long and thin, curved in a little at each end, overhanging the last tower; lights along its edge and trees on top
        const half = gap + w / 2 + 14, over = 46, n = 18, edge = t => { const u = t * 2 - 1; return (dp / 2 + 7) * (1 - 0.45 * u * u * u * u); }, X = t => x - half + t * (half * 2 + over);
        for (let k = 0; k < n; k++) {
            const t0 = k / n, t1 = (k + 1) / n, xa = X(t0), xb = X(t1), ea = edge(t0), eb = edge(t1), y0 = top + 1.5, y1 = top + 8.5;
            pr.add([xa, y1, z - ea], [xb, y1, z - eb], [xa, y1, z + ea], [xb, y1, z + eb], undefined, [0.2, 0.3, 0.2]);                                   // the garden on top
            pr.add([xa, y0, z + ea * 0.8], [xb, y0, z + eb * 0.8], [xa, y0, z - ea * 0.8], [xb, y0, z - eb * 0.8], undefined, [0.3, 0.3, 0.32]);          // its underside
            for (const sg of [1, -1]) { pr.add([xa, y0, z + sg * ea * 0.8], [xb, y0, z + sg * eb * 0.8], [xa, y1, z + sg * ea], [xb, y1, z + sg * eb], undefined, [0.5, 0.5, 0.53]);
                gl.add([xa, y1 - 0.2, z + sg * (ea + 0.1)], [xb, y1 - 0.2, z + sg * (eb + 0.1)], [xa, y1 + 1.0, z + sg * (ea + 0.1)], [xb, y1 + 1.0, z + sg * (eb + 0.1)], undefined, [1.9, 1.5, 0.9]); }
            if (k % 2 === 0) for (const sg of [0.5, -0.5]) pr.box((xa + xb) / 2, z + sg * ea, 0, 5, 5, y1, y1 + 4.5, noUv, [0.12, 0.26, 0.13]);            // clumps of trees up there
        }
        // a low, wide building at their feet, glowing warm along the water
        block({ x, z: z - 46, heading: 0, w: gap * 2 + w + 40, dp: 34, floors: 4, kind: SHOPS, fh: 4.5, tile: 13, tint: [1, 1, 1] });
    }
    // --- the two spiky domes, in the corner by the second bridge: low round shells covered in little points of light ---
    {
        for (const [cx, cz, r] of DOMES) {
            const pr = props.at(cx, cz), gl = glow.at(cx, cz), RINGS = 5, SIDES = 14, sx = 1.25;
            if (isWater(cx, cz, r)) continue;
            const pt = (ri, k) => { const el = ri / RINGS * Math.PI / 2, a = k / SIDES * 6.2832; return [cx + Math.cos(a) * Math.cos(el) * r * sx, Math.sin(el) * r * 0.55, cz + Math.sin(a) * Math.cos(el) * r]; };
            for (let ri = 0; ri < RINGS; ri++) for (let k = 0; k < SIDES; k++) {
                const a = pt(ri, k), b = pt(ri, k + 1), c = pt(ri + 1, k), d = pt(ri + 1, k + 1), sh = 0.55 + 0.45 * ri / RINGS;
                pr.add(a, b, c, d, undefined, [0.36 * sh, 0.38 * sh, 0.4 * sh]);
                const m = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + 0.5, (a[2] + d[2]) / 2]; gl.box(m[0], m[2], 0, 1.1, 1.1, m[1], m[1] + 0.9, noUv, [1.9, 1.5, 0.9]);   // a point of light on every panel
            }
            mark(footprint(cx, cz, 0, r * 2.6, r * 2.1));
        }
    }

    // --- along the streets: old white buildings with arcades, shops, hotels and towers, wherever there is room ---
    const CROWNS = [[1.3, 1.7, 2.2], [1.9, 1.8, 1.5], [0.9, 2.0, 1.7], [2.0, 1.4, 0.8]];
    const TINTS = [[1, 1, 1], [0.94, 0.97, 1], [1, 0.96, 0.9], [0.9, 0.92, 0.95]];
    for (const side of [1, -1]) for (let d = R(0, 12); d < L - 30;) {
        const w = R(26, 52), dp = R(18, 30), mid = d + w / 2, s = at(mid), i = T.indexAt(mid), gap = (side > 0 ? gapL : gapR)[i];
        if (Math.abs(s.ks) > 0.012 || Math.abs(at(d).ks) > 0.012 || Math.abs(at(d + w).ks) > 0.012) { d += 14; continue; }      // (not round the corners: the walls of a long block would cut across the road)
        const bay = side < 0 && inZone(mid, 3480, 4700) || bridgeNear(i);                                                         // (nothing between you and the bay)
        const tall = Math.random() < 0.3;
        const out = Math.max(wallOf(s, side), wallOf(at(d), side), wallOf(at(d + w), side)) + PAVE + R(5, 10) + (tall ? 12 : 0) + dp / 2, p = spot(mid, side, out), pts = footprint(p.x, p.z, p.heading, w, dp);
        if (bay || gap < out * 2 + dp + 8 || onStand(STANDS, L, mid % L, side, out - dp / 2 - wallOf(s, side)) || !isFree(pts, PAVE + 0.6)) { d += 9; continue; }
        mark(footprint(p.x, p.z, p.heading, w, dp, 2));
        const civic = inZone(mid, 1700, 2620), floors = tall ? Math.round(R(16, 34)) : Math.round(R(2, 8));
        const kind = floors <= 4 ? (civic ? COLONIAL : pick([SHOPS, SHOPS, COLONIAL])) : tall ? pick([GLASS, TEAL, OFFICE, FINS, HOTEL]) : pick([HOTEL, FLATS, OFFICE, COLONIAL]);
        const b = { ...p, w, dp, floors, kind, tint: pick(TINTS) }, { top } = block(b);
        if (tall) crown(b, top, pick(CROWNS));
        d += w + R(4, 14);
    }
    // --- the city behind: blocks all over the land, tallest in the business district across the river ---
    {
        const step = 66 / Math.sqrt(dens / 0.75), b = T.box;
        for (let x = b.minX - 420; x < b.maxX + 140; x += step) for (let z = b.minZ - 280; z < b.maxZ + 560; z += step) {
            const px = x + R(0, step - 20), pz = z + R(0, step - 20), nr = beside(px, pz);
            if (nr && nr.clear < 30 || isWater(px, pz, 14)) continue;
            const cbd = px < -380 && pz > 330, far = nr ? nr.dist : 999; if (!cbd && far > 330 && Math.random() < 0.5) continue;      // (thinner far from the track; never in the bay)
            const tall = Math.random() < (cbd ? 0.75 : 0.2), w = R(24, 46), dp = R(20, 34), heading = Math.round(R(0, 1)) * Math.PI / 2 + R(-0.06, 0.06) + 0.5, pts = footprint(px, pz, heading, w, dp);
            if (!isFree(pts, 12)) continue;
            mark(footprint(px, pz, heading, w, dp, 3));
            const floors = tall ? Math.round(cbd ? R(28, 62) : R(16, 38)) : Math.round(R(3, 11)), blockAt = { x: px, z: pz, heading, w, dp, floors, kind: floors <= 4 ? pick([SHOPS, COLONIAL, FLATS]) : pick([GLASS, TEAL, OFFICE, HOTEL, FLATS, FINS]), tint: pick(TINTS) };
            const { top } = block(blockAt); if (tall && Math.random() < 0.75) crown(blockAt, top, pick(CROWNS));
        }
    }
    for (const q of chunks.values()) { if (q.empty) continue; const m = q.mesh(facade); m.userData.far = 1250; m.userData.noProbe = true; group.add(m); }

    // =================================================================
    //  TREES: big shady rain trees along the streets, and palms along the edge of the bay
    // =================================================================
    {
        const trunk = [0.3, 0.25, 0.2], leaf = [[0.17, 0.36, 0.15], [0.14, 0.31, 0.13], [0.2, 0.39, 0.14]], fronds = [[0.2, 0.36, 0.16], [0.16, 0.3, 0.14], [0.24, 0.38, 0.15]];
        const free = (x, z) => !taken.has(tk(x, z)) && !isWater(x, z, 3);
        // a rain tree: a short trunk and a wide, flat-topped crown, lit from underneath by a lamp at its foot
        const rainTree = (x, z, h) => {
            const pr = props.at(x, z), r = h * R(0.62, 0.8), col = pick(leaf), SIDES = 7, turn = R(0, 6.28);
            for (const [wx, wz] of [[0.3, 0], [0, 0.3]]) pr.add([x - wx, LAND, z - wz], [x + wx, LAND, z + wz], [x - wx * 0.7, h * 0.55, z - wz * 0.7], [x + wx * 0.7, h * 0.55, z + wz * 0.7], undefined, trunk);
            const ring = (rad, y, k) => { const a = k / SIDES * 6.2832 + turn; return [x + Math.cos(a) * rad, y, z + Math.sin(a) * rad]; };
            for (let k = 0; k < SIDES; k++) {
                pr.add(ring(r * 0.35, h * 0.5, k), ring(r * 0.35, h * 0.5, k + 1), ring(r, h * 0.68, k), ring(r, h * 0.68, k + 1), undefined, col.map(v => v * 1.25));          // the underside, catching the light
                pr.add(ring(r, h * 0.68, k), ring(r, h * 0.68, k + 1), ring(r * 0.72, h * 0.95, k), ring(r * 0.72, h * 0.95, k + 1), undefined, col.map(v => v * (0.55 + 0.25 * (k % 2))));
                pr.add(ring(r * 0.72, h * 0.95, k), ring(r * 0.72, h * 0.95, k + 1), [x, h, z], [x, h, z], undefined, col.map(v => v * 0.45));
            }
            glow.at(x, z).box(x + 0.8, z + 0.6, 0, 0.3, 0.3, LAND, 0.22, noUv, [1.5, 1.4, 0.9]);
        };
        const palm = (x, z, h) => {
            const pr = props.at(x, z), lean = R(0, 6.283), tx = x + Math.cos(lean) * h * 0.06, tz = z + Math.sin(lean) * h * 0.06;
            for (const [wx, wz] of [[0.22, 0], [0, 0.22]]) pr.add([x - wx, LAND, z - wz], [x + wx, LAND, z + wz], [tx - wx * 0.7, h, tz - wz * 0.7], [tx + wx * 0.7, h, tz + wz * 0.7], undefined, [0.36, 0.28, 0.2]);
            const n = 8, col = pick(fronds);
            for (let k = 0; k < n; k++) { const a = k / n * 6.283 + R(-0.25, 0.25), len = R(3.0, 4.2), dx = Math.cos(a), dz = Math.sin(a), wx = -dz * 0.62, wz = dx * 0.62, up = R(0.5, 1.1), m1 = [tx + dx * len * 0.55, h + up, tz + dz * len * 0.55];
                pr.add([tx - wx * 0.5, h, tz - wz * 0.5], [tx + wx * 0.5, h, tz + wz * 0.5], [m1[0] - wx, m1[1], m1[2] - wz], [m1[0] + wx, m1[1], m1[2] + wz], undefined, col);
                pr.add([m1[0] - wx, m1[1], m1[2] - wz], [m1[0] + wx, m1[1], m1[2] + wz], [tx + dx * len, h - 0.9, tz + dz * len], [tx + dx * len, h - 0.9, tz + dz * len], undefined, col.map(v => v * 0.8)); }
            glow.at(x, z).box(x + 0.7, z + 0.5, 0, 0.3, 0.3, LAND, 0.22, noUv, [1.7, 1.3, 0.7]);
        };
        const every = 23 * Math.sqrt(0.75 / dens);
        for (const side of [1, -1]) for (let d = 8; d < L; d += every) {
            const i = T.indexAt(d), s = samples[i]; if (bridgeNear(i) || Math.abs(s.ks) > 0.02 || STANDS.some(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 16) || (side > 0 ? gapL : gapR)[i] < 40) continue;
            const bay = side < 0 && inZone(d, 3500, 4720), p = T.pathAt(d + R(-3, 3), side * (wallOf(s, side) + PAVE + (bay ? 2.4 : R(2.5, 6))), 0);
            if (!free(p.x, p.z)) continue;
            if (bay) palm(p.x, p.z, R(8, 11)); else rainTree(p.x, p.z, R(9, 13));
        }
        // a park of them beside St Andrew's Road, and round the big wheel
        for (let k = 0; k < 46 * dens / 0.75; k++) { const d = R(2150, 2480), s = at(d), p = T.pathAt(d, s.wl + R(26, 120), 0), b = beside(p.x, p.z); if (b && b.clear > 14 && free(p.x, p.z)) { rainTree(p.x, p.z, R(10, 15)); mark(footprint(p.x, p.z, 0, 8, 8)); } }
        for (let k = 0; k < 30; k++) { const d = R(4350, 4620), s = at(d), p = T.pathAt(d, s.wl + R(14, 60), 0), b = beside(p.x, p.z); if (b && b.clear > 9 && free(p.x, p.z)) palm(p.x, p.z, R(7, 10)); }
    }

    // =================================================================
    //  THE WATER'S EDGE: little lamps along the quays near the track, and boats in the bay
    // =================================================================
    {
        const warm = [1.8, 1.35, 0.7];
        const lamp = (x, z) => { props.at(x, z).box(x, z, 0, 0.16, 0.16, LAND, 0.75, noUv, [0.2, 0.2, 0.22], false); glow.at(x, z).box(x, z, 0, 0.34, 0.34, 0.75, 1.0, noUv, warm); };
        for (let i = 0; i < SHORE.length; i++) {
            const [x, z] = SHORE[i], [x2, z2] = SHORE[(i + 1) % SHORE.length], len = Math.hypot(x2 - x, z2 - z) || 1, n = Math.round(len / 11);
            for (let k = 0; k < n; k++) { const px = x + (x2 - x) * k / n, pz = z + (z2 - z) * k / n; if (px < -900 || px > 900) continue; let ox = (z2 - z) / len * 0.7, oz = -(x2 - x) / len * 0.7; if (inWater(px + ox, pz + oz)) { ox = -ox; oz = -oz; } const b = beside(px + ox, pz + oz); if (!b || b.clear > 1) lamp(px + ox, pz + oz); }
        }
        // one boat, built in its own measurements [along (bow +), up, across] (see jeddah-scenery.js)
        const white = [0.62, 0.62, 0.6], shade = [0.4, 0.4, 0.4], navy = [0.07, 0.1, 0.18], teak = [0.4, 0.28, 0.16], windows = [1.9, 1.5, 0.85];
        const boat = (x, z, heading, len) => {
            const boats = props.at(x, z), c = Math.cos(heading), s = Math.sin(heading), P = ([a, y, b]) => [x + a * c + b * s, WATER + y, z - a * s + b * c], q = (a, b, e, f, col) => boats.add(P(a), P(b), P(e), P(f), undefined, col);
            const bm = len * 0.15, dk = len * 0.085 + 0.45, hull = Math.random() < 0.25 ? navy : white;
            const st = [[-len / 2, bm * 0.86, dk], [-len * 0.1, bm, dk], [len * 0.24, bm * 0.8, dk + len * 0.012], [len / 2, 0.05, dk + len * 0.035]];
            for (let i = 0; i < st.length - 1; i++) { const [a0, w0, h0] = st[i], [a1, w1, h1] = st[i + 1];
                for (const sg of [1, -1]) q([a0, 0, sg * w0 * 0.78], [a1, 0, sg * w1 * 0.78], [a0, h0, sg * w0], [a1, h1, sg * w1], sg > 0 ? hull : hull.map(v => v * 0.8));
                q([a0, h0, -w0], [a0, h0, w0], [a1, h1, -w1], [a1, h1, w1], i === 0 ? teak : shade); }
            q([st[0][0], 0, -st[0][1] * 0.78], [st[0][0], 0, st[0][1] * 0.78], [st[0][0], dk, -st[0][1]], [st[0][0], dk, st[0][1]], hull.map(v => v * 0.7));
            const a0 = -len * 0.2, a1 = len * 0.2, w = bm * 0.66, y0 = dk, y1 = dk + len * 0.075 + 0.5;
            boats.box(x + (a0 + a1) / 2 * c, z - (a0 + a1) / 2 * s, heading, a1 - a0, w * 2, WATER + y0, WATER + y1, noUv, white);
            const gl = glow.at(x, z);
            for (const sg of [1, -1]) gl.add(P([a0 + 0.3, y0 + (y1 - y0) * 0.42, sg * (w + 0.03)]), P([a1 - 0.3, y0 + (y1 - y0) * 0.42, sg * (w + 0.03)]), P([a0 + 0.3, y1 - 0.14, sg * (w + 0.03)]), P([a1 - 0.3, y1 - 0.14, sg * (w + 0.03)]), undefined, windows);
            gl.add(P([-len / 2 - 0.03, dk * 0.25, -bm * 0.5]), P([-len / 2 - 0.03, dk * 0.25, bm * 0.5]), P([-len / 2 - 0.03, dk * 0.45, -bm * 0.5]), P([-len / 2 - 0.03, dk * 0.45, bm * 0.5]), undefined, [0.5, 1.4, 1.9]);
        };
        let n = 0; for (let tries = 0; tries < 300 && n < 9; tries++) { const x = R(-320, 760), z = R(210, 600); if ([0, 26, -26].every(o => inWater(x + o, z) && inWater(x, z + o)) && !taken.has(tk(x, z))) { boat(x, z, R(0, 6.28), R(14, 30)); mark(footprint(x, z, 0, 60, 60)); n++; } }
    }
    {   // (every piece of the same kind shares one material)
        const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
        for (const q of props.all.values()) { if (q.empty) continue; const m = q.mesh(propMat); m.castShadow = false; m.receiveShadow = true; m.userData.far = 1250; m.userData.noProbe = true; group.add(m); }
        for (const q of glow.all.values()) { if (q.empty) continue; const m = q.mesh(glowMat); m.userData.far = 1250; m.userData.noProbe = true; group.add(m); }
    }

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, gap: 0.7, skip: (d, side) => side > 0 && inZone(d, PITS.from - 30, PITS.to + 30) || bridgeNear(T.indexAt(d)) || (side > 0 ? gapL : gapR)[T.indexAt(d)] < 30 || onStand(STANDS, L, d, side, 0) });

    return {
        update(dt) { if (wheel) wheel.rotation.z += dt * 0.05; },
        setLook(look, direct) { seaFog.value.copy(seaFogColour(look, direct)); }   // (the water's haze changes with the weather)
    };
}
// The picture every building's walls are cut from, and its twin: the light the windows and doorways give out.
// Across: eight kinds of wall. Down: eight floors, which repeat up a tall building. Glass, steel and white plaster.
function paintWalls(KINDS, FLOORS) {
    const W = 1024, H = 512, bw = W / KINDS, fh = H / FLOORS, rnd = Math.random;
    const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const wall = make(), light = make(), a = wall.getContext('2d'), e = light.getContext('2d');
    e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
    const base = ['#17262e', '#14302c', '#22282e', '#8f8a80', '#c9c6ba', '#9c8f7c', '#6f747a', '#20242a'];
    const WARM = ['#ffd98a', '#ffe7b0', '#fff0d0', '#ffdca0'], COOL = ['#e8f2ff', '#d6ecff', '#f4f8ff', '#cfe6ff'];
    for (let k = 0; k < KINDS; k++) {
        const x0 = k * bw; a.fillStyle = base[k]; a.fillRect(x0, 0, bw, H);
        for (let i = 0; i < 220; i++) { a.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)'; a.fillRect(x0 + rnd() * bw, rnd() * H, 2 + rnd() * 5, 2 + rnd() * 3); }
        for (let f = 0; f < FLOORS; f++) {
            const y0 = f * fh;
            if (k === 0 || k === 1) {                              // glass towers, blue and green: dark glass, a thin line of light at every floor, some rooms lit
                a.fillStyle = k ? '#12342e' : '#15303c'; a.fillRect(x0 + 3, y0 + 5, bw - 6, fh - 8); a.fillStyle = k ? '#0b1f1c' : '#0c1c24'; for (let i = 1; i < 6; i++) a.fillRect(x0 + i * bw / 6 - 1, y0, 2, fh);
                e.fillStyle = k ? '#7dffd8' : '#8fd0ff'; e.globalAlpha = 0.55; e.fillRect(x0 + 2, y0 + 2, bw - 4, 2); e.globalAlpha = 1;
                for (let i = 0; i < 6; i++) if (rnd() < 0.3) { e.fillStyle = pickFrom(rnd() < 0.6 ? COOL : WARM); e.globalAlpha = 0.35 + rnd() * 0.5; e.fillRect(x0 + i * bw / 6 + 3, y0 + 8, bw / 6 - 6, fh - 14); e.globalAlpha = 1; }
            }
            if (k === 2) for (let i = 0; i < 6; i++) {             // offices: a grid of glass, many floors still at work
                a.fillStyle = '#141d24'; a.fillRect(x0 + 4 + i * 20.4, y0 + 6, 17, fh - 12);
                if (rnd() < 0.42) { e.fillStyle = pickFrom(COOL); e.globalAlpha = 0.35 + rnd() * 0.5; e.fillRect(x0 + 4 + i * 20.4, y0 + 6, 17, fh - 12); e.globalAlpha = 1; }
            }
            if (k === 3) {                                         // a hotel: a balcony along every floor, wide windows behind, most rooms lit
                for (let i = 0; i < 3; i++) { const x = x0 + 8 + i * 39; a.fillStyle = '#2a2a28'; a.fillRect(x, y0 + 10, 32, 36); if (rnd() < 0.62) { e.fillStyle = pickFrom(WARM); e.globalAlpha = 0.4 + rnd() * 0.5; e.fillRect(x + 1, y0 + 11, 30, 34); e.globalAlpha = 1; e.fillStyle = '#000'; e.fillRect(x + 15, y0 + 11, 2, 34); } }
                a.fillStyle = '#b9b5aa'; a.fillRect(x0, y0 + 46, bw, 9); a.fillStyle = 'rgba(0,0,0,0.25)'; a.fillRect(x0, y0 + 55, bw, 3);
            }
            if (k === 4) {                                         // an old white building: tall arched windows with shutters, a cornice at every floor, lit softly from below
                for (let i = 0; i < 4; i++) { const x = x0 + 9 + i * 30; a.fillStyle = '#3a3a34'; a.beginPath(); a.moveTo(x, y0 + 54); a.lineTo(x, y0 + 22); a.arc(x + 8, y0 + 22, 8, Math.PI, 0); a.lineTo(x + 16, y0 + 54); a.fill();
                    a.fillStyle = '#5d7a68'; a.fillRect(x - 4, y0 + 22, 4, 32); a.fillRect(x + 16, y0 + 22, 4, 32);
                    if (rnd() < 0.45) { e.fillStyle = pickFrom(WARM); e.globalAlpha = 0.45 + rnd() * 0.4; e.beginPath(); e.moveTo(x + 1, y0 + 53); e.lineTo(x + 1, y0 + 22); e.arc(x + 8, y0 + 22, 7, Math.PI, 0); e.lineTo(x + 15, y0 + 53); e.fill(); e.globalAlpha = 1; } }
                a.fillStyle = '#e4e1d6'; a.fillRect(x0, y0 + 58, bw, 4); a.fillStyle = 'rgba(0,0,0,0.2)'; a.fillRect(x0, y0 + 62, bw, 2);
                e.fillStyle = '#ffe2b0'; e.globalAlpha = 0.1; e.fillRect(x0, y0, bw, fh); e.globalAlpha = 1;                 // (the whole front is washed with lamplight)
            }
            if (k === 5) {                                         // a row of shops: doorways full of warm light, an awning over each
                for (let i = 0; i < 3; i++) { const x = x0 + 7 + i * 40; a.fillStyle = '#33291f'; a.fillRect(x, y0 + 14, 34, 50);
                    e.fillStyle = pickFrom(['#ffd590', '#ffe2a8', '#ffc870', '#bfe8ff']); e.globalAlpha = 0.4 + rnd() * 0.45; e.fillRect(x + 2, y0 + 16, 30, 48); e.globalAlpha = 1; }
                a.fillStyle = pickFrom(['#9a2f2a', '#2f6d5a', '#2c4f86', '#c98a1c']); a.fillRect(x0, y0 + 4, bw, 8);
            }
            if (k === 6) {                                         // blocks of flats: rows of small windows, about half of them lit
                for (let i = 0; i < 5; i++) { const x = x0 + 8 + i * 24; a.fillStyle = '#23272c'; a.fillRect(x, y0 + 16, 15, 26); if (rnd() < 0.5) { e.fillStyle = pickFrom(rnd() < 0.7 ? WARM : COOL); e.globalAlpha = 0.5 + rnd() * 0.4; e.fillRect(x + 1, y0 + 17, 13, 24); e.globalAlpha = 1; } }
                a.fillStyle = 'rgba(0,0,0,0.14)'; a.fillRect(x0, y0 + 56, bw, 2);
            }
            if (k === 7) {                                         // a tower with fins of coloured light running up it, and a few lit rooms
                e.fillStyle = '#6fd8ff'; e.fillRect(x0 + 3, y0, 3, fh); e.fillRect(x0 + bw - 6, y0, 3, fh); e.fillStyle = '#d8f4ff'; e.fillRect(x0 + bw / 2 - 1, y0, 2, fh);
                for (let i = 0; i < 4; i++) { const x = x0 + 14 + i * 27; if (i === 2) continue; a.fillStyle = '#16191e'; a.fillRect(x, y0 + 12, 18, 40); if (rnd() < 0.35) { e.fillStyle = 'rgba(226,240,255,0.8)'; e.fillRect(x + 1, y0 + 13, 16, 38); } }
            }
        }
        // (a plain gap down each edge of every kind of wall, so neighbours never bleed into each other, and the roofs have somewhere plain to be cut from)
        a.fillStyle = base[k]; a.fillRect(x0, 0, 1.5, H); a.fillRect(x0 + bw - 1.5, 0, 1.5, H); e.fillStyle = '#000'; e.fillRect(x0, 0, 1.5, H); e.fillRect(x0 + bw - 1.5, 0, 1.5, H);
    }
    return [wall, light].map(c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
}
const pickFrom = list => list[Math.floor(Math.random() * list.length)];
