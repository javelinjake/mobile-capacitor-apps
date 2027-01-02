"""The places already down there, seen through a gap in the back wall. Each has its floor at nought and its back at
z = -1.6, and is about four across: the gap is 2.5.
"""
from kit import *

BACK = -1.6


def rocks(tones, seed, high=2.3, wide=2.1, count=40):
    """A cave: floor, back and roof."""
    rng = np.random.default_rng(seed)
    box(wide * 2 + 0.6, 0.3, 1.9, tones[0], 0.1).move(0, -0.15, -0.8)
    box(wide * 2 + 0.6, high + 1.4, 0.3, tones[0], 0.1).move(0, high / 2, BACK - 0.25)
    for n in range(count):
        x, t = rng.uniform(-wide, wide), rng.random()
        y = high * t
        lumpy((rng.uniform(0.25, 0.55), rng.uniform(0.2, 0.45), 0.26), tones[n % len(tones)], n + seed * 50, 0.3, 2, 0.12).move(x, y, BACK - 0.02)
    for n in range(count // 3):
        lumpy((rng.uniform(0.15, 0.3), rng.uniform(0.06, 0.14), 0.2), tones[n % len(tones)], n + seed * 90, 0.3, 2, 0.12).move(rng.uniform(-wide, wide), 0.0, rng.uniform(BACK + 0.1, -0.25))
    for n in range(11):
        x, long = -wide + n * wide / 5 + rng.uniform(-0.1, 0.1), rng.uniform(0.25, 0.7)
        lathe([(0, -long), (0.03, -long * 0.7), (0.08, -long * 0.25), (0.15, 0), (0, 0.05)], tones[n % len(tones)], 0.3, steps=12).move(x, high + 0.1, rng.uniform(BACK, -0.4))


def crystals():
    """It's like walking into a lamp shop."""
    rocks(["#5b4a86", "#4a3c72", "#6d5a9c"], 3)
    rng = np.random.default_rng(6)
    for n in range(13):
        x = -1.9 + n * 0.31
        size = rng.uniform(0.5, 1.15)
        tones = (("#ff7ad9", "#ffb3ec"), ("#7fe0ff", "#c2f3ff"), ("#b79bff", "#e0d3ff"))[n % 3]
        for k in range(5):
            lean, a, h, r = rng.uniform(4, 38), rng.uniform(0, 360), size * rng.uniform(0.5, 1.0), size * rng.uniform(0.09, 0.14)
            lathe([(0, -0.1), (r * 0.8, 0), (r, h * 0.72), (0, h)], tones[k % 2], 1.0, GLOW if k == 0 else PLAIN, 6, smooth=0, sharp=15).turn(lean, 0, 0).turn(0, a, 0).move(x, 0, rng.uniform(BACK + 0.15, -0.55))
    for n in range(7):
        h, r = rng.uniform(0.4, 0.8), rng.uniform(0.06, 0.10)
        lathe([(0, -0.1), (r * 0.8, 0), (r, h * 0.72), (0, h)], "#ffb3ec" if n % 2 else "#c2f3ff", 1.0, GLOW if n % 3 == 0 else PLAIN, 6, smooth=0, sharp=15).turn(180 + rng.uniform(-20, 20), 0, rng.uniform(-20, 20)).move(rng.uniform(-1.7, 1.7), 2.35, rng.uniform(BACK + 0.2, -0.6))


def sign(x, y, z, lines, wide=1.0, tone="#ffffff", ink="#1c2433", post=True):
    tall = 0.10 + len(lines) * 0.17
    box(wide, tall, 0.05, "#2b6b4f", 0.5, bevel=0.02, steps=2).move(x, y, z)
    box(wide - 0.07, tall - 0.07, 0.05, tone, 0.5, bevel=0.015, steps=2).move(x, y, z + 0.012)
    for n, (text, size) in enumerate(lines):
        words(text, size, 0.012, ink).move(x, y + (len(lines) - 1) * 0.08 - n * 0.165, z + 0.042)
    if post:
        for s in (-1, 1):
            rod((x + s * wide * 0.38, 0, z - 0.03), (x + s * wide * 0.38, y + tall * 0.3, z - 0.03), 0.024, "#8a562e", 0.3, WOOD)


def bunting(y, z, wide=3.6):
    drop = lambda x: y - 0.16 * (1 - abs(((x * 2 / wide * 2) % 2) - 1)) - 0.02
    tube([(x, drop(x), z) for x in np.linspace(-wide / 2, wide / 2, 21)], 0.007, "#ffffff", 0.3, sides=5, steps=1)
    for n in range(15):
        x = -wide / 2 + 0.12 + n * (wide - 0.24) / 14
        plate([(-0.075, 0), (0.075, 0), (0, -0.17)], 0.010, ("#e23b32", "#ffc81e", "#3f7fc4", "#ffffff")[n % 4], 0.2).move(x, drop(x), z)


def record():
    """Where the Russians stopped, in 1989. They left the bit."""
    rocks(["#6f6a72", "#5c5760", "#827c84"], 5)
    rod((0.95, 0.35, -1.0), (0.95, 3.4, -1.0), 0.10, "#8d97a5", 0.8, METAL, 18)
    lathe([(0, 0), (0.10, 0.03), (0.21, 0.12), (0.22, 0.26), (0.14, 0.36), (0, 0.38)], "#ffc81e", 0.8, METAL, 24).move(0.95, 0.04, -1.0)
    for n in range(3):
        ball(0.095, "#8d97a5", 0.9, METAL).move(0.95 + 0.13 * math.cos(n * 2.1), 0.07, -1.0 + 0.13 * math.sin(n * 2.1))
    sign(-0.55, 0.98, -1.15, [("WORLD RECORD", 0.17), ("12,262 m", 0.20), ("KOLA 1989", 0.11)], 1.25)
    bunting(1.95, -0.85)
    # A flask and half a sandwich, for when they come back.
    box(0.42, 0.26, 0.30, "#a87b4d", 0.2, WOOD, 0.02).move(-1.50, 0.15, -0.85)
    lathe([(0, 0), (0.055, 0), (0.055, 0.19), (0.035, 0.21), (0.045, 0.22), (0.045, 0.28), (0, 0.285)], "#e23b32", 0.8, steps=18, smooth=0).move(-1.58, 0.28, -0.85)
    plate([(-0.08, 0), (0.08, 0), (-0.08, 0.13)], 0.06, "#fff1d6", 0.2).move(-1.38, 0.28, -0.80)


def dinosaur_cave():
    rocks(["#a5713f", "#8f6036", "#bb8450"], 7)
    sign(-1.35, 0.42, -0.55, [("DO NOT", 0.12), ("FEED", 0.15)], 0.62)


def flag():
    """Somebody got here first, and then somebody else."""
    rocks(["#a3a2ad", "#8f8e9a", "#b8b7c1"], 9)
    for x, tone, ink, text in ((-1.15, "#ffffff", "#c9382f", "MINE"), (0.0, "#3f7fc4", "#ffffff", "NO, MINE"), (1.15, "#ffc81e", "#1c2433", "DAVE'S")):
        rod((x - 0.36, 0, -0.9), (x - 0.36, 1.45, -0.9), 0.022, "#f2ede2", 0.7)
        plate([(0, 0), (0.80, 0.04), (0.78, -0.42), (0, -0.46)], 0.02, tone, 0.3, KNIT).move(x - 0.34, 1.42, -0.9)
        words(text, 0.20 if len(text) < 7 else 0.17, 0.012, ink).move(x + 0.06, 1.21, -0.885)


def cheese():
    """Well, somebody had to check."""
    tones = ["#ffcf4a", "#f5bd32", "#ffdc74"]
    wall = box(4.6, 3.4, 0.5, tones[0], 0.45, bevel=0.03).move(0, 1.1, BACK - 0.35)
    rng = np.random.default_rng(2)
    for n in range(15):
        r = rng.uniform(0.10, 0.34)
        x, y = rng.uniform(-2.0, 2.0), rng.uniform(0.15, 2.3)
        wall.cut(ball(r, tones[1], steps=24).move(x, y, BACK - 0.10 + r * 0.25))
    box(4.6, 0.3, 1.9, tones[1], 0.45).move(0, -0.15, -0.8)
    for n in range(4):
        x = -1.5 + n * 0.95
        w, h = rng.uniform(0.34, 0.5), rng.uniform(0.3, 0.5)
        plate([(-w, 0), (w, 0), (-w, h)], 0.36, tones[2], 0.45, bevel=0.02).turn(0, rng.uniform(-30, 30), 0).move(x, 0.02, rng.uniform(-1.0, -0.6))
    # A knife, and crackers.
    for n in range(7):
        plate(oval(0.13, 0.13, 20), 0.022, "#e0a860", 0.2).turn(90, 0, 0).move(0.25 + 0.012 * n, 0.03 + n * 0.026, -0.42)
    sign(1.42, 1.35, -1.15, [("PLEASE TAKE", 0.11), ("ONE", 0.17)], 0.72, post=False)
    rod((1.42, 0, -1.19), (1.42, 1.25, -1.19), 0.024, "#8a562e", 0.3, WOOD)


def car_park():
    """Level 30,000. It's all flying saucers."""
    box(4.8, 0.3, 1.9, "#4c5162", 0.4).move(0, -0.15, -0.8)
    box(4.8, 3.2, 0.3, "#6b7186", 0.3).move(0, 1.2, BACK - 0.15)
    box(4.8, 0.30, 0.03, "#ffc81e", 0.5).move(0, 1.62, BACK + 0.01)
    for x in (-1.85, -0.62, 0.62, 1.85):
        box(0.05, 0.012, 1.3, "#ffffff", 0.3).move(x, 0.006, -0.85)
    for x, tone in ((-1.24, "#8550e0"), (0.0, "#2fb9a5"), (1.24, "#e4572e")):
        lathe([(0, 0.14), (0.16, 0.14), (0.44, 0.27), (0.50, 0.31), (0.44, 0.36), (0.20, 0.44), (0, 0.45)], "#cfd6da", 0.95, METAL, 40).move(x, 0.02, -0.85)
        lathe([(0.445, 0.262), (0.512, 0.30), (0.512, 0.32), (0.445, 0.365)], tone, 0.8, steps=40, smooth=0).move(x, 0.02, -0.85)
        ball((0.20, 0.17, 0.20), "#9fe6f2", 1.0).move(x, 0.44, -0.85)
        for n in range(3):
            a = math.tau * n / 3 + 0.5
            rod((x + 0.2 * math.cos(a), 0.18, -0.85 + 0.2 * math.sin(a)), (x + 0.28 * math.cos(a), 0.0, -0.85 + 0.28 * math.sin(a)), 0.014, "#8d97a5", 0.8, METAL, 8)
        for n in range(8):
            a = math.tau * n / 8
            ball(0.022, "#ffe48a", 0.3, GLOW, 8).move(x + 0.505 * math.cos(a), 0.33, -0.85 + 0.505 * math.sin(a))
    words("LEVEL 30,000", 0.22, 0.02, "#1c2433").move(0, 1.62, BACK + 0.035)
    words("PAY AND DISPLAY", 0.11, 0.015, "#ffffff").move(0, 1.28, BACK + 0.02)


PLACES = {"crystals": crystals, "record": record, "cave_bones": dinosaur_cave, "flag": flag, "cheese": cheese, "saucers": car_park}


def make(into, only=()):
    for name, build in PLACES.items():
        if not only or name in only:
            fresh()
            build()
            into.add(name, 0.7, dark=0.8, keep=0.7)
