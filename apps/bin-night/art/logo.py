"""The name, and the app's icon: python logo.py, after robot/portraits.tscn."""
import pathlib

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

GAME = pathlib.Path(__file__).parent.parent / "game"
ART = GAME / "art"
PICTURES = ART / "pictures"
FONT = str(GAME / "fonts" / "Bungee-Regular.ttf")
MIDNIGHT = (12, 20, 51)
MOON = (255, 217, 94)
BIG = 4


def words(size, text, font, at, letters=0):
    """One word, as a stencil, with the letters nudged closer together."""
    made = Image.new("L", size, 0)
    draw = ImageDraw.Draw(made)
    x = at[0]
    for one in text:
        draw.text((x, at[1]), one, font=font, fill=255)
        x += draw.textlength(one, font=font) + letters
    return made


def long(text, font, letters=0):
    draw = ImageDraw.Draw(Image.new("L", (8, 8)))
    return sum(draw.textlength(one, font=font) + letters for one in text) - letters


def shaded(size, top, low, y0, y1):
    k = np.clip((np.arange(size[1]) - y0) / (y1 - y0), 0, 1)[:, None, None]
    return Image.fromarray((np.array(top) * (1 - k) + np.array(low) * k).repeat(size[0], 1).astype(np.uint8)).convert("RGBA")


def logo():
    size = (390 * BIG, 236 * BIG)
    whole = Image.new("RGBA", size, (0, 0, 0, 0))
    one, two = ImageFont.truetype(FONT, 98 * BIG), ImageFont.truetype(FONT, 86 * BIG)
    a = words(size, "Bin", one, ((size[0] - long("Bin", one, -2 * BIG)) / 2, 4 * BIG), -2 * BIG)
    b = words(size, "Night", two, ((size[0] - long("Night", two, -3 * BIG)) / 2, 102 * BIG), -3 * BIG)
    both = Image.fromarray(np.maximum(np.asarray(a), np.asarray(b)))
    # Cut out of something thick, and lit from above.
    thick = Image.new("L", size, 0)
    for i in range(0, 9 * BIG, 2):
        thick.paste(255, (0, i), both)
    soft = thick.filter(ImageFilter.GaussianBlur(11 * BIG)).point(lambda v: min(255, int(v * 1.1)))
    whole.paste(Image.new("RGBA", size, (*MIDNIGHT, 255)), (0, 0), soft)
    edge = thick.filter(ImageFilter.MaxFilter(4 * BIG + 1)).filter(ImageFilter.GaussianBlur(BIG * 0.6))
    whole.paste(Image.new("RGBA", size, (*MIDNIGHT, 255)), (0, 0), edge)
    sides = Image.new("RGBA", size, (43, 55, 104, 255))
    sides.paste((172, 128, 44, 255), (0, 0, size[0], 108 * BIG))
    whole.paste(sides, (0, 0), thick)
    whole.paste(shaded(size, (255, 231, 140), (255, 205, 72), 14 * BIG, 100 * BIG), (0, 0), a)
    whole.paste(shaded(size, (255, 255, 255), (206, 216, 255), 120 * BIG, 205 * BIG), (0, 0), b)
    whole.resize((390 * 3, 236 * 3), Image.LANCZOS).save(PICTURES / "logo.png")


def icon():
    size = 432
    y, x = np.mgrid[0:size, 0:size] / size
    down = np.clip(y * 1.25, 0, 1)[..., None]
    back = np.array([18, 28, 78]) * (1 - down) + np.array([44, 62, 140]) * down
    far = np.hypot(x - 0.56, y - 0.42)
    back += np.array([255, 217, 94]) * (np.clip(1 - far / 0.62, 0, 1) ** 2 * 0.30)[..., None]
    disc = np.clip((0.285 - far) * size / 1.5, 0, 1)[..., None]
    spots = sum(np.clip(1 - np.hypot(x - a, y - b) / r, 0, 1) ** 0.5 for a, b, r in ((0.50, 0.34, 0.07), (0.66, 0.50, 0.09), (0.63, 0.30, 0.05), (0.46, 0.52, 0.05)))[..., None]
    back = back * (1 - disc) + (np.array([255, 226, 128]) - spots * np.array([14, 20, 26])) * disc
    random = np.random.default_rng(6)
    back = Image.fromarray(np.clip(back, 0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(back)
    for _ in range(26):
        a, b = random.uniform(0, size, 2)
        if np.hypot(a / size - 0.56, b / size - 0.42) > 0.33:
            r = random.uniform(0.8, 1.9)
            draw.ellipse([a - r, b - r, a + r, b + r], fill=(201, 210, 255))
    back.save(ART / "app_back.png")
    fox = Image.open(PICTURES / "app.png").convert("RGBA")
    # Everything that matters has to fit in the middle two thirds, because phones cut icons to all sorts of shapes.
    high = 340
    fox = fox.resize((int(fox.width * high / fox.height), high), Image.LANCZOS)
    front = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    at = ((size - fox.width) // 2 + 6, 92)
    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    shadow.paste((6, 10, 30, 170), (at[0] - 4, at[1] + 7), fox.getchannel("A"))
    front.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(8)))
    front.paste(fox, at, fox) if at[1] + high > size else front.alpha_composite(fox, at)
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
