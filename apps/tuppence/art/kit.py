"""Shared pieces for the art scripts: materials, shapes and the camera.

Everything here is measured in the game's units and axes (x right, y up, z towards the player),
and turned into Blender's axes at the last moment by `at()`.
"""
import math
import pathlib

import bpy  # first: it brings bmesh and mathutils with it
import bmesh
from mathutils import Matrix, Vector

HERE = pathlib.Path(__file__).parent
GAME = HERE.parent / "game"
FONTS = GAME / "fonts"

# The machine. These match game/coins/tuning.gd; `game/tests/measurements_test.gd` checks that they do.
WIDTH, SHELF_TOP, SHELF_DEPTH, STROKE, BED_DEPTH, SLOT = 10.0, 1.5, 3.0, 1.77, 4.0, 2.3
BED_END = SHELF_DEPTH + STROKE + BED_DEPTH
BOARD_Z, RAMP_TOP, RAMP_FOOT = -0.62, 3.3, 2.5
PIN_GAP, PIN_TOP, PIN_DROP = 1.7, 6.6, 1.12

# The camera, shared with game/look/eye.gd.
CAMERA_PITCH, CAMERA_DISTANCE, CAMERA_TARGET, CAMERA_WIDE = 45.0, 23.0, (0.0, 0.2, 5.6), 31.6

RASPBERRY, RASPBERRY_DARK, TEAL, TEAL_LIGHT = "#B31F4C", "#8A1238", "#17606C", "#2B8A98"
SHELF, FACE, BED, LIP, DARK = "#8FD8D2", "#4FA8A6", "#BFEDE8", "#6CC1BD", "#0B2D34"
PINK, PAPER, GOLD, COPPER, SKY = "#FF9DB2", "#FFF4EC", "#FFD84A", "#DE8650", "#7FD0F2"


# The game only needs the shapes to hang the finished picture on, so it gets a plainer set than the renders do.
plain = {"on": False}


def at(x, y, z):
    return Vector((x, -z, y))


def linear(colour, alpha=1.0):
    parts = [int(colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in parts) + (alpha,)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
    scene.cycles.sample_clamp_indirect = 6
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.render.threads_mode = "AUTO"
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    return scene


def paint(name, colour, rough=0.35, metal=0.0, coat=0.0, glow=0.0, bump=0.0, bump_scale=20.0):
    """One plain painted, plastic or metal surface."""
    found = bpy.data.materials.get(name)
    if found:
        return found
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tint = linear(colour) if isinstance(colour, str) else colour
    surface.inputs["Base Color"].default_value = tint
    surface.inputs["Roughness"].default_value = rough
    surface.inputs["Metallic"].default_value = metal
    surface.inputs["Coat Weight"].default_value = coat
    surface.inputs["Coat Roughness"].default_value = 0.06
    if glow:
        surface.inputs["Emission Color"].default_value = tint
        surface.inputs["Emission Strength"].default_value = glow
    if bump:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 6
        lift = nodes.new("ShaderNodeBump")
        lift.inputs["Strength"].default_value = bump
        lift.inputs["Distance"].default_value = 0.02
        links.new(noise.outputs["Fac"], lift.inputs["Height"])
        links.new(lift.outputs["Normal"], surface.inputs["Normal"])
    return material


def brushed(name, colour, rough=0.28, along="x", metal=1.0):
    """Metal with fine scratches running one way, like the bed of a machine that's had 40 summers."""
    material = paint(name, colour, rough, metal)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    where, stretch, noise = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeMapping"), nodes.new("ShaderNodeTexNoise")
    stretch.inputs["Scale"].default_value = (0.6, 26, 26) if along == "x" else (26, 0.6, 26)
    noise.inputs["Scale"].default_value = 3
    noise.inputs["Detail"].default_value = 8
    ramp = nodes.new("ShaderNodeMapRange")
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = rough * 0.6, rough * 1.7
    lift = nodes.new("ShaderNodeBump")
    lift.inputs["Strength"].default_value, lift.inputs["Distance"].default_value = 0.12, 0.01
    links.new(where.outputs["Object"], stretch.inputs["Vector"])
    links.new(stretch.outputs["Vector"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], ramp.inputs["Value"])
    links.new(ramp.outputs["Result"], surface.inputs["Roughness"])
    links.new(noise.outputs["Fac"], lift.inputs["Height"])
    links.new(lift.outputs["Normal"], surface.inputs["Normal"])
    return material


def keep(mesh, name, material, smooth=False, bevel=0.0, steps=3):
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(thing)
    if material:
        mesh.materials.append(material)
    if smooth:
        for face in mesh.polygons:
            face.use_smooth = True
    if bevel and not (plain["on"] and bevel < 0.1):
        steps = 2 if plain["on"] else steps
        edge = thing.modifiers.new("Bevel", "BEVEL")
        edge.width, edge.segments, edge.limit_method = bevel, steps, "ANGLE"
        edge.harden_normals = True
        for face in mesh.polygons:
            face.use_smooth = True
    return thing


def box(name, low, high, material, bevel=0.0, steps=3):
    """A box between two corners."""
    build = bmesh.new()
    bmesh.ops.create_cube(build, size=1.0)
    mesh = bpy.data.meshes.new(name)
    middle = at(*[(a + b) / 2 for a, b in zip(low, high)])
    size = [abs(b - a) for a, b in zip(low, high)]
    bmesh.ops.transform(build, matrix=Matrix.Translation(middle) @ Matrix.Diagonal((size[0], size[2], size[1], 1)), verts=build.verts)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, material, bevel=bevel, steps=steps)


def slab(name, outline, depth, place, material, bevel=0.0, holes=(), steps=3):
    """A flat shape cut from a board. `place` turns a point on the board, and a height off it, into the game's x, y, z."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.fill_mode = "2D", "BOTH"
    curve.extrude, curve.bevel_depth, curve.bevel_resolution = max(depth / 2 - bevel, 0.001), bevel, 1 if plain["on"] else steps
    for ring in (outline, *holes):
        line = curve.splines.new("POLY")
        line.points.add(len(ring) - 1)
        for point, (a, b) in zip(line.points, ring):
            point.co = (a, b, 0, 1)
        line.use_cyclic_u = True
    thing = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(thing)
    curve.materials.append(material)
    thing.matrix_world = _placing(place, depth)
    return thing


def _placing(place, depth):
    origin = at(*place(0, 0, depth / 2))
    across, up = at(*place(1, 0, depth / 2)) - origin, at(*place(0, 1, depth / 2)) - origin
    out = at(*place(0, 0, depth / 2 + 1)) - origin
    turn = Matrix((across, up, out)).transposed().to_4x4()
    return Matrix.Translation(origin) @ turn


def words(name, text, size, place, material, depth=0.08, font="Bungee.ttf", bevel=0.015, middle=(0, 0), spacing=1.0):
    """Raised lettering. The plain set leaves it out: it is in the picture, and too thin to need a shape."""
    if plain["on"]:
        return None
    curve = bpy.data.curves.new(name, "FONT")
    curve.body, curve.size, curve.align_x, curve.align_y = text, size, "CENTER", "CENTER"
    curve.font = bpy.data.fonts.load(str(FONTS / font), check_existing=True)
    curve.extrude, curve.bevel_depth, curve.bevel_resolution = max(depth / 2 - bevel, 0.001), bevel, 2
    curve.space_character = spacing
    thing = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(thing)
    curve.materials.append(material)
    thing.matrix_world = _placing(place, depth) @ Matrix.Translation((middle[0], middle[1], 0))
    return thing


def facing(z):
    """A board standing up, facing the player, with its back at depth z."""
    return lambda a, b, out: (a, b, z + out)


def rounded(left, bottom, right, top, radius, steps=8):
    ring = []
    for cx, cy, start in ((right - radius, top - radius, 0), (left + radius, top - radius, 90), (left + radius, bottom + radius, 180), (right - radius, bottom + radius, 270)):
        ring += [(cx + radius * math.cos(math.radians(start + 90 * i / steps)), cy + radius * math.sin(math.radians(start + 90 * i / steps))) for i in range(steps + 1)]
    return ring


def ball(name, middle, radius, material, rings=12):
    rings = 4 if plain["on"] else rings
    build = bmesh.new()
    bmesh.ops.create_uvsphere(build, u_segments=rings * 2, v_segments=rings, radius=radius)
    bmesh.ops.translate(build, vec=at(*middle), verts=build.verts)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, material, smooth=True)


def rod(name, start, end, radius, material, sides=20, bevel=0.0):
    sides = min(sides, 6 if radius < 0.1 else 10) if plain["on"] else sides
    a, b = at(*start), at(*end)
    build = bmesh.new()
    bmesh.ops.create_cone(build, cap_ends=True, segments=sides, radius1=radius, radius2=radius, depth=(b - a).length)
    turn = (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4()
    bmesh.ops.transform(build, matrix=Matrix.Translation((a + b) / 2) @ turn, verts=build.verts)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, material, smooth=not bevel, bevel=bevel)


def tube(name, points, radius, material):
    """A bent pipe with no joins showing."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", radius, 1 if plain["on"] else 5, True
    line = curve.splines.new("POLY")
    line.points.add(len(points) - 1)
    for point, spot in zip(line.points, points):
        point.co = (*at(*spot), 1)
    line.use_smooth = True
    thing = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(thing)
    curve.materials.append(material)
    return thing


def lathe(name, profile, place, material, sides=40):
    """A shape turned on a lathe. `profile` is pairs of radius and height; `place` turns radius, height and angle into x, y, z."""
    sides = 14 if plain["on"] else sides
    build = bmesh.new()
    rings = [[build.verts.new(at(*place(max(r, 0.001), y, math.tau * i / sides))) for i in range(sides)] for r, y in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(sides):
            build.faces.new([a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i]])
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, material, smooth=True)


def lamp(name, middle, target, size, power, colour):
    light = bpy.data.lights.new(name, "AREA")
    light.shape, light.size, light.size_y = "RECTANGLE", size[0], size[1]
    light.energy, light.color = power, linear(colour)[:3]
    thing = bpy.data.objects.new(name, light)
    bpy.context.scene.collection.objects.link(thing)
    thing.location = at(*middle)
    thing.rotation_euler = (at(*target) - at(*middle)).to_track_quat("-Z", "Y").to_euler()
    return thing


def pins():
    for row, columns in enumerate(([-2, -1, 0, 1, 2], [-1.5, -0.5, 0.5, 1.5], [-2, -1, 0, 1, 2])):
        for column in columns:
            yield column * PIN_GAP, PIN_TOP - row * PIN_DROP


def camera_spot():
    tilt = math.radians(CAMERA_PITCH)
    x, y, z = CAMERA_TARGET
    return x, y + CAMERA_DISTANCE * math.sin(tilt), z + CAMERA_DISTANCE * math.cos(tilt)


def eye(wide, width, height, percent=100):
    """The game's camera. `wide` is the angle across the picture, in degrees."""
    view = bpy.data.cameras.new("Eye")
    view.sensor_fit, view.angle = "HORIZONTAL", math.radians(wide)
    view.clip_end = 200
    thing = bpy.data.objects.new("Eye", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    spot = at(*camera_spot())
    thing.location = spot
    thing.rotation_euler = (at(*CAMERA_TARGET) - spot).to_track_quat("-Z", "Y").to_euler()
    scene.camera = thing
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, percent
    return thing


def render(path, samples):
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.render.filepath = str(path)
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)


def crop(left, top, right, bottom):
    """Only work out part of the picture. The rest is left empty."""
    scene = bpy.context.scene
    scene.render.use_border, scene.render.use_crop_to_border = True, False
    scene.render.border_min_x, scene.render.border_max_x = left, right
    scene.render.border_min_y, scene.render.border_max_y = 1 - bottom, 1 - top


def triangles(things):
    """Every triangle of some things, in the game's own axes."""
    import numpy as np

    points, faces, count = [], [], 0
    view = bpy.context.evaluated_depsgraph_get()
    for thing in things:
        solid = thing.evaluated_get(view)
        mesh = solid.to_mesh()
        mesh.transform(thing.matrix_world)
        mesh.calc_loop_triangles()
        spots = np.empty(len(mesh.vertices) * 3, np.float32)
        mesh.vertices.foreach_get("co", spots)
        corners = np.empty(len(mesh.loop_triangles) * 3, np.int32)
        mesh.loop_triangles.foreach_get("vertices", corners)
        spots = spots.reshape(-1, 3)
        points.append(np.stack([spots[:, 0], spots[:, 2], -spots[:, 1]], 1))
        faces.append(corners.reshape(-1, 3) + count)
        count += len(spots)
        solid.to_mesh_clear()
    return np.concatenate(points), np.concatenate(faces)


def save_shape(path, points, faces, normals=None, uvs=None):
    """A .glb holding one mesh, which is all the game wants from it."""
    import json
    import struct

    import numpy as np

    blobs = [("POSITION", points.astype("<f4"), "VEC3")]
    if normals is not None:
        blobs.append(("NORMAL", normals.astype("<f4"), "VEC3"))
    if uvs is not None:
        blobs.append(("TEXCOORD_0", uvs.astype("<f4"), "VEC2"))
    views, reads, body, names = [], [], b"", {}
    for name, blob, kind in blobs:
        names[name] = len(reads)
        reads.append({"bufferView": len(views), "componentType": 5126, "count": len(blob), "type": kind, "min": blob.min(0).tolist(), "max": blob.max(0).tolist()})
        views.append({"buffer": 0, "byteOffset": len(body), "byteLength": blob.nbytes, "target": 34962})
        body += blob.tobytes()
    order = faces.astype("<u4").reshape(-1)
    reads.append({"bufferView": len(views), "componentType": 5125, "count": len(order), "type": "SCALAR"})
    views.append({"buffer": 0, "byteOffset": len(body), "byteLength": order.nbytes, "target": 34963})
    body += order.tobytes()
    name = pathlib.Path(path).stem
    head = {"asset": {"version": "2.0", "generator": "tuppence"}, "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": name}],
            "meshes": [{"name": name, "primitives": [{"attributes": names, "indices": len(reads) - 1}]}], "accessors": reads, "bufferViews": views, "buffers": [{"byteLength": len(body)}]}
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    body += b"\0" * (-len(body) % 4)
    whole = 12 + 8 + len(text) + 8 + len(body)
    pathlib.Path(path).write_bytes(struct.pack("<4sII", b"glTF", 2, whole) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(body), b"BIN\0") + body)
