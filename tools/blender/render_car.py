# Formula for Victory: pictures of the clean model, straight from Blender (called by build_car.py --render folder).
# Plain studio colours only: the team liveries, numbers and sponsors are painted by the game, not here.
import bpy, math
from mathutils import Vector, Matrix

PAINT, PLAIN = (0.02, 0.16, 0.5, 1), (1.0, 0.33, 0.02, 1)
TEAM = dict(paint=PAINT, paint2=(0.85, 0.87, 0.9, 1), accent=PLAIN, bright=(0.85, 0.87, 0.9, 1))      # (a made-up team's three colours, for these pictures only)


def material(name, colour, rough=0.4, metal=0.0, coat=0.0, glow=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = colour; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.04
    if glow and 'Emission Color' in b.inputs: b.inputs['Emission Color'].default_value = glow; b.inputs['Emission Strength'].default_value = 2.0
    return m


def lin(h): return tuple(((c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4) for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255)) + (1,)


def render(parts, tyres, wheels, folder, from_b):
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    mats = dict(paint=material('paint', PAINT, 0.25, 0.3, 1.0), plain=material('plain', PLAIN, 0.3, 0.1, 1.0), tail=material('tail', (0.3, 0, 0, 1), 0.4, 0, 0, (1, 0.05, 0.03, 1)),
                chrome=material('chrome', (0.9, 0.9, 0.9, 1), 0.05, 1.0), tyre=material('tyre', (0.012, 0.012, 0.013, 1), 0.85))
    trim = {}
    def put(me, mat, matrix=None):
        o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o); me.materials.clear(); me.materials.append(mat)
        if matrix: o.matrix_world = matrix
        return o
    def trim_mat(col):
        if col not in trim: trim[col] = material('trim%06x' % col, lin(col), 0.45, 0.35)
        return trim[col]
    team = {}
    def team_mat(k):
        if k not in team: team[k] = material('team-' + k, TEAM[k], 0.28, 0.2, 1.0)
        return team[k]
    for p, me in parts:
        mat = trim_mat(p.col or 0x16181c) if p.mat == 'trim' else team_mat(p.col or 'paint') if p.mat == 'plain' else mats[p.mat]
        if p.node in ('body', 'flap', 'linkF', 'linkR'): put(me, mat)
        elif p.node[:3] in ('rim', 'hub'):
            for front, side, c in wheels:
                if (p.node[-1] == 'F') != front: continue
                # (the game's directions -> Blender's: x stays, the game's z is Blender's -y, up is z; a left wheel is turned round)
                m = Matrix.Translation((c[0], -c[2], c[1]))
                if side < 0: m = m @ (Matrix.Rotation(math.pi, 4, 'Z') if p.node[:3] == 'rim' else Matrix.Scale(-1, 4, (0, 1, 0)))
                put(me.copy(), mat, m)
    for front, side, c in wheels: put(tyres[front].copy(), mats['tyre'], Matrix.Translation((c[0], -c[2], c[1])))
    # a plain helmet, so the cockpit is not empty (the game's driver wears the team's own)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.125, location=(0.25, 0, 0.755), segments=24, ring_count=14); h = bpy.context.object; h.scale = (1.12, 0.95, 1.0); h.data.materials.append(mats['plain']); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; g.data.materials.append(material('ground', (0.16, 0.17, 0.19, 1), 0.7))
    # light: a soft grey sky and one sun
    w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.55, 0.62, 0.75, 1); bg.inputs[1].default_value = 0.9
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sun.data.angle = 0.12; sun.rotation_euler = (math.radians(52), 0, math.radians(35)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 56
    try: sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
    except Exception: pass
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900; sc.render.image_settings.file_format = 'PNG'
    try: sc.view_settings.view_transform = 'Filmic'
    except Exception: pass
    views = {'three-quarter front': ((7.2, -6.2, 2.7), (0, 0, 0.42)), 'side': ((0, -13, 1.2), (0, 0, 0.45)), 'three-quarter rear': ((-7.6, -5.6, 2.8), (-0.1, 0, 0.42)),
             'top': ((0, -0.01, 14), (0, 0, 0)), 'front wheel': ((3.9, -3.0, 0.9), (1.5, -0.7, 0.36)), 'rear wing': ((-5.6, -2.6, 1.7), (-2.3, 0, 0.7))}
    for name, (pos, look) in views.items():
        cam.location = pos; cam.rotation_euler = (Vector(look) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = '%s/Blender - %s.png' % (folder, name); bpy.ops.render.render(write_still=True); print('rendered', name, sc.render.engine)
