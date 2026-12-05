# Formula for Victory: pictures of the trackside buildings, straight from Blender (called by build_trackside.py --render folder).
# Each building is put together from its sections the way the game does it. Plain made-up colours: the crowd, the
# sponsors' boards and the start lights themselves are added by the game, not here.
import bpy, math
from mathutils import Vector, Matrix
import trackside_shapes as S

TEAMS = [0xE10600, 0x00B8D9, 0xFFB300, 0x1E3A8A, 0x00A86B, 0xFF6D00, 0x7E57C2, 0xF4F6F8, 0x1B1F26, 0xC6FF00]
GLOW = {1: (1.0, 0.78, 0.5), 2: (0.8, 0.9, 1.0), 3: (0.5, 0.45, 0.38), 4: (0.45, 0.75, 1.0), 5: (1.0, 0.1, 0.05), 6: (1.0, 0.97, 0.9)}


def lin(h): return tuple(((c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4) for c in ((h >> 16) & 255, (h >> 8) & 255, h & 255)) + (1,)


def render(made, folder, ONLY=None):
    sc = bpy.context.scene
    mats = {}

    def material(mat, col, lit, night):
        key = (mat, col, lit if night or mat == 'lamp' else 0)
        if key in mats: return mats[key]
        m = bpy.data.materials.new('m%d' % len(mats)); m.use_nodes = True; b = m.node_tree.nodes.get('Principled BSDF')
        b.inputs['Base Color'].default_value = lin(col)
        b.inputs['Roughness'].default_value = 0.22 if mat == 'gloss' else 0.8; b.inputs['Metallic'].default_value = 0.55 if mat == 'gloss' else 0.0
        glow = (1, 1, 1) if mat == 'lamp' else GLOW.get(lit) if night else None
        if glow and 'Emission Color' in b.inputs: b.inputs['Emission Color'].default_value = glow + (1,); b.inputs['Emission Strength'].default_value = 3.0 if lit != 3 else 0.5
        mats[key] = m; return m

    def clear():
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)

    night = [False]

    def put(name, at=(0, 0, 0), flip=False, roof=0xB3202A, team=0xE10600, stretch=(1, 1, 1), turn=0.0, tilt=0.0, people=True):
        """One section, at a place given in the game's directions (x along, y up, z back from the track)."""
        mx = Matrix.Translation((at[0], -at[2], at[1])) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((stretch[0] * (-1 if flip else 1), stretch[2], stretch[1], 1))
        for p, me in made[name][1]:
            col = p.col
            if col == 'roof': col = roof
            if p.tint: col = team
            o = bpy.data.objects.new(me.name, me.copy()); sc.collection.objects.link(o); o.data.materials.clear(); o.data.materials.append(material(p.mat, col, p.lit, night[0])); o.matrix_world = mx
        # the figures that stand in this section
        if people:
            for f, px, py, pz, t, c in made[name][0].people: put(f, (at[0] + (-px if flip else px), at[1] + py, at[2] + pz), flip, team=team if c == 'team' else c, turn=math.radians(-t if flip else t) * -1)

    def stand(n, rows, roof, x0=0.0):
        drop = (0, 0, 0) if rows == 10 else (0, -3 * S.RISE, -3 * S.TREAD)
        for b in range(n):
            x = x0 + (b - (n - 1) / 2) * 10; seat = (roof, 0xf1f1ec, roof, 0x2f3540)[b % 4]
            put('standRows', (x, 0, 0), roof=roof, team=seat)
            if rows == 10: put('standRowsUp', (x, 0, 0), roof=roof, team=seat)
            put('standTop', (x, drop[1], drop[2]), roof=roof, team=TEAMS[b % len(TEAMS)])
        e = 'standEnd%d' % rows; half = n * 5
        put(e, (x0 - half + 5, 0, 0), roof=roof); put(e, (x0 + half - 5, 0, 0), True, roof=roof)
        put('standFrame', (x0 + half + 5, drop[1], drop[2]))

    def pits(n, roof, tower_at=None, x0=0.0):
        for k in range(n):
            x = x0 + (k - (n - 1) / 2) * 10
            team = TEAMS[(k * 3) % len(TEAMS)]
            put('pitShell', (x, 0, 0), roof=roof, team=team)
            for side, g in zip((-1, 1), (('Tyres', 'Wing'), ('Screens', 'Shut'), ('Wing', 'Tyres'), ('Tyres', 'Screens'), ('Wing', 'Wing'))[k % 5]): put('garage' + g, (x + side * 2.5, 0, 0), side > 0, team=team)
            if k == tower_at: put('tower', (x, 0, 0), roof=roof)
        half = n * 5
        put('pitEnd', (x0 - half + 5, 0, 0), roof=roof); put('pitEnd', (x0 + half - 5, 0, 0), True, roof=roof); put('pitFrame', (x0 + half + 5, 0, 0))
        put('pitStair', (x0 - half + 5, 0, 0), roof=roof)
        if tower_at is not None: put('podium', (x0 + (tower_at - (n - 1) / 2) * 10 - 25, 0, 0))

    def gantry(span, x0=0.0):
        # (its own directions: x along the road, z across it. Here the road runs away from the camera.)
        n = max(4, round(span / 2.3)); k = span / n / 2.3
        for z in (-span / 2, span / 2): put('gantryLeg', (x0, 0, z))
        for i in range(n): put('gantryBay', (x0, 0, -span / 2 + i * span / n), stretch=(1, 1, k))
        put('gantryBoard', (x0, 0, 0))

    def bridge(span, roof, x0=0.0):
        n = max(3, round(span / S.B_BAY)); k = span / n / S.B_BAY
        for i in range(n): put('bridgeBay', (x0 - span / 2 + i * span / n, 0, 0), roof=roof, stretch=(k, 1, 1))
        put('bridgeTower', (x0 - span / 2, 0, 0), roof=roof); put('bridgeTower', (x0 + span / 2, 0, 0), True, roof=roof)

    def ground(colour=(0.2, 0.21, 0.23, 1)):
        bpy.ops.mesh.primitive_plane_add(size=600); g = bpy.context.object
        m = bpy.data.materials.new('ground'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = colour; m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.85; g.data.materials.append(m)

    def lights(is_night):
        w = sc.world or bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
        bg.inputs[0].default_value = (0.02, 0.03, 0.06, 1) if is_night else (0.55, 0.65, 0.8, 1); bg.inputs[1].default_value = 0.5 if is_night else 1.0
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 0.25 if is_night else 3.4; sun.data.angle = 0.1
        sun.rotation_euler = (math.radians(50), 0, math.radians(-28)); sc.collection.objects.link(sun)

    cam_data = bpy.data.cameras.new('cam')

    def shoot(name, pos, look, lens=35):
        # (pos and look are in the game's directions)
        cam = bpy.data.objects.new('cam', cam_data); sc.collection.objects.link(cam); sc.camera = cam; cam_data.lens = lens; cam_data.clip_end = 2000
        p = Vector((pos[0], -pos[2], pos[1])); l = Vector((look[0], -look[2], look[1]))
        cam.location = p; cam.rotation_euler = (l - p).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = '%s/Blender - %s.png' % (folder, name); bpy.ops.render.render(write_still=True); print('rendered', name)

    try: sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    except Exception: pass
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900; sc.render.image_settings.file_format = 'PNG'
    try: sc.view_settings.view_transform = 'Filmic'
    except Exception: pass

    def scene(is_night, build):
        clear(); night[0] = is_night; build(); ground(); lights(is_night)

    def people():
        # every figure in a row (the marshal with his two arms laid on, as flag.js lays them), then the pit stop's crew round a block the size of the car
        for k, (f, t) in enumerate((('figCrew', 0xE10600), ('figGuestA', 0x2f6fb5), ('figGuestB', 0xe0a020), ('figCheer', 0xf2f2ee), ('figSit', 0x00A86B), ('figKneel', 0x1E3A8A), ('figLollipop', 0x1E3A8A), ('figJack', 0x1E3A8A), ('marshal', 0))):
            put(f, (k * 1.5 - 6, 0.45 if f == 'figSit' else 0, 0), team=t)
        x = 6.0
        for s in (-1, 1):
            put('armUpper', (x + s * 0.2, 1.45, 0), stretch=(1, -1, 1)); put('armFore', (x + s * 0.2, 1.15, 0), stretch=(1, -1, 1), tilt=0.7)
    def crew():
        for x in (1.7, -1.7):
            for s in (-1, 1): put('figKneel', (x, 0, s * 2.15), team=0x00A86B, turn=0 if s > 0 else math.pi)
        put('figLollipop', (4.85, 0, 0.12), team=0x00A86B, turn=-math.pi / 2); put('figJack', (-3.85, 0, 0), team=0x00A86B, turn=math.pi / 2)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.45)); c = bpy.context.object; c.scale = (5.4, 1.5, 0.6); c.data.materials.append(material('matte', 0x30343c, 0, False))
        for x in (1.7, -1.7):
            for s in (-1, 1): bpy.ops.mesh.primitive_cylinder_add(radius=0.36, depth=0.36, location=(x, s * 0.82, 0.36), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(material('matte', 0x15161a, 0, False))
    if ONLY in (None, 'figures'):
        scene(False, people)
        shoot('the figures', (0, 1.5, -8.5), (0, 0.95, 0), 50); shoot('the figures, from the side', (-9, 1.7, -4.5), (-1, 0.9, 0), 60); shoot('a mechanic, close', (-7.4, 1.5, -2.6), (-6, 1.0, 0), 60)
        shoot('the wheel-gun mechanic, close', (0.2, 1.1, -2.6), (1.5, 0.65, -0.2), 60); shoot('the marshal, close', (4.6, 1.6, -2.8), (6, 1.05, 0), 60)
        scene(False, crew)
        shoot('the pit crew round a car-sized block', (7.5, 2.6, -6.5), (0, 0.6, 0), 45); shoot('the pit crew, from above', (0.5, 9, -4), (0, 0.4, 0), 40)
    if ONLY == 'figures': return
    scene(False, lambda: stand(5, 10, 0x1E3A8A))
    shoot('grandstand, ten rows', (-22, 6, -30), (2, 5.5, 4)); shoot('grandstand from the track', (-16, 1.8, -13), (6, 6, 6), 28); shoot('grandstand, the back', (-24, 7, 34), (0, 5, 8))
    shoot('grandstand, the steps and seats', (-3.5, 6.5, -4.5), (1.5, 4.2, 4), 30)
    scene(False, lambda: stand(4, 7, 0xB3202A))
    shoot('grandstand, seven rows', (-20, 5, -26), (2, 4.5, 3))
    scene(False, lambda: pits(5, 0xE10600, 3))
    shoot('pit building and race control', (-34, 9, -42), (4, 9, 5), 30); shoot('pit building, the garages', (4, 2.2, -13), (17, 3.4, 3), 26); shoot('pit building, the terrace', (-16, 13.5, -15), (0, 9, 3), 30)
    shoot('pit building, the back and the stairs', (-40, 10, 40), (0, 7, 8), 32); shoot('race-control tower', (-16, 14, -26), (0, 19, 9), 40)
    shoot('podium', (-22, 8.5, -30), (-10, 7, -4), 38)
    scene(True, lambda: pits(5, 0xE10600, 3))
    shoot('pit building at night', (-30, 8, -38), (4, 9, 5), 30)
    scene(True, lambda: stand(5, 10, 0x1E3A8A))
    shoot('grandstand at night', (-22, 6, -30), (2, 5.5, 4))
    scene(False, lambda: gantry(19.0))
    shoot('start gantry', (-17, 3.0, -9), (0, 4.6, 0), 30); shoot('start gantry, a leg', (-5, 2.2, -14.5), (0, 3.6, -9.5), 30)
    scene(False, lambda: bridge(33.0, 0x2a2f39))
    shoot('footbridge', (-12, 3.5, -34), (0, 5.5, 0), 30); shoot('footbridge, a stair tower', (-27, 5, -14), (-17, 5.2, 0), 32)
    scene(False, lambda: [put('perch', (k * 5.0 - 5, 0, 0), team=TEAMS[k * 2]) for k in range(3)])
    shoot('pit wall stands', (-7, 3.4, 6.5), (0, 2.3, 0.5), 32); shoot('pit wall stands from the track', (-6, 1.8, -6), (0, 2.4, 0.5), 32)
