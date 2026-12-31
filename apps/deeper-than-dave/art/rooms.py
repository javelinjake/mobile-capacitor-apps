"""The places that were already down there.

python rooms.py [name...]     The middle of the floor-to-ceiling is 0; the man walks about at z = -0.35.
"""
import sys

from kit import *

BACK = -1.75
WOODY, IRON, CREAM_, RED = "#b4763f", "#8aa0a0", "#f4e6c8", "#c9382f"


def lamp(x, y, z, big=1.0, drop=0.5):
    rod((x, y + 0.10 * big, z), (x, y + drop, z), 0.012, "#3b2f2a", 0.3, sides=8)
    lathe([(0.17 * big, 0), (0.15 * big, 0.05 * big), (0.05 * big, 0.11 * big), (0.03 * big, 0.15 * big), (0, 0.15 * big)], "#2f7f6a", 0.7, sharp=60).move(x, y, z)
    ball(0.062 * big, "#fff0b0", 0.2, GLOW).move(x, y, z)


def barrel(x, y, z, s=1.0):
    lathe([(0, 0), (0.20, 0), (0.25, 0.16), (0.265, 0.30), (0.25, 0.44), (0.20, 0.60), (0, 0.60)], WOODY, 0.3, WOOD).size(s).move(x, y, z)
    for h, r in ((0.10, 0.232), (0.50, 0.236)):
        ring(r * s, 0.020 * s, "#5d646b", 0.7, METAL).move(x, y + h * s, z)


def mug(x, y, z, tone="#ffffff"):
    lathe([(0, 0), (0.042, 0), (0.046, 0.09), (0.038, 0.09), (0.034, 0.02), (0, 0.02)], tone, 0.8, sharp=60).move(x, y, z)
    ring(0.026, 0.008, tone, 0.8, steps=16, sides=8).turn(90, 0, 0).move(x + 0.055, y + 0.045, z)


def planks(wide, y, z0, z1, tone=WOODY, step=0.22):
    n, x = 0, -wide / 2
    while x < wide / 2 - 0.02:
        w = min(step, wide / 2 - x)
        box(w - 0.015, 0.05, z1 - z0, [tone, "#a56a37", "#c08349"][n % 3], 0.25, WOOD, 0.010).move(x + w / 2, y, (z0 + z1) / 2)
        x += step
        n += 1


def shelter():
    """Anderson's finest, and somebody's kept it nice."""
    f = -1.15
    planks(3.8, f + 0.02, BACK, -0.2, step=0.24)
    # Corrugated iron, up the back and over the top.
    for n in range(26):
        x = -1.87 + n * 0.15
        tube([(x, f, BACK - 0.02), (x, 0.55, BACK - 0.02), (x, 0.98, BACK + 0.24), (x, 1.10, BACK + 0.62), (x, 1.12, -0.55)], 0.082, "#8fa7a4" if n % 2 else "#82999a", 0.45, sides=10, steps=4)
    # A made bed.
    for y in (f + 0.34,):
        box(1.25, 0.07, 0.66, WOODY, 0.3, WOOD, 0.015).move(-1.15, y, -1.30)
        for sx in (-1, 1):
            for sz in (-1, 1):
                rod((-1.15 + sx * 0.57, f, -1.30 + sz * 0.28), (-1.15 + sx * 0.57, y + 0.42 * (sx < 0), -1.30 + sz * 0.28), 0.030, WOODY, 0.3, WOOD)
        box(1.20, 0.14, 0.62, "#f2ead8", 0.1, bevel=0.05).move(-1.15, y + 0.09, -1.30)
        box(0.86, 0.17, 0.66, "#c4564a", 0.1, KNIT, 0.05).move(-0.98, y + 0.10, -1.30)
        box(0.16, 0.18, 0.67, "#f4e6c8", 0.1, KNIT, 0.05).move(-1.36, y + 0.11, -1.30)
        ball((0.17, 0.08, 0.24), "#ffffff", 0.1).move(-1.60, y + 0.21, -1.30)
    # A table with the lamp still on, the wireless and a cup of tea.
    box(0.85, 0.05, 0.50, "#c98a4c", 0.4, WOOD, 0.012).move(0.45, f + 0.64, -1.35)
    for sx in (-1, 1):
        for sz in (-1, 1):
            rod((0.45 + sx * 0.36, f, -1.35 + sz * 0.19), (0.45 + sx * 0.36, f + 0.62, -1.35 + sz * 0.19), 0.025, WOODY, 0.3, WOOD)
    box(0.34, 0.25, 0.18, "#8a4e2a", 0.7, WOOD, 0.04).move(0.60, f + 0.79, -1.42)
    plate(oval(0.075, 0.075, 20), 0.02, "#f4d9a0", 0.3).move(0.55, f + 0.80, -1.325)
    for n in range(2):
        ball(0.018, "#f4e6c8", 0.6, steps=10).move(0.70, f + 0.75 + n * 0.08, -1.325)
    mug(0.28, f + 0.665, -1.25, "#dfe9ee")
    lathe([(0, 0), (0.075, 0), (0.080, 0.03), (0.03, 0.05), (0.035, 0.08), (0.055, 0.10), (0.060, 0.20), (0.035, 0.27), (0.022, 0.31), (0, 0.31)], "#e9b43c", 0.8, METAL).move(0.12, f + 0.665, -1.40)
    ball((0.036, 0.06, 0.036), "#fff0a8", 0.2, GLOW).move(0.12, f + 0.82, -1.355)
    # Shelf of tins, all facing the front.
    box(0.95, 0.045, 0.22, WOODY, 0.3, WOOD, 0.010).move(0.45, 0.28, BACK + 0.24)
    for n, tone in enumerate(("#d8453a", "#3f8fc4", "#f2c84b", "#3fae74", "#d8453a", "#f08a3c")):
        lathe([(0, 0), (0.058, 0), (0.058, 0.15), (0, 0.15)], tone, 0.6, sharp=40).move(0.08 + n * 0.145, 0.305, BACK + 0.25)
        lathe([(0, 0), (0.060, 0), (0.060, 0.015), (0, 0.015)], "#d5dbe0", 0.8, METAL).move(0.08 + n * 0.145, 0.445, BACK + 0.25)
        box(0.06, 0.05, 0.004, "#fff6e0", 0.2).move(0.08 + n * 0.145, 0.38, BACK + 0.31)
    # What the poster says is sound advice.
    box(0.50, 0.68, 0.02, "#f7ecd0", 0.2, bevel=0.006).move(-0.55, 0.18, BACK + 0.10)
    words("DIG", 0.17, 0.02, "#c9382f").move(-0.55, 0.33, BACK + 0.115)
    words("DEEPER", 0.092, 0.02, "#2d4374").move(-0.55, 0.16, BACK + 0.115)
    ball((0.13, 0.085, 0.02), "#8a5a3a", 0.1).move(-0.55, -0.04, BACK + 0.11)
    # The door, and coats behind it.
    box(0.72, 1.62, 0.07, "#4f8a6a", 0.4, WOOD, 0.02).move(1.42, f + 0.82, BACK + 0.10)
    for y in (0.40, 1.25):
        box(0.72, 0.10, 0.04, "#3f7256", 0.4, WOOD, 0.01).move(1.42, f + y, BACK + 0.15)
    ball(0.035, "#e9b43c", 0.9, METAL, 12).move(1.16, f + 0.80, BACK + 0.18)
    plate([(-0.17, 0), (0.17, 0), (0.24, -0.62), (0.19, -0.72), (-0.19, -0.72), (-0.24, -0.62)], 0.10, "#7a6a4a", 0.1, bevel=0.04).move(0.98, 0.38, BACK + 0.12)
    # Slippers.
    for s in (0, 0.13):
        ball((0.055, 0.035, 0.10), "#3f6fb0", 0.1).move(-0.62 + s, f + 0.075, -0.80)


def railway():
    f = -1.55
    # Tiled wall with a green stripe, and the ribs of the tunnel.
    box(18.4, 2.35, 0.10, "#f3ead2", 0.75).move(0, f + 1.50, BACK - 0.03)
    for y in np.arange(f + 0.5, f + 2.66, 0.24):
        box(18.4, 0.012, 0.012, "#cdbf9e", 0.2).move(0, y, BACK + 0.022)
    for n in range(46):
        box(0.012, 2.35, 0.012, "#d8caa9", 0.2).move(-9 + n * 0.4, f + 1.50, BACK + 0.021)
    box(18.4, 0.24, 0.03, "#2f7f6a", 0.85, bevel=0.005).move(0, f + 2.30, BACK + 0.03)
    for x in np.arange(-8.4, 8.5, 2.1):
        tube([(x, f, BACK + 0.06), (x, f + 2.45, BACK + 0.08), (x, f + 2.95, BACK + 0.45), (x, f + 3.04, -0.65)], 0.065, "#9fb0b4", 0.6, sides=8, steps=4)
    # The platform edge at the back, ballast, sleepers and rails.
    box(18.4, 0.55, 0.42, "#c9bfae", 0.2, bevel=0.03).move(0, f + 0.27, BACK + 0.16)
    box(18.4, 0.05, 0.10, "#ffffff", 0.3, bevel=0.01).move(0, f + 0.55, BACK + 0.32)
    box(18.4, 0.08, 1.35, "#7d756d", 0.05).move(0, f + 0.01, -0.80)
    rng = np.random.default_rng(3)
    for n in range(420):
        lumpy(rng.uniform(0.028, 0.052), ["#8f877e", "#6f6861", "#a39b91"][n % 3], n, 0.35, 1, 0.05, facets=True).move(rng.uniform(-9, 9), f + 0.05, rng.uniform(-1.38, -0.16))
    for x in np.arange(-9, 9.1, 0.52):
        box(0.20, 0.09, 1.02, "#8a5a34", 0.2, WOOD, 0.015).move(x, f + 0.075, -0.78)
    for z in (-1.12, -0.44):
        box(18.4, 0.095, 0.065, "#b8c3ca", 0.85, METAL, 0.012).move(0, f + 0.165, z)
    # Where you are, in between the ribs so you can read it.
    for x in (-5.25, -1.05, 5.25):
        box(1.30, 0.42, 0.05, "#2d4374", 0.7, bevel=0.03).move(x, f + 1.66, BACK + 0.05)
        box(1.22, 0.34, 0.05, "#ffffff", 0.7, bevel=0.02).move(x, f + 1.66, BACK + 0.06)
        words("DIGGERS REST", 0.115, 0.02, "#2d4374").move(x, f + 1.66, BACK + 0.095)
    for x, a, b, tone in ((-3.15, "MIND THE", "HOLE", "#f2c84b"), (3.15, "TEA", "2d", "#f3a0a8")):
        box(0.72, 1.0, 0.04, "#6a4630", 0.4, bevel=0.02).move(x, f + 1.55, BACK + 0.05)
        box(0.64, 0.92, 0.04, tone, 0.4).move(x, f + 1.55, BACK + 0.06)
        words(a, 0.10, 0.02, "#1f1510").move(x, f + 1.80, BACK + 0.085)
        words(b, 0.20, 0.02, "#c9382f").move(x, f + 1.36, BACK + 0.085)
    # A bench.
    for n in range(3):
        box(1.3, 0.035, 0.07, "#c98a4c", 0.5, WOOD, 0.008).move(4.15, f + 0.92, BACK + 0.14 + n * 0.08)
        box(1.3, 0.07, 0.025, "#c98a4c", 0.5, WOOD, 0.008).move(4.15, f + 1.05 + n * 0.09, BACK + 0.09)
    for x in (3.6, 4.7):
        box(0.05, 0.40, 0.24, "#3b4a4a", 0.6, bevel=0.01).move(x, f + 0.73, BACK + 0.21)
    for x in (-7.2, -4.2, -1.4, 1.4, 4.2, 7.2):
        lamp(x, f + 2.52, BACK + 0.36, 1.1, 0.5)


def train():
    """Two coaches' worth. The front's at x = 0 and it runs off to the left."""
    f, long = -1.55, 6.6
    side = rounded(1.0, 1.92, 0.24)
    for x0, x1 in ((0.0, -3.2), (-3.32, -6.6)):
        mid, wide = (x0 + x1) / 2, x0 - x1
        box(wide, 0.92, 1.0, RED, 0.85, bevel=0.10, steps=4).move(mid, f + 0.80, -0.78)
        box(wide, 0.96, 0.98, CREAM_, 0.8, bevel=0.16, steps=5).move(mid, f + 1.66, -0.78)
        box(wide - 0.10, 0.10, 0.80, "#a9b3b8", 0.5, bevel=0.05).move(mid, f + 2.15, -0.78)
        box(wide + 0.01, 0.055, 1.02, "#f2c84b", 0.8).move(mid, f + 1.22, -0.78)
        box(wide - 0.3, 0.22, 0.86, "#3a3f46", 0.3, bevel=0.04).move(mid, f + 0.32, -0.78)
        for x in (x0 - 0.55, x0 - 0.95, x1 + 0.55, x1 + 0.95):
            for z in (-1.12, -0.42):
                lathe([(0, -0.035), (0.15, -0.035), (0.165, 0), (0.15, 0.035), (0, 0.035)], "#565d66", 0.6, METAL, 24).turn(90, 0, 0).move(x, f + 0.36, z)
        n = int((wide - 0.5) / 0.66)
        for k in range(n):
            x = x0 - 0.62 - k * 0.66
            if k == 2:
                box(0.50, 1.42, 0.03, "#e2513f", 0.85, bevel=0.03).move(x, f + 1.22, -0.275)
                box(0.03, 1.36, 0.02, "#7a1f1a", 0.3).move(x, f + 1.22, -0.255)
                for s in (-1, 1):
                    box(0.15, 0.42, 0.02, "#ffe9a8", 0.3, GLOW, 0.02).move(x + s * 0.12, f + 1.60, -0.250)
                continue
            box(0.54, 0.50, 0.05, "#fff8e6", 0.6, bevel=0.03).move(x, f + 1.62, -0.285)
            box(0.46, 0.42, 0.05, "#ffe9a8", 0.3, GLOW, 0.02).move(x, f + 1.62, -0.272)
            # Passengers, not looking up.
            if (k + int(x0)) % 2 == 0:
                tone = ["#6b7f9a", "#9a6b7a", "#6f8f6a"][k % 3]
                ball((0.085, 0.10, 0.03), "#d9a184", 0.2).move(x - 0.05, f + 1.62, -0.245)
                ball((0.14, 0.09, 0.03), tone, 0.2).move(x - 0.05, f + 1.47, -0.245)
                ball((0.095, 0.055, 0.032), ["#3b2f2a", "#8a8f96", "#a5632f"][k % 3], 0.2).move(x - 0.05, f + 1.70, -0.243)
        words("L D", 0.12, 0.02, "#f2c84b").move(mid + 0.9, f + 0.82, -0.27)
    # The cab, with the driver leaning out.
    box(0.10, 0.62, 0.66, "#ffe9a8", 0.3, GLOW, 0.03).move(-0.02, f + 1.62, -0.78)
    box(0.12, 0.05, 0.70, CREAM_, 0.8).move(-0.02, f + 1.62, -0.78)
    for z in (-1.05, -0.50):
        ball((0.05, 0.085, 0.085), "#fff6c8", 0.2, GLOW).move(0.0, f + 0.92, z)
        ring(0.088, 0.018, "#d5dbe0", 0.8, METAL).turn(0, 0, 90).move(0.0, f + 0.92, z)
    ball((0.115, 0.13, 0.11), "#eab08f", 0.25).move(-0.62, f + 1.66, -0.20)
    ball(0.030, "#dd9373", 0.3, steps=12).move(-0.60, f + 1.65, -0.085)
    for s in (-1, 1):
        ball((0.014, 0.018, 0.01), "#1f1510", 0.8, steps=10).move(-0.61 + s * 0.045, f + 1.69, -0.098)
        ball((0.05, 0.016, 0.02), "#8a8f96", 0.2, steps=12).move(-0.60 + s * 0.04, f + 1.605, -0.098)
    lathe([(0.115, 0), (0.125, 0.05), (0.135, 0.085), (0.10, 0.10), (0, 0.10)], "#2d3a5a", 0.4).move(-0.62, f + 1.74, -0.21)
    ball((0.11, 0.012, 0.08), "#1f2740", 0.8).turn(20, 0, 0).move(-0.61, f + 1.74, -0.10)
    ball((0.20, 0.13, 0.13), "#2d3a5a", 0.2).move(-0.62, f + 1.44, -0.23)


def daves():
    f = -1.45
    planks(2.5, f + 0.02, BACK + 0.2, -0.25, "#a56a37", 0.25)
    # His ladder, his chair, his flask, his flag.
    for s in (-1, 1):
        rod((0.95 + s * 0.17, f, BACK + 0.32), (0.95 + s * 0.17, 1.42, BACK + 0.16), 0.030, "#d9a45c", 0.4, WOOD)
    for n in range(9):
        rod((0.78, f + 0.25 + n * 0.30, BACK + 0.305 - n * 0.017), (1.12, f + 0.25 + n * 0.30, BACK + 0.305 - n * 0.017), 0.022, "#d9a45c", 0.4, WOOD)
    for s in (-1, 1):
        rod((-1.02, f, -1.15 + s * 0.24), (-0.42, f + 0.72, -1.15 + s * 0.24), 0.022, "#c98a4c", 0.4, WOOD)
        rod((-0.42, f, -1.15 + s * 0.24), (-0.98, f + 0.62, -1.15 + s * 0.24), 0.022, "#c98a4c", 0.4, WOOD)
    for n in range(6):
        z = -1.15 - 0.20 + n * 0.08
        tube([(-0.95, f + 0.60, z), (-0.80, f + 0.32, z), (-0.62, f + 0.30, z), (-0.44, f + 0.70, z)], 0.040, ["#7a4bb5", "#fff0b8"][n % 2], 0.1, KNIT, sides=8, steps=6, flat=0.4)
    lathe([(0, 0), (0.065, 0), (0.065, 0.24), (0.045, 0.28), (0.045, 0.36), (0, 0.36)], "#3f8f5a", 0.7).move(-0.20, f + 0.045, -1.20)
    mug(-0.05, f + 0.045, -1.10, "#ffd23c")
    lamp(-0.15, 0.85, -1.15, 1.2, 0.6)
    box(0.95, 0.40, 0.04, "#c98a4c", 0.3, WOOD, 0.02).turn(0, 0, -3).move(-0.30, 0.42, BACK + 0.12)
    words("DAVES", 0.20, 0.03, "#fff0b8").turn(0, 0, -3).move(-0.30, 0.42, BACK + 0.155)
    # Bunting, for some reason.
    for n in range(7):
        x = -1.15 + n * 0.38
        plate([(-0.09, 0), (0.09, 0), (0, -0.17)], 0.015, ["#e4572e", "#ffd23c", "#3f7fc4", "#3fae74"][n % 4], 0.2).move(x, 1.12 - 0.10 * math.sin(n / 6 * math.pi), BACK + 0.16)


def ship():
    """A whole one, on its side of history, with the lamp lit."""
    f = -1.75
    for n in range(15):
        y = f + 0.10 + n * 0.235
        bulge = 0.30 * math.sin(n / 14 * math.pi)
        box(5.9, 0.225, 0.12, ["#9a6236", "#8a562e", "#a86d3f"][n % 3], 0.25, WOOD, 0.02).move(0, y, BACK + bulge - 0.08)
    for x in np.arange(-2.7, 2.8, 0.9):
        tube([(x, f, BACK + 0.05), (x, f + 0.9, BACK + 0.34), (x, f + 1.9, BACK + 0.40), (x, f + 3.4, BACK + 0.08)], 0.075, "#7a4a28", 0.3, WOOD, sides=10, steps=5)
    planks(5.8, f + 0.03, BACK, -0.2, "#b4763f", 0.26)
    # Portholes with something looking in.
    for x in (-1.80, 1.80):
        ring(0.27, 0.050, "#e9b43c", 0.9, METAL).turn(90, 0, 0).move(x, f + 2.05, BACK + 0.36)
        plate(oval(0.25, 0.25, 24), 0.04, "#3f8fb0", 0.95).move(x, f + 2.05, BACK + 0.32)
        for n in range(6):
            a = n * math.tau / 6
            ball(0.022, "#c99526", 0.9, METAL, 8).move(x + 0.27 * math.cos(a), f + 2.05 + 0.27 * math.sin(a), BACK + 0.41)
    ball((0.10, 0.07, 0.03), "#f08a3c", 0.7).move(1.74, f + 2.04, BACK + 0.36)
    plate([(0, 0), (0.09, 0.07), (0.09, -0.07)], 0.02, "#f08a3c", 0.6, bevel=0.005).move(1.83, f + 2.04, BACK + 0.36)
    ball(0.012, "#1f1510", 0.9, steps=8).move(1.69, f + 2.06, BACK + 0.385)
    # The wheel.
    ring(0.46, 0.040, "#c98a4c", 0.6, WOOD, 40).turn(90, 0, 0).move(0, f + 1.10, -1.18)
    ring(0.15, 0.045, "#c98a4c", 0.6, WOOD, 28).turn(90, 0, 0).move(0, f + 1.10, -1.18)
    for n in range(8):
        a = n * math.tau / 8
        rod((0.08 * math.cos(a), f + 1.10 + 0.08 * math.sin(a), -1.18), (0.60 * math.cos(a), f + 1.10 + 0.60 * math.sin(a), -1.18), 0.022, "#c98a4c", 0.6, WOOD, 10)
        ball(0.036, "#c98a4c", 0.6, WOOD, 10).move(0.61 * math.cos(a), f + 1.10 + 0.61 * math.sin(a), -1.18)
    ball(0.075, "#e9b43c", 0.9, METAL).move(0, f + 1.10, -1.16)
    rod((0, f, -1.28), (0, f + 1.10, -1.28), 0.09, "#8a562e", 0.3, WOOD)
    # The lamp.
    rod((-0.95, f + 3.45, -1.10), (-0.95, f + 2.62, -1.10), 0.014, "#5d646b", 0.6, METAL)
    lathe([(0, 0), (0.13, 0), (0.15, 0.04), (0.12, 0.06)], "#e9b43c", 0.9, METAL, sharp=50).move(-0.95, f + 2.24, -1.10)
    ball((0.095, 0.14, 0.095), "#ffe48a", 0.2, GLOW).move(-0.95, f + 2.41, -1.10)
    lathe([(0.15, 0), (0.14, 0.03), (0.05, 0.09), (0.03, 0.13), (0, 0.13)], "#e9b43c", 0.9, METAL, sharp=50).move(-0.95, f + 2.53, -1.10)
    for n in range(4):
        a = n * math.tau / 4 + 0.6
        rod((-0.95 + 0.125 * math.cos(a), f + 2.28, -1.10 + 0.125 * math.sin(a)), (-0.95 + 0.125 * math.cos(a), f + 2.54, -1.10 + 0.125 * math.sin(a)), 0.010, "#c99526", 0.9, METAL, 6)
    # Ship's bell.
    rod((0.95, f + 3.45, -1.10), (0.95, f + 2.62, -1.10), 0.014, "#5d646b", 0.6, METAL)
    lathe([(0.17, 0), (0.135, 0.06), (0.105, 0.18), (0.08, 0.25), (0, 0.28)], "#e9b43c", 1.0, METAL, sharp=60).move(0.95, f + 2.36, -1.10)
    ball(0.032, "#c99526", 0.9, METAL, 12).move(0.95, f + 2.35, -1.10)
    barrel(-2.30, f + 0.05, -1.25)
    barrel(-1.80, f + 0.05, -1.35, 0.85)
    barrel(-2.10, f + 0.63, -1.32, 0.80)
    # Somebody's tea chest and a coil of rope.
    box(0.62, 0.50, 0.50, "#d1a165", 0.2, WOOD, 0.02).move(2.10, f + 0.30, -1.28)
    words("TEA", 0.17, 0.02, "#4a2f1c").move(2.10, f + 0.30, -1.025)
    for n in range(4):
        ring(0.19 - n * 0.004, 0.036, "#e9d29c", 0.1, steps=28).move(1.40, f + 0.09 + n * 0.066, -1.20)


def cave():
    f = -2.0
    rng = np.random.default_rng(8)
    tones = ["#8f86c9", "#7a71b8", "#a59ddb"]
    for n in range(34):
        x = rng.uniform(-2.8, 2.8)
        lumpy((rng.uniform(0.2, 0.5), rng.uniform(0.15, 0.4), 0.3), tones[n % 3], n, 0.3, 2, 0.15).move(x, f + rng.uniform(-0.05, 0.12), rng.uniform(BACK - 0.1, BACK + 0.35))
    for n in range(15):
        x, long = -2.7 + n * 0.385 + rng.uniform(-0.1, 0.1), rng.uniform(0.35, 1.05)
        lathe([(0, -long), (0.035, -long * 0.7), (0.09, -long * 0.25), (0.17, 0), (0, 0.05)], tones[n % 3], 0.35, steps=14).move(x, 2.0, rng.uniform(-1.65, -0.7))
    for x, z, s in ((-2.35, -1.35, 1.0), (-2.05, -1.55, 0.7), (2.35, -1.4, 1.1), (0.75, -1.6, 0.6)):
        for n in range(6):
            a, h = rng.uniform(-0.5, 0.5), s * rng.uniform(0.25, 0.75)
            lathe([(0, -0.05), (0.07 * s, 0), (0.08 * s, h * 0.72), (0, h)], ["#7fe0e8", "#a5f0f2", "#5cc8dc"][n % 3], 0.95, GLOW if n == 2 else PLAIN, 6, smooth=0, sharp=20).turn(rng.uniform(-10, 10), 0, a * 55).move(x + a * 0.35 * s, f + 0.05, z)
    # Mushrooms big enough to sit under.
    for x, z, h, cap in ((-1.25, -1.45, 0.95, "#e4572e"), (-0.80, -1.25, 0.55, "#f08a3c"), (1.55, -1.45, 1.25, "#e4572e"), (1.98, -1.15, 0.45, "#f08a3c")):
        lathe([(0, 0), (0.12 * h + 0.04, 0), (0.07 * h + 0.03, h * 0.5), (0.08 * h + 0.03, h), (0, h)], "#fbeeda", 0.3).move(x, f + 0.02, z)
        r = 0.34 * h + 0.10
        lathe([(0.02, h * 0.97), (r * 0.9, h * 0.92), (r, h * 0.96), (r * 0.86, h + r * 0.38), (r * 0.45, h + r * 0.62), (0, h + r * 0.68)], cap, 0.7, steps=32).move(x, f + 0.02, z)
        for n in range(9):
            a, up = rng.uniform(0, math.tau), rng.uniform(0.15, 0.95)
            e = r * math.cos(up * 1.3)
            ball((r * 0.12, r * 0.06, r * 0.12), "#fff6e6", 0.3, steps=12).move(x + e * math.cos(a), f + 0.02 + h + r * 0.66 * math.sin(up * 1.45), z + e * math.sin(a))
    # A puddle, and a signpost.
    ball((0.85, 0.02, 0.42), "#7cc3e8", 1.0).move(0.15, f + 0.03, -0.95)


def cloud():
    rng = np.random.default_rng(2)
    for n in range(9):
        t = (n - 4) / 4
        r = 0.30 * (1.15 - abs(t) * 0.6)
        ball((r, r * 0.88, r * 0.9), "#dfe6f0" if n % 3 else "#f4f7fb", 0.1).move(t * 0.62, rng.uniform(-0.03, 0.10) * (1.2 - abs(t)), rng.uniform(-0.08, 0.08))


def lake():
    f = -1.9
    rng = np.random.default_rng(5)
    box(8.4, 0.30, 1.70, "#2f8fb8", 1.0).move(0, f + 0.13, -1.02)
    for n in range(46):
        x, z = rng.uniform(-4, 4), rng.uniform(-1.7, -0.3)
        ball((rng.uniform(0.10, 0.34), 0.004, 0.010), "#bfe9f5", 0.9, steps=8).move(x, f + 0.284, z)
    for n in range(30):
        lumpy((rng.uniform(0.15, 0.4), rng.uniform(0.12, 0.3), 0.2), ["#4f7f8f", "#5f93a3", "#456f80"][n % 3], n, 0.3, 2, 0.2).move(rng.uniform(-4, 4), f + rng.uniform(0.15, 0.35), rng.uniform(BACK - 0.1, BACK + 0.1))
    # A jetty at each end.
    for x0 in (-3.4, 3.35):
        for n in range(7):
            box(0.20, 0.05, 0.95, ["#b4763f", "#a56a37", "#c08349"][n % 3], 0.3, WOOD, 0.01).move(x0 - 0.66 + n * 0.22, f + 0.50, -0.95)
        for sx in (-0.7, 0.7):
            for z in (-1.40, -0.52):
                rod((x0 + sx, f, z), (x0 + sx, f + 0.72, z), 0.045, "#8a562e", 0.3, WOOD)
    rod((-2.72, f + 0.5, -1.38), (-2.72, f + 2.0, -1.38), 0.035, "#8a562e", 0.3, WOOD)
    lamp(-2.72, f + 1.86, -1.24, 1.1, 0.12)
    box(0.95, 0.32, 0.04, "#fff6e0", 0.3, bevel=0.02).move(3.30, f + 1.20, -1.45)
    rod((3.30, f + 0.5, -1.48), (3.30, f + 1.30, -1.48), 0.03, "#8a562e", 0.3, WOOD)
    words("NO DIVING", 0.115, 0.02, "#c9382f").move(3.30, f + 1.20, -1.42)
    # The boat. There's only the one.
    hull = lathe([(0, -0.30), (0.10, -0.285), (0.30, -0.18), (0.40, 0.0), (0.42, 0.10), (0.38, 0.10), (0.35, 0.0), (0.24, -0.14), (0, -0.20)], "#e4572e", 0.8, steps=36, sharp=60).size(2.35, 1.15, 0.95)
    hull.move(0.35, f + 0.46, -0.98)
    ring(0.40, 0.030, "#fff6e0", 0.6, steps=40).size(2.35, 1, 0.95).move(0.35, f + 0.575, -0.98)
    for x in (0.0, 0.75):
        box(0.17, 0.04, 0.70, "#c98a4c", 0.4, WOOD, 0.01).move(x, f + 0.50, -0.98)
    for s in (-1, 1):
        rod((0.35, f + 0.58, -0.98 + s * 0.36), (1.45, f + 0.98, -0.98 + s * 0.22), 0.020, "#d9a45c", 0.4, WOOD)
        ball((0.17, 0.018, 0.055), "#d9a45c", 0.4, WOOD).turn(0, 0, 20).move(1.56, f + 1.02, -0.98 + s * 0.21)
    words("DAVE 2", 0.10, 0.015, "#fff6e0").move(0.35, f + 0.43, -0.545)
    # Bulrushes.
    for x0 in (-1.75, 2.05, -4.0):
        for n in range(7):
            x, h, z = x0 + rng.uniform(-0.28, 0.28), rng.uniform(0.7, 1.3), rng.uniform(-1.6, -1.2)
            tube([(x, f, z), (x + 0.02, f + h * 0.5, z), (x + rng.uniform(-0.1, 0.1), f + h, z)], [0.014, 0.012, 0.006], "#5fae45", 0.3, sides=6, steps=3)
            if n % 2:
                ball((0.030, 0.10, 0.030), "#8a5a34", 0.1).move(x + 0.02, f + h * 0.92, z)


def cafe():
    f = -1.5
    for x in range(14):
        for z in range(4):
            box(0.385, 0.05, 0.385, ["#f4e6c8", "#c4564a"][(x + z) % 2], 0.7).move(-2.5 + x * 0.39, f + 0.02, -1.55 + z * 0.39)
    box(5.4, 1.05, 0.08, "#4f9a8a", 0.4, bevel=0.01).move(0, f + 0.52, BACK)
    box(5.4, 1.95, 0.06, "#f7dca6", 0.2).move(0, f + 2.0, BACK)
    box(5.4, 0.07, 0.12, "#fff6e0", 0.5, bevel=0.02).move(0, f + 1.06, BACK + 0.04)
    # Awning.
    for n in range(16):
        x, tone = -2.4 + n * 0.32, ["#e4572e", "#fff6e0"][n % 2]
        box(0.318, 0.030, 0.92, tone, 0.3, bevel=0.008).turn(24, 0, 0).move(x, 1.22, BACK + 0.45)
        ball((0.158, 0.11, 0.018), tone, 0.3).move(x, 1.02, BACK + 0.86)
    # The counter.
    box(2.3, 0.90, 0.46, "#8a4e2a", 0.5, WOOD, 0.03).move(-1.05, f + 0.48, -1.32)
    box(2.45, 0.07, 0.58, "#f4e6c8", 0.9, bevel=0.025).move(-1.05, f + 0.96, -1.30)
    for n in range(5):
        box(0.36, 0.62, 0.03, "#a5632f", 0.5, WOOD, 0.015).move(-1.95 + n * 0.45, f + 0.48, -1.085)
    # The urn, cups and a cake under glass.
    lathe([(0, 0), (0.16, 0), (0.17, 0.05), (0.155, 0.08), (0.17, 0.40), (0.14, 0.48), (0.04, 0.52), (0.04, 0.56), (0, 0.57)], "#d5dbe0", 1.0, METAL, 32).move(-1.90, f + 1.0, -1.38)
    rod((-1.90, f + 1.12, -1.22), (-1.90, f + 1.12, -1.12), 0.018, "#e9b43c", 0.9, METAL)
    for n in range(3):
        mug(-1.52 + n * 0.17, f + 1.0, -1.20, ["#ffffff", "#7cc3e8", "#ffd23c"][n])
    lathe([(0, 0), (0.05, 0), (0.03, 0.10), (0.19, 0.13), (0.20, 0.15), (0, 0.15)], "#ffffff", 0.9).move(-0.75, f + 1.0, -1.30)
    lathe([(0, 0), (0.15, 0), (0.15, 0.06), (0.152, 0.075), (0.15, 0.09), (0.15, 0.15), (0, 0.155)], "#f3b8c0", 0.4, sharp=50).move(-0.75, f + 1.15, -1.30)
    ring(0.151, 0.012, "#fff6e6", 0.4).move(-0.75, f + 1.225, -1.30)
    for n in range(7):
        a = n * math.tau / 7
        ball(0.026, "#d8303a", 0.9, steps=10).move(-0.75 + 0.11 * math.cos(a), f + 1.325, -1.30 + 0.11 * math.sin(a))
    # A table with a cloth on, and two chairs that have been put up on it.
    lathe([(0, 0), (0.24, 0), (0.05, 0.05), (0.04, 0.70), (0, 0.70)], "#3b4a4a", 0.6).move(1.45, f + 0.04, -1.15)
    lathe([(0.46, -0.20), (0.44, -0.02), (0.42, 0.02), (0, 0.025)], "#ffffff", 0.2, steps=40).move(1.45, f + 0.75, -1.15)
    for s in (-1, 1):
        ox = 1.45 + s * 0.20
        plate(oval(0.16, 0.16, 20), 0.045, "#e4572e", 0.7, bevel=0.015).turn(90, 0, 0).move(ox, f + 0.84, -1.15)
        for a, b in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
            rod((ox + a * 0.11, f + 0.84, -1.15 + b * 0.11), (ox + a * 0.15, f + 1.26, -1.15 + b * 0.14), 0.015, "#c98a4c", 0.5, WOOD, 8)
    # What it's called and when it's shut.
    box(1.45, 0.42, 0.06, "#2d4374", 0.6, bevel=0.03).move(-1.05, f + 2.18, BACK + 0.07)
    words("CAFE", 0.27, 0.03, "#ffd23c").move(-1.05, f + 2.18, BACK + 0.115)
    box(0.86, 1.02, 0.05, "#8a562e", 0.3, WOOD, 0.02).move(0.62, f + 1.75, BACK + 0.06)
    box(0.76, 0.92, 0.05, "#2b3532", 0.1).move(0.62, f + 1.75, BACK + 0.07)
    words("TEA 2p", 0.105, 0.012, "#ffffff").move(0.62, f + 2.05, BACK + 0.10)
    words("BUN 3p", 0.105, 0.012, "#ffe48a").move(0.62, f + 1.87, BACK + 0.10)
    words("SHUT", 0.13, 0.012, "#ff9d8a").move(0.62, f + 1.63, BACK + 0.10)
    words("MONDAYS", 0.095, 0.012, "#ff9d8a").move(0.62, f + 1.46, BACK + 0.10)
    box(0.72, 1.85, 0.06, "#e4572e", 0.6, bevel=0.02).move(2.05, f + 0.95, BACK + 0.06)
    box(0.48, 0.70, 0.06, "#ffe9a8", 0.4, GLOW).move(2.05, f + 1.38, BACK + 0.075)
    ball(0.035, "#e9b43c", 0.9, METAL, 12).move(1.78, f + 0.92, BACK + 0.13)
    for x in (-0.2, 1.45):
        lamp(x, f + 2.05, -1.15, 1.35, 0.55)


ROOMS = {
    "shelter": shelter, "railway": railway, "train": train, "dave": daves, "ship": ship, "cave": cave, "cloud": cloud, "lake": lake, "cafe": cafe,
}


def main():
    for name, make in ROOMS.items():
        if len(sys.argv) > 1 and name not in sys.argv[1:]:
            continue
        fresh()
        make()
        print(name, pack("room_" + name, 0.7, fine=0.30 if name in ("railway", "train", "lake") else 0.2, dark=0.8), flush=True)


if __name__ == "__main__":
    main()
