"""Takes the pictures on the buttons and the shelf: app/src/assets/pictures.webp, and a list of what is where in it.

Everything that is in the game is photographed out of the packed models in app/public/models, so a picture always matches
the thing. What can only be bought comes from extras.py. Run it after the models are built: python pictures.py [1/4]
(a part of them) or python pictures.py join.
"""
import json
import struct
import sys

from kit import *
from PIL import Image

import extras
from preview import light_up

HERE_ = HERE.parent / "app"
PARTS = HERE / "build" / "pictures"
SIZE, COLUMNS = 128, 10

CREW = {
    "mole": [("crew", "mole", (0, 0, 0)), ("crew", "mole_paw", (0.16, 0.06, 0.13)), ("crew", "mole_paw", (-0.16, 0.06, 0.13))],
    "dogs": [("crew", "dog_body", (0, 0, 0)), ("crew", "dog_head", (0, 0.27, 0.34)), ("crew", "dog_leg", (0.075, 0.17, 0.27)), ("crew", "dog_leg", (-0.075, 0.17, 0.27)), ("crew", "dog_tail", (0, 0.27, -0.36))],
    "nan": [("people", "nan_body", (0, 0, 0)), ("people", "nan_head", (0, 0.62, 0.03)), ("people", "eyes", (0, 0.62, 0.03)), ("people", "nan_arm", (0.17, 0.55, 0)), ("people", "nan_other", (-0.17, 0.55, 0))],
    "vac": [("crew", "vac", (0, 0, 0)), ("crew", "vac_brush", (0.17, 0.02, 0.19)), ("crew", "vac_brush", (-0.17, 0.02, 0.19))],
    "kev": [("people", "kev_body", (0, 0, 0)), ("people", "kev_head", (0, 1, 0.01)), ("people", "eyes", (0, 1, 0.01)), ("people", "kev_arms", (0, 0.9, 0))],
    "digger": [("crew", "digger_tracks", (0, 0, 0)), ("crew", "digger_cab", (0, 0.22, 0)), ("crew", "digger_boom", (0.10, 0.42, 0.26)), ("crew", "digger_stick", (0.10, 0.86, 0.68)), ("crew", "digger_scoop", (0.10, 0.40, 0.88))],
    "pile": [("crew", "pile_frame", (0, 0, 0)), ("crew", "pile_weight", (0, 0.9, 0.02)), ("crew", "pile", (0, 0.45, 0.02))],
    "auger": [("crew", "auger_frame", (0, 0, 0)), ("crew", "auger_screw", (0, 0, 0))],
    "laser": [("crew", "laser_mount", (0, 0, 0)), ("crew", "laser_gun", (0, 0, 0))],
    "maureen": [("crew", "maureen_body", (0, 0, 0)), ("crew", "maureen_cutter", (0, 0, 0))],
}
#: Only the top of these: a face reads better than a whole person at this size.
CLOSER = {"nan": 0.42, "kev": 0.86}
TURNS = {"dogs": -58, "digger": -50, "vac": -18, "mole": -12, "kev": -12, "nan": 12, "auger": -20, "pile": -20, "laser": -25, "maureen": -10}
OTHERS = {
    "you": [("people", "you_head", (0, 0, 0)), ("people", "eyes", (0, 0, 0)), ("people", "you_hat", (0, 0.3, 0))],
    "dave": [("people", "dave_head", (0, 0, 0)), ("people", "eyes", (0, 0, 0))],
    "bucket": [("bits", "lift_bucket", (0, 0, 0))],
    "coin": [("bits", "coin", (0, 0, 0))],
    "worms": [("scenery", "worm", (0, 0, 0))],
    "railway": [("scenery", "train", (0, 0, 0))],
    "counterweight": [("crew", "pile_weight", (0, 0, 0))],
    "gearbox": [("crew", "auger_screw", (0, 0, 0))],
    "foreman": [("people", "you_hat", (0, 0, 0))],
    "hivis": [("people", "you_body", (0, 0, 0))],
    "ladder": [("bits", "ladder", (0, 0, 0))],
    "lantern": [("bits", "lantern", (0, 0, 0))],
    "lumps": [("bits", "crystals1", (0, 0, 0))],
}
CLOSER_OTHERS = {"hivis": 0.45}
TURNS_OTHERS = {"coin": 28, "railway": 35, "you": -14, "dave": 14, "bucket": 0, "ladder": 25, "lantern": 0}
TILTS = {"worms": 50, "gearbox": 35}


def packed(file):
    """What is in one file of models: name to (corners, paint, gloss and kind, triangles)."""
    data = (HERE_ / "public" / "models" / f"{file}.bin").read_bytes()
    long = struct.unpack_from("<I", data)[0]
    found = {}
    for entry in json.loads(data[4:4 + long]):
        at, n, tris = 4 + long + entry["at"], entry["corners"], entry["triangles"]
        spots = np.frombuffer(data, "<u2", n * 4, at).reshape(-1, 4)
        ways = np.frombuffer(data, "i1", n * 4, at + n * 8).reshape(-1, 4)
        paints = np.frombuffer(data, "u1", n * 4, at + n * 12).reshape(-1, 4)
        order = np.frombuffer(data, "<u2", tris * 3, at + n * 16).reshape(-1, 3)
        found[entry["name"]] = (np.array(entry["low"]) + spots[:, :3] / 65535 * np.array(entry["span"]), ways, paints, order)
    return found


def skin():
    """One material that reads the paint, the shine and the glow out of the corners."""
    made = bpy.data.materials.get("toy") or bpy.data.materials.new("toy")
    if made.get("done"):
        return made
    made["done"] = True
    made.use_nodes = True
    nodes, links = made.node_tree.nodes, made.node_tree.links
    coat = nodes["Principled BSDF"]
    for name, sockets in (("paint", ["Base Color", "Emission Color"]), ("rough", ["Roughness"]), ("metal", ["Metallic"]), ("glow", ["Emission Strength"])):
        read = nodes.new("ShaderNodeAttribute")
        read.attribute_name = name
        for socket in sockets:
            links.new(read.outputs["Color" if name == "paint" else "Fac"], coat.inputs[socket])
    return made


def put(model, at, kind_of=None):
    where, ways, paints, order = model
    mesh = mesh_of([tuple(v) for v in where], [tuple(int(i) for i in t) for t in order if len(set(t)) == 3])
    mesh.validate()
    paint = mesh.attributes.new("paint", "FLOAT_COLOR", "POINT")
    flat = paints[:, :3] / 255
    flat = np.where(flat <= 0.04045, flat / 12.92, ((flat + 0.055) / 1.055) ** 2.4)
    paint.data.foreach_set("color", np.concatenate([flat, np.ones((len(flat), 1))], 1).astype(np.float32).ravel())
    for name, value in (("rough", 0.95 - 0.71 * ways[:, 3] / 127), ("metal", (paints[:, 3] == METAL) * 0.6), ("glow", (paints[:, 3] == GLOW) * 1.6)):
        mesh.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", value.astype(np.float32))
    mesh.normals_split_custom_set_from_vertices([tuple(v) for v in ways[:, :3] / np.maximum(1e-6, np.linalg.norm(ways[:, :3], axis=1, keepdims=True))])
    it = bpy.data.objects.new("m", mesh)
    bpy.context.scene.collection.objects.link(it)
    it.location = at
    mesh.materials.append(skin())
    return it


def shoot(name, turn=0, tilt=0, pitch=14, above=None):
    """Frames whatever is in the scene and takes its picture."""
    bpy.context.view_layer.update()
    hold = Matrix.Rotation(math.radians(pitch), 4, "X") @ Matrix.Rotation(math.radians(tilt), 4, "Z") @ Matrix.Rotation(math.radians(turn), 4, "Y")
    spots = []
    for it in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        it.matrix_world = hold @ it.matrix_world
        spots += [it.matrix_world @ v.co for v in it.data.vertices]
    spots = np.array([tuple(v) for v in spots])
    low, high = spots.min(0), spots.max(0)
    if above is not None:
        low[1] = low[1] + (high[1] - low[1]) * above
    scene = light_up(24)
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.film_transparent = True
    data = bpy.data.cameras.new("eye")
    data.type, data.ortho_scale = "ORTHO", max(high[0] - low[0], high[1] - low[1]) * 1.06
    data.clip_end = 100
    eye = bpy.data.objects.new("eye", data)
    middle = (low + high) / 2
    eye.location = (middle[0], middle[1], high[2] + 10)
    scene.collection.objects.link(eye)
    scene.camera = eye
    scene.render.resolution_x = scene.render.resolution_y = SIZE
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(PARTS / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def jobs():
    files = {name: packed(name) for name in ("people", "crew", "tools", "finds", "bits", "scenery")}
    made = []
    for group, turns, closer in ((CREW, TURNS, CLOSER), (OTHERS, TURNS_OTHERS, CLOSER_OTHERS)):
        for name, parts in group.items():
            made.append((name, lambda parts=parts: [put(files[f][m], at) for f, m, at in parts], turns.get(name, -15), TILTS.get(name, 0), closer.get(name)))
    for n in range(10):
        made.append((f"tool{n}", lambda n=n: [put(files["tools"][f"tool{n}"], (0, 0, 0))], 20, -38, None))
    for name, build in extras.ALL.items():
        made.append((name, build, -14, 0, None))
    for name, model in files["finds"].items():
        made.append((f"find_{name}", lambda model=model: [put(model, (0, 0, 0))], -18, 0, None))
    return made


def painted():
    """extras.py paints whole things; the packed models paint corners."""
    from preview import painted as paint
    for it in [o for o in bpy.context.scene.objects if o.type == "MESH" and "colour" in o]:
        paint(it)


def join(names):
    rows = -(-len(names) // COLUMNS)
    sheet = Image.new("RGBA", (COLUMNS * SIZE, rows * SIZE))
    for n, name in enumerate(names):
        sheet.paste(Image.open(PARTS / f"{name}.png"), (n % COLUMNS * SIZE, n // COLUMNS * SIZE))
    (HERE_ / "src" / "assets").mkdir(parents=True, exist_ok=True)
    sheet.save(HERE_ / "src" / "assets" / "pictures.webp", quality=88, alpha_quality=90, method=6)
    (HERE_ / "src" / "assets" / "pictures.json").write_text(json.dumps({"columns": COLUMNS, "rows": rows, "names": names}, indent=2) + "\n")


if __name__ == "__main__":
    PARTS.mkdir(parents=True, exist_ok=True)
    todo = jobs()
    asked = sys.argv[1:] or ["0/1"]
    if asked[0] == "join":
        join([name for name, *_ in todo])
        sys.exit()
    if "/" in asked[0]:
        part, of = (int(n) for n in asked[0].split("/"))
        todo = todo[part::of]
    else:
        todo = [job for job in todo if job[0] in asked]
    for name, build, turn, tilt, closer in todo:
        fresh()
        build()
        painted()
        shoot(name, turn, tilt, above=closer)
