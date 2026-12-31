"""What everything stands on and against: python ground.py

Each surface is two pictures that join up with themselves on every side: its colour, with how high it is
beside it (alpha), and how the light catches it (red and green), with how shiny it is (blue).
soil_0, soil_1 and soil_2 are the three beds: crumbly, damp with old leaves in, and next door's fine stuff
with bark on. grass, wood, brick and slab go round the outside.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

from shapes import ART, linear, srgb

SIZE = 1024
random = np.random.default_rng(8)


def cloud(*sizes, size=SIZE):
    """Soft noise from 0 to 1 that joins up at the edges."""
    total = np.zeros((size, size))
    for blob in sizes:
        across = np.broadcast_to(blob, 2)
        one = ndimage.gaussian_filter(random.standard_normal((size, size)), across, mode="wrap")
        total += one / one.std() * across.mean() ** 0.8
    return (total - total.min()) / (total.max() - total.min())


def scatter(high, tone, many, small, large, shape, tall=0.6, squash=0.6, bury=0.4, bend=0.25):
    """Drops lumps on a surface: crumbs, stones or bits of bark. `tone` gets a number for each one, so they
    can be different colours."""
    for i in range(many):
        # Small ones last, so they sit in the gaps.
        r = small + (large - small) * (1 - i / many) ** 2.2 * random.uniform(0.6, 1.0)
        reach = int(r * 1.8) + 2
        cx, cy = random.integers(SIZE, size=2)
        y, x = np.mgrid[-reach : reach + 1, -reach : reach + 1].astype(float)
        a = random.uniform(0, np.pi)
        p, q = (x * np.cos(a) + y * np.sin(a)) / r, (-x * np.sin(a) + y * np.cos(a)) / r / random.uniform(squash, 1.0)
        away = np.hypot(p, q) * (1 + bend * np.sin(np.arctan2(q, p) * random.integers(2, 5) + random.uniform(0, 6)) * 0.5)
        if shape == "bark":
            away = np.maximum(np.abs(p), np.abs(q) * 1.5) * (1 + 0.08 * np.sin(p * 9 + q * 3))
            lump = np.where(away < 1, 0.55 + 0.25 * p + 0.12 * np.sin(q * 14), 0)
        elif shape == "leaf":
            wide = 0.42 * np.sqrt(np.clip(1 - p**2, 0, 1)) * (1 - 0.35 * p)
            inside = np.abs(q) < wide
            lump = np.where(inside, 0.40 + 0.25 * np.abs(q) / 0.42 + 0.10 * np.sin((p - np.abs(q)) * 22), 0)
        else:
            lump = np.sqrt(np.clip(1 - away**2, 0, 1))
        ix = np.mod(cx + np.arange(-reach, reach + 1), SIZE)
        iy = np.mod(cy + np.arange(-reach, reach + 1), SIZE)
        spot = np.ix_(iy, ix)
        base = high[spot].min() * (1 - bury) + high[iy[reach], ix[reach]] * bury
        new = base + lump * r * tall
        up = (lump > 0) & (new > high[spot])
        high[spot] = np.where(up, new, high[spot])
        tone[spot] = np.where(up, random.random(), tone[spot])
    return high, tone


def light_on(high, strong):
    down = (np.roll(high, -1, 0) - np.roll(high, 1, 0)) * 0.5 * strong
    across = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) * 0.5 * strong
    long = np.sqrt(down**2 + across**2 + 1)
    # Down the picture is towards the player, which is the other way up from the way the game reads it.
    return -across / long, down / long


def corners(high, sizes=(4, 12, 34)):
    """Dark in the gaps, light on the tops."""
    total = np.zeros_like(high)
    for size in sizes:
        gap = high - ndimage.gaussian_filter(high, size, mode="wrap")
        total += gap / (gap.std() + 1e-6)
    return np.clip(0.62 + total * 0.13, 0.18, 1.0)


def ramp(t, *colours):
    """Blends through some web colours as t goes from 0 to 1."""
    stops = np.array([linear(c) for c in colours])
    place = np.clip(t, 0, 1) * (len(stops) - 1)
    low = np.minimum(place.astype(int), len(stops) - 2)
    part = (place - low)[..., None]
    return stops[low] * (1 - part) + stops[low + 1] * part


def keep(name, colour, high, strong, shine, size=SIZE):
    red, green = light_on(high, strong)
    high = (high - high.min()) / (high.max() - high.min())
    shine = np.broadcast_to(shine, high.shape)
    look = np.dstack([srgb(colour), high])
    feel = np.dstack([red * 0.5 + 0.5, green * 0.5 + 0.5, shine])
    for end, picture, mode in (("", look, "RGBA"), ("_feel", feel, "RGB")):
        out = Image.fromarray((np.clip(picture, 0, 1) * 255 + 0.5).astype(np.uint8), mode)
        if size != SIZE:
            out = out.resize((size, size), Image.LANCZOS)
        out.save(ART / f"{name}{end}.png")
    print(name)


def crumbs(dark, light, stones, fine=9000):
    high = cloud(60, 25) * 26
    tone = cloud(50)
    high, tone = scatter(high, tone, 1500, 5, 30, "lump", tall=0.62)
    high, tone = scatter(high, tone, fine, 1.6, 6, "lump", tall=0.8)
    high = high + cloud(1.2, 3) * 2.2
    colour = ramp(tone * 0.6 + cloud(40, 14) * 0.5, dark, *light)
    grit = np.zeros_like(high)
    before = high.copy()
    high, grit = scatter(high, grit, stones, 3, 17, "lump", tall=0.55, bend=0.3)
    is_stone = high > before + 0.01
    colour = np.where(is_stone[..., None], ramp(grit, "#5b5148", "#8d8175", "#b3a797"), colour)
    return high, colour, is_stone


def soils():
    high, colour, stone = crumbs("#22150d", ("#3c281a", "#5a3f2a", "#6f5138"), 95)
    keep("soil_0", colour * corners(high)[..., None], high, 0.55, np.where(stone, 0.35, 0.12))

    high, colour, stone = crumbs("#150f0b", ("#2a1d15", "#3b2b20", "#46382a"), 40)
    tone = np.zeros_like(high)
    before = high.copy()
    high, tone = scatter(high, tone, 90, 22, 44, "leaf", tall=0.16, squash=0.9, bury=0.8, bend=0)
    leaf = high > before + 0.01
    colour = np.where(leaf[..., None], ramp(tone, "#4a2f1a", "#7a4d25", "#8f6a35", "#5f5a2c"), colour)
    moss = np.clip((cloud(46, 20) - 0.56) * 7, 0, 1) * ~leaf
    colour = colour * (1 - moss[..., None] * 0.8) + ramp(cloud(3, 7), "#2f4a1c", "#5f7f30") * moss[..., None] * 0.8
    high = high + moss * cloud(2, 4) * 7
    keep("soil_1", colour * corners(high)[..., None], high, 0.5, np.where(leaf, 0.42, 0.30))

    high, colour, stone = crumbs("#1a110c", ("#2f2018", "#47321f", "#4f3a26"), 0, fine=12000)
    tone = np.zeros_like(high)
    before = high.copy()
    high, tone = scatter(high, tone, 620, 9, 30, "bark", tall=0.26, squash=0.45, bury=0.7, bend=0)
    bark = high > before + 0.01
    colour = np.where(bark[..., None], ramp(tone, "#4a2a18", "#7d4b2a", "#a06a3e", "#5e3a22") * (0.75 + 0.5 * cloud((1, 6)))[..., None], colour)
    keep("soil_2", colour * corners(high)[..., None], high, 0.5, np.where(bark, 0.2, 0.1))


def grass():
    high = np.zeros((SIZE, SIZE))
    tone = np.zeros((SIZE, SIZE))
    for i in range(26000):
        long, wide = random.uniform(16, 40), random.uniform(1.0, 2.1)
        a = random.normal(np.pi / 2, 0.75)
        steps = int(long)
        t = np.arange(steps) / steps
        bow = random.normal(0, 0.5)
        x = random.uniform(0, SIZE) + np.cos(a + bow * t) * t * long
        y = random.uniform(0, SIZE) - np.sin(a + bow * t) * t * long
        level = random.uniform(0, 14)
        here = random.random()
        for side in np.arange(-wide, wide + 0.1, 0.8):
            ix = np.mod((x + side * np.sin(a)).astype(int), SIZE)
            iy = np.mod((y + side * np.cos(a)).astype(int), SIZE)
            new = level + t * 10 - abs(side) * 1.2
            up = new > high[iy, ix]
            high[iy, ix] = np.where(up, new, high[iy, ix])
            tone[iy, ix] = np.where(up, here * 0.6 + t * 0.4, tone[iy, ix])
    patch = cloud(90, 40)
    colour = ramp(tone * 0.75 + patch * 0.25, "#1d3a18", "#3b6b26", "#5f9434", "#8bb04a")
    keep("grass", colour * corners(high, (2, 6))[..., None], high, 0.45, 0.25, 512)


def wood():
    """Fence boards, with the grain running up them."""
    y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE
    wander = ndimage.gaussian_filter(random.standard_normal((SIZE, SIZE)), (90, 8), mode="wrap")
    wander = wander / wander.std()
    rings = np.sin((x * 26 + wander * 0.55) * 2 * np.pi)
    fine = ndimage.gaussian_filter(random.standard_normal((SIZE, SIZE)), (22, 0.8), mode="wrap")
    fine = fine / fine.std()
    high = rings * 1.1 + fine * 1.3
    tone = np.clip(0.5 + rings * 0.14 + fine * 0.13, 0, 1)
    for i in range(7):
        cx, cy, r = random.uniform(0, 1), random.uniform(0, 1), random.uniform(0.012, 0.024)
        dx = np.minimum(np.abs(x - cx), 1 - np.abs(x - cx))
        dy = np.minimum(np.abs(y - cy), 1 - np.abs(y - cy)) * 0.6
        away = np.hypot(dx, dy) / r
        tone = np.where(away < 1, 0.1 + 0.15 * np.sin(away * 14), tone * (1 - 0.3 * np.exp(-((away - 1) ** 2) * 2)))
    keep("wood", ramp(tone, "#4b3423", "#8a6444", "#b08a62", "#c9a67c"), high, 0.5, 0.15, 512)


def brick():
    high = cloud(3, 9) * 5 + cloud(1.0) * 2.5
    pits = cloud(2.2) > 0.70
    high = high - pits * 3
    tone = cloud(60, 20) * 0.6 + cloud(5) * 0.4
    keep("brick", ramp(tone, "#7a3a28", "#a4583f", "#bf7453", "#cf8c68") * np.where(pits, 0.6, 1.0)[..., None], high, 0.7, 0.1, 512)


def slab():
    high = cloud(8, 30) * 7 + cloud(1.2) * 2
    tone = cloud(70, 25) * 0.7 + cloud(3) * 0.3
    lichen = np.clip((cloud(18, 9) - 0.66) * 12, 0, 1)[..., None]
    colour = ramp(tone, "#77705f", "#9c9481", "#b9b19c") * (1 - lichen * 0.6) + linear("#aab06a") * lichen * 0.6
    keep("slab", colour, high, 0.6, 0.15, 512)


if __name__ == "__main__":
    soils()
    grass()
    wood()
    brick()
    slab()
