"""The rubber duck, writes duck.glb. Which part a spot belongs to is kept in its texture position: 0 body, 1 beak, 2 eye, 3 the glint in it."""
import numpy as np

from kit import *


def egg(name, middle, size, turn=0.0):
    build = bmesh.new()
    bmesh.ops.create_uvsphere(build, u_segments=32, v_segments=20, radius=1.0)
    x, y, z = size
    spin = Matrix.Translation(at(*middle)) @ Matrix.Rotation(turn, 4, "X") @ Matrix.Diagonal((x, z, y, 1))
    bmesh.ops.transform(build, matrix=spin, verts=build.verts)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, paint("Duck", "#FFC928", 0.3), smooth=True)


def weld(things, detail, target):
    for thing in bpy.context.scene.objects:
        thing.select_set(thing in things)
    bpy.context.view_layer.objects.active = things[0]
    bpy.ops.object.join()
    whole = bpy.context.active_object
    remesh = whole.modifiers.new("Weld", "REMESH")
    remesh.mode, remesh.voxel_size, remesh.use_smooth_shade = "VOXEL", detail, True
    smooth = whole.modifiers.new("Smooth", "SMOOTH")
    smooth.iterations, smooth.factor = 14, 0.6
    fewer = whole.modifiers.new("Fewer", "DECIMATE")
    fewer.ratio = target
    return whole


def build():
    body = [egg("Body", (0, -0.06, -0.04), (0.60, 0.42, 0.74)), egg("Tail", (0, 0.20, -0.62), (0.26, 0.17, 0.30), -0.7),
            egg("Neck", (0, 0.25, 0.26), (0.32, 0.30, 0.32)), egg("Head", (0, 0.56, 0.30), (0.38, 0.36, 0.38)),
            egg("WingLeft", (-0.52, 0.02, -0.12), (0.14, 0.22, 0.42), 0.25), egg("WingRight", (0.52, 0.02, -0.12), (0.14, 0.22, 0.42), 0.25)]
    body = weld(body, 0.028, 0.16)
    beak = weld([egg("Bill", (0, 0.50, 0.70), (0.20, 0.055, 0.20), 0.18), egg("BillLow", (0, 0.44, 0.66), (0.16, 0.05, 0.15), -0.12)], 0.018, 0.25)
    eyes, glints = [], []
    for side in (-1, 1):
        eyes.append(ball(f"Eye{side}", (side * 0.215, 0.665, 0.565), 0.082, paint("Eye", "#15151a", 0.1), 8))
        glints.append(ball(f"Glint{side}", (side * 0.205 - 0.02, 0.705, 0.632), 0.026, paint("Glint", "#FFFFFF", 0.1), 5))
    return [[body], [beak], eyes, glints]


def soft_normals(points, faces):
    out = np.zeros_like(points)
    a, b, c = (points[faces[:, i]] for i in range(3))
    lean = np.cross(b - a, c - a)
    for i in range(3):
        np.add.at(out, faces[:, i], lean)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


if __name__ == "__main__":
    fresh()
    points, faces, normals, parts, count = [], [], [], [], 0
    for number, things in enumerate(build()):
        p, f = triangles(things)
        points.append(p), faces.append(f + count), normals.append(soft_normals(p, f)), parts.append(np.full((len(p), 2), number, np.float32))
        count += len(p)
    points[0][:, 1] = np.maximum(points[0][:, 1], -0.42)  # a flat bottom, so it sits
    save_shape(GAME / "art" / "duck.glb", np.concatenate(points), np.concatenate(faces), np.concatenate(normals), np.concatenate(parts))
    print("duck", count, "points", sum(len(f) for f in faces), "triangles")
