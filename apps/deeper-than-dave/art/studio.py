"""Turns painted shapes into a lit picture: materials, sun, sky and camera for Blender's own renderer."""
import sys

from kit import *


def light_up(samples=48):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.sample_clamp_indirect = 5
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.use_persistent_data = True
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    back = world.node_tree.nodes["Background"]
    back.inputs["Color"].default_value = linear("#cfe6f2")
    back.inputs["Strength"].default_value = 0.75
    return scene


def sun(way, power=3.4, soft=2.2, colour="#fff0d2"):
    data = bpy.data.lights.new("sun", "SUN")
    data.energy, data.angle, data.color = power, math.radians(soft), linear(colour)[:3]
    it = bpy.data.objects.new("sun", data)
    it.rotation_mode = "QUATERNION"
    it.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(Vector(way).normalized())
    bpy.context.scene.collection.objects.link(it)


def glow_at(spot, power, colour, size=0.3):
    data = bpy.data.lights.new("lamp", "POINT")
    data.energy, data.shadow_soft_size, data.color = power, size, linear(colour)[:3]
    it = bpy.data.objects.new("lamp", data)
    it.location = spot
    bpy.context.scene.collection.objects.link(it)


def camera(spot, pitch, tall_view, size):
    """`tall_view` is the whole angle from top to bottom."""
    data = bpy.data.cameras.new("eye")
    data.sensor_fit, data.angle = "VERTICAL", math.radians(tall_view)
    data.clip_end = 400
    it = bpy.data.objects.new("eye", data)
    it.location, it.rotation_euler = spot, (math.radians(-pitch), 0, 0)
    bpy.context.scene.collection.objects.link(it)
    scene = bpy.context.scene
    scene.camera = it
    scene.render.resolution_x, scene.render.resolution_y = size
    return it


def dress(shapes=None):
    """Give every painted shape something Cycles can light."""
    made = {}
    for it in shapes or list(bpy.context.scene.objects):
        if it.type != "MESH" or "colour" not in it or any(it.data.materials):
            continue
        look = (it["colour"], round(it["gloss"], 2), it["kind"])
        if look not in made:
            made[look] = _paint(*look)
        thing = Thing.__new__(Thing)
        thing.it = it
        thing._bake()
        mesh = it.data
        mesh.materials.clear()
        mesh.materials.append(made[look])
        mesh.polygons.foreach_set("material_index", [0] * len(mesh.polygons))
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        mesh.set_sharp_from_angle(angle=math.radians(it["sharp"]))


def _paint(colour, gloss, kind):
    material = bpy.data.materials.new(colour)
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    surface.inputs["Base Color"].default_value = linear(colour)
    surface.inputs["Roughness"].default_value = 0.85 - gloss * 0.55
    surface.inputs["Coat Weight"].default_value = max(0.0, gloss - 0.5) * 0.8
    surface.inputs["Coat Roughness"].default_value = 0.12
    if kind == METAL:
        surface.inputs["Metallic"].default_value = 0.75
        surface.inputs["Roughness"].default_value = 0.32
    if kind == GLOW:
        surface.inputs["Emission Color"].default_value = linear(colour)
        surface.inputs["Emission Strength"].default_value = 1.6
    # Everything's a bit hand-made.
    noise, lift = nodes.new("ShaderNodeTexNoise"), nodes.new("ShaderNodeBump")
    where = nodes.new("ShaderNodeTexCoord")
    stretch = nodes.new("ShaderNodeMapping")
    links.new(where.outputs["Object"], stretch.inputs["Vector"])
    links.new(stretch.outputs["Vector"], noise.inputs["Vector"])
    if kind == WOOD:
        stretch.inputs["Scale"].default_value = (9, 0.8, 9)
        noise.inputs["Scale"].default_value = 3
        noise.inputs["Detail"].default_value = 6
        mix, ramp = nodes.new("ShaderNodeMix"), nodes.new("ShaderNodeMapRange")
        mix.data_type = "RGBA"
        base = linear(colour)
        mix.inputs["A"].default_value = tuple(c * 0.55 for c in base[:3]) + (1,)
        mix.inputs["B"].default_value = tuple(min(1, c * 1.25) for c in base[:3]) + (1,)
        ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
        links.new(noise.outputs["Fac"], ramp.inputs["Value"])
        links.new(ramp.outputs["Result"], mix.inputs["Factor"])
        links.new(mix.outputs["Result"], surface.inputs["Base Color"])
        lift.inputs["Strength"].default_value, lift.inputs["Distance"].default_value = 0.35, 0.02
    else:
        noise.inputs["Scale"].default_value = 5
        noise.inputs["Detail"].default_value = 2
        lift.inputs["Strength"].default_value, lift.inputs["Distance"].default_value = 0.16, 0.03
    links.new(noise.outputs["Fac"], lift.inputs["Height"])
    links.new(lift.outputs["Normal"], surface.inputs["Normal"])
    return material


def sky(top, middle, bottom, z=-60, low=-10, high=60):
    """A painted backcloth, so the sky's the same colour whatever the sun does."""
    build = bmesh.new()
    corners = [build.verts.new((x, y, z)) for x, y in ((-90, low), (90, low), (90, high), (-90, high))]
    build.faces.new(corners)
    mesh = bpy.data.meshes.new("sky")
    build.to_mesh(mesh)
    build.free()
    it = bpy.data.objects.new("sky", mesh)
    bpy.context.scene.collection.objects.link(it)
    material = bpy.data.materials.new("sky")
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    out, glow, ramp = nodes.new("ShaderNodeOutputMaterial"), nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeValToRGB")
    where, split, range_ = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeSeparateXYZ"), nodes.new("ShaderNodeMapRange")
    range_.inputs["From Min"].default_value, range_.inputs["From Max"].default_value = 0, high * 0.75
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = linear(bottom), linear(top)
    ramp.color_ramp.elements.new(0.45).color = linear(middle)
    links.new(where.outputs["Position"], split.inputs["Vector"])
    links.new(split.outputs["Y"], range_.inputs["Value"])
    links.new(range_.outputs["Result"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], glow.inputs["Color"])
    links.new(glow.outputs["Emission"], out.inputs["Surface"])
    mesh.materials.append(material)
    it.visible_shadow = it.visible_diffuse = it.visible_glossy = False
    return it


def take(path, clear=False):
    scene = bpy.context.scene
    scene.render.film_transparent = clear
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if clear else "RGB"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
