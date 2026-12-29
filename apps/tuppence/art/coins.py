"""The coins: our own designs, stamped as height maps and turned into the light and shade the game uses.

Writes coin.glb (one coin, 1 across) and coin_faces.png: a sheet of six faces, two for each kind.
Red and green are the way the surface leans, blue is how deep in the design a spot is, alpha is how worn.
"""
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

from kit import FONTS, GAME, save_shape

BIG, TILE = 1536, 512
MIDDLE = BIG / 2
REACH = BIG / 2 * 0.985  # the rim of the coin on the sheet


class Stamp:
    """A coin face, built up from flat shapes that each get a rounded edge."""

    def __init__(self):
        self.height = np.zeros((BIG, BIG), np.float32)

    def raise_up(self, draw, lift, edge):
        sheet = Image.new("L", (BIG, BIG), 0)
        draw(ImageDraw.Draw(sheet), sheet)
        away = ndimage.distance_transform_edt(np.asarray(sheet) > 127)
        t = np.clip(away / edge, 0, 1)
        self.height = np.maximum(self.height, lift * np.sqrt(1 - (1 - t) ** 2))

    def sink(self, draw, depth, edge):
        sheet = Image.new("L", (BIG, BIG), 0)
        draw(ImageDraw.Draw(sheet), sheet)
        away = ndimage.distance_transform_edt(np.asarray(sheet) > 127)
        self.height -= depth * np.clip(away / edge, 0, 1)

    def beads(self, count, out, size):
        def draw(pen, _):
            for i in range(count):
                a = math.tau * i / count
                x, y = MIDDLE + out * REACH * math.cos(a), MIDDLE + out * REACH * math.sin(a)
                pen.ellipse([x - size, y - size, x + size, y + size], fill=255)

        self.raise_up(draw, 0.75, size)

    def ring(self, out, thick):
        def draw(pen, _):
            r = out * REACH
            pen.ellipse([MIDDLE - r, MIDDLE - r, MIDDLE + r, MIDDLE + r], outline=255, width=thick)

        self.raise_up(draw, 0.5, thick / 2)

    def text(self, text, size, x=0.0, y=0.0, lift=1.0, edge=16):
        font = ImageFont.truetype(str(FONTS / "Bungee.ttf"), size)
        self.raise_up(lambda pen, _: pen.text((MIDDLE + x, MIDDLE + y), text, font=font, fill=255, anchor="mm"), lift, edge)

    def round_text(self, text, size, out, middle, spread, below=False, lift=0.8):
        """Lettering that follows the rim. `middle` and `spread` are in degrees, and 0 is the top."""
        font = ImageFont.truetype(str(FONTS / "Bungee.ttf"), size)

        def draw(_, sheet):
            for i, letter in enumerate(text):
                turn = middle + (i / max(len(text) - 1, 1) - 0.5) * spread * (-1 if below else 1)
                a = math.radians(turn - 90)
                stamp = Image.new("L", (size * 2, size * 2), 0)
                ImageDraw.Draw(stamp).text((size, size), letter, font=font, fill=255, anchor="mm")
                stamp = stamp.rotate(-(turn + (180 if below else 0)), Image.BICUBIC)
                x, y = MIDDLE + out * REACH * math.cos(a) - size, MIDDLE + out * REACH * math.sin(a) - size
                sheet.paste(255, (int(x), int(y)), stamp)

        self.raise_up(draw, lift, 9)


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


def tenpence_front():
    face = Stamp()
    face.ring(0.87, 40)
    face.text("10", 640, y=-30, lift=1.25, edge=32)
    face.round_text("TENPENCE", 140, 0.70, 180, 104, below=True)
    face.round_text("PENNY PIER", 104, 0.72, 0, 96)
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


def finish(face, seed):
    """Height to lean, depth and wear."""
    height = ndimage.gaussian_filter(face.height, 2.2)
    dy, dx = np.gradient(height)
    steep = 34.0
    lean_x, lean_y = -dx * steep, -dy * steep
    cavity = np.clip(0.5 + (height - ndimage.gaussian_filter(height, 30)) * 1.1, 0, 1)
    rng = np.random.default_rng(seed)
    blotch = ndimage.gaussian_filter(rng.standard_normal((BIG, BIG)), 90, mode="wrap")
    blotch = 0.5 + blotch / blotch.std() * 0.2
    scratch = np.zeros((BIG, BIG), np.float32)
    lines = Image.new("L", (BIG, BIG), 0)
    pen = ImageDraw.Draw(lines)
    for _ in range(70):
        x, y, a, far = rng.uniform(0, BIG), rng.uniform(0, BIG), rng.uniform(0, math.tau), rng.uniform(60, 460)
        pen.line([x, y, x + far * math.cos(a), y + far * math.sin(a)], fill=int(rng.uniform(60, 200)), width=int(rng.integers(2, 5)))
    scratch = ndimage.gaussian_filter(np.asarray(lines, np.float32) / 255, 1.2)
    wear = np.clip(blotch + scratch * 0.5, 0, 1)
    sheet = np.stack([0.5 + lean_x * 0.5, 0.5 + lean_y * 0.5, cavity, wear], -1)
    small = np.clip(sheet, 0, 1).reshape(TILE, BIG // TILE, TILE, BIG // TILE, 4).mean((1, 3))
    return (small * 255 + 0.5).astype(np.uint8)


def coin_shape(sides=36):
    """A coin lying flat, as a turned profile: rim, edge and rim again."""
    profile = [(0.0, 0.058), (0.405, 0.058), (0.432, 0.075), (0.478, 0.075), (0.5, 0.055)]
    profile += [(r, -y) for r, y in reversed(profile)]
    points, normals, faces = [], [], []
    leans = [(0, 1), (0, 1), (0, 1), (0.25, 0.97), (0.95, 0.3), (0.95, -0.3), (0.25, -0.97), (0, -1), (0, -1), (0, -1)]
    for (r, y), (out, up) in zip(profile, leans):
        for i in range(sides):
            a = math.tau * i / sides
            points.append((r * math.cos(a), y, r * math.sin(a)))
            normals.append((out * math.cos(a), up, out * math.sin(a)))
    for ring in range(len(profile) - 1):
        for i in range(sides):
            a, b = ring * sides + i, ring * sides + (i + 1) % sides
            c, d = a + sides, b + sides
            if ring > 0:
                faces.append((a, b, c))
            if ring < len(profile) - 2:
                faces.append((b, d, c))
    normals = np.array(normals, np.float32)
    return np.array(points, np.float32), np.array(faces), normals / np.linalg.norm(normals, axis=1, keepdims=True)


if __name__ == "__main__":
    fronts = [tuppence_front(), tenpence_front(), gold_front()]
    backs = [pier_back(), shell_back(), sun_back()]
    rows = [np.concatenate([finish(f, 10 * r + i) for i, f in enumerate(row)], 1) for r, row in enumerate((fronts, backs))]
    Image.fromarray(np.concatenate(rows, 0), "RGBA").save(GAME / "art" / "coin_faces.png")
    points, faces, normals = coin_shape()
    save_shape(GAME / "art" / "coin.glb", points, faces, normals)
    print("coin", len(points), "points", len(faces), "triangles")
