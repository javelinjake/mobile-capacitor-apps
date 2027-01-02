"""Puts models into the game: app/public/models/<file>.bin, read by app/src/lib/scene/models.ts.

A file is a length, a list of what is in it, and then each model one after another: where its corners are (three
16-bit steps across its box, and how open to the light each corner is), which way they face and how shiny they are,
their paint and what they are made of, and its triangles.
"""
import json
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from kit import HERE, Thing, hexed

OUT = HERE.parent / "app" / "public" / "models"


class Box:
    """One file of models, filled one scene at a time."""

    def __init__(self, name):
        self.name, self.made = name, []

    def add(self, name, shut_in=0.35, floor=None, dark=0.85, keep=1.0, **_):
        """Everything in the scene, as one model. `shut_in` is how far away a wall can be and still darken a corner, and
        `keep` is how much of a fine mesh is worth keeping at the size it is seen."""
        spots, ways, paints, kinds, order, solid = [], [], [], [], [], []
        base = 0
        for it in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
            thing = Thing.__new__(Thing)
            thing.it = it
            thing._bake()
            if keep < 1 and len(it.data.polygons) > 60:
                thing.fewer(keep)
                thing._bake()
            mesh = it.data
            mesh.set_sharp_from_angle(angle=math.radians(it["sharp"]))
            mesh.calc_loop_triangles()
            count, tris = len(mesh.loops), len(mesh.loop_triangles)
            where, which = np.empty(len(mesh.vertices) * 3, np.float32), np.empty(count, np.int32)
            way, tri = np.empty(count * 3, np.float32), np.empty(tris * 3, np.int32)
            mesh.vertices.foreach_get("co", where)
            mesh.loops.foreach_get("vertex_index", which)
            mesh.corner_normals.foreach_get("vector", way)
            mesh.loop_triangles.foreach_get("loops", tri)
            where, way = where.reshape(-1, 3), way.reshape(-1, 3)
            # One corner for each different place and facing.
            key = np.round(np.concatenate([where[which], way * 0.25], 1), 4)
            _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
            spots.append(where[which][first])
            ways.append(way[first])
            paints.append(np.tile([*hexed(it["colour"]), it["gloss"]], (len(first), 1)))
            kinds.append(np.full(len(first), it["kind"]))
            order.append(back.reshape(-1)[tri].reshape(-1, 3) + base)
            solid.append(np.full(tris, "sign" not in it))
            base += len(first)
        spots, ways, paints, kinds, order = (np.concatenate(each) for each in (spots, ways, paints, kinds, order))
        if len(spots) > 65535:
            raise SystemExit(f"{name} has {len(spots)} corners: split it, or keep less of it")
        open_ = 1 - (1 - _openness(spots, ways, order[np.concatenate(solid)], shut_in, floor)) * dark
        low, high = spots.min(0), spots.max(0)
        span = np.maximum(high - low, 1e-6)
        packed = np.concatenate([(spots - low) / span, open_[:, None]], 1)
        self.made.append(({
            "name": name, "corners": len(spots), "triangles": len(order), "low": [round(float(n), 5) for n in low], "span": [round(float(n), 5) for n in span],
        }, [
            np.round(np.clip(packed, 0, 1) * 65535).astype("<u2"),
            np.round(np.concatenate([ways, paints[:, 3:4]], 1).clip(-1, 1) * 127).astype("i1"),
            np.concatenate([np.round(paints[:, :3] * 255), kinds[:, None]], 1).astype("u1"),
            order.astype("<u2"),
        ]))
        print(f"{name}: {len(order)} triangles", flush=True)

    def write(self):
        OUT.mkdir(parents=True, exist_ok=True)
        at, heads, body = 0, [], b""
        for head, parts in self.made:
            data = b"".join(np.ascontiguousarray(part).tobytes() for part in parts)
            data += b"\0" * (-len(data) % 4)
            heads.append({**head, "at": at})
            at += len(data)
            body += data
        index = json.dumps(heads, separators=(",", ":")).encode()
        index += b" " * (-len(index) % 4)
        path = OUT / f"{self.name}.bin"
        path.write_bytes(len(index).to_bytes(4, "little") + index + body)
        print(f"{path.name}: {len(heads)} models, {path.stat().st_size / 1e6:.2f} MB, {sum(h['triangles'] for h in heads)} triangles")


def _rays(count=36):
    n = np.arange(count) + 0.5
    up = 1 - n / count  # more straight out than sideways
    round_ = np.pi * (1 + 5**0.5) * n
    out = np.sqrt(1 - up**2)
    return np.stack([np.cos(round_) * out, np.sin(round_) * out, up], 1)


def _openness(spots, ways, order, reach, floor):
    """How much of the sky each corner can see, from 0 to 1."""
    tree = BVHTree.FromPolygons([Vector(s) for s in spots], [tuple(int(i) for i in t) for t in order])
    rays = _rays()
    # Corners in the same place facing the same way only need asking once.
    key = np.round(np.concatenate([spots, ways * 0.1], 1), 3)
    _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
    found = np.empty(len(first))
    for n, index in enumerate(first):
        way = Vector(ways[index])
        way = way.normalized() if way.length > 0 else Vector((0, 1, 0))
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
