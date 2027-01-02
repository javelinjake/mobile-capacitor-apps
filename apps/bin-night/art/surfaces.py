"""What things are made of. python surfaces.py

Each is a pair of pictures that join up with themselves on every side: how light or dark it is (the colour
comes from whatever it's on), and how it catches the light (red and green), with how shiny it is (blue).
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from shapes import ART

SIZE = 512
luck = np.random.default_rng(8)
yy, xx = np.mgrid[0:SIZE, 0:SIZE] / SIZE


def cloud(*blobs, seed=None):
    """Soft noise from 0 to 1 that joins up at the edges."""
    rng = luck if seed is None else np.random.default_rng(seed)
    total = np.zeros((SIZE, SIZE))
    for blob in blobs:
        across = np.broadcast_to(blob, 2).astype(float)
        one = ndimage.gaussian_filter(rng.standard_normal((SIZE, SIZE)), across, mode="wrap")
        total += one / one.std() * across.mean() ** 0.8
    total = (total - total.mean()) / total.std()
    return np.clip(0.5 + total * 0.2, 0, 1)


def scatter(high, tone, many, small, large, squash=0.6, tall=0.6):
    """Drops stones on a surface. Small ones last, so they sit in the gaps."""
    for i in range(many):
        r = small + (large - small) * (1 - i / many) ** 2.0 * luck.uniform(0.6, 1.0)
        reach = int(r * 1.5) + 2
        cx, cy = luck.integers(SIZE, size=2)
        y, x = np.mgrid[-reach : reach + 1, -reach : reach + 1].astype(float)
        a = luck.uniform(0, np.pi)
        p, q = (x * np.cos(a) + y * np.sin(a)) / r, (-x * np.sin(a) + y * np.cos(a)) / r / luck.uniform(squash, 1.0)
        away = np.hypot(p, q) * (1 + 0.12 * np.sin(np.arctan2(q, p) * luck.integers(2, 5) + luck.uniform(0, 6)))
        lump = np.sqrt(np.clip(1 - away**2, 0, 1))
        spot = np.ix_(np.mod(cy + np.arange(-reach, reach + 1), SIZE), np.mod(cx + np.arange(-reach, reach + 1), SIZE))
        new = high[spot].min() * 0.6 + high[cy, cx] * 0.4 + lump * r * tall
        up = (lump > 0) & (new > high[spot])
        high[spot] = np.where(up, new, high[spot])
        tone[spot] = np.where(up, luck.random(), tone[spot])


def keep(name, look, high, strong, shiny):
    """`look` is light and dark, round about 0.8. `high` is in dots."""
    down = (np.roll(high, -1, 0) - np.roll(high, 1, 0)) * 0.5 * strong
    across = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) * 0.5 * strong
    long = np.sqrt(down**2 + across**2 + 1)
    gaps = np.zeros_like(high)
    for size in (3, 10):
        gap = high - ndimage.gaussian_filter(high, size, mode="wrap")
        gaps += gap / (gap.std() + 1e-6)
    look = np.clip(look * np.clip(0.94 + gaps * 0.05, 0.55, 1.08), 0, 1)
    if look.ndim == 2:
        look = np.repeat(look[..., None], 3, 2)
    Image.fromarray((look * 255).astype(np.uint8)).save(ART / f"{name}.png", optimize=True)
    feel = np.stack([0.5 - across / long * 0.5, 0.5 + down / long * 0.5, np.broadcast_to(shiny, high.shape)], -1)
    Image.fromarray((np.clip(feel, 0, 1) * 255).astype(np.uint8)).save(ART / f"{name}_feel.png", optimize=True)
    print(name)


def wood():
    """Grain going up. Four boards' worth of knots to a metre."""
    grain = cloud((90, 1.2), (160, 3.0), (60, 7))
    rings = np.sin((xx * 34 + cloud((120, 18)) * 7 + cloud((30, 9)) * 1.6) * 2 * np.pi)
    look = 0.80 + 0.16 * (grain - 0.5) * 2 * 0.9 + 0.055 * rings
    high = grain * 3 + rings * 0.7
    for _ in range(5):
        cx, cy = luck.random(2)
        d = np.hypot(((xx - cx + 0.5) % 1 - 0.5) * 1.7, (yy - cy + 0.5) % 1 - 0.5) / 0.035
        look -= 0.22 * np.exp(-(d**2))
        high -= 2.0 * np.exp(-(d**2))
    keep("wood", look, high, 0.55, 0.22)


def brick():
    """Four along and twelve up."""
    row = np.floor(yy * 12)
    along = (xx * 4 + (row % 2) * 0.5) % 4
    col = np.floor(along)
    u, v = along % 1, (yy * 12) % 1
    edge = np.minimum(np.minimum(u, 1 - u) * 3.0, np.minimum(v, 1 - v))
    face = np.clip((edge - 0.07 + (cloud(3) - 0.5) * 0.06) / 0.07, 0, 1)
    tones = np.random.default_rng(3).uniform(0.68, 0.92, (12, 4))
    tone = tones[row.astype(int) % 12, col.astype(int) % 4]
    look = np.where(face > 0.5, tone + (cloud(1.5, 6) - 0.5) * 0.22, 0.97 - 0.10 * cloud(2))
    keep("brick", look, face * 5 + cloud(1.5, 5) * 2.2, 0.55, 0.15)


def render():
    """Pebbledash, painted over a few times."""
    high, tone = cloud(6, 30) * 3, np.zeros((SIZE, SIZE))
    scatter(high, tone, 2600, 2.5, 6.5, 0.6, 0.55)
    look = 0.84 + (tone - 0.5) * 0.06 + (cloud(40, 90) - 0.5) * 0.16
    keep("render", look, ndimage.gaussian_filter(high, 0.8, mode="wrap"), 0.5, 0.2)


def tile():
    """Roof tiles, five along and eight up."""
    row = np.floor(yy * 8)
    along = (xx * 5 + (row % 2) * 0.5) % 5
    u, v = along % 1, (yy * 8) % 1
    tones = np.random.default_rng(5).uniform(0.62, 0.95, (8, 5))
    tone = tones[row.astype(int) % 8, np.floor(along).astype(int) % 5]
    gap = np.clip(np.minimum(u, 1 - u) / 0.035, 0, 1)
    high = v * 9 * gap + cloud(2, 8) * 1.5
    look = (tone + (cloud(2, 9) - 0.5) * 0.18) * (0.5 + 0.5 * gap) * (0.62 + 0.38 * np.clip(v / 0.14, 0, 1))
    keep("tile", look, high, 0.5, 0.3)


def slab():
    """Paving, two each way."""
    u, v = (xx * 2) % 1, (yy * 2) % 1
    edge = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
    face = np.clip((edge - 0.012 + (cloud(4) - 0.5) * 0.008) / 0.012, 0, 1)
    tone = np.array([[0.86, 0.79], [0.76, 0.84]])[np.floor(yy * 2).astype(int), np.floor(xx * 2).astype(int)]
    moss = np.clip(cloud(14, 40) * 2.2 - 1.2, 0, 1)
    look = np.where(face > 0.5, tone + (cloud(1.2, 8, 50) - 0.5) * 0.24 - moss * 0.10, 0.42)
    keep("slab", look, face * 6 + cloud(1.5, 12) * 2.5, 0.45, 0.28)


def gravel():
    high, tone = cloud(12, 40) * 4, np.zeros((SIZE, SIZE))
    scatter(high, tone, 2400, 5, 13, 0.55, 0.7)
    keep("gravel", 0.62 + tone * 0.38, high, 0.55, 0.3)


def grass():
    """Short, from above."""
    high, tone = cloud(20) * 4, np.zeros((SIZE, SIZE))
    for i in range(6500):
        cx, cy = luck.integers(SIZE, size=2)
        a, long = luck.uniform(0, 2 * np.pi), luck.uniform(14, 30)
        t = np.linspace(0, 1, 26)
        curve = luck.uniform(-0.5, 0.5)
        px = (cx + np.cos(a + curve * t) * long * t).astype(int)
        py = (cy + np.sin(a + curve * t) * long * t).astype(int)
        level = 4 + i / 6500 * 12
        for o in (0, 1):
            high[(py + o) % SIZE, px % SIZE] = level + t * 5
            tone[(py + o) % SIZE, px % SIZE] = luck.random() * 0.55 + t * 0.45
    high = ndimage.gaussian_filter(high, 0.7, mode="wrap")
    look = 0.52 + ndimage.gaussian_filter(tone, 0.6, mode="wrap") * 0.42 + (cloud(40, 90) - 0.5) * 0.22
    keep("grass", look, high, 0.35, 0.12)


def soil():
    high, tone = cloud(5, 16, 40) * 16, np.zeros((SIZE, SIZE))
    scatter(high, tone, 1500, 3, 14, 0.6, 0.55)
    keep("soil", 0.60 + tone * 0.30 + (cloud(20, 60) - 0.5) * 0.30, high, 0.45, 0.12)


def leaf():
    """A hedge, close to: leaves lying over each other."""
    high, tone = np.zeros((SIZE, SIZE)), np.zeros((SIZE, SIZE))
    for i in range(1500):
        r = luck.uniform(15, 25)
        reach = int(r) + 2
        cx, cy = luck.integers(SIZE, size=2)
        y, x = np.mgrid[-reach : reach + 1, -reach : reach + 1].astype(float)
        a = luck.uniform(0, 2 * np.pi)
        p, q = (x * np.cos(a) + y * np.sin(a)) / r, (-x * np.sin(a) + y * np.cos(a)) / r
        wide = 0.46 * np.sqrt(np.clip(1 - p**2, 0, 1)) * (1 - 0.35 * p)
        inside = np.abs(q) < wide
        spot = np.ix_(np.mod(cy + np.arange(-reach, reach + 1), SIZE), np.mod(cx + np.arange(-reach, reach + 1), SIZE))
        level = i / 1500 * 14
        high[spot] = np.where(inside, level + 6 - np.abs(q) * 9 + p * 2, high[spot])
        tone[spot] = np.where(inside, luck.random() * 0.5 + 0.3 + 0.2 * (np.abs(q) < 0.03), tone[spot])
    keep("leaf", 0.38 + tone * 0.62, high, 0.4, 0.35)


ALL = {f.__name__: f for f in (wood, brick, render, tile, slab, gravel, grass, soil, leaf)}

if __name__ == "__main__":
    from multiprocessing import Pool

    with Pool(4) as pool:
        for job in [pool.apply_async(ALL[name]) for name in sys.argv[1:] or ALL]:
            job.get()
