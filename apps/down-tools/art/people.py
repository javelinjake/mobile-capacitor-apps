"""You, Dave, Nan and Kev. Each is a few stiff parts, hung together and moved by app/src/lib/scene/people.ts.

Everybody stands on nought and looks along z. Arms turn about the shoulders, `SHOULDER` up, with both hands already on
the handle: a tool put in them always swings in front of whoever is holding it.
"""
from kit import *

SHOULDER = 0.90
SKIN, CHEEK = "#f3b892", "#ea8f76"
ORANGE, SILVER, YELLOW = "#ff7a1f", "#e8eef0", "#ffc81e"


def face(skin, cheek, nose, high=0.0, wide=1.0):
    """A head with its chin at nought."""
    lathe([(0, 0.0), (0.10, 0.006), (0.180, 0.045), (0.226, 0.125), (0.236, 0.215), (0.218, 0.315), (0.160, 0.390), (0, 0.425)], skin, 0.3, sharp=80).size(wide, 1.0, 0.94)
    for side in (-1, 1):
        ball((0.034, 0.055, 0.040), skin, 0.3).move(side * 0.236 * wide, 0.185, -0.01)
        ball((0.046, 0.032, 0.012), cheek, 0.2).turn(0, side * 36, 0).move(side * 0.130 * wide, 0.118 + high, 0.168)
    ball((0.056, 0.048, 0.054), nose, 0.5).move(0, 0.155 + high, 0.235)


def eyes(high=0.0, apart=0.082, big=1.0):
    for side in (-1, 1):
        ball((0.024 * big, 0.035 * big, 0.016), "#22160f", 1.0, steps=16).turn(0, side * 18, 0).move(side * apart, 0.222 + high, 0.208)
        ball(0.009 * big, "#ffffff", 0.0, GLOW, 8).move(side * apart - 0.008, 0.236 + high, 0.225)


def brow(side, tone, tilt=0.0, high=0.0, thick=0.016):
    tube([(side * 0.045, 0.280 + high - tilt, 0.222), (side * 0.085, 0.296 + high, 0.212), (side * 0.128, 0.284 + high + tilt, 0.184)], [thick * 0.7, thick, thick * 0.6], tone, 0.2, sides=8)


def moustache(tone, droop=0.0, big=1.0):
    for side in (-1, 1):
        tube([(side * 0.006, 0.116, 0.222), (side * 0.055 * big, 0.106, 0.226), (side * 0.112 * big, 0.084 - droop, 0.198), (side * 0.150 * big, 0.112 - droop * 2, 0.164)], [0.028 * big, 0.036 * big, 0.026 * big, 0.007], tone, 0.2, sides=12)


def sleeve(side, colour, cuff, hand_at, glove, kind=KNIT, wide=1.0):
    """From the shoulder, down and round to a hand out in front. Drawn about the shoulder."""
    x, y, z = hand_at
    elbow = (side * 0.315, -0.240, 0.085)
    wrist = (x + side * 0.050, y - 0.004, z - 0.060)
    tube([(side * 0.205, 0.0, -0.01), (side * 0.272, -0.090, 0.01), elbow, tuple((e + w) / 2 + o for e, w, o in zip(elbow, wrist, (side * 0.012, -0.012, 0))), wrist], [0.088 * wide, 0.086 * wide, 0.080 * wide, 0.074 * wide, 0.070 * wide], colour, 0.1, kind, sides=18)
    way = (Vector(wrist) - Vector(elbow)).normalized()
    tube([Vector(wrist) - way * 0.030, Vector(wrist) + way * 0.022], 0.086 * wide, cuff, 0.1, kind, sides=18, steps=2)
    fist(x, y, z, side, glove)


def fist(x, y, z, side, colour, big=1.0):
    """A big glove round something upright."""
    ball((0.086 * big, 0.080 * big, 0.084 * big), colour, 0.25, steps=20).move(x, y, z)
    for n in range(4):
        h = y + (0.052 - n * 0.034) * big
        tube([(x + side * 0.060 * big, h, z + 0.042 * big), (x + side * 0.010, h - 0.003, z + 0.090 * big), (x - side * 0.052 * big, h - 0.006, z + 0.058 * big)], 0.0215 * big, colour, 0.25, sides=10, steps=4)
    tube([(x + side * 0.02, y + 0.062 * big, z + 0.02), (x - side * 0.02, y + 0.088 * big, z + 0.058 * big)], 0.0235 * big, colour, 0.25, sides=10, steps=3)


def boot(side, colour, band, sole, toe=8):
    """A wellington: wider at the top than what goes in it."""
    x = side * 0.135
    before = set(bpy.context.scene.objects)
    lathe([(0.0, 0.05), (0.098, 0.05), (0.104, 0.14), (0.108, 0.23), (0.124, 0.330), (0.122, 0.342), (0.108, 0.336), (0.098, 0.25), (0, 0.24)], colour, 0.8, steps=26, sharp=60)
    lathe([(0.119, 0.285), (0.132, 0.290), (0.134, 0.332), (0.120, 0.340)], band, 0.7, steps=26, smooth=1, sharp=60)
    lathe([(0.0, 0.028), (0.100, 0.030), (0.113, 0.065), (0.104, 0.118), (0.066, 0.162), (0.0, 0.172)], colour, 0.8, steps=26, sharp=80).size(1.0, 0.95, 1.08).move(0, 0, 0.135)
    tube([(0, 0.095, -0.01), (0, 0.090, 0.13)], [0.096, 0.094], colour, 0.8, sides=20, steps=3)
    outline = [(0.112 * math.sin(a), z + 0.112 * math.cos(a)) for z, (start, end) in ((0.142, (-90, 90)), (-0.012, (90, 270))) for a in [math.radians(start + (end - start) * i / 12) for i in range(13)]]
    plate(outline, 0.046, sole, 0.3, bevel=0.012).turn(90, 0, 0).move(0, 0.023, 0)
    shift(before, lambda thing: thing.turn(0, side * toe, 0).move(x, 0, 0))


def shift(before, how):
    """Does something to everything made since `before`."""
    for it in set(bpy.context.scene.objects) - before:
        thing = Thing.__new__(Thing)
        thing.it = it
        how(thing)


def trousers(colour, low=0.27, hem=None):
    for side in (-1, 1):
        tube([(side * 0.105, 0.60, 0), (side * 0.128, 0.44, 0.012), (side * 0.135, low, 0.0)], [0.125, 0.108, 0.088], colour, 0.15, sides=20)
        if hem:
            lathe([(0.084, 0), (0.112, 0.004), (0.114, 0.050), (0.088, 0.054)], hem, 0.15, steps=22, smooth=1).move(side * 0.135, low - 0.02, 0)
    lathe([(0.0, 0.455), (0.150, 0.470), (0.222, 0.530), (0.236, 0.610), (0.228, 0.66)], colour, 0.15, sharp=80).size(1, 1, 0.88)


TORSO = [(0.232, 0.585), (0.262, 0.625), (0.274, 0.700), (0.262, 0.790), (0.232, 0.880), (0.180, 0.950), (0.120, 0.990), (0.090, 1.005)]


def torso(colour, kind=KNIT, fat=1.0):
    return lathe([(0, 0.60), *[(r * fat, y) for r, y in TORSO]], colour, 0.1, kind, 38, sharp=80).size(1, 1, 0.87)


def vest(colour):
    """Hi-vis, open down the front."""
    skin = [(r + 0.020, y) for r, y in TORSO[:-1]]
    before = set(bpy.context.scene.objects)
    lathe([*skin, *[(r - 0.014, y) for r, y in reversed(skin)], skin[0]], colour, 0.35, steps=40, smooth=0, sharp=50, part=306)
    for low, high in ((0.672, 0.722), (0.800, 0.846)):
        band = [(float(np.interp(y, [p[1] for p in skin], [p[0] for p in skin])) + 0.006, y) for y in np.linspace(low, high, 4)]
        lathe([*band, *[(r - 0.010, y) for r, y in reversed(band)], band[0]], SILVER, 0.95, METAL, steps=40, smooth=0, sharp=50, part=305)
    shift(before, lambda thing: thing.turn(0, 27, 0).size(1, 1, 0.87))


def hard_hat(colour, lamp=True):
    """Its brim at nought."""
    lathe([(0.252, 0.012), (0.250, 0.060), (0.236, 0.130), (0.190, 0.205), (0.110, 0.248), (0, 0.262)], colour, 0.85, steps=36, sharp=80).size(1, 1, 0.98)
    lathe([(0.236, 0.008), (0.262, 0.004), (0.300, -0.012), (0.306, -0.004), (0.290, 0.016), (0.250, 0.034)], colour, 0.85, steps=36, sharp=70).size(0.96, 1, 1.05).move(0, 0, 0.018)
    for x, r in ((0, 0.021), (-0.072, 0.014), (0.072, 0.014)):
        tube([(x, 0.060, 0.240), (x * 0.9, 0.165, 0.198), (x * 0.8, 0.245, 0.080), (x * 0.8, 0.250, -0.050), (x * 0.9, 0.190, -0.180)], r, colour, 0.85, sides=10)
    if lamp:
        rod((0, 0.085, 0.230), (0, 0.085, 0.290), 0.054, "#2b3140", 0.6, METAL, 22)
        lathe([(0.050, 0), (0.062, 0.002), (0.062, 0.016), (0.048, 0.018)], SILVER, 0.9, METAL, 22, 1).turn(90, 0, 0).move(0, 0.085, 0.282)
        ball((0.048, 0.048, 0.016), "#fff6cf", 1.0, GLOW, 16).move(0, 0.085, 0.292)


# You.

def you_body():
    trousers("#33518c")
    for side in (-1, 1):
        boot(side, "#25303f", ORANGE, "#151b25")
    torso("#f5efe0")
    for y, r in ((0.655, 0.271), (0.745, 0.271), (0.835, 0.252)):
        lathe([(r - 0.012, y - 0.020), (r + 0.003, y - 0.019), (r + 0.003, y + 0.019), (r - 0.012, y + 0.020)], "#2f6fb5", 0.1, KNIT, 38, 0, 80).size(1, 1, 0.87)
    lathe([(0.088, 0.975), (0.126, 0.972), (0.136, 1.004), (0.122, 1.034), (0.098, 1.030)], "#2f6fb5", 0.1, KNIT, 28, sharp=80)
    vest(ORANGE)


def you_head():
    face(SKIN, CHEEK, "#ea9a78")
    tone = "#a8501f"
    moustache(tone)
    for side in (-1, 1):
        brow(side, tone)
        ball((0.050, 0.085, 0.080), tone, 0.2).move(side * 0.208, 0.225, -0.060)
    ball((0.185, 0.10, 0.090), tone, 0.2).move(0, 0.175, -0.155)


def you_hat():
    hard_hat(YELLOW)


def arms(colour, cuff, glove, kind=KNIT):
    """The hands are where `people.ts` puts the handle of whatever is in them: see `GRIP` there."""
    sleeve(-1, colour, cuff, (-0.030, -0.255, 0.400), glove, kind)
    sleeve(1, colour, cuff, (0.022, -0.075, 0.385), glove, kind)


# Dave, next door. String vest, braces, and a hanky on his head.

def dave_body():
    trousers("#8a6f52", 0.235, "#a58867")
    for side in (-1, 1):
        before = set(bpy.context.scene.objects)
        # Socks and sandals.
        tube([(0, 0.24, 0), (0, 0.12, 0), (0, 0.072, 0.02)], [0.062, 0.066, 0.070], "#f4f1ea", 0.1, KNIT, sides=18)
        ball((0.078, 0.060, 0.125), "#f4f1ea", 0.1, KNIT).move(0, 0.078, 0.095)
        for z in (0.03, 0.135):
            tube([(-0.084, 0.050, z), (-0.066, 0.118, z), (0, 0.142, z), (0.066, 0.118, z), (0.084, 0.050, z)], 0.017, "#7b3f22", 0.5, sides=8, flat=1.3)
        outline = [(0.094 * math.sin(a), z + 0.094 * math.cos(a)) for z, (start, end) in ((0.140, (-90, 90)), (-0.012, (90, 270))) for a in [math.radians(start + (end - start) * i / 10) for i in range(11)]]
        plate(outline, 0.040, "#5b2f1a", 0.3, bevel=0.010).turn(90, 0, 0).move(0, 0.020, 0)
        shift(before, lambda thing: thing.turn(0, side * 12, 0).move(side * 0.135, 0, 0))
    skin = "#f0a184"
    torso(skin, PLAIN, 1.10)
    body = [(r * 1.10 + 0.012, y) for r, y in TORSO[:-2]]
    lathe(body, "#fbf8f0", 0.1, KNIT, 38, sharp=80).size(1, 1, 0.87)
    # String vests are mostly holes.
    for row in range(7):
        y = 0.625 + row * 0.040
        r = float(np.interp(y, [p[1] for p in body], [p[0] for p in body]))
        for n in range(16):
            a = math.tau * (n + (row % 2) / 2) / 32 - math.pi / 2
            lathe([(0, 0), (0.0125, 0.001), (0, 0.004)], "#d9b8a4", 0.1, steps=6, smooth=0).turn(90, 0, 0).turn(0, math.degrees(a), 0).move(r * math.sin(a), y, r * 0.87 * math.cos(a))
    for side in (-1, 1):
        line = [(side * 0.125, 0.625, 0.240), (side * 0.140, 0.72, 0.258), (side * 0.140, 0.82, 0.232), (side * 0.130, 0.92, 0.165), (side * 0.120, 0.965, 0.050), (side * 0.10, 0.94, -0.10)]
        tube(line, 0.025, "#d63a2f", 0.3, sides=8, flat=0.45)
        box(0.060, 0.045, 0.02, "#f2c230", 0.9, METAL, 0.008).move(side * 0.126, 0.635, 0.258)


def dave_head():
    face("#f0a184", "#e2654f", "#e46a50", wide=1.04)
    tone = "#c9c7c2"
    moustache(tone, 0.012, 1.10)
    for side in (-1, 1):
        brow(side, tone, 0.014, thick=0.021)
        ball((0.042, 0.070, 0.070), tone, 0.2).move(side * 0.220, 0.205, -0.050)
    # The hanky, with a knot in each corner.
    lathe([(0.226, 0.285), (0.232, 0.315), (0.196, 0.375), (0.120, 0.425), (0, 0.440)], "#ffffff", 0.15, steps=36, sharp=80).size(1.04, 1, 0.98)
    ring(0.232, 0.017, "#f3f0e8", 0.15).size(1.04, 1, 0.98).move(0, 0.300, 0)
    for n in range(4):
        a = math.radians(45 + 90 * n)
        at = (0.246 * math.sin(a), 0.318, 0.236 * math.cos(a))
        ball((0.038, 0.034, 0.038), "#ffffff", 0.15, steps=14).move(*at)
        for turn in (-26, 26):
            tube([at, (at[0] * 1.22 + math.cos(a) * turn / 700, 0.336, at[2] * 1.22 - math.sin(a) * turn / 700)], [0.016, 0.026], "#ffffff", 0.15, sides=8, steps=2, flat=0.6)


# Nan, on her knees with a trowel.

def nan_body():
    lathe([(0, 0.0), (0.275, 0.0), (0.305, 0.05), (0.285, 0.17), (0.232, 0.30), (0.210, 0.36)], "#7b5ea7", 0.1, steps=34, sharp=80).size(1, 1, 1.12).move(0, 0, 0.02)
    for n in range(10):
        a = math.tau * n / 10
        ball((0.028, 0.028, 0.010), "#f6d6ea", 0.1, steps=8).turn(0, math.degrees(a), 0).move(0.292 * math.sin(a), 0.10 + 0.05 * (n % 2), 0.02 + 0.326 * math.cos(a))
    for side in (-1, 1):
        ball((0.07, 0.055, 0.10), "#8c5a3c", 0.5).move(side * 0.14, 0.05, -0.33)
    lathe([(0.205, 0.33), (0.232, 0.38), (0.228, 0.46), (0.196, 0.56), (0.130, 0.625), (0.085, 0.64)], "#f2a7c0", 0.1, KNIT, 34, sharp=80).size(1, 1, 0.88)
    # A pinny, tied on over the lot.
    for profile in ([(0.311, 0.045), (0.291, 0.17), (0.238, 0.30), (0.216, 0.36)], [(0.211, 0.33), (0.238, 0.38), (0.234, 0.46), (0.202, 0.56)]):
        wide = 84 if profile[0][1] < 0.1 else 62
        lathe([(r + 0.004, y) for r, y in profile], "#fffaf0", 0.15, steps=16, sharp=80, part=wide).turn(0, -wide / 2, 0).size(1, 1, 1.12 if wide > 70 else 0.93).move(0, 0, 0.02 if wide > 70 else 0.005)
    for n in range(3):
        ball(0.014, "#d9527f", 0.5, steps=8).move(0, 0.475 + n * 0.045, 0.200 - n * 0.022)


def nan_head():
    face("#f6c6a8", "#f08f8a", "#f0a58a", wide=0.96)
    hair = "#e9e6ef"
    lathe([(0.230, 0.20), (0.250, 0.27), (0.232, 0.36), (0.150, 0.43), (0, 0.455)], hair, 0.15, steps=32, sharp=80).size(1, 1, 1.0).move(0, 0, -0.028)
    rng = np.random.default_rng(4)
    for n in range(22):
        a = math.radians(-112 + n * 224 / 21)
        ball(0.050 + rng.uniform(-0.006, 0.008), hair, 0.15, steps=12).move(0.226 * math.sin(a), 0.325 + 0.028 * math.cos(a * 2), -0.020 + 0.215 * math.cos(a))
    ball((0.105, 0.090, 0.100), hair, 0.15).move(0, 0.475, -0.095)
    for side in (-1, 1):
        ring(0.064, 0.0095, "#3e6fb0", 0.8, steps=24, sides=8).turn(90, 0, 0).turn(0, side * 16, 0).move(side * 0.082, 0.220, 0.226)
        rod((side * 0.142, 0.226, 0.200), (side * 0.228, 0.232, 0.02), 0.007, "#3e6fb0", 0.8, sides=6)
        ball(0.020, "#ffe28a", 0.9, METAL, 10).move(side * 0.238, 0.118, 0.01)
    tube([(-0.020, 0.226, 0.246), (0, 0.234, 0.252), (0.020, 0.226, 0.246)], 0.008, "#3e6fb0", 0.8, sides=6)
    tube([(-0.046, 0.074, 0.196), (0, 0.056, 0.206), (0.046, 0.074, 0.196)], 0.012, "#c2455a", 0.3, sides=8)
    eyes(0.0, 0.082, 0.85)


def nan_arm():
    """The one doing the work, turned about her shoulder."""
    tube([(0.0, 0, 0), (0.030, -0.120, 0.070), (-0.035, -0.190, 0.200)], [0.072, 0.066, 0.056], "#f2a7c0", 0.1, KNIT, sides=16)
    fist(-0.060, -0.205, 0.245, 1, "#9ccf6a", 0.80)


def nan_other():
    tube([(0.0, 0, 0), (-0.070, -0.130, 0.060), (-0.050, -0.300, 0.190)], [0.072, 0.066, 0.056], "#f2a7c0", 0.1, KNIT, sides=16)
    ball((0.062, 0.045, 0.075), "#9ccf6a", 0.25).move(-0.045, -0.330, 0.225)


# Kev, and his drill.

def kev_body():
    trousers("#4a4f5c", 0.25, "#3d424e")
    for side in (-1, 1):
        before = set(bpy.context.scene.objects)
        ball((0.105, 0.085, 0.165), "#c98a4c", 0.3).move(0, 0.085, 0.055)
        tube([(0, 0.10, -0.01), (0, 0.235, -0.01)], [0.092, 0.088], "#c98a4c", 0.3, sides=20, steps=2, ends="flat")
        box(0.215, 0.050, 0.345, "#3b2c22", 0.2, bevel=0.02).move(0, 0.025, 0.055)
        shift(before, lambda thing: thing.turn(0, side * 10, 0).move(side * 0.140, 0, 0))
    torso("#3c4657")
    vest("#d8f02c")
    lathe([(0.088, 0.975), (0.118, 0.975), (0.124, 1.010), (0.100, 1.020)], "#3c4657", 0.1, KNIT, 28, sharp=80)


def kev_head():
    face("#a86a45", "#9a553a", "#98593a", wide=0.97)
    eyes()
    for side in (-1, 1):
        brow(side, "#1e1512", -0.006)
        # Ear defenders.
        ball((0.055, 0.082, 0.078), "#e23b32", 0.7).move(side * 0.250, 0.190, 0.0)
        lathe([(0.080, 0), (0.084, 0.016), (0.064, 0.030), (0, 0.032)], "#1d2026", 0.4, steps=20).turn(0, 0, -side * 90).move(side * 0.222, 0.190, 0)
    tube([(-0.258, 0.20, 0), (-0.240, 0.36, 0), (-0.13, 0.462, 0), (0, 0.492, 0), (0.13, 0.462, 0), (0.240, 0.36, 0), (0.258, 0.20, 0)], 0.018, "#1d2026", 0.4, sides=10)
    # A beanie.
    lathe([(0.226, 0.285), (0.244, 0.300), (0.244, 0.335), (0.214, 0.395), (0.13, 0.450), (0, 0.466)], "#2f9bd0", 0.1, KNIT, 34, sharp=80).size(1, 1, 0.97)
    lathe([(0.222, 0.262), (0.250, 0.262), (0.258, 0.290), (0.252, 0.322), (0.230, 0.326)], "#1f7fb3", 0.1, KNIT, 34, sharp=80).size(1, 1, 0.97)
    # Concentrating.
    ball((0.026, 0.030, 0.014), "#5e231c", 0.3).move(0, 0.076, 0.202)
    ball((0.019, 0.013, 0.012), "#e2655c", 0.4).move(0, 0.064, 0.210)


def kev_arms():
    for side in (-1, 1):
        x = side * 0.185
        tube([(side * 0.205, 0.0, -0.01), (side * 0.318, -0.110, 0.05), (side * 0.290, -0.200, 0.190), (x, -0.215, 0.345)], [0.088, 0.086, 0.078, 0.068], "#3c4657", 0.1, KNIT, sides=18)
        ball((0.082, 0.078, 0.082), "#e9b54a", 0.25).move(x, -0.215, 0.385)
        for n in range(4):
            tube([(x + (n - 1.5) * 0.034, -0.160, 0.400), (x + (n - 1.5) * 0.034, -0.190, 0.465), (x + (n - 1.5) * 0.034, -0.250, 0.440)], 0.020, "#e9b54a", 0.25, sides=10, steps=3)


PEOPLE = {
    "you_body": (you_body,), "you_head": (you_head,), "you_hat": (you_hat,), "you_arms": (arms, "#f5efe0", "#2f6fb5", "#d9964a"),
    "dave_body": (dave_body,), "dave_head": (dave_head,), "dave_arms": (arms, "#f0a184", "#f0a184", "#f0a184", PLAIN),
    "eyes": (eyes,),
    "nan_body": (nan_body,), "nan_head": (nan_head,), "nan_arm": (nan_arm,), "nan_other": (nan_other,),
    "kev_body": (kev_body,), "kev_head": (kev_head,), "kev_arms": (kev_arms,),
}


def make(into, only=()):
    for name, (build, *rest) in PEOPLE.items():
        if not only or name in only:
            fresh()
            build(*rest)
            into.add(name, 0.3, 0 if name.endswith("body") else None, keep=0.6)
