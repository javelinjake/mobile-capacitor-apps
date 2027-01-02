"""Hedges, bushes, trees and grass, and the houses behind. python green.py"""
import numpy as np

from kit_small import plain, plant
from shapes import Shape, join, lathe, linear, mix, save, tube
from soft import Soft, noise
from thing import DARK, Thing


def leafy(soft, tone, many, size, grain=0.07, seed=1, tris=900, dark="#1f3a4a", pick=None):
    """A lump with leaves all over it, so the edges are ragged like a real one's."""
    rng = np.random.default_rng(seed)
    body = soft.make(grain, plain(tone), tris, lambda p: noise(p, seed, 0.25) * 0.05, reach=0.5)
    body.uv[:] = 0
    body.uv2[:] = 0
    # Pick spots evenly over the surface.
    a, b, c = (body.at[body.faces[:, k]] for k in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    which = rng.choice(len(area), many, p=area / area.sum())
    r1, r2 = np.sqrt(rng.random(many)), rng.random(many)
    spot = (1 - r1)[:, None] * a[which] + (r1 * (1 - r2))[:, None] * b[which] + (r1 * r2)[:, None] * c[which]
    out = body.normal[body.faces[which, 0]]
    keep = out[:, 2] > -0.35
    if pick is not None:
        keep &= pick(spot)
    spot, out = spot[keep], out[keep]
    n = len(spot)
    way = rng.standard_normal((n, 3)) + [0, 0.25, 0]
    way -= out * (way * out).sum(1, keepdims=True) * 0.75
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    side = np.cross(out, way)
    side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
    long = (size * rng.uniform(0.7, 1.35, n))[:, None]
    root = spot - out * size * 0.15
    tip = root + way * long + out * long * 0.35
    half = root + way * long * 0.48 + out * long * 0.30
    at = np.stack([root, half + side * long * 0.27, tip, half - side * long * 0.27], 1).reshape(-1, 3)
    k = np.arange(n)[:, None] * 4
    faces = np.concatenate([k + [0, 1, 2], k + [0, 2, 3]], 1).reshape(-1, 3)
    leaves = Shape(at, faces)
    lit = out + rng.standard_normal((n, 3)) * 0.35 + [0, 0.25, 0.1]
    leaves.normal = np.repeat(lit / np.linalg.norm(lit, axis=1, keepdims=True), 4, 0)
    tones = mix(np.tile(linear(tone), (n, 1)), np.tile(linear("#9fc48e"), (n, 1)), (rng.random(n) ** 2 * 0.55)[:, None])
    leaves.colour[:, :3] = np.repeat(tones, 4, 0)
    # Lower and further in is darker.
    low, high = body.at[:, 1].min(), body.at[:, 1].max()
    for shape in (body, leaves):
        up = np.clip((shape.at[:, 1] - low) / (high - low), 0, 1)
        shape.colour[:, 3] = 0.35 + 0.65 * up**0.7
    body.colour[:, :3] = mix(body.colour[:, :3], np.tile(linear(dark), (len(body.at), 1)), 0.35)
    return body, leaves


def parts(*pairs, wood=None):
    made = {"leaves": join([leaf for _, leaf in pairs]), "paint": join([body for body, _ in pairs])}
    if wood is not None:
        made["paint"] = join([made["paint"], wood])
    return made


def hedge(seed):
    """Four metres of it, and it joins on to the next."""
    s = Soft()
    rng = np.random.default_rng(seed)
    for k in range(9):
        x = k * 0.5
        s.ball((x, 0.55, 0), (0.48, 0.66, 0.42 + rng.uniform(-0.04, 0.06)), melt=0.10)
        s.ball((x + 0.2, 1.25 + rng.uniform(-0.05, 0.09), 0), (0.48, 0.52, 0.40), melt=0.12)
    return parts(leafy(s, "#3f7a5c", 2600, 0.115, 0.085, seed, 700))


def bush(seed, tone="#4b8a5e", wide=1.0, high=0.62):
    s = Soft()
    rng = np.random.default_rng(seed)
    for k in range(5):
        x = (k - 2) * wide * 0.17
        s.ball((x, high * 0.42 * (1 - abs(k - 2) * 0.06), rng.uniform(-0.05, 0.05)), (wide * 0.20, high * 0.44, 0.19), melt=0.07)
    return parts(leafy(s, tone, 620, 0.12, 0.045, seed, 420))


def flowers(seed, tone):
    """Something in a pot on its own, for where there's no soil."""
    t = Thing(seed)
    t.spin([(0, 0), (0.15, 0), (0.21, 0.27), (0.23, 0.27), (0.23, 0.33), (0.19, 0.33), (0.18, 0.29), (0, 0.29)], (0, 0, 0), ("#a4645c", "#5d6b9a", "#8d8f9c")[seed % 3], 22)
    s = Soft()
    rng = np.random.default_rng(seed)
    for k in range(4):
        s.ball((rng.uniform(-0.10, 0.10), 0.44 + rng.uniform(-0.04, 0.10), rng.uniform(-0.06, 0.06)), (0.17, 0.15, 0.15), melt=0.05)
    made = parts(leafy(s, tone, 300, 0.11, 0.035, seed, 240))
    made["paint"] = join([made["paint"], t.done(0.3)["paint"]])
    return made


def tree(seed, tone, high=4.6, wide=1.6):
    rng = np.random.default_rng(seed)
    s = Soft()
    trunk = [tube([(0, 0, 0), (0.05, high * 0.3, 0), (-0.03, high * 0.62, 0)], [0.20, 0.13, 0.08], "#4a3f50", 9)]
    for k in range(9):
        a = k * 2.4
        r = wide * (0.15 + 0.085 * k**0.9) * 0.8
        y = high * (0.92 - 0.055 * k)
        p = np.array([np.cos(a) * r, y, np.sin(a) * r * 0.5])
        size = wide * rng.uniform(0.34, 0.48)
        s.ball(p, (size, size * 0.78, size * 0.8), melt=0.16)
        trunk.append(tube([(0, high * 0.42, 0), p * [0.6, 1, 0.6] - [0, size * 0.3, 0]], [0.07, 0.03], "#4a3f50", 6))
    return parts(leafy(s, tone, 2400, 0.20, 0.15, seed, 800), wood=join(trunk))


def conifer(seed):
    rng = np.random.default_rng(seed)
    s = Soft()
    for k in range(7):
        y = 0.7 + k * 0.72
        s.cone((0, y, 0), (rng.uniform(-0.03, 0.03), y + 0.9, 0), 0.78 - k * 0.10, 0.30 - k * 0.03, melt=0.08)
    return parts(leafy(s, "#2f6a5e", 1700, 0.18, 0.13, seed, 700), wood=tube([(0, 0, 0), (0, 1, 0)], 0.12, "#4a3f50", 8))


def grass_tuft(seed, tall, many, tone="#6da374"):
    rng = np.random.default_rng(seed)
    at, faces, normal, colour = [], [], [], []
    for i in range(many):
        a = rng.uniform(0, 6.28)
        root = np.array([rng.normal(0, 0.055), 0, rng.normal(0, 0.035)]) * (1 + tall)
        lean = np.array([np.cos(a), 0, np.sin(a) * 0.5]) * tall * rng.uniform(0.15, 0.55)
        h = tall * rng.uniform(0.6, 1.1)
        side = np.array([0.011 + tall * 0.012, 0, 0])
        n = len(at)
        at += [root - side, root + side, root + lean * 0.4 + [0, h * 0.62, 0] + side * 0.7, root + lean * 0.4 + [0, h * 0.62, 0] - side * 0.7, root + lean + [0, h, 0]]
        faces += [[n, n + 1, n + 2], [n, n + 2, n + 3], [n + 3, n + 2, n + 4]]
        up = np.array([lean[0], 1.0, 0.5])
        normal += [up / np.linalg.norm(up)] * 5
        c = mix(linear(tone), linear("#b5cf8f"), rng.random() * 0.5)
        colour += [[*(c * k), ao] for k, ao in ((0.75, 0.45), (0.75, 0.45), (1, 0.85), (1, 0.85), (1.1, 1.0))]
    s = Shape(np.array(at), np.array(faces))
    s.normal, s.colour = np.array(normal), np.clip(np.array(colour), 0, 1)
    return {"lawn": s}


def reeds(seed):
    made = [shape for _, shape in plant(seed, "#5f9a78", 0.85, 15, 0.25).bits]
    rng = np.random.default_rng(seed)
    for k in range(3):
        x = rng.uniform(-0.12, 0.12)
        h = rng.uniform(0.75, 1.05)
        made.append(tube([(x, 0, 0), (x * 1.5, h, 0)], [0.008, 0.006], "#6a8a66", 5))
        made.append(tube([(x * 1.5, h - 0.02, 0), (x * 1.5, h, 0), (x * 1.55, h + 0.16, 0), (x * 1.55, h + 0.18, 0)], [0.0, 0.024, 0.024, 0.0], "#7a5a4a", 8))
    return {"leaves": join(made)}


def lily(seed):
    rng = np.random.default_rng(seed)
    made = []
    for k in range(3):
        a = np.linspace(0.25, 6.03, 14)
        r = rng.uniform(0.10, 0.17)
        c = np.array([rng.uniform(-0.25, 0.25), 0.0, rng.uniform(-0.18, 0.18)])
        ring = np.stack([c[0] + r * np.cos(a + k), 0 * a + 0.006, c[2] + r * np.sin(a + k)], 1)
        s = Shape(np.concatenate([[c + [0, 0.002, 0]], ring]), [[0, i + 2, i + 1] for i in range(13)], colour="#5f9a78")
        s.normal[:] = [0, 1, 0]
        made.append(s)
    made.append(lathe([(0.0, 0.03), (0.045, 0.02), (0.055, 0.06), (0.03, 0.035), (0, 0.04)], "#f0d5e4", 9).move(made[0].at[0][0], 0, made[0].at[0][2]))
    return {"both": join(made)}


def terrace(seed, many=4):
    """The next street's houses, from behind: too far off to need bricks."""
    rng = np.random.default_rng(seed)
    t = Thing(seed)
    x = 0.0
    for k in range(many):
        w, h = rng.uniform(4.2, 5.4), rng.uniform(4.6, 5.3)
        tone = ("#6b74a6", "#7a7aa8", "#6a80a8", "#7c739f")[k % 4]
        t.box((w, h, 3), (x + w / 2, h / 2, 0), tone)
        rise = rng.uniform(1.7, 2.1)
        front = [(x - 0.2, h - 0.1, 1.7), (x + w + 0.2, h - 0.1, 1.7), (x + w + 0.2, h + rise, 0), (x - 0.2, h + rise, 0)]
        t.add(Shape(front, [[0, 1, 2], [0, 2, 3]], colour="#565f92"))
        gable = [(x, h, 1.5), (x + w, h, 1.5), (x + w, h + rise - 0.1, 0), (x, h + rise - 0.1, 0)]
        t.add(Shape(gable, [[1, 0, 3], [1, 3, 2]], colour="#4b5484"))
        t.box((0.7, 1.5, 0.6), (x + w * rng.uniform(0.15, 0.3), h + rise - 0.1, 0.1), tone)
        for p in range(2):
            t.spin([(0.10, 0), (0.08, 0.35), (0, 0.35)], (x + w * 0.22 - 0.15 + p * 0.3, h + rise + 0.65, 0.1), "#8a6a80", 8)
        for u in (0.27, 0.73):
            for v, ww, hh in ((h * 0.72, 1.0, 1.1), (h * 0.28, 1.3, 1.1)):
                lit = rng.random() < 0.22
                t.box((ww + 0.14, hh + 0.14, 0.04), (x + w * u, v, 1.5), "#9aa3cf")
                t.box((ww, hh, 0.05), (x + w * u, v, 1.515), "#ffe3a0" if lit else "#2a3566", "lit" if lit else "paint")
                t.box((0.06, hh, 0.06), (x + w * u, v, 1.52), "#9aa3cf")
        if k % 2:
            t.pole((x + w * 0.5, h + rise, 0), (x + w * 0.5, h + rise + 1.1, 0), 0.02, DARK, 5)
            for q in range(4):
                t.pole((x + w * 0.5 - 0.28, h + rise + 0.75 + q * 0.09, 0), (x + w * 0.5 + 0.28, h + rise + 0.75 + q * 0.09, 0), 0.012, DARK, 4)
        x += w
    made = t.done(0.8, None, 32)
    return made


if __name__ == "__main__":
    shapes = {f"hedge_{k}": hedge(k + 3) for k in range(3)}
    shapes |= {f"bush_{k}": bush(k + 20, tone) for k, tone in enumerate(("#4b8a5e", "#5a9258", "#3f7f6a"))}
    shapes |= {f"pot_{k}": flowers(k + 30, tone) for k, tone in enumerate(("#4b8a5e", "#6f9a5a", "#8a6a9a"))}
    shapes |= {"tree_0": tree(5, "#3f7f66"), "tree_1": tree(8, "#4b8a5e", 5.4, 1.9), "tree_2": tree(11, "#57807a", 3.9, 1.5), "conifer": conifer(3)}
    shapes |= {f"tuft_{k}": grass_tuft(k, 0.15, 7) for k in range(4)}
    shapes |= {f"long_{k}": grass_tuft(k + 9, 0.44, 15, "#7a9a6a") for k in range(3)}
    shapes |= {"reeds": reeds(4), "lily_0": lily(1), "lily_1": lily(2), "terrace_0": terrace(1), "terrace_1": terrace(6)}
    save("green", shapes)
