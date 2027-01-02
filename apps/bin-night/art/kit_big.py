"""The big things in a garden, and everything he walks along the top of. Each takes how wide and how high.

Anything that's a way along (a fence, a roof, a plank) has nought on the line he walks.
"""
import numpy as np

from kit_small import plain, plant, soft
from shapes import Shape, ball, grid, lathe, tube, turn
from soft import Soft, noise, soft_step
from thing import DARK, FELT, FENCE, OAK, PINE, STEEL, WHITE, Thing


def window(t, x, y, z, w, h, frame=WHITE, glass="#1b2a5c", bars=(1, 1)):
    """Looks out towards you. The glass is its own stuff, so it can shine."""
    t.box((w, h, 0.02), (x, y, z), glass, "glass", 0)
    for side in (-1, 1):
        t.box((0.05, h + 0.06, 0.06), (x + side * w / 2, y, z + 0.015), frame, bevel=0.008)
        t.box((w + 0.06, 0.05, 0.06), (x, y + side * h / 2, z + 0.015), frame, bevel=0.008)
    for k in range(1, bars[0] + 1):
        t.box((0.028, h, 0.04), (x - w / 2 + w * k / (bars[0] + 1), y, z + 0.012), frame, bevel=0.004)
    for k in range(1, bars[1] + 1):
        t.box((w, 0.028, 0.04), (x, y - h / 2 + h * k / (bars[1] + 1), z + 0.012), frame, bevel=0.004)


def shed(w, h, tone="#8a7568"):
    """Shiplap, a felt roof, and a window nobody's cleaned."""
    t = Thing(int(w * 100))
    d, wall = 1.7, h - 0.20
    rows = int(wall / 0.13)
    door = w * 0.24
    for k in range(rows):
        y = (k + 0.5) * wall / rows
        t.board((w * 0.97, wall / rows + 0.012, 0.022), (0, y, d / 2 - 0.35), tone, turn(x=-3))
        for side in (-1, 1):
            t.board((0.022, wall / rows + 0.012, d * 0.97), (side * w * 0.485, y, -0.35), tone, turn(z=side * 3))
    for side in (-1, 1):
        t.board((0.07, wall, 0.06), (side * w * 0.485, wall / 2, d / 2 - 0.34), "#6f5d55")
    front = d / 2 - 0.325
    t.board((0.82, wall * 0.90, 0.03), (door, wall * 0.46, front), "#75635b")
    for y in (0.24, wall * 0.78):
        t.board((0.78, 0.09, 0.02), (door, y, front + 0.022), "#665650")
        t.box((0.24, 0.03, 0.012), (door - 0.26, y, front + 0.036), DARK, bevel=0.003)
    t.board((0.09, wall * 0.72, 0.018), (door, wall * 0.46, front + 0.022), "#665650", turn(z=-31))
    t.add(ball(0.028, "#c9b57a", 10, 7), "paint", door + 0.32, wall * 0.45, front + 0.05)
    window(t, -w * 0.22, wall * 0.62, front + 0.01, 0.72, 0.52, "#d8d6d6")
    t.board((0.86, 0.035, 0.14), (-w * 0.22, wall * 0.62 - 0.30, front + 0.06), "#6f5d55")
    # A roof that slopes back, and a lip at the front where he walks.
    t.box((w + 0.16, 0.05, d + 0.20), (0, h - 0.055, -0.35), FELT, "render", 0.01, turn(x=1.2))
    t.box((w + 0.18, 0.10, 0.03), (0, h - 0.065, d / 2 - 0.24), "#6f5d55", bevel=0.005)
    for k in range(4):
        t.box((0.03, 0.006, d + 0.19), (w * (k - 1.5) / 4.2, h - 0.026, -0.35), "#3c4058", bevel=0, turned=turn(x=1.2))
    return t


def playhouse(w, h):
    """Plastic. It was somebody's birthday."""
    t = Thing()
    d, wall = 1.0, h * 0.70
    s = Soft().block((0, wall / 2, 0), (w * 0.94, wall, d), 0.05)
    s.block((-w * 0.20, wall * 0.36, d / 2), (w * 0.34, wall * 0.74, 0.3), 0.10, cut=True)
    s.block((w * 0.24, wall * 0.58, d / 2), (w * 0.27, wall * 0.36, 0.3), 0.04, cut=True)
    t.add(soft(s, plain("#e9dcae"), 0.022, 3200))
    roof = Soft().block((0, (h + wall) / 2, 0), (w * 0.86, h - wall, d * 0.80), 0.07).block((0, wall + 0.03, 0), (w * 1.08, 0.13, d * 1.12), 0.05, melt=0.14)
    t.add(soft(roof, plain("#5b8fd6", ("#3f6fb8", lambda p, n: soft_step(0.5, 0.9, np.sin(p[:, 0] * 34)) * 0.5)), 0.022, 2400))
    t.box((w * 0.33, wall * 0.35, 0.03), (-w * 0.20, wall * 0.18, d / 2 - 0.05), "#c95b86", bevel=0.01)
    t.box((w * 0.26, 0.05, 0.14), (w * 0.24, wall * 0.37, d / 2 + 0.03), "#c95b86", bevel=0.01)
    t.box((w * 0.9, wall * 0.95, 0.02), (0, wall * 0.48, d / 2 - 0.24), "#1d2244", bevel=0)
    t.box((0.20, 0.30, 0.20), (w * 0.30, h - 0.02, -0.22), "#c95b86", bevel=0.03)
    return t


def greenhouse(w, h):
    t = Thing()
    d, wall = 1.3, h * 0.66
    bar = "#b9c6c9"
    t.box((w, 0.16, d), (0, 0.08, 0), "#9a7a74", "brick", 0.01)
    many = max(3, round(w / 0.55))
    for k in range(many + 1):
        x = (k / many - 0.5) * (w - 0.04)
        for z in (-d / 2, d / 2):
            t.box((0.032, wall - 0.14, 0.032), (x, 0.14 + (wall - 0.14) / 2, z), bar, bevel=0.004)
        for side in (-1, 1):
            t.pole((x, wall, side * d / 2), (x, h - 0.05, side * 0.14), 0.016, bar, 6)
    for z in (-d / 2, d / 2):
        t.box((w, 0.035, 0.04), (0, wall, z), bar, bevel=0.004)
        t.box((w, 0.030, 0.03), (0, 0.16 + (wall - 0.16) * 0.52, z), bar, bevel=0.004)
        t.box((w - 0.04, wall - 0.16, 0.008), (0, 0.16 + (wall - 0.16) / 2, z), "#9fc4d8", "pane", 0)
    for side in (-1, 1):
        t.box((0.008, wall - 0.16, d - 0.04), (side * (w / 2 - 0.02), 0.16 + (wall - 0.16) / 2, 0), "#9fc4d8", "pane", 0)
        tilt = np.degrees(np.arctan2(h - 0.05 - wall, d / 2 - 0.14))
        long = np.hypot(h - 0.05 - wall, d / 2 - 0.14)
        t.box((w - 0.03, 0.008, long), (0, (h - 0.05 + wall) / 2, side * (d / 4 + 0.07)), "#9fc4d8", "pane", 0, turn(x=side * tilt))
    # The ridge is wide enough for four small feet.
    t.box((w + 0.04, 0.05, 0.34), (0, h - 0.025, 0), bar, bevel=0.01)
    t.board((w * 0.9, 0.04, 0.44), (0, 0.62, -0.2), PINE)
    for k in range(many):
        x = (k + 0.5) / many * w * 0.86 - w * 0.43
        t.spin([(0, 0), (0.055, 0), (0.075, 0.12), (0.068, 0.12), (0, 0.10)], (x, 0.64, -0.2), "#a4645c", 14)
        for skin, shape in plant(k + 3, "#5f9a63", 0.34, 9, 0.35).bits:
            t.add(shape, skin, x, 0.75, -0.2)
    return t


def skip(w, h):
    """Full of somebody's kitchen."""
    t = Thing(12)
    lean = 0.34
    d = 1.15
    low, high = w / 2 - lean, w / 2
    y0, y1 = 0.10, h * 0.90
    at = [(-low, y0, d / 2), (low, y0, d / 2), (high, y1, d / 2), (-high, y1, d / 2), (-low, y0, -d / 2), (low, y0, -d / 2), (high, y1, -d / 2), (-high, y1, -d / 2)]
    t.add(Shape(at, [[0, 1, 2], [0, 2, 3], [5, 4, 7], [5, 7, 6], [1, 5, 6], [1, 6, 2], [4, 0, 3], [4, 3, 7], [4, 5, 1], [4, 1, 0]], colour="#c9ae45").flat())
    for z in (-1, 1):
        t.box((w + 0.06, 0.07, 0.07), (0, y1, z * d / 2), "#b0973a", bevel=0.01)
        for k in range(4):
            x = (k - 1.5) * low * 0.52
            t.box((0.07, (y1 - y0) * 0.96, 0.05), (x, (y0 + y1) / 2, z * (d / 2 + 0.015)), "#b0973a", bevel=0.01)
    for x in (-1, 1):
        t.box((0.07, 0.07, d), (x * high, y1, 0), "#b0973a", bevel=0.01)
        t.ends((x * (high - 0.18), y1 * 0.62, d / 2), (x * (high - 0.18), y1 * 0.62, d / 2 + 0.10), 0.045, DARK)
    t.box((w * 0.97, 0.05, d * 0.94), (0, h - 0.16, 0), "#8a8594", "gravel")
    t.board((w * 0.86, 0.05, 0.20), (-0.05, h - 0.03, 0.02), PINE, turn(y=4))
    t.board((w * 0.66, 0.05, 0.18), (0.18, h - 0.04, 0.26), OAK, turn(y=-7))
    t.box((0.62, 0.80, 0.07), (-w * 0.24, h - 0.02, -0.36), "#dfe3ea", bevel=0.01, turned=turn(x=-38, z=14))
    t.add(lathe([(0, 0), (0.17, 0.0), (0.22, 0.05), (0.23, 0.20), (0.20, 0.20), (0.18, 0.06), (0, 0.04)], "#e8ecf4", 22), "paint", w * 0.27, h - 0.12, -0.30, turn(x=-20, z=-26))
    return t


def car(w, h):
    """It was going to be restored."""
    t = Thing()
    tone = "#6f93a8"
    s = Soft().block((0, h * 0.44, 0), (w, h * 0.36, 1.42), 0.13).block((-w * 0.03, h * 0.79, 0), (w * 0.50, h * 0.42, 1.22), 0.16, melt=0.16)
    s.ball((0, h + 0.5, 0), (3.0, 0.5, 2.2), melt=0.04, cut=True)
    for x in (-w * 0.30, w * 0.31):
        for z in (-1, 1):
            s.cone((x, h * 0.25, z * 0.50), (x, h * 0.25, z * 0.95), 0.33, 0.33, 0, 0.03, cut=True)
    rust = ("#8c5f5a", lambda p, n: soft_step(0.45, 0.9, noise(p, 12, 0.35)) * 0.85)
    moss = ("#5a7f5e", lambda p, n: soft_step(0.75, 0.95, n[:, 1]) * soft_step(0.0, 0.7, noise(p, 15, 0.18)) * 0.6)
    t.add(soft(s, plain(tone, rust, moss, ("#3a4460", lambda p, n: soft_step(0.012, 0.006, np.abs(p[:, 0] - w * 0.02)) * soft_step(0.42, 0.40, p[:, 1] / h) * 0.7)), 0.035, 7000))
    for x0, x1 in ((-w * 0.245, -w * 0.045), (-w * 0.015, w * 0.175)):
        t.box((x1 - x0, h * 0.22, 0.02), ((x0 + x1) / 2, h * 0.80, 0.60), "#25335f", "glass", 0.01, turn(x=-8))
    for x in (-w * 0.30, w * 0.31):
        for z in (-1, 1):
            if x < 0:
                t.add(lathe([(0, -0.09), (0.19, -0.09), (0.26, -0.06), (0.27, 0.0), (0.26, 0.06), (0.19, 0.09), (0.15, 0.06), (0, 0.07)], "#2a2935", 22), "paint", x, 0.25, z * 0.60, turn(x=90))
                t.add(lathe([(0, 0.0), (0.13, 0.0), (0.14, -0.02)], "#a9b0c4", 18), "paint", x, 0.25, z * 0.60 + 0.085, turn(x=90))
            else:
                for k in range(3):
                    t.box((0.36, 0.085, 0.22), (x + 0.02 * k, 0.045 + k * 0.09, z * 0.56), "#a2655e", bevel=0.01, turned=turn(y=8 * k))
    for z in (-0.5, 0.5):
        t.add(ball((0.03, 0.10, 0.10), "#d9dfec", 14, 8), "paint", w * 0.495, h * 0.46, z)
    t.box((0.08, 0.09, 1.36), (w * 0.505, h * 0.30, 0), "#9aa4b8", bevel=0.03)
    t.box((0.08, 0.09, 1.36), (-w * 0.505, h * 0.30, 0), "#9aa4b8", bevel=0.03)
    return t


def tub(w, h):
    """A hot one, with its cover on."""
    t = Thing(3)
    d = 1.35
    many = int(w / 0.11)
    for k in range(many):
        x = (k + 0.5) / many * w - w / 2
        t.board((w / many * 0.94, h * 0.84, 0.025), (x, h * 0.42, d / 2), OAK)
    for side in (-1, 1):
        for k in range(10):
            t.board((0.025, h * 0.84, d / 10.6), (side * w / 2, h * 0.42, (k - 4.5) * d / 10), OAK)
    s = Soft().block((0, h * 0.90, 0), (w * 1.04, h * 0.16, d * 1.05), 0.05)
    t.add(soft(s, plain("#56608c", ("#3c4470", lambda p, n: soft_step(0.03, 0.015, np.abs(p[:, 0])) * 0.8)), 0.022, 1600))
    for k in (-1, 1):
        t.box((0.05, 0.14, 0.02), (k * w * 0.34, h * 0.78, d / 2 + 0.03), DARK, bevel=0.004)
    return t


def coop(w, h):
    """For the chickens: a house at one end and a run."""
    t = Thing(5)
    d, split = 0.95, w * 0.10
    tone = "#6f9a8c"
    for k in range(9):
        y = 0.34 + (k + 0.5) * (h - 0.44) / 9
        t.board((w / 2 - split, (h - 0.44) / 9 * 1.06, 0.022), ((w / 2 + split) / 2, y, d / 2), tone)
        for x in (split, w / 2 - 0.01):
            t.board((0.022, (h - 0.44) / 9 * 1.06, d), (x, y, 0), tone)
    for x in (split + 0.05, w / 2 - 0.05, -w / 2 + 0.03):
        for z in (-1, 1):
            t.board((0.06, h - 0.12, 0.06), (x, (h - 0.12) / 2, z * (d / 2 - 0.02)), "#567c70")
    t.box((0.30, 0.38, 0.02), (w * 0.30, 0.34 + 0.30, d / 2 + 0.014), "#191826", bevel=0)
    t.board((0.24, 0.03, 0.62), (w * 0.30, 0.20, d / 2 + 0.27), PINE, turn(x=32))
    for k in range(3):
        y = 0.04 + k * (h - 0.20) / 2
        for z in (-1, 1):
            t.board((w / 2 + split, 0.04, 0.04), ((split - w / 2) / 2, y, z * (d / 2 - 0.02)), "#567c70")
    # Chicken wire, as thin crossed lines.
    left, right, high = -w / 2 + 0.04, split - 0.02, h - 0.18
    for k in range(-7, 14):
        for way in (-1, 1):
            a = np.array([left + k * 0.11, 0.05])
            b = a + [way * high * 0.8, high]
            if way < 0:
                a, b = a + [high * 0.4, 0], b + [high * 0.4, 0]
            t0, t1 = sorted(((left - a[0]) / (b[0] - a[0]), (right - a[0]) / (b[0] - a[0])))
            t0, t1 = max(0, t0), min(1, t1)
            if t1 > t0 + 0.02:
                p, q = a + (b - a) * t0, a + (b - a) * t1
                t.pole((*p, d / 2), (*q, d / 2), 0.0035, "#aab4cc", 3)
    t.box((w + 0.10, 0.04, d + 0.20), (0, h - 0.022, 0), FELT, "render", 0.008)
    t.box((w + 0.12, 0.08, 0.025), (0, h - 0.04, d / 2 + 0.10), "#567c70", bevel=0.005)
    return t


def fence(w, h):
    """Close-board, with a rail along the top he can trot down."""
    t = Thing(int(w * 37) + 1)
    many = round(w / 0.142)
    for k in range(many):
        x = (k + 0.5) * w / many - w / 2
        tall = h - 0.20 + t.luck.uniform(-0.012, 0.012)
        lean = t.luck.normal(0, 0.25) + (t.luck.uniform(-3, 3) if t.luck.random() < 0.05 else 0)
        t.board((w / many * 0.965, tall, 0.020), (x, 0.16 + tall / 2, 0.02 + 0.007 * (k % 2)), FENCE, turn(z=lean), 0.003, 0.14)
    t.board((w, 0.16, 0.03), (0, 0.08, 0.02), "#6b5a55")
    for k in range(round(w / 1.8) + 1):
        x = np.clip(-w / 2 + k * w / round(w / 1.8), -w / 2 + 0.05, w / 2 - 0.05)
        t.board((0.10, h + 0.03, 0.10), (x, (h - 0.03) / 2, -0.055), "#6b5a55")
    for y in (0.45, h * 0.52, h - 0.22):
        t.board((w, 0.07, 0.04), (0, y, -0.02), "#6b5a55")
    t.board((w + 0.02, 0.045, 0.13), (0, h - 0.022, 0.0), "#8d7465")
    return t


def plank(w, h):
    """One floor of the scaffolding, with its poles going down to the ground."""
    t = Thing(int(w * 10 + h))
    d = 1.0
    for k in range(4):
        t.board((w, 0.045, 0.225), (t.luck.uniform(-0.04, 0.04), h - 0.022, (k - 1.5) * 0.245), "#b3925f", turn(y=t.luck.normal(0, 0.25)))
    for side in (-1, 1):
        for k in range(4):
            t.box((0.03, 0.050, 0.228), (side * (w / 2 - 0.02), h - 0.022, (k - 1.5) * 0.245), "#7d8cb8", bevel=0.003)
    bays = max(2, round(w / 2.3))
    for k in range(bays + 1):
        x = -w / 2 + 0.12 + k * (w - 0.24) / bays
        for z in (-d / 2 - 0.05, d / 2 + 0.05):
            tall = h + 1.05 if z < 0 else h + 0.06
            t.ends((x, 0.0, z), (x, tall, z), 0.026, STEEL, 10)
            t.spin([(0, 0), (0.08, 0), (0.08, 0.012), (0, 0.012)], (x, 0, z), "#7d8499", 12)
            t.ends((x - 0.045, h - 0.09, z), (x + 0.045, h - 0.09, z), 0.042, "#c0a95a", 8)
        t.ends((x, h - 0.075, -d / 2 - 0.18), (x, h - 0.075, d / 2 + 0.18), 0.024, STEEL, 8)
    for z, y in ((-d / 2 - 0.05, h - 0.13), (d / 2 + 0.05, h - 0.13), (-d / 2 - 0.05, h + 0.52), (-d / 2 - 0.05, h + 0.98)):
        t.ends((-w / 2 - 0.10, y, z), (w / 2 + 0.10, y, z), 0.024, STEEL, 8)
    t.pole((-w / 2 + 0.12, max(h - 1.9, 0.1), -d / 2 - 0.10), (-w / 2 + 0.12 + (w - 0.24) / bays, h - 0.1, -d / 2 - 0.10), 0.024, STEEL, 8)
    return t


def trampoline(w, h):
    """Without the springy bit, which moves by itself."""
    t = Thing()
    a = np.linspace(0, 2 * np.pi, 41)
    rx, rz = w / 2, 0.62
    ring = np.stack([rx * np.cos(a), 0 * a + h - 0.05, rz * np.sin(a)], 1)
    t.add(tube(ring, 0.030, STEEL, 8))

    def pad(u, v):
        b = -u * 2 * np.pi
        r = 1.03 - 0.19 * v
        return rx * r * np.cos(b), h - 0.02 + 0.030 * np.sin(np.pi * v), rz * r * np.sin(b)

    t.add(grid(pad, 44, 4, "#3f78d8"), "both")
    for k in (0.55, 2.6, 3.7, 5.75):
        x, z = rx * 0.94 * np.cos(k), rz * 0.94 * np.sin(k)
        t.pole((x, h - 0.05, z), (x * 1.03, 0.0, z * 1.05), 0.024, STEEL, 8)
    return t


def mat(w, h):
    t = Thing()

    def sheet(u, v):
        b = -u * 2 * np.pi
        return w / 2 * 0.86 * v * np.cos(b), 0 * u, 0.62 * 0.86 * v * np.sin(b)

    return t.add(grid(sheet, 32, 6, "#242a48"), "both")


def birdtable(w, h):
    """He put it up high so the foxes couldn't get it."""
    t = Thing()
    t.ends((0, 0, 0), (0, h - 0.05, 0), 0.045, OAK, 10)
    for a in range(4):
        x, z = 0.30 * np.cos(a * 1.571 + 0.78), 0.30 * np.sin(a * 1.571 + 0.78)
        t.pole((x * 1.2, h - 0.06, z * 1.0), (0, h - 0.45, 0), 0.020, OAK, 6)
        t.pole((x * 1.2, 0.0, z * 1.2), (0, 0.34, 0), 0.024, OAK, 6)
    t.board((w, 0.035, 0.62), (0, h - 0.018, 0), PINE)
    for z in (-0.31, 0.31):
        t.board((w, 0.06, 0.02), (0, h + 0.0, z), OAK)
    return t


def gazebo(w, h):
    """A party tent, flat along the top with a wavy edge."""
    t = Thing()
    d = 1.5
    for x in (-1, 1):
        for z in (-1, 1):
            t.pole((x * (w / 2 - 0.06), 0, z * d / 2), (x * (w / 2 - 0.06), h - 0.05, z * d / 2), 0.022, WHITE, 8)
    t.box((w, 0.05, d * 1.02), (0, h - 0.025, 0), "#e7e3f2", bevel=0.02)

    def frill(u, v):
        x = (u - 0.5) * w
        wave = np.abs(np.sin(x * np.pi / 0.32))
        return x, h - 0.03 - v * (0.17 + 0.09 * wave), d / 2 + 0.03 + 0.015 * np.sin(x * 20) * v

    for z in (1, -1):
        s = grid(frill, 90, 3, "#e7e3f2")
        stripe = np.floor((s.at[:, 0] + 50) / 0.32).astype(int) % 2 == 0
        s.colour[stripe, :3] = [0.50, 0.10, 0.28]
        t.add(s.move(size=(z, 1, z)), "both")
    return t


def pergola(w, h):
    t = Thing(2)
    d = 0.66
    for x in (-1, 1):
        for z in (-1, 1):
            t.board((0.10, h - 0.10, 0.10), (x * (w / 2 - 0.14), (h - 0.10) / 2, z * d / 2), OAK)
            t.board((0.07, 0.46, 0.07), (x * (w / 2 - 0.30), h - 0.34, z * d / 2), OAK, turn(z=x * 45))
    for z in (-1, 1):
        t.board((w, 0.14, 0.05), (0, h - 0.13, z * (d / 2 + 0.06)), OAK)
    many = round(w / 0.42)
    for k in range(many + 1):
        t.board((0.055, 0.10, d + 0.50), ((k / many - 0.5) * (w - 0.16), h - 0.05, 0), OAK)
    # Something's been growing up it.
    rng = np.random.default_rng(4)
    for k in range(26):
        x = -w / 2 + 0.14 + abs(rng.normal(0, 0.35)) + (k % 5) * 0.18
        y = h - 0.02 if k % 3 else rng.uniform(0.5, h)
        for skin, shape in plant(k, "#4f8a5d", 0.20, 5, 0.9).bits:
            t.add(shape, skin, min(x, 0.1) if y > h - 0.1 else -w / 2 + 0.14, y, d / 2 * rng.choice([-1, 1]) + rng.uniform(-0.1, 0.1))
    return t


def parasol(w, h):
    t = Thing()
    t.ends((0, 0, 0), (0, h - 0.02, 0), 0.022, WHITE, 8)
    t.spin([(0, 0), (0.24, 0), (0.25, 0.05), (0.06, 0.09), (0, 0.09)], (0, 0, 0), "#8f94a8", 20)
    r = w / 2
    sides = 8

    def top(u, v):
        b = -u * 2 * np.pi
        k = 1 - 0.06 * np.abs(np.sin(b * sides / 2)) * v
        flat = np.clip((v - 0.62) / 0.38, 0, 1)
        return r * v * k * np.cos(b), h - 0.30 * flat**1.5, r * 0.8 * v * k * np.sin(b)

    s = grid(top, 64, 10, "#e9e3ef")
    a = np.arctan2(s.at[:, 2] / 0.8, s.at[:, 0]) + np.pi
    s.colour[np.floor(a / (2 * np.pi) * sides).astype(int) % 2 == 0, :3] = [0.16, 0.36, 0.55]
    t.add(s, "both")
    return t


def bridge(w, h):
    """Like the one on the plates."""
    t = Thing(7)
    d = 0.9
    many = round(w / 0.16)
    for k in range(many):
        t.board((w / many * 0.94, 0.045, d), ((k + 0.5) / many * w - w / 2, h - 0.022, 0), "#a85a68")
    x = np.linspace(-w / 2, w / 2, 17)
    for z in (-1, 1):
        under = np.stack([x, h - 0.10 - 0.55 * np.abs(x / (w / 2)) ** 2.4, 0 * x + z * d / 2], 1)
        t.add(tube(under, 0.055, "#8f4656", 8))
        for side in (-1, 1):
            t.board((0.12, h - 0.40, 0.12), (side * (w / 2 - 0.05), (h - 0.40) / 2 - 0.1, z * d / 2), "#8f4656")
    rail = np.stack([x, h + 0.62 + 0.10 * np.cos(x / w * np.pi), 0 * x - d / 2], 1)
    t.add(tube(rail, 0.035, "#8f4656", 8))
    for k in range(9):
        xx = (k / 8 - 0.5) * (w - 0.1)
        t.board((0.045, 0.66, 0.045), (xx, h + 0.32, -d / 2), "#8f4656")
    return t
