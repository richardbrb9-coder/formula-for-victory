# Formula for Victory: a small kit for making buildings out of numbers (used by trackside_shapes.py).
# Plain Python, no Blender needed here: a Model is a list of flat faces, sorted into 'parts' by what they are made of
# (which material, which colour, whether they glow at night, whether snow settles on them, whether they cast a shadow).
# build_trackside.py then hands each part to Blender to be welded, cut into triangles, shaded and given its soft shadows.
#
# Directions are the game's own: x along the building (along the track), y up, z from the track (0, the front) away
# from it (+z, the back); -z is out over the track.
import math


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def length(a): return math.sqrt(dot(a, a))
def unit(a): k = length(a) or 1.0; return (a[0] / k, a[1] / k, a[2] / k)
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


class Part:
    def __init__(self, key):
        self.key = key; self.v = []; self.f = []
        (self.mat, self.col, self.lit, self.snow, self.cast, self.floor, self.tint, self.sky, self.smooth, self.fade, self.dim) = key


class Model:
    """One building (or one repeatable section of one), at one level of detail."""
    KEYS = ('mat', 'col', 'lit', 'snow', 'cast', 'floor', 'tint', 'sky', 'smooth', 'fade', 'dim')
    LEVEL = 0        # the level of detail being made: 0 High, 1 Medium, 2 Low (set by trackside_shapes.models)

    def __init__(self, name, q=0, cell=None, **meta):
        self.name = name; self.q = q; self.parts = {}; self.meta = meta
        self.rich = Model.LEVEL == 0                                     # High only: the finest details
        self.cell = cell if cell is not None else (1.7, 2.3, 3.4)[Model.LEVEL]     # big faces are cut into squares about this size, so the soft shadows have points to sit on
        # mat: 'matte' (walls, concrete, paint), 'gloss' (glass and bright steel), 'lamp' (always shining)
        # col: a colour (0xRRGGBB), or a name the game fills in ('roof', 'team', 'seat' ...)
        # lit: 0 not at all, or which colour of light it shines with at night (see PALETTE in trackside.js)
        # snow: 1 if snow settles on its top;  cast: 1 if it casts a shadow;  floor: the darkest its soft shadow may go
        # tint: 1 if each copy of the section gives it a colour of its own (a team's colour)
        # sky: 1 for the underside of a roof: it is shaded as if it faced the track and the sky, not the ground, so it is
        #      lit by the sky's pale light instead of going dark and taking the colour of the grass below
        # smooth: 1 for rounded things (a figure's arm, a helmet): shaded smoothly all the way round, with no hard edges
        # fade: for a patch of light on the ground: its light dies away over this many metres from the building's front
        self.s = dict(mat='matte', col=0xffffff, lit=0, snow=0, cast=0, floor=0.0, tint=0, sky=0, smooth=0, fade=0, dim=1.0)   # (dim: its colour is this much darker, for a named colour such as 'roof')
        self.people = []        # figures standing in this section: [which figure, x, y, z, turned by (degrees), colour or 'team']
        self.off = (0.0, 0.0, 0.0); self.mx = 1; self.stack = []

    # ---- what the next faces are made of ----
    def use(self, **kw):
        self.s.update(kw); return self

    def part(self):
        key = tuple(self.s[k] for k in self.KEYS)
        if key not in self.parts: self.parts[key] = Part(key)
        return self.parts[key]

    # ---- where the next faces go: moved, and (mirror=True) flipped left to right ----
    def push(self, dx=0.0, dy=0.0, dz=0.0, mirror=False):
        self.stack.append((self.off, self.mx))
        self.off = (self.off[0] + self.mx * dx, self.off[1] + dy, self.off[2] + dz); self.mx = -self.mx if mirror else self.mx

    def pop(self): self.off, self.mx = self.stack.pop()

    def tr(self, p): return (self.off[0] + self.mx * p[0], self.off[1] + p[1], self.off[2] + p[2])

    # ---- faces ----
    def poly(self, pts, inside=None, normal=None, cell=None):
        """A flat face. It is turned to face away from the point 'inside', or along 'normal'."""
        pts = [self.tr(p) for p in pts]
        n = (0.0, 0.0, 0.0)
        for i in range(len(pts)):                       # (Newell's sum: right for any flat outline, hollows and all)
            a, b = pts[i], pts[(i + 1) % len(pts)]
            n = (n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1]))
        if length(n) < 1e-10: return
        flip = False
        if inside is not None:
            c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts), sum(p[2] for p in pts) / len(pts))
            flip = dot(n, sub(c, self.tr(inside))) < 0
        elif normal is not None:
            flip = dot(n, (normal[0] * self.mx, normal[1], normal[2])) < 0
        if flip: pts.reverse()
        cell = self.cell if cell is None else cell
        P = self.part()
        if len(pts) == 4 and cell:
            a, b, c, d = pts
            nu = max(1, int(math.ceil(max(length(sub(b, a)), length(sub(c, d))) / cell - 0.15)))
            nv = max(1, int(math.ceil(max(length(sub(d, a)), length(sub(c, b))) / cell - 0.15)))
            if nu > 1 or nv > 1:
                base = len(P.v)
                for j in range(nv + 1):
                    l, r = lerp(a, d, j / nv), lerp(b, c, j / nv)
                    for i in range(nu + 1): P.v.append(lerp(l, r, i / nu))
                for j in range(nv):
                    for i in range(nu):
                        k = base + j * (nu + 1) + i; P.f.append((k, k + 1, k + nu + 2, k + nu + 1))
                return
        base = len(P.v); P.v.extend(pts); P.f.append(tuple(range(base, base + len(pts))))

    def box(self, x0, x1, y0, y1, z0, z1, skip='', cell=None):
        """A box. skip: faces left out, any of l r (the -x and +x ends), b t (bottom, top), f k (front -z, back +z)."""
        if x1 < x0: x0, x1 = x1, x0
        if y1 < y0: y0, y1 = y1, y0
        if z1 < z0: z0, z1 = z1, z0
        c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        F = dict(l=[(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], r=[(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)],
                 b=[(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], t=[(x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0)],
                 f=[(x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (x1, y0, z0)], k=[(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])
        for k, pts in F.items():
            if k not in skip: self.poly(pts, inside=c, cell=cell)

    def prism_x(self, prof, x0, x1, caps='lr', cell=None, skip=()):
        """An outline in the z, y plane [(z, y), ...] pushed along x from x0 to x1. skip: sides (by number) left out."""
        n = len(prof); area = sum(prof[i][0] * prof[(i + 1) % n][1] - prof[(i + 1) % n][0] * prof[i][1] for i in range(n))
        for i in range(n):
            if i in skip: continue
            (za, ya), (zb, yb) = prof[i], prof[(i + 1) % n]
            dz, dy = zb - za, yb - ya; out = (0.0, -dz, dy) if area > 0 else (0.0, dz, -dy)     # (out of the outline, in y and z)
            self.poly([(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)], normal=out, cell=cell)
        if 'l' in caps: self.poly([(x0, y, z) for z, y in prof], normal=(-1, 0, 0), cell=0)
        if 'r' in caps: self.poly([(x1, y, z) for z, y in prof], normal=(1, 0, 0), cell=0)

    def prism_z(self, prof, z0, z1, caps='fk', cell=None, skip=()):
        """An outline in the x, y plane [(x, y), ...] pushed along z."""
        n = len(prof); area = sum(prof[i][0] * prof[(i + 1) % n][1] - prof[(i + 1) % n][0] * prof[i][1] for i in range(n))
        for i in range(n):
            if i in skip: continue
            (xa, ya), (xb, yb) = prof[i], prof[(i + 1) % n]
            dx, dy = xb - xa, yb - ya; out = (dy, -dx, 0.0) if area > 0 else (-dy, dx, 0.0)
            self.poly([(xa, ya, z0), (xa, ya, z1), (xb, yb, z1), (xb, yb, z0)], normal=out, cell=cell)
        if 'f' in caps: self.poly([(x, y, z0) for x, y in prof], normal=(0, 0, -1), cell=0)
        if 'k' in caps: self.poly([(x, y, z1) for x, y in prof], normal=(0, 0, 1), cell=0)

    def prism_y(self, prof, y0, y1, caps='bt', cell=None):
        """An outline on the ground [(x, z), ...] pushed up from y0 to y1."""
        n = len(prof); cx = sum(p[0] for p in prof) / n; cz = sum(p[1] for p in prof) / n
        for i in range(n):
            (xa, za), (xb, zb) = prof[i], prof[(i + 1) % n]
            self.poly([(xa, y0, za), (xb, y0, zb), (xb, y1, zb), (xa, y1, za)], inside=(cx, (y0 + y1) / 2, cz), cell=cell)
        if 'b' in caps: self.poly([(x, y0, z) for x, z in prof], normal=(0, -1, 0), cell=0)
        if 't' in caps: self.poly([(x, y1, z) for x, z in prof], normal=(0, 1, 0), cell=0)

    def beam(self, a, b, w, h=None, caps=False, up=(0, 1, 0), skip=''):
        """A straight bar from a to b, w wide and h deep. skip: sides left out (t top, b bottom, l, r)."""
        h = w if h is None else h
        ax = unit(sub(b, a)); side = cross(ax, up)
        if length(side) < 1e-6: side = cross(ax, (1, 0, 0))
        side = unit(side); top = unit(cross(side, ax))
        cs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; names = 'brtl'
        ring = lambda p: [add(p, add(mul(side, sx * w / 2), mul(top, sy * h / 2))) for sx, sy in cs]
        A, B = ring(a), ring(b); mid = lerp(a, b, 0.5)
        for i in range(4):
            if names[i] in skip: continue
            j = (i + 1) % 4; self.poly([A[i], A[j], B[j], B[i]], inside=mid, cell=0)
        if caps: self.poly(A, inside=mid, cell=0); self.poly(B, inside=mid, cell=0)

    def tube(self, a, b, r, n=8, caps=False, r2=None):
        """A round bar (or, with r2, a cone) from a to b."""
        r2 = r if r2 is None else r2
        ax = unit(sub(b, a)); side = cross(ax, (0, 1, 0))
        if length(side) < 1e-6: side = cross(ax, (1, 0, 0))
        side = unit(side); top = unit(cross(side, ax)); mid = lerp(a, b, 0.5)
        ring = lambda p, rr: [add(p, add(mul(side, math.cos(2 * math.pi * i / n) * rr), mul(top, math.sin(2 * math.pi * i / n) * rr))) for i in range(n)]
        A, B = ring(a, r), ring(b, r2)
        for i in range(n):
            j = (i + 1) % n
            if r2 < 1e-6: self.poly([A[i], A[j], b], inside=mid, cell=0)
            else: self.poly([A[i], A[j], B[j], B[i]], inside=mid, cell=0)
        if caps:
            self.poly(A, inside=mid, cell=0)
            if r2 > 1e-6: self.poly(B, inside=mid, cell=0)

    def limb(self, a, b, r1, r2=None, n=6, cap_a=False, cap_b=False):
        """A round limb from a to b (r1 thick at a, r2 at b), with a rounded end where asked."""
        r2 = r1 if r2 is None else r2
        ax = unit(sub(b, a)); side = cross(ax, (0, 0, 1))
        if length(side) < 1e-6: side = cross(ax, (1, 0, 0))
        side = unit(side); top = unit(cross(side, ax)); mid = lerp(a, b, 0.5)
        ring = lambda p, rr: [add(p, add(mul(side, math.cos(2 * math.pi * i / n) * rr), mul(top, math.sin(2 * math.pi * i / n) * rr))) for i in range(n)]
        rings = []
        if cap_a: rings.append(ring(add(a, mul(ax, -r1 * 0.55)), r1 * 0.6))
        rings += [ring(a, r1), ring(b, r2)]
        if cap_b: rings.append(ring(add(b, mul(ax, r2 * 0.55)), r2 * 0.6))
        for A, B in zip(rings, rings[1:]):
            for i in range(n): j = (i + 1) % n; self.poly([A[i], A[j], B[j], B[i]], inside=mid, cell=0)
        if cap_a: self.poly(rings[0], inside=mid, cell=0)
        if cap_b: self.poly(rings[-1], inside=mid, cell=0)

    def loft(self, rings, n=8, caps='bt'):
        """A rounded body: oval rings one above another, each (centre, half-width in x, half-depth in z), joined up."""
        R = [[(c[0] + math.cos(2 * math.pi * i / n) * rx, c[1], c[2] + math.sin(2 * math.pi * i / n) * rz) for i in range(n)] for c, rx, rz in rings]
        mid = lerp(rings[0][0], rings[-1][0], 0.5)
        for A, B in zip(R, R[1:]):
            for i in range(n): j = (i + 1) % n; self.poly([A[i], A[j], B[j], B[i]], inside=lerp(lerp(A[0], A[n // 2], 0.5), lerp(B[0], B[n // 2], 0.5), 0.5), cell=0)
        if 'b' in caps: self.poly(R[0], inside=mid, cell=0)
        if 't' in caps: self.poly(R[-1], inside=mid, cell=0)

    def ball(self, c, rx, ry, rz, n=8, stacks=5, lat=(-90, 90), az=(0, 360)):
        """A ball (or an egg), or a patch of one: between two heights (lat, degrees) and round part of the way (az, degrees: 270 faces -z)."""
        whole = az[1] - az[0] >= 359.9; cols = n if whole else max(1, int(round(n * (az[1] - az[0]) / 360.0)))
        P = lambda la, a: (c[0] + rx * math.cos(math.radians(la)) * math.cos(math.radians(a)), c[1] + ry * math.sin(math.radians(la)), c[2] + rz * math.cos(math.radians(la)) * math.sin(math.radians(a)))
        for j in range(stacks):
            l0 = lat[0] + (lat[1] - lat[0]) * j / stacks; l1 = lat[0] + (lat[1] - lat[0]) * (j + 1) / stacks
            for i in range(cols):
                a0 = az[0] + (az[1] - az[0]) * i / cols; a1 = az[0] + (az[1] - az[0]) * (i + 1) / cols
                pts = [P(l0, a0), P(l0, a1), P(l1, a1), P(l1, a0)]
                if l0 <= -89.9: pts = [P(l0, a0), P(l1, a1), P(l1, a0)]
                elif l1 >= 89.9: pts = [P(l0, a0), P(l0, a1), P(l1, a0)]
                self.poly(pts, inside=c, cell=0)

    def count(self):
        """About how many triangles (before Blender welds and cuts them)."""
        return sum(sum(len(f) - 2 for f in p.f) for p in self.parts.values())
