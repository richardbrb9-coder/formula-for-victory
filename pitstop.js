// Formula for Victory: the pit stop. Two things live here:
//   1. the PIT BOX painted on the road beside the start straight (and the bays the rivals use, and a PIT sign), and
//   2. the wheel-changing game that opens when you stop in the box.
// The circuits have no pit lane you can drive down (the pit lanes in the scenery are only pictures beyond the wall),
// so the pit box is a painted place at the edge of the road itself, on the side where the pit buildings stand, just
// past the start line: clear of the starting grid (which is behind the line) and the lights gantry (on the line).
// It is LONG (52 m) so a child has time to see it and stop in it, and a yellow lane of arrows up to 260 m long leads
// up to it, with boards counting down 100, 50 and 25 m. Everything is drawn in code.
// When a pit stop is allowed, who stops and for how long is decided in race.js.
import * as THREE from './lib/three.module.min.js';

// Where the box is on this circuit. A circuit can say for itself (pit: { side, at } in its data: side 1 = the driver's
// left, -1 = the right; at = metres past the start line to the middle of your box); otherwise the right, 36.5 m past it.
export const BOX_LEN = 52, BOX_W = 4, BAY_GAP = 14, BAYS = 3, BAY_AFTER = 10;   // your box (metres long and wide); the rivals' bays: how far apart, how many, and how far past your box the first begins
export const LANE = 260, LANE_MIN = 120, BOARDS = [100, 50, 25];   // the painted lane of arrows leading up to your box (metres: as long as this where the road is straight enough, never shorter than LANE_MIN), and the countdown boards beside it (metres before the box)
// (cars: how many are on the grid. Twenty-two cars have twice the bays, six, so the rivals queue no longer than eleven do
// for three: on every circuit the sixth bay still ends 30 m or more before the road first bends)
export function pitLayout(T, C, cars = 11) {
    const nBays = cars > 11 ? BAYS * 2 : BAYS;
    const side = C.pit && C.pit.side > 0 ? 1 : -1, d = (C.pit && Number.isFinite(C.pit.at) ? C.pit.at : 36.5), s = T.sampleAt(d);
    const lat = side * (s.hw - BOX_W / 2 - 0.25);   // (the middle of the box: its outer edge is 25 cm in from the edge of the road)
    // the rivals' bays: further along, in a row, at the same distance from the edge
    const bays = Array.from({ length: nBays }, (_, k) => d + BOX_LEN / 2 + BAY_AFTER + BAY_GAP / 2 + k * BAY_GAP);
    // the lane leading up to the box: back along the straight, but not round a real corner (the crew's help works all along it)
    const from = d - BOX_LEN / 2; let lane = LANE_MIN; while (lane < LANE && Math.abs(T.sampleAt(from - lane - 10).ks) < 0.004) lane += 10;
    return { side, d, lat, len: BOX_LEN, w: BOX_W, bays, from, lane, to: bays[nBays - 1] + BAY_GAP / 2 };
}

// the paint for your box: yellow edges, PIT in tall road-marking letters (twice), a row of arrows pointing the way you
// drive, and a white line across the far end. (The picture's top is the far end of the box; its left is the driver's left.)
function boxTexture() {
    const W = 256, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = 'rgba(20,22,26,.5)'; x.fillRect(0, 0, W, H);
    x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.strokeStyle = 'rgba(255,196,0,.4)'; x.lineWidth = 20;
    for (let y = -W; y < H + W; y += 72) { x.beginPath(); x.moveTo(-10, y + 138); x.lineTo(W + 10, y); x.stroke(); }
    x.restore();
    x.strokeStyle = '#FFC400'; x.lineWidth = 26; x.strokeRect(13, 13, W - 26, H - 26);
    x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(31, 31, W - 62, H - 62);
    // the line across the far end: stop before it
    x.fillStyle = '#ffffff'; x.fillRect(31, 70, W - 62, 16);
    // PIT, stretched along the road so it reads from the driver's seat (road paint is always drawn long like this)
    const word = y => { x.save(); x.translate(W / 2, y); x.scale(1, 1.9); x.font = '900 100px Orbitron, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText('PIT', 0, 0); x.fillStyle = '#FFC400'; x.fillText('PIT', 0, 0); x.restore(); };
    word(H - 330); word(H - 1130);
    // arrows all the way along, pointing forwards
    x.fillStyle = '#ffffff';
    for (const y of [H - 90, H - 160, H - 540, H - 640, H - 740, H - 840, H - 930, H - 1340, H - 1440, H - 1540, H - 1640, H - 1740, H - 1840]) { x.beginPath(); x.moveTo(W / 2, y - 40); x.lineTo(W / 2 + 76, y + 20); x.lineTo(W / 2 + 46, y + 20); x.lineTo(W / 2, y - 16); x.lineTo(W / 2 - 46, y + 20); x.lineTo(W / 2 - 76, y + 20); x.closePath(); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// the lane leading up to the box: a yellow line down each side and yellow arrows, one every 5 m (the picture repeats)
function laneTexture() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,196,0,.95)'; x.fillRect(0, 0, 7, 128); x.fillRect(121, 0, 7, 128);
    x.beginPath(); x.moveTo(64, 26); x.lineTo(104, 74); x.lineTo(84, 74); x.lineTo(64, 50); x.lineTo(44, 74); x.lineTo(24, 74); x.closePath(); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; return t;
}
// The boards, all on one picture: the big PIT sign (with an arrow pointing down at the box and a band of your team's
// colour), the three countdown boards, and the round STOP board at the far end of the box (in your team's colour).
// [x, y, w, h] of each on the picture:
const ATLAS = { pit: [0, 0, 512, 176], 100: [0, 180, 170, 150], 50: [171, 180, 170, 150], 25: [342, 180, 170, 150], stop: [0, 334, 178, 178] };
function paintBoards(c, side, colour) {
    const x = c.getContext('2d'); x.clearRect(0, 0, 512, 512); x.textAlign = 'center'; x.textBaseline = 'middle';
    // (seen by a driver coming towards it: the arrow points down at the box, on the track's side of the post)
    x.fillStyle = '#FFC400'; x.fillRect(0, 0, 512, 176); x.fillStyle = '#15171b'; x.fillRect(10, 10, 492, 156); x.fillStyle = colour; x.fillRect(10, 136, 492, 30);
    x.fillStyle = '#FFC400'; x.font = '900 112px Orbitron, Arial Black, sans-serif'; x.fillText('PIT', side > 0 ? 210 : 302, 78);
    const ax = side > 0 ? 436 : 76; x.beginPath(); x.moveTo(ax, 128); x.lineTo(ax - 44, 70); x.lineTo(ax - 17, 70); x.lineTo(ax - 17, 18); x.lineTo(ax + 17, 18); x.lineTo(ax + 17, 70); x.lineTo(ax + 44, 70); x.closePath(); x.fill();
    for (const n of BOARDS) { const [bx, by, bw, bh] = ATLAS[n]; x.fillStyle = '#15171b'; x.fillRect(bx, by, bw, bh); x.fillStyle = '#FFC400'; x.fillRect(bx + 7, by + 7, bw - 14, bh - 14);
        x.fillStyle = '#15171b'; x.font = `900 ${n > 99 ? 76 : 96}px Orbitron, Arial Black, sans-serif`; x.fillText(String(n), bx + bw / 2, by + bh / 2 + 4); }
    { const [bx, by, bw] = ATLAS.stop, r = bw / 2; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(bx + r, by + r, r - 1, 0, 7); x.fill(); x.fillStyle = colour; x.beginPath(); x.arc(bx + r, by + r, r - 12, 0, 7); x.fill();
      x.font = '900 48px Orbitron, Arial Black, sans-serif'; x.lineWidth = 9; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText('STOP', bx + r, by + r + 3); x.fillStyle = '#ffffff'; x.fillText('STOP', bx + r, by + r + 3); }
}
// Build the paint and the boards: four small things to draw (your box; the lane of arrows; the white lines of the
// rivals' bays and the boards' posts; and all the boards). They follow the road's own bends and slopes, a hair above
// its surface. The group's userData.team(colour) repaints the boards in your team's colour (race.js calls it).
export function buildPitMarks(T, P) {
    const group = new THREE.Group(), LIFT = 0.04;
    const strip = (d0, d1, l0, l1, pos, uv, idx, v0 = 0, v1 = 1) => {
        const n = Math.max(1, Math.ceil((d1 - d0) / 2));
        for (let i = 0; i <= n; i++) {
            const u = i / n, d = d0 + (d1 - d0) * u, a = T.pathAt(d, l0, 0), b = T.pathAt(d, l1, 0), k = pos.length / 3;
            pos.push(a.x, a.y + LIFT, a.z, b.x, b.y + LIFT, b.z); uv.push(0, v0 + (v1 - v0) * u, 1, v0 + (v1 - v0) * u);
            if (i < n) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
    };
    const mesh = (pos, uv, idx, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.userData.always = true; m.renderOrder = 1; return m; };
    const flat = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
    // your box (the picture's left edge is the driver's left, so the strip runs from the left edge to the right)
    { const pos = [], uv = [], idx = []; strip(P.from, P.from + P.len, P.lat + P.w / 2, P.lat - P.w / 2, pos, uv, idx);
      group.add(mesh(pos, uv, idx, new THREE.MeshBasicMaterial({ map: boxTexture(), transparent: true, depthWrite: false, ...flat }))); }
    // the lane of arrows leading up to it (back over the start line and along the edge of the grid)
    { const pos = [], uv = [], idx = []; strip(P.from - P.lane, P.from, P.lat + P.w / 2, P.lat - P.w / 2, pos, uv, idx, 0, P.lane / 5);
      group.add(mesh(pos, uv, idx, new THREE.MeshBasicMaterial({ map: laneTexture(), transparent: true, depthWrite: false, ...flat }))); }
    // the rivals' bays: plain white outlines, and the boards' posts
    const pos = [], uv = [], idx = [], line = 0.16;
    for (const d of P.bays) {
        const a = d - BAY_GAP / 2 + 1.4, b = d + BAY_GAP / 2 - 1.4, l0 = P.lat + P.w / 2, l1 = P.lat - P.w / 2;
        strip(a, b, l0, l0 - line, pos, uv, idx); strip(a, b, l1 + line, l1, pos, uv, idx);
        strip(b - line, b, l0, l1, pos, uv, idx); strip(a, a + line, l0, l1, pos, uv, idx);
    }
    // The boards: each on a post standing just behind the barrier, held out towards the road, high enough (4.3 m and
    // up) for the chase camera to pass beneath. The big PIT sign is where the box begins (its board hangs right
    // over the box, on an arm), the countdown boards are before it, and the round STOP board is at the far end.
    const bpos = [], buv = [], bidx = [], LOW = 4.3;
    const board = (sd, [ax, ay, aw, ah], wide, tall, over = null) => {
        const s = T.sampleAt(sd), wall = (P.side > 0 ? s.wl : s.wr) + 0.3, post = T.pathAt(sd, P.side * wall, 0), top = LOW + tall, hw = 0.09;
        const tx = Math.cos(post.heading), tz = -Math.sin(post.heading), nx = s.n.x * P.side, nz = s.n.z * P.side;   // (along the road; out towards the wall)
        const quad = (x0, z0, x1, z1, y0, y1) => { const q = pos.length / 3; pos.push(x0, y0, z0, x1, y0, z1, x0, y1, z0, x1, y1, z1); uv.push(0, 0, 1, 0, 0, 1, 1, 1); idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); };
        for (const [ox, oz] of [[nx, nz], [tx, tz]]) quad(post.x - ox * hw, post.z - oz * hw, post.x + ox * hw, post.z + oz * hw, post.y, post.y + top);
        // (over: the board hangs this far in from the post, on an arm, instead of beside it)
        const out = over == null ? wall : over, a = T.pathAt(sd, P.side * out, 0), b = T.pathAt(sd, P.side * (out - wide), 0);
        if (over != null) quad(post.x, post.z, a.x, a.z, post.y + top - 0.2, post.y + top);
        // (its face looks back down the road, at the cars coming: left and right are as the driver sees them)
        const L = P.side > 0 ? a : b, R = P.side > 0 ? b : a, q = bpos.length / 3, u0 = ax / 512, u1 = (ax + aw) / 512, v0 = 1 - (ay + ah) / 512, v1 = 1 - ay / 512;
        bpos.push(L.x, post.y + LOW, L.z, R.x, post.y + LOW, R.z, L.x, post.y + top, L.z, R.x, post.y + top, R.z);
        buv.push(u0, v0, u1, v0, u0, v1, u1, v1); bidx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
        // (and its back, for cameras that look the other way (the podium, the replay): the same picture turned round,
        // so the numbers read the right way from there too instead of mirrored)
        bpos.push(L.x, post.y + LOW, L.z, R.x, post.y + LOW, R.z, L.x, post.y + top, L.z, R.x, post.y + top, R.z);
        buv.push(u1, v0, u0, v0, u1, v1, u0, v1); bidx.push(q + 4, q + 6, q + 5, q + 5, q + 6, q + 7);
    };
    board(P.from, ATLAS.pit, P.w + 0.4, (P.w + 0.4) * 176 / 512, Math.abs(P.lat) + P.w / 2 + 0.2);   // (right over the box, as wide as it is)
    for (const n of BOARDS) board(P.from - n, ATLAS[n], 2.3, 2);
    board(P.from + P.len, ATLAS.stop, 2.3, 2.3);
    group.add(mesh(pos, uv, idx, new THREE.MeshBasicMaterial({ color: 0xf2f2f2, ...flat })));
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512; paintBoards(canvas, P.side, '#E10600');
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    { const m = mesh(bpos, buv, bidx, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, fog: true })); m.renderOrder = 0; group.add(m); }
    let shown = '#E10600';
    group.userData.team = colour => { if (!colour || colour === shown) return; shown = colour; paintBoards(canvas, P.side, colour); tex.needsUpdate = true; };
    group.userData.always = true; group.userData.pitMarks = true;
    return group;
}

// =====================================================================
//  THE WHEEL-CHANGING GAME
// =====================================================================
// The car is seen from above, nose up, with a big round button at each wheel (1 front left, 2 front right, 3 rear
// left, 4 rear right: the same numbers as the keys on a laptop). ONE tap changes a wheel: the old one comes off and
// the new one goes on by itself, a third of a second later (SWAP: only for show). The clock runs from the moment the
// car stops until the fourth wheel has been tapped. There is nothing else to press: a stop that is due is made.
// race.js owns the rules and the clock; this only draws the panel and passes the taps on.
export const SWAP = 0.3;   // (seconds a wheel is shown off before the new one is on)
export class PitPanel {
    constructor(wrap, before, onTap) {
        const el = this.el = document.createElement('div'); el.className = 'pit-panel'; if (!document.getElementById('race-pit')) el.id = 'race-pit'; el.hidden = true; this.cur = -1; this.timers = [];
        el.innerHTML = `<div class="pit-box"><div class="pit-words"><span class="kicker">Pit stop</span>
            <div class="pit-clock" id="pit-clock" aria-live="off">0.0<small>s</small></div>
            <p class="pit-how" id="pit-how"></p></div>
            <div class="pit-car" aria-label="Your car, seen from above">
                <span class="pit-body" aria-hidden="true"><i class="pit-nose"></i><i class="pit-wingf"></i><i class="pit-tub"></i><i class="pit-wingr"></i></span>
                ${[['fl', 'front left'], ['fr', 'front right'], ['rl', 'rear left'], ['rr', 'rear right']].map(([c, name], i) => `<button class="pit-wheel ${c}" data-wheel="${i}" aria-label="Wheel ${i + 1}, ${name}"><i aria-hidden="true"></i><b>${i + 1}</b></button>`).join('')}
            </div></div>`;
        wrap.insertBefore(el, before);   // (in the driver's own part of the screen, under the pause box, which must still cover it)
        this.box = el.firstElementChild; this.clock = el.querySelector('#pit-clock'); this.how = el.querySelector('#pit-how'); this.wheels = [...el.querySelectorAll('.pit-wheel')];
        // (pointerdown, not click: the tap counts the moment the finger lands)
        el.addEventListener('pointerdown', e => { const b = e.target.closest('.pit-wheel'); if (b) { e.preventDefault(); onTap(+b.dataset.wheel); } });
        el.addEventListener('contextmenu', e => e.preventDefault());
    }
    // how: what to do, in words (race.js writes them for fingers, keys or a game controller); side: which side of the
    // screen the panel sits (the pit wall's side, so the road, and the rivals going by, stay in view); design: the car's colours.
    // Returns where the real car should be in the picture (see fit).
    open(how, side = -1, design = null) {
        this.el.classList.toggle('left', side > 0);
        if (design) { this.el.style.setProperty('--c1', design.paint); this.el.style.setProperty('--c2', design.stripeColour || '#F4F6F8'); }
        this.stopTimers();
        this.wheels.forEach(w => { w.className = w.className.replace(/ (off|new)\b/g, ''); w.disabled = false; });
        this.how.innerHTML = how;
        this.how.classList.remove('done'); this.shown = ''; this.time(0); this.cursor(-1);
        this.el.hidden = false;
        return this.fit();
    }
    // THE PANEL NEVER COVERS THE CAR. It is sized and placed from the size of the driver's own part of the screen
    // (the whole screen, or half of it with two players), not from the size of the window:
    //   a wide view (a tablet or phone on its side, a laptop, a TV): a column at the pit wall's side, at most 42% wide;
    //   a tall or square view (an upright phone or tablet, half of a split screen): a strip along the bottom, at most
    //   46% of the height, with the words beside the car (or above it on an upright phone, where there is the height).
    // The buttons are as big as that leaves room for. Returns [x, y, back]: the middle of the part of the view left
    // clear, from -1 (left, bottom) to 1 (right, top), which is where race.js's pit camera puts the real car and its
    // crew; and how much further back than usual the camera stands (the strip above a panel along the bottom is low).
    fit() {
        const el = this.el, w = el.clientWidth, h = el.clientHeight; if (!w || !h) return null;
        const side = w >= h * 1.2, left = el.classList.contains('left');
        let boxW, carW, clock, cols = false;
        if (side) {
            boxW = Math.min(400, w * 0.42); clock = Math.max(30, Math.min(70, h * 0.09));
            carW = Math.max(120, Math.min(300, boxW - 30, (h - 132 - clock) / 1.12));
        } else {
            const maxH = h * 0.46; boxW = Math.min(560, w - 16); cols = !(maxH >= 370 && w < 520); clock = cols ? Math.max(30, Math.min(56, boxW * 0.1)) : 36;
            carW = Math.max(120, cols ? Math.min(300, (maxH - 22) / 1.12, (boxW - 30) * 0.54) : Math.min(300, boxW - 30, (maxH - 136) / 1.12));
        }
        el.classList.toggle('dock-side', side); el.classList.toggle('dock-bottom', !side); el.classList.toggle('cols', cols);
        el.style.setProperty('--box', boxW.toFixed(0) + 'px'); el.style.setProperty('--car', carW.toFixed(0) + 'px'); el.style.setProperty('--clock', clock.toFixed(0) + 'px');
        const b = this.box.getBoundingClientRect(), v = el.getBoundingClientRect();
        if (side) { const x = left ? (b.right - v.left + w) / 2 : (b.left - v.left) / 2; return [x / w * 2 - 1, -0.12, 1]; }
        const top = Math.min(h * 0.24, 150), y = (top + (b.top - v.top)) / 2;   // (the place, the lap and the buttons are along the top)
        return [0, 1 - y / h * 2 + 0.1, 1.3];   // (a touch higher: the car is seen from above, so most of it is below the point the camera looks at)
    }
    // wheel i has been tapped: the old one is off at once, and the new one is on a moment later (only for show: the
    // wheel is changed, and counts, from the tap)
    wheel(i) {
        const w = this.wheels[i]; if (!w) return; w.disabled = true; w.classList.add('off');
        this.timers.push(setTimeout(() => { w.classList.remove('off'); w.classList.add('new'); }, SWAP * 1000));
    }
    stopTimers() { for (const t of this.timers) clearTimeout(t); this.timers.length = 0; }
    time(t) { const s = t.toFixed(1); if (s !== this.shown) { this.shown = s; this.clock.firstChild.nodeValue = s; } }
    result(text) { this.how.textContent = text; this.how.classList.add('done'); }
    // a game controller's ring: on wheel 0 to 3; -1 takes it away (fingers and keys don't need it)
    cursor(i) { this.cur = i; this.wheels.forEach((w, k) => w.classList.toggle('cur', k === i)); }
    close() { this.el.hidden = true; this.stopTimers(); }
}
