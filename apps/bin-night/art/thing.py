"""Something made of several bits, each of its own stuff: boards, bricks, glass and plain paint."""
import numpy as np

from shapes import box, fine, flat_uv, join, lathe, linear, shade, tube, turn

# How many metres one picture of each covers.
ACROSS = {"wood": 1.0, "brick": 0.9, "render": 1.6, "tile": 1.5, "slab": 1.2, "gravel": 1.0, "grass": 1.3, "soil": 1.6, "leaf": 0.9}
PINE, FENCE, OAK, DARK, STEEL, WHITE, FELT = "#a5825c", "#7d6350", "#8a6446", "#4b3c40", "#9aa4b8", "#e8e6e2", "#4c5068"


class Thing:
    def __init__(self, seed=1):
        self.bits = []
        self.luck = np.random.default_rng(seed)

    def add(self, shape, skin="paint", x=0.0, y=0.0, z=0.0, turned=None):
        shape.move(x, y, z, turned)
        if skin in ACROSS and not shape.uv.any():
            flat_uv(shape, ACROSS[skin])
        self.bits.append((skin, shape))
        return self

    def box(self, size, at, colour, skin="paint", bevel=0.006, turned=None):
        # Edges too small to see from across a garden aren't worth having.
        made = box(*size, colour, bevel if bevel >= 0.01 else 0)
        if skin in ACROSS:
            made.move(*at, turned)
            flat_uv(made, ACROSS[skin])
            self.bits.append((skin, made))
        else:
            self.add(made, skin, *at, turned)
        return self

    def board(self, size, at, colour=PINE, turned=None, bevel=0.0, odd=0.10):
        """A plank. The grain goes the long way, and no two are quite the same colour."""
        made = box(*size, colour, bevel if bevel >= 0.01 else 0)
        made.colour[:, :3] = made.colour[:, :3] * self.luck.uniform(1 - odd, 1 + odd)
        flat_uv(made, 1.0)
        long = int(np.argmax(size))
        if long != 1:
            side = np.abs(made.normal).argmax(1)
            across = made.at[:, 1].copy()
            across[side == 1] = made.at[side == 1, 2 if long == 0 else 0]
            made.uv = np.stack([across, made.at[:, long]], 1)
        made.uv = made.uv * [1.6, 1.0] + self.luck.random(2) * 7
        made.move(*at, turned)
        self.bits.append(("wood", made))
        return self

    def pole(self, a, b, r, colour=STEEL, around=10, skin="paint"):
        return self.add(tube([a, b], r, colour, around), skin)

    def ends(self, a, b, r, colour=STEEL, around=10):
        """A pole with the ends filled in."""
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / np.linalg.norm(b - a) * 1e-4
        return self.add(tube([a, a + d, b - d, b], [0, r, r, 0], colour, around))

    def spin(self, profile, at, colour, around=20, turned=None):
        return self.add(lathe(profile, colour, around), "paint", *at, turned)

    def done(self, reach=0.5, tess=None, looks=64, floor=True, dark=0.12, among=None):
        """Works out the shade across the whole thing, and hands it back by what it's made of."""
        if tess:
            self.bits = [(skin, shape if skin == "wood" else fine(shape, tess)) for skin, shape in self.bits]
        whole = shade(join([shape for _, shape in self.bits]), reach, looks, floor, dark, among=among)
        start, skins = 0, {}
        for skin, shape in self.bits:
            shape.colour[:, 3] = whole.colour[start : start + len(shape.at), 3]
            start += len(shape.at)
            skins.setdefault(skin, []).append(shape)
        return {skin: join(shapes) for skin, shapes in skins.items()}


def tinted(colour, by):
    return np.clip(linear(colour) * by, 0, 1)


__all__ = ["ACROSS", "DARK", "FELT", "FENCE", "OAK", "PINE", "STEEL", "Thing", "WHITE", "tinted", "turn"]
