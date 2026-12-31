"""Everything you can put out: python kit.py

Each stands on nothing, in the middle, at the size it is in the bed. `ring` is one unit out from the middle, for
the game to fit round a plant.
"""
import numpy as np

from shapes import TAU, Shape, ball, grid, join, lathe, linear, lump, mix, save, shade, tube, turn

random = np.random.default_rng(31)


def disc(radius, y, colour, around=28):
    made = lathe([(0.0, y), (radius * 0.5, y), (radius, y)], colour, around)
    if made.normal[:, 1].mean() < 0:
        made.faces = made.faces[:, ::-1]
        made.smooth()
    return made


def outward(shape):
    """Turns a lathe the right way out."""
    middle = shape.at.mean(0)
    if np.einsum("ij,ij->i", shape.normal, shape.at - middle).mean() < 0:
        shape.faces = shape.faces[:, ::-1]
        shape.smooth()
    return shape


def dish(outline, colour, around=28):
    """A bowl from its outline: up the outside, over the rim and down the inside."""
    made = lathe(outline, colour, around)
    rim = int(np.argmax([y for _, y in outline]))
    outside = made.at[:, 1] < outline[rim][1]
    first = np.repeat(np.arange(len(outline)), around + 1) < rim
    radial = np.einsum("ij,ij->i", made.normal[:, [0, 2]], made.at[:, [0, 2]])
    if radial[first & outside].mean() < 0:
        made.faces = made.faces[:, ::-1]
        made.smooth()
    return made


def beer():
    """A terracotta saucer sunk in the soil, full of best bitter."""
    pot = dish([(0.20, 0.0), (0.26, 0.02), (0.335, 0.085), (0.345, 0.105), (0.320, 0.108), (0.300, 0.085), (0.285, 0.060)], "#b9663f")
    drink = disc(0.302, 0.082, "#d98a1c")
    drink.paint(mix("#f0a62c", "#b9650f", np.clip(np.hypot(drink.at[:, 0], drink.at[:, 2]) / 0.3, 0, 1)[:, None] ** 2))
    foam = []
    for i in range(46):
        a = random.uniform(0, TAU)
        r = 0.285 - abs(random.normal(0, 0.035)) if i < 36 else random.uniform(0.02, 0.2)
        s = random.uniform(0.010, 0.026)
        foam.append(ball((s, s * 0.5, s), "#fff4da", 8, 4).move(np.cos(a) * r, 0.083, np.sin(a) * r))
    return shade(join([pot, drink, *foam]), reach=0.2, looks=40, dark=0.35)


def ring():
    """A strip of copper stood on edge, joined where it's been bent round, a bit wavy."""
    around = 88

    def strip(u, v):
        a = u * TAU
        wave = 0.010 * np.sin(a * 5) + 0.006 * np.sin(a * 11 + 1)
        # Round its edge: inside, over the top, outside.
        across = np.interp(v, [0, 0.4, 0.5, 0.6, 1], [-0.012, -0.014, 0.0, 0.014, 0.012])
        up = np.interp(v, [0, 0.4, 0.5, 0.6, 1], [0.0, 0.118, 0.125, 0.118, 0.0])
        r = 1.0 + wave + across
        return r * np.cos(a), up, r * np.sin(a)

    band = grid(strip, around, 8, "#d9783f")
    out = np.einsum("ij,ij->i", band.normal[:, [0, 2]], band.at[:, [0, 2]])
    if out[band.uv[:, 1] > 0.8].mean() < 0:
        band.faces = band.faces[:, ::-1]
        band.smooth()
    a = band.uv[:, 0] * TAU
    shine = 0.5 + 0.5 * np.sin(a * 9 + np.sin(a * 4) * 2)
    green = np.clip(np.sin(a * 7 + 2) * np.sin(a * 3) * 3 - 1.6, 0, 1) * np.clip(1 - band.at[:, 1] * 9, 0, 1)
    tone = mix("#c4632d", "#f5a068", shine[:, None])
    band.paint(tone * (1 - green[:, None]) + linear("#5ba38a") * green[:, None])
    rivets = [ball((0.018, 0.018, 0.012), "#f7b988", 8, 5).move(1.012 * np.cos(t), y, 1.012 * np.sin(t)) for t in (0.02, 0.09) for y in (0.03, 0.09)]
    return shade(join([band, *rivets]), reach=0.12, looks=24, dark=0.4)


def shells():
    """Eggs you've had, crushed up a bit."""
    bits = []
    for i in range(40):
        far = 0.40 * np.sqrt((i + 0.4) / 40)
        a = i * 2.39996 + random.normal(0, 0.2)
        size = random.uniform(0.045, 0.085)
        tone = mix("#f7efe0", "#d9ab7c", random.choice([0.0, 0.1, 0.55, 0.9]))
        # A curved bit of shell: a piece of a ball, broken round the edge.
        r = size
        edge = random.uniform(0.6, 1.15, 9)
        edge[-1] = edge[0]

        def bit(u, v, r=r, edge=edge):
            t = u * np.interp(v, np.linspace(0, 1, 9), edge)
            b = v * TAU
            return r * np.sin(t) * np.cos(b), r * (np.cos(t) - 0.75), r * np.sin(t) * np.sin(b)

        made = grid(bit, 3, 8, tone)
        if made.normal[:, 1].mean() < 0:
            made.faces = made.faces[:, ::-1]
            made.smooth()
        inside = made.copy()
        inside.faces = inside.faces[:, ::-1]
        inside.normal = -inside.normal
        inside.paint(mix("#fffaf0", "#e8d3b8", 0.3))
        whole = join([made, inside])
        whole.move(np.cos(a) * far, 0.028 + random.uniform(0, 0.02), np.sin(a) * far, turn(random.uniform(-70, 70) if i % 4 else 180, random.uniform(0, 360), random.uniform(-40, 40)))
        bits.append(whole)
    made = join(bits)
    made.at[:, 1] = np.maximum(made.at[:, 1], 0.004)
    return shade(made, reach=0.12, looks=32, dark=0.4)


def lettuce():
    """A round one, out of next door's row."""
    leaves = []
    for ring_, (many, long, lift, tone) in enumerate([(7, 0.36, 0.35, 0.0), (6, 0.29, 0.85, 0.35), (5, 0.20, 1.25, 0.7), (3, 0.12, 1.5, 1.0)]):
        for k in range(many):
            a0 = k * TAU / many + ring_ * 0.5 + random.normal(0, 0.08)
            wide = long * 0.62
            phase = random.uniform(0, TAU)

            def leaf(u, v, long=long, lift=lift, wide=wide, phase=phase):
                w = v * 2 - 1
                fat = np.sin(np.pi * np.clip(u, 0, 1) ** 0.62 * 0.86) ** 0.7
                edge = np.abs(w) ** 3 + np.clip(u - 0.75, 0, 1) * 2.2
                frill = 0.040 * edge * np.sin(v * 22 + u * 19 + phase)
                out = np.sin(u * 1.35) * long * np.cos(lift * 0.72) + 0.02
                up = np.sin(u * 1.9) * long * 0.75 * np.sin(lift) + 0.035 - 0.07 * u * u * (1.2 - lift) + 0.06 * w * w * fat
                return w * wide * fat, np.maximum(up + frill, 0.012), out + frill * 0.4

            made = grid(leaf, 9, 10, "#8fc93f")
            if made.normal[:, 1].mean() < 0:
                made.faces = made.faces[:, ::-1]
                made.smooth()
            u, w = made.uv[:, 0], np.abs(made.uv[:, 1] * 2 - 1)
            pale = np.clip(1 - w * 3.2, 0, 1) * np.clip(1.1 - u, 0, 1)
            vein = np.clip(1 - np.abs(((w * 1.3 - u) * 6) % 1 - 0.5) * 7, 0, 1) * 0.25
            body = mix(mix("#5da02a", "#a8d84c", tone), mix("#8ccc3c", "#d9f08a", tone), u[:, None])
            made.paint(body * (1 - np.maximum(pale, vein)[:, None]) + linear("#eaf5c0") * np.maximum(pale, vein)[:, None])
            back = made.copy()
            back.faces = back.faces[:, ::-1]
            back.normal = -back.normal
            back.at = back.at - made.normal * 0.002
            leaves.append(join([made, back]).move(turned=turn(0, np.degrees(a0), 0)))
    return shade(join(leaves), reach=0.2, looks=32, dark=0.22)


def catfood():
    bowl = dish([(0.16, 0.0), (0.225, 0.0), (0.215, 0.06), (0.185, 0.105), (0.170, 0.108), (0.155, 0.070), (0.13, 0.050)], "#3f7fae", 26)
    fish = [disc(0.158, 0.066, "#5d3322", 20)]
    for i in range(26):
        a, r = i * 2.39996, 0.145 * np.sqrt((i + 0.3) / 26)
        points = random.normal(0, 1, (9, 3))
        points = points / np.linalg.norm(points, axis=1, keepdims=True) * [0.036, 0.024, 0.030] * random.uniform(0.7, 1.15)
        fish.append(lump(points, mix("#6e3c26", "#b06a42", random.random())).move(np.cos(a) * r, 0.080 + 0.022 * (1 - r / 0.15), np.sin(a) * r))
    # Paws round the outside.
    for k in range(5):
        a = k * TAU / 5
        for dx, dy, s in ((0, 0.036, 0.016), (-0.016, 0.060, 0.007), (0, 0.066, 0.007), (0.016, 0.060, 0.007)):
            b = a + dx / 0.215
            fish.append(ball((s, s, 0.004), "#f4ead0", 8, 5).move(turned=turn(-9, 0, 0)).move(0, dy, 0.219).move(turned=turn(0, np.degrees(b), 0)))
    return shade(join([bowl, *fish]), reach=0.16, looks=32, dark=0.3)


def grapefruit():
    """Half of one, upside down, with a doorway."""
    def skin(u, v):
        a, b = u * np.pi * 0.5, v * TAU
        r = 0.235 * (1 + 0.012 * np.sin(b * 3) + 0.006 * np.sin(b * 31) * np.sin(u * 40))
        up = np.cos(a) * 0.205
        gap = np.exp(-(((b - 1.6) / 0.42) ** 2)) * 0.085
        return r * np.sin(a) * np.cos(b), np.maximum(up, gap * np.clip((u - 0.5) * 2, 0, 1)), r * np.sin(a) * np.sin(b)

    top = grid(skin, 16, 44, "#f2a03a")
    if top.normal[:, 1].mean() < 0:
        top.faces = top.faces[:, ::-1]
        top.smooth()
    b, u = top.uv[:, 1] * TAU, top.uv[:, 0]
    pits = 0.5 + 0.5 * np.sin(b * 34 + np.sin(u * 30) * 2) * np.sin(u * 46)
    blush = np.clip(np.sin(b * 1.0 + 0.6) * 0.6 + 0.2, 0, 1)
    top.paint(mix("#f7b23f", "#ee7f3a", blush[:, None]) * (0.86 + 0.18 * pits[:, None]))
    under = top.copy()
    under.faces = under.faces[:, ::-1]
    under.at = under.at * [0.90, 0.88, 0.90]
    under.normal = -under.normal
    under.paint("#f6d9c0")
    stalk = ball((0.018, 0.008, 0.018), "#7d8a3f", 9, 5).move(0, 0.205, 0)
    return shade(join([top, under, stalk]), reach=0.15, looks=32, dark=0.2)


def wool():
    bits = []
    for i in range(70):
        a, r = i * 2.39996, 0.40 * np.sqrt((i + 0.4) / 70)
        long = random.uniform(0.03, 0.055)
        d = turn(random.uniform(-25, 25), random.uniform(0, 360), 90)
        rod = tube([[0, -long, 0], [0, -long * 0.8, 0], [0, long * 0.8, 0], [0, long, 0]], [0.006, 0.019, 0.019, 0.006], mix("#cfc3ad", "#8f8371", random.random()), 7)
        bits.append(rod.move(np.cos(a) * r, 0.02 + 0.03 * max(0, 1 - r / 0.3), np.sin(a) * r, d))
    for i in range(14):
        a, r = random.uniform(0, TAU), random.uniform(0, 0.4)
        w = random.uniform(0.02, 0.05)
        curl = [[np.cos(a) * r + w * np.cos(t), 0.035 + 0.02 * np.sin(t * 2), np.sin(a) * r + w * np.sin(t)] for t in np.linspace(0, 5, 9)]
        bits.append(tube(curl, 0.004, "#e6dcc6", 4))
    return shade(join(bits), reach=0.1, looks=24, dark=0.35)


def worms():
    """You can't see the worms. You can see the packet, and where you've been with the can."""
    packet = grid(lambda u, v: (0.115 * (v * 2 - 1), 0.020 + 0.030 * np.sin(np.pi * u) * np.sin(np.pi * v), 0.155 * (u * 2 - 1)), 10, 8, "#f2ead6")
    if packet.normal[:, 1].mean() < 0:
        packet.faces = packet.faces[:, ::-1]
        packet.smooth()
    u, v = packet.uv[:, 0], packet.uv[:, 1]
    band = ((u > 0.18) & (u < 0.42))[:, None]
    packet.paint(np.where(band, linear("#3f8f5a"), linear("#f2ead6")))
    wiggles = []
    for k in range(3):
        line = [[-0.05 + 0.05 * k + 0.010 * np.sin(t * 5 + k), 0.052, 0.02 + 0.075 * t] for t in np.linspace(0, 1, 8)]
        wiggles.append(tube(line, 0.0055, "#d9738a", 5))
    flap = lump([[-0.115, 0.018, -0.155], [0.115, 0.018, -0.155], [-0.115, 0.028, -0.155], [0.115, 0.028, -0.155], [-0.115, 0.030, -0.185], [0.115, 0.030, -0.185]], "#dccfb0")
    packet = join([packet, flap, *wiggles])
    # Drops lying about on the soil.
    drops = []
    for i in range(60):
        a, r = i * 2.39996, 0.25 + 1.75 * np.sqrt((i + 0.5) / 60)
        s = random.uniform(0.014, 0.030)
        drops.append(ball((s, s * 0.4, s), "#a9e6d8", 7, 4).move(np.cos(a) * r + random.normal(0, 0.05), 0.012, np.sin(a) * r + random.normal(0, 0.05)))
    alone = shade(packet.copy(), reach=0.08, looks=20, dark=0.5)
    return shade(join([packet.move(turned=turn(0, 24, 0)), *drops]), reach=0.08, looks=20, dark=0.5), alone


def pond():
    """A washing-up bowl, sunk in, with a brick to get out by and a bit of weed."""
    bowl = dish([(0.42, 0.0), (0.50, 0.02), (0.545, 0.085), (0.565, 0.090), (0.560, 0.105), (0.520, 0.105), (0.495, 0.060), (0.45, 0.03)], "#c23c46", 36)
    bowl.at[:, 0] *= 1.0
    squared = np.abs(np.sin(2 * np.arctan2(bowl.at[:, 2], bowl.at[:, 0])))
    bowl.at[:, [0, 2]] *= (1 + 0.075 * squared)[:, None]
    bowl.smooth()
    from shapes import box

    step = box(0.20, 0.10, 0.12, "#a4583f", 0.012).move(0.30, 0.055, 0.28, turn(6, 38, -8))
    pads = []
    for x, z, r in ((-0.20, -0.18, 0.085), (-0.31, 0.02, 0.060), (-0.12, -0.32, 0.055)):
        pad = lathe([(0.0, 0.0), (r * 0.6, 0.002), (r, 0.0)], "#5f9a3a", 14)
        if pad.normal[:, 1].mean() < 0:
            pad.faces = pad.faces[:, ::-1]
            pad.smooth()
        keep = np.abs(np.arctan2(pad.at[pad.faces].mean(1)[:, 2], pad.at[pad.faces].mean(1)[:, 0]) - 0.7) > 0.22
        pad.faces = pad.faces[keep]
        pads.append(pad.move(x, 0.090, z))
    pads.append(ball((0.03, 0.026, 0.03), "#f2c7d6", 9, 6).move(-0.19, 0.105, -0.17))
    stones = []
    for i in range(18):
        a = i * TAU / 18 + random.normal(0, 0.08)
        p = random.normal(0, 1, (10, 3))
        p = p / np.linalg.norm(p, axis=1, keepdims=True) * [0.07, 0.045, 0.06] * random.uniform(0.7, 1.2)
        stones.append(lump(p, mix("#8d8272", "#c9bfac", random.random())).move(np.cos(a) * 0.67, 0.02, np.sin(a) * 0.67))
    return shade(join([bowl, step, *pads, *stones]), reach=0.25, looks=32, dark=0.25)


def water():
    made = disc(0.535, 0.083, "#ffffff", 36)
    a = np.arctan2(made.at[:, 2], made.at[:, 0])
    made.at[:, [0, 2]] *= (1 + 0.075 * np.abs(np.sin(2 * a)))[:, None]
    return made


def mound():
    """Soil lifting."""
    parts = []

    def hill(u, v):
        a = v * TAU
        r = u * 0.30 * (1 + 0.12 * np.sin(a * 5))
        return r * np.cos(a), 0.10 * np.cos(u * np.pi / 2) ** 1.3 + 0.012 * np.sin(a * 7 + u * 9) * u - 0.004, r * np.sin(a)

    top = grid(hill, 8, 22, "#4a3222")
    if top.normal[:, 1].mean() < 0:
        top.faces = top.faces[:, ::-1]
        top.smooth()
    parts.append(top)
    for i in range(34):
        a, r = i * 2.39996, 0.33 * np.sqrt((i + 0.4) / 34)
        p = random.normal(0, 1, (9, 3))
        p = p / np.linalg.norm(p, axis=1, keepdims=True) * random.uniform(0.016, 0.045)
        parts.append(lump(p, mix("#3b271a", "#7a5538", random.random())).move(np.cos(a) * r, 0.10 * np.cos(min(1, r / 0.3) * np.pi / 2), np.sin(a) * r))
    return shade(join(parts), reach=0.12, looks=24, dark=0.35)


if __name__ == "__main__":
    watered, packet = worms()
    save("kit", {"beer": beer(), "ring": ring(), "shells": shells(), "lettuce": lettuce(), "catfood": catfood(), "grapefruit": grapefruit(), "wool": wool(), "worms": watered, "packet": packet, "pond": pond(), "water": water(), "mound": mound()})
