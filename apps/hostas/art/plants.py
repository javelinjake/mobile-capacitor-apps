"""The sixteen hostas, one shape each: python plants.py

Every leaf's laid out like the pictures from leaf.py. Beside each point there's a colour that isn't one: red is
when that leaf gets eaten (nothing first), green is how it sways, blue makes it a bit lighter or darker than
the next, and the last says how much light gets in. Which green they are is up to the game (look/plant.gd).
"""
import numpy as np

from shapes import TAU, Shape, grid, join, save, shade, tube

# leaves in each ring from the outside in, how wide a leaf is for its length, how cupped, how much the tip
# droops, how wavy the edge is and how many waves, and how upright the whole thing stands
PLANTS = {
    "big_blue": dict(rings=(8, 7, 5, 3), wide=0.44, cup=0.30, droop=0.55, wave=0.015, waves=2, up=1.05),
    "from_mum": dict(rings=(10, 8, 6, 4), wide=0.33, cup=0.16, droop=0.75, wave=0.03, waves=3, up=0.95),
    "expensive": dict(rings=(9, 8, 6, 4), wide=0.37, cup=0.20, droop=0.7, wave=0.03, waves=3, up=1.05),
    "frilly": dict(rings=(11, 9, 6, 4), wide=0.27, cup=0.10, droop=0.7, wave=0.12, waves=5, up=0.95),
    "yellow": dict(rings=(9, 8, 6, 3), wide=0.38, cup=0.18, droop=0.65, wave=0.02, waves=2, up=0.95),
    "elephant": dict(rings=(7, 6, 5, 3), wide=0.46, cup=0.22, droop=0.7, wave=0.03, waves=2, up=1.2),
    "dad_split": dict(rings=(9, 8, 5, 3), wide=0.34, cup=0.14, droop=0.8, wave=0.03, waves=3, up=0.9),
    "white": dict(rings=(10, 8, 6, 4), wide=0.29, cup=0.12, droop=0.6, wave=0.07, waves=3, up=0.95),
    "stripy": dict(rings=(10, 8, 6, 4), wide=0.31, cup=0.15, droop=0.7, wave=0.05, waves=3, up=1.0),
    "half_price": dict(rings=(8, 6, 4), wide=0.30, cup=0.12, droop=0.9, wave=0.05, waves=2, up=0.8),
    "no_label": dict(rings=(9, 7, 6, 3), wide=0.36, cup=0.2, droop=0.65, wave=0.02, waves=2, up=1.0),
    "prize": dict(rings=(9, 8, 7, 5), wide=0.40, cup=0.24, droop=0.6, wave=0.03, waves=2, up=1.15),
    "enormous": dict(rings=(8, 7, 5, 4), wide=0.45, cup=0.18, droop=0.75, wave=0.02, waves=2, up=1.2),
    "talks_to": dict(rings=(10, 9, 6, 4), wide=0.31, cup=0.13, droop=0.7, wave=0.08, waves=4, up=0.95),
    "gold": dict(rings=(9, 8, 6, 3), wide=0.38, cup=0.26, droop=0.55, wave=0.01, waves=2, up=1.0),
    "one_of_yours": dict(rings=(10, 8, 6, 4), wide=0.33, cup=0.16, droop=0.75, wave=0.03, waves=3, up=0.95),
}
LONG, WIDE = 11, 8


def blade(random, long, wide, lift, look, start, order):
    """One leaf pointing at the player from the middle, before it's turned to face its own way."""
    phase = random.uniform(0, TAU)
    lean = random.normal(0, 0.10)
    tilt = random.normal(0, 0.16)
    # The way it's heading at each step along: up off the stalk, then over.
    steps = np.linspace(0, 1, 40)
    slope = lift - (lift + look["droop"]) * steps**1.25
    line_z = start[1] + np.concatenate([[0], np.cumsum(np.cos((slope[1:] + slope[:-1]) / 2))]) / 39 * long
    line_y = start[0] + np.concatenate([[0], np.cumsum(np.sin((slope[1:] + slope[:-1]) / 2))]) / 39 * long

    def place(u, v):
        side = v * 2 - 1
        fat = np.sin(np.pi * np.clip(u, 0, 1) ** 0.60) ** 0.80 * (1 - 0.12 * u) * (1 - u**9)
        half = wide * long * fat
        at = np.clip(u, 0, 1)
        z, y = np.interp(at, steps, line_z), np.interp(at, steps, line_y)
        # The heart shape: the two lobes come back past the stalk.
        z = z - 0.13 * long * np.abs(side) ** 1.6 * (1 - u) ** 5
        lift_edge = look["cup"] * half * np.abs(side) ** 1.5 * (1 - 0.35 * u)
        ripple = look["wave"] * long * np.sin(u * look["waves"] * TAU + phase + (side > 0) * 1.7) * np.abs(side) ** 1.8 * np.sin(np.pi * u) ** 0.5
        x = side * half + lean * long * u**2
        return x, y + lift_edge + ripple + tilt * side * half, z

    sheet = grid(place, LONG, WIDE)
    u, v = sheet.uv[:, 0], sheet.uv[:, 1]
    sheet.uv = np.stack([np.clip(u, 0.004, 0.996), np.clip(v, 0.008, 0.992)], 1)
    kind = random.integers(4)
    flip = random.random() < 0.5
    sheet.uv2 = np.stack([sheet.uv[:, 0], ((1 - sheet.uv[:, 1] if flip else sheet.uv[:, 1]) + kind) / 4], 1)
    sheet.colour[:, 0] = order
    sheet.colour[:, 1] = phase / TAU
    sheet.colour[:, 2] = random.uniform(0.25, 0.75)
    return sheet


def stalk(start, random):
    """What holds it up. It's the last thing left."""
    base = np.array([0, 0.0, 0.05])
    end = np.array([0, start[0], start[1] + 0.03])
    bow = np.array([0, start[0] * 0.75, start[1] * 0.42])
    t = np.linspace(0, 1, 6)[:, None]
    path = (1 - t) ** 2 * base + 2 * t * (1 - t) * bow + t**2 * end
    made = tube(path, np.linspace(0.026, 0.017, 6), around=5)
    made.uv[:] = (0.004, 0.5)
    made.uv2[:] = (0.004, 0.125)
    made.colour[:, :3] = (1.0, 0.0, random.uniform(0.4, 0.7))
    return made


def plant(look, seed):
    random = np.random.default_rng(seed)
    leaves = []
    rings = look["rings"]
    many = sum(rings)
    done = 0
    for ring, count in enumerate(rings):
        inward = ring / (len(rings) - 1)
        for k in range(count):
            long = (0.66 - 0.20 * inward) * random.uniform(0.92, 1.08)
            foot = (0.10 + 0.17 * inward * look["up"] + random.uniform(-0.015, 0.03), 0.36 * (1 - inward) ** 1.1 + 0.06)
            lift = (0.30 + 0.85 * inward) * look["up"] + random.normal(0, 0.05)
            order = np.clip((done + random.uniform(-2, 3)) / many, 0, 1)
            around = TAU * (k + 0.5 * (ring % 2) + random.uniform(-0.14, 0.14)) / count + ring * 0.7 + seed
            c, s = np.cos(around), np.sin(around)
            way = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
            one = join([blade(random, long, look["wide"], lift, look, foot, order), stalk(foot, random)])
            leaves.append(one.move(turned=way))
            done += 1
    whole = join(leaves)
    # Every plant's a metre and a bit across at its widest, whatever sort it is.
    reach = np.percentile(np.hypot(whole.at[:, 0], whole.at[:, 2]), 98)
    whole.at *= [1 / reach, 1 / max(reach, 0.9), 1 / reach]
    whole.at[:, 1] = np.maximum(whole.at[:, 1], 0.012)
    whole.smooth()
    # Lit from above whichever side you're looking at.
    whole.normal[whole.normal[:, 1] < 0] *= -1
    return shade(whole.wind(), reach=0.5, looks=40, two_sided=True, dark=0.10)


if __name__ == "__main__":
    save("plants", {name: plant(look, i + 3) for i, (name, look) in enumerate(PLANTS.items())}, painted=False)
