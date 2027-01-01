"""Things to find below a hundred metres, where there's no good reason for any of it."""
from finds_top import BRASS, DARK, GOLD, INK, OAK, PAPER, PINE, TIN, boot, dial, gnome
from kit import *


def daves_bucket():
    lathe([(0, -0.17), (0.115, -0.17), (0.125, -0.16), (0.172, 0.105), (0.186, 0.115), (0.184, 0.130), (0.166, 0.120), (0.12, -0.13), (0, -0.14)], "#8a5cc4", 0.9, steps=32, sharp=60)
    for y, r in ((-0.09, 0.139), (0.055, 0.165)):
        ring(r, 0.006, "#6a41a0", 0.8, steps=32, sides=8).move(0, y, 0)
    tube([(-0.182, 0.10, 0), (-0.17, 0.20, 0), (-0.09, 0.285, 0), (0, 0.310, 0), (0.09, 0.285, 0), (0.17, 0.20, 0), (0.182, 0.10, 0)], 0.007, TIN, 0.9, METAL, sides=8)
    tube([(-0.05, 0.303, 0), (0, 0.311, 0), (0.05, 0.303, 0)], 0.016, OAK, 0.5, WOOD)
    # The name goes round the front.
    name = words("DAVE", 0.115, 0.02, "#ffe9a8", 0.7)
    name._bake()
    for v in name.it.data.vertices:
        a, y = v.co.x / 0.155, v.co.y - 0.020
        r = 0.1515 + (y + 0.02) * 0.17 + v.co.z * 0.5 + 0.004
        v.co = (r * math.sin(a), y, r * math.cos(a))


def door():
    green = "#1f6d57"
    for s in (-1, 1):
        box(0.045, 0.80, 0.085, PAPER, 0.7, bevel=0.008).move(s * 0.205, 0, 0)
    box(0.455, 0.050, 0.085, PAPER, 0.7, bevel=0.008).move(0, 0.420, 0)
    box(0.455, 0.030, 0.12, "#b9b2a6", 0.4, bevel=0.006).move(0, -0.405, 0.01)
    box(0.365, 0.785, 0.045, green, 0.9, bevel=0.005)
    for s in (-1, 1):
        for y, h in ((-0.215, 0.24), (0.10, 0.26)):
            plate(rounded(0.125, h, 0.006), 0.020, "#2c8a70", 0.9, bevel=0.007).move(s * 0.080, y, 0.020)
    plate([(0.140 * math.cos(a), 0.275 + 0.095 * math.sin(a)) for a in np.linspace(0, math.pi, 16)], 0.018, "#ffe7a0", 1.0, GLOW, 0.004).move(0, 0, 0.022)
    for a in (45, 90, 135):
        rod((0, 0.277, 0.034), (0.138 * math.cos(math.radians(a)), 0.277 + 0.094 * math.sin(math.radians(a)), 0.034), 0.005, green, 0.9, sides=6)
    ball(0.024, BRASS, 1.0, METAL, 14).move(0.145, -0.05, 0.045)
    box(0.095, 0.020, 0.012, BRASS, 1.0, METAL, 0.004).move(0, -0.060, 0.026)
    words("7A", 0.075, 0.012, BRASS, 1.0, METAL).move(0, 0.235, 0.034)


def oar():
    tube([(0, -0.16, 0), (0, 0.42, 0)], [0.018, 0.020], PINE, 0.5, WOOD, steps=1)
    plate([(-0.022, -0.12), (-0.066, -0.22), (-0.070, -0.40), (-0.045, -0.44), (0.045, -0.44), (0.070, -0.40), (0.066, -0.22), (0.022, -0.12)], 0.024, "#e4572e", 0.7, bevel=0.009)
    box(0.143, 0.045, 0.026, PAPER, 0.7, bevel=0.009).move(0, -0.335, 0)
    lathe([(0.022, 0.33), (0.026, 0.34), (0.026, 0.43), (0.018, 0.44), (0, 0.44)], "#3a2b22", 0.3, smooth=1)


def bottle():
    lathe([(0, -0.20), (0.075, -0.20), (0.084, -0.18), (0.084, 0.02), (0.060, 0.085), (0.030, 0.125), (0.028, 0.19), (0.036, 0.195), (0.036, 0.215), (0, 0.215)], "#5fc39a", 1.0, sharp=70)
    tube([(0.0, -0.13, 0.076), (0.0, 0.0, 0.076)], 0.034, "#fff3cf", 0.3, sides=14, steps=1, ends="flat")
    ring(0.035, 0.007, "#e23b3b", 0.6, steps=18, sides=8).move(0, -0.065, 0.076)
    rod((0, 0.19, 0), (0, 0.245, 0), 0.027, "#d8a65c", 0.2)
    for n in range(4):
        ball((0.011, 0.006, 0.011), "#ffffff", 0.7, steps=8).move(0.06 - n * 0.03, -0.17 + n * 0.02, 0.060)


def diver():
    copper = "#d17a3c"
    ball((0.185, 0.180, 0.180), copper, 1.0, METAL, 32).move(0, 0.045, 0)
    lathe([(0, -0.215), (0.225, -0.215), (0.230, -0.195), (0.170, -0.130), (0.140, -0.095), (0, -0.09)], copper, 1.0, METAL, 32, 2, 50).size(1, 1, 0.8)
    for y in (0.0,):
        ring(0.082, 0.020, BRASS, 1.0, METAL, 28, 10).turn(90, 0, 0).move(0, 0.05, 0.158)
        ball((0.078, 0.078, 0.022), "#1f4b63", 1.0, steps=20).move(0, 0.05, 0.158)
    for n in (-1, 0, 1):
        rod((n * 0.036, -0.02, 0.182), (n * 0.036, 0.12, 0.182), 0.005, BRASS, 1.0, METAL, 6)
    for s in (-1, 1):
        ring(0.050, 0.014, BRASS, 1.0, METAL, 20, 8).turn(0, 0, 90).move(s * 0.170, 0.065, 0.02)
        ball((0.014, 0.046, 0.046), "#1f4b63", 1.0).move(s * 0.170, 0.065, 0.02)
        for t in range(3):
            ball(0.012, BRASS, 1.0, METAL, 8).move(s * (0.06 + t * 0.06), -0.170 + t * 0.006, 0.165 - t * 0.045)
    rod((0, 0.21, 0), (0, 0.27, 0), 0.026, BRASS, 1.0, METAL)


def grandfather():
    wood = "#8a4526"
    box(0.27, 0.16, 0.18, wood, 0.8, WOOD, 0.012).move(0, -0.43, 0)
    box(0.20, 0.46, 0.13, wood, 0.8, WOOD, 0.010).move(0, -0.13, 0)
    box(0.28, 0.27, 0.18, wood, 0.8, WOOD, 0.014).move(0, 0.225, 0)
    plate([(-0.15, 0.36), (0.15, 0.36), (0.13, 0.40), (0.05, 0.41), (0, 0.47), (-0.05, 0.41), (-0.13, 0.40)], 0.19, wood, 0.8, WOOD, 0.012)
    ball(0.024, BRASS, 1.0, METAL, 12).move(0, 0.485, 0)
    dial(0.108, 0.092, 4, 20, "#fff2cc")
    ring(0.112, 0.010, BRASS, 1.0, METAL, 28, 8).turn(90, 0, 0).move(0, 0, 0.094)
    for it in list(bpy.context.scene.objects)[-17:]:
        it.data.transform(Matrix.Translation((0, 0.225, 0)))
    plate(rounded(0.115, 0.33, 0.02), 0.012, "#2a1712", 1.0, bevel=0.004).move(0, -0.13, 0.064)
    rod((0.0, 0.01, 0.074), (0.020, -0.20, 0.074), 0.005, BRASS, 1.0, METAL, 8)
    ball((0.036, 0.036, 0.010), BRASS, 1.0, METAL, 16).move(0.022, -0.215, 0.078)


def piano():
    black = "#262330"
    box(0.70, 0.46, 0.17, black, 1.0, bevel=0.014).move(0, 0.03, -0.04)
    box(0.74, 0.028, 0.20, black, 1.0, bevel=0.008).move(0, 0.270, -0.04)
    box(0.70, 0.050, 0.17, black, 1.0, bevel=0.010).move(0, -0.045, 0.110)
    box(0.63, 0.018, 0.10, "#fffdf4", 1.0, bevel=0.004).move(0, -0.013, 0.135)
    for n in range(17):
        x = -0.297 + n * 0.037
        box(0.003, 0.004, 0.10, "#8a8790", 0.2).move(x, -0.004, 0.135)
        if n % 7 not in (2, 6):
            box(0.018, 0.020, 0.060, INK, 1.0, bevel=0.003).move(x + 0.0015, 0.004, 0.115)
    for s in (-1, 1):
        box(0.045, 0.24, 0.045, black, 1.0, bevel=0.010).move(s * 0.32, -0.175, 0.165)
        box(0.060, 0.10, 0.012, BRASS, 1.0, METAL, 0.003).move(s * 0.22, 0.12, 0.050)
        rod((s * 0.22, 0.13, 0.055), (s * 0.22, 0.20, 0.080), 0.012, PAPER, 0.7)
        ball((0.010, 0.020, 0.010), "#ffb52e", 1.0, GLOW, 8).move(s * 0.22, 0.218, 0.080)
    plate(rounded(0.24, 0.15, 0.004), 0.008, PAPER, 0.4).turn(-10, 0, 0).move(0, 0.105, 0.065)
    for n in range(4):
        box(0.20, 0.004, 0.004, INK, 0.2).move(0, 0.065 + n * 0.028, 0.074 - n * 0.004)


def bust():
    stone = "#e9eeea"
    lathe([(0, -0.27), (0.120, -0.27), (0.125, -0.245), (0.090, -0.225), (0.075, -0.195), (0.10, -0.175), (0, -0.17)], "#b9c6c2", 0.7, smooth=1, sharp=50)
    body = ball((0.180, 0.095, 0.095), stone, 0.7).move(0, -0.105, 0)
    body.join(ball((0.062, 0.09, 0.062), stone).move(0, -0.02, 0), ball((0.108, 0.125, 0.112), stone).move(0, 0.115, 0), ball((0.030, 0.028, 0.034), stone).move(0, 0.100, 0.115), ball((0.080, 0.026, 0.03), stone).move(0, 0.060, 0.100), ball((0.124, 0.030, 0.128), stone).move(0, 0.165, 0), ball((0.110, 0.080, 0.112), stone).move(0, 0.200, 0), ball((0.036, 0.036, 0.036), stone).move(0, 0.290, 0), ball((0.02, 0.035, 0.026), stone).move(0.108, 0.11, 0), ball((0.02, 0.035, 0.026), stone).move(-0.108, 0.11, 0))
    body.melt(0.010, 3).fewer(0.30)
    for s in (-1, 1):
        ball((0.016, 0.020, 0.008), "#aebbb7", 0.5, steps=10).move(s * 0.042, 0.120, 0.103)


def right_boot():
    boot(1)


def crystal():
    rng = np.random.default_rng(12)
    lumpy((0.20, 0.07, 0.13), "#6a6f8a", 3, 0.3, 2, 0.3, facets=True).move(0, -0.19, 0)
    for x, z, h, r, tip, tone in ((0, 0, 0.42, 0.080, 0, "#58d6e8"), (-0.10, 0.03, 0.27, 0.056, 24, "#7fe6e0"), (0.105, 0.02, 0.30, 0.060, -22, "#3fb4e0"), (0.05, 0.075, 0.19, 0.044, -10, "#a5f0ea"), (-0.045, 0.075, 0.16, 0.040, 14, "#4cc3e6")):
        lathe([(0, 0), (r * 0.8, 0), (r, h * 0.70), (0, h)], tone, 1.0, steps=6, smooth=0, sharp=10).turn(0, rng.uniform(0, 60), tip).move(x, -0.20, z)


def ice_cream():
    lathe([(0, -0.27), (0.012, -0.262), (0.075, -0.02), (0.082, 0.0), (0, 0.0)], "#dc9a4b", 0.5, smooth=0, sharp=60)
    for n in range(10):
        a = math.tau * n / 10
        for turn in (1, -1):
            tube([((0.013 + 0.064 * t) * math.sin(a + turn * t * 1.5) * 1.03, -0.26 + 0.245 * t, (0.013 + 0.064 * t) * math.cos(a + turn * t * 1.5) * 1.03) for t in np.linspace(0, 1, 7)], 0.0035, "#b8752c", 0.4, sides=5, steps=1)
    path = []
    for t in np.linspace(0, 1, 34):
        r = 0.072 * (1 - t) ** 0.8
        path.append((r * math.sin(t * 19), 0.015 + 0.185 * t, r * math.cos(t * 19)))
    tube(path, [0.042, 0.040, 0.034, 0.024, 0.008], "#fffaf0", 0.9, sides=12, steps=1)
    ball((0.060, 0.07, 0.060), "#fffaf0", 0.9).move(0, 0.05, 0)
    rng = np.random.default_rng(2)
    for n in range(20):
        a, t = rng.uniform(0, math.tau), rng.uniform(0.05, 0.7)
        r = 0.072 * (1 - t) ** 0.8 + 0.038
        rod((-0.010, 0, 0), (0.010, 0, 0), 0.004, ["#e23b57", "#3fa7e0", "#ffcf3a", "#59c25f"][n % 4], 0.8, sides=6, ends="round").turn(0, 0, rng.uniform(0, 180)).move(0, 0.03 + 0.185 * t, r).turn(0, math.degrees(a), 0)


def golden_gnome():
    gnome("#ffd447", "#f2b52a", "#ffe58c", "#e0a01e")
    for it in bpy.context.scene.objects:
        it["gloss"], it["kind"] = 1.0, METAL


def disco():
    rows = 12
    r = 0.165
    for n in range(rows):
        a = math.pi * (n + 0.5) / rows
        count = max(5, int(2 * rows * math.sin(a)))
        for m in range(count):
            tone = ["#dfe9f2", "#b9cfe4", "#f7fbff", "#cbb8ec", "#f3c3dd", "#a9e2ee"][(n * 5 + m * 7 + (n * m) % 3) % 6]
            box(math.tau * r * math.sin(a) / count * 0.92, math.pi * r / rows * 0.90, 0.012, tone, 1.0, METAL).move(0, 0, r - 0.002).turn(math.degrees(a) - 90, 0, 0).turn(0, 360 * (m + n % 2 * 0.5) / count, 0)
    ball(r * 0.985, "#5d6674", 0.8, METAL, 28)
    rod((0, r - 0.01, 0), (0, r + 0.03, 0), 0.026, TIN, 1.0, METAL)
    tube([(0, r + 0.03, 0), (0, r + 0.12, 0)], 0.005, TIN, 0.9, METAL, steps=1)


def crown():
    lathe([(0.150, -0.10), (0.166, -0.10), (0.170, -0.085), (0.170, -0.050), (0.164, -0.035), (0.150, -0.035)], GOLD, 1.0, METAL, 36, 1, 50)
    for n in range(8):
        turn = 45 * n
        tall = 0.16 if n % 2 == 0 else 0.10
        plate([(-0.052, -0.04), (0, tall), (0.052, -0.04)], 0.014, GOLD, 1.0, METAL, 0.004).move(0, 0, 0.158).turn(0, turn, 0)
        ball(0.020 if n % 2 == 0 else 0.015, "#fff6e2" if n % 2 else GOLD, 1.0, METAL if n % 2 == 0 else PLAIN, 12).move(0, tall + 0.010, 0.158).turn(0, turn, 0)
        ball((0.020, 0.016, 0.010), ["#d42a4a", "#2f8fe0", "#37b56a", "#d42a4a"][n % 4], 1.0, steps=12).move(0, -0.068, 0.170).turn(0, turn, 0)
    ball((0.140, 0.115, 0.140), "#8a2440", 0.2).move(0, -0.02, 0)


def robot():
    tin, red = "#8fd0d6", "#e4572e"
    box(0.21, 0.19, 0.14, tin, 0.9, METAL, 0.022).move(0, -0.03, 0)
    box(0.165, 0.125, 0.125, tin, 0.9, METAL, 0.022).move(0, 0.150, 0)
    for s in (-1, 1):
        ball((0.030, 0.030, 0.016), "#ffe48a", 1.0, GLOW, 16).move(s * 0.040, 0.162, 0.062)
        ball((0.011, 0.011, 0.008), INK, 0.8, steps=8).move(s * 0.040 + 0.004, 0.160, 0.077)
        tube([(s * 0.110, 0.02, 0), (s * 0.165, -0.01, 0.01), (s * 0.160, -0.085, 0.04)], 0.017, "#6d7a86", 0.8, METAL, sides=10)
        ring(0.022, 0.011, red, 0.8, steps=14, sides=8).turn(70, 0, 0).move(s * 0.160, -0.110, 0.050)
        rod((s * 0.055, -0.12, 0), (s * 0.055, -0.20, 0), 0.022, "#6d7a86", 0.8, METAL)
        box(0.080, 0.045, 0.110, red, 0.8, bevel=0.014).move(s * 0.055, -0.215, 0.015)
        rod((s * 0.082, 0.150, 0), (s * 0.105, 0.150, 0), 0.020, red, 0.8)
    box(0.085, 0.012, 0.008, INK, 0.5).move(0, 0.115, 0.064)
    plate(rounded(0.13, 0.085, 0.01), 0.010, PAPER, 0.8, bevel=0.003).move(0, -0.015, 0.071)
    for n, tone in enumerate(("#e23b3b", "#ffcf3a", "#59c25f")):
        ball((0.012, 0.012, 0.008), tone, 1.0, GLOW, 10).move(-0.038 + n * 0.038, -0.005, 0.078)
    box(0.09, 0.010, 0.006, red, 0.8).move(0, -0.035, 0.078)
    rod((0, 0.21, 0), (0, 0.255, 0), 0.006, TIN, 0.9, METAL, 8)
    ball(0.016, red, 1.0, GLOW, 12).move(0, 0.265, 0)


def saucer():
    lathe([(0, -0.085), (0.10, -0.080), (0.27, -0.020), (0.335, 0.012), (0.330, 0.028), (0.22, 0.060), (0.13, 0.080), (0, 0.082)], "#c4d0da", 1.0, METAL, 40, 3, 60)
    ball((0.125, 0.115, 0.125), "#9be8d2", 1.0, steps=28).move(0, 0.080, 0)
    ball((0.036, 0.046, 0.036), "#5fbf5a", 0.7).move(0, 0.115, 0.095)
    for s in (-1, 1):
        ball((0.010, 0.016, 0.008), INK, 1.0, steps=8).move(s * 0.015, 0.120, 0.128)
    for n in range(12):
        ball((0.018, 0.018, 0.018), ["#ffcf3a", "#ff6a4a", "#6fe3ff"][n % 3], 1.0, GLOW, 10).move(0, 0.014, 0.315).turn(0, n * 30, 0)
    for n in range(3):
        tube([(0.10, -0.07, 0), (0.15, -0.15, 0)], [0.013, 0.010], TIN, 0.9, METAL, steps=1).turn(0, 90 + n * 120, 0)
        ball((0.030, 0.012, 0.030), TIN, 0.9, METAL, 10).move(0.155, -0.158, 0).turn(0, 90 + n * 120, 0)
    box(0.060, 0.085, 0.006, "#ffd23c", 0.6, bevel=0.002).turn(-55, 0, 6).move(0.12, 0.060, 0.17)


ALL = [daves_bucket, door, oar, bottle, diver, grandfather, piano, bust, right_boot, crystal, ice_cream, golden_gnome, disco, crown, robot, saucer]
