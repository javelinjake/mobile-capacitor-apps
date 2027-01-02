"""Shapes made of numbers: grids, balls, tubes and boxes, joined together, shaded and saved for the game.

Everything's in the game's units and axes: x right, y up, z towards the player. A colour's written the way
you'd type it into a web page. How much light gets into each corner is worked out once, here, by looking
out from every point (`shade`), and kept beside the colour, so the phone doesn't have to.
"""
import json
import pathlib
import struct

import numpy as np

HERE = pathlib.Path(__file__).parent
ART = HERE.parent / "game" / "art"
TAU = 2 * np.pi


def linear(colour):
    """A web colour, or three numbers, as light."""
    if isinstance(colour, str):
        colour = [int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
        return np.array([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in colour])
    return np.asarray(colour, float)


def srgb(light):
    """And back again."""
    light = np.clip(light, 0, 1)
    return np.where(light <= 0.0031308, light * 12.92, 1.055 * np.maximum(light, 1e-9) ** (1 / 2.4) - 0.055)


def mix(a, b, t):
    return linear(a) * (1 - t) + linear(b) * t


def turn(x=0.0, y=0.0, z=0.0):
    """Degrees round each axis, in the order y, x, z."""
    x, y, z = np.radians([x, y, z])
    rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    rz = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return ry @ rx @ rz


def towards(direction, up=(0, 1, 0)):
    """The turn that points a shape's y axis along `direction`."""
    y = np.asarray(direction, float)
    y = y / np.linalg.norm(y)
    x = np.cross(up, y)
    if np.linalg.norm(x) < 1e-4:
        x = np.array([1.0, 0, 0])
    x = x / np.linalg.norm(x)
    return np.stack([x, y, np.cross(x, y)], 1)


class Shape:
    def __init__(self, at, faces, uv=None, colour="#ffffff", uv2=None, normal=None):
        self.at = np.asarray(at, float).reshape(-1, 3)
        self.faces = np.asarray(faces, int).reshape(-1, 3)
        n = len(self.at)
        self.uv = np.zeros((n, 2)) if uv is None else np.asarray(uv, float)
        self.uv2 = np.zeros((n, 2)) if uv2 is None else np.asarray(uv2, float)
        self.colour = np.ones((n, 4))
        self.paint(colour)
        self.normal = normal
        if normal is None:
            self.smooth()

    def paint(self, colour):
        """One colour, or one for each point as light."""
        self.colour[:, :3] = linear(colour) if isinstance(colour, str) or np.ndim(colour) == 1 else colour
        return self

    def smooth(self):
        a, b, c = (self.at[self.faces[:, i]] for i in range(3))
        flat = np.cross(b - a, c - a)
        normal = np.zeros_like(self.at)
        for i in range(3):
            np.add.at(normal, self.faces[:, i], flat)
        # Points in the same place share a normal, so a tube has no seam.
        _, same = np.unique(np.round(self.at, 5), axis=0, return_inverse=True)
        same = same.reshape(-1)
        joined = np.zeros((same.max() + 1, 3))
        np.add.at(joined, same, normal)
        normal = joined[same]
        self.normal = normal / np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
        return self

    def wind(self):
        """Turns each face to look the way its corners do, for things seen from both sides."""
        a, b, c = (self.at[self.faces[:, i]] for i in range(3))
        wrong = np.einsum("ij,ij->i", np.cross(b - a, c - a), self.normal[self.faces].sum(1)) < 0
        self.faces[wrong] = self.faces[wrong][:, ::-1]
        return self

    def flat(self):
        """Hard edges: every face gets its own corners."""
        order = self.faces.reshape(-1)
        for name in ("at", "uv", "uv2", "colour"):
            setattr(self, name, getattr(self, name)[order])
        self.faces = np.arange(len(order)).reshape(-1, 3)
        a, b, c = (self.at[self.faces[:, i]] for i in range(3))
        n = np.cross(b - a, c - a)
        n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        self.normal = np.repeat(n, 3, 0)
        return self

    def move(self, x=0.0, y=0.0, z=0.0, turned=None, size=1.0):
        size = np.ones(3) * size
        self.at = self.at * size
        self.normal = self.normal / size
        if turned is not None:
            self.at = self.at @ np.asarray(turned).T
            self.normal = self.normal @ np.asarray(turned).T
        self.normal = self.normal / np.maximum(np.linalg.norm(self.normal, axis=1, keepdims=True), 1e-9)
        self.at = self.at + [x, y, z]
        return self

    def bend(self, change):
        """Moves every point by a sum, and works the light out again."""
        self.at = change(self.at)
        return self.smooth()

    def copy(self):
        made = Shape.__new__(Shape)
        for name in ("at", "faces", "uv", "uv2", "colour", "normal"):
            setattr(made, name, getattr(self, name).copy())
        return made


def join(shapes):
    made = Shape.__new__(Shape)
    start = 0
    faces = []
    for shape in shapes:
        faces.append(shape.faces + start)
        start += len(shape.at)
    made.faces = np.concatenate(faces)
    for name in ("at", "uv", "uv2", "colour", "normal"):
        setattr(made, name, np.concatenate([getattr(shape, name) for shape in shapes]))
    return made


def grid(place, long, wide, colour="#ffffff", closed=False):
    """A sheet. `place(u, v)` takes arrays from 0 to 1 and gives x, y, z."""
    u, v = np.meshgrid(np.linspace(0, 1, long + 1), np.linspace(0, 1, wide + 1), indexing="ij")
    at = np.stack(np.broadcast_arrays(*place(u, v)), -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(long), np.arange(wide), indexing="ij")
    a = (i * (wide + 1) + j).reshape(-1)
    b, c, d = a + 1, a + wide + 1, a + wide + 2
    faces = np.concatenate([np.stack([a, b, c], 1), np.stack([b, d, c], 1)])
    # Leave out the slivers where a sheet comes to a point.
    p = at[faces]
    big = np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) > 1e-9
    return Shape(at, faces[big], np.stack([u, v], -1).reshape(-1, 2), colour)


def ball(radius=1.0, colour="#ffffff", around=16, up=10):
    r = np.ones(3) * radius

    def place(u, v):
        a, b = u * np.pi, v * TAU
        return r[0] * np.sin(a) * np.cos(b), r[1] * np.cos(a), r[2] * np.sin(a) * np.sin(b)

    return grid(place, up, around, colour)


def tube(path, radii, colour="#ffffff", around=8):
    """A tube through some points, as thick as you say at each, closed at both ends if that's nothing."""
    path = np.asarray(path, float)
    radii = np.broadcast_to(np.asarray(radii, float), len(path))
    along = np.gradient(path, axis=0)
    along = along / np.maximum(np.linalg.norm(along, axis=1, keepdims=True), 1e-9)
    side = np.cross(along[0], [0.0, 1, 0] if abs(along[0][1]) < 0.9 else [1.0, 0, 0])
    rings = []
    for i in range(len(path)):
        side = side - along[i] * np.dot(side, along[i])
        side = side / max(np.linalg.norm(side), 1e-9)
        other = np.cross(along[i], side)
        a = np.linspace(0, TAU, around + 1)
        rings.append(path[i] + radii[i] * (np.cos(a)[:, None] * side + np.sin(a)[:, None] * other))
    at = np.array(rings)

    def place(u, v):
        i = np.round(u * (len(path) - 1)).astype(int)
        j = np.round(v * around).astype(int)
        p = at[i, j]
        return p[..., 0], p[..., 1], p[..., 2]

    return grid(place, len(path) - 1, around, colour)


def lathe(profile, colour="#ffffff", around=24):
    """Turns an outline of (radius, height) round, like a pot. Go up the outside and it's the right way out."""
    profile = np.asarray(profile, float)

    def place(u, v):
        i = np.round(u * (len(profile) - 1)).astype(int)
        a = -v * TAU
        return profile[i, 0] * np.cos(a), profile[i, 1], profile[i, 0] * np.sin(a)

    return grid(place, len(profile) - 1, around, colour)


def box(x, y, z, colour="#ffffff", bevel=0.0):
    """A box round the middle, with its edges taken off if you say how much."""
    x, y, z = x / 2, y / 2, z / 2
    b = min(bevel, x * 0.9, y * 0.9, z * 0.9)
    shapes = []
    for axis in range(3):
        for way in (-1, 1):
            half = [x, y, z]
            p = (axis + 1) % 3, (axis + 2) % 3
            corners = np.zeros((4, 3))
            for k, (s, t) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]):
                corners[k, axis] = way * half[axis]
                corners[k, p[0]] = s * (half[p[0]] - b)
                corners[k, p[1]] = t * (half[p[1]] - b)
            shapes.append(Shape(corners, [[0, 1, 2], [0, 2, 3]] if way > 0 else [[0, 2, 1], [0, 3, 2]], [[0, 0], [1, 0], [1, 1], [0, 1]], colour))
    if b > 0:
        points = np.concatenate([s.at for s in shapes])
        middle = _hull(points, colour)
        return middle
    return join(shapes)


def _hull(points, colour):
    from scipy.spatial import ConvexHull

    hull = ConvexHull(points)
    faces = hull.simplices.copy()
    a, b, c = (points[faces[:, i]] for i in range(3))
    out = np.einsum("ij,ij->i", np.cross(b - a, c - a), a + b + c - 3 * points.mean(0)) < 0
    faces[out] = faces[out][:, ::-1]
    return Shape(points, faces, None, colour).flat()


def lump(points, colour="#ffffff"):
    """The simplest shape with all these points inside it: a stone, or a bit of eggshell."""
    return _hull(np.asarray(points, float), colour)


def fine(shape, size):
    """Cuts big faces up until no edge is longer than this, so light and shade have somewhere to go."""
    made = shape.copy()
    for _ in range(12):
        p = made.at[made.faces]
        edges = np.linalg.norm(p - np.roll(p, -1, 1), axis=2)
        worst = edges.argmax(1)
        cut = edges.max(1) > size
        if not cut.any():
            break
        # Split the longest edge wherever it turns up, from both sides, so no cracks open.
        rolled = np.stack([np.roll(f, -w) for f, w in zip(made.faces[cut], worst[cut])])
        a, b, c = rolled.T
        start = len(made.at)
        middle = start + np.arange(len(a))
        for name in ("at", "uv", "uv2", "colour", "normal"):
            old = getattr(made, name)
            setattr(made, name, np.concatenate([old, (old[a] + old[b]) / 2]))
        made.faces = np.concatenate([made.faces[~cut], np.stack([a, middle, c], 1), np.stack([middle, b, c], 1)])
    made.normal = made.normal / np.maximum(np.linalg.norm(made.normal, axis=1, keepdims=True), 1e-9)
    return made


def flat_uv(shape, size=1.0):
    """Lays a picture over it from whichever side each face looks at, `size` metres to a picture."""
    way = np.abs(shape.normal).argmax(1)
    x, y, z = shape.at.T
    u = np.where(way == 0, z, x)
    v = np.where(way == 1, z, y)
    shape.uv = np.stack([u, -v], 1) / size
    return shape


def _around(count):
    i = np.arange(count) + 0.5
    y = 1 - i / count
    a = np.pi * (1 + 5**0.5) * i
    r = np.sqrt(1 - y * y)
    return np.stack([r * np.cos(a), y, r * np.sin(a)], 1)


def shade(shape, reach=0.6, looks=64, floor=True, dark=0.12, two_sided=False, among=None):
    """How open each point is to the sky, from `dark` to 1, kept beside its colour."""
    import trimesh
    from trimesh.ray.ray_pyembree import RayMeshIntersector

    all_of_it = shape if among is None else join([shape, among])
    rays = RayMeshIntersector(trimesh.Trimesh(all_of_it.at, all_of_it.faces, process=False))
    # Look from a little way in from each corner, or boards side by side make each other black.
    middle = shape.at[shape.faces].mean(1)
    near, count = np.zeros_like(shape.at), np.zeros(len(shape.at))
    for k in range(3):
        np.add.at(near, shape.faces[:, k], middle)
        np.add.at(count, shape.faces[:, k], 1)
    inward = near / np.maximum(count, 1)[:, None] - shape.at
    long = np.linalg.norm(inward, axis=1, keepdims=True)
    spot = shape.at + inward * np.minimum(0.35, 0.06 / np.maximum(long, 1e-6)) * (count > 0)[:, None]
    normal = shape.normal.copy()
    if two_sided:
        normal[normal[:, 1] < 0] *= -1
    dome = _around(looks)
    # Turn the dome to face the way each point does.
    helper = np.where(np.abs(normal[:, 1:2]) < 0.9, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])
    x = np.cross(helper, normal)
    x = x / np.maximum(np.linalg.norm(x, axis=1, keepdims=True), 1e-9)
    z = np.cross(x, normal)
    ways = np.einsum("lk,nki->nli", dome, np.stack([x, normal, z], 1))
    start = np.repeat(spot + normal * 0.012, looks, 0)
    flat = ways.reshape(-1, 3)
    far = np.full(len(flat), reach)
    hit, which = rays.intersects_location(start, flat, multiple_hits=False)[:2] if len(flat) else ([], [])
    if len(which):
        far[which] = np.minimum(reach, np.linalg.norm(hit - start[which], axis=1))
    if floor:
        down = flat[:, 1] < -1e-4
        drop = np.where(down, np.maximum(start[:, 1], 0) / np.maximum(-flat[:, 1], 1e-4), reach)
        far = np.minimum(far, np.where(drop < reach, drop * 0.75, reach))
    seen = np.where(far >= reach, 1.0, far / reach * 0.8).reshape(-1, looks)
    weight = dome[:, 1]
    shape.colour[:, 3] = dark + (1 - dark) * np.clip((seen * weight).sum(1) / weight.sum(), 0, 1)
    return shape


def save(name, shapes, painted=True):
    """Writes one .glb holding each named shape.

    The kind of drawing old phones do (Godot calls it Compatibility) sums its light in screen colours, so
    that's how these are kept. If they aren't colours at all, say they're not `painted` and they're left alone.
    A shape can also be several, by what they're made of: {"wood": shape, "paint": shape}.
    """
    if isinstance(shapes, Shape):
        shapes = {name: shapes}
    binary = bytearray()
    views, readers, meshes, nodes = [], [], [], []

    def add(data, kind, component, target):
        while len(binary) % 4:
            binary.append(0)
        raw = data.tobytes()
        views.append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(raw), "target": target})
        binary.extend(raw)
        reader = {"bufferView": len(views) - 1, "componentType": component, "count": len(data) if kind != "SCALAR" else data.size, "type": kind}
        if component == 5121:
            reader["normalized"] = True
        if kind == "VEC3":
            reader["min"], reader["max"] = data.min(0).tolist(), data.max(0).tolist()
        readers.append(reader)
        return len(readers) - 1

    made_of = []

    def part(shape, skin):
        colour = np.clip(shape.colour, 0, 1)
        if painted:
            colour = np.concatenate([srgb(colour[:, :3]), colour[:, 3:]], 1)
        f32 = lambda values: np.asarray(values, np.float32)  # noqa: E731
        attributes = {
            "POSITION": add(f32(shape.at), "VEC3", 5126, 34962),
            "NORMAL": add(f32(shape.normal), "VEC3", 5126, 34962),
            "TEXCOORD_0": add(f32(shape.uv), "VEC2", 5126, 34962),
            "COLOR_0": add(np.round(colour * 255).astype(np.uint8), "VEC4", 5121, 34962),
        }
        if shape.uv2.any():
            attributes["TEXCOORD_1"] = add(f32(shape.uv2), "VEC2", 5126, 34962)
        big = len(shape.at) > 65535
        index = shape.faces.astype(np.uint32 if big else np.uint16).reshape(-1)
        if skin not in made_of:
            made_of.append(skin)
        return {"attributes": attributes, "indices": add(index, "SCALAR", 5125 if big else 5123, 34963), "material": made_of.index(skin)}

    count = 0
    for title, shape in shapes.items():
        skins = shape if isinstance(shape, dict) else {"paint": shape}
        count += sum(len(s.faces) for s in skins.values())
        meshes.append({"name": title, "primitives": [part(s, skin) for skin, s in skins.items()]})
        nodes.append({"name": title, "mesh": len(meshes) - 1})
    book = {
        "asset": {"version": "2.0", "generator": "bin night"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes, "meshes": meshes, "materials": [{"name": skin} for skin in made_of], "accessors": readers, "bufferViews": views,
        "buffers": [{"byteLength": len(binary)}],
    }
    text = json.dumps(book, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    binary.extend(b"\0" * (-len(binary) % 4))
    ART.mkdir(exist_ok=True)
    with open(ART / f"{name}.glb", "wb") as out:
        out.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(binary)))
        out.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
        out.write(struct.pack("<II", len(binary), 0x004E4942) + bytes(binary))
    print(f"{name}.glb: {len(shapes)} shapes, {count} triangles")
