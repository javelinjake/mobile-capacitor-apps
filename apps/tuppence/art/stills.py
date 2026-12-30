"""Pictures that never move: python stills.py coin|lucky|bag|cards|icon|title [samples] [percent] [machines]

coin     each machine's coin, small, for the hopper lights
lucky    a big 2p, face on, to scratch your initials on
bag      Nan's handbag
cards    a little picture of each machine, cut from its cabinet.png
"""
import sys
import tempfile

import numpy as np
from PIL import Image

from kit import *
import faces
from looks import ORDER

OUT = GAME / "art"
SKY_TOP, SKY_HIGH, SKY_LOW, SKY_GLOW = "#4B2A6B", "#8E4A8C", "#F0787A", "#FFC27A"


def stamped(face, name, colour, rough=0.3):
    """A metal whose surface is one of the coin designs."""
    height = face.height
    level = (np.clip((height + 0.7) / 2.6, 0, 1) * 65535).astype(np.uint16)
    path = tempfile.mktemp(suffix=".png")
    Image.fromarray(level).save(path)
    material = paint(name, colour, rough, metal=1.0)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    where, picture, lift = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeBump")
    picture.image = bpy.data.images.load(path)
    picture.image.colorspace_settings.name = "Non-Color"
    lift.inputs["Strength"].default_value, lift.inputs["Distance"].default_value = 1.0, 0.045
    stretch = nodes.new("ShaderNodeMapping")
    stretch.inputs["Location"].default_value, stretch.inputs["Scale"].default_value = (0.5, 0.5, 0), (1 / 0.93, 1 / 0.93, 1)
    links.new(where.outputs["Object"], stretch.inputs["Vector"])
    links.new(stretch.outputs["Vector"], picture.inputs["Vector"])
    links.new(picture.outputs["Color"], lift.inputs["Height"])
    links.new(lift.outputs["Normal"], surface.inputs["Normal"])
    # The hollows of an old coin are darker than the parts thumbs rub.
    ramp = nodes.new("ShaderNodeValToRGB")
    base = linear(colour)
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.22, tuple(c * 0.42 for c in base[:3]) + (1,)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.5, base
    links.new(picture.outputs["Color"], ramp.inputs[0])
    links.new(ramp.outputs[0], surface.inputs["Base Color"])
    return material


def coin_thing(name, material):
    """A coin 1 across, its face towards the camera (Blender's z), lying at the middle."""
    build = bmesh.new()
    profile = [(0.0, 0.058), (0.40, 0.058), (0.412, 0.06), (0.432, 0.074), (0.45, 0.078), (0.478, 0.076), (0.494, 0.066), (0.5, 0.05), (0.5, -0.05), (0.48, -0.075), (0, -0.075)]
    rings = [[build.verts.new((r * math.cos(i * math.tau / 160), r * math.sin(i * math.tau / 160), y)) for i in range(160)] if r else [build.verts.new((0, 0, y))] for r, y in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(160):
            j = (i + 1) % 160
            corners = [a[0], b[i], b[j]] if len(a) == 1 else [a[i], b[0], a[j]] if len(b) == 1 else [a[i], b[i], b[j], a[j]]
            build.faces.new(corners)
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, material, smooth=True)


def flat_camera(wide, size, distance=20):
    view = bpy.data.cameras.new("Flat")
    view.type, view.ortho_scale = "ORTHO", wide
    thing = bpy.data.objects.new("Flat", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    thing.location = (0, 0, distance)
    scene.camera = thing
    scene.render.resolution_x, scene.render.resolution_y = size


def glow_all_round(colour, strength):
    world = bpy.context.scene.world.node_tree.nodes["Background"]
    world.inputs[0].default_value, world.inputs[1].default_value = linear(colour), strength


def studio(z=6):
    """Lights for something lying flat and looked at from above."""
    for name, spot, size, power, colour in (("Key", (-3, 4, z), (4, 1.2), 900, "#FFF3E0"), ("Edge", (4, 2, z * 0.7), (1, 5), 380, "#FFC9D6"), ("Fill", (0, -5, z), (6, 2), 260, "#CFE8FF")):
        lamp(name, (spot[0], spot[2], -spot[1]), (0, 0, 0), size, power, colour)


# What each machine's plain coin is made of: the outside, and the middle if that's different.
METALS = {"falls": ("#F0A06C", None), "mile": ("#D9DEE6", None), "cove": ("#D9DEE6", None), "space": ("#FFC24A", "#D9DEE6"), "big": ("#FF8A58", None), "ghost": ("#D9DEE6", "#FFC24A")}


def plain_coin(machine):
    """A machine's plain coin, 1 across, lying at the middle."""
    outside, middle = METALS[machine]
    face = faces.SHEETS[machine][0][0]()
    thing = coin_thing("Coin", stamped(face, "Metal", outside, 0.22))
    if machine == "cove":
        for point in thing.data.vertices:
            point.co.xy *= 1 + 0.022 * math.cos(7 * (math.atan2(point.co.y, point.co.x) - math.pi / 2))
    if middle:
        thing.data.materials.append(stamped(face, "Core", middle, 0.22))
        for side in thing.data.polygons:
            if side.center.z > 0 and side.center.xy.length < 0.3:
                side.material_index = 1
    return thing


def coin(samples, percent):
    for machine in sys.argv[4:] or ORDER:
        fresh()
        glow_all_round("#FFE9DC", 0.5)
        studio()
        plain_coin(machine).rotation_euler = (math.radians(-9), math.radians(9), 0)
        flat_camera(1.06, (128, 128))
        bpy.context.scene.render.film_transparent = True
        render(OUT / machine / "coin.png", samples)


def lucky(samples, percent):
    fresh()
    glow_all_round("#FFE9DC", 0.55)
    studio()
    plain_coin("falls")
    # How far across the picture it goes is REACH in game/screens/scratch_page.gd.
    flat_camera(1 / 0.955, (640, 640))
    bpy.context.scene.render.film_transparent = True
    render(OUT / "lucky_2p.png", samples)


def cards(samples, percent):
    for machine in sys.argv[4:] or ORDER:
        whole = Image.open(OUT / machine / "cabinet.png").convert("RGB")
        wide, tall = whole.size
        part = whole.crop((int(0.175 * wide), int(0.153 * tall), int(0.825 * wide), int(0.302 * tall)))
        part.resize((512, round(512 * part.height / part.width)), Image.LANCZOS).save(OUT / machine / "card.png")


def bag(samples, percent):
    fresh()
    glow_all_round("#FFEFE6", 0.6)
    leather, brass, lining = paint("Leather", "#8E2F5C", 0.35, coat=0.6, bump=0.25, bump_scale=22), paint("Brass", "#E9B64A", 0.18, metal=1.0), paint("Lining", "#F2C4D6", 0.7)
    side = [(-1.55, -1.35), (1.55, -1.35), (1.2, 0.72), (-1.2, 0.72)]
    slab("Bag", side, 0.95, facing(-0.47), leather, bevel=0.34)
    slab("Mouth", rounded(-1.12, 0.62, 1.12, 0.86, 0.1), 0.62, facing(-0.31), lining, bevel=0.05)
    for z in (-0.36, 0.36):
        tube(f"Frame{z}", [(-1.22, 0.55, z), (-1.18, 0.82, z), (-0.9, 0.93, z), (0.9, 0.93, z), (1.18, 0.82, z), (1.22, 0.55, z)], 0.065, brass)
        tube(f"Handle{z}", [(math.cos(math.pi * i / 24) * 0.82, 0.9 + math.sin(math.pi * i / 24) * 0.98, z * 0.8) for i in range(25)], 0.085, leather)
    for x in (-0.13, 0.13):
        ball(f"Clasp{x}", (x, 1.05, 0.38 if x < 0 else 0.3), 0.13, brass)
    flower = paint("Flower", "#FFE3A3", 0.4, coat=0.6)
    for i in range(6):
        a = math.tau * i / 6
        ball(f"Petal{i}", (0.95 + 0.17 * math.cos(a), -0.65 + 0.17 * math.sin(a), 0.5), 0.12, flower, 12)
    ball("FlowerMiddle", (0.95, -0.65, 0.55), 0.12, brass, 12)
    lamp("Key", (-4, 5, 7), (0, 0, 0), (4, 3), 700, "#FFF1DE")
    lamp("Edge", (5, 2, 1), (0, 0, 0), (2, 5), 380, "#FFC4D2")
    view = bpy.data.cameras.new("Bag")
    view.type, view.ortho_scale = "ORTHO", 4.4
    thing = bpy.data.objects.new("BagEye", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    thing.location = at(1.5, 4.0, 12)
    thing.rotation_euler = (at(0, 0.2, 0) - thing.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera, scene.render.film_transparent = thing, True
    scene.render.resolution_x = scene.render.resolution_y = 384
    render(OUT / "big" / "bag.png", samples)


def icon(samples, percent):
    """The app's icon: a tuppence on seaside stripes. Android wants the coin and the stripes apart, so it can move them."""
    for layer in ("whole", "front", "back"):
        fresh()
        glow_all_round("#FFE9DC", 0.55)
        studio()
        if layer != "front":
            pink, paper = paint("Pink", "#FF8FA8", 0.35, coat=0.6), paint("Paper", PAPER, 0.35, coat=0.6)
            for i in range(-7, 8):
                box(f"Stripe{i}", (i * 0.26 - 0.13, -0.6, -2), (i * 0.26 + 0.13, -0.25, 2), pink if i % 2 else paper, 0.02)
        if layer != "back":
            copper = stamped(faces.tuppence_front(), "Copper", "#F0A06C", 0.22)
            thing = coin_thing("Coin", copper)
            thing.rotation_euler = (math.radians(-10), math.radians(10), math.radians(-8))
        # Android crops an icon to its middle two thirds; the plain one fills its square.
        flat_camera(1.22 if layer == "whole" else 1.75, (1024, 1024) if layer == "whole" else (432, 432))
        bpy.context.scene.render.film_transparent = layer == "front"
        render(OUT / f"app_{layer}.png", samples)
    small = bpy.data.images.load(str(OUT / "app_whole.png"))
    small.scale(192, 192)
    small.save(filepath=str(OUT / "app_192.png"))


def title(samples, percent):
    """The pier at sunset. The logo goes in the sky and the button covers the sea."""
    fresh()
    glow_all_round("#C06A8E", 0.5)
    _sky()
    _sea()
    _title_pier()
    lamp("Sunset", (16, 5, -14), (0, 3, 0), (8, 5), 3800, "#FFB070")
    lamp("Front", (-9, 9, 22), (0, 4, 0), (9, 6), 4600, "#FFC7C9")
    view = bpy.data.cameras.new("Title")
    view.sensor_fit, view.angle = "HORIZONTAL", math.radians(31)
    thing = bpy.data.objects.new("Title", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    thing.location = at(1.2, 2.6, 25)
    thing.rotation_euler = (at(1.2, 3.4, 0) - thing.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = thing
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1200, 2600, percent
    render(OUT / "title.png", samples)


def _sky():
    material = bpy.data.materials.new("Sky")
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    where, split, reach, ramp, glow, out = (nodes.new(k) for k in ("ShaderNodeNewGeometry", "ShaderNodeSeparateXYZ", "ShaderNodeMapRange", "ShaderNodeValToRGB", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    reach.inputs["From Min"].default_value, reach.inputs["From Max"].default_value = 0.0, 52.0
    links.new(where.outputs["Position"], split.inputs[0])
    links.new(split.outputs["Z"], reach.inputs["Value"])
    links.new(reach.outputs["Result"], ramp.inputs[0])
    links.new(ramp.outputs[0], glow.inputs["Color"])
    links.new(glow.outputs[0], out.inputs["Surface"])
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.0, linear(SKY_GLOW)
    stops[1].position, stops[1].color = 1.0, linear(SKY_TOP)
    for place, colour in ((0.16, SKY_LOW), (0.42, "#C05A86"), (0.66, SKY_HIGH)):
        stops.new(place).color = linear(colour)
    box("SkyBoard", (-90, -20, -71), (90, 80, -70), material)
    sun = paint("SunDisc", "#FFE9A8", 0.5, glow=3.4)
    slab("Sun", [(17.5 + 7.2 * math.cos(i * math.tau / 96), 6.4 + 7.2 * math.sin(i * math.tau / 96)) for i in range(96)], 0.1, facing(-69), sun)
    for i, (x, y, wide) in enumerate(((-16, 25, 15), (15, 21, 11), (-9, 17.5, 8), (17, 31, 12), (-20, 35, 10))):
        cloud = paint(f"Cloud{i}", "#FFB7A6" if y < 26 else "#D87FA6", 0.9, glow=0.75)
        for j, (dx, high, half) in enumerate(((0, 0.0, 1.0), (0.18, 0.95, 0.62), (-0.24, -0.85, 0.66))):
            slab(f"Cloud{i}{j}", rounded(x + dx * wide - wide * half / 2, y + high - 0.55, x + dx * wide + wide * half / 2, y + high + 0.55, 0.54, 10), 0.1, facing(-66 + j * 0.2), cloud)


def _sea():
    water = paint("Water", "#1E4E8C", 0.12)
    nodes, links = water.node_tree.nodes, water.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    where, stretch, noise, lift = (nodes.new(k) for k in ("ShaderNodeNewGeometry", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeBump"))
    stretch.inputs["Scale"].default_value = (0.32, 1.15, 1)
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 1.0, 3
    lift.inputs["Strength"].default_value, lift.inputs["Distance"].default_value = 0.6, 0.5
    links.new(where.outputs["Position"], stretch.inputs["Vector"])
    links.new(stretch.outputs["Vector"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], lift.inputs["Height"])
    links.new(lift.outputs["Normal"], surface.inputs["Normal"])
    box("Sea", (-120, -2, -69), (120, -1.6, 24), water)


def _title_pier():
    wood, dark = paint("Deck", "#8C4A3C", 0.55), paint("Iron", "#5A2338", 0.45, coat=0.4)
    pink, paper = paint("HutPink", "#FF7F9C", 0.4, coat=0.7), paint("HutPaper", PAPER, 0.4, coat=0.7)
    red, gold = paint("Roof", RASPBERRY, 0.3, coat=1.0), paint("Brass", "#E9B64A", 0.18, metal=1.0)
    lit, bulb = paint("Window", "#FFCB5C", 0.4, glow=4.0), paint("Bulb", "#FFE0A0", 0.4, glow=16.0)
    deck, right = 1.7, 5.0
    box("Deck", (-22, deck - 0.3, -3.2), (right, deck, 3.2), wood, 0.05)
    box("DeckEdge", (-22, deck - 0.62, 3.0), (right, deck - 0.3, 3.24), dark, 0.03)
    for i in range(60):
        box(f"Board{i}", (-21.9 + i * 0.45, deck, -3.2), (-21.9 + i * 0.45 + 0.41, deck + 0.05, 3.22), wood, 0.02)
    for i in range(7):
        x = right - 0.6 - i * 2.35
        for z in (-2.7, 2.8):
            rod(f"Leg{i}{z}", (x, -3, z), (x, deck - 0.3, z), 0.16, dark)
            if i:
                rod(f"BraceA{i}{z}", (x, -1.6, z), (x + 2.35, deck - 0.6, z), 0.07, dark)
                rod(f"BraceB{i}{z}", (x + 2.35, -1.6, z), (x, deck - 0.6, z), 0.07, dark)
    rod("RailTop", (-22, deck + 1.0, 3.05), (right - 0.1, deck + 1.0, 3.05), 0.06, paper)
    rod("RailMid", (-22, deck + 0.55, 3.05), (right - 0.1, deck + 0.55, 3.05), 0.035, paper)
    for i in range(24):
        x = right - 0.15 - i * 0.9
        rod(f"Post{i}", (x, deck, 3.05), (x, deck + 1.0, 3.05), 0.05, paper)
        if i % 3 == 0:
            ball(f"PostLamp{i}", (x, deck + 1.2, 3.05), 0.16, bulb, 10)
    # The arcade: a striped drum with a dome, like a tent that never came down.
    middle, wide, foot, eaves = 0.4, 3.3, deck + 0.05, deck + 3.5
    sides = 24
    for i in range(sides):
        a, b = math.tau * i / sides, math.tau * (i + 1) / sides
        wall = [(math.cos(a) * wide, math.sin(a) * wide * 0.72), (math.cos(b) * wide, math.sin(b) * wide * 0.72), (0, 0)]
        slab(f"Wall{i}", wall, eaves - foot, lambda p, q, o: (middle + p, foot + o, -q - 0.2), pink if i % 2 else paper)
    build = bmesh.new()
    profile = [(wide + 0.75, eaves - 0.25), (wide + 0.8, eaves), (wide * 0.62, eaves + 1.35), (wide * 0.46, eaves + 1.5), (wide * 0.46, eaves + 1.75)]
    profile += [(wide * 0.46 * math.cos(i * math.pi / 20), eaves + 1.75 + 1.75 * math.sin(i * math.pi / 20)) for i in range(1, 10)] + [(0.02, eaves + 3.5)]
    rings = [[build.verts.new(at(middle + r * math.cos(i * math.tau / 64), y, -0.2 + 0.78 * r * math.sin(i * math.tau / 64))) for i in range(64)] for r, y in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(64):
            build.faces.new([a[i], a[(i + 1) % 64], b[(i + 1) % 64], b[i]])
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new("Roof")
    build.to_mesh(mesh)
    build.free()
    keep(mesh, "Roof", red, smooth=True)
    for i in range(44):
        a = math.tau * i / 44
        ball(f"Eave{i}", (middle + (wide + 0.8) * math.cos(a), eaves - 0.38, -0.2 + 0.78 * (wide + 0.8) * math.sin(a)), 0.12, bulb, 8)
    rod("Pole", (middle, eaves + 3.4, -0.2), (middle, eaves + 5.3, -0.2), 0.05, gold)
    ball("Finial", (middle, eaves + 5.35, -0.2), 0.12, gold)
    flag = [(0, 0)] + [(0.18 * i, 0.12 * math.sin(i * 0.9)) for i in range(1, 9)] + [(1.44, -0.42 + 0.12 * math.sin(8 * 0.9))] + [(0.18 * i, -0.86 + 0.06 * i + 0.12 * math.sin(i * 0.9)) for i in range(8, -1, -1)]
    slab("Flag", [(middle + 0.05 + a, eaves + 5.2 + b) for a, b in flag], 0.04, facing(-0.22), paint("Flag", GOLD, 0.5))
    front = -0.2 + wide * 0.72 + 0.02
    for x, half, top in ((0, 0.62, 2.3), (-1.62, 0.42, 2.0), (1.62, 0.42, 2.0)):
        low = 0.02 if x == 0 else 0.85
        z = front - (0.0 if x == 0 else 0.42)
        shape = [(middle + x - half, foot + low), (middle + x + half, foot + low), (middle + x + half, foot + top - half)] + [(middle + x + half * math.cos(i * math.pi / 14), foot + top - half + half * math.sin(i * math.pi / 14)) for i in range(1, 14)] + [(middle + x - half, foot + top - half)]
        slab(f"Glow{x}", shape, 0.08, facing(z + 0.02), lit, bevel=0.01)
        bigger = [(middle + x + (a - middle - x) * (1 + 0.12 / half), b + (0.1 if b > foot + low else -0.02)) for a, b in shape]
        slab(f"Frame{x}", bigger, 0.08, facing(z - 0.02), red, bevel=0.02)
    for i, (x, y, big) in enumerate(((-6.5, 11.5, 0.7), (-4.6, 12.4, 0.5), (7.6, 9.6, 0.6))):
        for side in (-1, 1):
            wing = [(0, 0)] + [(side * 1.0 * t / 8, 0.5 * math.sin(math.pi * min(t / 8 * 1.1, 1)) * (1 - 0.3 * t / 8)) for t in range(1, 9)] + [(side * 1.0 * t / 8, 0.5 * math.sin(math.pi * min(t / 8 * 1.1, 1)) * (1 - 0.3 * t / 8) - 0.16 * math.sin(math.pi * t / 8.0)) for t in range(8, 0, -1)]
            slab(f"Gull{i}{side}", [(x + a * big, y + b * big) for a, b in wing][::side], 0.03, facing(-2), paint("Gull", "#FFF1EA", 0.6))


if __name__ == "__main__":
    what = sys.argv[1]
    {"coin": coin, "lucky": lucky, "bag": bag, "cards": cards, "icon": icon, "title": title}[what](int(sys.argv[2]) if len(sys.argv) > 2 else 64, int(sys.argv[3]) if len(sys.argv) > 3 else 100)
