"""The man, Dave, and what they carry. Each is a set of parts, put together and moved by game/man/man.gd.

python people.py
"""
from kit import *

SKIN, PINK = "#f2b58d", "#e58a70"


def part(name, make, *rest, **how):
    fresh()
    make(*rest)
    print(name, pack(name, **how))


def head(who):
    """His middle is at the chin. Looks along z."""
    dave = who == "dave"
    skin = "#eeb08c" if dave else SKIN
    lathe([(0, 0.0), (0.09, 0.004), (0.160, 0.04), (0.200, 0.11), (0.212, 0.19), (0.200, 0.28), (0.15, 0.35), (0, 0.385)], skin, 0.3, sharp=80).size(1.0, 1.0, 0.95)
    for side in (-1, 1):
        ball((0.030, 0.050, 0.038), skin, 0.3).move(side * 0.212, 0.17, -0.01)
        ball((0.040, 0.029, 0.010), PINK, 0.2).turn(0, side * 35, 0).move(side * 0.114, 0.116, 0.157)
        # Hair showing under the hat.
        tone = "#9b9a98" if dave else "#6b3f22"
        ball((0.045, 0.075, 0.07), tone, 0.2).move(side * 0.192, 0.205, -0.055)
    ball((0.16, 0.09, 0.08), tone, 0.2).move(0, 0.16, -0.145)
    # Nose.
    ball((0.046, 0.041, 0.046), "#e99c78" if not dave else "#e58f74", 0.55).move(0, 0.150, 0.215)
    if dave:
        for side in (-1, 1):
            tube([(0, 0.112, 0.205), (side * 0.045, 0.104, 0.205), (side * 0.095, 0.082, 0.180), (side * 0.128, 0.094, 0.150)], [0.026, 0.030, 0.022, 0.008], tone, 0.2, sides=10)


def eyes():
    """On their own, so he can blink."""
    for side in (-1, 1):
        ball((0.021, 0.031, 0.014), "#23160f", 1.0, steps=16).turn(0, side * 18, 0).move(side * 0.074, 0, 0)
        ball(0.0075, "#ffffff", 0.0, GLOW, 8).move(side * 0.074 - 0.007, 0.012, 0.014)


def brows(who):
    tone = "#8b8a88" if who == "dave" else "#5a341c"
    for side in (-1, 1):
        tube([(side * 0.045, -0.004, 0.010), (side * 0.078, 0.010, 0.004), (side * 0.112, 0.0, -0.012)], [0.009, 0.013, 0.008], tone, 0.2, sides=8)


def mouths():
    fresh()
    tube([(-0.045, 0.012, -0.006), (0, -0.008, 0.006), (0.045, 0.012, -0.006)], 0.0095, "#7a3328", 0.2, sides=8)
    print("mouth_smile", pack("mouth_smile"))
    fresh()
    ball((0.030, 0.027, 0.012), "#5a1f1a", 0.3)
    ball((0.018, 0.010, 0.008), "#d9685c", 0.3).move(0, -0.012, 0.008)
    print("mouth_open", pack("mouth_open"))
    fresh()
    tube([(-0.032, 0.0, -0.002), (0, 0.004, 0.004), (0.032, -0.002, -0.002)], 0.0095, "#7a3328", 0.2, sides=8)
    print("mouth_effort", pack("mouth_effort"))


def hat(wool, turnup, bobble):
    """Sits with its brim at nought."""
    lathe([(0.205, 0.02), (0.222, 0.08), (0.205, 0.17), (0.150, 0.245), (0.07, 0.285), (0, 0.292)], wool, 0.12, KNIT, 32, sharp=80).size(1, 1, 0.97)
    lathe([(0.214, 0.012), (0.232, -0.004), (0.246, 0.030), (0.243, 0.066), (0.226, 0.082), (0.212, 0.070)], turnup, 0.12, KNIT, 32, sharp=80).size(1, 1, 0.97)


def bobble(colour):
    rng = np.random.default_rng(3)
    ball(0.068, colour, 0.1)
    for n in range(46):
        way = Vector(rng.normal(size=3)).normalized()
        ball(0.026, colour, 0.08, steps=8).move(*(way * 0.062))


def body(wool, trim, legs):
    """His middle is between the hips."""
    lathe([(0.0, -0.10), (0.150, -0.09), (0.205, -0.03), (0.212, 0.04)], legs, 0.15, sharp=80).size(1.0, 1, 0.86)
    lathe([(0.228, -0.012), (0.248, 0.02), (0.256, 0.10), (0.254, 0.20), (0.236, 0.32), (0.205, 0.42), (0.150, 0.485), (0.095, 0.505)], wool, 0.1, KNIT, 36, sharp=80).size(1.0, 1, 0.84)
    lathe([(0.224, -0.020), (0.250, -0.026), (0.262, 0.004), (0.258, 0.034), (0.246, 0.040)], trim, 0.1, KNIT, 36, sharp=80).size(1.0, 1, 0.84)
    # Collar.
    lathe([(0.088, 0.485), (0.122, 0.480), (0.132, 0.512), (0.120, 0.542), (0.098, 0.540)], trim, 0.1, KNIT, 28, sharp=80)


def limb(top, bottom, colour, kind, cuff=None):
    """A straight metre hanging down, bent to fit in the game. Its thickness is real."""
    n = 14
    line = [(top + (bottom - top) * (i / n), -i / n) for i in range(n + 1)]
    lathe(list(reversed([(0, top * 0.75), (top * 0.55, top * 0.6), (top * 0.88, top * 0.32)] + line + [(0, -1.0)])), colour, 0.1, kind, 16, 0, 80)
    if cuff:
        lathe([(bottom * 0.9, -1.0), (bottom * 1.20, -0.99), (bottom * 1.22, -0.94), (bottom * 1.16, -0.90), (bottom * 0.9, -0.90)], cuff, 0.1, kind, 16, 1, 80)


def hand(skin):
    """A fist, with a thumb, round something running along x."""
    ball((0.062, 0.060, 0.060), skin, 0.3, steps=18)
    for n in range(4):
        tube([(-0.036 + n * 0.024, 0.030, 0.034), (-0.036 + n * 0.024, 0.010, 0.058), (-0.036 + n * 0.024, -0.026, 0.046)], 0.0155, skin, 0.3, sides=8, steps=3)
    tube([(-0.045, 0.030, 0.015), (-0.030, 0.050, 0.036), (0.0, 0.048, 0.052)], 0.018, skin, 0.3, sides=8, steps=3)


def welly(colour, sole, band):
    """The ankle end of the leg goes in the top. Toes along z, and the sole is at nought."""
    lathe([(0.0, 0.05), (0.082, 0.05), (0.088, 0.14), (0.092, 0.24), (0.104, 0.335), (0.103, 0.345), (0.092, 0.34), (0.084, 0.25), (0, 0.24)], colour, 0.85, steps=24, sharp=60)
    lathe([(0.100, 0.300), (0.112, 0.304), (0.113, 0.336), (0.101, 0.342)], band, 0.8, steps=24, smooth=1, sharp=60)
    foot = lathe([(0.0, 0.028), (0.082, 0.030), (0.092, 0.06), (0.086, 0.105), (0.055, 0.145), (0.0, 0.155)], colour, 0.85, steps=24, sharp=80)
    foot.size(1.02, 0.92, 1.0).move(0, 0, 0.115)
    tube([(0, 0.082, -0.01), (0, 0.080, 0.11)], [0.080, 0.080], colour, 0.85, sides=20, steps=3)
    bottom = [(0.092 * (0.9 if z < 0.05 else 1) * math.sin(a), z + 0.092 * math.cos(a)) for z, span in ((0.118, (-90, 90)), (-0.012, (90, 270))) for a in [math.radians(span[0] + (span[1] - span[0]) * i / 12) for i in range(13)]]
    plate(bottom, 0.040, sole, 0.4, bevel=0.012).turn(90, 0, 0).move(0, 0.020, 0)


def spade(level):
    """Stands on its point at nought, with the handle straight up y. Better ones look better."""
    blade, shaft, grip = [("#cfd6da", "#c98a4c", "#c98a4c"), ("#dfe5e8", "#b5713a", "#c7372f"), ("#f2c84b", "#8a5230", "#2f6fb5"), ("#8fe3e6", "#5d3c2a", "#7a4fb0")][level]
    outline = [(-0.100, 0.255), (-0.106, 0.12), (-0.088, 0.045), (-0.045, 0.008), (0, -0.004), (0.045, 0.008), (0.088, 0.045), (0.106, 0.12), (0.100, 0.255), (0.05, 0.272), (-0.05, 0.272)]
    made = plate(outline, 0.016, blade, 0.9, METAL, 0.005, 2)
    # Dish it a little.
    made._bake()
    for v in made.it.data.vertices:
        v.co.z += -0.035 * (1 - (v.co.x / 0.11) ** 2) + 0.03 * ((v.co.y - 0.12) / 0.14) ** 2
    for side in (-1, 1):
        rod((side * 0.030, 0.262, -0.004), (side * 0.098, 0.262, 0.014), 0.009, blade, 0.9, METAL, ends="round")
    tube([(0, 0.12, -0.022), (0, 0.24, -0.006), (0, 0.36, 0)], [0.012, 0.026, 0.023], blade, 0.9, METAL, sides=14)
    tube([(0, 0.34, 0), (0, 0.6, 0.004), (0, 0.90, 0)], [0.0175, 0.019, 0.0175], shaft, 0.4, WOOD, sides=14)
    for side in (-1, 1):
        tube([(0, 0.885, 0), (side * 0.035, 0.915, 0), (side * 0.058, 0.975, 0)], [0.016, 0.0135, 0.0125], shaft, 0.4, WOOD, sides=10)
    rod((-0.070, 0.978, 0), (0.070, 0.978, 0), 0.0195, grip, 0.5, ends="round")


def bucket(level):
    """Stands on nought. The handle's on its own."""
    tin, stripe = [("#c4ccd1", None), ("#c4ccd1", "#3f7fc4"), ("#e8b23c", "#b5413a"), ("#c98ad8", "#fff1d6")][level]
    lathe([(0, 0.012), (0.118, 0.010), (0.128, 0.0), (0.134, 0.012), (0.150, 0.12), (0.172, 0.262), (0.184, 0.272), (0.188, 0.284), (0.178, 0.292), (0.166, 0.282), (0.145, 0.13), (0.124, 0.03), (0, 0.028)], tin, 0.9, METAL, 32, 2, 50)
    for y, r in ((0.085, 0.148), (0.205, 0.1665)):
        ring(r - 0.003, 0.0055, stripe or "#aab4ba", 0.8, METAL if not stripe else PLAIN, 32, 8).move(0, y, 0)
    if stripe:
        lathe([(0.150, 0.110), (0.1705, 0.182)], stripe, 0.6, steps=32, smooth=0).size(1.012, 1, 1.012)
    for side in (-1, 1):
        rod((side * 0.172, 0.262, 0), (side * 0.200, 0.262, 0), 0.017, tin, 0.9, METAL, ends="round")


def handle():
    """Hangs from nought, up to its top."""
    tube([(-0.192, 0, 0), (-0.178, 0.10, 0), (-0.10, 0.185, 0), (0, 0.212, 0), (0.10, 0.185, 0), (0.178, 0.10, 0), (0.192, 0, 0)], 0.0065, "#9aa4aa", 0.8, METAL, sides=8)
    tube([(-0.05, 0.205, 0), (0, 0.212, 0), (0.05, 0.205, 0)], 0.015, "#c98a4c", 0.4, WOOD, sides=10)


def heap():
    """A mound of earth for the bucket and the barrow, painted by the game. One metre wide at nought."""
    made = lathe([(0.5, -0.05), (0.47, 0.03), (0.36, 0.14), (0.20, 0.22), (0, 0.25)], "#ffffff", 0.05, steps=24, sharp=80)
    rng = np.random.default_rng(6)
    for _ in range(26):
        a, r = rng.uniform(0, math.tau), rng.uniform(0, 0.42)
        lumpy(rng.uniform(0.04, 0.085), "#ffffff", rng.integers(999), 0.25, 1, 0.05).move(r * math.cos(a), 0.235 - r * r * 1.0, r * math.sin(a))
    return made


def headlamp(level):
    """The lamp on the front of his hat, on a strap."""
    case, strap = [("#e8b23c", "#4a3a30"), ("#d9dfe3", "#2f5b8a"), ("#ff8a3c", "#3a2b52"), ("#8fe3e6", "#5b2350")][level]
    lathe([(0.247, 0.032), (0.256, 0.034), (0.256, 0.062), (0.247, 0.064)], strap, 0.3, steps=36, smooth=0).size(1, 1, 0.97)
    big = 1 + level * 0.14
    rod((0, 0.048, 0.225), (0, 0.048, 0.290), 0.046 * big, case, 0.7, METAL, 20)
    lathe([(0.046 * big, 0), (0.054 * big, 0.002), (0.054 * big, 0.014), (0.043 * big, 0.016)], case, 0.8, METAL, 20, 1).turn(90, 0, 0).move(0, 0.048, 0.284)
    ball((0.042 * big, 0.042 * big, 0.014), "#fff3c4", 1.0, GLOW, 16).move(0, 0.048, 0.292)


def clods():
    for n in range(5):
        fresh()
        lumpy((1, 0.82, 0.92), "#ffffff", 40 + n, 0.42, 2, 0.05, facets=n < 3)
        print("clod", pack(f"clod{n}", 0.8))


def main():
    part("man_head", head, "man")
    part("dave_head", head, "dave")
    part("eyes", eyes)
    part("man_brows", brows, "man")
    part("dave_brows", brows, "dave")
    mouths()
    part("man_hat", hat, "#d9362b", "#ee4a3a", "#fffaf0")
    part("dave_hat", hat, "#2f9560", "#3fae74", "#fff0b8")
    part("man_bobble", bobble, "#fffaf0")
    part("dave_bobble", bobble, "#fff0b8")
    part("man_body", body, "#f7b718", "#e09c08", "#2d4374")
    part("dave_body", body, "#7a4bb5", "#653a9c", "#5b4636")
    part("man_arm", limb, 0.082, 0.062, "#f7b718", KNIT, "#e09c08")
    part("dave_arm", limb, 0.082, 0.062, "#7a4bb5", KNIT, "#653a9c")
    part("man_leg", limb, 0.108, 0.080, "#2d4374", PLAIN)
    part("dave_leg", limb, 0.108, 0.080, "#5b4636", PLAIN)
    part("man_hand", hand, SKIN)
    part("dave_hand", hand, "#eeb08c")
    part("man_welly", welly, "#2f9e4a", "#1d5f31", "#57c06d")
    part("dave_welly", welly, "#3a3f4a", "#23262d", "#c94f3f")
    for level in range(4):
        part(f"spade{level}", spade, level)
        part(f"bucket{level}", bucket, level)
        part(f"headlamp{level}", headlamp, level)
    part("bucket_handle", handle)
    part("heap", heap)
    clods()


if __name__ == "__main__":
    main()
