"""The ground up close: two square pictures that repeat, laid over every wall, floor and lump of earth in the game.

earth.webp         how high it is (red), pebbles (green), cracks (blue)
earth_normal.webp  which way it faces

The colour comes from the game (app/src/lib/scene/strata.ts), so one pair does for every kind of ground there is.
"""
import numpy as np
from PIL import Image

from kit import HERE

OUT = HERE.parent / "app" / "public" / "textures"
SIZE = 512
ACROSS, DOWN = np.meshgrid((np.arange(SIZE) + 0.5) / SIZE, (np.arange(SIZE) + 0.5) / SIZE)


def noise(cells, seed):
    """Smooth bumps that repeat at the edges, from 0 to 1."""
    rng = np.random.default_rng(seed)
    angle = rng.uniform(0, 2 * np.pi, (cells, cells))
    way = np.stack([np.cos(angle), np.sin(angle)], -1)
    x, y = ACROSS * cells, DOWN * cells
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0

    def corner(ix, iy):
        g = way[(y0 + iy) % cells, (x0 + ix) % cells]
        return g[..., 0] * (fx - ix) + g[..., 1] * (fy - iy)

    ease = lambda t: t * t * t * (t * (t * 6 - 15) + 10)
    u, v = ease(fx), ease(fy)
    top = corner(0, 0) * (1 - u) + corner(1, 0) * u
    low = corner(0, 1) * (1 - u) + corner(1, 1) * u
    return (top * (1 - v) + low * v) * 0.7 + 0.5


def layers(cells, seed, times=4, fade=0.5):
    total = sum(fade**n for n in range(times))
    return sum(noise(cells * 2**n, seed + n) * fade**n for n in range(times)) / total


def stones(count, seed, low):
    """How near each spot is to the middle of a stone, and to the edge between two."""
    rng = np.random.default_rng(seed)
    at, big = rng.random((count, 2)), rng.uniform(low, 1.0, count)
    best = np.full((SIZE, SIZE), 9.0)
    second = np.full((SIZE, SIZE), 9.0)
    for (x, y), size in zip(at, big):
        dx = np.abs(ACROSS - x)
        dy = np.abs(DOWN - y)
        far = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)) * np.sqrt(count) / size
        nearer = far < best
        second = np.where(nearer, best, np.minimum(second, far))
        best = np.where(nearer, far, best)
    return best, second - best


def main():
    near, _ = stones(150, 4, 0.55)
    # Stones in some places and not in others: the rest is earth.
    lumps = np.clip(1 - near * 1.9, 0, 1) ** 0.6
    scatter = noise(7, 31) > 0.52
    pebble = lumps * scatter
    fine, _ = stones(1500, 5, 0.5)
    grit = np.clip(1 - fine * 1.5, 0, 1)
    _, crack_gap = stones(46, 8, 0.9)
    bend = np.clip(crack_gap * 5, 0, 1)
    cracks = (1 - bend) ** 2 * np.clip(noise(5, 77) * 2.4 - 0.7, 0, 1)
    soft = layers(4, 11, 6, 0.58)
    high = soft * 0.62 + grit * 0.13 + pebble * 0.42 - cracks * 0.30
    high = (high - high.min()) / (high.max() - high.min())
    dx = (np.roll(high, -1, 1) - np.roll(high, 1, 1)) * 9.0
    dy = (np.roll(high, -1, 0) - np.roll(high, 1, 0)) * 9.0
    face = np.stack([-dx, dy, np.ones_like(high)], -1)
    face /= np.linalg.norm(face, axis=-1, keepdims=True)
    OUT.mkdir(parents=True, exist_ok=True)
    save = lambda name, data: Image.fromarray(np.round(np.clip(data, 0, 1) * 255).astype("u1")).save(OUT / name, quality=88, method=6)
    save("earth.webp", np.stack([high, pebble, cracks], -1))
    save("earth_normal.webp", face * 0.5 + 0.5)
    for name in ("earth.webp", "earth_normal.webp"):
        print(name, (OUT / name).stat().st_size)


if __name__ == "__main__":
    main()
