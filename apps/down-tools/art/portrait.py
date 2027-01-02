"""Takes the picture in the app's icon: him, looking up out of the hole with his gloves on the edge. Written to
brand/digger.png, which brand/build.ts draws the icon round. Run it after the models are built: python portrait.py
"""
import pictures
from kit import *
from PIL import Image
from preview import light_up

WIDE = 640


if __name__ == "__main__":
    fresh()
    people = pictures.packed("people")
    for name, at in (("you_head", (0, 0, 0)), ("eyes", (0, 0, 0)), ("you_hat", (0, 0.3, 0))):
        pictures.put(people[name], at)
    bpy.context.view_layer.update()
    hold = Matrix.Rotation(math.radians(8), 4, "X") @ Matrix.Rotation(math.radians(-12), 4, "Y")
    spots = []
    for it in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        it.matrix_world = hold @ it.matrix_world
        spots += [tuple(it.matrix_world @ v.co) for v in it.data.vertices]
    spots = np.array(spots)
    low, high = spots.min(0), spots.max(0)
    scene = light_up(64)
    # The sun in front of him: from above, as in the game, the brim puts his face in the shade.
    sun = bpy.data.objects["sun"]
    sun.rotation_quaternion = Vector((0, 0, -1)).rotation_difference(Vector((0.45, -0.42, -1)).normalized())
    scene.render.film_transparent = True
    data = bpy.data.cameras.new("eye")
    data.type, data.ortho_scale, data.clip_end = "ORTHO", max(high[0] - low[0], high[1] - low[1]) * 1.02, 100
    eye = bpy.data.objects.new("eye", data)
    eye.location = ((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, high[2] + 10)
    scene.collection.objects.link(eye)
    scene.camera = eye
    scene.render.resolution_x = scene.render.resolution_y = WIDE
    scene.render.image_settings.color_mode = "RGBA"
    out = HERE / "build" / "digger.png"
    scene.render.filepath = str(out)
    bpy.ops.render.render(write_still=True)
    picture = Image.open(out)
    picture.crop(picture.getbbox()).save(HERE.parent / "brand" / "digger.png", optimize=True)
