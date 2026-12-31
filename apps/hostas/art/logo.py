"""The name, with bites out of it, and the app's icon: python logo.py, after robot/portraits.tscn."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from shapes import ART

FONT = ART.parent / "fonts" / "AbrilFatface-Regular.ttf"
PICTURES = ART / "pictures"
DARK = (23, 38, 28)
BIG = 4


def bites(mask, places):
    """Rounds nibbled out of the edges, a few at a time, the way they do it."""
    draw = ImageDraw.Draw(mask)
    random = np.random.default_rng(4)
    for x, y, many in places:
        for i in range(many):
            r = random.uniform(5, 10) * BIG
            a = random.uniform(0, 6.28)
            cx, cy = x * BIG + np.cos(a) * 7 * BIG * (i > 0), y * BIG + np.sin(a) * 7 * BIG * (i > 0)
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=0)
    return mask


def logo():
    wide, high = 390 * BIG, 218 * BIG
    letters = Image.new("L", (wide, high), 0)
    font = ImageFont.truetype(str(FONT), 112 * BIG)
    draw = ImageDraw.Draw(letters)
    left, top, right, low = draw.textbbox((0, 0), "Hostas", font=font)
    draw.text(((wide - right - left) / 2, 22 * BIG - top + 8 * BIG), "Hostas", font=font, fill=255)
    bites(letters, [(60, 38, 4), (140, 119, 4), (176, 70, 3), (240, 74, 2), (246, 117, 2), (330, 92, 4), (100, 100, 2)])
    slime = Image.new("L", (wide, high), 0)
    line = []
    for i in range(300):
        t = i / 299
        line.append((18 * BIG + t * 262 * BIG, (158 - 10 * t + 7 * np.sin(t * 9 + 2.4) + 3 * np.sin(t * 17 + 1)) * BIG))
    draw = ImageDraw.Draw(slime)
    for i, (x, y) in enumerate(line):
        r = (2.6 + 0.9 * np.sin(i * 0.11) + 0.8 * np.sin(i * 0.31)) * BIG * min(1, i / 40 + 0.25)
        draw.ellipse([x - r, y - r, x + r, y + r], fill=235)
    whole = Image.new("RGBA", (wide, high), (0, 0, 0, 0))
    both = Image.fromarray(np.maximum(np.asarray(letters), np.asarray(slime)))
    soft = both.filter(ImageFilter.GaussianBlur(9 * BIG)).point(lambda v: min(255, int(v * 1.25)))
    whole.paste(Image.new("RGBA", whole.size, (*DARK, 255)), (0, 0), soft)
    hard = both.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(BIG))
    whole.paste(Image.new("RGBA", whole.size, (*DARK, 255)), (0, 0), hard)
    # Cream down to new leaf, like the edge of the one from Mum.
    t = np.linspace(0, 1, high)[:, None, None]
    shade = (np.array([255, 255, 250]) * (1 - t) + np.array([226, 238, 170]) * t).repeat(wide, 1).astype(np.uint8)
    whole.paste(Image.fromarray(shade).convert("RGBA"), (0, 0), letters)
    whole.paste(Image.new("RGBA", whole.size, (201, 228, 230, 255)), (0, 0), slime)
    slug = Image.open(PICTURES / "who_orange.png").convert("RGBA")
    fit = 104 * BIG / slug.width
    slug = slug.resize((104 * BIG, int(slug.height * fit)), Image.LANCZOS)
    whole.alpha_composite(slug, (256 * BIG, 124 * BIG))
    whole.resize((390 * 3, 218 * 3), Image.LANCZOS).save(PICTURES / "logo.png")


def icon():
    size = 432
    y, x = np.mgrid[0:size, 0:size] / size
    soil = Image.open(ART / "soil_0.png").convert("RGB").resize((size * 2, size * 2), Image.LANCZOS).crop((90, 90, 90 + size, 90 + size))
    light = np.clip(1.5 - 2.0 * np.hypot(x - 0.42, y - 0.40), 0.25, 1.3)[..., None]
    back = np.asarray(soil) * light * np.array([0.72, 0.80, 0.92]) + np.array([12, 24, 22])
    back = Image.fromarray(np.clip(back, 0, 255).astype(np.uint8))
    back.save(ART / "app_back.png")
    plant = Image.open(PICTURES / "app.png").convert("RGBA")
    # Everything that matters has to fit in the middle two thirds, because phones cut icons to all sorts of shapes.
    fit = 318 / max(plant.size)
    plant = plant.resize((int(plant.width * fit), int(plant.height * fit)), Image.LANCZOS)
    front = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    at = ((size - plant.width) // 2, (size - plant.height) // 2 + 4)
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    shadow.paste((0, 0, 0, 190), (at[0] - 6, at[1] + 12), plant.getchannel("A"))
    front.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(9)))
    front.alpha_composite(plant, at)
    front.save(ART / "app_front.png")
    whole = back.convert("RGBA")
    whole.alpha_composite(front)
    middle = whole.crop((60, 60, size - 60, size - 60)).resize((192 * 4, 192 * 4), Image.LANCZOS)
    round_ = Image.new("L", middle.size, 0)
    ImageDraw.Draw(round_).rounded_rectangle([0, 0, 767, 767], 170, fill=255)
    middle.putalpha(round_)
    middle.resize((192, 192), Image.LANCZOS).save(ART / "app_192.png")


if __name__ == "__main__":
    logo()
    icon()
    print("logo, app_back, app_front, app_192")
