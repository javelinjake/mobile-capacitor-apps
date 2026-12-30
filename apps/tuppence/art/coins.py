"""The coins: our own designs, stamped as height maps and turned into the light and shade the game uses.

Writes coin.glb (one coin, 1 across), fifty.glb (seven-sided, for Treasure Cove) and a coins.png for each machine:
a sheet of faces with a column for each kind of coin, fronts above backs. The designs are in faces.py.
Red and green are the way the surface leans, blue is how deep in the design a spot is, alpha is how worn.
"""
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

from kit import FONTS, GAME, save_shape

BIG, TILE = 1536, 384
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


def coin_shape(sides=36, corners=0):
    """A coin lying flat, as a turned profile: rim, edge and rim again."""
    profile = [(0.0, 0.058), (0.405, 0.058), (0.432, 0.075), (0.478, 0.075), (0.5, 0.055)]
    profile += [(r, -y) for r, y in reversed(profile)]
    points, normals, faces = [], [], []
    leans = [(0, 1), (0, 1), (0, 1), (0.25, 0.97), (0.95, 0.3), (0.95, -0.3), (0.25, -0.97), (0, -1), (0, -1), (0, -1)]
    for (r, y), (out, up) in zip(profile, leans):
        for i in range(sides):
            a = math.tau * i / sides
            out_here = r * (1 + 0.022 * math.cos(corners * (a + math.pi / 2))) if corners else r
            points.append((out_here * math.cos(a), y, out_here * math.sin(a)))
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


def main():
    import faces

    for machine, kinds in faces.SHEETS.items():
        rows = [np.concatenate([finish(kind[side](), 10 * side + i) for i, kind in enumerate(kinds)], 1) for side in (0, 1)]
        (GAME / "art" / machine).mkdir(exist_ok=True)
        Image.fromarray(np.concatenate(rows, 0), "RGBA").save(GAME / "art" / machine / "coins.png")
        print(machine, len(kinds), "kinds")
    for name, sides, corners in (("coin", 36, 0), ("fifty", 42, 7)):
        points, faces_, normals = coin_shape(sides, corners)
        save_shape(GAME / "art" / f"{name}.glb", points, faces_, normals)
        print(name, len(points), "points", len(faces_), "triangles")


if __name__ == "__main__":
    main()
