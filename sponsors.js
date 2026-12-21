// Formula for Victory: the trackside sponsors. EVERY ONE IS MADE UP for this game: the names, the colours and the
// little marks were invented here and are not meant to look like any real company's. Nothing is downloaded: each board
// is drawn with the canvas's own shapes and the app's own fonts, into one big picture (the "atlas") that every board,
// banner and painted logo round a circuit shares.
//
// To change a sponsor, change its line in SPONSORS: name (the big word), line (the small words under it), bg (the
// board's colour), fg (the lettering), accent (a third colour for the mark), font (one of FONTS) and mark (one of the
// drawings in MARKS). To change who sponsors which race, change CIRCUIT_SPONSORS: 'title' names the race ("Quillon
// Monza Grand Prix") and gets the most boards; 'with' are the next most seen; everyone else fills the gaps.
// (No real brands, and no way to load your own pictures here: "My teams" is the only place for those.)

export const SPONSORS = [
    { id: 'quillon',   name: 'QUILLON',   line: 'WATCHES',          bg: '#0E1B3D', fg: '#F3EBDD', accent: '#8FD3FF', font: 'wide',  mark: 'hexclock' },
    { id: 'dashadoo',  name: 'DASHADOO',  line: 'EXPRESS PARCELS',  bg: '#00897B', fg: '#FFFFFF', accent: '#D4FF3A', font: 'slant', mark: 'chevrons' },
    { id: 'treadnaut', name: 'TREADNAUT', line: 'RACING TYRES',     bg: '#15171B', fg: '#C6FF00', accent: '#F4F6F8', font: 'block', mark: 'tyre' },
    { id: 'skywhisk',  name: 'SKYWHISK',  line: 'AIRWAYS',          bg: '#1B2A6B', fg: '#FFE14D', accent: '#FF8FA3', font: 'slant', mark: 'plane' },
    { id: 'cumuloo',   name: 'CUMULOO',   line: 'CLOUD COMPUTERS',  bg: '#5B3DF5', fg: '#FFFFFF', accent: '#7CF5C8', font: 'wide',  mark: 'stack' },
    { id: 'otterline', name: 'OTTERLINE', line: 'SHIPPING',         bg: '#F4F1EA', fg: '#14275A', accent: '#FF5A4E', font: 'block', mark: 'ship' },
    { id: 'zoomane',   name: 'ZOOMANE',   line: 'RACE FUEL',        bg: '#FF7A1A', fg: '#1A1440', accent: '#FFF3C4', font: 'block', mark: 'flame' },
    { id: 'froska',    name: 'FROSKA',    line: 'SPARKLING WATER',  bg: '#E8F6FF', fg: '#1247C4', accent: '#19B8D0', font: 'slant', mark: 'bubbles' },
    { id: 'molehill', name: 'MOLEHILL', line: 'BANK',             bg: '#4A1942', fg: '#FFC9A8', accent: '#FFFFFF', font: 'wide',  mark: 'coin' },
    { id: 'kazooba',  name: 'KAZOOBA',  line: 'ORANGE FIZZ',      bg: '#FFD21F', fg: '#3A1466', accent: '#FF7A1A', font: 'block', mark: 'slice' },
    { id: 'bounda',    name: 'BOUNDA',    line: 'SPORTSWEAR',       bg: '#111111', fg: '#FF2E88', accent: '#FFFFFF', font: 'slant', mark: 'bounce' },
    { id: 'pixlark',   name: 'PIXLARK',   line: 'CAMERAS',          bg: '#20242C', fg: '#19D3E0', accent: '#F4F6F8', font: 'wide',  mark: 'aperture' }
];
// the game's own board, between the sponsors'
export const HOUSE = { id: 'house', name: 'FORMULA FOR VICTORY', line: '', bg: '#14171C', fg: '#F4F6F8', accent: '#E10600', font: 'wide', mark: 'flag' };
// the lettering styles (all three fonts come with the app)
const FONTS = { wide: "900 100px Orbitron, 'Arial Black', sans-serif", block: "400 100px 'Russo One', 'Arial Black', sans-serif", slant: "italic 800 100px 'Exo 2', 'Arial Black', sans-serif" };
// Who sponsors which race. title: the race is named after it and it has the most boards; with: the next most seen.
export const CIRCUIT_SPONSORS = {
    monza:       { title: 'quillon',   with: ['zoomane', 'kazooba', 'pixlark'] },
    silverstone: { title: 'molehill', with: ['treadnaut', 'skywhisk', 'bounda'] },
    monaco:      { title: 'otterline', with: ['quillon', 'froska', 'cumuloo'] },
    suzuka:      { title: 'dashadoo',  with: ['pixlark', 'kazooba', 'treadnaut'] },
    lasvegas:    { title: 'zoomane',   with: ['cumuloo', 'bounda', 'froska'] },
    jeddah:      { title: 'skywhisk',  with: ['molehill', 'dashadoo', 'quillon'] },
    singapore:   { title: 'pixlark',   with: ['otterline', 'cumuloo', 'zoomane'] },
    spa:         { title: 'cumuloo',   with: ['froska', 'dashadoo', 'molehill'] },
    saopaulo:    { title: 'kazooba',  with: ['bounda', 'otterline', 'skywhisk'] },
    australia:   { title: 'treadnaut', with: ['skywhisk', 'froska', 'pixlark'] },
    austria:     { title: 'bounda',    with: ['quillon', 'cumuloo', 'molehill'] },
    bahrain:     { title: 'froska',    with: ['zoomane', 'treadnaut', 'pixlark'] },
    qatar:       { title: 'otterline', with: ['dashadoo', 'kazooba', 'bounda'] },
    hungary:     { title: 'kazooba',   with: ['skywhisk', 'treadnaut', 'molehill'] },
    canada:      { title: 'dashadoo',  with: ['froska', 'quillon', 'zoomane'] },
    barcelona:   { title: 'zoomane',   with: ['pixlark', 'molehill', 'cumuloo'] },
    china:       { title: 'skywhisk',  with: ['bounda', 'otterline', 'treadnaut'] },
    austin:      { title: 'quillon',   with: ['kazooba', 'froska', 'dashadoo'] },
    mexico:      { title: 'pixlark',   with: ['molehill', 'bounda', 'skywhisk'] },
    miami:       { title: 'froska',    with: ['otterline', 'kazooba', 'cumuloo'] },
    abudhabi:    { title: 'cumuloo',   with: ['zoomane', 'quillon', 'dashadoo'] },
    baku:        { title: 'treadnaut', with: ['molehill', 'dashadoo', 'zoomane'] },
    netherlands: { title: 'bounda',    with: ['pixlark', 'otterline', 'skywhisk'] },
    madrid:      { title: 'molehill',  with: ['zoomane', 'cumuloo', 'froska'] }
};
const byId = id => SPONSORS.find(s => s.id === id) || SPONSORS[0];
// this circuit's sponsors: its title partner, and the order the boards come round in (the title partner every third
// run, its three partners often, everyone else now and then)
export function sponsorsFor(circuitId) {
    const plan = CIRCUIT_SPONSORS[circuitId] || { title: SPONSORS[0].id, with: SPONSORS.slice(1, 4).map(s => s.id) };
    const title = byId(plan.title), partners = plan.with.map(byId), rest = SPONSORS.filter(s => s !== title && !partners.includes(s));
    const order = []; let p = 0, r = 0;
    for (let k = 0; k < rest.length; k++) { order.push(title, partners[p++ % partners.length], rest[r++ % rest.length]); if (k % 2) order.push(partners[p++ % partners.length]); }
    return { title, partners, order: order.map(cellOf) };
}
// the race's name, after its title partner: "QUILLON MONZA GRAND PRIX"
export const raceName = circuit => `${sponsorsFor(circuit.id).title.name} ${String(circuit.name || '').toUpperCase()} GRAND PRIX`;

// ---------------------------------------------------------------------
//  The marks: each is drawn inside a square (centre cx, cy; half-size r) with the canvas's own shapes
// ---------------------------------------------------------------------
const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); };
const ring = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); };
const MARKS = {
    // a six-sided watch face with two hands
    hexclock(x, cx, cy, r, s) {
        x.strokeStyle = s.fg; x.lineWidth = r * 0.17; x.lineJoin = 'round'; poly(x, Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i * Math.PI / 3 + Math.PI / 6) * r * 0.9, cy + Math.sin(i * Math.PI / 3 + Math.PI / 6) * r * 0.9])); x.stroke();
        x.strokeStyle = s.accent; x.lineCap = 'round'; x.lineWidth = r * 0.15; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, cy - r * 0.52); x.moveTo(cx, cy); x.lineTo(cx + r * 0.36, cy + r * 0.2); x.stroke();
    },
    // three arrow-heads rushing to the right
    chevrons(x, cx, cy, r, s) {
        for (let i = 0; i < 3; i++) { const o = cx - r * 0.72 + i * r * 0.52; x.fillStyle = i === 2 ? s.accent : s.fg; poly(x, [[o, cy - r * 0.7], [o + r * 0.3, cy - r * 0.7], [o + r * 0.72, cy], [o + r * 0.3, cy + r * 0.7], [o, cy + r * 0.7], [o + r * 0.42, cy]]); x.fill(); }
    },
    // a tyre seen from the side, with tread blocks round it
    tyre(x, cx, cy, r, s) {
        x.strokeStyle = s.fg; x.lineWidth = r * 0.3; ring(x, cx, cy, r * 0.62); x.stroke();
        x.fillStyle = s.bg; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; x.save(); x.translate(cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74); x.rotate(a + 0.5); x.fillRect(-r * 0.12, -r * 0.045, r * 0.24, r * 0.09); x.restore(); }
        x.fillStyle = s.accent; ring(x, cx, cy, r * 0.17); x.fill();
    },
    // a paper aeroplane
    plane(x, cx, cy, r, s) {
        x.fillStyle = s.fg; poly(x, [[cx - r * 0.9, cy - r * 0.1], [cx + r * 0.9, cy - r * 0.7], [cx + r * 0.1, cy + r * 0.75], [cx - r * 0.08, cy + r * 0.18]]); x.fill();
        x.fillStyle = s.accent; poly(x, [[cx + r * 0.9, cy - r * 0.7], [cx - r * 0.08, cy + r * 0.18], [cx - r * 0.3, cy + r * 0.62]]); x.fill();
    },
    // three slabs, one on top of another, each a little shorter
    stack(x, cx, cy, r, s) {
        [[0.9, s.fg], [0.68, s.accent], [0.44, s.fg]].forEach(([w, c], i) => { x.fillStyle = c; const y = cy + r * 0.42 - i * r * 0.52, h = r * 0.36; x.beginPath(); (x.roundRect || x.rect).call(x, cx - r * w, y - h / 2, r * w * 2, h, h / 2); x.fill(); });
    },
    // a ship with three boxes on its deck, and a wave under it
    ship(x, cx, cy, r, s) {
        x.fillStyle = s.fg; poly(x, [[cx - r * 0.9, cy + r * 0.05], [cx + r * 0.9, cy + r * 0.05], [cx + r * 0.62, cy + r * 0.52], [cx - r * 0.7, cy + r * 0.52]]); x.fill();
        [s.accent, s.fg, s.accent].forEach((c, i) => { x.fillStyle = c; x.fillRect(cx - r * 0.62 + i * r * 0.4, cy - r * 0.42, r * 0.34, r * 0.4); });
        x.strokeStyle = s.accent; x.lineWidth = r * 0.11; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - r * 0.9, cy + r * 0.8); x.quadraticCurveTo(cx - r * 0.45, cy + r * 0.6, cx, cy + r * 0.8); x.quadraticCurveTo(cx + r * 0.45, cy + r, cx + r * 0.9, cy + r * 0.8); x.stroke();
    },
    // a flame: a round-bottomed drop, licking up to a point that leans to one side, with a smaller one inside it
    flame(x, cx, cy, r, s) {
        const drop = (k, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx + r * 0.18 * k, cy - r * 0.95 * k);
            x.bezierCurveTo(cx + r * 0.75 * k, cy - r * 0.35 * k, cx + r * 0.78 * k, cy + r * 0.2 * k, cx + r * 0.62 * k, cy + r * 0.48 * k);
            x.arc(cx, cy + r * 0.3 * k, r * 0.64 * k, Math.atan2(0.18, 0.62), Math.PI - Math.atan2(0.18, 0.62));
            x.bezierCurveTo(cx - r * 0.85 * k, cy - r * 0.1 * k, cx - r * 0.2 * k, cy - r * 0.35 * k, cx + r * 0.18 * k, cy - r * 0.95 * k); x.fill(); };
        drop(1, s.fg); x.save(); x.translate(0, r * 0.32); drop(0.55, s.accent); x.restore();
    },
    // three bubbles rising
    bubbles(x, cx, cy, r, s) {
        x.lineWidth = r * 0.14; x.strokeStyle = s.fg; ring(x, cx - r * 0.25, cy + r * 0.3, r * 0.52); x.stroke();
        x.strokeStyle = s.accent; ring(x, cx + r * 0.5, cy - r * 0.3, r * 0.3); x.stroke(); x.fillStyle = s.fg; ring(x, cx + r * 0.05, cy - r * 0.68, r * 0.14); x.fill();
    },
    // a coin with a little hill on it
    coin(x, cx, cy, r, s) {
        x.fillStyle = s.fg; ring(x, cx, cy, r * 0.88); x.fill();
        x.fillStyle = s.bg; x.fillRect(cx - r * 0.56, cy + r * 0.22, r * 1.12, r * 0.16); x.beginPath(); x.arc(cx, cy + r * 0.24, r * 0.5, Math.PI, 0); x.arc(cx, cy + r * 0.24, r * 0.32, 0, Math.PI, true); x.closePath(); x.fill();
    },
    // half an orange, cut side up
    slice(x, cx, cy, r, s) {
        x.fillStyle = s.accent; x.beginPath(); x.arc(cx, cy - r * 0.3, r * 0.92, 0, Math.PI); x.closePath(); x.fill();
        x.strokeStyle = s.bg; x.lineWidth = r * 0.08; for (const a of [0.2, 0.4, 0.6, 0.8]) { x.beginPath(); x.moveTo(cx, cy - r * 0.3); x.lineTo(cx + Math.cos(a * Math.PI) * r * 0.78, cy - r * 0.3 + Math.sin(a * Math.PI) * r * 0.78); x.stroke(); }
        x.strokeStyle = s.fg; x.lineWidth = r * 0.12; x.beginPath(); x.arc(cx, cy - r * 0.3, r * 0.92, 0, Math.PI); x.closePath(); x.stroke();
    },
    // a ball in the air above the curve of its bounce
    bounce(x, cx, cy, r, s) {
        x.fillStyle = s.accent; ring(x, cx + r * 0.2, cy - r * 0.45, r * 0.3); x.fill();
        x.strokeStyle = s.fg; x.lineWidth = r * 0.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - r * 0.85, cy - r * 0.1); x.quadraticCurveTo(cx - r * 0.2, cy + r * 1.3, cx + r * 0.85, cy + r * 0.35); x.stroke();
    },
    // a camera's iris: a ring with six blades
    aperture(x, cx, cy, r, s) {
        x.strokeStyle = s.fg; x.lineWidth = r * 0.16; ring(x, cx, cy, r * 0.84); x.stroke();
        x.strokeStyle = s.accent; x.lineWidth = r * 0.1; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = a + Math.PI * 0.42; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76); x.lineTo(cx + Math.cos(b) * r * 0.38, cy + Math.sin(b) * r * 0.38); x.stroke(); }
    },
    // the game's own: a small chequered flag
    flag(x, cx, cy, r, s) {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? s.fg : s.accent; x.fillRect(cx - r * 0.8 + i * r * 0.4, cy - r * 0.6 + j * r * 0.4, r * 0.4, r * 0.4); }
    }
};

// ---------------------------------------------------------------------
//  One board: its colour, its mark on the left, the name as big as it will go, and the small line under it.
//  (X, Y, W, H): where on the canvas. big: a second line of words to put under the name instead of the usual one.
// ---------------------------------------------------------------------
function fit(x, font, text, maxW, maxPx) { let px = maxPx; x.font = font.replace('100px', px + 'px'); const w = x.measureText(text).width; if (w > maxW) { px = Math.max(8, Math.floor(px * maxW / w)); x.font = font.replace('100px', px + 'px'); } return px; }
export function drawBoard(x, s, X, Y, W, H, { swap = false, line = s.line } = {}) {
    const c = swap ? { ...s, bg: s.fg, fg: s.bg, accent: s.bg } : s;
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    x.fillStyle = c.bg; x.fillRect(X, Y, W, H);
    const r = H * 0.33, cx = X + H * 0.56, cy = Y + H / 2;
    x.lineCap = 'butt'; x.lineJoin = 'miter'; MARKS[s.mark](x, cx, cy, r, c);
    const left = X + H * 1.06, room = W - (left - X) - H * 0.16, twoLines = !!line;
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = c.fg;
    const px = fit(x, FONTS[s.font], s.name, room, H * (twoLines ? 0.5 : 0.6));
    x.fillText(s.name, left, Y + H * (twoLines ? 0.56 : 0.5) + px * (twoLines ? 0.12 : 0.36));
    if (twoLines) {
        const lp = fit(x, "700 100px 'Exo 2', Arial, sans-serif", line, room, H * 0.17);
        x.globalAlpha = 0.92; try { x.letterSpacing = Math.round(lp * 0.18) + 'px'; if (x.measureText(line).width > room) x.letterSpacing = '0px'; } catch (e) { /* older browsers: no letter spacing */ }
        x.fillText(line, left + 2, Y + H * 0.86); x.globalAlpha = 1; try { x.letterSpacing = '0px'; } catch (e) { /* as above */ }
    }
    x.restore();
}

// ---------------------------------------------------------------------
//  The atlas: sixteen boards (two across, eight down), each four times as wide as it is tall. Cells 0 to 11 are the
//  sponsors in the order above, 12 is the game's own board, 13 the race's name, 14 the title partner in swapped
//  colours and 15 the title partner once more with "OFFICIAL PARTNER" under it. It is drawn once and kept; only the
//  last three cells are drawn again for each circuit.
// ---------------------------------------------------------------------
export const CELLS = { house: 12, race: 13, titleSwap: 14, titleBig: 15 };
const COLS = 2, ROWS = 8;
export const cellOf = s => SPONSORS.indexOf(s);
// where cell k is in the picture: [u0, v0, u1, v1] (a few pixels in from its edges, so its neighbours never show)
export function cellUV(k) { const c = k % COLS, r = Math.floor(k / COLS), e = 3 / 2048; return [c / COLS + e, 1 - (r + 1) / ROWS + e * 1.5, (c + 1) / COLS - e, 1 - r / ROWS - e * 1.5]; }
let canvas = null, drawnWithFonts = false;
const fontsIn = () => !document.fonts || ['900 40px Orbitron', "400 40px 'Russo One'", "italic 800 40px 'Exo 2'", "700 40px 'Exo 2'"].every(f => document.fonts.check(f));
// (ask for the fonts as soon as this file is read, so they are there by the time a race is built)
export const fontsReady = document.fonts ? Promise.all(['900 40px Orbitron', "400 40px 'Russo One'", "italic 800 40px 'Exo 2'", "700 40px 'Exo 2'"].map(f => document.fonts.load(f, 'ABC 0.0').catch(() => null))) : Promise.resolve();
// the atlas for this circuit: { canvas, fresh } (size: 2048, or 1024 on Low graphics)
export function atlasFor(circuit, size = 2048) {
    if (!canvas || canvas.width !== size || (!drawnWithFonts && fontsIn())) {
        if (!canvas || canvas.width !== size) { canvas = document.createElement('canvas'); canvas.width = canvas.height = size; }
        const x = canvas.getContext('2d'); x.setTransform(size / 2048, 0, 0, size / 2048, 0, 0);
        SPONSORS.forEach((s, k) => drawBoard(x, s, (k % COLS) * 1024, Math.floor(k / COLS) * 256, 1024, 256));
        drawBoard(x, HOUSE, 0, 6 * 256, 1024, 256);
        drawnWithFonts = fontsIn();
    }
    const x = canvas.getContext('2d'), { title } = sponsorsFor(circuit.id);
    x.setTransform(size / 2048, 0, 0, size / 2048, 0, 0);
    // the race's name: the title partner's colours, its mark, and the name over two lines
    drawBoard(x, { ...title, name: title.name + ' ' + String(circuit.name || '').toUpperCase() }, 1024, 6 * 256, 1024, 256, { line: 'GRAND PRIX' });
    drawBoard(x, title, 0, 7 * 256, 1024, 256, { swap: true });
    drawBoard(x, title, 1024, 7 * 256, 1024, 256, { line: 'OFFICIAL PARTNER OF THE GRAND PRIX' });
    return canvas;
}
// a sheet of every sponsor's board, for looking at (testing, and the read-me's picture)
export function sheet(W = 1920, H = 1080) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#2a2f39'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f4f6f8'; x.font = "900 34px Orbitron, 'Arial Black', sans-serif"; x.textBaseline = 'middle'; x.fillText('FORMULA FOR VICTORY: THE TRACKSIDE SPONSORS (ALL MADE UP)', 50, 52);
    const bw = 568, bh = 142, gx = 58, gy = 28, x0 = (W - 3 * bw - 2 * gx) / 2;
    [...SPONSORS, HOUSE].forEach((s, k) => { const X = x0 + (k % 3) * (bw + gx), Y = 106 + Math.floor(k / 3) * (bh + gy + 22); drawBoard(x, s, X, Y, bw, bh);
        x.fillStyle = '#aab2c0'; x.font = "600 17px 'Exo 2', Arial, sans-serif"; x.textAlign = 'left'; x.fillText(s === HOUSE ? "the game's own board" : `${s.line.toLowerCase()}  ·  ${s.bg} / ${s.fg} / ${s.accent}`, X + 2, Y + bh + 16); });
    return c;
}
