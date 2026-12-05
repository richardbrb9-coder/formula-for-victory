// Formula for Victory: scenery parts that more than one circuit uses (Silverstone and Monaco; Monza keeps its own
// copies in monza-scenery.js). Everything here follows the road's own height, so it works on a hilly circuit too.
import * as THREE from '../lib/three.module.min.js';
import * as SC from '../scenery.js';
import { dress } from './dressing.js';
import { Sections } from '../trackside.js';

export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// The height of a ground mesh made as a grid (nx by nz cells of 'cell' metres from x0, z0; 'pos' its corners, x y z,
// row by row; each cell cut into two triangles from its corner at +x to its corner at +z), exactly where it is drawn.
// On a hillside the land's own sum gives a height between the grid's corners that the flat triangles do not follow
// (a metre or more where a road below cuts into the slope), so a tree stood on that sum can hang in the air or sink:
// trees are stood on this instead.
export function gridHeight(pos, x0, z0, nx, nz, cell, x, z) {
    const fi = Math.max(0, Math.min(nx - 1e-6, (x - x0) / cell)), fj = Math.max(0, Math.min(nz - 1e-6, (z - z0) / cell)), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j;
    const Y = (a, b) => pos[((j + b) * (nx + 1) + i + a) * 3 + 1];
    return u + v <= 1 ? Y(0, 0) + u * (Y(1, 0) - Y(0, 0)) + v * (Y(0, 1) - Y(0, 0)) : Y(1, 1) + (1 - u) * (Y(0, 1) - Y(1, 1)) + (1 - v) * (Y(1, 0) - Y(1, 1));
}
export const wrapAngle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const wrapD = (d, L) => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
export const inZone = (d, a, b) => a <= b ? d >= a && d <= b : d >= a || d <= b;

// collects four-cornered faces for one mesh (optionally each with its own colour, or a colour for each of its corners:
// that is how soft shading is 'baked in' at no cost, darker at the foot of a wall or under a roof)
export class Quads {
    constructor(colours = false) { this.pos = []; this.uv = []; this.idx = []; this.col = colours ? [] : null; }
    add(a, b, c, d, uv = [0, 0, 1, 0, 0, 1, 1, 1], colour = null) {
        const k = this.pos.length / 3; this.pos.push(...a, ...b, ...c, ...d); this.uv.push(...uv); this.idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
        if (this.col) for (let i = 0; i < 4; i++) this.col.push(...(colour ? (Array.isArray(colour[0]) ? colour[i] : colour) : [1, 1, 1]));
    }
    // an upright box standing on (or sunk below) the ground: centre (x, z), turned by 'heading', from y0 up to y1.
    // uvFor(face, width, height) gives each face's part of the picture as [u0, v0, u1, v1]: faces 0 to 3 are the walls
    // (front first: the one facing local -z), 4 is the top. shade: [bottom, top, sides] darkens the walls' bottom and top
    // edges and the two side walls by those amounts (1 = not at all).
    box(x, z, heading, w, dp, y0, y1, uvFor, colour = null, top = true, shade = null) {
        const c = Math.cos(heading), s = Math.sin(heading), P = (lx, lz, y) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
        const h = w / 2, e = dp / 2, corners = [[-h, -e], [h, -e], [h, e], [-h, e]];
        for (let f = 0; f < 4; f++) {
            const [ax, az] = corners[f], [bx, bz] = corners[(f + 1) % 4];
            const [u0, v0, u1, v1] = uvFor(f, f % 2 ? dp : w, y1 - y0);
            let col = colour;
            if (shade && this.col) { const c = colour || [1, 1, 1], k = f % 2 ? shade[2] : 1, lo = c.map(v => v * shade[0] * k), hi = c.map(v => v * shade[1] * k); col = [lo, lo, hi, hi]; }
            this.add(P(bx, bz, y0), P(ax, az, y0), P(bx, bz, y1), P(ax, az, y1), [u0, v0, u1, v0, u0, v1, u1, v1], col);
        }
        if (top) { const [u0, v0, u1, v1] = uvFor(4, w, dp); this.add(P(-h, -e, y1), P(h, -e, y1), P(-h, e, y1), P(h, e, y1), [u0, v0, u1, v0, u0, v1, u1, v1], colour); }
    }
    get empty() { return !this.idx.length; }
    mesh(mat, opts = {}) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
        if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
        g.setIndex(this.idx); g.computeVertexNormals(); return Object.assign(new THREE.Mesh(g, mat), opts);
    }
}

// Grandstands from a list [metres round the lap, side (1 left, -1 right), length, rows, gap behind the wall, roof colour].
// Neighbouring stands (within 'reach' metres round the lap of each other) are baked together and drawn as one.
export function buildStands(ctx, STANDS, roof = 0x1E3A8A, far = 950, reach = 420) {
    const { T, group } = ctx, L = T.trackLen, stands = [];
    ctx.standList = STANDS;   // (the sponsors' banners and hoardings want to know where the stands are: see dressing.js)
    for (const [d, side, len, rows, gap, colour] of STANDS) {
        const s = T.sampleAt(d);
        const st = SC.grandstand(ctx, d, side * ((side > 0 ? s.wl : s.wr) + gap), len, rows, colour || roof);
        st.userData.far = far; st.userData.noProbe = true;   // (only its roof casts a shadow, and every stand shares the same few materials: see trackside.js)
        stands.push({ st, d });
    }
    while (stands.length) {
        const first = stands.shift(), near = [first.st];
        for (let i = stands.length - 1; i >= 0; i--) if (Math.abs(wrapD(stands[i].d - first.d, L)) < reach) near.push(stands.splice(i, 1)[0].st);
        group.add(SC.mergeStatic(near));
    }
}
// Several copies of the same building (pit buildings in a row, each made with its own materials) are given one shared
// set of materials, so that SC.mergeStatic can then draw them all together instead of copy by copy.
export function shareMaterials(objs) {
    const seen = new Map();
    for (const root of objs) root.traverse(o => {
        const m = o.material; if (!o.isMesh || !m || Array.isArray(m)) return;
        const key = [m.type, m.color ? m.color.getHex() : '', m.roughness, m.metalness, m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, !!m.vertexColors, !!m.transparent, m.opacity, m.side, m.map ? m.map.uuid : '', !!m.userData.snowRoof].join('|');
        if (!seen.has(key)) seen.set(key, m); else if (seen.get(key) !== m) { o.material = seen.get(key); m.dispose(); }
    });
}
// What each block of a row of pit buildings is given (see SC.pitBuilding): the canopy's colour, stairs up the outside
// of the row's free ends, and the race-control tower on the roof of the section nearest 'at' metres past the start line.
// groups: where each block's middle is, round the lap, the first block first; side: 1 the driver's left, -1 the right.
export function pitRowOptions(L, groups, sections, side, roof, { at = 16, stairs = 'both' } = {}) {
    const x = side > 0 ? -1 : 1;   // (which way along the track a building's own x runs)
    let best = null;
    groups.forEach((d, b) => { for (let i = 0; i < sections; i++) { const off = Math.abs(wrapD(d + x * (i - (sections - 1) / 2) * 10 - at, L)); if (!best || off < best.off) best = { b, i, off }; } });
    return groups.map((d, b) => ({ roof, tower: b === best.b ? best.i : null, stairs: [b === 0 && stairs === 'both' ? -x : 0, b === groups.length - 1 && stairs !== 'none' ? x : 0].filter(Boolean) }));
}
// is this spot (which side of the track, how far round, how far beyond the wall) taken up by a grandstand?
export const onStand = (STANDS, L, d, side, clear) => STANDS.some(([sd, ss, len, rows, gap]) => side === ss && Math.abs(wrapD(d - sd, L)) < len / 2 + 8 && clear < gap + rows * 0.9 + 9);

// The sponsors' boards (made-up brands: see sponsors.js and dressing.js) and the 300/200/100 boards before the big stops.
// skip(d, side): leave a board behind the barrier out here.
export function boards(ctx, { skip = () => false, braking = [], every = 78, gap = 0.9, maxBend = 0.003, stands = null }) {
    const { T, group } = ctx, L = T.trackLen, backs = new Quads(), nums = new Quads();
    const wallAt = (s, side) => side > 0 ? s.wl : s.wr;
    const board = (q, d, lat, w, y0, y1, uv, backToo = true) => {
        const c = T.pathAt(d, lat, 0), ax = Math.cos(c.heading) * w / 2, az = -Math.sin(c.heading) * w / 2, sg = Math.sign(lat);
        const p = (k, y) => [c.x + ax * k * sg, c.y + y, c.z + az * k * sg];
        q.add(p(-1, y0), p(1, y0), p(-1, y1), p(1, y1), uv || [0, 0, 1, 0, 0, 1, 1, 1]);
        if (backToo) { const n = T.sampleAt(d).n, o = 0.07 * sg, b = (k, y) => [c.x + ax * k * sg + n.x * o, c.y + y, c.z + az * k * sg + n.z * o]; backs.add(b(1, y0 - 0.7), b(-1, y0 - 0.7), b(1, y1 + 0.05), b(-1, y1 + 0.05)); }
    };
    // the sponsors' boards, banners and painted logos (all made-up brands): see dressing.js
    dress(ctx, { skip, braking, every, gap, maxBend, stands: stands || ctx.standList || [] });
    for (const at of braking) [300, 200, 100].forEach((m, j) => {
        const d = at - m, s = T.sampleAt(d);
        for (const side of [1, -1]) board(nums, d, side * (wallAt(s, side) + Math.min(0.7, gap)), 1.5, 0.9, 2.5, [j / 3, 0, (j + 1) / 3, 0, j / 3, 1, (j + 1) / 3, 1]);
    });
    if (!nums.empty) group.add(nums.mesh(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: SC.canvasTex(384, 128, (x, w, h) => {
        x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, w, h);
        ['300', '200', '100'].forEach((t, j) => { x.fillStyle = '#111'; x.fillRect(j * 128, 0, 4, h); x.font = '900 60px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, j * 128 + 66, h / 2 + 4); });
    }, false) })));
    if (!backs.empty) { const bm = backs.mesh(new THREE.MeshStandardMaterial({ color: 0x2a2f39, roughness: 0.8, side: THREE.DoubleSide })); bm.castShadow = true; group.add(bm); }
}

// A ribbon of road along a mapped line (a pit lane): flat pairs of x, z; 'height' gives the ground's height at a spot.
export function ribbon(flat, width, mat, height = () => 0, lift = 0.012) {
    const P = []; for (let i = 0; i < flat.length; i += 2) P.push([flat[i], flat[i + 1]]);
    const q = new Quads(); let prev = null, run = 0;
    P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
        if (i) run += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
        const y = height(p[0], p[1]) + lift, row = { l: [p[0] + nx * width / 2, y, p[1] + nz * width / 2], r: [p[0] - nx * width / 2, y, p[1] - nz * width / 2], v: run / 6 };
        if (prev) q.add(prev.l, prev.r, row.l, row.r, [0, prev.v, width / 6, prev.v, 0, row.v, width / 6, row.v]);
        prev = row;
    });
    const m = q.mesh(mat); m.receiveShadow = true; return m;
}

// The podium by the pits (made in Blender: see trackside.js): a deck out over the pit lane with the steps for the top
// three, in front of a board with the circuit's name and its flag's colours. It shares the buildings' materials.
export function podiumStand(name, stripes) {
    const pod = new THREE.Group();
    pod.add(...new Sections().add('podium').group().children);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.6), new THREE.MeshStandardMaterial({ roughness: 0.7, map: SC.canvasTex(1024, 256, (x, w, h) => {
        x.fillStyle = '#12151b'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#f4f4f0' : '#12151b'; x.fillRect(i * 32, j * 16, 32, 16); x.fillRect(i * 32, h - 32 + j * 16, 32, 16); }
        stripes.forEach((c, i) => { x.fillStyle = c; x.fillRect(w * i / stripes.length, 40, w / stripes.length + 1, 10); });
        x.fillStyle = '#f4f4f0'; x.font = '900 104px Orbitron, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        const tw = x.measureText(name).width; if (tw > w - 60) x.font = `900 ${Math.floor(104 * (w - 60) / tw)}px Orbitron, Arial Black, sans-serif`;
        x.fillText(name, w / 2, h / 2 + 4);
        x.font = '700 30px Orbitron, Arial Black, sans-serif'; x.fillStyle = '#FFB300'; x.fillText('FORMULA FOR VICTORY  ·  GRAND PRIX', w / 2, h - 58);
    }, false) }));
    back.rotation.y = Math.PI; back.position.set(0, 8.15, -1.2); pod.add(back);
    return pod;
}
