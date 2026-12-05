// Supercar Legends: suspension for the race cars. The car's body rides on four springs: it dips its nose when braking,
// squats when accelerating, leans out of corners and bounces over kerbs and grass, while the wheels stay on the road.
// It is worked out from how each car's speed and direction change, so it works the same for you, the rivals and replays.
// It only changes how the cars look: the driving is exactly the same.
// Stage 17 added: the Formula racer's own dip and squat, the kick and rattle of a kerb, and a bent wheel's wobble.
// The player's car also gets the real parts you can see through the wheels and under the car: wishbones, coil springs
// and dampers, which move with each wheel.
import * as THREE from './lib/three.module.min.js';
import { carFrame } from './carmodel.js';

const PIVOT_Y = 0.45;                         // the body leans around a point about this high (roughly its centre of weight)
// springiness: how fast the body settles (rad/s) and how much it is damped (1 = no bounce)
const PITCH = { w: 8.5, z: 0.5, k: 0.0042, max: 0.045 };   // per m/s² of speeding up / slowing down
const ROLL = { w: 9.5, z: 0.45, k: 0.0034, max: 0.055 };      // per m/s² of cornering
const HEAVE = { w: 13, z: 0.42 };
// THE FORMULA RACER (Stage 17). It is low and stiff, so it has numbers of its own, in step with what it is asked to do:
//  - braking: the nose dips and, more than that, the tail comes up (the front springs are hard against their stops, the
//    rear ones let go), up to about one degree at full braking. Speeding up: the tail squats, about half as much.
//  - cornering: it leans out as before, under two degrees.
//  - its floor is three to four centimetres off the road, so whatever it does it is held clear of the road (STOPS:
//    the low front corner and the low rear corner of the body: how far out they are, and how far each may drop).
// Everything here is still only how the car looks. (k: radians for each m/s² of slowing, speeding up or cornering.)
const RACER = { dive: 0.00082, diveMax: 0.0185, squat: 0.00062, squatMax: 0.008, roll: 0.00119, lift: 1.0 };
const STOPS = { fx: 2.3, fz: 0.9, fd: 0.022, rx: 2.5, rz: 0.55, rd: 0.036 };
// a kerb counts as a kerb from this height under a wheel (grass and the road's own ripple are lower)
const KERB = 0.025;
// a wheel bent by a hard knock: how far its rim leans off true (radians) at the worst, and how fast it can be seen to turn
const WOBBLE = 0.085, WOBBLE_RATE = 15;

// Split a race car into the body (on springs) and the wheels, and add the suspension parts if asked.
export function fitSuspension(racer, parts = false) {
    const g = racer.model.group, wheels = racer.model.wheels;
    // (the Formula racer's wishbones are part of the car: when its parts are asked for they stay off the body, to follow the wheels)
    const links = racer.model.links || null, live = parts && links ? links.map(l => l.mesh) : [];
    // (the Off-roader has solid axles instead of wishbones: each one stays off the body and follows its two wheels)
    const axles = racer.model.axles || [];
    const sprung = new THREE.Group(); sprung.name = 'sprung';
    for (const c of [...g.children]) if (!wheels.includes(c) && !live.includes(c) && !axles.includes(c)) sprung.add(c);
    g.add(sprung);
    const R = racer.model.wheelR || racer.design.wheel;   // (wheelR: a model whose tyres are not quite the design's size says so, and they still sit on the road)
    const s = { sprung, pitch: 0, pitchV: 0, roll: 0, rollV: 0, heave: 0, heaveV: 0, lastV: 0, lastH: null, accel: 0, lat: 0,
        bumps: wheels.map(() => 0), heat: 0, corners: [], R, links: null, stiff: links ? 0.35 : racer.model.lean || 1,
        racer: !!links, kerbOn: 0, kerbHit: 0, kerbRest: 0, rattle: 0, wobA: 0, wobOn: false };   // (stiff: a Formula racer hardly leans or dips at all; a tall Off-roader leans and dips more)
    if (live.length) { s.links = links; for (const m of live) { m.matrixAutoUpdate = false; m.frustumCulled = false; } }
    else if (parts && !axles.length) { const fr = carFrame(racer.design); s.corners = wheels.map(w => buildCorner(g, w, racer.model.mats, R, racer.design, fr.pr)); }
    racer.susp = s;
    return s;
}

// a thin beam from a to b (in the corner's flat frame), merged into one geometry with others
function beamGeo(a, b, t) {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const geo = new THREE.BoxGeometry(t, t, len);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d, new THREE.Vector3(0, 1, 0));
    m.setPosition(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5));
    return geo.applyMatrix4(m);
}
function mergeGeos(list) {
    const total = list.reduce((n, x) => n + (x.index ? x.index.count : x.attributes.position.count), 0), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    let o = 0;
    for (let x of list) { if (x.index) x = x.toNonIndexed(); pos.set(x.attributes.position.array, o); nor.set(x.attributes.normal.array, o); o += x.attributes.position.array.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
}
// An A-shaped wishbone, pointing along +z, length 1 (it is stretched to fit each frame): two pivots on the body, one at the wheel
function wishboneGeo(spread) {
    const t = 0.026;
    return mergeGeos([beamGeo(new THREE.Vector3(-spread, 0, 0), new THREE.Vector3(0, 0, 1), t), beamGeo(new THREE.Vector3(spread, 0, 0), new THREE.Vector3(0, 0, 1), t),
        new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8).rotateZ(Math.PI / 2).translate(-spread, 0, 0), new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8).rotateZ(Math.PI / 2).translate(spread, 0, 0)]);
}
// A coil spring along +y, height 1 (stretched as it squashes)
function coilGeo(r, turns) {
    const pts = []; const n = turns * 14;
    for (let i = 0; i <= n; i++) { const a = (i / 14) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, i / n, Math.sin(a) * r)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.009, 5, false);
}
let SHARED = null;
function shared() {
    if (SHARED) return SHARED;
    SHARED = {
        arm: wishboneGeo(0.16), coil: coilGeo(0.042, 6),
        damper: new THREE.CylinderGeometry(0.022, 0.022, 1, 10).translate(0, 0.5, 0),
        rod: new THREE.CylinderGeometry(0.009, 0.009, 1, 6).translate(0, 0.5, 0),
        upright: new THREE.BoxGeometry(0.07, 0.3, 0.05),
        metal: new THREE.MeshStandardMaterial({ color: 0x3a3e46, metalness: 0.75, roughness: 0.38 }),
        black: new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.3, roughness: 0.55 }),
        rodMat: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12 })
    };
    for (const v of Object.values(SHARED)) if (v.isBufferGeometry) v.userData.shared = true;   // (kept when a car is thrown away)
    return SHARED;
}
// The parts at one corner: they live on the car (not on the body), so each frame they're stretched between the
// body's mounting points and the wheel
function buildCorner(g, wheel, mats, R, design, pr) {
    const S = shared(), side = wheel.userData.side, x = wheel.position.x, zo = wheel.position.z - side * 0.13, zi = wheel.position.z - side * 0.5;
    const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.frustumCulled = false; g.add(m); return m; };
    // the spring's top mount must stay under the bodywork (a low bonnet is well below the usual mounting height): the lowest
    // point of the body's skin around where the spring ends
    let skin = Infinity; const zt = Math.abs(zi + side * 0.08);
    for (const dx of [-0.07, 0, 0.07]) for (const dz of [-0.05, 0.05]) { const sAt = Math.min(1, Math.max(0, (design.L / 2 - x - dx) / design.L)); skin = Math.min(skin, pr.surfAt(sAt, Math.min(0.98, (zt + dz) / pr.width(sAt)))); }
    const springMat = mats.caliper;                            // springs painted the same colour as the brake callipers
    return {
        side, x, zo, zi, wheel,
        lower: mk(S.arm, S.metal), upper: mk(S.arm, S.metal), coil: mk(S.coil, springMat), damper: mk(S.damper, S.black), rod: mk(S.rod, S.rodMat), upright: mk(S.upright, S.metal),
        // heights at rest (y up from the ground)
        lo: R - 0.13, li: R - 0.1, uo: R + 0.12, ui: R + 0.15, top: Math.min(R + 0.44, skin - 0.06)
    };
}
// stretch a part (whose length runs along +z, or +y for springs) from point a to point b, keeping it square to the car's length
function stretchZ(m, x, ay, az, by, bz) {
    const dy = by - ay, dz = bz - az, len = Math.hypot(dy, dz);
    m.position.set(x, ay, az); m.rotation.set(Math.atan2(-dy, dz), 0, 0); m.scale.set(1, 1, len);
}
function stretchY(m, x, ay, az, by, bz) {
    const dy = by - ay, dz = bz - az, len = Math.hypot(dy, dz);
    m.position.set(x, ay, az); m.rotation.set(Math.atan2(dz, dy), 0, 0); m.scale.set(1, len, 1);
}
function spring(st, P, target, dt, key) {
    // a damped spring towards the target (pitch, roll or heave)
    // (in steps of at most 1/50 s: one long step makes the sum swing further each time until the body flies off
    // the screen. A frame is never longer than 0.05 s in the game, which is safe, but the test speed-up is not)
    const v = key + 'V', n = Math.ceil(dt / 0.02), h = dt / n;
    for (let i = 0; i < n; i++) { const a = P.w * P.w * (target - st[key]) - 2 * P.z * P.w * st[v]; st[v] += a * h; st[key] += st[v] * h; }
    if (!Number.isFinite(st[key]) || !Number.isFinite(st[v])) { st[key] = 0; st[v] = 0; }   // (and never a broken number: the body would vanish)
}

// Each frame. road(wx, wz) gives the height of the ground under a wheel (kerbs and grass are bumpy).
export function updateSuspension(r, dt, road) {
    const s = r.susp; if (!s || dt <= 0) return;
    // how hard the car is speeding up or slowing down, and cornering (smoothed a little, since replays are only 10 a second)
    let dh = s.lastH == null ? 0 : r.heading - s.lastH; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
    const acc = (r.v - s.lastV) / dt, lat = (dh / dt) * r.v;
    s.lastV = r.v; s.lastH = r.heading;
    const k = Math.min(1, dt * 12);
    s.accel += (Math.max(-30, Math.min(30, acc)) - s.accel) * k; s.lat += (Math.max(-30, Math.min(30, lat)) - s.lat) * k;
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    // the nose rises under power and dips under braking; the body leans out of the corner
    // (never so far that the nose or tail would touch the road)
    const pMax = s.racer ? RACER.diveMax : Math.min(PITCH.max, (r.design.ride || 0.1) * 0.75 / (r.design.L / 2)) * s.stiff;
    if (s.racer) {
        spring(s, PITCH, s.accel < 0 ? Math.max(-RACER.diveMax, s.accel * RACER.dive) : Math.min(RACER.squatMax, s.accel * RACER.squat), dt, 'pitch');
        spring(s, ROLL, clamp(s.lat * RACER.roll, ROLL.max), dt, 'roll');
    } else {
        spring(s, PITCH, clamp(s.accel * PITCH.k * s.stiff, pMax), dt, 'pitch');
        spring(s, ROLL, clamp(s.lat * ROLL.k * s.stiff, ROLL.max), dt, 'roll');
    }
    // bumps under each wheel, from the road
    const w = r.model.wheels, c = Math.cos(r.heading), sn = Math.sin(r.heading);
    let sum = 0, front = 0, rear = 0, left = 0, right = 0, on = 0;
    for (let i = 0; i < w.length; i++) {
        const lx = w[i].position.x, lz = w[i].userData.side * Math.abs(w[i].position.z);
        const wx = r.x + lx * c + lz * sn, wz = r.z - lx * sn + lz * c;       // the wheel's place on the ground
        const h = road ? road(wx, wz, r) : 0;
        s.bumps[i] += (h - s.bumps[i]) * Math.min(1, dt * 40);
        w[i].position.y = s.R + s.bumps[i];
        sum += s.bumps[i];
        if (w[i].userData.front) front += s.bumps[i]; else rear += s.bumps[i];
        if (w[i].userData.side > 0) right += s.bumps[i]; else left += s.bumps[i];
        if (s.bumps[i] > KERB) on |= 1 << i;
    }
    // KERBS. The moment a wheel climbs one the body gets a short kick up and away from it, which the springs then settle;
    // and while any wheel is on one at speed the car 'rattles' (0 to 1: race.js shakes the driver's camera a little by it).
    // (one kick as it climbs on, not one for every ridge: no more than three a second)
    const speed = Math.abs(r.v), fresh = on & ~s.kerbOn; s.kerbOn = on; s.kerbRest = Math.max(0, s.kerbRest - dt);
    if (fresh && road && speed > 8 && !s.kerbRest) {
        s.kerbRest = 0.33;
        const kk = Math.min(1, speed / 45); let side = 0;
        for (let i = 0; i < w.length; i++) if (fresh & (1 << i)) side += w[i].userData.side;
        s.heaveV += 0.13 * kk; s.rollV -= Math.sign(side) * 0.3 * kk * (s.racer ? 0.5 : 1); s.kerbHit = Math.max(s.kerbHit, kk);
    }
    const rt = on && road && speed > 8 ? Math.min(1, speed / 55) : 0;
    s.rattle += (rt - s.rattle) * Math.min(1, dt * (rt > s.rattle ? 30 : 6)); if (!(s.rattle > 0.002)) s.rattle = 0;   // (and never a broken number)
    // A BENT WHEEL. damage.js keeps which wheels have had a hard knock (wob: 0 to 1 each), until the pit crew change
    // them. The rim leans off true and the lean goes round with the wheel, so it wobbles. (Shown turning no faster than
    // the eye can follow.) Only the part that spins is leant: the wheel's place on the road is never touched.
    const wob = r.damage && r.damage.wob;
    if (wob && (wob[0] > 0 || wob[1] > 0 || wob[2] > 0 || wob[3] > 0)) {
        s.wobA += Math.min(speed / s.R, WOBBLE_RATE) * dt; if (!(s.wobA < 1e4)) s.wobA = 0;
        for (let i = 0; i < w.length; i++) { const sp = w[i].userData.spin, a = (wob[i] || 0) * WOBBLE; if (sp) { sp.rotation.x = a * Math.cos(s.wobA + i * 1.9); sp.rotation.y = a * Math.sin(s.wobA + i * 1.9); } }
        s.wobOn = true;
    } else if (s.wobOn) { for (let i = 0; i < w.length; i++) { const sp = w[i].userData.spin; if (sp) { sp.rotation.x = 0; sp.rotation.y = 0; } } s.wobOn = false; }
    // the body follows the bumps through the springs (softened), and tips over them
    spring(s, HEAVE, sum / w.length * 0.6, dt, 'heave');
    const L = r.design.L * 0.6, W = r.design.W * 0.85;
    const pitch = clamp(s.pitch + (front - rear) / 2 / L * 0.6, pMax * 1.2), roll = clamp(s.roll - (right - left) / 2 / W * 0.6, ROLL.max * 1.2);
    // (the Formula racer: as the nose dips the whole body comes up a little, so it is the tail that rises most; and its
    // low corners are held off the road, as a real car's bump stops and plank would hold them)
    let heave = s.heave;
    if (s.racer) {
        if (pitch < 0) heave -= pitch * RACER.lift;
        const ar = Math.abs(roll), over = Math.max(-pitch * STOPS.fx + ar * STOPS.fz - heave - STOPS.fd, pitch * STOPS.rx + ar * STOPS.rz - heave - STOPS.rd);
        if (over > 0) heave += over;
    }
    // turn and lift the body around its pivot
    const sp = s.sprung;
    sp.rotation.set(roll, 0, pitch);
    const cy = PIVOT_Y;
    // keep the pivot where it was: position = pivot - rotated(pivot), plus the rise and fall
    sp.position.set(cy * Math.sin(pitch), heave + cy - cy * Math.cos(pitch) * Math.cos(roll), -cy * Math.sin(roll));
    // brakes glow when you brake hard from speed, and cool down slowly
    if (s.accel < -7 && r.v > 15) s.heat = Math.min(1, s.heat + dt * (-s.accel - 7) * 0.045);
    else s.heat = Math.max(0, s.heat - dt * 0.16);
    const bm = r.model.mats.brake; if (bm && bm.emissive) bm.emissiveIntensity = s.heat * s.heat * 3.2;
    // brake lights: brighter while the car is slowing down hard (so you can see the car in front braking). Cars that
    // carry a real brake signal (r.tails, set in race.js) light from that instead, so a replay shows the actual pedal.
    const tl = r.model.mats.tail;
    if (tl && !r.tails) { if (s.tailBase == null) s.tailBase = tl.emissiveIntensity; const want = s.accel < -4 && r.v > 2 ? 1.7 : 1; s.tailK = (s.tailK || 1) + (want - (s.tailK || 1)) * Math.min(1, dt * 14); tl.emissiveIntensity = s.tailBase * s.tailK; }
    // the spinning wheels blur into a soft disc at speed
    const blur = r.model.mats.spinBlur; if (blur) { blur.opacity = Math.max(0, Math.min(0.5, (Math.abs(r.v) - 9) / 45)); blur.visible = blur.opacity > 0.02; }
    // the Formula racer's links: each corner's set is one piece, sheared so that its inner ends ride with the body
    // and its outer ends with the wheel (y moves by a + k * z)
    if (s.links) for (const q of s.links) {
        const bodyDy = heave + q.x * pitch - q.zi * roll, k = (q.wheel.position.y - s.R - bodyDy) / (q.zo - q.zi), e = q.mesh.matrix.elements;
        e[9] = k; e[13] = bodyDy - k * q.zi; q.mesh.matrixWorldNeedsUpdate = true;
    }
    // a solid axle rides with its two wheels, tipping when one of them is higher than the other
    for (const ax of r.model.axles || []) {
        let dl = 0, dr = 0, n = 0, zw = 1;
        for (let i = 0; i < w.length; i++) if (Math.abs(w[i].position.x - ax.position.x) < 0.05) { if (w[i].userData.side > 0) dr = s.bumps[i]; else dl = s.bumps[i]; zw = Math.abs(w[i].position.z); n++; }
        if (n) { ax.position.y = s.R + (dl + dr) / 2; ax.rotation.x = Math.atan2(dl - dr, 2 * zw); }
    }
    // the suspension parts follow
    for (const q of s.corners) {
        const wx = q.x, bodyDy = heave + q.x * pitch - q.side * Math.abs(q.zi) * roll, wheelDy = q.wheel.position.y - s.R;
        stretchZ(q.lower, wx, q.li + bodyDy, q.zi, q.lo + wheelDy, q.zo);
        stretchZ(q.upper, wx, q.ui + bodyDy, q.zi, q.uo + wheelDy, q.zo);
        // the coil-over runs from the outer end of the lower wishbone up to a mount on the body
        const by = q.lo + wheelDy + 0.02, bz = q.zo - q.side * 0.08, ty = q.top + bodyDy, tz = q.zi + q.side * 0.08;
        stretchY(q.coil, wx, by + 0.06, bz, ty - 0.03, tz);
        stretchY(q.damper, wx, by, bz, by + (ty - by) * 0.5, bz + (tz - bz) * 0.5);
        stretchY(q.rod, wx, by, bz, ty, tz);
        q.upright.position.set(wx, (q.lo + q.uo) / 2 + wheelDy, q.zo + q.side * 0.02);
        q.upright.rotation.set(0, q.wheel.userData.front ? (q.wheel.rotation.y - (q.side < 0 ? Math.PI : 0)) : 0, 0);
    }
}
// a sudden jolt (hitting a barrier or another car)
export function jolt(r, amount) { const s = r.susp; if (s) { s.heaveV += amount; s.rollV += (Math.random() - 0.5) * amount * 2; } }
