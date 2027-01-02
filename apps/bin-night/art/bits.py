"""The little things: chicken bones, shoes, washing, lamps, a deckchair and a brick. python bits.py"""
import numpy as np

from kit_small import plain, plant, soft
from shapes import ball, grid, join, lathe, linear, save, tube, turn
from soft import Soft, noise, soft_step
from thing import DARK, PINE, STEEL, Thing


def drumstick():
    """A bit's been left on. That's the point."""
    s = Soft()
    s.cone((-0.02, 0, 0), (0.15, 0, 0), 0.020, 0.016)
    s.ball((0.165, 0.019, 0), (0.024, 0.022, 0.020), melt=0.012).ball((0.165, -0.019, 0), (0.024, 0.022, 0.020), melt=0.012)
    s.ball((-0.075, 0, 0), (0.088, 0.064, 0.060), melt=0.03).ball((-0.02, 0, 0), (0.060, 0.042, 0.040), melt=0.04)
    meat = ("#b8763f", lambda p, n: soft_step(0.036, 0.026, p[:, 0] + noise(p, 3, 0.03) * 0.012))
    crisp = ("#7f4526", lambda p, n: soft_step(0.1, 0.9, noise(p, 5, 0.04)) * soft_step(0.03, 0.02, p[:, 0]) * 0.8)
    t = Thing().add(soft(s, plain("#f6eedd", meat, crisp), 0.008, 900, reach=0.06))
    for skin, shape in t.bits:
        shape.move(0, 0, 0, turn(z=28))
    return t


def shoe(kind, tone, sole="#f2f0ea", extra=None, **how):
    """All eighteen are the same foot, near enough. Nought's the middle of the sole."""
    high, heel, toe, long = how.get("high", 0.0), how.get("heel", 0.0), how.get("toe", 1.0), how.get("long", 1.0)
    s = Soft()
    lift = heel * 0.10
    s.ball((0.10 * long, 0.060 + lift * 0.15, 0), (0.090, 0.050, 0.058 * toe), melt=0.02)
    s.cone((0.06 * long, 0.070 + lift * 0.3, 0), (-0.09 * long, 0.085 + lift, 0), 0.056, 0.052, melt=0.04)
    s.ball((-0.10 * long, 0.075 + lift, 0), (0.055, 0.055, 0.050), melt=0.03)
    if high:
        s.cone((-0.085, 0.10, 0), (-0.095, 0.10 + high, 0), 0.056, 0.062, melt=0.04)
        s.cone((-0.095, 0.07 + high, 0), (-0.098, 0.25 + high, 0), 0.045, 0.049, melt=0.005, cut=True)
    elif kind in ("flipflop", "sandal"):
        pass
    else:
        s.ball((-0.085, 0.165 + lift, 0), (0.080 if kind != "slipper" else 0.060, 0.060, 0.041), melt=0.01, cut=True)
    s.ball((0, -0.5 + 0.018, 0), (2, 0.5, 2), melt=0.004, cut=True)
    t = Thing()
    if kind not in ("flipflop", "sandal"):
        spots = [(c, f) for c, f in (extra or [])]
        t.add(soft(s, plain(tone, *spots), 0.0095, 1500, reach=0.10))
    base = Soft()
    thick = how.get("thick", 0.020)
    base.ball((0.095 * long, thick / 2, 0), (0.100, thick, 0.062 * toe), melt=0.03).ball((-0.10 * long, thick / 2 + lift, 0), (0.062, thick, 0.052), melt=0.03)
    base.cone((0.09 * long, thick / 2, 0), (-0.09 * long, thick / 2 + lift, 0), thick * 0.8, thick * 0.8, melt=0.05)
    if heel:
        base.cone((-0.125 * long, lift + 0.01, 0), (-0.135 * long, 0.0, 0), 0.030, 0.011, melt=0.02)
    base.ball((0, -0.5, 0), (2, 0.5, 2), melt=0.003, cut=True)
    t.add(soft(base, plain(sole), 0.0085, 700, reach=0.08))
    return t


def laces(t, tone, rows=4, lift=0.0):
    for k in range(rows):
        x = 0.085 - k * 0.030
        y = 0.108 + k * 0.011 + lift
        t.ends((x, y - 0.006, -0.027), (x + 0.008, y - 0.006, 0.027), 0.0055, tone, 6)
        t.ends((x + 0.012, y - 0.006, -0.027), (x - 0.004, y - 0.006, 0.027), 0.0055, tone, 6)
    return t


def strap(t, tone, x, y, wide=0.014, up=0.055, half=0.056):
    a = np.linspace(-0.1, np.pi + 0.1, 11)
    path = np.stack([0 * a + x, y + up * np.sin(a), half * np.cos(a)], 1)
    t.add(tube(path, wide, tone, 7))


def shoes():
    fluff = ("#dfe9ff", lambda p, n: soft_step(0.098, 0.112, p[:, 1]))
    made = {}
    for name, tone in (("2", "#4f86e0"), ("36", "#4f86e0")):
        made[name] = shoe("slipper", tone, "#2f4f9a", [fluff], toe=1.05)
        made[name].add(ball(0.030, "#dfe9ff", 12, 9), "paint", 0.10, 0.118, 0)
    made["4"] = shoe("bootee", "#f2b9cf", "#f7dfe8", [("#fdf3f7", lambda p, n: soft_step(0.3, 0.6, np.sin(p[:, 1] * 260)) * 0.5)], high=0.045, long=0.72, toe=0.95)
    for z in (-0.02, 0.02):
        made["4"].add(ball(0.014, "#fdf3f7", 8, 6), "paint", -0.02, 0.135, z)
    made["6"] = shoe("clog", "#58a862", "#3f7f4a", toe=1.2, thick=0.030)
    for x, z in ((0.10, 0.02), (0.10, -0.02), (0.13, 0), (0.07, 0.03), (0.07, -0.03), (0.07, 0)):
        made["6"].add(ball((0.009, 0.006, 0.009), "#2f5f3a", 8, 5), "paint", x, 0.113 - abs(x - 0.07) * 0.14, z)
    mud = ("#6b5140", lambda p, n: soft_step(0.1, 0.5, noise(p, 7, 0.06) + 0.6 - p[:, 1] * 10))
    made["8"] = laces(shoe("boot", "#e6d84a", "#2b2b38", [("#2b2b38", lambda p, n: soft_step(0.25, 0.4, np.sin(p[:, 0] * 70 + p[:, 1] * 40)) * soft_step(0.06, 0.05, np.abs(p[:, 0] + 0.02))), mud]), "#f7f5ee")
    for x in (0.14, 0.08, 0.02, -0.09, -0.13):
        for z in (-0.03, 0.03):
            made["8"].spin([(0, -0.012), (0.008, -0.012), (0.011, 0.01), (0, 0.01)], (x, 0.0, z), "#2b2b38", 8)
    made["10"] = laces(shoe("boot", "#a87b4a", "#3b3540", [("#b9c0cf", lambda p, n: soft_step(0.105, 0.115, p[:, 0]))], high=0.055, toe=1.12, thick=0.030), "#3b3540", 4, 0.006)
    made["12"] = laces(shoe("trainer", "#8f7f8a", "#d9d2c6", [("#5f7a58", lambda p, n: soft_step(0.2, 0.7, noise(p, 9, 0.05)) * 0.7)], high=0.02), "#d9d2c6", 3)
    for skin, shape in plant(3, "#6fae6a", 0.17, 9, 0.5).bits:
        made["12"].add(shape, skin, -0.085, 0.10, 0)
    made["14"] = shoe("wellie", "#3f8f68", "#2a3f3a", [("#2f6f52", lambda p, n: soft_step(0.298, 0.304, p[:, 1])), ("#6b5140", lambda p, n: soft_step(0.3, 0.7, noise(p, 2, 0.07) + 0.5 - p[:, 1] * 7) * 0.8)], high=0.22, toe=1.1)
    made["16"] = shoe("heel", "#d8406f", "#8f2448", heel=1.0, toe=0.85, thick=0.012)
    made["18"] = laces(shoe("trainer", "#eef1fa", "#eef1fa", [("#4f86e0", lambda p, n: soft_step(0.35, 0.5, np.sin(p[:, 0] * 90 - p[:, 1] * 60)) * soft_step(0.05, 0.04, np.abs(p[:, 0] + 0.03)))], thick=0.030), "#4f86e0")
    made["20"] = shoe("flipflop", "#3fb0a0", "#3fb0a0", thick=0.022)
    for z in (-1, 1):
        made["20"].add(tube([(0.115, 0.022, 0), (0.085, 0.060, z * 0.018), (0.02, 0.048, z * 0.046), (-0.02, 0.016, z * 0.050)], 0.008, "#f2e27a", 7))
    duck = [("#f0cf4a", lambda p, n: np.max([np.exp(-((((p[:, 0] - cx) / 0.020) ** 2 + ((p[:, 1] - cy) / 0.016) ** 2) ** 3)) for cx, cy in ((-0.09, 0.22), (-0.10, 0.15), (-0.06, 0.18), (0.08, 0.075), (-0.02, 0.10))], axis=0))]
    made["22"] = shoe("wellie", "#62b3e0", "#3f7fae", duck, high=0.15, long=0.85, toe=1.1)
    made["24"] = shoe("slipper", "#8f86c8", "#6a62a0", [("#c9c4ea", lambda p, n: soft_step(0.1, 0.3, np.sin(p[:, 0] * 110) * np.sin(p[:, 2] * 110)) * 0.6)], toe=1.05)
    made["26"] = laces(shoe("boot", "#7a5f48", "#3a3440", [("#a8485a", lambda p, n: soft_step(0.155, 0.165, p[:, 1]))], high=0.07, toe=1.08, thick=0.032), "#d85a70", 5, 0.008)
    made["28"] = shoe("sandal", "#b98a5a", "#b98a5a", thick=0.022)
    for x, y, up in ((0.095, 0.025, 0.045), (0.045, 0.025, 0.060), (-0.105, 0.025, 0.060)):
        strap(made["28"], "#e6c04a", x, y, 0.010, up, 0.052)
    fin = Soft().block((0.0, 0.014, 0), (0.06, 0.018, 0.09), 0.008)
    for k in range(6):
        u = k / 5
        fin.block((0.06 + u * 0.22, 0.012 + 0.03 * u**2, 0), (0.08, 0.014, 0.10 + 0.09 * u), 0.006, melt=0.02)
    fin.cone((0.04, 0.05, 0), (-0.06, 0.055, 0), 0.050, 0.046, melt=0.03).ball((-0.10, 0.10, 0), (0.07, 0.055, 0.036), melt=0.01, cut=True)
    ribs = ("#2f6f9a", lambda p, n: soft_step(0.4, 0.7, np.cos(p[:, 2] * 110)) * soft_step(0.07, 0.09, p[:, 0]))
    made["30"] = Thing().add(soft(fin, plain("#3f9fc8", ribs), 0.010, 1800, reach=0.10))
    made["32"] = laces(shoe("tap", "#25232f", "#8d93a8", [("#f2f0ea", lambda p, n: soft_step(-0.055, -0.05, p[:, 0]) * soft_step(0.075, 0.07, p[:, 0]))], heel=0.22), "#25232f", 3, 0.014)
    made["34"] = laces(shoe("bowling", "#a83f4a", "#e6d6b8", [("#e6e0d0", lambda p, n: soft_step(0.050, 0.055, p[:, 0])), ("#3f5f9a", lambda p, n: soft_step(-0.075, -0.082, p[:, 0]))]), "#f7f5ee")
    return {f"shoe_{name}": thing.done(0.10, floor=True, dark=0.2) for name, thing in made.items()}


def sheet(wide, high, tone, stripe=None, seed=1):
    """Hanging up. Nought's the line it's on."""
    rng = np.random.default_rng(seed)
    phase = rng.uniform(0, 6)

    def hang(u, v):
        x = (u - 0.5) * wide
        sag = -0.02 * np.cos(u * np.pi * 2)
        z = (0.016 + 0.05 * v) * np.sin(u * wide * 9 + phase + v * 0.8)
        return x * (1 - 0.03 * v), sag - v * high, z

    s = grid(hang, max(6, int(wide * 20)), 12, tone)
    if stripe:
        k = np.sin((s.at[:, 1] if seed % 2 else s.at[:, 0]) * 26) > 0.35
        s.colour[k, :3] = linear(stripe)
    s.uv2[:, 0] = np.clip(-s.at[:, 1] / high, 0, 1)
    t = Thing().add(s, "cloth")
    for x in np.linspace(-wide / 2 + 0.06, wide / 2 - 0.06, max(2, round(wide / 0.5))):
        t.box((0.022, 0.085, 0.03), (x, 0.0, 0), PINE)
    return t


def nappy(seed):
    t = Thing()

    def hang(u, v):
        half = 0.17 * (1 - 0.55 * np.clip((v - 0.25) / 0.75, 0, 1) ** 1.4)
        return (u - 0.5) * 2 * half, -v * 0.34, 0.018 * np.sin(u * 7 + seed)

    s = grid(hang, 8, 9, ("#f7f9ff", "#e3eefb", "#f9ecf3")[seed % 3])
    s.uv2[:, 0] = np.clip(-s.at[:, 1] / 0.34, 0, 1)
    t.add(s, "cloth")
    for x in (-0.14, 0.14):
        t.box((0.022, 0.085, 0.03), (x, 0, 0), ("#d85a70", "#4f86e0", "#e6c04a")[seed % 3])
    return t


def post():
    t = Thing()
    t.ends((0, 0, 0), (0, 1.52, 0), 0.032, STEEL, 10)
    t.ends((0, 1.47, -0.26), (0, 1.47, 0.26), 0.020, STEEL, 8)
    return t


def lamp():
    """Goes on a wall at the back, looking down and out."""
    t = Thing()
    t.box((0.15, 0.20, 0.05), (0, 0, 0.02), DARK, bevel=0.012)
    t.ends((0, 0, 0.03), (0, 0.02, 0.13), 0.022, DARK, 8)
    s = Soft().block((0, 0.05, 0.20), (0.30, 0.20, 0.14), 0.035)
    t.add(soft(s, plain("#3a3f58"), 0.016, 500, reach=0.1), "paint", 0, 0, 0, turn(x=24))
    t.add(ball((0.045, 0.040, 0.045), "#dfe6f5", 12, 8), "paint", 0, -0.115, 0.10)
    t.add(ball(0.020, "#e86a6a", 8, 6), "paint", 0, -0.125, 0.135)
    return t


def lamp_glass():
    return Thing().box((0.25, 0.155, 0.02), (0, 0.022, 0.275), "#fff1c9", bevel=0.01, turned=turn(x=24))


def camera():
    t = Thing()
    s = Soft().block((0, 0, 0.13), (0.15, 0.15, 0.30), 0.03).block((0, 0.085, 0.16), (0.19, 0.025, 0.36), 0.01)
    t.add(soft(s, plain("#dfe3ec"), 0.014, 700, reach=0.1))
    t.add(lathe([(0, 0.0), (0.045, 0.0), (0.058, 0.03), (0.050, 0.035), (0.03, 0.01), (0, 0.012)], "#1b1c2a", 16), "paint", 0, 0, 0.28, turn(x=90))
    t.add(ball(0.013, "#ff5a5a", 8, 6), "paint", 0.05, 0.045, 0.285)
    return t


def pole():
    """For a light that's nowhere near a wall."""
    t = Thing()
    t.ends((0, 0, 0), (0, 3.25, 0), 0.045, DARK, 10)
    t.spin([(0, 0), (0.12, 0), (0.12, 0.03), (0.05, 0.05), (0, 0.05)], (0, 0, 0), DARK, 14)
    return t


def bracket():
    return Thing().box((0.12, 0.18, 0.04), (0, 0, 0.02), DARK, bevel=0.01).ends((0, 0, 0.03), (0, 0.10, 0.20), 0.022, DARK, 8)


def deckchair():
    """Facing along the garden. The cloth hangs between two bars."""
    t = Thing()
    back, front, low = np.array([-0.52, 0.98]), np.array([0.44, 0.40]), 0.0
    for z in (-0.30, 0.30):
        t.ends((0.34, low, z), (back[0], back[1], z), 0.024, PINE, 8)
        t.ends((-0.46, low, z * 0.9), (front[0], front[1], z * 0.9), 0.024, PINE, 8)
        t.ends((-0.46, 0.03, z * 0.9), (-0.30, 0.66, z * 0.95), 0.018, PINE, 8)
    t.ends((back[0], back[1], -0.32), (back[0], back[1], 0.32), 0.024, PINE, 8)
    t.ends((front[0], front[1], -0.30), (front[0], front[1], 0.30), 0.024, PINE, 8)
    t.ends((-0.46, 0.03, -0.30), (-0.46, 0.03, 0.30), 0.020, PINE, 8)

    def sling(u, v):
        x = back[0] + (front[0] - back[0]) * u
        y = back[1] + (front[1] - back[1]) * u - 0.34 * np.sin(np.pi * u**1.15) * (1 - 0.1 * np.abs(v - 0.5))
        return x, y, (v - 0.5) * 0.52

    s = grid(sling, 18, 14, "#f3eee2")
    s.colour[np.sin(s.at[:, 2] * 36) > 0, :3] = linear("#4f86c8")
    t.add(s, "both")
    return t


def can(tone):
    return Thing().add(lathe([(0, -0.055), (0.030, -0.055), (0.033, -0.050), (0.033, 0.045), (0.027, 0.057), (0, 0.055)], tone, 14), "paint", 0, 0.035, 0, turn(z=84, y=20))


def bowl():
    return Thing().add(lathe([(0, 0), (0.15, 0), (0.17, 0.02), (0.145, 0.085), (0.13, 0.085), (0.115, 0.03), (0, 0.025)], "#c8d4ef", 24)).add(lathe([(0, 0.045), (0.118, 0.045)], "#9a6a4a", 20))


def brick():
    t = Thing()
    t.box((0.23, 0.085, 0.11), (0, 0.0425, 0), "#b0605a", "brick", 0.01)
    return t


def lights_string(wide=2.0):
    """Party lights, sagging between two poles."""
    u = np.linspace(0, 1, 17)
    path = np.stack([(u - 0.5) * wide, -0.28 * np.sin(np.pi * u), 0 * u], 1)
    t = Thing().add(tube(path, 0.007, DARK, 5))
    for k, tone in zip(range(1, 16, 2), ("#ffe3a0", "#f58fb5", "#9fd0ff", "#b7e59a") * 2):
        t.add(ball((0.032, 0.042, 0.032), tone, 10, 7), "lit", *(path[k] - [0, 0.05, 0]))
    return t


def moth():
    made = []
    for side in (-1, 1):
        made.append(grid(lambda u, v: (0.05 * (u - 0.5) * (0.4 + v), 0 * u, side * v * 0.05), 2, 2, "#f2ead0"))
    return {"both": join(made)}


if __name__ == "__main__":
    shapes = shoes()
    small = {
        "bone": drumstick(), "post": post(), "lamp": lamp(), "camera": camera(), "bracket": bracket(), "pole": pole(), "deckchair": deckchair(), "brick": brick(), "bowl": bowl(),
        "can_0": can("#c85a70"), "can_1": can("#5a8fd0"), "can_2": can("#b9c0cf"), "string": lights_string(),
        "sheet_0": sheet(0.75, 1.15, "#eaf0ff", "#8fb0e8", 1), "sheet_1": sheet(0.62, 1.08, "#f7e9f0", "#e59ab8", 2), "sheet_2": sheet(0.55, 0.98, "#eef6ea", None, 3),
        "nappy_0": nappy(0), "nappy_1": nappy(1), "nappy_2": nappy(2),
    }
    shapes |= {name: thing.done(0.25, None, 48, floor=name in ("deckchair", "pole", "post", "bowl", "brick"), dark=0.2) for name, thing in small.items()}
    shapes["lamp_glass"] = {"lit": join([s for _, s in lamp_glass().bits])}
    shapes["moth"] = moth()
    save("bits", shapes)
