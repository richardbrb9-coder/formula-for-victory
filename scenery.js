// Formula for Victory: the look of the race world (carried over from Supercar Legends). Sky, distant hills, reflections, shadows, quality levels,
// and the scenery for each circuit. Made in code plus a few saved pictures (skies, trees, textures), so it works offline.
import * as THREE from './lib/three.module.min.js';
import { tracksideMeta, Sections } from './trackside.js';
import { makeSky } from './backdrop.js';
import { drawBoard, sponsorsFor, raceName } from './sponsors.js';

// =====================================================================
//  QUALITY LEVELS (chosen automatically, or by the player in the race menu)
// =====================================================================
export const QUALITY = {
    low:    { label: 'Low',    pixelRatio: 0.9,  shadows: 0,    shadowSize: 0,  density: 0.45 },
    medium: { label: 'Medium', pixelRatio: 1.1,  shadows: 1024, shadowSize: 60, density: 0.75 },
    high:   { label: 'High',   pixelRatio: 1.5,  shadows: 2048, shadowSize: 85, density: 1 }
};
// A first guess before we've measured the frame rate: tablets start at Medium, phones (small screens with a lot of
// pixels, and less room to keep cool) at Low, computers at High. If the racing is still jerky, 'auto' steps down.
export function guessQuality() {
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!touch) return 'high';
    const short = Math.min(screen.width || innerWidth, screen.height || innerHeight);
    return short < 600 ? 'low' : 'medium';
}

// =====================================================================
//  THEMES: the plain light and colours for each kind of place, by time of day
// =====================================================================
export const THEMES = {
    coast:  { top: 0x2f7fd6, horizon: 0xbfe0f5, sun: [0.55, 0.42, -0.72], fog: [260, 1500], ground: 0x4a8a3c, hills: 0x5f7f6a },
    city:   { top: 0x4f86c6, horizon: 0xd4dde6, sun: [-0.5, 0.5, -0.7],   fog: [180, 900],  ground: 0x4a4f57, hills: 0x8a95a3 },
    forest: { top: 0x3a86d8, horizon: 0xcfe6f5, sun: [0.6, 0.38, 0.7],    fog: [280, 1700], ground: 0x3f7a35, hills: 0x4d6e55 },
    // a royal park on a wide plain: tall trees all round, soft haze, mountains far away
    park:   { top: 0x3a86d8, horizon: 0xd2e6f2, sun: [-0.62, 0.5, 0.45],  fog: [260, 1500], ground: 0x3f7a35, hills: 0x7f93a8 },
    // an old airfield on a plateau: wide and open, big skies, low wooded country far away
    airfield: { top: 0x4a8ad0, horizon: 0xd6e4ee, sun: [0.5, 0.52, 0.62], fog: [320, 1800], ground: 0x4f8a3c, hills: 0x6f8a78 },
    // a harbour town on a steep coast: bright light off the sea, pale buildings, mountains close behind
    riviera:  { top: 0x2a7ad8, horizon: 0xcfe6f6, sun: [0.42, 0.6, 0.55], fog: [240, 1400], ground: 0x8a8478, hills: 0x8d9a8f },
    // a flat, stony desert: pale sand and rock, dry clear air, a wide empty horizon (see circuits/desert.js)
    desert:   { top: 0x3f86d2, horizon: 0xe6dcc6, sun: [0.5, 0.55, 0.6],  fog: [300, 1800], ground: 0xb89f78, hills: 0xa8947a }
};
// Time of day changes the colours, sun height and light strength of any theme
export const TIMES = { day: 'Day', sunset: 'Sunset', night: 'Night' };
export function lookFor(themeKey, time = 'day') {
    const t = { ...THEMES[themeKey], baseFog: THEMES[themeKey].fog, time, light: { sun: 2.8, sunColor: 0xfff0d8, hemi: 0.7, env: 0.9, exposure: 1.05 }, clouds: themeKey === 'city' ? 0.5 : 0.8, stars: 0, glow: 0 };
    if (time === 'sunset') Object.assign(t, { top: 0x3a4f8c, horizon: 0xf2a65a, sun: [t.sun[0], 0.08, t.sun[2]], fog: [t.fog[0] * 0.9, t.fog[1] * 0.9],
        light: { sun: 2.2, sunColor: 0xffb070, hemi: 0.5, env: 0.75, exposure: 1.1 }, clouds: 0.6, glow: 0.4 });
    if (time === 'night') Object.assign(t, { top: 0x05070f, horizon: 0x1a2236, sun: [-t.sun[0], 0.35, -t.sun[2]], fog: [t.fog[0] * 0.5, t.fog[1] * 0.45],
        light: { sun: 0.5, sunColor: 0x9fb4ff, hemi: 0.32, env: 0.45, exposure: 1.25 }, clouds: 0.15, stars: 1, glow: 1 });
    return t;
}
// The sky itself, the painted horizon in front of it and each circuit's own light are in backdrop.js.
// Reflections for the cars' paint: the sky and the ground, blurred into an environment map
export function makeEnvironment(renderer, t, low = false) {
    const env = new THREE.Scene();
    const sky = makeSky(t, low); env.add(sky);
    // (the ground is mostly grey road and run-off near a car, with only a little of the grass colour, so paint isn't tinted green)
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1900, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4a4d52).lerp(new THREE.Color(t.ground), 0.3).multiplyScalar(t.stars ? 0.15 : 1) }));
    ground.material.toneMapped = false;
    ground.rotation.x = -Math.PI / 2; ground.position.y = -20; env.add(ground);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(env, 0.02, 1, 2500), tex = rt.texture;
    tex.userData.target = rt;   // (to give it back later: freeing just the picture leaves its drawing surface behind)
    pmrem.dispose();
    env.traverse(o => { if (o.geometry && o !== sky) o.geometry.dispose(); if (o.material) o.material.dispose(); });   // (the sky's dome shape is shared with the race's own sky: it stays)
    return tex;
}

// =====================================================================
//  TEXTURES (drawn on canvases)
// =====================================================================
export function canvasTex(w, h, draw, repeat = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
}
export const rand = (a, b) => a + Math.random() * (b - a);

// Bake finished scenery that never moves into as few pieces as possible: everything that shares a material becomes ONE
// mesh (repeated parts are written out in full). A tablet pays for each separate thing it is asked to draw far more than
// for the triangles in it, so a grandstand of twenty identical bays, drawn as one, is much quicker than twenty.
// objs: objects already in place under the same parent (which must not be moved or turned). Returns a group to add.
export function mergeStatic(objs) {
    const byMat = new Map(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3(), white = new THREE.Color(1, 1, 1), ic = new THREE.Color();
    const out = new THREE.Group(); let far = 0, noProbe = true;
    for (const root of objs) {
        root.updateMatrixWorld(true);
        const inv = root.parent ? new THREE.Matrix4().copy(root.parent.matrixWorld).invert() : new THREE.Matrix4();
        far = Math.max(far, root.userData.far || 0); noProbe = noProbe && !!root.userData.noProbe;
        root.traverse(o => {
            if (!o.isMesh || !o.visible || Array.isArray(o.material)) return;
            const n = o.isInstancedMesh ? o.count : 1;
            if (!byMat.has(o.material)) byMat.set(o.material, { parts: [], cast: false, receive: false, order: 0 });
            const e = byMat.get(o.material); e.cast = e.cast || o.castShadow; e.receive = e.receive || o.receiveShadow; e.order = Math.max(e.order, o.renderOrder);
            for (let k = 0; k < n; k++) {
                M.multiplyMatrices(inv, o.matrixWorld);
                if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); }
                e.parts.push({ g: o.geometry, m: M.clone(), c: o.isInstancedMesh && o.instanceColor ? (o.getColorAt(k, ic), ic.clone()) : null });
            }
        });
    }
    for (const [mat, e] of byMat) {
        const useCol = !!mat.vertexColors || e.parts.some(p => p.c), useUv = e.parts.every(p => p.g.attributes.uv), useSnow = e.parts.some(p => p.g.attributes.snow);
        let nv = 0, ni = 0; for (const p of e.parts) { nv += p.g.attributes.position.count; ni += p.g.index ? p.g.index.count : p.g.attributes.position.count; }
        const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = useUv ? new Float32Array(nv * 2) : null, col = useCol ? new Float32Array(nv * 3) : null;
        const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), snow = useSnow && col ? new Float32Array(nv * 3) : null;
        let vo = 0, io = 0;
        for (const { g, m, c } of e.parts) {
            const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, W = g.attributes.snow, flip = m.determinant() < 0, t = c || white;
            NM.getNormalMatrix(m);
            for (let i = 0, j = vo; i < P.count; i++, j++) {
                v.fromBufferAttribute(P, i).applyMatrix4(m); pos[j * 3] = v.x; pos[j * 3 + 1] = v.y; pos[j * 3 + 2] = v.z;
                if (Nn) { v.fromBufferAttribute(Nn, i).applyMatrix3(NM).normalize(); nor[j * 3] = v.x; nor[j * 3 + 1] = v.y; nor[j * 3 + 2] = v.z; }
                if (uv) { uv[j * 2] = U.getX(i); uv[j * 2 + 1] = U.getY(i); }
                if (col) { col[j * 3] = (C ? C.getX(i) : 1) * t.r; col[j * 3 + 1] = (C ? C.getY(i) : 1) * t.g; col[j * 3 + 2] = (C ? C.getZ(i) : 1) * t.b; }
                // (a point of a Blender-made roof says how bright the snow lying on it is: 0 where none settles. See trackside.js)
                if (snow) { const w = W ? W.getX(i) : 0; if (w > 0) { snow[j * 3] = 0.85 * w; snow[j * 3 + 1] = 0.88 * w; snow[j * 3 + 2] = 0.93 * w; } else { snow[j * 3] = col[j * 3]; snow[j * 3 + 1] = col[j * 3 + 1]; snow[j * 3 + 2] = col[j * 3 + 2]; } }
            }
            const count = g.index ? g.index.count : P.count, at = i => g.index ? g.index.getX(i) : i;
            for (let i = 0; i < count; i += 3) { idx[io++] = vo + at(i); idx[io++] = vo + at(flip ? i + 2 : i + 1); idx[io++] = vo + at(flip ? i + 1 : i + 2); }
            vo += P.count;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        if (col) { geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!mat.vertexColors) { mat.vertexColors = true; mat.needsUpdate = true; } }
        geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = e.cast; mesh.receiveShadow = e.receive; mesh.renderOrder = e.order;
        if (snow) mesh.userData.cols = { normal: col.slice(), snow };   // (race.js swaps these when it snows: see applyWeatherToGround)
        out.add(mesh);
    }
    for (const root of objs) if (root.parent) root.parent.remove(root);
    if (far) out.userData.far = far;
    if (noProbe) out.userData.noProbe = true;
    return out;
}
// Free CC0 textures from Poly Haven (polyhaven.com), saved in textures/ so they work offline
const loader = new THREE.TextureLoader(), imageLoader = new THREE.ImageLoader(), texCache = {}, texCopies = {};
export let useDetailMaps = true;   // normal maps are skipped on Low quality
export function setDetail(on) { useDetailMaps = on; }
export function photoTex(name, kind = 'col') {
    const key = name + kind;
    if (!texCache[key]) {
        // (if a picture can't be loaded, a plain one stands in: a flat surface, or plain white for the tint to colour)
        // It is also asked for again (twice more, a little later each time, and whenever the connection comes back): one
        // missed download, on a patchy connection or while the app was still saving its files, no longer leaves the road
        // flat for the rest of the visit. Every copy of the picture is told when the real one arrives.
        const url = `textures/${name}_${kind}.webp`; texCopies[key] = []; let tries = 0, arrived = false, asking = false;
        const standIn = () => { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = kind === 'nor' ? '#8080ff' : '#ffffff'; x.fillRect(0, 0, 2, 2); return c; };
        const again = () => {
            if (arrived || asking) return; asking = true;
            imageLoader.load(url, img => { arrived = true; asking = false; t.image = img; t.needsUpdate = true; for (const ref of texCopies[key]) { const c = ref.deref(); if (c) c.needsUpdate = true; } }, undefined, failed);
        };
        const failed = () => { asking = false; if (tries++ < 2) setTimeout(again, 2500 * tries); };
        const t = loader.load(url, () => { arrived = true; }, undefined, () => { t.image = standIn(); t.needsUpdate = true; failed(); });
        window.addEventListener('online', () => { tries = 0; again(); });   // (one listener for each of the six pictures, for the life of the page)
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
        if (kind === 'col') t.colorSpace = THREE.SRGBColorSpace;
        texCache[key] = t;
    }
    const copy = texCache[key].clone();   // clones share the image, so it's loaded once
    // (remembered, without keeping it alive, so it can be told if the picture arrives late: see above)
    if (typeof WeakRef === 'function') { const list = texCopies[key]; if (list.length > 400) texCopies[key] = list.filter(r => r.deref()); texCopies[key].push(new WeakRef(copy)); }
    return copy;
}
// a material using a photo texture, repeated every 'metres', with an optional colour tint
export function photoMat(name, rx, ry, tint = 0xffffff, rough = 0.95) {
    const map = photoTex(name, 'col'); map.repeat.set(rx, ry);
    const m = new THREE.MeshStandardMaterial({ map, color: tint, roughness: rough });
    m.userData.photo = name; m.userData.base = { map, color: tint, rough };   // so the weather can change it and put it back
    if (useDetailMaps) { const n = photoTex(name, 'nor'); n.repeat.set(rx, ry); m.normalMap = n; m.normalScale.set(0.8, 0.8); }
    return m;
}
export function asphaltTexture() {
    return canvasTex(512, 512, (x, w, h) => {
        x.fillStyle = '#3a3d43'; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) { const g = 40 + Math.random() * 50; x.fillStyle = `rgba(${g},${g},${g + 4},.45)`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
        for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(20,22,26,${rand(0.05, 0.12)})`; x.beginPath(); x.ellipse(rand(60, w - 60), rand(0, h), rand(20, 60), rand(40, 120), 0, 0, 7); x.fill(); }
        x.fillStyle = '#ececec'; x.fillRect(0, 0, 12, h); x.fillRect(w - 12, 0, 12, h);           // white edge lines
    });
}
function grassTexture(base) {
    const c = new THREE.Color(base);
    return canvasTex(256, 256, (x, w, h) => {
        x.fillStyle = '#' + c.getHexString(); x.fillRect(0, 0, w, h);
        for (let i = 0; i < 60; i++) { const k = rand(-0.06, 0.06), cc = c.clone().offsetHSL(rand(-0.02, 0.02), 0, k); x.fillStyle = '#' + cc.getHexString(); x.globalAlpha = 0.5; x.beginPath(); x.arc(rand(0, w), rand(0, h), rand(10, 40), 0, 7); x.fill(); }
        x.globalAlpha = 1;
        for (let i = 0; i < 4000; i++) { const cc = c.clone().offsetHSL(0, 0, rand(-0.1, 0.1)); x.fillStyle = '#' + cc.getHexString(); x.fillRect(Math.random() * w, Math.random() * h, 1, 2); }
    });
}

// =====================================================================
//  SCENERY BUILDERS
//  ctx: { group, samples, N, trackLen, HW, RUNOFF, pathAt, nearTrack, bounds, theme, quality }
//  pathAt(d, lateral, 0) gives the point at distance d along the track, 'lateral' metres to one side.
// =====================================================================
// Put an object beside the track facing the road. lateral > 0 and < 0 are the two sides.
export function placeBeside(ctx, obj, d, lateral) {
    const p = ctx.pathAt(d, lateral, 0);
    obj.position.set(p.x, p.y, p.z);                            // (standing at the road's own height)
    obj.rotation.y = p.heading + (lateral > 0 ? Math.PI : 0);   // local -z then faces the road
    ctx.group.add(obj);
    return obj;
}
const cornerList = ctx => {
    const { samples, N } = ctx, out = [];
    for (let i = 0; i < N; i++) {
        const k = Math.abs(samples[i].ks); if (k < 0.008) continue;
        let peak = true; for (let j = -40; j <= 40 && peak; j++) if (Math.abs(samples[(i + j + N) % N].ks) > k) peak = false;
        if (peak && !out.some(c => Math.abs(c - i) < 40 || Math.abs(c - i) > N - 40)) out.push(i);
    }
    return out;
};
// the outside of a corner (as a lateral sign for pathAt)
const outside = (ctx, i) => Math.sign(ctx.samples[i].ks) || 1;

const GRASS_TINT = 0x8fd06a;   // the photo grass is quite yellow; this tints it a fresher green
export function ground(ctx, color) {
    const { bounds } = ctx, gw = bounds.maxX - bounds.minX + 1600, gd = bounds.maxZ - bounds.minZ + 1600;
    const g = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), photoMat('leafy_grass', gw / 9, gd / 9, GRASS_TINT));
    g.rotation.x = -Math.PI / 2; g.position.set((bounds.minX + bounds.maxX) / 2, -0.02, (bounds.minZ + bounds.maxZ) / 2);
    g.receiveShadow = true; ctx.group.add(g);
}
// two kinds of tree (pine and round), in varied greens; they cast shadows
// Trees are "impostors": real tree models (free CC0 models from Poly Haven) photographed in Blender from 8 directions
// around them. In the race each tree is one flat picture that turns to face you and shows the view from your side,
// so a forest of hundreds costs the tablet very little but looks like real trees.
// frame: the picture's size in metres; bottom: how far below the picture's edge the tree's base sits; grow: how much
// bigger to make it (the round and slim models are young trees)
const TREE_TYPES = {
    fir_a: { frame: 9.214, bottom: 0.184, grow: 1.3 }, fir_b: { frame: 8.245, bottom: 0.165, grow: 1.35 },
    round: { frame: 6.149, bottom: 0.123, grow: 2.0 }, slim: { frame: 6.052, bottom: 0.121, grow: 1.7 },
    bush_a: { frame: 5.25, bottom: 0.105, grow: 0.8 }, bush_b: { frame: 3.718, bottom: 0.074, grow: 0.9 },
    // a tall forest spruce, painted here in code (no file to load): see paintPines. Spa's woods are made of these.
    pine: { frame: 13, bottom: 0.13, grow: 1, paint: paintPines },
    // a tall palm and a gum tree (a eucalyptus), painted in code the same way: see paintPalms and paintGums. São Paulo
    // has the palms; Australia's park has both.
    palm: { frame: 11, bottom: 0.11, grow: 1, paint: paintPalms },
    gum: { frame: 15, bottom: 0.15, grow: 1, paint: paintGums },
    // an umbrella pine (a stone pine): a tall bare trunk under a wide, flat-bottomed crown, painted in code the same
    // way: see paintUmbrellas. Barcelona's hillsides have these.
    umbrella: { frame: 13, bottom: 0.13, grow: 1, paint: paintUmbrellas }
};
// Shared by the two painters below: each of the picture's eight parts (four across, two down) is one tree seen from
// one direction. 'draw' is given a brush that works in metres, with the foot of the tree at (0, 0) and up as +y.
function paintEight(x, W, H, frame, seed, draw) {
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // (its own dice, so the trees are the same every time)
    const cw = W / 4, ch = H / 2;
    for (let k = 0; k < 8; k++) {
        const x0 = (k % 4) * cw, y0 = Math.floor(k / 4) * ch;
        x.save(); x.beginPath(); x.rect(x0 + 1, y0 + 1, cw - 2, ch - 2); x.clip();                 // (each tree stays inside its own part of the picture)
        x.translate(x0 + cw / 2, y0 + ch * 0.99); x.scale(cw / frame, -ch / frame); x.lineCap = 'round'; x.lineJoin = 'round';
        draw(x, rnd, k);
        x.restore();
    }
}
// The palm's picture: a slim, slightly leaning trunk with rings, and a crown of long drooping fronds, the ones behind
// darker than the ones in front.
function paintPalms(x, W, H) {
    paintEight(x, W, H, 11, 20261129, (x, rnd) => {
        const tall = 6.6 + rnd() * 1.8, lean = (rnd() - 0.5) * 1.3, tx = t => lean * t * t, w0 = 0.26, w1 = 0.17;
        // the trunk, widest at the foot
        x.fillStyle = '#7b6a55'; x.beginPath(); x.moveTo(-w0 * 1.5, 0);
        for (let t = 0; t <= 1.001; t += 0.1) x.lineTo(tx(t) - (w0 + (w1 - w0) * t), tall * t);
        for (let t = 1; t >= -0.001; t -= 0.1) x.lineTo(tx(t) + (w0 + (w1 - w0) * t), tall * t);
        x.lineTo(w0 * 1.5, 0); x.closePath(); x.fill();
        x.strokeStyle = '#5c4d3d'; x.lineWidth = 0.05; for (let t = 0.04; t < 1; t += 0.045) { const w = w0 + (w1 - w0) * t; x.beginPath(); x.moveTo(tx(t) - w, tall * t); x.lineTo(tx(t) + w, tall * t + 0.05); x.stroke(); }
        x.fillStyle = 'rgba(255,240,210,0.16)'; x.beginPath(); x.moveTo(tx(0) + 0.05, 0); x.lineTo(tx(1) + 0.03, tall); x.lineTo(tx(1) + w1, tall); x.lineTo(tx(0) + w0, 0); x.fill();   // (the sunny side)
        // the fronds: each a long leaf that arches out from the top and droops at its tip
        const cx = tx(1), cy = tall, n = 19 + Math.floor(rnd() * 5), list = [];
        for (let i = 0; i < n; i++) list.push({ a: -0.5 + (i + rnd() * 0.8) / n * (Math.PI + 1.0), len: 2.5 + rnd() * 1.1, back: rnd() < 0.4 });
        list.sort((p, q) => (q.back ? 1 : 0) - (p.back ? 1 : 0));
        for (const f of list) {
            const up = Math.sin(f.a), out = Math.cos(f.a), ex = cx + out * f.len, ey = cy + up * f.len * 0.55 - (0.9 + rnd() * 0.9) * (1 - Math.max(0, up) * 0.6), mx = cx + out * f.len * 0.5, my = cy + up * f.len * 0.75 + 0.45;
            const P = t => [(1 - t) * (1 - t) * cx + 2 * t * (1 - t) * mx + t * t * ex, (1 - t) * (1 - t) * cy + 2 * t * (1 - t) * my + t * t * ey], light = f.back ? 0.25 + rnd() * 0.2 : 0.55 + rnd() * 0.45;
            x.fillStyle = `rgb(${Math.round(38 + 62 * light)},${Math.round(70 + 84 * light)},${Math.round(34 + 30 * light)})`;
            x.beginPath(); x.moveTo(cx, cy);
            for (let t = 0.05; t <= 1.001; t += 0.05) { const [px, py] = P(t), wd = 0.1 + 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.06)), 0.7), saw = (Math.round(t * 20) % 2 ? 0.82 : 1); x.lineTo(px - up * wd * 0.35 * saw, py + wd * saw * 0.7); }
            for (let t = 1; t >= 0.049; t -= 0.05) { const [px, py] = P(t), wd = 0.1 + 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.06)), 0.7), saw = (Math.round(t * 20) % 2 ? 0.8 : 1); x.lineTo(px + up * wd * 0.35 * saw, py - wd * saw); }
            x.closePath(); x.fill();
            x.strokeStyle = f.back ? 'rgba(30,50,26,0.55)' : 'rgba(196,214,128,0.6)'; x.lineWidth = 0.045; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
        }
        x.fillStyle = '#4c5a2c'; x.beginPath(); x.ellipse(cx, cy - 0.05, 0.36, 0.42, 0, 0, 7); x.fill();   // the heart of the crown
    });
}
// The gum tree's picture: a pale, smooth trunk that forks into a few long limbs, with loose bunches of grey-green
// leaves hanging at the ends, so you can see sky and branches through the crown.
function paintGums(x, W, H) {
    paintEight(x, W, H, 15, 20261130, (x, rnd) => {
        const limbs = [], bunches = [], fork = 3.4 + rnd() * 1.6, sway = (rnd() - 0.5) * 0.8;
        const limb = (x0, y0, x1, y1, w0, w1, depth) => {
            const mx = (x0 + x1) / 2 + (rnd() - 0.5) * 0.7, my = (y0 + y1) / 2 + 0.3;
            limbs.push([x0, y0, mx, my, x1, y1, w0, w1]);
            if (depth > 0) for (let i = 0, n = 2 + (rnd() < 0.5 ? 1 : 0); i < n; i++) { const a = (i / (n - 1) - 0.5) * (1.5 + rnd() * 0.5) + (rnd() - 0.5) * 0.4, len = (2.6 + rnd() * 1.6) * (depth === 2 ? 1 : 0.72); limb(x1, y1, x1 + Math.sin(a) * len, y1 + Math.cos(a) * len * 0.95, w1, w1 * 0.55, depth - 1); }
            else for (let i = 0; i < 3; i++) bunches.push([x1 + (rnd() - 0.5) * 1.8, y1 + (rnd() - 0.3) * 1.3, 1.0 + rnd() * 0.9]);
            if (depth === 1) bunches.push([mx + (rnd() - 0.5) * 1.2, my + rnd() * 0.8, 0.8 + rnd() * 0.6]);
        };
        limb(0, 0, sway, fork, 0.34, 0.24, 2);
        const leaves = (list, tones, drop) => { for (const [bx, by, r] of list) for (let i = 0, n = Math.round(26 * r); i < n; i++) {
            const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, lx = bx + Math.cos(a) * d * 1.25, ly = by + Math.sin(a) * d * 0.72 - drop, t = tones[Math.floor(rnd() * tones.length)], sun = 0.84 + 0.16 * (ly - by + r) / (2 * r) + 0.06 * (lx - bx) / r;
            x.fillStyle = `rgb(${Math.round(t[0] * sun)},${Math.round(t[1] * sun)},${Math.round(t[2] * sun)})`; x.beginPath(); x.ellipse(lx, ly, 0.26 + rnd() * 0.2, 0.34 + rnd() * 0.3, (rnd() - 0.5) * 0.6, 0, 7); x.fill(); } };
        leaves(bunches.filter((b, i) => i % 3 === 0), [[52, 76, 58], [62, 88, 66]], 0.25);          // the leaves behind the branches
        for (const [x0, y0, mx, my, x1, y1, w0, w1] of limbs) {                                 // the trunk and limbs: pale, with a grey shaded side
            for (const [col, off, k] of [['#b9b1a0', 0, 1], ['#e6dfcc', 0.25, 0.55]]) { x.strokeStyle = col; const steps = 8; for (let i = 0; i < steps; i++) { const t0 = i / steps, t1 = (i + 1) / steps, q = t => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1], a = q(t0), b = q(t1), w = (w0 + (w1 - w0) * t0) * 2 * k; x.lineWidth = w; x.beginPath(); x.moveTo(a[0] + w0 * off, a[1]); x.lineTo(b[0] + w0 * off, b[1]); x.stroke(); } }
        }
        leaves(bunches, [[78, 106, 80], [96, 124, 90], [118, 142, 100], [70, 98, 76]], 0);      // the bunches of leaves
        leaves(bunches.filter((b, i) => i % 2 === 0).map(([bx, by, r]) => [bx + 0.2, by + r * 0.35, r * 0.5]), [[150, 170, 122], [134, 156, 112]], 0);   // lit tips
    });
}
// The umbrella pine's picture: a tall, bare, reddish trunk that forks near the top into a few limbs, holding up a wide
// crown shaped like an open umbrella: flat and dark underneath, domed and sunlit on top.
function paintUmbrellas(x, W, H) {
    paintEight(x, W, H, 13, 20261212, (x, rnd) => {
        const tall = 5.2 + rnd() * 1.8, lean = (rnd() - 0.5) * 1.2, half = 3.9 + rnd() * 1.2, dome = 3.2 + rnd() * 0.9, fork = tall * (0.6 + rnd() * 0.1), tx = t => lean * t * t, cx = tx(1), base = tall - 0.3;
        // the limbs first (the crown is painted over their tops), then the trunk, widest at the foot
        x.strokeStyle = '#5a3a2a';
        for (let i = 0, n = 5 + Math.floor(rnd() * 3); i < n; i++) { const u = (i + 0.5) / n * 2 - 1 + (rnd() - 0.5) * 0.2, fx = tx(fork / tall); x.lineWidth = 0.3 - Math.abs(u) * 0.1; x.beginPath(); x.moveTo(fx, fork - 0.2); x.quadraticCurveTo(fx + u * half * 0.3, fork + (base - fork) * 0.75, cx + u * half * 0.78, base + 0.6); x.stroke(); }
        const w0 = 0.42, w1 = 0.27;
        x.fillStyle = '#6a4430'; x.beginPath(); x.moveTo(-w0 * 1.4, 0);
        for (let t = 0; t <= 1.001; t += 0.1) x.lineTo(tx(t * fork / tall) - (w0 + (w1 - w0) * t), fork * t);
        for (let t = 1; t >= -0.001; t -= 0.1) x.lineTo(tx(t * fork / tall) + (w0 + (w1 - w0) * t), fork * t);
        x.lineTo(w0 * 1.4, 0); x.closePath(); x.fill();
        x.fillStyle = 'rgba(255,200,150,0.2)'; x.beginPath(); x.moveTo(0.08, 0); x.lineTo(tx(fork / tall) + 0.04, fork); x.lineTo(tx(fork / tall) + w1, fork); x.lineTo(w0, 0); x.fill();   // (the sunny side)
        // the crown: tufts of needles inside a flat-bottomed dome. The dark underside first, then the body, then the sunlit top
        const tuft = (u, v, r, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx + u * half, base + v * dome * Math.pow(Math.max(0.02, 1 - u * u), 0.6), r * 1.25, r * 0.8, (rnd() - 0.5) * 0.8, 0, 7); x.fill(); };
        for (let i = 0; i < 110; i++) { const u = (rnd() * 2 - 1) * 0.95; tuft(u, rnd() * 0.34, 0.5 + rnd() * 0.4, rnd() < 0.5 ? '#182a1a' : '#1f341f'); }
        for (let i = 0; i < 520; i++) { const u = (rnd() * 2 - 1) * 0.94, v = 0.14 + rnd() * 0.8, sun = 0.8 + 0.2 * u, t = rnd() * 0.5 + v * 0.5; tuft(u, v, 0.2 + rnd() * 0.26, `rgb(${Math.round((30 + 30 * t) * sun)},${Math.round((54 + 40 * t) * sun)},${Math.round((32 + 14 * t) * sun)})`); }
        for (let i = 0; i < 300; i++) { const u = (rnd() * 2 - 1) * 0.86, v = 0.6 + rnd() * 0.42, sun = 0.84 + 0.16 * u; tuft(u, v, 0.13 + rnd() * 0.17, `rgb(${Math.round((66 + rnd() * 30) * sun)},${Math.round((98 + rnd() * 30) * sun)},${Math.round((50 + rnd() * 14) * sun)})`); }
    });
}
// The spruce's picture: eight trees side by side (four across, two down), one for each direction you can look from,
// each a little different. A straight trunk, and tier on tier of drooping branches, darker underneath and inside.
function paintPines(x, W, H) {
    let seed = 20261128; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };   // (its own dice, so the trees are the same every time)
    const cw = W / 4, ch = H / 2, green = (light, sun) => `rgb(${Math.round((24 + 50 * light) * sun)},${Math.round((46 + 68 * light) * sun)},${Math.round((34 + 42 * light) * sun)})`;
    for (let k = 0; k < 8; k++) {
        const x0 = (k % 4) * cw, cx = x0 + cw / 2, y0 = Math.floor(k / 4) * ch, base = y0 + ch * 0.985, top = y0 + ch * (0.03 + rnd() * 0.03), tall = base - top, wide = cw * (0.2 + rnd() * 0.05);
        x.save(); x.beginPath(); x.rect(x0 + 1, y0 + 1, cw - 2, ch - 2); x.clip();                                    // (each tree stays inside its own part of the picture)
        x.fillStyle = '#4a3a2c'; x.fillRect(cx - cw * 0.018, base - tall * 0.22, cw * 0.036, tall * 0.22);            // the bare foot of the trunk
        x.fillStyle = green(0.12, 0.9); x.beginPath(); x.moveTo(cx, top + tall * 0.03); x.lineTo(cx + wide * 0.8, base - tall * 0.17); x.lineTo(cx - wide * 0.8, base - tall * 0.17); x.closePath(); x.fill();   // the dark heart of the tree
        const tiers = 17 + Math.floor(rnd() * 4);
        for (let t = 0; t < tiers; t++) {                                                                            // from the bottom tier up, so each overlaps the one below
            const f = t / (tiers - 1), yc = base - tall * (0.2 + 0.8 * f), half = wide * Math.pow(1 - f, 0.82) + cw * 0.012, drop = tall * 0.07 * (1 - f * 0.5);
            const sprays = Math.max(3, Math.round(half / 3.4));
            for (let pass = 0; pass < 3; pass++) for (let j = 0; j < sprays; j++) {
                const u = (j + rnd()) / sprays * 2 - 1, bx = cx + u * half * (0.75 + rnd() * 0.3), by = yc + Math.abs(u) * drop * (0.7 + rnd() * 0.6), w = (4 + rnd() * 6) * (1 - f * 0.45) * (pass === 2 ? 0.55 : 1), h = drop * (0.7 + rnd() * 0.7) * (pass === 2 ? 0.6 : 1);
                const light = pass === 0 ? 0.2 + rnd() * 0.25 : pass === 1 ? 0.45 + rnd() * 0.35 : 0.8 + rnd() * 0.3, sun = 0.8 + 0.2 * u;   // (first the dark inside, then the boughs, then the lit tips; a little brighter on the sunny side)
                x.fillStyle = green(light, sun);
                x.beginPath(); x.moveTo(bx, by - h * 0.55); x.quadraticCurveTo(bx + w * 0.9, by - h * 0.1, bx + w, by + h * 0.3); x.lineTo(bx + w * 0.3, by + h * 0.5); x.lineTo(bx - w * 0.3, by + h * 0.5); x.lineTo(bx - w, by + h * 0.3); x.quadraticCurveTo(bx - w * 0.9, by - h * 0.1, bx, by - h * 0.55); x.fill();
            }
        }
        x.restore();
    }
}
// which trees grow where, and how often
export const TREE_MIX = {
    forest: [['fir_a', 0.3], ['fir_b', 0.28], ['round', 0.12], ['slim', 0.14], ['bush_a', 0.08], ['bush_b', 0.08]],
    coast:  [['round', 0.36], ['slim', 0.16], ['fir_b', 0.08], ['bush_a', 0.22], ['bush_b', 0.18]],
    city:   [['round', 0.55], ['slim', 0.45]],
    park:   [['slim', 0.55], ['round', 0.35], ['bush_a', 0.1]],
    airfield: [['round', 0.6], ['slim', 0.25], ['bush_a', 0.15]],
    hedge:  [['bush_a', 1]]
};
const treeMats = {};
let treeTint = new THREE.Color(1, 1, 1);
function treeMaterial(name) {
    if (treeMats[name]) return treeMats[name];
    const paint = TREE_TYPES[name].paint;   // (a tree painted in code has no file to load)
    const map = paint ? new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 })) : loader.load(`trees/${name}.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    if (paint) { const x = map.image.getContext('2d'); x.clearRect(0, 0, 1024, 1024); paint(x, 1024, 1024); }
    const mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, toneMapped: false, color: treeTint });
    mat.onBeforeCompile = sh => {
        // soft shade under the leaves, at no cost: every tree darkens towards the ground, so a wood looks deep and solid
        sh.fragmentShader = 'varying float vTreeH;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb *= 0.5 + 0.5 * smoothstep(0.02, 0.5, vTreeH);');
        // pick the picture taken from the direction we're looking from (each tree also gets its own turn, from its position)
        sh.vertexShader = 'varying float vTreeH;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
            vTreeH = uv.y;
            vec3 iC = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            vec3 toCam = cameraPosition - iC;
            float turn = fract(sin(dot(iC.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
            float fr = mod(floor((atan(toCam.x, toCam.z) + turn) / 6.2831853 * 8.0 + 0.5), 8.0);
            vMapUv = vec2((vMapUv.x + mod(fr, 4.0)) / 4.0, (vMapUv.y + 1.0 - floor(fr / 4.0)) / 2.0);`)
        // stand the picture upright, facing the camera
            .replace('#include <project_vertex>', `
            float sc = length(instanceMatrix[0].xyz);
            vec3 side = normalize(vec3(toCam.z, 0.0, -toCam.x) + vec3(1e-5, 0.0, 0.0));
            vec4 mvPosition = viewMatrix * vec4(iC + side * transformed.x * sc + vec3(0.0, transformed.y * sc, 0.0), 1.0);
            gl_Position = projectionMatrix * mvPosition;`);
    };
    return (treeMats[name] = mat);
}
// trees get a little darker and warmer at sunset, and dim at night
export function setTreeLight(t) {
    let c = t.time === 'night' ? [0.2, 0.23, 0.33] : t.time === 'sunset' ? [0.92, 0.76, 0.62] : [1, 1, 1];
    if (t.weather === 'rain') c = c.map(v => v * 0.78);                         // darker and duller in the rain
    if (t.weather === 'snow') c = [c[0] * 1.2 + 0.08, c[1] * 1.22 + 0.1, c[2] * 1.28 + 0.14];   // frosted, paler
    treeTint.setRGB(...c); Object.values(treeMats).forEach(m => m.color.copy(treeTint));
}
let shadowTex = null;
function treeShadowTex() {
    if (shadowTex) return shadowTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (shadowTex = new THREE.CanvasTexture(c));
}
// spots: [{ x, z, size }] (size 1 = the tree's normal size); mix: which kinds of tree
export function plantTrees(ctx, spots, mix, shadowsToo = true) {
    const byType = {}; const total = mix.reduce((a, [, w]) => a + w, 0);
    for (const sp of spots) {
        let r = Math.random() * total, k = mix[0][0]; for (const [name, w] of mix) { if ((r -= w) <= 0) { k = name; break; } }
        (byType[k] = byType[k] || []).push(sp);
    }
    const plane = new THREE.PlaneGeometry(1, 1); plane.translate(0, 0.5, 0);
    const m = new THREE.Matrix4(), col = new THREE.Color(), shadows = [];
    for (const [name, list] of Object.entries(byType)) {
        const T = TREE_TYPES[name], mesh = new THREE.InstancedMesh(plane, treeMaterial(name), list.length);
        list.forEach((sp, i) => {
            const S = T.frame * T.grow * sp.size;
            m.makeScale(S, S, S).setPosition(sp.x, (sp.y || 0) - T.bottom * T.grow * sp.size - S * 0.025, sp.z); mesh.setMatrixAt(i, m);   // (sunk a touch, so the roots are in the ground)
            mesh.setColorAt(i, col.setHSL(0.28, 0.1, rand(0.42, 0.55)).multiplyScalar(1.9 * (sp.shade ?? 1)));   // a little variety in shade (shade: darker, for trees deep inside a wood)
            if (sp.tint) mesh.setColorAt(i, col.setRGB(col.r * sp.tint[0], col.g * sp.tint[1], col.b * sp.tint[2]));   // (tint: its own colour of light, [r, g, b]: a palm under a floodlight at night)
            if (sp.shadow !== false) shadows.push([sp.x, sp.z, S * (name.startsWith('fir') ? 0.32 : name === 'pine' ? 0.24 : name === 'palm' ? 0.2 : name === 'gum' ? 0.3 : 0.42), sp.y || 0]);
        });
        mesh.computeBoundingSphere(); mesh.raycast = () => {}; ctx.group.add(mesh);
    }
    if (!shadowsToo || !shadows.length) return;
    // a soft shadow on the ground under each tree
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    const sh = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: treeShadowTex(), transparent: true, depthWrite: false, toneMapped: false }), shadows.length);
    shadows.forEach(([x, z, r, y], i) => { m.makeScale(r * 2, 1, r * 2).setPosition(x, y + 0.02, z); sh.setMatrixAt(i, m); });
    sh.computeBoundingSphere(); sh.raycast = () => {}; sh.userData.treeShadows = true; ctx.group.add(sh);
}
function trees(ctx, count, minGap = 8, area = null) {
    const { bounds, nearTrack, HW, RUNOFF } = ctx;
    const n = Math.round(count * ctx.quality.density), spots = [];
    let tries = 0;
    while (spots.length < n && tries < n * 25) {
        tries++;
        const x = area ? area.x + rand(-area.r, area.r) : rand(bounds.minX - 120, bounds.maxX + 120);
        const z = area ? area.z + rand(-area.r, area.r) : rand(bounds.minZ - 120, bounds.maxZ + 120);
        if (nearTrack(x, z) < HW + RUNOFF + minGap) continue;
        if (ctx.avoid && ctx.avoid(x, z)) continue;
        spots.push({ x, z, size: rand(0.75, 1.3) });
    }
    plantTrees(ctx, spots, TREE_MIX[ctx.theme] || TREE_MIX.forest);
}
// gravel traps on the outside of corners (between the kerb and the barrier)
export function gravel(ctx) {
    const { samples, N, HW, RUNOFF, pathAt } = ctx, pos = [], col = [], idx = [], uv = [];
    const sand = new THREE.Color(0xffffff);
    for (const ci of cornerList(ctx)) {
        const side = outside(ctx, ci), d0 = samples[ci].d - 45, steps = 30;
        const base = pos.length / 3;
        for (let k = 0; k <= steps; k++) {
            const d = d0 + k * 90 / steps, fade = Math.sin(Math.PI * k / steps);
            const a = pathAt(d, side * (HW + 1.4), 0), b = pathAt(d, side * (HW + 1.4 + (RUNOFF - 1.8) * Math.max(0.15, fade)), 0);
            pos.push(a.x, 0.025, a.z, b.x, 0.025, b.z); uv.push(d / 4, 0, d / 4, (RUNOFF - 1.8) * Math.max(0.15, fade) / 4);
            const c = sand.clone(); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
            if (k < steps) { const q = base + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const gm = photoMat('coast_sand_01', 1, 1, 0xf0e2c0); gm.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(g, gm); mesh.receiveShadow = true;
    ctx.group.add(mesh);
}
// stacks of old tyres along the barrier on the outside of corners
export function tyreWalls(ctx) {
    const { samples, HW, RUNOFF, pathAt } = ctx, spots = [];
    for (const ci of cornerList(ctx)) {
        const side = outside(ctx, ci);
        for (let d = samples[ci].d - 30; d <= samples[ci].d + 30; d += 0.75) for (let lvl = 0; lvl < 3; lvl++) spots.push([d, side, lvl]);
    }
    const tyres = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10), new THREE.MeshStandardMaterial({ roughness: 0.9 }), spots.length);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    spots.forEach(([d, side, lvl], i) => {
        const p = pathAt(d, side * (HW + RUNOFF - 0.45), 0);
        m.makeTranslation(p.x, 0.15 + lvl * 0.27, p.z); tyres.setMatrixAt(i, m);
        tyres.setColorAt(i, c.set(Math.floor(d / 0.75) % 9 === 0 && lvl === 1 ? 0xf2f2f2 : 0x16171a));
    });
    tyres.castShadow = true; ctx.group.add(tyres);
}
// small marshal huts with an orange flag
export function marshalPosts(ctx, every = 280) {
    const { trackLen, HW, RUNOFF } = ctx;
    const hutMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2 }), roofMat = new THREE.MeshStandardMaterial({ color: 0xE10600 }), flagMat = new THREE.MeshStandardMaterial({ color: 0xff7a00, side: THREE.DoubleSide });
    let k = 0;
    for (let d = 120; d < trackLen - 60; d += every) {
        const post = new THREE.Group();
        const hut = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 1.8), hutMat); hut.position.y = 1.1; post.add(hut);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 2.2), roofMat); roof.position.y = 2.3; post.add(roof);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), hutMat); pole.position.set(1.4, 1.2, 0); post.add(pole);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), flagMat); flag.position.set(1.8, 2.1, 0); post.add(flag);
        post.traverse(o => { o.castShadow = true; });
        placeBeside(ctx, post, d, (k++ % 2 ? 1 : -1) * (HW + ctx.RUNOFF + 3.5));
    }
}
// =====================================================================
//  THE BUILDINGS MADE IN BLENDER (trackside.js reads them from models/trackside.bin): grandstands, the pit building
//  with its race-control tower, the pit wall's little stands and the footbridge. Each is set out here from 10 m
//  sections to fit the circuit, then baked by mergeStatic into a few shapes that share three materials.
// =====================================================================
// Grandstands: 10 m sections (concrete steps with seats and stairs, a front wall and rail, a back wall, a steel frame
// holding a roof out over the crowd, floodlights, a flag), an end wall at each end. The crowd is pictures of seated
// spectators (made in Blender), one strip per row, stood on the seats.
const TEAM_COLOURS = [0xE10600, 0x00B8D9, 0xFFB300, 0x1E3A8A, 0x00A86B, 0xFF6D00, 0x7E57C2, 0xF4F6F8, 0x1B1F26, 0xC6FF00];
// the crowd: three different mixes of people, all on ONE picture (so a stand's whole crowd is one thing to draw)
const CROWD = { w: 2048, h: 400, gap: 8, n: 3 };
let crowdMaterial = null; const crowdStrips = {};
function crowdMat() {
    if (crowdMaterial) return crowdMaterial;
    const c = document.createElement('canvas'); c.width = CROWD.w; c.height = CROWD.n * CROWD.h + (CROWD.n - 1) * CROWD.gap; const x = c.getContext('2d');
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    for (let k = 0; k < CROWD.n; k++) imageLoader.load(`stands/crowd_${k + 1}.webp`, img => { x.drawImage(img, 0, k * (CROWD.h + CROWD.gap), CROWD.w, CROWD.h); map.needsUpdate = true; });
    return (crowdMaterial = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }));
}
// one strip of the crowd (mix k), w metres long
function crowdStrip(k, w, h) {
    const key = k + '|' + w; if (crowdStrips[key]) return crowdStrips[key];
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, H = CROWD.n * CROWD.h + (CROWD.n - 1) * CROWD.gap, top = 1 - k * (CROWD.h + CROWD.gap) / H, bottom = top - CROWD.h / H;
    for (let i = 0; i < uv.count; i++) uv.setY(i, bottom + uv.getY(i) * (top - bottom) * 0.995);
    g.rotateY(Math.PI); return (crowdStrips[key] = g);
}
// top: false leaves off the steel frame and the roof (a circuit that gives its stands another kind of roof: see circuits/desert.js)
export function grandstand(ctx, d, lateral, length = 70, rows = 8, roofColour = 0xE10600, top = true) {
    const S = tracksideMeta().stand, R = rows >= 9 ? 10 : 7, bays = Math.max(1, Math.round(length / 10)), W = S.width;
    const st = new THREE.Group(), m = new THREE.Matrix4(), k = new Sections(roofColour), x = b => (b - (bays - 1) / 2) * W;
    // (the back wall, the frame and the roof are made for the tallest stand: a lower stand has them further down the slope)
    const dy = -(S.topRows - R) * S.rise, dz = -(S.topRows - R) * S.tread;
    // blocks of seats: mostly the stand's own colour, with pale and dark blocks between
    const seats = [roofColour, 0xe6e6e0, roofColour, 0x39404c], first = Math.floor(Math.random() * 4);
    for (let b = 0; b < bays; b++) {
        const seat = seats[(b + first) % 4];
        k.add('standRows', x(b), 0, 0, { tint: seat }); if (R === 10) k.add('standRowsUp', x(b), 0, 0, { tint: seat });
        if (top) k.add('standTop', x(b), dy, dz, { tint: TEAM_COLOURS[Math.floor(Math.random() * TEAM_COLOURS.length)] });   // (its flag's colour)
    }
    k.add('standEnd' + R, x(0)).add('standEnd' + R, x(bays - 1), 0, 0, { flip: true }); if (top) k.add('standFrame', x(bays - 1) + W, dy, dz);
    st.add(...k.group().children);
    // the crowd: one strip of spectators per row in each section, in three different mixes
    const stripW = W - S.aisle * 2, stripH = 1.953, byMix = [[], [], []];
    for (let b = 0; b < bays; b++) for (let r = 0; r < R; r++) byMix[Math.floor(Math.random() * 3)].push([x(b), S.front + (r + 1) * S.rise + 0.353 + stripH / 2, r * S.tread + 0.5, r]);
    const shadeCol = new THREE.Color();   // (baked shade: the rows further back sit deeper under the roof, so they are darker)
    byMix.forEach((list, mix) => {
        if (!list.length) return;
        const mesh = new THREE.InstancedMesh(crowdStrip(mix, stripW, stripH), crowdMat(), list.length);
        list.forEach(([px, py, pz, r], i) => { mesh.setMatrixAt(i, m.makeTranslation(px, py, pz)); mesh.setColorAt(i, shadeCol.setScalar(1 - 0.48 * Math.pow(r / (R - 1), 1.3))); });
        st.add(mesh);
    });
    placeBeside(ctx, st, d, lateral);   // rows climb away from the road (local +z)
    return st;
}

// The pit building: 10 m sections (two garages each, with tyres, tool chests, spare wings or a wall of screens inside,
// or the door rolled down; a floor of glass with a balcony; a roof terrace with sunshades under a canopy), an end
// wall at each end. Each section gets a team's colour on the band over its doors and on what is in its garages.
// o.roof: the canopy's colour;  o.stairs: [-1] and/or [1], stairs up the outside of the left / right end;
// o.tower: which section (0 = the first) carries the race-control tower on its roof.
export function pitBuilding(sections, o = {}) {
    const P = tracksideMeta().pits, W = P.width, g = new THREE.Group(), k = new Sections(o.roof ?? 0xE10600), x = i => (i - (sections - 1) / 2) * W;
    const kinds = [0, 0, 0, 1, 1, 1, 2, 2, 3].map(i => P.garages[i]);   // (tyres, spare wings, screens, and now and then a closed door)
    for (let i = 0; i < sections; i++) {
        const tint = TEAM_COLOURS[Math.floor(Math.random() * TEAM_COLOURS.length)];
        k.add('pitShell', x(i), 0, 0, { tint });
        for (const side of [-1, 1]) k.add(kinds[Math.floor(Math.random() * kinds.length)], x(i) + side * P.door, 0, 0, { tint, flip: Math.random() < 0.5 });
    }
    k.add('pitEnd', x(0)).add('pitEnd', x(sections - 1), 0, 0, { flip: true }).add('pitFrame', x(sections - 1) + W);
    for (const end of o.stairs || []) k.add('pitStair', end < 0 ? x(0) : x(sections - 1), 0, 0, { flip: end > 0 });
    if (Number.isInteger(o.tower)) k.add('tower', x(Math.max(0, Math.min(sections - 1, o.tower))));
    g.add(...k.group().children);
    return g;
}
// The pit wall's stands: little roofed platforms with a row of screens, each with a roof in a team's colour, just
// behind the pit wall before the start line (clear of the marshal with the flag, the pit box and its boards).
// Returns them as a list, already in place: bake them with the pit building (they share its materials).
export function pitWallStands(ctx, side, from = -27, n = 5, step = 15) {
    const out = [];
    for (let i = 0; i < n; i++) {
        const dd = from - i * step, s = ctx.T.sampleAt(dd), one = new THREE.Group();
        one.add(...new Sections().add('perch', 0, 0, 0, { tint: TEAM_COLOURS[(i * 3 + 1) % TEAM_COLOURS.length] }).group().children);
        placeBeside(ctx, one, dd, side * ((side > 0 ? s.wl : s.wr) + 0.85)); one.userData.noProbe = true; out.push(one);
    }
    return out;
}
// The covered footbridge: a stair tower at each end and a walkway between them, in sections stretched a little to fit
// across the track, with a banner hung under it on each side
// (banner: a made-up sponsor from sponsors.js, with the words to show as its name; or just some words)
// a bridge's banner for this circuit: the race's name, in its title partner's colours
export const raceBanner = circuit => ({ ...sponsorsFor(circuit.id).title, name: raceName(circuit) });
export function footbridge(group, span, banner = 'FORMULA FOR VICTORY') {
    const B = tracksideMeta().bridge, n = Math.max(3, Math.round(span / B.bay)), k = new Sections(0x2a2f39);
    for (let i = 0; i < n; i++) k.add('bridgeBay', -span / 2 + i * span / n, 0, 0, { sx: span / n / B.bay });
    k.add('bridgeTower', -span / 2).add('bridgeTower', span / 2, 0, 0, { flip: true });
    group.add(...k.group().children);
    const signTex = canvasTex(1024, 96, (x, w, h) => {
        if (typeof banner === 'object') { drawBoard(x, banner, 0, 0, w, h, { line: '' }); return; }
        x.fillStyle = '#E10600'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 64px Arial Black, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(banner, w / 2, h / 2 + 4); }, false);
    // the banner hangs under the walkway, facing both ways along the track (one material: the two are drawn as one)
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.6 });
    for (const face of [1, -1]) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.62, 1.5), signMat);
        sign.position.set(0, B.deck - 1.25, face * (B.half + 0.2)); sign.rotation.y = face > 0 ? 0 : Math.PI; group.add(sign);
    }
}

// =====================================================================
//  ENTRY POINT: called once a track's road has been built. Each circuit brings its own scenery (see circuits/).
// =====================================================================
export function decorate(ctx) {
    const made = ctx.circuit && ctx.circuit.scenery ? ctx.circuit.scenery(ctx) : null;
    return made && made.update ? made : { update() {} };   // (a circuit may also give setLook(look, direct): see Monaco's sea)
}
// Tyre marks: two dark lines along the racing line through each corner
export function tyreMarks(ctx) {
    const { samples, pathAt } = ctx, pos = [], idx = [];
    for (const ci of cornerList(ctx)) for (const tyre of [-0.85, 0.85]) {
        const d0 = samples[ci].d - 40, steps = 40, base = pos.length / 3;
        for (let k = 0; k <= steps; k++) {
            const d = d0 + k * 2, a = pathAt(d, tyre - 0.15, 0.9), b = pathAt(d, tyre + 0.15, 0.9);
            pos.push(a.x, a.y + 0.03, a.z, b.x, b.y + 0.03, b.z);
            if (k < steps) { const q = base + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0b0b0c, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
    mesh.renderOrder = 1; ctx.group.add(mesh);
}
