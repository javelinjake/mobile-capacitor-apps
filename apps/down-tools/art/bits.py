"""What comes out of the ground, what it goes up in, and what holds the hole open.

Clods, stones and heaps are left white: the game paints them the colour of whatever is being dug.
"""
from kit import *

WHITE, TIN, ROPE = "#ffffff", "#c4ccd1", "#e9d29c"


def clod(seed):
    lumpy((1, 0.82, 0.92), WHITE, 40 + seed, 0.42, 2, 0.05, facets=True)


def stone(seed):
    """Half buried, sticking out along z."""
    lumpy((1, 0.78, 0.66), WHITE, 70 + seed, 0.30, 3, 0.12)


def crystals(seed):
    rng = np.random.default_rng(seed)
    for n in range(7):
        a, h = math.tau * n / 7 + rng.uniform(-0.3, 0.3), rng.uniform(0.45, 1.0) * (1.25 if n == 0 else 1)
        lean = 0 if n == 0 else rng.uniform(22, 48)
        r = rng.uniform(0.13, 0.19)
        lathe([(0, -0.1), (r * 0.85, 0), (r, h * 0.70), (0, h)], WHITE, 1.0, GLOW if n % 3 == 0 else PLAIN, 6, smooth=0, sharp=15).turn(lean, 0, 0).turn(0, math.degrees(a), 0)


def coin():
    """A pound, facing you, one wide."""
    lathe([(0, -0.07), (0.44, -0.07), (0.50, -0.045), (0.50, 0.045), (0.44, 0.07), (0, 0.07)], "#ffc928", 0.95, METAL, 28, 0, 40).turn(90, 0, 0)
    for z, flip in ((0.075, 1), (-0.075, -1)):
        ring(0.395, 0.030, "#ffe070", 0.95, METAL, 28, 6).turn(90, 0, 0).move(0, 0, z)
        words("£", 0.66, 0.06, "#ffe070", 0.95, METAL).turn(0, 0 if flip > 0 else 180, 0).move(0, 0, z * 1.15)


def heap():
    """Muck in a bucket: one across at nought."""
    lathe([(0.5, -0.05), (0.47, 0.03), (0.36, 0.15), (0.20, 0.24), (0, 0.27)], WHITE, 0.05, steps=22, sharp=80)
    rng = np.random.default_rng(6)
    for n in range(24):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, 0.42)
        lumpy(rng.uniform(0.05, 0.10), WHITE, n, 0.3, 1, 0.05, facets=True).move(r * math.cos(a), 0.245 - r * r, r * math.sin(a))


def lift_bucket():
    """The big one, on a rope. Stands on nought, and its rope's on at 0.60."""
    lathe([(0, 0.016), (0.165, 0.012), (0.180, 0.0), (0.188, 0.016), (0.208, 0.16), (0.236, 0.335), (0.252, 0.348), (0.256, 0.362), (0.243, 0.370), (0.228, 0.358), (0.200, 0.17), (0.172, 0.04), (0, 0.036)], TIN, 0.9, METAL, 34, 1, 50)
    lathe([(0.2085, 0.150), (0.2345, 0.262)], "#ff7a1f", 0.6, steps=34, smooth=0).size(1.02, 1, 1.02)
    for y, r in ((0.10, 0.200), (0.285, 0.229)):
        ring(r - 0.003, 0.0085, "#9fabb2", 0.8, METAL, 34, 8).move(0, y, 0)
    tube([(-0.250, 0.335, 0), (-0.235, 0.47, 0), (-0.11, 0.575, 0), (0, 0.598, 0), (0.11, 0.575, 0), (0.235, 0.47, 0), (0.250, 0.335, 0)], 0.0105, "#8b969d", 0.8, METAL, sides=8)
    ring(0.030, 0.010, "#8b969d", 0.9, METAL, 16, 8).turn(90, 0, 0).move(0, 0.625, 0)


def lantern():
    """Hangs off a nail at nought."""
    rod((0, 0, -0.06), (0, 0, 0.055), 0.012, "#5d646b", 0.7, METAL, 8)
    ring(0.040, 0.007, "#5d646b", 0.7, METAL, 18, 6).turn(90, 0, 0).move(0, -0.045, 0.045)
    lathe([(0, -0.085), (0.030, -0.090), (0.070, -0.120), (0.074, -0.130), (0, -0.130)], "#2c3a55", 0.7, steps=20, smooth=0).move(0, 0, 0.045)
    ball((0.048, 0.062, 0.048), "#ffe39a", 0.3, GLOW, 16).move(0, -0.185, 0.045)
    lathe([(0, -0.275), (0.066, -0.272), (0.070, -0.245), (0.050, -0.238), (0, -0.238)], "#2c3a55", 0.7, steps=20, smooth=0).move(0, 0, 0.045)
    for n in range(4):
        a = math.radians(45 + n * 90)
        rod((0.058 * math.sin(a), -0.125, 0.045 + 0.058 * math.cos(a)), (0.058 * math.sin(a), -0.245, 0.045 + 0.058 * math.cos(a)), 0.006, "#2c3a55", 0.7, sides=6)


def ladder():
    """Two courses of it. They stack."""
    for x in (-0.14, 0.14):
        box(0.040, 0.70, 0.036, "#c98a4c", 0.3, WOOD, 0.006, 1).move(x, 0.35, 0)
    for n in range(4):
        rod((-0.14, 0.0875 + n * 0.175, 0), (0.14, 0.0875 + n * 0.175, 0), 0.017, "#dca666", 0.3, WOOD, 8)


def props():
    """Pit props: a beam across the back wall with a post down each side, for a hole 2.8 wide. The beam's at nought."""
    box(2.86, 0.15, 0.17, "#a8703a", 0.25, WOOD, 0.022, 2)
    for side in (-1, 1):
        box(0.15, 1.10, 0.15, "#b97d43", 0.25, WOOD, 0.020, 2).move(side * 1.30, -0.60, 0)
        box(0.085, 0.42, 0.10, "#96622f", 0.25, WOOD, 0.014, 1).turn(0, 0, side * 45).move(side * 1.12, -0.19, 0)
        for y in (-0.03, 0.03):
            ball(0.016, "#5d646b", 0.8, METAL, 8).move(side * 1.30 + y, 0.02 + y * 0.6, 0.088)


def spoil(seed):
    """Loose bits at the foot of the walls."""
    rng = np.random.default_rng(seed)
    for n in range(9):
        lumpy(rng.uniform(0.02, 0.055), WHITE, n + seed * 20, 0.35, 1, 0.05, facets=True).move(rng.uniform(-0.22, 0.22), 0.012, rng.uniform(-0.05, 0.07))


BITS = {
    **{f"clod{n}": (lambda n=n: clod(n), 0.5, 1.0) for n in range(3)},
    **{f"stone{n}": (lambda n=n: stone(n), 0.5, 0.35) for n in range(3)},
    **{f"crystals{n}": (lambda n=n: crystals(n), 0.5, 1.0) for n in range(2)},
    "coin": (coin, 0.3, 0.8), "heap": (heap, 0.3, 0.7), "lift_bucket": (lift_bucket, 0.3, 0.6),
    "lantern": (lantern, 0.2, 0.7), "ladder": (ladder, 0.2, 1.0), "props": (props, 0.3, 1.0), "spoil": (lambda: spoil(1), 0.2, 1.0),
}


def make(into, only=()):
    for name, (build, shut_in, keep) in BITS.items():
        if not only or name in only:
            fresh()
            build()
            into.add(name, shut_in, keep=keep)
