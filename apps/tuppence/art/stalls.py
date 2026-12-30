"""The two side stalls between machines, painted: python stalls.py duck|tins [samples] [percent]
Also `cards` for their small pictures and `facts` for where each picture was taken from.

Everything that moves is left out and drawn live by game/stalls/: the water, the ducks, the hook, the tins,
their shelf and the bags. The camera is the same in both, so they sit in the picture properly.
"""
import json
import math
import sys

from PIL import Image

import cabinet
from kit import *

OUT = GAME / "art" / "stalls"
SIZE = (1080, 2592)
# Where each picture is taken from: how far it looks down, from how far off, at what, and how wide in degrees.
VIEWS = {
    "duck": {"pitch": 47.0, "distance": 26.0, "target": (0.0, 0.0, 3.6), "wide": 25.0},
    "tins": {"pitch": 13.0, "distance": 27.0, "target": (0.0, 3.1, 0.0), "wide": 25.0},
}
# The trough: half its width, how far back and forward it goes, how round its corners are and where the water is.
POOL = {"half": 4.55, "back": -2.6, "front": 9.4, "round": 4.4, "water": 0.0, "rim": 0.42}


def stand(view):
    tilt = math.radians(view["pitch"])
    x, y, z = view["target"]
    return x, y + view["distance"] * math.sin(tilt), z + view["distance"] * math.cos(tilt)


def look_from(view, percent):
    eye(view["wide"], *SIZE, percent)
    thing = bpy.context.scene.camera
    thing.location = at(*stand(view))
    thing.rotation_euler = (at(*view["target"]) - thing.location).to_track_quat("-Z", "Y").to_euler()


def light(around, colour):
    world = bpy.context.scene.world.node_tree.nodes["Background"]
    world.inputs[0].default_value, world.inputs[1].default_value = linear(around), 0.42
    lamp("Front", (-5, 17, 20), (0, 1, 2), (12, 6), 2300, "#FFEBDD")
    lamp("Side", (11, 9, 10), (0, 0, 3), (3, 9), 700, colour)
    lamp("Other", (-11, 7, 6), (0, 0, 2), (3, 8), 520, "#CFE8FF")


def awning(y, z, colours, drop=1.5, half=7.2):
    """Stripes with scalloped ends, hanging off the top."""
    for i in range(-6, 7):
        x, r = i * 1.1, 0.55
        ring = [(x - r, y + drop)] + [(x + r * math.cos(math.pi + math.pi * j / 14), y + r * 0.72 * math.sin(math.pi + math.pi * j / 14)) for j in range(15)] + [(x + r, y + drop)]
        slab(f"Awning{y}{i}", ring, 0.12, facing(z), colours[i % 2], bevel=0.04)
    box(f"AwningPole{y}", (-half, y + drop - 0.06, z - 0.1), (half, y + drop + 0.16, z + 0.2), paint("Brass", "#E9B64A", 0.18, metal=1.0), 0.05)


def sign(text, middle, size, board_colour, edge_colour, half, tall, place, extra=None):
    board, edge, letters = paint("SignBoard", board_colour, 0.55, coat=0.15), paint("SignEdge", edge_colour, 0.3, coat=0.8), paint("SignLetters", GOLD, 0.3, coat=0.8)
    slab("SignEdge", rounded(-half - 0.18, middle - tall - 0.18, half + 0.18, middle + tall + 0.18, 0.62, 12), 0.2, place, edge, bevel=0.07)
    slab("SignBoard", rounded(-half, middle - tall, half, middle + tall, 0.5, 12), 0.2, lambda a, b, o: place(a, b, o + 0.12), board, bevel=0.05)
    words("SignWords", text, size, lambda a, b, o: place(a, b, o + 0.32), letters, 0.16, middle=(0, middle + (0.32 if extra else 0)), bevel=0.03)
    if extra:
        words("SignExtra", extra, size * 0.27, lambda a, b, o: place(a, b, o + 0.32), paint("Cream", PAPER, 0.4), 0.08, font="Outfit-800.ttf", middle=(0, middle - tall * 0.62))
    glow = paint("SignBulb", "#FFE3A0", 0.4, glow=6.0)
    count = 13
    for i in range(count):
        x = -half + 2 * half * i / (count - 1)
        for y in (middle + tall + 0.02, middle - tall - 0.02):
            ball(f"SignBulb{i}{y:.1f}", place(x * 0.95, y, 0.36), 0.105, glow, 8)


def pool(grow, steps=16):
    p = POOL
    return rounded(-p["half"] - grow, -p["front"] - grow, p["half"] + grow, -p["back"] + grow, p["round"] + grow, steps)


def duck():
    """A tin trough painted like a boat, with the sea in it."""
    lying = lambda a, b, o: (a, o, -b)
    red, cream, brass = paint("TroughRed", "#D4304F", 0.28, coat=1.0), paint("TroughCream", PAPER, 0.35, coat=0.8), paint("Brass", "#E9B64A", 0.18, metal=1.0)
    boards(-1.9, ("#D9B48A", "#CFA679"))
    slab("Rim", pool(0.62), 0.34, lambda a, b, o: lying(a, b, o + POOL["rim"] - 0.34), cream, bevel=0.14, holes=[list(reversed(pool(0.0)))], steps=5)
    slab("RimEdge", pool(0.72), 0.3, lambda a, b, o: lying(a, b, o + POOL["rim"] - 0.66), brass, bevel=0.1, holes=[list(reversed(pool(0.1)))])
    slab("Wall", pool(0.5), 2.0, lambda a, b, o: lying(a, b, o - 1.95), red, bevel=0.1, holes=[list(reversed(pool(-0.02)))])
    slab("Bottom", pool(0.3), 0.1, lambda a, b, o: lying(a, b, o - 1.0), paint("PoolFloor", "#1C7FA0", 0.5))
    # Rope round the outside, held on with rings.
    ring = pool(0.66, 20)
    for i in range(0, len(ring), 6):
        a, b = ring[i]
        ball(f"RopeRing{i}", (a, POOL["rim"] - 0.02, -b), 0.17, brass, 10)
    shelf_of_ducks()
    awning(8.4, -5.0, (paint("AwningA", "#D4304F", 0.45, coat=0.5), paint("AwningB", PAPER, 0.45, coat=0.5)), 3.2)
    sign("HOOK A DUCK", 7.5, 1.95, "#17606C", "#FFF4EC", 5.15, 1.12, leaning(-1.6), "EVERY ONE A WINNER, MORE OR LESS")
    counter_things()
    light("#8FD8E8", "#FFC9A8")


def leaning(z):
    """A board leaning back, so it faces somebody looking down at it."""
    tilt = math.radians(32)
    return lambda a, b, o: (a, b * math.cos(tilt) + o * math.sin(tilt), z - b * math.sin(tilt) * 0.55 + o * math.cos(tilt))


def boards(low, colours):
    """The deck of the pier."""
    wood = [paint(f"Deck{i}", c, 0.6, bump=0.25, bump_scale=6) for i, c in enumerate(colours)]
    for i in range(-10, 11):
        box(f"Deck{i}", (i * 0.9 - 0.44, low - 0.3, -30), (i * 0.9 + 0.44, low, 26), wood[i % 2], 0.03)


def shelf_of_ducks():
    """What you could have won: rock, a football and somebody's old teddy."""
    wood, back = cabinet._wood(), paint("BackCloth", "#F7D9A8", 0.7)
    box("BackWall", (-7.4, -2, -6.1), (7.4, 9, -5.8), back)
    for i in range(-4, 5):
        slab(f"BackStripe{i}", [(i * 1.7 - 0.42, -2), (i * 1.7 + 0.42, -2), (i * 1.7 + 0.42, 9), (i * 1.7 - 0.42, 9)], 0.05, facing(-5.8), paint("BackStripe", "#F2B36B", 0.7))
    box("PrizeShelf", (-6.6, 1.55, -5.8), (6.6, 1.8, -4.1), wood, 0.05)
    felt, pale, black = paint("Teddy", "#B9783E", 0.9, bump=0.7, bump_scale=30), paint("TeddyPale", "#E9C08A", 0.9, bump=0.7, bump_scale=30), paint("Eye", "#15151a", 0.1)
    for n, x in enumerate((-5.2, 5.2)):
        ball(f"TeddyBody{n}", (x, 2.55, -4.9), 0.72, felt, 20), ball(f"TeddyTum{n}", (x, 2.5, -4.42), 0.42, pale, 16), ball(f"TeddyHead{n}", (x, 3.55, -4.8), 0.56, felt, 20)
        ball(f"TeddyNose{n}", (x, 3.45, -4.35), 0.24, pale, 14), ball(f"TeddyTip{n}", (x, 3.52, -4.12), 0.08, black, 8)
        for s in (-1, 1):
            ball(f"TeddyEar{n}{s}", (x + s * 0.45, 3.98, -4.85), 0.22, felt, 12), ball(f"TeddyEye{n}{s}", (x + s * 0.2, 3.68, -4.3), 0.07, black, 8)
            ball(f"TeddyArm{n}{s}", (x + s * 0.72, 2.7, -4.6), 0.26, felt, 12), ball(f"TeddyLeg{n}{s}", (x + s * 0.42, 2.02, -4.3), 0.3, felt, 12)
    stripes = [paint(f"Beach{i}", c, 0.25, coat=1.0) for i, c in enumerate(("#E5383B", "#FFFFFF", "#2F6FE0", "#FFD84A"))]
    for n, x in enumerate((-3.4, 3.4)):
        for i in range(12):
            wedge = lathe(f"Beach{n}{i}", [(0.62 * math.sin(math.pi * j / 16), 2.42 - 0.62 * math.cos(math.pi * j / 16)) for j in range(17)], lambda r, y, a, i=i: (x + r * math.cos((a + math.tau * i) / 12), y, -4.8 + r * math.sin((a + math.tau * i) / 12)), stripes[i % 4], 12)
    for i in range(7):
        a = -1.5 + i * 0.5
        rod(f"Rock{i}", (a, 1.8, -4.7), (a + 0.05, 3.1 + 0.12 * (i % 2), -4.9), 0.14, paint(f"RockStick{i % 3}", ("#FF4F87", "#8FE3C0", "#FFF6F2")[i % 3], 0.25, coat=1.0), 16, bevel=0.03)


def counter_things():
    """A bucket at the front for the ones you've caught, and the rules, for what they're worth."""
    tin, brass = paint("Bucket", "#2F6FE0", 0.3, coat=0.8), paint("Brass", "#E9B64A", 0.18, metal=1.0)
    for x, turn in ((-3.9, 0.12), (3.9, -0.1)):
        lathe(f"Bucket{x}", [(0.0, -1.9), (0.85, -1.9), (1.12, -0.2), (1.2, -0.2), (1.2, -0.06), (1.05, -0.06), (0.8, -1.7), (0, -1.7)], lambda r, y, a, x=x: (x + r * math.cos(a), y, 12.4 + r * math.sin(a)), tin)
        tube(f"BucketBand{x}", [(x + 1.16 * math.cos(math.tau * i / 32), -0.5, 12.4 + 1.12 * math.sin(math.tau * i / 32)) for i in range(33)], 0.05, brass)


def tins():
    """The coconut shy's little brother. The back cloth has taken a few."""
    dark, cloth, pale = paint("StallDark", "#3A1408", 0.6), paint("TinCloth", "#27378C", 0.75, bump=0.25, bump_scale=7), paint("TinClothPale", "#33479F", 0.75, bump=0.25, bump_scale=7)
    for i in range(-9, 10):
        slab(f"Cloth{i}", [(i * 0.9 - 0.45, -9), (i * 0.9 + 0.45, -9), (i * 0.9 + 0.45, 12), (i * 0.9 - 0.45, 12)], 0.1, lambda a, b, o, i=i: (a, b, -3.6 + o + 0.10 * math.sin(i * 2.1)), cloth if i % 2 else pale, bevel=0.04)
    glow, star = paint("StarGlow", "#FFD84A", 0.4, glow=0.35), []
    for i, (x, y, r) in enumerate(((-4.9, 7.1, 0.42), (4.8, 6.6, 0.5), (-5.3, 1.8, 0.36), (5.2, 0.9, 0.42), (0.2, 7.4, 0.34), (-2.7, 5.9, 0.26), (2.9, 4.9, 0.26))):
        ring = [(x + (r if j % 2 == 0 else r * 0.42) * math.sin(math.pi * j / 5 + i), y + (r if j % 2 == 0 else r * 0.42) * math.cos(math.pi * j / 5 + i)) for j in range(10)]
        slab(f"Star{i}", ring[::-1], 0.06, facing(-3.42), glow, bevel=0.01)
    red, cream, brass, wood = paint("AwningA", "#E8443A", 0.45, coat=0.5), paint("AwningB", PAPER, 0.45, coat=0.5), paint("Brass", "#E9B64A", 0.18, metal=1.0), cabinet._wood()
    for side in (-1, 1):
        for i in range(12):
            low = -9 + i * 1.8
            box(f"Post{side}{i}", (side * 5.85 - 0.42, low, 0.6), (side * 5.85 + 0.42, low + 1.8, 1.4), red if i % 2 else cream, 0.02)
    awning(8.7, 1.6, (red, cream), 11.0)
    sign("TIN CAN ALLEY", 10.6, 1.78, "#27378C", "#FFF4EC", 5.15, 1.08, facing(1.9), "THREE GOES. MIND THE MAN")
    # The rail the shelf runs along, and the front of the stall with a ledge for the bags.
    box("Rail", (-6.2, 0.55, -1.1), (6.2, 0.85, -0.7), brass, 0.06)
    box("Ledge", (-7.2, -4.2, 4.6), (7.2, -3.85, 7.0), wood, 0.06)
    for i in range(-7, 8):
        box(f"FrontBoard{i}", (i * 1.02 - 0.5, -14, 6.2), (i * 1.02 + 0.5, -4.2, 6.5), cream if i % 2 else red, 0.03)
    box("Floor", (-8, -5.2, -4), (8, -5.0, 6.2), dark)
    light("#7C8AD8", "#FFB070")
    lamp("Tins", (0, 8.4, 5.0), (0, 1.8, -1.2), (9, 1.6), 1100, "#FFE7C0")


def cards():
    for name, part in (("duck", (0.11, 0.185, 0.89, 0.34)), ("tin", (0.11, 0.145, 0.89, 0.30))):
        whole = Image.open(OUT / f"{'tins' if name == 'tin' else name}.png").convert("RGB")
        wide, tall = whole.size
        shot = whole.crop((int(part[0] * wide), int(part[1] * tall), int(part[2] * wide), int(part[3] * tall)))
        shot.resize((512, round(512 * shot.height / shot.width)), Image.LANCZOS).save(OUT / f"{name}_card.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    what = sys.argv[1]
    if what == "facts":
        (OUT / "stalls.json").write_text(json.dumps({"tall": SIZE[1] / SIZE[0], "views": VIEWS, "pool": POOL}, indent=1))
    elif what == "cards":
        cards()
    else:
        fresh()
        {"duck": duck, "tins": tins}[what]()
        percent = int(sys.argv[3]) if len(sys.argv) > 3 else 100
        look_from(VIEWS[what], percent)
        render(sys.argv[4] if len(sys.argv) > 4 else OUT / f"{what}.png", int(sys.argv[2]) if len(sys.argv) > 2 else 64)
