"""The fox. python fox.py

He faces right, in metres, stood square. `BONES` is where each one starts, and what it hangs off: the game
poses him by turning those. His nose is at about 0.68 and his tail stops at about -0.95.
"""
import json

import numpy as np

from shapes import ART, save
from soft import Soft, noise, patches, soft_step

BONES = {
    "hips": ((-0.20, 0.385, 0), None), "back": ((-0.06, 0.40, 0), "hips"), "chest": ((0.12, 0.395, 0), "back"),
    "neck": ((0.235, 0.425, 0), "chest"), "head": ((0.37, 0.545, 0), "neck"), "jaw": ((0.43, 0.505, 0), "head"),
    "ear_r": ((0.335, 0.645, 0.062), "head"), "ear_l": ((0.335, 0.645, -0.062), "head"),
    "tail_0": ((-0.285, 0.395, 0), "hips"), "tail_1": ((-0.42, 0.385, 0), "tail_0"), "tail_2": ((-0.55, 0.375, 0), "tail_1"),
    "tail_3": ((-0.68, 0.375, 0), "tail_2"), "tail_4": ((-0.80, 0.38, 0), "tail_3"),
}
for side, z in (("r", 0.072), ("l", -0.072)):
    BONES |= {
        f"arm_{side}": ((0.155, 0.335, z), "chest"), f"fore_{side}": ((0.125, 0.205, z), f"arm_{side}"), f"paw_{side}": ((0.15, 0.045, z), f"fore_{side}"),
        f"thigh_{side}": ((-0.215, 0.335, z), "hips"), f"shin_{side}": ((-0.165, 0.205, z), f"thigh_{side}"), f"foot_{side}": ((-0.255, 0.115, z), f"shin_{side}"),
    }
NUMBER = {name: i for i, name in enumerate(BONES)}

ORANGE, DEEP, WHITE, SOCK, CREAM = "#f0803a", "#c9561f", "#fff4e4", "#33222a", "#ffd9ac"


def n(name):
    return NUMBER[name]


def body():
    s = Soft()
    at = {name: np.array(where) for name, (where, _) in BONES.items()}
    # The middle of him: deep chest, tucked-up belly.
    s.cone((-0.19, 0.375, 0), (-0.07, 0.385, 0), 0.098, 0.088, n("hips"), 0.04, 0.84)
    s.cone((-0.07, 0.385, 0), (0.08, 0.378, 0), 0.088, 0.098, n("back"), 0.05, 0.84)
    s.cone((0.08, 0.375, 0), (0.17, 0.372, 0), 0.102, 0.108, n("chest"), 0.05, 0.82)
    s.cone((0.17, 0.39, 0), (0.33, 0.52, 0), 0.096, 0.072, n("neck"), 0.06, 0.88)
    # His bib.
    s.cone((0.235, 0.40, 0), (0.285, 0.365, 0), 0.062, 0.028, n("chest"), 0.04, 0.9)
    s.cone((0.28, 0.455, 0), (0.335, 0.425, 0), 0.052, 0.022, n("neck"), 0.04, 0.9)
    # Head: broad at the cheeks, and then a long thin nose.
    s.ball((0.375, 0.560, 0), (0.092, 0.084, 0.094), n("head"), 0.035)
    s.cone((0.42, 0.543, 0), (0.578, 0.513, 0), 0.050, 0.021, n("head"), 0.045, 0.95)
    s.cone((0.43, 0.508, 0), (0.553, 0.495, 0), 0.027, 0.012, n("jaw"), 0.022)
    s.ball((0.591, 0.522, 0), (0.021, 0.018, 0.020), n("head"), 0.006)
    s.both("cone", (0.375, 0.535, 0.055), (0.300, 0.478, 0.122), 0.048, 0.006, bones=(n("head"), n("head")), melt=0.035)
    s.both("cone", (0.39, 0.50, 0.045), (0.325, 0.432, 0.088), 0.038, 0.005, bones=(n("head"), n("head")), melt=0.03)
    # Ears: a big cone with a scoop out of the front.
    s.both("cone", (0.345, 0.615, 0.052), (0.312, 0.760, 0.094), 0.052, 0.006, bones=(n("ear_r"), n("ear_l")), melt=0.018, squash=1.0)
    s.both("cone", (0.392, 0.640, 0.068), (0.350, 0.744, 0.104), 0.035, 0.003, bones=(n("ear_r"), n("ear_l")), melt=0.010, cut=True)
    # Front legs.
    for side, z in (("r", 0.072), ("l", -0.072)):
        a, f, p = at[f"arm_{side}"], at[f"fore_{side}"], at[f"paw_{side}"]
        s.cone(a + [0.0, 0.01, -z * 0.15], f, 0.066, 0.036, n(f"arm_{side}"), 0.035)
        s.cone(f, p, 0.033, 0.024, n(f"fore_{side}"), 0.015)
        s.cone(p - [0, 0.006, 0], p + [0.034, -0.021, 0], 0.025, 0.022, n(f"paw_{side}"), 0.012)
        a, f, p = at[f"thigh_{side}"], at[f"shin_{side}"], at[f"foot_{side}"]
        s.cone(a + [0.0, 0.0, -z * 0.1], f, 0.088, 0.044, n(f"thigh_{side}"), 0.04, 0.85)
        s.cone(f, p, 0.041, 0.024, n(f"shin_{side}"), 0.018)
        s.cone(p, p + [0.018, -0.086, 0], 0.024, 0.021, n(f"foot_{side}"), 0.010)
        s.cone(p + [0.018, -0.088, 0], p + [0.062, -0.093, 0], 0.022, 0.021, n(f"foot_{side}"), 0.010)
    # The tail, which is most of a fox.
    radii = [0.042, 0.076, 0.106, 0.114, 0.090, 0.004]
    spots = [at[f"tail_{i}"] for i in range(5)] + [np.array([-1.01, 0.415, 0])]
    for i in range(5):
        s.cone(spots[i], spots[i + 1], radii[i], radii[i + 1], n(f"tail_{i}"), 0.05)
    return s


def fluff(at):
    """Clumps of fur: none on his legs and face, plenty on his tail, cheeks and chest."""
    x, y, z = at.T
    tail = soft_step(-0.33, -0.5, x)
    chest = np.exp(-(((x - 0.25) / 0.09) ** 2 + ((y - 0.40) / 0.08) ** 2))
    back = np.exp(-(((y - 0.46) / 0.05) ** 2)) * soft_step(-0.3, -0.2, x) * soft_step(0.3, 0.2, x)
    # Long the way the fur lies, and thin across it.
    lie = at * [0.34, 1, 1]
    clump = noise(lie, 3, 0.055)
    sharp = np.abs(clump) ** 0.7 * np.sign(clump)
    return sharp * (0.017 * tail + 0.012 * chest + 0.0045 * back + 0.0015)


def paint(at, normal):
    x, y, z = at.T
    wob = noise(at, 7, 0.07) * 0.016
    lie = noise(at * [0.25, 1, 1], 5, 0.03)
    leg = soft_step(0.215, 0.165, y + wob * 0.8) * soft_step(0.33, 0.30, x) * soft_step(-0.31, -0.29, x)
    tip = soft_step(-0.745, -0.785, x + wob * 2.6)
    belly = soft_step(-0.45, -0.8, normal[:, 1]) * soft_step(0.37, 0.33, y) * (1 - leg)
    bib = soft_step(0.16, 0.25, x + wob) * soft_step(0.02, 0.35, normal[:, 0] - normal[:, 1] * 0.55) * soft_step(0.49, 0.455, y + wob - (x - 0.28) * 0.25)
    # White under the nose and out along the cheeks, like a mask.
    line = 0.522 + (0.42 - x) * 0.10 - np.abs(z) * 0.22
    face = soft_step(line + 0.008, line - 0.010, y + wob * 0.5) * soft_step(0.295, 0.325, x)
    nose = soft_step(0.571, 0.576, x) * soft_step(0.504, 0.508, y)
    ears = soft_step(0.655, 0.70, y + wob) * soft_step(0.1, -0.25, normal[:, 0] * 0.9 + np.abs(z) * 0)
    inner = soft_step(0.35, 0.6, normal[:, 0]) * soft_step(0.628, 0.645, y) * soft_step(0.40, 0.385, x)
    spine = soft_step(0.35, 0.95, normal[:, 1]) * soft_step(0.36, 0.42, y) * soft_step(0.36, 0.2, x) * 0.5
    return patches(
        at, ORANGE, (DEEP, 0.16 + 0.16 * lie), (DEEP, spine), (CREAM, belly * 0.85), (WHITE, bib), (WHITE, face), (SOCK, leg),
        (WHITE, tip), (SOCK, ears), (CREAM, inner), ("#1d1418", nose),
    )


if __name__ == "__main__":
    from shapes import ball, join, turn

    fox = body().make(0.0075, paint, 9000, fluff)
    # Eyes sit on top, so they stay sharp. The shader makes them shine.
    eyes = []
    for side in (1, -1):
        for size, tone, push in ((1.0, "#1a1012", 0.0), (0.72, "#ffcf52", 0.0050), (0.34, "#120a0c", 0.0085)):
            eye = ball((0.0205 * size, 0.0225 * size, 0.0150 * size), tone, 14, 10).move(turned=turn(z=-14))
            eye.move(0.434 + push * 0.6, 0.564, side * (0.0560 + push))
            eye.uv[:] = NUMBER["head"]
            eye.uv2[:] = [0.0, 1.0]
            eyes.append(eye)
    save("fox", {"fox": join([fox] + eyes)})
    book = [{"name": name, "at": where, "on": -1 if on is None else NUMBER[on]} for name, (where, on) in BONES.items()]
    (ART / "fox_bones.json").write_text(json.dumps(book, indent="\t") + "\n")
