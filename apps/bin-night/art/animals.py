"""Everybody else with four legs or feathers: the dogs, the cats, the chickens and the pigeons. python animals.py

They all face right. The dog has the fox's bones, in a dog's places, so the same legs work for both.
"""
import json
import sys

import numpy as np

from shapes import ART, ball, join, save, tube, turn
from soft import Soft, noise, patches, soft_step


def book(name, bones):
    number = {bone: i for i, bone in enumerate(bones)}
    lines = [{"name": bone, "at": list(where), "on": -1 if on is None else number[on]} for bone, (where, on) in bones.items()]
    (ART / f"{name}_bones.json").write_text(json.dumps(lines, indent="\t") + "\n")
    return number


def eyes(bone, at, size, tones, tilt=-10):
    """A pair of eyes that stay sharp. `tones` is (rim, colour, pupil)."""
    made = []
    for side in (1, -1):
        for scale, tone, push in ((1.0, tones[0], 0.0), (0.72, tones[1], size * 0.24), (0.38, tones[2], size * 0.42)):
            eye = ball((size * scale, size * 1.1 * scale, size * 0.72 * scale), tone, 12, 8).move(turned=turn(z=tilt))
            eye.move(at[0] + push * 0.6, at[1], side * (at[2] + push))
            eye.uv[:] = bone
            eye.uv2[:] = [0.0, 1.0]
            made.append(eye)
    return made


def dog():
    bones = {
        "hips": ((-0.25, 0.47, 0), None), "back": ((-0.06, 0.49, 0), "hips"), "chest": ((0.14, 0.48, 0), "back"),
        "neck": ((0.27, 0.54, 0), "chest"), "head": ((0.38, 0.68, 0), "neck"), "jaw": ((0.43, 0.63, 0), "head"),
        "ear_r": ((0.335, 0.765, 0.085), "head"), "ear_l": ((0.335, 0.765, -0.085), "head"),
        "tail_0": ((-0.36, 0.53, 0), "hips"), "tail_1": ((-0.44, 0.60, 0), "tail_0"), "tail_2": ((-0.50, 0.68, 0), "tail_1"),
        "tail_3": ((-0.53, 0.76, 0), "tail_2"), "tail_4": ((-0.545, 0.83, 0), "tail_3"),
    }
    for side, z in (("r", 0.10), ("l", -0.10)):
        bones |= {
            f"arm_{side}": ((0.19, 0.40, z), "chest"), f"fore_{side}": ((0.155, 0.235, z), f"arm_{side}"), f"paw_{side}": ((0.18, 0.055, z), f"fore_{side}"),
            f"thigh_{side}": ((-0.26, 0.40, z), "hips"), f"shin_{side}": ((-0.20, 0.245, z), f"thigh_{side}"), f"foot_{side}": ((-0.305, 0.135, z), f"shin_{side}"),
        }
    n = book("dog", bones)
    at = {name: np.array(where) for name, (where, _) in bones.items()}
    s = Soft()
    s.cone((-0.24, 0.47, 0), (-0.08, 0.475, 0), 0.135, 0.128, n["hips"], 0.05, 0.86)
    s.cone((-0.08, 0.475, 0), (0.08, 0.465, 0), 0.128, 0.142, n["back"], 0.05, 0.86)
    s.cone((0.08, 0.465, 0), (0.20, 0.47, 0), 0.145, 0.145, n["chest"], 0.05, 0.84)
    s.cone((0.20, 0.50, 0), (0.335, 0.645, 0), 0.125, 0.092, n["neck"], 0.06, 0.9)
    s.ball((0.365, 0.70, 0), (0.108, 0.098, 0.106), n["head"], 0.04)
    s.cone((0.43, 0.672, 0), (0.565, 0.648, 0), 0.066, 0.050, n["head"], 0.035, 0.95)
    s.cone((0.42, 0.63, 0), (0.555, 0.612, 0), 0.046, 0.032, n["jaw"], 0.018)
    # A beard and eyebrows. She's a terrier, mostly.
    s.both("cone", (0.53, 0.635, 0.03), (0.545, 0.575, 0.045), 0.030, 0.006, bones=(n["head"], n["head"]), melt=0.02)
    s.both("cone", (0.43, 0.752, 0.045), (0.485, 0.738, 0.058), 0.022, 0.006, bones=(n["head"], n["head"]), melt=0.015)
    s.ball((0.612, 0.665, 0), (0.028, 0.024, 0.030), n["head"], 0.006)
    # Ears that fold over.
    s.both("cone", (0.335, 0.768, 0.075), (0.345, 0.772, 0.118), 0.032, 0.030, bones=(n["ear_r"], n["ear_l"]), melt=0.02)
    s.both("cone", (0.345, 0.772, 0.118), (0.395, 0.690, 0.138), 0.034, 0.010, bones=(n["ear_r"], n["ear_l"]), melt=0.014)
    for side, z in (("r", 0.10), ("l", -0.10)):
        a, f, p = at[f"arm_{side}"], at[f"fore_{side}"], at[f"paw_{side}"]
        s.cone(a + [0, 0.01, -z * 0.15], f, 0.085, 0.052, n[f"arm_{side}"], 0.04)
        s.cone(f, p, 0.050, 0.042, n[f"fore_{side}"], 0.018)
        s.cone(p - [0, 0.004, 0], p + [0.045, -0.022, 0], 0.040, 0.033, n[f"paw_{side}"], 0.014)
        a, f, p = at[f"thigh_{side}"], at[f"shin_{side}"], at[f"foot_{side}"]
        s.cone(a + [0, 0, -z * 0.1], f, 0.112, 0.062, n[f"thigh_{side}"], 0.045, 0.85)
        s.cone(f, p, 0.056, 0.038, n[f"shin_{side}"], 0.02)
        s.cone(p, p + [0.02, -0.100, 0], 0.037, 0.034, n[f"foot_{side}"], 0.012)
        s.cone(p + [0.02, -0.102, 0], p + [0.075, -0.104, 0], 0.033, 0.031, n[f"foot_{side}"], 0.012)
    tail = [at[f"tail_{i}"] for i in range(5)] + [np.array([-0.55, 0.90, 0])]
    for i, (a, b) in enumerate(zip((0.046, 0.044, 0.046, 0.042, 0.032), (0.044, 0.046, 0.042, 0.032, 0.006))):
        s.cone(tail[i], tail[i + 1], a, b, n[f"tail_{i}"], 0.03)

    def fluff(p):
        x, y, _ = p.T
        shag = noise(p * [1, 0.45, 1], 11, 0.05)
        sharp = np.sign(shag) * np.abs(shag) ** 0.7
        legs = soft_step(0.20, 0.30, y)
        return sharp * (0.004 + 0.009 * legs) * (1 - 0.5 * soft_step(0.44, 0.56, x))

    def paint(p, normal):
        x, y, z = p.T
        wob = noise(p, 4, 0.08) * 0.02
        saddle = soft_step(0.44, 0.52, y + wob) * soft_step(0.24, 0.10, x + wob) * soft_step(-0.36, -0.27, x)
        ears = soft_step(0.078, 0.092, np.abs(z)) * soft_step(0.68, 0.70, y) * soft_step(0.41, 0.395, x)
        muzzle = soft_step(0.43, 0.50, x + wob)
        socks = soft_step(0.17, 0.10, y + wob)
        belly = soft_step(-0.3, -0.8, normal[:, 1]) * soft_step(0.1, 0.3, y)
        nose = soft_step(0.590, 0.597, x) * soft_step(0.642, 0.648, y)
        return patches(p, "#b9a78c", ("#8f7c66", 0.25 + 0.25 * noise(p * [1, 0.4, 1], 9, 0.03)), ("#5c4c44", saddle * 0.9), ("#54443e", ears), ("#e9dfcb", np.maximum(np.maximum(muzzle, socks), belly) * 0.9), ("#2a2024", nose))

    body = s.make(0.0095, paint, 7000, fluff)
    # Her collar, and a tag with her name on.
    round_it = np.linspace(0, 2 * np.pi, 21)
    ring = np.stack([0 * round_it, 0.122 * np.cos(round_it), 0.108 * np.sin(round_it)], 1)
    collar = tube(ring, 0.013, "#a8325e", 6).move(0.262, 0.565, 0, turned=turn(z=46))
    tag = ball((0.020, 0.024, 0.006), "#e6d9a0", 10, 6).move(0.338, 0.470, 0, turned=turn(y=90))
    for bit in (collar, tag):
        bit.uv[:] = n["neck"]
        bit.uv2[:] = [0.0, 0.6]
    save("dog", {"dog": join([body, collar, tag] + eyes(n["head"], (0.452, 0.708, 0.062), 0.019, ("#1a1214", "#7a5236", "#0e090b")))})


def cat():
    bones = {
        "hips": ((-0.07, 0.10, 0), None), "chest": ((0.03, 0.20, 0), "hips"), "neck": ((0.07, 0.30, 0), "chest"), "head": ((0.10, 0.36, 0), "neck"),
        "ear_r": ((0.09, 0.425, 0.045), "head"), "ear_l": ((0.09, 0.425, -0.045), "head"),
        "tail_0": ((-0.16, 0.05, 0.03), "hips"), "tail_1": ((-0.20, 0.0, 0.07), "tail_0"), "tail_2": ((-0.205, -0.10, 0.085), "tail_1"), "tail_3": ((-0.19, -0.20, 0.085), "tail_2"),
    }
    n = book("cat", bones)
    at = {name: np.array(where) for name, (where, _) in bones.items()}
    s = Soft()
    s.ball((-0.075, 0.10, 0), (0.118, 0.110, 0.105), n["hips"], 0.05)
    s.cone((-0.05, 0.13, 0), (0.045, 0.25, 0), 0.098, 0.070, n["chest"], 0.05, 0.92)
    s.cone((0.05, 0.25, 0), (0.095, 0.33, 0), 0.062, 0.055, n["neck"], 0.04)
    s.ball((0.11, 0.368, 0), (0.073, 0.066, 0.074), n["head"], 0.03)
    s.ball((0.165, 0.350, 0), (0.032, 0.026, 0.036), n["head"], 0.022)
    s.both("cone", (0.095, 0.405, 0.040), (0.088, 0.468, 0.056), 0.030, 0.004, bones=(n["ear_r"], n["ear_l"]), melt=0.014)
    s.both("cone", (0.122, 0.415, 0.050), (0.106, 0.456, 0.060), 0.016, 0.002, bones=(n["ear_r"], n["ear_l"]), melt=0.006, cut=True)
    # Front feet together, back feet tucked in.
    s.both("cone", (0.06, 0.19, 0.034), (0.085, 0.025, 0.032), 0.036, 0.024, bones=(n["hips"], n["hips"]), melt=0.02)
    s.both("cone", (0.088, 0.022, 0.032), (0.112, 0.020, 0.033), 0.023, 0.021, bones=(n["hips"], n["hips"]), melt=0.01)
    s.both("ball", (-0.045, 0.075, 0.070), (0.085, 0.072, 0.045), bones=(n["hips"], n["hips"]), melt=0.03)
    s.both("cone", (0.0, 0.024, 0.085), (0.045, 0.022, 0.085), 0.025, 0.022, bones=(n["hips"], n["hips"]), melt=0.015)
    tail = [at[f"tail_{i}"] for i in range(4)] + [np.array([-0.15, -0.27, 0.085])]
    for i, r in enumerate((0.032, 0.031, 0.030, 0.028)):
        s.cone(tail[i], tail[i + 1], r, r - 0.002, n[f"tail_{i}"], 0.02)

    def paint(p, normal):
        x, y, z = p.T
        wob = noise(p, 6, 0.08)
        bars = soft_step(0.1, 0.6, np.sin(x * 62 + y * 30 + wob * 2.4)) * soft_step(-0.2, 0.3, normal[:, 1] + np.abs(normal[:, 2]))
        rings = soft_step(0.0, 0.5, np.sin(y * 74)) * soft_step(0.0, -0.03, y)
        bib = soft_step(0.3, 0.8, normal[:, 0]) * soft_step(0.335, 0.30, y) * soft_step(0.0, 0.05, x)
        mask = soft_step(0.365, 0.345, y) * soft_step(0.145, 0.165, x)
        nose = soft_step(0.192, 0.196, x) * soft_step(0.012, 0.008, np.abs(z)) * soft_step(0.350, 0.356, y)
        inner = soft_step(0.3, 0.6, normal[:, 0]) * soft_step(0.424, 0.434, y)
        return patches(p, "#b4b6c0", ("#7d808f", np.maximum(bars * 0.75, rings * 0.8)), ("#f4f2ee", np.maximum(bib, mask)), ("#c98a96", np.maximum(nose, inner * 0.7)))

    body = s.make(0.0065, paint, 4500, lambda p: noise(p * [1, 0.5, 1], 2, 0.05) * 0.0022, reach=0.1)
    save("cat", {"cat": join([body] + eyes(n["head"], (0.163, 0.380, 0.041), 0.0165, ("#17151c", "#c8e27a", "#0d0c10"), 0))})


def hen():
    bones = {
        "hips": ((0, 0.20, 0), None), "neck": ((0.09, 0.27, 0), "hips"), "head": ((0.155, 0.40, 0), "neck"),
        "wing_r": ((0.04, 0.27, 0.085), "hips"), "wing_l": ((0.04, 0.27, -0.085), "hips"), "tail": ((-0.13, 0.27, 0), "hips"),
        "leg_r": ((0.0, 0.14, 0.04), None), "leg_l": ((0.0, 0.14, -0.04), None),
    }
    n = book("hen", bones)
    s = Soft()
    s.ball((0, 0.215, 0), (0.155, 0.108, 0.105), n["hips"], 0.04, turned=turn(z=10))
    s.cone((0.085, 0.27, 0), (0.148, 0.385, 0), 0.070, 0.036, n["neck"], 0.04)
    s.ball((0.160, 0.412, 0), (0.040, 0.036, 0.034), n["head"], 0.02)
    s.cone((0.190, 0.408, 0), (0.228, 0.398, 0), 0.014, 0.003, n["head"], 0.006)
    for x, tall in ((0.135, 0.022), (0.160, 0.030), (0.183, 0.022)):
        s.ball((x, 0.450, 0), (0.014, tall, 0.007), n["head"], 0.006)
    s.cone((0.196, 0.385, 0), (0.194, 0.358, 0), 0.010, 0.012, n["head"], 0.006, 0.6)
    s.both("ball", (-0.01, 0.235, 0.095), (0.110, 0.062, 0.022), bones=(n["wing_r"], n["wing_l"]), melt=0.012)
    for a in (28, 48, 68):
        d = np.array([-np.cos(np.radians(a)), np.sin(np.radians(a)), 0])
        s.cone(np.array([-0.11, 0.255, 0]), np.array([-0.11, 0.255, 0]) + d * 0.155, 0.040, 0.020, n["tail"], 0.02, 0.5)
    for side, name in ((1, "leg_r"), (-1, "leg_l")):
        s.cone((0.0, 0.14, side * 0.04), (0.005, 0.012, side * 0.04), 0.012, 0.008, n[name], 0.02)
        for toe in (-28, 0, 28):
            s.cone((0.005, 0.010, side * 0.04), (0.005 + 0.05 * np.cos(np.radians(toe)), 0.006, side * 0.04 + 0.05 * np.sin(np.radians(toe))), 0.008, 0.005, n[name], 0.004)

    def paint(p, normal):
        x, y, z = p.T
        scale = soft_step(0.1, 0.7, np.sin(x * 95 + noise(p, 3, 0.05)) * np.sin(y * 105 + x * 30))
        comb = np.maximum(soft_step(0.436, 0.442, y), soft_step(0.376, 0.370, y) * soft_step(0.178, 0.184, x))
        beak = soft_step(0.197, 0.201, x) * soft_step(0.380, 0.386, y)
        legs = soft_step(0.118, 0.108, y)
        tail = soft_step(-0.15, -0.19, x)
        return patches(p, "#efe8dc", ("#b9aa9c", scale * 0.55), ("#4b4450", tail * 0.85), ("#c43b55", comb), ("#d8bb6a", np.maximum(beak, legs)))

    body = s.make(0.0058, paint, 3600, lambda p: noise(p * [0.6, 1, 1], 8, 0.04) * 0.003, reach=0.08)
    save("hen", {"hen": join([body] + eyes(n["head"], (0.178, 0.418, 0.029), 0.0075, ("#1a1214", "#d9a13c", "#0c0809"), 0))})


def pigeon():
    bones = {"hips": ((0, 0.10, 0), None), "head": ((0.075, 0.175, 0), "hips"), "wing_r": ((0.02, 0.13, 0.045), "hips"), "wing_l": ((0.02, 0.13, -0.045), "hips"), "tail": ((-0.09, 0.10, 0), "hips")}
    n = book("pigeon", bones)
    s = Soft()
    s.ball((0, 0.095, 0), (0.115, 0.062, 0.060), n["hips"], 0.03, turned=turn(z=14))
    s.cone((0.065, 0.125, 0), (0.088, 0.185, 0), 0.040, 0.026, n["head"], 0.03)
    s.ball((0.094, 0.196, 0), (0.029, 0.026, 0.025), n["head"], 0.015)
    s.cone((0.115, 0.193, 0), (0.140, 0.186, 0), 0.008, 0.003, n["head"], 0.004)
    s.cone((-0.09, 0.085, 0), (-0.19, 0.062, 0), 0.034, 0.026, n["tail"], 0.02)
    s.both("cone", (0.02, 0.115, 0.055), (-0.14, 0.090, 0.050), 0.038, 0.012, bones=(n["wing_r"], n["wing_l"]), melt=0.008, squash=0.45)
    s.both("cone", (0.01, 0.05, 0.022), (0.018, 0.005, 0.022), 0.007, 0.006, bones=(n["hips"], n["hips"]), melt=0.006)

    def paint(p, normal):
        x, y, z = p.T
        bar = soft_step(0.3, 0.8, np.sin(x * 70)) * soft_step(-0.02, -0.06, x) * soft_step(0.035, 0.045, np.abs(z))
        neck = soft_step(0.045, 0.07, x) * soft_step(0.175, 0.15, y) * soft_step(0.08, 0.11, y)
        return patches(p, "#9aa3b8", ("#4f5670", np.maximum(bar, soft_step(-0.15, -0.17, x))), ("#4d8a86", neck * 0.8), ("#5d6580", soft_step(0.17, 0.18, y)), ("#b05a72", soft_step(0.032, 0.026, y)))

    body = s.make(0.0052, paint, 1800, reach=0.07)
    save("pigeon", {"pigeon": join([body] + eyes(n["head"], (0.104, 0.201, 0.021), 0.0055, ("#1a1214", "#e0a23c", "#0c0809"), 0))})


if __name__ == "__main__":
    for name in sys.argv[1:] or ("dog", "cat", "hen", "pigeon"):
        {"dog": dog, "cat": cat, "hen": hen, "pigeon": pigeon}[name]()
