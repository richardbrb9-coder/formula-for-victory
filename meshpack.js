// Formula for Victory: reads a 'mesh pack', the small file a model made in Blender is saved in
// (tools/blender/build_car.py writes it). One file holds a short list (JSON) and then the shapes themselves as
// whole numbers: each point's place (tenths of a millimetre), the way its surface faces, how deep in a corner it sits
// (a soft shadow, worked out in Blender), and the triangles. Only the right-hand half of a mirrored part is stored.
// The trackside buildings are saved the same way (tools/blender/build_trackside.py, read by trackside.js): their file
// has no mirrored halves and no tyres, and lists its shapes by building ('models') instead.
// No model-loading library is needed: this is all there is.
import * as THREE from './lib/three.module.min.js';

// kind: 'car' (the racing car's file) or 'trackside' (the buildings' file): what the list must hold
export async function loadMeshPack(url, kind = 'car') {
    const res = await fetch(url); if (!res.ok) throw new Error('mesh pack: ' + res.status);
    const buf = await res.arrayBuffer(), n = buf.byteLength >= 4 ? new DataView(buf).getUint32(0, true) : -1;
    if (n < 2 || 4 + n > buf.byteLength) throw new Error('mesh pack: cut short');
    const pack = { head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), data: buf.slice(4 + n) };
    check(pack, kind);
    return pack;
}
// A file cut short or damaged on the way is turned away here (so the next try fetches it again), not part-way through
// building a car: every part's numbers must lie inside the file, and every triangle's corners inside its part.
function check({ head: h, data }, kind) {
    const bad = why => { throw new Error('mesh pack: ' + why); }, int = v => Number.isInteger(v) && v >= 0, car = kind === 'car';
    if (!h || !(h.scale > 0) || !Array.isArray(h.parts) || !h.meta || (car ? !Array.isArray(h.lods) || !h.tyres : h.kind !== kind || !h.models)) bad('no list');
    for (const e of h.parts) {
        if (!e || !int(e.o) || !int(e.nv) || !int(e.ni) || e.o % 2 || e.ni % 3) bad('a part is damaged');
        let at = e.o + e.nv * 6; at += at % 4;
        if (at + e.nv * 4 + e.ni * 2 > data.byteLength) bad('cut short');
        const I = new Uint16Array(data, at + e.nv * 4, e.ni); for (let i = 0; i < I.length; i++) if (I[i] >= e.nv) bad('a part is damaged');
    }
    for (const l of car ? h.lods : Object.values(h.models).flatMap(m => m && Array.isArray(m.lods) && m.lods.length ? m.lods : [null])) if (!Array.isArray(l) || l.some(i => !h.parts[i])) bad('a level of detail is damaged');
    if (car) for (const k of ['front', 'rear']) if (!Array.isArray(h.tyres[k]) || h.tyres[k].some(p => !Array.isArray(p) || p.length < 2)) bad('a tyre is damaged');
}
const tint = new THREE.Color();
// Join parts of a pack into ONE shape (one thing to draw).
// o.sides: [1, -1] both halves of mirrored parts (the usual), [1] or [-1] one half only.
// o.colour(e): the colour of a part that has none of its own in the file (a team colour, by name: e.col).
// o.uv(mode, x, y, z, ny, nz): where a point is on the paint picture [u, v] for the right-hand half (the left is flipped).
// Returns { geometry, loose }: loose lists the points of each part a bump can knock off (see damage.js): those parts
// are stored as separate triangles, so a copy of one can be made on its own.
export function mergeParts(pack, entries, o = {}) {
    const k = 1 / pack.head.scale, sides = o.sides || [1, -1], wantUV = !!o.uv && entries.some(e => e.uv);
    let nv = 0, ni = 0;
    for (const e of entries) { const c = e.mirror ? sides.length : 1; nv += (e.loose ? e.ni : e.nv) * c; ni += e.ni * c; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = wantUV ? new Float32Array(nv * 2) : null;
    const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), loose = [];
    let v = 0, t = 0;
    for (const e of entries) {
        let at = e.o; const P = new Int16Array(pack.data, at, e.nv * 3); at += e.nv * 6; at += at % 4;
        const N = new Uint8Array(pack.data, at, e.nv * 4), I = new Uint16Array(pack.data, at + e.nv * 4, e.ni);
        if (typeof e.col === 'number') tint.setHex(e.col); else if (o.colour) tint.set(o.colour(e)); else tint.setRGB(1, 1, 1);   // (a part's own colour, or one of the team's: see o.colour)
        for (const s of e.mirror ? sides : [1]) {
            const start = v, put = j => {
                const x = P[j * 3] * k, y = P[j * 3 + 1] * k, z = P[j * 3 + 2] * k, a = N[j * 4 + 3] / 255, ny = (N[j * 4 + 1] - 128) / 127;
                pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z * s;
                nor[v * 3] = (N[j * 4] - 128) / 127; nor[v * 3 + 1] = ny; nor[v * 3 + 2] = (N[j * 4 + 2] - 128) / 127 * s;
                const sh = o.shade ? o.shade(a, e) : a; col[v * 3] = tint.r * sh; col[v * 3 + 1] = tint.g * sh; col[v * 3 + 2] = tint.b * sh;
                if (uv) { const w = e.uv ? o.uv(e.uv, x, y, z, ny, (N[j * 4 + 2] - 128) / 127) : [0, 0]; uv[v * 2] = w[0]; uv[v * 2 + 1] = s > 0 ? w[1] : 1 - w[1]; }
                return v++;
            };
            if (e.loose) { for (let i = 0; i < e.ni; i += 3) { const a = put(I[i]), b = put(I[i + (s > 0 ? 1 : 2)]), c = put(I[i + (s > 0 ? 2 : 1)]); idx[t++] = a; idx[t++] = b; idx[t++] = c; }
                loose.push({ name: e.loose + (e.mirror ? (s > 0 ? 'R' : 'L') : ''), start, count: v - start }); }
            else { for (let j = 0; j < e.nv; j++) put(j); for (let i = 0; i < e.ni; i += 3) { idx[t++] = start + I[i]; idx[t++] = start + I[i + (s > 0 ? 1 : 2)]; idx[t++] = start + I[i + (s > 0 ? 2 : 1)]; } }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uv) geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(new THREE.BufferAttribute(idx, 1));
    return { geometry, loose };
}
