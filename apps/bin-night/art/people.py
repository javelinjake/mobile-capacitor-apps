"""Everybody who lives on the street, and a few who've come to a party. python people.py

Seen from a fox: big coats, small faces. They all have the same bones, so they all stand, walk, sit and point
the same way, and each has their own clothes, hair and shape.
"""
import json
import sys

import numpy as np

from animals import book
from shapes import ball, join, lathe, save, tube, turn
from soft import Soft, noise, patches, soft_step

BONES = {
    "hips": ((0, 0.86, 0), None), "chest": ((0, 1.06, 0), "hips"), "neck": ((0, 1.38, 0), "chest"), "head": ((0.01, 1.47, 0), "neck"),
}
for side, z in (("r", 1), ("l", -1)):
    BONES |= {
        f"arm_{side}": ((0, 1.315, 0.172 * z), "chest"), f"fore_{side}": ((0.0, 1.07, 0.225 * z), f"arm_{side}"), f"hand_{side}": ((0.03, 0.84, 0.245 * z), f"fore_{side}"),
        f"leg_{side}": ((0, 0.83, 0.09 * z), "hips"), f"shin_{side}": ((0.01, 0.46, 0.095 * z), f"leg_{side}"), f"foot_{side}": ((-0.005, 0.085, 0.10 * z), f"shin_{side}"),
    }

SKINS = {"pink": "#e8b79b", "brown": "#8a5a40", "pale": "#f0cdb6", "tan": "#c48d68"}


def person(name, skin, top, bottom, shoes, hair, belly=0.0, skirt=0.0, sleeve=1.0, trim=None, stripes=None, style="short", extras=()):
    n = {bone: i for i, bone in enumerate(BONES)}
    at = {bone: np.array(where) for bone, (where, _) in BONES.items()}
    skin = SKINS[skin]
    s = Soft()
    if skirt:
        hem = 0.92 - skirt
        s.cone((0, 0.92, 0), (0, hem, 0), 0.160 + belly * 0.5, 0.225, n["hips"], 0.05)
        s.ball((0, hem - 0.5, 0), (1.2, 0.5, 1.2), 0, 0.012, cut=True)
    s.cone((0, 0.87, 0), (0, 1.02, 0), 0.150 + belly * 0.5, 0.145 + belly, n["hips"], 0.05)
    s.cone((0.01 + belly * 0.3, 1.04, 0), (0, 1.27, 0), 0.145 + belly, 0.150, n["chest"], 0.06)
    s.both("ball", (0, 1.318, 0.108), (0.074, 0.058, 0.080), bones=(n["chest"], n["chest"]), melt=0.05)
    s.cone((0, 1.36, 0), (0.008, 1.45, 0), 0.055, 0.050, n["neck"], 0.03)
    s.ball((0.012, 1.575, 0), (0.112, 0.130, 0.103), n["head"], 0.03)
    s.ball((0.035, 1.510, 0), (0.080, 0.070, 0.072), n["head"], 0.04)
    s.ball((0.137, 1.560, 0), (0.033, 0.030, 0.027), n["head"], 0.016)
    s.both("ball", (0.0, 1.560, 0.104), (0.022, 0.032, 0.014), bones=(n["head"], n["head"]), melt=0.012)
    for side in ("r", "l"):
        z = 1 if side == "r" else -1
        a, f, h = at[f"arm_{side}"], at[f"fore_{side}"], at[f"hand_{side}"]
        s.cone(a, f, 0.066, 0.054, n[f"arm_{side}"], 0.03)
        s.cone(f, h, 0.054, 0.046 + 0.012 * (trim is not None), n[f"fore_{side}"], 0.012)
        s.ball(h + [0.012, -0.052, 0], (0.040, 0.056, 0.026), n[f"hand_{side}"], 0.012)
        s.cone(h + [0.03, -0.03, 0], h + [0.060, -0.060, -0.004 * z], 0.014, 0.011, n[f"hand_{side}"], 0.01)
        a, f, h = at[f"leg_{side}"], at[f"shin_{side}"], at[f"foot_{side}"]
        s.cone(a, f, 0.098, 0.068, n[f"leg_{side}"], 0.03)
        s.cone(f, h, 0.066, 0.050, n[f"shin_{side}"], 0.012)
        s.cone(h + [-0.01, -0.035, 0], h + [0.120, -0.045, 0.01 * z], 0.050, 0.040, n[f"foot_{side}"], 0.012)

    def paint(p, normal):
        x, y, z = p.T
        az = np.abs(z)
        arm = soft_step(0.165, 0.185, az) * soft_step(1.36, 1.30, y)
        long = 1.30 - sleeve * 0.45
        bare_arm = arm * soft_step(long + 0.006, long - 0.006, y)
        hand = soft_step(0.842, 0.830, y) * soft_step(0.185, 0.2, az)
        head = soft_step(1.405, 1.415, y - x * 0.3)
        hem = 0.92 - skirt if skirt else 0.91
        legs = soft_step(hem + 0.006, hem - 0.006, y) * (1 - arm)
        bare = np.ones(len(p)) if skirt else np.zeros(len(p))
        feet = soft_step(0.098, 0.090, y)
        cheek = np.exp(-(((x - 0.085) / 0.03) ** 2 + ((y - 1.535) / 0.03) ** 2 + ((az - 0.065) / 0.03) ** 2)) * 0.35
        folds = soft_step(0.2, 1.0, noise(p * [1, 0.35, 1], 5, 0.12)) * 0.16
        spots = [(top, np.ones(len(p))), ("#1c2240", folds)]
        if stripes:
            spots.append((stripes, soft_step(0.1, 0.35, np.sin(np.arctan2(z, x) * 11)) * 0.9))
        spots += [(bottom, legs), ("#1c2240", folds * legs)]
        if stripes == bottom or (stripes and not skirt):
            spots.append((stripes, legs * soft_step(0.1, 0.35, np.sin(np.arctan2(az - 0.095, x) * 6)) * 0.9))
        if trim:
            edge = np.maximum(soft_step(0.03, 0.022, np.abs(z + 0.015)) * soft_step(0.02, 0.1, x) * (1 - head), np.maximum(soft_step(0.875, 0.868, y) * arm, soft_step(hem + 0.045, hem + 0.035, y) * (1 - legs) * (1 - arm)))
            spots.append((trim, edge))
        spots += [(skin, bare * legs), (skin, np.maximum(bare_arm, np.maximum(hand, head))), (shoes, feet), ("#d9607a", cheek)]
        return patches(p, top, *spots)

    body = s.make(0.0135, paint, 7000, reach=0.14)
    bits = [body]

    def on(bone, shape, shiny=0.0):
        shape.uv[:] = n[bone]
        shape.uv2[:] = [0.0, shiny]
        bits.append(shape)

    for side in (1, -1):
        on("head", ball((0.010, 0.015, 0.010), "#1c1620", 10, 8).move(0.111, 1.592, side * 0.042), 0.5)
        on("head", tube([(0.113, 1.622, side * 0.028), (0.110, 1.629, side * 0.045), (0.098, 1.622, side * 0.062)], [0.004, 0.006, 0.003], hair, 6))
    on("head", tube([(0.112, 1.503, -0.022), (0.118, 1.499, 0), (0.112, 1.503, 0.022)], [0.003, 0.006, 0.003], "#8d3a46", 6))
    for shape in hairdo(style, hair):
        on("head", shape)
    for bone, shape, shiny in extras:
        on(bone, shape, shiny)
    whole = join(bits)
    # Big heads read better from across a garden.
    grow = 1 + 0.17 * soft_step(1.39, 1.45, whole.at[:, 1]) * (np.abs(whole.at[:, 2]) < 0.19)
    whole.at = (whole.at - [0, 1.43, 0]) * grow[:, None] + [0, 1.43, 0]
    return whole


def hairdo(style, tone):
    s = Soft()
    if style == "bald":
        s.both("ball", (-0.045, 1.565, 0.088), (0.060, 0.042, 0.022), melt=0.03)
        s.ball((-0.088, 1.560, 0), (0.030, 0.045, 0.075), 0, 0.03)
    elif style == "curlers":
        made = []
        for row, (x, y, turned) in enumerate(((0.065, 1.690, 30), (-0.005, 1.718, 0), (-0.075, 1.682, -40), (-0.112, 1.610, -80))):
            for k in range(-1, 2):
                curl = ball((0.032, 0.030, 0.036), tone, 10, 7).move(x, y - abs(k) * 0.022, k * 0.066)
                roller = tube([(x, y - abs(k) * 0.022, k * 0.066 - 0.038), (x, y - abs(k) * 0.022, k * 0.066 + 0.038)], 0.016, "#e58fb0", 8)
                made += [curl, roller]
        s.ball((-0.015, 1.610, 0), (0.118, 0.105, 0.110), 0, 0.03)
        s.ball((0.145, 1.560, 0), (0.090, 0.130, 0.120), 0, 0.02, cut=True)
        return made + [s.make(0.010, lambda p, nn: patches(p, tone, ("#1c1620", 0.25 * soft_step(0, 0.6, noise(p, 2, 0.05)))), 1400, reach=0.06)]
    elif style == "long":
        s.ball((-0.015, 1.610, 0), (0.125, 0.118, 0.118), 0, 0.03)
        s.both("cone", (-0.03, 1.60, 0.080), (-0.055, 1.36, 0.085), 0.058, 0.040, melt=0.05)
        s.cone((-0.07, 1.58, 0), (-0.085, 1.33, 0), 0.070, 0.055, 0, 0.05)
        s.ball((0.145, 1.545, 0), (0.085, 0.120, 0.090), 0, 0.02, cut=True)
    elif style == "bun":
        s.ball((-0.012, 1.612, 0), (0.122, 0.110, 0.112), 0, 0.03)
        s.ball((-0.055, 1.742, 0), (0.058, 0.052, 0.058), 0, 0.012)
        s.ball((0.150, 1.550, 0), (0.090, 0.125, 0.115), 0, 0.02, cut=True)
    elif style == "cap":
        s.ball((0.0, 1.622, 0), (0.120, 0.100, 0.110), 0, 0.02)
        s.cone((0.085, 1.640, 0), (0.175, 1.625, 0), 0.050, 0.030, 0, 0.02)
        s.ball((0.02, 1.500, 0), (0.24, 0.115, 0.20), 0, 0.01, cut=True)
    else:
        s.ball((-0.012, 1.618, 0), (0.122, 0.108, 0.110), 0, 0.03)
        s.ball((0.05, 1.700, 0), (0.060, 0.030, 0.075), 0, 0.03)
        s.ball((0.135, 1.535, 0), (0.110, 0.125, 0.130), 0, 0.02, cut=True)
        s.ball((-0.01, 1.470, 0), (0.15, 0.075, 0.15), 0, 0.02, cut=True)

    def push(p):
        return noise(p * [1, 0.5, 1], 3, 0.05) * 0.005

    return [s.make(0.0095, lambda p, nn: patches(p, tone, ("#1c1620", 0.28 * soft_step(0, 0.6, noise(p * [1, 0.4, 1], 2, 0.03)))), 1800, push, reach=0.06)]


def glasses(tone="#2a2433"):
    a = np.linspace(0, 2 * np.pi, 15)
    made = []
    for side in (1, -1):
        rim = np.stack([0 * a + 0.126, 1.590 + 0.027 * np.cos(a), side * 0.043 + 0.027 * np.sin(a)], 1)
        made.append(tube(rim, 0.0035, tone, 5))
        made.append(tube([(0.122, 1.592, side * 0.070), (0.01, 1.590, side * 0.108)], 0.003, tone, 5))
    return join(made + [tube([(0.128, 1.592, -0.016), (0.128, 1.592, 0.016)], 0.003, tone, 5)])


def mug(tone):
    cup = lathe([(0.0, -0.045), (0.034, -0.045), (0.036, 0.045), (0.030, 0.045), (0.028, -0.03), (0.0, -0.03)], tone, 14)
    a = np.linspace(-1.5, 1.5, 7)
    ear = tube(np.stack([0.034 + 0.024 * np.cos(a), 0.028 * np.sin(a), 0 * a], 1), 0.006, tone, 6)
    return join([cup, ear]).move(0.085, 0.79, 0.245)


def baby():
    s = Soft()
    s.cone((0.17, 1.10, 0.14), (0.17, 1.17, -0.08), 0.070, 0.082, 0, 0.03)
    s.ball((0.165, 1.235, -0.135), (0.062, 0.064, 0.060), 0, 0.02)
    return s.make(0.010, lambda p, nn: patches(p, "#f3eede", ("#9cc4e0", soft_step(0.2, 0.4, np.sin(p[:, 2] * 60))), ("#e8b79b", soft_step(1.218, 1.230, p[:, 1] - p[:, 2] * 0.2 - 0.02))), 1400, reach=0.06)


def glass_of_something():
    return lathe([(0.0, -0.05), (0.024, -0.05), (0.005, -0.045), (0.005, 0.0), (0.030, 0.03), (0.034, 0.075), (0.0, 0.07)], "#cfe3ff", 12).move(0.085, 0.82, 0.245)


EVERYBODY = {
    "nightie": lambda: person("nightie", "pink", "#b48ac4", "#b48ac4", "#7fb0d9", "#8a7f86", 0.03, 0.55, 1.0, "#f0e4f2", None, "curlers"),
    "pyjamas": lambda: person("pyjamas", "pale", "#dfe6f5", "#dfe6f5", "#5a4a68", "#8b8790", 0.055, 0.0, 1.0, None, "#6f8cc8", "bald", (("head", glasses(), 0.4),)),
    "mum": lambda: person("mum", "brown", "#5fa39a", "#3f4a78", "#e6dccb", "#231a22", 0.0, 0.0, 0.5, None, None, "bun", (("chest", baby(), 0.0),)),
    "vest": lambda: person("vest", "tan", "#e9e6df", "#56608c", "#3a3348", "#3b3036", 0.07, 0.0, 0.05, None, None, "short", (("hand_r", mug("#e3e9ff"), 0.3),)),
    "dress": lambda: person("dress", "brown", "#c94f86", "#c94f86", "#3a2440", "#1f1820", 0.0, 0.42, 0.15, None, None, "long", (("hand_r", glass_of_something(), 0.5),)),
    "shirt": lambda: person("shirt", "pink", "#58a07d", "#2f3658", "#e8e2d6", "#4a382f", 0.03, 0.0, 0.35, None, "#a7d8b0", "short", (("hand_r", glass_of_something(), 0.5),)),
    "suit": lambda: person("suit", "tan", "#4b4f86", "#3b3f70", "#211d2c", "#2a2228", 0.02, 0.0, 1.0, None, None, "short", (("head", glasses(), 0.4),)),
    "gold": lambda: person("gold", "pale", "#d8c07a", "#d8c07a", "#6d3a5a", "#6b4a3a", 0.0, 0.35, 0.3, "#fff3c8", None, "bun", (("hand_r", glass_of_something(), 0.5),)),
    "sun": lambda: person("sun", "pink", "#e9eef8", "#6fa9c8", "#b9607e", "#cfc6bd", 0.04, 0.45, 0.2, "#e58fb0", None, "long"),
}

if __name__ == "__main__":
    book("people", BONES)
    wanted = sys.argv[1:] or list(EVERYBODY)
    save("people", {name: EVERYBODY[name]() for name in wanted})
