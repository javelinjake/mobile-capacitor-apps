"""The four winches, for the shed. python winches.py"""
from kit import *

WOODY = "#c98243"


def stand(tone, kind):
    for s in (-1, 1):
        for t in (-1, 1):
            tube([(s * 0.46, -0.42, t * 0.24), (s * 0.40, 0.14, t * 0.03)], [0.045, 0.040], tone, 0.4, kind, sides=12, steps=1)
    box(1.05, 0.05, 0.10, tone, 0.4, kind, 0.012).move(0, -0.34, 0.24)


def drum(tone="#ecd6a4", big=0.17):
    rod((-0.30, 0.14, 0), (0.30, 0.14, 0), big * 0.94, "#e2c78c", 0.2, sides=24)
    for n in range(9):
        ring(big, 0.030, tone, 0.15, steps=28, sides=8).turn(0, 0, 90).move(-0.25 + n * 0.0625, 0.14, 0)
    for s in (-1, 1):
        lathe([(0, -0.03), (big * 1.45, -0.03), (big * 1.55, 0), (big * 1.45, 0.03), (0, 0.03)], "#b9c3ca", 0.8, METAL, 28, 1).turn(0, 0, 90).move(s * 0.33, 0.14, 0)
    tube([(0.05, 0.14 - big, 0.06), (0.05, -0.30, 0.12)], 0.024, tone, 0.2, sides=8)


def winch(level):
    if level == 0:
        stand(WOODY, WOOD)
        drum()
        tube([(0.40, 0.14, 0), (0.54, 0.14, 0), (0.56, -0.10, 0.04), (0.68, -0.12, 0.04)], 0.030, "#5b6b7a", 0.8, METAL, steps=3)
    elif level == 1:
        stand("#d8453a", PLAIN)
        drum()
        tube([(0.40, 0.14, 0), (0.54, 0.14, 0), (0.56, -0.10, 0.04), (0.68, -0.12, 0.04)], 0.030, "#e9b43c", 0.9, METAL, steps=3)
        lathe([(0, 0), (0.13, 0), (0.135, 0.02), (0.12, 0.14), (0.04, 0.22), (0.022, 0.30), (0.008, 0.46), (0, 0.46)], "#3fae74", 0.9, sharp=60).move(-0.42, -0.42, 0.36)
    elif level == 2:
        stand("#5b6b7a", METAL)
        drum(big=0.18)
        rod((0.38, 0.14, 0), (0.74, 0.14, 0), 0.16, "#f2c84b", 0.8, sides=28)
        for n in range(5):
            ring(0.163, 0.013, "#c99526", 0.6, steps=28, sides=8).turn(0, 0, 90).move(0.44 + n * 0.06, 0.14, 0)
        box(0.16, 0.12, 0.10, "#3b2f2a", 0.4, bevel=0.02).move(0.56, 0.32, 0)
        ball(0.028, "#ff6a4a", 0.6, GLOW, 12).move(0.56, 0.40, 0.02)
    else:
        box(1.10, 0.10, 0.60, "#5b6b7a", 0.6, METAL, 0.03).move(0, -0.38, 0)
        for s in (-1, 1):
            plate([(-0.26, -0.34), (0.26, -0.34), (0.12, 0.24), (-0.12, 0.24)], 0.09, "#3f7fc4", 0.8, bevel=0.03).turn(0, 90, 0).move(s * 0.42, 0, 0)
        drum("#d5dbe0", 0.22)
        lathe([(0, -0.05), (0.24, -0.05), (0.26, 0), (0.24, 0.05), (0, 0.05)], "#e9b43c", 0.9, METAL, 32, 1).turn(0, 0, 90).move(0.53, 0.14, 0)
        for n in range(8):
            a = n * math.tau / 8
            box(0.09, 0.09, 0.075, "#e9b43c", 0.9, METAL, 0.012).turn(math.degrees(-a), 0, 0).move(0.53, 0.14 + 0.275 * math.cos(a), 0.275 * math.sin(-a))


for level in range(4):
    fresh()
    winch(level)
    print("winch", pack(f"winch{level}", 0.35, fine=0.12))
