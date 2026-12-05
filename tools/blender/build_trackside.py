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
DARKEST = 0.3              # how dark the deepest corner is (1 = no shadow at all)
SKYWARD = (0.0, 0.447, -0.894)   # the way a roof's underside is said to face (towards the track and up): see 'sky' in kit.py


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
    bmesh.ops.triangulate(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38))
    me.calc_loop_triangles()
    return me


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
            made[m.name] = (m, [(p, make(p, '%s.%d.%d' % (m.name, q, i))) for i, p in enumerate(m.parts.values()) if p.f])
        lods.append(made)
    blob = bytearray(); table = []; models = {}; report = []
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
                cn = me.corner_normals; seen = {}; pos = []; nrm = []; idx = []
                for t in me.loop_triangles:
                    for li, vi in zip(t.loops, t.vertices):
                        n = SKYWARD if p.sky else from_b(cn[li].vector); nq = tuple(int(round(c * 127)) for c in n); key = (vi, nq)
                        if key not in seen: seen[key] = len(pos); pos.append(from_b(me.vertices[vi].co)); nrm.append((nq, n))
                        idx.append(seen[key])
                if not idx: continue
                assert len(pos) < 65536, name
                off = len(blob)
                for pt in pos:
                    q3 = [int(round(c * SCALE)) for c in pt]; assert max(abs(c) for c in q3) < 32768, (name, pt)
                    blob += struct.pack('<3h', *q3)
                if len(blob) % 4: blob += b'\0\0'
                for (nq, n), pt in zip(nrm, pos):
                    a = DARKEST + (1 - DARKEST) * shade(bvh, pt, (0, -1, 0) if p.sky else n) if p.mat != 'lamp' else 1.0
                    a = p.floor + (1 - p.floor) * a
                    blob += struct.pack('<4B', nq[0] + 128, nq[1] + 128, nq[2] + 128, max(0, min(255, int(round(a * 255)))))
                blob += struct.pack('<%dH' % len(idx), *idx)
                if len(blob) % 4: blob += b'\0' * (4 - len(blob) % 4)
                e = dict(mat=p.mat, col=p.col, nv=len(pos), ni=len(idx), o=off)
                for k in ('lit', 'snow', 'cast', 'tint'):   # ('sky' needs nothing in the game: it is in the points' shading)
                    if getattr(p, k): e[k] = getattr(p, k)
                ids.append(len(table)); table.append(e); nt += len(idx) // 3
            entry = models.setdefault(name, dict(lods=[], **m.meta)); entry['lods'].append(ids)
            report.append((name, q, len(ids), nt))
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
        import render_trackside; render_trackside.render(lods[0], RENDER)


main()
