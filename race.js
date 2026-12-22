// Formula for Victory: the racing (grown from the driving part of Supercar Legends).
// Arcade driving, not a simulator. Eleven single-seaters (or twenty-two: two a team), real circuits traced from OpenStreetMap (see track.js and circuits/).
import * as THREE from './lib/three.module.min.js';
import * as SC from './scenery.js';
import { Effects } from './effects.js';
import { Damage } from './damage.js';
import { PhysFx, fxRandom } from './physfx.js';
import { buildCockpit } from './cockpit.js';
import { fitSuspension, updateSuspension, jolt } from './suspension.js';
import { ReflectionProbe, reflectiveMaterials } from './reflections.js';
import { kerbHeight } from './trackdetail.js';
import { buildTrackData, buildTrackMeshes, KERB_KS, KERB_W } from './track.js';
import { RaceSound } from './soundfx.js';
import { Weather, WEATHERS, weatherLook } from './weather.js';
import * as BD from './backdrop.js';
import { Post } from './post.js';
import { createCar, carStats, setPaintGloss, setDrsFlap } from './carmodel.js';
import { teamDesign } from './teamdesign.js';
import { pitLayout, buildPitMarks, PitPanel, BAY_GAP, SWAP } from './pitstop.js';
import { buildFlag, winFlag } from './flag.js';
import { setTracksideLevel, Sections } from './trackside.js';

// =====================================================================
//  THE TRACK (built by track.js from the circuit's data; everything else is placed along it)
// =====================================================================
let TRACK = null, T = null;            // the circuit's data, and its samples (a point every 2 m round the lap)
let N = 0, samples = null, trackLen = 0;
const sampleAt = d => T.sampleAt(d);
const wrapAngle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const lineAt = d => T.lineAt(d);
const pathAt = (d, extraOffset = 0, lineScale = 0.9) => T.pathAt(d, extraOffset, lineScale);
// the starting grid: two staggered columns behind the line [metres behind the line, metres from the middle of the road].
// CARS: how many cars are on the grid in this race: 11 (one a team), or 22 (two a team: the set-up screen's "Cars on
// the grid"). Eleven cars are 8 m apart, as they always were. Twenty-two are 8 m apart too (the last box is 180 m
// behind the line) unless the circuit's start straight is too short for that: the circuit then gives its own, shorter
// gap (gridGap22 in its data), so that every box is on the straight and none is round the corner before it.
let CARS = 11, GRID = [];
const gridFor = (c, cars) => { const gap = cars > 11 && c && c.gridGap22 >= 5.6 && c.gridGap22 <= 8 ? c.gridGap22 : 8; return Array.from({ length: cars }, (_, k) => [-12 - k * gap, k % 2 ? -3.2 : 3.2]); };
function buildTrack(scene) {
    setTracksideLevel(quality);   // (the buildings made in Blender come at three levels of detail: see trackside.js)
    const made = buildTrackMeshes(T, GRID), group = made.group, b = T.box;
    const bounds = { minX: b.minX - 260, maxX: b.maxX + 260, minZ: b.minZ - 260, maxZ: b.maxZ + 260 };
    // scenery for this circuit (see circuits/): ground, trees, stands, pits and landmarks
    const ctx = { group, T, circuit: TRACK, samples, N, trackLen, pathAt, nearTrack: T.nearTrack, bounds, theme: TRACK.theme, quality: SC.QUALITY[quality] };
    SC.tyreMarks(ctx);
    const extra = SC.decorate(ctx);
    group.traverse(o => { if (o.isMesh && !o.receiveShadow && o.material && !o.material.transparent) o.receiveShadow = true; });
    // Distance culling: anything lost in the haze isn't drawn at all (big buildings give up a little sooner). Each piece of
    // scenery is measured once here; track.js then switches them on and off a few times a second.
    const listed = new Set(made.lod.map(l => l.o)), box = new THREE.Box3(), ball = new THREE.Sphere(), ownLooks = (TRACK.backdrop && TRACK.backdrop.looks) || {}, ownLook = ownLooks[TRACK.time] || ownLooks.sunny, hazeEnd = ((ownLook && ownLook.fog) || SC.THEMES[TRACK.theme].fog)[1];   // (where this circuit's haze is complete)
    for (const o of group.children) {
        if (listed.has(o) || o.userData.always) continue;
        box.setFromObject(o); if (box.isEmpty()) continue;
        box.getBoundingSphere(ball); if (ball.radius > 700) continue;        // (the ground, the far hills)
        made.lod.push({ o, c: ball.center.clone(), far: Math.min(o.userData.far || 1e9, hazeEnd) + ball.radius });
    }
    scene.add(group);
    return { lightMats: made.lightMats, group, stands: ctx.standList || [], trees: ctx.treeCount || 0, lod: made.lod, noProbe: group.children.filter(o => o.userData.noProbe), setLook: extra.setLook, update: dt => { made.update(camera.position, splitNow() ? seats[1].camera.position : null); extra.update(dt, { tunnel: tunnelNow, cam: camera.position }); } };
}

// =====================================================================
//  CARS: every car is the Formula racer (formula.js), in its team's colours
// =====================================================================
const G = 9.81;
// Arcade numbers for a Grand Prix car: huge grip and brakes, so it feels like one, but forgiving
function perf(stats, factor = 1) {
    const vmax = stats.mph * 0.44704 * factor;
    const a0 = 27.78 / stats.z62 / (1 - 0.5 * 27.78 / (stats.mph * 0.44704)) * factor;
    return { vmax, a0, grip: G * 2.1 * factor, brake: 21 };
}
function blobShadow() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.075;   // (just above the kerb tops)
    m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -2;
    return m;
}
// throw away a car's contact shadow (each car has its own little picture for it)
function dropBlob(m) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }
// The paint's deep gloss (a clear coat over the colour: see setPaintGloss in carmodel.js). High graphics: every car.
// Medium and Low: your own car only; the rivals keep the cheaper version, which costs a tablet less than their paint
// did before the gloss was added.
const fullGloss = isPlayer => isPlayer || quality === 'high';
// the camera pod of a team's second car, and where it sits (on top of the car, just behind the driver's helmet).
// v59: it was a small block, lower than the rear wing, so from behind (the usual view) the wing hid it. Now it is a
// T-shaped camera on a short mast, its bar standing clear above the rear wing, and the rear wing's top edge and the tops
// of its end plates wear the same bright colour: marks at the back of the car that can be told from a few cars away.
function podPlace(model) {
    const root = model.farGroup || model.group, at = new THREE.Vector3(-0.45, 1.0, 0);
    root.updateMatrixWorld(true);
    // (the helmet is the last thing in the plain far-away car: see createPackCar. The pod goes behind and above it, on the top of the engine cover)
    const lid = model.farGroup && model.farGroup.children[model.farGroup.children.length - 1];
    if (lid) { at.copy(lid.position); at.x -= 0.44; at.y += 0.185; }
    else { box.setFromObject(root); at.set((box.min.x + box.max.x) / 2 - 0.3, box.max.y + 0.03, 0); }
    // (the rear wing: the last 60 cm of the body, wheels left out. Its top, and how far out its end plates stand)
    let wing = null;
    if (model.farGroup) {
        let x0 = 1e9, top = 0, half = 0;
        const body = model.farGroup.children.filter(o => o.isMesh && o !== lid && o.position.lengthSq() === 0);
        for (const o of body) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) x0 = Math.min(x0, P.getX(i)); }
        for (const o of body) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (P.getX(i) < x0 + 0.6) top = Math.max(top, P.getY(i)); }
        for (const o of body) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) if (P.getX(i) < x0 + 0.6 && P.getY(i) > top - 0.15) half = Math.max(half, Math.abs(P.getZ(i))); }
        if (top > 0.5 && half > 0.2) wing = { x0, top, half };
    }
    return { at, wing };
}
// the pod's shape, all in one piece: the mast and the bar of the camera, a bright strip along the rear wing's top edge, and a cap along the top of each end plate
function podShape({ at, wing }) {
    const top = Math.max(at.y + 0.25, wing ? wing.top + 0.22 : 0), parts = [[at.x, (at.y - 0.05 + top) / 2, 0, 0.16, top - at.y + 0.05, 0.05], [at.x, top + 0.07, 0, 0.3, 0.14, 0.7]];
    if (wing) { parts.push([wing.x0 + 0.03, wing.top - 0.025, 0, 0.06, 0.08, wing.half * 2]); for (const side of [1, -1]) parts.push([wing.x0 + 0.29, wing.top - 0.1, side * (wing.half + 0.012), 0.56, 0.22, 0.05]); }
    const pos = [], nor = [], idx = [];
    for (const [x, y, z, l, h, w] of parts) {
        const g = new THREE.BoxGeometry(l, h, w), P = g.attributes.position, Nn = g.attributes.normal, base = pos.length / 3;
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); }
        for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
        g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx);
    return out;
}
function makeRacer(design, factor, isPlayer) {
    const model = createCar(design, { merge: true, lite: !isPlayer }), stats = carStats(design);   // rivals use the lighter build
    setPaintGloss(model, fullGloss(isPlayer));
    const holder = new THREE.Group(), blob = blobShadow(); holder.add(model.group, blob);
    // The car's shadow on the road is cast by ONE simple copy of its shape (see farModel) instead of its forty parts.
    // The copy is only seen by the sun's shadow camera (layer 1), never by the camera you watch through.
    model.group.traverse(o => { if (o.isMesh) o.castShadow = false; });
    // a soft contact shadow right under the car (with the sun's shadows on, a lighter one, so the car sits on the road)
    blob.material.opacity = renderer && renderer.shadowMap.enabled ? 0.55 : 1;
    const racer = { design, model, holder, blob, stats, perf: perf(stats, factor), isPlayer, x: 0, y: 0, z: 0, heading: 0, v: 0, steer: 0, d: 0, idx: 0, lap: 0,
             lapStart: 0, lastLat: 0, finished: null, best: null, half: false, wheelSpin: 0, lineOffset: 0, lat: 0, latV: 0,
             laps: [], lineStart: 0, hitAt: -9 };   // (laps: every lap time; lineStart: when it first crossed the line after the start; hitAt: its last bump)
    // the red lights on the back (brake light): found once, then lit brighter while the car brakes (see brakeLights)
    racer.tails = []; model.group.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.userData.brakeLight && !racer.tails.includes(m)) racer.tails.push(m); });
    // and a soft glow round it, so the brake light can be seen from behind (the lamp itself is only a few centimetres)
    if (model.group.userData.rainLight) {
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff2010, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
        glow.geometry.userData.shared = true; glow.position.copy(model.group.userData.rainLight); glow.visible = false; glow.renderOrder = 2;
        model.group.add(glow); racer.glow = glow;
    }
    // a team's SECOND car (twenty-two on the grid) carries a bright T-shaped camera on top, behind the driver's head, and bright caps on its rear wing's end plates: how you tell team-mates apart (see podPlace)
    if (design.second && design.pod) {
        const mat = new THREE.MeshStandardMaterial({ color: design.pod, roughness: 0.35, metalness: 0.1, emissive: design.pod, emissiveIntensity: 0.4 }), where = podPlace(model);
        for (const root of [model.group, model.farGroup]) if (root) root.add(new THREE.Mesh(podShape(where), mat));   // (a shape of its own each: a crash can dent it)
        racer.podMat = mat;
    }
    racer.far = farModel(model); holder.add(racer.far);   // (made before the springs go in, while every part is in its resting place)
    racer.shadowCaster = new THREE.Mesh(racer.far.geometry, racer.far.material); racer.shadowCaster.position.copy(racer.far.position); racer.shadowCaster.quaternion.copy(racer.far.quaternion);
    racer.shadowCaster.layers.set(1); racer.shadowCaster.castShadow = true; holder.add(racer.shadowCaster);
    fitSuspension(racer, isPlayer && quality !== 'low');     // the body rides on springs; your own car shows its suspension parts
    return racer;
}
// A rival seen from a distance: the whole car as ONE simple shape, each part in its own plain colour. A full car is about
// forty separate pieces for the tablet to draw; with ten rivals that adds up, so only the cars near you are drawn in full.
const mapColours = new Map(), pix = document.createElement('canvas'); pix.width = pix.height = 1;
function averageColour(tex) {
    if (mapColours.has(tex.uuid)) return mapColours.get(tex.uuid);
    const c = new THREE.Color(1, 1, 1);
    try { const x = pix.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.drawImage(tex.image, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; if (d[3] > 8) c.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); } catch (e) { /* keeps white */ }
    mapColours.set(tex.uuid, c); return c;
}
// a picture's pixels (shrunk to at most 256 across), to read colours from by texture position (u, v)
const pixelCache = new Map();
function pixelsOf(tex) {
    if (pixelCache.has(tex.uuid)) return pixelCache.get(tex.uuid);
    let out = null;
    try {
        const img = tex.image, iw = img.width || img.videoWidth, ih = img.height || img.videoHeight;
        if (iw && ih) {
            const k = Math.min(1, 256 / Math.max(iw, ih)), w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
            const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
            const d = x.getImageData(0, 0, w, h).data, rep = tex.repeat, off = tex.offset, flip = tex.flipY;
            out = { at(u, v, c) {
                u = u * rep.x + off.x; v = v * rep.y + off.y; u -= Math.floor(u); v -= Math.floor(v);
                const px = Math.min(w - 1, Math.floor(u * w)), py = Math.min(h - 1, Math.floor((flip ? 1 - v : v) * h)), k4 = (py * w + px) * 4;
                return d[k4 + 3] < 8 ? c.setRGB(1, 1, 1) : c.setRGB(d[k4] / 255, d[k4 + 1] / 255, d[k4 + 2] / 255, THREE.SRGBColorSpace);
            } };
        }
    } catch (e) { out = null; }
    pixelCache.set(tex.uuid, out); return out;
}
function farModel(model) {
    const pos = [], nor = [], col = [], idx = [], v = new THREE.Vector3(), c = new THREE.Color(), m = new THREE.Matrix4(), n3 = new THREE.Matrix3();
    // (the Blender-built car hands over a plainer set of parts made for this: see farGroup in newcar.js)
    const root = model.farGroup || model.group;
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    root.traverse(o => {
        const mat = o.material;
        if (!o.isMesh || !o.visible || !mat || Array.isArray(mat) || mat === model.mats.spinBlur || (mat.transparent && mat.opacity < 0.6) || !o.geometry.attributes.normal) return;
        const g = o.geometry, P = g.attributes.position, Nn = g.attributes.normal, base = pos.length / 3;
        m.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m);
        c.copy(mat.color || c.set(0xffffff));
        // a painted picture (the livery: stripes, number, sponsors) is copied onto the corners of the triangles, so the
        // simple car still shows its team's colours in the right places; other pictures just give their average colour
        const pic = mat.map && mat.map.image && g.attributes.uv ? pixelsOf(mat.map) : null, U = g.attributes.uv, tc = new THREE.Color();
        const own = mat.vertexColors && g.attributes.color ? g.attributes.color : null;   // (a part's own colours and corner shadows, painted on its points)
        if (mat.map && mat.map.image && !pic) c.multiply(averageColour(mat.map));
        if (mat.metalness > 0.6) c.multiplyScalar(0.75);             // (bare metal reads a little darker without its reflections)
        for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
            v.fromBufferAttribute(Nn, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
            if (pic) pic.at(U.getX(i), U.getY(i), tc).multiply(c); else tc.copy(c);
            if (own) { tc.r *= own.getX(i); tc.g *= own.getY(i); tc.b *= own.getZ(i); }
            col.push(tc.r, tc.g, tc.b);
        }
        if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 }));
    mesh.position.copy(model.group.position); mesh.quaternion.copy(model.group.quaternion); mesh.visible = false;
    return mesh;
}
// how close a rival must be to be drawn in full (a full car is about forty pieces to draw; the simple one is one)
const fullDetailAt = () => quality === 'high' ? 60 : quality === 'medium' ? 24 : 16;
// show a rival in full, or as its simple far-away shape
function showDetail(r, full) {
    if (!r.far || r.fullOn === full) return;
    r.fullOn = full; r.far.visible = !full;
    r.model.group.visible = full;
}
// The eleven made-up teams and their drivers live in teams.js (the one place their names, colours and numbers are kept).
export const TEAMS = window.FFV.TEAMS, YOU_TAG = window.FFV.youTag;   // (you are shown by your driver's own name, with a small YOU tag)
const ENTRY = e => window.FFV.entry(e);   // (a car on the grid: 0 to 10 the teams' first cars, 11 to 21 their second cars. See teams.js)
// (each team's car and helmet colours are put together in teamdesign.js, which the Driver Cards' pictures use too)
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th');

// =====================================================================
//  STATE
// =====================================================================
let renderer, scene, camera, raf = null, started = false, lastT = 0;
let sky = null, sun = null, hemi = null, efx = null, dmg = null, pfx = null, headlight = null, carGlow = null, look = null, elapsed = 0;
let timeOfDay = 'day';
let weatherKind = Object.keys(WEATHERS).includes(store('raceWeather', 'sunny')) ? store('raceWeather', 'sunny') : 'sunny', weather = null;
// graphics quality: 'auto' picks a level and steps down if the frame rate drops
let qualitySetting = store('raceQuality', 'auto'), quality = qualitySetting === 'auto' ? autoQuality() : qualitySetting;
// 'auto': the level this device settled on last time, or a first guess
function autoQuality() { const q = store('autoLevel', null); return SC.QUALITY[q] ? q : SC.guessQuality(); }
let world = null, player = null, rivals = [], ghost = null, mode = 'race', difficulty = 'medium';   // mode: 'race', 'trial', or 'quali' (qualifying: alone on the track, before a race)
let gridOrder = null, quali = null;               // the starting grid (team numbers, pole first) once it is known; this qualifying session (see QUALIFYING)
const SPREAD = 0.06 * 9 / 10;                      // the slowest rival's pace is this much under the quickest's (ten rivals or twenty-one: the same spread from front to back)
let lapsChosen = 3, playerTeam = 5, onExit = null; // set by the menus (see start)
let onGrid = null;                                // told the grid as soon as qualifying has set it (the championship saves it)
let champ = null;                                 // a championship race: { round, of, field, points, onFinish } (see start)
let race = null;                                  // { phase: 'grid'|'lights'|'go'|'done', t, lightsT, results }
const CHASE = { medium: 0.03, hard: 0.05 }, CHASE_FROM = 1.5, CHASE_FULL = 4, CHASE_PUSH = 5, CHASE_EASE = 1.5;   // jeopardy when you lead: see driveRival
// DRS (races only; in the code it is still called a "boost"): three a race. The flap on the rear wing opens for
// BOOST_TIME seconds and the car slips through the air: less air drag (DRS_DRAG: the share that is left), a higher top
// speed (BOOST_TOP) and a stronger push (BOOST_PUSH). Close behind another car it does more still, the tow: full
// within DRS_TOW_NEAR metres and fading out by DRS_TOW_FAR, worth DRS_TOW_TOP more top speed and DRS_TOW_DRAG less of
// the drag that is left. Speed only: DRS never changes the grip, the steering or the braking. A pit stop gives all
// three back. On Medium and Hard the rivals have some too: theirs is exactly what it was before DRS (RIVAL_BOOST_TIME
// seconds of RIVAL_BOOST_TOP and RIVAL_BOOST_PUSH). A rival's top speed has no air drag to fight, so your numbers would
// do far more for it; and even one second longer was enough to keep a driver who leans on the driving help stuck in
// the pack on Medium (see the read-me).
const BOOSTS = 3, BOOST_TIME = 7, BOOST_TOP = 1.03, BOOST_PUSH = 1.5, DRS_DRAG = 0.6, DRS_TOW_NEAR = 25, DRS_TOW_FAR = 45, DRS_TOW_TOP = 0.04, DRS_TOW_DRAG = 0.3,
    RIVAL_BOOSTS = { easy: 0, medium: 2, hard: 4 }, RIVAL_BOOST_TIME = 3, RIVAL_BOOST_TOP = 1.06, RIVAL_BOOST_PUSH = 1.35;
// PIT STOPS: see pitstop.js for the painted box and the wheel-changing game, and PIT STOPS YOU MUST MAKE just below.
// PIT: where this circuit's box, lane and bays are. The crew help you in (see pitGuide) all along the painted lane
// (PIT.lane: up to 260 m before the box); PIT_HARD how hard they can slow the car (1.4 times its own brake pedal: a pit limiter, so a
// late lift still stops in the box) and PIT_EASE the share of that they plan to use; and PIT_CATCH the speed (metres
// a second, about 18 mph) under which a car in the box is caught even with GO held down. None of it touches the grip.
let PIT = null, pitMarks = null, pitPanel = null;
let flagPost = null;                              // the marshal with the chequered flag by the finish line (see flag.js, and THE CHEQUERED FLAG below)
const PIT_WAIT = 15, PIT_EACH = 0.6;             // (a driver who has changed no wheel, or not all four, after PIT_WAIT seconds: the crew change the rest themselves, one every PIT_EACH seconds, so a race can never be left standing in the box)
const PIT_HARD = 1.4, PIT_EASE = 0.85, PIT_CATCH = 8, PIT_SHOW = 0.5;   // (PIT_SHOW: seconds the four green ticks stay on screen before you are let go; your time then
                                                  // stays up as you drive away: standing still to read it cost a second and a half the rivals never lose)
// PIT STOPS YOU MUST MAKE (Stage 14). With "Pit stops: On" (pitsOn: the set-up screen's choice; the Extreme championship
// always has them) a race of 5 laps or more has pit stops that EVERY car must make: 5 laps, one, on lap 3; 10 laps, on
// laps 3 and 7 (the table is FFV.pitLaps in season.js). There is no strategy and no extra stop: the box is only open
// when a stop is due, or overdue. With "Pit stops: Off", or in a shorter race, there are none at all: no painted box,
// no boards, no banner, the rivals drive on, and nobody's tyres wear.
// PITS holds this race's stops as the laps that BEGIN at the line just before the box, counted from 0 (the box is a few
// metres past the start line, so "pit on lap 3" is the stop made as lap 3 begins: 2 in PITS). Every car has pitDone: how
// many of them it has dealt with. Its next stop is DUE once the box ahead belongs to that lap (pitOwed), and OVERDUE
// once the car has driven past the last bay without making it. A stop, however late, puts everything right from then
// on: one stop deals with every stop due so far (and the next is still due on its own lap).
// WORN TYRES are the price of an overdue stop. wearOf(car) is how far the car has driven since the stop it missed, in
// laps: it grows with every metre, so nothing ever changes in a step. wearK turns that into the share of its TOP SPEED
// the car has left: WEAR_FIRST of it goes over the first lap (15%: a stop missed once costs a few seconds, and you can
// put it right next time round), then the tyres fall apart: WEAR_THEN more over the second lap (65%), down to WEAR_FLOOR
// (a fifth of top speed, about 38 mph, from two laps overdue). A plain 15% a lap was not enough: at Monaco nearly all
// of the lap is slower than 85% of top speed anyway, and a driver who never stopped still won on Easy.
// TOP SPEED ONLY: never the grip, the steering or the braking (the same rule as the weather, DRS, jeopardy, the crew's
// help and the bumps). The numbers were chosen by racing a flat-out test driver who never stops against the rivals at
// every level on every circuit: it must never finish in the top three (see the read-me for the table).
let pitsOn = true, PITS = [];
let WEAR_FIRST = 0.15, WEAR_THEN = 0.65, WEAR_FLOOR = 0.2;   // ("let", and PIT_QUEUE and PIT_CLEAR below: a test can try other numbers, see wearForTest)
const PIT_CALL = 0.3;                             // the team call you in over the last part of the lap before a stop: this share of a lap before the box
let PIT_QUEUE = 10, PIT_CLEAR = 1.5;             // a rival whose bay is busy comes in slowly to wait for it, for up to PIT_QUEUE seconds (longer than that and it stops next lap instead); PIT_CLEAR: seconds for the car before it to get clear
const pitsOpen = () => mode === 'race' && PITS.length > 0;
// this race's stops (__pits: testing only, pit stops in a shorter race: true for one on lap 2, or the laps, e.g. [2, 3])
function pitPlan() {
    const t = window.__pits, laps = Array.isArray(t) ? t : t ? [2] : pitsOn ? window.FFV.pitLaps(raceLaps()) : [];
    return mode === 'race' ? laps.filter(l => Number.isInteger(l) && l >= 2 && l <= raceLaps()).map(l => l - 1) : [];
}
const pitOwed = (r, lap) => r.pitDone < PITS.length && lap >= PITS[r.pitDone];   // (lap: the lap that the box ahead belongs to)
const pitsDue = lap => { let n = 0; while (n < PITS.length && PITS[n] <= lap) n++; return n; };   // how many stops are due by this lap
// the lap a car is on as the line sees it: r.lap, except when it has been pushed or has reversed back over the line it
// had already crossed (lapCrossing keeps the count then, so that lap is not counted twice): behind the line it is
// still on the lap before. (Without this a shunt back over the line on the lap a stop is due wore the tyres a whole lap at once.)
const lapOn = r => !r.half && r.idx > N * 0.6 ? r.lap - 1 : r.lap;
function wearOf(r) { return PIT && r.pitDone < PITS.length ? Math.max(0, lapOn(r) + samples[r.idx].d / trackLen - PITS[r.pitDone] - PIT.to / trackLen) : 0; }
const wearK = w => !(w > 0) ? 1 : Math.max(WEAR_FLOOR, w <= 1 ? 1 - WEAR_FIRST * w : 1 - WEAR_FIRST - WEAR_THEN * (w - 1));
// =====================================================================
//  THE DRIVERS' SEATS: one for a race on your own, two for a two-player race (the screen is then split in two).
//  Each seat has its own car, camera, part of the screen, controls, dials and engine sound. Nearly everything below is
//  written for ONE driver ("player", "camera", "camMode", "input", "ui" and so on): use(seat) makes those names mean
//  that seat's, so the same code serves both drivers. Between frames they always mean the first seat's, so a race
//  on your own runs exactly as it always did. Things every car shares are in "field" (the drivers first, then the
//  rivals) and "humans" (just the drivers).
// =====================================================================
// what a driver is pressing. left/right/gas/brake: a key or a touch button (all or nothing); steer, gasA and brakeA:
// a game controller's stick and triggers, which say how far they are pushed (steer: 1 fully left; the others 0 to 1)
// stick: the thumb stick on a touch screen, which also says how far (1 fully left)
const newInput = () => ({ left: false, right: false, gas: false, brake: false, tilt: 0, steer: 0, gasA: 0, brakeA: 0, stick: 0 });
let input = newInput();
let allSeats = [], seats = [], seat = null, split = false, splitStack = false, splitTurn = 0, humans = [], field = [];   // (allSeats: every seat ever made; seats: the ones in this race; split: two players; splitStack: one view above the other)
let ui = null;                                    // this seat's part of the page: its view, dials, map, messages and boost button
const NOBODY = [], size = { w: 1, h: 1 };         // (size: the racing picture, in CSS pixels)
const WAIT_FOR = 45;                              // two players: seconds the race waits for the second driver once the first is home
// RACING A FRIEND OVER WI-FI (see netrace.js, which does the talking). "net" is that race's link, or null in every other
// kind of race, when none of this does anything. Two, three or four people, each on their own device. On the HOST's
// device each friend's car is one more driver's seat with no part of the screen (seat.remote): it is driven by the
// steering and pedals that friend's device sends, with the very same driving code. On the JOINER's device only your own car is driven here; every other car is placed where the host
// says it is (a "puppet": see netrace.js), and the host keeps the time, marks the cars and decides every bump (this
// device works out its own car's bumps as well, so that it answers at once: see the main loop).
let net = null;
const multi = () => split || !!net;               // more than one person in this race (so: no records or trophies, and the race waits for the last one home)
const joining = () => !!net && !net.host;         // this device joined somebody else's race
const remote = s => !!(s && s.remote);            // a seat driven from another device
const quiet = () => remote(seat);                 // (the friend's car makes its noises, messages and shakes on the friend's device, not here)
const loud = () => soundOn && !!window.playSound && !quiet();
function keep() { if (seat) Object.assign(seat, { player, camMode, tunnelNow, lastHud, lastBoostHud, lastPitHint, lastPitM, flashTimer, pitPanel, engine, mapCtx }); }
function use(s) {
    if (seat === s || !s) return;
    keep(); seat = s;
    ({ player, camera, camMode, input, camPos, camLook, tunnelNow, lastHud, lastBoostHud, lastPitHint, lastPitM, flashTimer, pitPanel, engine, mapCtx, ui } = s);
}
// do something for each seat in the race, or for one seat, and come back to the seat we were on
function each(fn) { const was = seat; for (const s of seats) { use(s); fn(s); keep(); } use(was); }
function as(s, fn) { const was = seat; use(s); try { return fn(); } finally { keep(); use(was); } }
function clearInput(s = null) { for (const k of s ? [s] : allSeats) Object.assign(k.input, { left: false, right: false, gas: false, brake: false, steer: 0, gasA: 0, brakeA: 0, stick: 0 }); if (!s || s === allSeats[0]) stickLetGo(); }
function seatUi(i) {
    const $ = id => document.getElementById(id);
    if (i === 0) return { view: $('race-view'), hud: $('race-hud'), tower: $('race-tower'), map: $('race-map'), flash: $('race-flash'), corner: $('race-corner'), slip: $('race-slip'), pitHint: $('race-pit-hint'), boost: $('race-boost'), boostN: $('race-boost-n'), count: $('race-count'), wait: null };
    // the second driver's part of the screen: the same dials again (its boost button only shows how many are left)
    const view = document.createElement('div'); view.className = 'race-view two'; view.id = 'race-view-' + (i + 1); view.hidden = true;   // (the third and fourth are only ever a Wi-Fi friend's seat, and never shown)
    view.innerHTML = '<div class="race-hud"></div><div class="race-tower"></div><canvas class="race-map" width="180" height="180"></canvas><div class="race-flash"></div><div class="race-corner"></div><div class="race-slip">SLIPSTREAM</div>'
        + '<div class="pad pad-right"><div class="boost-btn" role="img" aria-label="DRS">⚡<b>3</b><small>DRS</small></div></div><div class="race-pit-hint" hidden></div>';
    $('race-view').after(view);
    const q = c => view.querySelector(c);
    return { view, hud: q('.race-hud'), tower: q('.race-tower'), map: q('.race-map'), flash: q('.race-flash'), corner: q('.race-corner'), slip: q('.race-slip'), pitHint: q('.race-pit-hint'), boost: q('.boost-btn'), boostN: q('.boost-btn b'), count: null, wait: null };
}
function makeSeat(i) {
    const cam = store(i ? 'raceCam2' : 'raceCam', 0);
    return { i, team: 5, player: null, camera: new THREE.PerspectiveCamera(60, 1, 0.5, 2600), camMode: [0, 1, 2, 3].includes(cam) ? cam : 0, input: i ? newInput() : input,
        camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), tunnelNow: 0, lastHud: '', lastBoostHud: '', lastPitHint: null, lastPitM: null, flashTimer: null, pitPanel: null, engine: null, mapCtx: null,
        ui: seatUi(i), rows: [], pads: new Set(), padNow: false, saveCam: null };   // (pads: the controllers that have driven this seat; padNow: a controller was the last thing to drive it)
}
// is the screen split in two just now? (two players, while they are racing: the podium and the replay fill the screen)
const splitNow = () => split && !!race && !race.podium && !race.replay;
// a seat's part of the screen (CSS pixels, from the top left): side by side, or one above the other
function seatRect(s) {
    const W = size.w, H = size.h, k = seats.indexOf(s);
    if (splitStack) { const h = Math.floor(H / 2); return { x: 0, y: k ? H - h : 0, w: W, h }; }
    const w = Math.floor(W / 2); return { x: k ? W - w : 0, y: 0, w, h: H };
}
// A split view is a very different shape from the whole screen: side by side each is tall and narrow, one above the
// other each is a wide strip. The angle of view is widened or narrowed to suit, so the road ahead still fills the picture.
// (v: the angle the whole screen would use, top to bottom. A tall, narrow view also opens out only half as much with
// speed: opened right out, your own car looked a long way off.)
function viewFov(v) {
    if (!split) return v;
    const a = camera.aspect, k = a < 1.1 ? 1.1 / a : a > 2.2 ? 2.2 / a : 1;
    if (a < 1.1 && v > 60) v = 60 + (v - 60) * 0.5;
    return k === 1 ? v : Math.atan(Math.tan(v * Math.PI / 360) * k) * 360 / Math.PI;
}
// camera views: 0 chase, 1 close chase, 2 bonnet, 3 cockpit (from the driver's seat)
const CAM_NAMES = ['Chase camera', 'Close chase camera', 'Bonnet camera', 'Cockpit view'];
let camMode = [0, 1, 2, 3].includes(store('raceCam', 0)) ? store('raceCam', 0) : 0, helpOn = store('raceHelp', true);
function nextCamera() {
    if (!player || (race && (race.replay || race.podium || player.cut || player.pit))) return;   // (a pit stop has its own camera: see startPit)
    if (race && race.grid) { const m = (race.grid.saveCam + 1) % 4; race.grid.saveCam = m; storeSet('raceCam', m); endGridCam(); flash(CAM_NAMES[m], 1100); return; }   // (during the grid flyover: straight to the new view)
    camMode = (camMode + 1) % 4; storeSet(seat.i ? 'raceCam2' : 'raceCam', camMode); applyCameraView(); flash(CAM_NAMES[camMode], 1100);
}
// show the cockpit (and hide the car's own cabin shell) only in the cockpit view
function applyCameraView() {
    if (!player) return;
    const inside = camMode === 3;
    // (the car's own cabin, and the seats, driver, wiper and door mirrors, which the cockpit model replaces: found once)
    if (!player.cabinParts) { player.cabinParts = []; player.model.group.traverse(o => { if (o.isMesh && (o.material === player.model.mats.cabin || o.material === player.model.mats.interior || o.material.userData.cabinPart)) player.cabinParts.push(o); }); }
    for (const o of player.cabinParts) o.visible = !inside;
    camera.near = camMode === 2 || (inside && player.cockpit && player.cockpit.openTop) ? 0.06 : 0.5; camera.updateProjectionMatrix();   // (an open cockpit shows the car's own nose and halo close up)
    if (ui) ui.view.classList.toggle('in-cockpit', inside);   // the dash has its own speedometer
}
// The cockpit is drawn in a second pass over the outside world, so the car's own body (whose top runs under the cabin)
// can never poke through the dashboard. It has its own copies of the lights, kept in step with the sun and sky.
let cockpitScene = null, ckHemi = null, ckSun = null;
let post = null; const postSize = new THREE.Vector2();
// the cockpit mirrors: a small, low-detail picture looking backwards, refreshed every third frame (cheap on tablets)
let mirrorRT = null, mirrorCam = null, mirrorTick = 0;
function drawMirror() {
    if (mirrorTick++ % 3) return;
    if (!mirrorRT) {
        mirrorRT = new THREE.WebGLRenderTarget(256, 96); mirrorRT.texture.colorSpace = THREE.SRGBColorSpace;
        mirrorRT.texture.repeat.x = -1; mirrorRT.texture.offset.x = 1;                 // a mirror swaps left and right
        mirrorCam = new THREE.PerspectiveCamera(32, 256 / 96, 0.5, 600);
    }
    // (from just above the driver's head, looking level, so it sees over your own tail to the cars behind)
    const r = player, eye = r.cockpit.eye.clone().add(r.cockpit.mirrorFrom || new THREE.Vector3(-0.2, 0.22, 0)); r.holder.updateMatrixWorld(); r.holder.localToWorld(eye);
    const back = new THREE.Vector3(r.cockpit.eye.x - 12, r.cockpit.eye.y + 0.05, r.cockpit.eye.z); r.holder.localToWorld(back);
    mirrorCam.position.copy(eye); mirrorCam.lookAt(back);
    const was = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mirrorRT); renderer.render(scene, mirrorCam); renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = sh;
    r.cockpit.setMirror(mirrorRT.texture);
}
// Live reflections (Medium and High graphics): the cars' paint, glass and chrome reflect the real surroundings.
// Low graphics, or a device that can't, keeps the simple sky-and-ground reflections.
let probe = null;
function updateReflections() {
    const want = quality !== 'low' && !window.__noProbe && player && !split;   // (two players: the plain sky-and-ground reflections, to save the work)
    if (want && probe === null) { try { probe = new ReflectionProbe(renderer, quality === 'high' ? 128 : 48, quality === 'high' ? 1 : 3); } catch (e) { probe = false; } }
    const tex = want && probe ? probe.texture : null;
    for (const r of field) {
        if (!r) continue;
        if (r.envTex !== tex) { r.envTex = tex; for (const m of reflectiveMaterials(r.model)) { m.envMap = tex; m.needsUpdate = true; } }
        // (the real surroundings are darker than the old plain sky, so a little brighter; each material keeps its own
        // strength from carmodel.js, e.g. the darker see-through glass, as a multiplier)
        if (tex) for (const m of reflectiveMaterials(r.model)) { if (m.userData.envBase === undefined) m.userData.envBase = m.envMapIntensity; m.envMapIntensity = scene.environmentIntensity * 1.35 * m.userData.envBase; }
    }
    if (tex) probe.update(scene, race.podium && !race.replay ? podium.group.position : player.holder.position, [player.holder, weather && weather.group, pfx.bits, pfx.smoke, ...(quality === 'high' ? [] : [...world.noProbe, ...rivals.map(r => r.holder)])].filter(Boolean), sky);   // (pfx: the flying bits and the smoke are not worth a place in the reflections)   // (below High graphics the big buildings and the other cars are left out of the reflections)
}
// where the sun is in the picture, and how strongly its lens flare shows (sunny days and sunsets only)
const sunTmp = new THREE.Vector3(), sunUV = new THREE.Vector2(), SUN_SUNSET = new THREE.Color(1, 0.62, 0.32), SUN_DAY = new THREE.Color(1, 0.93, 0.8);
function sunOnScreen() {
    if (!sun || !sun.userData.dir || weatherKind !== 'sunny' || timeOfDay === 'night' || tunnelNow > 0.2) return null;
    sunTmp.copy(sun.userData.dir).multiplyScalar(1000).add(camera.position).project(camera);
    if (sunTmp.z > 1 || Math.abs(sunTmp.x) > 1.3 || Math.abs(sunTmp.y) > 1.3) return null;
    const edge = Math.max(Math.abs(sunTmp.x), Math.abs(sunTmp.y)), vis = Math.max(0, Math.min(1, (1.3 - edge) / 0.4)) * (timeOfDay === 'sunset' ? 1 : 0.8);
    sunUV.set(sunTmp.x * 0.5 + 0.5, sunTmp.y * 0.5 + 0.5);
    return { uv: sunUV, vis, colour: timeOfDay === 'sunset' ? SUN_SUNSET : SUN_DAY };
}
// Medium and High graphics: the picture goes through the film-camera effects (glow, motion blur, grade); Low draws directly
const filmEffects = () => quality !== 'low' && !window.__noPost && post !== false;
// THE PICTURE. One player: the whole screen, as ever. Two players: the same scene is drawn twice, once from each
// driver's camera into that driver's part of the screen (one renderer, two "scissor" views). Nothing is driven or
// moved here, so drawing twice never makes the cars go twice as fast. To keep two views affordable: the sun's shadows
// are worked out once for both when the drivers are close together (and once each when they are far apart, since one
// shadow picture cannot cover both places); there are no live reflections and no cockpit mirrors.
let liveWas = null;
function drawFrame() {
    const live = splitNow(); if (live !== liveWas) fitViews();
    if (race) updateReflections();
    if (!live) { wholeView(); drawView(); return; }
    keep();
    const was = seat, a = humans[0], b = humans[1], shadows = renderer.shadowMap.enabled, together = shadows && Math.hypot(a.x - b.x, a.z - b.z) < SC.QUALITY[quality].shadowSize * 1.1;
    seats.forEach((s, k) => {
        use(s); seatView(s);
        if (together) { followSun((a.x + b.x) / 2, (a.z + b.z) / 2, (a.y + b.y) / 2); if (k) renderer.shadowMap.autoUpdate = false; } else followSun();
        viewLights();
        // (a driver looking out from the cockpit has that car's own cabin hidden; the other driver must still see it)
        for (const o of seats) if (o.player && o.player.cabinParts) { const hide = o === s && s.camMode === 3; for (const m of o.player.cabinParts) m.visible = !hide; }
        drawView();
    });
    renderer.shadowMap.autoUpdate = true; use(was);
}
// where the next view goes on the screen
let viewRect = null;
function wholeView() {
    renderer.setViewport(0, 0, size.w, size.h); renderer.setScissorTest(false); viewRect = null; renderer.getDrawingBufferSize(postSize);
    const a = size.w / size.h; if (camera.aspect !== a) { camera.aspect = a; camera.updateProjectionMatrix(); }
}
function seatView(s) {
    const r = viewRect = seatRect(s), pr = renderer.getPixelRatio(), y = size.h - r.y - r.h;   // (three.js measures up from the bottom of the screen)
    renderer.setViewport(r.x, y, r.w, r.h); renderer.setScissor(r.x, y, r.w, r.h); renderer.setScissorTest(true);
    postSize.set(Math.round(r.w * pr), Math.round(r.h * pr));
    const a = r.w / r.h; if (camera.aspect !== a) { camera.aspect = a; camera.updateProjectionMatrix(); }
}
// each camera's own share of the screen (called when the screen changes size, and when two players' views split or join)
function fitViews() {
    const live = liveWas = splitNow(), st = document.getElementById('race-stage');
    for (const s of allSeats) { const r = live && seats.includes(s) ? seatRect(s) : null, a = r ? r.w / r.h : size.w / size.h; if (s.camera.aspect !== a) { s.camera.aspect = a; s.camera.updateProjectionMatrix(); } }
    if (st) { st.classList.toggle('split-live', live); st.classList.toggle('narrow', live && seatRect(seats[0]).w < 700); st.classList.toggle('squat', live && seatRect(seats[0]).h < 420); }
    for (const s of seats) if (s.player && s.player.pit && s.pitPanel) s.player.pit.aim = s.pitPanel.fit();   // (a pit stop's panel is placed again for the new shape: see pitstop.js)
}
// the light as this seat's driver sees it (two players: one may be in a tunnel while the other is out in the sun),
// the rain round this camera, and the lamps that follow this car at night
function viewLights() {
    if (look) { sun.intensity = look.light.sun * (1 - 0.94 * tunnelNow); hemi.intensity = look.light.hemi * (1 - 0.6 * tunnelNow); scene.environmentIntensity = look.light.env * (1 - 0.7 * tunnelNow); if (weather) weather.group.visible = tunnelNow < 0.5; }
    const r = player, fx = Math.cos(r.heading), fz = -Math.sin(r.heading);
    if (weather && weatherKind !== 'sunny' && weatherKind !== 'cloudy') weather.update(0, camera.position, r.v * fx, r.v * fz);
    carLamps(r, fx, fz);
}
function carLamps(r, fwdX, fwdZ) {
    if (!headlight || !headlight.visible) return;
    headlight.position.set(r.x + fwdX * 1.8, r.y + 1.0, r.z + fwdZ * 1.8);
    headlight.target.position.set(r.x + fwdX * 25, r.y, r.z + fwdZ * 25); headlight.target.updateMatrixWorld();
    carGlow.position.set(r.x - fwdX * 2, r.y + 4.5, r.z - fwdZ * 2);
}
function drawView() {
    const usePost = filmEffects();
    if (camMode === 3 && player && player.cockpit && quality !== 'low' && !split && !(race && race.replay)) drawMirror();
    if (usePost) {
        if (!post) { try { post = new Post(renderer); } catch (e) { post = false; if (world && TRACK) setAtmosphere(TRACK.theme); } }   // (without the effects the haze colour is worked out differently)
        if (post) { post.setSize(postSize.x, postSize.y); post.begin(); }
    }
    drawScenes();
    if (usePost && post) {
        const glow = (timeOfDay === 'night' ? 0.85 : timeOfDay === 'sunset' ? 0.65 : 0.45) * (quality === 'high' ? 1 : 0.8);
        // (no motion blur from the driver's seat: the dashboard and the drops on the glass stay sharp)
        post.finish(player && camMode !== 3 && !(race && (race.replay || player.cut)) ? Math.abs(player.v) / player.perf.vmax : 0, glow, { grade: look && look.grade, sat: look && look.sat, ...(camMode === 3 ? { camera } : { camera, sun: sunOnScreen(), focus: race && race.replay && player ? camera.position.distanceTo(player.holder.position) : 0 }) });   // (not from the cockpit: its second pass replaces the depth picture)
    }
}
function drawScenes() {
    pfx.face(camera);   // (the smoke turns to face whichever camera is about to draw it)
    renderer.render(scene, camera);
    if (camMode !== 3 || !player || !player.cockpit) return;
    if (!cockpitScene) {
        cockpitScene = new THREE.Scene(); ckHemi = new THREE.HemisphereLight(); ckSun = new THREE.DirectionalLight(); cockpitScene.add(ckHemi, ckSun, ckSun.target);
    }
    const ck = player.cockpit.group;
    if (ck.parent !== cockpitScene) { cockpitScene.add(ck); ck.matrixAutoUpdate = false; }
    if (split) for (const h of humans) if (h !== player && h.cockpit) h.cockpit.group.visible = false;   // (only this driver's own steering wheel and hands)
    ck.visible = true; ck.matrix.copy((player.susp && camShake ? player.susp.sprung : player.model.group).matrixWorld); ck.matrixWorldNeedsUpdate = true;   // (the dash rides with the camera)
    ckHemi.color.copy(hemi.color); ckHemi.groundColor.set(0x2a2b2e); ckHemi.intensity = hemi.intensity;
    ckSun.color.copy(sun.color); ckSun.intensity = sun.intensity * 0.6;
    ckSun.position.copy(camera.position).addScaledVector(sun.userData.dir || new THREE.Vector3(0.5, 0.8, 0.3), 50); ckSun.target.position.copy(camera.position);
    cockpitScene.environment = scene.environment; cockpitScene.environmentIntensity = scene.environmentIntensity;
    const near = camera.near; camera.near = 0.04; camera.updateProjectionMatrix();
    renderer.autoClear = false; renderer.clearDepth(); renderer.render(cockpitScene, camera); renderer.autoClear = true;
    camera.near = near; camera.updateProjectionMatrix();
}
// the gear and engine speed the sounds and dials share (six imaginary gears)
function gearState(r) {
    const v = Math.abs(r.v), vmax = r.perf.vmax, gearW = vmax / 6, gear = Math.min(5, Math.floor(v / gearW));
    return { gear: gear + 1, inGear: gear === 5 ? Math.min(1, (v - gearW * 5) / gearW) : (v % gearW) / gearW };
}
const DIFF = { easy: 0.8, medium: 0.88, hard: 0.96 };
// HARD RIVALS (v59: see TOUGHER HARD in the read-me). Numbers that only Hard has; Easy and Medium race exactly as before.
//  corner: how much of its grip a rival uses through a corner. Always 0.92 until now, and still that on Easy and
//   Medium. On Hard, HARD_CORNER has the number for each circuit: measured, so that a good driver who brakes for the
//   corners and starts on pole wins about half the time, by a second or less either way, at every circuit. 'corner'
//   and 'tight' (between a street circuit's close walls) are for a circuit that is not in the list.
//  push: their push out of the corners (1.03: about the same engine as yours; it was 4% less).
//  spread: the share of the usual gap in pace from the first rival on the grid to the last (1: as it always was).
//  guard: the chance, each second, that a rival with you close on its tail and catching it uses a boost to stay ahead.
//  defend: the most, in metres, that it moves over to cover the side you are coming up on.
//  away, awayFor: how much top speed and push the leading rival finds in the first awayFor seconds of the race, while
//   the car behind it is another rival and not you (BREAKAWAY in driveRival): start at the back and the leader has
//   made a small break by the time you are through the field.
// Also only on Hard: one more boost each (RIVAL_BOOSTS), and a slower qualifying lap to beat (QUALI_PACE).
const RIVAL = { corner: { hard: 0.98 }, tight: { hard: 0.9 }, push: { hard: 1.03 }, spread: { hard: 1 }, guard: { hard: 0.5 }, defend: { hard: 1.4 }, away: { hard: 0.01 }, awayFor: { hard: 60 } };
const HARD_CORNER = { monza: 0.934, silverstone: 1.001, monaco: 0.94, suzuka: 0.979, lasvegas: 0.866, jeddah: 0.9, singapore: 0.89, spa: 0.971, saopaulo: 1.009, australia: 0.98, austria: 0.97, bahrain: 1.009, qatar: 0.979, hungary: 1.039, canada: 0.9, barcelona: 0.994, china: 1.04, austin: 1.076, mexico: 1.076, miami: 1.02, abudhabi: 1.01, baku: 0.881, netherlands: 1.039, madrid: 1.009 };
let rivCorner = 0.92, rivSpread = 1, rivGuard = 0, rivDefend = 0, rivAway = 0, rivAwayFor = 0;   // (this race's: set in setupRace)
const fmtTenths = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const fmtTime = t => t == null ? '–' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
function store(key, fallback) { try { const v = JSON.parse(localStorage.getItem('ffv_' + key)); return v ?? fallback; } catch (e) { return fallback; } }
function storeSet(key, v) { try { localStorage.setItem('ffv_' + key, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }

function setupRace() {
    // remove old cars
    leavePodium(); endGridCam(true); each(() => endCut(false));
    if (ghost) ghost.model.group.traverse(o => { if (o.isMesh && o.material && o.material.userData.ghostCopy) o.material.dispose(); });   // (the see-through copies)
    [...field, ghost].forEach(r => { if (r) { scene.remove(r.holder); dmg.unfit(r); r.model.dispose(); if (r.podMat) r.podMat.dispose(); dropBlob(r.blob); if (r.glow) r.glow.material.dispose(); if (r.far) { r.far.geometry.dispose(); r.far.material.dispose(); } if (r.cockpit) { if (r.cockpit.group.parent) r.cockpit.group.parent.remove(r.cockpit.group); r.cockpit.dispose(); } } });
    rivals = []; ghost = null; humans = []; field = []; pixelCache.clear(); mapColours.clear();   // (each race's cars have their own pictures)
    each(s => {
        player = makeRacer(teamDesign(s.team), 1, true); player.seat = s; humans.push(player);
        scene.add(player.holder);
        player.cockpit = buildCockpit(player.design, window.getUnits ? window.getUnits() : 'mph', { low: quality === 'low' });   // drawn by drawFrame, in its own pass (Low graphics: its lighter level of detail)
        applyCameraView();
    });
    // grid: two staggered columns behind the start line, like a real Grand Prix; you start at the back in a race
    // (two players: nine rivals, and the two of you in the last two boxes, taking turns at who has the one in front)
    const slots = GRID, nRiv = CARS - humans.length, taken = net ? net.teams : seats.map(s => s.team);
    const place = (r, [back, side]) => {
        const s = sampleAt(trackLen + back);
        r.x = s.p.x + s.n.x * side; r.y = s.p.y; r.z = s.p.z + s.n.z * side; r.heading = s.heading; r.d = back; r.lap = -1; r.half = true;
        r.idx = ((Math.floor(((back % trackLen) + trackLen) / trackLen * N) % N) + N) % N; r.v = 0;
        r.lat = side; r.latV = 0;                       // rivals start in their own grid box and ease across to the racing line
    };
    if (window.__hardTune) { const T = window.__hardTune; for (const k of Object.keys(RIVAL)) if (T[k] != null) RIVAL[k].hard = T[k]; if (T.pace != null) DIFF.hard = T.pace; if (T.chase != null) CHASE.hard = T.chase; if (T.boosts != null) RIVAL_BOOSTS.hard = T.boosts; if (T.quali != null) QUALI_PACE.hard = T.quali; }   // (testing only: other numbers for the Hard rivals)
    rivCorner = (difficulty === 'hard' && !(window.__hardTune && window.__hardTune.corner) && HARD_CORNER[TRACK.id]) || (TRACK.tightWalls && RIVAL.tight[difficulty]) || RIVAL.corner[difficulty] || 0.92; rivSpread = RIVAL.spread[difficulty] || 1; rivGuard = RIVAL.guard[difficulty] || 0; rivDefend = RIVAL.defend[difficulty] || 0; rivAway = RIVAL.away[difficulty] || 0; rivAwayFor = RIVAL.awayFor[difficulty] || 0;
    if (mode === 'race') {
        // the rivals spread from quickest (at the front) to slowest, and you start at the back
        // (a single race: the rivals in any order. A championship race: in the order the season gives them, see season.js)
        const anyOrder = Array.from({ length: CARS }, (_, i) => i).filter(i => !taken.includes(i)).sort(() => Math.random() - 0.5), given = net ? net.rivals : champ && champ.field;
        const others = joining() ? net.rivals : Array.isArray(given) && given.length === nRiv && new Set(given).size === nRiv && given.every(i => Number.isInteger(i) && i >= 0 && i < CARS && !taken.includes(i)) ? given : anyOrder;
        // after qualifying (or with a grid the season saved): everyone starts where they qualified
        const set = !split && validGrid(gridOrder) ? gridOrder : null, order = set ? set.filter(i => i !== playerTeam) : others;
        const mine = net ? net.mine : split ? (splitTurn++ % 2 ? [nRiv + 1, nRiv] : [nRiv, nRiv + 1])   // (a Wi-Fi race: the host has shared out the grid, see netrace.js)
            : [set ? set.indexOf(playerTeam) : Number.isInteger(window.__gridSlot) ? Math.max(0, Math.min(nRiv, window.__gridSlot)) : nRiv], free = slots.filter((_, k) => !(net ? net.grid : mine).includes(k));   // (__gridSlot: testing only, start from another grid box)
        // (joining a Wi-Fi race: the other drivers' cars come first among the others, the host's first of all, then the
        // rivals. All are puppets here.)
        if (joining()) for (const k of net.others) { const r = makeRacer(teamDesign(net.teams[k]), 1, false); r.puppet = true; rivals.push(r); scene.add(r.holder); place(r, slots[net.grid[k]]); }
        for (let i = 0; i < (joining() ? net.rivals.length : nRiv); i++) {
            // (twenty-two cars: the same spread of pace from the front of the grid to the back, so the slowest is no slower than the slowest of eleven)
            const r = makeRacer(teamDesign(order[i]), DIFF[difficulty] * (1 - (CARS > 11 ? i * SPREAD / (nRiv - 1) : i * 0.06 / nRiv) * rivSpread), false);
            if (RIVAL.push[difficulty]) r.perf.a0 *= RIVAL.push[difficulty];
            r.lineOffset = ((i % 3) - 1) * 1.6; r.puppet = joining();
            rivals.push(r); scene.add(r.holder); place(r, free[i]);
        }
        humans.forEach((h, k) => { place(h, slots[mine[k]]); h.startSlot = mine[k]; });
    } else {
        // a time trial starts just behind the line (two players: side by side); qualifying a good way back, so you cross the line at speed
        humans.forEach((h, k) => place(h, [mode === 'quali' ? -QUALI_RUN : -12, split ? (k ? -3.2 : 3.2) : 0]));
        const g = split ? null : store('ghost_' + TRACK.id, null);   // (two players: no ghost, and no lap is kept as one)
        if (g && g.frames && g.frames.length) {
            ghost = makeRacer(teamDesign(playerTeam), 1, false);
            ghost.frames = g.frames; ghost.time = g.time;
            ghost.model.group.traverse(o => { if (o.material === ghost.model.mats.spinBlur) { o.visible = false; return; } if (o === ghost.glow) return; if (o.material) { o.material = o.material.clone(); o.material.userData.ghostCopy = true; o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; } });
            ghost.holder.visible = false; ghost.shadowCaster.visible = false; scene.add(ghost.holder);
        }
    }
    if (efx) efx.clear();
    // crash damage (looks only, never how the car drives): every car starts each race as good as new
    dmg.clearPieces(); pfx.clear();
    field = [...humans, ...rivals];
    for (const r of field) dmg.fit(r);
    try { for (const o of [...dmg.warmUp(player), ...pfx.warmUp()]) { const was = o.visible; o.visible = true; renderer.compile(o, camera, scene); o.visible = was; } } catch (e) { /* made ready at the first bump instead */ }
    race = { phase: net ? 'wait' : 'lights', t: 0, lightsT: 0, raceTime: 0, results: null, tape: [], tapeTimes: [], hits: [], flagFrom: null, flagFor: [],
        limit: null, star: null, chaser: null, chased: null, away: null };   // (flagFrom: when the chequered flag came out; flagFor: when each car took it; limit: two players, when the race ends if the second driver is not home; star: the driver the replay follows; chaser and chased: see JEOPARDY)
    // boosts and pit stops: everyone starts with a full set of boosts; in a race with pit stops every car must make
    // each of them (see PIT STOPS YOU MUST MAKE). race.bays: when each of the rivals' bays is next free, and who has it
    PITS = pitPlan(); race.bays = PIT ? PIT.bays.map(() => 0) : []; race.bayLast = race.bays.map(() => null);
    const pits = pitsOpen();
    // (each driver's own: pit, a pit stop in progress; crashed, has hit something; newLap, a lap record set in this race; cut, the winner's trackside shot; recording and lapTimes, this lap's tape and the laps done)
    for (const h of humans) Object.assign(h, { boosts: mode === 'race' ? BOOSTS : 0, boostT: 0, boostsUsed: 0, boostOn: false, pitStops: 0, pitDone: 0, wear: 0, missN: 0, pitLap: -1, pitAt: null, pitHeld: false, pitTry: null, pitLift: null, pitMiss: -9, lapBoosted: false, lapPitted: false,
        pit: null, cut: null, crashed: false, newLap: null, recording: [], lapTimes: [], cornerShown: null, puffT: 0, gasK: 0 });
    rivals.forEach((r, i) => Object.assign(r, { boosts: RIVAL_BOOSTS[difficulty] || 0, boostT: 0, boostOn: false, boostWait: 8 + Math.random() * 14, chase: 0, away: 0,   // (chase: how hard it is chasing you, 0 to 1: see JEOPARDY)
       
        pitDone: 0, ps: pits && !r.puppet ? { hold: 2.6 + Math.random() * 1.8, state: null, bay: -1, target: 0, until: 0, out: 0, asked: -9, behind: null, since: 0 } : null }));   // (ps: its pit stops. hold: seconds it stands in its bay; asked: the lap on which it last looked for a bay; behind: the car that has its bay before it)
    for (const s of allSeats) if (s.crew) s.crew.visible = false;   // (the pit crew: only out while a car is stopped in the box)
    if (pitMarks) { pitMarks.visible = pits; if (pits) pitMarks.userData.team(split ? '#E10600' : player.design.paint); }   // (the PIT sign and the STOP board wear your team's colour; with two players they stay red)
    if (flagPost) { flagPost.group.visible = mode !== 'trial'; flagPost.night(timeOfDay === 'night'); }   // (a time trial has no chequered flag)
    each(() => { closePit(); lastBoostHud = ''; lastHud = ''; lastPitHint = null; ui.pitHint.hidden = true; ui.view.classList.remove('pit-hinting', 'win-cut'); waitNote(''); });
    document.getElementById('race-stage').classList.toggle('boost-on', mode === 'race');
    fitViews(); updateCars(0); each(() => placeCamera(true));
    if (mode === 'quali') startQuali(); else quali = null;
    startGridCam();
    buildTower(); each(() => hud());
    if (net) net.ready();   // (a Wi-Fi race: the lights wait until both devices have built the circuit)
}
const validGrid = g => Array.isArray(g) && g.length === CARS && new Set(g).size === CARS && g.every(i => Number.isInteger(i) && i >= 0 && i < CARS);

// =====================================================================
//  QUALIFYING (only if it is switched on in the set-up): before the race you drive alone. A short run up to the line,
//  then one timed flying lap; you may have one more go, and your quicker lap counts. The rivals' laps are worked out
//  from how quick each car is at this level of rivals, with a little luck, so a good lap can win pole position.
//  Skipping it puts you at the back of the grid, exactly as if qualifying were switched off.
// =====================================================================
const QUALI_RUN = 220, QUALI_TRIES = 2;   // metres before the line that you set off from; how many flying laps you may have
// How quick the rivals are in qualifying: a little quicker than they race (Medium 0.88, Hard 0.96). On Easy they race gently
// (0.8), and their qualifying laps at that pace were 10 to 15 seconds slower than a child's: nobody would believe the
// table. So in qualifying the Easy rivals push harder than they race: a decent lap still wins pole, a scruffy one won't.
// Medium and Hard push a little harder too (a light touch: with the driving help on, a tidy lap still beat Medium's pole
// by eight seconds and Hard's by three), so their pole is something to aim for.
// (v59: the Hard rivals corner faster now, so their qualifying laps came down by themselves. Hard is 0.958, was 0.975:
// a good lap by a driver who brakes for the corners is on the front row at most circuits, and a lap with GO held down
// and the driving help on takes pole.)
const QUALI_PACE = { easy: 0.865, medium: 0.905, hard: 0.958 };
// One flying lap by a rival with nobody in the way: the very same sums that drive the rivals in a race (see driveRival),
// run quickly round two laps. The second lap, started at full speed, is the one that is timed.
function simLap(factor) {
    const P = perf(player.stats, factor), h = 0.02; let v = 0, d = 0, t = 0, t1 = null; if (RIVAL.push[difficulty]) P.a0 *= RIVAL.push[difficulty];
    while (d < trackLen * 2 && t < 1200) {
        let target = P.vmax;
        for (let ahead = 0, far = v * v / (2 * P.brake * 0.8) + 40; ahead <= far; ahead += 8) { const k = Math.abs(sampleAt(d + ahead).ks), vc = k > 1e-4 ? Math.sqrt(P.grip * rivCorner / k) : P.vmax; target = Math.min(target, Math.sqrt(vc * vc + 2 * P.brake * 0.8 * ahead)); }
        v = Math.max(0, v + ((v < target ? P.a0 * Math.max(0.1, 1 - (v / P.vmax) ** 2) : -P.brake * Math.min(1, (v - target) / 3)) - 0.25) * h); d += v * h; t += h;
        if (t1 == null && d >= trackLen) t1 = t - (d - trackLen) / Math.max(1, v);
    }
    return t - (d - trackLen * 2) / Math.max(1, v) - (t1 || 0);
}
function startQuali() {
    // the quickest and slowest a rival can be at this level (the same spread of speeds as the cars on a race's grid)
    const pace = QUALI_PACE[difficulty] || DIFF[difficulty], quick = simLap(pace), slow = simLap(pace * (1 - SPREAD * rivSpread)), rand = window.__qualiRand || Math.random;
    // each driver's lap: nearer the quick end the more 'pace' they have (teams.js), with some luck either way
    const times = Array.from({ length: CARS }, (_, i) => ENTRY(i)).map((t, i) => ({ team: i, time: i === playerTeam ? null : quick + (slow - quick) * Math.max(-0.08, Math.min(1.08, 1 - t.pace + (rand() - 0.5) * 0.5)) + (rand() - 0.5) * 0.12 }));
    quali = { times, best: null, tries: 0, skipped: false, counted: false, record: false };
    race.phase = 'qintro'; qualiPanel();
}
// the order after qualifying: quickest first; anyone without a time (you, if you skipped it) at the back
function qualiOrder() {
    const rows = quali.times.map(r => ({ ...r, time: r.team === playerTeam ? quali.best : r.time }));
    return rows.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity));
}
function qualiPanel() {
    const el = document.getElementById('race-result'), Q = quali, kick = `${champ && champ.extreme ? '🔥 Extreme · ' : ''}Qualifying · ${escapeHtml(TRACK.name)}${champ ? ` · round&nbsp;${champ.round}&nbsp;of&nbsp;${champ.of}` : ''}`;
    el.className = 'race-panel'; el.classList.remove('has-podium', 'podium');
    if (race.phase === 'qintro') {
        el.innerHTML = `<div class="rr-box quali-box"><span class="kicker">${kick}</span><h2>One flying lap</h2>
            <p class="q-how">Drive up to the start line. The clock starts as you cross it: then it is <b>one lap, as fast as you can</b>. Your lap time decides where you start the race. The quickest driver starts at the front, on <b>pole position</b>.</p>
            <p class="small">You are on the track on your own. You can have one more go afterwards, and your quicker lap counts.</p>
            <div class="rr-actions"><button class="big-btn" data-race="qgo">⏱ Start qualifying</button><button class="act-btn ghost" data-race="qskip">Skip qualifying</button></div>
            <p class="small q-skipnote">Skip: you start the race at the back of the grid, like a race with qualifying switched off.</p></div>`;
    } else {
        const rows = qualiOrder(), pole = rows[0].time, pos = rows.findIndex(r => r.team === playerTeam) + 1, left = QUALI_TRIES - Q.tries;
        const body = rows.map((r, i) => { const t = ENTRY(r.team), me = r.team === playerTeam;
            return `<tr class="${me ? 'me' : CARS > 11 && t.teamIdx === playerTeam ? 'mate' : ''}"><td>${i + 1}</td><td>${badge({ teamIdx: t.teamIdx, colour: t.paint })}${escapeHtml(t.driver)}${me ? YOU_TAG : ''} <small>${escapeHtml(t.team)}</small></td><td>${r.time == null ? 'no time' : fmtTime(r.time)}</td><td>${r.time == null ? '' : i === 0 ? 'POLE' : '+' + (r.time - pole).toFixed(2)}</td></tr>`; }).join('');
        const title = Q.skipped && Q.best == null ? `You start ${ordinal(pos)}, at the back` : pos === 1 ? 'Pole position!' : `You qualified ${ordinal(pos)}`;
        const note = Q.skipped && Q.best == null ? 'You skipped qualifying, so you start behind everyone who set a time.' : pos === 1 ? `Your lap of ${fmtTime(Q.best)} was the quickest of all. You start at the very front.` : `Your best lap was ${fmtTime(Q.best)}, ${(Q.best - pole).toFixed(2)} seconds off pole.`;
        el.innerHTML = `<div class="rr-box champ-box quali-box"><span class="kicker">${kick}</span><h2>${title}</h2><p class="q-how">${note}</p>${Q.record ? `<p class="rr-record">⭐ New record! Your best qualifying lap at ${escapeHtml(TRACK.name)}.</p>` : ''}
            <table class="champ-table quali-table${CARS > 11 ? ' many' : ''}"><thead><tr><th></th><th>Driver</th><th>Lap time</th><th>Gap</th></tr></thead><tbody>${body}</tbody></table>
            <div class="rr-actions"><button class="big-btn" data-race="qrace">🏁 Start the race from ${ordinal(pos)}</button>${left > 0 && !Q.skipped ? `<button class="act-btn" data-race="qretry">🔁 One more go</button>` : ''}<button class="act-btn ghost" data-race="menu">${champ ? 'Save and quit' : 'Menu'}</button></div>
            <p class="small q-skipnote">This is the starting grid for the race.${champ ? ' It is saved with your season.' : ''}</p></div>`;
    }
    el.hidden = false;
}
// off you go (again): from the run-up, with the clock waiting for you at the line
function qualiGo() {
    if (!quali || (race.phase !== 'qintro' && race.phase !== 'qdone')) return;
    const s = sampleAt(trackLen - QUALI_RUN), r = player;
    Object.assign(r, { x: s.p.x, y: s.p.y, z: s.p.z, heading: s.heading, d: -QUALI_RUN, lap: -1, half: true, v: 0, steer: 0, lat: 0, latV: 0, laps: [], lapStart: race.raceTime, idx: T.indexAt(trackLen - QUALI_RUN) });
    player.lapTimes = []; player.recording = []; player.cornerShown = null; if (ghost) { ghost.lapT0 = null; ghost.holder.visible = false; }
    document.getElementById('race-result').hidden = true;
    const skip = document.getElementById('race-qskip'); if (skip) skip.textContent = quali.tries ? 'Stop: keep my first lap' : 'Skip qualifying';   // (on a second go, stopping keeps the lap you already have)
    race.phase = 'go'; updateCars(0); placeCamera(true); lastHud = '';
    countdown('GO!', 4); startEngines();
}
// your flying lap is done (or you skipped): work out the grid, tell the season, and show everyone's times
function qualiDone(lapTime, skipped = false) {
    const Q = quali; if (!Q) return;
    if (lapTime != null) { Q.tries++; if (Q.best == null || lapTime < Q.best) Q.best = lapTime; }
    if (skipped) Q.skipped = true;
    race.phase = 'qdone'; player.v = 0; clearInput();
    race.paused = false; document.getElementById('race-pause-panel').hidden = true;
    stopEngines(); hideFlash();
    const order = qualiOrder(), pos = order.findIndex(r => r.team === playerTeam) + 1;
    gridOrder = order.map(r => r.team);
    if (onGrid) { try { onGrid(gridOrder.slice(), { pos, time: Q.best, skipped: Q.skipped && Q.best == null }); } catch (e) { console.error(e); } }
    if (lapTime != null && window.playSound) { window.playSound(pos === 1 ? 'win' : 'go'); if (pos <= 3) window.playSound('cheer'); }
    if (pos === 1 && Q.best != null && !Q.counted) { Q.counted = true; window.FFV.myStats.add('poles'); window.FFV.trophies.award('pole'); }   // (pole position: one for your own Driver Card, counted once, and a trophy)
    qualiPanel();
}
// from the grid's table into the race itself
function qualiToRace() {
    if (!quali || race.phase !== 'qdone' || !validGrid(gridOrder)) return;
    mode = 'race'; showStage();
}

// =====================================================================
//  DRIVING
// =====================================================================
function nearestIndex(r) {
    let best = r.idx, bd = Infinity;
    for (let j = -40; j <= 40; j++) {
        const i = (r.idx + j + N) % N, s = samples[i], dx = r.x - s.p.x, dz = r.z - s.p.z, dd = dx * dx + dz * dz;
        if (dd < bd) { bd = dd; best = i; }
    }
    return best;
}
const raceLaps = () => window.__laps || lapsChosen;   // (__laps: testing only, a shorter race)
function lapCrossing(r, prevIdx) {
    if (prevIdx > N * 0.4 && prevIdx < N * 0.6) r.half = true;
    if (prevIdx > N * 0.9 && r.idx < N * 0.1) {
        if (r.half) {
            r.lap++; r.half = false;
            const now = race.raceTime, lapTime = r.lap >= 1 ? now - r.lapStart : null;
            if (lapTime == null) r.lineStart = now; else r.laps.push(lapTime);     // every car's lap times are kept, for the podium
            // (in a race the first lap is timed from the green light, the same as the clock on screen and the podium's sheet)
            const timed = lapTime != null && mode === 'race' && r.lap === 1 ? now : lapTime;
            if (timed != null && (r.best == null || timed < r.best)) r.best = timed;
            if (r.isPlayer) onPlayerLap(timed);
            r.lapStart = now;
            // the chequered flag comes out as the leader starts the last lap, and every car that finishes is given it
            // (not while the rivals' finishing times are being worked out in a hurry: see ffRun)
            if (mode === 'race' && !race.ff && r.lap >= raceLaps() - 1) { if (race.flagFrom == null) race.flagFrom = now; if (r.lap >= raceLaps()) race.flagFor.push(now); }
            if (mode === 'race' && r.lap >= raceLaps() && r.finished == null && !(r.isPlayer && race.closing)) { r.finished = now; if (r.isPlayer) humanFinished(); }   // (closing: the race is over and its results are being worked out. See closeRace)
        }
    }
    if (prevIdx < N * 0.1 && r.idx > N * 0.9) r.half = false;   // reversing over the line doesn't count
}
function drivePlayer(dt) {
    const r = player, P = r.perf, go = race.phase === 'go' || race.phase === 'done';
    if (player.pit) {   // in the pit box: the car stands still, on its jacks, until the wheels are changed (the race clock runs on)
        r.v = 0; r.steer *= Math.max(0, 1 - dt * 10); r.brakeLamp = 1; holdLamp(r); r.throttle = false; r.slip = r.sliding = r.onGrass = r.onGravel = r.boostOn = false; r.brakeK = r.latK = 0;
        return;
    }
    // steering: keys/buttons, tilt, or a controller's stick (which says how far it is pushed)
    let steerIn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    if (Math.abs(input.tilt) > 0.05) steerIn = Math.max(-1, Math.min(1, input.tilt));
    if (input.steer || input.stick) steerIn = Math.max(-1, Math.min(1, steerIn + input.steer + input.stick));   // (the thumb stick goes the same way in as a controller's stick)
    // The pedals. A key or a touch button is all or nothing; a controller's trigger says how far it is pressed, so half
    // a squeeze is half the push or half the braking (gasK and brakeK, 0 to 1). Only the push and the braking: the grip,
    // the steering and the top speed are exactly the same however the pedals are worked.
    let gasK = input.gas ? 1 : input.gasA, brakeK = input.brake ? 1 : input.brakeA;
    let gas = gasK > 0.02, brake = brakeK > 0.02, lamp = 0;
    // (two players: a driver who has taken the flag is driven gently on round the track while the other finishes)
    const coast = multi() && r.finished != null;
    // (__autopilot2: testing only, the second driver's own test driver. The friend's car on the host's device in a Wi-Fi
    // race: the friend's own test driver if it has one; and the computer drives it while the friend is away or has left)
    const ap = coast ? true : seat.remote ? seat.auto : seat.i ? window.__autopilot2 ?? window.__autopilot : window.__autopilot;
    const help = seat.remote ? seat.help : helpOn;   // (driving help is each driver's own choice)
    const auto = ap && ap !== 'steer';   // (testing: 'steer' only steers and holds GO down, like a child relying on the driving help)
    let pitDrive = null;                      // (testing: what the test driver's feet do on its way into the pits)
    if (window.__kidbot) {                    // test driver: flat out, steers late with a slow reaction, never brakes
        const tgt = sampleAt(samples[r.idx].d + 10 + r.v * 0.25);
        let want = Math.atan2(-(tgt.p.z - r.z), tgt.p.x - r.x) - r.heading; while (want > Math.PI) want -= Math.PI * 2; while (want < -Math.PI) want += Math.PI * 2;
        r.botSteer = r.botSteer ?? 0; r.botT = (r.botT ?? 0) + dt;
        if (r.botT > 0.25) { r.botT = 0; r.botSteer = Math.abs(want) > 0.06 ? Math.sign(want) : 0; }
        steerIn = r.botSteer; gas = true; brake = false;
    }
    if (ap) {                                 // test driver: follow the racing line like a rival
        const here = samples[r.idx].d, tgt = sampleAt(here + (TRACK.tightWalls ? 7 + r.v * 0.16 : 14 + r.v * 0.3)), off = tgt.line * (TRACK.tightWalls ? 0.5 : 0.9) + (typeof window.__autoLat === 'function' ? window.__autoLat(r) : window.__autoLat || 0);   // (between close walls: look less far ahead, cut the corners less. __autoLat: testing only, the test driver keeps this far to one side)
        const tx = tgt.p.x + tgt.n.x * off, tz = tgt.p.z + tgt.n.z * off;
        let want = Math.atan2(-(tz - r.z), tx - r.x) - r.heading; while (want > Math.PI) want -= Math.PI * 2; while (want < -Math.PI) want += Math.PI * 2;
        steerIn = Math.max(-1, Math.min(1, want * 3));
        let target = P.vmax;
        for (let ahead = 0, far = r.v * r.v / (2 * P.brake * 0.7) + 40; ahead <= far; ahead += 8) { const k = Math.abs(sampleAt(here + ahead).ks); const vc = k > 1e-4 ? Math.sqrt(P.grip * 0.85 / k) : P.vmax; target = Math.min(target, Math.sqrt(vc * vc + 2 * P.brake * 0.7 * ahead)); }
        if (coast) target = Math.min(target * 0.6, 45); else if (seat.remote && seat.away) target *= DIFF[difficulty]; else if (window.__autoPace) target *= (seat.i && window.__autoPace2) || window.__autoPace;   // (testing only: a test driver who is not quite flat out)
        // (__pitBot: testing only, the test driver makes its pit stops when they are due: every one (true), or only from
        // lap N on (a number, as the screen counts laps: 4 in a 5-lap race is one lap late). __pitBot2: the second
        // driver's own. The computer driving a friend's car while they are away, in a Wi-Fi race, makes them too.)
        const bot = seat.remote && seat.away ? true : seat.i && window.__pitBot2 !== undefined ? window.__pitBot2 : window.__pitBot;
        if (bot && !coast && pitsOpen() && race.phase === 'go') {
            const lapAtBox = here > PIT.to ? r.lap + 1 : r.lap;
            // (it steers into the yellow lane and then, as __pitHow says: 'lift' (the usual) takes its foot off GO as the
            // crew's help begins; 'late' keeps GO down until 25 m before the box, then brakes; 'skip' never lifts)
            const toEnd = (((PIT.from + PIT.len - here) % trackLen) + trackLen) % trackLen;   // (metres to the far end of the box)
            if (pitOwed(r, lapAtBox) && lapAtBox < raceLaps() && (typeof bot !== 'number' || lapAtBox + 1 >= bot) && r.pitLap !== lapAtBox && toEnd < 320 + PIT.len) {
                const aim = pathAt(here + 8 + r.v * 0.25, PIT.lat, 0); want = wrapAngle(Math.atan2(-(aim.z - r.z), aim.x - r.x) - r.heading); steerIn = Math.max(-1, Math.min(1, want * 3));
                const toBox = toEnd - PIT.len, how = window.__pitHow || 'lift';
                pitDrive = how === 'skip' ? [true, false] : how === 'late' ? (toBox > 25 ? [true, false] : [false, true]) : toBox > PIT.lane - 5 ? null : [false, false];
            }
        }
        gas = r.v < target; brake = r.v > target + 2; if (pitDrive) [gas, brake] = pitDrive;
        if (!auto) { gas = true; brake = false; }
    }
    const s = samples[r.idx], lat = (r.x - s.p.x) * s.n.x + (r.z - s.p.z) * s.n.z;
    if (player.cut && r.finished == null && !ap && !window.__kidbot) {
        // the winner's trackside shot has begun and you can't see out of your own car for a moment: it is carried
        // straight on to the line, where it is on the road, with the power on (nothing about its speed or grip changes)
        const keep = Math.max(-(s.hw - 1.6), Math.min(s.hw - 1.6, lat)), aim = pathAt(s.d + 12 + r.v * 0.25, keep, 0);
        steerIn = Math.max(-1, Math.min(1, wrapAngle(Math.atan2(-(aim.z - r.z), aim.x - r.x) - r.heading) * 3)); gas = true; brake = false;
    }
    // The pit crew's help (see PIT STOPS below): in the yellow lane with GO let go, they slow the car, steer it
    // gently to the middle of the lane and bring it to rest in the box. (A test driver only gets it when sent in.)
    const crew = race.phase === 'go' && PIT && pitsOpen() && !player.cut ? pitGuide(r, s, lat, gas, !ap || !!pitDrive) : (r.pitAt = null);
    if (crew) { gas = crew.push && !brake; steerIn = Math.max(-1, Math.min(1, steerIn + crew.steer)); }   // (push: still a long way from the box, so the crew keep the car coming at racing speed. Letting go early costs no time)
    const playerGrip = P.grip * 1.3;                        // arcade grip: more forgiving than the rivals
    if (help && !auto && go) {
        // driving help 1: ease off before a corner you're going too fast for
        const here = samples[r.idx].d; let target = P.vmax;
        for (let ahead = 0, far = r.v * r.v / (2 * P.brake * 0.6) + 30; ahead <= far; ahead += 8) { const k = Math.abs(sampleAt(here + ahead).ks); const vc = k > 1e-4 ? Math.sqrt(playerGrip * (TRACK.tightWalls ? 0.76 : 0.9) / k) : P.vmax; target = Math.min(target, Math.sqrt(vc * vc + 2 * P.brake * 0.6 * ahead)); }   // (a little more careful between close walls)
        if (r.v > target + 1) { gas = false; r.v -= P.brake * 0.75 * dt; lamp = 2; }   // (the brake light shows amber: the help is braking, not you)
        // driving help 2: a gentle nudge back towards the road near the edge (sooner and firmer where the edge is a wall)
        const edge = s.hw - (TRACK.tightWalls ? 2.1 : 1.5);
        if (Math.abs(lat) > edge) steerIn -= Math.sign(lat) * (TRACK.tightWalls ? 0.7 : 0.45) * Math.min(1, (Math.abs(lat) - edge) / (TRACK.tightWalls ? 2 : 3));
        steerIn = Math.max(-1, Math.min(1, steerIn));
    }
    const maxSteer = 0.62 / (1 + r.v / 30);
    r.steer += (steerIn * maxSteer - r.steer) * Math.min(1, dt * 16);   // steering responds quickly
    // grass slows you down (but not too much)
    // off the road: grass and gravel slow you down, an asphalt run-off doesn't
    const off = Math.abs(lat) > s.hw + KERB_W, surface = off ? (lat > 0 ? s.L : s.R).surface : 'road', gravel = surface === 'gravel';
    const onGrass = off && surface !== 'asphalt';
    r.onGrass = onGrass; r.onGravel = onGrass && gravel;   // (onGravel: for the sounds only)
    // slipstream: tucked in close behind another car, the air is easier to push through
    // (and the tow, which only counts while DRS is open: how much of a car there is in front to follow, 0 to 1, from further back)
    r.slip = false; let tow = 0;
    if (go && r.v > 20) for (const o of field) {
        if (o === r) continue;
        const dx = o.x - r.x, dz = o.z - r.z, fx2 = Math.cos(r.heading), fz2 = -Math.sin(r.heading);
        const ahead = dx * fx2 + dz * fz2, side = Math.abs(-dx * fz2 + dz * fx2);
        if (!(ahead > 3 && ahead < DRS_TOW_FAR && side < 2.6 && Math.abs(o.y - r.y) < 3)) continue;   // (not a car on a bridge above you)
        if (ahead < 22) r.slip = true;
        tow = Math.max(tow, Math.min(1, (DRS_TOW_FAR - ahead) / (DRS_TOW_FAR - DRS_TOW_NEAR)));
        if (r.slip && tow >= 1) break;
    }
    if (go) { r.driveTime = (r.driveTime || 0) + dt; if (onGrass) r.grassTime = (r.grassTime || 0) + dt; }
    const vmax = onGrass ? Math.min(P.vmax, gravel ? 24 : 30) : P.vmax;
    // (a pedal pressed for the driver: by the test driver, the crew, the trackside shot. Then it is pressed all the way)
    if (gas && (ap || window.__kidbot || crew || player.cut || gasK <= 0.02)) gasK = 1;
    if (brake && (ap || brakeK <= 0.02)) brakeK = 1;
    r.throttle = go && gas; r.gasK = gas ? gasK : 0; r.brakeK = go && brake && r.v > 0.5 ? brakeK : 0;   // (for the sounds: pops when you lift off, the turbo, the brakes)
    let a = 0;
    // DRS: for a few seconds the rear wing's flap is open: a higher top speed, a stronger push and less air drag, and
    // more of the first and last in another car's tow. Only those: the grip, the steering and the braking are exactly
    // as always (and off the road it does nothing at all)
    const boosting = r.boostT > 0 && race.phase === 'go'; if (r.boostT > 0) r.boostT -= dt; r.boostOn = boosting;
    const drs = boosting && !onGrass; r.tow = drs ? tow : 0;
    // WORN TYRES (a pit stop that is overdue: see PIT STOPS YOU MUST MAKE): the car's top speed is cut to the share
    // that wearK gives, and a car still going faster than that is eased down to it (never a jolt). Top speed only: the
    // grip, the steering and the braking below are exactly as always. (missN: each lap overdue brings the banner up again.)
    const worn = PITS.length && go ? wearK(r.wear = wearOf(r)) : (r.wear = 0, 1);
    if (PITS.length) { const n = r.wear > 0 ? Math.floor(r.wear) + 1 : 0; if (n > r.missN && r.finished == null) r.pitMiss = race.raceTime; r.missN = n; }
    const vTop = (r.slip ? vmax * 1.05 : vmax) * (drs ? BOOST_TOP * (1 + DRS_TOW_TOP * tow) : 1) * worn;
    if (go && gas) a += P.a0 * Math.max(worn < 1 ? 0 : 0.1, 1 - (r.v / vTop) ** 2) * (r.slip ? 1.15 : 1) * (drs ? BOOST_PUSH : 1) * gasK;
    if (worn < 1 && r.v > vTop) a -= Math.min(P.brake * 0.4, (r.v - vTop) * 1.2);
    if (brake) a -= (r.v > 0.5 ? P.brake : 3) * brakeK;   // brake, then gently reverse
    if (brake && r.v > 0.5) lamp = 1;                   // (your own braking shows red, even if the help is braking too)
    if (crew && crew.slow) { a -= P.brake * PIT_HARD - (brake && r.v > 0.5 ? P.brake * brakeK : 0); lamp = lamp || 2; }   // (the crew slowing the car: PIT_HARD in all, your own braking included, never on top of it)
    r.brakeLamp = go ? lamp : 0; holdLamp(r);
    a -= 0.25 + r.v * r.v * 0.0004 * (drs ? DRS_DRAG * (1 - DRS_TOW_DRAG * tow) : 1) + (onGrass ? r.v * (gravel ? 0.1 : 0.06) : 0);  // rolling and air drag (less of it with DRS open)
    if (!gas && !brake && Math.abs(r.v) < 0.3) r.v = 0;
    r.v = go ? Math.max(-6, r.v + a * dt) : 0;
    if (crew) r.v = Math.max(0, r.v);   // (never backwards)
    if (r.v > vmax && onGrass) r.v -= (r.v - vmax) * Math.min(1, dt * 2);
    // turning, limited by grip: too fast into a corner and the car slides wide
    const wb = r.design.L * 0.6;
    // driving help 3: on the straights the steering is gentler, so a tap on the arrow at 200 mph doesn't throw the car
    // sideways; it sharpens up by itself as a corner arrives
    const bend = Math.max(Math.abs(s.ks), Math.abs(samples[(r.idx + 12) % N].ks), Math.abs(samples[(r.idx + 24) % N].ks));
    const assisted = help && !auto;
    const calm = assisted ? Math.min(1, 0.36 + bend / 0.006) : 1;
    const grip = playerGrip * (onGrass ? 0.7 : 1) * calm;
    // driving help 4: the front wheels never turn further than the tyres can grip at this speed, so holding an arrow
    // down through a corner carries the car round it cleanly (no sliding, no squeal, no smoke), like a real driver
    // feeding in just enough lock. Without the help, too much steering slides the car and scrubs off speed.
    if (assisted && Math.abs(r.v) > 1) { const lim = Math.atan(grip * wb / (r.v * r.v)); if (Math.abs(r.steer) > lim) r.steer = Math.sign(r.steer) * lim; }
    let yawRate = r.v * Math.tan(r.steer) / wb;
    const latAcc = Math.abs(yawRate * r.v);
    r.latK = latAcc / grip;   // (for the sounds only: how much of the tyres' grip the corner is asking for; over 1 is too much)
    // (holding the steering hard over scrubs off a little speed, but never much: with buttons you can only steer all or nothing)
    if (latAcc > grip * 1.001) { yawRate *= grip / latAcc; if (calm > 0.9) r.v -= Math.min((latAcc - grip) * 0.08, 5) * dt * Math.sign(r.v); r.sliding = !assisted && latAcc > grip * 1.6; } else r.sliding = false;
    if (r.sliding && r.v > 12 && go) r.slideTime = (r.slideTime || 0) + dt;      // (for testing)
    r.heading += yawRate * dt;
    r.x += Math.cos(r.heading) * r.v * dt; r.z -= Math.sin(r.heading) * r.v * dt;
    // barriers
    const prevIdx = r.idx; r.idx = nearestIndex(r);
    const s2 = samples[r.idx], lat2 = (r.x - s2.p.x) * s2.n.x + (r.z - s2.p.z) * s2.n.z, wall = (lat2 > 0 ? s2.wl : s2.wr) - 1.1;
    const touching = Math.abs(lat2) > wall;
    if (touching && !r.onWall && r.v > 8 && go) r.wallHits = (r.wallHits || 0) + 1;   // (counted for testing: each new touch of a barrier)
    r.onWall = touching;
    if (touching) {
        const push = Math.abs(lat2) - wall;
        r.x -= s2.n.x * push * Math.sign(lat2); r.z -= s2.n.z * push * Math.sign(lat2);
        let rel = r.heading - s2.heading; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
        if (Math.abs(rel) < Math.PI / 2) r.heading -= rel * 0.6; else r.heading -= (rel - Math.sign(rel) * Math.PI) * 0.6;
        if (r.v > 8) {
            bump(0.35, -0.5 * Math.sign(lat2)); scrapeSound(Math.min(1, r.v / 70), -0.6 * Math.sign(lat2)); jolt(r, Math.min(0.6, r.v / 60)); shake(seat, 0.3 + Math.min(0.3, r.v / 200), 0.3, 170);   // (and a short, gentle shake of the controller)
            const sg = Math.sign(lat2);   // sparks where the car scrapes the barrier
            efx.sparksAt(r.x + s2.n.x * sg * 1.0, r.y + 0.4, r.z + s2.n.z * sg * 1.0, Math.cos(r.heading), -Math.sin(r.heading), Math.min(40, 8 + r.v));
            if (!quiet()) efx.bump(Math.min(0.8, r.v / 60));
            carHit(r, s2.n.x * sg, s2.n.z * sg, Math.min(0.7, r.v / 60), null, r.v < 30);   // a scuff from the barrier (a hard hit can leave a dent)
            if (race.phase === 'go') r.crashed = true;   // (no "clean race" trophy this time)
        }
        r.v *= 0.82;
    }
    r.lastLat = lat2;
    if (go) lapCrossing(r, prevIdx);
    if (race.phase === 'go' && PIT && pitsOpen()) pitCheck(r);
}

// =====================================================================
//  PIT STOPS (yours). Steer into the yellow lane, let go of GO, and the crew bring the car to rest in the long
//  yellow box: the four wheels come up on screen, and ONE tap on each changes it (or keys 1 to 4, or a controller's
//  button). The fourth wheel ends the stop: there is no way to leave without new wheels. The race clock never stops,
//  so the rivals keep racing. Your reward: a full set of boosts, and a car that looks like new again.
// =====================================================================
// Where the car is among the pit markings, and what the crew do about it. Called every step, before the car moves.
// r.pitAt remembers it for the banner and for pitCheck: { along: metres past the start of the box (negative: still
// coming up to it), inLane, inBox, open: a stop is allowed on this lap, held: the crew have the car }.
// THE RULE: in the lane with GO let go, the crew have the car. They keep it coming at racing speed until it is time
// to slow (so letting go early costs no time, and a car that stopped short is brought on), slow it so that it
// reaches the box slowly enough to stop there, nudge the steering towards the middle of the lane, and in the box
// stop it. Hold GO down and they
// leave it alone, so driving straight through is always your choice (except at a crawl: under PIT_CATCH in the box
// they catch it anyway). Press GO again at any time before the box and you are racing again.
function pitGuide(r, s, lat, gas, allowed) {
    const had = r.pitHeld; r.pitAt = null; r.pitHeld = false;
    if (r.finished != null || r.v < 0) return null;
    const here = s.d + (r.x - s.p.x) * s.t.x + (r.z - s.p.z) * s.t.z;
    let along = (here - PIT.from) % trackLen; if (along > trackLen / 2) along -= trackLen; else if (along < -trackLen / 2) along += trackLen;
    if (along < -PIT.lane || along > PIT.len) return null;
    // (open: a stop is due on the lap this box belongs to, or overdue. Otherwise lifting off in the lane is just
    // lifting off: the crew leave you alone, and the banner says nothing. The box at the start of the last lap is
    // still open to a car whose stop is overdue: fresh tyres for the last lap can be worth the time.)
    const lap = here > PIT.to ? lapOn(r) + 1 : lapOn(r), lapOk = pitOwed(r, lap) && lap < raceLaps() && r.pitLap !== lap, open = lapOk;
    const inLane = Math.abs(lat - PIT.lat) < PIT.w / 2 + 0.6, inBox = inLane && along >= 0;
    // (late: already in the box, and even braking as hard as the crew can the car would not stop before its far end.
    // Letting go then is braking for the first corner, not pitting: the crew leave it alone, and no "Missed it!".
    // Once they have the car they keep it.)
    const P = r.perf, late = !had && along >= 0 && r.v * r.v > 2 * P.brake * PIT_HARD * Math.max(0, PIT.len - 1 - along);
    const at = r.pitAt = { along, lap, lapOk, open, inLane, inBox, late, held: false };
    if (had && gas && along < 0) r.pitLift = null;   // (GO pressed again before the box: you changed your mind, so no "Missed it!" either)
    if (!open || !inLane || !allowed || (gas && !(inBox && r.v < PIT_CATCH))) return null;
    if (late) return null;
    at.held = r.pitHeld = true; r.pitLift = lap;   // (pitLift: you let go of GO for this lap's box, so a miss is worth telling you about)
    const aim = pathAt(here + 8 + r.v * 0.25, PIT.lat, 0);
    // (before the box: no faster than lets the car stop, on PIT_EASE of the crew's braking, 6 m into the box. In the box: stop.)
    const cap = along >= 0 ? 0 : Math.sqrt(2 * P.brake * PIT_HARD * PIT_EASE * (6 - along));
    return { slow: r.v > cap, push: r.v < cap - 3, steer: Math.max(-0.6, Math.min(0.6, wrapAngle(Math.atan2(-(aim.z - r.z), aim.x - r.x) - r.heading) * 2.5)) };
}
// after the car has moved: has it stopped in the box (the stop begins), or gone by without stopping?
function pitCheck(r) {
    const at = r.pitAt, inBox = !!(at && at.inBox);
    const first = inBox && !r.inBox; r.inBox = inBox;
    if (inBox && at.open) r.pitTry = at.lap;
    else if (r.pitTry != null) {
        // (it was in the box on a lap when it should have stopped, and has left without stopping: the stop is now
        // overdue, and the banner says so as the car passes the last bay: see drivePlayer and pitHint)
        r.pitTry = null;
    }
    if (!inBox || r.finished != null || r.v < 0) return;
    if (!at.open) {
        if (first && r.v < 45 && r.pitLap !== at.lap && !at.lapOk) { radio(); flash(r.pitDone < PITS.length ? `Not yet! Your pit stop is on lap ${PITS[r.pitDone] + 1}` : 'No more pit stops. Go, go, go!', 1600); }   // (the box is only open when a stop is due)
        return;
    }
    if (at.held && r.v < 1.2) startPit(at);
}
function startPit(at) {
    // (the car stays where it stopped along the box, squared up, and within half a metre of the middle of the lane)
    const r = player, d = PIT.from + Math.max(1.5, Math.min(PIT.len - 1.5, at.along)), was = r.lastLat - PIT.lat, pl = pathAt(d, PIT.lat + Math.max(-0.5, Math.min(0.5, was)), 0);
    Object.assign(r, { x: pl.x, z: pl.z, heading: pl.heading, v: 0, steer: 0, idx: T.indexAt(d), boostT: 0, boostOn: false, pitLap: r.lap, lapPitted: true, pitTry: null });
    clearInput(seat);   // (this driver's own pedals and steering only)
    // which of the car's wheels is which: 0 front left, 1 front right, 2 rear left, 3 rear right (as on the panel)
    const c = Math.cos(r.heading), sn = Math.sin(r.heading), v3 = new THREE.Vector3(), wheels = [];
    r.holder.position.set(r.x, r.y, r.z); r.holder.rotation.y = r.heading; r.holder.updateMatrixWorld(true);
    for (const w of r.model.wheels) { w.getWorldPosition(v3); const dx = v3.x - r.x, dz = v3.z - r.z; wheels[(dx * c - dz * sn > 0 ? 0 : 2) + (dx * sn + dz * c > 0 ? 1 : 0)] = w; }
    // (taps: 1 for each wheel that has been changed; on: when its new wheel is shown on the car; cur: the wheel a
    // controller's ring is on; saveCam: the driver's own view, given back when the car leaves; aim: where in the picture the car goes)
    r.pit = { t0: race.raceTime, taps: [0, 0, 0, 0], on: [0, 0, 0, 0], time: null, leaveAt: 0, wheels, cur: 0, saveCam: camMode, aim: null, aimK: 0 };
    showCrew(r, wheels);
    if (!pitPanel) { const s = seat; pitPanel = new PitPanel(ui.view, null, i => as(s, () => pitTap(i))); }
    // how to change them, in this driver's own words: a controller, the keys, or fingers
    const onPad = seat.padNow, keys = !(window.matchMedia && matchMedia('(pointer: coarse)').matches), G = window.FFVPad;
    ui.view.classList.add('pitting'); hideFlash();   // (first, so the panel is measured with the touch buttons already out of the way)
    r.pit.aim = pitPanel.open(onPad && G ? `Change all four wheels! Press ${G.glyph('ok')} on each wheel.`
        : split && seat.i ? 'Change all four wheels! Press Shift on each wheel. (W A S D moves the ring.)'
        : `Change all four wheels! Tap each wheel once.${keys ? ' Or press 1, 2, 3 and 4.' : ''}`, PIT.side, r.design);
    pitPanel.cursor(onPad || (split && seat.i) ? 0 : -1);
    // THE PIT CAMERA: the stop is always seen from outside, from behind and above, whatever view the driver chose (from
    // the bonnet or the driver's seat the crew at the wheels are out of sight). Their own view comes back as the car leaves.
    if (camMode !== 0) { camMode = 0; applyCameraView(); r.pit.aimK = 1; placeCamera(true); }
    if (loud()) window.playSound('jackup');   // (up on the jacks)
}
// ONE tap on wheel i (0 to 3) changes it: the wheel counts as changed at once. Only to look at, the old wheel is off
// the car for a third of a second (SWAP) before the new one is on. The fourth wheel ends the stop.
function pitTap(i) {
    const P = race && player && player.pit; if (!P || P.time != null || race.paused || !(i >= 0 && i < 4) || P.taps[i]) return;
    P.taps[i] = 1; P.on[i] = race.raceTime + SWAP; pitPanel.wheel(i); if (P.wheels[i]) P.wheels[i].visible = false;
    if (joining()) net.pitTap(i);   // (the host is told, and changes the same wheel on its copy of your car)
    if (loud()) window.playSound('gun');
    // (a controller's ring steps on by itself to the next wheel still to do, so four wheels are four presses of one button)
    { const next = [1, 2, 3, 0].map(k => (i + k) % 4).find(k => !P.taps[k]); if (next != null) { P.cur = next; if (pitPanel.cur >= 0) pitPanel.cursor(next); } }
    if (!P.taps.every(n => n)) return;
    // all four are on: the stop is timed, and the reward is yours
    P.time = race.raceTime - P.t0; P.leaveAt = race.raceTime + PIT_SHOW;
    const t = P.time, word = t < 3 ? 'lightning stop!' : t < 4.5 ? 'great stop!' : t < 7 ? 'good stop!' : 'wheels on. Off you go!';
    pitPanel.time(t); pitPanel.result(`${t.toFixed(1)} s, ${word}`); P.word = `${t.toFixed(1)} s, ${word}`;
    player.boosts = BOOSTS; player.pitStops++; freshen(player);
    player.pitDone = Math.max(player.pitDone + 1, pitsDue(player.lap)); player.wear = 0; player.missN = 0; player.pitMiss = -9;   // (fresh tyres: every stop due so far is dealt with)
    if (loud()) { window.playSound('jackdown'); window.playSound('pitdone'); }   // (down off the jacks)
    pitPanel.cursor(-1);
    if (t < 3 && !multi()) window.FFV.trophies.award('pit_fast');
}
// the wheels are changed: let the car go again
function endPit() {
    const P = race && player && player.pit; if (!P || P.time == null) return;
    pitOver(); lastHud = '';
    if (loud()) window.playSound('pitgo');   // (the green light: go!)
    flash(`${P.word} GO! GO! GO!`, 2200);
}
// The stop is over, however it ended (the wheels are on; the race finished or was left; the host of a Wi-Fi race says
// this car is not at a stop after all): every wheel is back on the car, the panel and the crew go, and the driver's
// own view comes back.
function pitOver() {
    const P = player && player.pit; if (!P) return;
    for (const w of P.wheels) if (w) w.visible = true;
    player.pit = null; closePit();
    if (P.saveCam != null && P.saveCam !== camMode) { camMode = P.saveCam; applyCameraView(); if (race) placeCamera(true); }
    else if (P.aim) player.pitEase = { aim: P.aim, aimK: P.aimK };   // (seen from behind all along: the camera swings back gently)
}
function closePit() { if (pitPanel) pitPanel.close(); if (ui) ui.view.classList.remove('pitting'); if (seat && seat.crew) seat.crew.visible = false; }
// THE PIT CREW: while your car stands in the box, your team's crew are round it: one kneeling at each wheel with a
// wheel gun, one at the nose holding the lollipop out, one at the back with the jack. They are the smooth figures made
// in Blender (models/trackside.bin: see trackside.js), in your team's colour, baked into ONE shape the first time you
// stop (so a stop draws one more thing, and nothing at any other time), and only shown while the car is stopped.
function showCrew(r, wheels) {
    try {   // (the crew are only to look at: if they could not be made, the stop goes on just the same)
        const colour = r.design.paint, c = Math.cos(r.heading), sn = Math.sin(r.heading), v3 = new THREE.Vector3(), at = [];
        wheels.forEach(w => {      // (where each wheel is, in the car's own space: x towards its nose, z to its right)
            if (!w) return; w.getWorldPosition(v3); const dx = v3.x - r.x, dz = v3.z - r.z; at.push([dx * c - dz * sn, dx * sn + dz * c]);
        });
        const key = colour + at.map(([x, z]) => Math.round(x * 2) / 2 + ',' + Math.round(z * 2) / 2).join(' ');   // (made again for another colour, or another car's wheels; to the half metre, so a steered front wheel is no change)
        if (!seat.crew || seat.crew.parent !== world.group || seat.crew.userData.key !== key) {
            if (seat.crew && seat.crew.parent) { seat.crew.parent.remove(seat.crew); seat.crew.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
            const crew = new THREE.Group(), set = new THREE.Group(), k = new Sections();
            for (const [x, z] of at) { const side = z > 0 ? 1 : -1; k.add('figKneel', x, 0, z + side * 1.2, { turn: side > 0 ? 0 : Math.PI, tint: colour }); }
            k.add('figLollipop', 4.85, 0, 0.12, { turn: Math.PI / 2, tint: colour }).add('figJack', -3.85, 0, 0, { turn: -Math.PI / 2, tint: colour });
            set.add(...k.group().children); crew.add(set); crew.add(SC.mergeStatic([set]));
            crew.userData.key = key; crew.userData.always = true; crew.traverse(o => { o.castShadow = false; });
            world.group.add(crew); seat.crew = crew;
        }
        seat.crew.position.set(r.x, r.y, r.z); seat.crew.rotation.y = r.heading; seat.crew.visible = true;
    } catch (e) { console.warn('pit crew', e); if (seat.crew) seat.crew.visible = false; }
}
// A controller (or the second driver's keys) at a pit stop: the D-pad or stick moves a ring round the four wheels
// by hand, and cross presses the one it is on. The ring steps on to the next wheel still to change after every press
// (see pitTap), so four presses of the one button change all four.
function pitMove(dir) {
    const P = player.pit; if (!P || P.time != null || race.paused) return;
    let c = P.cur ?? 0;
    if (dir === 'left' || dir === 'right') c ^= 1; else if (dir === 'up') c &= 1; else if (dir === 'down') c |= 2;
    P.cur = c; pitPanel.cursor(c);
}
function pitPick() { const P = player.pit; if (!P || P.time != null || race.paused) return; if (pitPanel.cur < 0) pitPanel.cursor(P.cur ?? 0); pitTap(P.cur ?? 0); }
// the pit crew have been over a car: it looks as good as new (remembered, so a replay cleans it at the same moment)
function freshen(r) {
    if (race.ff) return;
    dmg.reset(r); r.hitAt = -9;
    if (joining()) return;
    race.hits.push({ t: race.raceTime, k: field.indexOf(r), fresh: true }); if (net) net.hit(race.hits[race.hits.length - 1]);
}
// each frame of a stop: the big clock, and off you go once your time has been shown
function pitFrame() {
    const P = player.pit, now = race.raceTime;
    pitPanel.time(P.time != null ? P.time : now - P.t0);
    P.wheels.forEach((w, i) => { if (w && !w.visible && P.taps[i] && now >= P.on[i]) w.visible = true; });   // (the new wheel is on)
    // (a Wi-Fi race, on the host's device: a friend who is away or has left cannot change their wheels, so after four
    // seconds the computer, which is driving their car, does it for them)
    if (P.time == null && seat.remote && (seat.away || seat.gone) && now - P.t0 > 4) { for (const w of [0, 1, 2, 3]) pitTap(w); }
    // (nobody has changed them after a quarter of a minute: the crew do the rest, one wheel at a time. The stop is
    // slow, but it is made, and the car is never left standing in the box for good.)
    else if (P.time == null && now - P.t0 > PIT_WAIT && now >= (P.helpAt || 0)) { P.helpAt = now + PIT_EACH; pitTap(P.taps.indexOf(0)); }
    if (P.time != null && now >= P.leaveAt) endPit();
}
// The PIT banner: a small strip just under the buttons along the top of the screen (never in the middle, where you
// are looking at the road). It only ever comes up when a stop is due or overdue, and then says what to do next at
// each moment:
//   call   the team call you in: over the last part of the lap before your stop ("Box this lap!")
//   miss   you have just driven past a stop that was due: pit next time round (gone: and there is no next time)
//   worn   the stop is overdue: it stays up all the way round, until you stop (last: on the last lap, with no box left)
//   far    the yellow lane is coming, and which side          steer   nearly there: steer into the lane
//   lift   in the lane with GO held: let go                   guide   the crew have the car: metres to the box
//   stop   in the box with GO still held                      hold    in the box, stopping: hold still
//   fast   in the box, braking, but too fast to stop in it
// Near the box it also counts the metres down, with a bar that fills. Only what changed is written to the page.
let lastPitHint = null, lastPitM = null;
function pitHint() {
    const el = ui.pitHint; if (!el) return;
    let state = '', toBox = 0;
    const r = player;
    if (PIT && pitsOpen() && race.phase === 'go' && !player.pit && r.finished == null) {
        // (lap: the lap that the box ahead belongs to; due: there is a stop to make there)
        const at = r.pitAt, here = samples[r.idx].d, lap = here > PIT.to ? lapOn(r) + 1 : lapOn(r), due = pitOwed(r, lap) && lap < raceLaps() && r.pitLap !== lap;
        const ahead = (((PIT.from - here) % trackLen) + trackLen) % trackLen;
        if (at && at.open) { toBox = Math.max(0, -at.along); state = !at.inLane ? (toBox ? 'steer' : 'box') : at.held ? (!at.inBox ? 'guide' : r.v * r.v / (2 * r.perf.brake * PIT_HARD) > PIT.len - at.along ? 'fast' : 'hold')
            : at.late ? '' : at.inBox ? 'stop' : 'lift'; }   // (in the box too fast to stop in it: it says nothing, as you are driving on)
        else if (r.wear > 0) state = race.raceTime < r.pitMiss + 6 ? (due ? 'miss' : 'gone') : !due ? 'last' : ahead < 430 && !at ? 'far' : 'worn';
        else if (due && !at) state = ahead < 430 ? 'far' : ahead < trackLen * PIT_CALL ? 'call' : '';
    }
    if (state !== lastPitHint) {
        lastPitHint = state; lastPitM = null;
        el.hidden = !state; ui.view.classList.toggle('pit-hinting', !!state);   // (the corner's name stands aside for it)
        if (!state) return;
        if (state === 'call' || state === 'far' || state === 'miss' || state === 'gone') radio();   // (the team calling you in)
        const left = PIT.side > 0, side = left ? 'left' : 'right', pit = left ? '◀ PIT' : 'PIT ▶', count = '<small></small><i><u></u></i>';
        const GO = seat.padNow ? 'R2' : split && seat.i ? 'W' : 'GO';   // (what this driver holds down to go: the trigger, a key, or the GO button)
        el.className = 'race-pit-hint ' + state;
        el.innerHTML = { far: `<b>${pit}</b><span>Box, box! Yellow lane on the ${side}</span>`, steer: `<b>${pit}</b><span>Steer ${side} into the lane</span>${count}`, box: `<b>${pit}</b><span>Yellow box on the ${side}</span>`,
            lift: `<b>${pit}</b><span>Let go of ${GO}!</span>${count}`, guide: `<b>${pit}</b><span>Nice! We'll stop you</span>${count}`, stop: `<b>STOP!</b><span>Let go of ${GO}!</span>`, fast: '<b>STOP!</b><span>Too fast…</span>', hold: '<b>✓</b><span>Hold still…</span>',
            call: `<b>${pit}</b><span>Box this lap!<em>New tyres at the start line</em></span>`,
            miss: '<b>⚠</b><span>You missed your pit stop!<em>Pit next lap: your tyres are worn out</em></span>', gone: '<b>⚠</b><span>You missed your pit stop!<em>Worn tyres: your top speed is dropping</em></span>',
            worn: `<b>${pit}</b><span>Worn tyres!<em>Pit at the start line</em></span>`, last: '<b>⚠</b><span>Worn tyres<em>Your top speed is down</em></span>' }[state];
    }
    if (!state) return;
    const m = Math.round(toBox / 5) * 5, num = el.querySelector('small');
    if (num && m !== lastPitM) { lastPitM = m; num.textContent = m > 0 ? `Box in ${m} m` : 'Box!'; el.style.setProperty('--f', Math.max(0, Math.min(1, 1 - toBox / PIT.lane)).toFixed(3)); }
}

// =====================================================================
//  OVERTAKE BOOSTS
// =====================================================================
function useBoost() {
    const r = player; if (!race || mode !== 'race' || race.phase !== 'go' || race.paused || player.pit || !r || r.finished != null || r.boostT > 0) return;
    if (r.boosts <= 0) { if (quiet()) return; radio(); flash(pitsOpen() && r.pitDone < PITS.length ? 'No DRS left. Your pit stop gives it back' : 'No DRS left', 1400); return; }
    r.boosts--; r.boostsUsed++; r.boostT = BOOST_TIME; r.lapBoosted = true;
    if (joining()) net.boost();   // (the host opens the flap on its copy of your car at the same moment of your driving)
    if (quiet()) return;
    getAudioStart(); if (soundOn && window.playSound) window.playSound('drs');
}
// the big button: how many are left, lit while one is firing
let lastBoostHud = '';
function showBoosts() {
    const r = player, key = mode !== 'race' ? '' : r.boosts + (r.boostT > 0 ? 'f' : '');
    if (key === lastBoostHud) return; lastBoostHud = key;
    const b = ui.boost, n = ui.boostN; if (!b || !n) return;
    n.textContent = r.boosts; b.classList.toggle('empty', r.boosts <= 0 && !(r.boostT > 0)); b.classList.toggle('firing', r.boostT > 0);
    b.setAttribute('aria-label', `DRS: ${r.boosts} left`);
}
// The glowing streak behind a boosting car: two crossed sheets of light, shared by every car (one picture, one shape),
// stretched and flickered a little each frame. Made the first time anyone boosts.
let trailGeo = null, trailMat = null;
function trailOf(r) {
    if (r.trail) return r.trail;
    if (!trailGeo) {
        trailGeo = new THREE.BufferGeometry();   // (from the car's tail, at x = 0, back to x = -1; one sheet lying flat, one standing up)
        trailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, -1, 0, -0.5, -1, 0, 0.5, 0, -0.5, 0, 0, 0.5, 0, -1, -0.5, 0, -1, 0.5, 0], 3));
        trailGeo.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1], 2)); trailGeo.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
        trailGeo.userData.shared = true;
        const tex = canvasTex(256, 64, (x, w, h) => {
            x.clearRect(0, 0, w, h);
            const along = x.createLinearGradient(0, 0, w, 0); along.addColorStop(0, 'rgba(0,140,255,0)'); along.addColorStop(0.45, 'rgba(0,200,255,.5)'); along.addColorStop(0.85, 'rgba(120,240,255,.95)'); along.addColorStop(1, 'rgba(255,255,255,1)');
            x.fillStyle = along; x.fillRect(0, 0, w, h);
            // (soft top and bottom edges, and a few brighter streaks through the middle)
            x.globalCompositeOperation = 'destination-in'; const across = x.createLinearGradient(0, 0, 0, h); across.addColorStop(0, 'rgba(0,0,0,0)'); across.addColorStop(0.5, 'rgba(0,0,0,1)'); across.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = across; x.fillRect(0, 0, w, h);
            x.globalCompositeOperation = 'lighter'; for (const [y, a] of [[22, 0.5], [32, 0.8], [41, 0.45]]) { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,236,170,${a})`); x.fillStyle = g; x.fillRect(0, y, w, 2.5); }
            x.globalCompositeOperation = 'source-over';
        });
        trailMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    }
    const m = new THREE.Mesh(trailGeo, trailMat); m.position.set(-r.design.L * 0.47, 0.45, 0); m.visible = false; m.frustumCulled = false; m.renderOrder = 3;
    r.holder.add(m); r.trail = m; r.trailK = 0;
    return m;
}
function showTrail(r, dt) {
    // (DRS: your own car's rear-wing flap swings open, and shuts again when the time is up)
    if (r.model.group.userData.drsFlap) { r.flapK = Math.max(0, Math.min(1, (r.flapK || 0) + (r.boostOn ? dt * 6 : -dt * 4))); setDrsFlap(r.model.group, r.flapK * r.flapK * (3 - 2 * r.flapK)); }
    if (!r.boostOn && !r.trail) return;
    const m = trailOf(r); r.trailK = Math.max(0, Math.min(1, r.trailK + (r.boostOn ? dt * 7 : -dt * 3.5)));
    m.visible = r.trailK > 0.02;
    if (m.visible) m.scale.set((4 + Math.min(1, Math.abs(r.v) / 80) * 6) * r.trailK * (0.88 + Math.random() * 0.24), 0.55 + 0.35 * r.trailK, 1.7);
}
// PARKED: your car standing on the road (put down for a minute, stuck, or left across a street circuit) must not hold
// the rivals up, wherever they stop for it. Three things see to that, and none of them happens to a car that is moving:
//  1. A rival waiting behind your car edges round it (see waitYouT in driveRival), and a rival beside that one, with
//     room to pass, does not wait for it. (Before, the two could wait for each other for good, eight metres back from
//     your car and touching nothing: one leaving the other its room, the other waiting its turn behind the first.)
//  2. free: a rival that has stood nearly still for PARKED.free seconds (not on its way to a pit bay) stops waiting
//     for other rivals and passes through them until it is going again, as a rival jammed against others already did.
//  3. thru: a rival that has stood nearly still for PARKED.thru seconds within ten metres of your car, itself parked
//     that long, passes through it. So does one for which your parked car leaves no room on either side (across the
//     road between a street circuit's walls): that one does not stop at all. It goes on passing through until it is
//     well past, or you drive off. Never in a Wi-Fi race, where the host decides every bump for every device.
// (2 and the bumps' own two changes below only happen while a driver's car is parked, or was in the last twenty
// seconds: jamNow. A race in which nobody parks is, to the last decimal, the race it was before.)
const PARKED = { free: 3, thru: 3 };
// (none of the three, nor the steering round a parked car, happens in a Wi-Fi race: there the rivals race as in v57)
const jamNow = () => !race.ff && !net && race.raceTime - race.jamAt < 20;
// seconds a driver's car has been standing nearly still (asked on every step of the driving, by every rival)
function parkedFor(h) { if (h.pit || Math.abs(h.v) >= 1.5 || !(h.stoodAt <= race.raceTime)) h.stoodAt = race.raceTime; return race.raceTime - h.stoodAt; }
// how far to one side of a driver's car a rival must be to pass it: 2.6 m beside a car pointing along the road, more
// beside one parked at an angle or right across it (only a car standing nearly still is ever measured)
function clearOf(h) {
    if (net || Math.abs(h.v) >= 1.5) return 2.6;
    const t = samples[h.idx].t, c = Math.abs(Math.cos(h.heading) * t.x - Math.sin(h.heading) * t.z);
    return c > 0.98 ? 2.6 : 0.5 * (SHUNT.len * Math.sqrt(1 - c * c) + SHUNT.wid * c) + 1.625;
}
// a rival passing through a driver's parked car stops doing so once it is well past it, or well clear of it after the
// driver has moved off (never while the two still overlap: then one would be thrown out of the other)
function passingThrough(r, go) {
    const h = r.thru; if (!h) return;
    if (!go || net) { r.thru = null; return; }
    if ((h.x - r.x) ** 2 + (h.z - r.z) ** 2 < 42) return;
    let gap = (((samples[h.idx].d - r.d) % trackLen) + trackLen) % trackLen; if (gap > trackLen / 2) gap -= trackLen;
    if (gap < 0 || Math.abs(h.v) >= 1.5) r.thru = null;
}
function driveRival(r, dt) {
    const go = race.phase === 'go' || race.phase === 'done';
    const P = r.perf;
    // a rival's own overtake boost (Medium and Hard): a little more top speed and push for a few seconds, nothing else
    // JEOPARDY (Medium and Hard only): while you lead the race, the driver in second place tries a little harder the
    // further ahead you get, so a lead is never quite safe. It is top speed and push only, eased in and out over a second
    // or two: never grip (its corner speeds and its braking are exactly as before), never a jump, and only that one car.
    // Nothing below a gap of CHASE_FROM seconds; all of it (CHASE: 3% on Medium, 5% on Hard) from CHASE_FULL seconds.
    let chaseTo = 0;
    // (and none at all while either of you is at a pit stop: the rival slowing for its bay, standing in it or pulling out,
    // or you standing in your box. A pit stop already costs you time; it should not also wake the chaser up.)
    const led = race.chased, atPits = (led && led.pit) || (r.ps && (r.ps.state || race.raceTime < r.ps.out));
    // (two players: it is the driver in front of both of you who is chased, and only by a rival. If the other driver is the
    // one in second place there is no chaser at all: the two of you are already racing each other. See orderTick.)
    if (race.chaser === r && led && go && CHASE[difficulty] && r.finished == null && led.finished == null && !atPits && !window.__noJeopardy) {   // (__noJeopardy: testing only)
        const x = Math.max(0, Math.min(1, ((progressOf(led) - progressOf(r)) / Math.max(30, (led.v + r.v) / 2) - CHASE_FROM) / (CHASE_FULL - CHASE_FROM)));
        chaseTo = x * x * (3 - 2 * x);
    }
    r.chase += (chaseTo - r.chase) * Math.min(1, dt / CHASE_EASE);
    // BREAKAWAY (Hard only): in the first minute of the race a rival that leads, while the car behind it is another
    // rival and not you, makes the most of its clear road: the same kind of lift as the chase (top speed and push
    // only, never grip, eased in and out), and it stops the moment you are the car in second place, and for good
    // after a minute (awayFor). So a start from the back costs a little; from second place it is a fair fight.
    r.away += ((race.away === r && go && !atPits && r.finished == null && !window.__noJeopardy ? 1 : 0) - r.away) * Math.min(1, dt / CHASE_EASE);
    const lift = Math.max((CHASE[difficulty] || 0) * r.chase, rivAway * r.away);
    // (its own boost and the chase do not add up: the bigger of the two counts, so its top speed never goes past the cap)
    // (WORN TYRES: a rival whose pit stop is overdue loses top speed by the very same rule as you do. Never its grip.)
    const worn = PITS.length ? wearK(wearOf(r)) : 1;
    const boosting = r.boostT > 0, vm = P.vmax * Math.max(boosting ? RIVAL_BOOST_TOP : 1, 1 + lift) * worn; if (boosting) r.boostT -= dt; r.boostOn = boosting && go;
    // look ahead and slow down in time for the next corner
    let target = vm;
    for (let ahead = 0, far = r.v * r.v / (2 * P.brake * 0.8) + 40; ahead <= far; ahead += 8) {
        const s = sampleAt(r.d + ahead), k = Math.abs(s.ks);
        const vc = k > 1e-4 ? Math.sqrt(P.grip * rivCorner / k) : vm;
        target = Math.min(target, Math.sqrt(vc * vc + 2 * P.brake * 0.8 * ahead));
    }
    const straight = target >= P.vmax * 0.999;   // (nothing to brake for yet)
    // Its pit stops: every stop the race asks for (see PIT STOPS YOU MUST MAKE), on the lap it is due, in one of the bays
    // painted past your box. It brakes down the straight, eases over to the pit side (keeping a car's width clear of
    // your box, in case you are in it), stops for a few seconds, and goes.
    // All the rivals are due in on the same lap, so the bays are shared out by TIME: as it comes up to the line a rival
    // works out when it would reach each bay, and takes the furthest one that will be empty by then (race.bays: when
    // each is next free). If none will be, it takes the one that empties soonest and comes in more slowly, to arrive as
    // the car before it pulls out (ps.behind); if that would mean waiting more than PIT_QUEUE seconds it stays out and
    // stops next time round instead, on tyres that are wearing, like anyone else whose stop is overdue.
    const ps = r.ps; let pitLat = null, stopped = false;
    const pitters = race.ff ? NOBODY : humans.filter(h => h.pit || (h.pitAt && h.pitAt.held));   // (a driver standing in the box, or being slowed into it by the crew)
    if (ps && r.finished == null) {
        if (!ps.state && ps.asked !== r.lap && pitOwed(r, r.lap + 1) && r.lap + 1 < raceLaps()) {
            const pos = ((r.d % trackLen) + trackLen) % trackLen;
            if (pos > trackLen - 420) {
                ps.asked = r.lap;   // (it looks once a lap)
                const b = P.brake * 0.7, now = race.raceTime, B = race.bays;
                const eta = k => { const D = trackLen - pos + PIT.bays[k], db = Math.min(D, r.v * r.v / (2 * b)); return now + (D - db) / Math.max(10, r.v) + Math.sqrt(2 * db / b); };
                let bay = -1, wait = 0;
                for (let k = B.length - 1; k >= 0 && bay < 0; k--) if (B[k] <= eta(k)) bay = k;   // (the furthest free bay, so nobody has to drive through a stopped car)
                if (bay < 0) { let k = 0; for (let j = 1; j < B.length; j++) if (B[j] < B[k]) k = j; wait = B[k] - eta(k); if (wait <= PIT_QUEUE) bay = k; }
                if (window.__pitLog) window.__pitLog.push([rivals.indexOf(r), r.lap + 2, bay, +wait.toFixed(1), +race.raceTime.toFixed(0)]);   // (testing only: each rival's call for a bay: the rival, the lap, the bay (-1: none, it stays out), seconds to wait, when)
                if (bay >= 0) { ps.state = 'in'; ps.bay = bay; ps.target = (Math.floor(r.d / trackLen) + 1) * trackLen + PIT.bays[bay]; ps.behind = race.bayLast[bay] !== r && B[bay] > now ? race.bayLast[bay] : null; ps.since = now; race.bayLast[bay] = r; B[bay] = eta(bay) + wait + ps.hold + PIT_CLEAR; }   // (behind: only a car whose turn in this bay is still to come, or going on now. Never itself, from its stop before)
            }
        }
        if (ps.state === 'in') {
            const dist = ps.target - r.d;
            target = Math.min(target, Math.sqrt(Math.max(0, 2 * P.brake * 0.7 * (dist - 0.4))) + 0.6);
            // (the car that has this bay before it: still on its way in, standing there, or only just gone. Until it is
            // clear this one comes on slowly, and waits a few car's lengths short of the bay if it must)
            const o = ps.behind, op = o && o.ps;
            if (op && race.raceTime - ps.since > 45) ps.behind = null;   // (it never waits for ever, whatever has become of the car in front)
            else if (op) {
                const free = op.state && op.bay === ps.bay ? (op.state === 'stop' ? op.until : race.raceTime + (op.target - o.d) / Math.max(8, o.v) + op.hold) + PIT_CLEAR : op.out - 1.6 + PIT_CLEAR;
                if (free > race.raceTime) target = Math.min(target, dist > 22 ? Math.max(6, (dist - 20) / (free - race.raceTime)) : 0); else ps.behind = null;
            }
            if (dist < 300) pitLat = dist > BAY_GAP + 1 ? PIT.lat - PIT.side * 2.8 : PIT.lat;
            if (dist < 0.8) { ps.state = 'stop'; ps.until = race.raceTime + ps.hold; ps.behind = null; race.bays[ps.bay] = Math.max(race.bays[ps.bay], ps.until + PIT_CLEAR); }
        }
        if (ps.state === 'stop') {
            stopped = true; pitLat = PIT.lat;
            if (race.raceTime >= ps.until) { ps.state = null; ps.bay = -1; ps.out = race.raceTime + 1.6; r.pitDone = Math.max(r.pitDone + 1, pitsDue(r.lap)); r.boosts = RIVAL_BOOSTS[difficulty] || 0; freshen(r); stopped = false; }
        }
    }
    if (ps && race.raceTime < ps.out) pitLat = PIT.lat - PIT.side * 2.8;   // (pulling out: round any car in the bay ahead)
    const pitting = pitLat != null;
    // On a street circuit there is no room to barge through: a rival slows for the car in front of it, and when it comes
    // up behind you it waits its turn, then goes round you on whichever side has room.
    let dodge = null, waitYou = false, wide = 2.9, parkedClear = 0;
    // A CAR PARKED ON THE ROAD (yours: put down for a minute, or stuck) must never hold the rivals up for long, however
    // far back they stop for it. See PARKED below for the three things that see to it. Here: is your car parked near
    // this rival, and is this rival still passing through it (r.thru)?
    passingThrough(r, go);
    if (go && !race.ff) for (const h of humans) if (parkedFor(h) > 2) race.jamAt = race.raceTime;
    if (go && !race.ff) for (const h of humans) if (r.thru !== h && parkedFor(h) > PARKED.thru && !net) {
        // (stood nearly still for three seconds, with your parked car close by, and not getting round it: it passes
        // through your car, as it already did when pinned against it. A second and a half more if it is still edging
        // sideways. And once one rival has had to do that (h.jam: for as long as your car then stays where it is), the
        // next ones do it after 0.6 seconds, so a queue behind your car clears in a few seconds and not one car at a time.)
        const jam = h.jam === h.stoodAt, wait = jam ? 0.6 : PARKED.thru;
        if (r.stillT > wait && (jam || Math.abs(r.latV) < 0.3 || r.stillT > wait + 1.5) && (h.x - r.x) ** 2 + (h.z - r.z) ** 2 < 100) { r.thru = h; h.jam = h.stoodAt; }
    }
    if (TRACK.tightWalls && !stopped) {
        for (const o of rivals) {
            if (o === r || r.free) continue;   // (free: it has stood still too long, and waits for no rival now. See PARKED)
            const gap = (((o.d - r.d) % trackLen) + trackLen) % trackLen;
            // (a rival waiting behind your parked car is passed by one that has the room to: 2.05 m apart is just clear)
            if (gap > 0.01 && gap < 18 && Math.abs(o.lat - r.lat) < (o.waitYouT > 0.5 && !net ? 2.05 : 2.6)) target = Math.min(target, o.v + Math.max(-5, (gap - 7.5 - 40 * Math.abs(samples[r.idx].ks)) * 1.2));   // (a longer gap round a tight corner, where the inside line is shorter)
        }
        if (!race.ff) for (const h of humans) {
            if (r.thru === h) continue;
            const gap = (((samples[h.idx].d - r.d) % trackLen) + trackLen) % trackLen;
            if (gap < 22 && h.v < r.v + 4) {
                // (clear: how far to one side of your car a rival must be to pass it. 2.6 m, or more if your car is
                // parked across the road. If the road leaves no such room on either side of your parked car (there,
                // or where the rival is now), the rival does not stop for it at all: it passes through.)
                const clear = clearOf(h), lim = Math.min(samples[h.idx].hw, sampleAt(r.d + r.v * 0.4).hw) - 1.2;
                if (clear > 2.6) wide = clear + 0.3;
                if (go && !net && parkedFor(h) > PARKED.thru && h.lastLat + clear > lim && h.lastLat - clear < -lim) { r.thru = h; continue; }
                dodge = h.lastLat; parkedClear = !net && parkedFor(h) > 0.5 ? clear : 0;
                if (gap > 0.5 && Math.abs(h.lastLat - r.lat) < clear) { target = Math.min(target, Math.max(0, h.v) + Math.max(-5, (gap - 8) * 1.2)); waitYou = true; }
            }
        }
    }
    // (waitYouT: seconds this rival has been waiting nearly at a standstill behind your car. If your car has stopped on
    // the road, it edges round it after half a second, as a held rival does (see "held" below), instead of waiting there
    // for as long as you stay put.)
    r.waitYouT = waitYou && r.v < 2.5 ? (r.waitYouT || 0) + dt : 0;
    // (stillT: seconds it has been nearly still in the race for any reason but its own pit stop. free: still for three
    // seconds and not on its way to a bay, so it stops waiting for other rivals, and passes through them, until it is
    // going again. See PARKED.)
    r.stillT = go && !stopped && r.v < 2.5 ? (r.stillT || 0) + dt : 0;
    if (r.stillT > PARKED.free && !pitting && jamNow()) r.free = true; else if (r.free && r.v > 9) r.free = false;
    // SHUNT bumps (see BUMPS BETWEEN CARS): now that cars push each other about, a rival looks where it is going on every
    // circuit. A slower car ahead in its way: it goes round, and if there is no time for that it lifts until there is.
    // A car right alongside: it leaves that car its room (see "room" below) instead of turning in on it.
    let room = null;
    if (shunting() && !stopped && !pitting && go && !window.__noDodge) {   // (__noDodge: testing only, rivals that look at nobody)
        let nearest = 1e9;
        for (const o of race.ff ? rivals : field) {
            if (o === r || Math.abs(o.y - r.y) > 2 || r.thru === o) continue;
            const od = o.isPlayer ? samples[o.idx].d : o.d, ol = o.isPlayer ? o.lastLat : o.lat;
            let gap = (((od - r.d) % trackLen) + trackLen) % trackLen; if (gap > trackLen / 2) gap -= trackLen;
            // (alongside: overlapping in length, and already clear to one side. A car on its tail is not alongside: it holds its line)
            if (Math.abs(gap) < 5.4) { const off = Math.abs(ol - r.lat); if (Math.abs(gap) < 4.2 && off > 1.7 && off < 4.6 && !(r.free && !o.isPlayer)) (room || (room = [])).push(ol); continue; }
            // (it looks about a second and a half ahead at the speed it is catching the car: time enough to move across)
            // (between close walls the rivals already wait their turn (see above), but only from close by: a car stopped or
            // crawling on the road ahead, 15 m/s or more slower, is looked out for here too, or it would be hit flat out)
            if ((TRACK.tightWalls && o.v > r.v - 15) || gap < 0 || gap > nearest || gap > 12 + (r.v - o.v) * 1.5 || Math.abs(ol - r.lat) > 2.4 || o.v > r.v - 0.5) continue;
            nearest = gap; dodge = ol; if (o.isPlayer) { const clear = clearOf(o); if (clear > 2.6) wide = clear + 0.3; }
            // (it never waits for ever: held nearly at a standstill behind a car for a few seconds, it stops waiting and
            // squeezes by, with a nudge if it must. A car parked on the road must not hold the whole field up.)
            if (gap < 7 + (r.v - o.v) * 0.45 && !(r.waited > 2.5)) { target = Math.min(target, Math.max(0, o.v) + Math.max(-4, (gap - 6.5) * 1.5)); if (r.v < 4) r.waited = (r.waited || 0) + dt; }
        }
        if (r.v > 9) r.waited = 0;
    }
    // (on an open circuit the rivals normally pay each other no attention, but a car slowing for the pits, standing in
    // them or pulling out is a different matter: the car behind steers round it (below) and, until it is past, waits)
    if (PIT && r.ps && !TRACK.tightWalls && !stopped) {
        const slow = (d, v, lat) => { const gap = (((d - r.d) % trackLen) + trackLen) % trackLen; if (gap > 0.01 && gap < 18 && Math.abs(lat - r.lat) < 2.6) target = Math.min(target, Math.max(0, v) + Math.max(-5, (gap - 7.5) * 1.2)); };
        for (const o of rivals) if (o !== r && o.ps && (o.ps.state || race.raceTime < o.ps.out)) slow(o.d, o.v, o.lat);
        for (const h of pitters) slow(samples[h.idx].d, h.v, h.lastLat);
    }
    let a = 0;
    if (go) a = r.v < target ? P.a0 * Math.max(boosting ? RIVAL_BOOST_PUSH : 1, 1 + lift * CHASE_PUSH) * Math.max(0.1, 1 - (r.v / vm) ** 2) : -P.brake * Math.min(1, (r.v - target) / 3);
    r.brakeLamp = go && (stopped || r.v > target + 0.5) ? 1 : 0; holdLamp(r);   // (rivals' brake lights come on as they slow for a corner)
    a -= 0.25;
    r.v = stopped ? 0 : Math.max(0, r.v + a * dt);
    r.d += r.v * dt;
    // when to boost: on a straight, at speed, with a car close ahead to catch (looked at once a second, and not every time)
    if (go && r.boosts > 0 && !boosting && !pitting && straight && r.v > 45 && r.lap >= 0 && r.finished == null && race.raceTime > r.boostWait) {
        r.boostWait = race.raceTime + 1;
        const gapTo = d => (((d - r.d) % trackLen) + trackLen) % trackLen, near = g => g > 4 && g < 45;
        if ((humans.some(h => near(gapTo(samples[h.idx].d))) || rivals.some(o => o !== r && near(gapTo(o.d)))) && Math.random() < 0.3) { r.boosts--; r.boostT = RIVAL_BOOST_TIME; r.boostWait = race.raceTime + 14 + Math.random() * 16; }
        // (Hard: it also uses one to stay ahead of a driver who is close on its tail and catching it)
        else if (rivGuard && !race.ff && humans.some(h => { const g = (((r.d - samples[h.idx].d) % trackLen) + trackLen) % trackLen; return g > 3 && g < 30 && h.v > r.v && h.finished == null && !h.pit; }) && Math.random() < rivGuard) { r.boosts--; r.boostT = RIVAL_BOOST_TIME; r.boostWait = race.raceTime + 14 + Math.random() * 16; }
    }
    // a car standing in the pits ahead (you in your box, or a rival in a bay or on its way in or out): go round it
    if (PIT && !pitting && r.ps) {
        let nearest = 110;
        const see = (d, lat) => { const gap = (((d - r.d) % trackLen) + trackLen) % trackLen; if (gap > 0.5 && gap < nearest) { nearest = gap; dodge = lat; } };
        for (const h of pitters) if (h.v < r.v - 6) see(samples[h.idx].d, h.lastLat);
        for (const o of rivals) if (o !== r && o.ps && (o.ps.state || race.raceTime < o.ps.out) && o.v < r.v - 6) see(o.d, o.lat);
    }
    // follow the racing line like a real driver: the car can only move sideways gradually (faster when going faster),
    // easing in and out of each move, so it never darts across the road
    const hwR = sampleAt(r.d + r.v * 0.4).hw; let latTarget = Math.max(-hwR + 1.3, Math.min(hwR - 1.3, lineAt(r.d + r.v * 0.4) * 0.9 + r.lineOffset));
    if (dodge != null && (TRACK.tightWalls || Math.abs(latTarget - dodge) < wide)) {
        let side = r.lat >= dodge ? 1 : -1;
        // (round your PARKED car between close walls: the side it is on if there is room to pass there, and if not, the side with more room)
        if (parkedClear) { const own = hwR - 1.2 - side * dodge, other = hwR - 1.2 + side * dodge; if (own < parkedClear && other > own) side = -side; }
        else if (Math.abs(dodge + side * wide) > hwR - 1.2) side = -side;
        latTarget = Math.max(-hwR + 1.2, Math.min(hwR - 1.2, dodge + side * wide));
    }
    // DEFENDING (Hard only, and not between close walls): down a straight, with a driver coming up behind and a little
    // to one side, it moves part of the way over to that side, as a real driver covers the inside. Gently, never by
    // more than rivDefend metres, and never once the other car is nearly alongside (then it leaves the room: see below).
    if (rivDefend && straight && go && dodge == null && !pitting && !stopped && !race.ff && !TRACK.tightWalls) for (const h of humans) {
        if (h.finished != null || h.pit) continue;
        const gap = (((r.d - samples[h.idx].d) % trackLen) + trackLen) % trackLen, off = h.lastLat - r.lat;
        if (gap > 7 && gap < 30 && h.v > r.v - 1 && Math.abs(off) > 0.9 && Math.abs(off) < 4.5) { latTarget = Math.max(-hwR + 1.3, Math.min(hwR - 1.3, latTarget + Math.sign(off) * Math.min(rivDefend, Math.abs(off) * 0.6))); break; }
    }
    if (room && !pitting) { for (const ol of room) latTarget = ol > r.lat ? Math.min(latTarget, ol - 2.1) : Math.max(latTarget, ol + 2.1); latTarget = Math.max(-hwR + 1, Math.min(hwR - 1, latTarget)); }   // (a car alongside keeps its room, as far as the road allows)
    if (pitting) latTarget = pitLat;
    // HELD: a rival can only move across the road as fast as it is going along it, so one stopped against another car
    // could not steer out of the way at all: it pushed, was stopped again, and sat there (jammed against your car at a
    // street circuit's hairpin, for as long as you stayed put). So a rival that has been held nearly still against a
    // car for half a second edges away from it, sideways, at walking pace, as far as the road allows, until it is clear
    // and can drive on. (It never happens to a car that is moving, so nothing about a normal race changes.)
    const held = !stopped && !pitting && go && r.sh && r.sh.held > 0.5 && r.sh.away ? Math.sign(r.sh.away) : 0;
    if (held) latTarget = Math.max(-hwR + 1, Math.min(hwR - 1, r.lat + held * 2));
    // (and one waiting nearly still behind your car stopped on the road edges, the same way, to the side it would go round
    // you on: see waitYouT above. Once it is clear of your car's line it stops waiting and drives on round you.)
    const edging = held || (!stopped && !pitting && go && r.waitYouT > 0.5);
    // (a car coming into or out of its bay may move across a little more briskly than its speed would normally allow)
    const maxLatV = stopped ? 0 : Math.max(pitting && r.v > 2 ? 2.2 : edging ? 1.3 : 0, Math.min(4.5, r.v * 0.09)), wantV = Math.max(-maxLatV, Math.min(maxLatV, (latTarget - r.lat) * 1.2));
    r.latV += Math.max(-5 * dt, Math.min(5 * dt, wantV - r.latV));
    r.lat += r.latV * dt;
    const here = pathAt(r.d, r.lat, 0), ahead = pathAt(r.d + 3, r.lat + r.latV * 3 / Math.max(4, r.v), 0);
    r.x = here.x; r.z = here.z;
    const want = Math.atan2(-(ahead.z - here.z), ahead.x - here.x);
    const dh = wrapAngle(want - r.heading);
    r.heading += dh * Math.min(1, dt * 12);
    r.steer += (Math.max(-0.4, Math.min(0.4, dh * 6 + wrapAngle(pathAt(r.d + 10, r.lat, 0).heading - want) * 2)) - r.steer) * Math.min(1, dt * 6);
    const prevIdx = r.idx; r.idx = ((Math.floor(r.d / trackLen * N) % N) + N) % N;
    if (go) lapCrossing(r, prevIdx);
}
// Crash damage, which only changes how the cars look (see damage.js). (nx, nz) points from this car towards what it hit.
// Bumps are spaced out, so two cars rubbing along each other pick up a scuff now and then, not one every moment.
function carHit(r, nx, nz, sev, colour, light) {
    if (joining()) return;   // (the host marks the cars and tells this device: see "mark" in netApi)
    if (!r.damage || race.ff || race.raceTime - r.hitAt < (sev < 0.35 ? 2.5 : 0.45)) return;
    r.hitAt = race.raceTime;
    const c = Math.cos(r.heading), s = Math.sin(r.heading);
    const ev = dmg.hit(r, nx * c - nz * s, nx * s + nz * c, sev, colour, light);
    if (ev) { ev.t = race.raceTime; ev.k = field.indexOf(r); race.hits.push(ev); if (net) net.hit(ev); }   // (kept for the replay)
}
function crash(a, b, nx, nz, dv) {
    const sev = Math.max(0.2, Math.min(1, dv / 12));
    carHit(a, nx, nz, sev, b.design.paint, false); carHit(b, -nx, -nz, sev, a.design.paint, false);
}
// =====================================================================
//  BUMPS BETWEEN CARS. There are two ways, chosen in Settings ("Bumps", kept as ffv_bumps):
//
//  SHUNT (the usual): cars push each other about, like real ones. Each car is a box the size of the car. When two
//  touch, the speed they are closing at is shared out between them along the line of the bump (equal weights, with a
//  little bounce). So: hit from behind, you lurch forward and the car that hit you is slowed; run into the back of a
//  car and you are slowed while it is shoved on; a car coming across into your side pushes you across the road, with
//  a small twitch of the nose that straightens itself (hardly any on Easy, a mild wobble on Hard). Any overlap is
//  taken out at once (the car that drove into the other is the one put back), so no car can drive through another or
//  get stuck inside it. How much speed a bump can GIVE a car is capped (SHUNT.lurch forwards, SHUNT.shove sideways),
//  and the allowance takes a second or two to come back: so it is a shove and never a launch, and leaning on a car
//  does not bulldoze it along. Cars stay on the ground and inside the walls. The rivals look where they are going (see driveRival): they go round a
//  slower car instead of ramming it, leave a car alongside its room, and drift back to their line after a push.
//  Only the cars' speed and place change, and only at the moment of a bump: grip, steering and braking are never touched.
//
//  CLASSIC: exactly as the game was before (classicBumps below, not a line of it changed): cars are round, you are
//  pushed out of a rival's way and lose a little speed, and the rivals pass through each other.
//
//  SHUNT_BUILT is the one switch in the code (set as FFV.SHUNT_BUILT in app.js, so Settings can hide the choice too):
//  false puts every race on Classic, whatever Settings says.
// =====================================================================
const SHUNT_BUILT = !(window.FFV && window.FFV.SHUNT_BUILT === false);
// len, wid: how close two cars' middles can come, nose to tail and side by side (metres: a touch under the car's own
// 5.5 by 2.0, so wheels can just overlap). bounce: how springy a bump is. lurch, shove: the most speed (m/s) a car can be
// given, forwards and sideways; again: seconds for that allowance to come back (so leaning on a car does not keep
// shoving it). scrub: how much of the sideways speed you drive into a car with comes off your own speed. slide: seconds for a sideways push to die away. stuck: seconds a rival
// can be held still against other cars before it passes through the other rivals (see shuntBumps). spring, damp,
// kick: the twitch of the nose after a side bump, by level of rivals (damp: higher settles at once; kick: how big).
const SHUNT = { len: 4.7, wid: 1.95, bounce: 0.3, lurch: 9, shove: 3.4, again: 1.5, scrub: 0.5, slide: 0.3, spring: 60, stuck: 2.5, damp: { easy: 16, medium: 11, hard: 6.5 }, kick: { easy: 0.3, medium: 0.55, hard: 0.95 } };
let bumps = 'shunt';
const shunting = () => SHUNT_BUILT && (net ? 'shunt' : window.__bumps || bumps) === 'shunt';   // (__bumps: testing only. A Wi-Fi race is always on Shunt: Classic was written round one device's own driver)
// keep cars from driving through each other (h: the length of this step of the driving, in seconds)
function collisions(h = 0.01) { if (shunting()) shuntBumps(h); else classicBumps(); }
// what a car carries for the bumps: which way it points, a sideways push that is dying away (yours only: a rival's
// goes into its own sideways speed), the twitch of the nose, how much speed it has just been given, and when it last
// made a noise
const shuntOf = c => c.sh || (c.sh = { fx: 1, fz: 0, pvx: 0, pvz: 0, wob: 0, wobV: 0, got: 0, gotSide: 0, fxAt: -9, rubAt: -9, still: false, hit: false, touch: 0 });
// A bump changes car c's speed by j metres a second in the direction (ux, uz). vu is how fast the car was already going
// that way (negative: it was driving INTO the bump). Stopping a car driving into a bump is never capped: that is what
// keeps cars out of each other. What is left over is speed the car is GIVEN, and that is capped (SHUNT.lurch nose to
// tail, SHUNT.shove side to side). Along the car the change goes into its speed; across the car it is a sideways push.
// (way: two rivals bumping each other. Then "along the car" is along the road the pair is following, [its way x, its way
// z, which side this rival's "across the road" is on]: see the rivals' own bumps in shuntBumps.)
function shuntPush(c, ux, uz, j, nose, vu, way) {
    const S = c.sh; if (S.still || !(j > 0)) return;
    const own = Math.min(j, Math.max(0, -vu)), key = nose ? 'got' : 'gotSide', given = Math.min(j - own, Math.max(0, (nose ? SHUNT.lurch : SHUNT.shove) - S[key]));
    S[key] += given; j = own + given;
    const wx = way ? way[0] : S.fx, wz = way ? way[1] : S.fz;
    const jl = j * (ux * wx + uz * wz), jx = j * ux - jl * wx, jz = j * uz - jl * wz;
    c.v = Math.max(c.isPlayer ? -6 : 0, c.v + jl - (nose ? 0 : Math.min(1.5, own * SHUNT.scrub) * Math.sign(c.v)));   // (driving into the side of a car scrubs off some of your own speed)
    if (c.isPlayer) { S.pvx += jx; S.pvz += jz; }
    else if (way) c.latV = Math.max(-6, Math.min(6, c.latV + (jz * wx - jx * wz) * way[2]));
    else { const n = samples[c.idx].n; c.latV = Math.max(-6, Math.min(6, c.latV + jx * n.x + jz * n.z)); }
}
// move car c by (mx, mz) metres (a rival runs on its line round the lap, so its place along and across the road moves too)
function shuntMove(c, mx, mz) {
    c.x += mx; c.z += mz;
    if (!c.isPlayer) { const S = c.sh, n = samples[c.idx].n; c.d += mx * S.fx + mz * S.fz; c.lat += mx * n.x + mz * n.z; S.hit = true; }
}
const pitBusy = c => !!(c.ps && (c.ps.state || race.raceTime < c.ps.out));   // (a rival slowing for its bay, in it, or pulling out)
function shuntBumps(h) {
    const all = race.ff ? rivals : field, go = race.phase === 'go' || race.phase === 'done', ease = Math.max(0, 1 - h / SHUNT.again), st = race.shunt || (race.shunt = { n: 0, deep: 0, hold: 0, hardest: 0 }), jam = jamNow();
    for (const c of all) {
        const S = shuntOf(c); S.fx = Math.cos(c.heading); S.fz = -Math.sin(c.heading); S.hit = false; S.touching = false;
        S.still = !go || (c.isPlayer ? !!c.pit : !!(c.ps && c.ps.state === 'stop'));   // (a car standing at its pit stop is not to be moved)
        S.got *= ease; S.gotSide *= ease;
        // (a rival held nearly still against other cars for SHUNT.stuck seconds stops being bumped by the other rivals,
        // and passes through them until it is going again: at a street circuit's square corners a knot of rivals could
        // otherwise hold each other still for good. A car parked on the road must not hold the whole field up.)
        // (since v58, in the crowd round a driver's parked car (jam: see PARKED), "held nearly still" also means getting
        // nowhere: two rivals pushed to the inside wall of a hairpin could hold each other there for a lap, both at
        // speed on the clock and neither moving a metre. touchD: where on the lap it was when the touching began. And
        // there a rival goes on passing through the others until it is clear of them all (inside: it overlaps one
        // now), so it is never thrown out of a car it is half-way through.)
        if (!c.isPlayer) { if (!S.touch) S.touchD = c.d; if ((S.touch > SHUNT.stuck && (c.v < 4 || (jam && c.d - S.touchD < S.touch * 2))) || c.free) S.ghost = true; else if (S.ghost && c.v > 9 && !(jam && S.inside)) S.ghost = false; S.inside = false; }
        // (parked: seconds your car has been standing nearly still on the road. pinned: seconds a rival has been nearly
        // still while touching your car now and then (youT: seconds since it last did; jammed cars touch and part many
        // times a second). See below, and r.thru: your car, which a rival is passing through until it is well past.)
        if (c.isPlayer) S.parked = go && !c.pit && Math.abs(c.v) < 1.5 ? (S.parked || 0) + h : 0;
        else {
            S.youT = (S.youT ?? 9) + h; S.pinned = go && c.v < 2.5 && S.youT < 0.5 ? (S.pinned || 0) + h : 0;
        }
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) {
        const a = all[i], b = all[k], dx = b.x - a.x, dz = b.z - a.z;
        if (dx * dx + dz * dz > 30 || Math.abs(a.y - b.y) >= 2) continue;   // (far apart, or one on a bridge above the other)
        const A = a.sh, B = b.sh;
        if (!a.isPlayer && !b.isPlayer && joining()) continue;   // (joining a Wi-Fi race: only your own car's bumps are worked out on this device)
        // (between a street circuit's walls the rivals do not steer round a rival at its pit stop in time, and one would hit
        // it flat out and stop dead on the straight. So there, as with the Classic bumps, a rival passes through a rival
        // slowing for its bay, standing in it or pulling out. Your own car never does.)
        if (TRACK.tightWalls && !a.isPlayer && !b.isPlayer && (pitBusy(a) || pitBusy(b))) continue;
        // the way the pair is going (if they point opposite ways, the first car's way), and the way across it
        let fx = A.fx + B.fx, fz = A.fz + B.fz; const fl = Math.hypot(fx, fz); if (fl < 0.5) { fx = A.fx; fz = A.fz; } else { fx /= fl; fz /= fl; }
        const along = dx * fx + dz * fz, across = dz * fx - dx * fz, pl = SHUNT.len - Math.abs(along), pw = SHUNT.wid - Math.abs(across);
        if (pl <= 0 || pw <= 0) continue;
        if (!a.isPlayer && !b.isPlayer && (A.ghost || B.ghost)) { A.inside = B.inside = true; continue; }   // (and a rival that has been stuck passes through: see above)
        // (your car stopped across the road at a hairpin, for a long while, can pin a rival against the wall: it cannot edge
        // away (see "held" in driveRival) because the wall is there, and it never passes through your car. So a rival held
        // still against your car for 2.5 seconds, while your car has stood still for 3, passes through it, as through a
        // stuck rival, until it is well past. Never in a Wi-Fi race, where the host decides every bump. See PARKED.)
        if (a.isPlayer !== b.isPlayer && !net) {
            const rv = a.isPlayer ? b : a, you = a.isPlayer ? a : b, R = rv.sh; R.youT = 0;
            if (rv.thru !== you && R.pinned >= 2.5 && you.sh.parked > 3) rv.thru = you;
            if (rv.thru === you) continue;
        }
        // nose to tail, or side to side? Whichever overlap is the smaller is the way out. (nx, nz): from a towards b.
        const nose = pl < pw, sg = (nose ? along : across) >= 0 ? 1 : -1, nx = (nose ? fx : -fz) * sg, nz = (nose ? fz : fx) * sg, pen = nose ? pl : pw;
        const wa = A.still ? 0 : 1, wb = B.still ? 0 : 1, w = wa + wb; if (!w) continue;
        A.touching = B.touching = true;
        // (for a rival: which way across the road leads away from the car it is touching: the side of that car its own
        // middle is on; nose to tail in line, towards the middle of the road. See "held" in driveRival.)
        if (!a.isPlayer) { const n = samples[a.idx].n, k = -(dx * n.x + dz * n.z); A.away = Math.abs(k) > 0.3 ? k : -a.lat || 1; }
        if (!b.isPlayer) { const n = samples[b.idx].n, k = dx * n.x + dz * n.z; B.away = Math.abs(k) > 0.3 ? k : -b.lat || 1; }
        // how fast each is going along that line (its speed along itself, plus its sideways speed), and so how fast they are closing
        const an = a.isPlayer ? null : samples[a.idx].n, bn = b.isPlayer ? null : samples[b.idx].n;
        let avx = A.fx * a.v + (an ? an.x * a.latV : A.pvx), avz = A.fz * a.v + (an ? an.z * a.latV : A.pvz), bvx = B.fx * b.v + (bn ? bn.x * b.latV : B.pvx), bvz = B.fz * b.v + (bn ? bn.z * b.latV : B.pvz);
        // TWO RIVALS: each runs on its own line round the lap (so far along the road, so far across it), and where its
        // nose points is only how it is drawn. So how fast two rivals are closing is worked out along and across the
        // road they are both following (the pair's way, above), from each one's speed along the lap and its sideways
        // speed, and a bump changes those two speeds and nothing else. Going by their noses went wrong round a very
        // tight hairpin: two rivals nose to tail there point very different ways (more still if one is being eased
        // across the road), so a light touch counted as one driving into the side of the other at full speed. Both
        // stopped dead and were thrown across the road to the inside wall, where they sat wedged against each other
        // for about four seconds. (Your own car's bumps, with rivals or the other driver, are exactly as they were.)
        let wayA, wayB;
        if (an && bn) {
            wayA = [fx, fz, fx * an.z - fz * an.x >= 0 ? 1 : -1]; wayB = [fx, fz, fx * bn.z - fz * bn.x >= 0 ? 1 : -1];
            avx = fx * a.v - fz * wayA[2] * a.latV; avz = fz * a.v + fx * wayA[2] * a.latV; bvx = fx * b.v - fz * wayB[2] * b.latV; bvz = fz * b.v + fx * wayB[2] * b.latV;
        }
        const aIn = avx * nx + avz * nz, bIn = -(bvx * nx + bvz * nz), closing = aIn + bIn, dv = Math.abs(a.v - b.v);
        // Taking the overlap out: the car that drove into the other is the one put back (both, in the share they drove
        // in; half each if neither did). So you cannot bulldoze a car along or aside just by leaning on it: it has to
        // be given speed by a bump, and that is capped.
        const ia = Math.max(0, aIn) * wa, ib = Math.max(0, bIn) * wb, sa = ia + ib > 0.05 ? ia / (ia + ib) : wa / w;
        shuntMove(a, -nx * pen * sa, -nz * pen * sa); shuntMove(b, nx * pen * (1 - sa), nz * pen * (1 - sa));
        if (pass) continue;   // (the second look only takes out any overlap the first one made with a third car)
        if (!race.ff) st.deep = Math.max(st.deep, pen);
        if (closing > 0) {
            const j = (1 + (closing > 1.5 ? SHUNT.bounce : 0)) * closing / w;   // (equal weights: half each. A car that can't be moved gives it all back)
            shuntPush(a, -nx, -nz, j * wa, nose, -aIn, wayA); shuntPush(b, nx, nz, j * wb, nose, -bIn, wayB);
            // a side bump twitches the nose away from where it was hit (it straightens by itself: see below)
            if (!nose && closing > 0.8) {
                const size = Math.min(1, closing / 3) * Math.min(1, Math.abs(along) / 1.5) * SHUNT.kick[difficulty], turn = (along >= 0 ? 1 : -1) * sg;
                if (a.isPlayer) A.wobV += turn * size; else if (wa) a.heading += turn * size * 0.03;
                if (b.isPlayer) B.wobV += turn * size; else if (wb) b.heading += turn * size * 0.03;
            }
        }
        if (race.ff) continue;   // (the rivals being hurried to the finish out of sight: nothing to see or hear)
        const human = a.isPlayer || b.isPlayer, now = race.raceTime, cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
        if (closing > 1.2 && now - Math.max(A.fxAt, B.fxAt) > 0.22) {
            A.fxAt = B.fxAt = now; st.n++; st.hardest = Math.max(st.hardest, closing);
            shuntNoise(a, b, cx, cz, closing, nose);
            for (const c of [a, b]) if (c.isPlayer) { jolt(c, Math.min(0.5, 0.1 + closing / 30)); if (remote(c.seat)) { net.bump(closing, nose, c, c === a ? b : a); continue; } shake(c.seat, 0.25 + Math.min(0.45, closing / 20), 0.25, Math.min(260, 90 + closing * 9)); efx.bump(Math.min(0.55, 0.12 + closing / 28)); }
            if (human && closing > 4) { efx.sparksAt(cx, a.y + 0.5, cz, -nx, -nz, 14); if (race.phase === 'go') for (const c of [a, b]) if (c.isPlayer && !c.pit) c.crashed = true; }   // (crashed: no "clean race" trophy, as with the Classic bumps)
        } else if (!nose && human && dv > 1.5 && now - Math.max(A.rubAt, B.rubAt) > 0.45) { A.rubAt = B.rubAt = now; shuntNoise(a, b, cx, cz, 0, false); for (const c of [a, b]) if (c.isPlayer && remote(c.seat)) net.bump(0, false, c, c === a ? b : a); }   // (rubbing along each other)
        // marks on the cars (looks only: see damage.js), as with the Classic bumps
        if (human) crash(a, b, nx, nz, Math.max(closing, nose ? dv : 0)); else if (closing > 1.5) crash(a, b, nx, nz, Math.min(5, closing * 0.5));
    }
    for (const c of all) {
        const S = c.sh;
        S.touch = S.touching ? S.touch + h : 0; if (S.touch > st.hold && !race.ff) st.hold = S.touch;   // (for testing: the longest any car has been held against another)
        // (held: seconds a rival has been nearly still while touching a car, yours or a rival's. It runs down again, more
        // slowly, when the two come apart for a moment, as they do many times a second while they are jammed.)
        if (!c.isPlayer) { S.held = S.touching && c.v < 2.5 && go && !S.still ? Math.min(3, (S.held || 0) + h) : Math.max(0, (S.held || 0) - h * 0.5); if (!S.touching && c.v > 6) S.away = 0; }
        if (c.isPlayer) {
            if (c.pit || !go) { S.pvx = S.pvz = S.wob = S.wobV = 0; continue; }
            // the sideways push carries the car across the road and dies away; the twitch of the nose swings back and settles
            if (S.pvx || S.pvz) { c.x += S.pvx * h; c.z += S.pvz * h; const k = Math.max(0, 1 - h / SHUNT.slide); S.pvx *= k; S.pvz *= k; if (Math.abs(S.pvx) + Math.abs(S.pvz) < 0.01) S.pvx = S.pvz = 0; }
            if (S.wob || S.wobV) {
                S.wobV += (-SHUNT.spring * S.wob - SHUNT.damp[difficulty] * S.wobV) * h; const turn = S.wobV * h; S.wob += turn; c.heading += turn;
                if (Math.abs(S.wob) < 1e-4 && Math.abs(S.wobV) < 1e-3) { c.heading -= S.wob; S.wob = S.wobV = 0; }
            }
        } else if (S.hit) {   // a rival that was pushed: never through a wall
            const s = samples[c.idx], hi = s.wl - 1.15, lo = -(s.wr - 1.15);
            if (c.lat > hi) { c.lat = hi; if (c.latV > 0) c.latV = 0; } else if (c.lat < lo) { c.lat = lo; if (c.latV < 0) c.latV = 0; }
        }
    }
}
// the noise of a bump, for whichever driver is nearest: louder the harder it was, quieter from further off, and from its side
function shuntNoise(a, b, cx, cz, closing, nose) {
    let who = null, best = 1e9, other = null;
    for (const hm of humans) { if (remote(hm.seat)) continue; const mine = hm === a || hm === b, d = mine ? 0 : Math.hypot(cx - hm.x, cz - hm.z); if (d < best) { best = d; who = hm; other = mine ? (hm === a ? b : a) : null; } }
    if (!who || best > 60) return;
    const S = shuntOf(who), tx = (other ? other.x : cx) - who.x, tz = (other ? other.z : cz) - who.z, pan = Math.max(-0.8, Math.min(0.8, (tz * S.fx - tx * S.fz) / Math.max(1.5, Math.hypot(tx, tz)))) + (split && !splitStack ? (who.seat.i ? 0.45 : -0.45) : 0);
    const vol = Math.max(0.15, Math.min(1, closing / 13)) / (1 + best / 12);
    if (!soundOn || !window.playSound) return;
    if (closing > 0) window.playSound('thud', { vol: nose ? vol : vol * 0.7, pan });
    if (!nose) window.playSound('scrape', { vol: Math.max(0.3, vol), pan });
}
// The Classic bumps: the game as it was before the shunts. Kept whole, so "Classic" in Settings is exactly the old game.
function classicBumps() {
    const all = race.ff ? rivals : field;   // (ff: the rivals finishing their race quickly, see ffRun. The drivers come first in the list)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz), min = 2.6;
        if (dist < min && dist > 0.01 && Math.abs(a.y - b.y) < 2) {   // (not a car on a bridge above another)
            const push = (min - dist) / 2, nx = dx / dist, nz = dz / dist;
            if (a.isPlayer && b.isPlayer) {   // (two players touching: each gives way by half, and each feels the bump)
                a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
                // (Only as much as they are nose to tail: k is 1 straight behind and 0 side by side. Straight behind, the one
                // behind is slowed to the speed of the one in front, who gets a small shove, so it has to steer round, as
                // behind a rival. Alongside, neither holds the other: they rub (each pushed half the overlap apart) and the
                // quicker car goes by. Before, two cars side by side were held at one speed and neither could ever pass.)
                const fx = Math.cos(a.heading), fz = -Math.sin(a.heading), along = nx * fx + nz * fz, k = along * along;
                const back = along > 0 ? a : b, front = along > 0 ? b : a, over = back.v - front.v, was = Math.abs(a.v - b.v);
                if (over > 0) { back.v -= over * 0.5 * k; front.v += over * 0.12 * k; }
                if (was > 4) { bump(0.2); jolt(a, 0.25); jolt(b, 0.25); shake(a.seat, 0.3, 0.25, 110); shake(b.seat, 0.3, 0.25, 110); efx.sparksAt((a.x + b.x) / 2, a.y + 0.5, (a.z + b.z) / 2, -nx, -nz, 14); if (race.phase === 'go') { if (!a.pit) a.crashed = true; if (!b.pit) b.crashed = true; } }
                crash(a, b, nx, nz, was);
            }
            else if (a.isPlayer) { a.x -= nx * push * 2; a.z -= nz * push * 2; a.v *= 0.97; if (Math.abs(a.v - b.v) > 4) { bump(0.2); jolt(a, 0.25); shake(a.seat, 0.3, 0.25, 110); efx.sparksAt((a.x + b.x) / 2, a.y + 0.5, (a.z + b.z) / 2, -nx, -nz, 14); if (race.phase === 'go' && !a.pit) a.crashed = true; } crash(a, b, nx, nz, Math.abs(a.v - b.v)); }   // (crashed: no "clean race" trophy; a rival nudging you while you stand in the pit box is not your crash)
            else if (b.isPlayer) { b.x += nx * push * 2; b.z += nz * push * 2; b.v *= 0.97; crash(a, b, nx, nz, Math.abs(a.v - b.v)); }
            else { a.v *= 0.995; if (dist < 2.1) crash(a, b, nx, nz, Math.min(5, Math.abs(a.v - b.v) * 0.5)); }   // (rivals only mark each other when really close, and never hard enough to lose a part)
        }
    }
}
function progressOf(r) { return r.lap * trackLen + samples[r.idx].d; }
const raceOrder = () => field.slice().sort((a, b) => (a.finished ?? Infinity) - (b.finished ?? Infinity) || progressOf(b) - progressOf(a));
function positionOf(r) {
    if (mode !== 'race') return 1;
    return raceOrder().indexOf(r) + 1;
}
// Which rivals are drawn in full: only the few nearest the camera, and only within fullDetailAt() metres (a car already
// drawn in full gets a few metres' head start, so two cars side by side don't keep swapping). In a bunched-up pack at
// the first chicane this keeps a tablet from having to draw eleven full cars at once.
const MAX_FULL = { low: 2, medium: 3, high: 10 };
let detailOrder = [];
// how far a place is from the camera (squared): with two players, from whichever driver's camera is nearer
function camDist2(x, z) {
    if (!splitNow()) { const dx = x - camera.position.x, dz = z - camera.position.z; return dx * dx + dz * dz; }
    let best = Infinity; for (const s of seats) { const c = s.camera.position, dx = x - c.x, dz = z - c.z; best = Math.min(best, dx * dx + dz * dz); } return best;
}
function chooseDetail() {
    if (!camera) return;
    const lim = fullDetailAt();
    detailOrder = rivals.map(r => ({ r, d: Math.sqrt(camDist2(r.x, r.z)) - (r.fullOn ? 4 : 0) })).sort((a, b) => a.d - b.d);
    detailOrder.forEach((e, k) => { e.full = k < MAX_FULL[quality] && e.d < lim; });
}
// Brake lights: dim red as normal, bright red while braking, and amber on your car while the driving help brakes for you
const LAMP = [[0xff1a10, 1.4, 0], [0xff1a10, 7, 0.95], [0xffa020, 6, 0.95]];   // (colour, lamp brightness, glow size in metres)
let glowTex = null;
function glowTexture() {
    if (glowTex) return glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,0.85)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace; return glowTex;
}
// (the replay films ten times a second, so a quick dab of the brake between two samples is kept until the next one:
// your own braking beats the help's)
function holdLamp(r) { const h = r.lampHeld || 0, s = r.brakeLamp || 0; r.lampHeld = h === 1 || s === 1 ? 1 : Math.max(h, s); }
function takeLamp(c) { const h = c.lampHeld || 0; c.lampHeld = c.brakeLamp || 0; return h; }
function brakeLights(r) {
    const s = r.brakeLamp || 0; if (s === r.lampShown || !r.tails) return; r.lampShown = s;
    for (const m of r.tails) { m.emissive.setHex(LAMP[s][0]); m.emissiveIntensity = LAMP[s][1]; }
    if (r.glow) { r.glow.visible = s > 0; r.glow.material.color.setHex(LAMP[s][0]); r.glow.scale.setScalar(LAMP[s][2] || 1); }
}
function updateCars(dt) {
    if (!(race && race.podium)) chooseDetail();
    for (const r of field) {
        const sy = samples[r.idx]; r.y = sy.p.y + sy.slope * ((r.x - sy.p.x) * sy.t.x + (r.z - sy.p.z) * sy.t.z);   // the road's height here
        // (a Wi-Fi friend's car on the host's device is drawn a touch along its heading, to the host's own moment: see driveFriend in netrace.js)
        const on = r.netDraw && !(race && race.replay) ? r.netDraw : 0;
        r.holder.position.set(r.x + Math.cos(r.heading) * on, r.y + (r.pit ? 0.09 : 0), r.z - Math.sin(r.heading) * on);   // (up on its jacks in the pit box)
        r.holder.rotation.y = r.heading;
        brakeLights(r); showTrail(r, dt);
        r.holder.rotation.z = sy.slope ? Math.atan(sy.slope * Math.cos(r.heading - sy.heading)) : 0;   // nose up on a climb, down on a descent
        if (!r.isPlayer && camera) {
            // rivals far up the road aren't drawn, and only those close by are drawn in full detail (with a margin, so a
            // car just at the edge doesn't keep swapping)
            const d2 = camDist2(r.x, r.z), e = detailOrder.find(o => o.r === r);
            if (!(race && race.podium)) r.holder.visible = d2 < 420 * 420;
            showDetail(r, !!(e && e.full) || !!(race && (race.podium && !race.replay || race.grid && race.grid.warm > 0)));   // (and all of them for the flyover's very first frames: see startGridCam)
        }
        r.wheelSpin += r.v * dt / (r.model.wheelR || r.design.wheel);
        for (const w of r.model.wheels) {
            const { front, side } = w.userData;
            w.userData.spin.rotation.z = side > 0 ? -r.wheelSpin : r.wheelSpin;
            w.rotation.y = (side < 0 ? Math.PI : 0) + (front ? r.steer : 0);
        }
        updateSuspension(r, dt, race && race.replay ? null : roadHeight);   // (replays: the body still leans and dips, without road bumps)
        lockSmoke(r, dt);
    }
}
// TYRE SMOKE FROM A LOCKED WHEEL (looks only: the brakes and the grip are never touched). Now and then, when a car brakes
// very hard from speed, one front tyre (the inside one, if it is turning) smokes for a moment. Worked out from how the car
// is seen to slow, so it is the same for you, the rivals, a friend's car over Wi-Fi and a replay. Not in the wet, not
// on the grass, not on Low graphics, and only for cars near a camera. Its dice are its own (see physfx.js).
const LOCK = { from: -14, speed: 26, rest: 2.5, every: 0.04, near: 85 * 85 };
function lockSmoke(r, dt) {
    const s = r.susp; if (!s || !pfx.level) return;
    const hard = s.accel < LOCK.from && r.v > LOCK.speed && !r.onGrass && !r.pit && weatherKind !== 'rain' && weatherKind !== 'snow';
    s.lockRest = Math.max(0, (s.lockRest || 0) - dt);
    if (hard && !s.lockWas && !s.lockRest) {
        s.lockRest = LOCK.rest;
        if (fxRandom() < (r.isPlayer ? Math.max(0.3, Math.min(0.85, (r.v - 20) / 50)) : 0.3) && (r.isPlayer || r.holder.visible && camDist2(r.x, r.z) < LOCK.near)) {
            s.lockT = 0.26 + fxRandom() * 0.2; s.lockE = 0;
            s.lockSide = Math.abs(r.steer) > 0.02 ? Math.sign(r.steer) : fxRandom() < 0.5 ? 1 : -1;   // (r.steer: positive is left; the wheel on the inside of the turn carries least weight)
        }
    }
    s.lockWas = hard;
    if (!(s.lockT > 0)) return;
    if (s.accel > -7 || r.v < 10) { s.lockT = 0; return; }
    s.lockT -= dt; s.lockE += dt;
    if (s.lockE < LOCK.every) return;
    s.lockE = 0;
    const c = Math.cos(r.heading), sn = Math.sin(r.heading);
    for (const w of r.model.wheels) {
        if (!w.userData.front || w.userData.side * s.lockSide > 0) continue;   // (side: +1 is the car's right)
        const lx = w.position.x - 0.25, lz = w.position.z;
        pfx.puff(r.x + lx * c + lz * sn, r.y + 0.22, r.z - lx * sn + lz * c, c * r.v * 0.45, -sn * r.v * 0.45, 0.5, 0.4, 0.7);
    }
}
// How high the ground is under a wheel: flat road with the faintest ripple, ridged kerbs on the corners, bumpy grass
function roadHeight(wx, wz, r) {
    const s = samples[r.idx], dx = wx - s.p.x, dz = wz - s.p.z, lat = Math.abs(dx * s.n.x + dz * s.n.z), d = s.d + dx * s.t.x + dz * s.t.z, HW = s.hw;
    if (lat < HW) return 0.003 + 0.003 * Math.sin(d * 0.9) * Math.sin(lat * 0.7 + d * 0.37);
    if (lat < HW + KERB_W) {
        if (Math.abs(s.ks) < KERB_KS || !(dx * s.n.x + dz * s.n.z > 0 ? s.kerbL : s.kerbR)) return 0;
        return kerbHeight(lat - HW, d);   // the kerb's sloped edge and ridged top: a quick rumble
    }
    return 0.008 + 0.008 * (Math.sin(d * 1.7 + lat * 2.3) * 0.6 + Math.sin(d * 4.1 - lat * 1.1) * 0.4);   // grass: a gentle jiggle
}

// =====================================================================
//  LAPS, GHOST AND RESULTS
// =====================================================================
function onPlayerLap(lapTime) {
    const r = player, REC = window.FFV.records;
    // Does this lap count for the lap record (and so for the ghost)? Only a proper flying lap: from the line to the line
    // (a race's first lap starts from the grid), with no boost and no pit stop in it. See records.js.
    // (two players: nothing is kept at all. No records, no ghost: see finishRace)
    const counts = !multi() && !r.lapBoosted && !r.lapPitted && (mode !== 'race' || r.lap >= 2), tape = player.recording;
    player.recording = []; r.lapBoosted = r.boostT > 0; r.lapPitted = false;
    // lapTime is null when crossing the line for the first time, which starts lap 1
    if (lapTime == null) { if (mode !== 'race' && !split) setupGhostFromStore(); if (mode === 'quali') flash('Flying lap: go, go, go!', 1500); return; }
    player.lapTimes.push(lapTime);
    const before = REC.get(TRACK.id).lap, record = counts && REC.set(TRACK.id, 'lap', lapTime);
    if (record) player.newLap = lapTime;
    // The ghost is your best lap: this lap's own recording is kept whenever it is a new record (or quicker than the
    // ghost there is), whether it was driven in a time trial, in qualifying or in a race.
    if (counts && tape.length > 40) {
        const g = store('ghost_' + TRACK.id, null);
        if (record || !g || !(g.time <= lapTime)) storeSet('ghost_' + TRACK.id, { time: lapTime, frames: tape, design: { ...r.design, logo: null } });
    }
    if (mode === 'quali') { if (REC.set(TRACK.id, 'quali', lapTime)) quali.record = true; qualiDone(lapTime); return; }
    let msg = `Lap ${fmtTime(lapTime)}`;
    if (record) { msg += ' · New best lap!'; window.playSound && window.playSound('win'); if (mode === 'trial' && before) window.FFV.trophies.award('trial_record'); }
    if (multi() && r.lapTimes.length > 1 && lapTime <= Math.min(...r.lapTimes)) msg += ' · Your best!';
    if (mode === 'trial' && !split) setupGhostFromStore();   // (the best lap's ghost sets off again with you)
    if (mode === 'race' && r.lap === raceLaps() - 1) msg += ' · Final lap!';
    if (!(mode === 'race' && r.lap >= raceLaps())) radio();   // (not at the flag: the crowd has that moment)
    flash(msg, mode === 'race' && r.lap === raceLaps() - 1 ? 2400 : 1800);
}
function setupGhostFromStore() {
    const g = store('ghost_' + TRACK.id, null); if (!g) return;
    if (!ghost) {
        ghost = makeRacer(teamDesign(playerTeam), 1, false);
        ghost.model.group.traverse(o => { if (o.material === ghost.model.mats.spinBlur) { o.visible = false; return; } if (o === ghost.glow) return; if (o.material) { o.material = o.material.clone(); o.material.userData.ghostCopy = true; o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; } });
        ghost.shadowCaster.visible = false; scene.add(ghost.holder);
    }
    ghost.frames = g.frames; ghost.time = g.time; ghost.lapT0 = race.raceTime;
}
function updateGhost() {
    if (!ghost || !ghost.frames) return;
    if (ghost.lapT0 == null) { ghost.holder.visible = false; return; }
    const t = race.raceTime - ghost.lapT0, i = Math.floor(t / 0.05);
    if (i >= ghost.frames.length) { ghost.holder.visible = false; return; }
    const [x, z, h, y = 0] = ghost.frames[i], nx = ghost.frames[i + 2];
    ghost.holder.visible = true; ghost.holder.position.set(x, y, z); ghost.holder.rotation.y = h;
    // nose up on a climb, down on a descent, worked out from where the ghost is a moment later
    if (nx) { const run = Math.hypot(nx[0] - x, nx[1] - z); if (run > 0.5) ghost.holder.rotation.z = Math.atan(((nx[3] || 0) - y) / run); }
}
// The finishing order of the whole field, worked out from the moment you cross the line. Rivals who are still racing are
// driven on to the finish straight away, at high speed and out of sight, by the very same driving code (in the same
// small time steps) that was racing them a moment ago. So every time on the podium is a real one, never a guess. The
// cars you can see are left exactly where they were, and carry on round the track as before.
//
// WITHOUT A FREEZE (v58). That hurried race is a lot of work: with the last car twenty seconds behind you it is two
// thousand steps of the driving for every rival, and it used to be done in one go, in the frame you took the flag
// (25 to 190 thousandths of a second on a laptop, and about four times that on a tablet: the picture stood still).
// Now it is shared out over the frames that follow, FF_BUDGET thousandths of a second in each (up to twice that
// where the frames are slow anyway, so a slow tablet is not kept waiting twice as long), and the results come
// up when it is done (see closeRace). The sums are exactly the same ones, in the same order: only when they are done
// has changed. To do that the hurried race has its own copy of every car's numbers (carState: where it is, its speed,
// laps, pit stops, bumps, everything that is not a part of the model), taken at the flag. For each slice of the work
// the copy is put into the cars (putState), the driving runs, the copy is taken out again and the cars you can see
// get their own numbers back, to the last one. Your own car's numbers at the flag are part of the copy, because the
// rivals' boosts and the chaser look at where you are.
const FF_BUDGET = 4, FF_REFS = { finished: 1, best: 1, thru: 1, pit: 1 }, FF_OWN = { ps: 1, sh: 1, laps: 1 };
let ffAtOnce = false, frameMs = 0;   // (ffAtOnce: testing, a race run without drawing has no frames to share the work over. frameMs: how long the last frame took)
const plainValue = v => v === null || (typeof v !== 'object' && typeof v !== 'function');
// every number a car carries (not its model, its parts or its sounds). copy: its pit stop, bumps and lap times are copied too
function carState(c, copy) {
    const st = {};
    for (const k in c) { const v = c[k]; if (FF_REFS[k] || plainValue(v)) st[k] = v; }
    st.ps = c.ps && copy ? { ...c.ps } : c.ps; st.sh = c.sh && copy ? { ...c.sh } : c.sh; st.laps = copy ? c.laps.slice() : c.laps;
    return st;
}
function putState(c, st) {
    for (const k in c) if (!(k in st) && c[k] != null && plainValue(c[k])) c[k] = undefined;   // (a number the other race gave it)
    for (const k in st) { const v = c[k]; if (v !== null && typeof v === 'object' && !FF_REFS[k] && !FF_OWN[k]) continue; c[k] = st[k]; }   // (never over a part of the model)
}
// (testing only: every car's numbers and the race's, as one line of text, to see that a slice has put them all back)
const ffKey = () => JSON.stringify([field.map(c => carState(c, true)), race.raceTime, race.bays, race.bayLast, race.chased, race.chaser], (k, v) => v && typeof v === 'object' && v.model ? 'car' + field.indexOf(v) : k === 'pit' ? !!v : v);
// the hurried race, as it stands at the flag
function ffStart() {
    return { before: field.map(progressOf), cars: field.map(c => carState(c, true)), t: race.raceTime, bays: race.bays.slice(), bayLast: race.bayLast.slice(), chased: race.chased, chaser: race.chaser, away: null, steps: 0, ms: 0, slices: 0, most: 0 };   // (away: nobody breaks away in the hurried race. See BREAKAWAY)
}
// ... and some more of it: for about "budget" thousandths of a second (null: all the rest of it at once, for a race run without drawing or one being left before the results are up). Returns the finishing
// order once every rival is home, and nothing before then.
function ffRun(F, budget) {
    const clock = performance.now(), mine = { cars: field.map(c => carState(c, false)), t: race.raceTime, bays: race.bays, bayLast: race.bayLast, chased: race.chased, chaser: race.chaser, away: race.away };
    const put = o => { field.forEach((c, k) => putState(c, o.cars[k])); race.raceTime = o.t; race.bays = o.bays; race.bayLast = o.bayLast; race.chased = o.chased; race.chaser = o.chaser; race.away = o.away; };
    const was = F.check && ffKey(), dice = F.check && Math.random;   // (testing only: see __ffCheck in closeRace)
    if (dice) Math.random = F.check === 'all' ? () => { const v = dice(); F.rnd.push(v); return v; } : () => F.rnd.shift();
    put(F); race.ff = true;
    let done = false;
    for (;;) {
        if (F.steps >= 40000) { done = true; break; }              // (at most 400 more seconds of racing)
        let racing = false; for (const r of rivals) if (r.finished == null) { racing = true; break; }
        if (!racing) { done = true; break; }
        for (const r of rivals) driveRival(r, 0.01);
        collisions(0.01); race.raceTime += 0.01; F.steps++;
        if (budget != null && F.steps % 4 === 0 && performance.now() - clock >= budget) break;
    }
    let rows = null;
    if (done) {
        rows = field.map((c, k) => ({ k, c, name: c.design.driver, team: c.design.name, teamIdx: c.design.teamIdx, colour: c.design.paint, total: c.finished,
            // lap 1 is timed from the green light (like a real race), so the laps add up to the race time
            laps: c.finished == null ? [] : c.laps.slice(0, raceLaps()).map((t, i) => i === 0 ? t + c.lineStart : t), best: c.best, far: progressOf(c),
            missed: c.pitDone < PITS.length }));   // (missed: the race ended with a pit stop this car never made. No other punishment: its worn tyres were that)
        rows.sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity) || F.before[b.k] - F.before[a.k] || b.far - a.far);
    } else { F.cars = field.map(c => carState(c, false)); F.t = race.raceTime; }
    put(mine); race.ff = false;
    if (dice) { Math.random = dice; if (ffKey() !== was) F.moved = (F.moved || 0) + 1; }
    const ms = performance.now() - clock; F.ms += ms; F.slices++; if (ms > F.most) F.most = ms;
    return rows;
}
// The race is over (you have taken the flag, or time has run out for the second driver): the finishing order is begun.
// Until it is ready the race simply carries on, as it does for someone in a Wi-Fi race waiting for the host's results:
// usually a few frames, a second or two with twenty-two cars on a slow tablet. Nobody can take the flag in that time.
function closeRace() {
    if (race.closing) return;
    race.closing = ffStart(); race.closing.at = race.t;
    // (__ffCheck: testing only. The whole of the hurried race is also done here and now, in one go, as it was before
    // v58, noting each throw of the dice; the shared-out one is then given the same throws, and its finishing order
    // must come out the same to the last decimal. And every slice must leave the cars you can see exactly as they were.)
    if (window.__ffCheck) { const G = ffStart(), F = race.closing; G.check = 'all'; G.rnd = []; F.ref = ffRun(G, null); F.rnd = G.rnd; F.check = 'part'; F.moved = G.moved || 0; F.refMs = G.ms; }
    if (!multi() && window.playSound) window.playSound('chequer');
    if (ffAtOnce || !raf) closeTick(null);
}
function closeTick(budget) {
    const F = race.closing, rows = ffRun(F, budget);
    // (on your own, and it is taking more than a moment: a word to say so. A winner is watching the trackside shot.)
    if (!rows) { if (!multi() && race.t - F.at > 0.6 && !player.cut) waitNote('<b>🏁 Finished!</b><span>Here come the results…</span>'); return; }
    if (F.ref) { const view = o => JSON.stringify(o.map(x => [x.k, x.total, x.laps, x.best, x.far, x.missed])); window.__ffCheck = { same: view(rows) === view(F.ref), moved: F.moved, left: F.rnd.length, atOnce: +F.refMs.toFixed(1), n: (window.__ffCheck.n || 0) + 1 }; }
    race.closing = null; race.ffMs = F.ms; race.ffStat = { ms: +F.ms.toFixed(1), slices: F.slices, most: +F.most.toFixed(1), steps: F.steps };   // (how long the working-out took: for testing)
    finishRace(null, rows);
}
// a team's mark beside its name: its colour dot, or a family's own logo for it (see myteams.js)
const badge = row => window.FFV.badge ? window.FFV.badge(TEAMS[row.teamIdx].id) : `<span class="champ-dot" style="background:${row.colour}"></span>`;
const mateOf = c => CARS > 11 && !multi() && !c.isPlayer && humans[0] && c.design.teamIdx === humans[0].design.teamIdx;   // (twenty-two cars: your team-mate's car)
const MISS_TAG = '<span class="miss-tag">Missed pit stop</span>';   // (in the results: a car that finished without making a pit stop it had to make)
const PODIUM_BTN = '<button class="act-btn ghost pod-only" data-race="podium">🏁 Podium</button>';
// a driver's small tag beside a name: YOU on your own; P1 and P2 with two players (k: the car's place in "field")
const FRIEND_TAG = '<span class="you-tag friend" aria-label="your friend">FRIEND</span>';   // (a Wi-Fi race: another person's car, on every device)
const netPeople = () => net ? net.players : 0;    // (a Wi-Fi race: how many people are in it. Their cars are the first so many in "field" on every device)
const tagOf = k => net ? (k === 0 ? YOU_TAG : k < net.players ? FRIEND_TAG : '') : !split ? (k === 0 ? YOU_TAG : '') : k < humans.length ? `<span class="you-tag p${k + 1}" aria-label="player ${k + 1}">P${k + 1}</span>` : '';
// A driver has taken the flag (called on that driver's seat). On your own that is the end of the race. With two
// players the first one home waits, the car driven gently on, while the other finishes: the race is over when both
// are home, or WAIT_FOR seconds after the first, whichever comes sooner.
function humanFinished() {
    const r = player, won = field.every(o => o === r || o.finished == null);
    r.boostT = 0; lastPitHint = null; ui.pitHint.hidden = true; ui.view.classList.remove('pit-hinting'); hideFlash();
    // a win: the trackside camera by the flag shows you crossing the line (it has usually begun a moment before the
    // line: see winCut). Any other place: no shot.
    if (won && !r.cut) startCut();
    if (r.cut) { if (won) r.cut.end = r.cut.t + CUT_AFTER; else endCut(); }
    // (a Wi-Fi race: the host's device ends the race and sends the results; a friend who has left is not waited for)
    if (!joining()) {
        if (humans.every(h => h.finished != null || h.seat.gone)) { finishRace(); return; }
        if (race.limit == null) race.limit = race.raceTime + WAIT_FOR;   // (counted from the FIRST driver home: with three or four in a Wi-Fi race the next one home does not start it again)
        if (quiet()) return;
    }
    waitNote(`<b>${won ? '🏁 You win!' : `🏁 You finished ${ordinal(field.filter(o => o.finished != null).length)}`}</b><span>${net ? (joining() && race.limit == null && field.slice(1, net.players).every(c => c.finished != null || c.netGone) ? 'Here come the results…' : net.players > 2 ? 'Waiting for your friends…' : 'Waiting for your friend…') : `Waiting for player ${2 - seat.i}…`}</span>`);
    if (window.playSound) { window.playSound('chequer'); window.playSound(won ? 'win' : 'go'); window.playSound('cheer'); }
}
// a small message in the middle of a driver's view while the two-player race waits ('' takes it away)
function waitNote(html) {
    if (!ui || (ui.waitHtml || '') === html) return; ui.waitHtml = html;
    if (!ui.wait) { ui.wait = document.createElement('div'); ui.wait.className = 'race-wait'; ui.flash.after(ui.wait); }
    ui.wait.innerHTML = html; ui.wait.hidden = !html;
}
function hideFlash() { clearTimeout(flashTimer); if (ui) ui.flash.classList.remove('show'); }
function finishRace(sent = null, order = null) {   // (sent: joining a Wi-Fi race, the results as the host worked them out. order: the finishing order, worked out here: see closeRace)
    if (race.phase === 'done') return;
    if (!sent && !order) { closeRace(); return; }
    race.phase = 'done'; race.tapeEnd = race.raceTime + 3; race.limit = null;     // keep filming for a few seconds after the line
    race.podiumAt = race.t + 3;                                // ... and then the top three go up on the podium
    each(() => {
        player.boostT = 0; lastPitHint = null; ui.pitHint.hidden = true; hideFlash(); waitNote('');
        // (two players, and time ran out for the second driver: whatever that driver was doing ends here)
        pitOver();
        if (player.cut && player.finished == null) endCut(false);
    });
    // (the host's times are the ones that stand: this device's own idea of when each car took the flag gives way to them)
    race.results = sent ? sent.map(g => { const c = field[g.k]; if (g.total != null) c.finished = g.total; if (g.best != null) c.best = g.best; return { k: g.k, c, name: c.design.driver, team: c.design.name, teamIdx: c.design.teamIdx, colour: c.design.paint, total: g.total, laps: g.laps, best: g.best, far: 0, missed: !!g.missed }; }) : order;
    if (net && !sent) net.results(race.results);
    // (a Wi-Fi race: each device tells the story of its own driver, and names all of you underneath)
    const pair = net ? field.slice(0, net.players) : humans;
    const placeOf = h => race.results.findIndex(row => row.c === h) + 1, places = pair.map(placeOf), pos = net ? places[0] : Math.min(...places), star = net ? humans[0] : humans[places.indexOf(pos)];
    race.star = star;                                          // (the replay follows the driver who did best)
    // a winner's results wait until the trackside shot of the finish is over
    const cutting = humans.some(h => h.cut); if (cutting) race.podiumAt += CUT_AFTER;
    const medal = ['🥇 Gold', '🥈 Silver', '🥉 Bronze'][pos - 1] || '';
    let records = [];
    // On your own: medals, your Driver Card's numbers, the records board and the trophies. In a two-player race NONE of
    // these are touched: the board, the ghost and the cabinet belong to one driver, and with two people on one tablet
    // or TV the game cannot tell whose lap it was. Two-player races are for fun.
    if (!multi()) {
        const medals = store('medals', {}), key = TRACK.id + '_' + difficulty, prev = medals[key];
        if (pos <= 3 && (!prev || pos < prev)) { medals[key] = pos; storeSet('medals', medals); }
        { const mine = window.FFV.myStats; mine.add('races'); if (pos === 1) mine.add('wins'); if (pos <= 3) mine.add('podiums'); }   // (what you have done in this game: shown on your Driver Card)
        // the records board: your race time over this many laps, and any lap record set on the way
        // (a 5- or 10-lap race with "Pit stops: Off" is not put on the board: with no stops to make it would always beat
        // a race that has them, and the board's 5- and 10-lap times are races with their pit stops)
        const REC = window.FFV.records, kind = PITS.length || !window.FFV.pitLaps(raceLaps()).length ? REC.raceKind(raceLaps()) : null, total = race.results[pos - 1].total;
        records = [kind && total != null && REC.set(TRACK.id, kind, total) ? `New record! Race time ${fmtTime(total)}` : '', player.newLap != null ? `New record! Best lap ${fmtTime(player.newLap)}` : ''].filter(Boolean);
        // trophies (each is only ever given once: see trophies.js)
        { const TR = window.FFV.trophies; TR.award('first_race');
          if (!player.crashed) TR.award('clean');
          if (timeOfDay === 'night') TR.award('night');
          if (weatherKind === 'rain') TR.award('rain');
          if (pos === 1) { TR.award('first_win'); TR.award('win_' + TRACK.id); if (player.startSlot === CARS - 1) TR.award('last_first'); if (player.boostsUsed >= BOOSTS) TR.award('boost_win'); if (difficulty === 'hard') TR.award('hard_win'); } }
    }
    if (window.playSound) { window.playSound(pos === 1 ? 'win' : pos > 3 ? 'lose' : 'go'); window.playSound(pos <= 3 ? 'bigcheer' : 'cheer'); }   // the crowd cheers every finisher, loudest for the top three
    // a championship race: the season is told the finishing order straight away, so nothing is lost if the app is closed now
    const C = champ;
    if (C && C.onFinish && !race.reported) { race.reported = true; try { C.onFinish(race.results.map(row => ({ team: row.c.design.entry, total: row.total, best: row.best }))); } catch (e) { console.error(e); } }
    const el = document.getElementById('race-result'); el.className = 'race-panel';
    const laps = `${raceLaps()} lap${raceLaps() === 1 ? "" : "s"}`, gained = C && C.points ? C.points[pos - 1] || 0 : 0;
    const kicker = C ? `${C.extreme ? '🔥 Extreme · ' : ''}Round&nbsp;${C.round}&nbsp;of&nbsp;${C.of} · ${TRACK.name} · ${laps}` : `${TRACK.name} · ${laps} · ${difficulty}${split ? ' · 2&nbsp;players' : ''}${net ? ' · Wi-Fi&nbsp;race' : ''}`;
    const win = text => `<span class="win-title">${winFlag()}<span>${text}</span>${winFlag(true)}</span>`;
    const title = split ? (pos === 1 ? win(`Player ${star.seat.i + 1} wins!`) : `Player ${star.seat.i + 1} finished ${ordinal(pos)}`) : pos === 1 ? win('You win!') : `You finished ${ordinal(pos)}`;
    const actions = C ? '<button class="big-btn" data-race="next">🏆 Standings</button><button class="act-btn" data-race="replay">🎬 Watch replay</button>'
        : net ? '<button class="big-btn" data-race="menu">Finish</button><button class="act-btn" data-race="replay">🎬 Watch replay</button>'
        : '<button class="big-btn" data-race="again">Race again</button><button class="act-btn" data-race="replay">🎬 Watch replay</button><button class="act-btn ghost" data-race="menu">Menu</button>';
    const extra = multi() ? `<p class="rr-two">${pair.map((h, k) => `<span class="p${Math.min(2, k + 1)}">${tagOf(k)} ${escapeHtml(h.design.driver)} <b>${race.results[places[k] - 1].total == null ? 'not home' : ordinal(places[k])}</b></span>`).join('')}</p><p class="small rr-fun">${net ? 'A Wi-Fi race' : 'A two-player race'} is just for fun: no records or trophies.</p>`
        : (medal ? `<p class="rr-medal">${medal}</p>` : '') + (C ? `<p class="rr-points">${gained ? `+${gained} point${gained === 1 ? '' : 's'}` : 'No points this time'}</p>` : '')
        + records.map(t => `<p class="rr-record">⭐ ${t}</p>`).join('');
    // (a pit stop you never made: said plainly, so the slow laps at the end make sense. In the table every such car is marked.)
    const myRow = race.results[placeOf(humans[0]) - 1], missNote = !split && myRow && myRow.missed ? '<p class="rr-miss"><i class="tyre" aria-hidden="true"></i>You missed a pit stop: worn tyres slowed you down</p>' : '';
    race.sheet = { kicker, title, extra: extra + missNote, actions, more: '📋 Results' };
    const rows = race.results.map((row, i) => `<tr class="${(net ? row.k < net.players : row.c.isPlayer) ? 'me' + (multi() ? ' p' + Math.min(2, row.k + 1) : '') : mateOf(row.c) ? 'mate' : ''}"><td>${i + 1}</td><td>${badge(row)}${escapeHtml(row.name)}${tagOf(row.k)} <small>${escapeHtml(row.team)}</small>${row.missed ? MISS_TAG : ''}</td><td>${fmtTime(row.total)}</td><td>${fmtTime(row.best)}</td>${C && C.points ? `<td class="pts">${C.points[i] ? '+' + C.points[i] : ''}</td>` : ''}</tr>`).join('');
    el.innerHTML = `<div class="rr-box champ-box"><span class="kicker">${kicker}</span><h2>${title}</h2>${race.sheet.extra}
        <table class="champ-table${CARS > 11 ? ' many' : ''}"><thead><tr><th></th><th>Driver</th><th>Race time</th><th>Best lap</th>${C && C.points ? '<th>Points</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>
        <div class="rr-actions">${actions}${PODIUM_BTN}</div></div>`;
    el.hidden = cutting;   // (a winner's results come up when the trackside shot is over: see cutFrame)
}

// =====================================================================
//  THE CHEQUERED FLAG (see flag.js for the marshal, the pole and the cloth)
//  It waves from the moment the leader starts the last lap (race.flagFrom) until the cars go up on the podium, with a
//  livelier wave for a second as each car takes it (race.flagFor). A replay waves it at the same moments, from those
//  same times. In qualifying it waves as you come to the end of your flying lap. A time trial has no flag.
//  If you WIN, the picture cuts to a low trackside camera beside the marshal for about two seconds, to show your car
//  flashing past the flag. No other finishing place gets the cut.
// =====================================================================
const CUT_AFTER = 1.15, CUT_BEFORE = 0.85, CUT_LONGEST = 3.2;   // seconds the shot stays after the line; about how long before the line it begins; the longest it can wait for you to reach the line
function flagFrame(dt) {
    if (!flagPost || !race) return;
    let wave = false, taken = false;
    if (mode === 'race' && race.flagFrom != null && !(race.podium && !race.replay)) {
        const now = race.replay ? race.tapeTimes[0] + race.replay.t : race.raceTime;
        wave = now >= race.flagFrom;
        for (const t of race.flagFor) if (now >= t && now < t + 1.1) { taken = true; break; }
    } else if (mode === 'quali') wave = !!player && player.lap === 0 && player.idx > N * 0.8;
    flagPost.update(dt, wave, taken, camera.position);
}
// Are you about to win? On the last lap, in the lead, and less than a second from the line: the shot begins.
function winCut() {
    const r = player;
    if (mode !== 'race' || player.cut || race.phase !== 'go' || player.pit || r.finished != null || r.lap !== raceLaps() - 1 || !r.half || r.idx < N * 0.9) return;
    const left = trackLen - samples[r.idx].d;
    if (r.v < 12 || left > Math.max(14, Math.min(95, r.v * CUT_BEFORE))) return;
    const mine = progressOf(r); for (const o of field) if (o !== r && (o.finished != null || progressOf(o) >= mine)) return;
    startCut();
}
function startCut() {
    if (!flagPost || !flagPost.group.visible || window.__noCut || net) return;   // (__noCut: testing only)
    player.cut = { t: 0, end: null, saveCam: camMode, look: new THREE.Vector3() };
    camMode = 0; applyCameraView();                                    // (seen from outside, whatever view you chose)
    cutCamera(0, true);
    ui.view.classList.add('win-cut');   // (the buttons go while the shot is on: the car is carried to the line)
}
// the shot is over (or the race is being left): your own camera comes back, and a winner's results come up
function endCut(show = true) {
    if (!race || !player || !player.cut) return;
    camMode = player.cut.saveCam; player.cut = null; ui.view.classList.remove('win-cut');
    if (player) { applyCameraView(); placeCamera(true); }
    if (show && race.phase === 'done' && !race.podium && !race.replay && !humans.some(h => h.cut)) document.getElementById('race-result').hidden = false;
}
// the trackside camera: fixed just inside the barrier across the road from the marshal, above the cars. It looks back
// across the road, half way between your car and the flag, so the car comes into the picture under the waving flag
// and flashes past.
const cutAim = new THREE.Vector3();
function cutCamera(dt, snap = false) {
    const K = player.cut, F = flagPost.layout, r = player, s = samples[0];
    // (how far along the road the car is from the camera: the look only follows it from 35 m away to 2 m short of the
    // camera, so the car leaves the picture at speed instead of spinning the camera round after it)
    const fx = Math.cos(s.heading), fz = -Math.sin(s.heading), along = (r.x - F.cam.x) * fx + (r.z - F.cam.z) * fz, hold = Math.max(-35, Math.min(-2, along)) - along;
    cutAim.set(r.x + fx * hold, r.y + 0.7, r.z + fz * hold).lerp(F.look, camera.aspect < 1 ? 0.75 : 0.6);   // (an upright phone's picture is narrow: it keeps nearer the flag)
    cutAim.y = Math.max(cutAim.y, F.look.y - 1.7);   // (never so low that the top of the flag is cut off)
    if (snap) K.look.copy(cutAim); else K.look.lerp(cutAim, Math.min(1, dt * 9));
    camera.position.copy(F.cam); camera.lookAt(K.look); camera.fov = viewFov(F.fov); camera.updateProjectionMatrix();
    camPos.copy(camera.position); camLook.copy(K.look);
}
function cutFrame(dt) {
    const K = player.cut; K.t += dt;
    if (K.end != null ? K.t >= K.end : K.t > CUT_LONGEST) { endCut(); return false; }
    cutCamera(dt); return true;
}

// =====================================================================
//  THE PODIUM: a few seconds after you finish, the top three cars go up on the steps by the start line, with their
//  lap times underneath. The cars are the real race cars, bumps and scrapes and all.
// =====================================================================
// each step: [place, metres to the side of the middle of the road, height, how far the car is turned in towards the middle]
const STEPS = [[1, 0, 0.9, 0], [2, 3.7, 0.6, 0.26], [3, -3.7, 0.35, -0.26]], STEP_LEN = 5.9, STEP_W = 3.6, PODIUM_D = 12;
let podium = null;
function buildPodium() {
    const group = new THREE.Group(), block = new THREE.MeshStandardMaterial({ color: 0x232831, roughness: 0.55, metalness: 0.3 }), edge = new THREE.MeshStandardMaterial({ color: 0xE10600, roughness: 0.5 });
    const top = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.8 });
    for (const [n, z, h] of STEPS) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(STEP_LEN, h, STEP_W), block); b.position.set(0, h / 2, z); b.castShadow = b.receiveShadow = true; group.add(b);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(STEP_LEN + 0.06, 0.05, STEP_W + 0.06), top); lid.position.set(0, h - 0.02, z); lid.receiveShadow = true; group.add(lid);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, STEP_W + 0.08), edge); trim.position.set(STEP_LEN / 2 + 0.02, h - 0.03, z); group.add(trim);
        // the big number on the front of the step
        const tex = canvasTex(128, 128, x => { x.clearRect(0, 0, 128, 128); x.font = '900 104px Orbitron, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = ['#FFB300', '#C9CED6', '#C98A4B'][n - 1]; x.fillText(String(n), 64, 70); });
        const size = Math.min(0.8, h - 0.1), num = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
        num.rotation.y = Math.PI / 2; num.position.set(STEP_LEN / 2 + 0.012, (h - 0.06) / 2, z); group.add(num);
    }
    group.visible = false; scene.add(group);
    return { group };
}
// put the three cars on their steps, and everyone else out of sight
function podiumScene() {
    if (!podium) podium = buildPodium();
    const P = race.podium, at = pathAt(TRACK.podiumAt ?? PODIUM_D, 0, 0), c = Math.cos(at.heading), sn = Math.sin(at.heading);   // (a circuit may hold its ceremony somewhere else on the lap: podiumAt, metres from the line)
    podium.group.position.set(at.x, at.y, at.z); podium.group.rotation.y = at.heading; podium.group.visible = true;
    P.x = at.x; P.y = at.y; P.z = at.z; P.heading = at.heading;
    for (const r of field) { r.holder.visible = false; r.v = 0; showDetail(r, true); r.boostOn = false; if (r.trail) { r.trail.visible = false; r.trailK = 0; } if (r.flapK) { r.flapK = 0; setDrsFlap(r.model.group, 0); } }   // (and the DRS flap shut: the podium has no frames of driving to close it)
    P.top.forEach((row, i) => {
        const r = row.c, [, z, h, turn] = STEPS[i];
        r.x = at.x + z * sn; r.z = at.z + z * c; r.heading = at.heading + turn; r.v = 0; r.steer = turn ? Math.sign(turn) * 0.3 : 0.22;
        r.holder.visible = true; r.holder.position.set(r.x, at.y + h, r.z); r.holder.rotation.set(0, r.heading, 0);
        if (r.susp) { r.susp.lastV = 0; r.susp.lastH = r.heading; }
        for (const w of r.model.wheels) w.rotation.y = (w.userData.side < 0 ? Math.PI : 0) + (w.userData.front ? r.steer : 0);
    });
    podiumLamps(true);
    if (headlight && headlight.visible) {   // at night: the headlight and the lamp glow light the podium instead
        headlight.position.set(at.x + c * 13, at.y + 6, at.z - sn * 13); headlight.target.position.set(at.x, at.y + 0.8, at.z); headlight.target.updateMatrixWorld();
        carGlow.position.set(at.x + c * 2, at.y + 5, at.z - sn * 2);
    }
    document.getElementById('race-stage').classList.add('podium-on');
    each(() => { ui.hud.innerHTML = ''; lastHud = ''; });
}
function lapRows(row) {
    // (a long race, like the Extreme championship's ten laps: the best lap and the total, so the cards stay small enough to see the podium over)
    const laps = row.laps.length > 5 ? `<tr><td>Laps</td><td>${row.laps.length}</td></tr><tr><td>Best lap</td><td>${fmtTime(row.best)}</td></tr>` : row.laps.map((t, i) => `<tr><td>Lap ${i + 1}</td><td>${fmtTime(t)}</td></tr>`).join('');
    return `<table class="pod-laps">${laps}<tr class="tot"><td>Total</td><td>${fmtTime(row.total)}</td></tr></table>`;
}
function startPodium() {
    const rows = race.results, mine = row => net ? row.k < net.players : row.c.isPlayer, top = rows.slice(0, 3).filter(row => row.total != null), stepped = top.some(row => net ? row.k === 0 : row.c.isPlayer);   // (stepped: one of you is on the podium)
    race.podiumAt = null;
    race.podium = { t: 0, top, party: stepped && !matchMedia('(prefers-reduced-motion: reduce)').matches };
    outsideViews(); fitViews();                                // (seen from outside, on the whole screen)
    stopEngines(); if (efx) efx.clear(); dmg.clearPieces(); pfx.clear();
    if (window.playSound) window.playSound(stepped ? 'bigcheer' : 'cheer');   // the crowd, as the cars go up on the steps
    podiumScene();
    // the sheet under the cars: who came where, each lap and the race time. Second, first, third, the same way round as the steps.
    const card = i => { const row = top[i]; if (!row) return '<div></div>';
        return `<div class="pod-card p${i + 1} ${mine(row) ? 'me' : ''}" style="--c:${row.colour}"><div class="pod-pos">${ordinal(i + 1)}${tagOf(row.k)}</div><div class="pod-name">${badge(row)}${escapeHtml(row.name)}</div>${lapRows(row)}</div>`; };
    const S = race.sheet;
    // (a driver who is not on the podium still gets a line of lap times; with two players, one line each)
    const own = rows.map((me, you) => mine(me) && !top.includes(me) ? `<div class="pod-you"><b>${escapeHtml(me.name)}${tagOf(me.k)} · ${ordinal(you + 1)}</b>${(me.laps.length > 5 || multi() ? [] : me.laps).map((t, i) => `<span>Lap ${i + 1} <b>${fmtTime(t)}</b></span>`).join('')}<span>${me.total == null ? 'Not home' : `Total <b>${fmtTime(me.total)}</b>`}</span>${multi() && me.best != null ? `<span>Best lap <b>${fmtTime(me.best)}</b></span>` : ''}</div>` : '').join('');
    const el = document.getElementById('race-result'), sheet = document.createElement('div'); sheet.className = 'pod-sheet';
    sheet.innerHTML = `<div class="pod-head"><span class="kicker">${S.kicker}</span><h2>${S.title}</h2>${S.extra}</div>
        <div class="pod-cards">${card(1)}${card(0)}${card(2)}</div>${own}
        <p class="pod-note">Lap 1 is timed from the green light.</p>
        <div class="rr-actions">${S.actions}<button class="act-btn ghost" data-race="results">${S.more}</button></div>`;
    el.appendChild(sheet); el.classList.add('has-podium', 'podium'); el.hidden = false;
}
// (on a floodlit night circuit no headlight follows your car, but the podium still gets its two lamps)
function podiumLamps(on) { if (headlight && TRACK && TRACK.floodlit && timeOfDay === 'night') headlight.visible = carGlow.visible = on; }
// leave the podium for good (a new race, or back to the menu)
function leavePodium() {
    podiumLamps(false);
    if (podium) podium.group.visible = false;
    if (camera) camera.clearViewOffset();
    const st = document.getElementById('race-stage'); if (st) st.classList.remove('podium-on');
    if (race && race.podium) { race.podium = null; ownViews(); fitViews(); }
}
// confetti for a podium finish: a few dozen bits of coloured paper on the flat layer over the 3D view, for a few seconds
const CONFETTI = 70, confetti = new Float32Array(CONFETTI * 5), CONFETTI_COLOURS = ['#E10600', '#FFB300', '#00E5FF', '#C6FF00', '#F4F6F8'];
function drawConfetti(P, dt) {
    const cv = efx.overlay, x = efx.ctx2d, w = cv.clientWidth, h = cv.clientHeight;
    if (!P.party || P.t > 7) { if (P.party) { P.party = false; x.clearRect(0, 0, cv.width, cv.height); } return; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!P.thrown) { P.thrown = true; for (let i = 0; i < CONFETTI; i++) confetti.set([Math.random() * w, -Math.random() * h * 0.9, (Math.random() - 0.5) * 60, 90 + Math.random() * 130, Math.random() * 6], i * 5); }
    x.clearRect(0, 0, w, h); x.globalAlpha = Math.min(1, (7 - P.t) / 1.5);
    for (let i = 0; i < CONFETTI; i++) {
        const k = i * 5; confetti[k] += (confetti[k + 2] + Math.sin(P.t * 3 + i) * 30) * dt; confetti[k + 1] += confetti[k + 3] * dt; confetti[k + 4] += dt * 7;
        x.fillStyle = CONFETTI_COLOURS[i % 5]; x.fillRect(confetti[k], confetti[k + 1], 9, 5 * Math.abs(Math.cos(confetti[k + 4])) + 2);
    }
    x.globalAlpha = 1;
}
const podiumLook = new THREE.Vector3();
function podiumFrame(dt) {
    const P = race.podium; P.t += dt;
    for (const row of P.top) updateSuspension(row.c, dt, null);
    // the camera: in front of the cars, drifting slowly from side to side, and far enough back to fit all three in.
    // The picture is slid up the screen, so the cars sit above the sheet of lap times.
    const fov = camera.aspect < 1 ? 58 : 44, tanV = Math.tan(fov * Math.PI / 360), ease = 1 - Math.pow(1 - Math.min(1, P.t / 2.2), 3);
    const short = renderer.domElement.clientHeight < 500 && camera.aspect > 1.2;   // a phone on its side: the heading sits beside the cars, so they move over to the right
    // (an upright phone is narrow, so the cars are framed tightly there: the outer corners of steps 2 and 3 may be cut off, the cars never are)
    const far = Math.max((camera.aspect < 1 ? 5.1 : 5.9) / (tanV * camera.aspect * (short ? 0.72 : 1)), 3.1 / tanV), dist = far * (1.35 - 0.35 * ease) + STEP_LEN / 2;
    const a = Math.sin(P.t * 0.32) * Math.min(0.34, Math.asin(Math.min(1, (samples[0].hw - 2.5) / (far * 1.35 + STEP_LEN / 2)))), c = Math.cos(P.heading + a), sn = Math.sin(P.heading + a);   // (the camera stays over the road, inside the barriers)
    camera.fov = fov; camera.position.set(P.x + c * dist, P.y + 2.0 + (1 - ease) * 2.5, P.z - sn * dist);
    camera.lookAt(podiumLook.set(P.x, P.y + 0.9, P.z));
    camera.setViewOffset(camera.aspect * 1000, 1000, short ? -140 * camera.aspect : 0, camera.aspect < 1 ? 120 : short ? 190 : 150, camera.aspect * 1000, 1000);
    camPos.copy(camera.position); camLook.copy(podiumLook);
    followSun(P.x, P.z, P.y); tunnelLight(dt, 0); world.update(dt);
    if (weather) weather.update(dt, camera.position, 0, 0);
    efx.update(dt); pfx.update(dt); drawConfetti(P, dt); flagFrame(dt);
    drawFrame();
}

// =====================================================================
//  REPLAYS: the race played back through TV cameras
// =====================================================================
// Shots: a fixed trackside camera that pans and zooms as the cars pass, a helicopter view from high above, a low camera
// on the car, one looking back from in front of it, and one travelling alongside. The director cuts between them.
const SHOTS = ['heli', 'trackside', 'low', 'trackside', 'front', 'side', 'trackside', 'heli', 'trackside'];
let tvCams = null;
function buildTvCams() {
    // trackside cameras every 110 m, on alternating sides, on poles behind the barriers
    tvCams = [];
    for (let d = 40, k = 0; d < trackLen; d += 110, k++) {
        if (sampleAt(d).roofed || sampleAt(d).deck || sampleAt(d).under) continue;   // (none in a tunnel, on a bridge or under one)
        const side = k % 2 ? 1 : -1, sm = sampleAt(d), p = pathAt(d, side * ((side > 0 ? sm.wl : sm.wr) + 1.5), 0);   // just behind the barrier
        tvCams.push({ d, pos: new THREE.Vector3(p.x, p.y + 4.8 + (k % 3) * 1.6, p.z) });   // (above the catch fence)
    }
    // keep only the cameras that can actually see the road coming towards them (not hidden behind stands, buildings or trees)
    const ray = new THREE.Raycaster(), dir = new THREE.Vector3(), objs = world.group.children;
    tvCams = tvCams.filter(c => {
        let clear = 0;
        for (let a = 20; a <= 80; a += 15) {
            const q = pathAt(c.d - a, 0, 0), to = new THREE.Vector3(q.x, q.y + 0.8, q.z), dist = c.pos.distanceTo(to);
            ray.set(c.pos, dir.subVectors(to, c.pos).normalize()); ray.far = dist - 1;
            if (!ray.intersectObjects(objs, true).some(h => !h.object.userData.seeThrough)) clear++;   // (the wire catch fence doesn't block the view)
        }
        return clear >= 4;
    });
}
function startReplay() {
    if (!race || !race.tape || race.tape.length < 20) return;
    if (!tvCams) buildTvCams();
    each(() => endCut(false));
    const again = !!race.podium;                                      // (from the podium: every driver's own view is already put away)
    race.replay = { t: 0, shot: -1, shotT: 0, cam: null, hit: 0, again };
    if (window.stopLongSounds) window.stopLongSounds();
    if (!again) outsideViews();
    fitViews(); each(() => { ui.hud.innerHTML = ''; lastHud = ''; });   // (every driver's dials are put away: the replay fills the screen)
    if (race.podiumAt != null) race.podiumAt = 0;                    // (the podium then follows straight after the replay)
    podiumLamps(false);
    if (race.podium) { podium.group.visible = false; camera.clearViewOffset(); document.getElementById('race-stage').classList.remove('podium-on'); }
    for (const c of field) { c.holder.visible = true; dmg.reset(c); }   // the cars start the replay undamaged: each bump comes back at its moment
    dmg.clearPieces();
    document.getElementById('race-result').hidden = true;
    let bar = document.getElementById('race-replay');
    if (!bar) { bar = document.createElement('div'); bar.id = 'race-replay'; bar.className = 'race-replay'; document.getElementById('race-canvas-wrap').appendChild(bar); }
    bar.innerHTML = `<span class="rp-badge">● REPLAY</span><span class="rp-shot" id="rp-shot"></span><button class="opt" data-race="replay-exit">✕ Close replay</button>`;
    bar.hidden = false; document.getElementById('race-stage').classList.add('replaying');
    stopEngines();
    if (efx) efx.clear();
    pfx.clear();
    nextShot(race.replay);
}
function stopReplay() {
    if (!race || !race.replay) return;
    replayHits(Infinity, false); dmg.clearPieces(); pfx.clear();     // all the race's damage is back on the cars
    const again = race.replay.again; race.replay = null; if (!again) ownViews(); fitViews();
    if (race.podium) { efx.clear(); as(seats[0], podiumScene); }
    const bar = document.getElementById('race-replay'); if (bar) bar.hidden = true;
    document.getElementById('race-stage').classList.remove('replaying');
}
// where the cars were at replay time t (smoothly between the tape's samples). Each sample keeps the moment it was taken,
// and between two samples the car follows a smooth curve that leaves and arrives along its heading at its own speed, so
// it glides through corners instead of moving in short straight lines that kink ten times a second.
// (each sample is one small block of 32-bit numbers, TAPE_W for each car: x, z, heading, steer, speed, place on the lap,
// brake light, boost. A ten-lap Extreme race is about 10,000 samples: some 3.5 MB this way, against 14 MB or more as
// ordinary lists, which matters on a tablet)
const TAPE_W = 8;
function tapeAt(t) {
    const T = race.tapeTimes, rt = T[0] + t; let lo = 0, hi = T.length - 1;
    if (rt >= T[hi]) return [hi - 1, 1];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= rt) lo = m; else hi = m; }
    return [lo, Math.max(0, Math.min(1, (rt - T[lo]) / Math.max(1e-6, T[lo + 1] - T[lo])))];
}
function replayPose(t) {
    const tape = race.tape, [i, u] = tapeAt(t), A = tape[i], B = tape[i + 1], h = race.tapeTimes[i + 1] - race.tapeTimes[i];
    const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    field.forEach((c, k) => {
        const o = k * TAPE_W; if (o + TAPE_W > A.length || o + TAPE_W > B.length) return;
        const a = A.subarray(o, o + TAPE_W), b = B.subarray(o, o + TAPE_W);
        const jump = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 > 400;   // (a car put back on the road jumps: no curve across that)
        if (jump) { c.x = a[0] + (b[0] - a[0]) * u; c.z = a[1] + (b[1] - a[1]) * u; }
        else {
            const ta = a[4] * h, tb = b[4] * h;
            c.x = h00 * a[0] + h10 * Math.cos(a[2]) * ta + h01 * b[0] + h11 * Math.cos(b[2]) * tb;
            c.z = h00 * a[1] - h10 * Math.sin(a[2]) * ta + h01 * b[1] - h11 * Math.sin(b[2]) * tb;
        }
        c.heading = a[2] + wrapAngle(b[2] - a[2]) * u;
        c.steer = a[3] + (b[3] - a[3]) * u; c.v = a[4] + (b[4] - a[4]) * u;
        c.brakeLamp = (u < 0.5 ? a : b)[6] || 0;   // (the brake light, exactly as it was)
        c.boostOn = !!(u < 0.5 ? a : b)[7];        // (and its boost streak)
        // which part of the lap the car is on (for the road's height under it): the tape says (so a car on a bridge is
        // never mistaken for one on the road beneath it); an old tape without it: near where it was, or anywhere after a jump
        if (a[5] != null) { c.idx = (u < 0.5 ? a : b)[5] % N; return; }
        c.idx = nearestIndex(c); const p = samples[c.idx].p;
        if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 > 900) { let bd = Infinity; for (let i = 0; i < N; i += 2) { const q = samples[i].p, dd = (c.x - q.x) ** 2 + (c.z - q.z) ** 2; if (dd < bd) { bd = dd; c.idx = i; } } }
    });
}
// bring back the bumps that had happened by replay time t (the tape starts a tenth of a second into the race)
function replayHits(t, pieces) {
    const R = race.replay, all = field;
    while (R.hit < race.hits.length && race.hits[R.hit].t <= race.tapeTimes[0] + t) { const ev = race.hits[R.hit++]; if (!all[ev.k]) continue; if (ev.fresh) dmg.reset(all[ev.k]); else dmg.apply(all[ev.k], ev, pieces); }   // (fresh: cleaned up at a pit stop)
}
function replayFrame(dt) {
    const R = race.replay, len = race.tapeTimes[race.tapeTimes.length - 1] - race.tapeTimes[0];
    R.t += dt; if (R.t >= len) { R.t = 0; R.cam = null; R.camPos = null; R.hit = 0; for (const c of field) dmg.reset(c); dmg.clearPieces(); pfx.clear(); }       // loops round to the start (camPos: the camera cuts back there with the cars; it used to fly the whole way back across the scenery in half a second)
    replayPose(R.t); replayHits(R.t, true); updateCars(dt);
    // the director: cut to the next shot every few seconds (a trackside shot lasts until the cars have passed)
    R.shotT += dt;
    const shot = shotNow(R), r = player;
    const pd = samples[r.idx].d;   // (where the car is on the lap: replayPose has just set it)
    if (shot === 'trackside') {
        if (!R.cam) { R.cam = tvCams.reduce((best, c) => { const ahead = ((c.d - pd) % trackLen + trackLen) % trackLen; return ahead > 20 && ahead < 90 && ahead < (best ? best.ahead : 1e9) ? { c, ahead } : best; }, null); }
        const past = R.cam ? ((pd - R.cam.c.d) % trackLen + trackLen) % trackLen : 0;
        if (!R.cam || (past < trackLen / 2 && past > 45) || R.shotT > 9) nextShot(R);
    } else if (R.shotT > 5.5) nextShot(R);
    placeReplayCamera(shotNow(R), R, dt);
    field.forEach(c => { c.sliding = false; c.onGrass = false; });
    followSun(); tunnelLight(dt); world.update(dt); updateEffects(dt); drawMap(); flagFrame(dt);
    ui.hud.innerHTML = '';
    drawFrame();
}
const shotNow = R => window.__replayShot || SHOTS[R.shot % SHOTS.length];   // (__replayShot: testing only, one kind of shot for the whole replay)
function nextShot(R) { R.shot++; R.shotT = 0; R.cam = null; R.side = Math.random() < 0.5 ? 1 : -1; const el = document.getElementById('rp-shot'); if (el) el.textContent = { trackside: 'Trackside camera', heli: 'Helicopter', low: 'On-board camera', front: 'Front camera', side: 'Tracking camera' }[shotNow(R)]; }
function placeReplayCamera(shot, R, dt) {
    const r = player, fx = Math.cos(r.heading), fz = -Math.sin(r.heading), car = new THREE.Vector3(r.x, r.y + 0.7, r.z), y = r.y;
    if (samples[r.idx].roofed && (shot === 'heli' || shot === 'trackside')) shot = 'low';   // (in a tunnel: the on-board camera)
    let pos, look = car.clone(), fov = 50;
    if (shot === 'trackside' && R.cam) { pos = R.cam.c.pos.clone(); const dist = pos.distanceTo(car); fov = Math.max(9, Math.min(45, Math.atan(5.5 / dist) * 2 * 180 / Math.PI)); }
    else if (shot === 'heli') { const a = R.shotT * 0.12; pos = new THREE.Vector3(r.x - fx * 26 + Math.sin(a) * 12, y + (TRACK.heliHeight || 24), r.z - fz * 26 + Math.cos(a) * 12); fov = 42; look.addScaledVector(new THREE.Vector3(fx, 0, fz), 10); }
    else if (shot === 'low') { pos = new THREE.Vector3(r.x - fx * 6.5 + fz * 1.4, y + 0.8, r.z - fz * 6.5 - fx * 1.4); look = new THREE.Vector3(r.x + fx * 5, y + 0.7, r.z + fz * 5); fov = 58; }
    else if (shot === 'front') { pos = new THREE.Vector3(r.x + fx * 15 + fz * 2, y + 1.7, r.z + fz * 15 - fx * 2); fov = 40; }
    else {
        // The tracking camera runs beside the car, 6 m out, and it too stays between the walls. So it goes on the side
        // of the car with more room (chosen as the shot begins, never during it), and comes in as the wall on its side
        // comes nearer. A car right beside that wall leaves it no room at all: then it rises as it comes in, and looks
        // down on the car from above the wall's side of it, so it is never inside the car.
        const s = samples[r.idx], lat = (r.x - s.p.x) * s.n.x + (r.z - s.p.z) * s.n.z, roomOn = side => (side > 0 ? s.wr + lat : s.wl - lat) - 0.8;
        if (R.shotT < 0.02 && roomOn(R.side || 1) < 4.5 && roomOn(-(R.side || 1)) > roomOn(R.side || 1)) R.side = -(R.side || 1);
        const sd = R.side || 1, out = Math.max(0.4, Math.min(6, roomOn(sd)));
        pos = new THREE.Vector3(r.x - fz * sd * out + fx * 1.5, y + 1.3 + Math.max(0, 3.4 - out) * 0.9, r.z + fx * sd * out + fz * 1.5); fov = 55;
    }
    if (!R.camPos || R.shotT < 0.02) { R.camPos = pos.clone(); R.camLook = look.clone(); }
    const k = shot === 'trackside' ? 1 : Math.min(1, dt * 5);
    R.camPos.lerp(pos, k); R.camLook.lerp(look, shot === 'trackside' ? Math.min(1, dt * 8) : Math.min(1, dt * 10));
    // (The cameras that travel with the car, low on-board, front and tracking, are never through a wall or a tunnel roof,
    // on any circuit. They sit several metres behind, ahead of or beside the car, so round a tight corner with the wall
    // close (and stands or buildings behind it) they used to swing out through it wherever the driving camera's own
    // street-circuit rule was not on. Kept in as the camera eases along, so the picture never jumps.)
    if (shot !== 'trackside' && shot !== 'heli') { const keep = camPos.clone(); camPos.copy(R.camPos); keepCameraInside(true); R.camPos.copy(camPos); camPos.copy(keep); }
    camera.position.copy(R.camPos); camera.lookAt(R.camLook); camera.fov = fov; camera.updateProjectionMatrix();
    camPos.copy(camera.position); camLook.copy(R.camLook);
}

// =====================================================================
//  CAMERA, HUD, MINIMAP, SOUND
// =====================================================================
let camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
// The podium and the replays are seen from outside, whatever view each driver chose; afterwards each gets theirs back
function outsideViews() { each(s => { s.saveCam = camMode; camMode = 0; applyCameraView(); }); }
function ownViews() { each(s => { if (s.saveCam != null) { camMode = s.saveCam; s.saveCam = null; } applyCameraView(); }); }
// The chase camera never dips into a hill, never rises through a tunnel's roof, and on a street circuit (walls and
// buildings right at the edge of the road) never swings out through a wall on a tight corner.
// (walls: keep it between the walls too. The driving cameras only need that where the walls are close, a street circuit.
// The replay's cameras that travel with the car need it everywhere: see placeReplayCamera.)
function keepCameraInside(walls = TRACK.tightWalls) {
    let best = player.idx, bd = Infinity;
    for (let j = -16; j <= 12; j++) { const i = (player.idx + j + N) % N, p = samples[i].p, dx = camPos.x - p.x, dz = camPos.z - p.z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } }
    const s = samples[best];
    if (walls) {
        const lat = (camPos.x - s.p.x) * s.n.x + (camPos.z - s.p.z) * s.n.z, over = lat > 0 ? lat - (s.wl - 0.8) : -lat - (s.wr - 0.8);
        if (over > 0) { camPos.x -= s.n.x * over * Math.sign(lat); camPos.z -= s.n.z * over * Math.sign(lat); }
    }
    if (camPos.y < s.p.y + 0.7) camPos.y = s.p.y + 0.7;   // (low enough for the replay's low on-board shot, which sits at 0.8)
    if (s.roofed) camPos.y = Math.min(camPos.y, s.p.y + (TRACK.tunnelHeight || 5.6) - 0.9);
    if (s.under) camPos.y = Math.min(camPos.y, s.p.y + s.under - 0.9);   // (passing under a bridge: below its deck)
}
// Inside a tunnel the daylight fades out (the tunnel's own lamps light its walls), and comes back as you near the far end
let tunnelNow = 0;
function tunnelLight(dt, f = samples[player.idx].tunnel) {
    if (!look || (!f && !tunnelNow)) return;
    tunnelNow += (f - tunnelNow) * Math.min(1, dt * 5); if (Math.abs(tunnelNow) < 0.004 && !f) tunnelNow = 0;   // (two players: the lights are set again for each view as it is drawn, see viewLights)
    sun.intensity = look.light.sun * (1 - 0.94 * tunnelNow); hemi.intensity = look.light.hemi * (1 - 0.6 * tunnelNow);
    scene.environmentIntensity = look.light.env * (1 - 0.7 * tunnelNow);
    if (weather) weather.group.visible = tunnelNow < 0.5;
}
// A light shake of this driver's own camera while their car is on a kerb (metres, up and down: a couple of centimetres
// at most). Settings has "Camera shake: On / Off" (ffv_camShake): Off stills this and every other shake of the picture.
let camShake = true;
function kerbRattle(r) { const k = camShake && r.susp && !r.cut ? r.susp.rattle : 0; return k ? Math.sin(elapsed * 83) * k * 0.02 + Math.sin(elapsed * 131 + 1) * k * 0.008 : 0; }
function placeCamera(snap = false, dt = 0.016) {
    const r = player, fx = Math.cos(r.heading), fz = -Math.sin(r.heading);
    const far = r.pit && r.pit.aim ? r.pit.aim[2] : 1;
    const [back, up, ahead] = r.pit ? [8.4 * far, 3.3 * (0.5 + far * 0.5), 1] : camMode === 0 ? [8.2, 3.1, 7] : [5.4, 1.9, 8];
    const want = new THREE.Vector3(r.x - fx * back, r.y + up, r.z - fz * back);
    const look = new THREE.Vector3(r.x + fx * ahead, r.y + 0.8, r.z + fz * ahead);
    // (at a pit stop: a little higher, and out towards the road, so the whole crew is seen past the man at the back)
    if (r.pit && PIT) { const out = PIT.side * 2.2; want.x += Math.sin(r.heading) * out; want.z += Math.cos(r.heading) * out; }
    if (snap) { camPos.copy(want); camLook.copy(look); }
    else { const k = Math.min(1, dt * (split ? 9 : 6)); camPos.lerp(want, k); camLook.lerp(look, Math.min(1, dt * 10)); }   // (two players: the camera keeps closer at speed, as each view is small)
    keepCameraInside();
    if (camMode >= 2 && !window.__camAt && !window.__aerial && !window.__camRel && !window.__camSun && !window.__camLook) {
        // bonnet and cockpit: fixed to the car, looking down the road (the cockpit view glances a little into corners)
        const ck = r.cockpit, eye = (camMode === 3 ? ck.eye : ck.bonnet).clone();
        const turn = camMode === 3 ? r.steer * 0.35 : 0;
        const ahead = new THREE.Vector3(eye.x + Math.cos(turn) * 10, eye.y - (ck.drop ? ck.drop[camMode - 2] : camMode === 3 ? 0.75 : r.design.cabin[0] < 0.33 ? 1.9 : 1.25), eye.z - Math.sin(turn) * 10);   // (low bonnets: look a little more down, so the bonnet shows)
        // the camera rides with the body (like a camera fixed inside a real car), so the dash and bonnet stay still in view
        r.holder.updateMatrixWorld(); const onBody = r.susp && camShake ? r.susp.sprung : r.model.group; onBody.localToWorld(eye); onBody.localToWorld(ahead);   // (Camera shake Off: fixed to the car itself, not its springs, so kerbs and braking never move the view)
        camera.position.copy(eye);
        if (efx) { const [sx, sy] = efx.shakeOffset(r.v / r.perf.vmax, elapsed); camera.position.y += sy * 0.25 + kerbRattle(r) * 0.35; ahead.x += sx * 0.5; }
        camera.lookAt(ahead);
        camera.fov = viewFov((camMode === 3 ? 66 : 62) + Math.min(10, Math.max(0, r.v - 30) * 0.18)); camera.updateProjectionMatrix();
        if (camMode === 3) { const gs = gearState(r), u = window.getUnits ? window.getUnits() : 'mph'; ck.update({ steer: window.__ckSteer ?? r.steer, pos: mode === 'race' && race && !race.grid ? positionOf(r) : 0, lap: mode === 'race' ? Math.min(raceLaps(), Math.max(1, r.lap + 1)) : mode === 'trial' ? Math.max(1, r.lap + 1) : 0, laps: mode === 'race' ? raceLaps() : 0, speed: Math.abs(r.v) * (u === 'mph' ? 2.23694 : 3.6), mps: Math.abs(r.v), rpm: 0.18 + gs.inGear * 0.78, gear: gs.gear, weather: weatherKind, drs: !!r.boostOn }, dt);
            if (ck.setMirrors && r.damage) { let gone = 0; for (const p of r.damage.parts) if (p.lost) gone |= p.name === 'mirrorR' ? 1 : p.name === 'mirrorL' ? 2 : 0; if (gone !== ck.mirrorsGone) { ck.mirrorsGone = gone; ck.setMirrors(!(gone & 1), !(gone & 2)); } } }   // (a mirror knocked off takes its glass with it; put back by the pit crew, it comes back, whatever view you were in meanwhile)
        camPos.copy(camera.position); camLook.copy(ahead);
        return;
    }
    if (window.__camAt) { const c = window.__camAt, a = pathAt(c.d, c.lat, 0), b = pathAt(c.d2, c.lat2, 0); camPos.set(a.x, a.y + c.h, a.z); camLook.set(b.x, b.y + c.h2, b.z); }   // testing only
    else if (window.__camRel) { const [cx, cy, cz, lx = 0, ly = 0.4, lz = 0] = window.__camRel, c = Math.cos(r.heading), sn = Math.sin(r.heading); camPos.set(r.x + cx * c + cz * sn, r.y + cy, r.z - cx * sn + cz * c); camLook.set(r.x + lx * c + lz * sn, r.y + ly, r.z - lx * sn + lz * c); }   // testing only: a camera fixed beside the car
    else if (window.__camSun) { const d = sun.userData.dir; camPos.set(r.x - Math.cos(r.heading) * 7, r.y + 2.2, r.z + Math.sin(r.heading) * 7); camLook.set(camPos.x + d.x * 50 + window.__camSun * 20, camPos.y + d.y * 50 - 12, camPos.z + d.z * 50); }   // testing only: look towards the sun
    else if (window.__camLook) { const [bearing, pitch = 0, h = 3] = window.__camLook, b = bearing * Math.PI / 180, e = pitch * Math.PI / 180; camPos.set(r.x, r.y + h, r.z); camLook.set(r.x + Math.sin(b) * Math.cos(e) * 100, r.y + h + Math.sin(e) * 100, r.z - Math.cos(b) * Math.cos(e) * 100); }   // testing only: look towards a compass bearing (to check the horizon)
    else if (window.__aerial) { camPos.set(r.x + window.__aerial * 0.6, r.y + window.__aerial, r.z + window.__aerial * 0.6); camLook.set(r.x, r.y, r.z); }   // testing only
    camera.position.copy(camPos);
    if (efx) { const [sx, sy] = efx.shakeOffset(r.v / r.perf.vmax, elapsed); camera.position.x += sx; camera.position.y += sy + kerbRattle(r); }
    camera.lookAt(camLook);
    camera.fov = viewFov(60 + Math.min(14, Math.max(0, r.v - 30) * 0.25) + (r.slip ? 3 : 0) + (r.boostOn ? 4 : 0)); camera.updateProjectionMatrix();   // (the view opens out a little in a slipstream or a boost)
    // (at a pit stop the panel takes one side of the picture, or the bottom of it: the camera turns a little so the car
    // and its crew are in the middle of the part left clear. aim: where that is, from -1 to 1 across and up; eased in.)
    // (pitEase: the same turn, eased out again as the car drives off)
    const P = r.pit || r.pitEase;
    if (P && P.aim) {
        P.aimK = r.pit ? (snap ? 1 : Math.min(1, P.aimK + dt * 2.5)) : snap ? 0 : P.aimK - dt * 2.5;
        if (P.aimK <= 0) r.pitEase = null;
        else {
            const k = P.aimK * P.aimK * (3 - 2 * P.aimK), th = Math.tan(camera.fov * Math.PI / 360);
            camera.rotateY(Math.atan(P.aim[0] * k * th * camera.aspect)); camera.rotateX(-Math.atan(P.aim[1] * k * th));
        }
    }
}
// The minimap: the circuit's outline is drawn once and kept; each frame it is copied and the cars' dots go on top.
// North is up, as on a real map.
let mapCtx = null, mapScale = 1, mapOff = [0, 0], mapBase = null;
// (each seat has a little map of its own; they all share the one drawing of the circuit)
function sizeMaps() { if (!mapBase) return; keep(); for (const s of allSeats) { const c = s.ui.map; if (c.width !== mapBase.width || c.height !== mapBase.height) { c.width = mapBase.width; c.height = mapBase.height; } s.mapCtx = c.getContext('2d'); } mapCtx = seat.mapCtx; }
function drawMapBase() {
    const c = { width: 0, height: 0 }, b = T.box, w = b.maxX - b.minX, h = b.maxZ - b.minZ, big = 220, pad = 12;
    c.width = Math.round(w >= h ? big : big * w / h + pad); c.height = Math.round(h >= w ? big : big * h / w + pad);
    mapScale = Math.min((c.width - pad * 2) / w, (c.height - pad * 2) / h);
    mapOff = [pad - b.minX * mapScale + (c.width - pad * 2 - w * mapScale) / 2, pad - b.minZ * mapScale + (c.height - pad * 2 - h * mapScale) / 2];
    mapBase = document.createElement('canvas'); mapBase.width = c.width; mapBase.height = c.height;
    const x = mapBase.getContext('2d'); x.lineJoin = 'round';
    const trace = () => { x.beginPath(); for (let i = 0; i < N; i += 2) { const s = samples[i], px = s.p.x * mapScale + mapOff[0], pz = s.p.z * mapScale + mapOff[1]; i ? x.lineTo(px, pz) : x.moveTo(px, pz); } x.closePath(); x.stroke(); };
    x.lineWidth = 7; x.strokeStyle = 'rgba(10,12,16,.75)'; trace(); x.lineWidth = 3.5; x.strokeStyle = 'rgba(255,255,255,.92)'; trace();
    if (TRACK.crossover) {   // where the track crosses itself, the bridge is drawn again on top, so you can see which road goes over
        const i0 = T.indexAt(TRACK.crossover.over[0] - 30), i1 = T.indexAt(TRACK.crossover.over[1] + 30);
        const part = () => { x.beginPath(); for (let i = i0; i <= i1; i++) { const s = samples[i], px = s.p.x * mapScale + mapOff[0], pz = s.p.z * mapScale + mapOff[1]; i > i0 ? x.lineTo(px, pz) : x.moveTo(px, pz); } x.stroke(); };
        x.lineCap = 'butt'; x.lineWidth = 8; x.strokeStyle = 'rgb(10,12,16)'; part(); x.lineWidth = 3.5; x.strokeStyle = 'rgb(255,255,255)'; part();
    }
    const s0 = samples[0]; x.fillStyle = '#E10600'; x.save(); x.translate(s0.p.x * mapScale + mapOff[0], s0.p.z * mapScale + mapOff[1]); x.rotate(-s0.heading); x.fillRect(-1.5, -7, 3, 14); x.restore();   // the start line
    sizeMaps();
}
function drawMap() {
    const c = mapCtx.canvas, x = mapCtx;
    x.clearRect(0, 0, c.width, c.height); x.drawImage(mapBase, 0, 0);
    const dot = (r, col, size) => { x.fillStyle = col; x.beginPath(); x.arc(r.x * mapScale + mapOff[0], r.z * mapScale + mapOff[1], size, 0, Math.PI * 2); x.fill(); };
    if (pitMarks && pitMarks.visible) { const p = pathAt(PIT.d, PIT.side * 70, 0); x.fillStyle = '#0b0c0f'; x.fillRect(p.x * mapScale + mapOff[0] - 5, p.z * mapScale + mapOff[1] - 5, 10, 10); x.fillStyle = '#FFC400'; x.fillRect(p.x * mapScale + mapOff[0] - 3.5, p.z * mapScale + mapOff[1] - 3.5, 7, 7); }   // (the pit box: a yellow square beside the start line)
    rivals.forEach(r => { dot(r, '#0b0c0f', 5); dot(r, r.design.paint, 3.8); });
    if (ghost && ghost.holder.visible) dot({ x: ghost.holder.position.x, z: ghost.holder.position.z }, 'rgba(0,229,255,.8)', 5);
    for (let k = 0, n = net ? net.players : humans.length; k < n; k++) { const h = field[k]; if (h && h !== player) { dot(h, '#fff', 6.8); dot(h, '#00B4FF', 5); } }   // (two players, or a Wi-Fi race: the other drivers, in blue)
    dot(player, '#fff', 7.5); dot(player, '#E10600', 5.5);
}
// =====================================================================
//  THE POSITION TOWER (under the little map): the car ahead, you, and the car behind, each by its driver's name.
//  Every car has ONE card, made once for the race and never rebuilt. A card is moved with a transform (and faded with
//  opacity), so when two drivers swap places their cards slide past each other; a driver coming into the three slides
//  in from the edge, and one dropping out slides away. Nothing here makes the page work out its layout again.
//  The order is looked at ten times a second, and a change of place only counts once it has held for a quarter of a
//  second: two cars side by side, swapping the lead every frame, no longer make the cards (or your big "P2") flicker.
//  The same look also tells the rivals who is second behind you (see JEOPARDY in driveRival).
// =====================================================================
const TOWER_EVERY = 0.1, TOWER_HOLD = 0.25, TOWER_NUM_AT = 150;   // (ms: half of the cards' 0.3 s slide in style.css)
let tower = null;   // { el, rows: [{ el, num, slot, n }], order: [cars, leader first], since: when each pair first swapped, next }
function buildTower() {
    const cars = field, solo = mode !== 'race';
    cars.forEach((c, k) => { c.tk = k; });
    // (each seat has its own three cards on show, round its own driver: the same order, looked at from two places)
    each(s => {
        const el = ui.tower; el.textContent = ''; el.classList.toggle('solo', solo);
        s.rows = cars.map((c, k) => {
            const me = c === player, n = c.design.driver, row = document.createElement('div');
            row.className = 'tw-row' + (me ? ' me' : '');
            row.innerHTML = `${solo ? '' : '<i></i>'}<span class="tw-dot" style="background:${c.design.paint}"></span><span class="tw-n">${escapeHtml(me ? n : n.split(' ').pop())}</span>${me || c.isPlayer || k < netPeople() ? tagOf(k) : ''}`;
            if (!solo || me) el.appendChild(row);
            return { el: row, num: row.querySelector('i'), slot: null, n: 0 };
        });
    });
    tower = { order: solo ? humans.slice() : raceOrder(), since: new Float64Array(cars.length * cars.length), next: 0, due: false, calm: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) };
    if (race) race.chaser = race.chased = race.away = null;
    layoutTower();
}
// put each card in its place: slots 0 to 2 are on show; -1 and 3 are just off the top and the bottom, unseen
function layoutTower() {
    const W = tower, o = W.order;
    each(s => {
        const k0 = Math.max(0, Math.min(o.length - 3, o.indexOf(player) - 1));
        for (let i = 0; i < o.length; i++) {
            const row = s.rows[o[i].tk], slot = i < k0 ? -1 : i > k0 + 2 ? 3 : i - k0;
            const was = row.slot;
            if (row.slot !== slot) { row.slot = slot; row.el.style.setProperty('--s', slot); row.el.classList.toggle('on', slot >= 0 && slot <= 2); }
            // (a card that stays on show gets its new number halfway through the slide, as the two cards pass each other,
            // not the moment it starts to move; one coming in or going out, or with reduced motion, gets it at once)
            if (row.num && row.n !== i + 1) {
                row.n = i + 1;
                if (W.calm || was == null || was < 0 || was > 2 || slot < 0 || slot > 2) { row.num.textContent = row.n; row.numAt = 0; }
                else { row.numAt = performance.now() + TOWER_NUM_AT; W.due = true; }
            }
        }
    });
}
function orderTick() {
    const W = tower;
    if (W && W.due) { const now = performance.now(); W.due = false; for (const s of seats) for (const row of s.rows) if (row.numAt) { if (now >= row.numAt) { row.numAt = 0; row.num.textContent = row.n; } else W.due = true; } }
    if (!W || mode !== 'race' || race.t < W.next) return;
    W.next = race.t + TOWER_EVERY;
    const raw = raceOrder(), n = raw.length, o = W.order, now = race.t + 1, since = W.since;   // (+1: a time of 0 means "not swapped")
    for (let i = 0; i < n; i++) raw[i].rank = i;
    // (JEOPARDY: whoever leads, if that is one of you, is chased by the car in second place, if that is a rival)
    race.chased = raw[0].isPlayer && raw[0].finished == null ? raw[0] : null; race.chaser = race.chased && raw[1] && !raw[1].isPlayer ? raw[1] : null;
    // (BREAKAWAY, Hard only, the first minute: a rival leading the race with another rival behind it, and not one of you. See driveRival)
    race.away = rivAway && race.raceTime < rivAwayFor && !raw[0].isPlayer && raw[0].finished == null && raw[1] && !raw[1].isPlayer && humans.some(h => h.finished == null) ? raw[0] : null;
    // every pair that is the other way round from the cards: note when that began (or forget it, if it has ended)
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const key = o[i].tk * n + o[j].tk; if (o[j].rank < o[i].rank) { if (!since[key]) since[key] = now; } else since[key] = 0; }
    // ... and swap the neighbours whose change has held long enough (again and again: a car can lose several places at once)
    let changed = false;
    for (let pass = 0, moved = true; moved && pass < n; pass++) {
        moved = false;
        for (let i = 0; i < n - 1; i++) { const a = o[i], b = o[i + 1], key = a.tk * n + b.tk; if (since[key] && now - since[key] >= TOWER_HOLD) { o[i] = b; o[i + 1] = a; since[key] = 0; moved = changed = true; } }
    }
    if (changed) layoutTower();
}
let lastHud = '';
function hud() {
    const units = window.getUnits ? window.getUnits() : 'mph';
    const spd = Math.abs(player.v) * (units === 'mph' ? 2.23694 : 3.6), laps = raceLaps();
    const lapShown = Math.max(1, Math.min(laps, player.lap + 1));
    const pos = mode === 'race' && tower ? tower.order.indexOf(player) + 1 : 1;   // (the steadied order: see THE POSITION TOWER)
    const left = mode === 'race'
        ? `<div class="hud-pos"><b>P${pos}</b><span>/${field.length}</span></div><div class="hud-lap">LAP ${lapShown}/${laps}</div>${champ && champ.extreme ? '<div class="hud-x">🔥 EXTREME</div>' : ''}`
        : mode === 'quali' ? `<div class="hud-pos"><b>QUALI</b></div><div class="hud-lap">${player.lap < 0 ? 'DRIVE TO THE LINE' : 'FLYING LAP'}${quali && quali.tries ? ' · GO 2' : ''}</div>`
        : `<div class="hud-pos"><b>TIME</b></div><div class="hud-lap">TRIAL · LAP ${Math.max(1, player.lap + 1)}</div>`;
    // This lap's clock. It starts running at the green light (not when you first reach the line): in a race the first
    // lap is timed from there; in a time trial the clock starts again as you cross the line to begin your first timed lap.
    const fromGreen = player.lap < 0 || (mode === 'race' && player.lap === 0);
    const lapNow = mode === 'quali' && player.lap < 0 ? 0 : race.phase === 'go' && player.finished == null ? (fromGreen ? race.raceTime : race.raceTime - player.lapStart) : (race.phase === 'done' || player.finished != null) && player.lapTimes.length ? player.lapTimes[player.lapTimes.length - 1] : 0;   // (after the flag: your last lap stays up)
    // your best ever lap here, and the laps you have finished
    const done = player.lapTimes.slice(-3).map((t, i, a) => `<div class="hud-done">Lap ${player.lapTimes.length - a.length + i + 1} <b>${fmtTime(t)}</b></div>`).join('');
    const right = `<div class="hud-time">${fmtTenths(lapNow)}</div><div class="hud-best">Best ${fmtTime(multi() ? player.best : store('raceBest_' + TRACK.id, null))}</div>${mode === 'quali' && quali ? `<div class="hud-best pole">Pole ${fmtTime(Math.min(...quali.times.map(r => r.time ?? Infinity), quali.best ?? Infinity))}</div>` : ''}${done}`;
    const who = split ? `<div class="hud-who p${seat.i + 1}">PLAYER ${seat.i + 1}</div>` : '';   // (two players: whose half of the screen this is)
    const html = `<div class="hud-left">${who}${left}</div><div class="hud-right">${right}</div><div class="hud-speed"><b>${Math.round(spd)}</b><span>${units === 'mph' ? 'MPH' : 'KM/H'}</span></div>`;
    if (html !== lastHud) { ui.hud.innerHTML = html; lastHud = html; }
    // (two players, one home and one still racing: the seconds left for the one still racing)
    if (race.limit != null && player.finished == null) waitNote(`<b>⏱ ${Math.max(0, Math.ceil(race.limit - race.raceTime))}</b><span>seconds to reach the flag</span>`);
}
// the name of the corner coming up, shown small under the buttons at the top
function cornerNames() {
    if (!TRACK.corners || race.phase !== 'go' || player.v < 12) return;
    const d = samples[player.idx].d;
    for (const [at, name] of TRACK.corners) {
        const ahead = ((at - d) % trackLen + trackLen) % trackLen;
        if (ahead < 140 && player.cornerShown !== name) {
            player.cornerShown = name;
            const el = ui.corner; if (!el) return;
            el.textContent = name; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
        }
    }
}
let flashTimer = null;
// The big start countdown, near the top of the screen so it never covers your car. Each number arrives large and
// shrinks away; each one is a little smaller than the one before. A beep for each number, a higher one for GO.
function countdown(text, step) {
    for (const s of seats) {                                                           // (two players: each view has its own)
        let el = s.ui.count;
        if (!el) { el = s.ui.count = document.createElement('div'); if (!s.i) el.id = 'race-count'; el.className = 'race-count'; s.ui.flash.after(el); }
        el.textContent = text; el.classList.toggle('go', step === 4);
        el.style.setProperty('--start', [2.6, 2.2, 1.8, 1.9][step - 1]);
        el.classList.remove('run'); void el.offsetWidth; el.classList.add('run');      // restart the animation
    }
    if (soundOn && window.playSound && step === 4) window.playSound('lightsout');   // (the beeps on the way are the red lights' own: see frame)
}
function flash(text, ms = 1800) {
    const el = ui.flash; el.textContent = text; el.classList.add('show');
    clearTimeout(flashTimer); flashTimer = setTimeout(() => el.classList.remove('show'), ms);
}
// a bump you can hear: a soft thump (vol: how hard, 0 to 1; pan: which side it came from, -1 left to 1 right)
let lastBump = 0, lastScrape = 0, lastRadio = 0;
const seatPan = () => split && !splitStack && seat ? (seat.i ? 0.45 : -0.45) : 0;   // (two players side by side: each driver's sounds lean to that driver's half)
function bump(vol, pan = 0) {
    if (quiet()) return;
    const now = performance.now(); if (now - lastBump < 220) return; lastBump = now;
    if (soundOn && window.playSound) window.playSound('thud', { vol: Math.min(1, vol * 1.5), pan: pan + seatPan() });
}
// carbon fibre scraping along a wall or another car
function scrapeSound(vol, pan = 0) {
    if (quiet()) return;
    const now = performance.now(); if (now - lastScrape < 380) return; lastScrape = now;
    if (soundOn && window.playSound) window.playSound('scrape', { vol, pan: pan + seatPan() });
}
// THE TEAM RADIO: a click, a crackle and two short notes just before a message from the team comes up on the screen
// (the pit call, the lap board, the last lap, DRS all used up). There is never a voice: the words are on the screen.
function radio() {
    if (quiet()) return;
    const now = performance.now(); if (now - lastRadio < 1100) return; lastRadio = now;
    if (soundOn && window.playSound && race && !race.paused && !race.replay) window.playSound('radio');
}
// THE RACE'S SOUNDS (see soundfx.js): each driver has one RaceSound: the engine through its six gears, the turbo and the
// electric motor, tyres, kerbs, grass and gravel, wind, the rivals near by, the crowd. The engine recordings (Wikimedia
// Commons, see Credits) are layered in once they have loaded; until then, and on any device that can't load them, the
// engine is the made-up tone alone. Electric cars only ever have a tone.
let engine = null, soundOn = store('raceSound', true), engineOn = store('raceEngine', true);   // (Sound is everything; Engine is just the engine)
const SOUND_FILES = { v8: 'sounds/v8_loop.wav', v12: 'sounds/v12_loop.wav', high: 'sounds/high_loop.wav', roar: 'sounds/roar.wav' };
const soundBufs = {}; let soundsLoading = null;
function loadSounds(ctx) {
    if (soundsLoading) return soundsLoading;
    soundsLoading = Promise.all(Object.entries(SOUND_FILES).map(([k, url]) => fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej))).then(buf => { soundBufs[k] = buf; }).catch(() => {})));
    return soundsLoading;
}
function startEngine() {
    const ctx = window.getAudio && window.getAudio(); if (!ctx || engine || !soundOn || quiet()) return;
    const ev = player.stats.engine.sound === 0, kind = player.design.engine;
    let fx = null;
    // (two players: one shared mix. Each driver's sounds a little quieter, two rivals' voices each instead of three, and
    // side by side each driver's sounds lean towards that driver's half of the screen)
    try { fx = new RaceSound(ctx, window.audioOut(), { ev, kind, city: !!TRACK.tightWalls, pan: seatPan(), voices: split ? 2 : 3, level: split ? 0.8 : 1.05 }); } catch (e) { return; }
    engine = { ctx, ev, kind, fx, brakeAt: 0, braking: false };
    if (!ev) loadSounds(ctx).then(() => { if (engine && engine.fx === fx) fx.useRecordings(soundBufs); });
    if (weather) weather.startSound(ctx, soundOn);
}
// the roar as the lights go out
function startRoar() {
    if (!engine || !soundBufs.roar || engine.ev || !engineOn) return;
    const ctx = engine.ctx, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = soundBufs.roar; g.gain.value = 0.3; s.playbackRate.value = engine.kind === 'v8' ? 0.85 : 1;
    s.connect(g); g.connect(engine.fx.inside); s.start(); s.addEventListener('ended', () => { try { g.disconnect(); } catch (e) { /* gone */ } }, { once: true });
}
// how near the grandstands a car is: 1 right in front of one, fading to 0 about a hundred metres either side
function crowdNear(r) {
    const S = world && world.stands; if (!S || !S.length) return 0;
    const d = samples[r.idx].d; let best = 0;
    for (const st of S) { let g = Math.abs(d - st[0]) % trackLen; if (g > trackLen / 2) g = trackLen - g; const k = 1 - Math.max(0, g - st[2] / 2) / 110; if (k > best) best = k; }
    return best;
}
// tell this driver's sounds what the car is doing (about thirty times a second: the ear needs no more)
function updateEngine() {
    if (!engine || !engine.fx.due()) return;
    const r = player, gs = gearState(r), h = r.heading, sn = Math.sin(h), cs = Math.cos(h), pvx = cs * r.v, pvz = -sn * r.v, rv = [];
    for (const o of field) {
        if (o === r) continue;
        const dx = o.x - r.x, dz = o.z - r.z, dist = Math.hypot(dx, dz) || 0.01; if (dist > 90) continue;
        const ux = dx / dist, uz = dz / dist, ovx = Math.cos(o.heading) * o.v, ovz = -Math.sin(o.heading) * o.v;
        rv.push({ key: o, dist, side: (dx * sn + dz * cs) / dist, ahead: dx * cs - dz * sn, closing: -((ovx - pvx) * ux + (ovz - pvz) * uz), v: o.v, vmax: o.perf.vmax });
    }
    // the tyres. In a corner: how far past (or how near) their grip the car is. On the brakes: the first bite of a hard
    // stop at speed chirps, and then settles. (Only what you hear: the grip itself is never touched.)
    const hard = (r.brakeK || 0) > 0.85 && r.v > 25, now = engine.ctx.currentTime;
    if (hard && !engine.braking) engine.brakeAt = now; engine.braking = hard;
    const lock = hard ? Math.min(1, (r.v - 25) / 30) * (0.2 + 0.5 * Math.max(0, 1 - (now - engine.brakeAt) / 0.5)) : 0;
    const slip = r.sliding ? Math.min(1, 0.55 + ((r.latK || 0) - 1.6) * 0.5) : Math.max(0, Math.min(0.4, ((r.latK || 0) - 0.8) / 0.6));
    engine.fx.update({ v: r.v, vmax: r.perf.vmax, gear: gs.gear, rpm: 0.18 + gs.inGear * 0.78, gas: !!r.throttle, gasK: r.gasK || 0, brake: r.brakeK || 0, slip, lock,
        onKerb: !!(r.susp && Math.max(...r.susp.bumps) > 0.025), kerbHit: r.susp ? r.susp.kerbHit : 0, surface: r.onGrass ? (r.onGravel ? 'gravel' : 'grass') : 'road',
        cockpit: camMode === 3 && !r.cut, engineOn, soundOn, crowd: crowdNear(r), tunnel: tunnelNow, rivals: rv });
    if (r.susp) r.susp.kerbHit = 0;   // (the thump of climbing a kerb has been heard)
}
const startEngines = () => each(() => startEngine()), stopEngines = () => each(() => stopEngine());   // (two players: one each, in one shared mix)
// (stopping takes every part of the sound apart, so nothing is left behind from race to race)
function stopEngine() {
    if (weather) weather.stopSound();
    if (!engine) return;
    const e = engine; engine = null; e.fx.stop();
}

// =====================================================================
//  THE GRID FLYOVER (races only: a short aerial shot of the whole field, just before the lights)
// =====================================================================
// The camera starts high up ahead of pole, looking back at the grid; sweeps low over the lights gantry; glides down the line
// of cars; swings round your own car and settles exactly where your race camera sits. Only then do the lights start.
// Nothing drives while it plays (the race clock, the lights and the tape haven't begun), and a tap or a key skips it.
// The path is laid out along the road itself (metres along it, metres across, metres up), so it bends with the track
// and stays between the walls on every circuit, wherever your car is on the grid.
let GRID_CAM_TIME = 6; const GRID_CAM_GRACE = 0.35;    // seconds: the whole shot; how long before a tap can skip it (so the tap that started the race doesn't)
const gcA = new THREE.Vector3(), gcB = new THREE.Vector3(), gcEnd = new THREE.Vector3(), gcEndLook = new THREE.Vector3();
// a smooth curve through timed points [t, a, b, c] (it passes through every point, and comes gently to rest at the last)
function gridCurve(keys, t, out) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const k0 = keys[i], k1 = keys[i + 1], span = k1[0] - k0[0], u = Math.max(0, Math.min(1, (t - k0[0]) / span)), u2 = u * u, u3 = u2 * u;
    for (let c = 1; c <= 3; c++) {
        const slope = j => j === keys.length - 1 ? 0 : j === 0 ? (keys[1][c] - keys[0][c]) / (keys[1][0] - keys[0][0]) : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0]);
        out[c - 1] = (2 * u3 - 3 * u2 + 1) * k0[c] + (u3 - 2 * u2 + u) * span * slope(i) + (-2 * u3 + 3 * u2) * k1[c] + (u3 - u2) * span * slope(i + 1);
    }
    return out;
}
function startGridCam() {
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (mode !== 'race' || calm || window.__noGridCam || split || net) return;    // (a time trial goes straight to the lights; so do a device set to reduce motion, and a two-player race, whose screen is already split)
    const pole = Math.max(...rivals.map(r => r.d), player.d), last = Math.min(...rivals.map(r => r.d), player.d), pd = player.d, pl = player.lat;
    const side = pl > 0 ? -1 : 1, mid = (pole + last) / 2;             // the camera comes down the other column from yours
    const reach = Math.min(16, Math.max(0, pole - pd) + 4);            // (from near the front of the grid there is less of it to glide down)
    GRID_CAM_TIME = CARS > 11 ? 8 : 6;   // (twenty-two cars: the grid is twice as long, so the shot has two more seconds to glide down it)
    const L = GRID_CAM_TIME;
    race.phase = 'grid';
    race.grid = {
        t: 0, saveCam: camMode, hold: null,
        warm: 2,   // for its first two frames (still part of the pause while the circuit appears) every car is drawn in full, so none of them causes a stutter later, when the camera first comes close
        // [seconds, metres along the road (0 = the start line), metres across it, metres above it]
        // (it skims over the gantry's beam, whose top is 7.7 m up: passing under it, the dark beam filled the top of the picture)
        cam: [[0, pole + 48, 0, 14.5], [L * 0.25, 0, 0, 9.5], [L * 0.5, pd + reach, side * 1.3, 4.1], [L * 0.65, pd + 2, side * 3.3, 3.5], [L * 0.85, pd - 5.5, pl + side * 5, 3.6], [L, pd - 8.2, pl, 3.1]],
        // (the swing round your car starts a little sooner and looks a little ahead of it, so it turns at most about 90 degrees a second)
        look: [[0, mid + 8, 0, 0.6], [L * 0.25, Math.min(mid, pd + reach + 6), 0, 0.6], [L * 0.5, pd + 3, pl * 0.5, 0.7], [L * 0.65, pd + 0.8, pl, 0.7], [L * 0.85, pd + 1.6, pl, 0.65], [L, pd + 7, pl, 0.8]]
    };
    camMode = 0; applyCameraView();                                    // (seen from outside until it settles, whatever view you chose)
    world.lightMats.forEach(m => { m.emissiveIntensity = 0; });
    let hint = document.getElementById('race-skip'), veil = document.getElementById('race-veil');
    if (!hint) { hint = document.createElement('div'); hint.id = 'race-skip'; hint.className = 'race-skip'; hint.textContent = 'Tap to skip'; document.getElementById('race-flash').after(hint); }
    if (!veil) { veil = document.createElement('div'); veil.id = 'race-veil'; veil.className = 'race-veil'; document.getElementById('race-hud').before(veil); }
    veil.style.transition = 'none'; veil.style.opacity = 0;
    document.getElementById('race-stage').classList.add('grid-cam');
    placeGridCam(0);
    showWelcome();
}
// "Welcome to ...": while the camera sweeps over the grid, a card slides in at the bottom left with where in the world
// the circuit is; its little map starts wide and zooms in on the place. It slides away before the lights (see worldmap.js
// and .race-welcome in style.css). A tap that skips the flyover takes it away at once.
function showWelcome() {
    hideWelcome();
    const W = window.FFV && window.FFV.worldMap; if (!W || !W.has(TRACK.id)) return;
    const [x, y] = W.at(TRACK.id), vb = W.around(TRACK.id, 200, 140), Z = 2.2;
    const el = document.createElement('div'); el.id = 'race-welcome'; el.className = 'race-welcome';
    el.style.setProperty('--wx', x.toFixed(1) + 'px'); el.style.setProperty('--wy', y.toFixed(1) + 'px'); el.style.setProperty('--wz', Z);
    const kick = champ ? `${champ.extreme ? '🔥 Extreme · ' : ''}Welcome to round ${champ.round} of ${champ.of}` : 'Welcome to';
    const facts = [timeOfDay === 'night' ? 'A night race' : '', `${lapsChosen} lap${lapsChosen === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
    el.innerHTML = `<svg class="wm" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" aria-hidden="true"><g class="rw-zoom">${W.svg([0, 0, 800, 533]).replace(/^<svg[^>]*>|<\/svg>$/g, '')}<circle class="wm-pin" cx="${x}" cy="${y}" r="${(3.6 / Z).toFixed(2)}" stroke-width="${(1.2 / Z).toFixed(2)}"/></g><circle class="wm-ring" cx="${x}" cy="${y}" r="9"/></svg>`
        + `<div><span class="rw-kick">${kick}</span><h2>${TRACK.flag || ''} ${escapeHtml(TRACK.name)}</h2><p>${escapeHtml(W.where(TRACK.id))}<br>${facts}</p></div>`;
    document.getElementById('race-stage').appendChild(el);
}
function hideWelcome() { const el = document.getElementById('race-welcome'); if (el) el.remove(); }
// a point on the road's own map (along, across, up) as a place in the world; never through a wall, a roof or the ground
function gridPoint(v, out) {
    const f = ((v[0] / trackLen * N) % N + N) % N, i = Math.floor(f) % N, k = f - Math.floor(f), s = samples[i], s2 = samples[(i + 1) % N];   // (smoothly between the road's 2 m points)
    const lat = Math.max(-(s.wr + (s2.wr - s.wr) * k - 1.2), Math.min(s.wl + (s2.wl - s.wl) * k - 1.2, v[1])), p = pathAt(v[0], lat, 0);
    let h = Math.max(0.7, v[2]); if (s.roofed || s2.roofed) h = Math.min(h, (TRACK.tunnelHeight || 5.6) - 0.9);
    return out.set(p.x, p.y + h, p.z);
}
const gcV = [0, 0, 0];
function placeGridCam(dt) {
    const G = race.grid, t = Math.min(GRID_CAM_TIME, G.hold ?? G.t), r = player;
    // where your race camera will sit (the bonnet and cockpit views are reached from the close chase view, through a quick fade)
    const fx = Math.cos(r.heading), fz = -Math.sin(r.heading), [back, up, ahead] = G.saveCam === 0 ? [8.2, 3.1, 7] : [5.4, 1.9, 8];
    camPos.set(r.x - fx * back, r.y + up, r.z - fz * back); keepCameraInside(); gcEnd.copy(camPos);
    gcEndLook.set(r.x + fx * ahead, r.y + 0.8, r.z + fz * ahead);
    gridPoint(gridCurve(G.cam, t, gcV), gcA); gridPoint(gridCurve(G.look, t, gcV), gcB);
    // over the last part the path melts into that exact spot, so there is no jump when the race camera takes over
    let w = Math.max(0, Math.min(1, (t / GRID_CAM_TIME - 0.68) / 0.32)); w = w * w * w * (w * (w * 6 - 15) + 10);
    camPos.copy(gcA).lerp(gcEnd, w); camLook.copy(gcB).lerp(gcEndLook, w);
    camera.position.copy(camPos); camera.lookAt(camLook);
    const open = Math.min(1, t / (GRID_CAM_TIME * 0.5)); camera.fov = 50 + 10 * w + 6 * (1 - open) * (1 - open); camera.updateProjectionMatrix();   // a wide view of the whole grid at first
    const inside = G.saveCam >= 2, veil = document.getElementById('race-veil');
    if (veil) veil.style.opacity = inside ? Math.max(0, Math.min(1, (t - (GRID_CAM_TIME - 0.3)) / 0.26)).toFixed(2) : 0;
}
// the flyover is over (or was skipped): your own camera takes over and the lights begin, exactly as they always have
function endGridCam(leaving = false) {
    if (!race || !race.grid) return;
    const G = race.grid; race.grid = null; camMode = G.saveCam;
    hideWelcome();
    document.getElementById('race-stage').classList.remove('grid-cam');
    const veil = document.getElementById('race-veil');
    if (veil) { veil.style.transition = leaving || +veil.style.opacity === 0 ? 'none' : 'opacity .4s'; void veil.offsetWidth; veil.style.opacity = 0; }
    if (leaving) return;
    race.phase = 'lights'; race.t = 0;
    applyCameraView(); placeCamera(true);
}
// The circuit's pictures (textures) are still arriving while the flight begins, and each one costs a moment's work the
// first time it is drawn. Left alone, that moment comes whenever the camera first turns to face something new, as a
// stutter in the middle of the sweep. So during the high opening shot they are made ready, one or two a frame.
const TEX_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'clearcoatMap', 'alphaMap', 'emissiveMap', 'aoMap'];
function readyPictures(G, budget = 3) {
    if (G.t > GRID_CAM_TIME * 0.4) return;
    if (!G.pics || G.picsAt < G.t - 0.5) {   // (looked for again every half second: some arrive late)
        G.done = G.done || new Set(); G.pics = []; G.picsAt = G.t;
        scene.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) for (const k of TEX_SLOTS) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isCubeTexture && !G.done.has(t)) G.pics.push(t); } });
    }
    const t0 = performance.now();
    for (let i = G.pics.length - 1; i >= 0 && performance.now() - t0 < budget; i--) {
        const t = G.pics[i], im = t.image;
        if (!im || !(im.width > 0) || im.complete === false) continue;   // (not arrived yet)
        G.pics.splice(i, 1); G.done.add(t);
        try { renderer.initTexture(t); } catch (e) { /* made ready when it is first drawn instead */ }
    }
}
function skipGridCam() { if (race && race.grid && !race.paused && race.grid.t > GRID_CAM_GRACE) endGridCam(); }
function gridFrame(dt) {
    const G = race.grid, t0 = performance.now();
    // (the clock stands still through the warm-up frames and the one after, whose time step is the long warm-up itself,
    // so the slow first frames show one still picture instead of a jerk; and the very first time step can be below zero)
    if (G.hold == null && G.warm < 0) G.t += Math.max(0, dt);
    updateCars(dt);
    if (G.t >= GRID_CAM_TIME) endGridCam(); else placeGridCam(dt);
    updateEngine();
    followSun(camLook.x, camLook.z, player.y);          // (the shadows follow what the camera is looking at, not your car at the back)
    world.update(dt); updateEffects(dt); flagFrame(dt);
    hud(); drawMap();
    drawFrame();
    // (while the picture is still held, the pictures that have arrived are all made ready at once: one big one alone can take
    // 50 ms on a slow tablet, which would show as a jerk once the camera moves; after that, a few milliseconds a frame)
    if (G.warm >= 0) { G.warm--; readyPictures(G, 300); } else readyPictures(G);
    if (window.__bench) window.__bench.work.push(performance.now() - t0);
}

// =====================================================================
//  MAIN LOOP
// =====================================================================
// smoke when sliding, dust on the grass, speed lines, headlights
function updateEffects(dt, lead = true) {   // (lead: the first seat of the frame, which also moves the things everyone shares)
    const r = player, fwdX = Math.cos(r.heading), fwdZ = -Math.sin(r.heading), back = r.design.L * 0.32;
    if (lead) { elapsed += dt; efx.baseY = dmg.baseY = r.y; }
    r.puffT = (r.puffT || 0) + dt;
    if (r.puffT > 0.06 && race.phase !== 'lights') {
        r.puffT = 0;
        const kind = r.onGrass && r.v > 8 ? 'dust' : (r.sliding && r.v > 12) || (r.wear > 0.1 && r.v > 15 && Math.random() < 0.3) ? 'smoke' : null;   // (worn tyres leave a little smoke: looks only)
        if (kind) for (const side of [-1, 1]) efx.puff(r.x - fwdX * back + fwdZ * side * 0.8, r.z - fwdZ * back - fwdX * side * 0.8, kind, r.v * fwdX, r.v * fwdZ);
        // spray off the tyres in the rain, a powdery cloud in the snow: behind you and any rival close by
        if (lead && (weatherKind === 'rain' || weatherKind === 'snow')) for (const c of field) {
            if (c.v < 12 || !humans.some(h => Math.hypot(c.x - h.x, c.z - h.z) <= 45) || Math.random() > (c.isPlayer ? 0.9 : 0.5)) continue;
            const cx = Math.cos(c.heading), cz = -Math.sin(c.heading), cb = c.design.L * 0.45, sd = Math.random() < 0.5 ? -1 : 1;
            efx.puff(c.x - cx * cb + cz * sd * 0.75, c.z - cz * cb - cx * sd * 0.75, weatherKind === 'rain' ? 'spray' : 'powder', c.v * cx, c.v * cz);
        }
    }
    if (lead) { if (weather) weather.update(dt, camera.position, r.v * fwdX, r.v * fwdZ); efx.update(dt); dmg.update(dt); pfx.update(dt); }
    const live = splitNow();
    efx.drawSpeedLines(player.cut ? 0 : r.v / r.perf.vmax, !player.cut && (r.slip || r.boostOn), dt, live ? seatRect(seat) : null);   // (none from the trackside camera; two players: in this driver's own part of the screen)
    if (!live) efx.lensDrops(dt, weatherKind === 'rain' && camMode < 2);
    carLamps(r, fwdX, fwdZ);
    // (the words above the speed: DRS OPEN while the flap is open, with TOW when a car in front is helping; otherwise SLIPSTREAM)
    // (and with a pit stop overdue, before either: a tyre that has turned red, and how much top speed the worn tyres have cost)
    const wornBy = r.wear > 0 && r.finished == null && race.phase === 'go' ? Math.round((1 - wearK(r.wear)) * 100) : -1;
    const slipKey = wornBy >= 0 ? (wornBy === ui.slipWorn ? ui.slipKey : `WORN TYRES${wornBy ? `: TOP SPEED DOWN ${wornBy}%` : ''}`) : r.boostOn ? (r.tow > 0.05 ? 'DRS OPEN + TOW' : 'DRS OPEN') : r.slip ? 'SLIPSTREAM' : '';
    if (slipKey !== ui.slipKey) { ui.slipKey = slipKey; if (slipKey) { if (wornBy >= 0) ui.slip.innerHTML = `<i class="tyre" aria-hidden="true"></i><b>WORN TYRES</b>${wornBy ? `<span>TOP SPEED DOWN ${wornBy}%</span>` : ''}`; else ui.slip.textContent = slipKey; } ui.slip.classList.toggle('show', !!slipKey); ui.slip.classList.toggle('drs', wornBy < 0 && !!r.boostOn); ui.slip.classList.toggle('worn', wornBy >= 0); }
    ui.slipWorn = wornBy;   // (the words are only made again when the number changes: no new string every frame)
}
// keep the shadow area centred on the player, and the sky around the camera
function followSun(x = player.x, z = player.z, y = player.y) {
    const d = sun.userData.dir;
    sun.position.set(x + d.x * 200, y + d.y * 200, z + d.z * 200); sun.target.position.set(x, y, z); sun.target.updateMatrixWorld();
    sky.position.copy(camera.position);
}
// 'auto' quality: if the frame rate stays low for a few seconds, step down a level
let fpsTime = 0, fpsFrames = 0;
function watchFrameRate(dt) {
    if (qualitySetting !== 'auto' || race.phase !== 'go') return;
    fpsTime += dt; fpsFrames++;
    if (fpsTime < 4) return;
    const fps = fpsFrames / fpsTime; fpsTime = 0; fpsFrames = 0;
    if (fps < 42 && quality !== 'low') {
        applyQuality(quality === 'high' ? 'medium' : 'low'); if (!split) storeSet('autoLevel', quality);   // (remembered, so the next visit starts here; not from a two-player race, which is harder work than a race on your own)
        flash('Graphics set to ' + SC.QUALITY[quality].label + ' for smoother racing', 2200);
        fpsTime = -3;   // (a few seconds' grace: the change itself causes a short pause, which mustn't count)
    }
}
function frame(now) {
    raf = requestAnimationFrame(frame);
    renderer.info.reset();   // (counted over the whole frame: shadows, reflections and the picture itself)
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0) * (window.__timeScale || 1), t0 = performance.now(); if (window.__bench) window.__bench.gap.push(now - lastT);   // (__timeScale: testing only, a test lap in less time; the driving still runs in the same small steps)
    frameMs = now - lastT || 0; lastT = now;
    if (net) net.tick(dt, now);   // (a Wi-Fi race: what has arrived from the other device, and whether it is still there)
    if (!raf) return;        // (the other device has gone, and the race has been left)
    if (window.__mapView && T) { mapFrame(); return; }   // (testing: the whole circuit from above, with the OpenStreetMap outline drawn over it)
    readPads(); stickTick(dt / (window.__timeScale || 1));
    if (!race || race.paused || race.phase === 'qintro' || race.phase === 'qdone' || race.phase === 'wait') { if (sky) sky.position.copy(camera.position); drawFrame(); return; }   // (paused, or reading a qualifying panel: a still picture)
    if (race.replay) { use((race.star || humans[0]).seat); replayFrame(dt); use(seats[0]); return; }   // (the replay follows the driver who did best)
    if (race.podium) { podiumFrame(dt); return; }
    if (race.phase === 'grid') { gridFrame(dt); return; }   // (the flyover: nothing drives, and no clock runs, until it is over)
    race.t += dt;
    if (race.podiumAt != null && race.t >= race.podiumAt) { startPodium(); podiumFrame(dt); return; }
    if (race.phase === 'lights') {
        // the gantry lights come on one by one while the countdown runs: 3, 2, 1, GO!
        // (all five are on by 3.5 seconds, each with a beep, and they go out together at 4)
        const lit = Math.min(5, Math.floor(race.t / 0.7));
        if (lit !== race.lit) { race.lit = lit; if (lit > 0 && soundOn && window.playSound) window.playSound('light'); }
        world.lightMats.forEach((m, i) => { m.emissiveIntensity = i < lit ? 4 : 0; });
        const step = Math.floor(race.t);                    // 1 = "3", 2 = "2", 3 = "1", 4 = GO
        if (step >= 1 && step <= 3 && step !== race.countShown) { race.countShown = step; countdown(String(4 - step), step); }
        if (race.t > 4.0) {
            race.phase = 'go'; world.lightMats.forEach(m => { m.emissiveIntensity = 0; }); countdown('GO!', 4); startRoar();
            for (const r of field) r.lapStart = race.raceTime;
        }
    }
    // fixed small steps keep the driving stable (the race clock ticks with them, so lap times are right to a hundredth of a second)
    orderTick();
    const steps = Math.ceil(dt / 0.01), h = dt / steps, timed = race.phase === 'go' || race.phase === 'done';
    // (two players: each driver's car is moved once in each step, on that driver's own seat, and never again when the
    // picture is drawn twice)
    if (joining()) {
        // (joining a Wi-Fi race: only your own car is driven here, in steps the host can repeat exactly; the other cars are
        // put where the host says they are, and the host does the timing and the finish. The bumps are the host's to
        // decide too, but your own car's are worked out here as well, at once, so it never drives into the back of a
        // car and then has to be pulled out again: the host's answer a moment later is nearly always the same.)
        if (timed) race.raceTime += dt;
        net.driveOwn(dt); net.placeOthers(dt); collisions(dt);
    } else {
        if (net) net.driveFriend(dt);   // (each friend's car: by the steering and pedals their device has sent)
        for (let i = 0; i < steps; i++) { if (timed) race.raceTime += h; for (const s of seats) { if (s.remote) continue; use(s); drivePlayer(h); } rivals.forEach(r => driveRival(r, h)); collisions(h); }
        if (net) net.afterStep();       // (and where every car is now goes back to them)
    }
    use(seats[0]);
    if (race.limit != null && race.phase === 'go' && race.raceTime >= race.limit && !joining()) finishRace();   // (two players: the second driver has run out of time)
    if (race.closing) closeTick(Math.min(FF_BUDGET * 2, Math.max(FF_BUDGET, frameMs * 0.25)));   // (the finishing order: a little more of it in each frame, a quarter of a slow frame at most. See closeRace)
    // the replay tape: every car, ten times a second, from the start until a few seconds after you finish
    if (mode === 'race' && (race.phase === 'go' || race.phase === 'done') && (race.tapeEnd == null || race.raceTime < race.tapeEnd)) {
        race.tapeT = (race.tapeT || 0) + dt;
        if (race.tapeT >= 0.1) { race.tapeT -= 0.1; const cars = field, f = new Float32Array(cars.length * TAPE_W); cars.forEach((c, k) => f.set([c.x, c.z, c.heading, c.steer, c.v, c.idx, takeLamp(c), c.boostOn ? 1 : 0], k * TAPE_W)); race.tape.push(f); race.tapeTimes.push(race.raceTime); }   // (with the exact moment of each sample: frames don't land exactly on the tenths, and playing them back as if they did made the cars judder; the place on the lap, so a car on a bridge stays on it; and the brake light)
    }
    // every lap you drive is recorded (twenty times a second), in case it turns out to be your best: then it is your ghost
    if (!multi() && race.phase === 'go' && player.lap >= 0) {
        race.recT = (race.recT || 0) + dt;
        while (race.recT >= 0.05) { if (player.recording.length < 9000) player.recording.push(player.y ? [+player.x.toFixed(2), +player.z.toFixed(2), +player.heading.toFixed(3), +player.y.toFixed(2)] : [+player.x.toFixed(2), +player.z.toFixed(2), +player.heading.toFixed(3)]); race.recT -= 0.05; }
    }
    if (mode === 'trial' && race.phase === 'go') updateGhost();
    each(() => { if (player.pit) pitFrame(); });
    if (mode === 'quali') { if (race.phase !== 'go') return; updateGhost(); }   // (your flying lap has just ended: the grid's table is up)
    updateCars(dt);
    // each driver's own camera, sounds, dials and messages (the things everyone shares are done with the first seat)
    seats.forEach((s, k) => {
        if (s.remote) return;   // (the friend has their own screen)
        use(s);
        winCut();
        if (!player.cut || !cutFrame(dt)) placeCamera(false, dt);   // (a winner's finish is shown from the trackside camera by the flag)
        updateEngine(); feel();
        if (!k) flagFrame(dt);
        followSun(); tunnelLight(dt);
        if (!k) { world.update(dt); watchFrameRate(dt); }
        updateEffects(dt, !k);
        hud(); showBoosts(); pitHint(); drawMap(); cornerNames();
    });
    use(seats[0]);
    drawFrame();
    if (window.__bench) window.__bench.work.push(performance.now() - t0);   // (testing: how long this frame's work took)
}

// =====================================================================
//  CONTROLS (touch buttons with pointer events, keyboard, optional tilt)
// =====================================================================
// When the tablet goes to another app or the screen turns off, the race pauses and every sound stops (otherwise the
// engine would carry on droning in the background)
function onHidden() {
    if (!document.hidden && joining() && race) { net.away(false); if (!race.hostPaused) startEngines(); }
    if (!document.hidden || !race) return;
    clearInput();
    if (joining()) { stopEngines(); net.away(true); return; }   // (the host carries on: the computer drives your car until you are back)
    if (race.closing) closeTick(null);   // (put away in the moment between the flag and the results: they are finished at once, so a championship race is never lost)
    if (race.phase !== 'done' && race.phase !== 'qintro' && race.phase !== 'qdone' && race.phase !== 'wait' && !race.paused) togglePause(); else stopEngines();
}
// The keys. On your own: the arrows or W A S D, Space to brake, B to boost, C for the camera. Two players sharing a
// keyboard: the arrows (with Space, B and C) are player 1's; W A S D are player 2's, with Shift to boost and Q for the camera.
const KEYS1 = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake', Space: 'brake' }, KEYS2 = { KeyA: 'left', KeyD: 'right', KeyW: 'gas', KeyS: 'brake' };
const keyFor = code => KEYS1[code] ? [seats[0], KEYS1[code]] : KEYS2[code] ? [split ? seats[1] : seats[0], KEYS2[code]] : null;
const WHEEL_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };   // (the pit stop's four wheels)
function onKeyDown(e) {
    if (!isRacing()) return;
    if (race && race.grid && !e.repeat && e.code !== 'Escape' && e.code !== 'KeyC' && e.key !== 'GoBack') skipGridCam();
    const two = race && split ? seats[1] : null, shift = e.code === 'ShiftLeft' || e.code === 'ShiftRight';
    // (player 2's pit stop, on the keys: W A S D moves the ring round the wheels and Shift presses)
    if (two && two.player && two.player.pit && (KEYS2[e.code] || shift)) { if (!e.repeat) as(two, () => shift ? pitPick() : pitMove({ KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' }[e.code])); e.preventDefault(); return; }
    if (race && player && player.pit && e.code in WHEEL_KEYS) { if (!e.repeat) pitTap(WHEEL_KEYS[e.code]); e.preventDefault(); return; }
    const k = keyFor(e.code); if (k) { k[0].input[k[1]] = true; k[0].padNow = false; e.preventDefault(); getAudioStart(); }
    if (e.code === 'KeyB' && !e.repeat) useBoost();          // (B for boost: Space is already the brake)
    if (two && shift && !e.repeat) as(two, useBoost);
    if (e.code === 'KeyC') nextCamera(); if (two && e.code === 'KeyQ') as(two, nextCamera);
    if (e.code === 'Escape' || e.key === 'GoBack') togglePause(true);   // (GoBack: a TV remote's Back button, as the TV app passes it on. It pauses; pressed again it carries on)
}

// =====================================================================
//  GAME CONTROLLERS (see gamepad.js, which finds them and reads their buttons)
//  Driving: the right trigger is GO and the left trigger is BRAKE, each as far as it is squeezed (the shoulder buttons
//  above them do the same, all or nothing); the left stick or the D-pad steers; cross (or square) fires a boost;
//  triangle changes the camera; options pauses, and options or circle carries on.
//  On your own, either controller drives. Two players: controller 1 is player 1's and controller 2 is player 2's.
//  While a panel is up (paused, the results) the controller works the panel's buttons instead: gamepad.js does that.
// =====================================================================
function readPads() {
    const G = window.FFVPad; if (!G) return;
    G.poll();
    for (const s of seats) {
        if (s.remote) continue;
        let steer = 0, gas = 0, brake = 0;
        for (const k of split ? [s.i] : [0, 1]) {
            const v = G.read(k); if (!v) continue;
            if (Math.abs(v.steer) > Math.abs(steer)) steer = v.steer; gas = Math.max(gas, v.gas); brake = Math.max(brake, v.brake);
            if (v.steer || v.gas || v.brake) { s.pads.add(k); s.padNow = true; if (!G.inUse) G.use(); }   // (a controller is driving: the touch buttons step aside)
        }
        s.input.steer = steer; s.input.gasA = gas; s.input.brakeA = brake;
        if (gas > 0.1) getAudioStart();
    }
}
// a button on controller k. true: the race has used it (so the menus' ring must not)
function onPad(k, name) {
    if (!race) return false;
    const s = split ? seats[k] : seats[0]; if (!s) return true;
    if (name === 'pause') { togglePause(); return true; }
    const panel = race.paused || race.menuUp || race.phase === 'qintro' || race.phase === 'qdone' || race.replay || !document.getElementById('race-result').hidden;
    if (panel) {
        if (name !== 'back') return false;                     // (the panel's own buttons: the ring moves and presses them)
        if (race.paused || race.menuUp) togglePause(); else if (race.replay) togglePause(true);   // circle: carry on racing, or close the replay (the results' Menu is a button: no leaving by accident)
        return true;
    }
    s.pads.add(k); if (!s.padNow) { s.padNow = true; }
    if (race.grid) { if (name === 'camera') nextCamera(); else skipGridCam(); return true; }
    as(s, () => {
        const move = name === 'up' || name === 'down' || name === 'left' || name === 'right';
        if (player.pit) { if (name === 'ok' || name === 'square') pitPick(); else if (move) pitMove(name); return; }   // (the wheel-changing game)
        if (name === 'ok' || name === 'square') { getAudioStart(); useBoost(); }
        else if (name === 'camera') nextCamera();
    });
    return true;
}
// a controller has been unplugged (or its battery has run out): if it was driving, the race waits
function onPadLost(k) {
    if (!race) return;
    const s = seats.find(o => o.pads.has(k)); if (!s) return;
    s.pads.delete(k); s.padNow = s.pads.size > 0; Object.assign(s.input, { steer: 0, gasA: 0, brakeA: 0 });
    if (race.paused || !['lights', 'go', 'grid'].includes(race.phase)) return;
    togglePause();
    const note = document.getElementById('race-pause-lost'); if (note) { note.textContent = `Controller ${k + 1} has come unplugged. Plug it in again (or switch it on), then carry on.`; note.hidden = false; }
}
// a short, gentle shake of the controller driving a seat (a wall, a bump, a kerb), if it can and Settings allows it
function shake(s, strong, weak, ms) { const G = window.FFVPad; if (G && s && s.padNow && race && !race.paused) for (const k of s.pads) G.rumble(k, strong, weak, ms); }
function feel() {
    if (!seat.padNow || race.phase !== 'go' || player.pit || player.finished != null) return;
    const r = player; if (r.susp && Math.abs(r.v) > 10 && Math.max(...r.susp.bumps) > 0.025) shake(seat, 0, 0.2 + Math.min(0.15, Math.abs(r.v) / 400), 70);   // (kerbs: a light buzz)
}
// what the controller's buttons do, drawn as plain shapes, for the pause box
function padHints() {
    const el = document.getElementById('race-pause-pad'), G = window.FFVPad; if (!el || !G) return;
    const g = G.glyph;
    el.innerHTML = `<span>${g('gas')} Go</span><span>${g('brake')} Brake</span><span>${g('stick')} Steer</span><span>${g('ok')} DRS</span><span>${g('camera')} Camera</span><span>${g('pause')} or ${g('back')} Keep racing</span>`;
}
// The buttons on the racing screen are part of the page for good, so their listeners are added once (bindControls).
// The listeners on the window and the document only matter while the racing screen is up: they are added as a race
// starts and all taken away together on leaving it (one AbortController), so nothing of a race is left behind.
let live = null;
function listen() {
    if (live) return;
    live = new AbortController(); const o = { signal: live.signal };
    document.addEventListener('visibilitychange', onHidden, o);
    window.addEventListener('keydown', onKeyDown, o);
    window.addEventListener('keyup', e => { const k = keyFor(e.code); if (k) k[0].input[k[1]] = false; }, o);
    window.addEventListener('blur', () => { clearInput(); }, o);
    // (the screen turned round mid-drag: where the thumb landed means nothing now, so the stick lets go; touch it again)
    window.addEventListener('orientationchange', () => stickLetGo(), o);
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => stickLetGo(), o);
    if (window.FFVPad) { window.FFVPad.onRace = onPad; window.FFVPad.onLost = onPadLost; }
}
function unlisten() {
    if (live) { live.abort(); live = null; }
    if (tiltOn) { window.removeEventListener('deviceorientation', tiltHandler); tiltOn = false; const b = document.getElementById('race-tilt'); if (b) b.classList.remove('active'); }
    if (window.FFVPad) window.FFVPad.onRace = window.FFVPad.onLost = null;
    clearInput(); for (const s of allSeats) { s.input.tilt = 0; s.pads.clear(); s.padNow = false; }
}
function bindControls() {
    document.querySelectorAll('[data-pad]').forEach(btn => {
        const key = btn.dataset.pad;
        const mine = allSeats[0];   // (the touch buttons are the first driver's)
        const on = e => { e.preventDefault(); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); mine.input[key] = true; mine.padNow = false; btn.classList.add('down'); getAudioStart(); };
        const off = e => { e.preventDefault(); mine.input[key] = false; btn.classList.remove('down'); };
        btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
        btn.addEventListener('contextmenu', e => e.preventDefault());
    });
    bindStick();
    // DRS: it fires the moment the thumb lands
    const boost = document.getElementById('race-boost');
    if (boost) { boost.addEventListener('pointerdown', e => { e.preventDefault(); as(allSeats[0], useBoost); }); boost.addEventListener('contextmenu', e => e.preventDefault()); }
    // a tap anywhere on the picture skips the grid flyover (the buttons along the top still do their own jobs)
    document.getElementById('race-stage').addEventListener('pointerdown', e => { if (race && race.grid && !e.target.closest('.race-top, .race-panel')) skipGridCam(); });
}
// THE THUMB STICK (touch screens; Settings: Steering: Buttons or Stick, kept as ffv_steer2; Buttons unless picked). Touch anywhere in the left
// zone: the base appears under the thumb and the knob follows it. How far the thumb is to the left or right of where it
// landed is how much steering you get: nothing in a small dead zone in the middle (STICK_DEAD), then gently at first
// (STICK_CURVE) up to full lock at the rim. Dragged past the rim, the base follows the thumb, so full lock the other way
// is never far off. Letting go centres it over about a tenth of a second. It is only ever the first driver's.
const STICK_DEAD = 0.1, STICK_CURVE = 1.5, STICK_BACK = 14;
let stick = null;   // { zone, id (the finger holding it), ox, oy (where the base is), R (the rim), val }
const steerMode = () => store('steer2', null) === 'stick' ? 'stick' : 'buttons';   // the arrows unless Settings picks the stick
function stickShape(x) { const a = Math.abs(x); return a <= STICK_DEAD ? 0 : Math.sign(x) * Math.pow((Math.min(1, a) - STICK_DEAD) / (1 - STICK_DEAD), STICK_CURVE); }
function stickLetGo() {
    if (!stick || stick.id == null) return;
    try { stick.zone.releasePointerCapture(stick.id); } catch (e) { /* already gone */ }
    stick.id = null; stick.val = 0; stick.zone.classList.remove('held'); stick.zone.style.setProperty('--kx', '0px'); stick.zone.style.setProperty('--ky', '0px');
}
function bindStick() {
    const zone = document.getElementById('race-stick'); if (!zone) return;
    stick = { zone, id: null, ox: 0, oy: 0, R: 50, val: 0 };
    const mine = allSeats[0], base = zone.querySelector('.stick-base');
    const put = () => { const b = zone.getBoundingClientRect(); zone.style.setProperty('--bx', (stick.ox - b.left - base.offsetWidth / 2) + 'px'); zone.style.setProperty('--by', (stick.oy - b.top - base.offsetHeight / 2) + 'px'); };
    const move = e => {
        let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const R = stick.R;
        if (Math.abs(dx) > R) { stick.ox += dx - Math.sign(dx) * R; dx = Math.sign(dx) * R; put(); }   // (past the rim: the base comes along)
        const len = Math.hypot(dx, dy), k = len > R ? R / len : 1;
        zone.style.setProperty('--kx', (dx * k).toFixed(1) + 'px'); zone.style.setProperty('--ky', (dy * k).toFixed(1) + 'px');
        stick.val = -stickShape(dx / R);   // (left is 1, as with a controller's stick)
    };
    zone.addEventListener('pointerdown', e => {
        if (stick.id != null || (race && race.grid)) return;   // (one thumb at a time; and a tap during the grid flyover only skips it)
        e.preventDefault(); stick.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
        const half = base.offsetWidth / 2, b = zone.getBoundingClientRect(); stick.R = half * 0.62;
        stick.ox = Math.max(b.left + half + 4, Math.min(b.right - half, e.clientX)); stick.oy = Math.max(b.top + half, Math.min(b.bottom - half - 4, e.clientY));
        zone.classList.add('held'); put(); move(e); mine.padNow = false; getAudioStart();
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === stick.id) { e.preventDefault(); move(e); } });
    const up = e => { if (e.pointerId === stick.id) { e.preventDefault(); stickLetGo(); } };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, up);
    zone.addEventListener('contextmenu', e => e.preventDefault());
}
// each frame: what the stick says goes to the first driver's controls (held: at once; let go: easing back to the middle)
function stickTick(dt) {
    if (!stick) return; const inp = allSeats[0].input;
    if (stick.id != null) inp.stick = stick.val; else if (inp.stick) { inp.stick *= Math.max(0, 1 - dt * STICK_BACK); if (Math.abs(inp.stick) < 0.02) inp.stick = 0; }
}
let tiltOn = false;
function getAudioStart() { if (race && !race.paused && !race.replay && !race.podium && seats.some(s => !s.remote && !(s === seat ? engine : s.engine))) startEngines(); }   // (not while paused or watching a replay)
function tiltHandler(e) { if (e.gamma == null) return; const landscape = Math.abs(window.orientation || 0) === 90 || innerWidth > innerHeight; const raw = landscape ? e.beta * (window.orientation === -90 ? -1 : 1) : e.gamma; allSeats[0].input.tilt = -Math.max(-1, Math.min(1, raw / 25)); }
async function toggleTilt() {
    if (!tiltOn) {
        try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const p = await DeviceOrientationEvent.requestPermission(); if (p !== 'granted') return; } } catch (e) { return; }
        window.addEventListener('deviceorientation', tiltHandler); tiltOn = true; flash('Tilt steering on');
    } else { window.removeEventListener('deviceorientation', tiltHandler); allSeats[0].input.tilt = 0; tiltOn = false; flash('Tilt steering off'); }
    document.getElementById('race-tilt').classList.toggle('active', tiltOn);
}
const isRacing = () => !document.getElementById('race-stage').hidden;
// the pause box's words in a Wi-Fi race (in every other race they are as they always were: see showStage)
function pauseBox() {
    const box = document.getElementById('race-pause-panel'), h = box.querySelector('h2'), note = document.getElementById('race-pause-note'), keep = box.querySelector('[data-race="resume"]'), quit = box.querySelector('[data-race="menu"]');
    const byHost = !!(race && race.hostPaused), up = !!(race && (race.paused || race.menuUp));
    h.textContent = !net ? 'Paused' : byHost ? 'Paused by the host' : joining() ? 'Still racing!' : 'Paused';
    if (net) {
        box.hidden = !up;
        note.hidden = false; note.textContent = byHost ? `The host has paused the race for ${net.players > 2 ? 'all' : 'both'} of you. It carries on when they are ready.` : joining() ? 'Only the host can pause a Wi-Fi race. Your car is still out on the track!' : `The race is paused for ${net.players > 2 ? 'all' : 'both'} of you.`;
        keep.hidden = byHost; quit.textContent = 'Leave the race';
    } else keep.hidden = false;
}
function togglePause(back = false) {
    if (!race) return;
    if (race.phase === 'done') {
        if (!back) return;   // (the Back button after the finish: out of a replay, then back to the menu)
        if (race.replay) { stopReplay(); document.getElementById('race-result').hidden = false; }
        else if (race.podium || !document.getElementById('race-result').hidden) showMenu();
        return;
    }
    if (race.phase === 'qintro' || race.phase === 'qdone') { if (back) showMenu(); return; }   // (a qualifying panel is up: Back leaves; there is nothing to pause)
    // A Wi-Fi race: only the host can stop the race, and it stops for both. On the joiner's device the button brings
    // up the same box with the race still going behind it (it says so), so that there is always a way to leave.
    if (joining()) { if (race.hostPaused) return; race.menuUp = !race.menuUp; pauseBox(); return; }
    race.paused = !race.paused; if (net) { net.paused(race.paused); pauseBox(); }
    if (race.paused) padHints(); else { const lost = document.getElementById('race-pause-lost'); if (lost) lost.hidden = true; }
    document.getElementById('race-pause-panel').hidden = !race.paused;
    if (race.paused) stopEngines(); else startEngines();   // the engine comes back when you carry on racing
}

// =====================================================================
//  MENU AND SCREEN
// =====================================================================
function showStage() {
    document.getElementById('race-stage').hidden = false;
    document.getElementById('race-result').hidden = true;
    document.getElementById('race-pause-panel').hidden = true;
    // (in a championship, leaving a race part-way doesn't lose the season: the pause box says so)
    const note = document.getElementById('race-pause-note'), quit = document.querySelector('#race-pause-panel [data-race="menu"]');
    if (note) { note.hidden = !champ; note.textContent = mode === 'quali' ? 'Your season is saved. If you quit now, qualifying starts again next time.' : gridOrder ? 'Your season and your place on the grid are saved. If you quit now, this race starts again from the grid next time.' : 'Your season is saved. If you quit now, this race starts again from the grid next time.'; }
    if (quit) quit.textContent = champ ? 'Save and quit' : 'Quit to menu';
    const skip = document.getElementById('race-qskip'); if (skip) { skip.hidden = mode !== 'quali'; skip.textContent = 'Skip qualifying'; }
    const keep = document.querySelector('#race-pause-panel [data-race="resume"]'); if (keep) keep.textContent = mode === 'quali' ? 'Keep driving' : 'Keep racing';
    pauseBox();
    const st = document.getElementById('race-stage'); st.classList.toggle('quali-on', mode === 'quali');
    st.classList.toggle('split', split); st.classList.toggle('stack', split && splitStack);   // (two players: the screen in two, side by side or one above the other)
    for (const s of allSeats) if (s.i) s.ui.view.hidden = !seats.includes(s) || !!s.remote;
    { const lost = document.getElementById('race-pause-lost'); if (lost) lost.hidden = true; }
    document.body.classList.add('racing'); listen();
    resize(); setupRace(); startEngines();
}
// back to the menus (app.js shows them)
function showMenu() {
    if (race && race.closing) closeTick(null);   // (leaving in the moment between the flag and the results: the race still counts)
    const finished = !!(race && race.phase === 'done');   // (leaving after the finish, or giving up part-way)
    if (window.stopLongSounds) window.stopLongSounds();
    stopEngines(); leavePodium(); endGridCam(true);
    each(() => { endCut(false); if (race) pitOver(); closePit(); ui.pitHint.hidden = true; waitNote(''); });
    race = null; quali = null; unlisten(); fitViews();
    // (a Wi-Fi race: the links are closed, and the second seat goes back to being a split-screen player's)
    if (net) { const n = net; net = null; pauseBox(); for (const s of allSeats.slice(1)) { const cam = store('raceCam2', 0); Object.assign(s, { remote: false, gone: false, away: false, auto: false, camMode: [0, 1, 2, 3].includes(cam) ? cam : 0 }); } n.left(finished); }
    document.getElementById('race-stage').hidden = true;
    document.body.classList.remove('racing');
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    if (onExit) onExit(finished);
}
function resize() {
    if (!renderer) return;
    const el = document.getElementById('race-canvas-wrap'), w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    size.w = w; size.h = h; renderer.setSize(w, h, false); fitViews();
}
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function loadCircuit(c) {
    if (world && TRACK === c && world.builtFor === quality && world.cars === CARS) return;   // (built again if the quality setting has changed since: the Blender-made buildings come at three levels of detail; and if the number of cars has: the grid's boxes are painted on the road)
    if (world) { scene.remove(world.group); world.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { for (const k of ['map', 'alphaMap', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); }); }   // (every picture: the photo ones are copies made for this circuit, and going back to a circuit builds it afresh)
    tunnelNow = 0; TRACK = c; GRID = gridFor(c, CARS); T = buildTrackData(c); samples = T.samples; N = T.N; trackLen = T.trackLen; tvCams = null;
    world = buildTrack(scene); world.builtFor = quality; world.cars = CARS;
    PIT = pitLayout(T, c, CARS); pitMarks = buildPitMarks(T, PIT); pitMarks.visible = false; world.group.add(pitMarks);   // (the painted pit box: shown in races that have pit stops)
    flagPost = buildFlag(T, c, PIT.side); world.group.add(flagPost.group);   // (the marshal with the chequered flag: placed from the start line and the pit wall's side, see flag.js)
    setAtmosphere(c.theme);
    drawMapBase();
}
// sky, haze, sun direction and reflections for a circuit's theme
function setAtmosphere(theme) {
    // (the circuit's own sky, horizon, haze and light, for this weather: see backdrop.js)
    const th = look = BD.lookFor(TRACK, weatherLook(SC.lookFor(theme, timeOfDay), weatherKind)), low = quality === 'low';
    if (pfx) pfx.tone = timeOfDay === 'night' ? 0.42 : timeOfDay === 'sunset' ? 0.8 : 1;   // (tyre smoke is not lit by anything: darker at night)
    if (sky) { scene.remove(sky); sky.material.dispose(); }
    sky = BD.makeSky(th, low, () => { if (TRACK && TRACK.theme === theme && look === th) setAtmosphere(theme); }); scene.add(sky);   // (made again when its photo arrives)
    // distant scenery fades into exactly the colour of the bottom of the sky, so there is no edge where it ends
    const direct = !filmEffects();
    scene.background = th.haze.clone();
    scene.fog = new THREE.Fog(BD.fogColour(th, direct), th.fog[0], th.fog[1]);
    if (world.setLook) world.setLook(th, direct);
    if (scene.environment) { const rt = scene.environment.userData.target; if (rt) rt.dispose(); else scene.environment.dispose(); }   // (the whole render target, or it stays in memory each time)
    scene.environment = SC.makeEnvironment(renderer, th, low);
    scene.environmentIntensity = th.light.env;
    sun.intensity = th.light.sun; sun.color.set(th.light.sunColor); hemi.intensity = th.light.hemi;
    hemi.color.set(th.light.hemiSky); hemi.groundColor.set(th.light.hemiGround);
    SC.setTreeLight(th);
    renderer.toneMappingExposure = th.light.exposure;
    if (headlight) headlight.visible = carGlow.visible = timeOfDay === 'night' && !TRACK.floodlit;   // (a floodlit circuit needs no headlight)
    // glowing things (lamps, lit windows, tail lights) glow brighter in the dark
    world.group.traverse(o => { if (o.material) [].concat(o.material).forEach(m => {
        if (!m.emissive) return;
        if (m.userData.baseGlow === undefined) m.userData.baseGlow = m.emissiveIntensity;
        // lit windows only show at sunset and night; other lamps just glow brighter in the dark
        m.emissiveIntensity = m.emissiveMap ? th.glow * 1.4 : m.userData.baseGlow * (1 + th.glow * 2);
    }); });
    sun.userData.dir = new THREE.Vector3(...th.sun).normalize();
    for (const s of allSeats) { s.camera.far = th.fog[1] + 900; s.camera.updateProjectionMatrix(); }
    applyWeatherToGround(weatherKind);
    if (weather) { weather.set(weatherKind, SC.QUALITY[quality].density, timeOfDay === 'night'); if (engine) weather.startSound(engine.ctx, soundOn); }
}
// rain makes the road dark and shiny and the grass darker; snow covers the grass and sand, and leaves the road pale.
// Each photo material remembers how it started, so going back to sunny puts it back exactly.
function applyWeatherToGround(kind) {
    world.group.traverse(o => { if (o.userData.snowOnly) o.visible = kind === 'snow'; });
    // grandstand, pit and bridge roofs (and the city's rooftop units) are covered in snow
    world.group.traverse(o => { if (o.material) [].concat(o.material).forEach(m => {
        if (!m.userData.snowRoof) return;
        if (m.userData.roofColour === undefined) m.userData.roofColour = m.color.getHex();
        m.color.set(kind === 'snow' ? 0xeef2f7 : m.userData.roofColour);
    }); });
    // tyre marks are fainter on a snowy road (they'd look like heavy black tracks)
    scene.traverse(o => { if (o.material && o.material.userData && o.material.userData.roadMarks) o.material.opacity = kind === 'snow' ? 0.45 : 1; });
    world.group.traverse(o => { if (o.userData.cols) { o.geometry.attributes.color.array.set(kind === 'snow' ? o.userData.cols.snow : o.userData.cols.normal); o.geometry.attributes.color.needsUpdate = true; } });
    world.group.traverse(o => { if (o.material) [].concat(o.material).forEach(m => {
        const b = m.userData.base; if (!b) return;
        const road = m.userData.photo === 'asphalt_02', soft = m.userData.photo === 'leafy_grass' || m.userData.photo === 'coast_sand_01';
        m.map = b.map; m.color.set(b.color); m.roughness = b.rough; m.metalness = 0;
        if (kind === 'rain') {
            if (road) { m.color.multiplyScalar(0.62); m.roughness = 0.18; m.metalness = 0.25; }
            else { m.color.multiplyScalar(0.78); m.roughness = Math.min(b.rough, 0.7); }
        }
        if (kind === 'snow') {
            if (soft) { m.map = null; m.color.set(0xeef2f7); m.roughness = 0.92; }
            else if (road) { m.color.set(0xd6dbe2); m.roughness = 0.6; }
            else { m.color.lerp(new THREE.Color(0xffffff), 0.45); }
        }
        m.needsUpdate = true;
    }); });
}
// apply a quality level: sharpness and shadows
// TWO PLAYERS cost more (the scene is drawn twice), so a two-player race runs one level lower than the Graphics setting
// (High becomes Medium, Medium becomes Low; SPLIT_LEVEL), and a little less sharp (SPLIT_SHARP).
const SPLIT_LEVEL = { high: 'medium', medium: 'low', low: 'low' }, SPLIT_SHARP = 0.9;
const wantedQuality = () => { const q = qualitySetting === 'auto' ? autoQuality() : qualitySetting; return split && !window.__splitFull ? SPLIT_LEVEL[q] : q; };   // (__splitFull: testing only, two players at the full setting)
let qualityFor = null;                            // (how many players the quality was last set for)
function applyQuality(q) {
    qualityFor = split;
    if (probe && q !== quality) { probe.dispose(); probe = null; }   // (made again at the right size)
    const skyChanges = (q === 'low') !== (quality === 'low');
    quality = q; SC.setDetail(q !== 'low');
    if (pfx) pfx.setLevel(q === 'low' ? 0 : q === 'medium' ? 1 : 2);   // (the flying bits and tyre smoke: none on Low, fewer on Medium)
    const Q = SC.QUALITY[q];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Q.pixelRatio) * (split ? SPLIT_SHARP : 1));   // (two players: a touch less sharp, to pay for drawing the scene twice)
    const wantShadows = Q.shadows > 0;
    if (renderer.shadowMap.enabled !== wantShadows) { renderer.shadowMap.enabled = wantShadows; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }
    sun.castShadow = wantShadows;
    if (wantShadows) {
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
        sun.shadow.mapSize.set(Q.shadows, Q.shadows);
        const c = sun.shadow.camera; c.left = c.bottom = -Q.shadowSize; c.right = c.top = Q.shadowSize; c.near = 10; c.far = 400; c.updateProjectionMatrix();
    }
    field.forEach(r => { if (r) { r.blob.material.opacity = wantShadows ? 0.55 : 1; setPaintGloss(r.model, fullGloss(r.isPlayer)); } });
    for (const h of humans) if (h.cockpit && h.cockpit.setDetail) h.cockpit.setDetail(q === 'low');   // (the wheel, gloves and arms have a lighter level for Low)
    if (skyChanges && world && TRACK) setAtmosphere(TRACK.theme);   // (Low uses smaller sky pictures, and mixes its haze in differently)
    resize();
}
function init() {
    const wrap = document.getElementById('race-canvas-wrap'), canvas = document.createElement('canvas');
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2 }); } catch (e) { return false; }
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
    wrap.prepend(canvas);
    scene = new THREE.Scene();
    hemi = new THREE.HemisphereLight(0xcfe8ff, 0x4a5a3a, 0.7); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff0d8, 2.8); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
    sun.shadow.camera.layers.enable(1);   // (the cars' one-piece shadow casters live on layer 1: see makeRacer)
    scene.add(sun, sun.target);
    allSeats = [makeSeat(0)]; seats = [allSeats[0]]; use(allSeats[0]);   // (the first driver's seat, with its camera)
    SC.setDetail(quality !== 'low');
    // the speed lines are drawn on a see-through layer over the 3D view
    const overlay = document.createElement('canvas'); overlay.className = 'race-fx';
    canvas.after(overlay);
    efx = new Effects(scene, overlay); weather = new Weather(scene); pfx = new PhysFx(scene); dmg = new Damage(scene, pfx);   // (pfx: the bits and smoke of a bump, and the smoke off a locked tyre: physfx.js)
    // headlights for night races (one light that follows your car)
    headlight = new THREE.SpotLight(0xfff4e0, 60, 90, 0.45, 0.5, 1.4); headlight.visible = false;
    carGlow = new THREE.PointLight(0xc8d8ff, 18, 14, 1.6); carGlow.visible = false;   // like light from street lamps falling on your car
    scene.add(headlight, headlight.target, carGlow);
    applyQuality(quality);
    bindControls();
    new ResizeObserver(resize).observe(wrap);
    return true;
}
// Start a race or a time trial. opts: { circuit (its data), mode: 'race' | 'trial', laps, difficulty, weather, team, onExit }
// A race can begin with qualifying (quali: true); onGrid(order, { pos, time, skipped }) is then told the grid (team
// numbers, pole first) as soon as it is set. Or it can be given a grid that is already known (grid: [...]).
// onExit(finished) is called on leaving: finished is true after the chequered flag, false if the race was given up.
// (champ.extreme: a race in the Extreme championship, which says so on the racing screen and the results.)
// A championship race also passes champ: { round, of, field (the rivals' entry numbers, front of the grid first),
// points (for 1st, 2nd, ...), onFinish(rows) }: onFinish gets [{ team, total, best }] in finishing order, at the flag.
// Returns false if this device can't show 3D.
export function start(opts) {
    if (opts.net && opts.net.closed) return true;   // (a Wi-Fi race whose other device went away while this one was loading: netlobby.js says so)
    if (!started) {
        started = true;
        if (!init()) { renderer = null; return false; }
        document.getElementById('race-stage').addEventListener('click', e => {
            const b = e.target.closest('button'); if (!b) return;
            if (b.dataset.race === 'again' && !net) { stopReplay(); showStage(); }
            if (b.dataset.race === 'qgo' || b.dataset.race === 'qretry') { if (quali && (b.dataset.race === 'qgo' || quali.tries < QUALI_TRIES)) qualiGo(); return; }
            if (b.dataset.race === 'qskip') { if (quali && race && race.phase !== 'qdone') qualiDone(null, true); return; }
            if (b.dataset.race === 'qrace') { qualiToRace(); return; }
            if (b.dataset.race === 'menu' || b.dataset.race === 'next') { stopReplay(); showMenu(); }
            if (b.dataset.race === 'replay') startReplay();
            if (b.dataset.race === 'replay-exit') { stopReplay(); document.getElementById('race-result').hidden = false; }
            if (b.dataset.race === 'results') document.getElementById('race-result').classList.remove('podium');   // from the podium to the full results
            if (b.dataset.race === 'podium') document.getElementById('race-result').classList.add('podium');       // ... and back
            if (b.dataset.race === 'pause') togglePause();
            if (b.dataset.race === 'resume') togglePause();
            if (b.id === 'race-tilt') toggleTilt();
            if (b.id === 'race-cam') nextCamera();
            if (b.id === 'race-units') { if (window.toggleUnits) window.toggleUnits(); b.textContent = (window.getUnits && window.getUnits() === 'kmh') ? 'KM/H' : 'MPH'; if (player && player.cockpit && player.cockpit.setUnits) player.cockpit.setUnits(window.getUnits()); }
            if (b.id === 'race-help') { helpOn = !helpOn; storeSet('raceHelp', helpOn); b.classList.toggle('active', helpOn); flash(helpOn ? 'Driving help on' : 'Driving help off'); }
            if (b.id === 'race-engine') { engineOn = !engineOn; storeSet('raceEngine', engineOn); b.classList.toggle('active', engineOn); flash(engineOn ? 'Engine sound on' : 'Engine sound off'); }
            if (b.id === 'race-sound') { soundOn = !soundOn; if (window.FFVSound) window.FFVSound.setOn(soundOn); else storeSet('raceSound', soundOn); b.classList.toggle('active', soundOn); soundOn ? getAudioStart() : stopEngines(); }
        });
    }
    if (!renderer) return false;
    // (these can also be changed on the Settings screen between races)
    soundOn = store('raceSound', true) !== false; engineOn = store('raceEngine', true) !== false; helpOn = store('raceHelp', true) !== false; bumps = store('bumps', 'shunt') === 'classic' ? 'classic' : 'shunt';
    camShake = store('camShake', true) !== false; efx.still = !camShake;   // ("Camera shake" in Settings: Off keeps the picture steady)
    document.getElementById('race-stage').classList.toggle('steer-stick', steerMode() === 'stick'); stickLetGo();
    document.getElementById('race-sound').classList.toggle('active', soundOn);
    document.getElementById('race-engine').classList.toggle('active', engineOn);
    document.getElementById('race-help').classList.toggle('active', helpOn);
    // Two players (opts.players: 2, opts.team2): a quick race or a time trial only. No championship and no qualifying.
    const two = opts.players === 2 && !opts.champ && !opts.net;
    // A Wi-Fi race (opts.net: see netrace.js). The host's device gives each friend a seat of their own (the second, third
    // and fourth), with no part of the screen.
    net = opts.net || null; const hosting = !!net && net.host, nSeats = two ? 2 : hosting ? net.players : 1;
    for (let i = 1; i < nSeats; i++) if (!allSeats[i]) { allSeats[i] = makeSeat(i); allSeats[i].camera.far = allSeats[0].camera.far; sizeMaps(); }
    use(allSeats[0]); split = two; splitStack = two && (opts.layout || store('split', 'side')) === 'stack'; seats = allSeats.slice(0, nSeats);
    for (const s of allSeats.slice(1)) Object.assign(s, { remote: hosting, gone: false, away: false, auto: false, help: true }, hosting ? { camMode: 0 } : null);
    champ = opts.mode !== 'trial' && opts.champ && !net ? opts.champ : null;
    // "Cars on the grid" (opts.cars): 11, or 22 (two a team). A Wi-Fi race is always 11.
    CARS = !net && window.FFV.gridSize(opts.cars) === 22 ? 22 : 11;
    // qualifying first (opts.quali), unless the grid is already known (opts.grid: team numbers, pole first)
    gridOrder = opts.mode !== 'trial' && validGrid(opts.grid) ? opts.grid.slice() : null;
    onGrid = opts.mode !== 'trial' && typeof opts.onGrid === 'function' ? opts.onGrid : null;
    if (multi()) { gridOrder = null; onGrid = null; }
    mode = net ? 'race' : opts.mode === 'trial' ? 'trial' : opts.quali && !gridOrder && !split ? 'quali' : 'race';
    lapsChosen = opts.laps || opts.circuit.laps || 3;
    pitsOn = opts.pits !== false;   // ("Pit stops: On / Off" on the set-up screen; in a Wi-Fi race, the host's choice)
    difficulty = DIFF[opts.difficulty] ? opts.difficulty : 'medium';
    playerTeam = seats[0].team = Math.max(0, Math.min(TEAMS.length - 1, opts.team ?? 5));
    // (player 2 cannot drive for player 1's team: asked for the same one, they get the next)
    if (split) { const t2 = Math.max(0, Math.min(TEAMS.length - 1, opts.team2 ?? 0)); seats[1].team = t2 === playerTeam ? (t2 + 1) % TEAMS.length : t2; }
    if (hosting) seats.forEach((s, k) => { if (k) s.team = net.teams[k]; });
    if (net) net.attach(netApi);
    onExit = opts.onExit || null;
    if (opts.quality && opts.quality !== qualitySetting) { qualitySetting = opts.quality; storeSet('raceQuality', qualitySetting); }
    if (wantedQuality() !== quality || qualityFor !== split) applyQuality(wantedQuality());
    const wk = WEATHERS[opts.weather] ? opts.weather : 'sunny', changed = wk !== weatherKind; weatherKind = wk;
    const fresh = TRACK !== opts.circuit;
    timeOfDay = SC.TIMES[opts.circuit.time] ? opts.circuit.time : 'day';   // (a circuit can be a night race: see lasvegas.js)
    loadCircuit(opts.circuit);
    if (changed && !fresh) setAtmosphere(TRACK.theme);
    document.getElementById('race-units').textContent = (window.getUnits && window.getUnits() === 'kmh') ? 'KM/H' : 'MPH';
    showStage();
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
    return true;
}
export function stop() { if (race) showMenu(); }
// =====================================================================
//  RACING A FRIEND OVER WI-FI: what netrace.js may see and do of the race. Only ever used in a Wi-Fi race.
// =====================================================================
const netApi = {
    get race() { return race; }, get field() { return field; }, get humans() { return humans; }, get seats() { return seats; },
    get samples() { return samples; }, get N() { return N; }, get trackLen() { return trackLen; },
    laps: () => raceLaps(), help: () => helpOn, pitOpen: () => pitsOpen(),
    // what a driver is asking for, boiled down to three numbers exactly as drivePlayer reads them: steering (1 is fully
    // left), GO and BRAKE (0 to 1). They are what is sent to the host, and what this device drives its own car by.
    asked(s) { const i = s.input; let st = (i.left ? 1 : 0) - (i.right ? 1 : 0); if (Math.abs(i.tilt) > 0.05) st = Math.max(-1, Math.min(1, i.tilt)); if (i.steer || i.stick) st = Math.max(-1, Math.min(1, st + i.steer + i.stick)); return [st, i.gas ? 1 : i.gasA, i.brake ? 1 : i.brakeA]; },
    controls: (steer, gas, brake) => Object.assign(newInput(), { steer, gasA: gas, brakeA: brake }),
    // drive one seat's car on by dt seconds with these controls, in the usual small steps. Both devices call this with
    // the same numbers, which is what lets the joiner's device show its own car at once and still agree with the host.
    drive(s, dt, inp) { const was = seat; use(s); const real = input; input = inp; const steps = Math.max(1, Math.ceil(dt / 0.01 - 1e-6)), h = dt / steps; for (let i = 0; i < steps; i++) drivePlayer(h); input = real; keep(); use(was); },
    boost: s => as(s, useBoost), pitTap: (s, i) => as(s, () => pitTap(i)),
    // where on the lap a car is, after it has been moved from outside (far: it may be anywhere, so look all the way round)
    locate(r, far) { if (far) { let bd = Infinity; for (let i = 0; i < N; i++) { const q = samples[i].p, dd = (r.x - q.x) ** 2 + (r.z - q.z) ** 2; if (dd < bd) { bd = dd; r.idx = i; } } } else r.idx = nearestIndex(r); },
    // both devices are ready: the lights begin
    begin() { if (!race || race.phase !== 'wait') return; race.phase = 'lights'; race.t = 0; as(seats[0], () => waitNote('')); },
    note: html => as(seats[0], () => waitNote(html)),
    say: (text, ms) => as(seats[0], () => flash(text, ms)),
    // the host has paused the race, or let it go again (on the joiner's device)
    hostPaused(on) { if (!race || !!race.hostPaused === on) return; race.hostPaused = race.paused = on; race.menuUp = false; pauseBox(); if (on) { clearInput(); stopEngines(); } else if (!document.hidden) startEngines(); },
    // a bump the host worked out, heard and felt on the joiner's device (closing: how hard, in metres a second; 0 is two cars rubbing)
    felt(closing, nose, pan) {
        if (!race || !humans[0]) return;
        const S = humans[0].sh; if (S && race.raceTime - Math.max(S.fxAt, S.rubAt) < 0.5) return;   // (this device heard and felt that one for itself)
        const r = humans[0], vol = Math.max(0.15, Math.min(1, closing / 13));
        if (closing > 0) { jolt(r, Math.min(0.5, 0.1 + closing / 30)); shake(seats[0], 0.25 + Math.min(0.45, closing / 20), 0.25, Math.min(260, 90 + closing * 9)); efx.bump(Math.min(0.55, 0.12 + closing / 28)); }
        if (!soundOn || !window.playSound) return;
        if (closing > 0) window.playSound('thud', { vol: nose ? vol : vol * 0.7, pan });
        if (!nose) window.playSound('scrape', { vol: Math.max(0.3, vol), pan });
    },
    // a mark on a car, as the host made it (ev: damage.js's own record of a bump; by: the car whose paint it leaves)
    mark(k, ev, by) { const c = field[k]; if (!c || !race) return; ev.k = k; ev.t = race.raceTime; if (ev.fresh) dmg.reset(c); else { ev.colour = field[by] ? field[by].design.paint : null; dmg.apply(c, ev, true); } race.hits.push(ev); },
    // a puppet has started another lap: the chequered flag comes out, and is waved, at the same moments as on the host
    lapped(r) { const now = race.raceTime; if (r.lap >= raceLaps() - 1) { if (race.flagFrom == null) race.flagFrom = now; if (r.lap >= raceLaps()) race.flagFor.push(now); } },
    // the host says this device's driver has taken the flag (its own driving had not quite got there)
    home() { as(seats[0], () => { if (race && race.phase === 'go' && player.finished == null) { player.finished = race.raceTime; humanFinished(); } }); },
    // the host's copy of your car is at its pit stop and yours is not (or the other way round): fall in with the host
    pitNow() { as(seats[0], () => { if (!race || player.pit || !PIT || race.phase !== 'go') return; const s = samples[player.idx]; let along = (s.d - PIT.from) % trackLen; if (along > trackLen / 2) along -= trackLen; else if (along < -trackLen / 2) along += trackLen; player.lastLat = PIT.lat; startPit({ along }); }); },
    // how many of its pit stops the host says this device's car has made (0 to 3): the host's count stands, so both
    // devices agree about worn tyres
    pitDone(n) { const r = humans[0]; if (race && r && Number.isInteger(n) && n >= 0 && n <= PITS.length && n !== r.pitDone) { r.pitDone = n; r.missN = 0; } },
    pitOff() { as(seats[0], () => { if (!race || !player.pit) return; pitOver(); lastHud = ''; }); },
    // a friend has left the race (on the host's device; k: which seat was theirs): the computer drives their car from
    // here, and they are not waited for
    friendGone(k) { const s = seats[k]; if (!race || !s || !s.remote) return; s.gone = s.away = true; s.auto = true; if (race.phase === 'go' && humans[0].finished != null && humans.every(h => h.finished != null || h.seat.gone)) finishRace(); },
    // ... and on another friend's device (k: that car's place in "field" here): a word to say so
    friendLeft(k) { const c = field[k]; if (!race || !c || c.netGone || k < 1 || k >= netPeople()) return; c.netGone = true; as(seats[0], () => flash('A friend has left the race', 3200)); },
    results: rows => { if (race && race.phase !== 'done' && rows.length === field.length) finishRace(rows); },
    leave() { if (race) showMenu(); }
};
// for testing: drive automatically along the racing line
export function autopilot(on) { window.__autopilot = on; }
export function testKnock(k = 0, name = 'mirrorR') { const r = field[k], i = r && r.damage ? r.damage.parts.findIndex(p => p.name === name && !p.lost) : -1; if (i < 0 || !race) return false; dmg.apply(r, { lx: 0, lz: 1, sev: 0.8, colour: null, seed: 12345, scuff: false, dent: false, part: i }, true); return true; }   // testing only: knock one named loose part off a car (looks only)
export function cockpitForTest(k = 0) { const h = humans[k]; return h && h.cockpit; }   // testing only: a driver's cockpit model (the wheel, hands and surround)
export function drawCountForTest() { const i = renderer.info.render; return { calls: i.calls, triangles: i.triangles }; }   // testing only: what the last frame drew (shadows, reflections and the picture)
export function fxForTest(k = 0) { const r = field[k], s = r && r.susp; return { ...pfx.count(), level: pfx.level, shake: camShake, rattle: s && +s.rattle.toFixed(3), kerbOn: s && s.kerbOn, lockT: s && +(s.lockT || 0).toFixed(2), accel: s && +s.accel.toFixed(1), lat: s && +s.lat.toFixed(1), wob: r && r.damage ? Array.from(r.damage.wob, x => +x.toFixed(2)) : null, spin: r ? r.model.wheels.map(w => +w.userData.spin.rotation.x.toFixed(3)) : null }; }   // testing only: the bits, the smoke, the kerb rattle and the bent wheels
export function wobbleForTest(k = 0, i = 0, amount = 1) { const r = field[k]; if (!r || !r.damage) return null; r.damage.wob[i] = amount; return Array.from(r.damage.wob); }   // testing only: bend a wheel (0 front right, 1 front left, 2 rear right, 3 rear left)
export function suspDebug() { const s = player && player.susp; return s && { pitch: +s.pitch.toFixed(4), roll: +s.roll.toFixed(4), heave: +s.heave.toFixed(4), heat: +s.heat.toFixed(2), bumps: s.bumps.map(b => +b.toFixed(3)), parts: s.corners.length || (s.links ? s.links.length : 0) }; }
export function qualiForTest() { return quali && { ...quali, order: qualiOrder(), grid: gridOrder }; }   // testing only
export function simLapForTest(f) { return simLap(f); }   // testing only
export function debug2() { keep(); return { split, stack: splitStack, live: splitNow(), quality, pr: renderer.getPixelRatio(), paused: !!(race && race.paused), limit: race && race.limit, chased: race && race.chased ? field.indexOf(race.chased) : null, chaser: race && race.chaser ? field.indexOf(race.chaser) : null, field: field.length,
    seats: seats.map(s => { const r = s.player; return r && { team: s.team, driver: r.design.driver, lap: r.lap, v: +r.v.toFixed(1), pos: positionOf(r), fin: r.finished, best: r.best, laps: r.lapTimes.length, cam: s.camMode, boosts: r.boosts, stops: r.pitStops, done: r.pitDone, wear: +(r.wear || 0).toFixed(3), pit: r.pit && { taps: r.pit.taps, cur: r.pit.cur, time: r.pit.time }, gasK: +(r.gasK || 0).toFixed(2), steer: +r.steer.toFixed(3), crashed: r.crashed, cut: !!r.cut, slot: r.startSlot, padNow: s.padNow, pads: [...s.pads], aspect: +s.camera.aspect.toFixed(3), fov: +s.camera.fov.toFixed(1), hud: s.ui.hud.textContent, wait: s.ui.wait ? s.ui.wait.textContent : '', hint: s.lastPitHint, engine: !!s.engine, input: [s.input.steer, s.input.gasA, s.input.brakeA, +s.input.left, +s.input.right, +s.input.gas, +s.input.brake].map(v => +v.toFixed(2)), idx: r.idx, wallHits: r.wallHits || 0 }; }) }; }   // testing only: both drivers
export function testGoto2(k, d, v = 0, lat = 0) { as(seats[k], () => testGoto(d, v, lat)); }   // testing only
export function testLap2(k, n) { const r = seats[k].player; r.lap = n; r.half = true; }   // testing only
export function carsForTest() { return field.map(c => [c.x, c.z, c.v, c.heading, c.isPlayer ? 1 : 0]); }   // testing only: where every car is drawn
export function debug() { return { mode, grid: gridOrder, phase: race && race.phase, raceT: race && +race.t.toFixed(2), cam: camMode, lap: player && player.lap, idx: player && player.idx, v: player && player.v, pos: player && positionOf(player), best: player && player.best, rivals: rivals.map(r => [r.lap, Math.round(r.v)]), rivalLat: rivals.map(r => [+r.lat.toFixed(2), +r.latV.toFixed(2)]), trackLen, N, trees: world && world.trees, ghost: !!(ghost && ghost.holder.visible), slip: player && player.slip, time: timeOfDay, quality, shadows: renderer.shadowMap.enabled, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, grassPct: player ? Math.round(100 * (player.grassTime || 0) / (player.driveTime || 1)) : 0, wallHits: player && (player.wallHits || 0), slideTime: player && +(player.slideTime || 0).toFixed(1), raceTime: race && race.raceTime }; }
export function setHelp(on) { helpOn = on; }
// testing only: bump car k (0 = you, 1 = the first rival ...) on its 'front', 'rear', 'left' or 'right', as hard as sev (0 to 1)
export function testHit(k = 0, where = 'front', sev = 0.8, colour = '#FFB300') {
    const r = field[k]; if (!r || !race) return null;
    const [lx, lz] = { front: [1, 0], rear: [-1, 0], right: [0, 1], left: [0, -1] }[where] || [1, 0], c = Math.cos(r.heading), s = Math.sin(r.heading);
    r.hitAt = -9; const n = race.hits.length; carHit(r, lx * c + lz * s, -lx * s + lz * c, sev, colour, false);
    return race.hits.length > n ? { ...race.hits[n], damage: { scuffs: r.damage.scuffs, dents: r.damage.dents, lost: r.damage.lost, chips: r.damage.chips, parts: r.damage.parts.length } } : null;
}
export function results() { return race && race.results && race.results.map(row => ({ k: row.k, name: row.name, total: row.total, laps: row.laps, missed: !!row.missed, stops: row.c.pitStops ?? row.c.pitDone })); }   // testing only
// testing only: race on for this many seconds without drawing anything (a whole race in a few seconds). The same small
// steps as the real thing, for a race on one device. tap: seconds the test driver takes to change its four wheels.
// log: a list to which every pit stop that begins is added, [car, lap, race time].
export function simForTest(secs = 10, tap = 4, log = null, h = 0.01) {   // (h: the length of each step of the driving, as in a drawn race: 1/120)
    if (!race || net) return null;
    if (race.phase === 'grid') endGridCam();
    ffAtOnce = true;   // (the finishing order all at once: there are no frames here to share it over)
    for (let i = 0, n = Math.round(secs / h); i < n && race.phase !== 'done'; i++) {
        if (race.phase === 'lights') { race.phase = 'go'; world.lightMats.forEach(m => { m.emissiveIntensity = 0; }); for (const r of field) r.lapStart = race.raceTime; }
        race.t += h; if (i % 10 === 0) orderTick();
        race.raceTime += h;
        const was = log && rivals.map(r => r.ps && r.ps.state);
        for (const s of seats) { use(s); const had = !!player.pit; drivePlayer(h); if (log && player.pit && !had) log.push([field.indexOf(player), player.lap + 1, +race.raceTime.toFixed(1)]); }
        rivals.forEach(r => driveRival(r, h)); collisions(h);
        if (log) rivals.forEach((r, k) => { if (r.ps && r.ps.state === 'stop' && was[k] !== 'stop') log.push([field.indexOf(r), r.lap + 1, +race.raceTime.toFixed(1)]); });
        each(() => { if (player.pit) { if (player.pit.time == null && race.raceTime - player.pit.t0 >= tap) for (const w of [0, 1, 2, 3]) pitTap(w); pitFrame(); } });
        use(seats[0]);
        if (race.limit != null && race.phase === 'go' && race.raceTime >= race.limit) finishRace();
    }
    ffAtOnce = false;
    return race.phase;
}
export function damageDebug() { return { hits: race ? race.hits.length : 0, ffMs: race && race.ffMs, ff: race && race.ffStat, closing: !!(race && race.closing), replayAt: race && race.replay ? [+race.replay.t.toFixed(1), race.replay.hit] : null, cars: field.map(r => r.damage ? [r.damage.scuffs, r.damage.dents, r.damage.lost, r.damage.chips] : null) }; }   // testing only
export function flagForTest() { return flagPost && race && { side: flagPost.layout.side, d: flagPost.layout.d, wall: +flagPost.layout.wall.toFixed(2), shown: flagPost.group.visible, waving: +flagPost.waving.toFixed(2), from: race.flagFrom, taken: race.flagFor.length, cut: player.cut ? +player.cut.t.toFixed(2) : null, cam: camMode, wl: +samples[0].wl.toFixed(2), wr: +samples[0].wr.toFixed(2), hw: samples[0].hw }; }   // testing only
export function testReplay() { if (race && race.tape && race.tape.length >= 20) { startReplay(); return true; } return false; }   // testing only

// testing only: put your car anywhere on the lap (metres from the start line), standing still or moving
export function testGoto(d, v = 0, lat = 0, turn = 0) {
    const s = sampleAt(d); player.x = s.p.x + s.n.x * lat; player.z = s.p.z + s.n.z * lat; player.heading = s.heading + turn; player.idx = T.indexAt(d); player.v = v;
    updateCars(0); placeCamera(true);
}
// testing only: the whole circuit seen from straight above (north at the top), with the outline from OpenStreetMap drawn
// over it in pink, to check the game's track against the map it was traced from
let mapCam = null;
function mapFrame() {
    const b = T.box, cv = renderer.domElement, aspect = cv.clientWidth / cv.clientHeight, m = 90, z = window.__mapView;
    let w = b.maxX - b.minX + m * 2, h = b.maxZ - b.minZ + m * 2; if (w / h < aspect) w = h * aspect; else h = w / aspect;
    let cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    if (z && z.d != null) { const s = sampleAt(z.d); cx = s.p.x; cz = s.p.z; h = z.size; w = h * aspect; }      // (a close-up of one part)
    if (!mapCam) mapCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 10, 4000);
    mapCam.left = -w / 2; mapCam.right = w / 2; mapCam.top = h / 2; mapCam.bottom = -h / 2; mapCam.updateProjectionMatrix();
    mapCam.position.set(cx, 1500, cz); mapCam.up.set(0, 0, -1); mapCam.lookAt(cx, 0, cz);
    for (const l of world.lod) l.o.visible = true;
    const fog = scene.fog; scene.fog = null; sky.visible = false;
    const far = world.group.children.filter(o => o.userData.backdrop && o.visible); far.forEach(o => { o.visible = false; });   // (far-off mountains only smear across a map)
    renderer.render(scene, mapCam);
    scene.fog = fog; sky.visible = true; far.forEach(o => { o.visible = true; });
    const o = efx.overlay, x = efx.ctx2d, W = o.clientWidth, H = o.clientHeight; if (o.width !== W || o.height !== H) { o.width = W; o.height = H; }
    x.clearRect(0, 0, W, H);
    const P = TRACK.geo.outline, px = i => (P[i] - cx) / w * W + W / 2, pz = i => (P[i + 1] - cz) / h * H + H / 2;
    x.strokeStyle = '#ff2bd6'; x.lineWidth = z && z.d != null ? 2 : 1.2; x.beginPath();
    for (let i = 0; i < P.length; i += 2) i ? x.lineTo(px(i), pz(i)) : x.moveTo(px(i), pz(i));
    x.closePath(); x.stroke();
    if (z && z.d != null) { x.fillStyle = '#ff2bd6'; for (let i = 0; i < P.length; i += 2) x.fillRect(px(i) - 2.5, pz(i) - 2.5, 5, 5); }   // each mapped point
    x.font = '700 15px sans-serif'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 3;
    const note = `Pink: OpenStreetMap outline (${TRACK.geo.mappedLength} m).  Game track: ${trackLen.toFixed(1)} m.  Real lap: ${TRACK.geo.realLength} m.`;
    x.strokeText(note, 14, H - 16); x.fillText(note, 14, H - 16);
}
export function testGridCam(t) { if (!race || !race.grid) return false; if (t == null && race.grid.hold != null) race.grid.t = race.grid.hold; race.grid.hold = t; return true; }   // testing only: hold the grid flyover at a moment (null lets it run on from there)
export function sceneForTest() { return scene; }   // testing only
export function pitForTest() { return { open: pitsOpen(), PIT, at: player && player.pitAt, lat: player && +player.lastLat.toFixed(2), hint: lastPitHint, miss: player && player.pitMiss, shown: !!(pitMarks && pitMarks.visible), pit: race && player.pit && { taps: player.pit.taps, time: player.pit.time, shown: player.pit.wheels.map(w => w && w.visible ? 1 : 0).join(''), saveCam: player.pit.saveCam }, crew: !!(seat && seat.crew && seat.crew.visible), stops: player && player.pitStops, boosts: player && player.boosts, boostT: player && +player.boostT.toFixed(2), used: player && player.boostsUsed, crashed: race && player.crashed,
    pits: PITS.map(p => p + 1), on: pitsOn, done: player && player.pitDone, wear: player && +(player.wear || 0).toFixed(3), k: player && +wearK(player.wear || 0).toFixed(3), slip: ui && ui.slipKey, bays: race && race.bays.map(t => +(t - race.raceTime).toFixed(1)),
    rivals: rivals.map(r => r.ps && [r.pitDone, r.ps.state || '-', r.ps.bay, r.boosts, r.boostOn ? 1 : 0, +wearOf(r).toFixed(2)]) }; }   // testing only
export function pitTapForTest(i) { pitTap(i); }   // testing only
export function wearForTest(a) { if (a) [WEAR_FIRST, WEAR_THEN, WEAR_FLOOR, PIT_QUEUE = PIT_QUEUE, PIT_CLEAR = PIT_CLEAR] = a; return [WEAR_FIRST, WEAR_THEN, WEAR_FLOOR, PIT_QUEUE, PIT_CLEAR]; }   // testing only: other numbers for the worn tyres and the rivals' queue
export function testLap(n) { player.lap = n; player.half = true; }   // testing only: pretend you are on another lap (0 is the first)
export function pitOverlapForTest() { let n = 0; for (const a of rivals) for (const b of rivals) if (a !== b && a.ps && (a.ps.state || race.raceTime < a.ps.out) && Math.hypot(a.x - b.x, a.z - b.z) < 1.8) n++; return n; }   // testing only: rivals driving through a car in or near the pits
export function lapsForTest() { return field.map(r => ({ laps: r.laps.map(t => +t.toFixed(2)), done: r.pitDone, lap: r.lap, fin: r.finished })); }   // testing only: every car's lap times
// testing only: put rival k anywhere on the lap (metres from the line) at a speed, and optionally give it another pace (1 is your own car's)
export function rivalSetForTest(k, d, v, pace, lat, line) { const r = rivals[k]; if (!r) return false; r.d = Math.floor(r.d / trackLen) * trackLen + d; r.v = v; if (pace) r.perf = perf(r.stats, pace); r.boostWait = 1e9; if (lat != null) { r.lat = lat; r.latV = 0; } if (line != null) r.lineOffset = line; return true; }   // (lat: metres across the road; line: how far from the racing line it likes to drive)
// testing only: the bumps. Which way is on, every car's place and speed, how many pairs of cars overlap just now (as boxes, by more than 20 cm), and what the shunts have counted
export function shuntForTest(reset, tune) { if (reset && race) race.shunt = null; if (tune) Object.assign(SHUNT, tune); let over = 0; for (let i = 0; i < field.length; i++) for (let k = i + 1; k < field.length; k++) { const a = field[i], b = field[k], dx = b.x - a.x, dz = b.z - a.z; let fx = Math.cos(a.heading) + Math.cos(b.heading), fz = -Math.sin(a.heading) - Math.sin(b.heading); const fl = Math.hypot(fx, fz); if (fl < 0.5) { fx = Math.cos(a.heading); fz = -Math.sin(a.heading); } else { fx /= fl; fz /= fl; } if (Math.abs(a.y - b.y) < 2 && SHUNT.len - Math.abs(dx * fx + dz * fz) > 0.2 && SHUNT.wid - Math.abs(dz * fx - dx * fz) > 0.2) over++; }
    return { mode: shunting() ? 'shunt' : 'classic', t: race && +race.raceTime.toFixed(2), over, stat: race && race.shunt ? { n: race.shunt.n, deep: +race.shunt.deep.toFixed(3), hold: +race.shunt.hold.toFixed(2), hardest: +race.shunt.hardest.toFixed(1) } : null,
        cars: field.map(c => ({ d: +(c.isPlayer ? samples[c.idx].d : ((c.d % trackLen) + trackLen) % trackLen).toFixed(1), lat: +(c.isPlayer ? c.lastLat : c.lat).toFixed(2), v: +c.v.toFixed(2), h: +c.heading.toFixed(3), wob: c.sh ? +(c.sh.wob * 57.3).toFixed(2) : 0, latV: c.isPlayer ? (c.sh ? +Math.hypot(c.sh.pvx, c.sh.pvz).toFixed(2) : 0) : +c.latV.toFixed(2), touch: c.sh ? +c.sh.touch.toFixed(2) : 0, ghost: !!(c.sh && c.sh.ghost), thru: !!c.thru, free: !!c.free })) }; }
export function bumpsForTest(v) { if (v) bumps = v === 'classic' ? 'classic' : 'shunt'; return bumps; }   // testing only
// testing only: a pass seen from outside: how far you are ahead of rival k along the lap (metres, negative while behind), both speeds, and what your car is getting
export function passForTest(k = 0) { const r = rivals[k], d = samples[player.idx].d; let g = (((d - r.d) % trackLen) + trackLen) % trackLen; if (g > trackLen / 2) g -= trackLen; return { gap: +g.toFixed(1), d: Math.round(d), v: +player.v.toFixed(2), rv: +r.v.toFixed(2), slip: !!player.slip, on: !!player.boostOn, left: player.boosts, top: +player.perf.vmax.toFixed(2), rtop: +r.perf.vmax.toFixed(2) }; }
export function rivalsBoostForTest() { return rivals.map(r => !!r.boostOn); }   // testing only
export function rivalBoostNow(k = 0) { const r = rivals[k]; if (r) { r.boostT = RIVAL_BOOST_TIME; } return !!r; } // testing only: make rival k fire a boost
export function aheadForTest() { const d = progressOf(player); let g = 1e9; for (const r of rivals) { const x = progressOf(r) - d; if (x > 0 && x < g) g = x; } return { gap: +g.toFixed(1), v: +player.v.toFixed(1), left: player.boosts, on: player.boostT > 0, lap: player.lap }; }   // testing only: metres to the next car in front of you
export function stickId() { return stick ? stick.id : null; }   // testing only
export function stickForTest() { const i = allSeats[0].input; return { mode: steerMode(), held: !!(stick && stick.id != null), val: stick ? +stick.val.toFixed(3) : null, stick: +i.stick.toFixed(3), left: i.left, right: i.right, gas: i.gas, brake: i.brake, steer: player ? +player.steer.toFixed(4) : null, cls: document.getElementById('race-stage').className }; }   // testing only: the thumb stick
export function boostsForTest(n = BOOSTS) { player.boosts = n; player.boostT = 0; return n; }   // testing only: your DRS count
export function towerForTest() { const o = raceOrder(), p2 = o[0] === player ? o[1] : null; return tower && { shown: tower.order.map(c => c.design.driver.split(' ').pop()), raw: o.map(c => c.design.driver.split(' ').pop()), slots: seats[0].rows.map(r => r.slot), lead: p2 ? +((progressOf(player) - progressOf(p2)) / Math.max(30, (player.v + p2.v) / 2)).toFixed(2) : null, leadM: p2 ? Math.round(progressOf(player) - progressOf(p2)) : null, chase: rivals.map(r => +r.chase.toFixed(2)), chaser: race.chaser ? race.chaser.tk : null }; }   // testing only: the cards' order, the true order, your lead over second place (seconds and metres), and who is chasing
export function trackForTest() { return T; }   // testing only
export function fullForTest(on = true) { for (const r of rivals) { showDetail(r, on); r.holder.visible = true; } return rivals.length; }   // testing only: every rival drawn in full (or as its far-away shape) until the next frame
export function fieldForTest() { return { cars: CARS, grid: GRID.map(g => g[0]), bays: PIT ? PIT.bays.length : 0, field: field.map(c => ({ entry: c.design.entry, team: c.design.teamIdx, second: !!c.design.second, driver: c.design.driver, number: c.design.number, vmax: +c.perf.vmax.toFixed(3), full: c.fullOn !== false, d: +c.d.toFixed(1), lat: +c.lat.toFixed(2), pit: c.ps ? c.ps.state || '-' : null, bay: c.ps ? c.ps.bay : -1 })) }; }   // testing only: who is on the grid
export function testTime(t) { if (!SC.TIMES[t]) return false; timeOfDay = t; if (world && TRACK) setAtmosphere(TRACK.theme); return true; }   // testing only: 'day', 'sunset' or 'night'
export function rivalsForTest() { return rivals.map(r => [Math.round(((r.d % trackLen) + trackLen) % trackLen), Math.round(r.v * 3.6), +r.y.toFixed(1)]); }   // testing only: where each rival is, its speed (km/h) and height
export function ghostForTest() { return ghost && ghost.holder.visible ? [+ghost.holder.position.x.toFixed(1), +ghost.holder.position.y.toFixed(2), +ghost.holder.position.z.toFixed(1)] : null; }   // testing only
export function heightForTest() { return { d: Math.round(samples[player.idx].d), carY: +player.y.toFixed(2), roadY: +samples[player.idx].p.y.toFixed(2) }; }   // testing only
export function gfxForTest() { return { renderer, scene, camera, sun, world }; }   // testing only
