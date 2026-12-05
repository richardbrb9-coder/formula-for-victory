# Formula for Victory: build the racing car in Blender and save it for the game.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build_car.py -- [--render folder]
#
# It makes the car's shape (carshape.py) at three levels of detail, lets Blender mirror it, round off the plates' edges,
# work out the smooth shading and the soft shadows in the corners, and writes models/racer.bin: one small file the
# game reads with meshpack.js (no model-loading library needed). With --render it also saves pictures of the clean model.
# Nothing is downloaded and no other model is used: the car is made here, from numbers.
import bpy, bmesh, sys, os, json, struct, math, random
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import carshape as S

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.join(HERE, '..', '..', 'models', 'racer.bin')
RENDER = ARGS[ARGS.index('--render') + 1] if '--render' in ARGS else None
SCALE = 10000              # points are saved as whole tenths of a millimetre
RAYS, REACH = 40, 0.55     # the corner shadows: how many directions are tried from each point, and how far (metres)


def to_b(v): return (v[0], -v[2], v[1])       # the game's directions -> Blender's (z up)
def from_b(v): return (v[0], v[2], -v[1])


def make(part, q, name):
    """Turn a part into a finished Blender mesh: mirrored, edges rounded, faces the right way out, in triangles."""
    bm = bmesh.new()
    vs = [bm.verts.new(to_b(v)) for v in part.v]
    for f in part.f:
        ids = [i for k, i in enumerate(f) if i != f[k - 1]]
        if len(set(ids)) < 3: continue
        try: bm.faces.new([vs[i] for i in ids])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.00001)
    if part.mirror:   # (a face lying on the car's centre line would end up inside the car)
        flat = [f for f in bm.faces if all(abs(v.co.y) < 1e-6 for v in f.verts)]
        if flat: bmesh.ops.delete(bm, geom=flat, context='FACES')
    if part.bevel and q == 0:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(40)]
        if edges: bmesh.ops.bevel(bm, geom=edges, offset=part.bevel, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)
    if part.mirror:
        bmesh.ops.mirror(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], axis='Y', merge_dist=0.0004)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if part.face:
        want = Vector(to_b(part.face)); tot = Vector((0, 0, 0))
        for f in bm.faces: tot += f.normal * f.calc_area()
        if tot.dot(want) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    if part.inside: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(part.sharp))
    me.calc_loop_triangles()
    return me


def hemisphere():
    random.seed(7); out = []
    for i in range(RAYS):
        u = (i + 0.5) / RAYS; a = 2.399963 * i; r = math.sqrt(u); out.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    return out
HEMI = hemisphere()


def shade(bvh, p, n):
    """How open the sky is above a point of the surface: 1 in the open, towards 0 deep in a corner."""
    n = Vector(n).normalized(); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(p) + n * 0.004; hit = 0.0
    for x, y, z in HEMI:
        d = t * x + b * y + n * z; r = bvh.ray_cast(o, d, REACH)
        if r[0] is not None: hit += 1 - 0.6 * r[3] / REACH
    return 1 - hit / RAYS


def tyre_mesh(front):
    prof = S.tyre_profile(front, 0); p = S.Part('tyre', mirror=False)
    S.lathe(p, [(r, z) for r, z, v in prof], 40); return p


def wheel_places():
    out = []
    for front in (True, False):
        tw = S.TW_F if front else S.TW_R
        for side in (1, -1): out.append((front, side, (S.at(1.1 if front else 4.7), S.R, side * (S.W / 2 - tw / 2))))
    return out


def collect(me, shift=(0, 0, 0), flip=False):
    """A mesh's triangles (in the game's directions) for the corner-shadow test."""
    vs = [Vector(from_b(v.co)) for v in me.vertices]
    if flip: vs = [Vector((-v.x, v.y, -v.z)) for v in vs]
    return [v + Vector(shift) for v in vs], [tuple(t.vertices) for t in me.loop_triangles]


def main():
    lods = []
    for q in (0, 1, 2):
        lods.append([(p, make(p, q, '%s.%d' % (p.name, q))) for p in S.parts(q)])
    tyres = {True: make(tyre_mesh(True), 0, 'tyreF'), False: make(tyre_mesh(False), 0, 'tyreR')}

    # ---- what casts the corner shadows: the whole detailed car standing on the road, and each wheel on its own ----
    V, T = [], []
    def put(vs, ts):
        o = len(V); V.extend(vs); T.extend(tuple(o + i for i in t) for t in ts)
    wheel_bvh = {}
    for front in (True, False):
        wv, wt = [], []
        for p, me in lods[0]:
            if p.node in (('rimF', 'hubF') if front else ('rimR', 'hubR')):
                vs, ts = collect(me); o = len(wv); wv.extend(vs); wt.extend(tuple(o + i for i in t) for t in ts)
        vs, ts = collect(tyres[front]); o = len(wv); wv.extend(vs); wt.extend(tuple(o + i for i in t) for t in ts)
        wheel_bvh[front] = BVHTree.FromPolygons(wv, wt)
        for f, side, c in wheel_places():
            if f == front: put(*collect(tyres[front], c, side < 0))
    for p, me in lods[0]:
        if p.node in ('body', 'flap', 'linkF', 'linkR'): put(*collect(me))
    put([Vector((-9, 0, -9)), Vector((9, 0, -9)), Vector((9, 0, 9)), Vector((-9, 0, 9))], [(0, 1, 2), (0, 2, 3)])
    car_bvh = BVHTree.FromPolygons(V, T)

    # ---- pack every part: points, shading directions, corner shadows, triangles ----
    blob = bytearray(); table = []; report = []
    for q, lod in enumerate(lods):
        ids = []; nv = nt = 0
        for p, me in lod:
            bvh = wheel_bvh[p.node[-1] == 'F'] if p.node[:3] in ('rim', 'hub') else car_bvh
            cn = me.corner_normals; seen = {}; pos = []; nrm = []; idx = []
            for t in me.loop_triangles:
                if p.mirror and sum(me.vertices[i].co.y for i in t.vertices) > -1e-6: continue    # (only the right-hand half is saved)
                for li, vi in zip(t.loops, t.vertices):
                    pt = from_b(me.vertices[vi].co); n = from_b(cn[li].vector)
                    if p.mirror and abs(pt[2]) < 1e-5: n = (n[0], n[1], 0.0)
                    if p.lit and n[1] < 0: n = (n[0], -n[1], n[2])      # (a wing's underside is shaded like its top: its colour then shows from behind and below)
                    nq = tuple(int(round(c * 127)) for c in n)
                    key = (vi, nq)
                    if key not in seen:
                        seen[key] = len(pos); pos.append(pt); nrm.append((nq, n))
                    idx.append(seen[key])
            if not idx: continue
            assert len(pos) < 65536, p.name
            off = len(blob)
            for pt in pos: blob += struct.pack('<3h', *(int(round(c * SCALE)) for c in pt))
            if len(blob) % 4: blob += b'\0\0'
            for (nq, n), pt in zip(nrm, pos):
                a = shade(bvh, pt, n); a = max(a, 0.85) if p.lit else a
                blob += struct.pack('<4B', nq[0] + 128, nq[1] + 128, nq[2] + 128, max(0, min(255, int(round(a * 255)))))
            blob += struct.pack('<%dH' % len(idx), *idx)
            if len(blob) % 4: blob += b'\0' * (4 - len(blob) % 4)
            e = dict(name=p.name, mat=p.mat, node=p.node, nv=len(pos), ni=len(idx), o=off)
            if p.uv: e['uv'] = p.uv      # (where the livery picture falls is worked out in the game from each point's place: see newcar.js)
            if p.col is not None: e['col'] = p.col
            if p.loose: e['loose'] = p.loose
            if p.mirror: e['mirror'] = 1
            ids.append(len(table)); table.append(e)
            k = 2 if p.mirror else 1; nv += len(pos) * k; nt += len(idx) // 3 * k
        report.append((q, len(ids), nv, nt)); lods[q] = (lod, ids)
    head = dict(version=1, scale=SCALE, meta=S.META, lods=[ids for _, ids in lods], parts=table,
                tyres=dict(front=[S.tyre_profile(True, q) for q in (0, 1, 2)], rear=[S.tyre_profile(False, q) for q in (0, 1, 2)]))
    js = json.dumps(head, separators=(',', ':')).encode('utf8'); js += b' ' * (-len(js) % 4)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'wb') as f: f.write(struct.pack('<I', len(js))); f.write(js); f.write(blob)
    for q, n, nv, nt in report: print('LOD %d: %d parts, %d points, %d triangles (whole car body, both sides; wheels counted once each)' % (q, n, nv, nt))
    print('saved %s: %d bytes (list %d, shapes %d)' % (os.path.normpath(OUT), 4 + len(js) + len(blob), len(js), len(blob)))
    if RENDER:
        import render_car; render_car.render(lods[0][0], tyres, wheel_places(), RENDER, from_b)


main()
