"""Things you can buy that are never seen in the hole, only on a button. Drawn by pictures.py; nothing is packed.

Each is about one across, standing on nought and facing you.
"""
from kit import *

YELLOW, ORANGE, STEEL, DARK, CREAM = "#ffc81e", "#ff7a1f", "#b9c3ca", "#28324a", "#fff3dc"


def gloves():
    for side in (-1, 1):
        palm = ball((0.20, 0.24, 0.10), ORANGE, 0.3).move(0, 0.42, 0)
        for n in range(4):
            long = (0.17, 0.21, 0.20, 0.15)[n]
            palm.join(rod((-0.135 + n * 0.09, 0.56, 0), (-0.155 + n * 0.103, 0.62 + long, 0), 0.05, ORANGE, ends="round"))
        palm.join(rod((0.15, 0.40, 0.02), (0.27, 0.56, 0.05), 0.055, ORANGE, ends="round"))
        palm.melt(0.014, 3).turn(0, 0 if side > 0 else 180, side * -12).move(side * 0.24, 0, side * 0.05)
        lathe([(0.15, 0), (0.165, 0.02), (0.15, 0.22), (0.13, 0.24)], "#2f6fd0", 0.3, KNIT, 24, 1).size(1, 1, 0.62).turn(0, 0, side * -12).move(side * 0.20, 0.02, side * 0.05)


def flask():
    lathe([(0, 0), (0.20, 0), (0.215, 0.03), (0.215, 0.62), (0.16, 0.72), (0.15, 0.76), (0, 0.76)], "#c43d3d", 0.75, smooth=0)
    for n in range(3):
        lathe([(0.217, 0), (0.219, 0.005), (0.219, 0.045), (0.217, 0.05)], (CREAM, DARK, CREAM)[n], 0.6, smooth=0).move(0, 0.20 + n * 0.10, 0)
    lathe([(0, 0), (0.165, 0), (0.17, 0.02), (0.15, 0.20), (0.13, 0.22), (0, 0.22)], STEEL, 0.9, METAL, smooth=0).move(0, 0.75, 0)
    tube([(0.21, 0.56, 0), (0.36, 0.52, 0), (0.37, 0.30, 0), (0.21, 0.22, 0)], 0.028, DARK, 0.5)


def kneepads():
    for side in (-1, 1):
        ball((0.21, 0.27, 0.12), "#2f6fd0", 0.5).turn(0, 0, side * 8).move(side * 0.24, 0.36, 0)
        ball((0.13, 0.16, 0.06), YELLOW, 0.6).turn(0, 0, side * 8).move(side * 0.24, 0.37, 0.085)
        for y in (0.22, 0.50):
            box(0.50, 0.07, 0.05, DARK, 0.3, bevel=0.015).turn(0, 0, side * 8).move(side * 0.24, y, -0.03)


def sandwich():
    half = [(-0.44, 0), (0.44, 0), (0, 0.44)]
    for n, (tone, thick, wide) in enumerate([("#f3d9a4", 0.13, 1.0), ("#7cc247", 0.05, 1.05), ("#f0a0a0", 0.06, 1.0), ("#ffd45a", 0.045, 1.06), ("#f3d9a4", 0.13, 1.0)]):
        z = (-0.20, -0.105, -0.05, 0.005, 0.095)[n]
        plate([(x * wide, y * wide) for x, y in half], thick, tone, 0.2, bevel=0.02).move(0, 0.16, z)
        if tone == "#f3d9a4":
            tube([(-0.44, 0, 0), (-0.22, 0.225, 0), (0, 0.445, 0), (0.22, 0.225, 0), (0.44, 0, 0)], thick * 0.52, "#b9743a", 0.25, steps=1).move(0, 0.165, z)


def bin_bag():
    lumpy(0.36, "#333b52", 4, 0.10, 4, 0.7).size(1, 0.95, 0.9).move(0, 0.34, 0)
    lathe([(0.05, 0), (0.06, 0.05), (0.15, 0.20), (0.10, 0.21), (0.02, 0.06)], "#333b52", 0.7, steps=14, smooth=1).move(0, 0.64, 0)
    ring(0.065, 0.025, YELLOW, 0.5).move(0, 0.69, 0)


def whistle():
    lathe([(0, -0.14), (0.27, -0.14), (0.28, -0.12), (0.28, 0.12), (0.27, 0.14), (0, 0.14)], ORANGE, 0.85, smooth=0, steps=40).turn(90, 0, 0).move(-0.12, 0.34, 0)
    box(0.50, 0.17, 0.26, ORANGE, 0.85, bevel=0.02).move(0.18, 0.535, 0)
    box(0.10, 0.10, 0.27, DARK, 0.3).move(0.05, 0.60, 0)
    ball(0.09, CREAM, 0.6).move(-0.12, 0.36, 0.09)
    ring(0.09, 0.022, STEEL, 0.9, METAL).turn(90, 0, 0).move(-0.45, 0.42, 0)
    tube([(-0.45, 0.50, 0), (-0.42, 0.78, 0), (-0.05, 0.90, -0.05), (0.30, 0.78, -0.08)], 0.02, "#2f6fd0", 0.3)


def barrow():
    """Side on."""
    plate([(-0.42, 0.62), (0.40, 0.66), (0.20, 0.26), (-0.16, 0.26)], 0.52, "#4caf50", 0.7, bevel=0.03)
    for z in (-0.30, 0.30):
        tube([(-0.62, 0.52, z), (-0.34, 0.24, z), (0.34, 0.20, z * 0.4)], 0.03, DARK, 0.5)
        tube([(-0.26, 0.24, z), (-0.32, 0.03, z), (-0.16, 0.03, z), (-0.10, 0.22, z)], 0.025, DARK, 0.5)
    lathe([(0, -0.06), (0.15, -0.06), (0.18, -0.03), (0.18, 0.03), (0.15, 0.06), (0, 0.06)], DARK, 0.3, steps=30, smooth=0).turn(90, 0, 0).move(0.42, 0.18, 0)
    lathe([(0, -0.07), (0.08, -0.07), (0.08, 0.07), (0, 0.07)], YELLOW, 0.7, steps=20, smooth=0).turn(90, 0, 0).move(0.42, 0.18, 0)
    lumpy(0.30, "#9a5f36", 8, 0.16, 3).size(1.15, 0.62, 0.8).move(-0.02, 0.64, 0)


def skip():
    plate([(-0.52, 0.52), (0.52, 0.52), (0.34, 0.06), (-0.34, 0.06)], 0.56, YELLOW, 0.7, bevel=0.02)
    for n in range(3):
        box(0.045, 0.44, 0.60, "#e0a400", 0.7, bevel=0.01).move(-0.24 + n * 0.24, 0.28, 0)
    box(1.10, 0.06, 0.62, "#e0a400", 0.7, bevel=0.015).move(0, 0.51, 0)
    for x, s, tone in ((-0.24, 0.20, "#9a5f36"), (0.10, 0.25, "#8a5530"), (0.33, 0.14, "#a86a3c")):
        lumpy(s, tone, int(s * 100), 0.16, 3).size(1, 0.75, 1).move(x, 0.56, 0)


def jerry_can():
    plate(rounded(0.60, 0.74, 0.09), 0.26, "#d8392f", 0.7, bevel=0.04).move(0, 0.37, 0)
    for tilt in (-45, 45):
        box(0.52, 0.05, 0.27, "#b52a22", 0.7, bevel=0.012).turn(0, 0, tilt).move(0, 0.36, 0)
    lathe([(0, 0), (0.07, 0), (0.07, 0.09), (0, 0.10)], DARK, 0.5, smooth=0).turn(0, 0, 28).move(-0.24, 0.72, 0)
    tube([(0.00, 0.72, 0), (0.02, 0.86, 0), (0.22, 0.86, 0), (0.25, 0.70, 0)], 0.03, "#b52a22", 0.6)


def lorry():
    box(0.66, 0.34, 0.42, "#e8eef2", 0.6, bevel=0.03).move(0.16, 0.44, 0)
    box(0.30, 0.40, 0.42, ORANGE, 0.8, bevel=0.05).move(-0.37, 0.38, 0)
    box(0.10, 0.15, 0.36, "#8ccbe6", 0.95, bevel=0.02).move(-0.49, 0.46, 0)
    box(0.16, 0.14, 0.43, "#8ccbe6", 0.95, bevel=0.02).move(-0.38, 0.46, 0)
    box(1.0, 0.08, 0.38, DARK, 0.3).move(0, 0.20, 0)
    for x in (-0.34, 0.14, 0.38):
        for z in (-0.20, 0.20):
            lathe([(0, -0.05), (0.10, -0.05), (0.12, -0.02), (0.12, 0.02), (0.10, 0.05), (0, 0.05)], "#23283a", 0.3, steps=24, smooth=0).turn(90, 0, 0).move(x, 0.13, z)
            lathe([(0, -0.055), (0.055, -0.055), (0.055, 0.055), (0, 0.055)], STEEL, 0.8, METAL, 18, 0).turn(90, 0, 0).move(x, 0.13, z)
    lumpy(0.26, "#9a5f36", 3, 0.14, 3).size(1.2, 0.5, 0.75).move(0.16, 0.62, 0)
    words("MUCK", 0.20, 0.01, DARK).move(0.16, 0.44, 0.213)


def biscuits():
    for n, (x, y, z, lean) in enumerate([(-0.17, 0.30, -0.10, 10), (0.20, 0.30, 0, -14), (-0.02, 0.24, 0.16, 4)]):
        tone = ("#d99a4e", "#c9823a", "#e0a75c")[n]
        lathe([(0, -0.045), (0.27, -0.045), (0.29, -0.02), (0.29, 0.02), (0.27, 0.045), (0, 0.045)], tone, 0.25, steps=36, smooth=0).turn(90, 0, 0).turn(0, 0, lean).move(x, y, z)
        for a in range(8):
            ball((0.018, 0.018, 0.01), "#a5662a", 0.1, steps=8).move(x + 0.17 * math.cos(a * 0.785), y + 0.17 * math.sin(a * 0.785), z + 0.045)
        if n == 1:
            lathe([(0, 0.045), (0.27, 0.045), (0.26, 0.065), (0, 0.07)], "#5b3320", 0.7, steps=36, smooth=0).turn(90, 0, 0).move(x, y, z)


def megaphone():
    lathe([(0.07, 0), (0.09, 0.02), (0.12, 0.26), (0.30, 0.58), (0.33, 0.60), (0.29, 0.58), (0.10, 0.28)], CREAM, 0.7, steps=36, smooth=0).turn(0, 0, -72).move(-0.28, 0.44, 0)
    lathe([(0, 0), (0.12, 0), (0.13, 0.02), (0.13, 0.16), (0.11, 0.18), (0, 0.18)], ORANGE, 0.7, smooth=0).turn(0, 0, -72).move(-0.42, 0.40, 0)
    lathe([(0.315, 0), (0.345, 0.01), (0.345, 0.05), (0.325, 0.06)], ORANGE, 0.7, steps=36, smooth=0).turn(0, 0, -72).move(0.26, 0.617, 0)
    tube([(-0.18, 0.38, 0), (-0.20, 0.12, 0), (-0.10, 0.10, 0), (-0.06, 0.40, 0)], 0.035, DARK, 0.5)


def goggles():
    for side in (-1, 1):
        lathe([(0.17, -0.06), (0.22, -0.05), (0.22, 0.05), (0.17, 0.07), (0.16, 0.05)], DARK, 0.6, steps=32, smooth=0).turn(90, 0, 0).move(side * 0.24, 0.40, 0)
        ball((0.17, 0.17, 0.05), "#ff5fd0", 1.0).move(side * 0.24, 0.40, 0.02)
        ball((0.05, 0.03, 0.01), "#ffffff", 1, GLOW, 10).turn(0, 0, 30).move(side * 0.24 - 0.07, 0.47, 0.07)
    box(0.12, 0.06, 0.07, DARK, 0.6, bevel=0.02).move(0, 0.43, 0)
    tube([(-0.45, 0.40, 0), (-0.52, 0.44, -0.15), (0, 0.58, -0.42), (0.52, 0.44, -0.15), (0.45, 0.40, 0)], 0.045, YELLOW, 0.3)


def name_badge():
    plate(rounded(0.96, 0.60, 0.09), 0.06, "#ffffff", 0.5, bevel=0.015).move(0, 0.36, 0)
    plate(rounded(0.96, 0.20, 0.06), 0.065, "#e0357c", 0.6, bevel=0.015).move(0, 0.56, 0)
    words("HELLO", 0.14, 0.01, "#ffffff").move(0, 0.56, 0.04)
    words("Maureen", 0.24, 0.01, DARK).turn(0, 0, 4).move(0, 0.32, 0.04)


ALL = {"gloves": gloves, "flask": flask, "kneepads": kneepads, "sandwiches": sandwich, "bags": bin_bag, "whistle": whistle, "barrow": barrow, "skip": skip, "diesel": jerry_can, "lorry": lorry, "biscuits": biscuits, "megaphone": megaphone, "goggles": goggles, "name": name_badge}
