# Formula for Victory: pictures of the steering wheel, gloves, arms and cockpit surround, straight from Blender
# (called by build_cockpit.py --render folder). Plain made-up team colours: the game uses each team's own, and draws
# the little screen's picture itself.
import bpy, math
from mathutils import Vector
import cockpit_shapes as C

TEAM = dict(suit=0x0a9a6c, paint=0x0a9a6c, accent=0xffb300, cuff=0x063d2b, stripe=0xf2f3f5)      # (a made-up team, for these pictures only)


def lin(h): return tuple(((c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4) for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255)) + (1,)


def render(made, in_car, folder, to_b, only=None, small=False):
    sc = bpy.context.scene; mats = {}

    def material(col, model):
        key = (col, model in ('wheel',), model == 'paint')
        if key in mats: return mats[key]
        m = bpy.data.materials.new('m%d' % len(mats)); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF')
        b.inputs['Base Color'].default_value = lin(TEAM[col] if isinstance(col, str) else col)
        b.inputs['Roughness'].default_value = 0.3 if model == 'paint' else 0.5 if model == 'wheel' else 0.85; b.inputs['Metallic'].default_value = 0.15 if model == 'wheel' else 0.0
        if model == 'paint' and 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = 1.0; b.inputs['Coat Roughness'].default_value = 0.05
        mats[key] = m; return m

    def clear():
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)

    def scene(turn, show):
        clear()
        for vs, ts, m in in_car(made, turn):
            if m.part.model not in show: continue
            me = bpy.data.meshes.new(m.name); me.from_pydata([to_b(v) for v in vs], [], ts); me.update(); me.shade_smooth()
            # (the shading worked out for the game is carried over, so the pictures show the same smooth and sharp edges)
            o = bpy.data.objects.new(m.name, me); sc.collection.objects.link(o); me.materials.append(material(m.col, m.part.model))
            me.set_sharp_from_angle(angle=math.radians(40 if m.part.model in ('wheel', 'paint', 'tub') and not m.part.skin else 180))
        # the little screen: a dark glass with a soft glow (the game draws the gear, speed and lights on it)
        s = C.SCREEN; q = [C.wheel_to_car((s['x'], s['y'] + dy * s['h'] / 2, dz * s['w'] / 2), turn) for dy, dz in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
        me = bpy.data.meshes.new('screen'); me.from_pydata([to_b(v) for v in q], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('screen', me); sc.collection.objects.link(o)
        g = bpy.data.materials.new('glass'); g.use_nodes = True; b = g.node_tree.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value = (0.004, 0.012, 0.02, 1); b.inputs['Roughness'].default_value = 0.08
        if 'Emission Color' in b.inputs: b.inputs['Emission Color'].default_value = (0.0, 0.55, 0.75, 1); b.inputs['Emission Strength'].default_value = 0.35
        me.materials.append(g)
        bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0.2)); f = bpy.context.object; fm = bpy.data.materials.new('floor'); fm.use_nodes = True
        fm.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (0.11, 0.12, 0.14, 1); fm.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = 0.8; f.data.materials.append(fm)
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.0; sun.data.angle = 0.2; sun.rotation_euler = (math.radians(48), 0, math.radians(-60)); sc.collection.objects.link(sun)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_start = 0.02
        return cam

    w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.6, 0.66, 0.78, 1); bg.inputs[1].default_value = 1.0
    try: sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
    except Exception: pass
    sc.render.resolution_x, sc.render.resolution_y = (800, 450) if small else (1600, 900); sc.cycles.samples = 32 if small else 96; sc.render.image_settings.file_format = 'PNG'
    try: sc.view_settings.view_transform = 'Filmic'
    except Exception: pass
    W0 = C.wheel_to_car((0, 0, 0)); ALL = ('wheel', 'hands', 'armFore', 'armUpper', 'tub', 'paint')
    # name: (the wheel's turn, what is shown, where the camera is, what it looks at, lens) in the car's directions
    views = {
        'the steering wheel on its own, from the front': (0, ('wheel',), C.wheel_to_car((-0.42, 0.02, 0)), W0, 60),
        'the steering wheel from behind (gear paddles)': (0, ('wheel',), C.wheel_to_car((0.36, 0.16, 0.26)), C.wheel_to_car((0.04, 0, 0)), 60),
        'the steering wheel from one side': (0, ('wheel',), C.wheel_to_car((-0.3, 0.12, 0.3)), W0, 60),
        'gloves on the wheel': (0, ('wheel', 'hands', 'armFore', 'armUpper'), C.wheel_to_car((-0.46, 0.2, 0.0)), C.wheel_to_car((-0.03, 0, 0)), 50),
        'wheel and arms from above': (0, ('wheel', 'hands', 'armFore', 'armUpper'), (C.EYE[0] - 0.25, C.EYE[1] + 0.55, 0.5), (C.EYE[0] + 0.22, C.EYE[1] - 0.2, 0), 40),
        'arms with the wheel turned': (1.0, ('wheel', 'hands', 'armFore', 'armUpper'), (C.EYE[0] - 0.25, C.EYE[1] + 0.55, 0.5), (C.EYE[0] + 0.22, C.EYE[1] - 0.2, 0), 40),
        'from the seat, with the cockpit surround': (0, ALL, C.EYE, (C.EYE[0] + 1.0, C.EYE[1] - 0.3, 0), 20),
        'from the seat, the wheel turned': (-0.7, ALL, C.EYE, (C.EYE[0] + 1.0, C.EYE[1] - 0.3, 0), 20),
        'the surround from outside': (0, ALL, (C.EYE[0] + 0.9, C.EYE[1] + 0.8, 1.1), (C.EYE[0] + 0.2, C.EYE[1] - 0.12, 0), 40),
    }
    for name, (turn, show, pos, look, lens) in views.items():
        if only and not any(k in name for k in only): continue
        cam = scene(turn, show); cam.data.lens = lens
        cam.location = to_b(pos); cam.rotation_euler = (Vector(to_b(look)) - Vector(to_b(pos))).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = '%s/Blender - %s.png' % (folder, name); bpy.ops.render.render(write_still=True); print('rendered', name, sc.render.engine)
