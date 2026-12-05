# Formula for Victory: the shapes of the trackside buildings, made from numbers (see kit.py for the directions).
# Invented, plain modern circuit buildings: no real circuit's building was copied or traced, nothing was downloaded,
# and nothing carries a real name or badge.
#
# Everything is made in SECTIONS the game sets side by side, so one small file fits every circuit:
#   a grandstand   = rows (7, or 7 + 3 more) + the top (back wall, steel frame, roof), section after section, + two ends
#   a pit building = sections (each with two garages, whose insides are chosen from four kinds) + two ends + stairs,
#                    and the race-control tower on its roof
#   the start gantry = two legs + truss sections + the board the lights hang on
#   a footbridge   = two stair towers + deck sections
#   the pit wall   = little roofed stands with screens
#   the podium     = one piece (the game hangs the board with the circuit's name on it)
# Each comes at three levels of detail (Model.LEVEL): High, Medium and Low. The builders below are handed q = 0 for
# High and Medium (the full building) or q = 1 for Low (a plainer one: fewer bars, rounder things made squarer), and
# 'm.rich' is true on High only, for the finest details (people, rails, small fittings). q = 2 is plainer still: it is
# not used by the game now, but a builder can still be asked for it.
import math
from kit import Model

# ---- colours ----
CONCRETE, CONCRETE_D, CONCRETE_L = 0xb9bcc2, 0x9a9ea6, 0xd4d7dc
WHITE, OFFWHITE, PANEL = 0xf3f1ec, 0xe4e2dc, 0xdfe2e6
STEEL, STEEL_D, STEEL_L = 0x566070, 0x2b3038, 0x9aa3ae
GLASS, GLASS_L = 0x4a6a8c, 0x7c9dbd         # (glass is nearly a mirror in the game: these tint the sky it shows)
ASPHALT, FLOOR = 0x4c5058, 0x8b9098
YELLOW, RED, GREEN, RUBBER, TIMBER = 0xe8c020, 0xd41a12, 0x3f8a3a, 0x18191c, 0xa9997c
# ---- lights at night (which colour of the game's little palette a face shines with: see PALETTE in trackside.js) ----
SPILL, WARM, COOL, DIM, SCREEN, REDLAMP, FLOOD = 1, 2, 3, 4, 5, 6, 7       # (SPILL: light falling on the ground from a doorway; it fades to nothing)

W = 10.0                                        # every section is 10 m long
TREAD, RISE, FRONT, AISLE = 0.85, 0.42, 1.6, 0.6    # the grandstand's steps (the game stands the crowd on them: keep in step with scenery.js)


# =====================================================================
#  PEOPLE: smooth, rounded, stylised figures. No faces: a helmet with a dark visor, a cap with a peak, or plain hair.
#  Each figure is a small section of its own (made once, however many stand about); a building only lists where its
#  figures stand (Model.people), and the game sets copies there. A figure faces the track (-z) unless it is turned.
# =====================================================================
SKIN_A, SKIN_B, HAIR_A, HAIR_B = 0xd9a77a, 0x8d5a3b, 0x3a2a1e, 0x16130f
CLOTHES = (0x2f6fb5, 0xd8d8d2, 0xc0392b, 0x2e8b57, 0xe0a020, 0x8e5bb0, 0x1f8f9a)
GLOVE, BOOT, VISOR = 0x1b1d22, 0x202227, 0x14171c
MARSHAL = 0xF26A1B


def person(m, x, y, z, k=0, shirt=None, sit=False, face=-1):
    """Stand a figure in a building at (x, y, z). k: which of a few looks; shirt: a colour, or 'team' (the copy's own colour),
    or None for a guest in clothes of their own; face: -1 looking at the track, 1 looking away from it."""
    turn = (0 if face < 0 else 180) + ((k * 37) % 50 - 25 if shirt is None else 0)
    if sit: m.people.append(['figSit', x, y, z, 0, 'team'])
    elif shirt is None: m.people.append(['figGuestA' if k % 2 else 'figGuestB', x, y, z, turn, CLOTHES[k % len(CLOTHES)]])
    else: m.people.append(['figCrew', x, y, z, turn, shirt])


# a figure's joints, standing: the game's directions, feet on the ground at y = 0, looking towards -z
STAND = dict(pelvis=(0, 0.95, 0), neck=(0, 1.46, 0), head=(0, 1.655, -0.01),
             shL=(-0.23, 1.39, 0), elL=(-0.3, 1.13, 0.02), haL=(-0.3, 0.9, -0.07), shR=(0.23, 1.39, 0), elR=(0.3, 1.13, 0.02), haR=(0.3, 0.9, -0.07),
             hipL=(-0.09, 0.93, 0), knL=(-0.1, 0.5, -0.02), anL=(-0.1, 0.09, 0.02), toeL=(-0.11, 0.05, -0.17), hipR=(0.09, 0.93, 0), knR=(0.1, 0.5, -0.02), anR=(0.1, 0.09, 0.02), toeR=(0.11, 0.05, -0.17))


def pose(**changes): j = dict(STAND); j.update(changes); return j


def body(m, J, suit, head='cap', legs=None, skin=SKIN_A, hair=HAIR_A, gloves=True, arms=True, headgear=None, d=1):
    """A figure from its joints. suit: a colour, or 'tint' (each copy's own colour); legs: trousers of another colour;
    head: 'helmet' (with a dark visor), 'cap' (with a peak) or 'hair'; d: how finely it is made (0 the finest: the pit
    stop's crew and the marshal, seen close; 2 the plainest: guests up on a terrace).
    The body itself is ONE smooth skin: here it is only a skeleton (joints, how thick the body is at each, and what is
    worn over each bone); build_trackside.py has Blender grow a skin round it, smooth it and thin it out to the number of
    triangles asked for (m.skin). The head and what is on it are made here."""
    from kit import lerp, add, sub, unit, mul
    P, N, H = J['pelvis'], J['neck'], J['head']
    V = []; E = []
    def v(p, r): V.append((p, r)); return len(V) - 1
    def bone(a, b, what): E.append((a, b, what))
    trousers = 'legs' if legs is not None else 'suit'
    root = v(P, 0.185); waist = v(lerp(P, N, 0.45), 0.17); chest = v(lerp(P, N, 0.84), 0.195); neck = v(N, 0.08); top = v(lerp(N, H, 0.5), 0.062)
    bone(root, waist, 'suit'); bone(waist, chest, 'suit'); bone(chest, neck, 'suit'); bone(neck, top, 'skin')
    if arms:
        for s in 'LR':
            sh, el, ha = J['sh' + s], J['el' + s], J['ha' + s]; tip = add(ha, mul(unit(sub(ha, el)), 0.085))
            a = v(sh, 0.1); b2 = v(el, 0.08); c = v(ha, 0.066); e = v(tip, 0.072)
            bone(chest, a, 'suit'); bone(a, b2, 'suit'); bone(b2, c, 'suit'); bone(c, e, 'glove' if gloves else 'skin')
    for s in 'LR':
        a = v(J['hip' + s], 0.125); b2 = v(J['kn' + s], 0.1); c = v(J['an' + s], 0.08); A = J['an' + s]; T = J['toe' + s]
        e = v((T[0], T[1] + 0.03, T[2]), 0.075)
        bone(root, a, trousers); bone(a, b2, trousers); bone(b2, c, trousers); bone(c, e, 'boot')
    m.skin = dict(verts=V, bones=E, tris=(560, 300, 170)[d],
                  wear=dict(suit=suit, legs=legs, glove=GLOVE, boot=BOOT, skin=skin))
    nt = (10, 8, 6)[d]; st = (5, 4, 3)[d]
    def wear(c):
        if c == 'tint': m.use(col=0xffffff, tint=1, smooth=1)
        else: m.use(col=c, tint=0, smooth=1)
    if head == 'helmet':
        wear(headgear if headgear is not None else 0xf2f2ee); m.ball(H, 0.15, 0.155, 0.158, nt, st)
        wear(VISOR); m.ball(H, 0.155, 0.16, 0.164, nt, 2, lat=(-12, 24), az=(210, 330))
    else:
        wear(skin); m.ball(H, 0.115, 0.135, 0.125, nt, st)
        if head == 'cap':
            wear(headgear if headgear is not None else suit); m.ball((H[0], H[1] + 0.014, H[2]), 0.123, 0.128, 0.134, nt, max(2, st - 2), lat=(8, 90))
            m.use(smooth=0).box(H[0] - 0.095, H[0] + 0.095, H[1] + 0.024, H[1] + 0.05, H[2] - 0.24, H[2] - 0.09, cell=0); m.use(smooth=1)
        else:
            wear(hair); m.ball((H[0], H[1] + 0.014, H[2] + 0.014), 0.121, 0.133, 0.132, nt, max(2, st - 2), lat=(12, 90))
    m.use(tint=0, smooth=0)


def figures():
    """Every figure, as sections of their own."""
    out = []; near = (0, 1, 1)[Model.LEVEL]; mid = (1, 2, 2)[Model.LEVEL]
    def fig(name): m = Model(name, 0); out.append(m); return m
    body(fig('figCrew'), STAND, 'tint', 'cap', d=mid)                                                    # a mechanic, or a steward: overalls and a cap
    body(fig('figGuestA'), pose(elL=(-0.27, 1.14, -0.02), haL=(-0.2, 0.95, -0.2)), 'tint', 'hair', legs=0x2f333b, gloves=False, d=2)     # a guest: a shirt of their own colour
    body(fig('figGuestB'), pose(elR=(0.26, 1.2, -0.12), haR=(0.16, 1.32, -0.26)), 'tint', 'cap', legs=0x4a5568, skin=SKIN_B, hair=HAIR_B, gloves=False, headgear=0xf2f2ee, d=2)
    # on the podium: an arm in the air
    body(fig('figCheer'), pose(elR=(0.3, 1.62, 0), haR=(0.27, 1.92, -0.03)), 'tint', 'cap', d=mid)
    # sitting at the pit wall's screens (y = 0 is the seat): hands on the desk
    body(fig('figSit'), pose(pelvis=(0, 0.1, 0), neck=(0, 0.62, -0.06), head=(0, 0.79, -0.08), shL=(-0.2, 0.55, -0.05), shR=(0.2, 0.55, -0.05), elL=(-0.23, 0.32, -0.2), elR=(0.23, 0.32, -0.2),
                             haL=(-0.16, 0.3, -0.45), haR=(0.16, 0.3, -0.45), hipL=(-0.09, 0.08, -0.02), hipR=(0.09, 0.08, -0.02), knL=(-0.1, 0.08, -0.42), knR=(0.1, 0.08, -0.42),
                             anL=(-0.1, -0.36, -0.4), anR=(0.1, -0.36, -0.4), toeL=(-0.1, -0.4, -0.58), toeR=(0.1, -0.4, -0.58)), 'tint', 'cap', d=mid)
    # THE PIT STOP'S CREW (race.js stands them round your car): kneeling at a wheel with the wheel gun ...
    m = fig('figKneel')
    body(m, pose(pelvis=(0, 0.46, 0.1), neck=(0, 0.97, -0.1), head=(0, 1.13, -0.15), shL=(-0.2, 0.92, -0.08), shR=(0.2, 0.92, -0.08), elL=(-0.22, 0.7, -0.3), elR=(0.22, 0.7, -0.3),
                 haL=(-0.07, 0.6, -0.52), haR=(0.09, 0.56, -0.44), hipL=(-0.1, 0.44, 0.08), hipR=(0.1, 0.44, 0.08), knL=(-0.13, 0.5, -0.34), anL=(-0.13, 0.09, -0.3), toeL=(-0.13, 0.05, -0.5),
                 knR=(0.12, 0.07, -0.12), anR=(0.12, 0.08, 0.36), toeR=(0.12, 0.04, 0.5)), 'tint', 'helmet', d=near)
    m.use(col=0x2b2f37, smooth=1).limb((0.0, 0.58, -0.42), (0.0, 0.58, -0.86), 0.06, 0.05, 6, cap_a=True)           # the wheel gun: its body, its socket, its grip
    m.use(col=STEEL_L).limb((0.0, 0.58, -0.86), (0.0, 0.58, -0.98), 0.035, 0.035, 6, cap_b=True)
    m.use(col=0x2b2f37).limb((0.03, 0.58, -0.5), (0.08, 0.44, -0.46), 0.035, 0.03, 5, cap_b=True)
    m.use(col=YELLOW).limb((0.0, 0.6, -0.42), (0.3, 0.3, 0.1), 0.02, 0.02, 4); m.limb((0.3, 0.3, 0.1), (0.5, 0.03, 0.9), 0.02, 0.02, 4)     # its air line
    m.use(smooth=0)
    # ... standing at the nose, holding the lollipop out in front of the driver
    m = fig('figLollipop')
    body(m, pose(elL=(-0.24, 1.16, -0.16), haL=(-0.1, 1.08, -0.4), elR=(0.24, 1.16, -0.16), haR=(0.1, 1.02, -0.3), knL=(-0.13, 0.5, -0.05), anL=(-0.17, 0.09, 0.04), toeL=(-0.19, 0.05, -0.15),
                 knR=(0.13, 0.5, -0.05), anR=(0.17, 0.09, 0.04), toeR=(0.19, 0.05, -0.15)), 'tint', 'helmet', d=near)
    m.use(col=STEEL_L, smooth=1).limb((0.03, 1.0, -0.22), (-0.12, 1.12, -1.75), 0.022, 0.022, 5)
    m.use(col=0xf2f2ee, smooth=0).tube((-0.12, 1.1, -1.75), (-0.12, 1.14, -1.75), 0.3, (10, 8, 8)[Model.LEVEL], caps=True)
    m.use(col=0xffffff, tint=1).tube((-0.12, 1.142, -1.75), (-0.12, 1.15, -1.75), 0.2, (10, 8, 8)[Model.LEVEL], caps=True)
    m.use(tint=0).tube((-0.12, 1.09, -1.75), (-0.12, 1.098, -1.75), 0.2, (10, 8, 8)[Model.LEVEL], caps=True)
    # ... and standing ready at the back with the jack
    m = fig('figJack')
    body(m, pose(elL=(-0.23, 1.14, -0.12), haL=(-0.14, 0.92, -0.3), elR=(0.23, 1.14, -0.12), haR=(0.14, 0.92, -0.3)), 'tint', 'helmet', d=near)
    m.use(col=STEEL_L, smooth=1).limb((-0.16, 0.92, -0.3), (0.16, 0.92, -0.3), 0.022, 0.022, 5); m.limb((0, 0.92, -0.3), (0, 0.12, -0.85), 0.03, 0.03, 5)
    m.use(col=RED, smooth=0).box(-0.22, 0.22, 0.03, 0.16, -1.15, -0.7, skip='b', cell=0)
    # THE MARSHAL WITH THE CHEQUERED FLAG (flag.js): the body, and an upper arm and a forearm of their own (each lies
    # along +y from its joint), which the game swings from the shoulder and bends at the elbow
    body(fig('marshal'), pose(pelvis=(0, 0.95, 0), knL=(-0.12, 0.5, -0.02), anL=(-0.15, 0.09, 0.02), toeL=(-0.17, 0.05, -0.16), knR=(0.12, 0.5, -0.02), anR=(0.15, 0.09, 0.02), toeR=(0.17, 0.05, -0.16)), MARSHAL, 'helmet', arms=False, d=near)
    n = (6, 5)[near]
    n = (8, 6)[near]
    m = fig('armUpper'); m.use(col=MARSHAL, smooth=1).ball((0, 0, 0), 0.08, 0.08, 0.08, n, 4); m.limb((0, 0, 0), (0, 0.3, 0), 0.076, 0.062, n, cap_b=True); m.use(smooth=0)
    m = fig('armFore'); m.use(col=MARSHAL, smooth=1).ball((0, 0, 0), 0.064, 0.064, 0.064, n, 4); m.limb((0, 0, 0), (0, 0.24, 0), 0.062, 0.052, n); m.use(col=GLOVE).ball((0, 0.29, 0), 0.058, 0.075, 0.058, n, 4); m.use(smooth=0)
    return out


# =====================================================================
#  THE GRANDSTAND
# =====================================================================
def row_y(r): return FRONT + (r + 1) * RISE     # the height of row r's step (r = 0 at the front)


def stand_rows(q, r0, r1, name):
    """Rows r0 to r1 - 1 of the terraces: the steps, the seats, the stairs in the aisles, and (with row 0) the front wall."""
    m = Model(name, q, rows=r1 - r0)
    for r in range(r0, r1):
        y, z = row_y(r), r * TREAD
        m.use(col=CONCRETE).poly([(-5, y, z), (5, y, z), (5, y, z + TREAD), (-5, y, z + TREAD)], normal=(0, 1, 0))
        if r > 0:
            # the riser: plain concrete, or (Low, which has no seats) painted in the seats' colour
            if q == 2:
                m.use(col=0xffffff, tint=1).poly([(-5 + AISLE, y - RISE, z), (5 - AISLE, y - RISE, z), (5 - AISLE, y, z), (-5 + AISLE, y, z)], normal=(0, 0, -1)); m.use(tint=0)
                for x0, x1 in ((-5, -5 + AISLE), (5 - AISLE, 5)): m.use(col=CONCRETE_D).poly([(x0, y - RISE, z), (x1, y - RISE, z), (x1, y, z), (x0, y, z)], normal=(0, 0, -1), cell=0)
            else: m.use(col=CONCRETE_D).poly([(-5, y - RISE, z), (5, y - RISE, z), (5, y, z), (-5, y, z)], normal=(0, 0, -1))
        # the seats: a bench and its back, in the stand's own colours (the crowd is stood on them by the game)
        if q < 2:
            m.use(col=0xffffff, tint=1)
            x0, x1 = -5 + AISLE + 0.05, 5 - AISLE - 0.05
            if q == 0:
                m.box(x0, x1, y, y + 0.4, z + 0.3, z + 0.7, skip='bk'); m.box(x0, x1, y + 0.4, y + 0.82, z + 0.62, z + 0.72, skip='b')
            else: m.box(x0, x1, y, y + 0.72, z + 0.5, z + 0.72, skip='bk')
            m.use(tint=0)
            # a half step in each aisle, with a yellow edge
            if r > 0:
                for a0, a1 in ((-5, -5 + AISLE), (5 - AISLE, 5)):
                    m.use(col=CONCRETE).poly([(a0, y - RISE / 2, z - 0.4), (a1, y - RISE / 2, z - 0.4), (a1, y - RISE / 2, z), (a0, y - RISE / 2, z)], normal=(0, 1, 0), cell=0)
                    m.use(col=YELLOW if q == 0 else CONCRETE_D).poly([(a0, y - RISE, z - 0.4), (a1, y - RISE, z - 0.4), (a1, y - RISE / 2, z - 0.4), (a0, y - RISE / 2, z - 0.4)], normal=(0, 0, -1), cell=0)
    if r0 == 0:
        # the front wall: a dark foot, pale concrete, a band in the roof's colour along its top, and a rail
        y1 = row_y(0)
        m.use(col=CONCRETE_D).box(-5, 5, 0, 0.35, -0.3, 0, skip='blrk')
        m.use(col=CONCRETE_L).box(-5, 5, 0.35, y1 - 0.34, -0.25, 0, skip='blrkt')
        m.use(col='roof').box(-5, 5, y1 - 0.34, y1, -0.28, 0, skip='blrk')
        m.use(col=CONCRETE).poly([(-5, 0.35, -0.3), (5, 0.35, -0.3), (5, 0.35, -0.25), (-5, 0.35, -0.25)], normal=(0, 1, 0), cell=0)
        m.use(col=STEEL_L)
        if q < 2:
            m.beam((-5, y1 + 0.95, -0.14), (5, y1 + 0.95, -0.14), 0.07, skip='')
            if q == 0: m.beam((-5, y1 + 0.5, -0.14), (5, y1 + 0.5, -0.14), 0.05)
            for x in ((-5, -2.5, 0, 2.5) if q == 0 else (-5, 0)): m.box(x - 0.035, x + 0.035, y1, y1 + 0.95, -0.175, -0.105, skip='bt')
    return m


# the top is made for a ten-row stand; a seven-row stand has it three steps lower and nearer (it slides down the slope)
TOP_R = 10
BACK = TOP_R * TREAD            # where the top row's step ends
WALK = 1.4                      # the walkway behind the top row
WALL_T = 0.25
ROOF_BACK, ROOF_FRONT = (BACK + WALK + 0.75, row_y(TOP_R - 1) + 3.85), (-5.0, row_y(TOP_R - 1) + 5.6)   # the roof's edges (z, y): it rises towards the track


def roof_y(z): (z0, y0), (z1, y1) = ROOF_BACK, ROOF_FRONT; return y0 + (y1 - y0) * (z - z0) / (z1 - z0)


def stand_frame(m, x):
    """One steel frame: a column behind the back wall and a long arm reaching out over the crowd to hold the roof."""
    q = m.q; zc = BACK + WALK + WALL_T + 0.25; top = roof_y(zc) - 0.12
    m.use(col=STEEL, cast=0)
    m.box(x - 0.18, x + 0.18, -1.3, top, zc - 0.25, zc + 0.25, skip='b')
    tip_z = ROOF_FRONT[0] + 0.35; root_lo = top - 2.5
    lo = lambda z: root_lo + (roof_y(tip_z) - 0.42 - root_lo) * (zc - z) / (zc - tip_z)       # the arm's bottom edge: deep at the column, slim at the tip
    hi = lambda z: roof_y(z) - 0.2
    if q == 2:
        m.prism_x([(zc, root_lo), (tip_z, lo(tip_z)), (tip_z, hi(tip_z)), (zc, hi(zc))], x - 0.09, x + 0.09, cell=0)
        return
    m.beam((x, hi(zc), zc), (x, hi(tip_z), tip_z), 0.2, 0.2); m.beam((x, root_lo, zc), (x, lo(tip_z), tip_z), 0.2, 0.2)
    n = 6 if q == 0 else 3
    for k in range(1, n + 1):
        z = zc + (tip_z - zc) * k / n
        m.beam((x, lo(z), z), (x, hi(z), z), 0.11, 0.11)
        if q == 0:
            zp = zc + (tip_z - zc) * (k - 1) / n
            m.beam((x, lo(zp), zp), (x, hi(z), z), 0.09, 0.09)
    m.use(col=STEEL_D).box(x - 0.3, x + 0.3, top - 2.75, top - 2.45, zc - 0.34, zc + 0.3, skip='')      # the plate where the arm meets the column


def stand_top(q, name='standTop', frame_only=False):
    m = Model(name, q, rows=TOP_R, drop=[3 * RISE, 3 * TREAD])
    if frame_only: stand_frame(m, -5.0); return m
    y_top = row_y(TOP_R - 1); zb = BACK + WALK
    # the walkway behind the top row, and the back wall (pale panels over concrete, with a band in the roof's colour)
    m.use(col=CONCRETE).poly([(-5, y_top, BACK), (5, y_top, BACK), (5, y_top, zb), (-5, y_top, zb)], normal=(0, 1, 0))
    wall_top = y_top + 2.5
    for k in range(4): m.use(col=(PANEL, 0xcfd3d8)[k % 2]).poly([(-5 + k * 2.5, y_top, zb), (-2.5 + k * 2.5, y_top, zb), (-2.5 + k * 2.5, wall_top, zb), (-5 + k * 2.5, wall_top, zb)], normal=(0, 0, -1))
    m.use(col=CONCRETE_L).poly([(-5, wall_top, zb), (5, wall_top, zb), (5, wall_top, zb + WALL_T), (-5, wall_top, zb + WALL_T)], normal=(0, 1, 0), cell=0)
    zo = zb + WALL_T
    m.use(col=CONCRETE).poly([(-5, -1.3, zo), (5, -1.3, zo), (5, 3.4, zo), (-5, 3.4, zo)], normal=(0, 0, 1))
    m.use(col='roof').poly([(-5, 3.4, zo), (5, 3.4, zo), (5, 4.3, zo), (-5, 4.3, zo)], normal=(0, 0, 1))
    m.use(col=PANEL).poly([(-5, 4.3, zo), (5, 4.3, zo), (5, wall_top, zo), (-5, wall_top, zo)], normal=(0, 0, 1))
    if q == 0:
        m.use(col=CONCRETE_L)
        for x in (-3.75, -1.25, 1.25, 3.75): m.box(x - 0.09, x + 0.09, 4.3, wall_top, zo, zo + 0.1, skip='bk')
        m.use(col=STEEL_D).box(-0.9, 0.9, 0, 2.3, zo, zo + 0.06, skip='bk')          # a pair of doors at the back
        m.use(col=STEEL_L).box(-1.2, 1.2, 2.5, 2.62, zo, zo + 0.9, skip='k')
    stand_frame(m, -5.0)
    # the roof: a thin sheet in the stand's colour (snow settles on it, and it is what casts the stand's shadow), pale underneath
    (zr0, yr0), (zr1, yr1) = ROOF_BACK, ROOF_FRONT
    m.use(col='roof', snow=1, cast=1).poly([(-5, yr0, zr0), (5, yr0, zr0), (5, yr1, zr1), (-5, yr1, zr1)], normal=(0, 1, 0))
    m.use(snow=0).poly([(-5, yr0 - 0.14, zr0), (5, yr0 - 0.14, zr0), (5, yr0, zr0), (-5, yr0, zr0)], normal=(0, 0, 1), cell=0)
    m.box(-5, 5, yr1 - 0.62, yr1 + 0.1, zr1 - 0.16, zr1, skip='lrk')                                     # the board along the roof's front edge
    m.use(col=WHITE).box(-5, 5, yr1 - 0.5, yr1 - 0.34, zr1 - 0.18, zr1 - 0.16, skip='lrkbt')
    m.use(cast=0, col='roof', dim=0.62, sky=1, floor=0.0).poly([(-5, yr0 - 0.14, zr0), (5, yr0 - 0.14, zr0), (5, yr1 - 0.14, zr1), (-5, yr1 - 0.14, zr1)], normal=(0, -1, 0))
    m.use(sky=0, floor=0.0, dim=1.0)
    m.use(col=WHITE).poly([(-5, yr1 - 0.62, zr1), (5, yr1 - 0.62, zr1), (5, yr1 - 0.14, zr1), (-5, yr1 - 0.14, zr1)], normal=(0, 0, 1), cell=0)
    if q < 2:                                                                                             # the rails the roof sheets sit on
        m.use(col=STEEL)
        n = 7 if q == 0 else 3
        for k in range(n):
            z = zr0 - 0.6 + (zr1 + 1.0 - (zr0 - 0.6)) * k / (n - 1)
            m.beam((-5, roof_y(z) - 0.22, z), (5, roof_y(z) - 0.22, z), 0.1, 0.16, skip='t')
    # floodlights under the roof's front edge: they shine at night
    zl = zr1 + 1.1; yl = roof_y(zl) - 0.3
    if q < 2:
        m.use(col=STEEL_D).beam((-5, yl, zl), (5, yl, zl), 0.08, 0.08)
        for x in ((-3.75, -1.25, 1.25, 3.75) if q == 0 else (-2.5, 2.5)):
            m.use(col=STEEL_D, lit=0).box(x - 0.32, x + 0.32, yl - 0.36, yl - 0.04, zl - 0.2, zl + 0.26, skip='b')
            m.use(col=0xf4f6f8, lit=FLOOD).poly([(x - 0.3, yl - 0.36, zl - 0.2), (x + 0.3, yl - 0.36, zl - 0.2), (x + 0.3, yl - 0.36, zl + 0.26), (x - 0.3, yl - 0.36, zl + 0.26)], normal=(0, -1, 0), cell=0)
    else:
        m.use(col=0xf4f6f8, lit=FLOOD).box(-4.5, 4.5, yl - 0.2, yl - 0.05, zl - 0.15, zl + 0.15, skip='t', cell=0)
    m.use(lit=0)
    if m.rich:
        # thin rods crossing under the roof from frame to frame, a loudspeaker hung from the roof, and a rail down the aisle
        m.use(col=STEEL)
        za, zb2 = zr0 - 2.0, zr1 + 4.0
        m.beam((-5, roof_y(za) - 0.3, za), (5, roof_y(zb2) - 0.3, zb2), 0.05, 0.05); m.beam((5, roof_y(za) - 0.3, za), (-5, roof_y(zb2) - 0.3, zb2), 0.05, 0.05)
        zs = 3.0; ys = roof_y(zs) - 0.25
        m.use(col=STEEL_D).beam((0, ys, zs), (0, ys - 0.7, zs), 0.05, 0.05); m.box(-0.45, 0.45, ys - 1.15, ys - 0.7, zs - 0.25, zs + 0.2, cell=0)
        m.use(col=STEEL_L)
        for k in range(0, TOP_R, 3):
            z0, z1 = k * TREAD + 0.3, min(TOP_R, k + 2) * TREAD + 0.3; y0, y1 = row_y(k) + 0.9, row_y(min(TOP_R, k + 2)) + 0.9
            m.beam((-5, y0, z0), (-5, y1, z1), 0.05, 0.05)
            for zz, yy in ((z0, y0), (z1, y1)): m.beam((-5, yy - 0.9, zz), (-5, yy, zz), 0.045, 0.045)
    # a flag on a pole at the back of the roof (each section's flag gets a colour of its own)
    if q < 2:
        zf = zr0 - 0.3; yf = roof_y(zf)
        m.use(col=STEEL_L).beam((0, yf, zf), (0, yf + 3.4, zf), 0.07, 0.07)
        m.use(col=0xffffff, tint=1).box(0.04, 1.75, yf + 2.3, yf + 3.35, zf - 0.015, zf + 0.015, skip='l', cell=0)
        m.use(tint=0)
    return m


def stand_end(q, rows, name):
    """The wall that closes the left end of a stand (the game flips a copy for the right end)."""
    m = Model(name, q, rows=rows)
    top = row_y(rows - 1); zb = rows * TREAD + WALK + WALL_T
    g = 1.05                                                         # how far the wall stands above the steps
    prof = [(-0.3, 0), (-0.3, row_y(0) + g), (rows * TREAD - TREAD, top + g), (zb - WALL_T, top + g), (zb - WALL_T, top + 2.5), (zb, top + 2.5), (zb, 0)]
    m.use(col=CONCRETE_L).prism_x(prof, -5.3, -5.0, caps='lr', cell=0, skip=(6,))
    if q < 2:
        # a stripe in the roof's colour up the outside, following the steps
        m.use(col='roof').prism_x([(-0.3, row_y(0) + g - 1.5), (-0.3, row_y(0) + g - 0.7), (rows * TREAD - TREAD, top + g - 0.7), (rows * TREAD - TREAD, top + g - 1.5)], -5.34, -5.3, caps='l', cell=0, skip=(1, 3))
        m.use(col=CONCRETE_D).box(-5.36, -5.3, 0, 0.5, -0.3, zb, skip='rb', cell=0)
    return m


# =====================================================================
#  THE PIT BUILDING
# =====================================================================
PIT_D = 14.0            # how deep the building is
G_H, G_HEAD = 3.9, 5.0  # the garage doors' height; the top of the band over them (the first floor's level)
TERRACE = 8.6                # the roof terrace's level
BAYZ = -0.9             # the first floor's glass front stands this far out over the pit lane
G_DEEP = 9.0            # how deep a garage is
CAN_FRONT, CAN_BACK = (-4.6, 11.75), (6.2, 11.05)    # the canopy over the terrace (z, y): front edge, back edge


def can_y(z): (z0, y0), (z1, y1) = CAN_BACK, CAN_FRONT; return y0 + (y1 - y0) * (z - z0) / (z1 - z0)


def tyre_stack(m, x, z, n=4, r=0.34, wdt=0.36):
    q = m.q
    if q == 2: m.use(col=RUBBER).box(x - r, x + r, 0.02, 0.02 + n * wdt, z - r, z + r, skip='b', cell=0); return
    for k in range(n):
        y = 0.02 + k * wdt
        m.use(col=RUBBER).tube((x, y, z), (x, y + wdt - 0.02, z), r, 10 if q == 0 else 6)
        if k == n - 1: m.poly([(x + math.cos(a * math.pi / 5) * r, y + wdt - 0.02, z + math.sin(a * math.pi / 5) * r) for a in range(10)] if q == 0 else [(x + math.cos(a * math.pi / 3) * r, y + wdt - 0.02, z + math.sin(a * math.pi / 3) * r) for a in range(6)], normal=(0, 1, 0), cell=0)
        if q == 0: m.use(col=(YELLOW, 0xf2f2f2, RED)[k % 3]).box(x - 0.12, x + 0.12, y + 0.1, y + wdt - 0.12, z - r - 0.012, z - r + 0.02, skip='k', cell=0)     # the coloured stripe on each tyre's wall


def garage(m, x0, x1, kind):
    """One garage, from pillar to pillar: its inside, and what is in it. kind: 'tyres', 'wing', 'screens' or 'shut'."""
    q = m.q; xm = (x0 + x1) / 2
    if kind == 'shut':
        # the roller door is down: ribbed steel, with a dark gap at its foot
        m.use(col=0xa9b0ba, floor=0.0)
        if q == 0:
            for k in range(8):
                y0, y1 = 0.25 + k * (G_H - 0.25) / 8, 0.25 + (k + 1) * (G_H - 0.25) / 8
                m.use(col=0xa9b0ba if k % 2 else 0x979eaa).poly([(x0, y0, 0.12), (x1, y0, 0.12), (x1, y1, 0.12), (x0, y1, 0.12)], normal=(0, 0, -1), cell=0)
        else: m.poly([(x0, 0.25, 0.12), (x1, 0.25, 0.12), (x1, G_H, 0.12), (x0, G_H, 0.12)], normal=(0, 0, -1))
        m.use(col=STEEL_D).poly([(x0, 0, 0.12), (x1, 0, 0.12), (x1, 0.25, 0.12), (x0, 0.25, 0.12)], normal=(0, 0, -1), cell=0)
        return
    # the room: white walls and ceiling, a pale shiny floor with a line in the team's colour; lit from its own lamps
    # (so its soft shadows never go really dark, and at night it glows a little)
    c = (xm, 2, G_DEEP / 2)
    IN = 0.26                    # (the darkest the room's soft shadows go: its lamps keep the far corners from going black)
    for y0, y1, col in ((0, 1.05, 0x8d939c), (1.05, 1.13, 0x5d636c), (1.13, 4.6, 0xc6cad0)):          # a darker foot to the walls, a rail, pale panels above
        m.use(col=col, floor=IN, lit=DIM); cl = None if y1 > 2 else 3.0
        m.poly([(x0, y0, G_DEEP), (x1, y0, G_DEEP), (x1, y1, G_DEEP), (x0, y1, G_DEEP)], normal=(0, 0, -1), cell=cl)          # (each faces into the room)
        m.poly([(x0, y0, 0.3), (x0, y0, G_DEEP), (x0, y1, G_DEEP), (x0, y1, 0.3)], normal=(1, 0, 0), cell=cl)
        m.poly([(x1, y0, 0.3), (x1, y0, G_DEEP), (x1, y1, G_DEEP), (x1, y1, 0.3)], normal=(-1, 0, 0), cell=cl)
    m.use(col=0xb9bdc3).poly([(x0, 4.6, 0.3), (x1, 4.6, 0.3), (x1, 4.6, G_DEEP), (x0, 4.6, G_DEEP)], normal=(0, -1, 0))
    m.use(col=0x767b84).poly([(x0, 0.02, -0.02), (x1, 0.02, -0.02), (x1, 0.02, G_DEEP), (x0, 0.02, G_DEEP)], normal=(0, 1, 0))
    if q < 2:        # the joints between the wall panels
        m.use(col=0x9aa0a8)
        for z in (2.5, 4.7, 6.9):
            for x, nx in ((x0 + 0.012, 1), (x1 - 0.012, -1)): m.poly([(x, 1.13, z - 0.03), (x, 1.13, z + 0.03), (x, 4.6, z + 0.03), (x, 4.6, z - 0.03)], normal=(nx, 0, 0), cell=0)
    # the apron outside the door: a pale slab with the team's lines, where the room's light falls at night
    AP = 3.4
    m.use(col=0x8f939a, floor=0.0, lit=SPILL, fade=AP).poly([(x0 - 0.15, 0.03, -AP), (x1 + 0.15, 0.03, -AP), (x1 + 0.15, 0.03, -0.02), (x0 - 0.15, 0.03, -0.02)], normal=(0, 1, 0), cell=1.75)
    m.use(col=0xffffff, tint=1)
    for xa, xb in ((x0 - 0.1, x0 + 0.02), (x1 - 0.02, x1 + 0.1)): m.poly([(xa, 0.036, -AP + 0.1), (xb, 0.036, -AP + 0.1), (xb, 0.036, -0.05), (xa, 0.036, -0.05)], normal=(0, 1, 0), cell=0)
    m.poly([(x0 - 0.1, 0.036, -AP + 0.1), (x1 + 0.1, 0.036, -AP + 0.1), (x1 + 0.1, 0.036, -AP + 0.22), (x0 - 0.1, 0.036, -AP + 0.22)], normal=(0, 1, 0), cell=0)
    m.use(tint=0, fade=0, lit=0, floor=IN)         # (what stands in the room does not glow: at night it shows dark against the lit walls)
    if q < 2:
        m.use(col=0xffffff, tint=1)
        for xa, xb in ((x0 + 0.35, x0 + 0.5), (x1 - 0.5, x1 - 0.35)): m.poly([(xa, 0.03, 0.4), (xb, 0.03, 0.4), (xb, 0.03, G_DEEP - 1.6), (xa, 0.03, G_DEEP - 1.6)], normal=(0, 1, 0), cell=0)
        m.use(tint=0)
    # a band in the team's colour round the walls, and the lamps along the ceiling
    m.use(col=0xffffff, tint=1).poly([(x0, 2.9, G_DEEP - 0.02), (x1, 2.9, G_DEEP - 0.02), (x1, 3.5, G_DEEP - 0.02), (x0, 3.5, G_DEEP - 0.02)], normal=(0, 0, -1), cell=0)
    m.use(tint=0, lit=0, floor=0.0, mat='lamp', col=0xffffff)
    for x in ((xm - 1.1, xm + 1.1) if q < 2 else (xm,)): m.box(x - 0.09, x + 0.09, 4.5, 4.58, 1.2, G_DEEP - 1.0, skip='t', cell=0)
    m.use(mat='matte', floor=IN + 0.1, lit=0)
    # tool chests in the team's colour along the back wall, with a dark worktop
    n = 3 if q == 0 else 2 if q == 1 else 1; span = (x1 - x0) - 1.0
    for k in range(n):
        a = x0 + 0.5 + span * k / n + 0.06; b = x0 + 0.5 + span * (k + 1) / n - 0.06
        m.use(col=0xffffff, tint=1).box(a, b, 0.02, 1.0, G_DEEP - 0.75, G_DEEP - 0.05, skip='bk', cell=0)
        m.use(tint=0, col=STEEL_D).box(a - 0.03, b + 0.03, 1.0, 1.06, G_DEEP - 0.8, G_DEEP - 0.05, skip='bk', cell=0)
        if q == 0:
            for j in range(3): m.use(col=STEEL_L).box(a + 0.15, b - 0.15, 0.22 + j * 0.27, 0.25 + j * 0.27, G_DEEP - 0.77, G_DEEP - 0.75, skip='k', cell=0)   # drawer handles
    if kind in ('tyres', 'screens'):
        # a racing car under its cover in the team's colour, on stands, nose towards the pit lane
        cx = xm + (0.25 if kind == 'tyres' else -0.5)
        secs = [(0.9, 0.34, 0.2), (1.6, 0.42, 0.34), (2.7, 0.78, 0.5), (3.6, 0.95, 0.62), (4.7, 0.95, 0.6), (5.6, 0.8, 0.82), (6.1, 0.72, 0.8)]     # (z, half-width, height)
        if q > 0: secs = [secs[0], secs[2], secs[4], secs[6]]
        m.use(col=0xffffff, tint=1)
        for (za, wa, ha), (zb2, wb, hb) in zip(secs, secs[1:]):
            m.poly([(cx - wa * 0.55, 0.3 + ha, za), (cx + wa * 0.55, 0.3 + ha, za), (cx + wb * 0.55, 0.3 + hb, zb2), (cx - wb * 0.55, 0.3 + hb, zb2)], normal=(0, 1, 0), cell=0)
            for sgn in (-1, 1):
                m.poly([(cx + sgn * wa * 0.55, 0.3 + ha, za), (cx + sgn * wa, 0.22, za), (cx + sgn * wb, 0.22, zb2), (cx + sgn * wb * 0.55, 0.3 + hb, zb2)], normal=(sgn, 0.3, 0), cell=0)
        (za, wa, ha), (zb2, wb, hb) = secs[0], secs[-1]
        m.poly([(cx - wa, 0.22, za), (cx + wa, 0.22, za), (cx + wa * 0.55, 0.3 + ha, za), (cx - wa * 0.55, 0.3 + ha, za)], normal=(0, 0, -1), cell=0)
        m.poly([(cx - wb, 0.22, zb2), (cx + wb, 0.22, zb2), (cx + wb * 0.55, 0.3 + hb, zb2), (cx - wb * 0.55, 0.3 + hb, zb2)], normal=(0, 0, 1), cell=0)
        m.use(tint=0, col=STEEL_D)
        for z in (1.7, 5.2): m.box(cx - 0.5, cx + 0.5, 0.02, 0.22, z - 0.12, z + 0.12, skip='b', cell=0)      # the stands it sits on
    if Model.LEVEL < 2 and kind != 'shut':       # mechanics in the team's colour
        person(m, x0 + 1.0, 0.02, 3.4, 2, 'team')
    if kind == 'tyres':
        for k in range(3 if q < 2 else 2): tyre_stack(m, x0 + 0.62, G_DEEP - 1.6 - k * 0.85, 4 if k != 1 else 3)
        if q < 2: tyre_stack(m, x1 - 0.62, G_DEEP - 1.6, 4); tyre_stack(m, x1 - 0.62, G_DEEP - 2.45, 2)
        if q == 0:      # a trolley jack and an air bottle by the door
            m.use(col=RED).box(x1 - 1.15, x1 - 0.55, 0.02, 0.3, 1.6, 2.9, skip='b', cell=0); m.use(col=STEEL_L).tube((x1 - 0.85, 0.3, 2.2), (x1 - 0.85, 1.25, 1.2), 0.035, 6)
            m.use(col=0x2a6fb5).tube((x0 + 0.6, 0.02, 2.0), (x0 + 0.6, 1.3, 2.0), 0.16, 8, caps=True)
    if kind == 'wing':
        # spare front wings on trestles (in the team's colour), and a stack of tyres
        for k, z in enumerate((G_DEEP - 2.2, G_DEEP - 3.4) if q < 2 else (G_DEEP - 2.2,)):
            m.use(col=STEEL_L)
            if q == 0:
                for x in (x0 + 0.5, x0 + 1.9): m.beam((x, 0.02, z), (x, 0.95, z), 0.05, 0.05)
            m.use(col=0xffffff, tint=1).box(x0 + 0.35, x0 + 2.1, 0.95, 1.03, z - 0.3, z + 0.3, cell=0)
            m.use(tint=0, col=RUBBER).box(x0 + 0.35, x0 + 0.42, 0.95, 1.25, z - 0.32, z + 0.32, cell=0)
            m.box(x0 + 2.03, x0 + 2.1, 0.95, 1.25, z - 0.32, z + 0.32, cell=0)
        tyre_stack(m, x1 - 0.62, G_DEEP - 1.6, 4)
        if q < 2: tyre_stack(m, x1 - 0.62, G_DEEP - 2.45, 4); tyre_stack(m, x1 - 0.62, G_DEEP - 3.3, 2)
    if kind == 'screens':
        # a wall of screens on one side (they shine at night), a desk under them, and tyres
        m.use(col=STEEL_D).box(x1 - 0.14, x1, 1.3, 3.0, 2.6, 6.6, skip='r', cell=0)
        m.use(col=0x6fb6e8, lit=SCREEN)
        cols = 4 if q == 0 else 2
        for k in range(cols):
            a = 2.75 + k * 3.7 / cols; b = a + 3.7 / cols - 0.12
            for y0, y1 in ((1.45, 2.1), (2.2, 2.85)): m.poly([(x1 - 0.15, y0, a), (x1 - 0.15, y0, b), (x1 - 0.15, y1, b), (x1 - 0.15, y1, a)], normal=(-1, 0, 0), cell=0)
        m.use(lit=DIM, col=STEEL_D).box(x1 - 0.8, x1, 0.02, 0.95, 2.6, 6.6, skip='rb', cell=0)
        tyre_stack(m, x0 + 0.62, G_DEEP - 1.6, 4)
        if q < 2: tyre_stack(m, x0 + 0.62, G_DEEP - 2.45, 4); tyre_stack(m, x0 + 0.62, G_DEEP - 3.3, 3)
    # the boom over the car, with its air lines hanging down
    if q < 2:
        m.use(col=STEEL_D).beam((xm, 4.25, 0.5), (xm, 4.25, 5.6), 0.14, 0.14, caps=True)
        m.use(col=0xffffff, tint=1).box(xm - 0.5, xm + 0.5, 4.0, 4.2, 0.6, 1.2, cell=0)
        m.use(tint=0)
        if q == 0:
            for dx, z in ((-0.9, 1.4), (0.9, 1.4), (-0.9, 4.6), (0.9, 4.6)):
                m.use(col=STEEL_D).beam((xm, 4.25, z), (xm + dx, 4.25, z), 0.07, 0.07)
                m.use(col=YELLOW).beam((xm + dx, 4.25, z), (xm + dx, 2.6, z), 0.04, 0.04)
    m.use(lit=0, floor=0.0)


GARAGES = ('tyres', 'wing', 'screens', 'shut')      # what a garage can hold (each is a section of its own, made for a door centred on x = 0)
DOOR = 2.2                                          # half a garage door's width; the doors' middles are 2.5 m either side of the section's middle
LIT_PANES = (1, 0, 1, 1, 0, 0, 1, 0)                # which of the first floor's windows are lit at night


def garage_model(q, kind):
    m = Model('garage' + kind.capitalize(), q); garage(m, -DOOR, DOOR, kind); return m


def pit_frame(m, x):
    """The slim steel posts that hold the canopy over the terrace."""
    q = m.q; m.use(col=STEEL_L, cast=0)
    n = 8 if q == 0 else 5 if q == 1 else 4
    for z0, z1 in ((4.6, 5.7), (4.6, -2.4)):
        m.tube((x, TERRACE + 0.05, z0), (x, can_y(z1) - 0.2, z1), 0.085, n)
    m.use(col=STEEL).beam((x, can_y(CAN_BACK[0]) - 0.19, CAN_BACK[0]), (x, can_y(CAN_FRONT[0] + 0.3) - 0.19, CAN_FRONT[0] + 0.3), 0.14, 0.22)


def pit_section(q):
    """A pit building's section without its two garages' insides (those are sections of their own: see garage_model)."""
    m = Model('pitShell', q, depth=PIT_D); kind = 'a'
    doors = ((-4.7, -0.3), (0.3, 4.7))
    # ---- the ground floor: pillars, the garages, and the band over the doors in the team's colour ----
    for x0, x1 in ((-5, -4.7), (-0.3, 0.3), (4.7, 5)):
        ends = ('l' if x0 == -5 else '') + ('r' if x1 == 5 else '')
        m.use(col=0x6f747c, cast=1).box(x0, x1, 0, 0.45, -0.02, 0.3, skip='bt' + ends, cell=0)                 # the pillar's dark foot
        m.use(col=0xe7e5df).box(x0, x1, 0.45, G_H, 0, 0.3, skip='bt' + ends, cell=1.2)
    m.use(cast=0)
    m.use(col=STEEL_D).box(-5, 5, G_H, G_H + 0.32, -0.04, 0.3, skip='lrtk', cell=0)                 # the roller doors' housing
    m.use(col=0xffffff, tint=1).box(-5, 5, G_H + 0.32, G_HEAD - 0.12, -0.08, 0.3, skip='lrkb')        # the team's band
    m.use(tint=0, col=STEEL_D).poly([(-5, G_H + 0.32, -0.08), (5, G_H + 0.32, -0.08), (5, G_H + 0.32, -0.04), (-5, G_H + 0.32, -0.04)], normal=(0, -1, 0), cell=0)
    if q < 2:
        for x0, x1 in doors:                                                                         # a white plate over each door (where a garage's number goes) and a little lamp
            xm = (x0 + x1) / 2
            m.use(col=WHITE).box(xm - 0.8, xm + 0.8, G_H + 0.4, G_HEAD - 0.2, -0.11, -0.08, skip='k', cell=0)
            if q == 0: m.use(col=0xf4f6f8, lit=FLOOD).box(x0 + 0.25, x0 + 0.6, G_H + 0.5, G_H + 0.62, -0.13, -0.08, skip='k', cell=0); m.use(lit=0)
    # ---- the balcony over the pit lane, and the first floor's wall of glass behind it ----
    m.use(col=CONCRETE_L, cast=1).box(-5, 5, G_HEAD - 0.12, G_HEAD + 0.06, -2.3, 0.3, skip='lrkb')
    m.use(cast=0, sky=1, floor=0.0, col=CONCRETE).poly([(-5, G_HEAD - 0.12, -2.3), (5, G_HEAD - 0.12, -2.3), (5, G_HEAD - 0.12, -0.08), (-5, G_HEAD - 0.12, -0.08)], normal=(0, -1, 0))
    m.use(sky=0, floor=0.0)
    m.use(cast=0, col=STEEL_L)
    if q == 2: m.use(col=WHITE).box(-5, 5, G_HEAD + 0.06, G_HEAD + 1.0, -2.3, -2.22, skip='lrb')
    else:
        m.beam((-5, G_HEAD + 1.08, -2.24), (5, G_HEAD + 1.08, -2.24), 0.07, 0.07)
        for x in ((-5, -2.5, 0, 2.5) if q == 0 else (-5, 0)): m.box(x - 0.035, x + 0.035, G_HEAD + 0.06, G_HEAD + 1.08, -2.275, -2.205, skip='bt', cell=0)
        # (glass panels under the rail: a pale blue-grey)
        m.use(mat='gloss', col=0xa9c0d2).poly([(-5, G_HEAD + 0.16, -2.24), (5, G_HEAD + 0.16, -2.24), (5, G_HEAD + 0.98, -2.24), (-5, G_HEAD + 0.98, -2.24)], normal=(0, 0, -1), cell=5)
        m.use(mat='matte')
    m.use(col=0xe7e5df, cast=1).box(-5, 5, G_HEAD + 0.06, G_HEAD + 0.5, BAYZ, 0.3, skip='lrkb')         # the sill
    m.box(-5, 5, 8.05, TERRACE, BAYZ, 0.3, skip='lrkt')                                                   # the head
    m.use(cast=0, mat='gloss')
    panes = LIT_PANES
    if q == 2:
        for k in range(2): m.use(col=GLASS, lit=WARM if k == (kind != 'b') else 0).poly([(-5 + k * 5, G_HEAD + 0.5, BAYZ + 0.03), (k * 5, G_HEAD + 0.5, BAYZ + 0.03), (k * 5, 8.05, BAYZ + 0.03), (-5 + k * 5, 8.05, BAYZ + 0.03)], normal=(0, 0, -1), cell=0)
    else:
        for k in range(8):
            x0 = -5 + k * 1.25
            m.use(col=GLASS if (k + (kind == 'c')) % 3 else GLASS_L, lit=WARM if panes[k] else 0).poly([(x0, G_HEAD + 0.5, BAYZ + 0.03), (x0 + 1.25, G_HEAD + 0.5, BAYZ + 0.03), (x0 + 1.25, 8.05, BAYZ + 0.03), (x0, 8.05, BAYZ + 0.03)], normal=(0, 0, -1), cell=0)
        m.use(mat='matte', col=WHITE, lit=0)
        for k in (range(8) if q == 0 else (0, 2, 4, 6)): x = -5 + k * 1.25; m.box(x - 0.045, x + 0.045, G_HEAD + 0.5, 8.05, BAYZ - 0.03, BAYZ + 0.03, skip='btk', cell=0)
        if q == 0: m.box(-5, 5, 6.85, 6.93, BAYZ - 0.02, BAYZ + 0.03, skip='lrk', cell=0)
    m.use(mat='matte', lit=0)
    # ---- the roof terrace: its floor, a rail at the front, sunshades and planters ----
    m.use(col=0xa7abb1, cast=1, snow=1).poly([(-5, TERRACE, BAYZ), (5, TERRACE, BAYZ), (5, TERRACE, PIT_D), (-5, TERRACE, PIT_D)], normal=(0, 1, 0))
    m.use(snow=0, cast=0)
    if q == 2: m.use(col=WHITE).box(-5, 5, TERRACE, TERRACE + 0.9, BAYZ, BAYZ + 0.1, skip='lrb')
    else:
        m.use(col=STEEL_L).beam((-5, TERRACE + 1.05, BAYZ + 0.1), (5, TERRACE + 1.05, BAYZ + 0.1), 0.07, 0.07)
        for x in ((-5, -2.5, 0, 2.5) if q == 0 else (-5, 0)): m.box(x - 0.035, x + 0.035, TERRACE, TERRACE + 1.05, BAYZ + 0.065, BAYZ + 0.135, skip='bt', cell=0)
        m.use(mat='gloss', col=0xa9c0d2).poly([(-5, TERRACE + 0.1, BAYZ + 0.1), (5, TERRACE + 0.1, BAYZ + 0.1), (5, TERRACE + 0.95, BAYZ + 0.1), (-5, TERRACE + 0.95, BAYZ + 0.1)], normal=(0, 0, -1), cell=5)
        m.use(mat='matte')
        for k, x in enumerate((-2.6, 2.4) if q == 0 else (2.4,)):
            n = 8 if q == 0 else 6; z = 1.9 + k * 0.5
            m.use(col=STEEL_L).beam((x, TERRACE, z), (x, TERRACE + 2.35, z), 0.05, 0.05)
            m.use(col=0xffffff if (k + (kind == 'b')) % 2 else WHITE, tint=1 if (k + (kind == 'b')) % 2 else 0).tube((x, TERRACE + 2.05, z), (x, TERRACE + 2.6, z), 1.35, n, r2=0.0)
            m.use(tint=0)
        if q == 0:
            m.use(col=CONCRETE).box(-0.9, 0.9, TERRACE, TERRACE + 0.45, 3.4, 3.9, skip='b', cell=0); m.use(col=GREEN).box(-0.8, 0.8, TERRACE + 0.45, TERRACE + 0.8, 3.45, 3.85, skip='b', cell=0)
            m.use(col=TIMBER).box(-4.0, -1.6, TERRACE, TERRACE + 0.42, 3.0, 3.5, skip='b', cell=0)         # a bench
    if Model.LEVEL < 2:
        for k, (x, z) in enumerate(((-3.8, 0.2), (1.3, 0.25))): person(m, x, TERRACE, BAYZ + 0.5 + z, k + 1)
    # the back half of the roof: a low plant room and air units
    m.use(col=PANEL, cast=1).box(-5, 5, TERRACE, TERRACE + 1.5, 9.2, PIT_D, skip='lrb')
    m.use(cast=0)
    if q < 2:
        m.use(col=STEEL_L).box(-3.6, -1.8, TERRACE, TERRACE + 0.9, 7.2, 8.6, skip='b', cell=0); m.use(col=STEEL_D).box(-3.4, -2.0, TERRACE + 0.9, TERRACE + 0.94, 7.4, 8.4, skip='b', cell=0)
        if q == 0: m.use(col=STEEL_L).box(1.4, 3.6, TERRACE, TERRACE + 0.7, 7.4, 8.5, skip='b', cell=0); m.use(col=STEEL_D).box(1.6, 3.4, TERRACE + 0.7, TERRACE + 0.74, 7.6, 8.3, skip='b', cell=0)
    # ---- the canopy over the terrace and the pit lane: in the building's colour, pale underneath, on slim posts ----
    (zc0, yc0), (zc1, yc1) = CAN_BACK, CAN_FRONT
    m.use(col='roof', snow=1, cast=1).poly([(-5, yc0, zc0), (5, yc0, zc0), (5, yc1, zc1), (-5, yc1, zc1)], normal=(0, 1, 0))
    m.use(snow=0).box(-5, 5, yc1 - 0.34, yc1 + 0.06, zc1 - 0.12, zc1, skip='lrk', cell=5)
    m.poly([(-5, yc0 - 0.16, zc0), (5, yc0 - 0.16, zc0), (5, yc0, zc0), (-5, yc0, zc0)], normal=(0, 0, 1), cell=0)
    m.use(cast=0, col='roof', dim=0.7, sky=1, floor=0.0).poly([(-5, yc0 - 0.16, zc0), (5, yc0 - 0.16, zc0), (5, yc1 - 0.16, zc1), (-5, yc1 - 0.16, zc1)], normal=(0, -1, 0))
    m.use(sky=0, floor=0.0, dim=1.0)
    m.use(col=WHITE).poly([(-5, yc1 - 0.34, zc1), (5, yc1 - 0.34, zc1), (5, yc1 - 0.16, zc1), (-5, yc1 - 0.16, zc1)], normal=(0, 0, 1), cell=0)
    if q < 2:
        for x in ((-2.5, 2.5) if q == 0 else (0,)):                                              # lamps under the canopy
            z = -1.6; m.use(col=0xf4f6f8, lit=FLOOD).box(x - 0.45, x + 0.45, can_y(z) - 0.26, can_y(z) - 0.17, z - 0.12, z + 0.12, skip='t', cell=0)
        m.use(lit=0)
    if m.rich:      # a little flag on the canopy's front edge, in the team's colour
        m.use(col=STEEL_L).beam((0, yc1, zc1 + 0.1), (0, yc1 + 1.5, zc1 + 0.1), 0.05, 0.05)
        m.use(col=0xffffff, tint=1).box(0.03, 1.0, yc1 + 0.85, yc1 + 1.45, zc1 + 0.09, zc1 + 0.11, skip='l', cell=0); m.use(tint=0)
    pit_frame(m, -5.0)
    # ---- the back of the building (the paddock side): doors, a strip of windows, a band in the team's colour ----
    m.use(col=0x6f747c, cast=1).poly([(-5, 0, PIT_D), (5, 0, PIT_D), (5, 0.5, PIT_D), (-5, 0.5, PIT_D)], normal=(0, 0, 1), cell=0)
    for k in range(4):
        m.use(col=(0xe7e5df, 0xdad8d1)[k % 2]).poly([(-5 + k * 2.5, 0.5, PIT_D), (-2.5 + k * 2.5, 0.5, PIT_D), (-2.5 + k * 2.5, TERRACE, PIT_D), (-5 + k * 2.5, TERRACE, PIT_D)], normal=(0, 0, 1))
    m.use(cast=0)
    if q < 2:
        m.use(mat='gloss', col=GLASS)
        for k in range(4):
            x0 = -4.6 + k * 2.4
            m.use(lit=WARM if (k + (kind == 'a')) % 2 else 0).poly([(x0, 5.9, PIT_D + 0.03), (x0 + 2.0, 5.9, PIT_D + 0.03), (x0 + 2.0, 7.5, PIT_D + 0.03), (x0, 7.5, PIT_D + 0.03)], normal=(0, 0, 1), cell=0)
        m.use(mat='matte', lit=0, col=STEEL_D).box(-3.4, -1.6, 0, 2.4, PIT_D, PIT_D + 0.05, skip='bk', cell=0)
        m.use(col=0xffffff, tint=1).box(-5, 5, 3.6, 4.2, PIT_D, PIT_D + 0.04, skip='lrk', cell=5)
        m.use(tint=0)
        if q == 0: m.use(col=STEEL_L).box(-3.7, -1.3, 2.55, 2.67, PIT_D, PIT_D + 1.1, skip='k', cell=0)
    return m


def pit_end(q):
    """The wall that closes the left end of a pit building (the game flips a copy for the right end)."""
    m = Model('pitEnd', q)
    m.use(col=OFFWHITE, cast=1).box(-5.35, -5.0, 0, TERRACE + 1.5, 0, PIT_D, skip='br', cell=3.5 if q < 2 else 7)
    m.box(-5.35, -5.0, G_HEAD - 0.12, TERRACE, BAYZ, 0, skip='rk', cell=0)           # (the side of the glass front)
    m.use(cast=0, col=CONCRETE_L).box(-5.35, -5.0, G_HEAD - 0.12, G_HEAD + 0.06, -2.3, BAYZ, skip='rk', cell=0)
    if q < 2:
        m.use(col='roof').box(-5.39, -5.35, 3.6, 4.2, 0, PIT_D, skip='r', cell=0)
        m.use(col=CONCRETE_D).box(-5.4, -5.35, 0, 0.5, 0, PIT_D, skip='rb', cell=0)
    return m


def pit_stair(q):
    """Stairs up the outside of the left end wall to the roof terrace (only at a building's free end)."""
    m = Model('pitStair', q)
    x0, x1 = -6.75, -5.35; z_top, z_bot = 2.6, 13.4
    if q == 2:
        m.use(col=STEEL).prism_x([(z_bot, 0), (z_top, TERRACE), (z_top - 1.4, TERRACE), (z_top - 1.4, TERRACE - 0.3), (z_bot - 0.6, 0)], x0, x1, cell=0)
        return m
    n = 22 if q == 0 else 11
    m.use(col=STEEL)
    for x in (x0 + 0.04, x1 - 0.04): m.beam((x, -0.1, z_bot + 0.1), (x, TERRACE - 0.12, z_top), 0.08, 0.3)
    m.use(col=STEEL_L)
    for k in range(n):
        y = TERRACE * (k + 1) / (n + 1); z = z_bot + (z_top - z_bot) * (k + 1) / (n + 1)
        m.box(x0 + 0.08, x1 - 0.08, y - 0.05, y, z - (0.2 if q == 0 else 0.4), z + 0.15, skip='', cell=0)
    m.use(col=CONCRETE_L).box(x0, x1, TERRACE - 0.15, TERRACE, z_top - 1.5, z_top, cell=0)                     # the landing at the top
    m.use(col=STEEL_L)
    m.beam((x0 + 0.04, 1.05, z_bot + 0.1), (x0 + 0.04, TERRACE + 1.05, z_top), 0.06, 0.06); m.beam((x0 + 0.04, TERRACE + 1.05, z_top), (x0 + 0.04, TERRACE + 1.05, z_top - 1.5), 0.06, 0.06)
    for k in range(5 if q == 0 else 3):
        t = k / (4 if q == 0 else 2); z = z_bot + 0.1 + (z_top - z_bot - 0.1) * t; y = (TERRACE - 0.12) * t
        m.beam((x0 + 0.04, y, z), (x0 + 0.04, y + 1.1, z), 0.05, 0.05)
    m.beam((x0 + 0.04, TERRACE, z_top - 1.5), (x0 + 0.04, TERRACE + 1.05, z_top - 1.5), 0.05, 0.05)
    m.use(col=STEEL).beam((x0 + 0.1, 0, z_top - 0.6), (x0 + 0.1, TERRACE - 0.15, z_top - 0.6), 0.14, 0.14)   # the post under the landing
    return m


# =====================================================================
#  THE RACE-CONTROL TOWER (it stands on the roof of a pit building's section, at the back)
# =====================================================================
T_SHAFT = (-3.3, 3.3, 7.4, 13.6)        # the shaft: x0, x1, z0, z1
T_ROOM_Y = (18.6, 22.2)                 # the control room's floor and ceiling
T_ROOM = (-5.3, 5.3, 4.2, 14.3)         # the control room: x0, x1, z0 (its front, at the floor), z1


def tower(q):
    m = Model('tower', q)
    x0, x1, z0, z1 = T_SHAFT; y0, y1 = TERRACE, T_ROOM_Y[0]
    # the shaft: pale concrete, a tall strip of glass up the front and each side, a band in the building's colour
    m.use(col=CONCRETE_L, cast=1).box(x0, x1, y0, y1, z0, z1, skip='bt', cell=(2.6, 3.5, 12)[q])
    m.use(cast=0)
    floors = int((y1 - y0 - 0.8) / 2.5)
    m.use(mat='gloss')
    for face in ('f', 'l', 'r'):
        for k in range(floors if q < 2 else 1):
            ya = y0 + 0.9 + k * 2.5; yb = ya + 1.7 if q < 2 else y1 - 0.8
            lit = WARM if (k + ' flr'.index(face)) % 3 == 0 else COOL if k % 3 == 2 else 0
            m.use(col=GLASS if k % 2 else GLASS_L, lit=lit if q < 2 else WARM if face == 'f' else 0)
            if face == 'f': m.poly([(-1.5, ya, z0 - 0.03), (1.5, ya, z0 - 0.03), (1.5, yb, z0 - 0.03), (-1.5, yb, z0 - 0.03)], normal=(0, 0, -1), cell=0)
            else:
                x = x0 - 0.03 if face == 'l' else x1 + 0.03
                m.poly([(x, ya, 9.3), (x, ya, 11.7), (x, yb, 11.7), (x, yb, 9.3)], normal=(-1 if face == 'l' else 1, 0, 0), cell=0)
    m.use(mat='matte', lit=0)
    if q < 2:
        m.use(col='roof').box(x0 - 0.05, x1 + 0.05, y1 - 1.5, y1 - 0.7, z0 - 0.05, z1 + 0.05, skip='bt', cell=5)
        if q == 0:
            m.use(col=CONCRETE)
            for k in range(floors + 1): m.box(x0 - 0.04, x1 + 0.04, y0 + 0.55 + k * 2.5, y0 + 0.7 + k * 2.5, z0 - 0.04, z1 + 0.04, skip='', cell=0)
    # the control room: a wide glass box leaning out towards the track, between a dark floor slab and a roof with a brim
    rx0, rx1, rz0, rz1 = T_ROOM; ry0, ry1 = T_ROOM_Y; lean = 0.75
    m.use(col=STEEL_D, cast=1).box(rx0 - 0.25, rx1 + 0.25, ry0 - 0.35, ry0, rz0 - 0.25, rz1 + 0.25, cell=6)
    m.use(col=WHITE).box(rx0 - 0.3 - lean, rx1 + 0.3 + lean, ry1, ry1 + 0.3, rz0 - 0.3 - lean, rz1 + 0.3, skip='t', cell=6)
    m.use(snow=1, col=0xc9ccd1).poly([(rx0 - 0.3 - lean, ry1 + 0.3, rz0 - 0.3 - lean), (rx1 + 0.3 + lean, ry1 + 0.3, rz0 - 0.3 - lean), (rx1 + 0.3 + lean, ry1 + 0.3, rz1 + 0.3), (rx0 - 0.3 - lean, ry1 + 0.3, rz1 + 0.3)], normal=(0, 1, 0), cell=6)
    m.use(snow=0, cast=0, col='roof').box(rx0 - 0.34 - lean, rx1 + 0.34 + lean, ry1 + 0.02, ry1 + 0.28, rz0 - 0.34 - lean, rz1 + 0.34, skip='bt', cell=6)
    c = (0, (ry0 + ry1) / 2, (rz0 + rz1) / 2)
    front = [(rx0, ry0, rz0), (rx1, ry0, rz0), (rx1 + lean, ry1, rz0 - lean), (rx0 - lean, ry1, rz0 - lean)]
    left = [(rx0, ry0, rz1), (rx0, ry0, rz0), (rx0 - lean, ry1, rz0 - lean), (rx0 - lean, ry1, rz1)]
    right = [(rx1, ry0, rz0), (rx1, ry0, rz1), (rx1 + lean, ry1, rz1), (rx1 + lean, ry1, rz0 - lean)]
    m.use(col=WHITE, cast=1).poly([(rx0 - lean, ry0, rz1), (rx1 + lean, ry0, rz1), (rx1 + lean, ry1, rz1), (rx0 - lean, ry1, rz1)], normal=(0, 0, 1), cell=6)
    m.use(cast=0)
    from kit import lerp
    for name, quad, n in (('f', front, 8), ('l', left, 6), ('r', right, 6)):
        a, b, c2, d = quad
        nn = n if q < 2 else 2
        for k in range(nn):
            p0, p1, p2, p3 = lerp(a, b, k / nn), lerp(a, b, (k + 1) / nn), lerp(d, c2, (k + 1) / nn), lerp(d, c2, k / nn)
            s0, s1, s2, s3 = lerp(p0, p3, 0.24), lerp(p1, p2, 0.24), lerp(p1, p2, 0.93), lerp(p0, p3, 0.93)
            lit = (COOL, WARM, COOL, 0, WARM, COOL, COOL, WARM)[(k + len(name) + n) % 8] if q < 2 else COOL
            m.use(mat='gloss', col=GLASS if k % 2 else GLASS_L, lit=lit).poly([s0, s1, s2, s3], inside=c, cell=0)
            m.use(mat='matte', col=WHITE, lit=0).poly([p0, p1, s1, s0], inside=c, cell=0); m.poly([s3, s2, p2, p3], inside=c, cell=0)
            if q == 0:
                e = 0.05; m0, m3 = lerp(s0, s1, 0.04), lerp(s3, s2, 0.04)
                out = (0, 0, -e) if name == 'f' else (-e, 0, 0) if name == 'l' else (e, 0, 0)
                m.poly([(s0[0] + out[0], s0[1], s0[2] + out[2]), (m0[0] + out[0], m0[1], m0[2] + out[2]), (m3[0] + out[0], m3[1], m3[2] + out[2]), (s3[0] + out[0], s3[1], s3[2] + out[2])], inside=c, cell=0)
    # on the roof: a mast with a red lamp, a dish or two, an air unit and a rail
    yr = ry1 + 0.3
    m.use(col=STEEL_L).tube((1.6, yr, 11.5), (1.6, yr + 6.4, 11.5), 0.11, 6 if q < 2 else 4, r2=0.05)
    m.use(col=RED, lit=REDLAMP).box(1.48, 1.72, yr + 6.4, yr + 6.7, 11.38, 11.62, cell=0)
    m.use(lit=0)
    if q < 2:
        m.use(col=STEEL_L).beam((1.6, yr + 4.6, 11.5), (2.8, yr + 4.6, 11.5), 0.05, 0.05); m.beam((1.6, yr + 3.6, 11.5), (0.6, yr + 3.6, 11.5), 0.05, 0.05)
        m.use(col=WHITE).tube((-2.6, yr + 1.5, 9.4), (-2.9, yr + 1.9, 8.7), 0.95, 10 if q == 0 else 6, r2=0.0)          # a dish, looking up at the sky
        m.use(col=STEEL_L).beam((-2.6, yr, 9.4), (-2.6, yr + 1.5, 9.4), 0.1, 0.1)
        m.use(col=STEEL_L).box(-1.0, 0.6, yr, yr + 0.9, 12.2, 13.4, skip='b', cell=0)
        if q == 0:
            m.use(col=WHITE).tube((3.6, yr + 1.1, 8.2), (3.9, yr + 1.4, 7.7), 0.6, 8, r2=0.0); m.use(col=STEEL_L).beam((3.6, yr, 8.2), (3.6, yr + 1.1, 8.2), 0.08, 0.08)
            m.use(col=STEEL_L)
            ex0, ex1, ez0, ez1 = rx0 - lean, rx1 + lean, rz0 - lean, rz1
            for a, b in (((ex0, ez0), (ex1, ez0)), ((ex1, ez0), (ex1, ez1)), ((ex1, ez1), (ex0, ez1)), ((ex0, ez1), (ex0, ez0))):
                m.beam((a[0], yr + 0.95, a[1]), (b[0], yr + 0.95, b[1]), 0.05, 0.05)
                for t in (0, 0.5): m.beam((a[0] + (b[0] - a[0]) * t, yr, a[1] + (b[1] - a[1]) * t), (a[0] + (b[0] - a[0]) * t, yr + 0.95, a[1] + (b[1] - a[1]) * t), 0.04, 0.04)
    return m


# =====================================================================
#  THE PIT WALL'S STANDS: a little roofed platform with a row of screens, where a team watches the race
# =====================================================================
def perch(q):
    m = Model('perch', q)
    w, d = 3.4, 1.5; yf = 1.25           # (it stands just behind the pit wall: its floor is a little above the wall's top)
    m.use(col=STEEL_D).box(-w / 2, w / 2, yf - 0.12, yf, 0, d, cell=0)
    m.use(col=STEEL)
    for x in (-w / 2 + 0.06, w / 2 - 0.06):
        for z in (0.06, d - 0.06): m.beam((x, -0.4, z), (x, yf + 2.25 + (0.25 if z < 1 else 0), z), 0.09, 0.09)
    # the roof, in the team's colour, tipped up towards the track (snow settles on it, as on every other roof)
    m.use(col=0xffffff, tint=1, snow=1).prism_x([(-0.35, yf + 2.62), (d + 0.25, yf + 2.3), (d + 0.25, yf + 2.2), (-0.35, yf + 2.52)], -w / 2 - 0.2, w / 2 + 0.2, cell=0)
    m.use(tint=0, snow=0)
    # the desk along the front with a row of screens (they shine at night), and stools
    m.use(col=STEEL_D).box(-w / 2 + 0.1, w / 2 - 0.1, yf + 0.72, yf + 0.8, 0.1, 0.62, cell=0)
    m.use(col=0xffffff, tint=1).box(-w / 2 + 0.1, w / 2 - 0.1, yf, yf + 0.72, 0.1, 0.16, skip='tb', cell=0)
    m.use(tint=0)
    n = 4 if q == 0 else 2
    for k in range(n):
        a = -w / 2 + 0.2 + k * (w - 0.4) / n; b = a + (w - 0.4) / n - 0.1
        m.use(col=STEEL_D).box(a, b, yf + 0.86, yf + 1.4, 0.18, 0.24, skip='k' if q else '', cell=0)
        m.use(col=0x6fb6e8, lit=SCREEN).poly([(a + 0.03, yf + 0.89, 0.245), (b - 0.03, yf + 0.89, 0.245), (b - 0.03, yf + 1.37, 0.245), (a + 0.03, yf + 1.37, 0.245)], normal=(0, 0, 1), cell=0)
        m.use(lit=0)
    if Model.LEVEL < 2:
        for k in range(3 if q == 0 else 2): person(m, (-1.05 + k * 1.05) if q == 0 else (-0.8 + k * 1.6), yf + 0.58, 1.02, k, 'team', sit=True)
    if q < 2:
        for k in range(3 if q == 0 else 2):
            x = (-1.05 + k * 1.05) if q == 0 else (-0.8 + k * 1.6)
            m.use(col=RUBBER).box(x - 0.2, x + 0.2, yf + 0.5, yf + 0.58, 0.85, 1.25, cell=0)
            if q == 0: m.use(col=STEEL_L).beam((x, yf, 1.05), (x, yf + 0.5, 1.05), 0.06, 0.06)
        m.use(col=STEEL_L).beam((-w / 2, yf + 1.0, d - 0.06), (w / 2, yf + 1.0, d - 0.06), 0.05, 0.05)       # a rail at the back
    return m


# =====================================================================
#  THE PODIUM BY THE PITS: a deck standing out from the pit building over the pit lane, with the three steps, and a
#  frame behind for the board with the circuit's name (the game hangs the board itself). Here -z is towards the track.
# =====================================================================
def podium(q):
    m = Model('podium', q)
    DARK = 0x232831; top = 5.85
    m.use(col=0xf4f4f0, cast=1).box(-9, 9, top - 0.5, top, -11, 0, skip='b', cell=(2.6, 3.4, 6)[Model.LEVEL])
    m.use(cast=0, sky=1, floor=0.4).poly([(-9, top - 0.5, -11), (9, top - 0.5, -11), (9, top - 0.5, 0), (-9, top - 0.5, 0)], normal=(0, -1, 0))
    m.use(sky=0, floor=0.0)
    # the legs under its front corners (and, on the fuller buildings, a pair half-way back with braces)
    m.use(col=DARK, cast=1)
    for x in (-8.6, 8.6): m.box(x - 0.25, x + 0.25, 0, top - 0.5, -10.65, -10.15, skip='bt', cell=0)
    m.use(cast=0)
    if q == 0:
        for x in (-8.6, 8.6):
            m.box(x - 0.2, x + 0.2, 0, top - 0.5, -5.7, -5.3, skip='bt', cell=0)
            m.beam((x, top - 0.6, -10.4), (x, 2.6, -5.5), 0.12, 0.12); m.beam((x, top - 0.6, -0.6), (x, 2.6, -5.5), 0.12, 0.12)
    # a solid panel along the front and a rail down each side
    m.use(col=DARK).box(-9, 9, top, top + 0.9, -11, -10.9, skip='b', cell=0)
    for x in (-9.4, 9.28): m.box(x, x + 0.12, top, top + 0.9, -11, 0, skip='b', cell=0)
    if q == 0: m.use(col=0xE10600).box(-9, 9, top + 0.9, top + 0.98, -11.02, -10.88, cell=0)
    # the three steps: gold, silver, bronze
    for x, h, c in ((0, 1.3, 0xFFB300), (-2.5, 0.95, 0xC9CED6), (2.5, 0.65, 0xC98A4B)):
        m.use(col=c).box(x - 1.2, x + 1.2, top, top + h, -6.1, -3.9, skip='b', cell=0)
        if q == 0: m.use(col=DARK).box(x - 1.22, x + 1.22, top, top + 0.12, -6.12, -3.88, skip='bt', cell=0)
    # the frame the name board hangs on, with floodlights along its top
    m.use(col=DARK, cast=1).box(-9.1, 9.1, top - 0.1, top + 4.7, -1.18, -0.98, skip='b', cell=(2.6, 3.4, 6)[Model.LEVEL])
    m.use(cast=0)
    if Model.LEVEL < 2:
        for x in ((-6.5, -2.2, 2.2, 6.5) if q == 0 else (-4.5, 4.5)):
            m.use(col=STEEL_D).box(x - 0.4, x + 0.4, top + 4.7, top + 5.0, -1.5, -1.0, cell=0)
            m.use(col=0xf4f6f8, lit=FLOOD).poly([(x - 0.36, top + 4.74, -1.51), (x + 0.36, top + 4.74, -1.51), (x + 0.36, top + 4.96, -1.51), (x - 0.36, top + 4.96, -1.51)], normal=(0, 0, -1), cell=0)
            m.use(lit=0)
    if Model.LEVEL < 2:      # the top three on their steps, an arm in the air, and people watching from the front of the deck
        for x, h in ((0, 1.3), (-2.5, 0.95), (2.5, 0.65)): m.people.append(['figCheer', x, top + h, -5.0, 0, 0xf2f2ee])
        for k, x in enumerate((-4.6, -1.2, 1.6, 4.9) if m.rich else (-1.2, 4.9)): person(m, x, top, -9.6 + (k % 2) * 0.5, k + 3, face=1)
    return m


# =====================================================================
#  THE START GANTRY. Its own directions (as track.js sets it up): x along the road (the grid is at -x), z across it.
# =====================================================================
G_FACE, G_TOP, G_LOW = 0.7, 7.6, 6.3      # half the truss's width; its top and bottom (the same as the gantry it replaces)


def gantry_leg(q):
    """One leg, standing at z = 0 just behind the barrier: two steel posts with bracing, striped feet, a ladder."""
    m = Model('gantryLeg', q)
    m.use(col=CONCRETE_D, cast=1).box(-1.15, 1.15, -0.5, 0.25, -0.5, 0.5, skip='b', cell=0)
    for x in (-G_FACE, G_FACE):
        m.use(col=STEEL_L, cast=1).box(x - 0.16, x + 0.16, 0.25, G_TOP + 0.1, -0.16, 0.16, skip='b', cell=0)
        for k in range(4): m.use(col=(RED, WHITE)[k % 2], cast=0).box(x - 0.2, x + 0.2, 0.25 + k * 0.4, 0.65 + k * 0.4, -0.2, 0.2, skip='tb' if k < 3 else 'b', cell=0)
    m.use(col=STEEL_L, cast=0)
    y = 1.9; k = 0
    while y < G_LOW - 0.2:
        up = min(G_LOW, y + 1.45)
        if q < 2: m.beam((-G_FACE, y, 0), (G_FACE, y, 0), 0.1, 0.1)
        m.beam((-G_FACE if k % 2 else G_FACE, y, 0), (G_FACE if k % 2 else -G_FACE, up, 0), 0.09, 0.09)
        y += 1.45; k += 1
    if q == 0:
        # a ladder up the outside, with hoops round it
        for x in (-0.22, 0.22): m.use(col=YELLOW).beam((x, 0.3, 0.42), (x, G_LOW + 0.9, 0.42), 0.04, 0.04)
        for k in range(12): m.beam((-0.22, 0.6 + k * 0.52, 0.42), (0.22, 0.6 + k * 0.52, 0.42), 0.03, 0.03)
        for yh in (2.6, 4.0, 5.4):
            m.use(col=STEEL_L)
            pts = [(-0.3, 0.42), (-0.36, 0.75), (0, 0.98), (0.36, 0.75), (0.3, 0.42)]
            for a, b in zip(pts, pts[1:]): m.beam((a[0], yh, a[1]), (b[0], yh, b[1]), 0.03, 0.03)
    return m


def gantry_bay(q):
    """One length of the truss across the road (2.3 m, from z = 0 to 2.3: the game stretches copies to fit)."""
    m = Model('gantryBay', q, length=2.3)
    L = 2.3
    m.use(col=STEEL_L, cast=1)
    for x in (-G_FACE, G_FACE):
        for y in (G_LOW, G_TOP): m.beam((x, y, 0), (x, y, L), 0.18, 0.18)
    m.use(cast=0)
    for x in (-G_FACE, G_FACE):
        m.beam((x, G_LOW, 0), (x, G_TOP, 0), 0.1, 0.1)
        m.beam((x, G_LOW, 0), (x, G_TOP, L), 0.09, 0.09)
    if q < 2:
        m.beam((-G_FACE, G_TOP, 0), (G_FACE, G_TOP, 0), 0.09, 0.09); m.beam((-G_FACE, G_LOW, 0), (G_FACE, G_LOW, 0), 0.09, 0.09)
    if q == 0:
        m.beam((-G_FACE, G_TOP, 0), (G_FACE, G_TOP, L), 0.07, 0.07)
        m.use(col=STEEL_D).box(-0.25, 0.25, G_LOW + 0.1, G_LOW + 0.2, 0, L, skip='lr', cell=0)      # a tray of cables along the middle
    return m


def gantry_board(q):
    """The board the five pairs of start lights hang on (facing the grid, at -x), over the middle of the road."""
    m = Model('gantryBoard', q)
    BX, BW, Y0, Y1 = -G_FACE - 0.32, 7.4, 5.25, 7.25
    m.use(col=0x0c0e11, cast=1).box(BX - 0.13, BX + 0.13, Y0, Y1, -BW / 2, BW / 2, cell=0)
    m.use(col=0xc9ced6, cast=0)
    for y in (Y0, Y1): m.box(BX - 0.15, BX + 0.15, y - 0.045, y + 0.045, -BW / 2 - 0.05, BW / 2 + 0.05, cell=0)
    for z in (-BW / 2, BW / 2): m.box(BX - 0.15, BX + 0.15, Y0, Y1, z - 0.045, z + 0.045, skip='tb', cell=0)
    for z in (-2.4, 2.4): m.use(col=STEEL_D).box(-G_FACE - 0.17, -G_FACE - 0.03, Y1, Y1 + 0.45, z - 0.07, z + 0.07, skip='tb', cell=0)
    if q < 2:
        # a hood over each pair of lamps, so they show in bright sun
        for i in range(5):
            z = (i - 2) * 1.35
            m.use(col=0x1b1e23)
            for y in (6.72, 5.8):
                m.box(BX - 0.5, BX - 0.13, y + 0.4, y + 0.44, z - 0.44, z + 0.44, cell=0)
                if q == 0:
                    for s in (-1, 1): m.box(BX - 0.42, BX - 0.13, y - 0.2, y + 0.4, z + s * 0.44 - 0.02, z + s * 0.44 + 0.02, skip='t', cell=0)
    # floodlights along the top of the truss, looking down at the grid
    if q < 2:
        for z in ((-5.2, 5.2) if q else (-5.2, -3.9, 3.9, 5.2)):
            m.use(col=STEEL_D).box(-G_FACE - 0.5, -G_FACE - 0.1, G_TOP - 0.55, G_TOP - 0.25, z - 0.3, z + 0.3, cell=0)
            m.use(col=0xf4f6f8, lit=FLOOD).poly([(-G_FACE - 0.51, G_TOP - 0.52, z - 0.26), (-G_FACE - 0.51, G_TOP - 0.52, z + 0.26), (-G_FACE - 0.51, G_TOP - 0.28, z + 0.26), (-G_FACE - 0.51, G_TOP - 0.28, z - 0.26)], normal=(-1, 0, 0), cell=0)
            m.use(lit=0)
    return m


# =====================================================================
#  THE FOOTBRIDGE. Its own directions (as scenery.js sets it up): x across the road, z along it.
# =====================================================================
B_DECK, B_HALF, B_TRUSS, B_BAY = 6.8, 1.6, 2.7, 3.0     # the walkway's height and half-width; the height of its sides; one section's length
B_TOWER = (4.6, 5.4, 10.6)                              # a stair tower: how long (across the road), how wide, how tall


def bridge_bay(q):
    """One section of the walkway, from x = 0 to 3 (the game stretches copies to fit the road)."""
    m = Model('bridgeBay', q, length=B_BAY, deck=B_DECK, half=B_HALF, truss=B_TRUSS)
    L = B_BAY; y0 = B_DECK; y1 = B_DECK + B_TRUSS
    m.use(col=STEEL_D, cast=1).box(0, L, y0 - 0.4, y0, -B_HALF - 0.1, B_HALF + 0.1, skip='lr', cell=0)          # the deck
    m.use(col='roof', snow=1).prism_x([(-B_HALF - 0.4, y1 + 0.1), (0, y1 + 0.55), (B_HALF + 0.4, y1 + 0.1), (B_HALF + 0.4, y1), (0, y1 + 0.42), (-B_HALF - 0.4, y1)], 0, L, caps='', cell=0, skip=(2, 3, 4, 5))
    m.use(snow=0).prism_x([(-B_HALF - 0.4, y1 + 0.1), (0, y1 + 0.55), (B_HALF + 0.4, y1 + 0.1), (B_HALF + 0.4, y1), (0, y1 + 0.42), (-B_HALF - 0.4, y1)], 0, L, caps='', cell=0, skip=(0, 1, 3, 4))
    m.use(col=0xe6e8eb, cast=0, sky=1, floor=0.45).prism_x([(-B_HALF - 0.4, y1 + 0.1), (0, y1 + 0.55), (B_HALF + 0.4, y1 + 0.1), (B_HALF + 0.4, y1), (0, y1 + 0.42), (-B_HALF - 0.4, y1)], 0, L, caps='', cell=0, skip=(0, 1, 2, 5))
    m.use(sky=0, floor=0.0)
    for s in (-1, 1):
        z = s * (B_HALF + 0.02)
        m.use(col=WHITE, cast=0)
        m.beam((0, y1 - 0.08, z), (L, y1 - 0.08, z), 0.16, 0.16); m.beam((0, y0 + 0.08, z), (L, y0 + 0.08, z), 0.16, 0.16)
        m.beam((0, y0, z), (0, y1, z), 0.12, 0.12)
        if q < 2: m.beam((0, y0 + 0.1, z), (L, y1 - 0.1, z), 0.09, 0.09)
        # the side below the rail: a solid pale panel; above it: glass
        m.use(col=PANEL).poly([(0, y0 + 0.16, z), (L, y0 + 0.16, z), (L, y0 + 1.1, z), (0, y0 + 1.1, z)], normal=(0, 0, s), cell=0)
        m.poly([(0, y0 + 0.16, z - s * 0.04), (L, y0 + 0.16, z - s * 0.04), (L, y0 + 1.1, z - s * 0.04), (0, y0 + 1.1, z - s * 0.04)], normal=(0, 0, -s), cell=0)
        if q < 2: m.use(col=STEEL_L).beam((0, y0 + 1.12, z), (L, y0 + 1.12, z), 0.06, 0.06)
    return m


def bridge_tower(q):
    """The stair tower at the left end of the bridge (its inner face at x = 0, the tower at -x; flipped for the other end)."""
    m = Model('bridgeTower', q, length=B_TOWER[0], width=B_TOWER[1], height=B_TOWER[2])
    TL, TW, TH = B_TOWER; hz = TW / 2
    # four concrete corner posts, a roof slab in the bridge's colour, landings, and glass between the posts
    m.use(col=CONCRETE_L, cast=1)
    for x in (-TL, -0.5):
        for z in (-hz, hz - 0.5): m.box(x, x + 0.5, -0.5, TH, z, z + 0.5, skip='b', cell=3.5 if q < 2 else 12)
    m.use(col='roof', snow=1).box(-TL - 0.3, 0.3, TH, TH + 0.35, -hz - 0.3, hz + 0.3, cell=6)
    m.use(snow=0, cast=0, col=CONCRETE)
    m.box(-TL, 0, -0.5, 0.3, -hz, hz, skip='b', cell=0)
    m.box(-TL + 0.5, -0.5, B_DECK - 0.4, B_DECK, -hz + 0.5, hz - 0.5, cell=0)                              # the top landing, level with the walkway
    m.box(-TL + 0.5, -TL + 2.0, B_DECK / 2 - 0.2, B_DECK / 2, -hz + 0.5, hz - 0.5, cell=0)                 # the half-way landing
    # two flights of stairs (solid ramps on Low)
    m.use(col=CONCRETE_D)
    flights = (((-0.5, 0.3), (-TL + 2.0, B_DECK / 2), -hz + 0.5, -0.1), ((-TL + 2.0, B_DECK / 2), (-0.5, B_DECK - 0.2), 0.1, hz - 0.5))
    for (xa, ya), (xb, yb), za, zb in flights:
        if q == 0:
            n = 9
            for k in range(n):
                x = xa + (xb - xa) * k / n; y = ya + (yb - ya) * (k + 1) / n
                m.box(x, x + (xb - xa) / n, y - 0.34, y, za, zb, cell=0)
        else: m.prism_z([(xa, ya - 0.3), (xb, yb - 0.3), (xb, yb), (xa, ya)], za, zb, cell=0)
    # glass on the long sides (some of it lit at night), and a dark doorway at the foot
    m.use(mat='gloss')
    for s in (-1, 1):
        z = s * (hz - 0.2)
        for k in range(3 if q < 2 else 1):
            ya = 0.5 + k * (TH - 0.9) / 3; yb = ya + (TH - 0.9) / 3 - 0.25 if q < 2 else TH - 0.3
            m.use(col=GLASS_L if k % 2 else GLASS, lit=(WARM if (k + (s > 0)) % 2 else 0)).poly([(-TL + 0.5, ya, z), (-0.5, ya, z), (-0.5, yb, z), (-TL + 0.5, yb, z)], normal=(0, 0, s), cell=0)
    m.use(col=GLASS, lit=0).poly([(-TL + 0.2, 0.5, -hz + 0.5), (-TL + 0.2, 0.5, hz - 0.5), (-TL + 0.2, TH - 0.3, hz - 0.5), (-TL + 0.2, TH - 0.3, -hz + 0.5)], normal=(-1, 0, 0), cell=0)
    m.use(mat='matte', col=WHITE)
    if q < 2:
        for s in (-1, 1):
            z = s * (hz - 0.2)
            for k in range(1, 3): y = 0.5 + k * (TH - 0.9) / 3 - 0.125; m.box(-TL + 0.5, -0.5, y - 0.125, y + 0.125, z - 0.06, z + 0.06, skip='lr', cell=0)
    return m


# =====================================================================
#  EVERYTHING, at one level of detail
# =====================================================================
def models(level):
    Model.LEVEL = level; q = (0, 0, 1)[level]
    out = [stand_rows(q, 0, 7, 'standRows'), stand_rows(q, 7, 10, 'standRowsUp'), stand_top(q), stand_top(q, 'standFrame', True),
           stand_end(q, 7, 'standEnd7'), stand_end(q, 10, 'standEnd10')]
    out += [pit_section(q)] + [garage_model(q, k) for k in GARAGES] + [pit_end(q), pit_stair(q)]
    f = Model('pitFrame', q); pit_frame(f, -5.0); out.append(f)
    gantry = [gantry_leg(q), gantry_bay(q), gantry_board(q)]
    for m in gantry:                 # (the whole gantry casts a shadow, so all its steel is one shape to draw)
        for p in m.parts.values(): p.cast = 1
    out += [tower(q), perch(q), podium(q)] + gantry + [bridge_bay(q), bridge_tower(q)]
    if level < 2: out += figures()            # (Low has the same figures as Medium)
    return out


META = dict(stand=dict(tread=TREAD, rise=RISE, front=FRONT, aisle=AISLE, width=W, walk=WALK + WALL_T, topRows=TOP_R),
            pits=dict(width=W, depth=PIT_D, terrace=TERRACE, door=2.5, garages=['garage' + k.capitalize() for k in GARAGES]),
            gantry=dict(face=G_FACE, top=G_TOP, low=G_LOW, bay=2.3),
            bridge=dict(bay=B_BAY, deck=B_DECK, half=B_HALF, truss=B_TRUSS, tower=list(B_TOWER)))
