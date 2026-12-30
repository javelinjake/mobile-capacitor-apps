"""The picture behind the Ghost Train: a house on a hill that nobody's lived in for years, with the lights on."""
import math

from kit import *
from backdrops import BACK, disc, sky, strings


def haunted():
    sky(((0.26, "#8FD98A"), (0.38, "#3F9C86"), (0.54, "#2F4A86"), (0.76, "#33205E"), (1.0, "#150B30")))
    black, hill = paint("Haunted", "#1B1234", 0.45, coat=0.3), paint("Hill", "#2B2350", 0.6)
    disc("MoonGlow", (2.75, 6.15), 1.28, BACK + 0.12, paint("MoonGlow", "#5C5FA8", 0.6, glow=0.5))
    disc("Moon", (2.75, 6.15), 1.0, BACK + 0.2, paint("Moon", "#FFF3B8", 0.5, glow=2.6))
    for x, y, r in ((2.4, 6.4, 0.2), (3.1, 5.85, 0.26), (2.95, 6.65, 0.12)):
        disc(f"Crater{x}", (x, y), r, BACK + 0.27, paint("Crater", "#E9D48A", 0.6, glow=1.7), 0.02)
    ground = [(-6.4, 2.4)] + [(-6.4 + 12.8 * i / 40, 3.65 + 0.95 * math.exp(-(((-6.4 + 12.8 * i / 40) + 1.6) / 2.3) ** 2) + 0.12 * math.sin(i * 0.9)) for i in range(41)] + [(6.4, 2.4)]
    slab("Hill", ground[::-1], 0.2, facing(-2.2), hill, bevel=0.03)
    _house(-1.6, 4.45, black)
    _tree(4.35, 3.6, black, 1.0)
    _tree(-4.75, 3.7, black, -1.0)
    _graves()
    _tunnel()
    for i, (x, y, big) in enumerate(((1.35, 7.15, 0.42), (3.55, 7.35, 0.3), (0.4, 6.35, 0.26), (-4.2, 6.9, 0.36))):
        _bat(i, x, y, big, black)
    _somebody(1.02, 4.05)
    strings(("#B8FF7A", "#FF9A3C", "#C9A2FF"), "#120C22")


def _house(x, foot, wall):
    lit = paint("Window", "#FFB03A", 0.5, glow=4.2)
    lean = lambda a, b: (x + a + (b - 0.2) * 0.05, foot + b)
    board = lambda name, ring, z, material=wall, depth=0.2: slab(name, [lean(a, b) for a, b in ring], depth, facing(z), material, bevel=0.02 if depth > 0.1 else 0.0)
    board("Hall", [(-1.3, -0.4), (1.2, -0.4), (1.2, 1.15), (-1.3, 1.15)], -2.1)
    board("HallRoof", [(-1.55, 1.1), (1.45, 1.1), (0.85, 1.85), (-0.95, 1.85)], -2.08)
    board("Tower", [(-0.42, 0.6), (0.38, 0.6), (0.44, 2.5), (-0.5, 2.5)], -2.0)
    board("TowerRoof", [(-0.74, 2.42), (0.68, 2.42), (0.02, 3.55)], -1.98)
    board("Side", [(0.95, -0.4), (1.95, -0.4), (1.9, 0.7), (0.95, 0.7)], -2.05)
    board("SideRoof", [(0.8, 0.64), (2.12, 0.64), (1.44, 1.55)], -2.02)
    board("Chimney", [(-1.0, 1.5), (-0.7, 1.5), (-0.7, 2.25), (-1.0, 2.25)], -2.12)
    rod("Vane", (*lean(0.02, 3.5), -1.9), (*lean(0.02, 3.95), -1.9), 0.022, wall, 6)
    rod("VaneArm", (*lean(-0.2, 3.8), -1.9), (*lean(0.24, 3.8), -1.9), 0.02, wall, 6)
    for i, (a, b, wide, high) in enumerate(((-0.95, 0.25, 0.3, 0.55), (-0.02, 1.35, 0.32, 0.62), (0.62, 0.25, 0.3, 0.55), (1.42, -0.02, 0.28, 0.44), (-0.95, -0.28, 0.3, 0.3))):
        half = wide / 2
        arch = [(a - half, b), (a + half, b), (a + half, b + high - half)] + [(a + half * math.cos(j * math.pi / 10), b + high - half + half * math.sin(j * math.pi / 10)) for j in range(1, 10)] + [(a - half, b + high - half)]
        z = -1.79 if i == 1 else -1.84 if i == 3 else -1.89
        board(f"Pane{i}", arch, z, lit, 0.03)
        board(f"Bar{i}", [(a - 0.018, b), (a + 0.018, b), (a + 0.018, b + high), (a - 0.018, b + high)], z + 0.02, wall, 0.03)
        board(f"BarAcross{i}", [(a - half, b + high * 0.45), (a + half, b + high * 0.45), (a + half, b + high * 0.45 + 0.036), (a - half, b + high * 0.45 + 0.036)], z + 0.02, wall, 0.03)


def _tree(x, foot, wood, side):
    """Bare, and leaning in to have a look."""
    trunk = [(x, foot - 0.6, -1.75), (x - side * 0.06, foot + 0.5, -1.75), (x - side * 0.22, foot + 1.3, -1.72), (x - side * 0.1, foot + 2.2, -1.72)]
    tube(f"Trunk{x}", trunk, 0.13, wood)
    for i, (start, ends) in enumerate(((1, ((0.5, 0.45), (0.95, 0.5), (1.15, 0.95))), (2, ((-0.55, 0.5), (-0.75, 1.0))), (2, ((0.45, 0.3), (1.0, 0.9), (1.05, 1.3))), (3, ((-0.35, 0.6), (-0.75, 0.75))), (3, ((0.3, 0.55), (0.2, 1.0))))):
        a, b, z = trunk[start]
        tube(f"Branch{x}{i}", [(a, b, z)] + [(a - side * p, b + q, z) for p, q in ends], 0.055, wood)


def _graves():
    stone, dark, iron = paint("Stone", "#7F86A8", 0.6, coat=0.2), paint("StoneDark", "#565C80", 0.6), paint("Haunted", "#1B1234", 0.45)
    for i, (x, foot, wide, high, tilt) in enumerate(((-4.0, 3.55, 0.62, 0.8, 0.12), (-3.05, 3.4, 0.5, 0.62, -0.08), (0.35, 3.5, 0.72, 0.7, 0.06), (4.25, 3.45, 0.6, 0.78, -0.12))):
        half = wide / 2
        ring = [(-half, -0.5), (half, -0.5), (half, high - half)] + [(half * math.cos(j * math.pi / 12), high - half + half * math.sin(j * math.pi / 12)) for j in range(1, 12)] + [(-half, high - half)]
        turn = lambda a, b: (x + a * math.cos(tilt) - b * math.sin(tilt), foot + a * math.sin(tilt) + b * math.cos(tilt))
        slab(f"Grave{i}", [turn(a, b) for a, b in ring], 0.16, facing(-1.6), stone if i % 2 else dark, bevel=0.03)
        words(f"Rest{i}", "RIP" if i != 2 else "KEITH", 0.3 if i != 2 else 0.22, facing(-1.43), paint("Carved", "#23253E", 0.6), 0.02, bevel=0.003, middle=turn(0, high * 0.45))
    for i in range(23):
        x = -5.5 + i * 0.5
        rod(f"Rail{i}", (x, 2.6, -1.2), (x, 3.42 + 0.06 * (i % 2), -1.2), 0.03, iron, 8)
    for y in (2.95, 3.28):
        rod(f"RailBar{y}", (-5.6, y, -1.2), (5.6, y, -1.2), 0.03, iron, 8)


def _tunnel():
    """Where the train goes in. Somebody's painted teeth on it."""
    brick, dark, tooth = paint("Brick", "#5E3C86", 0.5, coat=0.3), paint("TunnelDark", "#0A0616", 0.7), paint("Tooth", "#FFF9E2", 0.4, coat=0.5)
    x, foot, big = 2.55, 3.05, 0.92
    arch = lambda r, low=0.0: [(x - r, foot - low), (x + r, foot - low)] + [(x + r * math.cos(j * math.pi / 20), foot + 0.35 + r * math.sin(j * math.pi / 20)) for j in range(21)]
    slab("Tunnel", arch(big + 0.26, 0.4), 0.22, facing(-1.95), brick, bevel=0.04)
    slab("Mouth", arch(big, 0.3), 0.04, facing(-1.73), dark)
    for i in range(6):
        a, r, tip, wide = math.pi * (0.14 + 0.72 * i / 5), big + 0.02, big * 0.66, 0.16
        spot = lambda turn, out: (x + out * math.cos(turn), foot + 0.35 + out * math.sin(turn))
        slab(f"Tooth{i}", [spot(a - wide, r), spot(a + wide, r), spot(a, tip)], 0.06, facing(-1.70), tooth, bevel=0.012)
    for side in (-1, 1):
        ball(f"Eye{side}", (x + side * 0.42, foot + 0.35 + big + 0.2, -1.66), 0.2, paint("TunnelEye", "#C8FF6A", 0.4, glow=3.2), 14)
        ball(f"Pupil{side}", (x + side * 0.38, foot + 0.35 + big + 0.17, -1.49), 0.075, dark, 10)


def _bat(i, x, y, big, black):
    half = [(0, 0.16), (0.1, 0.34), (0.16, 0.2), (0.5, 0.42), (1.0, 0.3), (0.86, 0.12), (0.72, -0.06), (0.56, 0.05), (0.38, -0.12), (0.2, -0.04), (0, -0.26)]
    ring = [(x + a * big, y + b * big) for a, b in half] + [(x - a * big, y + b * big) for a, b in half[::-1][1:-1]]
    slab(f"Bat{i}", ring[::-1], 0.05, facing(-1.9), black, bevel=0.008)


def _somebody(x, foot):
    """There's always one."""
    sheet = paint("Sheet", "#F3F6FF", 0.5, glow=0.55)
    ring = [(0.36 * math.cos(j * math.pi / 16), 0.62 + 0.36 * math.sin(j * math.pi / 16)) for j in range(17)]
    ring += [(-0.4, 0.05), (-0.26, -0.08), (-0.13, 0.06), (0.0, -0.08), (0.13, 0.06), (0.27, -0.08), (0.4, 0.05)]
    slab("Somebody", [(x + a, foot + b) for a, b in ring], 0.12, facing(-1.85), sheet, bevel=0.04)
    for side in (-1, 1):
        disc(f"Hole{side}", (x + side * 0.13, foot + 0.66), 0.062, -1.72, paint("Holes", "#1B1234", 0.6), 0.02, 1.35)
