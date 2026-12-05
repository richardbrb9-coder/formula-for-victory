// Formula for Victory: the Formula racer's measurements, paint and small cockpit parts.
// The car you see is made in Blender (tools/blender) and put together in newcar.js. What is left here is what the rest
// of the game still reads: the car's measurements as the game drives it (formulaFrame: length, axles, cockpit opening,
// helmet, mirrors), the edge of the cockpit opening (rimPoints, for the view from the driver's seat), the DRS flaps'
// swing (setDrsFlap), the little steering wheel and the slick tyres' picture, the paint picture's layout and designs
// (called by liveryTexture in carmodel.js), and the car's numbers (formulaStats).
// This file does not load carmodel.js (carmodel.js loads this one).
import * as THREE from './lib/three.module.min.js';
import { curve, lerp } from './curves.js';

// A design is a Formula racer if it has the open cockpit (so it stays one after the sliders have been moved)
export const isFormula = d => !!d && d.cabinStyle === 'open';
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// =====================================================================
//  THE CAR'S MEASUREMENTS
// =====================================================================
// Distances along the car are given in metres back from the tip of the nose on a standard 5.5 m car ('m'), and stretch with
// the Length slider. Heights are in metres above the road. Widths out at the wheels and wings stretch with the Width slider.
export function formulaFrame(d) {
    const L = d.L, kz = d.W / 2, R = d.wheel, dy = (d.ride || 0.06) - 0.06, n = d.nose || 0.3;
    const at = m => L / 2 - (m / 5.5) * L;                 // where along the car (x) a distance back from the nose is
    const fl = 0.065 + dy;                                 // the top of the flat floor
    // the middle body from nose to tail: its top, its underside and its half-width
    const top = curve([[0.07, n - 0.03 + dy], [0.2, n + 0.012 + dy], [0.55, 0.42 + (n - 0.3) * 0.6 + dy], [1.1, 0.58 + dy], [1.65, 0.625 + dy], [2.0, 0.64 + dy], [2.6, 0.665 + dy], [2.9, 0.66 + dy], [3.3, 0.62 + dy], [3.95, 0.52 + dy], [4.5, 0.43 + dy], [4.95, 0.37 + dy], [5.25, 0.34 + dy]]);
    const under = curve([[0.07, n - 0.1 + dy], [0.2, n - 0.105 + dy], [0.55, 0.22 + (n - 0.3) * 0.5 + dy], [1.1, 0.27 + dy], [1.5, 0.2 + dy], [1.72, 0.09 + dy], [1.98, fl], [4.4, fl], [4.62, 0.12 + dy], [4.95, 0.22 + dy], [5.25, 0.27 + dy]]);
    const half = curve([[0.07, 0.06], [0.2, 0.085], [0.55, 0.13], [1.1, 0.19], [1.65, 0.27], [2.0, 0.31], [2.6, 0.33], [3.0, 0.33], [3.6, 0.3], [4.1, 0.2], [4.5, 0.13], [4.95, 0.07], [5.25, 0.05]]);
    // the cockpit opening: a rounded slot in the top of the tub
    const C0 = 2.02, C1 = 2.73;
    const open = m => m <= C0 || m >= C1 ? 0 : 0.235 * Math.pow(Math.sin(Math.PI * (m - C0) / (C1 - C0)), 0.45);
    // the airbox over the driver's head, running back as the spine of the engine cover
    const spineTop = curve([[2.74, 0.925 + dy], [2.86, 0.955 + dy], [3.1, 0.94 + dy], [3.5, 0.85 + dy], [4.1, 0.66 + dy], [4.75, 0.44 + dy]]);
    const spineHalf = curve([[2.74, 0.1], [3.1, 0.095], [3.9, 0.06], [4.75, 0.03]]);
    const F = { d, L, kz, R, dy, at, fl, floorY: fl - 0.02, top, under, half, open, C0, C1, spineTop, spineHalf,
        frontAxle: 1.1, rearAxle: 4.7, helmet: { m: 2.5, y: 0.755 + dy }, wheelM: 2.12, wheelY: 0.595 + dy, mirror: { m: 2.02, y: 0.7 + dy, z: 0.47 } };
    return F;
}
// =====================================================================
//  THE PAINT PICTURE'S LAYOUT, AND DRS
// =====================================================================
// The paint picture is laid over the car from above, like a sheet: the middle of the picture runs along the centre line
// and it spreads out to each side (more picture is given to the middle, where the stripes and number go).
const DRAPE0 = 0.25 / 0.912 / 0.35;                         // how fast the picture spreads at the centre line (per metre)
const drape = z => 0.25 * (1 - Math.exp(-Math.abs(z) / 0.35)) / 0.912;
const UNDER = 0.36;                                          // undersides tuck in below the sides
// The sides of the engine cover, its fin and the rear wing end plates are painted from the side instead, in two strips
// along the edges of the picture (one for each side of the car): heights 0.3 m to 1.0 m fill the strip
const stripV = (y, right) => { const v = 0.006 + 0.113 * (y - 0.3) / 0.7; return right ? v : 1 - v; };

// DRS: swing a car's upper rear-wing flap open (k: 0 shut, 1 fully open, nearly flat) about its back edge. Looks only.
export function setDrsFlap(car, k) {
    const f = car.userData.drsFlap; if (!f || f.k === k) return; f.k = k;
    swing(f, 0.5 * k);
    if (f.also) for (const g of f.also) swing(g, g.turn * k);   // (the Blender-built car's front wing flap opens with it: see newcar.js)
}
function swing(f, a) { const c = Math.cos(a), s = Math.sin(a); f.mesh.rotation.z = a; f.mesh.position.set(f.x - (f.x * c - f.y * s), f.y - (f.x * s + f.y * c), 0); }
// =====================================================================
//  THE BODY'S CROSS-SECTION ROUND THE COCKPIT (the Blender-built car keeps this shape there: see carshape.py)
// =====================================================================
// One row of points round the middle body at a distance m back from the nose. It starts and ends at the edge of the cockpit
// opening (where there is one; elsewhere the two ends meet on top), going down the right side, underneath and up the left.
function bodyRow(F, m, n) {
    const x = F.at(m), w = F.half(m), y0 = F.under(m), y1 = Math.max(y0 + 0.02, F.top(m)), mid = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    const e = lerp(0.8, 0.5, Math.min(1, m / 1.65)), o = F.open(m), u = m / 5.5;      // (the nose is rounder than the squarer tub)
    const aRim = o > 0.001 ? Math.acos(Math.pow(Math.min(0.98, o / w), 1 / e)) : Math.PI / 2, right = [];
    for (let j = 0; j < n; j++) {
        const a = aRim - (j / (n - 1)) * (aRim + Math.PI / 2), c = Math.max(0, Math.cos(a)), sn = Math.sin(a);
        const z = w * Math.pow(c, e), y = mid + hh * spow(sn, 0.6), g = a >= 0 ? drape(z) : lerp(drape(w), UNDER, -sn);
        right.push([x, y, z, u, g]);
    }
    return [...right.map(p => [p[0], p[1], p[2], u, 0.5 - p[4]]), ...right.slice().reverse().map(p => [p[0], p[1], -p[2], u, 0.5 + p[4]])];
}
// the edge of the cockpit opening (for the padded rim), as a closed loop of points
// (cockpit.js uses it too, for the padding and the carbon walls you see from the driver's seat)
export function rimPoints(F, steps) {
    const pts = [], span = F.C1 - F.C0;
    for (const side of [1, -1]) for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps, m = side > 0 ? F.C0 + span * t : F.C1 - span * t, row = bodyRow(F, m, 3);
        pts.push(V(row[0][0], row[0][1] + 0.004, side * row[0][2]));
    }
    return pts;
}
// the steering wheel: a small squared-off racing wheel with two grips and a little screen, and the driver's arms reaching it
export function steeringWheel(F, { col, part, car, mats, lite, bar }) {
    const g = new THREE.Group(); g.position.set(F.at(F.wheelM), F.wheelY, 0); g.rotation.z = -0.3; car.add(g);
    const inWheel = (geo, i) => { const m = new THREE.Mesh(col(geo, i), mats.interior); g.add(m); return m; };
    inWheel(new THREE.BoxGeometry(0.028, 0.105, 0.2), 0);
    for (const sd of [1, -1]) inWheel(new THREE.BoxGeometry(0.036, 0.13, 0.036), 4).position.z = sd * 0.115;
    if (!lite) { inWheel(new THREE.BoxGeometry(0.006, 0.045, 0.085), 13).position.set(-0.016, 0.018, 0); for (const sd of [1, -1]) inWheel(new THREE.BoxGeometry(0.008, 0.016, 0.016), 5).position.set(-0.016, -0.03, sd * 0.06); }
    const hx = F.at(F.helmet.m), hy = F.helmet.y;
    for (const sd of [1, -1]) { const arm = bar(V(hx + 0.02, hy - 0.2, sd * 0.19), V(F.at(F.wheelM) - 0.02, F.wheelY + 0.01, sd * 0.118), 0.07, mats.interior); col(arm.geometry, 4); car.add(arm);
        const glove = part(new THREE.SphereGeometry(0.04, 8, 6), 2); glove.position.set(F.at(F.wheelM) - 0.01, F.wheelY + 0.015, sd * 0.118); }
}
// The slick tyre's picture: smooth black rubber with a coloured band round each sidewall (no maker's name anywhere).
// across the picture = around the tyre; down = from one sidewall, over the tread, to the other sidewall
export function slickTexture(band) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#222326'; x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#1a1b1d'; x.fillRect(0, 30, 512, 68);                               // the smooth tread
    x.fillStyle = 'rgba(70,72,78,0.35)'; for (const y of [44, 64, 84]) x.fillRect(0, y, 512, 1.5);   // faint wear lines
    x.fillStyle = band || '#FFB300';
    for (const y of [17, 105]) { x.fillRect(0, y, 512, 6); for (let i = 0; i < 512; i += 128) x.clearRect(i + 50, y, 5, 6); }   // the band, with small gaps like the breaks in painted lettering
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#222326'; x.fillRect(0, 0, 512, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
}

// =====================================================================
//  PAINT (called by liveryTexture in carmodel.js; x = the picture being painted, W x H pixels, Y(v) = how far down it v is)
// =====================================================================
// drawing on the top of the car, to be read from the front: fn draws centred, in pixels (px = pixels per metre)
function onTop(x, d, W, H, Y, m, fn) { const px = W / d.L; x.save(); x.transform(0, -DRAPE0 * H / px, -1, 0, (m / 5.5) * W, Y(0.5)); fn(px); x.restore(); }
// drawing on one side of the engine cover, fin or rear wing end plate (it reads the right way round on each side)
function onStrip(x, d, W, H, Y, m, y, side, fn) {
    const px = W / d.L, k = (0.113 / 0.7) * H / px, right = side === 'right';
    x.save(); x.translate((m / 5.5) * W, Y(stripV(y, right))); x.scale(right ? -1 : 1, (right ? 1 : -1) * k); fn(px); x.restore();
}
// two-tone paint: the second colour on the outer halves of the sidepods and the lower body
export function formulaTwoTone(x, d, W, H, Y) { x.fillStyle = d.paint2; x.fillRect(0, Y(0.3), W, Y(0.14) - Y(0.3)); x.fillRect(0, Y(0.86), W, Y(0.7) - Y(0.86)); }
// Motorsport team schemes on the Formula racer: stripes and blocks of colour, and made-up sponsors on the airbox,
// the rear wing end plates and the top of the tub (kit: the sponsor list and sticker drawing from carmodel.js)
export function formulaTeam(x, d, W, H, Y, band, { sponsorSticker, SPONSORS, decals }) {
    const sc = d.stripeColour, p2 = d.paint2, S = i => SPONSORS[i % SPONSORS.length], U = m => (m / 5.5) * W;
    const xd = decals || x;   // (stickers and logos are drawn through this, so the paint's gloss knows they are not paint: see liveryTexture)
    const sticker = (sp, wM, hM) => px => sponsorSticker(xd, sp, wM * px, hM * px);
    const both = fn => { for (const side of ['right', 'left']) fn(side); };
    // a sweep of colour along the bottom of the engine cover, on both sides
    const sweep = colour => both(side => { const r = side === 'right', v = y => Y(stripV(y, r)); x.fillStyle = colour; x.beginPath(); x.moveTo(U(2.7), v(0.3)); x.lineTo(U(2.7), v(0.74)); x.quadraticCurveTo(U(3.8), v(0.6), U(4.8), v(0.5)); x.lineTo(U(4.8), v(0.3)); x.fill(); });
    let kit = [0, 2, 4];
    if (d.livery === 'rally') {
        x.fillStyle = sc; band(0.43, 0.465); band(0.535, 0.57); x.fillStyle = p2; band(0.475, 0.525);
        sweep(sc);
    }
    if (d.livery === 'endurance') {
        x.fillStyle = p2; band(0.385, 0.615); x.fillStyle = sc; band(0.4, 0.6);
        x.fillStyle = sc; x.fillRect(0.4 * W, Y(0.86), 0.08 * W, Y(0.14) - Y(0.86)); x.fillStyle = p2; x.fillRect(0.48 * W, Y(0.86), 0.012 * W, Y(0.14) - Y(0.86)); x.fillRect(0.388 * W, Y(0.86), 0.012 * W, Y(0.14) - Y(0.86));
        sweep(p2); kit = [5, 3, 0];
    }
    if (d.livery === 'gt') {
        formulaTwoTone(x, d, W, H, Y);
        for (let i = 0; i < 3; i++) { x.fillStyle = i === 1 ? p2 : sc; x.beginPath(); const u = U(0.75 + i * 0.22); x.moveTo(u, Y(0.4)); x.lineTo(u + U(0.1), Y(0.4)); x.lineTo(u + U(0.32), Y(0.6)); x.lineTo(u + U(0.22), Y(0.6)); x.fill(); }
        both(side => { const r = side === 'right', sq = U(0.09); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; const v0 = stripV(0.52 + j * 0.055, r), v1 = stripV(0.575 + j * 0.055, r); x.fillRect(U(4.05) + i * sq, Math.min(Y(v0), Y(v1)), sq, Math.abs(Y(v1) - Y(v0))); } });
        kit = [7, 1, 2];
    }
    // A family's own team logo (see myteams.js), if this device has one for the team: painted here, once, into the same
    // picture as the rest of the livery (so it costs nothing while racing), on both sides of the engine cover and on the nose
    // in place of the made-up sponsors there. d.logo is a picture that has already been loaded.
    const logo = d.logo && (d.logo.naturalWidth || d.logo.width) ? d.logo : null;
    const own = (wM, hM) => px => { const iw = logo.naturalWidth || logo.width, ih = logo.naturalHeight || logo.height, k = Math.min(wM * px / iw, hM * px / ih); xd.drawImage(logo, -iw * k / 2, -ih * k / 2, iw * k, ih * k); };
    both(side => { onStrip(xd, d, W, H, Y, 3.12, 0.8, side, logo ? own(0.56, 0.2) : sticker(S(kit[0]), 0.5, 0.12)); onStrip(xd, d, W, H, Y, 5.27, 0.55, side, sticker(S(kit[1]), 0.4, 0.1)); });
    onTop(xd, d, W, H, Y, 1.5, logo ? own(0.3, 0.2) : sticker(S(kit[2]), 0.3, 0.075));
}
// the race number (on the nose and on both sides of the fin) and the driver's tag (on the rear wing end plates)
export function formulaMarks(x, d, W, H, Y, num, tag) {
    const text = (str, size, font, maxW) => px => {
        x.font = `900 ${size * px}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        const w = x.measureText(str).width, k = maxW && w > maxW * px ? maxW * px / w : 1; x.scale(k, 1);
        x.lineWidth = size * px * 0.16; x.strokeStyle = '#111'; x.strokeText(str, 0, 0); x.fillStyle = '#F4F6F8'; x.fillText(str, 0, 0);
    };
    if (num) { onTop(x, d, W, H, Y, 1.02, text(num, 0.15, 'Orbitron, Arial Black, sans-serif', 0.24)); for (const side of ['right', 'left']) onStrip(x, d, W, H, Y, 4.08, 0.79, side, text(num, 0.2, 'Orbitron, Arial Black, sans-serif')); }
    if (tag) for (const side of ['right', 'left']) onStrip(x, d, W, H, Y, 5.25, 0.76, side, text(tag, 0.1, '"Exo 2", Arial, sans-serif', 0.44));
    // a family's own logo on a car with one of the simple paint patterns (the team schemes paint theirs in formulaTeam)
    const logo = d.logo && (d.logo.naturalWidth || d.logo.width) && !['rally', 'endurance', 'gt'].includes(d.livery) ? d.logo : null;
    if (logo) {
        const own = (wM, hM) => px => { const iw = logo.naturalWidth || logo.width, ih = logo.naturalHeight || logo.height, k = Math.min(wM * px / iw, hM * px / ih); x.drawImage(logo, -iw * k / 2, -ih * k / 2, iw * k, ih * k); };
        for (const side of ['right', 'left']) onStrip(x, d, W, H, Y, 3.12, 0.8, side, own(0.56, 0.2));
        onTop(x, d, W, H, Y, 1.5, own(0.3, 0.2));
    }
}
// fine dark lines where the body panels join: the nose cone and the engine cover lift off
export function formulaPanelLines(x, d, W, H, Y) {
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1.2;
    for (const m of [1.02, 2.95]) { x.beginPath(); x.moveTo((m / 5.5) * W, Y(0.86)); x.lineTo((m / 5.5) * W, Y(0.14)); x.stroke(); }
    // cooling gills: a row of dark slots on the shoulder of each sidepod
    x.fillStyle = 'rgba(8,9,11,0.85)';
    for (const sgn of [1, -1]) for (let i = 0; i < 6; i++) { const u = ((3.02 + i * 0.085) / 5.5) * W, v0 = Y(0.5 - sgn * 0.185), v1 = Y(0.5 - sgn * 0.215); x.beginPath(); x.moveTo(u, v0); x.lineTo(u + 0.006 * W, v0); x.lineTo(u + 0.011 * W, v1); x.lineTo(u + 0.005 * W, v1); x.fill(); }
}

// =====================================================================
//  STATS: light and full of downforce, so it corners and brakes best of all, but its wings and open wheels
//  drag it back on the straights, and its rear tyres alone must put the power down
// =====================================================================
export function formulaStats(design, e) {
    const kg = Math.round(430 + 20 * design.L * design.W + e.kg);
    const cd = 0.8, area = design.W * 0.62;
    const v = Math.cbrt((2 * e.bhp * 745.7 * 0.82) / (1.225 * cd * area));
    const mph = Math.round(Math.min(310, v / 0.44704));
    const z62 = Math.max(2.4, 1.3 + 1.05 * (kg / e.bhp) - (e.awd ? 0.3 : 0));
    const handling = Math.round(Math.min(100, 88 + (design.W - 2) * 30 - (kg - 830) / 25 + (0.06 - design.ride) * 120));
    const braking = Math.round(Math.min(100, 90 - (kg - 830) / 20 + (design.wheel - 0.36) * 300));
    return { bhp: e.bhp, mph, z62: Math.round(z62 * 10) / 10, kg, handling: Math.max(10, handling), braking: Math.max(10, braking), engine: e };
}
