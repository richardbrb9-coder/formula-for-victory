// Formula for Victory: the trackside buildings made in Blender (tools/blender/build_trackside.py writes models/trackside.bin):
// the grandstands, the pit building and its race-control tower, the pit wall's little stands, the podium by the pits, the
// start gantry and the footbridge; and the people: mechanics, guests, the pit stop's crew, the marshal with the flag. The file holds SECTIONS (a 10 m length of grandstand, one pair of garages ...) at three levels of detail;
// scenery.js and track.js set the sections side by side to fit each circuit, and scenery.js's mergeStatic then bakes each
// building into a few shapes.
//
// Keeping it affordable (a tablet, a TV box):
//   - Every building everywhere shares THREE materials (plus one for lamps that always shine): 'matte' (concrete, paint,
//     seats, tyres ...), 'shell' (the same, for the big parts that cast shadows: roofs and outer walls) and 'gloss' (glass
//     and bright steel). Each part's own colour is painted on its points, with the soft shadows Blender worked out. So a
//     whole pit building is 4 things to draw (it was 10), and a group of grandstands 3 (it was 4, or more with roofs of
//     several colours).
//   - What shines at night (windows, floodlights, screens, the garages' insides, the light falling on the ground
//     outside a garage door) is picked from a tiny strip of colours (PALETTE) by each point, so it costs nothing extra
//     to draw and needs no lights.
//   - A figure is in the file once however many stand about: a section lists where its figures stand, Sections.add sets
//     copies there, and they are baked into the building's own shapes (no more things to draw).
//   - The level of detail follows the quality setting when the circuit is built: High, Medium, Low (setTracksideLevel).
//     On Low nothing casts a shadow, so 'shell' is folded into 'matte' and each building is one thing fewer to draw.
//     (race.js builds the circuit again at the start of a race if the setting has changed since: see loadCircuit.)
// THE FILE MUST BE LOADED FIRST: loadTrackside() before a race is built (app.js does it, with the car's file).
import * as THREE from './lib/three.module.min.js';
import { loadMeshPack } from './meshpack.js';

let pack = null, loading = null, level = 0, shadows = true;
export function loadTrackside() {
    const url = new URL('./models/trackside.bin', import.meta.url), go = n => loadMeshPack(url, 'trackside').catch(e => { if (n <= 1) throw e; return new Promise(r => setTimeout(r, 400)).then(() => go(n - 1)); });
    return loading || (loading = go(3).then(p => (pack = p), e => { loading = null; throw e; }));
}
export const tracksideMeta = () => { if (!pack) throw new Error("the buildings' file has not been loaded (loadTrackside)"); return pack.head.meta; };
// which level of detail the next buildings are made at ('high', 'medium' or 'low'), and whether anything casts shadows
export function setTracksideLevel(quality, castsShadows = quality !== 'low') { level = quality === 'high' ? 0 : quality === 'medium' ? 1 : 2; shadows = castsShadows; }
export const tracksideLevel = () => level;

// The colours of light at night: none, light spilling from a doorway onto the ground (it fades into "none" beside it),
// a warm room, a cool room, a garage's own glow, a screen, a red warning lamp, a floodlight
const PALETTE = ['#000000', '#6e4a22', '#ffb45e', '#cfe4ff', '#5e4022', '#5aa8ff', '#ff2a14', '#fff3d6'];
let mats = null;
export function tracksideMaterials() {
    if (mats) return mats;
    const c = document.createElement('canvas'); c.width = PALETTE.length; c.height = 1; const x = c.getContext('2d');
    PALETTE.forEach((p, i) => { x.fillStyle = p; x.fillRect(i, 0, 1, 1); });
    // (smoothed from one colour to the next, so a patch of light on the ground can fade away; a point that sits exactly on a colour gets exactly that colour)
    const glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace; glow.magFilter = glow.minFilter = THREE.LinearFilter; glow.generateMipmaps = false;
    // (emissiveMap: race.js turns these up at night, and off by day, with every other lit window)
    const make = o => new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0, ...o });
    // 'gloss' is glass and bright steel: nearly a mirror, so it shows the sky the race already keeps for the cars' paint
    // (scene.environment: see makeEnvironment in scenery.js). Each pane is tipped a little its own way in Blender, so
    // a wall of glass glints pane by pane instead of going one flat colour.
    mats = { matte: make({ roughness: 0.88 }), shell: make({ roughness: 0.62, metalness: 0.12 }), gloss: make({ roughness: 0.05, metalness: 0.88, envMapIntensity: 1.6 }),
        lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d8, emissiveIntensity: 1.1 }) };
    return mats;
}

// One section's shapes, as geometries ready to copy: one for each material it uses, and one more for the parts each
// copy tints with a colour of its own (a team's colour, a block of seats). roof: the colour of the parts called 'roof'.
// Returns [{ geometry, material, tint, cast }]. Geometries are kept (they are small) and shared by every copy.
const cache = new Map(), tintC = new THREE.Color();
export function sectionParts(name, roof = 0xE10600) {
    if (!pack) throw new Error("the buildings' file has not been loaded (loadTrackside)");
    const model = pack.head.models[name]; if (!model) throw new Error('no such building section: ' + name);
    const key = name + '|' + level + '|' + shadows + '|' + roof; if (cache.has(key)) return cache.get(key);
    const M = tracksideMaterials(), k = 1 / pack.head.scale, groups = new Map();
    for (const i of model.lods[Math.min(level, model.lods.length - 1)]) {
        const e = pack.head.parts[i], mat = e.mat === 'lamp' ? 'lamp' : e.mat === 'gloss' ? 'gloss' : e.cast && shadows ? 'shell' : 'matte', g = mat + (e.tint ? '+' : '');
        if (!groups.has(g)) groups.set(g, { mat, tint: !!e.tint, list: [], nv: 0, ni: 0, snow: false });
        const G = groups.get(g); G.list.push(e); G.nv += e.nv; G.ni += e.ni; G.snow = G.snow || !!e.snow;
    }
    const out = [];
    for (const G of groups.values()) {
        const pos = new Float32Array(G.nv * 3), nor = new Float32Array(G.nv * 3), col = new Float32Array(G.nv * 3), uv = new Float32Array(G.nv * 2), snow = G.snow ? new Float32Array(G.nv) : null, idx = new Uint16Array(G.ni);
        let v = 0, t = 0;
        for (const e of G.list) {
            let at = e.o; const P = new Int16Array(pack.data, at, e.nv * 3); at += e.nv * 6; at += at % 4;
            const N = new Uint8Array(pack.data, at, e.nv * 4), I = new Uint16Array(pack.data, at + e.nv * 4, e.ni);
            if (e.tint) tintC.setRGB(1, 1, 1); else tintC.setHex(e.col === 'roof' ? roof : e.col);
            if (e.dim) tintC.multiplyScalar(e.dim);     // (a roof's underside: its own colour, darker)
            const u = ((e.lit || 0) + 0.5) / PALETTE.length;
            for (let j = 0; j < e.nv; j++, v++) {
                const a = N[j * 4 + 3] / 255, ny = (N[j * 4 + 1] - 128) / 127;
                pos[v * 3] = P[j * 3] * k; pos[v * 3 + 1] = P[j * 3 + 1] * k; pos[v * 3 + 2] = P[j * 3 + 2] * k;
                nor[v * 3] = (N[j * 4] - 128) / 127; nor[v * 3 + 1] = ny; nor[v * 3 + 2] = (N[j * 4 + 2] - 128) / 127;
                col[v * 3] = tintC.r * a; col[v * 3 + 1] = tintC.g * a; col[v * 3 + 2] = tintC.b * a;
                // (fade: light on the ground in front of a doorway dies away with the distance from the building's front, z = 0)
                uv[v * 2] = e.fade ? u - Math.min(1, Math.abs(P[j * 3 + 2] * k) / e.fade) ** 0.8 / PALETTE.length : u; uv[v * 2 + 1] = 0.5;
                if (snow) snow[v] = e.snow && ny > 0.5 ? a : 0;     // (where snow settles: on a roof's top. See mergeStatic and applyWeatherToGround)
            }
            const base = v - e.nv; for (let i = 0; i < e.ni; i++) idx[t++] = base + I[i];
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        if (snow) geometry.setAttribute('snow', new THREE.BufferAttribute(snow, 1));
        geometry.setIndex(new THREE.BufferAttribute(idx, 1));
        out.push({ geometry, material: M[G.mat], tint: G.tint, cast: G.mat === 'shell' });
    }
    cache.set(key, out); return out;
}
export const sectionInfo = name => pack.head.models[name];

// Sets sections out and hands them back as a group (of instanced copies: mergeStatic then bakes them into a few shapes).
//   const k = new Sections(roofColour); k.add('standRows', x, 0, 0, { tint: 0x1E3A8A }); ... ; group.add(k.group());
export class Sections {
    constructor(roof = 0xE10600) { this.roof = roof; this.list = new Map(); }
    // name: the section; x, y, z: where; o.flip: left to right; o.tint: this copy's own colour; o.sx, o.sz: stretched along x or z;
    // o.turn: turned about its own upright (radians); o.empty: without the figures that stand in it
    add(name, x = 0, y = 0, z = 0, o = {}) {
        if (!this.list.has(name)) this.list.set(name, []);
        const flip = !!o.flip, tint = o.tint ?? 0xffffff;
        this.list.get(name).push({ x, y, z, flip, tint, sx: o.sx || 1, sz: o.sz || 1, turn: (o.turn || 0) * (flip ? -1 : 1) });
        // the figures standing in this section (each a small section of its own): in the copy's colour, or their own
        const m = pack.head.models[name], people = m && m.people && m.people[Math.min(level, m.people.length - 1)];
        if (people && !o.empty) for (const [fig, px, py, pz, turn, colour] of people) this.add(fig, x + (flip ? -px : px), y + py, z + pz, { flip, turn: turn * Math.PI / 180, tint: colour === 'team' ? tint : colour });
        return this;
    }
    group() {
        const g = new THREE.Group(), m = new THREE.Matrix4(), s = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
        for (const [name, copies] of this.list) for (const part of sectionParts(name, this.roof)) {
            const mesh = new THREE.InstancedMesh(part.geometry, part.material, copies.length);
            copies.forEach((k, i) => { mesh.setMatrixAt(i, m.compose(p.set(k.x, k.y, k.z), q.setFromAxisAngle(up, k.turn), s.set(k.flip ? -k.sx : k.sx, 1, k.sz))); if (part.tint) mesh.setColorAt(i, c.set(k.tint)); });
            mesh.castShadow = part.cast; mesh.receiveShadow = true; g.add(mesh);
        }
        return g;
    }
}
