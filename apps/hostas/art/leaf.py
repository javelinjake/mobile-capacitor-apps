"""The leaf every hosta's made of, as two pictures: python leaf.py

leaf.png   how the light catches it (red and green), the grooves along its veins (blue), and how far in from
           the edge you are, jagged along the veins the way a stripe really is (alpha)
holes.png  four leaves' worth of damage. How grey a spot is says when it goes: black first, white never.
           A hole starts as a nibble and spreads, stops for a while at a vein, and joins up with the next.

u runs from the stalk to the tip. v runs across, 0.5 being the middle. A hosta's veins run along the leaf and
bend with its edge, so here they're straight lines.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

from shapes import ART

LONG, WIDE = 512, 256
VEINS = 9
random = np.random.default_rng(47)


def cloud(shape, *sizes):
    """Soft noise from 0 to 1, in blobs of each size added together."""
    all_of = np.zeros(shape)
    for size in sizes:
        across = np.broadcast_to(size, 2)
        one = ndimage.gaussian_filter(random.standard_normal(shape), across, mode="nearest")
        all_of += one / one.std() * across.mean()
    all_of -= all_of.min()
    return all_of / all_of.max()


def veins(v):
    """0 between the veins, 1 along them. They're closer together towards the edge."""
    side = np.abs(v * 2 - 1)
    spread = side**0.88 * VEINS
    away = np.abs(spread - np.round(spread))
    return np.exp(-((away / 0.13) ** 2)), side, np.round(spread).astype(int)


def leaf():
    u, v = np.meshgrid(np.linspace(0, 1, LONG), np.linspace(0, 1, WIDE))
    groove, side, number = veins(v)
    fade = np.clip(u * 9, 0, 1) * np.clip((1 - u) * 5, 0.25, 1)
    rib = np.exp(-((side / 0.035) ** 2))
    between = np.abs(np.sin(np.pi * side**0.88 * VEINS))
    puckers = cloud(u.shape, (5, 9)) - 0.5
    high = 0.55 * between**0.7 * fade - 0.5 * groove * fade + 0.55 * puckers * between - 1.5 * rib * (1 - 0.6 * u)
    high = ndimage.gaussian_filter(high, 1.0)
    # The leaf's about three times as long as it's wide, and the picture's twice.
    across, along = np.gradient(high * 7.0)
    along *= 0.7
    long = np.sqrt(across**2 + along**2 + 1)
    red, green = -along / long, -across / long
    dip = np.clip(1 - 0.75 * groove * fade - 0.9 * rib + 0.18 * puckers, 0, 1)
    # A stripe's edge jumps in and out from vein to vein.
    jag = np.zeros_like(side)
    for i in range(VEINS + 1):
        for way in (0, 1):
            wander = ndimage.gaussian_filter1d(random.standard_normal(LONG), 22, mode="nearest")
            wander = wander / wander.std() * 0.05 + random.normal(0, 0.05)
            here = (number == i) & ((v > 0.5) == bool(way))
            jag[here] += np.broadcast_to(wander, jag.shape)[here]
    inside = np.clip(1 - np.maximum(side, u**7) + ndimage.gaussian_filter(jag, (0.8, 2)), 0, 1)
    picture = np.stack([red * 0.5 + 0.5, green * 0.5 + 0.5, dip, inside], -1)
    Image.fromarray((np.clip(picture, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(ART / "leaf.png")


def damage(number):
    """When each bit of one leaf goes, from 0 to 1."""
    u, v = np.meshgrid(np.linspace(0, 1, LONG), np.linspace(0, 1, WIDE))
    groove, side, _ = veins(v)
    rough = cloud(u.shape, (4, 5), (11, 14)) - 0.5
    # A vein's tougher than what's between, so an edge follows it for a bit.
    tough = ndimage.gaussian_filter(groove * (side < 0.96), (2.5, 4))
    when = np.full(u.shape, 9.0)
    nibbles = 80
    for i in range(nibbles):
        start = (i / nibbles) ** 1.35 * 0.95
        # They start between the veins, or at the edge, and a fair few near where the last one was.
        middle = (random.uniform(0.06, 0.97), random.uniform(0.02, 0.98))
        if random.random() < 0.38:
            middle = (random.uniform(0.12, 0.98), random.choice([0.0, 1.0]))
        slow = random.uniform(0.8, 2.6)
        flat = random.uniform(1.0, 1.6)
        away = np.hypot((u - middle[0]) * 2.6 / flat, (v - middle[1]) * 1.0)
        when = np.minimum(when, start + away * slow * 2.9 + rough * 0.34 + tough * 0.05)
    order = when.reshape(-1).argsort().argsort().reshape(when.shape) / when.size
    # The middle rib and the start of the stalk are what's left at the end.
    keep = np.maximum(np.exp(-((side / (0.05 * (1.15 - u) + 0.012)) ** 4)), np.exp(-((u / 0.05) ** 4)))
    return np.maximum(order * 0.985 + 0.01, keep)


def holes():
    leaves = np.concatenate([damage(i) for i in range(4)])
    leaves = ndimage.gaussian_filter(leaves, 0.6)
    Image.fromarray((leaves * 255 + 0.5).astype(np.uint8), "L").save(ART / "holes.png")


if __name__ == "__main__":
    ART.mkdir(exist_ok=True)
    leaf()
    holes()
    whole = Image.open(ART / "holes.png")
    print("holes.png", whole.size)
