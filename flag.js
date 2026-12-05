// Formula for Victory: the chequered flag. A marshal in a helmet stands on a small raised platform just behind the
// barrier, a few metres before the finish line, holding a big chequered flag on a pole. From the moment the leader
// starts the last lap until the race is over, the pole swings in a figure of eight and the cloth streams behind it;
// at any other time the pole is held upright and the cloth hangs still.
// The marshal is a smooth, rounded figure made in Blender (models/trackside.bin: see trackside.js); the platform, the
// pole and the cloth are made in code. It is three things to draw: the platform and the marshal's body (one shape),
// the pole and the two arms (one shape: the pole swings, and each arm is laid from its shoulder to its hand on the
// pole every frame, bending at the elbow), and the cloth (one shape, 104 points moved by a few sums each frame).
// When the flag waves is decided in race.js.
import * as THREE from './lib/three.module.min.js';
import * as SC from './scenery.js';
import { sectionParts } from './trackside.js';

// Where the marshal stands on this circuit. A circuit can say for itself (marshal: { side, at } in its data: side 1 = the
// driver's left, -1 = the right; at = metres past the start line, so a minus number is before it). Otherwise: on the
// pit wall's side, 6 m before the line. That is clear of the gantry (on the line), the pit box and its sign (from
// 10.5 m past the line; the nearest countdown board is 14.5 m before it, held high), the podium (12 m past it) and
// the grid (on the road itself: the marshal is behind the barrier).
// If that side has a tall catch fence there and the other side has none, the marshal stands on the other side.
const BEHIND = 0.95, STAND = 1.5;   // metres behind the barrier to the middle of the platform; how high the platform is
export function flagLayout(T, C, pitSide = -1) {
    const F = C.marshal || {}, d = Number.isFinite(F.at) ? F.at : -6, s = T.sampleAt(d);
    let side = F.side > 0 ? 1 : F.side < 0 ? -1 : pitSide > 0 ? 1 : -1;
    if (!F.side && (side > 0 ? s.L : s.R).fence && !(side > 0 ? s.R : s.L).fence) side = -side;
    const wall = side > 0 ? s.wl : s.wr, base = T.pathAt(d, side * (wall + BEHIND), 0);
    // the trackside camera for a winner's finish: across the road from the marshal, a little further along, just inside
    // the barrier and above the cars. From there the gantry is out of the way, and the cars pass in front of the flag.
    const s2 = T.sampleAt(d + 10), cam = T.pathAt(d + 10, -side * ((side > 0 ? s2.wr : s2.wl) - 0.5), 0), over = T.pathAt(d, side * (wall - 0.9), 0);
    const L = { d, side, wall, base, heading: s.heading, cam: new THREE.Vector3(cam.x, cam.y + 1.6, cam.z), look: new THREE.Vector3(over.x, over.y + STAND + 2.9, over.z) };
    L.fov = Math.max(30, Math.min(54, Math.atan(8 / L.cam.distanceTo(L.look)) * 360 / Math.PI));   // (a longer lens where the road is wider, so the flag is always about the same size)
    return L;
}

// the cloth: a chequered picture, 8 squares by 6
function chequer() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#101114' : '#f6f6f2'; x.fillRect(i * 32, j * 32, 32, 32); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const COLS = 12, ROWS = 7, FLY = 2.7, HOIST = 1.9, TIP = 3.6;   // the cloth's grid; its length and height (metres); how far up the pole its top corner is
const SPEED = 4.3, SWING = 0.4, LEAN = 0.44, REST = 0.1, NOD = 0.2, LAG = 0.17;   // the swing: how fast, how far, the lean over the track; the lean at rest; the swing along the road; how far behind the pole the cloth's far edge follows (seconds)

export function buildFlag(T, C, pitSide) {
    const L = flagLayout(T, C, pitSide), group = new THREE.Group(), face = L.side > 0 ? 1 : -1;   // (face: which way along the group's own z the cars come from)
    // (the group's own x points in over the track, y is up)
    const paint = new THREE.MeshLambertMaterial({ vertexColors: true }), tint = new THREE.Color();
    const coloured = (g, colour) => { const n = g.attributes.position.count, cols = new Float32Array(n * 3); tint.set(colour); for (let i = 0; i < n; i++) { cols[i * 3] = tint.r; cols[i * 3 + 1] = tint.g; cols[i * 3 + 2] = tint.b; } g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); return g; };
    const bake = (parent, list, more = []) => {   // several small parts (and any ready-made ones) become one shape
        const parts = list.map(([g, x, y, z, colour]) => { const m = new THREE.Mesh(coloured(g, colour), paint); m.position.set(x, y, z); parent.add(m); return m; });
        for (const m of more) parent.add(m);
        const done = SC.mergeStatic([...parts, ...more]); for (const m of parts) { parent.remove(m); m.geometry.dispose(); }
        done.traverse(o => { o.castShadow = false; o.userData.seeThrough = true; }); parent.add(done); return done;
    };
    const box = (w, h, dp) => new THREE.BoxGeometry(w, h, dp);
    const DARK = 0x262b33, WHITE = 0xf2f2ee, YELLOW = 0xFFC400, H = STAND;
    // the marshal: a smooth, rounded figure made in Blender (see trackside.js): orange overalls, a white helmet with a
    // dark visor (no face), looking up the road at the cars coming. Baked into one shape with the platform.
    const body = new THREE.Mesh(sectionParts('marshal')[0].geometry, paint); body.position.set(0.15, H + 0.05, 0); body.rotation.y = face > 0 ? Math.PI : 0;
    bake(group, [
        [box(1.7, H + 1.5, 1.7), 0, (H - 1.5) / 2, 0, DARK],                       // the platform (its foot goes down below the road's height, for sloping ground)
        [box(1.78, 0.1, 1.78), 0, H, 0, WHITE],
        [box(0.07, 1.0, 0.07), 0.82, H + 0.5, 0.82, YELLOW], [box(0.07, 1.0, 0.07), 0.82, H + 0.5, -0.82, YELLOW],   // a rail along the track's side
        [box(0.07, 0.07, 1.7), 0.82, H + 1.0, 0, YELLOW], [box(0.07, 0.07, 1.7), 0.82, H + 0.55, 0, YELLOW]
    ], [body]);
    // The pole swings about a point in front of the marshal's chest, as before. The two arms are worked out from it
    // every frame it waves: each hand keeps hold of the pole, each shoulder stays on the body, and the elbow bends to
    // suit (so the arms reach, fold and follow the swing). Pole and arms are ONE shape: the arms' points are moved.
    const arm = new THREE.Group(); arm.position.set(0.3, H + 1.36, 0); group.add(arm);
    const UP = sectionParts('armUpper')[0].geometry, FORE = sectionParts('armFore')[0].geometry, POLE = coloured(new THREE.CylinderGeometry(0.035, 0.035, TIP + 0.4, 6).translate(0, (TIP - 0.4) / 2, 0), 0xd8d0bc);
    const limbs = [UP, FORE, UP, FORE], count = g => g.attributes.position.count, nv = count(POLE) + limbs.reduce((t, g) => t + count(g), 0);
    const aPos = new Float32Array(nv * 3), aNor = new Float32Array(nv * 3), aCol = new Float32Array(nv * 3), aIdx = [], starts = [];
    { let v = 0; for (const g of [POLE, ...limbs]) { aPos.set(g.attributes.position.array, v * 3); aNor.set(g.attributes.normal.array, v * 3); aCol.set(g.attributes.color.array, v * 3); const I = g.index.array; for (let i = 0; i < I.length; i++) aIdx.push(v + I[i]); starts.push(v); v += count(g); } }
    const armGeo = new THREE.BufferGeometry(); armGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3)); armGeo.setAttribute('normal', new THREE.BufferAttribute(aNor, 3)); armGeo.setAttribute('color', new THREE.BufferAttribute(aCol, 3)); armGeo.setIndex(aIdx);
    armGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, TIP / 2, 0), TIP);   // (never worked out again)
    POLE.dispose();
    const arms = new THREE.Mesh(armGeo, paint); arms.castShadow = false; arms.userData.seeThrough = true; arm.add(arms);
    // each arm: [the shoulder (in the marshal's own space), where its hand holds the pole (in the pole's space), which way its elbow goes]
    const UPPER = 0.3, LOWER = 0.29, ARMS = [[new THREE.Vector3(0.15, H + 1.45, -0.2), new THREE.Vector3(-0.01, 0.04, -0.035), -1], [new THREE.Vector3(0.15, H + 1.45, 0.2), new THREE.Vector3(-0.01, 0.44, 0.035), 1]];
    const inv = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Vector3(), dir = new THREE.Vector3(), bend = new THREE.Vector3(), ax = new THREE.Vector3(), bx = new THREE.Vector3(), bz = new THREE.Vector3();
    // lay one limb (a shape lying along +y from its joint) from a to b, stretched to reach
    const lay = (slot, g, a, b, len) => {
        ax.subVectors(b, a); const k = ax.length() / len; ax.normalize();
        bx.set(1, 0, 0); if (Math.abs(ax.x) > 0.9) bx.set(0, 0, 1); bz.crossVectors(bx, ax).normalize(); bx.crossVectors(ax, bz);
        const P = g.attributes.position.array, N = g.attributes.normal.array;
        for (let i = 0, o = starts[slot] * 3; i < P.length; i += 3, o += 3) {
            const x = P[i], y = P[i + 1] * k, z = P[i + 2], nx = N[i], ny = N[i + 1], nz = N[i + 2];
            aPos[o] = a.x + bx.x * x + ax.x * y + bz.x * z; aPos[o + 1] = a.y + bx.y * x + ax.y * y + bz.y * z; aPos[o + 2] = a.z + bx.z * x + ax.z * y + bz.z * z;
            aNor[o] = bx.x * nx + ax.x * ny + bz.x * nz; aNor[o + 1] = bx.y * nx + ax.y * ny + bz.y * nz; aNor[o + 2] = bx.z * nx + ax.z * ny + bz.z * nz;
        }
    };
    const reach = () => {
        arm.updateMatrix(); inv.copy(arm.matrix).invert();
        ARMS.forEach(([shoulder, hand, out], n) => {
            S.copy(shoulder).applyMatrix4(inv);                                  // (the shoulder, as the pole sees it)
            dir.subVectors(hand, S); const d = Math.min(dir.length(), UPPER + LOWER - 0.01); dir.normalize();
            const along = (UPPER * UPPER - LOWER * LOWER + d * d) / (2 * d), off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
            bend.set(-0.25, -0.75, out * 0.6).transformDirection(inv); bend.addScaledVector(dir, -bend.dot(dir)).normalize();   // (elbows down and out)
            E.copy(S).addScaledVector(dir, along).addScaledVector(bend, off);
            lay(1 + n * 2, UP, S, E, UPPER); lay(2 + n * 2, FORE, E, hand, LOWER);
        });
        armGeo.attributes.position.needsUpdate = true; armGeo.attributes.normal.needsUpdate = true;
    };
    // the cloth: its points are moved every frame it waves (see update)
    const n = (COLS + 1) * (ROWS + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) { const k = j * (COLS + 1) + i; uv[k * 2] = i / COLS; uv[k * 2 + 1] = 1 - j / ROWS; }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const a = j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1; idx.push(a, c, b, b, c, c + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, TIP - HOIST / 2, 0), FLY + HOIST);   // (wherever it streams: never worked out again)
    const tex = chequer();
    // (the squares give off a little light of their own after dark, so the flag can be seen on any night circuit)
    const cloth = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: 0x4a4a4a, emissiveMap: tex, emissiveIntensity: 0 }));
    cloth.userData.seeThrough = true; arm.add(cloth);
    group.position.set(L.base.x, L.base.y, L.base.z); group.rotation.y = L.heading - L.side * Math.PI / 2;
    group.userData.always = true;

    let w = 0, phase = 0, kick = 0, still = false;   // how much it is waving (0 to 1); where in the swing; a livelier wave for a car taking the flag; nothing to do
    const dx = new Float32Array(COLS + 1), dy = new Float32Array(COLS + 1), dz = new Float32Array(COLS + 1);
    const shape = () => {
        const A = SWING * (1 + 0.2 * kick), lean = REST + (LEAN - REST) * w + w * A * Math.sin(phase), nod = w * NOD * Math.sin(phase * 2);
        arm.rotation.z = -lean; arm.rotation.x = nod; arm.position.y = H + 1.36 + w * 0.1 * Math.sin(phase * 2 + 0.9);
        reach();
        // each strip of cloth, from the pole outwards, follows where the pole was going a moment before: so the cloth
        // streams out behind the pole, and whips over to the other side as the swing turns round
        let x = 0, y = 0, z = 0; const step = FLY / COLS;
        for (let i = 0; i <= COLS; i++) {
            const u = i / COLS, p = phase - SPEED * LAG * u;
            const a = w * 1.38 * Math.tanh(1.5 * A * SPEED * Math.cos(p)) - (1 - w) * 0.36, b = w * 0.85 * Math.tanh(1.1 * NOD * 2 * SPEED * Math.cos(p * 2));
            if (i) { x -= Math.sin(a) * Math.cos(b) * step; y -= Math.cos(a) * Math.cos(b) * step; z -= Math.sin(b) * step; }
            dx[i] = x; dy[i] = y; dz[i] = z;
        }
        for (let j = 0, k = 0; j <= ROWS; j++) {
            const v = j / ROWS, top = TIP - v * HOIST;
            for (let i = 0; i <= COLS; i++, k += 3) {
                const u = i / COLS, r = u * (0.05 + 0.2 * w) * (Math.sin(8.5 * u - phase * 2.7 + v * 2.1) + 0.32 * Math.sin(19 * u - phase * 5.1 - v * 3.3) * (0.4 + 0.6 * u));   // the ripples running along the cloth: a long one, and a finer flutter towards its free edge
                pos[k] = dx[i] + r * 0.35; pos[k + 1] = top + dy[i] - u * v * 0.12 * (1 - w); pos[k + 2] = dz[i] + r + (1 - w) * u * 0.1 * Math.sin(v * 3 + u * 5);
            }
        }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    };
    shape();
    return {
        group, layout: L, get waving() { return w; },   // (waving: 0 held still to 1 in full swing, for testing)
        night(on) { cloth.material.emissiveIntensity = on ? 0.55 : 0; },   // (after dark the white squares glow a little)
        // wave: should it be waving now; boost: a car is taking the flag (a livelier wave for a moment); cam: the camera's
        // place (the flag is not moved, or drawn, when it is far away)
        update(dt, wave, boost, cam) {
            if (!group.visible) return;
            const far = (cam.x - L.base.x) ** 2 + (cam.z - L.base.z) ** 2 > 450 * 450;
            cloth.visible = !far;
            const want = wave ? 1 : 0;
            if (far) { w = want; still = false; return; }
            if (!want && w === 0 && still) return;                    // (held still: nothing to work out)
            w += Math.sign(want - w) * Math.min(Math.abs(want - w), dt * 1.6);
            kick += ((boost ? 1 : 0) - kick) * Math.min(1, dt * 4);
            if (w > 0) phase += dt * SPEED * (1 + 0.45 * kick); else phase = 0;
            shape(); still = w === 0;
        }
    };
}

// The flag on the results screen for a winner: a row of thin upright strips of one chequered picture, each bobbing a
// moment after the one before it, so a wave runs along the cloth. The moving is done by style.css (.win-flag).
const STRIPS = 12;
export const winFlag = (flip = false) => `<span class="win-flag${flip ? ' flip' : ''}" aria-hidden="true"><i class="wf-pole"></i>${Array.from({ length: STRIPS }, (_, i) => `<i class="wf-s" style="--i:${i};--p:${(i % 4) * 100 / 3}%"></i>`).join('')}</span>`;
