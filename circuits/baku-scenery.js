// Formula for Victory: what stands around Baku's circuit. All made in code (plus the shared tree pictures, grandstand
// and pit building parts): a city on the shore of a huge inland sea, late on a golden afternoon. Along the seafront, a
// long park of lawns and trees with a wide paved promenade at the water's edge. Behind it, wide streets of grand old
// stone buildings with arched windows and carved cornices. On a low hill at the western end, an old walled town: tall
// sandy stone walls with square towers and battlements, which the narrowest part of the lap climbs beside; small
// flat-roofed stone houses packed together inside; and a big round stone tower at its corner by the sea. On a higher
// hill beyond, three tall towers of blue glass, each curved to a point like a flame. A grand palace of arches behind
// the pits. Nothing is named, and nothing is written on any of it.
// The ground is one grid of points (see monaco-scenery.js, which works the same way): it slopes between the roads'
// own heights, climbs inside the old town and up to the glass towers, and beside a road it is always a little below
// it. The sea's edge is two dead straight lines, covered by the promenade, so the shore has no steps in it.
// Everything is baked into a few big pieces (one picture for every building's walls, one for all the old stone), so
// a tablet has very little to draw. It is all laid out from one fixed run of chance numbers: the same city, and the
// same amount to draw, every time.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { seaFogColour } from '../backdrop.js';
import { Quads, smooth, gridHeight, wrapD, inZone, buildStands, onStand, boards, podiumStand, shareMaterials, pitRowOptions } from './common.js';

const BLUE = 0x0098C3, RED = 0xD8293A, GREEN = 0x2E9E5B;
// grandstands: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour]
const STANDS = [
    [5733, -1, 70, 12, 4, BLUE], [5808, -1, 70, 12, 4, RED], [5883, -1, 70, 12, 4, GREEN], [5958, -1, 70, 12, 4, BLUE], [65, -1, 70, 12, 4, RED],   // the main grandstand, opposite the pits, with its back to the sea
    [452, -1, 50, 8, 4, GREEN],                                                   // the way into Turn 2
    [840, 1, 60, 8, 3.5, BLUE], [1120, -1, 60, 8, 3.5, RED], [1312, 1, 50, 8, 3.5, GREEN],   // The Boulevard
    [1790, -1, 50, 8, 3.5, BLUE],                                                 // between Turns 4 and 5
    [2300, -1, 60, 8, 3.5, RED],                                                  // the way into Turn 7
    [3300, -1, 50, 8, 3.5, GREEN],                                                // the top of the hill
    [4122, -1, 60, 10, 4, RED], [4720, -1, 60, 8, 4, GREEN], [5250, -1, 70, 10, 4, BLUE], [5500, -1, 70, 10, 4, RED]   // the seafront
];
const BRAKING = [210, 1418, 2416, 3634, 3986];                                    // the big stops: Turns 1, 3, 7, 15 and 16
const PITS = { from: -200, to: 140, front: 26, deep: 58, sections: 5 };           // the pit building: five blocks of five garages, on the left of the Seafront Straight
const PALACE = { at: -40, out: 112, w: 176, dp: 34 };                             // the grand palace of arches behind the paddock
const CASTLE = { from: 2452, to: 3150, tight: [2540, 2870] };                     // the old town's wall, on the left; and where it stands right behind the barrier
const OLD = { from: 2480, to: 4480 };                                             // the old town lies inside this part of the lap, on the left
const KEEP = { at: 4395, out: 24, r: 8.4, h: 29 };                                // the big round stone tower, at the old town's corner by the sea
const HILL = { x: -1400, z: 505, r: 330, h: 56 };                                 // the hill above the city, where the three glass towers stand
const FLAMES = [[0.4, 168, 27], [2.5, 150, 25], [4.6, 136, 24]];                  // each tower: which way from the top of the hill (radians), how tall, how wide
const PAVE = 3, SHORE = 52, PROM = 24, PROM_Y = 1.7;      // how wide the pavement behind the barrier is; how far the water is from the road at its nearest; how wide the promenade is
const CELL = 12, MARGIN = 420, WEST = 640;
// Colours are written as they should look on screen; 'lin' turns them into the numbers a mesh's corners want
const lin = c => c.map(v => Math.pow(v, 2.2));
const STONE = [[1, 0.9, 0.7], [0.98, 0.86, 0.64], [1, 0.94, 0.8], [0.95, 0.82, 0.62], [0.92, 0.84, 0.7], [1, 0.88, 0.66], [0.97, 0.9, 0.76]];
const OLDS = [[0.96, 0.82, 0.58], [0.9, 0.76, 0.52], [1, 0.86, 0.62], [0.86, 0.73, 0.52], [0.94, 0.8, 0.58]];
const GLASSY = [[0.78, 0.86, 0.92], [0.7, 0.8, 0.88], [0.86, 0.9, 0.92], [0.92, 0.9, 0.84]];
const ZINC = [0.5, 0.52, 0.56], FLAT = [0.62, 0.6, 0.56], EARTH = [0.74, 0.66, 0.52];

export function bakuScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, lap = d => ((d % L) + L) % L;
    let seed = 20488; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R = (a, b) => a + rnd() * (b - a), pick = list => list[Math.floor(rnd() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const seaFog = { value: new THREE.Color(0xa9b7c2) };
    PITS.groups = [L - 120, L - 70, L - 20, 30, 80];
    const inPits = (d, pad = 0) => inZone(lap(d), lap(PITS.from - pad), PITS.to + pad);
    const seafront = d => { d = lap(d); return d > 4040 || d < 170; };            // the flat-out run beside the park
    const standAt = (d, side) => STANDS.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);

    // =================================================================
    //  THE LIE OF THE LAND
    // =================================================================
    // The shore: two dead straight lines beside the seafront, each SHORE metres clear of the road's wall at its
    // nearest. Inland of them is land; the water is on the far side of both.
    const lineBy = (da, db, from, to) => {
        const a = at(da).p, b = at(db).p, len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, lx = uz, lz = -ux;   // (l: to the left of the way you drive, which is inland)
        let far = -Infinity; for (let d = from, n = lap(to - from); d <= from + n; d += 4) { const s = at(d), o = -((s.p.x - a.x) * lx + (s.p.z - a.z) * lz) + s.wr; if (o > far) far = o; }
        return { x: a.x - lx * (far + SHORE), z: a.z - lz * (far + SHORE), ux, uz, lx, lz };
    };
    const C1 = lineBy(3990, 4936, 3900, 4960), C2 = lineBy(4936, 200, 4900, 245), COAST = [C1, C2];
    const inland = (c, x, z) => (x - c.x) * c.lx + (z - c.z) * c.lz;
    const shore = (x, z) => Math.max(inland(C1, x, z), inland(C2, x, z));       // how far inland a spot is (less than nothing: out in the water)
    // where the two lines meet, measured along each
    const CR = C1.ux * C2.uz - C1.uz * C2.ux, T1 = ((C2.x - C1.x) * C2.uz - (C2.z - C1.z) * C2.ux) / CR, T2 = ((C2.x - C1.x) * C1.uz - (C2.z - C1.z) * C1.ux) / CR;
    const mitre = k => { const dot = C1.lx * C2.lx + C1.lz * C2.lz; return [C1.x + C1.ux * T1 + (C1.lx + C2.lx) / (1 + dot) * k, C1.z + C1.uz * T1 + (C1.lz + C2.lz) / (1 + dot) * k]; };   // (the corner, k metres inland)

    const TB = T.box, x0 = TB.minX - WEST, z0 = TB.minZ - MARGIN, nx = Math.ceil((TB.maxX + MARGIN - x0) / CELL), nz = Math.ceil((TB.maxZ + MARGIN - z0) / CELL), x1 = x0 + nx * CELL, z1 = z0 + nz * CELL;
    const fromEdge = (x, z) => Math.min(x - x0, x1 - x, z - z0, z1 - z);
    const ix = []; for (let i = 0; i < N; i += 4) ix.push(i);
    const CELLS = new Map(), CS = 170, ck = (cx, cz) => cx * 100003 + cz;
    samples.forEach((s, i) => { if (i % 2) return; const k = ck(Math.floor(s.p.x / CS), Math.floor(s.p.z / CS)); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(i); });
    const roadsNear = (x, z, f) => { const cx = Math.floor(x / CS), cz = Math.floor(z / CS); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = CELLS.get(ck(cx + a, cz + b)); if (l) for (const i of l) f(samples[i], i); } };
    const beside = (x, z) => { const nr = T.near(x, z); if (nr.i < 0) return null; const s = samples[nr.i], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z; return { s, lat, side: lat > 0 ? 1 : -1, clear: Math.abs(lat) - (lat > 0 ? s.wl : s.wr), dist: nr.dist }; };
    // the old town: the ground inside this part of the lap (a ring of spots just behind the left-hand wall)
    const ring = []; for (let d = OLD.from; d <= OLD.to; d += 16) { const s = at(d); ring.push([s.p.x + s.n.x * (s.wl + 2), s.p.z + s.n.z * (s.wl + 2)]); }
    const RB = ring.reduce((b, [x, z]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], z), Math.max(b[3], z)], [Infinity, -Infinity, Infinity, -Infinity]);
    const inOld = (x, z) => { if (x < RB[0] || x > RB[1] || z < RB[2] || z > RB[3]) return false; let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; } return inside; };
    // how far beyond its wall the ground beside the road is kept level with it: right across the paddock and the
    // palace's forecourt, and further behind the grandstands
    const flatBeyond = (s, side) => {
        if (side > 0 && inPits(s.d, 40)) return PALACE.out + PALACE.dp + 16 - s.wl;
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 26 : PAVE + 18;
    };
    // The height of the ground at any spot: between the roads it slopes from one road's height to the next; inside
    // the old town it climbs a little more; in the west it climbs to the hill of the glass towers; at the shore it
    // drops away under the promenade; and close to a road it is always a little below the road.
    function land(x, z, info) {
        let sw = 0, sy = 0, best = -1, bd = Infinity;
        for (const i of ix) { const p = samples[i].p, dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz, w = 1 / ((d2 + 90) * (d2 + 90)); sw += w; sy += w * p.y; if (d2 < bd) { bd = d2; best = i; } }
        const s = samples[best], lat = (x - s.p.x) * s.n.x + (z - s.p.z) * s.n.z, dist = Math.sqrt(bd), sd = shore(x, z);
        if (info) { info.s = s; info.lat = lat; info.dist = dist; info.sd = sd; info.old = false; }
        if (sd < 8) return -4;
        let y = sy / sw;
        if (inOld(x, z)) { y += 6 * smooth(34, 130, dist); if (info) info.old = true; }
        y = 0.9 + (y - 0.9) * smooth(0, 170, fromEdge(x, z));
        y += HILL.h * smooth(HILL.r, HILL.r * 0.22, Math.hypot(x - HILL.x, z - HILL.z));
        if (sd < PROM + 22) y = Math.min(y, 1.3);
        roadsNear(x, z, r => { const dx = x - r.p.x, dz = z - r.p.z, side = dx * r.n.x + dz * r.n.z > 0 ? 1 : -1, reach = wallOf(r, side) + flatBeyond(r, side); if (dx * dx + dz * dz < reach * reach) y = Math.min(y, r.p.y - 0.35); });
        return y;
    }

    // --- the sea: calm, grey-blue, out to the horizon ---
    {
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: 0x6f8fa3, roughness: 0.2, metalness: 0.22, map: SC.canvasTex(256, 256, (x, w, h) => {
            x.fillStyle = '#b9c9d2'; x.fillRect(0, 0, w, h);
            for (let i = 0; i < 420; i++) { x.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,90,110'},${0.04 + rnd() * 0.1})`; x.lineWidth = 1 + rnd(); const u = rnd() * w, v = rnd() * h, len = 10 + rnd() * 30; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + len / 2, v - 1 - rnd() * 2, u + len, v); x.stroke(); }
        }) }));
        sea.material.map.repeat.set(320, 320);
        sea.rotation.x = -Math.PI / 2; sea.position.set((TB.minX + TB.maxX) / 2, 0, (TB.minZ + TB.maxZ) / 2); sea.receiveShadow = true; sea.userData.always = true; sea.userData.noProbe = true; sea.raycast = () => {}; group.add(sea);
        // far out, the sea fades into its own hazy grey-blue (not the pale haze of the sky), so there is a sea horizon;
        // the painted horizon carries on in the same colour beyond the end of this sheet of water (see 'sea' in baku.js)
        sea.material.onBeforeCompile = sh => {
            sh.uniforms.seaFog = seaFog;
            sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 seaFog;')
                .replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, seaFog, smoothstep( fogNear, fogFar, vFogDepth ) );\n#endif');
        };
    }
    // --- the land: a mesh of ground following the roads' heights ---
    const GV = (nx + 1) * (nz + 1), gpos = new Float32Array((GV + 12) * 3);   // (twelve more corners, for the land beyond its edge)
    {
        const col = new Float32Array((GV + 12) * 3), idx = [], info = {}, c = new THREE.Color();
        const paving = new THREE.Color(0x8d8578), town = new THREE.Color(0x857d6f), lawn = new THREE.Color(0x587a3a), dry = new THREE.Color(0x9c9068), scrub = new THREE.Color(0x7d8452), sandy = new THREE.Color(0xb39f7a), bed = new THREE.Color(0x4f6f80);
        for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
            const x = x0 + i * CELL, z = z0 + j * CELL, y = land(x, z, info), k = (j * (nx + 1) + i) * 3;
            if (y < 0) c.copy(bed);
            else {
                c.copy(info.dist < 60 ? paving : town).lerp(dry, smooth(260, 460, info.dist));
                if (info.old) c.lerp(sandy, 0.8);
                const pd = info.s.d, park = info.lat < 0 && seafront(pd) ? (pd > 3000 ? smooth(4040, 4110, pd) : smooth(170, 110, pd)) : 0;   // the seafront park's lawns
                c.lerp(lawn, Math.max(park, 0.85 * smooth(PROM + 70, PROM + 30, info.sd)));
                c.lerp(scrub, 0.85 * smooth(HILL.r * 1.1, HILL.r * 0.7, Math.hypot(x - HILL.x, z - HILL.z)));
                c.offsetHSL(0, 0, (rnd() - 0.5) * 0.035);
            }
            gpos[k] = x; gpos[k + 1] = y; gpos[k + 2] = z; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
        }
        // (squares that are wholly under the sea are left out)
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i, Y = v => gpos[v * 3 + 1]; if (Y(q) < 0 && Y(q + 1) < 0 && Y(q + nx + 1) < 0 && Y(q + nx + 2) < 0) continue; idx.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
        // beyond the edge of the grid the land carries on, flat and low (seen only from the air): two long pieces,
        // one behind each line of the shore, and the wedge between them. They are part of the same mesh.
        {
            const far = 4200, y = 0.7, m = mitre(PROM - 4), earth = new THREE.Color(0x9c9068); let v = GV;
            const a1 = [C1.x - C1.ux * far + C1.lx * (PROM - 4), C1.z - C1.uz * far + C1.lz * (PROM - 4)], a2 = [C2.x + C2.ux * far + C2.lx * (PROM - 4), C2.z + C2.uz * far + C2.lz * (PROM - 4)];
            const P = (p, c, k) => [p[0] + c.lx * k, y, p[1] + c.lz * k];
            const quad = (a, b, c2, d) => { for (const p of [a, b, c2, d]) { gpos.set(p, v * 3); col.set([earth.r, earth.g, earth.b], v * 3); v++; } const up = (c2[2] - a[2]) * (b[0] - a[0]) - (c2[0] - a[0]) * (b[2] - a[2]) > 0; if (up) idx.push(v - 4, v - 2, v - 3, v - 3, v - 2, v - 1); else idx.push(v - 4, v - 3, v - 2, v - 3, v - 1, v - 2); };   // (whichever way round faces up)
            quad(P(a1, C1, 0), P(m, C1, 0), P(a1, C1, far), P(m, C1, far));
            quad(P(m, C2, 0), P(a2, C2, 0), P(m, C2, far), P(a2, C2, far));
            quad(P(m, C1, far), P(m, C2, far), P(m, C1, 0), P(m, C1, 0));
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(gpos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.grid = [nx, nz]; group.add(m);
    }
    // the ground's height exactly where it is drawn (quick: everything that stands on it asks this)
    const ground = (x, z) => gridHeight(gpos, x0, z0, nx, nz, CELL, x, z);

    // =================================================================
    //  THE STREETS: pavements behind the barriers, and the paddock
    // =================================================================
    const stone = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, map: SC.canvasTex(128, 128, (x, w, h) => {
        x.fillStyle = '#a39a88'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) { const g = 132 + rnd() * 50; x.fillStyle = `rgba(${g},${g - 6},${g - 22},0.4)`; x.fillRect(rnd() * w, rnd() * h, 2, 2); }
        x.strokeStyle = 'rgba(80,72,58,0.35)'; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.moveTo(i * 32, 0); x.lineTo(i * 32, h); x.stroke(); }
    }) });
    const tight = d => inZone(lap(d), CASTLE.tight[0], CASTLE.tight[1]);
    // how far out the pavement's edge is on each side (on the inside of a tight corner there is only room for a little)
    const kMax = i => { let k = 0; for (let j = -6; j <= 6; j++) k = Math.max(k, Math.abs(samples[(i + j + N) % N].k)); return k; };
    // (where another part of the lap runs close beside this one, as on the avenue the lap uses twice, the pavement
    // goes only half way across the gap between the two walls)
    const roomMemo = new Map();
    const room = (s, i, side) => {
        const key = i * 2 + (side > 0 ? 1 : 0); let v = roomMemo.get(key); if (v !== undefined) return v;
        const wall = wallOf(s, side), x = s.p.x + s.n.x * side * wall, z = s.p.z + s.n.z * side * wall; v = 99;
        roadsNear(x, z, r => { if (Math.abs(wrapD(r.d - s.d, L)) < 100) return; const dx = x - r.p.x, dz = z - r.p.z; if (Math.abs(dx * r.t.x + dz * r.t.z) > 2.2) return; const lat = dx * r.n.x + dz * r.n.z, c = Math.abs(lat) - (lat > 0 ? r.wl : r.wr); if (c < v) v = c; });
        roomMemo.set(key, v); return v;
    };
    const paveEdge = (s, i, side) => {
        const wall = wallOf(s, side); let out = wall + Math.min(tight(s.d) ? 1.3 : PAVE, Math.max(0.3, room(s, i, side) / 2));
        if (Math.sign(s.ks) === side) out = Math.min(out, Math.max(wall + 0.35, 0.82 / Math.max(kMax(i), 1e-4)));
        return out;
    };
    {
        const g = new Geo();
        sweep(T, g, 0, N, 1, (s, i) => { if (inPits(s.d, 16)) return null; const o = paveEdge(s, i % N, 1); return [[o, -9], [o, 0.12], [o, 0.12], [s.wl + 0.2, 0.12]]; }, (q, d, off, h) => [(off + h) / 2.4, d / 2.4]);
        sweep(T, g, 0, N, 1, (s, i) => { const o = paveEdge(s, i % N, -1); return [[-s.wr - 0.2, 0.12], [-o, 0.12], [-o, 0.12], [-o, -9]]; }, (q, d, off, h) => [(off - h) / 2.4, d / 2.4]);
        // The promenade at the water's edge, the whole length of the shore: the same paving, a sea wall, and a low
        // wall along its top. It is part of the pavements' mesh.
        {
            const q = new Quads(), far = 2600, Y = PROM_Y, pieces = [[C1, -far, T1, 0], [C2, T2, far, 1]], inner = mitre(PROM), wallIn = mitre(0.6), corner = mitre(0);
            for (const [c, ta, tb, second] of pieces) {
                const P = (t, k) => [c.x + c.ux * t + c.lx * k, c.z + c.uz * t + c.lz * k], U = (tb - ta) / 3, up = (p, y) => [p[0], y, p[1]];
                const [a0, b0] = second ? [corner, P(tb, 0)] : [P(ta, 0), corner], [a1, b1] = second ? [inner, P(tb, PROM)] : [P(ta, PROM), inner], [a2, b2] = second ? [wallIn, P(tb, 0.6)] : [P(ta, 0.6), wallIn];
                q.add(up(a0, Y), up(b0, Y), up(a1, Y), up(b1, Y), [0, 0, U, 0, 0, PROM / 3, U, PROM / 3]);                      // the paving
                q.add(up(a0, -2), up(b0, -2), up(a0, Y + 0.7), up(b0, Y + 0.7), [0, 0, U, 0, 0, 1.6, U, 1.6]);                // the sea wall, and the low wall along its top
                q.add(up(a0, Y + 0.7), up(b0, Y + 0.7), up(a2, Y + 0.7), up(b2, Y + 0.7), [0, 0, U, 0, 0, 0.2, U, 0.2]);
                q.add(up(b2, Y), up(a2, Y), up(b2, Y + 0.7), up(a2, Y + 0.7), [0, 0, U, 0, 0, 0.3, U, 0.3]);
                q.add(up(b1, 0.2), up(a1, 0.2), up(b1, Y), up(a1, Y), [0, 0, U, 0, 0, 0.6, U, 0.6]);                          // its landward edge
            }
            const base = g.count; g.pos.push(...q.pos); g.uv.push(...q.uv); for (const i of q.idx) g.idx.push(i + base);
        }
        const m = g.mesh(stone); m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.userData.promenade = true; m.raycast = () => {}; group.add(m);
    }
    {
        // the paddock: asphalt from the pit wall right across to behind the garages, narrowing to nothing at each end.
        // (The map's pit lane runs along the same street as the track here, inside the width this game gives the
        // road, so the lane is this strip of the paddock beside the pit wall.)
        const g = new Geo(), from = lap(PITS.from - 20), ia = T.indexAt(from), n = Math.round(lap(PITS.to + 20 - from) / T.ds);
        sweep(T, g, ia, ia + n, 4, (s, i) => { const ramp = Math.min(1, (i - ia) / 26, (ia + n - i) / 30); return [[s.wl + 0.25 + (PITS.deep - s.wl) * ramp, -0.04], [s.wl + 0.25, -0.04]]; }, (q, d, off) => [off / 6, d / 6]);
        const apronMat = SC.photoMat('asphalt_02', 1, 1, 0xc9ccd2, 0.9); apronMat.side = THREE.DoubleSide;
        const am = g.mesh(apronMat); am.receiveShadow = true; am.userData.far = 900; am.userData.noProbe = true; group.add(am);
        // the pit building, in five blocks
        const blocks = [], rowOpts = pitRowOptions(L, PITS.groups, PITS.sections, 1, BLUE);
        for (const [n, d] of PITS.groups.entries()) { const b = SC.pitBuilding(PITS.sections, rowOpts[n]); SC.placeBeside(ctx, b, d, PITS.front); b.position.y -= 0.05; b.userData.far = 950; b.userData.noProbe = true; blocks.push(b); }
        blocks.push(...SC.pitWallStands(ctx, 1));
        shareMaterials(blocks); group.add(SC.mergeStatic(blocks));
        const pod = podiumStand('BAKU', ['#00B5E2', '#EF3340', '#509E2F']);
        SC.placeBeside(ctx, pod, -9, PITS.front); group.add(SC.mergeStatic([pod]));
    }

    // =================================================================
    //  BUILDINGS: every wall of every building is drawn from one picture, a row of it for each kind of floor
    // =================================================================
    const BANDS = 8, V0 = b => 1 - (b + 1) / BANDS + 0.004, V1 = b => 1 - b / BANDS - 0.004;
    const ARCADE = 0, ARCHED = 1, TALL = 2, ATTIC = 3, MODERN = 4, PLAIN = 5, ROOF = 6, HOUSE = 7;
    const facade = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide, map: SC.canvasTex(512, 1024, paintFacades) });
    facade.map.wrapT = THREE.ClampToEdgeWrapping;
    const chunks = new Map(), chunk = key => { if (!chunks.has(key)) chunks.set(key, new Quads(true)); return chunks.get(key); };
    // one building: a box of floors standing on the ground, with whatever is needed underneath to reach down to it.
    // Soft shading is baked into the walls' colours (it costs nothing to draw): down in the street, between tall
    // buildings, less of the sky's light arrives, so walls darken towards the pavement; the narrow gaps between
    // neighbours are darker still; and the top floor is shaded a little under the edge of the roof.
    function building(q, b) {
        const fh = b.fh || 3.6, bay = b.bay || 4, u0 = Math.floor(rnd() * 4) / 4, uv = band => (f, w) => [u0, V0(band), u0 + Math.max(1, Math.round(w / bay)) / 4, V1(band)];
        const deep = b.deep ?? 0.68, light = h => deep + (1 - deep) * smooth(0, b.reach || 13, h), side = b.sides ?? 1;
        if (b.base < b.ground - 0.05) q.box(b.x, b.z, b.heading, b.w, b.dp, b.base, b.ground, uv(PLAIN), b.tint, false, [deep * 0.8, deep, side]);
        for (let f = 0; f < b.floors; f++) q.box(b.x, b.z, b.heading, b.w, b.dp, b.ground + f * fh, b.ground + (f + 1) * fh, uv(f === 0 ? b.groundFloor ?? ARCADE : f === b.floors - 1 && b.top != null ? b.top : b.style), b.tint, false,
            [light(f * fh), light((f + 1) * fh) * (f === b.floors - 1 ? 0.88 : 1), side]);
        const top = b.ground + b.floors * fh, c = Math.cos(b.heading), s = Math.sin(b.heading), P = (lx, lz, y) => [b.x + lx * c + lz * s, y, b.z - lx * s + lz * c], h = b.w / 2, e = b.dp / 2;
        q.add(P(-h, -e, top), P(h, -e, top), P(-h, e, top), P(h, e, top), [0, V0(ROOF), b.w / 8, V0(ROOF), 0, V1(ROOF), b.w / 8, V1(ROOF)], b.roof || ZINC);
        return top;
    }
    // a low rounded dome on a roof (eight sides, two rings and a cap)
    function dome(q, x, z, y, r, colour) {
        const uv = [0, V0(PLAIN), 0.2, V0(PLAIN), 0, V1(PLAIN), 0.2, V1(PLAIN)], ringAt = (f, up) => Array.from({ length: 9 }, (_, k) => { const a = k / 8 * 6.2832; return [x + Math.cos(a) * r * f, y + up * r, z + Math.sin(a) * r * f]; });
        const rings = [ringAt(1, 0), ringAt(0.86, 0.5), ringAt(0.5, 0.86)], tip = [x, y + r, z], tone = k => colour.map(v => v * k);
        for (let j = 0; j < 2; j++) for (let k = 0; k < 8; k++) q.add(rings[j][k + 1], rings[j][k], rings[j + 1][k + 1], rings[j + 1][k], uv, [tone(0.8 + j * 0.1), tone(0.8 + j * 0.1), tone(0.9 + j * 0.1), tone(0.9 + j * 0.1)]);
        for (let k = 0; k < 8; k++) q.add(rings[2][k + 1], rings[2][k], tip, tip, uv, colour);
    }
    // which ground is already taken (3 m squares), so nothing is built on top of anything else
    const taken = new Set(), tk = (x, z) => Math.floor(x / 3) * 100003 + Math.floor(z / 3);
    const footprint = (x, z, heading, w, dp, pad = 0) => { const c = Math.cos(heading), s = Math.sin(heading), pts = []; for (let lx = -w / 2 - pad; lx <= w / 2 + pad + 0.01; lx += Math.min(2.6, (w + pad * 2) / 2)) for (let lz = -dp / 2 - pad; lz <= dp / 2 + pad + 0.01; lz += Math.min(2.6, (dp + pad * 2) / 2)) pts.push([x + lx * c + lz * s, z - lx * s + lz * c]); return pts; };
    const mark = pts => pts.forEach(([x, z]) => taken.add(tk(x, z)));
    const isFree = (pts, minClear, minShore = PROM + 6) => pts.every(([x, z]) => { if (taken.has(tk(x, z)) || shore(x, z) < minShore) return false; const b = beside(x, z); return !b || b.clear >= minClear; });

    // --- things with a place of their own are put down first, so the ordinary buildings keep clear of them ---
    buildStands(ctx, STANDS, BLUE, 900, 560);
    for (const [d, side, len, rows, gap] of STANDS) { const s = at(d), deep = rows * 0.9 + 6, p = spot(d, side, wallOf(s, side) + gap + deep / 2); mark(footprint(p.x, p.z, p.heading, len + 6, deep, 1)); }
    // the paddock and the pit buildings
    for (let d = PITS.from - 20; d <= PITS.to + 20; d += 6) for (let o = 10; o <= PITS.deep + 3; o += 3) { const p = T.pathAt(d, o, 0); mark([[p.x, p.z]]); }

    // the palace behind the paddock: a long, grand building of sandy stone, row upon row of arches, with a taller
    // block at each end and in the middle. A plain shape with nothing written on it.
    {
        const s = at(PALACE.at), p = spot(PALACE.at, 1, PALACE.out + PALACE.dp / 2), q = chunk('palace'), tint = [1, 0.93, 0.78], y = s.p.y, base = Math.min(ground(p.x, p.z), y) - 2;
        const c = Math.cos(p.heading), sn = Math.sin(p.heading), local = (lx, lz) => [p.x + lx * c + lz * sn, p.z - lx * sn + lz * c];
        const part = (lx, lz, w, dp, floors, roof = ZINC) => { const [bx, bz] = local(lx, lz); return building(q, { x: bx, z: bz, heading: p.heading, w, dp, base, ground: y, floors, fh: 4.4, bay: 4.4, style: ARCHED, groundFloor: ARCADE, top: ATTIC, tint, roof, deep: 0.8, reach: 9 }); };
        part(0, 0, PALACE.w, PALACE.dp, 7);
        for (const lx of [-PALACE.w / 2 + 14, 0, PALACE.w / 2 - 14]) { const top = part(lx, -3, lx ? 28 : 40, PALACE.dp, lx ? 9 : 10, [0.6, 0.58, 0.52]); for (const e of lx ? [0] : [-10, 10]) { const [dx, dz] = local(lx + e, -3); dome(q, dx, dz, top, lx ? 6 : 5, [0.72, 0.7, 0.62]); } }
        mark(footprint(p.x, p.z, p.heading, PALACE.w + 8, PALACE.dp + 12, 2));
        // its forecourt: pale paving from the back of the paddock to its steps
        const f = spot(PALACE.at, 1, (PITS.deep + PALACE.out) / 2), fc = Math.cos(f.heading), fs = Math.sin(f.heading), fw = PALACE.w + 30, fd = PALACE.out - PITS.deep, FP = (lx, lz) => [f.x + lx * fc + lz * fs, y - 0.1, f.z - lx * fs + lz * fc];
        q.add(FP(-fw / 2, -fd / 2), FP(fw / 2, -fd / 2), FP(-fw / 2, fd / 2), FP(fw / 2, fd / 2), [0, V0(ROOF), fw / 8, V0(ROOF), 0, V1(ROOF), fw / 8, V1(ROOF)], [0.86, 0.8, 0.68]);
        mark(footprint(f.x, f.z, f.heading, fw, fd, 1));
    }

    // =================================================================
    //  THE OLD TOWN: its wall, its towers, the round tower and its houses. All the old stone is one piece to draw.
    // =================================================================
    const old = new Quads(true), houses = new Quads(true), SU = 5.5;   // (old: the plain stone; houses: the old town's houses; the stone picture covers SU metres each way)
    const oldStone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, map: SC.canvasTex(256, 256, (x, w, h) => {
        x.fillStyle = '#d8bd88'; x.fillRect(0, 0, w, h);
        for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const u = k * 64 + (r % 2) * 32 + rnd() * 6, g = 196 + rnd() * 34; x.fillStyle = `rgb(${g + 22},${g - 12},${g - 72})`; x.fillRect(u + 1, r * 32 + 1, 62, 30); }
        for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '90,70,40' : '255,240,205'},${0.05 + rnd() * 0.12})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2); }
        x.fillStyle = 'rgba(96,78,50,0.5)'; for (let r = 0; r <= 8; r++) x.fillRect(0, r * 32 - 1, w, 2);
    }) });
    const stoneUV = (f, w, h) => [0, 0, w / SU, h / SU], WARM = [1, 1, 1], tone = (c, k) => c.map(v => v * k);
    // a row of battlements along the top of a wall: from a to b (x, z), on a wall top at height y
    const battlements = (ax, az, bx, bz, y, deep = 0.7) => {
        const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.5)), heading = Math.atan2(-(bz - az), bx - ax);
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; old.box(ax + (bx - ax) * t, az + (bz - az) * t, heading, len / n * 0.56, deep, y, y + 1.15, stoneUV, WARM, true, [0.9, 1, 0.82]); }
    };
    // a square tower: w metres each way, standing from y0 up to y1, battlements all round its top
    const tower = (x, z, heading, w, y0, y1) => {
        old.box(x, z, heading, w, w, y0, y1, stoneUV, WARM, true, [0.62, 1, 0.8]);
        const c = Math.cos(heading), s = Math.sin(heading), P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], h = w / 2 - 0.35, K = [[-h, -h], [h, -h], [h, h], [-h, h]];
        for (let f = 0; f < 4; f++) { const a = P(...K[f]), b = P(...K[(f + 1) % 4]); battlements(a[0], a[1], b[0], b[1], y1); }
    };
    // a round tower: r metres across at the foot, a little less at the top, with battlements (or a plain flat top)
    const drum = (x, z, r0, r1, y0, y1, seg, crown = true) => {
        const ringAt = (r, y) => Array.from({ length: seg + 1 }, (_, k) => { const a = k / seg * 6.2832; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }), A = ringAt(r0, y0), B = ringAt(r1, y1), around = 6.2832 * r0 / SU, up = (y1 - y0) / SU;
        for (let k = 0; k < seg; k++) old.add(A[k + 1], A[k], B[k + 1], B[k], [(k + 1) / seg * around, 0, k / seg * around, 0, (k + 1) / seg * around, up, k / seg * around, up], [tone(WARM, 0.62), tone(WARM, 0.62), WARM, WARM]);
        for (let k = 0; k < seg; k += 2) old.add(B[k], B[k + 1], [x, y1, z], B[k + 2], [0, 0, 0.3, 0, 0.15, 0.3, 0.3, 0.3], tone(WARM, 0.92));
        if (crown) for (let k = 0; k < seg; k++) battlements(B[k][0], B[k][2], B[k + 1][0], B[k + 1][2], y1, 0.6);
    };
    const wallLine = [];   // (kept for the houses and the trees: the wall's corners)
    {
        // The wall's line: just behind the barrier on the left, cut into dead straight lengths. A length is ended
        // wherever going on would bring the wall closer to the road than it should be, or take it too far away.
        const gapAt = d => tight(d) ? 1.5 : PAVE + 0.4, pts = [];
        for (let d = CASTLE.from; d <= CASTLE.to; d += 3) { const s = at(d), o = s.wl + gapAt(d); pts.push({ d, x: s.p.x + s.n.x * o, z: s.p.z + s.n.z * o, n: s.n, y: s.p.y }); }
        const corners = [0];
        for (let i = 0; i < pts.length - 1;) {
            let j = i + 1;
            for (let k = i + 2; k < pts.length && pts[k].d - pts[i].d <= 84; k++) {
                const a = pts[i], b = pts[k], len = Math.hypot(b.x - a.x, b.z - a.z); let ok = true;
                for (let q = i + 1; q < k && ok; q++) { const p = pts[q], t = ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / len / len, off = (a.x + (b.x - a.x) * t - p.x) * p.n.x + (a.z + (b.z - a.z) * t - p.z) * p.n.z; if (off < -0.25 || off > 5) ok = false; }   // (off: how much further from the road the straight wall is than the curved line)
                if (ok) j = k; else break;
            }
            corners.push(j); i = j;
        }
        const THICK = 2.6, HIGH = 10.5;
        corners.forEach((ci, n) => {
            const a = pts[ci]; wallLine.push([a.x, a.z]);
            if (n === corners.length - 1) return;
            const b = pts[corners[n + 1]], len = Math.hypot(b.x - a.x, b.z - a.z), heading = Math.atan2(-(b.z - a.z), b.x - a.x), lx = (b.z - a.z) / len, lz = -(b.x - a.x) / len;   // (l: away from the road)
            const mx = (a.x + b.x) / 2 + lx * THICK / 2, mz = (a.z + b.z) / 2 + lz * THICK / 2, top = Math.max(a.y, b.y) + HIGH, foot = Math.min(a.y, b.y, ground(mx, mz)) - 3;
            old.box(mx, mz, heading, len, THICK, foot, top, stoneUV, WARM, true, [0.6, 1, 0.8]);
            battlements(a.x + lx * 0.4, a.z + lz * 0.4, b.x + lx * 0.4, b.z + lz * 0.4, top);
            for (let o = 0; o <= THICK + 2; o += 2) for (let t = 0; t <= 1.001; t += Math.min(1, 2.5 / len)) mark([[a.x + (b.x - a.x) * t + lx * o, a.z + (b.z - a.z) * t + lz * o]]);
        });
        // a tower at every corner of the wall: square ones, each set back so that its face stands just proud of
        // the wall; and one big round one, at the corner the road squeezes round at Turn 8
        const apex = corners.reduce((best, ci) => Math.abs(pts[ci].d - 2612) < Math.abs(pts[best].d - 2612) ? ci : best, corners[0]);
        corners.forEach((ci, n) => {
            const p = pts[ci], prev = pts[corners[Math.max(0, n - 1)]], next = pts[corners[Math.min(corners.length - 1, n + 1)]], heading = Math.atan2(-(next.z - prev.z), next.x - prev.x);
            const foot = Math.min(p.y, ground(p.x + p.n.x * 4, p.z + p.n.z * 4)) - 3;
            if (ci === apex) { const r = 6.4, o = r + 0.3; drum(p.x + p.n.x * o, p.z + p.n.z * o, r, r - 0.5, foot, p.y + HIGH + 4.5, 14); mark(footprint(p.x + p.n.x * o, p.z + p.n.z * o, 0, r * 2 + 2, r * 2 + 2)); return; }
            if (n % 2 && n !== corners.length - 1 && Math.hypot(next.x - prev.x, next.z - prev.z) < 60) return;   // (where the corners come thick and fast, every other one has a tower)
            const w = 6.4, o = w / 2 + (tight(p.d) ? 0.15 : -0.5); tower(p.x + p.n.x * o, p.z + p.n.z * o, heading, w, foot, p.y + HIGH + 4);
            mark(footprint(p.x + p.n.x * o, p.z + p.n.z * o, heading, w + 2, w + 2));
        });
    }
    // the big round tower at the old town's corner by the sea: a plain drum of stone, taller than everything round
    // it, with one great buttress built against its side
    {
        const s = at(KEEP.at), p = spot(KEEP.at, 1, s.wl + KEEP.out), y = ground(p.x, p.z), a = p.heading + 2.2;
        drum(p.x, p.z, KEEP.r, KEEP.r - 0.4, y - 3, y + KEEP.h * 0.42, 18, false);
        for (let k = 0; k < 7; k++) { const a0 = y + KEEP.h * (0.42 + 0.58 * k / 7), a1 = y + KEEP.h * (0.42 + 0.58 * (k + 1) / 7), r = KEEP.r - 0.45 - k * 0.04 - (k % 2 ? 0.28 : 0); drum(p.x, p.z, r, r, a0, a1, 18, false); }   // (its upper part is built in ribbed bands of stone)
        drum(p.x, p.z, KEEP.r - 1.6, KEEP.r - 1.8, y + KEEP.h, y + KEEP.h + 1.2, 12, false);
        old.box(p.x + Math.cos(a) * (KEEP.r + 2.6), p.z - Math.sin(a) * (KEEP.r + 2.6), a, 9.5, 5.4, y - 3, y + KEEP.h - 4, stoneUV, WARM, true, [0.62, 1, 0.85]);
        mark(footprint(p.x, p.z, 0, KEEP.r * 2 + 16, KEEP.r * 2 + 16));
        KEEP.x = p.x; KEEP.z = p.z;
    }

    // --- the buildings along the streets: side by side behind the pavement, standing level while the road climbs past ---
    const street = (d, side) => {
        d = lap(d);
        if (side > 0 && inZone(d, CASTLE.to, 4010)) return { style: [HOUSE], floors: [2, 4], tints: OLDS, ground: HOUSE, fh: 3.2, roof: EARTH, q: houses };       // the old town's own houses, along its edge
        if (side > 0 && inZone(d, 4010, 4560)) return { style: [HOUSE, TALL], floors: [3, 4], tints: OLDS, ground: HOUSE, fh: 3.3, roof: EARTH };                // low old houses along the seafront, with the round tower behind them
        if (inZone(d, 2470, 2900)) return { style: [HOUSE, TALL], floors: [3, 5], tints: OLDS, ground: ARCADE, fh: 3.4, roof: EARTH };                          // old stone houses facing the wall
        if (inZone(d, 2900, 3700)) return { style: [TALL, MODERN, ARCHED], floors: [5, 9], tints: STONE };                                                     // the newer town on the hill
        return { style: [ARCHED, TALL, ARCHED], floors: [5, 7], tints: STONE, top: ATTIC, fh: 3.9 };                                                           // the grand stone streets
    };
    const keepOut = (d, side) => { d = lap(d); return side < 0 && seafront(d) || side > 0 && (inPits(d, 46) || inZone(d, CASTLE.from - 6, CASTLE.to + 4)); };
    for (const side of [1, -1]) {
        for (let d = R(0, 8); d < L - 6;) {
            if (keepOut(d, side)) { d += 8; continue; }
            const zone = street(d, side), w = R(15, 30), dp = R(13, 20), mid = d + w / 2, s = at(mid), i = T.indexAt(mid);
            const out = Math.max(paveEdge(s, i, side), paveEdge(at(d), T.indexAt(d), side), paveEdge(at(d + w), T.indexAt(d + w), side)) + R(0.3, 1.0) + dp / 2, p = spot(mid, side, out);
            const pts = footprint(p.x, p.z, p.heading, w, dp);
            if (!isFree(pts, (tight(mid) ? 1.3 : PAVE) + 0.15)) { d += 5; continue; }
            mark(footprint(p.x, p.z, p.heading, w, dp, 0.8));
            const floors = Math.round(R(zone.floors[0], zone.floors[1])), style = pick(zone.style), modern = style === MODERN;
            let lo = Infinity; for (const [x, z] of pts) lo = Math.min(lo, ground(x, z));
            building(zone.q || chunk('s' + Math.floor(mid / 500)), { x: p.x, z: p.z, heading: p.heading, w, dp, base: lo - 1, ground: Math.max(at(d).p.y, at(d + w).p.y) + 0.12, floors, style, sides: 0.62, fh: modern ? 3.4 : zone.fh,
                groundFloor: modern ? MODERN : zone.ground, top: modern ? null : zone.top, tint: pick(modern ? GLASSY : zone.tints), roof: modern ? FLAT : zone.roof });
            d += w + (rnd() < 0.12 ? R(4, 9) : R(0.2, 0.6));
        }
    }
    // --- the old town's houses: small, flat-roofed and close together, all the way up its hill ---
    {
        const step = 16.5 / Math.sqrt(dens / 0.75);
        for (let x = RB[0]; x < RB[1]; x += step) for (let z = RB[2]; z < RB[3]; z += step) {
            const px = x + R(0, step - 9), pz = z + R(0, step - 9); if (!inOld(px, pz)) continue;
            const w = R(9, 20), dp = R(9, 14), heading = 0.55 + (rnd() < 0.5 ? 0 : Math.PI / 2) + R(-0.14, 0.14), pts = footprint(px, pz, heading, w, dp);
            if (!pts.every(([fx, fz]) => inOld(fx, fz)) || !isFree(pts, PAVE + 7)) continue;
            mark(footprint(px, pz, heading, w, dp, 0.6));
            let lo = Infinity, hi = -Infinity; for (const [fx, fz] of pts) { const h = ground(fx, fz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
            const floors = Math.round(R(2, 4)), top = building(houses, { x: px, z: pz, heading, w, dp, base: lo - 1, ground: hi + 0.1, floors, fh: 3.1, style: HOUSE, groundFloor: HOUSE, deep: 0.62, reach: 8, tint: pick(OLDS), roof: EARTH });
            if (rnd() < 0.045) dome(houses, px, pz, top, Math.min(w, dp) * 0.36, [0.8, 0.74, 0.6]);
        }
    }
    // --- the city behind: blocks along the streets beyond the first row, taller further back, and a few glass towers ---
    {
        const step = 34 / Math.sqrt(dens / 0.75), info = {};
        for (let x = TB.minX - 300; x < TB.maxX + 300; x += step) for (let z = TB.minZ - 300; z < TB.maxZ + 300; z += step) {
            const px = x + R(0, step - 6), pz = z + R(0, step - 6), b = beside(px, pz);
            if (!b || b.dist > 330 || b.dist < 16 || inOld(px, pz) || shore(px, pz) < PROM + 30 || fromEdge(px, pz) < 20) continue;
            if (b.side < 0 && seafront(b.s.d)) continue;                                                 // (the seafront park)
            if (Math.hypot(px - HILL.x, pz - HILL.z) < HILL.r * 0.5) continue;                          // (the top of the hill is the glass towers' own)
            const tall = rnd() < 0.035 && b.dist > 120, w = tall ? R(24, 30) : R(16, 26), dp = tall ? R(22, 28) : R(14, 20), heading = b.s.heading + (rnd() < 0.5 ? 0 : Math.PI / 2) + R(-0.1, 0.1), pts = footprint(px, pz, heading, w, dp);
            if (!isFree(pts, PAVE + 6)) continue;
            mark(footprint(px, pz, heading, w, dp, 1.5));
            let lo = Infinity, hi = -Infinity; for (const [fx, fz] of pts) { const h = ground(fx, fz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
            const style = tall ? MODERN : pick([ARCHED, TALL, TALL, MODERN, ARCHED]), floors = tall ? Math.round(R(18, 30)) : Math.round(R(4, 7) + Math.min(5, b.dist / 60));
            building(chunk('f' + Math.floor(px / 640) + '_' + Math.floor(pz / 640)), { x: px, z: pz, heading, w, dp, base: lo - 1, ground: hi + 0.1, floors, style, fh: style === MODERN ? 3.4 : 3.7, groundFloor: style === MODERN ? MODERN : PLAIN, deep: 0.55, reach: 18,
                tint: pick(style === MODERN ? GLASSY : STONE), roof: style === MODERN ? FLAT : ZINC });
        }
    }
    for (const [key, q] of chunks) { if (q.empty) continue; const m = q.mesh(facade); m.receiveShadow = true; m.userData.far = key === 'palace' ? 1300 : key[0] === 'f' ? 700 : 800; m.userData.noProbe = true; m.userData.city = key; m.raycast = () => {}; group.add(m); }
    // the old town is two things to draw: everything of plain stone (the wall, the towers, the battlements), which
    // casts its shadow across the narrow road; and its houses, whose walls come from the buildings' picture
    { const m = old.mesh(oldStone); m.castShadow = m.receiveShadow = true; m.userData.far = 1500; m.userData.noProbe = true; m.userData.oldStone = true; group.add(m); }   // (it can be hit by a ray: a replay's trackside camera with a tower in its way is not used)
    if (!houses.empty) { const m = houses.mesh(facade); m.receiveShadow = true; m.userData.far = 1100; m.userData.noProbe = true; m.userData.oldHouses = true; m.raycast = () => {}; group.add(m); }

    // =================================================================
    //  THE THREE GLASS TOWERS on the hill above the city, each curved to a point like a flame
    // =================================================================
    {
        const q = new Quads(true), SEG = 14, LV = 16;
        const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.7, side: THREE.DoubleSide, map: SC.canvasTex(64, 64, (x, w, h) => {
            x.fillStyle = '#e9f1f6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,70,100,0.55)'; x.fillRect(0, 0, w, 5); x.fillStyle = 'rgba(40,70,100,0.3)'; x.fillRect(0, 0, 3, h); x.fillRect(w / 2, 0, 2, h);
        }) });
        for (const [dir, H, W] of FLAMES) {
            const fx = HILL.x + Math.cos(dir) * 64, fz = HILL.z + Math.sin(dir) * 64, y0 = ground(fx, fz) - 4, turn = dir + 0.5, ct = Math.cos(turn), st = Math.sin(turn), rings = [];
            for (let j = 0; j <= LV; j++) {
                const t = j / LV, r = W * (0.9 + 0.3 * Math.sin(t * 2.6)) * Math.pow(1 - Math.pow(t, 1.7), 0.8) + 0.05, lean = H * 0.13 * t * t, pts = [];
                for (let k = 0; k <= SEG; k++) { const a = k / SEG * 6.2832, u = Math.cos(a) * r, v = Math.sin(a) * r * 0.6 + lean; pts.push([fx + u * ct - v * st, y0 + H * t, fz + u * st + v * ct]); }
                rings.push(pts);
            }
            for (let j = 0; j < LV; j++) for (let k = 0; k < SEG; k++) {
                const lo = j / LV, hi = (j + 1) / LV, shade = t => { const f = 0.52 + 0.3 * t + 0.1 * Math.sin(k * 2.4); return lin([0.5 * f + 0.1, 0.72 * f + 0.1, 0.92 * f + 0.1]); }, edge = k % 7 === 0 ? 1.5 : 1;
                q.add(rings[j][k + 1], rings[j][k], rings[j + 1][k + 1], rings[j + 1][k], [(k + 1) * 1.5, lo * H / 3.8, k * 1.5, lo * H / 3.8, (k + 1) * 1.5, hi * H / 3.8, k * 1.5, hi * H / 3.8], [tone(shade(lo), edge), tone(shade(lo), edge), tone(shade(hi), edge), tone(shade(hi), edge)]);
            }
            q.box(fx, fz, turn, W * 2.3, W * 1.7, y0 - 6, y0 + 15, () => [0, 0, 6, 4], lin([0.66, 0.74, 0.8]), true, [0.8, 1, 0.85]);   // the low block each stands on
            mark(footprint(fx, fz, turn, W * 2.5, W * 2, 2));
        }
        const m = q.mesh(glass); m.userData.far = 2300; m.userData.noProbe = true; m.userData.flames = true; m.raycast = () => {}; group.add(m);
    }

    // =================================================================
    //  TREES: plane trees along the grand streets and in the park, palms along the seafront and the promenade
    // =================================================================
    {
        const palms = [], planes = [], GOLD = [1.08, 1.0, 0.8];
        const free = (x, z, gap) => { if (taken.has(tk(x, z)) || shore(x, z) < 3) return false; const b = beside(x, z); return !b || b.clear >= gap; };
        const tree = (list, x, z, size, shadow = true) => { if (free(x, z, 1.4)) list.push({ x, z, y: ground(x, z) - 0.1, size, shadow, tint: GOLD }); };
        // (a tree in the pavement keeps well clear of any other part of the lap that passes close by: its branches must not hang over that road)
        const alone = (x, z, d, gap) => { let ok = true; roadsNear(x, z, r => { if (ok && Math.abs(wrapD(r.d - d, L)) > 90 && Math.hypot(x - r.p.x, z - r.p.z) < Math.max(r.wl, r.wr) + gap) ok = false; }); return ok; };
        const onPave = (list, d, side, size) => { const s = at(d), i = T.indexAt(d); if (paveEdge(s, i, side) - wallOf(s, side) < 2.4 || onStand(STANDS, L, s.d, side, 0)) return; const p = T.pathAt(d, side * (wallOf(s, side) + 1.9), 0); if (!taken.has(tk(p.x, p.z)) && alone(p.x, p.z, s.d, 7)) list.push({ x: p.x, z: p.z, y: p.y + 0.1, size, shadow: true, tint: GOLD }); };
        const k = 0.75 / Math.max(0.3, dens);
        // plane trees in the pavements of the grand streets, both sides
        for (let d = 250; d < 2380; d += 24 * k) for (const side of [1, -1]) onPave(planes, d + R(-2, 2), side, R(0.5, 0.64));
        for (let d = 2900; d < 3940; d += 30 * k) onPave(planes, d + R(-2, 2), -1, R(0.5, 0.64));
        // palms in the pavement along the seafront, on the park's side, and along the edge of the paddock
        for (let d = 4050; d < L + 160; d += 19 * k) onPave(palms, d + R(-2, 2), -1, R(0.75, 1.0));
        for (let d = 4050; d < 5700; d += 26 * k) onPave(palms, d + R(-2, 2), 1, R(0.7, 0.95));
        // two rows of palms along the promenade
        for (const [c, ta, tb] of [[C1, -700, T1 - 6], [C2, T2 + 6, 1500]]) for (let t = ta; t < tb; t += 17 * k) for (const o of [4.5, PROM - 3.5]) { const x = c.x + c.ux * t + c.lx * o, z = c.z + c.uz * t + c.lz * o; if (fromEdge(x, z) > -900) palms.push({ x, z, y: PROM_Y - 0.1, size: R(0.8, 1.05), shadow: fromEdge(x, z) > 0, tint: GOLD }); }
        // the park: plane trees and palms on the lawns between the road and the promenade
        for (let d = 4040; d < L + 170; d += 7.5 * k) {
            const s = at(d), room = shore(s.p.x, s.p.z) - PROM - 6, o = R(s.wr + PAVE + 5, Math.max(s.wr + PAVE + 6, room)), p = T.pathAt(d, -o, 0);
            if (shore(p.x, p.z) < PROM + 5 || onStand(STANDS, L, s.d, -1, o - s.wr - 4)) continue;
            tree(rnd() < 0.3 ? palms : planes, p.x, p.z, R(0.7, 1.15), o - s.wr < 60);
        }
        // a few trees in the old town's yards, and on the hill of the glass towers
        for (let n = 0, want = Math.round(70 * dens / 0.75), tries = 0; n < want && tries < 4000; tries++) { const x = R(RB[0], RB[1]), z = R(RB[2], RB[3]); if (!inOld(x, z) || !free(x, z, PAVE + 6)) continue; planes.push({ x, z, y: ground(x, z) - 0.1, size: R(0.5, 0.75), shadow: false, tint: GOLD }); n++; }
        for (let n = 0, want = Math.round(150 * dens / 0.75), tries = 0; n < want && tries < 4000; tries++) { const a = R(0, 6.2832), r = R(HILL.r * 0.3, HILL.r * 1.05), x = HILL.x + Math.cos(a) * r, z = HILL.z + Math.sin(a) * r; if (fromEdge(x, z) < 10 || !free(x, z, PAVE + 8)) continue; planes.push({ x, z, y: ground(x, z) - 0.1, size: R(0.7, 1.2), shadow: false, tint: GOLD }); n++; }
        SC.plantTrees(ctx, palms, [['palm', 1]], false);   // (no soft shadow under the palms: one thing fewer to draw)
        SC.plantTrees(ctx, planes, SC.TREE_MIX.city);
        for (const o of group.children) if (o.userData.treeShadows) o.userData.noProbe = true;
        ctx.treeCount = palms.length + planes.length;
    }

    // --- advertising boards on the straights, braking boards before the big stops ---
    boards(ctx, { braking: BRAKING, every: 70, gap: 0.75, maxBend: 0.004, skip: (d, side) => side > 0 && inPits(d, 40) || tight(d) || side > 0 && inZone(lap(d), CASTLE.from - 10, CASTLE.to + 10) || onStand(STANDS, L, d, side, 0) });

    return {
        setLook(look, direct) { seaFog.value.copy(seaFogColour(look, direct)); },   // (the sea's haze changes with the weather)
        update() {}
    };
}

// The picture every building's walls are drawn from: 4 bays across (it repeats sideways), and a row for each kind of
// floor. Drawn nearly white, so each building can be tinted its own colour of stone.
function paintFacades(x, W, H) {
    const B = 128, wall = '#f6f1e6', trim = '#fffaf0', line = 'rgba(120,98,66,0.34)';
    const row = (k, draw) => { for (let b = 0; b < 4; b++) { x.save(); x.translate(b * B, k * B); x.beginPath(); x.rect(0, 0, B, B); x.clip(); x.fillStyle = wall; x.fillRect(0, 0, B, B); draw(b); x.restore(); } };
    const glassFill = (u, v, w, h, lit = 0) => { const g = x.createLinearGradient(0, v, 0, v + h); g.addColorStop(0, lit ? '#77889a' : '#4d5d6c'); g.addColorStop(1, '#27313b'); x.fillStyle = g; x.fillRect(u, v, w, h); x.fillStyle = 'rgba(255,214,150,0.2)'; x.beginPath(); x.moveTo(u, v); x.lineTo(u + w * 0.6, v); x.lineTo(u, v + h * 0.7); x.fill(); };
    const course = () => { x.fillStyle = line; x.fillRect(0, B - 5, B, 5); x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(0, B - 8, B, 3); };
    const pilasters = () => { x.fillStyle = trim; x.fillRect(2, 0, 14, B); x.fillRect(B - 16, 0, 14, B); x.fillStyle = line; x.fillRect(15, 0, 2, B); x.fillRect(B - 4, 0, 2, B); };
    // 0: the ground floor: heavy blocks of stone, with a tall arched doorway or shop window
    row(0, b => {
        x.fillStyle = '#e6decd'; x.fillRect(0, 0, B, B); x.fillStyle = 'rgba(120,98,66,0.3)'; for (let v = 14; v < B; v += 19) x.fillRect(0, v, B, 2); for (let v = 0, k = 0; v < B; v += 19, k++) for (let u = k % 2 ? 0 : 21; u < B; u += 42) x.fillRect(u, v - 5, 2, 19);
        x.save(); x.beginPath(); x.moveTo(30, B - 8); x.lineTo(30, 56); x.arc(64, 56, 34, Math.PI, 0); x.lineTo(98, B - 8); x.closePath(); x.clip(); glassFill(30, 20, 68, 104, b % 2); if (b === 2) { x.fillStyle = '#5c4630'; x.fillRect(30, 56, 68, 70); } x.fillStyle = trim; x.fillRect(63, 20, 2, 104); x.fillRect(30, 56, 68, 3); x.restore();
        x.strokeStyle = trim; x.lineWidth = 6; x.beginPath(); x.moveTo(30, B - 8); x.lineTo(30, 56); x.arc(64, 56, 34, Math.PI, 0); x.lineTo(98, B - 8); x.stroke(); x.fillStyle = trim; x.fillRect(58, 16, 12, 12);
        x.fillStyle = '#b9ae98'; x.fillRect(0, B - 9, B, 9); x.fillStyle = trim; x.fillRect(0, 0, B, 6);
    });
    // 1: tall arched windows between flat columns, with a stone balcony
    row(1, b => {
        pilasters();
        x.save(); x.beginPath(); x.moveTo(38, 100); x.lineTo(38, 50); x.arc(64, 50, 26, Math.PI, 0); x.lineTo(90, 100); x.closePath(); x.clip(); glassFill(38, 22, 52, 80, b === 1); x.fillStyle = trim; x.fillRect(63, 22, 2, 80); x.fillRect(38, 52, 52, 2); x.fillRect(38, 76, 52, 2); x.restore();
        x.strokeStyle = trim; x.lineWidth = 5; x.beginPath(); x.moveTo(38, 100); x.lineTo(38, 50); x.arc(64, 50, 26, Math.PI, 0); x.lineTo(90, 100); x.stroke(); x.fillStyle = trim; x.fillRect(59, 16, 10, 12);
        x.fillStyle = trim; x.fillRect(26, 98, 76, 5); x.fillRect(26, 112, 76, 6); x.fillStyle = 'rgba(120,98,66,0.5)'; for (let u = 31; u < 100; u += 8) x.fillRect(u, 103, 3, 9);
        course();
    });
    // 2: tall windows under a little carved hood, with shutters here and there
    row(2, b => {
        pilasters(); glassFill(44, 30, 40, 76, b === 3); x.fillStyle = trim; x.fillRect(63, 30, 2, 76); x.fillRect(44, 58, 40, 2); x.fillRect(38, 24, 52, 6); x.fillRect(38, 106, 52, 5);
        x.beginPath(); x.moveTo(36, 24); x.lineTo(64, 10); x.lineTo(92, 24); x.closePath(); x.fill(); x.fillStyle = line; x.fillRect(38, 30, 52, 2);
        if (b === 2) { x.fillStyle = '#8a7a5c'; x.fillRect(44, 30, 40, 76); x.fillStyle = 'rgba(0,0,0,0.18)'; for (let v = 34; v < 106; v += 5) x.fillRect(44, v, 40, 1.5); }
        course();
    });
    // 3: the top floor: small square windows under a deep carved cornice
    row(3, b => {
        x.fillStyle = trim; x.fillRect(0, 0, B, 26); x.fillStyle = line; x.fillRect(0, 26, B, 3); x.fillRect(0, 8, B, 2); for (let u = 4; u < B; u += 12) x.fillRect(u, 13, 6, 9);
        glassFill(46, 48, 36, 52, b % 2); x.fillStyle = trim; x.fillRect(63, 48, 2, 52); x.fillRect(40, 42, 48, 6); x.fillRect(40, 100, 48, 5); x.fillRect(2, 30, 14, B); x.fillRect(B - 16, 30, 14, B); x.fillStyle = line; x.fillRect(0, B - 4, B, 4);
    });
    // 4: a modern block: bands of glass between thin pale floors
    row(4, b => {
        x.fillStyle = '#eef0f1'; x.fillRect(0, 0, B, B); glassFill(0, 14, B, 92, b % 2); x.fillStyle = '#dfe3e6'; x.fillRect(B - 4, 14, 4, 92); x.fillRect(B / 2 - 1, 14, 2, 92); x.fillStyle = '#ffffff'; x.fillRect(0, 106, B, 22); x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, 8, B, 6);
    });
    // 5: plain wall (the backs and the parts below street level)
    row(5, () => { for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(120,100,70,${0.03 + Math.random() * 0.05})`; x.fillRect(Math.random() * B, 0, 3 + Math.random() * 10, B); } x.fillStyle = 'rgba(120,100,70,0.18)'; x.fillRect(0, B - 3, B, 3); });
    // 6: the roof
    row(6, () => { x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, B, B); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let v = 0; v < B; v += 8) x.fillRect(0, v, B, 2); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; x.fillRect(Math.random() * B, Math.random() * B, 12, 8); } });
    // 7: an old town house: rough stone, one small deep window, here and there a wooden balcony or a door
    row(7, b => {
        x.fillStyle = 'rgba(120,98,66,0.2)'; for (let v = 20; v < B; v += 22) x.fillRect(0, v, B, 2); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(120,98,66,${0.04 + Math.random() * 0.08})`; x.fillRect(Math.random() * B, Math.random() * B, 10 + Math.random() * 14, 8); }
        x.fillStyle = '#2c2a28'; x.fillRect(48, 36, 30, 46); x.fillStyle = '#6a4e30'; x.fillRect(48, 36, 30, 4); x.fillRect(62, 36, 2, 46);
        if (b === 1) { x.fillStyle = '#7a5a36'; x.fillRect(34, 80, 58, 6); x.fillRect(34, 60, 58, 3); for (let u = 36; u < 92; u += 7) x.fillRect(u, 60, 2, 22); }
        if (b === 3) { x.fillStyle = '#5c4630'; x.fillRect(46, 64, 34, 64); }
        x.fillStyle = 'rgba(120,98,66,0.3)'; x.fillRect(0, 0, B, 4);
    });
}
