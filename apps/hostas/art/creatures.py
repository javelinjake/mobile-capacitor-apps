"""Everybody who comes in the night, and everybody who helps: python creatures.py

They all face away from the player (down the z axis, towards less than nothing), stood on nothing. For slugs,
the second set of picture places says how far along the body a point is and whether it's painted (1) or has
skin on (0). For anybody with legs it says which leg, and how far it swings.
"""
import numpy as np
from scipy.interpolate import PchipInterpolator

from shapes import TAU, Shape, ball, grid, join, lathe, linear, mix, save, shade, towards, tube, turn

random = np.random.default_rng(12)
# From tail to nose. look/slug.gdshader has it as well.
LONG = 0.68


def girth(u):
    """How thick a slug is from its tail to its nose, and how tall."""
    stops = [0, 0.03, 0.10, 0.22, 0.38, 0.54, 0.68, 0.80, 0.87, 0.93, 0.975, 1.0]
    wide = [0.0, 0.010, 0.028, 0.052, 0.072, 0.083, 0.086, 0.072, 0.056, 0.053, 0.042, 0.0]
    tall = [0.0, 0.010, 0.030, 0.062, 0.092, 0.112, 0.116, 0.096, 0.076, 0.068, 0.050, 0.0]
    return PchipInterpolator(stops, wide)(u), PchipInterpolator(stops, tall)(u)


def slug(long=LONG):
    """The body. Its skin goes round from one edge of the foot, over the back, to the other."""
    def place(u, v):
        eased = 0.5 - 0.5 * np.cos(np.pi * u)
        u = u * 0.5 + eased * 0.5
        wide, tall = girth(u)
        a = v * TAU
        side, up = -np.sin(a), -np.cos(a)
        x = wide * side * (1 + 0.16 * np.exp(-(((up + 0.55) / 0.3) ** 2)))
        y = np.where(up > 0, up * tall, up * 0.032) + 0.034
        # The edge of its foot spreads out a bit.
        skirt = np.exp(-(((up + 0.62) / 0.22) ** 2))
        frill = 1 + 0.35 * np.sin(u * 95)
        x = x + np.sign(side) * skirt * 0.026 * np.clip(wide / 0.07, 0, 1) * frill
        y = np.where(up < -0.5, np.maximum(y * 0.4, 0.003), y)
        # A keel along the tail, and the mantle's edge stands proud.
        y = y + np.where(up > 0.8, (up - 0.8) * 0.07, 0) * np.interp(u, [0, 0.3, 0.55], [1, 0.8, 0])
        mantle = np.hypot((u - 0.70) / 0.165, np.arccos(np.clip(up, -1, 1)) / np.pi / 0.62)
        puff = 0.015 * np.clip((1 - mantle) * 6, 0, 1)
        return x + side * puff, y + np.maximum(up, 0) * puff, long * (0.5 - u)

    body = grid(place, 40, 22)
    if np.einsum("ij,ij->i", body.normal, body.at - [0, 0.05, 0]).mean() < 0:
        body.faces = body.faces[:, ::-1]
        body.smooth()
    eased = 0.5 - 0.5 * np.cos(np.pi * body.uv[:, 0])
    along = body.uv[:, 0] * 0.5 + eased * 0.5
    body.uv = np.stack([along, body.uv[:, 1]], 1)
    body.uv2 = np.stack([along, np.zeros(len(along))], 1)
    return body


def stalks(colour, eye="#0d0908", size=1.0, long=LONG):
    """Two long ones with eyes on, and two short ones for finding things."""
    parts = []
    for way in (-1, 1):
        foot = np.array([way * 0.024, 0.078, -long * 0.435])
        tip = foot + np.array([way * 0.050, 0.105, -0.080]) * size
        bow = (foot + tip) / 2 + [way * 0.012, 0.014, 0.01]
        parts.append(tube([foot, bow, tip], [0.015, 0.010, 0.0095], colour, 7))
        parts.append(ball(0.0165 * size**0.5, eye, 9, 6).move(*tip))
        low = np.array([way * 0.024, 0.046, -long * 0.475])
        parts.append(tube([low, low + [way * 0.010, -0.012, -0.040]], [0.010, 0.008], colour, 6))
        parts.append(ball(0.0098, colour, 6, 4).move(*(low + [way * 0.010, -0.012, -0.040])))
    made = join(parts)
    made.uv2 = np.stack([0.5 - made.at[:, 2] / long, np.ones(len(made.at))], 1)
    return made


def shell(size=0.158, turns=2.7, dark="#5a3218", light="#d9a765", band="#f0d3a0"):
    """A snail's shell: one tube, getting fatter as it winds out from the middle."""
    steps, around = 96, 14
    t = np.linspace(0, 1, steps + 1)
    wind = t * turns * TAU
    grow = np.exp((t - 1) * 2.75)
    middle = grow * size * 0.60
    fat = grow * size * 0.52
    path = np.stack([(1 - grow) * size * 0.40, np.sin(wind) * middle, np.cos(wind) * middle], 1)

    def place(u, v):
        i = np.round(u * steps).astype(int)
        a = v * TAU
        out = np.stack([np.zeros(steps + 1), np.sin(wind), np.cos(wind)], 1)
        p = path[i] + fat[i][..., None] * (np.cos(a)[..., None] * out[i] + np.sin(a)[..., None] * np.array([1.0, 0, 0]) * 0.92)
        return p[..., 0], p[..., 1], p[..., 2]

    whorl = grid(place, steps, around)
    if np.einsum("ij,ij->i", whorl.normal, whorl.at - path[np.round(whorl.uv[:, 0] * steps).astype(int)]).mean() < 0:
        whorl.faces = whorl.faces[:, ::-1]
        whorl.smooth()
    around_it, along = np.sin(whorl.uv[:, 1] * TAU), whorl.uv[:, 0]
    grain = 0.5 + 0.5 * np.sin(along * 210 + np.sin(along * 37) * 2)
    tone = linear(light) * (0.72 + 0.38 * grain)[:, None]
    for place_, thick in ((0.75, 0.16), (0.15, 0.12), (-0.5, 0.15)):
        stripe = np.exp(-(((around_it - place_) / thick) ** 2))[:, None] * np.clip(np.cos(whorl.uv[:, 1] * TAU) + 1.1, 0, 1)[:, None]
        tone = tone * (1 - stripe * 0.85) + linear(dark) * stripe * 0.85
    lip = np.clip((along - 0.975) / 0.02, 0, 1)[:, None]
    whorl.paint(tone * (1 - lip) + linear(band) * lip)
    whorl.uv2 = np.tile([0.45, 1.0], (len(whorl.at), 1))
    return whorl


def finish(shape, reach=0.12, looks=32):
    return shade(shape, reach=reach, looks=looks, dark=0.25)


def slugs():
    body = slug()
    plain = join([body, stalks("#6f5a48")])
    dark = join([body.copy(), stalks("#1d1613")])
    spotted = join([body.copy(), stalks("#8a7050", size=1.1)])
    big = join([body.copy(), stalks("#5e1f0a", size=0.95)])
    little = join([body.copy(), stalks("#a88560", size=1.15)])
    # The one underground has a daft little shell on its tail.
    cap = lathe([(0.0, 0.032), (0.018, 0.028), (0.034, 0.012), (0.038, 0.0)], "#e8c98c", 14)
    cap.move(0, 0.056, 0.262, turn(24, 0, 0), (1, 1, 1.35))
    cap.uv2 = np.tile([0.1, 1.0], (len(cap.at), 1))
    pale = join([body.copy(), stalks("#c2a57c", size=0.7), cap])
    slim = body.copy().move(size=(0.82, 0.70, 1.0))
    snail = join([slim, stalks("#6d5a44", size=1.25).move(y=-0.026), shell().move(0.0, 0.158, 0.035, turn(-14, 6, 0))])
    return {name: finish(one) for name, one in dict(grey=plain, black=dark, leopard=spotted, orange=big, baby=little, digger=pale, snail=snail).items()}


def leg(shape, which, swing):
    shape.uv2 = np.tile([which, swing], (len(shape.at), 1))
    return shape


def hedgehog():
    brown, cream, dark = "#5b3f2a", "#d9b48a", "#2a1c13"
    body = ball((0.30, 0.235, 0.40), brown, 22, 14).move(0, 0.225, 0.05)
    face = ball((0.155, 0.130, 0.215), cream, 18, 12).move(0, 0.165, -0.335)
    front = np.clip((-face.at[:, 2] - 0.36) / 0.18, 0, 1)
    face.at[:, 0] *= 1 - 0.55 * front**1.2
    face.at[:, 1] -= 0.02 * front
    face.smooth()
    cheek = np.clip(np.abs(face.at[:, 0]) * 5, 0, 1)[:, None]
    mask = np.clip((face.at[:, 1] - 0.13) * 9, 0, 1)[:, None] * np.clip(front * 1.6, 0, 1)[:, None]
    face.paint(linear(cream) * (1 - mask * 0.55) + linear("#6d4a30") * mask * 0.55 - 0.04 * cheek)
    parts = [body, face, ball((0.036, 0.032, 0.034), "#15100d", 12, 8).move(0, 0.150, -0.553)]
    for way in (-1, 1):
        parts.append(ball(0.0225, "#0e0a08", 11, 7).move(way * 0.078, 0.222, -0.437))
        parts.append(ball(0.0065, "#ffffff", 6, 4).move(way * 0.084, 0.236, -0.452))
        ear = ball((0.052, 0.058, 0.020), "#8f6244", 12, 7).move(way * 0.125, 0.268, -0.270, turn(-12, way * -28, way * -22))
        inner = ball((0.032, 0.036, 0.012), "#d79a83", 10, 6).move(way * 0.128, 0.268, -0.286, turn(-12, way * -28, way * -22))
        parts += [ear, inner]
        for k, z in enumerate((-0.17, 0.20)):
            foot = join([ball((0.050, 0.030, 0.070), "#8a6146", 11, 7).move(way * 0.165, 0.030, z)] + [ball((0.013, 0.014, 0.022), "#4a3326", 6, 4).move(way * 0.165 + t * 0.026, 0.022, z - 0.068) for t in (-1, 0, 1)])
            parts.append(leg(foot, 0.0 if (way > 0) == (k > 0) else 0.5, 0.055))
    # A spine's three thin sides, pale at both ends and dark in the middle, lying back.
    many = 1150
    for i in range(many):
        y = 1 - (i + 0.5) / many * 1.18
        a = i * 2.39996 + random.normal(0, 0.05)
        r = np.sqrt(max(0.0, 1 - y * y))
        d = np.array([r * np.cos(a), y, r * np.sin(a)])
        root = d * [0.295, 0.230, 0.395] + [0, 0.225, 0.05]
        # Not on his face, and not underneath.
        if root[2] < -0.21 and root[1] < 0.27 or root[1] < 0.105 or root[2] < -0.29:
            continue
        way = d / [0.30, 0.235, 0.40]
        way = way / np.linalg.norm(way) + [0, 0.10, 0.62] + random.normal(0, 0.10, 3)
        way = way / np.linalg.norm(way)
        long = random.uniform(0.115, 0.150) * (0.72 if root[2] < -0.18 else 1.0)
        turned = towards(way)
        rings = []
        for h, w in ((0.0, 0.0075), (0.45, 0.0070), (0.80, 0.0045), (1.0, 0.0)):
            for k in range(3):
                b = k * TAU / 3
                rings.append(root + turned @ np.array([np.cos(b) * w, h * long, np.sin(b) * w]))
        faces = [[r0 + k, r0 + 3 + k, r0 + (k + 1) % 3] for r0 in (0, 3, 6) for k in range(3)] + [[r0 + (k + 1) % 3, r0 + 3 + k, r0 + 3 + (k + 1) % 3] for r0 in (0, 3) for k in range(3)]
        spine = Shape(rings, faces)
        spine.normal = np.repeat([way * 0.35 + d], 12, 0)
        spine.normal /= np.linalg.norm(spine.normal, axis=1, keepdims=True)
        light = random.uniform(0.8, 1.15)
        tone = np.repeat([linear("#8a6a4a") * 0.7, linear(dark), linear("#6b4a30"), linear("#ecd9b4")], 3, 0) * light
        spine.paint(tone)
        spine.colour[:, 3] = np.repeat([0.35, 0.65, 0.95, 1.0], 3)
        parts.append(spine)
    solid = [p for p in parts if len(p.at) != 12]
    spines = [p for p in parts if len(p.at) == 12]
    base = shade(join(solid), reach=0.25, looks=32, dark=0.25)
    base.colour[: len(body.at), :3] *= 0.45
    return join([base, *spines])


def frog():
    green, belly, dark = "#6f8f34", "#d9d9a4", "#3d4f1d"
    body = ball((0.105, 0.075, 0.135), green, 18, 12).move(0, 0.085, 0.02, turn(18, 0, 0))
    head = ball((0.092, 0.056, 0.085), green, 18, 11).move(0, 0.118, -0.095)
    for part in (body, head):
        low = np.clip((0.085 - part.at[:, 1]) * 22, 0, 1)[:, None]
        spots = np.clip(np.sin(part.at[:, 0] * 95) * np.sin(part.at[:, 2] * 80 + 1) * 5 - 2.2, 0, 1)[:, None] * (1 - low)
        part.paint(part.colour[:, :3] * (1 - low) + linear(belly) * low)
        part.paint(part.colour[:, :3] * (1 - spots * 0.7) + linear(dark) * spots * 0.7)
    parts = [body, head]
    for way in (-1, 1):
        parts.append(ball(0.030, green, 12, 8).move(way * 0.050, 0.158, -0.105))
        parts.append(ball(0.0245, "#d8a631", 12, 8).move(way * 0.057, 0.165, -0.115))
        parts.append(ball((0.010, 0.012, 0.020), "#0b0908", 8, 6).move(way * 0.074, 0.168, -0.124, turn(0, way * -35, 0)))
        thigh = tube([[way * 0.075, 0.075, 0.075], [way * 0.150, 0.090, 0.015], [way * 0.165, 0.045, 0.085]], [0.038, 0.036, 0.022], green, 9)
        shin = tube([[way * 0.165, 0.040, 0.085], [way * 0.150, 0.020, 0.140], [way * 0.170, 0.012, 0.060]], [0.022, 0.015, 0.010], green, 8)
        arm = tube([[way * 0.070, 0.080, -0.070], [way * 0.112, 0.045, -0.090], [way * 0.108, 0.010, -0.130]], [0.022, 0.016, 0.011], green, 8)
        parts += [thigh, shin, arm]
        for k in (-1, 0, 1):
            parts.append(tube([[way * 0.108, 0.009, -0.130], [way * 0.108 + k * 0.020, 0.005, -0.162]], [0.007, 0.005], dark, 5))
            parts.append(tube([[way * 0.170, 0.010, 0.060], [way * 0.176 + k * 0.024, 0.005, 0.005]], [0.008, 0.005], dark, 5))
    mouth = tube([[np.sin(a) * 0.088, 0.112 + 0.006 * np.cos(a * 2), -0.095 - np.cos(a) * 0.080] for a in np.linspace(-1.2, 1.2, 9)], 0.003, "#2b3512", 4)
    return finish(join([*parts, mouth]), 0.12)


def duck(white=True):
    """A runner duck: a wine bottle with feet."""
    main, wing, bill = ("#f3ecdc", "#e2d6bd", "#e39a2a") if white else ("#a9764a", "#7d5434", "#6d7440")
    spine = [[0, 0.17, 0.155], [0, 0.20, 0.09], [0, 0.26, 0.03], [0, 0.35, -0.02], [0, 0.45, -0.055], [0, 0.56, -0.070], [0, 0.64, -0.078]]
    body = tube(spine, [0.018, 0.078, 0.108, 0.098, 0.062, 0.038, 0.034], main, 18)
    head = ball((0.044, 0.042, 0.060), main, 14, 9).move(0, 0.668, -0.094)
    parts = [body, head, ball((0.024, 0.012, 0.050), bill, 11, 7).move(0, 0.655, -0.165, turn(-8, 0, 0)), tube([[0, 0.19, 0.13], [0, 0.23, 0.20], [0, 0.25, 0.215]], [0.045, 0.024, 0.0], main, 9)]
    for way in (-1, 1):
        parts.append(ball((0.022, 0.095, 0.062), wing, 13, 9).move(way * 0.102, 0.285, 0.035, turn(38, 0, way * 7)))
        parts.append(ball(0.0085, "#16110e", 7, 5).move(way * 0.040, 0.680, -0.108))
        shin = tube([[way * 0.045, 0.18, 0.055], [way * 0.050, 0.02, 0.050]], [0.013, 0.010], "#e08a28", 7)
        web = Shape([[way * 0.05, 0.016, 0.065], [way * 0.05 - 0.042, 0.010, -0.035], [way * 0.05, 0.014, -0.048], [way * 0.05 + 0.042, 0.010, -0.035]], [[0, 2, 1], [0, 3, 2]], None, "#e08a28")
        web.normal[:] = (0, 1, 0)
        parts.append(leg(join([shin, web]).wind(), 0.0 if way > 0 else 0.5, 0.060))
    return finish(join(parts), 0.2)


if __name__ == "__main__":
    save("slugs", slugs())
    save("helpers", {"hedgehog": hedgehog(), "frog": frog(), "duck": duck(), "brown_duck": duck(False)})
