# Formula for Victory: the shape of the racing car, as plain lists of points and faces.
# An invented modern open-wheel single-seater: it is not a copy of any real car, and it carries no maker's marks.
#
# Everything here is in the GAME's own directions, in metres: x forwards (the nose tip is at +2.75), y up from the
# road, z to the car's right. Only the right-hand half of the car is described; build_car.py mirrors it.
# Distances along the car are often given as 'm': metres back from the nose tip (so x = 2.75 - m).
# The hard points (wheels, cockpit opening, helmet, wings, lights) are the same as the code-built car in formula.js,
# so the game's driving, cameras, cockpit view and bumps need no changes.
#
# parts(q) hands back the list of parts for one level of detail: q = 0 your own car, 1 a rival close by, 2 far away.
import math

pi = math.pi
L, W, R, DY = 5.5, 2.0, 0.36, 0.0
FL = 0.065                     # the top of the flat floor
C0, C1 = 2.02, 2.73            # the cockpit opening, front and back
TW_F, TW_R, RIM = 0.31, 0.39, 0.36 * 0.66


def lerp(a, b, t): return a + (b - a) * t
def clamp(v, lo, hi): return max(lo, min(hi, v))
def spow(v, p): return math.copysign(abs(v) ** p, v)
def at(m): return L / 2 - m
def smooth(t): t = clamp(t, 0, 1); return t * t * (3 - 2 * t)


def curve(points):
    """A smooth curve through the points that never overshoots (the same rule as curves.js in the game)."""
    xs = [p[0] for p in points]; ys = [p[1] for p in points]; n = len(xs)
    d = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [0.0] * n; m[0] = d[0]; m[n - 1] = d[n - 2]
    for i in range(1, n - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else (d[i - 1] + d[i]) / 2
    for i in range(n - 1):
        if d[i] == 0: m[i] = m[i + 1] = 0; continue
        a = m[i] / d[i]; b = m[i + 1] / d[i]; h = a * a + b * b
        if h > 9: t = 3 / math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]

    def f(x):
        if x <= xs[0]: return ys[0]
        if x >= xs[-1]: return ys[-1]
        i = 0
        while x > xs[i + 1]: i += 1
        h = xs[i + 1] - xs[i]; t = (x - xs[i]) / h; t2 = t * t; t3 = t2 * t
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
    return f


# ---- the middle body from nose to tail: its top, its underside and its half-width (from 1.1 m back they are the
# ---- code-built car's own lines, so the cockpit view still fits; the nose is new: lower, wider and rounder) ----
top = curve([[0.02, 0.205], [0.12, 0.232], [0.3, 0.285], [0.55, 0.385], [0.8, 0.485], [1.1, 0.58], [1.65, 0.625], [2.0, 0.64], [2.6, 0.665], [2.9, 0.66], [3.3, 0.62], [3.95, 0.52], [4.5, 0.43], [4.95, 0.37], [5.25, 0.34]])
under = curve([[0.02, 0.14], [0.12, 0.128], [0.3, 0.14], [0.55, 0.185], [0.8, 0.235], [1.1, 0.27], [1.5, 0.2], [1.72, 0.09], [1.98, FL], [4.4, FL], [4.62, 0.12], [4.95, 0.22], [5.25, 0.27]])
half = curve([[0.02, 0.085], [0.12, 0.1], [0.3, 0.118], [0.55, 0.142], [1.1, 0.19], [1.65, 0.27], [2.0, 0.31], [2.6, 0.33], [3.0, 0.33], [3.6, 0.3], [4.1, 0.2], [4.5, 0.13], [4.95, 0.07], [5.25, 0.05]])
def opening(m): return 0 if m <= C0 or m >= C1 else 0.235 * math.sin(pi * (m - C0) / (C1 - C0)) ** 0.45
spine_top = curve([[2.74, 0.925], [2.86, 0.955], [3.1, 0.94], [3.5, 0.85], [4.1, 0.66], [4.75, 0.44]])
spine_half = curve([[2.74, 0.1], [3.1, 0.095], [3.9, 0.06], [4.75, 0.03]])
HELMET = (2.5, 0.755); MIRROR = (2.02, 0.7, 0.47)


class Part:
    """One piece of the car. mat: paint (takes the livery picture), plain (the team's main colour), trim (carbon,
    rubber and metal, each piece in its own colour), tail (red lamps), chrome (mirror glass).
    uv: how the livery picture is laid on it: 'drape' from above, 'strip' from the side. node: what it moves with."""
    def __init__(s, name, mat='trim', uv=None, col=None, node='body', loose=None, sharp=40, bevel=0.0, mirror=True, face=None, inside=False):
        s.name, s.mat, s.uv, s.col, s.node, s.loose, s.sharp, s.bevel, s.mirror = name, mat, uv, col, node, loose, sharp, bevel, mirror
        s.face, s.inside = face, inside        # (face: the way an open sheet's lit side looks; inside: a cup seen from within)
        s.v = []; s.f = []


def loft(p, rings, closed=False, cap0=False, cap1=False):
    """Join rows of points into a skin (closed: each row is a loop; cap0 / cap1: close the first / last row)."""
    K = len(rings[0]); base = len(p.v)
    for r in rings: p.v.extend(r)
    kn = K if closed else K - 1
    for i in range(len(rings) - 1):
        for k in range(kn):
            a = base + i * K + k; b = base + i * K + (k + 1) % K
            p.f.append((a, a + K, b + K, b))
    if cap0: p.f.append(tuple(base + k for k in range(K - 1, -1, -1)))
    if cap1: p.f.append(tuple(base + (len(rings) - 1) * K + k for k in range(K)))
    return p


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a): l = math.sqrt(dot(a, a)) or 1; return (a[0] / l, a[1] / l, a[2] / l)


def spline(pts, n, before=None):
    """n + 1 points along a smooth line through pts (Catmull-Rom). before: a point the line comes from, if any."""
    P = [before or pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(n + 1):
        u = i / n * (len(pts) - 1); k = min(int(u), len(pts) - 2); t = u - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(tuple(0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(len(p1))))
    return out


def rounded(pts, k):
    """A closed outline with its corners rounded off: k points along each side (k = 1 leaves it as it is)."""
    if k < 2: return list(pts)
    n = len(pts); out = []
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        for j in range(k):
            t = j / k
            out.append(tuple(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t ** 3) for c in range(2)))
    return out


def blade(p, a, b, chord, thick, sides, ref=(1, 0, 0), cap=True, ka=1.0, kb=1.0):
    """A straight strut from a to b with a flattened, streamlined section (chord wide along 'ref', 'thick' deep)."""
    t = norm(sub(b, a)); c = sub(ref, mul(t, dot(ref, t)))
    if dot(c, c) < 1e-6: c = (0, 1, 0)
    c = norm(c); n = cross(t, c); rings = []
    for q, k in ((a, ka), (b, kb)):
        rings.append([add(q, add(mul(c, math.cos(j / sides * 2 * pi) * chord / 2 * k), mul(n, math.sin(j / sides * 2 * pi) * thick / 2 * k))) for j in range(sides)])
    return loft(p, rings, True, cap, cap)


def plate(p, outline, z0, z1, cap0=True, cap1=True):
    """A flat plate standing along the car, from its outline [(x, y)] seen from the side, between z0 and z1."""
    return loft(p, [[(x, y, z0) for x, y in outline], [(x, y, z1) for x, y in outline]], True, cap0, cap1)


def slab(p, outline, y0, y1, cap0=True, cap1=True):
    """A flat slab lying on the car, from its outline [(x, z)] seen from above, between heights y0 and y1."""
    return loft(p, [[(x, y0, z) for x, z in outline], [(x, y1, z) for x, z in outline]], True, cap0, cap1)


def box(p, c, sx, sy, sz):
    x, y, z = c; o = len(p.v)
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (-1, 1): p.v.append((x + dx * sx / 2, y + dy * sy / 2, z + dz * sz / 2))
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): p.f.append(tuple(o + i for i in f))
    return p


# =====================================================================
#  THE BODY
# =====================================================================
def body_row(m, n):
    """Points round the right half of the middle body, from the cockpit's edge (or the top) down to the underside."""
    x = at(m); w = half(m); y0 = under(m); y1 = max(y0 + 0.02, top(m)); mid = (y0 + y1) / 2; hh = (y1 - y0) / 2
    e = lerp(0.8, 0.5, min(1, m / 1.65)); o = opening(m)
    a_rim = math.acos(min(0.98, o / w) ** (1 / e)) if o > 0.001 else pi / 2
    row = []
    for j in range(n):
        a = a_rim - (j / (n - 1)) * (a_rim + pi / 2); c = max(0.0, math.cos(a)); sn = math.sin(a)
        row.append((x, mid + hh * spow(sn, 0.6), 0.0 if j == n - 1 or (j == 0 and o <= 0.001) else w * c ** e))
    return row


def stations(N, a=0.02, b=5.25, cockpit=True):
    span = C1 - C0; ms = [lerp(a, b, i / N) for i in range(N + 1)]
    if cockpit:
        for t in (0, 0.015, 0.05, 0.11, 0.2): ms += [C0 + span * t, C1 - span * t]
    ms.sort(); out = []
    for m in ms:
        if not out or m - out[-1] > 0.012: out.append(m)
    return out


def body(q):
    N = (66, 30, 13)[q]; n = (16, 9, 5)[q]; ms = stations(N, cockpit=q < 2)
    p = Part('body', 'paint', 'drape', sharp=50)
    rings = [body_row(m, n) for m in ms]
    # the nose tip: a few shrinking rows, so it ends in a rounded point
    first = rings[0]; cy = (first[0][1] + first[-1][1]) / 2; tip = []
    for k in range((4, 2, 1)[q], 0, -1):
        th = k / (4, 2, 1)[q] * 1.25; s = math.cos(th)
        tip.append([(first[0][0] + 0.07 * math.sin(th), cy + (y - cy) * s, z * s) for (_, y, z) in first])
    loft(p, tip + rings, False, True, True)
    return p


def pit(q):
    """The inside of the cockpit: dark walls dropping from the opening's edge to a floor."""
    p = Part('pit', 'trim', col=0x0b0c0f, face=(0, 1, 0)); yF = 0.24; rings = []
    for m in [m for m in stations((66, 30, 13)[q]) if C0 - 0.03 < m < C1 + 0.03]:
        a = body_row(m, 3)[0]; o = opening(m)
        rings.append([(a[0], a[1], a[2]), (a[0], yF, o * 0.92), (a[0], yF, 0.0)])
    return loft(p, rings)


def rim_points(steps):
    """The edge of the cockpit opening, right-hand side, front to back (the padded rim follows it)."""
    span = C1 - C0; out = []
    for i in range(steps + 1):
        m = C0 + span * (0.5 - 0.5 * math.cos(pi * i / steps)); r = body_row(m, 3)[0]
        out.append((r[0], r[1] + 0.004, r[2]))
    return out


# ---- the sidepods: a wide, shallow air intake set high, cut away deeply underneath, the top sloping down to the floor
POD_ZO = curve([[2.2, 0.745], [2.5, 0.8], [3.0, 0.81], [3.5, 0.72], [3.9, 0.53], [4.3, 0.33]])
POD_Y1 = curve([[2.2, 0.615], [2.45, 0.645], [2.9, 0.625], [3.4, 0.5], [3.85, 0.32], [4.3, 0.15]])
POD_Y0 = curve([[2.2, 0.415], [2.5, 0.375], [2.9, 0.26], [3.25, 0.12], [3.5, 0.055], [4.3, 0.055]])


def pod_ring(m, K, k=1.0, shift=0.0):
    zi = clamp(half(m) - 0.07, 0.05, 0.26); zb = POD_ZO(m); ya = POD_Y0(m); yb = max(ya + 0.03, POD_Y1(m))
    cz, rz, cy, ry = (zi + zb) / 2, (zb - zi) / 2, (ya + yb) / 2, (yb - ya) / 2
    front = 1 - smooth((m - 2.2) / 0.9); row = []           # (front: 1 at the intake, fading to 0 further back)
    for j in range(K):
        a = (j / K) * 2 * pi - pi / 2; c = math.cos(a); sn = math.sin(a)
        ez = 0.5 if sn >= 0 or c < 0 else lerp(0.5, 0.95, front)      # (the lower outer corner is cut away at the front)
        z = cz + rz * k * spow(c, ez); y = cy + ry * k * spow(sn, 0.55)
        x = at(m) + shift + front * 0.07 * (y - cy) / ry * k           # (the top lip reaches further forward than the bottom)
        row.append((x, y, z))
    return row


def pods(q):
    N = (26, 11, 5)[q]; K = (24, 14, 8)[q]
    p = Part('pod', 'paint', 'drape', sharp=50)
    rings = [pod_ring(2.2, K, 0.8, 0.0), pod_ring(2.2, K, 0.93, 0.022), pod_ring(2.215, K, 1.0, 0.012)] if q < 2 else [pod_ring(2.2, K, 0.8)]
    rings += [pod_ring(lerp(2.25, 4.3, i / N), K) for i in range(N + 1)]
    loft(p, rings, True, q == 2, True)
    out = [p]
    if q < 2:   # the dark mouth of the intake, going back into the pod
        mth = Part('podmouth', 'trim', col=0x08090b, inside=True)
        loft(mth, [pod_ring(2.2, K, 0.8, 0.0), pod_ring(2.3, K, 0.66, 0.0), pod_ring(2.48, K, 0.4, 0.0)], True, False, True)
        out.append(mth)
    return out


# ---- the airbox over the driver's head and the engine cover's spine behind it, flaring out into the body's shoulders
def spine_ring(m, n, k=1.0):
    yt = spine_top(m); yb = top(m) - 0.1; wt = spine_half(m); flare = clamp(half(m) - wt - 0.05, 0.0, 0.17); row = []
    for j in range(n):
        a = (j / (n - 1)) * pi / 2; h = math.sin(a)
        row.append((at(m), lerp(yb, yt, h), 0.0 if j == n - 1 else (wt + flare * (1 - h) ** 2.6) * math.cos(a) ** 0.6))
    return row


def intake_oval(x, n, k):
    cy = 0.842; return [(x, cy + 0.064 * k * math.sin(-pi / 2 + pi * j / (n - 1)), 0.0 if j in (0, n - 1) else 0.082 * k * math.cos(-pi / 2 + pi * j / (n - 1)) ** 0.8) for j in range(n)]


def spine(q):
    N = (22, 9, 4)[q]; n = (9, 5, 3)[q]
    p = Part('spine', 'paint', 'strip', sharp=50); out = [p]
    rings = [spine_ring(lerp(2.78, 4.78, i / N), n) for i in range(N + 1)]
    if q < 2:
        a = spine_ring(2.745, n); o1 = intake_oval(at(2.726), n, 1.1); o0 = intake_oval(at(2.73), n, 1.0)
        mix = [tuple(lerp(a[j][i], o1[j][i], 0.45) for i in range(3)) for j in range(n)]; mix = [(at(2.732), y, z) for (_, y, z) in mix]
        loft(p, [o0, o1, mix, a] + rings)
        mth = Part('airmouth', 'trim', col=0x08090b, inside=True)
        loft(mth, [o0, intake_oval(at(2.8), n, 0.88), intake_oval(at(2.95), n, 0.5)], False, False, True); out.append(mth)
    else:
        loft(p, [spine_ring(2.74, n)] + rings, False, True, False)
    return out


def fin(q):
    """The shark fin along the top of the engine cover."""
    o = [(at(m), y) for m, y in [[3.2, 0.9], [3.45, 0.928], [3.9, 0.935], [4.45, 0.915], [4.7, 0.83], [4.79, 0.62], [4.78, 0.44]]]
    m = 4.75
    while m >= 3.2: o.append((at(m), spine_top(m) - 0.03)); m -= 0.25
    return plate(Part('fin', 'paint', 'strip', sharp=30, bevel=0.003), o, 0.0, 0.007, False, True)


# =====================================================================
#  THE FLOOR AND THE DIFFUSER
# =====================================================================
FLOOR = [[1.6, 0.0], [1.6, 0.17], [1.95, 0.3], [2.08, 0.62], [2.22, 0.8], [2.6, 0.845], [3.3, 0.85], [3.85, 0.83], [4.12, 0.7], [4.28, 0.57], [4.42, 0.5], [4.42, 0.0]]
def ramp(m): return FL - 0.01 + 0.317 * max(0.0, m - 4.36) ** 1.6


def floor(q):
    out = []
    p = slab(Part('floor', 'trim', col=0x16181c, sharp=30, bevel=0.004 if q == 0 else 0), [(at(m), z) for m, z in FLOOR], FL - 0.02, FL); out.append(p)
    # the diffuser: the floor sweeping up at the back, between two side walls, with fences under it
    d = Part('diffuser', 'trim', col=0x0c0d10, sharp=30, face=(0, -1, 0)); n = (7, 4, 2)[q]
    loft(d, [[(at(m), ramp(m), 0.0), (at(m), ramp(m), 0.5)] for m in [lerp(4.36, 5.2, i / n) for i in range(n + 1)]]); out.append(d)
    for z in ((0.0, 0.17, 0.335, 0.5), (0.0, 0.5), (0.5,))[q]:
        outer = z == 0.5; o = [(at(m), ramp(m)) for m in [lerp(4.36, 5.2, i / n) for i in range(n + 1)]]
        o += [(at(m), FL - 0.02 if outer else max(FL - 0.02, ramp(m) - 0.06)) for m in [lerp(5.2, 4.36, i / n) for i in range(n + 1)]]
        f = Part('fence', 'trim', col=0x16181c, sharp=30)
        plate(f, o, 0.0 if z == 0 else z - 0.005, 0.005 if z == 0 else z + 0.005, z != 0, True); out.append(f)
    if q == 0:
        out.append(box(Part('plank', 'trim', col=0x2a2118), ((at(1.65) + at(4.4)) / 2, FL - 0.026, 0.075), at(1.65) - at(4.4), 0.012, 0.15))
        # a slim raised wing along the floor's edge, on little stays
        ew = Part('edgewing', 'trim', col=0x16181c, loose='winglet', bevel=0.002)
        slab(ew, [(at(m), z) for m, z in [[2.95, 0.80], [3.0, 0.875], [3.8, 0.87], [3.9, 0.80]]], FL + 0.036, FL + 0.044)
        for m in (3.08, 3.45, 3.8): box(ew, (at(m), FL + 0.018, 0.835), 0.03, 0.04, 0.006)
        out.append(ew)
    if q < 2:   # curved fences standing at the front of the floor, steering the air outwards
        for i, (z0, z1, h) in enumerate(((0.36, 0.5, 0.15), (0.5, 0.64, 0.125), (0.64, 0.76, 0.1))[:3 if q == 0 else 2]):
            f = Part('vane', 'trim', col=0x16181c, sharp=30); n = (8, 4)[q]; rows = []
            for k in range(n + 1):
                t = k / n; m = lerp(2.0 + i * 0.05, 2.62 + i * 0.05, t); z = lerp(z0, z1, smooth(t) ** 1.3); y = FL + h * math.sin(pi * t ** 0.7) ** 0.7
                rows.append([(at(m), FL - 0.005, z - 0.004), (at(m), y, z - 0.004), (at(m), y, z + 0.004), (at(m), FL - 0.005, z + 0.004)])
            loft(f, rows, False, True, True); out.append(f)
    return out


# =====================================================================
#  WINGS
# =====================================================================
def aerofoil(le, chord, tilt, th, camber, z, n):
    """A wing's cross-section as a loop of points: front edge at le = (x, y), the back edge raised by 'tilt'."""
    c, s = math.cos(tilt), math.sin(tilt); pts = []
    fs = [0.5 - 0.5 * math.cos(pi * i / n) for i in range(n + 1)]
    for f in fs: pts.append((f, th * 0.5 * math.sin(pi * f ** 0.6) + 0.0015))
    for f in reversed(fs): pts.append((f, -(th * 0.7 + camber) * math.sin(pi * f ** 0.5) - 0.0015))
    return [(le[0] - c * f * chord + s * h, le[1] + s * f * chord + c * h, z) for f, h in pts]


def wing(p, zs, where, n):
    return loft(p, [aerofoil(*where(z), z, n) for z in zs], True, zs[0] > 0.001, True)


FW_TIP = 0.955
FW = [   # each element: front edge at the middle (m), sweep back by the tips, height, length at the middle and tips, tilt, rise part-way out
    [0.0, 0.3, 0.076, 0.3, 0.2, 0.05, 0.0],
    [0.25, 0.27, 0.104, 0.19, 0.17, 0.2, 0.014],
    [0.385, 0.235, 0.148, 0.165, 0.15, 0.34, 0.03],
    [0.49, 0.2, 0.2, 0.145, 0.125, 0.5, 0.046]]


def front_wing(q):
    out = []; ns = (10, 4, 2)[q]; n = (6, 3, 2)[q]
    zs = [FW_TIP * (1 - (1 - i / ns) ** 1.25) for i in range(ns + 1)]
    for j, (m0, sweep, y, c0, c1, tilt, rise) in enumerate(FW):
        if q == 2 and j in (1, 3): continue
        def where(z, m0=m0, sweep=sweep, y=y, c0=c0, c1=c1, tilt=tilt, rise=rise):
            t = z / FW_TIP; droop = 0.03 * smooth((t - 0.8) / 0.2) * (j / 3)       # (the flaps curl down into the end plate)
            return ((at(m0 + sweep * t * t), y + rise * math.sin(pi * min(1, t * 1.1)) - droop), lerp(c0, c1, t), tilt * (1 - 0.35 * smooth((t - 0.75) / 0.25)), 0.014, 0.022)
        p = Part('fwing%d' % j, 'trim' if j == 0 else 'paint', None if j == 0 else 'drape', col=0x16181c if j == 0 else None, sharp=45)
        out.append(wing(p, zs, where, n))
    # the end plate, with a little foot along its bottom edge (a bump can knock it off: see damage.js)
    ep = Part('plate', 'paint', 'drape', loose='plate', sharp=30, bevel=0.003 if q == 0 else 0)
    o = [(at(m), y) for m, y in [[0.27, 0.062], [0.74, 0.062], [0.765, 0.29], [0.72, 0.338], [0.6, 0.335], [0.45, 0.25], [0.33, 0.15]]]
    plate(ep, rounded(o, (3, 1, 1)[q]), FW_TIP - 0.004, FW_TIP + 0.012)
    if q == 0: slab(ep, [(at(0.3), FW_TIP + 0.01), (at(0.72), FW_TIP + 0.01), (at(0.7), 0.998), (at(0.42), 0.998)], 0.062, 0.07)
    out.append(ep)
    return out


RW_TIP = 0.53
def spoon(z): return 0.03 * (z / RW_TIP) ** 2
FLAP = dict(m=5.36, y=0.865, chord=0.14, tilt=0.55)


def rear_wing(q):
    out = []; ns = (6, 2, 1)[q]; n = (6, 3, 2)[q]; zs = [RW_TIP * i / ns for i in range(ns + 1)]
    out.append(wing(Part('rwing', 'trim', col=0x16181c, sharp=45), zs, lambda z: ((at(5.1), 0.765 + spoon(z)), 0.3, 0.24, 0.022, 0.045), n))
    # the upper flap. On your own car it is a part of its own, so DRS can swing it open about its back edge
    f = Part('flap', 'plain', node='flap' if q == 0 else 'body', sharp=45)
    out.append(wing(f, zs, lambda z: ((at(FLAP['m']), FLAP['y'] + spoon(z) * 0.6), FLAP['chord'], FLAP['tilt'], 0.012, 0.02), n))
    if q < 2:
        out.append(wing(Part('beam', 'trim', col=0x16181c, sharp=45), zs, lambda z: ((at(5.06), 0.4), 0.17, 0.28, 0.014, 0.025), n))
    if q == 0:
        out.append(wing(Part('beam2', 'trim', col=0x16181c, sharp=45), zs, lambda z: ((at(5.2), 0.455), 0.11, 0.52, 0.01, 0.015), n))
    # the end plates: tall at the back, cut away low at the front
    ep = Part('rplate', 'paint', 'strip', sharp=30, bevel=0.003 if q == 0 else 0)
    o = [[5.03, 0.33], [4.99, 0.48], [5.0, 0.68], [5.035, 0.83], [5.085, 0.915], [5.16, 0.948], [5.44, 0.95], [5.492, 0.925], [5.5, 0.86], [5.5, 0.5], [5.45, 0.4], [5.35, 0.33]]
    plate(ep, rounded([(at(m), y) for m, y in o], (3, 1, 1)[q]), RW_TIP - 0.002, RW_TIP + 0.012); out.append(ep)
    # the swan-neck pylon that holds the wing up from the tail
    py = Part('pylon', 'trim', col=0x16181c, sharp=30, bevel=0.003 if q == 0 else 0)
    o = [[4.84, 0.37], [4.93, 0.37], [5.05, 0.6], [5.13, 0.8], [5.18, 0.855], [5.27, 0.86], [5.27, 0.835], [5.19, 0.83], [5.1, 0.82], [5.0, 0.62], [4.88, 0.42]]
    plate(py, [(at(m), y) for m, y in o], 0.0, 0.014, False, True); out.append(py)
    # lamps: the rain light on the very back of the car, and a red strip on the back edge of each end plate
    lamp = Part('rainlight', 'tail', sharp=30); box(lamp, (at(5.262), 0.305, 0.0125), 0.03, 0.1, 0.025)
    if q == 0: box(lamp, (at(5.5) - 0.004, 0.66, RW_TIP + 0.005), 0.012, 0.16, 0.014)
    out.append(lamp)
    if q < 2:   # the exhaust: one fat tailpipe poking out under the wing
        ex = Part('exhaust', 'trim', col=0x2c2d31, sharp=60); k = (8, 5)[q]
        ring = lambda x, r: [(x, 0.415 + r * math.cos(pi * j / k), r * math.sin(pi * j / k)) for j in range(k + 1)]
        loft(ex, [ring(at(5.0), 0.05), ring(at(5.22), 0.05), ring(at(5.215), 0.04), ring(at(5.06), 0.036)]); out.append(ex)
    return out


# =====================================================================
#  THE HALO, THE COCKPIT'S EDGE, MIRRORS AND SMALL PARTS
# =====================================================================
def tube(p, path, radius, sides, first_dir=None, ry=None, cap1=True, last_dir=None):
    """A round (or oval: ry) tube along a path of points."""
    rings = []
    for i, c in enumerate(path):
        t = norm(sub(path[min(i + 1, len(path) - 1)], path[max(i - 1, 0)]))
        if i == 0 and first_dir: t = first_dir
        if i == len(path) - 1 and last_dir: t = last_dir
        up = (0, 1, 0); n = sub(up, mul(t, dot(up, t)))
        if dot(n, n) < 1e-6: n = (1, 0, 0)
        n = norm(n); b = cross(t, n); r = radius(i / (len(path) - 1)) if callable(radius) else radius
        rings.append([add(c, add(mul(b, math.cos(j / sides * 2 * pi) * r), mul(n, math.sin(j / sides * 2 * pi) * (ry or r)))) for j in range(sides)])
    return loft(p, rings, True, False, cap1)


def halo(q):
    out = []; col = 0x5b6068
    hp = [[2.08, 0.87, 0.0], [2.12, 0.868, 0.12], [2.24, 0.855, 0.24], [2.42, 0.835, 0.295], [2.65, 0.8, 0.305], [2.85, 0.74, 0.3], [3.0, 0.655, 0.292], [3.08, 0.6, 0.285]]
    path = spline([(at(m), y, z) for m, y, z in hp], (26, 10, 5)[q], (at(hp[1][0]), hp[1][1], -hp[1][2]))   # (it comes from the other side, so it crosses the middle squarely)
    h = Part('halo', 'trim', col=col, sharp=60)
    tube(h, path, lambda t: 0.036 if t > 0.82 else 0.031, (8, 5, 3)[q], (0, 0, 1), 0.026); out.append(h)
    # the single pillar in front of the driver: a thin blade, so the driver can see round it
    pl = Part('pillar', 'trim', col=col, sharp=60); k = (8, 4, 2)[q]; rows = []
    for (m, y, a, b) in ((1.9, top(1.9) - 0.03, 0.1, 0.022), (1.98, 0.7, 0.06, 0.014), (2.04, 0.79, 0.05, 0.014), (2.085, 0.868, 0.06, 0.034)):
        rows.append([(at(m) + a * math.cos(pi * j / k), y, 0.0 if j in (0, k) else b * math.sin(pi * j / k)) for j in range(k + 1)])
    loft(pl, rows); out.append(pl)
    return out


def cockpit_trim(q):
    out = []
    if q < 2:   # the headrest: a padded horseshoe round the back of the helmet
        hx, hy = at(HELMET[0]), HELMET[1]; k = (8, 4)[q]
        path = [(hx - math.cos(a) * 0.17, hy - 0.05, math.sin(a) * 0.168) for a in [1.95 * i / k for i in range(k + 1)]]
        out.append(tube(Part('headrest', 'trim', col=0x0b0c0f, sharp=60), path, 0.045, (8, 5)[q], (0, 0, 1)))
    if q == 0:   # the padded edge of the cockpit opening
        out.append(tube(Part('rim', 'trim', col=0x0b0c0f, sharp=60), rim_points(22), 0.013, 6, (0, 0, 1), None, False, (0, 0, -1)))
    return out


def mirrors(q):
    """A mirror on a stalk, out beyond the cockpit's side (a bump can knock it off)."""
    mx, my, mz = at(MIRROR[0]), MIRROR[1], MIRROR[2]; K = (14, 8)[q]; out = []
    sh = Part('mirror', 'plain', loose='mirror', sharp=50)
    ring = lambda x, s, k=1: [(x, my + 0.042 * s * spow(math.sin(a), 0.6), mz + 0.082 * s * spow(math.cos(a), 0.6) * k) for a in [2 * pi * j / K for j in range(K)]]
    loft(sh, [ring(mx - 0.006, 0.86), ring(mx - 0.008, 1.0), ring(mx + 0.02, 1.0), ring(mx + 0.045, 0.82), ring(mx + 0.062, 0.45)], True, False, True); out.append(sh)
    gl = Part('mirrorglass', 'chrome', loose='mirror', sharp=30, face=(-1, 0, 0)); loft(gl, [ring(mx - 0.004, 0.86), ring(mx - 0.004, 0.02)], True, False, True); out.append(gl)
    st = Part('mirrorstalk', 'trim', col=0x16181c, loose='mirror', sharp=60)
    blade(st, (mx + 0.01, my - 0.03, mz - 0.03), (mx - 0.03, top(MIRROR[0]) - 0.05, half(MIRROR[0]) - 0.02), 0.05, 0.012, (6, 4)[q])
    if q == 0: blade(st, (mx + 0.01, my - 0.035, mz + 0.04), (at(2.3), 0.6, 0.6), 0.03, 0.008, 4)   # a stay down to the sidepod
    out.append(st)
    return out


def small_parts(q):
    out = []
    if q == 0:
        # the little TV camera pod on top of the airbox, and the air-speed probe on the nose
        cam = Part('camera', 'trim', col=0x16181c, sharp=40, bevel=0.004)
        y = spine_top(2.95); slab(cam, [(at(2.89), 0.0), (at(2.9), 0.1), (at(3.0), 0.1), (at(3.03), 0.0)], y + 0.02, y + 0.052, True, True)
        slab(cam, [(at(2.92), 0.0), (at(2.92), 0.012), (at(3.0), 0.012), (at(3.0), 0.0)], y - 0.01, y + 0.021, False, False); out.append(cam)
        pr = Part('probe', 'trim', col=0x8a8f98, sharp=60)
        blade(pr, (at(0.9), top(0.9) - 0.01, 0.0), (at(0.9), top(0.9) + 0.07, 0.0), 0.02, 0.006, 4); blade(pr, (at(0.9), top(0.9) + 0.07, 0.0), (at(0.82), top(0.9) + 0.07, 0.0), 0.007, 0.007, 4, (0, 1, 0))
        pr.mirror = False; out.append(pr)
    return out


# =====================================================================
#  SUSPENSION: the links at each corner (they follow the wheel: see suspension.js)
# =====================================================================
def corner_links(front):
    tw = TW_F if front else TW_R; x = at(1.1 if front else 4.7); z = W / 2 - tw / 2; zj = z - (tw * 0.28 + 0.03)
    if front:
        zb = 0.17
        return [[0.022, x, [0.1, -0.55], 0.31, zb, R - 0.15, zj], [0.022, x, [0.04, -0.48], 0.54, zb, R + 0.15, zj], [0.018, x, [-0.03], 0.57, 0.15, R - 0.13, zj - 0.02], [0.014, x + 0.09, [0.03], 0.53, zb, R + 0.12, zj]]
    zb = 0.09
    return [[0.022, x, [0.55, -0.08], 0.19, zb, R - 0.16, zj], [0.022, x, [0.42, -0.04], 0.37, zb, R + 0.14, zj], [0.018, x, [0.2], 0.16, 0.12, R + 0.12, zj], [0.036, x, [0], R - 0.03, 0.08, R, zj + 0.02], [0.014, x - 0.1, [-0.04], 0.2, zb, R - 0.14, zj]]


def links(q, front):
    p = Part('link' + ('F' if front else 'R'), 'trim', col=0x16181c, node=('linkF' if front else 'linkR') if q < 2 else 'body', sharp=50)
    ls = corner_links(front); sides = (8, 4, 3)[q]
    if q == 2: ls = ls[:2]
    for i, (t, x0, legs, yi, zi, yo, zo) in enumerate(ls):
        shaft = not front and i == 3
        for dx in legs:
            if shaft: blade(p, (x0 + dx, yi, zi), (x0, yo, zo), 0.04, 0.04, sides)
            else: blade(p, (x0 + dx, yi, zi), (x0, yo, zo), t * (2.6 if i < 2 else 1.8), t * 0.8, sides)
    return p


# =====================================================================
#  WHEELS (in the wheel's own directions: x forwards, y up, z out from the car; the middle of the wheel is 0, 0, 0)
# =====================================================================
def tyre_profile(front, q):
    """The tyre's outline to be spun round the axle: [distance from the axle, distance along it, v on the tyre's picture]."""
    tw = TW_F if front else TW_R; h = R - RIM
    half_p = ([[0.0, 0.8, 0.0], [0.1, 0.9, 0.05], [0.3, 0.985, 0.11], [0.5, 1.0, 0.16], [0.68, 0.985, 0.2], [0.84, 0.94, 0.23], [0.95, 0.85, 0.26], [1.0, 0.68, 0.3], [1.012, 0.35, 0.4]],
              [[0.0, 0.82, 0.0], [0.3, 0.985, 0.11], [0.62, 0.99, 0.19], [0.92, 0.88, 0.25], [1.0, 0.66, 0.3], [1.012, 0.3, 0.41]],
              [[0.0, 0.85, 0.0], [0.5, 1.0, 0.16], [0.95, 0.85, 0.27], [1.0, 0.45, 0.36]])[q]
    out = [[RIM + h * a, -tw / 2 * k, v] for a, k, v in half_p] + [[RIM + h * 1.014, 0.0, 0.5]] + [[RIM + h * a, tw / 2 * k, 1 - v] for a, k, v in reversed(half_p)]
    return [[round(r, 4), round(z, 4), round(v, 3)] for r, z, v in out]


def lathe(p, prof, seg):
    """Spin an outline [(radius, z)] round the wheel's axle."""
    return loft(p, [[(r * math.cos(2 * pi * i / seg), r * math.sin(2 * pi * i / seg), z) for r, z in prof] for i in range(seg)] + [[(r, 0.0, z) for r, z in prof]])


def wheel(q, front):
    tw = TW_F if front else TW_R; s = 'F' if front else 'R'; zf = tw * 0.43; seg = (32, 16)[q]; out = []
    # the rim: its barrel and bright outer lip
    rim = Part('rim' + s, 'trim', col=0x2b2e33, node='rim' + s, sharp=35, mirror=False)
    lathe(rim, [(RIM, -tw * 0.45), (RIM, zf - 0.012), (RIM + 0.006, zf + 0.004), (RIM * 0.965, zf + 0.008), (RIM * 0.94, zf - 0.004)], seg); out.append(rim)
    # the wheel cover: a shallow dish with a raised centre
    cv = Part('cover' + s, 'trim', col=0x101114, node='rim' + s, sharp=35, mirror=False)
    lathe(cv, [(RIM * 0.94, zf - 0.004), (RIM * 0.86, zf - 0.016), (RIM * 0.5, zf - 0.03), (RIM * 0.33, zf - 0.02), (RIM * 0.3, zf - 0.002), (0.0005, zf + 0.002)], seg); out.append(cv)
    # raised vanes on the cover (so you can see the wheel turning), and the centre nut
    vn = Part('vanes' + s, 'trim', col=0x8d9199, node='rim' + s, sharp=35, mirror=False)
    nv = 7
    for i in range(nv):
        a = 2 * pi * i / nv; c, sn = math.cos(a), math.sin(a); o = len(vn.v)
        for (r, w, z) in ((RIM * 0.36, 0.014, zf - 0.019), (RIM * 0.36, 0.014, zf - 0.008), (RIM * 0.86, 0.03, zf - 0.016), (RIM * 0.86, 0.03, zf - 0.004)):
            for sg in (-1, 1): vn.v.append((r * c - sg * w * sn, r * sn + sg * w * c, z))
        for f in ((0, 2, 6, 4), (1, 5, 7, 3), (2, 3, 7, 6), (0, 4, 5, 1), (0, 1, 3, 2), (4, 6, 7, 5)): vn.f.append(tuple(o + k for k in f))
    k6 = [(RIM * 0.13 * math.cos(pi / 3 * j), RIM * 0.13 * math.sin(pi / 3 * j)) for j in range(6)]
    loft(vn, [[(x, y, zf - 0.004) for x, y in k6], [(x, y, zf + 0.03) for x, y in k6]], True, False, True); out.append(vn)
    # what does not turn: the brake drum closing the inside of the wheel, with a scoop at the front to catch cooling air
    hub = Part('hub' + s, 'trim', col=0x16181c, node='hub' + s, sharp=35, mirror=False); zi = -tw * 0.28; k = (20, 10)[q]
    loft(hub, [[(r * math.cos(2 * pi * i / k), r * math.sin(2 * pi * i / k), z) for r, z in ((0.0005, zi - 0.03), (RIM * 0.6, zi - 0.03), (RIM * 0.93, zi - 0.015), (RIM * 0.93, zi + 0.03))] for i in range(k + 1)])
    if q == 0:
        sc = [[(RIM * 0.5 + dx, 0.02 + dy * (1 - 0.3 * t), zi - 0.02 - 0.07 * t) for dx, dy in ((-0.09, -0.07), (0.1, -0.07), (0.12, 0.07), (-0.07, 0.07))] for t in (0, 1)]
        loft(hub, sc, True, False, False)
    if front:   # a curved deflector arching over the inside top of the front tyre, on a little bracket (it steers with the wheel)
        n = (10, 5)[q]; rows = []
        for i in range(n + 1):
            a = pi * (0.2 + 0.6 * i / n); r = R + 0.03; w = 0.05 + 0.035 * math.sin(pi * i / n)
            rows.append([(r * math.cos(a), r * math.sin(a), -tw / 2 + 0.005), ((r + 0.012) * math.cos(a), (r + 0.012) * math.sin(a), -tw / 2 + 0.005 + w)])
        loft(hub, rows)
        blade(hub, (0.0, RIM * 0.8, zi - 0.02), (0.0, R + 0.03, -tw / 2 + 0.012), 0.05, 0.008, 4)
    out.append(hub)
    return out


def parts(q):
    """Every part of the car at one level of detail."""
    out = [body(q)] + pods(q) + spine(q) + [fin(q)] + floor(q) + front_wing(q) + rear_wing(q) + halo(q) + cockpit_trim(q) + small_parts(q)
    if q < 2: out += [pit(q)] + mirrors(q) + wheel(q, True) + wheel(q, False)
    out += [links(q, True), links(q, False)]
    return out


META = dict(length=L, width=W, wheel=R, rim=RIM, tyres=dict(front=TW_F, rear=TW_R),
            flap=dict(x=round(at(FLAP['m']) - math.cos(FLAP['tilt']) * FLAP['chord'], 4), y=round(FLAP['y'] + math.sin(FLAP['tilt']) * FLAP['chord'], 4)),
            rainLight=[round(at(5.26), 4), 0.305, 0])
