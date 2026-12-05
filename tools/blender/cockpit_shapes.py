# Formula for Victory: the shapes of the view from the driver's seat, as plain lists of points and faces.
# An invented modern racing steering wheel, the driver's gloves and arms, and the padded surround of the cockpit: not a
# copy of any real car's, and it carries no maker's marks. build_cockpit.py hands these to Blender.
#
# Three sets of directions are used, all in metres:
#   - the WHEEL's own: x along the steering column away from the driver (the face you see looks along -x), y up the
#     wheel, z across it to the right. The wheel, its buttons and paddles and the two gloves are in these.
#   - a LIMB's own: y from one joint to the next (an arm from the elbow to the wrist, say), x and z across it.
#   - the CAR's own (as in carshape.py): x forwards, y up from the road, z to the right. The surround is in these.
# Only the right-hand half of anything mirrored is described.
import math
import carshape as S
from carshape import lerp, smooth, add, sub, mul, norm, cross, dot

pi = math.pi

# ---- where things are (the game reads these from the file's 'meta': see build_cockpit.py) ----
game_at = lambda m: S.L / 2 - m           # (where the GAME puts something m metres back from the nose: formula.js, 'at'. The car's own shape is a centimetre or so off this round the cockpit: see STRETCH in carshape.py)
WHEEL_AT = (game_at(2.12), 0.595)         # the middle of the wheel in the car (formula.js: wheelM, wheelY)
TILT = -0.3                               # the column leans back towards the driver by this much (radians)
EYE = (game_at(S.HELMET[0]) - 0.02, S.HELMET[1] - 0.03, 0.0)      # the driver's eye (cockpit.js)
T = 0.022                                 # how thick the wheel's plate is
FACE = -T / 2                             # the face you see
GRIP_Z = 0.1225                           # the middle of each grip
SCREEN = dict(w=0.094, h=0.059, y=0.0255, x=FACE - 0.0046)       # the little screen (the game draws its picture)
# every button and dial on the face: [z, y, radius, colour, label, is it a dial?]. Made-up labels, no brands.
CONTROLS = [
    [-0.0605, 0.047, 0.0062, 0x19c15a, 'N', 0], [-0.0605, 0.026, 0.0062, 0xffc21a, 'PIT', 0], [-0.0605, 0.005, 0.0062, 0x2f7dff, 'RAIN', 0],
    [0.0605, 0.047, 0.0062, 0xe5231b, 'DRS', 0], [0.0605, 0.026, 0.0062, 0xf2f4f7, 'TALK', 0], [0.0605, 0.005, 0.0062, 0xff7a1a, 'OK', 0],
    [-0.024, -0.0135, 0.0052, 0xb05cff, '+', 0], [0.024, -0.0135, 0.0052, 0x19d3e0, '-', 0],
    [-0.046, -0.039, 0.0098, 0x2f6fe0, 'MIX', 1], [0.0, -0.040, 0.0112, 0xd7261e, 'BRAKES', 1], [0.046, -0.039, 0.0098, 0xe8b21a, 'GRIP', 1]]
WRIST = (-0.071, -0.011, 0.1535)          # where the right forearm meets its glove (the wheel's directions)
UPPER, LOWER = 0.29, 0.28                 # the arm: shoulder to elbow, elbow to wrist
SHOULDER = (EYE[0] - 0.13, EYE[1] - 0.235, 0.185)      # the right shoulder (the car's directions)
BEND = (-0.25, -0.9, 0.3)                 # which way an elbow goes with the hand at rest: back a little, down, and a little out
FLOOR = 0.27                              # the tub's dark walls go down to here

CARBON, CARBON2, RUBBER, DARK, GLOVE, TIP, PAD = 0x2b2d33, 0x17181c, 0x3a3c43, 0x101114, 0x2b2f37, 0x565c68, 0x15161a


class Part:
    """One piece. model: which shape of the game it belongs to (wheel, hands, armFore, armUpper, tub, paint).
    col: a colour, or a name the game fills in from the team's colours (suit, cuff, accent, paint).
    bevel: sharp edges are rounded off by this much in Blender. face: the way an open sheet's lit side looks."""
    def __init__(s, name, model, col, mirror=False, sharp=40, bevel=0.0, segs=2, face=None, flat=None):
        s.name, s.model, s.col, s.mirror, s.sharp, s.bevel, s.segs, s.face = name, model, col, mirror, sharp, bevel, segs, face
        s.flat = flat          # (an outline with holes, to be filled and given thickness in Blender: see wheel_plate)
        s.skin = None          # (a skeleton for Blender's Skin modifier: see hand, limb)
        s.v = []; s.f = []


def ring_loft(p, rings, cap0=True, cap1=True):
    S.loft(p, rings, True, cap0, cap1); return p


def disc(p, c, r, x0, x1, n, r1=None, back=False):
    """A short round post standing on the wheel's face (along x), at c = (y, z): r wide at x0, r1 at x1.
    back: whether it has a face underneath as well (one standing on the plate needs none)."""
    r1 = r if r1 is None else r1
    R = lambda x, rr: [(x, c[0] + rr * math.sin(2 * pi * j / n), c[1] + rr * math.cos(2 * pi * j / n)) for j in range(n)]
    return ring_loft(p, [R(x0, r), R(x1, r1)], back, True)


def tile(p, x, y, z, h, w):
    """A small flat mark lying on the wheel's face, looking back at the driver."""
    o = len(p.v); p.v += [(x, y - h / 2, z - w / 2), (x, y - h / 2, z + w / 2), (x, y + h / 2, z + w / 2), (x, y + h / 2, z - w / 2)]; p.f.append((o, o + 1, o + 2, o + 3)); return p


def capsule(p, a, b, r, n=8, ends=2, ry=None):
    """A rounded bar from a to b."""
    ax = norm(sub(b, a)); up = (0, 1, 0) if abs(ax[1]) < 0.9 else (1, 0, 0)
    u = norm(cross(ax, up)); w = cross(ax, u); rings = []
    def ring(c, rr): return [add(c, add(mul(u, math.cos(2 * pi * j / n) * rr), mul(w, math.sin(2 * pi * j / n) * rr * (ry or 1)))) for j in range(n)]
    for k in range(ends, 0, -1): t = k / (ends + 0.35) * pi / 2; rings.append(ring(add(a, mul(ax, -r * math.sin(t))), r * math.cos(t)))
    rings += [ring(a, r), ring(b, r)]
    for k in range(1, ends + 1): t = k / (ends + 0.35) * pi / 2; rings.append(ring(add(b, mul(ax, r * math.sin(t))), r * math.cos(t)))
    return ring_loft(p, rings)


def box(p, c, sx, sy, sz): return S.box(p, c, sx, sy, sz)


# =====================================================================
#  THE STEERING WHEEL (the wheel's own directions)
# =====================================================================
def plate_outline():
    """The plate's edge, [(z, y)] all the way round: squared-off, with a grip each side."""
    half = [(0.0, 0.0655), (0.05, 0.0655), (0.074, 0.070), (0.102, 0.0795), (0.128, 0.081), (0.1415, 0.069), (0.1435, 0.02), (0.1435, -0.03),
            (0.1395, -0.067), (0.126, -0.0795), (0.104, -0.0785), (0.086, -0.0675), (0.062, -0.066), (0.03, -0.0675), (0.0, -0.0675)]
    return S.rounded(half + [(-z, y) for z, y in reversed(half[1:-1])], 3)


def hole_outline(sd):
    z0, z1, y0, y1, k = 0.081, 0.1035, -0.041, 0.047, 0.007
    pts = [(z0 + k, y0), (z1 - k, y0), (z1, y0 + k), (z1, y1 - k), (z1 - k, y1), (z0 + k, y1), (z0, y1 - k), (z0, y0 + k)]
    return [(sd * z, y) for z, y in S.rounded(pts, 2)]


def wheel(q):
    out = []
    rich = q == 0
    pl = Part('plate', 'wheel', CARBON, sharp=45, bevel=0.0026, segs=2 if rich else 1, flat=dict(outer=plate_outline() if rich else plate_outline()[::2], holes=[hole_outline(1)[::1 if rich else 2], hole_outline(-1)[::1 if rich else 2]], x0=FACE, x1=-FACE))
    out.append(pl)
    # a face panel standing a little proud of the plate, so its edge reads as a panel line
    fp = Part('faceplate', 'wheel', CARBON2, sharp=40, bevel=0.0007 if rich else 0, segs=1)
    fo = S.rounded([(-0.0775, 0.052), (-0.066, 0.0625), (0.066, 0.0625), (0.0775, 0.052), (0.0775, -0.05), (0.066, -0.0625), (-0.066, -0.0625), (-0.0775, -0.05)], 1)
    ring_loft(fp, [[(FACE + 0.0005, y, z) for z, y in fo], [(FACE - 0.0009, y, z) for z, y in fo]], False, True); out.append(fp)
    # the grips: moulded rubber, fatter than the plate, a little waisted where the palm sits
    gr = Part('grip', 'wheel', RUBBER, mirror=True, sharp=70)
    n = 12 if rich else 8; ys = [-0.064, -0.05, -0.025, 0.0, 0.025, 0.05, 0.067]; rings = []
    for i, y in enumerate(ys):
        k = 1 - 0.06 * math.exp(-(y / 0.03) ** 2); e = 0.72 if i in (0, len(ys) - 1) else 1.0
        rings.append([(math.sin(2 * pi * j / n) * 0.0205 * k * e, y, GRIP_Z + 0.0005 + math.cos(2 * pi * j / n) * 0.0185 * k * e) for j in range(n)])
    ring_loft(gr, rings); out.append(gr)
    # the screen's surround: a raised frame with a little hood along its top
    w, h, y = SCREEN['w'] / 2 + 0.005, SCREEN['h'] / 2 + 0.005, SCREEN['y']
    fr = Part('bezel', 'wheel', 0x0a0b0d, sharp=40, bevel=0.0012 if rich else 0, segs=1)
    box(fr, (FACE - 0.0021, y, 0), 0.0042, 2 * h, 2 * w)
    box(fr, (FACE - 0.0052, y + h - 0.0012, 0), 0.0042, 0.0024, 2 * w)                   # the hood
    out.append(fr)
    # buttons and dials
    n = 12 if rich else 8; FP = FACE - 0.0009                                                # (the face panel's own face)
    seat = Part('seats', 'wheel', 0x060709, sharp=40); knob = Part('knobs', 'wheel', RUBBER, sharp=40); mark = Part('marks', 'wheel', 0xe9ecf1, sharp=40, face=(-1, 0, 0))
    caps = {}
    for z, y, r, col, label, dial in CONTROLS:
        cp = caps.setdefault(col, Part('cap%06x' % col, 'wheel', col, sharp=40, bevel=0.0011 if rich else 0, segs=1))
        if not dial:
            disc(seat, (y, z), r * 1.34, FP, FP - 0.0012, n)                              # a dark seat round it
            disc(cp, (y, z), r, FP - 0.0008, FP - 0.0046, n, r * 0.94)
        else:
            disc(seat, (y, z), r * 1.66, FP, FP - 0.001, n + 2)
            # a ridged body you can turn with a gloved thumb, a coloured cap, and a white mark showing where it is set
            k = 16 if rich else 8; R = lambda x, rr: [(x, y + rr * (1.0 if j % 2 else 0.9) * math.sin(2 * pi * j / k), z + rr * (1.0 if j % 2 else 0.9) * math.cos(2 * pi * j / k)) for j in range(k)]
            ring_loft(knob, [R(FP - 0.0006, r), R(FP - 0.0092, r * 0.86)], False, True)
            disc(cp, (y, z), r * 0.6, FP - 0.0088, FP - 0.0106, n, r * 0.56)
            tile(mark, FP - 0.01065, y + r * 0.34, z, r * 0.42, 0.002)
            if rich:                                                                      # the marks round its seat
                for i in range(9):
                    a = pi * (0.75 + 1.5 * i / 8); tile(mark if i < 6 else caps.setdefault('t%06x' % col, Part('tick%06x' % col, 'wheel', col, sharp=40, face=(-1, 0, 0))), FP - 0.00105, y - math.sin(a) * r * 1.42, z + math.cos(a) * r * 1.42, 0.0017, 0.0017)
    out += [seat, knob, mark] + list(caps.values())
    # the gear paddles behind (up on the right, down on the left), the two smaller ones below for the start, and their arms
    pd = Part('paddles', 'wheel', DARK, mirror=True, sharp=40)
    up = S.rounded([(0.058, 0.016), (0.150, 0.008), (0.157, 0.058), (0.141, 0.088), (0.092, 0.091), (0.058, 0.062)], 2 if rich else 1)
    lo = S.rounded([(0.040, -0.040), (0.118, -0.046), (0.123, -0.086), (0.052, -0.089)], 1)
    for outl, x in ((up, 0.029), (lo, 0.032)):
        ring_loft(pd, [[(x, yy, zz) for zz, yy in outl], [(x + 0.004, yy, zz) for zz, yy in outl]])
    box(pd, (0.022, 0.046, 0.066), 0.02, 0.012, 0.03); box(pd, (0.024, -0.058, 0.058), 0.02, 0.012, 0.03)
    out.append(pd)
    ed = Part('paddleEdge', 'wheel', 0x8a8f98, mirror=True, sharp=40)                      # a bright metal strip along each paddle's outer edge
    box(ed, (0.031, 0.034, 0.1545), 0.0046, 0.046, 0.003); out.append(ed)
    # the hub the wheel clips on to, the gold ring of its quick-release, and the column
    hb = Part('hub', 'wheel', 0x3b3e46, sharp=40); k = 14 if rich else 8
    disc(hb, (0, 0), 0.034, -FACE - 0.001, 0.05, k, 0.03); out.append(hb)
    qr = Part('release', 'wheel', 0xc7982f, sharp=40); disc(qr, (0, 0), 0.037, 0.05, 0.058, k, None, True); out.append(qr)
    cl = Part('column', 'wheel', 0x23252b, sharp=60); disc(cl, (0, 0), 0.021, 0.058, 0.27, 10 if rich else 6); out.append(cl)
    return out


# =====================================================================
#  THE GLOVES (the wheel's own directions; the right hand, mirrored for the left)
# =====================================================================
def hand(q):
    """A fist round the grip, as a skeleton: Blender grows one smooth skin round it (the Skin modifier). The glove is in
    the team's colour over the back of the hand, the ball of the thumb and the first joint of each finger; the rest of
    each finger is dark, with a paler grip patch at its tip."""
    V = []; E = []
    def v(p, r): V.append((p, r)); return len(V) - 1
    def bone(a, b, wear): E.append((a, b, wear))
    round_grip = lambda deg, y, R=0.0305: (R * math.sin(math.radians(deg)), y, GRIP_Z + R * math.cos(math.radians(deg)))
    wrist = v(WRIST, 0.0235); mid = v((-0.044, -0.004, 0.1565), 0.0205)
    bone(wrist, mid, 'cuff')
    ca = v((-0.03, 0.019, 0.156), 0.0165); cb = v((-0.03, -0.021, 0.156), 0.0165)
    bone(mid, ca, 'back'); bone(mid, cb, 'back')
    for k in range(4):
        y = 0.0345 - k * 0.0228; r = 0.0098 if k == 3 else 0.0106; w = 'glove' if k % 2 == 0 else 'glove2'
        a = v(round_grip(-22, y), r * 1.06); b = v(round_grip(40, y), r); c = v(round_grip(104, y - 0.001), r * 0.96); d = v(round_grip(160, y - 0.002), r * 0.92); e = v(round_grip(203, y - 0.002, 0.029), r * 0.88)
        bone(ca if k < 2 else cb, a, 'back'); bone(a, b, 'back'); bone(b, c, w); bone(c, d, w); bone(d, e, 'tip')
    t0 = v((-0.04, 0.002, 0.132), 0.0148); t1 = v((-0.0362, 0.028, 0.115), 0.0122); t2 = v((-0.0318, 0.05, 0.102), 0.0106)
    bone(mid, t0, 'back'); bone(t0, t1, 'back'); bone(t1, t2, 'tip')
    p = Part('hand', 'hands', None, mirror=True)
    p.skin = dict(verts=V, bones=E, subsurf=1, ratio=1.0 if q == 0 else 0.46, wear=dict(glove=GLOVE, glove2=0x343842, tip=TIP, cuff=GLOVE, back='suit'))
    out = [p]
    # one moulded pad across the knuckles, with a raised rib in the car's second colour
    kn = Part('knuckle', 'hands', PAD, mirror=True, sharp=80); n = 8 if q == 0 else 6
    capsule(kn, round_grip(8, -0.036, 0.0415), round_grip(8, 0.036, 0.0415), 0.0088, n, 2 if q == 0 else 1); out.append(kn)
    if q == 0:
        rb = Part('rib', 'hands', 'accent', mirror=True, sharp=80)
        capsule(rb, round_grip(8, -0.027, 0.0492), round_grip(8, 0.027, 0.0492), 0.0034, 6, 1); out.append(rb)
    return out


# =====================================================================
#  THE ARMS (a limb's own directions: y from joint to joint)
# =====================================================================
STRIPE = lambda a: abs(a - 0.2) < 0.19 or abs(a + 0.58) < 0.19      # (which of a sleeve's sixteen strips, counted round the arm, are the pale stripes: two, with one between, along the top)


def limbs(q):
    """The forearm (from the elbow to the wrist) and the upper arm (shoulder to elbow), as skeletons for the Skin modifier.
    The sleeve is in the team's colour with twin pale stripes along the top; then a ribbed cuff, and the glove's long cuff."""
    out = []
    fa = Part('fore', 'armFore', None)
    L = LOWER; J = [(-0.012, 0.047), (0.075, 0.0478), (0.15, 0.0432), (L - 0.068, 0.0364), (L - 0.04, 0.0332), (L + 0.014, 0.0272)]
    fa.skin = dict(verts=[((0.0, y, 0.0), r) for y, r in J], bones=[(i, i + 1, 'x') for i in range(len(J) - 1)], subsurf=2 if q == 0 else 1, ratio=1.0,
                   colour=lambda c, a: (GLOVE if c[1] > L - 0.04 else 'cuff' if c[1] > L - 0.064 else 'accent' if c[1] > L - 0.073 else 'stripe' if q == 0 and STRIPE(a) else 'suit'))
    out.append(fa)
    if q == 0:
        ua = Part('upper', 'armUpper', None)
        J = [(-0.02, 0.058), (0.14, 0.054), (UPPER + 0.012, 0.0485)]
        ua.skin = dict(verts=[((0.0, y, 0.0), r) for y, r in J], bones=[(i, i + 1, 'x') for i in range(len(J) - 1)], subsurf=2, ratio=1.0,
                       colour=lambda c, a: 'stripe' if STRIPE(a) else 'suit')
        out.append(ua)
    return out


# =====================================================================
#  ROUND YOU (the car's own directions; the right-hand half)
# =====================================================================
def surf_y(m, z):
    """How high the top of the car's body is, m metres back from the nose and z out from the middle (as carshape.body_row)."""
    w = S.half(m); y0 = S.under(m); y1 = max(y0 + 0.02, S.top(m)); mid = (y0 + y1) / 2; hh = (y1 - y0) / 2
    e = lerp(0.8, 0.5, min(1, m / 1.65)); c = min(1.0, abs(z) / w) ** (1 / e)
    return mid + hh * math.sin(math.acos(c)) ** 0.6


def rim(steps, m_end=2.66):
    """The edge of the cockpit opening from its front to beside the driver: [(point, the way out from the opening)]."""
    pts = []
    for i in range(steps + 1):
        m = S.C0 + (m_end - S.C0) * (1 - math.cos(pi / 2 * i / steps))      # (closer together at the front, where the edge turns quickly)
        r = S.body_row(m, 3)[0]; pts.append((r[0], r[1], r[2]))
    out = []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; tx, tz = b[0] - a[0], b[2] - a[2]; l = math.hypot(tx, tz) or 1
        n = (tz / l, 0.0, -tx / l)
        if n[2] < 0 and p[2] > 0.01: n = (-n[0], 0.0, -n[2])
        if i == 0: n = (1.0, 0.0, 0.0)
        out.append((p, n))
    return out


def surround(q):
    out = []; steps = 22 if q == 0 else 11
    R = rim(steps)
    col = Part('collar', 'paint', 'paint', mirror=True, sharp=50, face=(0, 1, 0))
    inner = Part('collarIn', 'paint', 'paint', mirror=True, sharp=50, face=(0, 0, -1))      # (its inner face, seen from the seat)
    pad = Part('pad', 'tub', 0x1d1e23, mirror=True, sharp=70, face=(0, 1, 0))            # soft dark padding along the inside of the edge
    wall = Part('wall', 'tub', 0x0f1013, mirror=True, sharp=50, face=(0, 0, -1))
    c_rings = []; i_rings = []; p_rings = []; w_rings = []
    for p, n in R:
        # (at the very front the halo's pillar stands on the car's centre line: the surround tapers away to leave it room)
        f = smooth((abs(p[2]) - 0.03) / 0.05)
        at_ = lambda d, h: (p[0] + n[0] * d, h, p[2] + n[2] * d)
        on = lambda d, lift: (p[0] + n[0] * d, surf_y(S.L / 2 - (p[0] + n[0] * d), p[2] + n[2] * d) + lift, p[2] + n[2] * d)
        lip = 0.004 + 0.018 * f; wd = 0.04 * f
        # from the inside outwards: the painted inner face, a roll of dark padding along the top inner edge, then the painted top and its outer edge
        ring = [at_(-0.018, p[1] - 0.036), at_(-0.0185, p[1] + lip * 0.1), at_(-0.0215, p[1] + lip * 0.55), at_(-0.013, p[1] + lip + 0.002), at_(-0.001, p[1] + lip + 0.0022),
                at_(0.012, p[1] + lip + 0.001), on(0.02 * f + 0.014, 0.0085 * f + 0.004), on(wd + 0.016, 0.0075 * f + 0.002), on(wd + 0.023, -0.003)]
        if abs(p[2]) < 0.012: ring = [(x, y, 0.0) for x, y, z in ring]
        i_rings.append(ring[:2]); p_rings.append(ring[1:5]); c_rings.append(ring[4:])
        # inside: a ledge under the lip, then the tub's wall going down to the floor (the tub is wider inside than its opening)
        w_rings.append([at_(-0.018, p[1] - 0.034), at_(0.045, p[1] - 0.05), at_(0.052, FLOOR)] if abs(p[2]) >= 0.012 else [(p[0] - 0.018, p[1] - 0.034, 0.0), (p[0] + 0.045, p[1] - 0.05, 0.0), (p[0] + 0.052, FLOOR, 0.0)])
    S.loft(col, c_rings); S.loft(inner, i_rings); S.loft(pad, p_rings); S.loft(wall, w_rings); out += [col, inner, pad, wall]
    # the headrest's two sides, coming forward beside your helmet, in the car's paint
    hx, hy = S.at(S.HELMET[0]), S.HELMET[1]; k = 5 if q == 0 else 3
    hr = Part('headrest', 'paint', 'paint', mirror=True, sharp=70, bevel=0.006 if q == 0 else 0, segs=1)
    path = [(hx - math.cos(a) * 0.17, hy - 0.05, math.sin(a) * 0.168) for a in [0.55 + 1.4 * i / k for i in range(k + 1)]]
    S.tube(hr, path, 0.0475, 8 if q == 0 else 6, None, None, True); out.append(hr)      # (a touch fatter than the car's own dark one, which it covers; square-ended like it, so it never reaches forward over the mirrors)
    return out


def parts(q):
    """Every part at one level of detail: 0 the full one, 1 the lighter one for Low graphics."""
    return wheel(q) + hand(q) + limbs(q) + surround(q)


# ---- putting the wheel and the arms where the game will (the same sums as onWheel and reach in cockpit.js) ----
def wheel_to_car(p, turn=0.0, sd=1):
    """A point of the wheel (the right-hand one, or its mirror image for sd = -1) in the car, with the wheel turned."""
    x, y, z = p[0], p[1], p[2] * sd
    y, z = y * math.cos(turn) - z * math.sin(turn), y * math.sin(turn) + z * math.cos(turn)      # (the game's spin.rotation.x)
    c, s = math.cos(TILT), math.sin(TILT)
    return (WHEEL_AT[0] + x * c - y * s, WHEEL_AT[1] + x * s + y * c, z)


def reach(sd, turn=0.0):
    """Shoulder, elbow and wrist of one arm (the car's directions). The shoulder comes forward a little if the hand is far
    away; the elbow bends down and a little out, lifting and swinging out as the hand climbs towards the top of the wheel."""
    Sh = (SHOULDER[0], SHOULDER[1], SHOULDER[2] * sd); W = wheel_to_car(WRIST, turn, sd); most = UPPER + LOWER - 0.006
    d = sub(W, Sh); dist = math.sqrt(dot(d, d))
    if dist > most: Sh = add(Sh, mul(d, min(0.07, dist - most) / dist)); d = sub(W, Sh); dist = math.sqrt(dot(d, d))
    r = min(dist, most); d = norm(d)
    along = (UPPER * UPPER - LOWER * LOWER + r * r) / (2 * r); off = math.sqrt(max(0.0, UPPER * UPPER - along * along))
    lift = smooth((W[1] - wheel_to_car(WRIST)[1]) / 0.13)
    bend = (BEND[0], BEND[1] + 0.75 * lift, sd * (BEND[2] + 0.55 * lift)); bend = norm(sub(bend, mul(d, dot(bend, d))))
    return Sh, add(Sh, add(mul(d, along), mul(bend, off))), W


META = dict(wheelAt=[round(WHEEL_AT[0], 4), WHEEL_AT[1]], tilt=TILT, screen=SCREEN, face=FACE,
            controls=[[z, y, r, '#%06x' % col, label, dial] for z, y, r, col, label, dial in CONTROLS],
            wrist=list(WRIST), shoulder=[round(c, 4) for c in SHOULDER], upper=UPPER, lower=LOWER, bend=list(BEND),
            mirror=dict(x=round(S.at(S.MIRROR[0]) - 0.0046, 4), y=S.MIRROR[1], z=S.MIRROR[2], ry=0.042 * 0.87, rz=0.082 * 0.87, power=0.6))
