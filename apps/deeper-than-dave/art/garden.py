"""The back garden, in three pictures: from the lawn, from the front with the ground cut away, and the strip at the
top of the whole-hole view.

python garden.py lawn|cut|strip [quick]
"""
from PIL import Image

from studio import *

FACE = -0.1
FENCE_Z, HOUSE_Z = -5.2, -12.5
BRICK = ["#f6cf9a", "#f7b98a", "#f2946f", "#e9c08a", "#efa27c"]
ROOF, WHITE, GLASS, WOODY = "#7d6660", "#fffaf0", "#8cc3dc", "#c98243"


def windows(x, y, w, h, z, curtain="#fff1d6"):
    box(w + 0.22, h + 0.22, 0.14, WHITE, 0.4, bevel=0.03).move(x, y, z)
    box(w, h, 0.10, GLASS, 0.95).move(x, y, z + 0.05)
    for s in (-1, 1):
        plate([(0, h / 2), (s * w * 0.36, h / 2), (s * w * 0.12, 0), (s * w * 0.06, -h / 2), (0, -h / 2)], 0.03, curtain, 0.2, bevel=0.01).move(x - s * w / 2, y, z + 0.115)
    box(0.07, h, 0.08, WHITE, 0.4, bevel=0.015).move(x, y, z + 0.09)
    box(w, 0.07, 0.08, WHITE, 0.4, bevel=0.015).move(x, y + h * 0.12, z + 0.09)
    box(w + 0.36, 0.10, 0.24, "#e6d8c4", 0.3, bevel=0.03).move(x, y - h / 2 - 0.12, z + 0.08)


def house(x, wall, door, flip=1, attic=False):
    z = HOUSE_Z
    wide, tall = 5.4, 5.6
    box(wide - 0.03, tall, 4.0, wall, 0.15).move(x, tall / 2, z - 2.0)
    plate([(-wide / 2 - 0.12, 0), (0, 2.55), (wide / 2 + 0.12, 0)], 4.3, ROOF, 0.2, bevel=0.04).move(x, tall - 0.02, z - 2.0)
    plate([(-wide / 2 + 0.42, 0.10), (0, 2.12), (wide / 2 - 0.42, 0.10)], 4.36, wall, 0.15).move(x, tall - 0.02, z - 2.0)
    # Tiles along the slope.
    for s in (-1, 1):
        for n in range(7):
            t = (n + 0.5) / 7
            rod((x + s * (wide / 2 + 0.10) * (1 - t), tall + 0.05 + 2.55 * t, z + 0.22), (x + s * (wide / 2 + 0.10) * (1 - t), tall + 0.05 + 2.55 * t, z - 0.3), 0.07, "#6d5751", 0.2, sides=8)
    box(wide + 0.1, 0.14, 0.18, "#5f4a45", 0.4, bevel=0.04).move(x, tall - 0.05, z + 0.12)
    rod((x + wide / 2 - 0.10, 0, z + 0.10), (x + wide / 2 - 0.10, tall, z + 0.10), 0.06, "#5f4a45", 0.4, sides=10)
    for s in (-1, 1):
        windows(x + s * 1.25, 4.05, 0.98, 1.15, z)
    windows(x + flip * 1.25, 1.75, 1.15, 1.15, z, "#ffd9c2")
    dx = x - flip * 1.25
    box(1.12, 2.35, 0.16, WHITE, 0.4, bevel=0.03).move(dx, 1.17, z)
    box(0.90, 2.18, 0.12, door, 0.7, bevel=0.02).move(dx, 1.09, z + 0.06)
    box(0.60, 0.50, 0.06, GLASS, 0.95, bevel=0.01).move(dx, 1.68, z + 0.12)
    ball(0.05, "#f7c62f", 1.0, METAL, 10).move(dx + 0.34, 1.05, z + 0.15)
    box(0.85, 1.5, 0.75, "#ec9a6c", 0.15, bevel=0.04).move(x + flip * 1.5, tall + 2.0, z - 1.4)
    for n in (-0.2, 0.2):
        lathe([(0.10, 0), (0.13, 0.05), (0.11, 0.40), (0.14, 0.44), (0.08, 0.44)], "#c9603f", 0.3, steps=14).move(x + flip * 1.5 + n, tall + 2.74, z - 1.4)
    if attic:
        plate(oval(0.34, 0.34, 20), 0.1, WHITE, 0.4, bevel=0.03).move(x, tall + 0.98, z + 0.22)
        plate(oval(0.25, 0.25, 20), 0.12, GLASS, 0.95).move(x, tall + 0.98, z + 0.23)


def fence():
    rng = np.random.default_rng(5)
    x = -12.0
    while x < 12.0:
        w, h = rng.uniform(0.40, 0.50), rng.uniform(1.50, 1.62)
        tone = ["#c98243", "#bd7639", "#d18c4e", "#c27c40"][rng.integers(4)]
        plate([(-w / 2, 0), (-w / 2, h - 0.09), (-w / 2 + 0.09, h), (w / 2 - 0.09, h), (w / 2, h - 0.09), (w / 2, 0)], 0.055, tone, 0.2, WOOD, 0.014).turn(0, 0, rng.uniform(-0.9, 0.9)).move(x + w / 2, 0.10, FENCE_Z)
        x += w + 0.035
    for y in (0.45, 1.25):
        box(24, 0.10, 0.07, "#a7652f", 0.2, WOOD, 0.01).move(0, y, FENCE_Z - 0.07)
    box(24, 0.16, 0.12, "#e4d5bf", 0.2, bevel=0.03).move(0, 0.06, FENCE_Z + 0.02)


def bush(x, z, size, seed, tones):
    rng = np.random.default_rng(seed)
    for n in range(8):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, 0.75) * size
        s = size * rng.uniform(0.42, 0.66)
        lumpy((s, s * 0.94, s), tones[n % len(tones)], int(rng.integers(9999)), 0.18, 4, 0.1).move(x + math.cos(a) * r, size * rng.uniform(0.35, 0.95), z + math.sin(a) * r * 0.6)
    for n in range(int(90 * size)):
        way = Vector(rng.normal(size=3)).normalized()
        if way.y < -0.2:
            continue
        lumpy(rng.uniform(0.05, 0.10), tones[n % len(tones)], n, 0.3, 1, 0.15).move(x + way.x * size * 1.02, size * 0.68 + way.y * size * 0.80, z + way.z * size * 0.82)


def heap(x, z, wide, tall, seed, tone="#8a5a3a"):
    rng = np.random.default_rng(seed)
    lathe([(wide, -0.05), (wide * 0.90, tall * 0.14), (wide * 0.62, tall * 0.60), (wide * 0.30, tall * 0.92), (0, tall)], tone, 0.05, steps=32, sharp=80).move(x, 0, z)
    for n in range(150):
        a, r = rng.uniform(0, math.tau), math.sqrt(rng.random()) * wide * 1.05
        up = float(np.interp(r / wide, [0, 0.30, 0.62, 0.90, 1.05], [1, 0.92, 0.60, 0.14, 0]))
        lumpy(rng.uniform(0.03, 0.10), ["#8a5a3a", "#7a4d31", "#9b6a45", "#b9875c"][n % 4], n + seed, 0.35, 2, 0.05, facets=n % 3 == 0).move(x + r * math.cos(a), up * tall - 0.01, z + r * math.sin(a))


def shed(x, z):
    tone = "#5f9c8d"
    for n in range(9):
        box(0.225, 2.05, 2.0, ["#5f9c8d", "#689f91", "#578f82"][n % 3], 0.25, WOOD, 0.015).move(x - 0.92 + n * 0.23, 1.02, z)
    plate([(-1.15, 2.0), (0, 2.75), (1.15, 2.0)], 2.05, "#5f9c8d", 0.2, WOOD).move(x, 0, z)
    for s in (-1, 1):
        box(1.52, 0.07, 2.35, "#4a4550", 0.2, bevel=0.02).turn(0, 0, -s * 33).move(x + s * 0.60, 2.42, z)
    box(0.95, 1.75, 0.07, "#f2c84b", 0.5, WOOD, 0.015).move(x, 0.90, z + 1.02)
    for y in (0.40, 1.40):
        box(0.95, 0.12, 0.05, "#d9a92e", 0.5, WOOD, 0.01).move(x, y, z + 1.07)
    ball(0.045, "#4a4550", 0.9, METAL, 10).move(x + 0.36, 0.95, z + 1.10)
    plate(oval(0.13, 0.17, 20), 0.03, "#ffffff", 0.5, bevel=0.01).move(x, 1.45, z + 1.10)


def winch(thin=1.0, z=0.0):
    """An A at each end and a drum between them. `thin` squashes it front to back."""
    before = set(bpy.context.scene.objects)
    tone = WOODY
    for s in (-1, 1):
        for t in (-1, 1):
            tube([(s * 1.42, 0.0, t * 0.62), (s * 1.02, 2.55, t * 0.04)], [0.085, 0.070], tone, 0.35, WOOD, sides=14, steps=1)
        rod((s * 1.27, 0.95, -0.40), (s * 1.27, 0.95, 0.40), 0.045, tone, 0.35, WOOD)
        ring(0.095, 0.022, "#e6cf9a", 0.2, steps=20, sides=8).turn(0, 0, 90).move(s * 1.03, 2.42, 0)
    rod((-1.25, 2.50, 0), (1.25, 2.50, 0), 0.070, tone, 0.35, WOOD)
    rod((-0.26, 2.50, 0), (0.26, 2.50, 0), 0.155, "#e9d29c", 0.2, sides=24)
    for n in range(8):
        ring(0.158, 0.026, "#ecd6a4", 0.15, steps=24, sides=8).turn(0, 0, 90).move(-0.21 + n * 0.06, 2.50, 0)
    for s in (-1, 1):
        lathe([(0, -0.03), (0.24, -0.03), (0.255, 0), (0.24, 0.03), (0, 0.03)], "#d9d2c4", 0.7, METAL, 24, 1).turn(0, 0, 90).move(s * 0.29, 2.50, 0)
    tube([(-1.25, 2.50, 0), (-1.42, 2.50, 0), (-1.44, 2.18, 0.05), (-1.62, 2.16, 0.05)], 0.030, "#5b6b7a", 0.8, METAL, steps=3)
    for it in set(bpy.context.scene.objects) - before:
        thing = Thing.__new__(Thing)
        thing.it = it
        thing.size(1, 1, thin).move(0, 0, z)


def washing():
    for x in (-3.55, 3.4):
        rod((x, 0, -4.3), (x, 2.30, -4.3), 0.045, "#f2ede2", 0.5)
        box(0.70, 0.055, 0.055, "#f2ede2", 0.5, bevel=0.01).move(x, 2.26, -4.3)
    line = [(x, 2.24 - 0.10 * (1 - (x / 3.5) ** 2), -4.3) for x in np.linspace(-3.55, 3.4, 9)]
    tube(line, 0.010, "#ffffff", 0.3, sides=6, steps=2)


def hanging(x, kind, tone):
    y = 2.24 - 0.10 * (1 - (x / 3.5) ** 2)
    if kind == "shirt":
        out = [(-0.12, 0), (0.12, 0), (0.34, -0.12), (0.27, -0.27), (0.19, -0.21), (0.19, -0.66), (-0.19, -0.66), (-0.19, -0.21), (-0.27, -0.27), (-0.34, -0.12)]
    elif kind == "sock":
        out = [(-0.055, 0), (0.055, 0), (0.055, -0.20), (0.15, -0.27), (0.12, -0.34), (0.0, -0.33), (-0.055, -0.24)]
    else:
        out = [(-0.17, 0), (0.17, 0), (0.18, -0.62), (0.04, -0.62), (0, -0.16), (-0.04, -0.62), (-0.18, -0.62)]
    plate(out, 0.045, tone, 0.15, bevel=0.018).turn(0, 0, 0).move(x, y - 0.01, -4.29)
    for s in (-1, 1):
        box(0.028, 0.085, 0.05, "#e3b06a", 0.2, bevel=0.006).move(x + s * (0.10 if kind != "sock" else 0.02), y + 0.01, -4.29)


def grass(front, seed=2, thin=1.0, hole=True):
    """Every blade, in one shape. Shorter and paler near the hole, where it's been trodden on."""
    rng = np.random.default_rng(seed)
    count = int(120000 * thin)
    x = rng.uniform(-9.5, 9.5, count)
    z = FENCE_Z + 0.12 + (front - FENCE_Z - 0.12) * rng.random(count) ** 0.80
    near = np.hypot(x / 1.42, (z + 0.02) / 0.92) if hole else np.full(count, 9.0)
    keep = near > 1.0 + rng.normal(0, 0.05, count)
    x, z, near = x[keep], z[keep], near[keep]
    tall = rng.uniform(0.045, 0.105, len(x)) * np.clip((near - 0.85) * 2.2, 0.35, 1.15)
    turn, lean = rng.uniform(0, math.pi, len(x)), rng.normal(0, 0.035, (len(x), 2))
    w = 0.010
    a = np.stack([x - np.cos(turn) * w, np.zeros_like(x), z - np.sin(turn) * w], 1)
    b = np.stack([x + np.cos(turn) * w, np.zeros_like(x), z + np.sin(turn) * w], 1)
    c = np.stack([x + lean[:, 0], tall, z + lean[:, 1]], 1)
    verts = np.stack([a, b, c], 1).reshape(-1, 3)
    shade = rng.integers(0, 4, len(x))
    for n, tone in enumerate(("#86cf3e", "#9bdc4c", "#73bd37", "#b4e65c")):
        which = np.flatnonzero(shade == n)
        mesh = bpy.data.meshes.new("grass")
        rows = np.repeat(verts.reshape(-1, 3, 3)[which], 1, axis=0).reshape(-1, 3)
        mesh.vertices.add(len(rows))
        mesh.vertices.foreach_set("co", rows.ravel())
        mesh.loops.add(len(rows))
        mesh.loops.foreach_set("vertex_index", np.arange(len(rows)))
        mesh.polygons.add(len(which))
        mesh.polygons.foreach_set("loop_start", np.arange(0, len(rows), 3))
        mesh.update()
        Thing(mesh, tone, 0.3)


def turf():
    """A foot of lawn seen from the side, to go along the top of the cut."""
    rng = np.random.default_rng(4)
    for n in range(4):
        fresh()
        for _ in range(34):
            x, z, tall = rng.uniform(-0.2, 0.2), rng.uniform(-0.16, 0.035), rng.uniform(0.05, 0.13)
            lean = rng.normal(0, 0.035)
            tone = ["#86cf3e", "#9bdc4c", "#73bd37", "#b4e65c"][rng.integers(4)]
            tube([(x, -0.05, z), (x + lean * 0.4, tall * 0.55, z), (x + lean, tall, z + 0.01)], [0.012, 0.010, 0.003], tone, 0.3, sides=5, steps=2)
        for _ in range(9):
            x = rng.uniform(-0.2, 0.2)
            lumpy((0.045, 0.030, 0.03), ["#7cc93a", "#6fb834"][rng.integers(2)], int(rng.integers(999)), 0.25, 2, 0.2).move(x, -0.012, rng.uniform(-0.02, 0.02))
        if n == 1:
            ball((0.030, 0.012, 0.030), "#ffffff", 0.3, steps=12).turn(60, 0, 0).move(0.05, 0.14, 0.03)
            ball((0.012, 0.012, 0.012), "#ffd23c", 0.3, steps=8).move(0.05, 0.146, 0.04)
        print("turf", pack(f"turf{n}", 0.10, dark=0.55))


def daisies(front):
    rng = np.random.default_rng(9)
    for n in range(70):
        x, z = rng.uniform(-6, 6), rng.uniform(FENCE_Z + 0.4, front)
        if math.hypot(x / 1.9, z / 1.3) < 1.1:
            continue
        ball((0.036, 0.010, 0.036), "#ffffff", 0.3, steps=10).move(x, 0.085, z)
        ball((0.014, 0.012, 0.014), "#ffd23c", 0.3, steps=8).move(x, 0.094, z)


def lawn(front, hole=True):
    """The ground under the grass, with a hole in it that goes down out of sight."""
    outline = [(-14, FENCE_Z - 9), (14, FENCE_Z - 9), (14, front), (-14, front)]
    rng = np.random.default_rng(1)
    ring_ = [((1.42 + rng.normal(0, 0.035)) * math.cos(a), 0.92 * math.sin(a) * (1 + rng.normal(0, 0.03))) for a in np.linspace(0, math.tau, 44)[:-1]]
    made = plate([(x, z) for x, z in outline], 0.02, "#7fc93a", 0.1, holes=[ring_] if hole else ())
    made.turn(90, 0, 0).move(0, -0.012, 0)
    if hole:
        for top, bottom, tone in ((0.0, -0.55, "#6a4630"), (-0.55, -1.35, "#b9713f"), (-1.35, -4.0, "#dba95c")):
            lathe([(1.0 - 0.02 * bottom, bottom), (1.015 - 0.02 * top, top)], tone, 0.05, steps=44, smooth=0, sharp=80).size(1.42, 1, 0.92).move(0, 0, 0)
        for n in range(150):
            a, r = rng.uniform(0, math.tau), rng.uniform(0.98, 1.16)
            lumpy(rng.uniform(0.03, 0.085), ["#6a4630", "#7a5236", "#8a5f40"][n % 3], n, 0.35, 2, 0.05, facets=n % 2 == 0).move(1.42 * r * math.cos(a), rng.uniform(-0.03, 0.03), 0.92 * r * math.sin(a))
        for n in range(26):
            a, y = rng.uniform(0, math.pi) + math.pi, rng.uniform(-1.2, -0.1)
            ball(rng.uniform(0.03, 0.07), ["#d8c9b0", "#8a5f40", "#c9a77f"][n % 3], 0.3, steps=10).move(1.44 * math.cos(a), y, 0.94 * math.sin(a))


def bits():
    """What's lying about."""
    # A bird table.
    rod((-3.0, 0, -2.6), (-3.0, 1.15, -2.6), 0.05, WOODY, 0.3, WOOD)
    box(0.62, 0.05, 0.50, WOODY, 0.3, WOOD, 0.012).move(-3.0, 1.17, -2.6)
    plate([(-0.42, 0), (0, 0.30), (0.42, 0)], 0.55, "#b5413a", 0.4, bevel=0.02).move(-3.0, 1.52, -2.6)
    for s in (-1, 1):
        rod((-3.0 + s * 0.24, 1.18, -2.6), (-3.0 + s * 0.24, 1.55, -2.6), 0.022, WOODY, 0.3, WOOD, 8)
    ball((0.085, 0.075, 0.075), "#7a5a48", 0.3).move(-2.92, 1.27, -2.42)
    ball((0.05, 0.05, 0.05), "#e4572e", 0.3).move(-2.88, 1.26, -2.37)
    # Pots.
    for x, z, s, flower in ((-3.55, -4.35, 1.0, "#e23b57"), (-2.95, -4.5, 0.8, "#ffcf3a"), (3.0, -1.6, 0.9, "#ff8fb0")):
        lathe([(0, 0), (0.14, 0), (0.19, 0.24), (0.215, 0.25), (0.215, 0.31), (0.18, 0.31), (0.16, 0.26), (0, 0.26)], "#d9703c", 0.3, sharp=50).size(s).move(x, 0, z)
        rng = np.random.default_rng(int(s * 10))
        for n in range(16):
            a, r = rng.uniform(0, math.tau), rng.uniform(0, 0.21) * s
            ball(0.060 * s, "#4da03c" if n % 3 else "#3d8a34", 0.2, steps=10).move(x + r * math.cos(a), 0.34 * s + rng.uniform(0, 0.12), z + r * math.sin(a))
            if n % 2:
                ball(0.050 * s, flower, 0.4, steps=10).move(x + r * math.cos(a), 0.46 * s + rng.uniform(0, 0.10), z + r * math.sin(a) + 0.05)
    # A barrow with a load on.
    barrow = [plate([(-0.42, 0.42), (0.48, 0.50), (0.30, 0.10), (-0.22, 0.10)], 0.50, "#3f8f5a", 0.7, bevel=0.03)]
    barrow.append(ring(0.15, 0.045, "#2b2523", 0.4, steps=24, sides=10).turn(90, 0, 0).move(0.45, 0.10, 0))
    barrow.append(ball((0.40, 0.17, 0.24), "#8a5a3a", 0.05).move(0.02, 0.45, 0))
    for s in (-1, 1):
        barrow.append(tube([(0.45, 0.10, s * 0.10), (-0.25, 0.22, s * 0.22), (-0.85, 0.46, s * 0.24)], 0.025, WOODY, 0.4, WOOD, sides=10, steps=3))
        barrow.append(tube([(-0.25, 0.20, s * 0.22), (-0.34, -0.05, s * 0.22)], 0.022, "#5b6b7a", 0.7, METAL, sides=8, steps=1))
    for one in barrow:
        one.turn(0, 24, 0).move(-3.0, 0.06, 0.1)
    # The cat, on the fence, asleep.
    cat = "#e08a3c"
    ball((0.30, 0.15, 0.14), cat, 0.2).move(-0.70, 1.83, FENCE_Z)
    ball((0.125, 0.115, 0.115), cat, 0.2).move(-0.44, 1.86, FENCE_Z + 0.06)
    for s in (-1, 1):
        lathe([(0.045, 0), (0.030, 0.045), (0, 0.095)], cat, 0.2, steps=4, smooth=0, sharp=30).move(-0.44 + s * 0.065, 1.94, FENCE_Z + 0.06)
        tube([(-0.44 + s * 0.030, 1.875, FENCE_Z + 0.170), (-0.44 + s * 0.050, 1.865, FENCE_Z + 0.173), (-0.44 + s * 0.070, 1.875, FENCE_Z + 0.163)], 0.006, "#4a2f22", 0.2, sides=6, steps=3)
    ball(0.014, "#e58a70", 0.4, steps=8).move(-0.44, 1.845, FENCE_Z + 0.178)
    tube([(-0.95, 1.80, FENCE_Z), (-1.07, 1.62, FENCE_Z + 0.05), (-1.03, 1.36, FENCE_Z + 0.07), (-1.11, 1.26, FENCE_Z + 0.08)], [0.05, 0.045, 0.042, 0.03], cat, 0.2)
    for n in range(3):
        ball((0.022, 0.155, 0.143), "#b9652a", 0.2).move(-0.81 + n * 0.10, 1.832, FENCE_Z)


def clouds(z, up):
    rng = np.random.default_rng(12)
    for x, y, s in ((-8, up, 1.5), (5.5, up + 3.5, 1.9), (15, up + 0.5, 1.4), (-17, up + 4, 1.8)):
        for n in range(7):
            ball((s * rng.uniform(0.8, 1.5), s * rng.uniform(0.55, 0.9), s * 0.6), "#ffffff", 0.0, steps=24).move(x + (n - 3) * s * 0.85, y + rng.uniform(-0.2, 0.7) * s * (1 - abs(n - 3) / 5), z + rng.uniform(-1, 1))


def scene_of(front, thin=1.0, cut=False):
    fresh()
    for n, x in enumerate((-10.8, -5.4, 0.0, 5.4, 10.8)):
        house(x + 0.9, BRICK[n], ["#3f7fc4", "#f2c84b", "#c7372f", "#2f9560", "#7a4bb5"][n], 1 if n % 2 else -1, n % 2 == 0)
    fence()
    warm = ["#e08a4a", "#d57a3c", "#eba05e", "#c96c34"]
    bush(-4.6, -7.6, 1.15, 3, ["#5fae45", "#4c9a3b", "#7cc255"])
    bush(4.2, -7.4, 1.35, 4, warm)
    bush(2.3, -8.6, 1.10, 5, warm)
    bush(-1.4, -9.0, 1.0, 6, ["#5fae45", "#4c9a3b", "#7cc255"])
    # Dave's heap. It's bigger.
    heap(2.6, -6.55, 1.5, 1.05, 77)
    heap(-3.35, -2.0 if not cut else -2.4, 1.25, 0.80, 11)
    shed(4.5, -3.4)
    washing()
    for x, kind, tone in ((-2.9, "shirt", "#e4572e"), (-2.25, "sock", "#ffd23c"), (-1.95, "sock", "#ffd23c"), (-1.3, "trousers", "#3f7fc4"), (0.35, "shirt", "#ffffff"), (1.15, "sock", "#c7372f"), (1.45, "sock", "#2f9560")):
        hanging(x, kind, tone)
    winch(*((0.16, FACE - 0.13) if cut else ()))
    bits()
    # Seen from the side the lawn carries on over the hole, and the game cuts it away.
    lawn(front + (0.5 if cut else 0), hole=not cut)
    grass(front + (0.3 if cut else 0), thin=thin, hole=not cut)
    daisies(front)
    clouds(-45, 15 if not cut else 9)


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else "lawn"
    quick = len(sys.argv) > 2
    out = BUILD / f"garden_{what}.png"
    BUILD.mkdir(exist_ok=True)
    if what == "lawn":
        scene_of(7.5, 0.35 if quick else 1.5)
        light_up(16 if quick else 72)
        sky("#7fb9d6", "#a9d3de", "#f3ead0")
        sun((0.42, -0.80, -0.62))
        # These match game/screens/garden.gd: the phone sees the middle of this.
        camera((0, 4.45, 9.9), 14.5, 52.0, (460, 850) if quick else (1296, 2396))
        dress()
        take(out)
        if not quick:
            Image.open(out).convert("RGB").save(GAME / "art" / "garden.webp", quality=92, method=6)
    elif what == "cut":
        scene_of(FACE, 0.5 if quick else 1.0, True)
        light_up(16 if quick else 64)
        sun((0.42, -0.80, -0.62))
        # Straight on from where the digging's seen, wide enough for wherever he wanders.
        sky("#7fb9d6", "#a9d3de", "#f3ead0", high=34)
        camera((0, 4.6, 21.0), 0, 28.0, (720, 480) if quick else (2160, 1440))
        dress()
        take(out)
        if not quick:
            Image.open(out).convert("RGB").save(GAME / "art" / "garden_cut.webp", quality=92, method=6)
    elif what == "shapes":
        # Just the outlines, for people to stand behind and throw shadows on.
        fresh()
        fence()
        print("fence", pack("garden_fence", 0.01))
        fresh()
        winch()
        print("winch", pack("garden_winch", 0.01))
        fresh()
        lawn(7.5)
        for it in list(bpy.context.scene.objects)[1:]:
            bpy.data.objects.remove(it)
        print("lawn", pack("garden_lawn", 0.01))
        turf()


if __name__ == "__main__":
    main()
