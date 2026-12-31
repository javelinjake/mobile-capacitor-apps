"""What's sticking out of the walls on the way down: bones, pipes, pots and somebody's front room.

python walls.py [name...]
"""
import sys

from kit import *
from rooms import lamp

# All flat on and half buried, at z = 0.
BONE = "#fbf3de"


def ribs():
    tube([(-0.95, 0.42, 0), (-0.4, 0.50, 0.02), (0.3, 0.50, 0.02), (1.0, 0.36, 0)], 0.045, BONE, 0.3)
    for n in range(9):
        x, s = -0.78 + n * 0.19, math.sin((n + 1.2) / 10 * math.pi)
        tube([(x, 0.47, 0.02), (x - 0.06, 0.22, 0.07), (x - 0.04, 0.47 - 0.85 * s, 0.04)], [0.030, 0.028, 0.014], BONE, 0.3, sides=10)
        ball((0.055, 0.060, 0.05), BONE, 0.3, steps=12).move(x, 0.49, 0.02)


def dinosaur():
    """The long-necked sort. There's a lot of it."""
    spine = curve_through([(-2.5, 0.72, 0), (-2.0, 0.62, 0), (-1.3, 0.28, 0), (-0.5, 0.36, 0), (0.3, 0.30, 0), (1.1, 0.05, 0), (1.9, 0.02, 0), (2.7, 0.22, 0)], 6)
    count = len(spine)
    for n, spot in enumerate(spine):
        t = n / (count - 1)
        r = 0.030 + 0.050 * math.exp(-((t - 0.45) / 0.22) ** 2)
        ball((r * 0.9, r * 1.35, r), BONE, 0.3, steps=10).move(spot[0], spot[1], 0.0)
        if 0.2 < t < 0.75:
            rod((spot[0], spot[1], 0), (spot[0] + 0.03, spot[1] + r * 2.6, 0.0), 0.014, BONE, 0.3, sides=8)
    for n in range(8):
        x, s = -0.80 + n * 0.17, math.sin((n + 1.5) / 10.5 * math.pi)
        tube([(x, 0.33, 0.02), (x - 0.10, 0.05, 0.08), (x - 0.02, 0.32 - 0.75 * s, 0.03)], [0.026, 0.024, 0.012], BONE, 0.3, sides=8)
    for x, y, bend in ((-0.72, 0.20, 0.10), (0.62, 0.18, -0.12)):
        for z, step in ((0.05, 0.0), (0.0, 0.26)):
            knee, foot = (x + bend + step * 0.6, y - 0.52, z), (x + step - bend * 0.3, y - 1.05, z)
            tube([(x + step * 0.3, y, z), knee], [0.055, 0.042], BONE, 0.3, sides=10, steps=2)
            ball(0.060, BONE, 0.3, steps=12).move(*knee)
            tube([knee, foot], [0.042, 0.032], BONE, 0.3, sides=10, steps=2)
            for toe in (-0.06, 0.0, 0.06):
                rod(foot, (foot[0] + toe - 0.05, foot[1] - 0.09, z + 0.01), 0.018, BONE, 0.3, sides=8, ends="round")
    skull = lumpy((0.23, 0.135, 0.09), BONE, 4, 0.08, 3, 0.3)
    skull.cut(ball((0.045, 0.045, 0.2), BONE).move(-0.02, 0.035, 0.05)).move(-2.68, 0.74, 0.02)
    tube([(-2.85, 0.665, 0.03), (-2.68, 0.63, 0.04), (-2.50, 0.68, 0.03)], 0.024, BONE, 0.3)
    ball((0.032, 0.032, 0.02), "#3b2a20", 0.4).move(-2.70, 0.775, 0.06)


def roots():
    rng = np.random.default_rng(6)
    for n in range(7):
        x = rng.uniform(-0.4, 0.4)
        spots, y = [(x, 0.05, 0.02)], 0.05
        for _ in range(4):
            x += rng.uniform(-0.18, 0.18)
            y -= rng.uniform(0.10, 0.24)
            spots.append((x, y, rng.uniform(0.0, 0.05)))
        tube(spots, list(np.linspace(0.032, 0.007, len(spots))), ["#c9a06a", "#b78a55"][n % 2], 0.2, sides=8)


def water_pipe():
    rod((-0.9, 0, 0), (0.9, 0, 0), 0.095, "#d98a4c", 0.8, METAL, 20)
    for x in (-0.55, 0.50):
        rod((x - 0.06, 0, 0), (x + 0.06, 0, 0), 0.135, "#c4743a", 0.8, METAL, 20)
        for n in range(6):
            a = n * math.tau / 6
            ball(0.018, "#8a4e2a", 0.7, METAL, 8).move(x + 0.065, 0.115 * math.sin(a), 0.115 * math.cos(a))
    lathe([(0, 0), (0.05, 0), (0.05, 0.12), (0, 0.12)], "#c4743a", 0.8, METAL).move(0, 0.08, 0.02)
    ring(0.10, 0.020, "#d8453a", 0.8, steps=24).move(0, 0.23, 0.02)
    for a in (0, 90):
        rod((-0.10, 0, 0), (0.10, 0, 0), 0.014, "#d8453a", 0.8, sides=8).turn(0, a, 0).move(0, 0.23, 0.02)


def pots():
    """Roman, by the look of it. Not theirs any more."""
    for x, s, lean in ((-0.35, 1.0, 14), (0.30, 0.8, -22)):
        for part in (lathe([(0, 0), (0.07, 0), (0.20, 0.22), (0.21, 0.32), (0.10, 0.48), (0.075, 0.56), (0.11, 0.62), (0.08, 0.62), (0.05, 0.55), (0, 0.5)], "#d9703c", 0.5, sharp=60),
                     ring(0.205, 0.016, "#5a2a1a", 0.4).move(0, 0.25, 0), ring(0.195, 0.012, "#5a2a1a", 0.4).move(0, 0.34, 0),
                     tube([(0.09, 0.55, 0), (0.20, 0.52, 0), (0.17, 0.40, 0)], 0.018, "#d9703c", 0.5, sides=8), tube([(-0.09, 0.55, 0), (-0.20, 0.52, 0), (-0.17, 0.40, 0)], 0.018, "#d9703c", 0.5, sides=8)):
            part.size(s).turn(0, 0, lean).move(x, -0.25, 0)


def moles():
    """At home."""
    ball((0.42, 0.26, 0.08), "#3b2a20", 0.05).move(0, 0, -0.03)
    ball((0.15, 0.12, 0.10), "#4a4550", 0.3).move(-0.08, -0.06, 0.05)
    ball((0.09, 0.075, 0.075), "#4a4550", 0.3).move(0.07, -0.04, 0.09)
    ball(0.026, "#f3a0a8", 0.7, steps=12).move(0.155, -0.045, 0.10)
    ball(0.010, "#120c0a", 0.9, steps=8).move(0.095, 0.0, 0.155)
    for x in (0.02, 0.10):
        ball((0.035, 0.022, 0.02), "#f3a0a8", 0.4, steps=10).move(x, -0.135, 0.13)
    box(0.13, 0.09, 0.02, "#fff6e0", 0.2, bevel=0.004).turn(0, 8, 4).move(0.23, -0.10, 0.10)
    lamp(0.0, 0.12, 0.03, 0.35, 0.06)
    box(0.16, 0.11, 0.02, "#c98a4c", 0.4, WOOD, 0.01).move(-0.27, 0.05, 0.03)
    box(0.12, 0.075, 0.02, "#7cc3e8", 0.4).move(-0.27, 0.05, 0.036)


def spiral():
    for x, y, r, lean in ((0, 0, 0.30, 0), (0.48, -0.20, 0.15, 60), (-0.42, 0.25, 0.12, 200)):
        spots, radii = [], []
        for n in range(44):
            a, k = n / 43 * math.tau * 2.6, 0.10 + 0.90 * n / 43
            spots.append((r * k * math.cos(a), r * k * math.sin(a), 0.01))
            radii.append(r * 0.20 * k + 0.004)
        tube(spots, radii, "#e9d8b4", 0.45, sides=10, steps=1).turn(0, 0, lean).move(x, y, 0)


def worm():
    """A metre long, hanging down, for look/limb.gdshader to bend. Its thickness is true but its length isn't, so
    anything round is squashed flat to suit the 32 cm it's drawn at."""
    long_ = 0.32
    rings = 22
    line = [(0.0, -1.030), (0.015, -1.026), (0.0255, -1.013), (0.0300, -0.985)]
    for n in range(rings):
        low = -0.95 + n * 0.98 / rings
        line += [(0.0258, low), (0.0300, low + 0.5 * 0.98 / rings)]
    lathe(line + [(0.0258, 0.04)], "#d8695f", 0.35, steps=16, smooth=0, sharp=80)
    lathe([(0.0268, -0.74), (0.0335, -0.725), (0.0345, -0.67), (0.0335, -0.615), (0.0268, -0.60)], "#eb9a8a", 0.45, steps=16, smooth=0, sharp=80)
    # A pair on each side of its head, so there's always one pair looking at you.
    for side in (-1, 1):
        for front in (-1, 1):
            ball((0.0105, 0.0105 / long_, 0.0105), "#fffaf0", 0.9, steps=12).move(side * 0.0140, -0.960, front * 0.0240)
            ball((0.0056, 0.0056 / long_, 0.0056), "#1d1512", 0.9, steps=10).move(side * 0.0140, -0.966, front * 0.0330)


WALLS = {"ribs": ribs, "dinosaur": dinosaur, "roots": roots, "water_pipe": water_pipe, "pots": pots, "moles": moles, "spiral": spiral, "worm": worm}


def main():
    for name, make in WALLS.items():
        if len(sys.argv) > 1 and name not in sys.argv[1:]:
            continue
        fresh()
        make()
        print(name, pack("worm") if name == "worm" else pack("wall_" + name, 0.25, dark=0.7))


if __name__ == "__main__":
    main()
