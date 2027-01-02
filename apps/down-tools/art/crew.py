"""The rest of the crew: two dogs, a mole, and everything with a plug or an engine.

Anything that moves by itself is its own model, drawn about the point it moves round. app/src/lib/scene/crew.ts puts
them together, and its numbers for where a joint goes are the ones in the comments here.
"""
from kit import *

STEEL, DARK, RUBBER = "#cfd6da", "#39424f", "#23272f"
TAN, TAN_DARK = "#b5622d", "#6b3416"


def wheel(x, y, z, r, wide, tyre=RUBBER, hub=STEEL):
    """A wheel that rolls along z."""
    lathe([(0, -wide / 2), (r * 0.86, -wide / 2), (r, -wide * 0.30), (r, wide * 0.30), (r * 0.86, wide / 2), (0, wide / 2)], tyre, 0.3, steps=28, smooth=0, sharp=40).turn(0, 0, 90).move(x, y, z)
    lathe([(0, -wide / 2 - 0.008), (r * 0.48, -wide / 2 - 0.004), (r * 0.48, wide / 2 + 0.004), (0, wide / 2 + 0.008)], hub, 0.8, METAL, steps=20, smooth=0).turn(0, 0, 90).move(x, y, z)


# The mole. Comes up out of the floor, which is at nought.

def mole():
    fur = "#4b4560"
    lathe([(0.0, -0.30), (0.150, -0.28), (0.168, -0.10), (0.160, 0.06), (0.126, 0.18), (0.070, 0.255), (0, 0.275)], fur, 0.15, steps=30, sharp=80)
    tube([(0, 0.145, 0.100), (0, 0.130, 0.185), (0, 0.128, 0.215)], [0.075, 0.046, 0.030], "#6a6283", 0.15, sides=16)
    ball((0.036, 0.032, 0.030), "#ff8fa6", 0.7).move(0, 0.135, 0.240)
    for side in (-1, 1):
        ball((0.017, 0.020, 0.012), "#16121e", 1.0, steps=10).move(side * 0.056, 0.172, 0.132)
        ball(0.006, "#ffffff", 0, GLOW, 6).move(side * 0.054 - 0.004, 0.180, 0.144)
        for n in (-1, 0, 1):
            rod((side * 0.030, 0.128, 0.205), (side * 0.115, 0.128 + n * 0.022, 0.215), 0.0032, "#d8d2e6", 0.4, sides=5)
    # His own hat.
    lathe([(0.118, 0.205), (0.114, 0.255), (0.078, 0.300), (0, 0.318)], "#ffc81e", 0.85, steps=26, sharp=80)
    lathe([(0.108, 0.203), (0.146, 0.198), (0.148, 0.206), (0.116, 0.220)], "#ffc81e", 0.85, steps=26, sharp=70).move(0, 0, 0.012)
    tube([(0, 0.232, 0.112), (0, 0.310, 0.052), (0, 0.322, -0.040)], 0.010, "#ffc81e", 0.85, sides=8)


def mole_paw():
    """About the wrist, palm along z."""
    ball((0.066, 0.060, 0.030), "#ff9fb2", 0.3)
    for n in range(4):
        a = math.radians(-42 + n * 28)
        tube([(0.050 * math.sin(a), 0.040 * math.cos(a), 0.006), (0.088 * math.sin(a), 0.086 * math.cos(a), 0.016), (0.104 * math.sin(a), 0.112 * math.cos(a), 0.036)], [0.018, 0.013, 0.003], "#fff3e6", 0.6, sides=8, steps=3)


# The dogs. Feet on nought, looking along z. Heads at (0, 0.27, 0.34), front legs at (±0.075, 0.17, 0.27), tails at (0, 0.27, -0.36).

def dog_body():
    tube([(0, 0.215, -0.34), (0, 0.225, -0.18), (0, 0.215, 0.04), (0, 0.232, 0.24), (0, 0.262, 0.335)], [0.095, 0.122, 0.112, 0.126, 0.088], TAN, 0.35, sides=22)
    for side in (-1, 1):
        ball((0.055, 0.090, 0.085), TAN, 0.35).move(side * 0.085, 0.180, -0.285)
        tube([(side * 0.090, 0.13, -0.290), (side * 0.092, 0.035, -0.280)], 0.036, TAN, 0.35, sides=12, steps=2)
        ball((0.042, 0.028, 0.060), TAN_DARK, 0.3).move(side * 0.092, 0.026, -0.258)
    lathe([(0.100, 0), (0.108, 0.008), (0.108, 0.034), (0.100, 0.042)], "#e23b32", 0.6, steps=24, smooth=1).turn(62, 0, 0).move(0, 0.236, 0.285)


def dog_head():
    ball((0.100, 0.098, 0.112), TAN, 0.35).move(0, 0.045, 0.040)
    tube([(0, 0.030, 0.100), (0, 0.006, 0.200), (0, -0.006, 0.268)], [0.066, 0.048, 0.036], "#c8763a", 0.35, sides=16)
    ball((0.032, 0.026, 0.024), "#1d1512", 0.95).move(0, 0.012, 0.300)
    for side in (-1, 1):
        ball((0.017, 0.021, 0.012), "#1d1512", 1.0, steps=12).move(side * 0.052, 0.082, 0.126)
        ball(0.0055, "#ffffff", 0, GLOW, 6).move(side * 0.050 - 0.004, 0.090, 0.138)
        tube([(side * 0.078, 0.098, 0.020), (side * 0.128, 0.070, 0.022), (side * 0.140, -0.040, 0.030)], [0.030, 0.052, 0.044], TAN_DARK, 0.3, sides=12, flat=0.45)


def dog_leg():
    """About the shoulder."""
    tube([(0, 0, 0), (0, -0.075, 0.010), (0, -0.140, 0.030)], [0.045, 0.036, 0.034], TAN, 0.35, sides=12)
    ball((0.042, 0.028, 0.058), TAN_DARK, 0.3).move(0, -0.146, 0.050)


def dog_tail():
    tube([(0, 0, 0), (0, 0.055, -0.075), (0, 0.145, -0.105)], [0.030, 0.022, 0.009], TAN, 0.35, sides=10)


# The robot vacuum. Drives along z. Its brushes are at (±0.17, 0.02, 0.19).

def vac():
    lathe([(0, 0.035), (0.255, 0.035), (0.272, 0.055), (0.272, 0.120), (0.252, 0.142), (0, 0.146)], "#f3f6f8", 0.9, steps=44, smooth=0, sharp=30).bevel(0.008, 2)
    lathe([(0.274, 0.070), (0.279, 0.074), (0.279, 0.100), (0.274, 0.104)], "#3aa7d8", 0.6, steps=44, smooth=0)
    lathe([(0, 0.145), (0.095, 0.146), (0.092, 0.178), (0.070, 0.188), (0, 0.190)], "#3aa7d8", 0.9, steps=30, smooth=0, sharp=40)
    ball((0.020, 0.008, 0.020), "#8dff9a", 0.5, GLOW, 12).move(0, 0.190, 0)
    # Googly eyes that somebody has stuck on.
    for side in (-1, 1):
        ball((0.062, 0.062, 0.030), "#ffffff", 0.9).move(side * 0.072, 0.205, 0.160)
        ball((0.030, 0.032, 0.012), "#15171c", 1.0).move(side * 0.066 + 0.008, 0.196, 0.186)
    box(0.30, 0.045, 0.05, DARK, 0.4, bevel=0.015).move(0, 0.050, 0.245)


def vac_brush():
    ball((0.030, 0.018, 0.030), "#ffb02e", 0.6)
    for n in range(6):
        a = math.tau * n / 6
        tube([(0.02 * math.cos(a), 0, 0.02 * math.sin(a)), (0.105 * math.cos(a + 0.25), -0.012, 0.105 * math.sin(a + 0.25))], [0.008, 0.005], "#ffb02e", 0.3, sides=6, steps=1)


# The mini digger. Tracks on nought. Its cab turns at (0, 0.22, 0), and the boom is on the cab at (0.10, 0.20, 0.26). The
# stick's on the end of the boom at (0, 0.44, 0.42), and the scoop on the end of the stick at (0, -0.46, 0.20).

CAT, CAT_DARK = "#ffb61e", "#d98d0c"


def digger_tracks():
    for side in (-1, 1):
        x = side * 0.25
        path = [(x, 0.10 + 0.095 * math.cos(a), (0.27 if math.sin(a) > 0 else -0.27) + 0.095 * math.sin(a)) for a in [math.tau * n / 28 + 0.01 for n in range(28)]]
        tube(path, 0.030, RUBBER, 0.25, sides=8, steps=1, closed=True).size(1, 1, 1)
        for n in range(3):
            wheel(x, 0.10, -0.24 + n * 0.24, 0.070, 0.10, DARK)
        for z, flip in ((0.27, 1), (-0.27, -1)):
            for k in range(7):
                a = math.radians(k * 30)
                box(0.140, 0.020, 0.040, "#30353f", 0.25, bevel=0.005).turn(math.degrees(a) * flip, 0, 0).move(x, 0.10 + 0.118 * math.cos(a), z + flip * 0.118 * math.sin(a))
        for n in range(8):
            for y in (0.218, -0.018 + 0.02):
                box(0.140, 0.020, 0.045, "#30353f", 0.25, bevel=0.005).move(x, y, -0.245 + n * 0.07)
    box(0.42, 0.09, 0.34, DARK, 0.4, bevel=0.02).move(0, 0.13, 0)
    box(0.60, 0.13, 0.03, CAT_DARK, 0.6, bevel=0.010).turn(-10, 0, 0).move(0, 0.090, 0.43)
    for side in (-1, 1):
        rod((side * 0.14, 0.11, 0.16), (side * 0.16, 0.09, 0.42), 0.022, CAT_DARK, 0.6)


def digger_cab():
    lathe([(0, 0), (0.17, 0), (0.17, 0.045), (0, 0.045)], DARK, 0.5, steps=28, smooth=0)
    box(0.54, 0.17, 0.60, CAT, 0.8, bevel=0.035).move(0, 0.13, -0.06)
    box(0.50, 0.16, 0.22, CAT, 0.8, bevel=0.050).move(0, 0.27, -0.24)
    for n in range(4):
        box(0.30, 0.012, 0.02, DARK, 0.4).move(0, 0.225 + n * 0.028, -0.352)
    rod((0.18, 0.32, -0.25), (0.18, 0.47, -0.25), 0.020, STEEL, 0.9, METAL)
    # A cab to sit in, with the lights on.
    for x in (-0.235, 0.055):
        for z in (-0.13, 0.18):
            rod((x, 0.20, z), (x, 0.62, z * 0.92), 0.017, DARK, 0.5)
    box(0.33, 0.045, 0.40, CAT, 0.8, bevel=0.018).move(-0.09, 0.640, 0.02)
    box(0.20, 0.10, 0.05, DARK, 0.3, bevel=0.02).move(-0.09, 0.36, -0.10)
    box(0.18, 0.05, 0.16, DARK, 0.3, bevel=0.02).move(-0.09, 0.28, -0.03)
    lathe([(0, 0), (0.042, 0), (0.040, 0.050), (0.022, 0.066), (0, 0.068)], "#ff7a1f", 0.9, GLOW, 18).move(-0.09, 0.662, -0.08)
    for x in (-0.19, 0.01):
        box(0.055, 0.038, 0.03, "#fff3c4", 0.9, GLOW, 0.008).move(x, 0.620, 0.225)
    words("DIG", 0.11, 0.008, DARK, font="BarlowCondensed-ExtraBold.ttf").turn(0, 90, 0).move(0.272, 0.13, -0.08)
    words("DIG", 0.11, 0.008, DARK, font="BarlowCondensed-ExtraBold.ttf").turn(0, -90, 0).move(-0.272, 0.13, -0.08)


def arm(length, wide, colour, name=None):
    """A beam from nought up y, a bit deeper in the middle."""
    return plate([(-wide * 0.42, -0.02), (wide * 0.42, -0.02), (wide * 0.62, length * 0.45), (wide * 0.36, length), (-wide * 0.36, length), (-wide * 0.50, length * 0.45)], 0.085, colour, 0.8, bevel=0.015).turn(0, 90, 0)


def digger_boom():
    long = math.hypot(0.44, 0.42)
    arm(long, 0.135, CAT).turn(math.degrees(math.atan2(0.42, 0.44)), 0, 0)
    for y, z in ((0, 0), (0.44, 0.42)):
        rod((-0.065, y, z), (0.065, y, z), 0.036, DARK, 0.7, METAL)
    rod((0, -0.02, 0.10), (0, 0.17, 0.22), 0.026, DARK, 0.5)
    rod((0, 0.14, 0.20), (0, 0.26, 0.275), 0.016, STEEL, 0.95, METAL)


def digger_stick():
    long = math.hypot(0.46, 0.20)
    arm(long, 0.095, CAT_DARK).turn(180 - math.degrees(math.atan2(0.20, 0.46)), 0, 0)
    rod((-0.060, -0.46, 0.20), (0.060, -0.46, 0.20), 0.030, DARK, 0.7, METAL)
    rod((0, 0.06, 0.06), (0, -0.28, 0.20), 0.014, STEEL, 0.95, METAL)


def digger_scoop():
    """Hangs from nought, open towards the cab."""
    side_ = [(0.06, 0.04), (-0.06, 0.03), (-0.16, -0.06), (-0.17, -0.18), (-0.08, -0.25), (0.06, -0.24), (0.02, -0.10)]
    for x in (-0.13, 0.13):
        plate(side_, 0.018, DARK, 0.6, METAL, 0.004).turn(0, 90, 0).move(x, 0, 0)
    shell = [(-0.06, 0.03), (-0.16, -0.06), (-0.17, -0.18), (-0.08, -0.25), (0.06, -0.24)]
    for (z0, y0), (z1, y1) in zip(shell, shell[1:]):
        rod((-0.13, y0, -z0), (0.13, y0, -z0), 0.014, DARK, 0.6, METAL, 8)
        box(0.26, math.hypot(y1 - y0, z1 - z0), 0.020, DARK, 0.6, METAL).turn(math.degrees(math.atan2(-(z1 - z0), y1 - y0)), 0, 0).move(0, (y0 + y1) / 2, -(z0 + z1) / 2)
    for n in range(4):
        box(0.036, 0.030, 0.085, STEEL, 0.9, METAL, 0.008).move(-0.10 + n * 0.0667, -0.245, -0.085)


# The pile driver. Stands on nought. The weight slides from 0.45 up to 1.25, and the pile sticks out at the bottom.

def pile_frame():
    red = "#d93a2b"
    for x in (-0.16, 0.16):
        box(0.055, 1.78, 0.075, red, 0.7, bevel=0.012).move(x, 0.89, 0)
    for n in range(5):
        y = 0.22 + n * 0.36
        for flip in (-1, 1):
            rod((-0.16, y, -0.045), (0.16, y + 0.18 * flip, -0.045), 0.013, red, 0.7, sides=8)
    box(0.44, 0.09, 0.16, red, 0.7, bevel=0.02).move(0, 1.80, 0)
    lathe([(0, -0.03), (0.075, -0.03), (0.088, -0.012), (0.088, 0.012), (0.075, 0.03), (0, 0.03)], "#ffc81e", 0.8, METAL, 26, 0).turn(0, 0, 90).move(0, 1.875, 0)
    for side in (-1, 1):
        rod((side * 0.16, 1.05, -0.03), (side * 0.30, 0.03, -0.34), 0.026, red, 0.7)
        box(0.20, 0.05, 0.14, DARK, 0.4, bevel=0.015).move(side * 0.20, 0.025, 0)
    box(0.16, 0.055, 0.28, "#ffc81e", 0.7, bevel=0.01).move(0, 1.55, 0.02)


def pile_weight():
    box(0.25, 0.30, 0.22, DARK, 0.6, METAL, 0.03)
    words("1T", 0.19, 0.012, "#ffc81e").move(0, 0, 0.113)
    rod((0, 0.14, 0), (0, 0.26, 0), 0.022, STEEL, 0.9, METAL)


def pile():
    """Hammered in from the top, which is at nought."""
    rod((0, 0, 0), (0, -0.62, 0), 0.062, "#a87b4d", 0.3, WOOD, 18)
    lathe([(0.060, -0.05), (0.072, -0.045), (0.072, 0.008), (0, 0.010)], STEEL, 0.9, METAL, 20, 0)


# The auger: a corkscrew as tall as he is. The screw turns about y, and its point is at nought.

def auger_frame():
    blue = "#2b74c9"
    for side in (-1, 1):
        tube([(side * 0.30, 0.0, 0.10), (side * 0.26, 0.9, 0.0), (side * 0.13, 1.50, -0.02)], 0.030, blue, 0.7, sides=12)
        rod((side * 0.30, 0.02, 0.10), (side * 0.30, 0.02, -0.22), 0.030, blue, 0.7)
        rod((side * 0.29, 0.10, -0.20), (side * 0.20, 1.20, -0.02), 0.020, blue, 0.7)
    box(0.36, 0.26, 0.30, blue, 0.8, bevel=0.045).move(0, 1.58, -0.02)
    box(0.26, 0.08, 0.20, "#ffc81e", 0.8, bevel=0.02).move(0, 1.75, -0.02)
    for n in range(3):
        box(0.20, 0.016, 0.02, DARK, 0.4).move(0, 1.52 + n * 0.045, 0.133)
    tube([(0.12, 1.72, -0.10), (0.15, 1.92, -0.12), (0.22, 1.98, -0.12)], 0.022, STEEL, 0.9, METAL, sides=10)


def auger_screw():
    rod((0, 0.06, 0), (0, 1.48, 0), 0.040, STEEL, 0.9, METAL, 16)
    lathe([(0, 0), (0.045, 0.10), (0, 0.12)], STEEL, 0.9, METAL, 12, 0)
    turns, steps = 6, 22
    verts, faces = [], []
    for n in range(turns * steps + 1):
        t = n / steps
        a, y = math.tau * t, 0.06 + t * 0.215
        r = 0.185 * min(1, 0.35 + t * 0.9)
        for up in (0, 0.022):
            verts += [(0.03 * math.sin(a), y + up, 0.03 * math.cos(a)), (r * math.sin(a), y + up, r * math.cos(a))]
    for n in range(turns * steps):
        a, b = n * 4, n * 4 + 4
        faces += [(a + 2, a + 3, b + 3, b + 2), (a, b, b + 1, a + 1), (a + 1, b + 1, b + 3, a + 3)]
    Thing(mesh_of(verts, faces), "#ffb61e", 0.8, METAL, 50)


# The laser. Bolted to the back wall: its gun hangs at nought and fires straight down.

def laser_mount():
    purple = "#6b3fc4"
    box(0.34, 0.44, 0.08, DARK, 0.5, bevel=0.02).move(0, 0.34, -0.42)
    for side in (-1, 1):
        tube([(side * 0.11, 0.42, -0.40), (side * 0.11, 0.50, -0.14), (side * 0.06, 0.40, 0.0)], 0.034, purple, 0.8, sides=12)
        for y in (0.20, 0.48):
            ball(0.022, STEEL, 0.9, METAL, 10).move(side * 0.13, y, -0.37)
    tube([(0.05, 0.16, -0.40), (0.20, 0.02, -0.26), (0.10, 0.14, -0.05)], 0.020, "#2fd6c3", 0.6, sides=10)


def laser_gun():
    purple = "#8550e0"
    lathe([(0, 0.40), (0.10, 0.395), (0.165, 0.33), (0.165, 0.12), (0.135, 0.06), (0.085, 0.02), (0.085, -0.08), (0.060, -0.09)], purple, 0.85, steps=34, smooth=0, sharp=40).bevel(0.010, 2)
    for n in range(3):
        ring(0.170, 0.019, "#2fd6c3", 0.8, GLOW if n == 1 else PLAIN, 34).move(0, 0.16 + n * 0.066, 0)
    lathe([(0.055, -0.13), (0.078, -0.125), (0.078, -0.05), (0.055, -0.045)], STEEL, 0.9, METAL, 26, 0)
    ball((0.056, 0.030, 0.056), "#ff5fd0", 1.0, GLOW).move(0, -0.115, 0)
    for side in (-1, 1):
        ball((0.030, 0.055, 0.055), STEEL, 0.9, METAL).move(side * 0.170, 0.30, 0)


# Maureen. A tunnelling machine, stood on her nose. Her cutter turns about y at nought, and she stands on it.

def maureen_body():
    pink, white = "#ff5d8f", "#fff4ee"
    lathe([(0.66, 0.16), (0.68, 0.20), (0.68, 1.12), (0.655, 1.20), (0.50, 1.34), (0.22, 1.42), (0, 1.43)], pink, 0.85, steps=56, smooth=0, sharp=40).bevel(0.02, 2)
    for y in (0.27, 1.05):
        lathe([(0.682, -0.035), (0.694, -0.028), (0.694, 0.028), (0.682, 0.035)], white, 0.8, steps=56, smooth=0).move(0, y, 0)
    for n in range(22):
        a = math.tau * n / 22
        for y in (0.27, 1.05):
            ball(0.014, STEEL, 0.9, METAL, 8).move(0.696 * math.sin(a), y, 0.696 * math.cos(a))
    # A face, because of course.
    for side in (-1, 1):
        a = side * 21
        for made in (
            ball((0.118, 0.138, 0.045), "#ffffff", 0.95),
            ball((0.058, 0.070, 0.020), "#3d2a6b", 1.0).move(-side * 0.014, -0.012, 0.036),
            ball((0.017, 0.020, 0.008), "#ffffff", 1.0, GLOW, 10).move(-side * 0.014 - 0.020, 0.020, 0.054),
            lathe([(0.120, 0), (0.132, 0.004), (0.134, 0.020), (0.122, 0.022)], "#c9a2ff", 0.6, steps=30, smooth=0, part=150).turn(90, 0, 0).turn(0, 0, 165).move(0, 0.014, 0.030),
            *[tube([(0.112 * math.sin(t), 0.130 * math.cos(t), 0.030), (0.172 * math.sin(t), 0.190 * math.cos(t), 0.062)], [0.014, 0.005], "#2a1c44", 0.5, sides=8, steps=1) for t in (side * 0.35, side * 0.72, side * 1.08)],
        ):
            made.move(0, 0.79, 0.665).turn(0, a, 0)
        ball((0.085, 0.055, 0.02), "#ff9dbb", 0.3).move(0, 0.595, 0.672).turn(0, side * 36, 0)
    for n in range(13):
        a = math.radians(-17 + n * 34 / 12)
        ball((0.026, 0.024, 0.020), "#c2214f", 0.8, steps=10).move(0.690 * math.sin(a), 0.565 - 0.050 * math.cos((n - 6) / 6 * 1.5), 0.690 * math.cos(a))
    letters = "MAUREEN"
    for n, letter in enumerate(letters):
        words(letter, 0.20, 0.016, white).move(0, 0.405, 0.686).turn(0, (n - 3) * 10.5, 0)
    # What she throws out behind.
    lathe([(0.15, 0), (0.17, 0.01), (0.17, 0.16), (0.14, 0.17)], DARK, 0.5, steps=28, smooth=0).move(-0.24, 1.33, -0.05)
    lathe([(0, 0), (0.060, 0), (0.058, 0.075), (0.030, 0.100), (0, 0.102)], "#ffb02e", 0.9, GLOW, 20).move(0.20, 1.40, 0.08)


def maureen_cutter():
    lathe([(0, -0.02), (0.62, 0.0), (0.68, 0.045), (0.68, 0.150), (0.62, 0.165), (0, 0.165)], "#8d97a5", 0.8, METAL, 48, 0, 40)
    for n in range(8):
        a = math.tau * n / 8
        box(0.060, 0.055, 0.56, DARK, 0.6, METAL, 0.012).move(0, -0.012, 0.36).turn(0, math.degrees(a), 0)
        for r in (0.26, 0.44, 0.61):
            lathe([(0.052, 0), (0.030, -0.055), (0, -0.075)], "#ffc81e", 0.85, METAL, 8, 0, 20).move(0, -0.030, r).turn(0, math.degrees(a + r * 0.3), 0)
    for n in range(16):
        a = math.tau * n / 16
        box(0.085, 0.13, 0.055, "#ffc81e" if n % 2 else DARK, 0.7, METAL, 0.012).move(0, 0.095, 0.685).turn(0, math.degrees(a), 0)


CREW = {
    "mole": (mole, 0.55), "mole_paw": (mole_paw, 0.5),
    "dog_body": (dog_body, 0.5), "dog_head": (dog_head, 0.55), "dog_leg": (dog_leg, 0.5), "dog_tail": (dog_tail, 0.5),
    "vac": (vac, 0.6), "vac_brush": (vac_brush, 0.6),
    "digger_tracks": (digger_tracks, 0.4), "digger_cab": (digger_cab, 0.6), "digger_boom": (digger_boom, 0.7), "digger_stick": (digger_stick, 0.7), "digger_scoop": (digger_scoop, 0.7),
    "pile_frame": (pile_frame, 0.7), "pile_weight": (pile_weight, 0.7), "pile": (pile, 0.7),
    "auger_frame": (auger_frame, 0.7), "auger_screw": (auger_screw, 1.0),
    "laser_mount": (laser_mount, 0.6), "laser_gun": (laser_gun, 0.6),
    "maureen_body": (maureen_body, 0.55), "maureen_cutter": (maureen_cutter, 0.7),
}


def make(into, only=()):
    for name, (build, keep) in CREW.items():
        if not only or name in only:
            fresh()
            build()
            into.add(name, 0.3, 0 if name in ("digger_tracks", "dog_body", "vac") else None, keep=keep)
