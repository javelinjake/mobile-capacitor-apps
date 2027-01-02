"""Lays models out in a row and takes their picture, to look at while making them.

python preview.py out.png people you_body you_head ...   `turn=30` looks from the side.
"""
import importlib
import sys

from kit import *


def light_up(samples=24):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples, scene.cycles.use_denoising = samples, True
    scene.cycles.max_bounces = 4
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = linear("#cfe6f2")
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    data = bpy.data.lights.new("sun", "SUN")
    data.energy, data.angle = 3.2, math.radians(4)
    sun = bpy.data.objects.new("sun", data)
    sun.rotation_mode = "QUATERNION"
    sun.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(Vector((0.5, -1.0, -0.7)).normalized())
    scene.collection.objects.link(sun)
    return scene


def painted(it):
    it = it
    key = f"{it['colour']}{it['gloss']}{it['kind']}"
    made = bpy.data.materials.get(key)
    if not made:
        made = bpy.data.materials.new(key)
        made.use_nodes = True
        skin = made.node_tree.nodes["Principled BSDF"]
        skin.inputs["Base Color"].default_value = linear(it["colour"])
        skin.inputs["Roughness"].default_value = 1 - it["gloss"] * 0.8
        skin.inputs["Metallic"].default_value = 0.6 if it["kind"] == METAL else 0
        if it["kind"] == GLOW:
            skin.inputs["Emission Color"].default_value = linear(it["colour"])
            skin.inputs["Emission Strength"].default_value = 2
    it.data.materials.clear()
    it.data.materials.append(made)


def shoot(path, wide, high, middle, size, pitch=12):
    scene = light_up()
    data = bpy.data.cameras.new("eye")
    data.type, data.ortho_scale = "ORTHO", max(wide, high * size[0] / size[1])
    data.sensor_fit = "HORIZONTAL"
    eye = bpy.data.objects.new("eye", data)
    a = math.radians(pitch)
    eye.location = (middle[0], middle[1] + 20 * math.sin(a), 20 * math.cos(a))
    eye.rotation_euler = (-a, 0, 0)
    scene.collection.objects.link(eye)
    scene.camera = eye
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def picture(path, builds, gap=1.0, turn=0, size=(1400, 700), pitch=12):
    """`builds` is a list of groups: each group is (how to build it, how far up, out and turned to put it)."""
    fresh()
    for n, group in enumerate(builds):
        before = set(bpy.context.scene.objects)
        for build, up, out, tilt in group:
            inner = set(bpy.context.scene.objects)
            build()
            for it in set(bpy.context.scene.objects) - inner:
                thing = Thing.__new__(Thing)
                thing.it = it
                if tilt:
                    thing.turn(tilt, 0, 0)
                thing.move(0, up, out)
        for it in set(bpy.context.scene.objects) - before:
            thing = Thing.__new__(Thing)
            thing.it = it
            if turn:
                thing.turn(0, turn, 0)
            thing.move(n * gap, 0, 0)
            thing._bake()
            it.data.set_sharp_from_angle(angle=math.radians(it["sharp"]))
            painted(it)
    floor = box(40, 0.02, 40, "#b98a5e", 0.05).move(0, -0.01, 0)
    floor._bake()
    painted(floor.it)
    wide = gap * len(builds)
    shoot(path, wide, wide * size[1] / size[0], ((len(builds) - 1) * gap / 2, wide * size[1] / size[0] * 0.42), size, pitch)


if __name__ == "__main__":
    out, module, *names = sys.argv[1:]
    turn = next((float(n[5:]) for n in names if n.startswith("turn=")), 0)
    gap = next((float(n[4:]) for n in names if n.startswith("gap=")), 1.0)
    made = importlib.import_module(module)
    picture(out, [[(part, 0, 0, 0)] for n in names if "=" not in n for part in [getattr(made, n)]], gap, turn)
