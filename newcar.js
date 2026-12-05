// Formula for Victory: the racing car. Its shapes are made in Blender (tools/blender/build_car.py writes
// models/racer.bin) and put together here into the model the rest of the game works with: the race, the replays, the
// view from the driver's seat, the springs, the bumps and the Driver Cards.
//   - The cockpit opening, the helmet's place and the mirrors are where formula.js says (formulaFrame). The wheels'
//     places and sizes, the hinges and the lamps are written in the car's own file. The game's driving, grip, bumps and
//     cameras use the design's own numbers (5.5 m by 2.0 m, 0.36 m wheels), not the slightly smaller car you see.
//   - The paint picture (team colours, number, made-up sponsors, a family's own logo) is the one carmodel.js paints:
//     each point's place on the picture is worked out here by the same rule formula.js lays it out with.
//   - The driver, helmet and little steering wheel are made in code (handed in by carmodel.js as 'kit').
// THE FILE MUST BE LOADED FIRST: loadCarPack() before any car is asked for (app.js does it before a race is built,
// cardart.js before the Driver Cards' pictures are drawn). It is one of the files saved for playing with no internet.
import * as THREE from './lib/three.module.min.js';
import { loadMeshPack, mergeParts } from './meshpack.js';
import { formulaFrame, steeringWheel, slickTexture } from './formula.js';

let pack = null, loading = null;
// Fetch the car's file (once; three tries, in case the connection is patchy). If it cannot be fetched the promise
// fails, and the next call tries again: the race or the cards then say so instead of starting.
export function loadCarPack() {
    const url = new URL('./models/racer.bin', import.meta.url), go = n => loadMeshPack(url).catch(e => { if (n <= 1) throw e; return new Promise(r => setTimeout(r, 400)).then(() => go(n - 1)); });
    return loading || (loading = go(3).then(p => (pack = p), e => { loading = null; throw e; }));
}
// (the car viewer only: show another file's car, such as an earlier version kept for comparing)
export async function swapCarPack(url) { const p = url ? await loadMeshPack(url) : await loadCarPack(), was = pack; pack = p; TYRES.clear(); WHEEL.clear(); return was; }

// Where a point is on the paint picture: laid over the car from above like a sheet ('drape'), or from the side in a
// strip along the picture's edge ('strip'), exactly as in formula.js (drape, UNDER and stripV there).
// The picture is laid out on the code-built car's layout. This car's axles and overhangs are in different places, so its
// file says, for every 10 cm back from the nose, where that is on the layout (paintAt): the number, stickers and
// stripes then stay on the parts they belong to.
const drape = z => 0.25 * (1 - Math.exp(-Math.abs(z) / 0.35)) / 0.912, UNDER = 0.36, UV = [0, 0];
function layoutM(m) { const t = pack.head.meta.paintAt; if (!t) return m; const f = Math.min(t.length - 1.001, Math.max(0, m * 10)), i = Math.floor(f); return t[i] + (t[i + 1] - t[i]) * (f - i); }
function paintUV(mode, x, y, z, ny, nz) {
    UV[0] = Math.min(1, Math.max(0, layoutM(2.75 - x) / 5.5));
    if (mode === 'strip') { UV[1] = Math.min(0.124, Math.max(0.001, 0.006 + 0.113 * (y - 0.3) / 0.7)); if (nz < -0.5) UV[0] = 0.9992; }   // (the inner face of a rear wing end plate is plain paint: a sticker there would read back to front)
    else { let g = drape(z); if (ny < 0) g += (UNDER - g) * Math.min(1, -ny); UV[1] = 0.5 - g; }
    return UV;
}
// The soft shadows in the corners (worked out in Blender) darken the paint only a little, and the dark parts more
const shade = (a, e) => e.mat === 'trim' ? 0.25 + 0.75 * a : 0.5 + 0.5 * Math.min(1, a * 1.12);

// A tyre: the outline from the file spun round the axle (z). Shared by every car.
const TYRES = new Map(), WHEEL = new Map();
function tyreGeometry(front, q) {
    const key = (front ? 'f' : 'r') + q; if (TYRES.has(key)) return TYRES.get(key);
    const prof = pack.head.tyres[front ? 'front' : 'rear'][q], seg = [40, 22, 10][q], n = prof.length, pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        for (let j = 0; j < n; j++) {
            const [r, z, v] = prof[j], p0 = prof[Math.max(0, j - 1)], p1 = prof[Math.min(n - 1, j + 1)], dr = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dr, dz) || 1;
            pos.push(r * c, r * s, z); nor.push(dz / l * c, dz / l * s, -dr / l); uv.push(i / seg, v);
        }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.userData.shared = true; TYRES.set(key, g); return g;
}
// the parts of one level of detail (0 your own car, 1 a rival, 2 far away), sorted by what they move with and what they are made of
function sorted(q) {
    const by = new Map();
    for (const i of pack.head.lods[q]) { const e = pack.head.parts[i], key = e.node + '|' + e.mat; if (!by.has(key)) by.set(key, []); by.get(key).push(e); }
    return by;
}
// a wheel's rim and cover (they turn), or its brake drum (it doesn't): shared by every car
function wheelGeometry(node, q) {
    const key = node + q; if (WHEEL.has(key)) return WHEEL.get(key);
    const list = sorted(q).get(node + '|trim'), g = list ? mergeParts(pack, list, { shade }).geometry : null;
    if (g) g.userData.shared = true; WHEEL.set(key, g); return g;
}

// Build the car: { group, mats, wheels, links, farGroup, wheelR, dispose }. merge: join the driver's parts for speed;
// lite: the lighter build for rivals. Every Formula design gets this one car: the file holds one size, the game's standard.
export function createPackCar(design, { merge = false, lite = false, draft = false } = {}, kit) {
    const { buildMaterials, mergeByMaterial, interiorKit, helmetedDriver, bar, disposer } = kit;
    if (!pack) throw new Error("the car's file has not been loaded (loadCarPack)");
    const p = design, F = formulaFrame(p), mats = buildMaterials(p, lite || draft), car = new THREE.Group(), wheels = [], links = [], q = lite ? 1 : 0, M = pack.head.meta;
    // carbon, rubber, bare metal and the dark insides are ONE material: each part's own colour is painted on its points
    mats.trim = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.46, side: THREE.DoubleSide });
    mats.paint.vertexColors = mats.paintPlain.vertexColors = true;      // (the corner shadows)
    // Plain painted panels (wing flaps, end plates, halo, mirrors) are ONE material too: each is given one of the team's
    // three colours by name in the car's file ('paint' the main colour, 'paint2' the second, 'accent' the stripe colour, 'bright' the lightest of them)
    mats.paintPlain.color.set(0xffffff);
    const team = { paint: p.paint, paint2: p.paint2 || p.paint, accent: p.stripeColour || p.caliper || p.paint };
    // ('bright': whichever of the three is lightest, for a part that must show against the dark carbon on every team: the front wing's moving flap)
    const light = c => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; }; team.bright = [team.accent, team.paint2, team.paint].reduce((a, b) => light(b) > light(a) + 0.02 ? b : a);
    const colour = e => e.mat === 'plain' ? team[e.col] || team.paint : 0xffffff;
    mats.tyre.map = slickTexture(p.caliper);
    const byMat = { paint: mats.paint, plain: mats.paintPlain, trim: mats.trim, tail: mats.tail, chrome: mats.chrome };

    // ---- the driver, helmet and steering wheel: the game's own, joined into one piece per material ----
    const { col, part } = interiorKit(car, p, mats, false);
    helmetedDriver(part, F.at(F.helmet.m), F.helmet.y, 0);
    steeringWheel(F, { col, part, car, mats, lite, bar });
    if (merge) mergeByMaterial(car);

    // ---- the body: one piece per material ----
    const add = (list, mat, o) => { const { geometry, loose } = mergeParts(pack, list, { uv: paintUV, shade, colour, ...o }), m = new THREE.Mesh(geometry, byMat[mat]); m.userData.keep = true; car.add(m);
        for (const l of loose) (car.userData.loose = car.userData.loose || []).push({ ...l, mesh: m }); return m; };
    const groups = sorted(q), body = new Map();
    for (const [key, list] of groups) {
        const [node, mat] = key.split('|');
        if (node === 'body' || (lite && node.startsWith('link'))) { if (!body.has(mat)) body.set(mat, []); body.get(mat).push(...list); }
    }
    for (const [mat, list] of body) add(list, mat);
    // (DRS: on your own car the rear wing's upper flap is a part of its own, so the race can swing it open. See setDrsFlap)
    const flap = groups.get('flap|plain'); if (flap) car.userData.drsFlap = { mesh: add(flap, 'plain'), x: M.flap.x, y: M.flap.y };
    // (and the front wing's top flap opens with it: it only looks the part. 'also' is swung by setDrsFlap in formula.js)
    const flapF = groups.get('flapF|plain'); if (flapF && flap) car.userData.drsFlap.also = [{ mesh: add(flapF, 'plain'), x: M.flapF.x, y: M.flapF.y, turn: 0.42 }];
    car.userData.rainLight = new THREE.Vector3(...M.rainLight);

    // ---- wheels: tyre and rim turn, the brake drum does not; and the suspension links out to each wheel ----
    const R = M.tyreR || p.wheel;
    for (const front of [true, false]) for (const side of [1, -1]) {
        const k = front ? 'front' : 'rear', s = front ? 'F' : 'R', w = new THREE.Group(), spin = new THREE.Group(), tw = M.tyres[k];
        w.add(spin); Object.assign(w.userData, { spin, cal: new THREE.Group(), front, side, wheelRoot: true });
        w.position.set(M.axles ? M.axles[k] : F.at(front ? F.frontAxle : F.rearAxle), R, side * (M.track ? M.track[k] : p.W / 2 - tw / 2)); if (side < 0) w.rotation.y = Math.PI;
        spin.add(new THREE.Mesh(tyreGeometry(front, q), mats.tyre));
        const rim = wheelGeometry('rim' + s, q), hub = wheelGeometry('hub' + s, q);
        if (rim) spin.add(new THREE.Mesh(rim, mats.trim));
        if (hub) { const h = new THREE.Mesh(hub, mats.trim); h.scale.x = side; w.add(h); }   // (the cooling scoop faces forwards on both sides)
        // at speed the wheel's face blurs into a soft disc (see suspension.js)
        if (mats.spinBlur) { const b = new THREE.Mesh(BLUR, mats.spinBlur); b.scale.setScalar(M.rim * 0.95); b.position.z = tw * 0.43 + 0.045; w.add(b); }
        car.add(w); wheels.push(w);
        // (on your own car each corner's links are a piece of their own, so the race can make them follow the wheel)
        const ls = !lite && groups.get('link' + s + '|trim');
        if (ls) { const cl = M.links ? M.links[k] : { x: w.position.x, zi: 0.12, zo: Math.abs(w.position.z) - 0.12 }; links.push({ mesh: add(ls, 'trim', { sides: [side] }), wheel: w, side, x: cl.x, zi: side * Math.abs(cl.zi), zo: side * Math.abs(cl.zo) }); }
    }

    // ---- far away the whole car is one simple shape (see farModel in race.js), made from these plainer parts ----
    const far = new THREE.Group(), fg = sorted(2);
    for (const [key, list] of fg) far.add(new THREE.Mesh(mergeParts(pack, list, { uv: paintUV, shade, colour }).geometry, byMat[key.split('|')[1]]));
    for (const w of wheels) {
        const t = new THREE.Mesh(tyreGeometry(w.userData.front, 2), mats.tyre), f = new THREE.Mesh(FACE, mats.dark);
        t.position.copy(w.position); f.position.copy(w.position); f.position.z += w.userData.side * 0.1; f.scale.setScalar(M.rim); if (w.userData.side < 0) f.rotation.y = Math.PI; far.add(t, f);
    }
    const lid = new THREE.Mesh(HEAD, mats.caliper); lid.position.set(F.at(F.helmet.m), F.helmet.y, 0); far.add(lid);
    const tidy = disposer(car, mats);
    return { group: car, mats, wheels, links, farGroup: far, draft: draft && !lite, wheelR: R,   // (wheelR: the springs keep the tyres on the road by it: see suspension.js)
        dispose() { tidy(); far.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); }); mats.trim.dispose(); } };
}
const BLUR = new THREE.CircleGeometry(1, 32), FACE = new THREE.CircleGeometry(1, 10), HEAD = new THREE.SphereGeometry(0.125, 8, 6);
for (const g of [BLUR, FACE, HEAD]) g.userData.shared = true;
