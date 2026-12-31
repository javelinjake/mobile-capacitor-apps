"""The ground: a picture and a surface for each kind of earth, as two sheets of 16 tiles.

python earth.py            writes game/art/earth.webp and game/art/earth_shape.webp
python earth.py look.png   also a sheet to look at
python earth.py cuts       only the marks the tools leave

Every tile is four metres across and joins up with itself on all sides. Each is made as a height first; the light,
the dark corners and most of the colour follow from that, so a stone looks like it's sitting in the ground.
"""
import multiprocessing
import pathlib
import sys

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

SIZE = 1024
ART = pathlib.Path(__file__).parent.parent / "game" / "art"
yy, xx = np.mgrid[0:SIZE, 0:SIZE] / SIZE


def hexed(colour):
    return np.array([int(colour[i : i + 2], 16) for i in (1, 3, 5)]) / 255


def blur(a, size):
    return ndimage.gaussian_filter(a, size, mode="wrap")


def noise(seed, fine=8, slope=3.4, wide=1.0, tall=1.0):
    """Cloudy, 0 to 1. `fine` is about how many lumps across; wide and tall squash it."""
    rng = np.random.default_rng(seed)
    fy, fx = np.meshgrid(np.fft.fftfreq(SIZE, 1 / SIZE), np.fft.rfftfreq(SIZE, 1 / SIZE), indexing="ij")
    far = np.hypot(fx * wide, fy * tall)
    keep = np.where(far > 0, np.maximum(far, fine) ** -slope, 0) * (1 - np.exp(-((far / fine) ** 2) * 1.5))
    made = np.fft.irfft2(np.fft.rfft2(rng.normal(size=(SIZE, SIZE))) * keep, s=(SIZE, SIZE))
    made = (made - made.mean()) / made.std()
    return np.clip(0.5 + made * 0.2, 0, 1)


def cells(seed, count, wide=1.0, wobble=0.0):
    """Distance to the nearest edge between cells, which cell it is, and distance to its middle."""
    rng = np.random.default_rng(seed)
    spots = rng.random((count, 2))
    x, y = xx.copy(), yy.copy()
    if wobble:
        x = (x + (noise(seed + 1, 6) - 0.5) * wobble) % 1
        y = (y + (noise(seed + 2, 6) - 0.5) * wobble) % 1
    tree = cKDTree(spots * [1, wide], boxsize=[1, wide])
    far, who = tree.query(np.stack([x.ravel(), (y.ravel() * wide) % wide], 1), k=2)
    return (far[:, 1] - far[:, 0]).reshape(SIZE, SIZE), who[:, 0].reshape(SIZE, SIZE), far[:, 0].reshape(SIZE, SIZE)


def stones(seed, count, small, big, flat=0.7, lumpy=0.25):
    """Rounded stones that don't overlap. Returns their height (0 where there's none) and which stone."""
    rng = np.random.default_rng(seed)
    high, who = np.zeros((SIZE, SIZE)), np.full((SIZE, SIZE), -1)
    placed = []
    lump = (noise(seed + 7, 9) - 0.5) * lumpy * 2
    for _ in range(count * 30):
        if len(placed) >= count:
            break
        r = small + (big - small) * rng.random() ** 2.2
        x, y = rng.random(2)
        if any(np.hypot((x - a + 0.5) % 1 - 0.5, (y - b + 0.5) % 1 - 0.5) < (r + s) * 1.08 for a, b, s in placed):
            continue
        n, turn, squash = len(placed), rng.normal(0, 0.35), flat * rng.uniform(0.75, 1.25)
        placed.append((x, y, r))
        dx, dy = (xx - x + 0.5) % 1 - 0.5, (yy - y + 0.5) % 1 - 0.5
        a, b = dx * np.cos(turn) + dy * np.sin(turn), (-dx * np.sin(turn) + dy * np.cos(turn)) / min(squash, 1.1)
        far = np.sqrt(a * a + b * b) / r + lump
        dome = np.sqrt(np.clip(1 - np.maximum(far, 0) ** 2.4, 0, 1)) * r
        inside = dome > 0
        high[inside], who[inside] = dome[inside], n
    return high, who


def ramp(value, colours):
    stops = np.linspace(0, 1, len(colours))
    table = np.array([hexed(c) for c in colours])
    return np.stack([np.interp(value, stops, table[:, i]) for i in range(3)], -1)


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def tones(who, seed, amount=0.12):
    rng = np.random.default_rng(seed)
    return (rng.random(max(who.max() + 2, 2)) * 2 - 1)[who] * amount


def bands(seed, lines, wave=0.02):
    """Fine level lines, like the edge of a stack of paper."""
    level = yy + (noise(seed, 3) - 0.5) * wave * 4 + (noise(seed + 1, 9) - 0.5) * wave
    rng = np.random.default_rng(seed + 2)
    steps = rng.random(lines)
    at = (level * lines) % lines
    n = np.floor(at).astype(int) % lines
    f = at - np.floor(at)
    soft = f * f * (3 - 2 * f)
    return steps[n] * (1 - soft) + steps[(n + 1) % lines] * soft


# Each kind gives a height in metres and a colour. Shapes are big and round, as if pressed out of clay.

def topsoil():
    cloud = noise(1, 5)
    crumbs, who = stones(3, 330, 0.006, 0.021, 0.85, 0.2)
    high = cloud * 0.06 + crumbs * 1.5
    colour = ramp(cloud, ["#432a1b", "#573823", "#69472d"])
    colour = mix(colour, ramp(0.5 + tones(who, 5, 0.5), ["#4d311f", "#6f4a2e", "#86603c"]), (who >= 0) * 0.75)
    grit, chips = stones(6, 13, 0.012, 0.028, 0.7, 0.15)
    return np.maximum(high, grit * 2.0 + cloud * 0.05), mix(colour, ramp(0.5 + tones(chips, 7, 0.5), ["#a8977f", "#d6c8b0"]), chips >= 0)


def clay():
    lines = bands(12, 15, 0.018)
    cloud = noise(11, 3, 3, 1.6, 0.5)
    high = lines * 0.045 + cloud * 0.09
    colour = ramp(lines * 0.7 + cloud * 0.3, ["#96552f", "#ab663b", "#bd7747", "#cb8955"])
    lumps, who = stones(14, 20, 0.012, 0.034, 0.6, 0.15)
    return np.maximum(high, lumps * 1.7 + high * 0.7), mix(colour, ramp(0.5 + tones(who, 15, 0.5), ["#8c4c2b", "#dfa878"]), who >= 0)


def sand():
    lines = bands(21, 12, 0.016)
    ripple = 0.5 + 0.5 * np.sin((yy * 14 + (noise(22, 3) - 0.5) * 1.6) * 2 * np.pi)
    high = lines * 0.03 + ripple * 0.012 + noise(23, 3) * 0.06
    colour = ramp(lines * 0.6 + ripple * 0.2 + 0.1, ["#d09a4c", "#dcab5f", "#e7bb73", "#f0cb8a"])
    shells, who = stones(24, 26, 0.008, 0.022, 0.7, 0.05)
    return np.maximum(high, shells * 1.8 + high * 0.7), mix(colour, ramp(0.5 + tones(who, 25, 0.5), ["#b98549", "#fff3d8"]), who >= 0)


def chalk():
    lines = bands(32, 7, 0.03)
    cloud = noise(33, 3, 3, 1.5, 0.6)
    high = lines * 0.035 + cloud * 0.07
    colour = ramp(np.clip(cloud * 0.5 + lines * 0.5, 0, 1), ["#ddd3b9", "#e9e1ca", "#f3ecd9", "#faf5e8"])
    flint, chips = stones(37, 17, 0.014, 0.044, 0.55, 0.3)
    rind = np.clip(flint / 0.016, 0, 1)
    dark = mix(np.broadcast_to(hexed("#fffaf0"), colour.shape), ramp(noise(38, 10), ["#474c57", "#7a8290"]), (rind**2 - 0.25) * 3)
    return np.maximum(high, flint * 1.7 + high * 0.6), mix(colour, dark, chips >= 0)


def redstone():
    lines = bands(41, 9, 0.014)
    cross = bands(42, 22, 0.02)
    high = lines * 0.055 + cross * 0.018 + noise(44, 4) * 0.05
    colour = ramp(lines * 0.75 + cross * 0.25, ["#9a3b29", "#b34d37", "#c96449", "#dd8263"])
    pale, who = stones(45, 14, 0.014, 0.038, 0.45, 0.12)
    return np.maximum(high, pale * 1.5 + high * 0.7), mix(colour, ramp(0.5 + tones(who, 46, 0.5), ["#e0a284", "#f3cdb0"]), who >= 0)


def blueclay():
    lines = bands(52, 17, 0.02)
    cloud = noise(51, 3, 3, 1.6, 0.5)
    high = lines * 0.045 + cloud * 0.08
    colour = ramp(lines * 0.7 + cloud * 0.3, ["#2b6567", "#387c79", "#4b948b", "#68ab9e"])
    knots, who = stones(54, 22, 0.010, 0.030, 0.6, 0.12)
    return np.maximum(high, knots * 1.7 + high * 0.7), mix(colour, ramp(0.5 + tones(who, 55, 0.5), ["#1f4f55", "#d0be84", "#98d6c5"]), who >= 0)


def slate():
    level = (yy + xx) % 1 + (noise(61, 3) - 0.5) * 0.06
    n = 11
    at = (level * n) % n
    step, f = np.floor(at).astype(int) % n, at % 1
    leaves = np.random.default_rng(62).random(n)[step]
    ledge = np.clip(f / 0.86, 0, 1) - np.clip((f - 0.86) / 0.14, 0, 1)
    high = leaves * 0.014 + ledge * 0.018 + noise(65, 4) * 0.05
    colour = ramp(np.clip(leaves * 0.6 + ledge * 0.2 + 0.1, 0, 1), ["#71808d", "#8493a0", "#97a6b3", "#abb9c5"])
    white, who = stones(63, 10, 0.008, 0.026, 0.4, 0.1)
    return np.maximum(high, white * 1.5 + high * 0.8), mix(colour, ramp(0.5 + tones(who, 64, 0.5), ["#c9d3da", "#f1f5f7"]), who >= 0)


def marl():
    lines = bands(71, 12, 0.03)
    cloud = noise(72, 4)
    high = lines * 0.05 + cloud * 0.08
    colour = ramp(lines * 0.65 + cloud * 0.35, ["#67488a", "#76539a", "#8762a9", "#9a77b9"])
    pods, who = stones(74, 24, 0.012, 0.036, 0.65, 0.15)
    return np.maximum(high, pods * 1.7 + high * 0.7), mix(colour, ramp(0.5 + tones(who, 75, 0.5), ["#42295e", "#e3c6ec"]), who >= 0)


def brownclay():
    edge, who, _ = cells(81, 26, 1.3, 0.06)
    clods = 1 - (1 - np.clip(edge / 0.06, 0, 1)) ** 2
    cloud = noise(83, 4)
    high = clods * 0.022 + tones(who, 84, 0.010) + cloud * 0.07
    colour = ramp(np.clip(cloud * 0.5 + 0.25 + tones(who, 86, 0.25), 0, 1), ["#543626", "#6b4731", "#805a3f", "#97704f"])
    knots, chips = stones(87, 22, 0.012, 0.034, 0.7, 0.15)
    return np.maximum(high, knots * 1.7 + high * 0.7), mix(colour, ramp(0.5 + tones(chips, 88, 0.5), ["#93867a", "#d0bfa5"]), chips >= 0)


def facets(seed, count, wide, bend=25):
    edge, who, mid = cells(seed, count, wide)
    way = np.random.default_rng(seed + 1).normal(size=(who.max() + 1, 2))[who]
    return edge, who, mid, way[..., 0] * np.sin(xx * bend + who) + way[..., 1] * np.cos(yy * bend + who)


def coal():
    edge, who, mid, lean = facets(91, 40, 1.3)
    high = np.clip(edge / 0.03, 0, 1) * 0.05 + tones(who, 92, 0.02) + lean * 0.005
    shine = np.clip(0.34 + tones(who, 95, 0.34) + (1 - mid / 0.08) * 0.22, 0, 1)
    return high, ramp(shine, ["#201f2a", "#33324a", "#4c4c6c", "#7a80a6"])


def salt():
    edge, who, mid, lean = facets(103, 30, 1.0)
    lines = bands(101, 9, 0.08)
    high = np.clip(edge / 0.03, 0, 1) * 0.045 + tones(who, 104, 0.018) + lean * 0.003
    return high, ramp(np.clip(lines * 0.55 + tones(who, 105, 0.22) + 0.28, 0, 1), ["#e09a98", "#f2bcb2", "#fbdfd4", "#fff6ef"])


def marble():
    bend = noise(111, 3)
    vein = np.abs(((bend * 0.9 + yy * 2 + xx) % 1) - 0.5)
    thin, wide = np.clip(1 - vein / 0.06, 0, 1), np.clip(1 - vein / 0.2, 0, 1)
    cloud = noise(113, 4)
    high = cloud * 0.03 - thin * 0.012
    colour = ramp(cloud, ["#c3d7d6", "#dfeae6", "#f5f8f4"])
    return high, mix(mix(colour, np.broadcast_to(hexed("#93b8bb"), colour.shape), wide * 0.55), np.broadcast_to(hexed("#d2a552"), colour.shape), thin * 1.4 - 0.2)


def crystal():
    edge, who, mid, lean = facets(121, 36, 0.8)
    high = np.clip(edge / 0.03, 0, 1) * 0.05 + tones(who, 123, 0.02) + lean * 0.004
    glow = np.clip(0.4 + tones(who, 124, 0.4) + (1 - mid / 0.09) * 0.25, 0, 1)
    return high, ramp(glow, ["#1f3f7a", "#2f7bb5", "#52c0d8", "#b9f3f0"])


def warmrock():
    edge, who, _ = cells(131, 24, 1, 0.05)
    plates = 1 - (1 - np.clip((edge - 0.008) / 0.035, 0, 1)) ** 2
    crack = np.clip(1 - edge / 0.022, 0, 1)
    cloud = noise(132, 5)
    high = plates * 0.06 + tones(who, 133, 0.02) + cloud * 0.03
    colour = ramp(np.clip(cloud * 0.5 + 0.2 + tones(who, 134, 0.25), 0, 1), ["#3a252a", "#573539", "#75474a", "#935f5c"])
    return high, mix(mix(colour, np.broadcast_to(hexed("#ff6a1f"), colour.shape), crack * 2.2), np.broadcast_to(hexed("#ffd45c"), colour.shape), crack * 2.4 - 1.3)


KINDS = [topsoil, clay, sand, chalk, redstone, blueclay, slate, marl, brownclay, coal, salt, marble, crystal, warmrock]


def scoops():
    """The marks a tool leaves: cuts on top of cuts, each one hollow, taller than it's wide, and scratched on the way
    down, with a sharp ridge where one meets the next."""
    rng = np.random.default_rng(200)
    ground = noise(203, 5) * 0.10
    low = ground + 0.02
    for _ in range(420):
        x, y = rng.random(2)
        wide, tall, deep = rng.uniform(0.026, 0.044), rng.uniform(0.045, 0.080), rng.uniform(0.030, 0.050)
        turn = rng.normal(0, 0.30)
        off_x, off_y = (xx - x + 0.5) % 1 - 0.5, (yy - y + 0.5) % 1 - 0.5
        across, along = off_x * np.cos(turn) + off_y * np.sin(turn), off_y * np.cos(turn) - off_x * np.sin(turn)
        # Goes in square at the top and comes out gently at the bottom.
        inside = 1 - np.abs(across / wide) ** 2.4 - np.abs(along / tall) ** np.where(along < 0, 5.0, 2.0)
        scratch = np.sin(across * 900 + rng.random() * 9) * 0.0011 + np.sin(across * 390 + rng.random() * 9) * 0.0016
        cut = ground[int(y * SIZE) % SIZE, int(x * SIZE) % SIZE] + 0.03 - deep * inside + across * rng.normal(0, 0.30) + scratch
        low = np.where((inside > 0) & (cut < low), cut, low)
    return low + (noise(205, 60) - 0.5) * 0.010


def shape_of(high):
    """Which way the surface faces, and how shut in it is. Heights are metres across a four metre tile."""
    high = blur(high, 1.6)
    metre = SIZE / 4
    gy, gx = np.gradient(np.pad(high, 1, mode="wrap") * metre)
    gx, gy = gx[1:-1, 1:-1], gy[1:-1, 1:-1]
    way = np.stack([-gx, gy, np.ones_like(gx)], -1)
    way /= np.linalg.norm(way, axis=-1, keepdims=True)
    shut = sum(np.clip((blur(high, s) - high) * k, -0.5, 1) for s, k in ((3, 34), (9, 20), (26, 9)))
    return way, np.clip(1 - shut * 0.75, 0.25, 1.25)


def draw(n):
    if n == len(KINDS):
        return n, None, shape_picture(*shape_of(scoops()))
    high, colour = KINDS[n]()
    way, open_ = shape_of(high)
    # A little of the light is painted in, from the top left, so it reads even where the lamp doesn't reach.
    lit = np.clip(0.94 + 0.36 * (way @ np.array([-0.45, 0.62, 0.64]) - 0.64), 0.55, 1.35)
    painted = np.clip(colour * (open_ * lit)[..., None], 0, 1)
    return n, Image.fromarray((painted * 255).round().astype(np.uint8)), shape_picture(way, open_)


def cuts():
    sheet = Image.open(ART / "earth_shape.webp").convert("RGB")
    sheet.paste(shape_picture(*shape_of(scoops())), (3 * SIZE // 2, 3 * SIZE // 2))
    sheet.save(ART / "earth_shape.webp", quality=94, method=4)


def main():
    colours, shapes = Image.new("RGB", (SIZE * 4, SIZE * 4)), Image.new("RGB", (SIZE * 2, SIZE * 2))
    with multiprocessing.Pool(4) as pool:
        for n, colour, shape in pool.imap_unordered(draw, range(len(KINDS) + 1)):
            col, row = (3, 3) if n == len(KINDS) else (n % 4, n // 4)
            shapes.paste(shape, (col * SIZE // 2, row * SIZE // 2))
            if colour:
                colours.paste(colour, (col * SIZE, row * SIZE))
    ART.mkdir(exist_ok=True)
    colours.save(ART / "earth.webp", quality=92, method=4)
    shapes.save(ART / "earth_shape.webp", quality=94, method=4)
    if len(sys.argv) > 1:
        colours.resize((1600, 1600), Image.LANCZOS).save(sys.argv[1])


def shape_picture(way, open_):
    """Red and green are which way it faces, blue is how open it is."""
    packed = np.stack([way[..., 0] * 0.5 + 0.5, way[..., 1] * 0.5 + 0.5, open_ / 1.25], -1)
    return Image.fromarray((np.clip(packed, 0, 1) * 255).round().astype(np.uint8)).resize((SIZE // 2, SIZE // 2), Image.LANCZOS)


if __name__ == "__main__":
    cuts() if sys.argv[1:] == ["cuts"] else main()
