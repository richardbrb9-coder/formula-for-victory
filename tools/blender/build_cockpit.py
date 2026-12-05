# Formula for Victory: build the view from the driver's seat in Blender and save it for the game.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build_cockpit.py -- [--render folder] [--only words] [--small] [--no-save]
#
# It makes the steering wheel, the gloves, the arms and the cockpit's surround (cockpit_shapes.py) at two levels of
# detail. Blender fills the wheel's plate and gives it thickness, rounds off the hard edges, grows one smooth skin round
# each hand's and arm's skeleton (the Skin modifier), works out the smooth shading and the soft shadows where things
# touch, and writes models/cockpit.bin: one small file the game reads with meshpack.js (cockpit.js puts it together).
# With --render it also saves pictures of the finished model. Nothing is downloaded and no other model is used.
import bpy, bmesh, sys, os, json, struct, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import cockpit_shapes as C

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.join(HERE, '..', '..', 'models', 'cockpit.bin')
RENDER = ARGS[ARGS.index('--render') + 1] if '--render' in ARGS else None
ONLY = ARGS[ARGS.index('--only') + 1].split(',') if '--only' in ARGS else None      # (--only front,seat: just the pictures whose names hold one of these words)
SMALL = '--small' in ARGS; SAVE = '--no-save' not in ARGS      # (--small: quick little pictures; --no-save: pictures only, the game's file is left alone)
SCALE = 10000              # points are saved as whole tenths of a millimetre
RAYS = 40
MAT = dict(wheel='hard', hands='hard', armFore='soft', armUpper='soft', tub='soft', paint='paint')


def to_b(v): return (v[0], -v[2], v[1])       # the game's directions -> Blender's (z up)
def from_b(v): return (v[0], v[2], -v[1])


class Made:
    """A finished piece: its points, the way each faces, and its triangles."""
    def __init__(s, part, name, col, pos, nrm, idx): s.part, s.name, s.col, s.pos, s.nrm, s.idx = part, name, col, pos, nrm, idx


def filled(flat):
    """An outline with holes, filled in and given thickness (the steering wheel's plate)."""
    bm = bmesh.new(); loops = []
    for pts in [flat['outer']] + flat['holes']:
        vs = [bm.verts.new(to_b((flat['x0'], y, z))) for z, y in pts]; loops.append(vs)
        for i in range(len(vs)): bm.edges.new((vs[i], vs[(i + 1) % len(vs)]))
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=bm.edges[:])
    r = bmesh.ops.duplicate(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:]); twin = r['vert_map']
    bmesh.ops.translate(bm, verts=[g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)], vec=(flat['x1'] - flat['x0'], 0, 0))
    for vs in loops:
        for i in range(len(vs)): a, b = vs[i], vs[(i + 1) % len(vs)]; bm.faces.new((a, b, twin[b], twin[a]))
    return bm


def solid(part):
    """A part as a finished Blender mesh: edges rounded, faces the right way out, in triangles, smoothly shaded."""
    if part.flat: bm = filled(part.flat)
    else:
        bm = bmesh.new(); vs = [bm.verts.new(to_b(v)) for v in part.v]
        for f in part.f:
            ids = [i for k, i in enumerate(f) if i != f[k - 1]]
            if len(set(ids)) < 3: continue
            try: bm.faces.new([vs[i] for i in ids])
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00002)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=0.00001)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if part.bevel:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(35)]
        if edges: bmesh.ops.bevel(bm, geom=edges, offset=part.bevel, segments=part.segs, affect='EDGES', profile=0.5, clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if part.face:
        want = Vector(to_b(part.face)); tot = Vector((0, 0, 0))
        for f in bm.faces: tot += f.normal * f.calc_area()
        if tot.dot(want) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    me = bpy.data.meshes.new(part.name); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(part.sharp)); me.calc_loop_triangles()
    cn = me.corner_normals; seen = {}; pos = []; nrm = []; idx = []
    for t in me.loop_triangles:
        for li, vi in zip(t.loops, t.vertices):
            n = from_b(cn[li].vector); key = (vi, tuple(int(round(c * 127)) for c in n))
            if key not in seen: seen[key] = len(pos); pos.append(from_b(me.vertices[vi].co)); nrm.append(n)
            idx.append(seen[key])
    bpy.data.meshes.remove(me)
    return [Made(part, part.name, part.col, pos, nrm, idx)]


def grown(part):
    """A hand, an arm or a leg: Blender grows one smooth skin round its skeleton (the Skin modifier) and rounds it.
    Each little face then takes the colour of what is worn there; the shading stays smooth across the colours."""
    sk = part.skin; V = [Vector(to_b(p)) for p, r in sk['verts']]
    me = bpy.data.meshes.new('skeleton'); me.from_pydata(V, [(a, b) for a, b, w in sk['bones']], []); me.update()
    ob = bpy.data.objects.new('skeleton', me); bpy.context.scene.collection.objects.link(ob)
    ob.modifiers.new('skin', 'SKIN').use_smooth_shade = True
    for i, sv in enumerate(me.skin_vertices[0].data): sv.radius = (sk['verts'][i][1], sk['verts'][i][1]); sv.use_root = i == 0
    if sk['subsurf']: ob.modifiers.new('round', 'SUBSURF').levels = sk['subsurf']
    if sk['ratio'] < 1: ob.modifiers.new('tris', 'TRIANGULATE'); ob.modifiers.new('thin', 'DECIMATE').ratio = sk['ratio']
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); out = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    def nearest(p):
        best = None
        for a, b, w in sk['bones']:
            A, B = V[a], V[b]; t = max(0.0, min(1.0, (p - A).dot(B - A) / max(1e-9, (B - A).length_squared))); dd = (p - (A + (B - A) * t)).length - (sk['verts'][a][1] + (sk['verts'][b][1] - sk['verts'][a][1]) * t)
            if best is None or dd < best[0]: best = (dd, w)
        return best[1]
    by = {}
    for poly in out.polygons:
        c = from_b(poly.center)
        col = sk['colour'](c, math.atan2(c[2], c[0])) if 'colour' in sk else sk['wear'][nearest(poly.center)]
        by.setdefault(col, []).append(poly)
    made = []
    for col, polys in by.items():
        seen = {}; pos = []; nrm = []; idx = []
        for poly in polys:      # (a whole four-sided face takes one colour, so the edge of a colour runs straight; then it is cut in two)
            ids = []
            for vi in poly.vertices:
                if vi not in seen: seen[vi] = len(pos); pos.append(from_b(out.vertices[vi].co)); nrm.append(from_b(out.vertices[vi].normal))
                ids.append(seen[vi])
            for k in range(1, len(ids) - 1): idx += [ids[0], ids[k], ids[k + 1]]
        made.append(Made(part, '%s.%s' % (part.name, col if isinstance(col, str) else '%06x' % col), col, pos, nrm, idx))
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(out); bpy.data.meshes.remove(me)
    return made


def hemisphere():
    out = []
    for i in range(RAYS):
        u = (i + 0.5) / RAYS; a = 2.399963 * i; r = math.sqrt(u); out.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    return out
HEMI = hemisphere()


def shade(bvh, p, n, reach):
    """How open a point of the surface is: 1 in the open, towards 0 deep in a corner or where something touches it."""
    n = Vector(n).normalized(); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(p) + n * (reach * 0.02); hit = 0.0
    for x, y, z in HEMI:
        d = t * x + b * y + n * z; r = bvh.ray_cast(o, d, reach)
        if r[0] is not None: hit += 1 - 0.6 * r[3] / reach
    return 1 - hit / RAYS


# ---- putting limbs and the wheel where they are in the car (for the shadows round you, and for the pictures) ----
def lay(pos, a, b, length):
    """A limb's points (lying along +y from its joint) laid from a to b, as the game does it (lay in cockpit.js)."""
    ax = C.sub(b, a); k = math.sqrt(C.dot(ax, ax)) / length; ax = C.norm(ax)
    bx = C.sub((0, 1, 0), C.mul(ax, ax[1]))
    if C.dot(bx, bx) < 1e-6: bx = (1, 0, 0)
    bx = C.norm(bx); bz = C.cross(bx, ax)
    return [C.add(a, C.add(C.mul(bx, x), C.add(C.mul(ax, y * k), C.mul(bz, z)))) for x, y, z in pos]


def in_car(made, turn=0.0):
    """Every piece of one level, as triangles in the car: [(points, triangles, the piece, the way each point faces)]."""
    out = []
    def tris(m, flip=False): return [(m.idx[i], m.idx[i + (2 if flip else 1)], m.idx[i + (1 if flip else 2)]) for i in range(0, len(m.idx), 3)]
    for m in made:
        mo = m.part.model
        for sd in ((1, -1) if m.part.mirror or mo.startswith('arm') else (1,)):
            if mo in ('wheel', 'hands'): O = C.wheel_to_car((0, 0, 0), turn, sd); out.append(([C.wheel_to_car(p, turn, sd) for p in m.pos], tris(m, sd < 0), m, [C.sub(C.wheel_to_car(n, turn, sd), O) for n in m.nrm]))
            elif mo.startswith('arm'):
                Sh, E, W = C.reach(sd, turn); a, b, l = (E, W, C.LOWER) if mo == 'armFore' else (Sh, E, C.UPPER)
                out.append((lay(m.pos, a, b, l), tris(m), m, [C.sub(q, a) for q in lay(m.nrm, a, C.add(a, C.mul(C.norm(C.sub(b, a)), l)), l)]))
            else: out.append(([(x, y, z * sd) for x, y, z in m.pos], tris(m, sd < 0), m, [(x, y, z * sd) for x, y, z in m.nrm]))
    return out


def tree(sets):
    V, T = [], []
    for vs, ts in sets: o = len(V); V.extend(Vector(v) for v in vs); T.extend(tuple(o + i for i in t) for t in ts)
    return BVHTree.FromPolygons(V, T)


def main():
    levels = []
    for q in (0, 1):
        made = []
        for p in C.parts(q): made += grown(p) if p.skin else solid(p)
        levels.append(made)
    # ---- what casts the soft shadows: the wheel and gloves on each other; each limb on itself; and round you, everything ----
    full = levels[0]
    wheel_sets = []
    for m in full:
        if m.part.model in ('wheel', 'hands'):
            for sd in ((1, -1) if m.part.mirror else (1,)): wheel_sets.append(([(x, y, z * sd) for x, y, z in m.pos], [tuple(m.idx[i:i + 3]) for i in range(0, len(m.idx), 3)]))
    bvh = dict(wheel=tree(wheel_sets), car=tree([(vs, ts) for vs, ts, m, ns in in_car(full)]))
    for name in ('armFore', 'armUpper'): bvh[name] = tree([(m.pos, [tuple(m.idx[i:i + 3]) for i in range(0, len(m.idx), 3)]) for m in full if m.part.model == name])

    blob = bytearray(); table = []; models = {}; report = []
    for q, made in enumerate(levels):
        nv = nt = 0
        for m in made:
            mo = m.part.model; assert len(m.pos) < 65536, m.name
            tr, reach = (bvh['wheel'], 0.05) if mo in ('wheel', 'hands') else (bvh[mo], 0.08) if mo.startswith('arm') else (bvh['car'], 0.3)
            off = len(blob)
            for pt in m.pos: blob += struct.pack('<3h', *(int(round(c * SCALE)) for c in pt))
            if len(blob) % 4: blob += b'\0\0'
            for pt, n in zip(m.pos, m.nrm):
                if m.part.mirror and abs(pt[2]) < 1e-5: n = (n[0], n[1], 0.0)
                l = math.sqrt(sum(c * c for c in n)) or 1.0; n = tuple(c / l for c in n)
                a = shade(tr, pt, n, reach)
                blob += struct.pack('<4B', *(int(round(c * 127)) + 128 for c in n), max(0, min(255, int(round(a * 255)))))
            blob += struct.pack('<%dH' % len(m.idx), *m.idx)
            if len(blob) % 4: blob += b'\0' * (4 - len(blob) % 4)
            e = dict(name=m.name, mat=MAT[mo], col=m.col, nv=len(m.pos), ni=len(m.idx), o=off)
            if m.part.mirror: e['mirror'] = 1
            models.setdefault(mo, dict(lods=[[], []]))['lods'][q].append(len(table)); table.append(e)
            k = 2 if m.part.mirror or mo.startswith('arm') else 1; nv += len(m.pos) * k; nt += len(m.idx) // 3 * k
        by = {}
        for m in made: k = 2 if m.part.mirror or m.part.model.startswith('arm') else 1; by[m.part.model] = by.get(m.part.model, 0) + len(m.idx) // 3 * k
        report.append((q, len(made), nv, nt, by))
    head = dict(version=1, kind='cockpit', scale=SCALE, meta=C.META, models=models, parts=table)
    js = json.dumps(head, separators=(',', ':')).encode('utf8'); js += b' ' * (-len(js) % 4)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    if SAVE:
        with open(OUT, 'wb') as f: f.write(struct.pack('<I', len(js))); f.write(js); f.write(blob)
    for q, n, nv, nt, by in report: print('level %d: %d pieces, %d points, %d triangles (both hands, both arms, both sides)' % (q, n, nv, nt), by)
    print('%s %s: %d bytes (list %d, shapes %d)' % ('saved' if SAVE else 'not saved', os.path.normpath(OUT), 4 + len(js) + len(blob), len(js), len(blob)))
    if RENDER:
        import render_cockpit; render_cockpit.render(levels[0], in_car, RENDER, to_b, ONLY, SMALL)


main()
