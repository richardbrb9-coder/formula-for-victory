# Formula for Victory: build the trackside buildings in Blender and save them for the game.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build_trackside.py -- [--render folder]
#
# It makes every building's sections (trackside_shapes.py) at three levels of detail, lets Blender weld them, cut them
# into triangles, work out the shading and the soft shadows in the corners and under the roofs (with a section's
# neighbours standing beside it, as they will in the game), and writes models/trackside.bin: one small file the game
# reads with meshpack.js. With --render it also saves pictures of the finished buildings.
# Nothing is downloaded and no other model is used: the buildings are made here, from numbers.
import bpy, bmesh, sys, os, json, struct, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import trackside_shapes as S

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.join(HERE, '..', '..', 'models', 'trackside.bin')
RENDER = ARGS[ARGS.index('--render') + 1] if '--render' in ARGS else None
SCALE = 1000               # points are saved as whole millimetres (a building is at most 32 m from its own middle)
RAYS, REACH = 48, 7.0      # the soft shadows: how many directions are tried from each point, and how far (metres)
DARKEST = 0.14             # how dark the deepest corner is (1 = no shadow at all)
DEPTH = 1.3                # the soft shadows are deepened by this power (1 = as measured)
MOTTLE = 0.05              # how much a plain wall's shade wanders from place to place (concrete and paint are never perfectly even)
SKYWARD = (0.0, 0.2, -0.98)   # the way a roof's underside is said to face (towards the track and up): see 'sky' in kit.py


def to_b(v): return (v[0], -v[2], v[1])       # the game's directions -> Blender's (z up)
def from_b(v): return (v[0], v[2], -v[1])


def make(part, name):
    """A part as a finished Blender mesh: welded, in triangles, flat faces sharp and round ones smooth."""
    bm = bmesh.new()
    vs = [bm.verts.new(to_b(v)) for v in part.v]
    for f in part.f:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
    pane = bm.faces.layers.int.new('pane')                 # (each face remembers which it was before it is cut in two: see 'tilt' below)
    for i, f in enumerate(bm.faces): f[pane] = i
    bmesh.ops.triangulate(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(150 if part.smooth else 38))
    me.calc_loop_triangles()
    return me


def grow_skin(m):
    """A figure's body: Blender grows one smooth skin round its skeleton (the Skin modifier), rounds it (one level of
    subdivision) and thins it out to the triangles asked for. Each triangle then wears what its nearest bone wears."""
    sk = m.skin; V = [Vector(to_b(p)) for p, r in sk['verts']]
    me = bpy.data.meshes.new('skeleton'); me.from_pydata(V, [(a, b) for a, b, w in sk['bones']], []); me.update()
    ob = bpy.data.objects.new('skeleton', me); bpy.context.scene.collection.objects.link(ob)
    ob.modifiers.new('skin', 'SKIN').use_smooth_shade = True
    for i, sv in enumerate(me.skin_vertices[0].data): sv.radius = (sk['verts'][i][1], sk['verts'][i][1]); sv.use_root = i == 0
    ob.modifiers.new('round', 'SUBSURF').levels = 1
    ob.modifiers.new('tris', 'TRIANGULATE')
    def result():
        dg = bpy.context.evaluated_depsgraph_get(); dg.update(); return bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    full = result(); thin = ob.modifiers.new('thin', 'DECIMATE'); thin.ratio = min(1.0, sk['tris'] / max(1, len(full.polygons)))
    out = result()
    def nearest(p):
        best = None
        for a, b, w in sk['bones']:
            A, B = V[a], V[b]; t = max(0.0, min(1.0, (p - A).dot(B - A) / max(1e-9, (B - A).length_squared))); dd = (p - (A + (B - A) * t)).length - (sk['verts'][a][1] + (sk['verts'][b][1] - sk['verts'][a][1]) * t)
            if best is None or dd < best[0]: best = (dd, w)
        return best[1]
    for poly in out.polygons:
        w = sk['wear'][nearest(poly.center)]
        if w == 'tint': m.use(col=0xffffff, tint=1, smooth=1)
        else: m.use(col=w, tint=0, smooth=1)
        P = m.part(); base = len(P.v); P.v.extend(from_b(out.vertices[i].co) for i in poly.vertices); P.f.append(tuple(range(base, base + len(poly.vertices))))
    m.use(tint=0, smooth=0)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(full); bpy.data.meshes.remove(out); bpy.data.meshes.remove(me)


def hemisphere():
    out = []
    for i in range(RAYS):
        u = (i + 0.5) / RAYS; a = 2.399963 * i; r = math.sqrt(u); out.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    return out
HEMI = hemisphere()


def shade(bvh, p, n):
    """How open the sky is above a point of the surface: 1 in the open, towards 0 deep in a corner or under a roof."""
    n = Vector(n).normalized(); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(p) + n * 0.012; hit = 0.0
    for x, y, z in HEMI:
        d = t * x + b * y + n * z; r = bvh.ray_cast(o, d, REACH)
        if r[0] is not None: hit += 1 - 0.75 * r[3] / REACH
    return 1 - hit / RAYS


# What stands round each section while its soft shadows are worked out: [other section, (dx, dy, dz), flipped?]
SIDE = lambda n, w=S.W: [(n, (-w, 0, 0), False), (n, (w, 0, 0), False)]
DROP = (0, -3 * S.RISE, -3 * S.TREAD)
NEAR = dict(
    standRows=SIDE('standRows') + [(n, (dx, 0, 0), False) for n in ('standRowsUp', 'standTop') for dx in (-10, 0, 10)],
    standRowsUp=SIDE('standRowsUp') + [(n, (dx, 0, 0), False) for n in ('standRows', 'standTop') for dx in (-10, 0, 10)],
    standTop=SIDE('standTop') + [(n, (dx, 0, 0), False) for n in ('standRows', 'standRowsUp') for dx in (-10, 0, 10)],
    standFrame=[(n, (dx, 0, 0), False) for n in ('standRows', 'standRowsUp', 'standTop') for dx in (-10, 0)],
    standEnd10=[(n, (0, 0, 0), False) for n in ('standRows', 'standRowsUp', 'standTop')],
    standEnd7=[('standRows', (0, 0, 0), False), ('standTop', DROP, False)],
    pitShell=SIDE('pitShell') + [('garageTyres', (dx, 0, 0), False) for dx in (-2.5, 2.5)],
    garageTyres=[('pitShell', (2.5, 0, 0), False)], garageWing=[('pitShell', (2.5, 0, 0), False)], garageScreens=[('pitShell', (2.5, 0, 0), False)], garageShut=[('pitShell', (2.5, 0, 0), False)],
    pitEnd=[('pitShell', (0, 0, 0), False)], pitStair=[('pitShell', (0, 0, 0), False), ('pitEnd', (0, 0, 0), False)], pitFrame=[('pitShell', (0, 0, 0), False), ('pitShell', (-10, 0, 0), False)],
    tower=[('pitShell', (dx, 0, 0), False) for dx in (-10, 0, 10)], perch=[], podium=[('pitShell', (dx, 0, 0), False) for dx in (-10, 0, 10)],
    gantryLeg=[('gantryBay', (0, 0, 0), False), ('gantryBay', (0, 0, -2.3), False)], gantryBay=[('gantryBay', (0, 0, -2.3), False), ('gantryBay', (0, 0, 2.3), False)],
    gantryBoard=[('gantryBay', (0, 0, k * 2.3), False) for k in range(-3, 3)],
    bridgeBay=[('bridgeBay', (-3, 0, 0), False), ('bridgeBay', (3, 0, 0), False)], bridgeTower=[('bridgeBay', (0, 0, 0), False)])


def mottle(p):
    """A gentle unevenness, the same every time for the same place: between -1 and 1, changing over a metre or two."""
    def h(i, j, k): n = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791); n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff; return ((n ^ (n >> 16)) & 0xffff) / 32767.5 - 1
    x, y, z = p[0] / 1.6, p[1] / 1.6, p[2] / 1.6; i, j, k = math.floor(x), math.floor(y), math.floor(z); u, v, w = x - i, y - j, z - k
    L = lambda a, b, t: a + (b - a) * t * t * (3 - 2 * t)
    return L(L(L(h(i, j, k), h(i + 1, j, k), u), L(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), L(L(h(i, j, k + 1), h(i + 1, j, k + 1), u), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w)


def tilt(n, i):
    """A pane of glass is never quite flat to its neighbours: each is tipped a degree or two its own way, so each
    mirrors a different piece of sky."""
    a = ((i * 2654435761) & 0xffff) / 65535.0 - 0.5; b = ((i * 40503 + 977) * 2246822519 & 0xffff) / 65535.0 - 0.5
    v = Vector(n); t = v.orthogonal().normalized(); return tuple((v + t * a * 0.11 + v.cross(t) * b * 0.11).normalized())


def collect(meshes, shift=(0, 0, 0)):
    V, T = [], []
    for me in meshes:
        o = len(V); V.extend(Vector(from_b(v.co)) + Vector(shift) for v in me.vertices); T.extend(tuple(o + i for i in t.vertices) for t in me.loop_triangles)
    return V, T


def main():
    lods = []          # for each level of detail: { section's name: (model, [(part, mesh)]) }
    for q in (0, 1, 2):
        made = {}
        for m in S.models(q):
            if getattr(m, 'skin', None): grow_skin(m)
            made[m.name] = (m, [(p, make(p, '%s.%d.%d' % (m.name, q, i))) for i, p in enumerate(m.parts.values()) if p.f])
        lods.append(made)
    blob = bytearray(); table = []; models = {}; report = []; same = {}
    for q, made in enumerate(lods):
        for name, (m, parts) in made.items():
            # ---- what casts the soft shadows: this section, its neighbours, and the ground ----
            V, T = collect([me for _, me in parts])
            for other, shift, _ in NEAR.get(name, []):
                vs, ts = collect([me for _, me in made[other][1]], shift); o = len(V); V.extend(vs); T.extend(tuple(o + i for i in t) for t in ts)
            o = len(V); V.extend([Vector((-90, 0, -90)), Vector((90, 0, -90)), Vector((90, 0, 90)), Vector((-90, 0, 90))]); T.extend([(o, o + 2, o + 1), (o, o + 3, o + 2)])
            bvh = BVHTree.FromPolygons(V, T)
            ids = []; nt = 0
            for p, me in parts:
                cn = me.corner_normals; seen = {}; pos = []; nrm = []; idx = []; panes = me.attributes['pane'].data
                for t in me.loop_triangles:
                    for li, vi in zip(t.loops, t.vertices):
                        n = SKYWARD if p.sky else from_b(cn[li].vector)
                        if p.mat == 'gloss': n = tilt(n, panes[t.polygon_index].value + len(table) * 131)
                        nq = tuple(int(round(c * 127)) for c in n); key = (vi, nq)
                        if key not in seen: seen[key] = len(pos); pos.append(from_b(me.vertices[vi].co)); nrm.append((nq, n))
                        idx.append(seen[key])
                if not idx: continue
                assert len(pos) < 65536, name
                start = len(blob); off = start
                for pt in pos:
                    q3 = [int(round(c * SCALE)) for c in pt]; assert max(abs(c) for c in q3) < 32768, (name, pt)
                    blob += struct.pack('<3h', *q3)
                if len(blob) % 4: blob += b'\0\0'
                for (nq, n), pt in zip(nrm, pos):
                    a = DARKEST + (1 - DARKEST) * shade(bvh, pt, (0, -1, 0) if p.sky else n) ** DEPTH if p.mat != 'lamp' else 1.0
                    if p.mat == 'gloss': a = 0.72 + 0.28 * a                # (glass keeps its shine in the shade)
                    elif p.mat == 'matte' and not p.smooth and not p.sky: a *= 1 + MOTTLE * mottle(pt)
                    a = p.floor + (1 - p.floor) * a
                    blob += struct.pack('<4B', nq[0] + 128, nq[1] + 128, nq[2] + 128, max(0, min(255, int(round(a * 255)))))
                blob += struct.pack('<%dH' % len(idx), *idx)
                if len(blob) % 4: blob += b'\0' * (4 - len(blob) % 4)
                e = dict(mat=p.mat, col=p.col, nv=len(pos), ni=len(idx), o=off)
                if p.dim != 1.0: e['dim'] = p.dim
                if p.fade: e['fade'] = p.fade
                for k in ('lit', 'snow', 'cast', 'tint'):   # ('sky' and 'smooth' need nothing in the game: they are in the points' shading)
                    if getattr(p, k): e[k] = getattr(p, k)
                # (a part that is exactly the same at two levels of detail is saved once)
                key = (bytes(blob[start:]), json.dumps({k: v for k, v in e.items() if k != 'o'}, sort_keys=True)); nt += len(idx) // 3
                if key in same: del blob[start:]; ids.append(same[key])
                else: same[key] = len(table); ids.append(len(table)); table.append(e)
            entry = models.setdefault(name, dict(lods=[], people=[], **m.meta)); entry['lods'].append(ids); entry['people'].append([[f, round(x, 3), round(y, 3), round(z, 3), t, c] for f, x, y, z, t, c in m.people])
            report.append((name, q, len(ids), nt))
    for name, entry in models.items():           # (a figure is not made again for Low: it has Medium's)
        while len(entry['lods']) < 3: entry['lods'].append(entry['lods'][-1]); entry['people'].append(entry['people'][-1]); report.append((name, len(entry['lods']) - 1, 0, 0))
    head = dict(version=2, kind='trackside', scale=SCALE, meta=S.META, models=models, parts=table)
    js = json.dumps(head, separators=(',', ':')).encode('utf8'); js += b' ' * (-len(js) % 4)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'wb') as f: f.write(struct.pack('<I', len(js))); f.write(js); f.write(blob)
    names = list(lods[0].keys())
    print('%-14s %18s %18s %18s' % ('section', 'High', 'Medium', 'Low'))
    for n in names:
        row = [next((r for r in report if r[0] == n and r[1] == q), None) for q in (0, 1, 2)]
        print('%-14s' % n + ''.join('%8d tris %2d pcs' % (r[3], r[2]) for r in row))
    print('saved %s: %d bytes (list %d, shapes %d)' % (os.path.normpath(OUT), 4 + len(js) + len(blob), len(js), len(blob)))
    if RENDER:
        import render_trackside; render_trackside.render(lods[0], RENDER, ARGS[ARGS.index('--only') + 1] if '--only' in ARGS else None)


main()
