"""What's stamped on the coins. All our own: no real coin looks like any of these."""
import math

import numpy as np

from coins import MIDDLE, Stamp


def star(middle_x, middle_y, out, inner, points=5, turn=-90):
    return [(middle_x + (out if i % 2 == 0 else inner) * math.cos(math.radians(turn + i * 180 / points)), middle_y + (out if i % 2 == 0 else inner) * math.sin(math.radians(turn + i * 180 / points))) for i in range(points * 2)]


def tuppence_front():
    face = Stamp()
    face.beads(56, 0.885, 21)
    face.text("2", 760, y=-20, lift=1.25, edge=34)
    face.round_text("TUPPENCE", 150, 0.70, 180, 108, below=True)
    for side in (-1, 1):
        face.raise_up(lambda pen, _: pen.polygon(star(MIDDLE + side * 440, MIDDLE + 20, 78, 34), fill=255), 0.8, 16)
    face.round_text("PENNY PIER", 104, 0.72, 0, 96)
    return face


def pier_back(sides=0):
    """The end of the pier, a gull over it and the tide under it."""
    face = Stamp()
    face.beads(56, 0.885, 21)

    def pier(pen, _):
        m, deck = MIDDLE, MIDDLE + 150
        pen.rectangle([m - 480, deck, m + 480, deck + 34], fill=255)
        for i in range(9):
            pen.rectangle([m - 440 + i * 108, deck + 20, m - 420 + i * 108, deck + 190], fill=255)
        pen.rectangle([m - 270, deck - 190, m + 270, deck - 14], fill=255)
        pen.polygon([(m - 330, deck - 200), (m + 330, deck - 200), (m + 230, deck - 300), (m - 230, deck - 300)], fill=255)
        pen.pieslice([m - 170, deck - 450, m + 170, deck - 130], 180, 360, fill=255)
        pen.rectangle([m - 7, deck - 560, m + 7, deck - 430], fill=255)
        pen.polygon([(m + 7, deck - 560), (m + 105, deck - 522), (m + 7, deck - 484)], fill=255)

    face.raise_up(pier, 1.0, 14)

    def windows(pen, _):
        deck = MIDDLE + 150
        for i in range(6):
            x = MIDDLE - 235 + i * 80
            pen.rounded_rectangle([x, deck - 160, x + 48, deck - 40], 24, fill=255)

    face.sink(windows, 0.65, 9)

    def tide(pen, _):
        for row in range(2):
            y = MIDDLE + 360 + row * 105
            wide = 480 - row * 150
            points = [(MIDDLE + x, y - 26 * abs(math.sin((x + row * 60) * math.pi / 120))) for x in range(-wide, wide + 1, 6)]
            pen.line(points, fill=255, width=36, joint="curve")

    face.raise_up(tide, 0.85, 14)

    def gull(pen, _):
        x, y = MIDDLE - 330, MIDDLE - 330
        for side in (-1, 1):
            points = [(x + side * 150 * t, y - 95 * math.sin(math.pi * min(t * 1.15, 1)) * (1 - t * 0.35)) for t in np.linspace(0, 1, 30)]
            pen.line(points, fill=255, width=36, joint="curve")
        pen.ellipse([x - 26, y - 20, x + 26, y + 34], fill=255)

    face.raise_up(gull, 0.95, 16)
    return face


def shell_back():
    face = Stamp()
    face.ring(0.87, 40)
    m, foot = MIDDLE, MIDDLE + 390
    for i in range(9):
        a = math.radians(-90 + (i - 4) * 19)
        far = 760 - abs(i - 4) * 34

        def rib(pen, _, a=a, far=far):
            tip = (m + far * math.cos(a), foot + far * math.sin(a))
            side = (-math.sin(a) * far * 0.155, math.cos(a) * far * 0.155)
            pen.polygon([(m, foot), (tip[0] + side[0], tip[1] + side[1]), (tip[0] - side[0], tip[1] - side[1])], fill=255)
            r = far * 0.155
            pen.ellipse([tip[0] - r, tip[1] - r, tip[0] + r, tip[1] + r], fill=255)

        face.raise_up(rib, 1.15, 56)
    face.raise_up(lambda pen, _: pen.rounded_rectangle([m - 170, foot - 50, m + 170, foot + 60], 40, fill=255), 1.0, 26)
    return face


def gold_front():
    face = Stamp()
    face.beads(40, 0.875, 28)
    face.raise_up(lambda pen, _: pen.polygon(star(MIDDLE, MIDDLE + 20, 520, 226), fill=255), 1.35, 90)
    face.text("20", 260, y=30, lift=1.75, edge=16)
    return face


def sun_back():
    face = Stamp()
    face.beads(40, 0.875, 28)
    for i in range(16):
        turn = i * 22.5

        def ray(pen, _, turn=turn, far=560 if i % 2 == 0 else 440):
            a = math.radians(turn)
            across = (-math.sin(a) * 52, math.cos(a) * 52)
            near = (MIDDLE + 290 * math.cos(a), MIDDLE + 290 * math.sin(a))
            pen.polygon([(near[0] + across[0], near[1] + across[1]), (near[0] - across[0], near[1] - across[1]), (MIDDLE + far * math.cos(a), MIDDLE + far * math.sin(a))], fill=255)

        face.raise_up(ray, 1.0, 30)
    face.raise_up(lambda pen, _: pen.ellipse([MIDDLE - 260, MIDDLE - 260, MIDDLE + 260, MIDDLE + 260], fill=255), 1.3, 120)

    def smile(pen, _):
        for side in (-1, 1):
            pen.ellipse([MIDDLE + side * 90 - 24, MIDDLE - 80, MIDDLE + side * 90 + 24, MIDDLE - 14], fill=255)
        pen.arc([MIDDLE - 120, MIDDLE - 90, MIDDLE + 120, MIDDLE + 120], 25, 155, fill=255, width=26)

    face.sink(smile, 0.6, 8)
    return face


def shape(face, points, lift=1.0, edge=14):
    """A flat shape, given in dots from the middle."""
    face.raise_up(lambda pen, _: pen.polygon([(MIDDLE + x, MIDDLE + y) for x, y in points], fill=255), lift, edge)


def spots(face, places, lift=0.9, edge=14):
    def draw(pen, _):
        for x, y, r in places:
            pen.ellipse([MIDDLE + x - r, MIDDLE + y - r, MIDDLE + x + r, MIDDLE + y + r], fill=255)

    face.raise_up(draw, lift, edge)


def strokes(face, lines, thick=30, lift=0.95, edge=13):
    def draw(pen, _):
        for line in lines:
            pen.line([(MIDDLE + x, MIDDLE + y) for x, y in line], fill=255, width=thick, joint="curve")

    face.raise_up(draw, lift, edge)


def number(big, under, over, size=640):
    face = Stamp()
    face.ring(0.87, 40)
    face.text(big, size, y=-30, lift=1.25, edge=32)
    face.round_text(under, 132, 0.70, 180, 13 * len(under), below=True)
    face.round_text(over, 104, 0.72, 0, 9.6 * len(over))
    return face


def tower_back():
    face = Stamp()
    face.ring(0.87, 40)
    foot, top = 430, -500
    side = lambda y: 24 + 250 * ((y - top) / (foot - top)) ** 1.7
    heights = [top + (foot - top) * t for t in (0, 0.2, 0.4, 0.58, 0.74, 0.88, 1.0)]
    lines = [[(s * side(y), y) for y in np.linspace(top, foot, 30)] for s in (-1, 1)]
    for a, b in zip(heights, heights[1:]):
        lines += [[(-side(a), a), (side(b), b)], [(side(a), a), (-side(b), b)], [(-side(b), b), (side(b), b)]]
    strokes(face, lines, 28)
    shape(face, [(-95, -300), (95, -300), (80, -240), (-80, -240)], 1.15, 12)
    spots(face, [(0, -545, 40)], 1.2, 26)
    for x, y in ((-390, -150), (390, -150), (-450, 190), (450, 190)):
        shape(face, [(a - MIDDLE + x, b - MIDDLE + y) for a, b in star(MIDDLE, MIDDLE, 78, 34)], 0.8, 14)
    return face


def wheel_back():
    face = Stamp()
    face.beads(40, 0.875, 28)
    ring = lambda r: [(r * math.cos(i * math.tau / 72), -40 + r * math.sin(i * math.tau / 72)) for i in range(74)]
    strokes(face, [ring(430), ring(215)], 34)
    strokes(face, [[(0, -40), (430 * math.cos(i * math.tau / 12), -40 + 430 * math.sin(i * math.tau / 12))] for i in range(12)], 18, 0.7, 8)
    spots(face, [(470 * math.cos(i * math.tau / 12), -40 + 470 * math.sin(i * math.tau / 12), 52) for i in range(12)] + [(0, -40, 80)], 1.2, 30)
    strokes(face, [[(0, -40), (-250, 560)], [(0, -40), (250, 560)]], 40, 1.1, 18)
    return face


def anchor_back():
    face = Stamp()
    face.ring(0.87, 40)
    ring = [(95 * math.cos(i * math.tau / 40), -430 + 95 * math.sin(i * math.tau / 40)) for i in range(42)]
    arc = [(400 * math.sin(a), 90 + 360 * math.cos(a)) for a in np.linspace(-1.25, 1.25, 40)]
    strokes(face, [ring, [(0, -340), (0, 450)], arc, [(-230, -210), (230, -210)]], 74, 1.1, 34)
    for s in (-1, 1):
        shape(face, [(s * 480, 60), (s * 300, 220), (s * 440, 290)], 1.1, 26)
    return face


def skull_front():
    face = Stamp()
    face.beads(40, 0.875, 28)
    for turn in (35, 145):
        a = math.radians(turn)
        ends = [(s * 520 * math.cos(a), 90 + s * 520 * math.sin(a)) for s in (-1, 1)]
        strokes(face, [ends], 80, 0.8, 36)
        spots(face, [(x + s * 46 * math.sin(a), y - s * 46 * math.cos(a), 62) for x, y in ends for s in (-1, 1)], 0.85, 36)
    spots(face, [(0, -110, 330)], 1.5, 170)
    face.raise_up(lambda pen, _: pen.rounded_rectangle([MIDDLE - 180, MIDDLE + 80, MIDDLE + 180, MIDDLE + 330], 60, fill=255), 1.35, 60)
    face.sink(lambda pen, _: [pen.ellipse([MIDDLE + s * 135 - 88, MIDDLE - 160, MIDDLE + s * 135 + 88, MIDDLE + 20], fill=255) for s in (-1, 1)], 1.0, 22)
    face.sink(lambda pen, _: [pen.polygon([(MIDDLE, MIDDLE + 30), (MIDDLE - 44, MIDDLE + 110), (MIDDLE + 44, MIDDLE + 110)], fill=255)], 0.9, 14)
    face.sink(lambda pen, _: [pen.rectangle([MIDDLE + x - 10, MIDDLE + 200, MIDDLE + x + 10, MIDDLE + 330], fill=255) for x in (-90, -30, 30, 90)], 0.8, 8)
    return face


def map_back():
    """An X, some footprints and a palm tree. The usual."""
    face = Stamp()
    face.beads(40, 0.875, 28)
    strokes(face, [[(60, 40), (400, 380)], [(400, 40), (60, 380)]], 110, 1.3, 50)
    path = [(-460, 120), (-380, 260), (-250, 330), (-110, 320)]
    strokes(face, [[(x - 40, y - 12), (x + 40, y + 12)] for x, y in path], 44, 0.9, 20)
    strokes(face, [[(-150 - 60 * t * t, 90 - 380 * t) for t in np.linspace(0, 1, 12)]], 60, 1.0, 28)
    leaves = []
    for a in (-2.9, -2.3, -1.4, -0.6, 0.0):
        leaves.append([(-210 + 270 * t * math.cos(a), -290 + 270 * t * math.sin(a) + 190 * t * t) for t in np.linspace(0, 1, 14)])
    strokes(face, leaves, 58, 1.15, 28)
    return face


def rocket_back():
    face = Stamp()
    lean = math.radians(28)
    turn = lambda points: [(x * math.cos(lean) - y * math.sin(lean), x * math.sin(lean) + y * math.cos(lean)) for x, y in points]
    body = [(155 * math.sin(math.pi * t) ** 0.7 * (1 if t < 0.5 else 0.98), -470 + 760 * t) for t in np.linspace(0.0, 0.86, 30)]
    shape(face, turn(body + [(-x, y) for x, y in body[::-1]]), 1.35, 90)
    for s in (-1, 1):
        shape(face, turn([(s * 130, 20), (s * 300, 250), (s * 290, 370), (s * 110, 200)]), 1.0, 26)
    shape(face, turn([(-70, 215), (70, 215), (100, 330), (30, 300), (0, 460), (-30, 300), (-100, 330)]), 0.9, 22)
    face.sink(lambda pen, _: pen.ellipse([MIDDLE + turn([(0, -160)])[0][0] - 72, MIDDLE + turn([(0, -160)])[0][1] - 72, MIDDLE + turn([(0, -160)])[0][0] + 72, MIDDLE + turn([(0, -160)])[0][1] + 72], fill=255), 0.8, 20)
    for x, y, r in ((-330, -260, 80), (330, 260, 70), (-360, 160, 56), (390, -200, 50)):
        shape(face, [(a - MIDDLE + x, b - MIDDLE + y) for a, b in star(MIDDLE, MIDDLE, r, r * 0.3, 4)], 0.9, 14)
    return face


def moon_front():
    face = Stamp()
    face.beads(32, 0.875, 34)
    outer = [(470 * math.cos(a), 470 * math.sin(a)) for a in np.linspace(0.75, math.tau - 0.75, 60)]
    inner = [(190 + 370 * math.cos(a), 370 * math.sin(a)) for a in np.linspace(math.tau - 1.05, 1.05, 50)]
    shape(face, outer + inner, 1.45, 120)
    face.sink(lambda pen, _: [pen.ellipse([MIDDLE + x - r, MIDDLE + y - r, MIDDLE + x + r, MIDDLE + y + r], fill=255) for x, y, r in ((-330, -60, 52), (-270, 170, 38), (-190, -290, 40))], 0.6, 20)
    shape(face, [(a - MIDDLE + 190, b - MIDDLE) for a, b in star(MIDDLE, MIDDLE, 200, 86)], 1.2, 44)
    return face


def planet_back():
    face = Stamp()
    face.beads(32, 0.875, 34)
    ring = lambda r: [(r * math.cos(a) * math.cos(-0.4) - r * 0.3 * math.sin(a) * math.sin(-0.4), r * math.cos(a) * math.sin(-0.4) + r * 0.3 * math.sin(a) * math.cos(-0.4)) for a in np.linspace(0.0, math.tau, 80)]
    strokes(face, [ring(560)], 74, 0.8, 30)
    spots(face, [(0, 0, 310)], 1.5, 200)
    front = [p for p in ring(560) if p[1] > p[0] * math.tan(-0.4)]
    strokes(face, [sorted(front)], 74, 1.7, 30)
    return face


def big_front():
    face = Stamp()
    face.beads(56, 0.885, 21)
    face.text("2", 700, y=60, lift=1.25, edge=34)
    crown = [(-230, -330), (-270, -520), (-130, -430), (0, -580), (130, -430), (270, -520), (230, -330)]
    shape(face, crown, 1.1, 24)
    face.round_text("THE BIG TUPPENCE", 112, 0.70, 180, 160, below=True)
    return face


def teapot_back():
    """Nan's side of the coin."""
    face = Stamp()
    face.beads(56, 0.885, 21)
    handle = [(-250 - 170 * math.cos(a), 60 + 170 * math.sin(a)) for a in np.linspace(-1.35, 1.35, 30)]
    strokes(face, [handle], 58, 1.0, 28)
    shape(face, [(230, 190), (330, 60), (420, -120), (510, -110), (440, 60), (330, 260)], 1.05, 30)
    face.raise_up(lambda pen, _: pen.ellipse([MIDDLE - 330, MIDDLE - 180, MIDDLE + 330, MIDDLE + 340], fill=255), 1.5, 180)
    face.raise_up(lambda pen, _: pen.rounded_rectangle([MIDDLE - 200, MIDDLE + 300, MIDDLE + 200, MIDDLE + 370], 30, fill=255), 1.0, 24)
    face.raise_up(lambda pen, _: pen.pieslice([MIDDLE - 200, MIDDLE - 290, MIDDLE + 200, MIDDLE - 40], 180, 360, fill=255), 1.3, 50)
    spots(face, [(0, -310, 48)], 1.4, 34)
    steam = [[(x + 36 * math.sin(t * 5 + x), -400 - 200 * t) for t in np.linspace(0, 1, 16)] for x in (-130, 130)]
    strokes(face, steam, 30, 0.8, 13)
    face.sink(lambda pen, _: pen.polygon([(MIDDLE + 110 * 1.1 * math.sin(t) ** 3, MIDDLE + 90 - (100 * math.cos(t) - 38 * math.cos(2 * t) - 15 * math.cos(3 * t))) for t in np.linspace(0, math.tau, 40)], fill=255), 0.6, 14)
    return face


def clover_back():
    face = Stamp()
    face.beads(40, 0.875, 28)
    for i in range(4):
        a = math.tau * i / 4 + math.pi / 4
        x, y = 215 * math.cos(a), -60 + 215 * math.sin(a)
        across = (-math.sin(a), math.cos(a))
        spots(face, [(x + across[0] * s * 95 + 60 * math.cos(a), y + across[1] * s * 95 + 60 * math.sin(a), 138) for s in (-1, 1)] + [(x - 60 * math.cos(a), y - 60 * math.sin(a), 100)], 1.25, 80)
    strokes(face, [[(0, -60), (30, 260), (110, 480)]], 52, 1.0, 24)
    return face


def shooting_star():
    """What a coin turns into when it catches a star."""
    face = Stamp()
    face.beads(32, 0.875, 34)
    shape(face, [(a - MIDDLE + 90, b - MIDDLE + 90) for a, b in star(MIDDLE, MIDDLE, 430, 188, turn=-60)], 1.5, 100)
    face.text("X5", 210, x=90, y=100, lift=1.95, edge=14)
    strokes(face, [[(-560 + i * 40, -150 - i * 170), (-330 + i * 70, -20 - i * 150)] for i in range(3)], 52, 0.95, 24)
    return face


def orbit_back():
    face = Stamp()
    face.beads(32, 0.875, 34)
    ring = lambda turn: [(560 * math.cos(a) * math.cos(turn) - 190 * math.sin(a) * math.sin(turn), 560 * math.cos(a) * math.sin(turn) + 190 * math.sin(a) * math.cos(turn)) for a in np.linspace(0, math.tau, 80)]
    strokes(face, [ring(i * math.pi / 3 + 0.3) for i in range(3)], 34, 0.9, 15)
    spots(face, [(0, 0, 130)], 1.4, 100)
    spots(face, [(ring(i * math.pi / 3 + 0.3)[8 + i * 22]) + (62,) for i in range(3)], 1.2, 40)
    return face


def ghost_back():
    """You can see right through it, if you look."""
    face = Stamp()
    face.ring(0.87, 40)
    side = [(330 + 70 * t, -160 + 520 * t) for t in np.linspace(0, 1, 10)]
    hem = [(400 - 800 * t, 360 + 72 * math.cos(t * math.tau * 3.5)) for t in np.linspace(0, 1, 60)]
    top = [(330 * math.cos(a), -160 - 340 * math.sin(a)) for a in np.linspace(math.pi, 0, 40)]
    shape(face, side + hem + [(-x, y) for x, y in side[::-1]] + top, 1.4, 110)
    face.sink(lambda pen, _: [pen.ellipse([MIDDLE + s * 125 - 62, MIDDLE - 250, MIDDLE + s * 125 + 62, MIDDLE - 70], fill=255) for s in (-1, 1)] + [pen.ellipse([MIDDLE - 60, MIDDLE - 20, MIDDLE + 60, MIDDLE + 150], fill=255)], 1.0, 24)
    for x, y in ((-460, -330), (460, -330)):
        shape(face, [(a - MIDDLE + x, b - MIDDLE + y) for a, b in star(MIDDLE, MIDDLE, 74, 24, 4)], 0.9, 14)
    return face


def pumpkin_front():
    face = Stamp()
    face.beads(40, 0.875, 28)
    for x, wide in ((-300, 190), (300, 190), (-165, 215), (165, 215), (0, 200)):
        face.raise_up(lambda pen, _, x=x, wide=wide: pen.ellipse([MIDDLE + x - wide, MIDDLE - 290, MIDDLE + x + wide, MIDDLE + 400], fill=255), 1.35, 100)
    strokes(face, [[(0, -270), (20, -400), (90, -500)]], 90, 1.2, 40)
    face.sink(lambda pen, _: [pen.polygon([(MIDDLE + s * 90, MIDDLE + 20), (MIDDLE + s * 300, MIDDLE + 20), (MIDDLE + s * 215, MIDDLE - 160)], fill=255) for s in (-1, 1)], 1.3, 20)
    grin = [(-330, 110), (-200, 175), (-150, 130), (-90, 200), (90, 200), (150, 130), (200, 175), (330, 110), (210, 290), (110, 330), (70, 270), (-10, 270), (-50, 335), (-210, 290)]
    face.sink(lambda pen, _: pen.polygon([(MIDDLE + x, MIDDLE + y) for x, y in grin], fill=255), 1.3, 20)
    return face


def bat_back():
    face = Stamp()
    face.beads(40, 0.875, 28)
    spots(face, [(0, -60, 430)], 0.55, 60)
    half = [(0, -170), (62, -270), (100, -160), (300, -330), (580, -200), (500, -60), (430, 70), (330, -20), (230, 130), (120, 50), (0, 260)]
    shape(face, half + [(-x, y) for x, y in half[::-1][1:-1]], 1.4, 60)
    face.sink(lambda pen, _: [pen.ellipse([MIDDLE + s * 34 - 17, MIDDLE - 130, MIDDLE + s * 34 + 17, MIDDLE - 96], fill=255) for s in (-1, 1)], 0.9, 8)
    return face


ten = lambda: number("10", "TENPENCE", "PENNY PIER")
fifty = lambda: number("50", "FIFTY", "PENNY PIER", 600)
two_pounds = lambda: number("£2", "TWO QUID", "PENNY PIER", 520)
twenty_pounds = lambda: number("£20", "TWENTY QUID", "PENNY PIER", 400)
sixpence = lambda: number("6", "SIXPENCE", "GOOD LUCK", 680)

# A column for each kind of coin a machine has, plain one first.
SHEETS = {
    "falls": [(tuppence_front, pier_back), (ten, shell_back), (gold_front, sun_back)],
    "mile": [(ten, tower_back), (gold_front, wheel_back)],
    "cove": [(fifty, anchor_back), (skull_front, map_back)],
    "space": [(two_pounds, rocket_back), (shooting_star, orbit_back), (moon_front, planet_back)],
    "ghost": [(twenty_pounds, ghost_back), (pumpkin_front, bat_back)],
    "big": [(big_front, teapot_back), (sixpence, clover_back)],
}
