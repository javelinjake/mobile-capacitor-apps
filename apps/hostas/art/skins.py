"""What slugs look like close up: python skins.py

skins.png       one strip for each sort, along from the tail and round from the foot, over the back
skins_feel.png  the wrinkles, the same on all of them
The order's the same as `ROWS` in look/slug_view.gd.
"""
import numpy as np
from PIL import Image
from scipy import ndimage

from ground import light_on, ramp
from shapes import ART, linear, srgb

LONG, ROUND = 512, 256
ROWS = ("grey", "black", "leopard", "snail", "baby", "digger", "orange")
random = np.random.default_rng(5)
u, v = np.meshgrid(np.linspace(0, 1, LONG), np.linspace(0, 1, ROUND))
# How far round from the middle of the back: 0 along the top, 1 at the foot.
down = np.abs(v * 2 - 1)
# The mantle: a smooth saddle behind the head, with an edge you can see.
mantle = np.hypot((u - 0.70) / 0.155, down / 0.66)
inside = np.clip((1 - mantle) * 9, 0, 1)


def soft(*sizes):
    one = sum(ndimage.gaussian_filter(random.standard_normal((ROUND, LONG)), s, mode="wrap") / (0.28 / np.mean(s)) for s in sizes)
    return (one - one.min()) / (one.max() - one.min())


def wrinkles():
    """Long bumps in rows along the body. On the mantle they go round in rings, like a fingerprint."""
    high = np.zeros((ROUND, LONG))
    for row in range(34):
        x = random.uniform(-20, 0)
        while x < LONG:
            long = random.uniform(16, 34)
            cy = (row + 0.5 + random.normal(0, 0.12)) * ROUND / 34
            py = np.minimum(np.abs(np.arange(ROUND) - cy), ROUND - np.abs(np.arange(ROUND) - cy))[:, None] / (ROUND / 34 * 0.52)
            px = (np.arange(LONG)[None] - x - long / 2) / (long / 2)
            high = np.maximum(high, np.sqrt(np.clip(1 - px**2 - py**2, 0, 1)))
            x += long * random.uniform(0.9, 1.05)
    rings = 0.5 + 0.5 * np.sin(mantle * 40 + soft(12) * 9)
    high = high * (1 - inside) + (0.55 * rings + 0.3) * inside
    edge = np.exp(-(((mantle - 0.97) / 0.05) ** 2)) - 1.1 * np.exp(-(((mantle - 1.10) / 0.06) ** 2))
    fold = np.clip((down - 0.86) / 0.04, 0, 1)
    pleats = 0.5 + 0.5 * np.sin(u * 230)
    return high * (1 - fold) + pleats * fold * 0.7 + edge * 0.9 + inside * 0.5


def strip(kind, high):
    noise, fine = soft(9, 22), soft(2, 4)
    if kind == "grey":
        tone = ramp(noise * 0.7 + fine * 0.3, "#5d4a3c", "#7e6550", "#a08468")
        side = np.exp(-(((down - 0.62) / 0.09) ** 2)) * 0.55
        tone = tone * (1 - side[..., None] * 0.6)
        tone *= (1 - 0.35 * np.exp(-((down / 0.16) ** 2)))[..., None]
    elif kind == "black":
        tone = ramp(noise * 0.6 + fine * 0.4, "#14110f", "#26211e", "#3f3731")
    elif kind == "leopard":
        tone = ramp(noise * 0.6 + fine * 0.4, "#8a7450", "#a68f66", "#c4ad84")
        dark = np.zeros_like(u)
        for i in range(46):
            cx, cy, r = random.uniform(0.54, 0.86), random.uniform(0.18, 0.82), random.uniform(0.012, 0.03)
            dark = np.maximum(dark, np.clip((1 - np.hypot((u - cx) / r, (v - cy) / (r * 1.9))) * 4, 0, 1))
        for y in (0.27, 0.38, 0.5, 0.62, 0.73):
            broken = np.clip((np.sin(u * 60 + y * 90) + soft(6) * 1.2) * 2, 0, 1)
            line = np.exp(-(((v - y - 0.01 * np.sin(u * 20)) / 0.020) ** 2)) * broken * (1 - inside)
            dark = np.maximum(dark, line)
        tone = tone * (1 - dark[..., None]) + linear("#2a1c12") * dark[..., None]
    elif kind == "snail":
        tone = ramp(noise * 0.6 + high * 0.4, "#57493a", "#7d6b54", "#a39074")
    elif kind == "baby":
        tone = ramp(noise * 0.7 + fine * 0.3, "#9c7a52", "#b89468", "#d2b088")
    elif kind == "digger":
        tone = ramp(noise * 0.6 + fine * 0.4, "#a88c68", "#c0a581", "#d6c09c")
        for y in (0.33, 0.67):
            tone *= (1 - 0.35 * np.exp(-(((v - y) / 0.012) ** 2)))[..., None]
    else:
        tone = ramp(noise * 0.6 + fine * 0.4, "#7e2606", "#b5430c", "#d8661c")
        skirt = np.clip((down - 0.86) / 0.03, 0, 1)
        lines = 0.5 + 0.5 * np.sin(u * 230)
        tone = tone * (1 - skirt[..., None]) + ramp(lines, "#3a0f04", "#e0862e") * skirt[..., None]
    # A dark line where the mantle ends.
    tone *= (1 - 0.62 * np.exp(-(((mantle - 1.08) / 0.07) ** 2)))[..., None]
    if kind not in ("orange", "digger"):
        tone *= (1 - 0.25 * inside)[..., None]
    # Pale underneath, and darker down between the wrinkles.
    foot = np.clip((down - 0.66) / 0.10, 0, 1)[..., None] * (0.55 if kind in ("black", "orange") else 0.9)
    tone = tone * (0.62 + 0.5 * high)[..., None]
    return tone * (1 - foot * 0.5) + linear("#c08a4a" if kind == "orange" else "#7a6a58" if kind == "black" else "#c9b48c") * foot * 0.5


if __name__ == "__main__":
    high = ndimage.gaussian_filter(wrinkles(), 0.8)
    red, green = light_on(high, 3.0)
    feel = np.dstack([red * 0.5 + 0.5, green * 0.5 + 0.5, np.clip(high, 0, 1)])
    Image.fromarray((np.clip(feel, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB").save(ART / "skins_feel.png")
    whole = np.concatenate([srgb(strip(kind, high)) for kind in ROWS])
    Image.fromarray((np.clip(whole, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB").resize((LONG, ROUND * len(ROWS) // 2), Image.LANCZOS).save(ART / "skins.png")
    print("skins")
