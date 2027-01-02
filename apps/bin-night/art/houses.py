"""Each garden's own house, its ground and the soil under it. python houses.py [number ...]

They're made together with everything that stands on them, so it's darker where things meet. Where the windows
and lamps ended up goes in houses.json, for the game to light.
"""
import json
import sys
from multiprocessing import Pool

import numpy as np

import kit
import kit_big
import places
from kit_small import plain, soft
from shapes import ART, Shape, ball, fine, flat_uv, grid, join, lathe, linear, mix, save, turn
from soft import Soft, noise, soft_step
from thing import ACROSS, DARK, FELT, WHITE, Thing

WALL = -3.6  # How far back the house is.
FRONT = 1.5  # Where the garden's been sliced through.
SKINS = ["brick", "render", "brick", "brick", "render", "brick", "render", "brick", "render"]
ROOFS = ["#8c5a5c", "#6d7288", "#7f5f66", "#5f6a84"]
TRIM = ["#eceae6", "#dfe6ef", "#e9e2d2"]
DOORS = ["#3f6fb0", "#8f3f58", "#3f7a68", "#6d5a92", "#b89a4a", "#4a5578"]


def spread(place):
    """Where the house starts and stops: behind the lights and the extensions, and not much further."""
    need = [lamp[0] for lamp in place.get("light", [])]
    roofs = [(a, b) for a, b, _, kind, _ in place["ledge"] if kind == "roof"]
    near = [x for x in need if abs(x - place["wide"] / 2) < 8] or [place["wide"] / 2]
    if roofs:
        near = [x for x in need if min(abs(x - a) for a, b in roofs) < 7 or min(abs(x - b) for a, b in roofs) < 7] + [e for r in roofs for e in r]
    a, b = min(near) - 2.6, max(near) + 2.6
    if b - a < 8.5:
        middle = (a + b) / 2
        a, b = middle - 4.25, middle + 4.25
    if b - a > 15:
        b = a + 15
    return max(a, 0.6), min(b, place["wide"] - 0.6)


def house(place, number, t):
    a, b = spread(place)
    wide, middle, high = b - a, (a + b) / 2, 5.5
    colour, skin = "#" + place["house"], SKINS[number % len(SKINS)]
    trim, roof = TRIM[number % 3], ROOFS[number % 4]
    windows = rooms(place, number, t, a, b, trim)
    t.add(front_wall(a, b, high, windows, colour, skin), skin)
    if skin == "render":
        t.box((wide + 0.02, 0.5, 0.05), (middle, 0.25, WALL + 0.01), "#9a7a74", "brick")
    for x in (a, b):
        side = Thing().box((0.3, high, 4), (x + (0.15 if x == a else -0.15), high / 2, WALL - 2.2), colour, "paint", 0).bits[0][1]
        t.add(flat_uv(fine(side, 1.0), ACROSS[skin]), skin)
    # The roof goes up and away, over a gutter.
    slope = Thing().box((wide + 0.7, 0.10, 4.6), (0, 0, 0), roof, "paint", 0).bits[0][1]
    slope = flat_uv(fine(slope, 0.9), ACROSS["tile"])
    t.add(slope, "tile", middle, high + 1.28, WALL - 1.55, turn(x=37))
    t.box((wide + 0.7, 0.20, 0.05), (middle, high - 0.06, WALL + 0.32), trim)
    t.box((wide + 0.7, 0.03, 0.40), (middle, high - 0.15, WALL + 0.14), trim)
    gutter = [(x, high + 0.02, WALL + 0.40) for x in (a - 0.3, b + 0.3)]
    t.ends(*gutter, 0.065, DARK, 10)
    pipe = b - 0.25 if number % 2 else a + 0.25
    t.ends((pipe, 0.1, WALL + 0.07), (pipe, high - 0.2, WALL + 0.07), 0.045, DARK, 10)
    for k in range(3):
        t.box((0.14, 0.05, 0.10), (pipe, 0.9 + k * 1.8, WALL + 0.06), DARK)
    for x in ((a + 1.3, b - 1.6) if wide > 10 else (b - 1.6,)):
        t.box((0.95, 2.2, 0.8), (x, high + 2.6, WALL - 2.6), colour, "brick")
        t.box((1.08, 0.14, 0.94), (x, high + 3.7, WALL - 2.6), "#8d8f9c")
        for k in (-0.22, 0.22):
            t.spin([(0.11, 0), (0.13, 0.05), (0.10, 0.42), (0.08, 0.42), (0.08, 0.1)], (x + k, high + 3.75, WALL - 2.6), "#a4645c", 12)
    extensions(place, number, t, trim)
    return {"from": a, "to": b, "windows": windows}


def front_wall(a, b, high, windows, colour, skin):
    """Bricks everywhere there isn't a window."""
    edges = sorted({a, b} | {w["x"] + side * w["w"] / 2 for w in windows for side in (-1, 1)})
    made = []
    for left, right in zip(edges, edges[1:]):
        middle = (left + right) / 2
        holes = sorted((w["y"] - w["h"] / 2, w["y"] + w["h"] / 2) for w in windows if abs(w["x"] - middle) < w["w"] / 2)
        low = 0.0
        for start, end in holes + [(high, high)]:
            if start > low + 0.01:
                made.append(Shape([(left, low, WALL), (right, low, WALL), (right, start, WALL), (left, start, WALL)], [[0, 1, 2], [0, 2, 3]], colour=colour))
            low = end
    return flat_uv(fine(join(made), 0.45), ACROSS[skin])


def rooms(place, number, t, a, b, trim):
    """Two rows of windows and a back door, keeping clear of each other. Somebody can be in any upstairs one."""
    made = []
    wide = b - a
    lamps = [lamp[0] for lamp in place.get("light", []) if a < lamp[0] < b]
    count = max(2, round(wide / 2.9))
    for k in range(count):
        x = a + (k + 0.5) * wide / count
        w, h = (1.25, 1.25) if (k + number) % 3 else (0.95, 1.15)
        window(t, x, 4.15, w, h, trim, (1, 0) if (k + number) % 2 else (1, 1))
        made.append({"x": x, "y": 4.15, "w": w, "h": h, "up": True})
    roofs = [(r[0], r[1]) for r in place["ledge"] if r[3] == "roof"]
    door = None
    for x in [a + 1.2 + k * 0.4 for k in range(int((wide - 2.4) / 0.4) + 1)]:
        clear = min([abs(x - lamp) for lamp in lamps] or [9]) > 0.75 and all(not r[0] - 0.8 < x < r[1] + 0.8 for r in roofs)
        better = door is None or abs(x - (lamps[0] if lamps else a + wide / 2)) < abs(door - (lamps[0] if lamps else a + wide / 2))
        if clear and better:
            door = x
    if door is not None:
        back_door(t, door, DOORS[number % len(DOORS)], trim)
    for k in range(count):
        x = a + (k + 0.5) * wide / count
        if (door is not None and abs(x - door) < 1.5) or any(r[0] - 0.9 < x < r[1] + 0.9 for r in roofs):
            continue
        window(t, x, 1.62, 1.5, 1.15, trim, (2, 0))
        made.append({"x": x, "y": 1.62, "w": 1.5, "h": 1.15, "up": False})
    return made


def window(t, x, y, w, h, trim, bars):
    """There's a real room behind it. The game puts that in, and the glass."""
    for side in (-1, 1):
        t.box((0.075, h + 0.13, 0.09), (x + side * w / 2, y, WALL + 0.045), trim)
        t.box((w + 0.13, 0.075, 0.09), (x, y + side * h / 2, WALL + 0.045), trim)
    for k in range(1, bars[0] + 1):
        t.box((0.045, h, 0.055), (x - w / 2 + w * k / (bars[0] + 1), y, WALL + 0.075), trim)
    for k in range(1, bars[1] + 1):
        t.box((w, 0.04, 0.055), (x, y - h / 2 + h * k / (bars[1] + 1), WALL + 0.075), trim)
    t.box((w + 0.34, 0.07, 0.22), (x, y - h / 2 - 0.07, WALL + 0.11), "#b4b2b6")
    t.box((w + 0.26, 0.20, 0.05), (x, y + h / 2 + 0.16, WALL + 0.02), "#b4b2b6")


def back_door(t, x, colour, trim):
    t.box((0.92, 2.05, 0.06), (x, 1.10, WALL + 0.02), colour)
    for side in (-1, 1):
        t.box((0.08, 2.15, 0.10), (x + side * 0.49, 1.12, WALL + 0.05), trim)
    t.box((1.06, 0.08, 0.10), (x, 2.17, WALL + 0.05), trim)
    for k in (-1, 1):
        t.box((0.32, 0.72, 0.02), (x + k * 0.20, 0.58, WALL + 0.055), mix(colour, "#101630", 0.25))
    t.box((0.70, 0.78, 0.02), (x, 1.58, WALL + 0.052), "#16204a")
    t.box((0.035, 0.78, 0.03), (x, 1.58, WALL + 0.066), trim)
    t.box((0.70, 0.035, 0.03), (x, 1.58, WALL + 0.066), trim)
    t.add(ball(0.035, "#d8c27a", 10, 7), "paint", x + 0.36, 1.04, WALL + 0.10)
    # A cat flap, for a cat that won't use it, and a mat.
    t.box((0.24, 0.24, 0.02), (x, 0.24, WALL + 0.068), WHITE)
    t.box((1.25, 0.14, 0.55), (x, 0.07, WALL + 0.28), "#aaa6a6", "slab")
    t.box((0.70, 0.02, 0.38), (x, 0.15, WALL + 0.28), "#8a7468", "render")


def extensions(place, number, t, trim):
    """Somebody's built a kitchen on. He uses the roof."""
    for a, b, high, kind, back in place["ledge"]:
        if kind != "roof":
            continue
        wide, middle, front = b - a, (a + b) / 2, -back + 0.55
        deep = front - WALL
        skin = "render" if number % 2 else "brick"
        body = Thing().box((wide - 0.16, high - 0.12, deep), (middle, high / 2 - 0.06, (front + WALL) / 2), "#" + place["house"], "paint", 0).bits[0][1]
        t.add(flat_uv(fine(body, 0.45), ACROSS[skin]), skin)
        t.box((wide + 0.10, 0.10, deep + 0.12), (middle, high - 0.05, (front + WALL) / 2 + 0.06), FELT, "render")
        t.box((wide + 0.12, 0.20, 0.04), (middle, high - 0.11, front + 0.13), trim)
        t.box((wide * 0.34, 0.95, 0.03), (middle + wide * 0.20, 1.55, front + 0.01), "#16204a")
        for side in (-1, 1):
            t.box((0.07, 1.05, 0.08), (middle + wide * 0.20 + side * wide * 0.17, 1.55, front + 0.03), trim)
            t.box((wide * 0.34 + 0.10, 0.07, 0.08), (middle + wide * 0.20, 1.55 + side * 0.50, front + 0.03), trim)
        t.box((0.05, 0.95, 0.05), (middle + wide * 0.20, 1.55, front + 0.03), trim)
        t.box((wide * 0.34 + 0.26, 0.06, 0.18), (middle + wide * 0.20, 0.99, front + 0.08), "#b4b2b6")
        t.ends((a + 0.35, 0.1, front + 0.06), (a + 0.35, high - 0.2, front + 0.06), 0.040, DARK, 10)


GROUND = {"grass": ("grass", "#5f9168", 0.0), "cans": ("grass", "#5f9168", 0.0), "path": ("slab", "#a9a8b8", -0.02), "puddle": ("slab", "#8f90a4", -0.02), "gravel": ("gravel", "#aaa4a4", -0.015)}


def ground(place, t):
    """A strip of each, cut off at the front. The soil goes down from there."""
    parts = place["ground"]
    ends = []
    for k, (a, b, kind) in enumerate(parts):
        if k == 0:
            a = -7.0
        if k == len(parts) - 1:
            b = place["wide"] + 7.0
        ends.append((a, b, kind))
    for a, b, kind in ends:
        wide, middle, deep = b - a, (a + b) / 2, FRONT - WALL + 4
        z = (FRONT + WALL - 4) / 2
        if kind == "water":
            pond(t, a, b, deep, z)
            continue
        if kind == "deck":
            for k in range(round(deep / 0.15)):
                t.board((wide, 0.05, 0.138), (middle, -0.025, FRONT - (k + 0.5) * 0.15), "#94745a", odd=0.14)
            t.box((wide, 0.02, deep), (middle, -0.07, z), DARK)
            continue
        skin, colour, lift = GROUND[kind]
        many, back = max(2, int(wide / 0.16)), 26

        def sheet(u, v, a=a, wide=wide, kind=kind, lift=lift):
            x, zz = a + u * wide, FRONT - v**1.35 * deep
            bump = noise(np.stack([x, 0 * x, zz], -1).reshape(-1, 3), 2, 0.9).reshape(x.shape) * 0.02 if skin == "grass" else 0
            return x, lift + bump * (np.abs(zz) > 0.25), zz

        s = grid(sheet, many, back, colour)
        if s.normal[:, 1].mean() < 0:
            s.faces = s.faces[:, ::-1]
            s.normal = -s.normal
        flat_uv(s, ACROSS[skin])
        t.add(s, skin)
        if skin == "slab":
            for x in (a, b):
                if 0 < x < place["wide"]:
                    t.box((0.07, 0.07, deep), (x, -0.015, z), "#8c8b98", "slab", 0.01)


def pond(t, a, b, deep, z):
    """The water itself is the game's, because it moves. This is the hole."""
    wide = b - a

    def bowl(u, v):
        x = a + u * wide
        down = np.minimum(1, np.minimum(u, 1 - u) * wide / 0.55) ** 0.6
        zz = FRONT - v * (FRONT - WALL - 0.7)
        edge = np.minimum(1, (1 - v) * 5) ** 0.6
        return x, -0.05 - 0.62 * down * edge, zz

    s = grid(bowl, int(wide / 0.2), 18, "#4a5f63")
    if s.normal[:, 1].mean() < 0:
        s.faces, s.normal = s.faces[:, ::-1], -s.normal
    t.add(flat_uv(s, 1.2), "soil")
    lawn = grid(lambda u, v: (a + u * wide, 0 * u, WALL + 0.7 - v * 4.7), max(2, int(wide / 0.4)), 8, "#5f9168")
    if lawn.normal[:, 1].mean() < 0:
        lawn.faces, lawn.normal = lawn.faces[:, ::-1], -lawn.normal
    t.add(flat_uv(lawn, 1.3), "grass")
    rng = np.random.default_rng(int(a * 10))
    s = Soft()
    edge = [(a + 0.02, FRONT - k * 0.36) for k in range(13)] + [(b - 0.02, FRONT - k * 0.36) for k in range(13)] + [(x, WALL + 0.72) for x in np.arange(a + 0.3, b, 0.38)]
    for x, zz in edge:
        size = rng.uniform(0.15, 0.21)
        if abs(zz) > 0.28:
            s.ball((x, 0.0, zz), (size, 0.075 + rng.uniform(0, 0.03), size * 0.95), melt=0.012)
        else:
            s.ball((x, -0.055, zz), (size, 0.07, size), melt=0.012)
    t.add(soft(s, plain("#9a9eb2", ("#5f7f6c", lambda p, n: soft_step(0.1, 0.8, noise(p, 3, 0.15)) * 0.5)), 0.036, 2200 + len(edge) * 46, reach=0.25))


def soil(place, t):
    """What it's all standing on, from the side: turf, then earth, with things people have lost in it."""
    a, b = -7.0, place["wide"] + 7.0

    def face(u, v):
        x, y = a + u * (b - a), -0.02 - v * 5.2
        p = np.stack([x, y, 0 * x], -1).reshape(-1, 3)
        return x, y, FRONT + (noise(p, 4, 0.5).reshape(x.shape) * 0.07 - 0.04) * np.minimum(1, v * 14)

    s = grid(face, int((b - a) / 0.22), 26, "#4a3a4e")
    if s.normal[:, 2].mean() < 0:
        s.faces, s.normal = s.faces[:, ::-1], -s.normal
    deep = -s.at[:, 1]
    top = soft_step(0.30, 0.14, deep + noise(s.at, 8, 0.25) * 0.10)
    s.colour[:, :3] = mix(np.tile(linear("#4b3a50"), (len(deep), 1)), np.tile(linear("#3a2c42"), (len(deep), 1)), np.clip(deep / 2.5, 0, 1)[:, None])
    s.colour[:, :3] = mix(s.colour[:, :3], np.tile(linear("#31424a"), (len(deep), 1)), top[:, None] * 0.85)
    flat_uv(s, ACROSS["soil"])
    t.add(s, "soil")
    rng = np.random.default_rng(place["no"])
    x = a + 1
    while x < b - 1:
        y = -rng.uniform(0.55, 2.6)
        lost(t, rng, x, y)
        x += rng.uniform(1.0, 2.1)


def lost(t, rng, x, y):
    what = rng.integers(0, 9)
    z = FRONT
    tip = turn(0, 0, rng.uniform(0, 360))
    if what < 4:
        r = rng.uniform(0.08, 0.20)
        s = Soft().ball((0, 0, 0), (r * 1.3, r, r * 0.7), melt=0.02).ball((r * 0.5, r * 0.3, 0), (r * 0.8, r * 0.7, r * 0.6), melt=0.1)
        t.add(soft(s, plain("#756b86"), r / 7, 260), "paint", x, y, z, tip)
    elif what == 4:
        s = Soft().cone((-0.16, 0, 0), (0.16, 0, 0), 0.030, 0.030)
        for side in (-1, 1):
            s.ball((side * 0.185, 0.035, 0), (0.045, 0.045, 0.035), melt=0.02).ball((side * 0.185, -0.035, 0), (0.045, 0.045, 0.035), melt=0.02)
        t.add(soft(s, plain("#cfc6c4"), 0.014, 500), "paint", x, y, z + 0.02, tip)
    elif what == 5:
        t.add(lathe([(0.17, 0), (0.20, 0.02), (0.20, 0.10), (0.17, 0.12), (0.10, 0.06)], "#8fa0c8", 20), "paint", x, y, z - 0.03, turn(x=80, z=20))
    elif what == 6:
        t.ends((x - 0.5, y, z - 0.02), (x + 0.5, y - 0.06, z - 0.02), 0.07, "#8d5f5a", 12)
        t.ends((x + 0.45, y - 0.057, z - 0.02), (x + 0.55, y - 0.063, z - 0.02), 0.095, "#8d5f5a", 12)
    elif what == 7:
        t.add(lathe([(0, 0.03), (0.15, 0.03), (0.16, 0.012), (0.16, -0.012), (0.15, -0.03), (0, -0.03)], "#b89a4a", 22), "paint", x, y, z + 0.0, turn(x=78, z=12))
    else:
        s = Soft().ball((0, 0.05, 0), (0.07, 0.09, 0.05), melt=0.02).ball((0, -0.06, 0), (0.10, 0.11, 0.06), melt=0.03).ball((-0.075, 0.12, 0), (0.03, 0.03, 0.02)).ball((0.075, 0.12, 0), (0.03, 0.03, 0.02))
        t.add(soft(s, plain("#8a7a92"), 0.014, 700), "paint", x, y, z + 0.02, turn(0, 0, rng.uniform(-60, 60)))


def one(job):
    number, place = job
    t = Thing(number + 40)
    facts = house(place, number, t)
    ground(place, t)
    # Everything that stands in it, to shade it by.
    there = []
    for kind, _, middle, wide, high, back in places.things(place):
        if kind in ("roof", "trampoline"):
            continue
        if kind == "bin":
            shape = Thing().box((wide * 0.9, high - 0.1, 0.65), (0, high / 2 + 0.05, 0), DARK, bevel=0).bits
        elif kind in kit.SMALL or kind == "planter":
            shape = getattr(kit.kit_small, kind)(wide, high).bits
        else:
            shape = getattr(kit_big, kind)(wide, high).bits
        there += [s.move(middle, 0, -back) for _, s in shape]
    done = t.done(0.9, None, 96, floor=False, dark=0.10, among=join(there))
    # Walls are lit by the sky as well, so their corners never get very dark.
    for skin in ("brick", "render", "paint"):
        if skin in done:
            done[skin].colour[:, 3] = 0.66 + 0.34 * done[skin].colour[:, 3]
    under = Thing(number)
    soil(place, under)
    for skin, shape in under.done(0.4, None, 32, floor=False, dark=0.3).items():
        done[skin] = join([done[skin], shape]) if skin in done else shape
    return f"house_{place['no']}", done, {"no": place["no"], **facts}


if __name__ == "__main__":
    everywhere = places.every()
    todo = [(i, place) for i, place in enumerate(everywhere) if not sys.argv[1:] or str(place["no"]) in sys.argv[1:]]
    with Pool(4) as pool:
        made = pool.map(one, todo, 1)
    for name, shape, _ in made:
        save(name, {name: shape})
    book = ART / "houses.json"
    facts = {f["no"]: f for f in json.loads(book.read_text())} if book.exists() else {}
    facts |= {f["no"]: f for _, _, f in made}
    book.write_text(json.dumps([facts[no] for no in sorted(facts)], indent="\t") + "\n")
