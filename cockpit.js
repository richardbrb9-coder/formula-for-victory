// Supercar Legends: the view from the driver's seat. A cockpit built around the driver's eye, fitted to the shape of the car
// you designed: dashboard, working dials, a steering wheel that turns, the window pillars, roof lining, door tops and mirrors.
// Three styles: classic (60s and 70s), 90s, and modern. Everything is in the car's own space (x forward, y up, z to the right),
// so it moves with the car. The car's own cabin shell is hidden while you're inside it; its bonnet stays, seen through the glass.
import * as THREE from './lib/three.module.min.js';
import { carFrame, lerp, centreSeat } from './carmodel.js';
import { isFormula, formulaFrame, rimPoints } from './formula.js';
import { loadMeshPack, mergeParts } from './meshpack.js';

const NEAR_SHARP = 8;   // (how sharp a picture stays when seen at a slant, close to your eyes: 'anisotropy'. The device's own limit caps it.)
export const COCKPIT_STYLE = { gt60: 'classic', wedge70: 'classic', super90: 'nineties' };   // everything else is 'modern'

function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// a beam (box) from point a to point b
function beam(a, b, t, mat, w = t) {
    const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.BoxGeometry(w, d.length(), t), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
// dial angles: 0 at bottom-left, full scale at bottom-right, sweeping clockwise over the top
const dialAngle = t => Math.PI * 1.25 - Math.max(0, Math.min(1, t)) * Math.PI * 1.5;
function dialFace(style, label, max, step, red) {
    return canvasTex(256, 256, (x, w) => {
        const c = w / 2, R = w * 0.47;
        const face = { classic: '#efe6cf', nineties: '#101114', modern: '#0b0c0f' }[style], ink = style === 'classic' ? '#1a1a1a' : '#f2f2f2';
        x.fillStyle = face; x.beginPath(); x.arc(c, c, R, 0, Math.PI * 2); x.fill();
        if (red) { x.strokeStyle = '#e10600'; x.lineWidth = 10; x.beginPath(); x.arc(c, c, R * 0.86, -(dialAngle(red)), -(dialAngle(1)), false); x.stroke(); }
        x.strokeStyle = ink; x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = `700 ${w * 0.075}px ${style === 'classic' ? 'Georgia, serif' : '"Exo 2", Arial, sans-serif'}`;
        for (let v = 0; v <= max + 1e-6; v += step / 2) {
            const a = dialAngle(v / max), major = Math.abs((v / step) - Math.round(v / step)) < 1e-6, r0 = major ? R * 0.78 : R * 0.84;
            x.lineWidth = major ? 4 : 2; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c - Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * R * 0.92, c - Math.sin(a) * R * 0.92); x.stroke();
            if (major) x.fillText(String(Math.round(v)), c + Math.cos(a) * R * 0.62, c - Math.sin(a) * R * 0.62);
        }
        x.font = `600 ${w * 0.06}px "Exo 2", Arial, sans-serif`; x.fillText(label, c, c + R * 0.42);
    });
}
function carbonTex() {
    return canvasTex(128, 128, (x, w) => {
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#1c1e22' : '#121316'; x.fillRect(i * 16, j * 16, 16, 16); x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(i * 16, j * 16, 16, 3); }
    });
}
function woodTex() {
    return canvasTex(256, 64, (x, w, h) => {
        x.fillStyle = '#6b3a1c'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${40 + Math.random() * 40},${18 + Math.random() * 15},6,0.5)`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y = Math.random() * h; x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y + 2); x.stroke(); }
    });
}

export function buildCockpit(design, units = 'mph', o = {}) {
    if (isFormula(design)) {
        // (the Blender-made cockpit, if its file arrived whole; if not, or if anything in it is not as expected, the plain one made in code)
        if (pack) { try { return packCockpit(design, units, o); } catch (e) { console.warn('cockpit: using the plain one (' + (e && e.message) + ')'); } }
        return formulaCockpit(design, units);
    }
    const { pr, X } = carFrame(design), q = pr.q, style = COCKPIT_STYLE[design.preset] || 'modern', L = design.L;
    const g = new THREE.Group();
    // where the driver sits: behind the top of the windscreen, under the roof; the 90s supercar and the Longtail have a centre seat
    const box = design.cabinStyle === 'box';   // (the Off-roader: you sit upright, well below a high roof, close behind an upright windscreen)
    const sEye = box ? pr.rakeEnd + 0.5 / L : Math.min(pr.c1 - 0.05, Math.max(pr.rakeEnd + 0.3 / L, pr.c0 + 0.38 * (pr.c1 - pr.c0)));
    const xe = X(sEye), ye = pr.roof(sEye) - (box ? 0.36 : 0.12), ze = centreSeat(q) ? 0 : -pr.width(sEye) * q.cabinWB * 0.3;
    const eye = new THREE.Vector3(xe, ye, ze);
    // the windscreen: its base on the bonnet line, its top where the roof begins
    const sWS = box ? pr.c0 : pr.c0 + 0.01, xWS = X(sWS), yWS = pr.roof(sWS), xTop = X(pr.rakeEnd), yRoof = pr.roof(pr.rakeEnd) - 0.03;
    const hb = pr.width(pr.c0) * q.cabinWB * 0.97, ht = pr.width(pr.rakeEnd) * q.cabinWT * 0.98;
    const mats = {
        trim: new THREE.MeshStandardMaterial({ color: style === 'modern' ? 0xffffff : 0x17181b, map: style === 'modern' ? carbonTex() : null, roughness: 0.75 }),
        soft: new THREE.MeshStandardMaterial({ color: style === 'classic' ? 0x3a2418 : 0x24262b, roughness: 0.9 }),
        liner: new THREE.MeshBasicMaterial({ color: style === 'classic' ? 0x4d463a : 0x1a1b1f, side: THREE.DoubleSide }),   // not lit by the grass below
        tub: new THREE.MeshBasicMaterial({ color: 0x0d0e10, side: THREE.DoubleSide }),
        metal: new THREE.MeshStandardMaterial({ color: style === 'nineties' ? 0xb8bcc4 : 0xffffff, metalness: 1, roughness: style === 'nineties' ? 0.35 : 0.12 }),
        wood: new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.35 }),
        paint: new THREE.MeshStandardMaterial({ color: design.paint, metalness: 0.4, roughness: 0.35 }),
        glass: new THREE.MeshPhysicalMaterial({ color: 0xbfd6e6, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide }),
        mirror: new THREE.MeshBasicMaterial({ color: 0x9aa6b2 }),   // shows the view behind once the race gives it a picture (setMirror)
        accent: new THREE.MeshStandardMaterial({ color: design.stripeColour && design.stripeColour !== design.paint ? design.stripeColour : '#E10600', roughness: 0.5 })
    };
    // dashboard: a shaped slab right across the car, from the bottom of the windscreen back towards the driver
    const yTop = ye - 0.27, xBack = xe + 0.44;
    const prof = new THREE.Shape();
    const yFront = yWS + 0.012;   // the dash top runs right up to the bottom of the windscreen (no gap)
    prof.moveTo(xWS + 0.06, yFront); prof.lineTo(xBack + 0.06, yTop + 0.015); prof.quadraticCurveTo(xBack - 0.02, yTop, xBack - 0.03, yTop - 0.08);
    prof.lineTo(xBack + 0.05, yTop - 0.42); prof.lineTo(xWS + 0.06, yTop - 0.42); prof.closePath();
    const dashW = hb * 2;
    const dashGeo = new THREE.ExtrudeGeometry(prof, { depth: dashW, bevelEnabled: false }); dashGeo.translate(0, 0, -dashW / 2);
    g.add(new THREE.Mesh(dashGeo, mats.soft));
    if (style === 'classic') {             // a strip of polished wood across the dash face
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, dashW * 0.98), mats.wood); strip.position.set(xBack - 0.035, yTop - 0.13, 0); g.add(strip);
    } else {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, dashW * 0.98), mats.trim); strip.position.set(xBack - 0.035, yTop - 0.13, 0); g.add(strip);
    }
    // instruments in a hood in front of the driver
    const ix = xBack + 0.04, iy = yTop - 0.02, max = units === 'mph' ? 220 : 340;
    // a small curved hood shading the instruments
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 24, 1, true, -Math.PI / 2, Math.PI), mats.soft);
    hood.rotation.x = Math.PI / 2; hood.scale.set(1, 1, 0.5); hood.position.set(ix + 0.03, iy + 0.06, ze); g.add(hood);
    const needles = [];
    const addDial = (dz, r, label, mx, step, red, key) => {
        const face = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map: dialFace(style, label, mx, step, red) }));
        face.rotation.y = -Math.PI / 2; face.position.set(ix, iy, ze + dz); g.add(face);
        const bezel = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * 0.06, 6, 32), style === 'modern' ? mats.trim : mats.metal);
        bezel.rotation.y = Math.PI / 2; bezel.position.copy(face.position); bezel.position.x -= 0.003; g.add(bezel);
        const pivot = new THREE.Group(); pivot.rotation.y = -Math.PI / 2; pivot.position.copy(face.position); pivot.position.x -= 0.006; g.add(pivot);
        const nd = new THREE.Mesh(new THREE.BoxGeometry(r * 0.8, r * 0.05, 0.004), new THREE.MeshBasicMaterial({ color: style === 'classic' ? 0xffffff : 0xff3b1f }));
        nd.geometry.translate(r * 0.4, 0, 0); const arm = new THREE.Group(); arm.add(nd); pivot.add(arm);
        needles.push({ arm, key });
    };
    let screen = null;
    if (style === 'modern') {
        // a digital display: speed, gear and a rev bar
        const c = document.createElement('canvas'); c.width = 512; c.height = 256;
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: tex }));
        sc.rotation.y = -Math.PI / 2; sc.position.set(ix, iy, ze); g.add(sc);
        screen = { c, x: c.getContext('2d'), tex, last: -1, t: 0 };
    } else {
        addDial(-0.085, 0.07, units === 'mph' ? 'MPH' : 'KM/H', max, units === 'mph' ? 40 : 60, 0, 'speed');
        addDial(0.085, 0.07, 'RPM x1000', 9, 1, 7.2 / 9, 'rpm');
    }
    // the steering wheel, on a column tilted towards the driver
    const col = new THREE.Group(); col.position.set(xe + 0.32, ye - 0.3, ze); col.rotation.z = -0.38; g.add(col);
    const spin = new THREE.Group(); col.add(spin);
    const R = style === 'nineties' ? 0.165 : 0.18;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, style === 'classic' ? 0.012 : 0.02, 10, 40), style === 'classic' ? mats.wood : mats.soft);
    rim.rotation.y = Math.PI / 2; spin.add(rim);
    if (style === 'modern') {              // a flat-bottomed wheel with a coloured marker at the top
        const flat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, R * 1.3), mats.soft); flat.position.set(0, -R * 0.9, 0); spin.add(flat);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), mats.accent); top.position.set(-0.004, R, 0); spin.add(top);
    }
    const spokeMat = style === 'classic' ? mats.metal : mats.trim, spokes = style === 'classic' ? [0, 2.094, 4.189] : [-0.35, Math.PI + 0.35, Math.PI * 1.5];
    for (const a of spokes) { const sp = beam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, Math.sin(a + Math.PI / 2) * R, Math.cos(a + Math.PI / 2) * R), style === 'classic' ? 0.01 : 0.025, spokeMat, 0.012); spin.add(sp); }
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 20), style === 'classic' ? mats.metal : mats.soft); boss.rotation.z = Math.PI / 2; spin.add(boss);
    col.add(beam(new THREE.Vector3(0.02, 0, 0), new THREE.Vector3(0.3, 0, 0), 0.05, mats.soft));
    // the inside of the car: a dark floor and side panels from the dashboard back behind the driver (they hide the body shell)
    const yBelt0 = pr.topAt(sEye, q.cabinWB) + 0.02, xRear = xe - 1.0, floorY = Math.min(yTop - 0.45, ye - 0.75);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(xBack - xRear, 0.02, hb * 2), mats.tub); floor.position.set((xBack + xRear) / 2, floorY, 0); g.add(floor);
    for (const sd of [1, -1]) {
        const side = new THREE.Mesh(new THREE.BoxGeometry(xWS - xRear, yBelt0 - floorY, 0.02), mats.tub); side.position.set((xWS + xRear) / 2, (yBelt0 + floorY) / 2, sd * hb); g.add(side);
    }
    const bulk = new THREE.Mesh(new THREE.BoxGeometry(0.02, Math.max(0.1, yRoof - floorY), hb * 2), mats.tub); bulk.position.set(xRear, (yRoof + floorY) / 2, 0); g.add(bulk);
    // window pillars, the frame along the top of the windscreen, and the roof lining over the driver
    const pillarT = style === 'classic' ? 0.035 : 0.045;
    for (const sd of [1, -1]) {
        g.add(beam(new THREE.Vector3(xWS, yWS, sd * hb), new THREE.Vector3(xTop, yRoof, sd * ht), pillarT, mats.trim, pillarT * 1.2));
        // the door top and door panel, below the side window
        const yBelt = pr.topAt(sEye, q.cabinWB) + 0.02, door = new THREE.Mesh(new THREE.BoxGeometry(xWS - (xe - 0.9), 0.32, 0.06), mats.soft);
        door.position.set((xWS + xe - 0.9) / 2, yBelt - 0.16, sd * (hb + 0.01)); g.add(door);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(xWS - (xe - 0.9), 0.035, 0.1), style === 'classic' ? mats.wood : mats.trim);
        sill.position.set(door.position.x, yBelt, sd * (hb - 0.02)); g.add(sill);
        // a door mirror outside the bottom of each pillar
        const arm = beam(new THREE.Vector3(xWS - 0.08, yWS + 0.02, sd * hb), new THREE.Vector3(xWS - 0.1, yWS + 0.06, sd * (hb + 0.14)), 0.02, mats.paint); g.add(arm);
        const mh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), mats.paint); mh.scale.set(0.05, 0.055, 0.1); mh.position.set(xWS - 0.08, yWS + 0.08, sd * (hb + 0.2)); g.add(mh);
        const mg = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.09), mats.mirror); mg.rotation.y = -Math.PI / 2 + sd * 0.25; mg.position.set(xWS - 0.13, yWS + 0.08, sd * (hb + 0.2)); g.add(mg);
    }
    g.add(beam(new THREE.Vector3(xTop, yRoof, -ht), new THREE.Vector3(xTop, yRoof, ht), 0.05, mats.trim, 0.09));
    const liner = new THREE.Mesh(new THREE.BoxGeometry(xTop - (xe - 0.8), 0.03, ht * 2.05), mats.liner); liner.position.set((xTop + xe - 0.8) / 2, yRoof + 0.02, 0); g.add(liner);
    // rear-view mirror hanging from the top of the windscreen
    const rv = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.042, 0.14), mats.soft); rv.position.set(xTop - 0.04, yRoof - 0.05, 0); g.add(rv);
    const rvg = new THREE.Mesh(new THREE.PlaneGeometry(0.128, 0.032), mats.mirror); rvg.rotation.y = -Math.PI / 2; rvg.position.set(xTop - 0.054, yRoof - 0.05, 0); g.add(rvg);
    // the glass itself (very faint; rain will land on it later)
    const glassGeo = new THREE.BufferGeometry();
    glassGeo.setAttribute('position', new THREE.Float32BufferAttribute([xWS, yWS, -hb, xWS, yWS, hb, xTop, yRoof, ht, xTop, yRoof, -ht], 3));
    glassGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); glassGeo.setIndex([0, 1, 2, 0, 2, 3]); glassGeo.computeVertexNormals();
    const glass = new THREE.Mesh(glassGeo, mats.glass); glass.renderOrder = 2; g.add(glass);
    // raindrops, snowflakes and the wipers are painted onto a see-through layer laid over the windscreen
    const screenRain = windscreen(glassGeo, hb, ht, Math.hypot(xTop - xWS, yRoof - yWS), style); g.add(screenRain.mesh);
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

    // per frame: steering, needles, the digital display. info: { steer, speedFrac, mph, rpm (0..1), gear }
    function update(info, dt) {
        screenRain.update(info, dt);
        spin.rotation.x = -info.steer * 2.4;
        for (const n of needles) n.arm.rotation.z = dialAngle(n.key === 'speed' ? info.speed / max : info.rpm * 8 / 9);
        if (screen) {
            screen.t += dt; if (screen.t < 0.08) return; screen.t = 0;
            const v = Math.round(info.speed); const key = v * 10 + info.gear + Math.round(info.rpm * 20) * 1000; if (key === screen.last) return; screen.last = key;
            const x = screen.x, w = screen.c.width, h = screen.c.height;
            x.fillStyle = '#07080a'; x.fillRect(0, 0, w, h);
            const bars = 24, lit = Math.round(info.rpm * bars);
            for (let i = 0; i < bars; i++) { x.fillStyle = i < lit ? (i > bars * 0.82 ? '#ff3b1f' : i > bars * 0.6 ? '#ffb300' : '#38e07b') : '#1b1d22'; x.fillRect(24 + i * 19.5, 18, 15, 30); }
            x.fillStyle = '#f4f6f8'; x.textAlign = 'center'; x.textBaseline = 'middle';
            x.font = '900 120px Orbitron, "Exo 2", Arial, sans-serif'; x.fillText(String(v), w * 0.42, h * 0.62);
            x.font = '700 30px "Exo 2", Arial, sans-serif'; x.fillText(units === 'mph' ? 'MPH' : 'KM/H', w * 0.42, h * 0.9);
            x.fillStyle = '#00e5ff'; x.font = '900 96px Orbitron, Arial, sans-serif'; x.fillText(String(info.gear), w * 0.86, h * 0.62);
            screen.tex.needsUpdate = true;
        }
    }
    function dispose() { screenRain.dispose(); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    // the bonnet camera: just ahead of the bottom of the windscreen, looking along the bonnet
    // (for long bonnets it sits further forward, over the middle of the bonnet, so scoops and bulges don't block the view)
    // (cars with a short low bonnet get it just ahead of the windscreen, a little higher, so the bonnet stays in view)
    const short = pr.c0 < 0.33, sB = short ? pr.c0 - 0.02 : Math.max(0.12, pr.c0 * 0.8), bonnet = new THREE.Vector3(X(sB) + (short ? 0.05 : 0), pr.centre(sB) + (short ? 0.4 : 0.3), 0);
    // the mirrors show the picture from a camera looking backwards (flipped left to right, like a real mirror)
    function setMirror(tex) { const m = mats.mirror; if (m.map === tex) return; m.map = tex; m.color.set(0xffffff); m.needsUpdate = true; }
    return { group: g, eye, bonnet, style, glass, update, dispose, setMirror };
}

// =====================================================================
//  THE FORMULA RACER'S COCKPIT, MADE IN BLENDER (models/cockpit.bin: tools/blender/build_cockpit.py writes it)
// =====================================================================
// The cockpit is open, so you look out over the car's own nose, wheels, halo and mirrors; this adds what sits right in
// front of you and round you: a modern racing steering wheel (a squared-off plate with a grip each side, a little
// screen with a row of rev lights, buttons, dials you can turn, gear paddles behind), your gloves on the grips, your
// arms in the team's colour, the raised surround of the cockpit's edge and the two sides of the headrest in the car's
// paint, the tub's dark walls, and the mirrors' glass. Nothing on it is copied from a real car; no maker's name.
// Kept cheap, because it is on screen the whole time you are in this view:
//   - SIX things to draw (the code-made one before it was twelve): the wheel with both gloves (one shape, it turns),
//     its screen, the printing beside the buttons, both arms with the tub's walls (one shape), the painted surround,
//     and the two mirrors' glass. Every colour is painted on the points, with the soft shadows Blender worked out
//     where things touch, so there are no pictures to load: only the little screen is ever redrawn.
//   - The arms are two bones each (shoulder to elbow, elbow to wrist). When the wheel turns, each elbow is worked out
//     from where its shoulder and its glove are (reach), and the arm's points are laid along the two bones (lay), as
//     the marshal's are in flag.js. Nothing is worked out while the wheel is still.
//   - Low graphics uses the file's lighter level: plainer shapes, no upper arms, no printing (five things to draw).
// THE FILE IS FETCHED BEFORE A RACE IS BUILT (app.js, with the car's file). If it cannot be fetched, or it is damaged,
// the race still starts: buildCockpit falls back to the plain cockpit made in code (further down).
let pack = null, loading = null;
export function loadCockpitPack() {
    const url = new URL('./models/cockpit.bin', import.meta.url), go = n => loadMeshPack(url, 'cockpit').then(p => { checkCockpit(p); return p; }).catch(e => { if (n <= 1) throw e; return new Promise(r => setTimeout(r, 400)).then(() => go(n - 1)); });
    return loading || (loading = go(2).then(p => (pack = p), e => { loading = null; throw e; }));
}
export const cockpitPackReady = () => !!pack;
export function dropCockpitPack() { pack = null; loading = null; }   // testing only: as if the file had never arrived
// (meshpack.js has already made sure every shape lies inside the file; this makes sure the list says what this code needs)
function checkCockpit(p) {
    const M = p.head.meta, md = p.head.models, num = v => typeof v === 'number' && isFinite(v), nums = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(num), bad = why => { throw new Error('cockpit file: ' + why); };
    for (const k of ['wheel', 'hands', 'armFore', 'armUpper', 'tub', 'paint']) if (!md[k] || !Array.isArray(md[k].lods) || md[k].lods.length < 2) bad('no ' + k);
    for (const k of ['wheel', 'hands', 'armFore', 'tub', 'paint']) if (!md[k].lods[0].length || !md[k].lods[1].length) bad('empty ' + k);
    if (!nums(M.wheelAt, 2) || !num(M.tilt) || !num(M.face) || !nums(M.wrist, 3) || !nums(M.shoulder, 3) || !nums(M.bend, 3) || !(M.upper > 0.1) || !(M.lower > 0.1)) bad('measurements');
    if (!M.screen || !['w', 'h', 'x', 'y'].every(k => num(M.screen[k])) || !M.mirror || !['x', 'y', 'z', 'ry', 'rz', 'power'].every(k => num(M.mirror[k]))) bad('measurements');
    if (!Array.isArray(M.controls) || M.controls.some(c => !nums(c, 3) || typeof c[4] !== 'string')) bad('controls');
}
// The little screen on the wheel: a row of rev lights, then gear, speed, your place and the lap, and a lamp when DRS is
// open. Redrawn about 12 times a second, and only when something on it has changed. (Both cockpits use it.)
const LEDS = 15, LED_COLOURS = ['#3df07f', '#3df07f', '#3df07f', '#3df07f', '#3df07f', '#ff3b24', '#ff3b24', '#ff3b24', '#ff3b24', '#ff3b24', '#4aa8ff', '#4aa8ff', '#4aa8ff', '#4aa8ff', '#4aa8ff'];
function dashScreen() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = NEAR_SHARP;
    const x = c.getContext('2d'); let last = '', t = 1;
    function draw(info, units) {
        const w = c.width, hh = c.height, v = Math.round(info.speed), lit = Math.round(Math.max(0, Math.min(1, (info.rpm - 0.2) / 0.74)) * LEDS);
        const flash = lit >= LEDS && (performance.now() % 180) < 90;   // (right at the top of the revs the whole row blinks: time to change up)
        const key = v + '|' + info.gear + '|' + lit + '|' + flash + '|' + (info.pos || 0) + '|' + (info.lap || 0) + '|' + units + '|' + (info.drs ? 1 : 0); if (key === last) return; last = key;
        x.fillStyle = '#050608'; x.fillRect(0, 0, w, hh);
        for (let i = 0; i < LEDS; i++) { const on = i < lit && !flash; x.fillStyle = on ? LED_COLOURS[i] : '#1a1c21'; if (on) { x.shadowColor = LED_COLOURS[i]; x.shadowBlur = 7; } x.beginPath(); x.arc(16.5 + i * 15.9, 14, 5.6, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0; }
        x.fillStyle = '#0d1016'; x.beginPath(); x.roundRect(4, 28, w - 8, hh - 32, 8); x.fill();
        x.strokeStyle = '#27303c'; x.lineWidth = 2; x.beginPath(); x.moveTo(88, 36); x.lineTo(88, hh - 12); x.moveTo(168, 36); x.lineTo(168, hh - 12); x.stroke();
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = '#00e5ff'; x.font = '900 100px Orbitron, Arial, sans-serif'; x.fillText(String(info.gear), w * 0.5, hh * 0.63);
        x.fillStyle = '#f4f6f8'; x.font = '900 36px Orbitron, "Exo 2", Arial, sans-serif'; x.fillText(String(v), 46, hh * 0.47);
        x.fillStyle = '#93a0b0'; x.font = '700 15px "Exo 2", Arial, sans-serif'; x.fillText(units === 'mph' ? 'MPH' : 'KM/H', 46, hh * 0.68);
        // the DRS lamp: bright green while the flap is open
        x.fillStyle = info.drs ? '#25e06c' : '#141a22'; x.beginPath(); x.roundRect(17, hh * 0.79, 58, 22, 5); x.fill();
        x.fillStyle = info.drs ? '#04130a' : '#3a4656'; x.font = '900 15px "Exo 2", Arial, sans-serif'; x.fillText('DRS', 46, hh * 0.79 + 12);
        if (info.pos) { x.fillStyle = '#ffb300'; x.font = '900 34px Orbitron, Arial, sans-serif'; x.fillText('P' + info.pos, 211, hh * 0.44); }
        if (info.lap) { x.fillStyle = '#f4f6f8'; x.font = '700 19px "Exo 2", Arial, sans-serif'; x.fillText('LAP ' + info.lap + (info.laps ? '/' + info.laps : ''), 211, hh * 0.78); }
        else if (!info.pos) { x.fillStyle = '#ffb300'; x.font = '700 20px "Exo 2", Arial, sans-serif'; x.fillText('GEAR', 211, hh * 0.6); }
        tex.needsUpdate = true;
    }
    return { tex, tick(info, dt, units) { t += dt; if (t < 0.08) return; t = 0; draw(info, units); } };
}
// the mirrors' stand-in picture, until the race gives them the view behind (and on Low graphics, which never does):
// dark and glassy, sky above, road below
function mirrorStandIn() {
    return canvasTex(64, 32, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5d6c80'); gr.addColorStop(0.46, '#93a0ae'); gr.addColorStop(0.5, '#2c3138'); gr.addColorStop(1, '#16181c'); x.fillStyle = gr; x.fillRect(0, 0, w, h); const sh = x.createLinearGradient(0, 0, w, h); sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,0.16)'); sh.addColorStop(0.6, 'rgba(255,255,255,0)'); x.fillStyle = sh; x.fillRect(0, 0, w, h); }, true);
}
// the soft shadows from Blender: deepest where a glove grips, a button sits in its seat, an arm lies along the tub
const ckShade = a => 0.34 + 0.66 * Math.min(1, a * 1.08);
const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), E3 = new THREE.Vector3(), S3 = new THREE.Vector3(), W3 = new THREE.Vector3(), D3 = new THREE.Vector3(), BX = new THREE.Vector3(), BZ = new THREE.Vector3();

function packCockpit(design, units, { low = false } = {}) {
    const F = formulaFrame(design), M = pack.head.meta, P = pack.head.parts, MD = pack.head.models, g = new THREE.Group(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const eye = V3(F.at(F.helmet.m) - 0.02, F.helmet.y - 0.03, 0);   // (a little back in the helmet, so the halo's top bar doesn't fill the view)
    // the team's colours, by the names the file uses: the sleeves ('suit') and the surround ('paint') in the car's paint
    const paint = new THREE.Color(design.paint), named = { suit: design.paint, paint: design.paint, accent: design.caliper || '#FFB300', stripe: '#eef0f3', cuff: '#' + paint.clone().multiplyScalar(0.32).getHexString() };
    const colour = e => named[e.col] || '#ffffff', list = (name, q) => MD[name].lods[q].map(i => P[i]);
    const screen = dashScreen(), standIn = mirrorStandIn();
    const mats = {
        hard: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12 }),            // the wheel, its buttons and paddles, the gloves
        soft: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),                           // sleeves, and the tub's dark walls
        paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.35 }),         // the surround and the headrest's sides, in the car's paint
        screen: new THREE.MeshBasicMaterial({ map: screen.tex }),                                                // (it shines by itself: the dash glows at night)
        print: null,
        mirror: new THREE.MeshBasicMaterial({ color: 0xffffff, map: standIn, side: THREE.DoubleSide })
    };
    // ---------- the steering wheel, on its column tilted towards the driver; 'spin' turns with the steering ----------
    const dy = F.dy, col = new THREE.Group(); col.position.set(F.at(F.wheelM), F.wheelY, 0); col.rotation.z = M.tilt; g.add(col);
    const spin = new THREE.Group(); col.add(spin);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(M.screen.w, M.screen.h), mats.screen); sc.rotation.y = -Math.PI / 2; sc.position.set(M.screen.x, M.screen.y, 0); spin.add(sc);
    // ---------- the mirrors' glass, set in the car's own mirror shells (one shape: the right-hand one first) ----------
    const glass = (() => {
        const m = M.mirror, N = 20, pos = [], uv = [], idx = [], sp = v => Math.sign(v) * Math.pow(Math.abs(v), m.power);
        for (const sd of [1, -1]) {
            const o = pos.length / 3; pos.push(m.x, m.y + dy, sd * m.z); uv.push(0.5, 0.5);
            for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, y = sp(Math.sin(a)), z = sp(Math.cos(a)); pos.push(m.x, m.y + dy + y * m.ry, sd * m.z + z * m.rz); uv.push(0.5 + z * 0.5, 0.5 + y * 0.5); }
            for (let i = 0; i < N; i++) idx.push(o, o + 1 + i, o + 1 + (i + 1) % N);
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
        const mesh = new THREE.Mesh(geo, mats.mirror); mesh.userData.each = N * 3; g.add(mesh); return mesh;
    })();

    // ---------- the two levels of detail: each is made the first time it is wanted ----------
    const made = [null, null]; let now = null;
    // where a point of the wheel is in the car, with the wheel turned (the same sums as the two groups above)
    const cT = Math.cos(M.tilt), sT = Math.sin(M.tilt), wx = F.at(F.wheelM), wy = F.wheelY;
    const onWheel = (out, x, y, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn), y2 = y * c - z * s; return out.set(wx + x * cT - y2 * sT, wy + x * sT + y2 * cT, y * s + z * c); };
    function level(q) {
        if (made[q]) return made[q];
        const L = { q, meshes: [] }, keep = m => { m.castShadow = m.receiveShadow = false; m.frustumCulled = false; L.meshes.push(m); return m; };
        // the wheel and both gloves: one shape
        L.wheel = keep(new THREE.Mesh(mergeParts(pack, [...list('wheel', q), ...list('hands', q)], { colour, shade: ckShade }).geometry, mats.hard)); spin.add(L.wheel);
        // the printing beside the buttons and dials (made-up labels): one small picture, made once
        if (!q) {
            if (!mats.print) {
                const cw = 128, ch = 40, tex = canvasTex(512, 128, (x) => { x.clearRect(0, 0, 512, 128); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#dfe3ea'; M.controls.forEach((c, i) => { const t = c[4] === '-' ? '−' : c[4]; x.font = `800 ${t.length > 4 ? 23 : 27}px "Exo 2", Arial, sans-serif`; x.fillText(t, (i % 4 + 0.5) * cw, (Math.floor(i / 4) + 0.5) * ch + 1); }); });
                tex.anisotropy = NEAR_SHARP;
                mats.print = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.6, emissive: 0x30343a, emissiveMap: tex });   // (a faint glow of its own, so the labels can be read at night)
            }
            const pos = [], uv = [], idx = [], cw = 128 / 512, ch = 40 / 128, x0 = M.face - 0.0013;   // (just proud of the face panel)
            M.controls.forEach(([z, y, r, , , dial], i) => {
                const w = 0.0075, h = w * 40 / 128 * 2, cy = y + r * (dial ? 1.66 : 1.34) + h * 0.5 + 0.0012, u0 = (i % 4) * cw, v1 = 1 - Math.floor(i / 4) * ch, o = pos.length / 3;
                pos.push(x0, cy - h, z - w, x0, cy - h, z + w, x0, cy + h, z + w, x0, cy + h, z - w); uv.push(u0, v1 - ch, u0 + cw, v1 - ch, u0 + cw, v1, u0, v1); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
            });
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
            L.print = keep(new THREE.Mesh(geo, mats.print)); L.print.renderOrder = 2; spin.add(L.print);
        }
        // the painted surround
        L.paint = keep(new THREE.Mesh(mergeParts(pack, list('paint', q), { colour, shade: ckShade }).geometry, mats.paint)); L.paint.position.y = dy; g.add(L.paint);
        // the tub's walls and both arms: ONE shape. The walls never move; the arms' points are laid along their bones.
        const tub = mergeParts(pack, list('tub', q), { colour, shade: ckShade }).geometry, limbs = [];
        const fore = mergeParts(pack, list('armFore', q), { colour, shade: ckShade }).geometry, upper = MD.armUpper.lods[q].length ? mergeParts(pack, list('armUpper', q), { colour, shade: ckShade }).geometry : null;
        const shapes = [tub, fore, fore, ...(upper ? [upper, upper] : [])], count = s => s.attributes.position.count, nv = shapes.reduce((t, s) => t + count(s), 0);
        const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), colr = new Float32Array(nv * 3), idx = [];
        { let v = 0; for (const s of shapes) { pos.set(s.attributes.position.array, v * 3); nor.set(s.attributes.normal.array, v * 3); colr.set(s.attributes.color.array, v * 3); const I = s.index.array; for (let i = 0; i < I.length; i++) idx.push(v + I[i]); limbs.push(v); v += count(s); } }
        if (dy) for (let i = 1; i < count(tub) * 3; i += 3) pos[i] += dy;
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colr, 3)); geo.setIndex(idx);
        geo.attributes.position.setUsage(THREE.DynamicDrawUsage); geo.attributes.normal.setUsage(THREE.DynamicDrawUsage);
        L.body = keep(new THREE.Mesh(geo, mats.soft)); g.add(L.body);
        // (templates: a limb's own points, lying along +y from its joint. Only the arms' part of the shape is sent to the graphics chip again)
        const tF = { P: fore.attributes.position.array.slice(), N: fore.attributes.normal.array.slice() }, tU = upper && { P: upper.attributes.position.array.slice(), N: upper.attributes.normal.array.slice() };
        const first = limbs[1] * 3, span = (nv - limbs[1]) * 3;
        tub.dispose(); fore.dispose(); if (upper) upper.dispose();
        // lay one limb from a to b (stretched a little if it must reach further than its own length)
        const lay = (start, t, a, b, len) => {
            D3.subVectors(b, a); const k = D3.length() / len; D3.normalize();
            BX.set(0, 1, 0).addScaledVector(D3, -D3.y); if (BX.lengthSq() < 1e-6) BX.set(1, 0, 0); BX.normalize(); BZ.crossVectors(BX, D3);   // (its top stays uppermost, so the stripes never roll over)
            const TP = t.P, TN = t.N;
            for (let i = 0, o = start * 3; i < TP.length; i += 3, o += 3) {
                const x = TP[i], y = TP[i + 1] * k, z = TP[i + 2], nx = TN[i], ny = TN[i + 1], nz = TN[i + 2];
                pos[o] = a.x + BX.x * x + D3.x * y + BZ.x * z; pos[o + 1] = a.y + BX.y * x + D3.y * y + BZ.y * z; pos[o + 2] = a.z + BX.z * x + D3.z * y + BZ.z * z;
                nor[o] = BX.x * nx + D3.x * ny + BZ.x * nz; nor[o + 1] = BX.y * nx + D3.y * ny + BZ.y * nz; nor[o + 2] = BX.z * nx + D3.z * ny + BZ.z * nz;
            }
        };
        // Each arm: its hand is on the wheel wherever the wheel has taken it, its shoulder stays by your side (coming
        // forward a little if the hand is far away), and the elbow bends to suit: down and a little out, lifting and
        // swinging out as the hand climbs towards the top of the wheel, as a driver's does.
        const U = M.upper, Lo = M.lower, REACH = U + Lo - 0.006, rest = onWheel(W3, M.wrist[0], M.wrist[1], M.wrist[2], 0).y;
        L.reach = turn => {
            [1, -1].forEach((sd, n) => {
                onWheel(W3, M.wrist[0], M.wrist[1], sd * M.wrist[2], turn);
                S3.set(M.shoulder[0], M.shoulder[1] + dy, sd * M.shoulder[2]); D3.subVectors(W3, S3);
                let d = D3.length(); if (!(d > 1e-4)) return;
                if (d > REACH) { S3.addScaledVector(D3, Math.min(0.07, d - REACH) / d); D3.subVectors(W3, S3); d = D3.length(); }
                const r = Math.min(d, REACH), along = (U * U - Lo * Lo + r * r) / (2 * r), off = Math.sqrt(Math.max(0, U * U - along * along));
                A3.copy(D3).divideScalar(d);
                const t = Math.max(0, Math.min(1, (W3.y - rest) / 0.13)), lift = t * t * (3 - 2 * t);
                B3.set(M.bend[0], M.bend[1] + 0.75 * lift, sd * (M.bend[2] + 0.55 * lift)); B3.addScaledVector(A3, -B3.dot(A3));
                if (B3.lengthSq() < 1e-8) { B3.set(0, 0, sd); B3.addScaledVector(A3, -B3.dot(A3)); }
                B3.normalize(); E3.copy(S3).addScaledVector(A3, along).addScaledVector(B3, off);
                lay(limbs[1 + n], tF, E3, W3, Lo); if (tU) lay(limbs[3 + n], tU, S3, E3, U);
            });
            for (const k of ['position', 'normal']) { const at = geo.attributes[k]; at.clearUpdateRanges(); at.addUpdateRange(first, span); at.needsUpdate = true; }
        };
        L.reach(0);
        return (made[q] = L);
    }
    let turnNow = null;
    function setDetail(lowNow) {
        const L = level(lowNow ? 1 : 0); if (L === now) return;
        for (const m of made) if (m) for (const o of m.meshes) o.visible = m === L;
        now = L; turnNow = null;
    }
    setDetail(low);

    function update(info, dt) {
        const turn = -info.steer * 2.2;   // (the car steers less the faster it goes: about 80 degrees of wheel at a crawl, 30 in a quick corner, so your arms never cross the screen)
        if (turn !== turnNow && isFinite(turn)) { turnNow = turn; spin.rotation.x = turn; now.reach(turn); }
        screen.tick(info, dt, units);
    }
    function dispose() { for (const m of made) if (m) for (const o of m.meshes) o.geometry.dispose(); sc.geometry.dispose(); glass.geometry.dispose(); screen.tex.dispose(); standIn.dispose(); for (const m of Object.values(mats)) if (m) { if (m === mats.print) m.map.dispose(); m.dispose(); } }
    function setMirror(t) { const m = mats.mirror; if (m.map === t) return; m.map = t; m.needsUpdate = true; }
    // (a bump can knock a mirror off the car: its glass goes with it. right, left: is each still there?)
    function setMirrors(right, left) { const n = glass.userData.each; glass.visible = right || left; glass.geometry.setDrawRange(right ? 0 : n, right && left ? n * 2 : n); }
    function setUnits(u) { units = u; }
    // the 'bonnet' camera is the TV camera on top of the airbox, looking down the car over the driver's helmet and the halo
    const bonnet = V3(F.at(2.95) + 0.1, F.spineTop(2.95) + 0.26, 0);   // (high enough that the helmet sits below the speed readout)
    // openTop: the race keeps drawing the car itself, close up; drop: how far down each of the two views looks at 10 m; mirrorFrom: where the mirrors' view is taken from
    return { group: g, eye, bonnet, style: 'formula', made: 'blender', glass: null, update, dispose, setMirror, setMirrors, setDetail, setUnits, openTop: true, drop: [1.7, 0.75], mirrorFrom: V3(-0.36, 0.34, 0),
        debug: () => ({ level: now.q, meshes: now.meshes.length + 2, turn: turnNow, arms: Array.from(now.body.geometry.attributes.position.array.slice(-12)) }) };
}

// =====================================================================
//  THE PLAIN COCKPIT, MADE IN CODE (the one before the Blender-made one)
// =====================================================================
// Kept as the fallback: it is used only if models/cockpit.bin could not be fetched or is damaged, so that the view from
// the driver's seat always works. A steering wheel (squared-off grips, a screen, rev lights, buttons and dials, gear
// paddles behind), gloves and sleeves, the padding round the cockpit's edge, its carbon walls, and the mirrors' glass.
// Nothing on it is copied from a real car, and it carries no maker's name. About a dozen things to draw.
const armUp = new THREE.Vector3(0, 1, 0), armDir = new THREE.Vector3(), handAt = new THREE.Vector3(), elbowAt = new THREE.Vector3();
const ELBOW_OUT = [0.02, 0.1, 0.07];   // (how far an elbow moves, in metres, when its hand is at the top of the wheel: forwards, up, outwards)
// a picture that repeats (weaves, rubber, stitching)
function tileTex(w, h, draw, rx = 1, ry = 1) { const t = canvasTex(w, h, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = NEAR_SHARP; return t; }
// carbon fibre: a twill weave (each strand passes over two and under two), with a soft shine along each strand
function paintWeave(x, w, h, cell, lo = 16, hi = 52) {
    for (let j = 0; j < h / cell; j++) for (let i = 0; i < w / cell; i++) {
        const across = ((i + j) & 3) < 2, g = across ? x.createLinearGradient(0, j * cell, 0, (j + 1) * cell) : x.createLinearGradient(i * cell, 0, (i + 1) * cell, 0), top = across ? hi : hi * 0.72;
        g.addColorStop(0, `rgb(${lo},${lo},${lo + 2})`); g.addColorStop(0.5, `rgb(${top},${top + 1},${top + 5})`); g.addColorStop(1, `rgb(${lo},${lo},${lo + 2})`);
        x.fillStyle = g; x.fillRect(i * cell, j * cell, cell, cell);
    }
}
// several shapes joined into one thing to draw, each with its own plain colour (rounded: keep each shape's own smooth
// shading, for soft things like gloves, instead of giving every little face its own flat shade)
function joinColoured(parts, rounded = false) {
    const pos = [], nor = [], uv = [], col = [], c = new THREE.Color();
    for (const [g0, colour] of parts) {
        const g = g0.index ? g0.toNonIndexed() : g0; if (!rounded || !g.attributes.normal) g.computeVertexNormals();
        const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv; c.set(colour);
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); col.push(c.r, c.g, c.b); }
        g0.dispose(); if (g !== g0) g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
}
// a box with rounded edges, w across (x), h high (y), d deep (z)
function roundBox(w, h, d, r) {
    const b = Math.min(r, d / 2 - 1e-4, w / 2 - 1e-4, h / 2 - 1e-4), hw = w / 2 - b, hh = h / 2 - b, rr = Math.max(1e-4, Math.min(r, hw, hh)), s = new THREE.Shape();
    s.moveTo(-hw + rr, -hh); s.lineTo(hw - rr, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + rr); s.lineTo(hw, hh - rr); s.quadraticCurveTo(hw, hh, hw - rr, hh);
    s.lineTo(-hw + rr, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - rr); s.lineTo(-hw, -hh + rr); s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
    return g.translate(0, 0, -(d - 2 * b) / 2);
}
const tubeGeo = (pts, r, seg = 8, round = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, round, false);
const ballGeo = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 10, 8).scale(sx, sy, sz).translate(x, y, z);

// --- the steering wheel's measurements (metres; z across the wheel, y up it, both from its middle) ---
const WHEEL = { halfW: 0.138, top: 0.064, bottom: -0.062, horn: 0.074, grip: 0.12, body: 0.072, thick: 0.022, faceW: 0.29, faceH: 0.29 * 576 / 1024 };
const DISPLAY = { w: 0.094, h: 0.059, y: 0.0255 };   // the screen and the row of rev lights above it
// every button and dial on the wheel's face: [z, y, radius, colour, label, is it a dial?]. Made-up labels, no brands.
const CONTROLS = [
    [-0.0595, 0.047, 0.0062, '#19c15a', 'N'], [-0.0595, 0.026, 0.0062, '#ffc21a', 'PIT'], [-0.0595, 0.005, 0.0062, '#2f7dff', 'RAIN'],
    [0.0595, 0.047, 0.0062, '#e5231b', 'DRS'], [0.0595, 0.026, 0.0062, '#f2f4f7', 'TALK'], [0.0595, 0.005, 0.0062, '#ff7a1a', 'OK'],
    [-0.024, -0.014, 0.0052, '#b05cff', '+'], [0.024, -0.014, 0.0052, '#19d3e0', '-'],
    [-0.044, -0.038, 0.0105, '#2f6fe0', 'MIX', true], [0, -0.039, 0.012, '#d7261e', 'BRAKES', true], [0.044, -0.038, 0.0105, '#e8b21a', 'GRIP', true]
];
// the picture on the wheel's face: carbon weave, the screen's surround, and the printing round each button and dial
function wheelFace() {
    const { faceW: FW, faceH: FH } = WHEEL;
    const t = canvasTex(1024, 576, (x, w, h) => {
        const X = z => (z / FW + 0.5) * w, Y = y => (0.5 - y / FH) * h, S = m => m / FW * w;
        paintWeave(x, w, h, 8);
        const sheen = x.createLinearGradient(0, 0, w, h); sheen.addColorStop(0, 'rgba(255,255,255,0.07)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
        x.fillStyle = sheen; x.fillRect(0, 0, w, h);
        x.fillStyle = '#16171b'; x.fillRect(0, h - 14, w, 14);   // (a plain strip: the wheel's edges are cut from it)
        // the screen's surround: a raised matt frame
        const dw = S(DISPLAY.w) + 16, dh = S(DISPLAY.h) + 16, dx = X(0) - dw / 2, dy = Y(DISPLAY.y) - dh / 2;
        x.fillStyle = '#0a0b0d'; x.beginPath(); x.roundRect(dx, dy, dw, dh, 12); x.fill();
        x.strokeStyle = 'rgba(190,198,210,0.5)'; x.lineWidth = 2; x.beginPath(); x.roundRect(dx + 1, dy + 1, dw - 2, dh - 2, 11); x.stroke();
        // each control: a dark seat with a bright ring, its name printed above; dials get numbered marks all round
        x.textAlign = 'center'; x.textBaseline = 'middle';
        for (const [z, y, r, colour, label, dial] of CONTROLS) {
            const cx = X(z), cy = Y(y), R = S(r);
            x.fillStyle = '#08090b'; x.beginPath(); x.arc(cx, cy, R * (dial ? 1.62 : 1.3), 0, Math.PI * 2); x.fill();
            x.strokeStyle = dial ? 'rgba(200,206,216,0.55)' : colour; x.globalAlpha = dial ? 1 : 0.75; x.lineWidth = dial ? 1.5 : 2.5; x.beginPath(); x.arc(cx, cy, R * (dial ? 1.6 : 1.24), 0, Math.PI * 2); x.stroke(); x.globalAlpha = 1;
            if (dial) for (let k = 0; k < 10; k++) { const a = Math.PI * (0.75 + 1.5 * k / 9); x.strokeStyle = k > 6 ? colour : '#e8ebf0'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 1.22, cy + Math.sin(a) * R * 1.22); x.lineTo(cx + Math.cos(a) * R * 1.5, cy + Math.sin(a) * R * 1.5); x.stroke(); }
            x.fillStyle = '#e9ecf1'; x.font = '700 13px "Exo 2", Arial, sans-serif';
            x.fillText(label === '-' ? '\u2212' : label, cx, cy - R * (dial ? 1.62 : 1.3) - 9);
        }
        // a thin coloured line round the body, and fine panel lines out to the grips
        x.strokeStyle = 'rgba(210,216,226,0.28)'; x.lineWidth = 2;
        for (const sd of [1, -1]) { x.beginPath(); x.moveTo(X(sd * 0.071), Y(0.046)); x.lineTo(X(sd * 0.071), Y(-0.042)); x.stroke(); }
    }, true);
    t.anisotropy = NEAR_SHARP; return t;
}
// the wheel's body: one flat carbon plate with a hole each side for your fingers, squared off at the top and bottom
function wheelPlate() {
    const W = WHEEL, s = new THREE.Shape(), a = W.halfW, b = W.body, k = 0.014;
    s.moveTo(-b, W.top); s.lineTo(b, W.top); s.quadraticCurveTo(b + 0.018, W.top, b + 0.03, W.horn); s.lineTo(a - k, W.horn); s.quadraticCurveTo(a, W.horn, a, W.horn - k);
    s.lineTo(a, -W.horn + k); s.quadraticCurveTo(a, -W.horn, a - k, -W.horn); s.lineTo(b + 0.03, -W.horn); s.quadraticCurveTo(b + 0.018, W.bottom, b, W.bottom);
    s.lineTo(-b, W.bottom); s.quadraticCurveTo(-b - 0.018, W.bottom, -b - 0.03, -W.horn); s.lineTo(-a + k, -W.horn); s.quadraticCurveTo(-a, -W.horn, -a, -W.horn + k);
    s.lineTo(-a, W.horn - k); s.quadraticCurveTo(-a, W.horn, -a + k, W.horn); s.lineTo(-b - 0.03, W.horn); s.quadraticCurveTo(-b - 0.018, W.top, -b, W.top);
    for (const sd of [1, -1]) {   // the finger holes, between the body and each grip
        const z0 = sd * (b + 0.003), z1 = sd * (W.grip - 0.019), y0 = -0.041, y1 = 0.045, r = 0.008 * sd, hole = new THREE.Path();
        hole.moveTo(z0 + r, y0); hole.lineTo(z1 - r, y0); hole.quadraticCurveTo(z1, y0, z1, y0 + 0.008); hole.lineTo(z1, y1 - 0.008); hole.quadraticCurveTo(z1, y1, z1 - r, y1);
        hole.lineTo(z0 + r, y1); hole.quadraticCurveTo(z0, y1, z0, y1 - 0.008); hole.lineTo(z0, y0 + 0.008); hole.quadraticCurveTo(z0, y0, z0 + r, y0); s.holes.push(hole);
    }
    const bev = 0.003, g = new THREE.ExtrudeGeometry(s, { depth: W.thick - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.002, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -(W.thick - bev * 2) / 2); g.rotateY(-Math.PI / 2);   // (now z is across the wheel and its face looks back at the driver, towards -x)
    // the face takes the picture; the edges and the back are plain carbon
    const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { if (Nn.getX(i) < -0.9) U.setXY(i, P.getZ(i) / W.faceW + 0.5, P.getY(i) / W.faceH + 0.5); else U.setXY(i, 0.5, 0.012); }
    return g;
}

function formulaCockpit(design, units) {
    const F = formulaFrame(design), g = new THREE.Group(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const eye = V3(F.at(F.helmet.m) - 0.02, F.helmet.y - 0.03, 0);   // (a little back in the helmet, so the halo's top bar doesn't fill the view)
    const team = design.paint, accent = design.caliper || '#FFB300', GLOVE = '#2b2f37', W = WHEEL, cuff = '#' + new THREE.Color(team).multiplyScalar(0.3).getHexString();
    const mats = {
        face: new THREE.MeshStandardMaterial({ map: wheelFace(), roughness: 0.55, metalness: 0.15 }),
        rubber: new THREE.MeshStandardMaterial({ color: 0x8a8d94, roughness: 0.95, map: tileTex(32, 32, (x, w) => {   // dimpled rubber on the grips
            x.fillStyle = '#3a3c42'; x.fillRect(0, 0, w, w); for (const [cx, cy] of [[8, 8], [24, 24]]) { x.fillStyle = '#17181b'; x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill(); x.fillStyle = '#5a5d66'; x.beginPath(); x.arc(cx - 1.5, cy - 1.5, 1.6, 0, 7); x.fill(); }
        }, 7, 14) }),
        bits: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 }),          // buttons, dials, paddles, the hub
        glove: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
        carbon: new THREE.MeshStandardMaterial({ color: 0xc8ccd4, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, map: tileTex(64, 64, (x, w, h) => paintWeave(x, w, h, 8, 14, 44)) }),
        pad: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide, map: tileTex(64, 64, (x, w, h) => {   // soft black padding with a line of stitching
            x.fillStyle = '#1b1c20'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
            x.fillStyle = '#8f949e'; for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 3, 14, 10, 2.5);
        }) }),
        soft: new THREE.MeshStandardMaterial({ color: 0x2b2e35, roughness: 0.9 }),
        mirror: new THREE.MeshBasicMaterial({ color: 0xffffff })
    };
    // ---------- the steering wheel, on a short column tilted towards the driver; 'spin' turns with the steering ----------
    const col = new THREE.Group(); col.position.set(F.at(F.wheelM), F.wheelY, 0); col.rotation.z = -0.3; g.add(col);
    const spin = new THREE.Group(); col.add(spin);
    const put = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); spin.add(m); return m; };
    const faceX = -W.thick / 2;                                          // the face of the wheel (the side you see)
    put(wheelPlate(), mats.face);
    // the grips: rubber, a little fatter than the plate
    put(joinColoured([1, -1].map(sd => [new THREE.CapsuleGeometry(0.0195, 0.08, 4, 14).scale(0.94, 1, 1).translate(0, 0, sd * W.grip), '#ffffff'])), mats.rubber);
    // buttons and dials standing up from the face, the gear paddles behind, and the hub the wheel clips on to
    {
        const parts = [];
        for (const [z, y, r, colour, , dial] of CONTROLS) {
            const hgt = dial ? 0.0095 : 0.0045;
            parts.push([new THREE.CylinderGeometry(r * (dial ? 0.8 : 0.86), r, hgt, dial ? 12 : 14).rotateZ(Math.PI / 2).translate(faceX - hgt / 2, y, z), dial ? '#2a2c31' : colour]);
            if (dial) {   // a coloured cap, and a white mark showing where it is set
                parts.push([new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.002, 12).rotateZ(Math.PI / 2).translate(faceX - hgt - 0.001, y, z), colour]);
                parts.push([new THREE.BoxGeometry(0.0022, r * 0.7, 0.0024).translate(faceX - hgt - 0.002, y + r * 0.42, z), '#ffffff']);
            }
        }
        for (const sd of [1, -1]) {
            parts.push([roundBox(0.078, 0.058, 0.004, 0.0018).rotateY(-Math.PI / 2).translate(0.026, 0.049, sd * 0.098), '#08090a']);          // gear paddles: up on the right, down on the left
            parts.push([roundBox(0.05, 0.03, 0.004, 0.0018).rotateY(-Math.PI / 2).translate(0.03, -0.052, sd * 0.07), '#08090a']);           // and the two smaller ones for the start
            parts.push([new THREE.BoxGeometry(0.02, 0.008, 0.008).translate(0.017, 0.05, sd * 0.07), '#191a1e']);
        }
        parts.push([new THREE.CylinderGeometry(0.03, 0.034, 0.045, 18).rotateZ(Math.PI / 2).translate(0.033, 0, 0), '#3b3e46']);
        parts.push([new THREE.CylinderGeometry(0.036, 0.036, 0.007, 18).rotateZ(Math.PI / 2).translate(0.05, 0, 0), '#c7982f']);              // the gold ring of its quick-release
        put(joinColoured(parts), mats.bits);
    }
    // its screen: a row of rev lights, then gear, speed, your place and the lap
    const screen = dashScreen();
    const sc = put(new THREE.PlaneGeometry(DISPLAY.w, DISPLAY.h), new THREE.MeshBasicMaterial({ map: screen.tex }), faceX - 0.0009, DISPLAY.y, 0); sc.rotation.y = -Math.PI / 2;

    // ---------- gloves on the grips (they turn with the wheel) ----------
    // Each hand is a fist round its grip, every part of it rounded: the back of the hand on the outside with a panel in
    // the team's colour, four fingers that curl right round the far side of the grip and come back into view on the
    // inside, the thumb lying up the near side, and one moulded pad across the knuckles. (The strap round the wrist and
    // its fastening are on the end of the forearm: see the sleeve's picture below.)
    const hands = [], gloveParts = [], blob = (rx, ry, rz, x, y, z, across = 14, down = 9) => new THREE.SphereGeometry(1, across, down).scale(rx, ry, rz).translate(x, y, z);
    for (const sd of [1, -1]) {
        const zg = sd * W.grip, Z = o => zg + sd * o;                     // (o: metres outwards from the middle of the grip)
        gloveParts.push([blob(0.04, 0.047, 0.0178, -0.012, -0.002, Z(0.03), 16, 10), GLOVE]);                              // the back of the hand
        gloveParts.push([blob(0.025, 0.03, 0.0062, -0.009, -0.001, Z(0.0452), 12, 8), team]);                              // a padded panel on it, in the team's colour
        gloveParts.push([new THREE.CapsuleGeometry(0.0062, 0.034, 3, 8).rotateZ(Math.PI / 2).translate(-0.009, 0.0425, Z(0.031)), team]);   // ... and a roll of it over the top, where you see it
        gloveParts.push([blob(0.029, 0.031, 0.0245, -0.052, -0.002, Z(0.029), 12, 9), GLOVE]);                             // the wrist
        gloveParts.push([new THREE.CapsuleGeometry(0.0122, 0.06, 4, 10).scale(1, 1, 0.82).translate(0.0235, -0.001, Z(0.0362)), '#15161a']);   // the pad across the knuckles
        gloveParts.push([new THREE.CapsuleGeometry(0.0042, 0.052, 3, 7).translate(0.0305, -0.001, Z(0.0432)), accent]);    // ... with a raised rib along it
        for (let k = 0; k < 4; k++) {
            const y = 0.031 - k * 0.0215, r = k === 3 ? 0.0098 : 0.0108;
            gloveParts.push([tubeGeo([[0.012, y, Z(0.036)], [0.033, y, Z(0.027)], [0.042, y, Z(0.003)], [0.034, y - 0.001, Z(-0.02)], [0.016, y - 0.002, Z(-0.03)], [0.0, y - 0.002, Z(-0.031)], [-0.011, y - 0.002, Z(-0.025)]], r, 12, 9), k % 2 ? '#30343d' : GLOVE]);
            gloveParts.push([ballGeo(r, -0.011, y - 0.002, Z(-0.025)), '#474c57']);                                         // the fingertip, a paler grip patch
        }
        gloveParts.push([tubeGeo([[-0.03, -0.012, Z(0.023)], [-0.0365, 0.006, Z(0.012)], [-0.035, 0.024, Z(0.002)], [-0.031, 0.039, Z(-0.006)]], 0.0128, 10, 9), GLOVE]);   // the thumb, lying up the near side of the grip
        gloveParts.push([ballGeo(0.0128, -0.031, 0.039, Z(-0.006)), '#474c57']);
        gloveParts.push([blob(0.0155, 0.019, 0.0145, -0.031, -0.013, Z(0.021), 10, 8), GLOVE]);                            // the ball of the thumb
        const wrist = new THREE.Object3D(); wrist.position.set(-0.058, -0.004, Z(0.029)); spin.add(wrist);
        // the forearm: a sleeve in the team's colour with a ribbed cuff, and the glove's long cuff over the wrist
        const elbow = V3(eye.x - 0.03, eye.y - 0.34, sd * 0.215);
        hands.push({ wrist, elbow, arm: null, sd, restY: 0 });
    }
    put(joinColoured(gloveParts, true), mats.glove);
    {
        // (the forearm's outline from the elbow to the wrist: the sleeve, its ribbed cuff, the glove's cuff, and the strap round the wrist standing a little proud)
        const prof = [[0.045, 0], [0.043, 0.3], [0.039, 0.6], [0.0355, 0.74], [0.0375, 0.752], [0.0375, 0.806], [0.0345, 0.814], [0.037, 0.83], [0.0362, 0.893], [0.0381, 0.898], [0.0375, 0.953], [0.0346, 0.959], [0.0312, 0.974], [0.025, 1]];
        const geo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 18, Math.PI * 0.5), U = geo.attributes.uv, P = geo.attributes.position;
        for (let i = 0; i < P.count; i++) U.setY(i, P.getY(i));   // (the picture runs from the elbow, at the bottom, to the wrist)
        const sleeve = canvasTex(128, 512, (x, w, h) => {
            const Yv = v => (1 - v) * h, band = (v0, v1, colour) => { x.fillStyle = colour; x.fillRect(0, Yv(v1), w, Yv(v0) - Yv(v1)); };
            band(0, 0.752, team);
            for (const u of [0.3, 0.7]) { x.fillStyle = '#f2f3f5'; x.fillRect(w * u - 5, Yv(0.752), 3.5, h); x.fillRect(w * u + 2, Yv(0.752), 3.5, h); }   // twin white stripes down the sleeve
            // a stitched seam, and the soft folds of the cloth
            x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 2; x.setLineDash([5, 4]); for (const u of [0.02, 0.5]) { x.beginPath(); x.moveTo(w * u, Yv(0.752)); x.lineTo(w * u, h); x.stroke(); } x.setLineDash([]);
            for (const v of [0.08, 0.2, 0.31, 0.45, 0.56, 0.68]) { const gr = x.createLinearGradient(0, Yv(v) - 9, 0, Yv(v) + 9); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.26)'); gr.addColorStop(0.62, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, Yv(v) - 9, w, 18); }
            band(0.752, 0.81, cuff); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < w; i += 6) x.fillRect(i, Yv(0.81), 2.5, Yv(0.752) - Yv(0.81));      // the ribbed cuff, a darker shade of the sleeve
            x.fillStyle = accent; x.fillRect(0, Yv(0.81), w, 3); x.fillRect(0, Yv(0.752) - 3, w, 3);                                                         // with a thin line of the car's second colour each side of it
            band(0.81, 1, GLOVE); x.fillStyle = '#d6d9df'; x.fillRect(0, Yv(0.845), w, 3);                                                                      // the glove's cuff, with a pale hem
            // the strap round the wrist: a dark band with a line of stitching along each edge, and its fastening tab on the
            // back of the wrist (fuzzy grey, with a pull-end in the team's colour)
            band(0.898, 0.953, '#121317'); x.strokeStyle = 'rgba(214,217,223,0.55)'; x.lineWidth = 1.2; x.setLineDash([4, 3]); for (const v of [0.905, 0.946]) { x.beginPath(); x.moveTo(0, Yv(v)); x.lineTo(w, Yv(v)); x.stroke(); } x.setLineDash([]);
            for (const mirror of [false, true]) { const tw = w * 0.36, tx = mirror ? w * 0.52 : w * 0.12, ty = Yv(0.962), th = Yv(0.889) - ty; x.fillStyle = '#545a66'; x.beginPath(); x.roundRect(tx, ty, tw, th, 5); x.fill();   // (one on each side of the picture: each arm shows a different side of it)
              x.fillStyle = 'rgba(0,0,0,0.28)'; for (let i = 0; i < 90; i++) x.fillRect(tx + 2 + Math.random() * (tw - 4), ty + 2 + Math.random() * (th - 4), 1.3, 1.3); x.fillStyle = 'rgba(255,255,255,0.16)'; for (let i = 0; i < 60; i++) x.fillRect(tx + 2 + Math.random() * (tw - 4), ty + 2 + Math.random() * (th - 4), 1.2, 1.2);
              x.fillStyle = team; x.beginPath(); if (mirror) x.roundRect(tx, ty, 11, th, [5, 0, 0, 5]); else x.roundRect(tx + tw - 11, ty, 11, th, [0, 5, 5, 0]); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(tx + 0.75, ty + 0.75, tw - 1.5, th - 1.5, 5); x.stroke(); }
            x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, Yv(0.752) - 2, w, 3); x.fillRect(0, Yv(0.81) - 2, w, 3);
        }, true);
        sleeve.anisotropy = NEAR_SHARP;
        mats.suit = new THREE.MeshStandardMaterial({ map: sleeve, roughness: 0.85 });
        for (const h of hands) { h.arm = new THREE.Mesh(geo, mats.suit); g.add(h.arm); }
    }
    col.add(beam(V3(0.05, 0, 0), V3(0.22, 0, 0), 0.04, mats.soft));

    // ---------- round you: the padding on the cockpit's edge and its carbon walls ----------
    {
        const curve = new THREE.CatmullRomCurve3(rimPoints(F, 14), true), SEG = 84, RING = 8, up = V3(0, 1, 0), tan = V3(), inw = V3(), p = V3();
        const frontX = F.at(F.C0), floorY = 0.27 + F.dy, pad = { pos: [], uv: [], idx: [] }, wall = { pos: [], uv: [], idx: [] };
        let run = 0; const last = V3();
        for (let i = 0; i <= SEG; i++) {
            curve.getPointAt(i / SEG, p); curve.getTangentAt(i / SEG, tan); inw.crossVectors(tan, up).normalize(); if (i) run += p.distanceTo(last); last.copy(p);
            // (thin across the front, where it runs just above the top of the steering wheel; fat and soft down the sides)
            const k = Math.max(0, Math.min(1, (frontX - p.x - 0.03) / 0.16)), r = 0.011 + 0.012 * k * k * (3 - 2 * k);
            for (let j = 0; j <= RING; j++) { const a = j / RING * Math.PI * 2, o = Math.cos(a) * r, h = Math.sin(a) * r * 0.8; pad.pos.push(p.x - inw.x * (o + r * 0.3), p.y + h + r * 0.25, p.z - inw.z * (o + r * 0.3)); pad.uv.push(run / 0.06, j / RING); }
            wall.pos.push(p.x, p.y - 0.004, p.z, p.x + inw.x * 0.035, floorY, p.z + inw.z * 0.035); wall.uv.push(run / 0.09, 0, run / 0.09, (p.y - floorY) / 0.09);
            if (i) { const a = (i - 1) * (RING + 1), b = i * (RING + 1); for (let j = 0; j < RING; j++) pad.idx.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); const w0 = (i - 1) * 2, w1 = i * 2; wall.idx.push(w0, w1, w0 + 1, w0 + 1, w1, w1 + 1); }
        }
        for (const [d, mat] of [[pad, mats.pad], [wall, mats.carbon]]) {
            const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2)); geo.setIndex(d.idx); geo.computeVertexNormals();
            g.add(new THREE.Mesh(geo, mat));
        }
    }
    // ---------- the mirrors: they show the view behind once the race gives them a picture; until then (and on Low
    // graphics, which never does) a dark, glassy stand-in: sky above, road below ----------
    const standIn = mirrorStandIn();
    mats.mirror.map = standIn;
    {
        const glass = [], rims = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
        for (const sd of [1, -1]) {
            m4.compose(V3(F.at(F.mirror.m) - 0.004, F.mirror.y, sd * F.mirror.z), q.setFromEuler(e.set(0, -Math.PI / 2 - sd * 0.12, 0)), V3(0.074, 0.036, 1));
            glass.push([new THREE.CircleGeometry(1, 24).applyMatrix4(m4), '#ffffff']);
            rims.push([new THREE.RingGeometry(0.97, 1.09, 24).translate(0, 0, 0.02).applyMatrix4(m4), '#0c0d10']);   // a dark edge round the glass
        }
        g.add(new THREE.Mesh(joinColoured(glass), mats.mirror)); g.add(new THREE.Mesh(joinColoured(rims), mats.bits));
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    g.updateMatrixWorld(true); for (const h of hands) h.restY = g.worldToLocal(h.wrist.getWorldPosition(handAt)).y;   // (how high each wrist is with the wheel straight)

    function update(info, dt) {
        spin.rotation.x = -info.steer * 2.2;   // (the car steers less the faster it goes: about 80 degrees of wheel at a crawl, 30 in a quick corner, so your arms never cross the screen)
        // Each forearm stretches from its elbow to its wrist, wherever the wheel has taken it. As a hand climbs towards
        // the top of the wheel its elbow lifts and swings out, as a driver's does: the forearm then comes in from the
        // side, above the wheel, instead of lying across its face and hiding the screen.
        g.updateMatrixWorld(true);
        for (const h of hands) {
            g.worldToLocal(h.wrist.getWorldPosition(handAt));
            const t = Math.max(0, Math.min(1, (handAt.y - h.restY) / 0.13)), lift = t * t * (3 - 2 * t), E = ELBOW_OUT;
            elbowAt.set(h.elbow.x + E[0] * lift, h.elbow.y + E[1] * lift, h.elbow.z + h.sd * E[2] * lift);
            armDir.subVectors(handAt, elbowAt);
            const len = armDir.length(); h.arm.position.copy(elbowAt); h.arm.scale.y = len; h.arm.quaternion.setFromUnitVectors(armUp, armDir.divideScalar(len));
        }
        screen.tick(info, dt, units);
    }
    function dispose() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material !== mats.mirror) o.material.map.dispose(); o.material.dispose(); } }); standIn.dispose(); }
    function setMirror(t) { const m = mats.mirror; if (m.map === t) return; m.map = t; m.needsUpdate = true; }
    function setUnits(u) { units = u; }
    // the 'bonnet' camera is the TV camera on top of the airbox, looking down the car over the driver's helmet and the halo
    const bonnet = V3(F.at(2.95) + 0.1, F.spineTop(2.95) + 0.26, 0);   // (high enough that the helmet sits below the speed readout)
    // openTop: the race keeps drawing the car itself, close up; drop: how far down each of the two views looks at 10 m; mirrorFrom: where the mirrors' view is taken from
    return { group: g, eye, bonnet, style: 'formula', glass: null, update, dispose, setMirror, setUnits, openTop: true, drop: [1.7, 0.75], mirrorFrom: V3(-0.36, 0.34, 0) };
}

// The windscreen in bad weather. Measurements in metres on the glass: x across (0 = middle), y up the glass from its bottom edge.
// Drops land at random, grow a little, and at speed run up and outwards; snowflakes land and stay. Two wipers sweep side by
// side from the bottom edge and clear whatever they pass over. Drawn on a canvas about 25 times a second.
function windscreen(glassGeo, hb, ht, height, style) {
    const CW = 1024, CH = 512, c = document.createElement('canvas'); c.width = CW; c.height = CH; const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(glassGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    mesh.renderOrder = 3; mesh.visible = false;
    const halfAt = y => lerp(hb, ht, y / height);                       // the glass narrows towards the top
    const toPx = (px, py) => [(px / halfAt(py) * 0.5 + 0.5) * CW, (1 - py / height) * CH];
    const drops = [], R = Math.min(hb, ht) * 0.95, pivots = [-hb * 0.42, hb * 0.18];   // wiper length and pivot points (offset like a real car)
    let t = 0, paint = 0, wipe = 0, weather = 'sunny', prevAngle = 0;
    // wiper angle: 0 lying flat along the bottom, up to ~105 degrees, out and back
    const wiperAngle = s => { const k = (s % 1); return (k < 0.5 ? k * 2 : 2 - k * 2); };
    function update(info, dt) {
        weather = info.weather || 'sunny';
        const wet = weather === 'rain', snow = weather === 'snow';
        if (!wet && !snow && drops.length === 0) { mesh.visible = false; return; }
        mesh.visible = true; t += dt;
        const mps = info.mps || 0;
        // new drops: more when it's raining hard and you're moving into the rain
        const rate = wet ? 26 + mps * 2.2 : snow ? 9 + mps * 0.5 : 0;
        for (let n = Math.floor(rate * dt + Math.random()); n > 0; n--) {
            const py = Math.random() * height, w = halfAt(py);
            drops.push({ x: (Math.random() * 2 - 1) * w, y: py, r: snow ? 0.007 + Math.random() * 0.012 : 0.007 + Math.random() * 0.012, snow, a: 0.55 + Math.random() * 0.4, run: 0 });
        }
        // at speed the air pushes raindrops up the glass and out to the sides (snow sticks)
        const push = Math.max(0, mps - 7) * 0.02;
        for (const d of drops) if (!d.snow) { d.y += push * dt * (0.6 + d.r * 80); d.x += d.x * push * dt * 0.5; if (push > 0.05) d.run = Math.min(0.06, d.run + push * dt * 0.4); }
        // the wipers: faster in rain than snow; the blades clear what they sweep across
        const period = wet ? 1.15 : 1.6; wipe += dt / period;
        const ang = wiperAngle(wipe) * 1.83, a0 = Math.min(prevAngle, ang), a1 = Math.max(prevAngle, ang) + 0.02; prevAngle = ang;
        for (let i = drops.length - 1; i >= 0; i--) {
            const d = drops[i];
            if (d.y > height || Math.abs(d.x) > halfAt(Math.min(height, d.y)) * 1.02) { drops.splice(i, 1); continue; }
            for (const px of pivots) {
                const dx = d.x - px, r = Math.hypot(dx, d.y); if (r > R || r < 0.04) continue;
                const a = Math.atan2(d.y, -dx);                          // the blades sweep from the right-hand side round to the left
                if (a >= a0 - 0.03 && a <= a1 + 0.03) { drops.splice(i, 1); break; }
            }
        }
        if (drops.length > 700) drops.splice(0, drops.length - 700);
        paint += dt; if (paint < 0.04) return; paint = 0;
        x.clearRect(0, 0, CW, CH);
        for (const d of drops) {
            const [cx, cy] = toPx(d.x, d.y), rx = d.r / halfAt(d.y) * 0.5 * CW, ry = d.r / height * CH;
            if (d.snow) { x.fillStyle = `rgba(250,252,255,${d.a})`; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); continue; }
            if (d.run > 0.005) { x.strokeStyle = `rgba(200,215,230,${d.a * 0.35})`; x.lineWidth = Math.max(1, rx * 0.7); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - (d.x * 0.3) / halfAt(d.y) * CW * 0.2, cy + d.run / height * CH); x.stroke(); }
            const gr = x.createRadialGradient(cx - rx * 0.3, cy - ry * 0.3, 0, cx, cy, Math.max(rx, ry));
            gr.addColorStop(0, `rgba(255,255,255,${d.a})`); gr.addColorStop(0.35, `rgba(215,225,238,${d.a * 0.55})`); gr.addColorStop(0.8, `rgba(120,135,155,${d.a * 0.5})`); gr.addColorStop(1, `rgba(20,26,36,${d.a * 0.7})`);
            x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
        }
        // the wiper blades and arms
        for (const px of pivots) {
            const ex = px - Math.cos(ang) * R, ey = Math.sin(ang) * R;
            const [ax, ay] = toPx(px, 0.01), [bx, by] = toPx(ex, ey), [mx, my] = toPx(px - Math.cos(ang) * R * 0.15, Math.sin(ang) * R * 0.15);
            x.strokeStyle = '#0b0c0e'; x.lineCap = 'round';
            x.lineWidth = 12; x.beginPath(); x.moveTo(mx, my); x.lineTo(bx, by); x.stroke();             // the rubber blade
            x.lineWidth = 7; x.beginPath(); x.moveTo(ax, ay); x.lineTo((ax + bx) / 2, (ay + by) / 2 - 3); x.stroke();   // the arm
        }
        tex.needsUpdate = true;
    }
    return { mesh, update, dispose: () => { tex.dispose(); mesh.material.dispose(); } };
}
