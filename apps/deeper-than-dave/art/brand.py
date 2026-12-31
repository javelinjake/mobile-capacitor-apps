"""The logo and the icon, lit and photographed like everything else. python brand.py logo|icon|both"""
import sys

from PIL import Image

import people
from studio import *

BANDS = [("#8bbf4d", 0.16), ("#5c402e", 0.34), ("#b87243", 0.42), ("#dcaf6a", 0.40), ("#ece5d2", 0.36), ("#8d9ba8", 0.40)]


def strata(wide, deep, seed=3, hole=None, bands=BANDS, scale=1.0):
    """A slice of ground, one wobbly slab on another. `hole` is (middle, half width, how far down) to leave out."""
    rng = np.random.default_rng(seed)
    xs = np.linspace(-wide / 2, wide / 2, 60)
    top = np.zeros(60)
    y = 0.0
    slabs = []
    for n, (tone, tall) in enumerate(bands):
        y -= tall * scale
        low = y + 0.05 * scale * np.sin(xs * rng.uniform(1.4, 2.4) / scale + rng.uniform(0, 6)) + 0.03 * scale * np.sin(xs * 5 / scale + n)
        slab = plate([*zip(xs, top)] + [*zip(xs[::-1], low[::-1])], deep, tone, 0.2, bevel=0.03 * scale)
        slabs.append(slab.move(0, 0, 0.012 * (len(bands) - n)))
        top = low
    if hole:
        x, half, down = hole
        for slab in slabs:
            cutter = lathe([(0, -down - 0.22 * scale), (half * 0.8, -down - 0.16 * scale), (half, -down), (half * 0.96, -down * 0.5), (half * 1.08, 0.1), (half * 1.2, 0.5), (0, 0.5)], "#1f1510", steps=30).move(x, 0, deep * 0.5)
            slab.cut(cutter)
    for n in range(26):
        x, y_ = rng.uniform(-wide / 2 + 0.1, wide / 2 - 0.1), rng.uniform(y + 0.15, -0.3 * scale)
        if hole and abs(x - hole[0]) < hole[1] * 1.3:
            continue
        lumpy((0.045 * scale, 0.032 * scale, 0.03), ["#e6d9c0", "#8a6a50", "#c9b39c"][n % 3], n, 0.2, 2, 0.4).move(x, y_, deep * 0.5 + 0.045)
    return y


def face(turn=0):
    """His head, put together the way game/man/body.gd does it."""
    parts = []

    def add(make, *args, at=(0, 0, 0), tip=0.0):
        before = set(bpy.context.scene.objects)
        make(*args)
        for it in set(bpy.context.scene.objects) - before:
            thing = Thing.__new__(Thing)
            thing.it = it
            if tip:
                thing.turn(tip, 0, 0)
            parts.append(thing.move(*at))

    add(people.head, "man")
    add(people.eyes, at=(0, 0.196, 0.186))
    add(people.brows, "man", at=(0, 0.243, 0.190))
    add(people.hat, "#d9362b", "#ee4a3a", "#fffaf0", at=(0, 0.236, -0.006), tip=-6)
    add(people.bobble, "#fffaf0", at=(0, 0.236 + 0.235, -0.03))
    add(people.headlamp, 1, at=(0, 0.236, -0.006), tip=-6)
    add(lambda: tube([(-0.050, 0.094, 0.186), (0, 0.072, 0.198), (0.050, 0.094, 0.186)], 0.0105, "#7a3328", 0.2, sides=8))
    return parts


def logo():
    fresh()
    for text, size, x, y, tone in (("DEEPER", 0.62, 0, 0.92, "#ffc83d"), ("THAN", 0.36, 0, 0.36, "#ffffff"), ("DAVE", 1.02, 0, -0.38, "#ffc83d")):
        # A dark edge behind, then the letters, fat and rounded.
        for grow, thick, z, paint in ((0.075, 0.16, -0.06, "#1f1510"), (0.0, 0.20, 0.10, tone)):
            made = words(text, size, thick, paint, 0.75, spread=1.05)
            if grow:
                made.it["sharp"] = 60
                curve_grow(made, grow)
            else:
                made.melt(size * 0.016, 5)
                made.it["sharp"] = 70
            made.move(x, y, z)
    low = strata(3.55, 0.5, 5, None, BANDS, 1.25)
    for it in list(bpy.context.scene.objects):
        if it["colour"] in {b[0] for b in BANDS} | {"#e6d9c0", "#8a6a50", "#c9b39c"}:
            thing = Thing.__new__(Thing)
            thing.it = it
            thing.move(0, 1.32, -0.50)
    light_up(40)
    sun((0.35, -0.75, -0.62), 3.4, 4)
    camera((0, 0.02, 11.0), 0, 18.5, (1400, 960))
    dress()
    take(BUILD / "logo.png", clear=True)
    picture = Image.open(BUILD / "logo.png")
    picture = picture.crop(picture.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())
    picture.thumbnail((980, 980), Image.LANCZOS)
    picture.save(GAME / "art" / "logo.webp", quality=92, method=6)


def curve_grow(thing, much):
    """Fatten letters, for a dark edge round them."""
    thing.melt(0.02, 2)
    solid = thing.it.modifiers.new("fat", "DISPLACE")
    solid.strength, solid.mid_level = much, 0


def icon():
    # Looking up out of the hole, with the ground behind him.
    fresh()
    for thing in face():
        thing.size(2.0).turn(4, -14, 5).move(0.03, -0.62, 0.55)
    light_up(40)
    sun((0.35, -0.75, -0.62), 3.4, 4)
    glow_at((0.2, -1.4, 1.6), 9, "#ffc46a")
    camera((0, 0.0, 11.0), 0, 14.4, (864, 864))
    dress()
    take(BUILD / "icon_front.png", clear=True)
    fresh()
    strata(3.4, 0.5, 9, (0, 0.86, 1.6), [("#8bbf4d", 0.22), ("#5c402e", 0.36), ("#b87243", 0.48), ("#dcaf6a", 0.50), ("#ece5d2", 0.44), ("#8d9ba8", 0.6)], 1.1)
    for it in list(bpy.context.scene.objects):
        thing = Thing.__new__(Thing)
        thing.it = it
        thing.move(0, 0.92, -0.45)
    box(4, 4, 0.1, "#3a2416", 0.1).move(0, -1.2, -1.0)
    light_up(48)
    sky("#7fb9d6", "#8cc6e0", "#a9d8ea", z=-20, low=-10, high=20)
    sun((0.35, -0.75, -0.62), 3.4, 4)
    camera((0, 0.0, 11.0), 0, 14.4, (864, 864))
    dress()
    take(BUILD / "icon_back.png")
    front, back = Image.open(BUILD / "icon_front.png"), Image.open(BUILD / "icon_back.png").convert("RGBA")
    front.resize((432, 432), Image.LANCZOS).save(GAME / "art" / "app_front.png")
    back.convert("RGB").resize((432, 432), Image.LANCZOS).save(GAME / "art" / "app_back.png")
    whole = Image.alpha_composite(back, front).crop((144, 144, 720, 720))
    whole.convert("RGB").resize((512, 512), Image.LANCZOS).save(GAME / "art" / "app_whole.png")
    whole.convert("RGB").resize((192, 192), Image.LANCZOS).save(GAME / "art" / "app_192.png")


which = sys.argv[1] if len(sys.argv) > 1 else "both"
if which in ("logo", "both"):
    logo()
if which in ("icon", "both"):
    icon()
