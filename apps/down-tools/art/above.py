"""What's at the top of the hole: two back gardens, yours and Dave's, or a patch of the Moon.

The grass is at nought and the front of it, where the ground is cut away, is z = 0. Your hole is 2.8 across and goes back
2.8. Dave's is beside it, from 1.7 to 2.8, and goes back 1.5. app/src/lib/scene/layout.ts has the same numbers.
"""
from kit import *

MINE, DAVES, BACK = (-1.4, 1.4, -2.8), (1.7, 2.8, -1.5), -5.6
WHITE, GLASS, ROOF = "#fffaf0", "#8ccbe6", "#8a4b3c"
GREENS = ("#7cc247", "#6bb13c")
LEAVES = ("#4f9a3c", "#5fae45", "#438a35")


def slab(x0, x1, z0, z1, tone, y=0.0, thick=0.10):
    box(x1 - x0, thick, z0 - z1, tone, 0.08).move((x0 + x1) / 2, y - thick / 2, (z0 + z1) / 2)


def around_the_holes(x0, x1):
    """The pieces of a strip of lawn from x0 to x1 that are still there."""
    pieces = [(x0, x1, 0.0, BACK - 6)]
    for left, right, deep in (MINE, DAVES):
        cut = []
        for a, b, near, far in pieces:
            if b <= left or a >= right or near < 0:
                cut.append((a, b, near, far))
                continue
            if a < left:
                cut.append((a, left, near, far))
            if b > right:
                cut.append((right, b, near, far))
            cut.append((max(a, left), min(b, right), deep, far))
        pieces = cut
    return [p for p in pieces if p[1] - p[0] > 0.001]


def grass_blades(tones, seed, patchy=False):
    """Along the edge of the cut and round the holes, where you can see them."""
    rng = np.random.default_rng(seed)
    verts, faces = [], []

    def blade(x, z, tall, lean):
        n = len(verts)
        verts.extend([(x - 0.014, -0.01, z), (x + 0.014, -0.01, z), (x + lean, tall, z + rng.uniform(-0.03, 0.03))])
        faces.append((n, n + 1, n + 2))

    edges = [((-6.0, 0), (-1.4, 0)), ((1.4, 0), (1.7, 0)), ((2.8, 0), (7.0, 0)), ((-1.4, 0), (-1.4, -2.8)), ((-1.4, -2.8), (1.4, -2.8)), ((1.7, -1.5), (2.8, -1.5))]
    for (ax, az), (bx, bz) in edges:
        long = math.hypot(bx - ax, bz - az)
        for _ in range(int(long * 62)):
            t = rng.random()
            blade(ax + (bx - ax) * t + rng.normal(0, 0.012), az + (bz - az) * t - abs(rng.normal(0, 0.05)), rng.uniform(0.05, 0.12), rng.uniform(-0.04, 0.04))
    for _ in range(900):
        x, z = rng.uniform(-5, 6), rng.uniform(-5, -0.1)
        if any(a - 0.05 < x < b + 0.05 and z > d - 0.05 for a, b, d in (MINE, DAVES)):
            continue
        for _ in range(4):
            blade(x + rng.normal(0, 0.03), z + rng.normal(0, 0.03), rng.uniform(0.04, 0.09), rng.uniform(-0.03, 0.03))
    Thing(mesh_of(verts, faces), tones[0], 0.1, sharp=180)


def daisies(seed, count, x0, x1):
    rng = np.random.default_rng(seed)
    for _ in range(count):
        x, z = rng.uniform(x0, x1), rng.uniform(-4.4, -0.15)
        if any(a - 0.1 < x < b + 0.1 and z > d - 0.1 for a, b, d in (MINE, DAVES)):
            continue
        ball((0.030, 0.009, 0.030), "#ffffff", 0.2, steps=6).move(x, 0.045, z)
        ball((0.013, 0.010, 0.013), "#ffd23c", 0.2, steps=6).move(x, 0.052, z)


def windows(x, y, w, h, z, curtain="#fff1d6"):
    box(w + 0.12, h + 0.12, 0.08, WHITE, 0.4, bevel=0.02, steps=1).move(x, y, z)
    box(w, h, 0.06, GLASS, 0.95).move(x, y, z + 0.03)
    for s in (-1, 1):
        plate([(0, h / 2), (s * w * 0.36, h / 2), (s * w * 0.12, 0), (s * w * 0.06, -h / 2), (0, -h / 2)], 0.02, curtain, 0.2).move(x - s * w / 2, y, z + 0.065)
    box(0.04, h, 0.05, WHITE, 0.4).move(x, y, z + 0.05)
    box(w, 0.04, 0.05, WHITE, 0.4).move(x, y + h * 0.12, z + 0.05)
    box(w + 0.20, 0.06, 0.14, "#e6d8c4", 0.3, bevel=0.015, steps=1).move(x, y - h / 2 - 0.07, z + 0.05)


def house(x, wall, door, flip):
    z, wide, tall = BACK - 1.2, 3.5, 3.1
    box(wide, tall, 2.0, wall, 0.15).move(x, tall / 2, z - 1.0)
    plate([(-wide / 2 - 0.12, 0), (0, 1.35), (wide / 2 + 0.12, 0)], 2.3, ROOF, 0.2, bevel=0.03, steps=1).move(x, tall - 0.01, z - 1.0)
    plate([(-wide / 2 + 0.25, 0.06), (0, 1.12), (wide / 2 - 0.25, 0.06)], 2.36, wall, 0.15).move(x, tall - 0.01, z - 1.0)
    for s in (-1, 1):
        windows(x + s * 0.82, 2.35, 0.62, 0.66, z)
    windows(x + flip * 0.82, 1.02, 0.74, 0.70, z, "#ffd9c2")
    dx = x - flip * 0.82
    box(0.72, 1.44, 0.10, WHITE, 0.4, bevel=0.02, steps=1).move(dx, 0.72, z)
    box(0.58, 1.34, 0.08, door, 0.7, bevel=0.015, steps=1).move(dx, 0.67, z + 0.04)
    box(0.38, 0.32, 0.04, GLASS, 0.95).move(dx, 1.02, z + 0.08)
    ball(0.034, "#f7c62f", 1.0, METAL, 10).move(dx + 0.22, 0.64, z + 0.10)
    plate(oval(0.20, 0.20, 18), 0.08, WHITE, 0.4).move(x, tall + 0.48, z + 0.20)
    plate(oval(0.145, 0.145, 18), 0.10, GLASS, 0.95).move(x, tall + 0.48, z + 0.21)
    box(0.52, 0.95, 0.46, "#d98a5e", 0.15, bevel=0.03, steps=1).move(x + flip * 0.95, tall + 1.05, z - 0.8)
    for n in (-0.12, 0.12):
        lathe([(0.065, 0), (0.085, 0.03), (0.070, 0.24), (0.090, 0.27), (0.05, 0.27)], "#c9603f", 0.3, steps=12, smooth=0).move(x + flip * 0.95 + n, tall + 1.52, z - 0.8)


def fence(ax, az, bx, bz, tones=("#c98243", "#bd7639", "#d18c4e"), high=0.92, seed=5):
    rng = np.random.default_rng(seed)
    long, turn = math.hypot(bx - ax, bz - az), -math.degrees(math.atan2(bz - az, bx - ax))
    t = 0.0
    while t < long - 0.05:
        w, h = rng.uniform(0.23, 0.29), high * rng.uniform(0.97, 1.03)
        plate([(-w / 2, 0), (-w / 2, h - 0.05), (-w / 2 + 0.05, h), (w / 2 - 0.05, h), (w / 2, h - 0.05), (w / 2, 0)], 0.036, tones[rng.integers(len(tones))], 0.2, WOOD, 0.008, 1).turn(0, 0, rng.uniform(-1.2, 1.2)).move(t + w / 2, 0.02, 0).turn(0, turn, 0).move(ax, 0, az)
        t += w + 0.018
    for y in (0.24, 0.72):
        box(long, 0.06, 0.045, "#a7652f", 0.2, WOOD).move(long / 2, y, -0.04).turn(0, turn, 0).move(ax, 0, az)


def bush(x, z, size, seed, tones=LEAVES):
    rng = np.random.default_rng(seed)
    for n in range(7):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, 0.75) * size
        s = size * rng.uniform(0.42, 0.66)
        lumpy((s, s * 0.94, s), tones[n % len(tones)], int(rng.integers(9999)), 0.24, 3, 0.1).move(x + math.cos(a) * r, size * rng.uniform(0.35, 0.95), z + math.sin(a) * r * 0.6)


def tree(x, z, high):
    tube([(x, 0, z), (x + 0.05, high * 0.3, z), (x, high * 0.62, z)], [0.13, 0.095, 0.07], "#8a5a34", 0.15, WOOD, sides=12, steps=3)
    rng = np.random.default_rng(12)
    for n in range(13):
        a, r, up = rng.uniform(0, math.tau), rng.uniform(0, 0.62), rng.uniform(0.55, 1.0)
        s = rng.uniform(0.36, 0.52)
        lumpy(s, LEAVES[n % 3], n, 0.22, 3, 0.1).move(x + r * math.cos(a), high * up, z + r * 0.7 * math.sin(a))
        if n % 2:
            ball(0.055, "#e23b32", 0.8, steps=12).move(x + (r + s * 0.55) * math.cos(a), high * up - 0.12, z + 0.45 + 0.1 * math.sin(a))


def shed(x, z):
    for n in range(7):
        box(0.166, 1.22, 1.1, ("#5f9c8d", "#689f91", "#578f82")[n % 3], 0.25, WOOD).move(x - 0.51 + n * 0.17, 0.61, z)
    plate([(-0.64, 1.18), (0, 1.62), (0.64, 1.18)], 1.14, "#5f9c8d", 0.2, WOOD).move(x, 0, z)
    for s in (-1, 1):
        box(0.86, 0.045, 1.34, "#4a4550", 0.2, bevel=0.012, steps=1).turn(0, 0, -s * 34.5).move(x + s * 0.335, 1.435, z)
    box(0.54, 1.02, 0.05, "#f2c84b", 0.5, WOOD, 0.01, 1).move(x, 0.53, z + 0.56)
    ball(0.028, "#4a4550", 0.9, METAL, 10).move(x + 0.20, 0.55, z + 0.60)


def washing():
    a, b = (-4.3, -3.6), (-1.75, -3.6)
    for x, z in (a, b):
        rod((x, 0, z), (x, 1.62, z), 0.030, "#f2ede2", 0.5)
    sag = lambda x: 1.56 - 0.10 * (1 - ((x + 3.02) / 1.28) ** 2)
    tube([(x, sag(x), -3.6) for x in np.linspace(a[0], b[0], 9)], 0.008, "#ffffff", 0.3, sides=6, steps=1)
    for x, tone, outline in (
        (-3.85, "#e23b32", [(-0.20, 0), (0.20, 0), (0.22, -0.20), (0.06, -0.13), (0, -0.16), (-0.06, -0.13), (-0.22, -0.20)]),
        (-3.20, "#ffffff", [(-0.26, 0), (0.26, 0), (0.30, -0.27), (0.07, -0.20), (0, -0.24), (-0.07, -0.20), (-0.30, -0.27)]),
        (-2.55, "#3f7fc4", [(-0.14, 0), (0.14, 0), (0.30, -0.09), (0.25, -0.20), (0.16, -0.16), (0.17, -0.50), (-0.17, -0.50), (-0.16, -0.16), (-0.25, -0.20), (-0.30, -0.09)]),
        (-2.05, "#ffc81e", [(-0.05, 0), (0.05, 0), (0.05, -0.24), (0.16, -0.30), (0.14, -0.36), (-0.05, -0.34)]),
    ):
        plate(outline, 0.022, tone, 0.1, KNIT, 0.007, 1).move(x, sag(x) - 0.01, -3.59)


def garden():
    for n in range(12):
        x0 = -6.4 + n * 0.68
        for a, b, near, far in around_the_holes(x0, min(x0 + 0.68, 1.55)):
            slab(a, b, near, far, GREENS[n % 2])
    # Dave doesn't stripe his.
    for a, b, near, far in around_the_holes(1.55, 7.6):
        slab(a, b, near, far, "#8fb84a")
    grass_blades(("#6db33e",), 2)
    daisies(3, 46, -4.6, 1.3)
    fence(1.55, -2.0, 1.55, BACK, seed=8)
    fence(-6.4, BACK, 7.6, BACK)
    washing()
    shed(-4.9, -2.6)
    bush(-5.6, -4.9, 0.62, 3)
    bush(-1.0, -5.1, 0.42, 7)
    bush(5.0, -5.0, 0.55, 9)
    tree(4.5, -3.3, 2.3)
    # His gnomes are all watching.
    for n, (x, z) in enumerate(((3.25, -0.9), (3.6, -1.5), (2.3, -2.3), (3.05, -2.5))):
        lathe([(0, 0), (0.075, 0), (0.085, 0.06), (0.060, 0.17), (0, 0.18)], ("#3f7fc4", "#d63a2f", "#8550e0", "#3f9b52")[n], 0.5, steps=16, smooth=1).move(x, 0, z)
        ball((0.055, 0.052, 0.052), "#f3b892", 0.3, steps=14).move(x, 0.20, z)
        lathe([(0.057, 0.21), (0.050, 0.27), (0, 0.38)], ("#d63a2f", "#ffc81e", "#d63a2f", "#ff7a1f")[n], 0.5, steps=16, smooth=1).move(x, 0, z)
        lathe([(0, 0.10), (0.036, 0.16), (0.042, 0.195), (0, 0.20)], "#ffffff", 0.2, steps=12, smooth=1).move(x, 0, z + 0.028)


def houses():
    house(-1.95, "#f2c79c", "#2b74c9", -1)
    house(4.15, "#e8dcc2", "#d63a2f", 1)
    for x, size, seed in ((-4.9, 0.8, 21), (1.1, 0.75, 22), (7.3, 0.9, 23)):
        bush(x, BACK - 0.8, size, seed)


def winch():
    """Over the hole, with the rope coming down at (-1.02, -0.42). Its wheel's at 2.06."""
    tone = "#b4763f"
    for z in (0.02, -0.86):
        tube([(-1.62, 0.0, z * 1.25), (-1.06, 2.06, z * 0.28 - 0.30)], [0.055, 0.045], tone, 0.35, WOOD, sides=12, steps=1)
        tube([(1.58, 0.0, z * 1.25), (1.06, 2.06, z * 0.28 - 0.30)], [0.055, 0.045], tone, 0.35, WOOD, sides=12, steps=1)
    rod((-1.28, 2.06, -0.42), (1.28, 2.06, -0.42), 0.045, tone, 0.35, WOOD)
    lathe([(0, -0.05), (0.13, -0.05), (0.15, -0.035), (0.11, -0.015), (0.11, 0.015), (0.15, 0.035), (0.13, 0.05), (0, 0.05)], "#ffc81e", 0.8, METAL, 26, 0).turn(0, 0, 90).move(-1.02, 2.06, -0.42)
    box(0.80, 0.30, 0.045, "#ffc81e", 0.6, bevel=0.02).move(0.28, 1.78, -0.36)
    words("DOWN TOOLS", 0.155, 0.014, "#1c2433").move(0.28, 1.775, -0.332)
    for x in (-0.04, 0.60):
        rod((x, 1.92, -0.40), (x, 2.06, -0.42), 0.008, "#8b969d", 0.8, METAL, 6)


def moon():
    """Grey, and the Earth's up."""
    for a, b, near, far in around_the_holes(-7.5, 8.5):
        slab(a, b, near, far, "#c9c8cf")
    rng = np.random.default_rng(9)
    for n in range(20):
        x, z, r = rng.uniform(-6, 7), rng.uniform(-9, -0.4), rng.uniform(0.15, 0.6)
        if any(a - r * 1.4 < x < b + r * 1.4 and z > d - r * 1.4 for a, b, d in (MINE, DAVES)) or z > -r * 1.3:
            continue
        lathe([(r * 1.35, 0.0), (r * 1.08, 0.05 * r + 0.03), (r * 0.92, 0.04), (r * 0.7, 0.012), (0, 0.004)], "#b4b3bd", 0.1, steps=26, sharp=80).move(x, 0, z)
    for n in range(26):
        lumpy(rng.uniform(0.04, 0.13), "#d8d7de", n, 0.35, 2, 0.1).move(rng.uniform(-6, 7), 0.02, rng.uniform(-9, -3.2))
    for n in range(7):
        lumpy((rng.uniform(1.4, 2.6), rng.uniform(0.5, 1.1), 0.9), ("#b9b8c2", "#a9a8b5")[n % 2], n + 50, 0.2, 3, 0.1).move(-8 + n * 2.8, -0.1, -10.5)
    # Somebody's been.
    rod((-2.9, 0, -3.1), (-2.9, 1.35, -3.1), 0.020, "#f2ede2", 0.7)
    plate([(0, 0), (0.72, 0.03), (0.70, -0.44), (0, -0.46)], 0.02, "#ffc81e", 0.3, KNIT).move(-2.88, 1.32, -3.1)
    words("NO PARKING", 0.13, 0.012, "#1c2433").move(-2.52, 1.10, -3.085)


def far_away():
    """The Earth, seen from up there: one across."""
    ball(0.5, "#3f8fd6", 0.5, steps=40)
    rng = np.random.default_rng(14)
    for n in range(10):
        way = Vector(rng.normal(size=3)).normalized()
        lumpy((0.16, 0.13, 0.05), ("#6bb13c", "#8fb84a")[n % 2], n, 0.5, 3, 0.2).by(Vector((0, 0, 1)).rotation_difference(way).to_matrix().to_4x4()).move(*(way * 0.475))
    for n in range(9):
        way = Vector(rng.normal(size=3)).normalized()
        ball((0.15, 0.05, 0.018), "#ffffff", 0.2, steps=14).by(Vector((0, 0, 1)).rotation_difference(way).to_matrix().to_4x4()).move(*(way * 0.512))


ABOVE = {"garden": (garden, 0.6, 1.0), "houses": (houses, 0.8, 1.0), "winch": (winch, 0.3, 0.7), "moon": (moon, 0.8, 0.8), "far_away": (far_away, 0.2, 0.6)}


def make(into, only=()):
    for name, (build, shut_in, keep) in ABOVE.items():
        if not only or name in only:
            fresh()
            build()
            into.add(name, shut_in, keep=keep)
