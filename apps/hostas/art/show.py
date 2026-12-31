"""The village hall, the marquee, the table everything's judged on, and the people who come to look round."""
import numpy as np

from gardens import lay, pot, random, tint, wrap
from shapes import TAU, Shape, ball, box, grid, join, lathe, linear, mix, save, shade, tube, turn

WIDE, HIGH, DEEP = 6.4, 1.25, 1.7
BACK = -2.1


def table():
    """A trestle under a white cloth that's too long for it."""
    cloth = "#dcd8cb"
    top = box(WIDE, 0.05, DEEP, cloth, 0.02).move(0, HIGH, 0)
    skirts = []
    for z, facing in ((DEEP / 2, 1),):
        def fold(u, v):
            x = (u - 0.5) * WIDE
            out = (0.03 + 0.05 * v) * np.sin(x * 9.0 + np.sin(x * 2.1) * 2) * v**0.6
            return x, HIGH + 0.02 - v * 0.98, z + 0.01 + out * facing
        skirts.append(grid(fold, 150, 10, cloth))
        skirts[-1].smooth()
        if skirts[-1].normal[:, 2].mean() * facing < 0:
            skirts[-1].faces = skirts[-1].faces[:, ::-1]
            skirts[-1].smooth()
    legs = [box(0.07, 1.2, 0.07, "#a27a4a", 0.01).move(x, 0.6, z) for x in (-WIDE / 2 + 0.4, WIDE / 2 - 0.4) for z in (-0.6, 0.6)]
    return join([top, *skirts, *legs])


def flags(x0, x1, y, z, sag=0.35, many=15, colours=("#d8402f", "#f2ecd8", "#3f74b4", "#e8b83a", "#4f9a55")):
    """A string of bunting."""
    x = np.linspace(x0, x1, many * 2 + 1)
    t = np.linspace(-1, 1, many * 2 + 1)
    line = np.stack([x, y - sag * (1 - t**2), np.full_like(x, z)], 1)
    made = [tube(line, 0.012, "#efe9da", 4)]
    for i in range(many):
        a, b, c = line[i * 2], line[i * 2 + 2], line[i * 2 + 1]
        low = c + [0, -(x1 - x0) / many * 0.95, random.uniform(-0.05, 0.05)]
        front = Shape([a + [0.03, 0, 0.004], b - [0.03, 0, -0.004], low + [0, 0, 0.004]], [[0, 2, 1]], None, colours[i % len(colours)])
        back = Shape([a + [0.03, 0, -0.004], b - [0.03, 0, 0.004], low - [0, 0, 0.004]], [[0, 1, 2]], None, colours[i % len(colours)])
        made += [front, back]
    return join(made)


def cup(size=1.0):
    silver = "#c9ced2"
    body = lathe([(0, 0), (0.16, 0), (0.16, 0.05), (0.13, 0.07), (0.03, 0.12), (0.03, 0.22), (0.10, 0.28), (0.17, 0.42), (0.185, 0.60), (0.20, 0.62), (0.17, 0.60), (0.12, 0.42), (0, 0.34)], silver, 26)
    base = lathe([(0, 0), (0.2, 0), (0.2, 0.09), (0.16, 0.1), (0, 0.1)], "#2a1c14", 20).move(0, -0.1, 0)
    ears = []
    for way in (-1, 1):
        a = np.linspace(-1.35, 1.35, 10)
        ears.append(tube(np.stack([way * (0.16 + 0.12 * np.cos(a)), 0.45 + 0.13 * np.sin(a), a * 0], 1), 0.014, silver, 7))
    return join([body, base, *ears]).move(0, 0.1, 0, None, size)


def hall():
    """Green to about here, and cream above. They're all like that."""
    parts = []
    for i in range(46):
        x = -8 + i * 0.35
        parts.append(tint(box(0.335, 1.9, 0.05, "#5f8a6d", 0.012).move(x, 0.95, BACK), 0.95, 1.04, 0.01))
    parts.append(box(17, 0.12, 0.12, "#d6ccb0", 0.02).move(0, 1.94, BACK + 0.02))
    parts.append(box(17, 4.2, 0.05, "#d6cba9").move(0, 4.05, BACK - 0.02))
    # The noticeboard.
    board = [box(1.7, 1.1, 0.05, "#8d6238", 0.02), box(1.56, 0.96, 0.06, "#b98d57")]
    for i, (x, y, w, h, c) in enumerate(((-0.5, 0.18, 0.4, 0.5, "#f7f3e4"), (0.02, 0.2, 0.42, 0.3, "#f1d9a0"), (0.5, 0.12, 0.36, 0.52, "#cfe2ee"), (0.0, -0.22, 0.44, 0.34, "#f3c9c0"), (-0.5, -0.32, 0.3, 0.2, "#d6e8c4"))):
        board.append(box(w, h, 0.012, c).move(x, y, 0.038, turn(0, 0, random.uniform(-4, 4))))
        for k in range(3):
            board.append(box(w * random.uniform(0.5, 0.75), 0.018, 0.006, "#59606a").move(x, y + h * (0.25 - k * 0.2), 0.05))
        board.append(ball(0.018, "#c93a2c", 7, 5).move(x, y + h * 0.42, 0.05))
    parts.append(join(board).move(-1.9, 3.0, BACK + 0.04))
    # The clock's eight minutes slow.
    face = [lathe([(0, 0), (0.40, 0), (0.42, 0.03), (0.40, 0.07), (0.36, 0.05), (0, 0.02)], "#2c2a28", 30), lathe([(0.355, 0.050), (0, 0.054)], "#faf6ea", 30)]
    for i in range(12):
        a = i * TAU / 12
        face.append(box(0.02, 0.01, 0.06, "#2c2a28").move(np.sin(a) * 0.30, 0.055, np.cos(a) * 0.30, turn(0, np.degrees(a), 0)))
    face += [box(0.024, 0.01, 0.2, "#1c1a18").move(0.07, 0.06, -0.06, turn(0, -50, 0)), box(0.018, 0.01, 0.28, "#1c1a18").move(0, 0.065, -0.13)]
    parts.append(join(face).move(1.9, 3.15, BACK + 0.03, turn(90, 0, 0)))
    parts.append(flags(-8, 8, 4.35, BACK + 0.12, 0.4, 30))
    # A stack of chairs nobody's needed.
    for k in range(5):
        chair = [box(0.72, 0.05, 0.6, "#b5562f", 0.02).move(0, 0.62, 0), box(0.72, 0.42, 0.05, "#b5562f", 0.02).move(0, 1.1, -0.32, turn(-9, 0, 0))]
        chair += [tube([[x, 0, z], [x, 0.62, z * 0.9]], 0.022, "#8d9296", 6) for x in (-0.32, 0.32) for z in (-0.3, 0.3)]
        chair += [tube([[x, 0.62, -0.29], [x, 1.3, -0.37]], 0.022, "#8d9296", 6) for x in (-0.32, 0.32)]
        parts.append(join(chair).move(4.3, k * 0.12, -1.2, turn(0, -14, 0)))
    floor = []
    z = BACK - 0.1
    while z < 9:
        x = -9 + random.uniform(-1, 0)
        while x < 9:
            long = random.uniform(1.6, 2.6)
            floor.append(tint(wrap(box(long - 0.012, 0.05, 0.27, "#ffffff", 0.006).move(x + long / 2, -0.025, z), 1.4, True), 0.85, 1.12, 0.03))
            x += long
        z += 0.28
    return join(parts), join(floor)


def marquee():
    parts = []

    def canvas(u, v):
        x = (u - 0.5) * 18
        return x, v * 7.0, BACK - 0.05 + 0.10 * np.sin(x * 2.6) * (1 - v * 0.5) + 0.02 * np.sin(x * 11)

    wall = grid(canvas, 220, 8, "#f6f2e6")
    if wall.normal[:, 2].mean() < 0:
        wall.faces = wall.faces[:, ::-1]
        wall.smooth()
    stripe = np.sin(wall.at[:, 0] * 2.6 + 0.6) > 0.1
    wall.paint(np.where(stripe[:, None], linear("#b9cdb6"), linear("#e2dccb")))
    parts.append(wall)
    for x in (-3.3, 3.3):
        parts.append(tube([[x, 0, BACK + 0.35], [x, 7, BACK + 0.35]], 0.055, "#9b7443", 12))
        for way in (-1, 1):
            parts.append(tube([[x, 5.0, BACK + 0.35], [x + way * 2.2, 6.6, BACK + 0.2]], 0.014, "#d9cfb4", 5))
    parts.append(flags(-3.3, 3.3, 4.55, BACK + 0.4, 0.5, 14))
    parts.append(flags(-9.5, -3.3, 4.55, BACK + 0.4, 0.5, 13))
    parts.append(flags(3.3, 9.5, 4.55, BACK + 0.4, 0.5, 13))
    # Class 3. The sign's on a stick.
    parts.append(join([box(0.9, 0.62, 0.04, "#f7f2df", 0.012), box(0.78, 0.05, 0.05, "#3f7a4a").move(0, 0.2, 0), box(0.5, 0.035, 0.05, "#59606a").move(0, 0.05, 0), box(0.6, 0.035, 0.05, "#59606a").move(0, -0.08, 0)]).move(-3.3, 2.7, BACK + 0.45))
    for i in range(3):
        bale = box(1.3, 0.62, 0.7, "#d5b258", 0.05)
        parts.append(tint(bale, 0.9, 1.05).move((4.25, 4.5, -4.4)[i], (0.31, 0.93, 0.31)[i], -1.35, turn(0, (6, -9, 14)[i], 0)))
        for k in range(90):
            a = np.array([(4.25, 4.5, -4.4)[i], (0.31, 0.93, 0.31)[i], -1.35]) + random.uniform(-1, 1, 3) * [0.62, 0.30, 0.0] + [0, 0, 0.35]
            parts.append(box(0.16, 0.008, 0.008, mix("#b18f3c", "#f0d684", random.random())).move(*a, turn(random.uniform(-20, 20), random.uniform(-30, 30), random.uniform(-40, 40))))
    return join(parts), lay(-9, 9, BACK - 0.2, 9, 0.0, 0.6, tint="#dfeccb")


def rosette(petals, deep):
    """Two rounds of pleated ribbon and a middle, with two tails."""
    parts = []
    for r, z, colour in ((0.19, 0.0, deep), (0.155, 0.02, petals)):
        def pleat(u, v):
            a = u * TAU
            out = r * (0.35 + 0.65 * v) * (1 + 0.05 * np.sin(a * 14) * v)
            return np.cos(a) * out, np.sin(a) * out, z + 0.022 * np.sin(a * 28) * v
        ring = grid(pleat, 112, 3, colour)
        if ring.normal[:, 2].mean() < 0:
            ring.faces = ring.faces[:, ::-1]
            ring.smooth()
        parts.append(ring)
    parts.append(lathe([(0, 0), (0.085, 0), (0.088, 0.012), (0.06, 0.02), (0, 0.02)], "#fbf5e2", 24).move(0, 0, 0.03, turn(90, 0, 0)))
    for way in (-1, 1):
        tail = box(0.075, 0.30, 0.008, mix(petals, deep, 0.4)).move(way * 0.055, -0.25, -0.012, turn(0, 0, way * 11))
        parts.append(tail)
    return join(parts)


def card():
    """Folded, so it stands up."""
    front = box(0.36, 0.24, 0.008, "#f3efe2").move(0, 0.115, 0.05, turn(-18, 0, 0))
    back = box(0.36, 0.24, 0.008, "#efe9d6").move(0, 0.115, -0.03, turn(18, 0, 0))
    lines = [box(w, 0.014, 0.004, "#565c66").move(0, 0.115 + y, 0.057 - y * 0.32, turn(-18, 0, 0)) for w, y in ((0.24, 0.05), (0.16, 0.01), (0.2, -0.03))]
    return join([front, back, *lines])


def visitor(coat, legs, hat, band, skirt=False):
    """From above it's mostly hat."""
    parts = []
    if skirt:
        parts.append(lathe([(0, 0.25), (0.27, 0.25), (0.20, 0.62), (0.15, 0.80), (0, 0.82)], legs, 18))
        parts += [tube([[x, 0, 0], [x, 0.3, 0]], 0.04, "#e0b394", 7) for x in (-0.08, 0.08)]
    else:
        parts += [tube([[x, 0, 0], [x, 0.75, 0]], [0.075, 0.095], legs, 9) for x in (-0.095, 0.095)]
    parts += [ball((0.065, 0.05, 0.11), "#3a2c22", 9, 6).move(x, 0.04, 0.05) for x in (-0.095, 0.095)]
    parts.append(lathe([(0, 0.70), (0.17, 0.70), (0.19, 0.95), (0.21, 1.15), (0.15, 1.28), (0.07, 1.32), (0, 1.32)], coat, 18))
    for way in (-1, 1):
        parts.append(tube([[way * 0.19, 1.18, 0], [way * 0.27, 0.98, 0.03], [way * 0.13, 0.92, 0.22]], [0.065, 0.055, 0.045], coat, 9))
        parts.append(ball(0.048, "#e0b394", 9, 6).move(way * 0.11, 0.92, 0.25))
    # Tea.
    parts.append(lathe([(0, 0), (0.09, 0), (0.095, 0.012), (0.03, 0.015), (0.045, 0.03), (0.06, 0.085), (0.052, 0.08), (0, 0.075)], "#fbf8ef", 16).move(0, 0.93, 0.27))
    parts.append(lathe([(0, 0), (0.05, 0), (0, 0.002)], "#9c5f2c", 12).move(0, 1.008, 0.27))
    parts.append(ball((0.125, 0.15, 0.13), "#e0b394", 14, 10).move(0, 1.44, 0.01))
    brim = 0.33 if hat != "#3f4a3c" else 0.20
    parts.append(lathe([(0, 0), (brim * 0.6, 0), (brim, -0.03), (brim, -0.018), (0.16, 0.022), (0.155, 0.09), (0.13, 0.135), (0.05, 0.15), (0, 0.145)], hat, 24).move(0, 1.52, 0))
    parts.append(lathe([(0.158, 0), (0.166, 0.004), (0.163, 0.05), (0.156, 0.052)], band, 24).move(0, 1.545, 0))
    return join(parts)


PEOPLE = {
    "person_0": ("#7f9cc4", "#e6dcc4", "#e9cf8c", "#c23b30", True),
    "person_1": ("#c96f5a", "#4a5570", "#efdca6", "#2f5d84", False),
    "person_2": ("#6d8f5c", "#c9b48a", "#dcbf78", "#3b3b3b", False),
    "person_3": ("#e8c65a", "#7a5a88", "#f4ead0", "#5b9a62", True),
    "person_4": ("#8a5f86", "#50585a", "#e4c884", "#e8e2cc", False),
    "person_5": ("#5f6b4e", "#7a6a4e", "#3f4a3c", "#26302a", False),
}

if __name__ == "__main__":
    walls, floor = hall()
    canvas, grass = marquee()
    for back, under in ((walls, floor), (canvas, grass)):
        whole = shade(join([back, under]), reach=1.2, looks=20, dark=0.35)
        back.colour = whole.colour[: len(back.at)]
        under.colour = whole.colour[len(back.at) :]
    empty = pot(0, 0, 0.34)
    save("show", {
        "table": shade(table(), reach=0.5, looks=20, dark=0.5), "hall": walls, "boards": floor, "marquee": canvas, "grass": grass,
        "pot": shade(empty, reach=0.3, looks=20, dark=0.4), "card": card(), "cup": cup(),
        "first": rosette("#d23a30", "#9c231f"), "second": rosette("#4a86c8", "#285288"), "third": rosette("#e8b43c", "#94611c"),
        "bunting": join([flags(-6.4, 0, 2.35, -6.42, 0.4, 14), flags(0, 6.4, 2.35, -6.42, 0.4, 14), *[tube([[x, 0, -6.42], [x, 2.4, -6.42]], 0.04, "#e9e0c8", 8) for x in (-6.4, 0, 6.4)]]),
        **{name: shade(visitor(*look), reach=0.35, looks=20, dark=0.4) for name, look in PEOPLE.items()},
    })
