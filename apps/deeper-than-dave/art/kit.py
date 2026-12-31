"""Shapes for the art scripts, and how they get into the game.

Everything is made in the game's own axes and in metres: x right, y up, z towards you. A model is a set of
painted shapes with no pictures on them. `pack()` works out how shut in every corner is and writes the lot to
art/build/<name>.bin, which `robot/pack_models.gd` turns into a Godot mesh.
"""
import json
import math
import pathlib

import bpy  # first: it brings bmesh and mathutils with it
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = pathlib.Path(__file__).parent
GAME = HERE.parent / "game"
BUILD = HERE / "build"
FONTS = GAME / "fonts"

# What a surface is like. The numbers are read by game/look/toy.gdshader.
PLAIN, KNIT, WOOD, METAL, GLOW = 0, 1, 2, 3, 4


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def hexed(colour):
    return tuple(int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5))


def linear(colour, alpha=1.0):
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in hexed(colour)) + (alpha,)


class Thing:
    """One shape. Every method hands it back, so they can be strung together."""

    def __init__(self, mesh, colour, gloss=0.25, kind=PLAIN, sharp=40):
        self.it = bpy.data.objects.new("thing", mesh)
        bpy.context.scene.collection.objects.link(self.it)
        self.paint(colour, gloss, kind)
        self.it["sharp"] = sharp

    def paint(self, colour, gloss=0.25, kind=PLAIN):
        self.it["colour"], self.it["gloss"], self.it["kind"] = colour, gloss, kind
        return self

    def move(self, x=0, y=0, z=0):
        return self.by(Matrix.Translation((x, y, z)))

    def turn(self, x=0, y=0, z=0):
        return self.by(Euler([math.radians(a) for a in (x, y, z)], "XYZ").to_matrix().to_4x4())

    def size(self, x=1, y=None, z=None):
        y, z = (x if y is None else y), (x if z is None else z)
        return self.by(Matrix.Diagonal((x, y, z, 1)))

    def by(self, matrix):
        self._bake()
        self.it.data.transform(matrix)
        if matrix.determinant() < 0:
            self.it.data.flip_normals()
        return self

    def bevel(self, wide, steps=3, angle=35):
        edge = self.it.modifiers.new("Bevel", "BEVEL")
        edge.width, edge.segments, edge.limit_method, edge.angle_limit = wide, steps, "ANGLE", math.radians(angle)
        edge.use_clamp_overlap = True
        return self

    def rounder(self, levels=1):
        more = self.it.modifiers.new("Round", "SUBSURF")
        more.levels = more.render_levels = levels
        return self

    def shell(self, thick):
        made = self.it.modifiers.new("Shell", "SOLIDIFY")
        made.thickness, made.offset = thick, 0
        return self

    def melt(self, voxel=0.02, smooth=4):
        """Run everything in it together, like pressed clay."""
        run = self.it.modifiers.new("Melt", "REMESH")
        run.mode, run.voxel_size, run.use_smooth_shade = "VOXEL", voxel, True
        soft = self.it.modifiers.new("Soft", "SMOOTH")
        soft.factor, soft.iterations = 0.5, smooth
        return self

    def fewer(self, ratio):
        less = self.it.modifiers.new("Fewer", "DECIMATE")
        less.ratio = ratio
        return self

    def cut(self, *others):
        for other in others:
            other._bake()
            self._bake()
            slice_ = self.it.modifiers.new("Cut", "BOOLEAN")
            slice_.operation, slice_.object, slice_.solver = "DIFFERENCE", other.it, "EXACT"
            self._bake()
            other.gone()
        return self

    def join(self, *others):
        """Weld others onto this one, keeping its paint."""
        build = bmesh.new()
        for one in (self, *others):
            one._bake()
            build.from_mesh(one.it.data)
        build.to_mesh(self.it.data)
        build.free()
        for other in others:
            other.gone()
        return self

    def again(self):
        """Another just like it."""
        self._bake()
        made = Thing(self.it.data.copy(), self.it["colour"], self.it["gloss"], self.it["kind"], self.it["sharp"])
        return made

    def gone(self):
        bpy.data.objects.remove(self.it)

    def _bake(self):
        if not self.it.modifiers:
            return
        graph = bpy.context.evaluated_depsgraph_get()
        graph.update()
        made = bpy.data.meshes.new_from_object(self.it.evaluated_get(graph))
        self.it.modifiers.clear()
        self.it.data = made


def _mesh(verts, faces, uvs=None):
    mesh = bpy.data.meshes.new("m")
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs is not None:
        layer = mesh.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", np.array([uvs[n] for n in range(len(uvs))], dtype=np.float32).ravel())
    mesh.update()
    return mesh


def curve_through(points, steps=6, closed=False):
    """A smooth line through the points."""
    p = [Vector(q) for q in points]
    count = len(p)
    out = []
    for n in range(count if closed else count - 1):
        if closed:
            a, b, c, d = p[n - 1], p[n], p[(n + 1) % count], p[(n + 2) % count]
        else:
            b, c = p[n], p[n + 1]
            a, d = (p[n - 1] if n else b * 2 - c), (p[n + 2] if n + 2 < count else c * 2 - b)
        for s in range(steps):
            t = s / steps
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    if not closed:
        out.append(p[-1])
    return out


def lathe(profile, colour, gloss=0.25, kind=PLAIN, steps=28, smooth=3, sharp=40, part=360):
    """Spun on a wheel: (how far out, how high) from the bottom up."""
    line = [Vector((r, y, 0)) for r, y in profile]
    if smooth:
        line = curve_through(line, smooth)
    whole = part >= 360
    rows, cols = len(line), steps if whole else steps + 1
    verts = []
    for v in line:
        for s in range(cols):
            a = math.radians(part) * s / steps
            verts.append((max(v.x, 0) * math.sin(a), v.y, max(v.x, 0) * math.cos(a)))
    along = [0.0]
    for a, b in zip(line, line[1:]):
        along.append(along[-1] + (b - a).length)
    round_ = max(v.x for v in line) * math.tau
    faces, uvs = [], []
    for r in range(rows - 1):
        for s in range(steps):
            t = (s + 1) % cols if whole else s + 1
            faces.append((r * cols + s, r * cols + t, (r + 1) * cols + t, (r + 1) * cols + s))
            uvs += [(s / steps * round_, along[r]), ((s + 1) / steps * round_, along[r]), ((s + 1) / steps * round_, along[r + 1]), (s / steps * round_, along[r + 1])]
    mesh = _mesh(verts, faces, uvs)
    return Thing(_weld(mesh), colour, gloss, kind, sharp)


def _weld(mesh, near=1e-5):
    build = bmesh.new()
    build.from_mesh(mesh)
    bmesh.ops.remove_doubles(build, verts=build.verts, dist=near)
    bmesh.ops.dissolve_degenerate(build, edges=build.edges, dist=near)
    build.to_mesh(mesh)
    build.free()
    return mesh


def tube(points, radius, colour, gloss=0.25, kind=PLAIN, sides=12, steps=6, closed=False, ends="round", flat=1.0, sharp=40):
    """A pipe along a line. `radius` is one number, or one for each point."""
    path = curve_through(points, steps, closed) if steps > 1 else [Vector(p) for p in points]
    if isinstance(radius, (int, float)):
        thick = [radius] * len(path)
    else:
        at = np.linspace(0, len(radius) - 1, len(path))
        thick = list(np.interp(at, range(len(radius)), radius))
    if ends == "round" and not closed:
        # Half a ball at each end.
        first, last = (path[0] - path[1]).normalized(), (path[-1] - path[-2]).normalized()
        caps = [math.radians(d) for d in (90, 65, 40, 20)]
        path = [path[0] + first * thick[0] * math.sin(a) for a in caps] + path + [path[-1] + last * thick[-1] * math.sin(a) for a in reversed(caps)]
        thick = [thick[0] * max(math.cos(a), 0.001) for a in caps] + thick + [thick[-1] * max(math.cos(a), 0.001) for a in reversed(caps)]
    count = len(path)
    ways = []
    for n in range(count):
        a, b = path[n - 1] if closed or n else path[0], path[(n + 1) % count] if closed or n + 1 < count else path[-1]
        ways.append((b - a).normalized())
    side = ways[0].cross(Vector((0, 0, 1)) if abs(ways[0].z) < 0.9 else Vector((1, 0, 0))).normalized()
    verts, along, frames = [], 0.0, []
    for n in range(count):
        side = (side - ways[n] * side.dot(ways[n])).normalized()
        up = ways[n].cross(side)
        frames.append(along)
        if n + 1 < count:
            along += (path[n + 1] - path[n]).length
        for s in range(sides):
            a = math.tau * s / sides
            verts.append(path[n] + (side * math.cos(a) + up * math.sin(a) * flat) * thick[n])
    faces, uvs = [], []
    round_ = max(thick) * math.tau
    for n in range(count if closed else count - 1):
        m = (n + 1) % count
        for s in range(sides):
            t = (s + 1) % sides
            faces.append((n * sides + s, n * sides + t, m * sides + t, m * sides + s))
            v0, v1 = frames[n], frames[n + 1] if n + 1 < count else along
            uvs += [(s / sides * round_, v0), ((s + 1) / sides * round_, v0), ((s + 1) / sides * round_, v1), (s / sides * round_, v1)]
    if not closed:
        faces += [tuple(reversed(range(sides))), tuple(range((count - 1) * sides, count * sides))]
        uvs += [(0, 0)] * (sides * 2)
    return Thing(_weld(_mesh(verts, faces, uvs)), colour, gloss, kind, sharp)


def rod(a, b, radius, colour, gloss=0.25, kind=PLAIN, sides=14, ends="flat"):
    return tube([a, b], radius, colour, gloss, kind, sides, 1, ends=ends)


def ring(radius, thick, colour, gloss=0.25, kind=PLAIN, steps=28, sides=10):
    """A hoop lying flat."""
    return tube([(radius * math.cos(math.tau * n / steps), 0, radius * math.sin(math.tau * n / steps)) for n in range(steps)], thick, colour, gloss, kind, sides, 1, True)


def ball(radius, colour, gloss=0.25, kind=PLAIN, steps=20):
    r = radius if isinstance(radius, (tuple, list)) else (radius,) * 3
    rings = max(6, steps // 2)
    return lathe([(math.sin(math.pi * n / rings), -math.cos(math.pi * n / rings)) for n in range(rings + 1)], colour, gloss, kind, steps, 0, 80).size(*r)


def box(x, y, z, colour, gloss=0.25, kind=PLAIN, bevel=0.0, steps=3):
    build = bmesh.new()
    bmesh.ops.create_cube(build, size=1.0)
    mesh = bpy.data.meshes.new("m")
    build.to_mesh(mesh)
    build.free()
    made = Thing(mesh, colour, gloss, kind).size(x, y, z)
    return made.bevel(bevel, steps) if bevel else made


def plate(outline, thick, colour, gloss=0.25, kind=PLAIN, bevel=0.0, steps=3, holes=()):
    """Cut from a sheet, facing you."""
    curve = bpy.data.curves.new("c", "CURVE")
    curve.dimensions, curve.fill_mode = "2D", "BOTH"
    curve.extrude, curve.bevel_depth, curve.bevel_resolution = max(thick / 2 - bevel, 0.0005), bevel, steps
    curve.offset = -bevel
    for ring_ in (outline, *holes):
        line = curve.splines.new("POLY")
        line.points.add(len(ring_) - 1)
        for point, (a, b) in zip(line.points, ring_):
            point.co = (a, b, 0, 1)
        line.use_cyclic_u = True
    return _from_curve(curve, colour, gloss, kind)


def _from_curve(curve, colour, gloss, kind):
    held = bpy.data.objects.new("c", curve)
    bpy.context.scene.collection.objects.link(held)
    graph = bpy.context.evaluated_depsgraph_get()
    graph.update()
    mesh = _weld(bpy.data.meshes.new_from_object(held.evaluated_get(graph)), 1e-4)
    mesh.materials.clear()
    bpy.data.objects.remove(held)
    return Thing(mesh, colour, gloss, kind)


def words(text, size, thick, colour, gloss=0.25, kind=PLAIN, font="BowlbyOne.ttf", bevel=0.0, spread=1.0):
    curve = bpy.data.curves.new("t", "FONT")
    curve.body, curve.size, curve.align_x, curve.align_y = text, size, "CENTER", "CENTER"
    curve.font = bpy.data.fonts.load(str(FONTS / font), check_existing=True)
    curve.extrude, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = max(thick / 2 - bevel, 0.0005), bevel, 1, 4
    curve.offset, curve.space_character = -bevel * 0.8, spread
    made = _from_curve(curve, colour, gloss, kind)
    # Letters don't put what they're written on in the dark.
    made.it["sign"] = 1
    return made


def oval(w, h, steps=28, lift=0.0):
    return [(w * math.cos(math.tau * n / steps), h * math.sin(math.tau * n / steps) + lift) for n in range(steps)]


def rounded(w, h, radius, steps=6):
    """A rectangle with round corners, about its middle."""
    out = []
    for cx, cy, start in ((w / 2 - radius, h / 2 - radius, 0), (radius - w / 2, h / 2 - radius, 90), (radius - w / 2, radius - h / 2, 180), (w / 2 - radius, radius - h / 2, 270)):
        out += [(cx + radius * math.cos(math.radians(start + 90 * i / steps)), cy + radius * math.sin(math.radians(start + 90 * i / steps))) for i in range(steps + 1)]
    return out


def lumpy(radius, colour, seed, rough=0.16, steps=3, gloss=0.2, kind=PLAIN, facets=False):
    """A stone: a ball knocked about."""
    build = bmesh.new()
    bmesh.ops.create_icosphere(build, subdivisions=steps, radius=1.0)
    rng = np.random.default_rng(seed)
    bumps = [(Vector(rng.normal(size=3)).normalized(), rng.uniform(-1, 1)) for _ in range(9)]
    for vert in build.verts:
        way = vert.co.normalized()
        push = sum(amount * max(way.dot(at), 0) ** 3 for at, amount in bumps)
        vert.co = way * (1 + push * rough)
    mesh = bpy.data.meshes.new("m")
    build.to_mesh(mesh)
    build.free()
    r = radius if isinstance(radius, (tuple, list)) else (radius,) * 3
    return Thing(mesh, colour, gloss, kind, 1 if facets else 80).size(*r)


# Into the game.

_RAYS = None


def _rays(count=40):
    global _RAYS
    if _RAYS is None:
        n = np.arange(count) + 0.5
        up = 1 - n / count  # more straight out than sideways
        round_ = np.pi * (1 + 5**0.5) * n
        out = np.sqrt(1 - up**2)
        _RAYS = np.stack([np.cos(round_) * out, np.sin(round_) * out, up], 1)
    return _RAYS


def _finer(mesh, long):
    """Split big flat faces, so a dark corner stays in the corner."""
    build = bmesh.new()
    build.from_mesh(mesh)
    bmesh.ops.triangulate(build, faces=[f for f in build.faces if len(f.verts) > 4])
    for _ in range(4):
        edges = [e for e in build.edges if e.calc_length() > long]
        if not edges:
            break
        bmesh.ops.subdivide_edges(build, edges=edges, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(build, faces=[f for f in build.faces if len(f.verts) > 4])
    build.to_mesh(mesh)
    build.free()


def pack(name, shut_in=0.35, floor=None, dark=0.85, fine=0.0):
    """Everything in the scene, as one mesh. `shut_in` is how far away a wall can be and still darken a corner."""
    spots, ways, paints, uvs, extras, order = [], [], [], [], [], []
    base = 0
    solid = []
    for it in list(bpy.context.scene.objects):
        if it.type != "MESH":
            continue
        thing = Thing.__new__(Thing)
        thing.it = it
        thing._bake()
        mesh = it.data
        if fine:
            _finer(mesh, fine)
        mesh.set_sharp_from_angle(angle=math.radians(it["sharp"]))
        mesh.calc_loop_triangles()
        count, tris = len(mesh.loops), len(mesh.loop_triangles)
        where = np.empty(len(mesh.vertices) * 3, np.float32)
        mesh.vertices.foreach_get("co", where)
        where = where.reshape(-1, 3)
        which = np.empty(count, np.int32)
        mesh.loops.foreach_get("vertex_index", which)
        way = np.empty(count * 3, np.float32)
        mesh.corner_normals.foreach_get("vector", way)
        way = way.reshape(-1, 3)
        tri = np.empty(tris * 3, np.int32)
        mesh.loop_triangles.foreach_get("loops", tri)
        if mesh.uv_layers:
            uv = np.empty(count * 2, np.float32)
            mesh.uv_layers[0].data.foreach_get("uv", uv)
            uv = uv.reshape(-1, 2)
        else:
            p, a = where[which], np.abs(way)
            uv = np.where((a[:, 0:1] >= a[:, 1:2]) & (a[:, 0:1] >= a[:, 2:3]), p[:, [2, 1]], np.where(a[:, 1:2] >= a[:, 2:3], p[:, [0, 2]], p[:, [0, 1]]))
        solid.append(np.full(tris, "sign" not in it))
        # One vertex for each different corner.
        key = np.round(np.concatenate([where[which], way * 0.25, uv * 0.2], 1), 4)
        _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
        spots.append(where[which][first])
        ways.append(way[first])
        uvs.append(uv[first])
        paints.append(np.tile([*hexed(it["colour"]), it["gloss"]], (len(first), 1)))
        extras.append(np.full(len(first), it["kind"], np.float32))
        order.append(back.reshape(-1)[tri].reshape(-1, 3) + base)
        base += len(first)
    spots, ways, uvs = np.concatenate(spots), np.concatenate(ways), np.concatenate(uvs)
    paints, extras, order = np.concatenate(paints), np.concatenate(extras), np.concatenate(order)
    open_ = _openness(spots, ways, order[np.concatenate(solid)], shut_in, floor)
    open_ = 1 - (1 - open_) * dark
    BUILD.mkdir(exist_ok=True)
    head = json.dumps({"verts": len(spots), "tris": len(order)}).encode()
    with open(BUILD / f"{name}.bin", "wb") as out:
        out.write(len(head).to_bytes(4, "little") + head)
        # Godot winds its triangles the other way.
        for part in (spots, ways, paints, uvs, np.stack([open_, extras], 1)):
            out.write(np.ascontiguousarray(part, np.float32).tobytes())
        out.write(np.ascontiguousarray(order[:, [0, 2, 1]], np.int32).tobytes())
    return len(order)


def _openness(spots, ways, order, reach, floor):
    tree = BVHTree.FromPolygons([Vector(s) for s in spots], [tuple(int(i) for i in t) for t in order])
    rays = _rays()
    # Corners in the same place facing the same way only need asking once.
    key = np.round(np.concatenate([spots, ways * 0.1], 1), 3)
    _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
    found = np.empty(len(first))
    for n, index in enumerate(first):
        way = Vector(ways[index]).normalized()
        side = way.cross(Vector((0, 0, 1)) if abs(way.z) < 0.9 else Vector((1, 0, 0))).normalized()
        up = way.cross(side)
        from_ = Vector(spots[index]) + way * reach * 0.012
        got = 0.0
        for a, b, c in rays:
            line = side * a + up * b + way * c
            hit = tree.ray_cast(from_, line, reach)[3]
            if hit is None and floor is not None and line.y < 0:
                down = (floor - from_.y) / line.y
                hit = down if 0 < down < reach else None
            got += 1.0 if hit is None else (hit / reach) ** 1.5 * 0.8
        found[n] = got / len(rays)
    return np.clip(found * 1.12, 0, 1)[back.reshape(-1)]
