"""Things in the garden he can climb on that aren't much bigger than he is. Each takes how wide and how high."""
import numpy as np

from shapes import Shape, ball, grid, lathe, mix, tube, turn
from soft import Soft, noise, patches, soft_step
from thing import DARK, OAK, PINE, STEEL, WHITE, Thing


def soft(lumps, colour, size=0.02, many=3000, push=None, reach=0.3):
    shape = lumps.make(size, colour, many, push, reach=reach)
    shape.uv[:] = 0
    shape.uv2[:] = 0
    return shape


def plain(tone, *spots):
    return lambda p, n: patches(p, tone, *[(c, f(p, n)) for c, f in spots])


def bin_body(w, h, tone="#3f6b58"):
    """A wheelie bin, without its lid."""
    t = Thing()
    low, d = 0.10, 0.74
    rings = [(low, 0.74), (low + 0.02, 0.77), (h - 0.17, 0.94), (h - 0.165, 1.0), (h - 0.09, 1.0), (h - 0.085, 0.94), (h - 0.20, 0.90)]
    corners = []
    for y, k in rings:
        x, z, c = w / 2 * k, d / 2 * k, 0.05
        corners.append([(x, y, z - c), (x - c, y, z), (-x + c, y, z), (-x, y, z - c), (-x, y, -z + c), (-x + c, y, -z), (x - c, y, -z), (x, y, -z + c)])
    at, faces = [], []
    for i in range(len(rings) - 1):
        for k in range(8):
            a, b = corners[i][k], corners[i][(k + 1) % 8]
            c, e = corners[i + 1][(k + 1) % 8], corners[i + 1][k]
            s = len(at)
            at += [a, b, c, e]
            faces += [[s, s + 2, s + 1], [s, s + 3, s + 2]]
    s = len(at)
    at += corners[0] + corners[-1]
    faces += [[s, s + k, s + k + 1] for k in range(1, 7)] + [[s + 8, s + 8 + k + 1, s + 8 + k] for k in range(1, 7)]
    t.add(Shape(at, faces, colour=tone).flat())
    # A bag somebody didn't squash down, for when the lid's up.
    bag = Soft().ball((0, h - 0.24, 0), (w * 0.40, 0.125, d * 0.40), melt=0.05).cone((0.05, h - 0.16, 0.05), (0.08, h - 0.105, 0.08), 0.045, 0.02, melt=0.04)
    t.add(soft(bag, plain("#2b2d40"), 0.03, 420, lambda p: noise(p, 5, 0.07) * 0.014))
    # Ribs down the front, a bar across the back, and two wheels.
    for x in (-0.18, 0, 0.18):
        t.box((0.022, h * 0.50, 0.02), (x * w / 0.7, h * 0.44, d / 2 * 0.865), tone, bevel=0.005, turned=turn(x=-4.5))
    t.ends((-w * 0.36, h - 0.06, -d / 2 - 0.05), (w * 0.36, h - 0.06, -d / 2 - 0.05), 0.018, DARK)
    for side in (-1, 1):
        t.spin([(0, -0.03), (0.085, -0.03), (0.10, -0.015), (0.10, 0.015), (0.085, 0.03), (0, 0.03)], (side * w * 0.46, 0.10, -d * 0.36), "#2b2a36", 18, turn(z=90))
    return t


def bin_lid(w, tone):
    """Hinged at the back: that's where nought is."""
    t = Thing()
    s = Soft().block((0, 0.030, 0.385), (w * 1.03, 0.055, 0.80), 0.026).block((0, 0.058, 0.385), (w * 0.80, 0.030, 0.58), 0.014, melt=0.03)
    s.cone((-w * 0.30, 0.012, 0.79), (w * 0.30, 0.012, 0.79), 0.016, 0.016, 0, 0.02)
    t.add(soft(s, plain(tone), 0.012, 900, reach=0.1))
    for x in (-1, 1):
        t.ends((x * w * 0.30, 0.02, -0.02), (x * w * 0.18, 0.02, -0.02), 0.024, tone)
    return t


def chicken_box():
    """What's sticking out of a bin that's worth opening."""
    t = Thing()
    t.box((0.24, 0.13, 0.20), (0, 0.02, 0), "#f0ece2", bevel=0.012, turned=turn(6, 24, 9))
    t.box((0.245, 0.045, 0.205), (0, 0.02, 0), "#d8476a", bevel=0.01, turned=turn(6, 24, 9))
    return t


def crate(w, h):
    t = Thing(3)
    d = 0.62
    for k in range(3):
        y = h * (0.16 + 0.32 * k)
        for z in (-d / 2, d / 2):
            t.board((w, h * 0.25, 0.018), (0, y, z), PINE)
        for x in (-w / 2, w / 2):
            t.board((0.018, h * 0.25, d), (x, y, 0), PINE)
    for x in (-1, 1):
        for z in (-1, 1):
            t.board((0.04, h * 0.96, 0.04), (x * (w / 2 - 0.03), h * 0.48, z * (d / 2 - 0.03)), OAK)
    for k in range(5):
        t.board((w * 0.98, 0.016, d / 5.6), (0, h - 0.008, (k - 2) * d / 5), PINE)
    return t


def butt(w, h):
    """For rain. It's got a tap."""
    t = Thing()
    r = w / 2
    t.spin([(0, 0.16), (r * 0.78, 0.16), (r * 0.93, 0.36), (r, 0.6), (r * 0.99, h - 0.12), (r * 0.94, h - 0.08), (r * 1.02, h - 0.07), (r * 1.02, h - 0.015), (r * 0.9, h), (0, h)], (0, 0, 0), "#40614f", 26)
    for y in (0.40, 0.62, 0.84):
        t.spin([(r * 0.93, y - 0.015), (r * 1.025, y), (r * 0.93, y + 0.015)], (0, 0, 0), "#40614f", 26)
    t.box((w * 0.85, 0.16, w * 0.85), (0, 0.08, 0), "#2f3140", bevel=0.01)
    t.ends((0, 0.30, r * 0.85), (0, 0.30, r * 1.28), 0.016, "#d5c27d")
    t.ends((0, 0.31, r * 1.22), (0, 0.25, r * 1.24), 0.014, "#d5c27d")
    return t


def planter(w, h):
    """A raised bed with something in it."""
    t = Thing(5)
    d = 0.72
    for k in range(3):
        y = h * (0.15 + 0.29 * k)
        t.board((w, h * 0.27, 0.045), (0, y, d / 2), OAK)
        t.board((w, h * 0.27, 0.045), (0, y, -d / 2), OAK)
        for x in (-1, 1):
            t.board((0.045, h * 0.27, d), (x * w / 2, y, 0), OAK)
    t.box((w * 0.97, 0.04, d * 0.94), (0, h - 0.06, 0), "#4d3b3a", "soil")
    return t


def plant(seed, tone="#4f8a5d", tall=0.34, many=16, droop=0.5):
    """Something green and floppy for a pot or a bed."""
    rng = np.random.default_rng(seed)
    t = Thing(seed)
    for i in range(many):
        a = i * 2.4 + rng.uniform(-0.3, 0.3)
        long, lean = tall * rng.uniform(0.7, 1.15), rng.uniform(0.25, 0.9)
        u = np.linspace(0, 1, 6)
        out = lean * long * u + droop * 0.25 * long * u**2
        up = long * (u - droop * lean * u**2)
        side = np.array([np.cos(a), 0, np.sin(a)])
        wide = 0.030 * np.sin(np.pi * np.clip(u * 0.88 + 0.12, 0, 1)) ** 0.8
        across = np.array([-np.sin(a), 0, np.cos(a)])
        middle = out[:, None] * side + up[:, None] * [0, 1, 0]
        edge = np.concatenate([middle + across * wide[:, None], middle - across * wide[:, None], middle + [0, -0.012, 0]])
        faces = []
        for k in range(5):
            l, r, m = k, 6 + k, 12 + k
            faces += [[l, m, l + 1], [m, m + 1, l + 1], [m, r, m + 1], [r, r + 1, m + 1]]
        leaf = Shape(edge, faces)
        leaf.normal = np.tile([side[0] * 0.35, 0.9, side[2] * 0.35 + 0.1], (18, 1))
        leaf.normal /= np.linalg.norm(leaf.normal, axis=1, keepdims=True)
        leaf.wind()
        leaf.paint(mix(tone, "#a8cf86", rng.uniform(0, 0.35)))
        t.add(leaf, "both")
    return t


def step(w, h):
    """The back step."""
    t = Thing()
    t.box((w, h, 1.9), (0, h / 2, -0.55), "#b9b2ac", "slab", 0.02)
    return t


def logs(w, h):
    t = Thing(9)
    r = 0.095
    rows = int(h / (r * 1.74))
    for row in range(rows):
        count = int((w - 0.12) / (2 * r)) - (row % 2)
        for k in range(count):
            x = (k - (count - 1) / 2) * 2 * r
            y = r + row * (h - 2 * r) / max(rows - 1, 1)
            rr = r * t.luck.uniform(0.90, 1.02)
            z = t.luck.uniform(-0.03, 0.03)
            bark = tube([(x, y, -0.30 + z), (x, y, 0.30 + z)], rr, "#5d4a44", 10)
            bark.uv = bark.uv[:, ::-1] * [0.6, 0.6] + t.luck.random(2)
            t.add(bark, "wood")
            t.add(lathe([(rr, -0.01), (rr * 0.97, 0), (rr * 0.5, 0.001), (0, 0)], "#c9a87e", 10), "paint", x, y, 0.30 + z, turn(x=90))
    for x in (-w / 2, w / 2):
        t.board((0.06, h + 0.05, 0.06), (x, h / 2, 0.0), OAK)
    return t


def kennel(w, h, name=True):
    """With a flat enough roof to stand on, if you're a fox."""
    t = Thing(4)
    d, wall = 0.95, h * 0.68
    for k in range(6):
        y = wall * (k + 0.5) / 6
        for z in (-d / 2, d / 2):
            if z > 0 and y < wall * 0.80:
                for side in (-1, 1):
                    t.board((w * 0.27, wall / 6 * 0.97, 0.03), (side * w * 0.335, y, z), "#a24a58")
            else:
                t.board((w * 0.94, wall / 6 * 0.97, 0.03), (0, y, z), "#a24a58")
        for x in (-1, 1):
            t.board((0.03, wall / 6 * 0.97, d), (x * w * 0.47, y, 0), "#a24a58")
    t.box((w * 0.5, wall * 0.85, 0.02), (0, wall * 0.42, d / 2 - 0.22), "#15131f", bevel=0)
    slope = np.degrees(np.arctan2(h - wall, w / 2))
    long = np.hypot(h - wall, w / 2 + 0.05)
    for side in (-1, 1):
        t.box((long, 0.035, d + 0.16), (side * (w / 4 + 0.012), (h + wall) / 2 - 0.012, 0), "#8f9cc0", "tile", 0.008, turn(z=-side * slope))
    t.ends((0, h - 0.015, -d / 2 - 0.09), (0, h - 0.015, d / 2 + 0.09), 0.028, "#8f9cc0", 8)
    for z in (-d / 2, d / 2):
        tri = [(-w * 0.47, wall, z), (w * 0.47, wall, z), (0, h - 0.03, z)]
        t.add(Shape(tri, [[0, 1, 2]] if z > 0 else [[0, 2, 1]], colour="#a24a58"))
    return t


def pallet(w, h):
    """A stack of them."""
    t = Thing(6)
    many = max(1, round(h / 0.145))
    each = h / many
    for i in range(many):
        y = i * each
        off = t.luck.uniform(-0.03, 0.03)
        for k in range(3):
            t.board((w * 0.97, each * 0.55, 0.09), (off, y + each * 0.42, (k - 1) * 0.36), PINE)
        for k in range(7):
            t.board((w / 8.5, each * 0.15, 0.84), (off + (k - 3) * w / 7.3, y + each * 0.91, 0), PINE)
            if k % 3 == 0:
                t.board((w / 8.5, each * 0.15, 0.84), (off + (k - 3) * w / 7.3, y + each * 0.075, 0), PINE)
    return t


def mixer(w, h):
    """For cement."""
    t = Thing()
    drum = lathe([(0, -0.30), (0.16, -0.29), (0.31, -0.12), (0.33, 0.02), (0.24, 0.28), (0.235, 0.30), (0.21, 0.29), (0.28, 0.02), (0, -0.10)], "#d9c04e", 24)
    t.add(drum, "paint", 0.02, h - 0.36, 0, turn(z=-34))
    t.add(lathe([(0.325, -0.05), (0.350, -0.03), (0.350, 0.02), (0.328, 0.04)], "#3b3d52", 24), "paint", 0.02, h - 0.36, 0, turn(z=-34))
    for side in (-1, 1):
        t.pole((side * 0.36, 0.06, 0.22), (side * 0.30, h - 0.34, 0.22), 0.022, "#4b5273")
        t.pole((side * 0.36, 0.06, -0.22), (side * 0.30, h - 0.34, -0.22), 0.022, "#4b5273")
        t.pole((side * 0.30, h - 0.34, -0.24), (side * 0.30, h - 0.34, 0.24), 0.022, "#4b5273")
    for z in (-0.27, 0.27):
        t.spin([(0, -0.03), (0.12, -0.03), (0.13, 0.0), (0.12, 0.03), (0, 0.03)], (-0.36, 0.13, z), "#26242f", 18, turn(x=90))
    t.box((0.30, 0.26, 0.30), (-0.24, h - 0.62, 0), "#5b6490", bevel=0.03)
    # Somewhere flat to stand.
    t.box((w * 0.62, 0.03, 0.5), (0, h - 0.02, 0), "#a5825c", "wood", 0.004)
    return t


def table(w, h, cloth=True):
    """A long one with a paper cloth on for the party, or a little one for her drink."""
    t = Thing(8)
    if w < 1.0:
        t.spin([(0, h - 0.03), (w * 0.5, h - 0.03), (w * 0.51, h - 0.01), (w * 0.49, h), (0, h)], (0, 0, 0), WHITE, 26)
        for a in (0.5, 2.6, 4.7):
            t.pole((0.04 * np.cos(a), h - 0.03, 0.04 * np.sin(a)), (w * 0.42 * np.cos(a), 0, w * 0.42 * np.sin(a)), 0.012, WHITE, 8)
        return t
    d = 0.78
    for x in (-1, 1):
        for z in (-1, 1):
            t.board((0.06, h - 0.04, 0.06), (x * (w / 2 - 0.10), (h - 0.04) / 2, z * (d / 2 - 0.08)), OAK)
    for k in range(5):
        t.board((w, 0.035, d / 5.3), (0, h - 0.018, (k - 2) * d / 5), OAK)
    if cloth:
        def drape(u, v):
            x = (u - 0.5) * (w * 0.98)
            y = h + 0.004 - v * 0.30 * (1 + 0.10 * np.sin(x * 19))
            return x, y, d / 2 + 0.012 + 0.028 * v * np.sin(x * 24)

        for z in (1, -1):
            s = grid(drape, 60, 4, "#dfe7ff").move(size=(z, 1, z))
            t.add(s, "both")
        t.box((w * 0.985, 0.006, d + 0.02), (0, h + 0.002, 0), "#dfe7ff", bevel=0)
    return t


def speaker(w, h):
    t = Thing()
    t.box((w, h, 0.52), (0, h / 2, 0), "#33334a", bevel=0.02)
    for y, r in ((h * 0.30, 0.25), (h * 0.68, 0.17), (h * 0.90, 0.07)):
        r = min(r, w * 0.42)
        t.spin([(r * 1.08, 0), (r * 1.06, 0.014), (r, 0.016), (r * 0.92, 0.0), (r * 0.35, -0.035), (r * 0.3, 0.0), (0, 0.016)], (0, y, 0.262), "#565a7c", 26, turn(x=90))
    return t


def barbecue(w, h):
    """A kettle one, with its lid on."""
    t = Thing()
    r = min(0.38, w * 0.42)
    cy = h - r * 0.80
    t.spin([(0, -r * 0.80), (r * 0.55, -r * 0.66), (r * 0.9, -r * 0.34), (r, 0), (r * 1.03, 0.012), (r * 1.0, 0.03), (r * 0.93, r * 0.35), (r * 0.62, r * 0.66), (r * 0.2, r * 0.79), (0, r * 0.80)], (0, cy, 0), "#3a3f5c", 28)
    t.ends((-0.07, h - 0.004, 0), (0.07, h - 0.004, 0), 0.014, OAK)
    for a in (0.6, 2.5, 4.7):
        t.pole((r * 0.6 * np.cos(a), cy - r * 0.45, r * 0.6 * np.sin(a)), (r * 1.1 * np.cos(a), 0.02, r * 1.1 * np.sin(a)), 0.016, STEEL, 8)
    t.spin([(0, 0.20), (r * 0.5, 0.20), (r * 0.52, 0.215), (0, 0.215)], (0, 0, 0), STEEL, 20)
    t.board((w * 0.30, 0.03, 0.42), (w * 0.37, cy, 0), PINE)
    return t


def sofa(w, h):
    """Rattan, with cushions. It's softer than it looks."""
    t = Thing()
    tone = "#8c8fae"
    weave = ("#5f6384", lambda p, n: 0.55 * soft_step(0.0, 0.5, np.sin(p[:, 0] * 90) * np.sin(p[:, 1] * 120)))
    s = Soft().block((0, h * 0.36, 0), (w, h * 0.70, 0.86), 0.05).block((0, h * 1.05, -0.40), (w, h * 1.5, 0.15), 0.05)
    t.add(soft(s, plain(tone, weave), 0.024, 2400))
    many = max(2, round(w / 0.75))
    for k in range(many):
        x = (k - (many - 1) / 2) * w * 0.95 / many
        c = Soft().block((x, h - 0.055, 0.03), (w * 0.93 / many, 0.13, 0.76), 0.055)
        c.block((x, h + 0.20, -0.27), (w * 0.90 / many, 0.38, 0.13), 0.06, turned=turn(x=-10))
        t.add(soft(c, plain("#dfe3f2" if k % 2 else "#c8d4ef"), 0.020, 900))
    return t


def bale(w, h):
    t = Thing()
    s = Soft().block((0, h / 2, 0), (w, h, 0.66), 0.05)
    straw = ("#8f7a45", lambda p, n: soft_step(-0.1, 0.8, noise(p * [0.3, 1, 1], 4, 0.05)) * 0.7)
    t.add(soft(s, plain("#d3bd7c", straw), 0.022, 3000, lambda p: noise(p * [0.25, 1, 1], 6, 0.035) * 0.008))
    for x in (-w * 0.24, w * 0.24):
        t.box((0.018, h * 1.01, 0.675), (x, h / 2, 0), "#7f4d68", bevel=0.004)
    return t


def rock(w, h, seed=2):
    t = Thing()
    s = Soft().ball((0, h * 0.34, 0), (w * 0.52, h * 0.66, 0.44), melt=0.1).ball((w * 0.16, h * 0.55, -0.05), (w * 0.30, h * 0.45, 0.34), melt=0.15)
    s.ball((0, h + 0.5, 0), (w * 2, 0.5, 2.0), melt=0.05, cut=True)
    moss = ("#55785a", lambda p, n: soft_step(0.5, 0.9, n[:, 1] + 0.3 * noise(p, 5, 0.2)) * 0.7)
    t.add(soft(s, plain("#8f94a8", ("#6b7088", lambda p, n: soft_step(0, 0.8, noise(p, 3, 0.10)) * 0.6), moss), 0.028, 2200, lambda p: noise(p, seed, 0.22) * 0.035))
    return t


def stone(w, h):
    """To step on. It starts a little way under the water."""
    t = Thing()
    s = Soft().ball((0, h - 0.16, 0), (w * 0.56, 0.20, 0.34), melt=0.05)
    s.ball((0, h + 0.5, 0), (2.0, 0.5, 2.0), melt=0.03, cut=True)
    t.add(soft(s, plain("#a3a8ba", ("#6c8a78", lambda p, n: soft_step(0.1, -0.05, p[:, 1]) * 0.8), ("#777c92", lambda p, n: soft_step(0, 0.8, noise(p, 7, 0.09)) * 0.5)), 0.016, 900, lambda p: noise(p, 4, 0.16) * 0.016))
    return t


def bath(w, h):
    """Nobody's had a bath in it since 1994."""
    t = Thing()
    s = Soft().block((0, h * 0.58, 0), (w, h * 0.78, 0.74), 0.26).block((0, h * 0.96, 0), (w * 1.0, 0.05, 0.78), 0.024)
    s.block((0, h * 0.86, 0), (w * 0.88, h * 0.70, 0.60), 0.20, melt=0.03, cut=True)
    t.add(soft(s, plain("#dcdfe8", ("#8f7a6a", lambda p, n: soft_step(0.3, 0.8, noise(p * [1, 0.3, 1], 4, 0.2)) * 0.5)), 0.020, 3600))
    t.box((w * 0.80, 0.03, 0.52), (0, h * 0.90, 0), "#4d3b3a", "soil")
    for x in (-1, 1):
        for z in (-1, 1):
            t.add(ball((0.06, 0.07, 0.06), "#c9b57a", 10, 7), "paint", x * w * 0.36, 0.06, z * 0.24)
    t.ends((w * 0.42, h * 0.95, 0.0), (w * 0.42, h * 1.12, 0.0), 0.018, "#c9b57a")
    t.ends((w * 0.42, h * 1.11, 0.0), (w * 0.34, h * 1.10, 0.0), 0.016, "#c9b57a")
    return t
