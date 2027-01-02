"""Things with fur, skin and no corners. You say where the lumps are, and how much each melts into the last,
and it comes out as one smooth shape with a bone for each lump to follow.

Each lump is a cone with round ends, or a squashed ball. `Soft.make` turns them into triangles, paints them by
asking a function what colour each point is, and works out which two bones move each point.
"""
import fast_simplification
import numpy as np
from skimage import measure

from shapes import Shape, linear


def noise(at, seed=0, size=0.1):
    """Cloudy, from -1 to 1, for points anywhere."""
    rng = np.random.default_rng(seed)
    total = np.zeros(len(at))
    for octave in range(4):
        way = rng.normal(size=(5, 3))
        way = way / np.linalg.norm(way, axis=1, keepdims=True) * (2**octave) / size * 2
        phase = rng.uniform(0, 6.28, 5)
        total += np.sin(at @ way.T + phase).sum(1) / 5 * 0.55**octave
    return total


class Soft:
    def __init__(self):
        self.lumps = []
        self.bones = {}

    def cone(self, a, b, ra, rb, bone=0, melt=0.03, squash=1.0, cut=False):
        """From one point to another, this thick at each end. `squash` flattens it side to side."""
        self.lumps.append(("cone", np.array(a, float), np.array(b, float), ra, rb, bone, melt, squash, cut))
        return self

    def ball(self, at, radius, bone=0, melt=0.03, turned=None, cut=False):
        self.lumps.append(("ball", np.array(at, float), np.ones(3) * radius, turned, None, bone, melt, 1.0, cut))
        return self

    def block(self, at, size, round=0.02, bone=0, melt=0.01, turned=None, cut=False):
        """A box with its corners rubbed off."""
        self.lumps.append(("block", np.array(at, float), np.array(size, float) / 2, turned, round, bone, melt, 1.0, cut))
        return self

    def both(self, kind, *args, bones=(0, 0), **more):
        """The same on either side. Anything with a z in gets it turned round."""
        for side, bone in zip((1, -1), bones):
            turned = [np.array(a, float) * [1, 1, side] if np.shape(a) == (3,) and i < (2 if kind == "cone" else 1) else a for i, a in enumerate(args)]
            if kind == "ball" and more.get("turned") is not None:
                flip = np.diag([1, 1, side])
                getattr(self, kind)(*turned, bone=bone, **{**more, "turned": flip @ more["turned"] @ flip})
            else:
                getattr(self, kind)(*turned, bone=bone, **more)
        return self

    def far(self, lump, at):
        """How far each point is from this lump. Less than nothing's inside."""
        kind, a, b, ra, rb, _, _, squash, _ = lump
        if kind == "ball":
            p = at - a
            if ra is not None:
                p = p @ ra
            k0 = np.linalg.norm(p / b, axis=1)
            k1 = np.linalg.norm(p / b**2, axis=1)
            return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
        if kind == "block":
            p = at - a if ra is None else (at - a) @ ra
            q = np.abs(p) - (b - rb)
            return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - rb
        p = (at - a) * [1, 1, 1 / squash]
        d = (b - a) * [1, 1, 1 / squash]
        t = np.clip(p @ d / max(d @ d, 1e-9), 0, 1)
        return (np.linalg.norm(p - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)) * min(1.0, squash)

    def depth(self, at):
        total = np.full(len(at), 1e3)
        for lump in self.lumps:
            far, melt = self.far(lump, at), max(lump[6], 1e-4)
            if lump[8]:
                h = np.clip(0.5 - 0.5 * (total + far) / melt, 0, 1)
                total = total * (1 - h) - far * h + melt * h * (1 - h)
            else:
                h = np.clip(0.5 + 0.5 * (far - total) / melt, 0, 1)
                total = far * (1 - h) + total * h - melt * h * (1 - h)
        return total

    def make(self, fine, colour, triangles=6000, fluff=None, pad=0.03, dark=0.25, reach=0.16, stiff=5.0):
        """`fine` is how big a step, in metres. `colour(at, normal)` gives a colour for every point as light.
        `fluff(at)` is how far to push the outside out."""
        ends = []
        for lump in self.lumps:
            if lump[8]:
                continue
            size = np.ones(3) * {"ball": lambda: max(lump[2]), "block": lambda: np.linalg.norm(lump[2]), "cone": lambda: max(lump[3], lump[4])}[lump[0]]()
            for p in (lump[1],) if lump[0] != "cone" else (lump[1], lump[2]):
                ends += [p - size - pad, p + size + pad]
        low, high = np.min(ends, 0), np.max(ends, 0)
        count = np.ceil((high - low) / fine).astype(int) + 1
        axes = [low[i] + np.arange(count[i]) * fine for i in range(3)]
        at = np.stack(np.meshgrid(*axes, indexing="ij"), -1).reshape(-1, 3)
        depth = np.concatenate([self._pushed(part, fluff) for part in np.array_split(at, max(1, len(at) // 200000))]).reshape(count)
        points, faces, _, _ = measure.marching_cubes(depth, 0.0, spacing=(fine,) * 3)
        points = points + low
        if len(faces) > triangles:
            points, faces = fast_simplification.simplify(points.astype(np.float32), faces.astype(np.int32), target_count=triangles, agg=3)
            points = points.astype(float)
        e = fine * 0.75
        slope = np.stack([self._pushed(points + d, fluff) - self._pushed(points - d, fluff) for d in np.eye(3) * e], 1)
        normal = slope / np.maximum(np.linalg.norm(slope, axis=1, keepdims=True), 1e-9)
        shape = Shape(points, faces, normal=normal)
        a, b, c = (points[shape.faces[:, i]] for i in range(3))
        if np.einsum("ij,ij->i", np.cross(b - a, c - a), normal[shape.faces].sum(1)).mean() < 0:
            shape.faces = shape.faces[:, ::-1]
        shape.colour[:, :3] = colour(points, normal)
        # Light can't get where there's more of it close by.
        open_to = np.zeros(len(points))
        steps = np.linspace(0.15, 1.0, 5) * reach
        for s in steps:
            open_to += np.clip(self.depth(points + normal * s) / s, 0, 1)
        shape.colour[:, 3] = dark + (1 - dark) * np.clip(open_to / len(steps), 0, 1) ** 1.3
        self._rig(shape, points, stiff)
        return shape

    def _pushed(self, at, fluff):
        depth = self.depth(at)
        return depth if fluff is None else depth - fluff(at)

    def _rig(self, shape, at, stiff):
        """The two bones nearest each point, and how much of the second."""
        names = sorted({lump[5] for lump in self.lumps if not lump[8]})
        near = np.full((len(at), len(names)), 1e3)
        for lump in self.lumps:
            if not lump[8]:
                i = names.index(lump[5])
                near[:, i] = np.minimum(near[:, i], np.maximum(self.far(lump, at), 0.0) + 0.006)
        order = np.argsort(near, 1)
        first = order[:, 0]
        second = order[:, 1] if len(names) > 1 else first
        rows = np.arange(len(at))
        a, b = near[rows, first] ** -stiff, near[rows, second] ** -stiff
        shape.uv = np.stack([np.array(names)[first], np.array(names)[second]], 1).astype(float)
        shape.uv2 = np.stack([b / (a + b), np.zeros(len(at))], 1)


def patches(at, base, *spots):
    """Paint. Each spot's (a colour, how much of it at each point from 0 to 1)."""
    colour = np.tile(linear(base), (len(at), 1))
    for tone, amount in spots:
        amount = np.clip(amount, 0, 1)[:, None]
        colour = colour * (1 - amount) + linear(tone) * amount
    return colour


def soft_step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
