// Formula for Victory: what stands around Abu Dhabi's circuit, which is always raced as night falls. All made in code
// (plus the shared grandstand and pit building parts, the sand picture and the palm): a flat, sandy island under
// floodlights, with the sea along its eastern and southern shores.
// The Hotel: a long building in two rounded halves, one each side of the road, joined by a bridge that the cars drive
// underneath, and over all of it a flowing roof of glowing diamonds that slowly changes colour. The Marina: a real
// harbour of dark water cut into the island beside the last part of the lap, with a paved walkway round it, lamps along
// the water's edge, pontoons, and rows of white motor yachts. Tall floodlight masts in facing pairs all the way round;
// grandstands under white canopy roofs; a long pit building under a white roof that rises and falls like a wave; palm
// trees; a huge low dome far off to the north; a few towers full of lights across the water to the south; and a long
// bridge over the water towards them.
// The desert itself comes from desert.js, as Bahrain's and Qatar's do. The sea and The Marina are made by lowering
// whole squares of that land's grid, so every shore is a dead straight line, and one sheet of water lies under it all.
// The night is made the cheap way the other night circuits are (see jeddah-scenery.js): no extra lights; windows and
// lamps simply glow. Nothing was downloaded for this circuit, and nothing is named: every building is a plain shape.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { Geo, sweep } from '../track.js';
import { seaFogColour } from '../backdrop.js';
import { Quads, smooth, wrapD, inZone, onStand, boards, ribbon, podiumStand, shareMaterials, pitRowOptions } from './common.js';
import { desertLand, desertVerge, DesertBits, floodMasts, DESERT } from './desert.js';

const TEAL = 0x0E7C86;
// this desert's own colours (see DESERT in desert.js): pale, warm sand, and more of it left to see beyond the lights
// than in the middle of the night
const SANDS = { ...DESERT, sand: [1.06, 0.99, 0.86], dune: [1.12, 1.04, 0.86], stone: [0.92, 0.86, 0.76], dark: [0.2, 0.19, 0.27] };
// the main grandstand: [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall]. One long
// stand in five parts, opposite the pits.
const MAIN = [[5090, 1, 70, 10, 3.5], [5165, 1, 70, 10, 3.5], [5240, 1, 70, 10, 3.5], [29, 1, 70, 10, 3.5], [104, 1, 70, 10, 3.5]];
// the grandstands round the lap (the same kind of list)
const STANDS = [
    [262, -1, 60, 7, 4],                                                          // round the outside of Turn 1
    [1292, -1, 60, 7, 4],                                                         // the hairpin at Turn 5
    [1900, 1, 60, 7, 4],                                                          // half way down the Back Straight
    [2462, -1, 60, 7, 4],                                                         // the stop for Turns 6 and 7
    [3150, 1, 60, 7, 4],                                                          // the South Straight
    [3545, -1, 60, 7, 4],                                                         // round the outside of Turn 9
    [3850, 1, 70, 10, 4],                                                         // facing The Marina
    [4950, 1, 50, 7, 4]                                                           // the last corner
];
const BRAKING = [222, 1242, 2482, 4062];                                          // the big stops: Turns 1, 5, 6 and 11
const PITS = { from: 5060, to: 130, front: 25, deep: 60, sections: 5 };           // the pit building: five blocks of five garages, on the right of the Main Straight
const LANE = 4975;                                                                // where the pit lane comes out from behind the last corner's wall
// The Marina and the sea, on the map (metres, x east, z south; each is moved to the nearest line of the land's grid):
// the main basin lies between 'north' and 'south' from 'west' out to the open sea at 'sea'; a smaller arm of it
// reaches further west, to 'arm', south of 'armNorth'; and the island's southern shore is at 'shore'.
const MARINA = { west: 230, arm: 146, armNorth: 462, north: 342, south: 654, sea: 482, shore: 930 };
const WATER = -0.9, SEABED = -3, DECK = 0.22, WALK = 12.6;                         // heights of the water, of the ground under it and of the walkway; and how wide the walkway is
// The Hotel: where the middle of its bridge is on the map; half the length of the whole building (east to west); each
// half's own half-length and half-depth; how many floors, and how tall a floor is; the bridge: [half its depth, its
// underside, its top]; and the roof: how far it reaches north and south of the middle, and how high its crest is
const HOTEL = { x: 96.3, z: 400, reach: 120, half: 43, deep: 16, gap: 16.6, floors: 9, floor: 3.5, bridge: [11, 15, 25.5], roof: 31, crest: 36 };
const HUE_TIME = 34;                                                              // seconds for the roof to go once round its colours
// the dome, far off to the north: its middle on the map, its two half-widths and its height
const DOME = { x: -40, z: -1290, a: 200, b: 150, h: 48 };
// the towers across the water to the south: [x, z, width, height, kind] (kind: 0 plain, 1 stepped, 2 with a spire, 3 with a crown of light)
const CITY = [[-420, 1420, 30, 110, 0], [-330, 1500, 36, 170, 3], [-240, 1400, 28, 95, 1], [-130, 1520, 38, 210, 2], [-30, 1430, 32, 140, 3], [70, 1540, 40, 180, 1],
              [330, 1420, 30, 120, 0], [430, 1510, 36, 160, 2], [520, 1410, 28, 100, 3]];
const SPAN = { x: 205, wide: 13, top: 10 };                                       // the bridge over the water to the south: where it is, how wide, how high its deck
const VERGE = 2;

export function abudhabiScenery(ctx) {
    const { T, group } = ctx, { samples, N, trackLen: L } = T, dens = ctx.quality.density;
    const at = d => T.sampleAt(d), wallOf = (s, side) => side > 0 ? s.wl : s.wr, R = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)];
    const spot = (d, side, out) => { const p = T.pathAt(d, side * out, 0); return { x: p.x, y: p.y, z: p.z, heading: p.heading + (side > 0 ? Math.PI : 0) }; };
    const noUv = () => [0, 0, 0, 0];
    const props = new Quads(true), glow = new Quads(true), shine = new Quads(true);   // (props: plain-coloured things, lit like everything else; glow: things that shine; shine: the lamps' light lying on the water)
    PITS.groups = [L - 176, L - 126, L - 76, L - 26, 24];
    const ALL = [...MAIN, ...STANDS];
    const standAt = (d, side) => ALL.find(([sd, ss, len]) => ss === side && Math.abs(wrapD(d - sd, L)) < len / 2 + 10);
    // (a number generator of its own for the far buildings, so that the same ones stand there in every race)
    let seed = 71400; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    // =================================================================
    //  THE ISLAND (see desert.js): the land, the verge beside the road; then the sea and The Marina cut into it
    // =================================================================
    // how far beyond its wall the ground beside the road is kept level with it: further behind the grandstands, and
    // right across the paddock
    const flatBeyond = (s, side) => {
        if (side < 0 && inZone(s.d, PITS.from, PITS.to)) return Math.max(VERGE + 17, PITS.deep - s.wr + 17);
        const st = standAt(s.d, side); return st ? st[4] + st[3] * 0.9 + 18 : VERGE + 17;
    };
    const CELL = 12;
    const land = desertLand(ctx, { cell: CELL, verge: VERGE, flatBeyond, colours: SANDS, cover: 0.08, dunes: 3.2, dunesFrom: [80, 240], wind: 0.9, reach: [60, 280], tile: 10 });
    const { ground, beside } = land, box = land.box;
    desertVerge(ctx, { verge: VERGE, tint: 0xfff2dc });
    // the grid's own lines: every shore is one of them
    const gnx = Math.round((box.x1 - box.x0) / CELL), gnz = Math.round((box.z1 - box.z0) / CELL), gi = x => Math.round((x - box.x0) / CELL), gj = z => Math.round((z - box.z0) / CELL);
    const IB = gi(MARINA.west), IA = gi(MARINA.arm), IS = gi(MARINA.sea), JN = gj(MARINA.north), JL = gj(MARINA.armNorth), JS = gj(MARINA.south), JC = gj(MARINA.shore);
    const XB = box.x0 + IB * CELL, XA = box.x0 + IA * CELL, XS = box.x0 + IS * CELL, ZN = box.z0 + JN * CELL, ZL = box.z0 + JL * CELL, ZS = box.z0 + JS * CELL, ZC = box.z0 + JC * CELL;
    // which corners of the grid are under water: the open sea to the east, the strait to the south (with the
    // mainland's shore left along the grid's southern edge), the main basin, and its arm
    const wet = (i, j) => j <= gnz - 3 && (i >= IS || j >= JC || (i >= IB && j >= JN && j <= JS) || (i >= IA && j >= JL && j <= JS));
    // is a spot on the water, or within 'pad' metres of it?
    const isWater = (x, z, pad = 0) => x > XS - pad || z > ZC - pad || (x > XB - pad && z > ZN - pad && z < ZS + pad) || (x > XA - pad && z > ZL - pad && z < ZS + pad);
    let seaFog = { value: new THREE.Color(0x2a2c40) };
    {
        const g = land.mesh.geometry, P = g.attributes.position, C = g.attributes.color, W1 = gnx + 1;
        for (let j = 0; j <= gnz; j++) for (let i = 0; i <= gnx; i++) if (wet(i, j)) { const k = j * W1 + i; P.setY(k, SEABED); C.setXYZ(k, 0.16, 0.16, 0.17); }
        g.computeVertexNormals(); land.mesh.userData.grid = [gnx, gnz];   // (the grid's size, for the test that the land is never above the road)
        // (beyond the grid the land carries on at the height of the grid's edge: where that edge is under water, so is it)
        const far = group.children.find(o => o.name === 'desertFar'), zLand = box.z1 - 3 * CELL + 0.01;
        if (far) { const F = far.geometry.attributes.position; for (let k = 0; k < F.count; k++) { const x = F.getX(k), z = F.getZ(k); if (z <= zLand && (x >= XS - 0.01 || (z >= ZC - 0.01 && x <= box.x0 + 0.01))) F.setY(k, SEABED); } F.needsUpdate = true; far.geometry.computeVertexNormals(); }
        // the water: dark and glassy, fading into its own colour far out (not the glow of the sky), as at Jeddah
        const wx = 9000, wz = 9000;
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(wx, wz), new THREE.MeshStandardMaterial({ color: 0x12283a, roughness: 0.2, metalness: 0.4, map: SC.canvasTex(256, 256, (x, w, h) => {
            x.fillStyle = '#9fb4c0'; x.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) { const u = Math.random() * w, v = Math.random() * h, l = 6 + Math.random() * 22; x.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.24)' : 'rgba(20,40,60,0.22)'; x.lineWidth = 1; x.beginPath(); x.moveTo(u, v); x.lineTo(u + l, v + (Math.random() - 0.5) * 2); x.stroke(); }
        }) }));
        sea.material.map.repeat.set(wx / 9, wz / 9);
        sea.rotation.x = -Math.PI / 2; sea.position.set((box.x0 + box.x1) / 2, WATER, (box.z0 + box.z1) / 2); sea.name = 'sea'; sea.userData.always = true; sea.userData.noProbe = true; sea.raycast = () => {}; group.add(sea);
        sea.material.onBeforeCompile = sh => {
            sh.uniforms.seaFog = seaFog;
            sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\nuniform vec3 seaFog;')
                .replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor.rgb = mix( gl_FragColor.rgb, seaFog, smoothstep( fogNear, fogFar, vFogDepth ) );\n#endif');
        };
    }

    // A white roof that rises and falls like a wave, with a line of light along the edge nearest the road (as Qatar's).
    // from, len: where it starts round the lap and how long it is; side; near, far: how far its two long edges are from
    // the middle of the road; hNear, hFar: how high each edge is; wave, every: how high the waves are and how long;
    // dip: how far each end sweeps down; posts: how far out its columns stand.
    const waveRoof = ({ from, len, side, near, far, hNear, hFar, wave = 2.2, every = 70, phase = 0, dip = 6, posts = [] }) => {
        const n = Math.round(len / 5), y0 = at(from + len / 2).p.y, white = [0.97, 0.97, 0.95], light = [1.9, 1.85, 1.7];
        const end = u => dip * (1 - smooth(0, 34, Math.min(u, len - u))) ** 2;
        const curve = (u, t) => hNear + (hFar - hNear) * t + wave * Math.sin(u / every * 6.2832 + phase + t * 1.1) + 1.1 * Math.sin(t * Math.PI) - end(u);
        const H = (u, t) => t < 0.5 ? curve(u, 0) + (curve(u, 0.5) - curve(u, 0)) * t * 2 : curve(u, 0.5) + (curve(u, 1) - curve(u, 0.5)) * (t * 2 - 1);
        const pt = (u, t, lift = 0) => { const p = T.pathAt(from + u, side * (near + (far - near) * t), 0); return [p.x, y0 + H(u, t) + lift, p.z]; };
        for (let i = 0; i < n; i++) {
            const u0 = i * len / n, u1 = (i + 1) * len / n;
            for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) {
                const k = 0.84 + 0.16 * Math.cos((u0 + u1) / 2 / every * 6.2832 + phase + t0 * 1.1 + 0.6) - (t0 ? 0.05 : 0);
                props.add(pt(u0, t0), pt(u1, t0), pt(u0, t1), pt(u1, t1), undefined, white.map(v => v * k));
                glow.add(pt(u0, t0, -0.07), pt(u1, t0, -0.07), pt(u0, t1, -0.07), pt(u1, t1, -0.07), undefined, [0.6 * k, 0.6 * k, 0.63 * k]);
            }
            glow.add(pt(u0, 0, -0.5), pt(u1, 0, -0.5), pt(u0, 0, 0.02), pt(u1, 0, 0.02), undefined, light);
            props.add(pt(u0, 1, -0.5), pt(u1, 1, -0.5), pt(u0, 1), pt(u1, 1), undefined, white.map(v => v * 0.7));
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
        // the pit lane from the map: from where it comes out behind the last corner's wall, all along the Main Straight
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
        const pod = podiumStand('ABU DHABI', ['#EF3340', '#00843D', '#f4f4f0', '#111111']);
        SC.placeBeside(ctx, pod, -9, -PITS.front); group.add(SC.mergeStatic([pod]));
        // the wave roof over the whole building, from well before it to well after, reaching out over the pit lane
        waveRoof({ from: L - 232, len: 312, side: -1, near: PITS.front - 6, far: PITS.front + 19, hNear: 19.5, hFar: 15.5, wave: 2.3, every: 78, phase: 0.4, dip: 9, posts: [PITS.front - 3.4, PITS.front + 17.5] });
    }
    // The grandstands: each without the usual steel roof, on a concrete footing, with a wall along the back and a
    // white canopy over it: a curved wing held up from behind, with a line of light along its front edge. Stands
    // near each other round the lap are baked together and drawn as one.
    {
        const made = [], white = [0.97, 0.97, 0.95];
        for (const [d, side, len, rows, gap] of ALL) {
            const s = at(d), lat = side * (wallOf(s, side) + gap), st = SC.grandstand(ctx, d, lat, len, rows, TEAL, false);
            st.userData.far = 1000; st.userData.noProbe = true; made.push({ st, d });
            // (the stand's own measurements: x along the track, z away from the road, from its front wall)
            const p = T.pathAt(d, lat, 0), hd = p.heading + (lat > 0 ? Math.PI : 0), c = Math.cos(hd), sn = Math.sin(hd), P = (lx, y, lz) => [p.x + lx * c + lz * sn, p.y + y, p.z - lx * sn + lz * c];
            const Rw = rows >= 9 ? 10 : 7, deep = Rw * 0.85 + 1.2, back = 1.6 + Rw * 0.42 + 1.1, half = len / 2 + 2.6;
            const foot = P(0, 0, deep / 2); props.box(foot[0], foot[2], hd, len + 0.8, deep + 0.6, p.y - 4, p.y - 0.02, noUv, [0.63, 0.63, 0.64], false);
            const wall = P(0, 0, deep + 0.3); props.box(wall[0], wall[2], hd, len + 0.6, 0.35, p.y - 3, p.y + back + 0.2, noUv, [0.88, 0.87, 0.84], true, [0.62, 1, 0.85]);
            // the canopy, in three strips from its high front edge to its low back edge
            const prof = [[-2.2, back + 8.2], [deep * 0.32, back + 7.3], [deep * 0.7, back + 5.4], [deep + 1.7, back + 2.7]];
            for (let k = 0; k < 3; k++) {
                const [za, ya] = prof[k], [zb, yb] = prof[k + 1], tone = [1, 0.93, 0.84][k];
                props.add(P(-half, ya, za), P(half, ya, za), P(-half, yb, zb), P(half, yb, zb), undefined, white.map(v => v * tone));
                glow.add(P(-half, ya - 0.08, za), P(half, ya - 0.08, za), P(-half, yb - 0.08, zb), P(half, yb - 0.08, zb), undefined, [0.56 * tone, 0.56 * tone, 0.6 * tone]);   // (its underside, pale in the light that comes up off the road)
            }
            glow.add(P(-half, prof[0][1] - 0.5, prof[0][0]), P(half, prof[0][1] - 0.5, prof[0][0]), P(-half, prof[0][1] + 0.02, prof[0][0]), P(half, prof[0][1] + 0.02, prof[0][0]), undefined, [1.9, 1.85, 1.7]);
            props.add(P(-half, prof[3][1] - 0.5, prof[3][0]), P(half, prof[3][1] - 0.5, prof[3][0]), P(-half, prof[3][1], prof[3][0]), P(half, prof[3][1], prof[3][0]), undefined, white.map(v => v * 0.7));
            for (let lx = -len / 2 + 5; lx <= len / 2 - 4.9; lx += 10) {
                // a slim white post behind the back wall, and a strut from it up to the canopy's middle
                const q = P(lx, 0, deep + 1.1); props.box(q[0], q[2], hd, 0.4, 0.4, p.y - 3, p.y + prof[3][1] + 0.4, noUv, [0.9, 0.9, 0.88], false, [0.8, 1, 0.85]);
                const w = 0.16; props.add(P(lx - w, prof[3][1] - 0.2, deep + 1.1), P(lx + w, prof[3][1] - 0.2, deep + 1.1), P(lx - w, prof[1][1] - 0.1, prof[1][0]), P(lx + w, prof[1][1] - 0.1, prof[1][0]), undefined, [0.86, 0.86, 0.84]);
            }
        }
        while (made.length) {
            const first = made.shift(), near = [first.st];
            for (let i = made.length - 1; i >= 0; i--) if (Math.abs(wrapD(made[i].d - first.d, L)) < 420) near.push(made.splice(i, 1)[0].st);
            const m = SC.mergeStatic(near); m.name = 'stands'; group.add(m);
        }
        ctx.standList = ALL;   // (the sponsors' banners want to know where every stand is: see dressing.js)
    }

    const built = [];   // (where the buildings are: [x, z, how far to keep everything else away])
    // the paddock, behind the garages: the teams' trucks, and a row of low white buildings with glass fronts
    {
        const cols = [[0.95, 0.95, 0.95], [0.12, 0.23, 0.54], [0.88, 0.1, 0.1], [0.16, 0.18, 0.22], [1, 0.7, 0], [0, 0.66, 0.42]];
        for (let d = L - 200; d < L + 45; d += R(12, 17)) { const p = spot(d, -1, PITS.front + 14.3 + 9 + R(-1, 1)); props.box(p.x, p.z, p.heading, 7, 9, p.y - 0.6, p.y + 3.2, noUv, pick(cols)); }
        for (let d = L - 205; d < L + 50; d += 32) {
            const w = R(22, 27), dp = R(9, 12), tall = pick([4.4, 4.4, 7.8]), p = spot(d, -1, PITS.deep + 8 + dp / 2), c = Math.cos(p.heading), sn = Math.sin(p.heading), y = Math.min(at(d - 12).p.y, at(d + 12).p.y);
            props.box(p.x, p.z, p.heading, w, dp, y - 3, y + tall, noUv, [0.93, 0.93, 0.91], true, [0.7, 1, 0.85]);
            for (let fl = 0; fl < Math.round(tall / 3.6); fl++) { const lz = -dp / 2 - 0.06, P = (a, yy) => [p.x + a * c + lz * sn, y + yy, p.z - a * sn + lz * c], y0 = 0.9 + fl * 3.5, k = R(0.8, 1.15); glow.add(P(-w / 2 + 1.2, y0), P(w / 2 - 1.2, y0), P(-w / 2 + 1.2, y0 + 2.2), P(w / 2 - 1.2, y0 + 2.2), undefined, [1.25 * k, 1.05 * k, 0.75 * k]); }
            built.push([p.x, p.z, w / 2 + 5]);
        }
    }

    // =================================================================
    //  THE HOTEL: two long halves with rounded ends, one each side of the road, every floor a band of dark glass with
    //  warm light in most of its windows; a bridge of three floors between them, high over the road; and over the whole
    //  of it a flowing roof of glowing diamonds (one picture, drawn here, repeated over a curved sheet) whose colour
    //  slowly goes round. Nothing is written on it anywhere.
    // =================================================================
    let roof = null;
    const hotelIn = (x, z, pad = 0) => Math.abs(x - HOTEL.x) < HOTEL.reach + pad && Math.abs(z - HOTEL.z) < HOTEL.roof + pad;
    {
        const H = HOTEL, tall = H.floors * H.floor, dark = [0.07, 0.085, 0.12], pale = [0.8, 0.81, 0.83], SEG = 28;
        const y0 = roadY(H.x, H.z);
        for (const e of [-1, 1]) {
            const cx = H.x + e * (H.gap + H.half), cz = H.z;
            // (a rounded rectangle: the same shape at every floor)
            const ring = (grow, y) => Array.from({ length: SEG }, (_, k) => { const a = k / SEG * 6.2832, ca = Math.cos(a), sa = Math.sin(a); return [cx + Math.sign(ca) * Math.abs(ca) ** 0.5 * (H.half + grow), y, cz + Math.sign(sa) * Math.abs(sa) ** 0.62 * (H.deep + grow)]; });
            const foot = ring(0, y0 - 3), top = ring(0, y0 + tall), slab = ring(0.5, y0 + tall), slabTop = ring(0.5, y0 + tall + 0.7);
            for (let k = 0; k < SEG; k++) {
                const j = (k + 1) % SEG, face = 0.82 + 0.18 * Math.cos(k / SEG * 6.2832 - 0.8);
                props.add(foot[j], foot[k], top[j], top[k], undefined, [dark.map(v => v * 0.8 * face), dark.map(v => v * 0.8 * face), dark.map(v => v * face), dark.map(v => v * face)]);
                props.add(slab[j], slab[k], slabTop[j], slabTop[k], undefined, pale.map(v => v * face));
                props.add(slabTop[k], slabTop[j], [cx, y0 + tall + 0.7, cz], [cx, y0 + tall + 0.7, cz], undefined, [0.3, 0.3, 0.32]);
                // a pale band at every floor, and between the bands the windows: most of them lit, each a little different
                for (let f = 0; f < H.floors; f++) {
                    const ya = y0 + f * H.floor, a = ring(0.14, ya), b = ring(0.14, ya + 0.55);
                    props.add(a[j], a[k], b[j], b[k], undefined, pale.map(v => v * face * 0.92));
                    if (f === 0) { const g0 = ring(0.2, ya + 0.7), g1 = ring(0.2, ya + 3.3); glow.add(g0[j], g0[k], g1[j], g1[k], undefined, [1.35, 1.12, 0.74]); continue; }   // (the ground floor: the lobby, all lit)
                    const g0 = ring(0.2, ya + 1.0), g1 = ring(0.2, ya + 2.9), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1], p[2] + (q[2] - p[2]) * t];
                    for (let m = 0; m < 3; m++) {
                        if (rnd() < 0.3) continue;
                        const lit = 0.55 + rnd() * 0.55, colr = rnd() < 0.8 ? [1.3 * lit, 1.02 * lit, 0.62 * lit] : [0.86 * lit, 1.0 * lit, 1.2 * lit], t0 = 0.06 + m * 0.31, t1 = t0 + 0.26;
                        glow.add(mix(g0[j], g0[k], t0), mix(g0[j], g0[k], t1), mix(g1[j], g1[k], t0), mix(g1[j], g1[k], t1), undefined, colr);
                    }
                }
            }
        }
        // the bridge: three floors of glass between the two halves, its pale underside 15 m above the road, with rows
        // of small lamps in it that light the road underneath
        const [bd, under, over] = H.bridge, bw = H.gap + 3;
        props.box(H.x, H.z, 0, bw * 2, bd * 2, y0 + under, y0 + over, noUv, dark, true, [0.8, 1, 0.9]);
        props.add([H.x - bw, y0 + under, H.z - bd], [H.x + bw, y0 + under, H.z - bd], [H.x - bw, y0 + under, H.z + bd], [H.x + bw, y0 + under, H.z + bd], undefined, [0.62, 0.63, 0.66]);
        for (const e of [-1, 1]) {
            const z = H.z + e * (bd + 0.08);
            for (let f = 0; f < 3; f++) {
                const ya = y0 + under + f * 3.5;
                props.add([H.x - bw, ya, z], [H.x + bw, ya, z], [H.x - bw, ya + 0.55, z], [H.x + bw, ya + 0.55, z], undefined, pale.map(v => v * 0.9));
                for (let k = 0; k < 8; k++) { if (rnd() < 0.15) continue; const xa = H.x - bw + 0.5 + k * (bw * 2 - 1) / 8 + 0.25, xb = xa + (bw * 2 - 1) / 8 - 0.5, lit = 0.7 + rnd() * 0.5; glow.add([xa, ya + 1.0, z + e * 0.04], [xb, ya + 1.0, z + e * 0.04], [xa, ya + 2.9, z + e * 0.04], [xb, ya + 2.9, z + e * 0.04], undefined, [1.3 * lit, 1.04 * lit, 0.64 * lit]); }
            }
        }
        for (let ix = -2; ix <= 2; ix++) for (const iz of [-6, 0, 6]) { const x = H.x + ix * 6.2, z = H.z + iz; glow.add([x - 0.7, y0 + under - 0.06, z - 0.7], [x + 0.7, y0 + under - 0.06, z - 0.7], [x - 0.7, y0 + under - 0.06, z + 0.7], [x + 0.7, y0 + under - 0.06, z + 0.7], undefined, [1.9, 1.8, 1.55]); }
        built.push([H.x - H.gap - H.half, H.z, H.half + 10], [H.x + H.gap + H.half, H.z, H.half + 10]);

        // The roof: a sheet from one end of the building to the other, highest along its middle and over each half,
        // drooping at its long edges and its two ends, and lifted well clear of the road where it crosses it.
        const q = new Quads(), NU = 60, NV = 12, len = H.reach * 2;
        const pt = (iu, iv) => {
            const u = iu / NU, v = iv / NV, e = Math.abs(2 * u - 1) ** 5, over = Math.exp(-(((u - 0.5) / 0.095) ** 2));
            const crest = H.crest + 2.2 * Math.cos(12.566 * (u - 0.25)) - 17 * e, edge = 11.5 + 9 * over - 3 * e, halfW = H.roof * (1 - 0.3 * Math.abs(2 * u - 1) ** 4);
            const y = edge + (crest - edge) * (1 - Math.abs(2 * v - 1) ** 2.4) + 0.9 * Math.sin(u * 19 + v * 4.4);
            return [H.x - H.reach + u * len, y0 + y, H.z + (2 * v - 1) * halfW];
        };
        for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) { const u0 = iu / NU * len / 28, u1 = (iu + 1) / NU * len / 28, v0 = iv / NV * 2.75, v1 = (iv + 1) / NV * 2.75; q.add(pt(iu, iv), pt(iu + 1, iv), pt(iu, iv + 1), pt(iu + 1, iv + 1), [u0, v0, u1, v0, u0, v1, u1, v1]); }
        // the picture: eight diamonds each way; the bars between them bright, each diamond a pane lit a little more or
        // less than the next, and a few left out so that the building shows through
        const tex = SC.canvasTex(256, 256, (x, w) => {
            x.clearRect(0, 0, w, w);
            const s = w / 8;
            for (let a = -1; a <= 8; a++) for (let b = -1; b <= 16; b++) {
                const cx = (a + (b % 2 ? 0.5 : 0)) * s + s / 2, cy = b * s / 2, v = Math.random(); if (v < 0.1) continue;
                const l = Math.round(70 + 150 * v * v); x.fillStyle = `rgb(${l},${l},${l})`;
                x.beginPath(); x.moveTo(cx, cy - s / 2 + 2); x.lineTo(cx + s / 2 - 2, cy); x.lineTo(cx, cy + s / 2 - 2); x.lineTo(cx - s / 2 + 2, cy); x.closePath(); x.fill();
            }
            x.strokeStyle = '#ffffff'; x.lineWidth = 3.2;
            for (let k = -8; k <= 16; k++) { x.beginPath(); x.moveTo(k * s, 0); x.lineTo(k * s + w, w); x.stroke(); x.beginPath(); x.moveTo(k * s, 0); x.lineTo(k * s - w, w); x.stroke(); }
        });
        roof = q.mesh(new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
        roof.name = 'hotelRoof'; roof.userData.always = true; roof.userData.noProbe = true; roof.raycast = () => {}; group.add(roof);
        ctx.hotelClear = under;
    }
    // the roof's colour, a given number of seconds into the race: once round the colours every HUE_TIME seconds
    const tint = new THREE.Color(); let clock = 0;
    const hue = () => { roof.material.color.copy(tint.setHSL((0.52 + clock / HUE_TIME) % 1, 0.86, 0.56)).multiplyScalar(1.5); };
    hue();

    // =================================================================
    //  THE MARINA: a paved walkway along every shore of the basin, with a lamp every few metres at the water's edge
    //  and its light lying on the water; pontoons reaching out across the basin; and white motor yachts moored along
    //  them and along the quays, with a few more at anchor out in the sea
    // =================================================================
    {
        const paving = [0.8, 0.77, 0.7], timber = [0.56, 0.5, 0.42], WHITE = [0.95, 0.95, 0.94], GLASS = [0.08, 0.1, 0.14], dim = (c, k) => c.map(v => v * k);
        const stripes = [[0.1, 0.2, 0.46], [0.08, 0.42, 0.5], [0.62, 0.1, 0.12], [0.12, 0.14, 0.18], [0.85, 0.56, 0.1]];
        // the walkway: five flat slabs, which also cover the sloping squares of land between the island and the seabed
        const slab = (xa, xb, za, zb) => props.box((xa + xb) / 2, (za + zb) / 2, 0, xb - xa, zb - za, SEABED, DECK, noUv, paving, true, [0.5, 1, 0.92]);
        slab(XB - WALK, XS, ZN - WALK, ZN); slab(XB - WALK, XB, ZN, ZL - WALK); slab(XA - WALK, XB, ZL - WALK, ZL); slab(XA - WALK, XA, ZL, ZS + WALK); slab(XA, XS, ZS, ZS + WALK);
        // a lamp at the water's edge: a slim post, a warm lamp, and its light on the water, reaching (ox, oz) away
        const lamp = (x, z, ox, oz, tall = 4.4) => {
            props.box(x, z, 0, 0.16, 0.16, DECK, DECK + tall, noUv, [0.3, 0.3, 0.33], false);
            glow.box(x, z, 0, 0.6, 0.6, DECK + tall, DECK + tall + 0.34, noUv, [2.1, 1.75, 1.1]);
            const px = -oz, pz = ox, y = WATER + 0.04, n = Math.hypot(ox, oz) || 1, a = [x + ox * 0.08, y, z + oz * 0.08], b = [x + ox, y, z + oz], w0 = 0.5 / n, w1 = 1.1 / n;
            shine.add([a[0] - px * w0, y, a[2] - pz * w0], [a[0] + px * w0, y, a[2] + pz * w0], [b[0] - px * w1, y, b[2] - pz * w1], [b[0] + px * w1, y, b[2] + pz * w1], undefined, [[0.2, 0.16, 0.1], [0.2, 0.16, 0.1], [0, 0, 0], [0, 0, 0]]);
        };
        const every = 15 / Math.min(1, dens / 0.75);
        for (let x = XB - 6; x < XS - 4; x += every) lamp(x, ZN - 0.7, 0, 15);
        for (let z = ZN + 8; z < ZL - WALK; z += every) lamp(XB - 0.7, z, 15, 0);
        for (let x = XA - 4; x < XB - 8; x += every) lamp(x, ZL - 0.7, 0, 15);
        for (let z = ZL + 8; z < ZS; z += every) lamp(XA - 0.7, z, 15, 0);
        for (let x = XA + 6; x < XS - 4; x += every) lamp(x, ZS + 0.7, 0, -15);
        // A motor yacht: a white hull with a band of colour low down and a pointed bow, a cabin with a band of lit
        // windows, on the bigger ones a second cabin on top, a short mast with a white lamp, and the glow of its windows
        // on the water. 'hd': which way its bow points.
        let yachts = 0;
        const yacht = (x, z, hd, len) => {
            const beam = len * 0.27, c = Math.cos(hd), s = Math.sin(hd), P = (a, b, y) => [x + a * c + b * s, y, z - a * s + b * c], O = a => [x + a * c, z - a * s], G0 = WATER - 0.15, hk = Math.max(1, Math.min(2, len / 14)), ch = 1.8 * hk;   // (a longer yacht is a taller one)
            const hl = len * 0.8, back = -len / 2, front = back + hl, deck = G0 + 2.1 * hk, mid = O(back + hl / 2), stripe = pick(stripes), cl = len * 0.42, cab = O(back + hl * 0.46), lit = R(0.75, 1.15), lights = Math.random() < 0.8 ? [1.35 * lit, 1.1 * lit, 0.68 * lit] : GLASS;
            props.box(mid[0], mid[1], hd, hl, beam, G0, G0 + 0.8 * hk, noUv, stripe, false, [0.8, 1, 0.9]);
            props.box(mid[0], mid[1], hd, hl, beam, G0 + 0.8 * hk, deck, noUv, WHITE, true, [0.88, 1, 0.9]);
            const tip = P(len / 2, 0, deck), keel = P(len / 2 - 1.7, 0, G0);
            for (const sd of [1, -1]) props.add(P(front, sd * beam / 2, G0), keel, P(front, sd * beam / 2, deck), tip, undefined, sd > 0 ? WHITE : dim(WHITE, 0.88));
            props.add(P(front, -beam / 2, deck), P(front, beam / 2, deck), tip, tip, undefined, WHITE);
            props.box(cab[0], cab[1], hd, cl, beam * 0.74, deck, deck + ch, noUv, WHITE, true, [0.9, 1, 0.92]);
            (lights === GLASS ? props : glow).box(cab[0], cab[1], hd, cl + 0.12, beam * 0.74 + 0.12, deck + ch * 0.36, deck + ch * 0.75, noUv, lights, false);
            // (a sloping dark windscreen down the front of the cabin, and a sloping white back to it, so that from any side it is a boat and not a block)
            { const ac = back + hl * 0.46, cf = ac + cl / 2, cr = ac - cl / 2, w = beam * 0.37;
                props.add(P(cf + 1.6, -w, deck), P(cf + 1.6, w, deck), P(cf, -w, deck + ch), P(cf, w, deck + ch), undefined, GLASS);
                for (const sd of [1, -1]) props.add(P(cf, sd * w, deck), P(cf + 1.6, sd * w, deck), P(cf, sd * w, deck + ch), P(cf + 1.6, sd * w, deck), undefined, dim(WHITE, 0.9));
                props.add(P(cr - 1.3, w, deck), P(cr - 1.3, -w, deck), P(cr, w, deck + ch), P(cr, -w, deck + ch), undefined, dim(WHITE, 0.86));
                for (const sd of [1, -1]) props.add(P(cr - 1.3, sd * w, deck), P(cr, sd * w, deck), P(cr - 1.3, sd * w, deck), P(cr, sd * w, deck + ch), undefined, dim(WHITE, 0.9));
            }
            let top = deck + ch; const uh = 1.25 * hk;
            if (len > 15) { const up = O(back + hl * 0.4); props.box(up[0], up[1], hd, cl * 0.56, beam * 0.6, top, top + uh, noUv, WHITE, true, [0.9, 1, 0.92]); (lights === GLASS ? props : glow).box(up[0], up[1], hd, cl * 0.56 + 0.12, beam * 0.6 + 0.12, top + uh * 0.36, top + uh * 0.76, noUv, lights, false); top += uh; }
            props.box(cab[0], cab[1], hd, 0.16, 0.16, top, top + 3.2, noUv, [0.84, 0.84, 0.86], false);
            glow.box(cab[0], cab[1], hd, 0.34, 0.34, top + 3.2, top + 3.5, noUv, [2.2, 2.2, 2.0]);
            if (lights !== GLASS) for (const sd of [1, -1]) { const y = WATER + 0.04, e = beam / 2 + 0.2, f = beam / 2 + 5; shine.add(P(-cl * 0.5, sd * e, y), P(cl * 0.5, sd * e, y), P(-cl * 0.7, sd * f, y), P(cl * 0.7, sd * f, y), undefined, [[0.13, 0.1, 0.06], [0.13, 0.1, 0.06], [0, 0, 0], [0, 0, 0]]); }
            yachts++;
        };
        const berth = 8.2 / Math.min(1, dens / 0.75), UP = Math.PI / 2, DOWN = -Math.PI / 2;
        // the pontoons: floating walkways out from the main basin's western quay, a yacht moored every few metres down
        // each side, its stern to the pontoon; a small lamp every so often, and a bigger yacht across the far end
        const reach = Math.min(170, XS - XB - 70);
        for (let z = ZN + 28; z < ZS - 60; z += 46) {
            props.box(XB + reach / 2, z, 0, reach, 2.6, WATER - 0.4, WATER + 0.55, noUv, timber, true, [0.6, 1, 0.9]);
            for (let x = XB + 9; x < XB + reach - 4; x += berth) for (const e of [-1, 1]) { if (Math.random() < 0.1) continue; const len = R(11, 18.5); yacht(x + R(-0.4, 0.4), z + e * (1.5 + len / 2), e < 0 ? UP : DOWN, len); }
            for (let x = XB + 20; x < XB + reach; x += 36) { props.box(x, z, 0, 0.14, 0.14, WATER + 0.55, WATER + 1.7, noUv, [0.3, 0.3, 0.33], false); glow.box(x, z, 0, 0.42, 0.42, WATER + 1.7, WATER + 2.0, noUv, [1.9, 1.6, 1.0]); }
            if (Math.random() < 0.7) yacht(XB + reach + 9, z + R(-3, 3), Math.random() < 0.5 ? UP : DOWN, R(22, 27));
        }
        // the arm: yachts stern to its western quay; and along the southern quay, nearest the road, stern to the walkway
        for (let z = ZL + 9; z < ZS - 24; z += berth) { if (Math.random() < 0.08) continue; const len = R(12, 19); yacht(XA + 1.2 + len / 2, z, 0, len); }
        for (let x = XA + 30; x < XS - 34;) { const len = R(17, 30), wide = len * 0.27 + 3.2 / Math.min(1, dens / 0.75); if (Math.random() > 0.06) yacht(x + wide / 2, ZS - 1.2 - len / 2, UP, len); x += wide; }   // (the biggest yachts are here, where they are seen from the road)
        // a few big ones at anchor: out in the basin's mouth, and off the island's eastern and southern shores
        for (const [x, z, hd, len] of [[XS + 60, ZN + 70, 0.4, 30], [XS + 130, ZS - 90, 2.6, 34], [XS + 90, ZS + 130, 1.2, 28], [XS + 150, ZN - 160, -0.5, 30], [XS - 60, ZN + 150, 0.2, 26], [150, ZC + 80, 0.3, 32], [-240, ZC + 120, 2.9, 28]]) yacht(x, z, hd, len);
        ctx.yachts = yachts;
    }

    // =================================================================
    //  THE FLOODLIGHTS (see desert.js): a pair of tall masts facing each other across the road every 60 m, each with a
    //  long rack of lamps, and the light they throw on the road
    // =================================================================
    const inPits = (d, side) => side < 0 && inZone(d, PITS.from - 30, PITS.to + 40), byLane = (d, side) => side < 0 && inZone(d, LANE - 15, PITS.to + 70);
    const byHotel = d => inZone(d, 4352, 4436);
    const masts = floodMasts(ctx, { props, glow, both: true, every: 60, height: 24, wide: 7.2, rows: 2, strength: 0.56, place: (d, side) => {
        if (inPits(d, side) || byHotel(d)) return null;                                                               // (never in the paddock, where the roof's own lamps light it, nor under The Hotel)
        if (byLane(d, side)) return 13;                                                                               // (beyond the pit lane)
        const st = standAt(d, side); if (st) return st[4] + (st[3] >= 9 ? 10 : 7) * 0.9 + 6.4;                         // (behind a grandstand, and taller)
        return Math.abs(at(d).ks) > 0.012 && Math.sign(at(d).ks) === side ? null : 2.6;                               // (not on the inside of a tight corner, where there is no room)
    } });
    for (const [, , x, z] of masts) built.push([x, z, 2.5]);

    // --- advertising and braking boards ---
    boards(ctx, { braking: BRAKING, skip: (d, side) => byLane(d, side) || byHotel(d) || (side < 0 && inZone(d, 3752, 3950)) || onStand(ALL, L, d, side, 0) || masts.some(([md, ms]) => ms === side && Math.abs(wrapD(d - md, L)) < 7) });

    // =================================================================
    //  FAR OFF: the dome to the north; the towers across the water to the south; and the bridge towards them
    // =================================================================
    {
        // the dome: huge and low, a pale shell in rings, a band of soft light round its foot and a lamp on top
        const D = DOME, y = ground(Math.max(box.x0 + 1, Math.min(box.x1 - 1, D.x)), box.z0 + 1) - 5, SEG = 36, RINGS = 6, shell = [0.5, 0.56, 0.66];
        const P = (k, r) => { const a = k / SEG * 6.2832, t = r / RINGS * 1.5708; return [D.x + Math.cos(a) * D.a * Math.cos(t), y + D.h * Math.sin(t) + (r ? 5 : 0), D.z + Math.sin(a) * D.b * Math.cos(t)]; };
        for (let k = 0; k < SEG; k++) {
            const face = 0.8 + 0.2 * Math.cos(k / SEG * 6.2832 - 1.2);
            for (let r = 0; r < RINGS; r++) { const lo = shell.map(v => v * face * (0.5 + 0.5 * r / RINGS)), hi = shell.map(v => v * face * (0.5 + 0.5 * (r + 1) / RINGS)); props.add(P(k + 1, r), P(k, r), P(k + 1, r + 1), P(k, r + 1), undefined, [lo, lo, hi, hi]); }
            const a = P(k, 0), b = P(k + 1, 0); glow.add([b[0], y + 5, b[2]], [a[0], y + 5, a[2]], [b[0], y + 8.5, b[2]], [a[0], y + 8.5, a[2]], undefined, [0.62, 0.95, 1.1]);
        }
        props.box(D.x, D.z, 0, 1.4, 1.4, y + D.h + 4, y + D.h + 16, noUv, [0.3, 0.3, 0.33], false); glow.box(D.x, D.z, 0, 3, 3, y + D.h + 16, y + D.h + 18.4, noUv, [2.8, 0.25, 0.2]);
    }
    {
        const y = -4, faces = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]];
        const crowns = [[0.4, 2.3, 2.6], [2.6, 0.7, 2.0], [2.6, 1.9, 0.6], [2.4, 2.4, 2.6], [0.6, 2.6, 1.5]];
        // one block of a tower: dark walls, and on each side a few tall strips of lit windows broken into lengths
        const block = (x, z, a, w, y0, y1) => {
            const c = Math.cos(a), sn = Math.sin(a), P = (lx, yy, lz) => [x + lx * c + lz * sn, y + yy, z - lx * sn + lz * c];
            props.box(x, z, a, w, w, y + y0, y + y1, noUv, [0.06, 0.065, 0.09], true, [0.7, 1, 0.8]);
            const strips = Math.max(4, Math.floor(w / 4.6)), sw = w / strips;
            for (const [ax, az, nx, nz] of faces) {
                const F = (u, yy) => P(ax * u + nx * (w / 2 + 0.3), yy, az * u + nz * (w / 2 + 0.3));
                for (let k = 0; k < strips; k++) {
                    const u0 = -w / 2 + k * sw + sw * 0.26, u1 = u0 + sw * 0.48;
                    for (let yy = y0 + 4 + rnd() * 14; yy < y1 - 6;) { const len = Math.min(y1 - 4 - yy, 5 + rnd() * 24), lit = 0.6 + rnd() * 0.8, col = rnd() < 0.72 ? [1.0 * lit, 0.8 * lit, 0.46 * lit] : [0.66 * lit, 0.84 * lit, 1.05 * lit]; glow.add(F(u0, yy), F(u1, yy), F(u0, yy + len), F(u1, yy + len), undefined, col); yy += len + 4 + rnd() * 20; }
                }
            }
        };
        for (const [x, z, w, h, kind] of CITY) {
            const a = rnd() * 1.57, crown = crowns[Math.floor(rnd() * crowns.length)];
            if (kind === 1) { block(x, z, a, w, -4, h * 0.58); block(x, z, a, w * 0.68, h * 0.58, h); }
            else block(x, z, a, w, -4, h);
            if (kind === 2) { props.box(x, z, a, w * 0.5, w * 0.5, y + h, y + h + 12, noUv, [0.06, 0.065, 0.09], true); props.box(x, z, a, 1.6, 1.6, y + h + 12, y + h + 48, noUv, [0.1, 0.1, 0.12], false); glow.box(x, z, a, 3.4, 3.4, y + h + 48, y + h + 51, noUv, [2.8, 0.25, 0.2]); }
            if (kind === 3) glow.box(x, z, a, w + 1.2, w + 1.2, y + h - 7, y + h - 2.5, noUv, crown, false);
            if (kind === 0) glow.box(x, z, a, 3, 3, y + h, y + h + 2.6, noUv, [2.8, 0.25, 0.2]);
        }
        // the bridge over the water: a long, low deck on legs, from the island's southern shore to the far one, with a
        // lamp every 30 m down each side and the lamps' light on the water
        const B = SPAN, za = ZC - 30, zb = box.z1 - 20, conc = [0.5, 0.5, 0.5];
        props.box(B.x, (za + zb) / 2, 0, B.wide, zb - za, B.top - 1.6, B.top, noUv, conc, true, [0.7, 1, 0.9]);
        props.add([B.x - B.wide / 2, B.top - 1.6, za], [B.x + B.wide / 2, B.top - 1.6, za], [B.x - B.wide / 2, B.top - 1.6, zb], [B.x + B.wide / 2, B.top - 1.6, zb], undefined, conc.map(v => v * 0.6));
        for (const [z0, z1, y0] of [[za - 70, za, -0.3], [zb, zb + 70, -0.3]]) props.add([B.x - B.wide / 2, z0 < za ? y0 : B.top, z0], [B.x + B.wide / 2, z0 < za ? y0 : B.top, z0], [B.x - B.wide / 2, z0 < za ? B.top : y0, z1], [B.x + B.wide / 2, z0 < za ? B.top : y0, z1], undefined, conc.map(v => v * 0.9));   // (the ramp up at each end)
        for (let z = za + 18; z < zb; z += 36) props.box(B.x, z, 0, B.wide - 4, 2.2, SEABED, B.top - 1.6, noUv, conc.map(v => v * 0.85), false, [0.6, 1, 0.85]);
        for (let z = za + 6; z < zb; z += 30) for (const e of [-1, 1]) {
            const x = B.x + e * (B.wide / 2 - 0.4);
            props.box(x, z, 0, 0.2, 0.2, B.top, B.top + 8, noUv, [0.3, 0.3, 0.33], false); glow.box(x, z, 0, 1.2, 0.6, B.top + 8, B.top + 8.4, noUv, [2.0, 1.6, 0.95]);
            if (z > ZC + 14) shine.add([x + e * 1, WATER + 0.04, z - 1.2], [x + e * 1, WATER + 0.04, z + 1.2], [x + e * 22, WATER + 0.04, z - 3], [x + e * 22, WATER + 0.04, z + 3], undefined, [[0.2, 0.16, 0.1], [0.2, 0.16, 0.1], [0, 0, 0], [0, 0, 0]]);
        }
    }

    // =================================================================
    //  PALMS, A LITTLE SCRUB AND A FEW ROCKS
    // =================================================================
    {
        const bits = new DesertBits(ctx, land, { solid: props, glow });   // (the rocks are baked in with everything else)
        const nearLine = (line, x, z, r) => { for (let i = 0; i < line.length; i += 2) if ((line[i] - x) ** 2 + (line[i + 1] - z) ** 2 < r * r) return true; return false; };
        const free = (x, z, gap) => {
            if (land.fromEdge(x, z) < 40 || isWater(x, z, 15.5) || hotelIn(x, z, 5) || built.some(([bx, bz, r]) => (bx - x) ** 2 + (bz - z) ** 2 < r * r)) return false;
            if (Math.abs(x - SPAN.x) < SPAN.wide / 2 + 4 && z > ZC - 110) return false;
            const b = beside(x, z); if (!b) return true;
            if (b.clear < gap) return false;
            if (onStand(ALL, L, b.s.d, b.side, b.clear - 9)) return false;
            if (b.side < 0 && inZone(b.s.d, PITS.from - 50, PITS.to + 50) && b.clear < PITS.deep + 24) return false;
            return !nearLine(whole, x, z, 14);
        };
        const palm = (x, z, size, lamp = false) => { if (free(x, z, 6)) bits.palm(x, z, size, lamp); };
        const step = 17 * 0.75 / Math.max(0.3, dens);
        // a row behind the barrier, both sides, wherever there is room (but not between the road and The Marina: from
        // the road you look straight across the walkway at the yachts)
        for (let d = 0; d < L; d += step) for (const side of [1, -1]) {
            if (side < 0 && inZone(d, 3740, 3960)) continue;
            const s = at(d), p = T.pathAt(d, side * (wallOf(s, side) + 8 + R(-0.7, 0.7)), 0); palm(p.x, p.z, R(0.85, 1.2), Math.random() < 0.25);
        }
        // a neat row behind the paddock, and one behind the main grandstand
        for (let d = L - 215; d < L + 60; d += 18) { const p = spot(d, -1, PITS.deep + 27 + R(-0.6, 0.6)); palm(p.x, p.z, R(0.9, 1.1), true); }
        for (let d = L - 240; d < 150; d += 18) { const p = spot(d, 1, wallOf(at(d), 1) + 3.5 + 10 * 0.9 + 16 + R(-0.8, 0.8)); palm(p.x, p.z, R(0.9, 1.1), true); }
        // along the landward edge of The Marina's walkway, and along the island's two shores
        const row = (xa, za, xb, zb, gap, lamp) => { const n = Math.max(1, Math.round(Math.hypot(xb - xa, zb - za) / gap)); for (let k = 0; k <= n; k++) palm(xa + (xb - xa) * k / n + R(-0.5, 0.5), za + (zb - za) * k / n + R(-0.5, 0.5), R(0.95, 1.25), lamp && k % 2 === 0); };
        const out = WALK + 3.4, g = step * 0.72;
        row(XB - out, ZN - out, XS - 20, ZN - out, g, true); row(XB - out, ZN - out + g, XB - out, ZL - out, g, true); row(XA - out, ZL - out, XB - out - g, ZL - out, g, true); row(XA - out, ZL - out + g, XA - out, ZS + out, g, true); row(XA - out + g, ZS + out, XS - 20, ZS + out, g * 2.4, true);
        row(XS - 20, box.z0 + 80, XS - 20, ZN - out - g, step * 1.6, false); row(XS - 20, ZS + out + g, XS - 20, ZC - 20, step * 1.6, false); row(box.x0 + 80, ZC - 20, XS - 20 - g, ZC - 20, step * 1.6, false);
        // round The Hotel, and in loose groups about the island
        for (let k = 0; k < 40; k++) { const a = k / 40 * 6.2832; palm(HOTEL.x + Math.cos(a) * (HOTEL.reach + 9) + R(-1.5, 1.5), HOTEL.z + Math.sin(a) * (HOTEL.roof + 9) + R(-1.5, 1.5), R(0.95, 1.2), k % 3 === 0); }
        for (let k = 0, n = Math.round(46 * dens / 0.75); k < n; k++) { const cx = R(box.x0 + 240, XS - 60), cz = R(box.z0 + 240, ZC - 60), b = beside(cx, cz); if (b && b.dist > 330) continue; for (let m = 0, mm = 3 + Math.floor(R(0, 5)); m < mm; m++) palm(cx + R(-14, 14), cz + R(-14, 14), R(0.8, 1.3), false); }
        bits.rocks(Math.round(40 * dens / 0.75), (x, z) => free(x, z, 12), 0.25);
        bits.scrub(Math.round(620 * dens / 0.75), (x, z) => free(x, z, 6), 0.5);
        bits.build(ctx);
    }

    { const m = props.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); m.name = 'props'; m.castShadow = false; m.receiveShadow = true; m.userData.always = true; m.userData.noProbe = true; m.raycast = () => {}; group.add(m); }
    { const m = glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = 'glow'; m.userData.always = true; m.userData.noProbe = true; m.raycast = () => {}; group.add(m); }
    { const m = shine.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { renderOrder: 2 }); m.name = 'waterLights'; m.userData.always = true; m.userData.noProbe = true; m.raycast = () => {}; group.add(m); }
    return {
        update(dt) { clock += dt || 0; hue(); },                                  // (the roof's colour goes slowly round)
        setLook(look, direct) { seaFog.value.copy(seaFogColour(look, direct)); }   // (the sea's haze changes with the weather)
    };
}
