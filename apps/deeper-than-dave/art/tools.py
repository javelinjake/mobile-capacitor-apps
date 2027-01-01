"""What he digs with, worst first: python tools.py. Each has its business end at nought and its handle straight up y,
apart from the pickaxe, whose handle starts at nought with the head across it.

They're all a good bit bigger than life, or you'd never see the toothpick."""
import math

from kit import KNIT, METAL, PLAIN, WOOD, ball, box, fresh, lathe, lumpy, pack, plate, ring, rod, rounded, tube

STEEL, PALE = "#cfd6da", "#eac892"


def dish(thing, wide, deep, high=0.0, tall=1.0):
    """Hollow a flat plate out towards you."""
    thing._bake()
    for v in thing.it.data.vertices:
        across, up = v.co.x / wide, (v.co.y - high) / tall
        v.co.z -= deep * max(0.0, 1 - across * across - up * up)
    return thing


def smooth(outline, times=2):
    """Take the corners off."""
    for _ in range(times):
        made = []
        for n, (x, y) in enumerate(outline):
            u, v = outline[(n + 1) % len(outline)]
            made += [(x * 0.75 + u * 0.25, y * 0.75 + v * 0.25), (x * 0.25 + u * 0.75, y * 0.25 + v * 0.75)]
        outline = made
    return outline


def handle(low, high, colour, thick=0.018):
    tube([(0, low, 0), (0, (low + high) / 2, 0.004), (0, high, 0)], [thick, thick * 1.12, thick], colour, 0.4, WOOD, sides=14)


def d_grip(high, colour, grip):
    """The end of a proper spade."""
    for side in (-1, 1):
        tube([(0, high - 0.093, 0), (side * 0.035, high - 0.063, 0), (side * 0.058, high - 0.003, 0)], [0.016, 0.0135, 0.0125], colour, 0.4, WOOD, sides=10)
    rod((-0.070, high, 0), (0.070, high, 0), 0.0195, grip, 0.5, ends="round")


def toothpick():
    lathe([(0.0, 0.0), (0.007, 0.03), (0.0165, 0.10), (0.019, 0.20), (0.019, 0.46), (0.0165, 0.53), (0.0, 0.60)], PALE, 0.35, WOOD, 14, 2)
    # With a paper frill on it, from somebody's sandwich.
    for n, colour in enumerate(("#e23b32", "#fff6ea", "#e23b32")):
        y = 0.485 + n * 0.030
        for k in range(16):
            a = math.tau * k / 16 + n * 0.2
            tube([(0, y, 0), (0.032 * math.sin(a), y + 0.014, 0.032 * math.cos(a)), (0.056 * math.sin(a), y + 0.004, 0.056 * math.cos(a))], [0.008, 0.0075, 0.005], colour, 0.15, sides=6, steps=2)


def teaspoon():
    outline = [(0.066 * math.sin(a) * (1 - 0.16 * math.cos(a)), 0.095 - 0.095 * math.cos(a)) for a in (math.tau * n / 36 for n in range(36))]
    dish(plate(outline, 0.012, STEEL, 0.95, METAL, 0.004, 2), 0.066, 0.034, 0.095, 0.095)
    tube([(0, 0.175, 0.001), (0, 0.24, 0.018), (0, 0.38, 0.008), (0, 0.52, 0)], [0.013, 0.0095, 0.012, 0.019], STEEL, 0.95, METAL, sides=12, flat=0.6)
    lathe([(0, 0), (0.021, 0.004), (0.021, 0.014), (0, 0.018)], STEEL, 0.95, METAL, 16, 2).size(1, 1, 0.55).move(0, 0.505, 0)
    ball((0.012, 0.012, 0.006), "#e23b32", 0.8, steps=12).move(0, 0.516, 0.011)


def kitchen_fork():
    for n in range(4):
        x = (n - 1.5) * 0.030
        tube([(x, 0.0, 0.010), (x, 0.07, -0.004), (x * 0.98, 0.145, 0.0)], [0.004, 0.0078, 0.0085], STEEL, 0.95, METAL, sides=8)
    neck = [(-0.054, 0.140), (0.054, 0.140), (0.052, 0.185), (0.030, 0.222), (0.013, 0.245), (-0.013, 0.245), (-0.030, 0.222), (-0.052, 0.185)]
    plate(neck, 0.014, STEEL, 0.95, METAL, 0.005, 2)
    tube([(0, 0.235, 0), (0, 0.32, 0.010), (0, 0.40, 0.004)], [0.012, 0.0095, 0.011], STEEL, 0.95, METAL, sides=12)
    lathe([(0, 0.375), (0.014, 0.378), (0.021, 0.41), (0.023, 0.50), (0.025, 0.575), (0.018, 0.600), (0, 0.606)], "#2f6fb5", 0.8, steps=18).size(1, 1, 0.7)
    for y in (0.43, 0.53):
        rod((0, y, 0.008), (0, y, 0.020), 0.006, STEEL, 0.9, METAL, 10)


def ladle():
    # The bowl's hung off the end of the handle, open to the front.
    bowl = lathe([(0.0, -0.102), (0.050, -0.092), (0.090, -0.054), (0.107, -0.004), (0.107, 0.004), (0.100, 0.0), (0.082, -0.050), (0.045, -0.083), (0.0, -0.092)], STEEL, 0.95, METAL, 28, 2, 60)
    bowl.turn(62, 0, 0).move(0, 0.095, 0.0)
    tube([(0, 0.185, -0.045), (0, 0.24, -0.030), (0, 0.40, 0.0), (0, 0.58, 0)], [0.013, 0.012, 0.012, 0.013], STEEL, 0.95, METAL, sides=12)
    lathe([(0, 0.455), (0.016, 0.458), (0.021, 0.50), (0.021, 0.62), (0.014, 0.65), (0, 0.654)], "#b5413a", 0.8, steps=18)
    ring(0.018, 0.006, STEEL, 0.9, METAL, 18, 8).turn(90, 0, 0).move(0, 0.670, 0)


def trowel():
    outline = [(0, 0), (0.030, 0.028), (0.058, 0.075), (0.074, 0.14), (0.072, 0.200), (0.052, 0.226), (0, 0.236), (-0.052, 0.226), (-0.072, 0.200), (-0.074, 0.14), (-0.058, 0.075), (-0.030, 0.028)]
    dish(plate(smooth(outline), 0.012, STEEL, 0.95, METAL, 0.004, 2), 0.075, 0.030, 0.12, 0.13)
    tube([(0, 0.16, -0.026), (0, 0.235, -0.018), (0, 0.275, 0.004), (0, 0.33, 0)], [0.011, 0.014, 0.014, 0.015], STEEL, 0.9, METAL, sides=12)
    lathe([(0, 0.305), (0.018, 0.306), (0.024, 0.33), (0.021, 0.37), (0.026, 0.42), (0.025, 0.47), (0.015, 0.495), (0, 0.50)], "#3f9b52", 0.6, steps=20)
    lathe([(0.0265, 0.418), (0.0278, 0.424), (0.0265, 0.430)], "#fff1d6", 0.6, steps=20, smooth=0)


def garden_fork():
    for n in range(4):
        x = (n - 1.5) * 0.062
        tube([(x, 0.0, 0.016), (x, 0.13, -0.006), (x, 0.270, 0.0)], [0.004, 0.0105, 0.0125], STEEL, 0.9, METAL, sides=8)
    tube([(-0.100, 0.268, 0), (0, 0.284, 0), (0.100, 0.268, 0)], [0.013, 0.017, 0.013], STEEL, 0.9, METAL, sides=10)
    tube([(0, 0.27, 0), (0, 0.33, 0), (0, 0.42, 0)], [0.020, 0.025, 0.0225], STEEL, 0.9, METAL, sides=14)
    handle(0.40, 0.90, "#c98a4c", 0.0175)
    d_grip(0.978, "#c98a4c", "#3f9b52")


def spade():
    outline = [(-0.104, 0.262), (-0.110, 0.12), (-0.092, 0.045), (-0.047, 0.008), (0, -0.004), (0.047, 0.008), (0.092, 0.045), (0.110, 0.12), (0.104, 0.262), (0.05, 0.280), (-0.05, 0.280)]
    made = plate(outline, 0.016, STEEL, 0.9, METAL, 0.005, 2)
    made._bake()
    for v in made.it.data.vertices:
        v.co.z += -0.035 * (1 - (v.co.x / 0.115) ** 2) + 0.03 * ((v.co.y - 0.12) / 0.14) ** 2
    for side in (-1, 1):
        rod((side * 0.030, 0.270, -0.004), (side * 0.102, 0.270, 0.014), 0.009, STEEL, 0.9, METAL, ends="round")
    tube([(0, 0.12, -0.022), (0, 0.24, -0.006), (0, 0.36, 0)], [0.012, 0.026, 0.023], STEEL, 0.9, METAL, sides=14)
    handle(0.34, 0.90, "#b5713a", 0.0178)
    d_grip(0.978, "#b5713a", "#c7372f")


def pickaxe():
    # Both ends of the head droop a bit. A point on the left, a blade on the right, though he never looks which.
    tube([(-0.335, 0.085, 0), (-0.22, 0.022, 0), (-0.07, -0.010, 0), (0, -0.012, 0)], [0.004, 0.016, 0.026, 0.030], STEEL, 0.9, METAL, sides=12)
    tube([(0.335, 0.085, 0), (0.22, 0.022, 0), (0.07, -0.010, 0), (0, -0.012, 0)], [0.008, 0.018, 0.026, 0.030], STEEL, 0.9, METAL, sides=12)
    box(0.082, 0.078, 0.074, "#8d979d", 0.8, METAL, 0.014).move(0, -0.012, 0)
    tube([(0, -0.055, 0), (0, 0.10, 0), (0, 0.45, 0.006), (0, 0.84, 0)], [0.026, 0.021, 0.0195, 0.024], "#b5713a", 0.4, WOOD, sides=14)
    lathe([(0.0245, 0.66), (0.0265, 0.665), (0.0275, 0.82), (0.0250, 0.835)], "#c7372f", 0.5, steps=16, smooth=0)


def big_shovel():
    outline = [(-0.150, 0.300), (-0.160, 0.14), (-0.150, 0.040), (-0.120, 0.004), (0, -0.006), (0.120, 0.004), (0.150, 0.040), (0.160, 0.14), (0.150, 0.300), (0.07, 0.330), (-0.07, 0.330)]
    made = plate(outline, 0.018, "#ffd45a", 0.7, PLAIN, 0.006, 2)
    made._bake()
    for v in made.it.data.vertices:
        edge = max(0.0, abs(v.co.x) - 0.105) / 0.055
        v.co.z += -0.045 * (1 - (v.co.x / 0.165) ** 2) + 0.045 * edge * edge + 0.03 * max(0.0, (v.co.y - 0.16) / 0.17) ** 2
    tube([(0, 0.14, -0.034), (0, 0.29, -0.012), (0, 0.42, 0)], [0.013, 0.030, 0.0255], "#ffd45a", 0.7, PLAIN, sides=14)
    handle(0.40, 0.92, "#6b4630", 0.0195)
    d_grip(0.985, "#6b4630", "#2f6fb5")


def drill(level):
    """A road drill: a bit, a barrel, and a handle each side. Better ones have more going on."""
    case, trim, bit = [("#f2b01e", "#2b2a30", STEEL), ("#e4572e", "#2b2a30", STEEL), ("#7a4fb0", "#f2c84b", "#8fe3e6")][level]
    lathe([(0, 0), (0.007, 0.004), (0.020, 0.050), (0.0225, 0.11), (0.0225, 0.30), (0, 0.30)], bit, 0.95, METAL, 14, 0, 30)
    for n in range(5 + level):
        ring(0.0235, 0.0058, bit, 0.9, METAL, 16, 6).turn(12, 0, 0).move(0, 0.085 + n * 0.030, 0)
    lathe([(0, 0.275), (0.034, 0.278), (0.042, 0.292), (0.042, 0.335), (0.036, 0.345), (0, 0.345)], trim, 0.6, METAL, 22, 0, 30)
    lathe([(0, 0.335), (0.060, 0.338), (0.070, 0.355), (0.074, 0.42), (0.074, 0.60), (0.066, 0.660), (0.040, 0.690), (0, 0.694)], case, 0.75, steps=28, smooth=2, sharp=50)
    for y in (0.405, 0.585):
        lathe([(0.0750, y - 0.010), (0.0795, y - 0.006), (0.0795, y + 0.006), (0.0750, y + 0.010)], trim, 0.6, steps=28, smooth=0)
    for n in range(4):
        box(0.052, 0.010, 0.012, trim, 0.4, bevel=0.004).move(0, 0.462 + n * 0.024, 0.071)
    # The handles, sprung.
    tube([(-0.175, 0.742, 0), (-0.105, 0.735, 0), (0, 0.712, 0), (0.105, 0.735, 0), (0.175, 0.742, 0)], [0.014, 0.0145, 0.020, 0.0145, 0.014], "#8d979d", 0.8, METAL, sides=12)
    for side in (-1, 1):
        rod((side * 0.090, 0.7355, 0), (side * 0.185, 0.7435, 0), 0.0215, trim, 0.35, ends="round")
    lathe([(0, 0.70), (0.028, 0.702), (0.028, 0.748), (0.020, 0.760), (0, 0.762)], case, 0.75, steps=18, smooth=0, sharp=30)
    if level >= 1:
        for side in ((1,) if level == 1 else (-1, 1)):
            tube([(side * 0.066, 0.52, -0.03), (side * 0.118, 0.54, -0.04), (side * 0.122, 0.64, -0.04)], [0.014, 0.014, 0.016], "#8d979d", 0.9, METAL, sides=10)
    if level == 2:
        ball((0.018, 0.018, 0.010), "#fff3c4", 1.0, 4, 14).move(0, 0.628, 0.068)


ALL = [toothpick, teaspoon, kitchen_fork, ladle, trowel, garden_fork, spade, pickaxe, big_shovel] + [lambda n=n: drill(n) for n in range(3)]

if __name__ == "__main__":
    for n, make in enumerate(ALL):
        fresh()
        make()
        print(f"tool{n}", pack(f"tool{n}", 0.25))
