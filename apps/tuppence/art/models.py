"""The things you can win, and the gull, as shapes: duck, rock, parrot, alien, dog, ghost, gull.

python models.py shapes      writes one .glb for each into the game
python models.py pictures    writes a small picture of every prize, for the prize shelf

Which part of a model a spot belongs to is kept in its texture position, and the game paints each part.
0 is the body and 1 its second colour, 2 is black, 3 is the glint in an eye, 4 and 5 are two more colours.
The colours themselves are in game/rules/prizes.json, which both this and the game read.
"""
import json
import sys

import numpy as np
from PIL import Image

from kit import *
import stills
import tricks

SITS_AT = -0.42  # the bottom of every prize
BODY, SECOND, BLACK, GLINT, THIRD, FOURTH = range(6)


egg = tricks.egg


def weld(things, detail, target):
    """Melts some shapes into one, like something that came out of a mould."""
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


def eyes(x, y, z, big, wide=1.0):
    dark, glints = [], []
    for side in (-1, 1):
        dark.append(ball(f"Eye{side}", (side * x, y, z), big, paint("Eye", "#15151a", 0.1), 8))
        glints.append(ball(f"Glint{side}", (side * x * wide - big * 0.25, y + big * 0.5, z + big * 0.8), big * 0.32, paint("Glint", "#FFFFFF", 0.1), 5))
    return dark, glints


def duck():
    body = [egg("Body", (0, -0.06, -0.04), (0.60, 0.42, 0.74)), egg("Tail", (0, 0.20, -0.62), (0.26, 0.17, 0.30), -0.7),
            egg("Neck", (0, 0.25, 0.26), (0.32, 0.30, 0.32)), egg("Head", (0, 0.56, 0.30), (0.38, 0.36, 0.38)),
            egg("WingLeft", (-0.52, 0.02, -0.12), (0.14, 0.22, 0.42), 0.25), egg("WingRight", (0.52, 0.02, -0.12), (0.14, 0.22, 0.42), 0.25)]
    beak = weld([egg("Bill", (0, 0.50, 0.70), (0.20, 0.055, 0.20), 0.18), egg("BillLow", (0, 0.44, 0.66), (0.16, 0.05, 0.15), -0.12)], 0.018, 0.25)
    dark, glints = eyes(0.21, 0.665, 0.565, 0.082)
    return {BODY: [weld(body, 0.028, 0.16)], SECOND: [beak], BLACK: dark, GLINT: glints}


def rock():
    """A stick of rock on its side: white, with a stripe wound round it and the colour through the middle."""
    half, radius, middle = 0.92, 0.27, SITS_AT + 0.27
    around, across = 60, 44
    # The rings are twisted, so the edge of the stripe runs along the grid and stays clean.
    spot = lambda i, j: (-half + 2 * half * i / across, math.tau * (j / around - (i / across) * 1.05))
    parts = {}
    for part, wanted in ((BODY, False), (SECOND, True)):
        build = bmesh.new()
        for i in range(across):
            for j in range(around):
                if (j % (around // 2) < 9) == wanted:
                    corners = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)]
                    build.faces.new([build.verts.new(at(x, middle + radius * math.cos(a), radius * math.sin(a))) for x, a in corners])
        bmesh.ops.remove_doubles(build, verts=build.verts, dist=0.0005)
        mesh = bpy.data.meshes.new(f"Rock{part}")
        build.to_mesh(mesh)
        build.free()
        parts[part] = [keep(mesh, f"Rock{part}", paint("Plain", "#FFC928", 0.3), smooth=True)]
    for side in (-1, 1):
        rod_at = lambda out, a, b, turn=side: ((turn * a, middle, 0), (turn * b, middle, 0))
        parts[SECOND].append(rod(f"End{side}", *rod_at(0, half - 0.01, half + 0.035), radius * 0.99, paint("Plain", "#FFC928", 0.3), 32, bevel=0.02))
        parts[BODY].append(rod(f"Core{side}", *rod_at(0, half, half + 0.05), radius * 0.68, paint("Plain", "#FFC928", 0.3), 28, bevel=0.012))
        heart = [(0.16 * math.sin(t) ** 3, (0.13 * math.cos(t) - 0.05 * math.cos(2 * t) - 0.02 * math.cos(3 * t))) for t in (math.tau * i / 28 for i in range(28))]
        parts[SECOND].append(slab(f"Heart{side}", heart[::-1], 0.02, lambda a, b, o, s=side: (s * (half + 0.05 + o), middle + b, a * s), paint("Plain", "#FFC928", 0.3)))
    return parts


def parrot():
    body = weld([egg("Body", (0, 0.12, -0.02), (0.40, 0.56, 0.38), -0.18), egg("Head", (0, 0.66, 0.12), (0.34, 0.33, 0.34)), egg("Chest", (0, 0.02, 0.12), (0.32, 0.40, 0.3)),
                 egg("Crest", (0, 0.95, 0.0), (0.08, 0.16, 0.12), -0.5)], 0.026, 0.2)
    wings = [weld([egg(f"Wing{side}", (side * 0.39, 0.12, -0.10), (0.11, 0.42, 0.25), -0.28), egg(f"WingTip{side}", (side * 0.33, -0.18, -0.30), (0.08, 0.26, 0.13), -0.55)], 0.022, 0.25) for side in (-1, 1)]
    tail = weld([egg("Tail", (0, -0.26, -0.46), (0.17, 0.12, 0.38), 0.35), egg("TailLong", (0, -0.34, -0.68), (0.1, 0.07, 0.28), 0.2)], 0.022, 0.3)
    faces = [egg(f"Face{side}", (side * 0.2, 0.68, 0.30), (0.15, 0.17, 0.13)) for side in (-1, 1)]
    beak = weld([egg("Beak", (0, 0.66, 0.50), (0.13, 0.15, 0.13), 0.2), egg("Hook", (0, 0.53, 0.56), (0.075, 0.12, 0.075), 0.1)], 0.018, 0.4)
    dark, glints = eyes(0.225, 0.71, 0.405, 0.058)
    feet = [egg(f"Foot{side}", (side * 0.16, SITS_AT + 0.05, 0.16), (0.12, 0.05, 0.18)) for side in (-1, 1)]
    return {BODY: [body], SECOND: wings + [tail], BLACK: dark + feet, GLINT: glints, THIRD: faces, FOURTH: [beak]}


def alien():
    lumps = [egg(f"Toe{i}", (0.42 * math.cos(i * math.tau / 7), SITS_AT + 0.13, 0.40 * math.sin(i * math.tau / 7)), (0.21, 0.17, 0.21)) for i in range(7)]
    body = weld([egg("Body", (0, 0.10, 0), (0.55, 0.52, 0.50)), egg("Skirt", (0, -0.16, 0), (0.56, 0.24, 0.52)), *lumps], 0.03, 0.18)
    white = egg("White", (0, 0.24, 0.36), (0.29, 0.29, 0.20))
    pupil = egg("Pupil", (0.0, 0.22, 0.50), (0.15, 0.17, 0.10))
    glint = [ball("Glint", (-0.07, 0.31, 0.585), 0.05, paint("Glint", "#FFFFFF", 0.1), 6)]
    stalks = [tube(f"Stalk{side}", [(side * 0.2, 0.52, 0), (side * 0.27, 0.74, 0), (side * 0.38, 0.88, 0.02)], 0.035, paint("Plain", "#FFC928", 0.3)) for side in (-1, 1)]
    spots = [egg(f"Spot{i}", (x, y, z), (s, s, s * 0.6)) for i, (x, y, z, s) in enumerate(((-0.42, 0.02, 0.27, 0.075), (0.44, -0.06, 0.26, 0.09), (0.36, 0.42, 0.16, 0.06), (-0.33, -0.17, 0.38, 0.06)))]
    knobs = [ball(f"Knob{side}", (side * 0.4, 0.92, 0.02), 0.105, paint("Plain", "#FFC928", 0.3), 10) for side in (-1, 1)]
    mouth = [tube("Mouth", [(0.17 * t, -0.135 + 0.05 * t * t, 0.50 - 0.02 * t * t) for t in (-1, -0.6, -0.2, 0.2, 0.6, 1)], 0.02, paint("Plain", "#FFC928", 0.3))]
    return {BODY: [body], SECOND: stalks + spots, BLACK: [pupil] + mouth, GLINT: glint, THIRD: [white], FOURTH: knobs}


def dog():
    """One of a pair, from a mantelpiece."""
    body = weld([egg("Back", (0, 0.02, -0.10), (0.36, 0.44, 0.40), -0.25), egg("Chest", (0, 0.10, 0.12), (0.30, 0.42, 0.28)), egg("Head", (0, 0.60, 0.16), (0.30, 0.29, 0.29)),
                 egg("Muzzle", (0, 0.51, 0.42), (0.16, 0.13, 0.15)), *[egg(f"Leg{s}", (s * 0.17, -0.14, 0.34), (0.105, 0.30, 0.11)) for s in (-1, 1)],
                 *[egg(f"Paw{s}", (s * 0.17, SITS_AT + 0.09, 0.42), (0.13, 0.09, 0.17)) for s in (-1, 1)], *[egg(f"Haunch{s}", (s * 0.32, -0.18, -0.02), (0.17, 0.25, 0.30)) for s in (-1, 1)],
                 egg("Tail", (0.24, -0.2, -0.46), (0.10, 0.10, 0.24), 0.0, 0.5)], 0.026, 0.2)
    ears = [weld([egg(f"Ear{s}", (s * 0.31, 0.50, 0.12), (0.09, 0.27, 0.15), 0, s * -0.12), egg(f"EarTop{s}", (s * 0.25, 0.72, 0.13), (0.10, 0.11, 0.13))], 0.022, 0.3) for s in (-1, 1)]
    patches = [egg("Patch", (-0.2, 0.18, -0.26), (0.21, 0.25, 0.22)), egg("PatchLow", (0.36, -0.14, -0.04), (0.15, 0.17, 0.20))]
    dark, glints = eyes(0.115, 0.66, 0.425, 0.045)
    nose = [egg("Nose", (0, 0.565, 0.56), (0.07, 0.05, 0.05))]
    collar = lathe("Collar", [(0.285, 0.30), (0.325, 0.33), (0.325, 0.37), (0.285, 0.40)], lambda r, y, a: (r * math.cos(a), y + 0.05 * math.sin(a) * -1, 0.09 + r * math.sin(a)), paint("Plain", "#FFC928", 0.3))
    locket = egg("Locket", (0, 0.2, 0.41), (0.075, 0.085, 0.04))
    return {BODY: [body], SECOND: ears + patches, BLACK: dark + nose, GLINT: glints, THIRD: [collar, locket]}


def ghost():
    """Keith in a sheet."""
    build = bmesh.new()
    around, profile = 84, [(0.0, SITS_AT)] + [(0.66 - 0.34 * t ** 0.62, SITS_AT + 0.92 * t) for t in [i / 22 for i in range(23)]] + [(0.32 * math.cos(a), 0.5 + 0.36 * math.sin(a)) for a in [math.pi / 2 * i / 14 for i in range(1, 14)]] + [(0.0, 0.86)]

    def spot(r, y, i):
        a, low = math.tau * i / around, max(0.0, 1 - (y - SITS_AT) / 0.75)
        out = r * (1 + 0.13 * low ** 1.5 * math.cos(9 * a + 0.4))
        return at(out * math.cos(a), y, out * math.sin(a) * 0.92)

    rings = [[build.verts.new(spot(max(r, 0.002), y, i)) for i in range(around)] for r, y in profile]
    for a, b in zip(rings, rings[1:]):
        for i in range(around):
            build.faces.new([a[i], b[i], b[(i + 1) % around], a[(i + 1) % around]])
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new("Sheet")
    build.to_mesh(mesh)
    build.free()
    plain_paint = paint("Plain", "#FFC928", 0.3)
    sheet = keep(mesh, "Sheet", plain_paint, smooth=True)
    arms = [weld([egg(f"Arm{s}", (s * 0.36, 0.14, 0.22), (0.14, 0.12, 0.28), -0.3), egg(f"Cuff{s}", (s * 0.38, 0.05, 0.42), (0.12, 0.16, 0.09), -0.2)], 0.022, 0.3) for s in (-1, 1)]
    holes = [egg(f"Hole{s}", (s * 0.125, 0.56, 0.262), (0.072, 0.108, 0.05), -0.12) for s in (-1, 1)] + [egg("Mouth", (0, 0.335, 0.30), (0.07, 0.095, 0.045))]
    glints = [ball(f"Glint{s}", (s * 0.125 - 0.025, 0.605, 0.306), 0.024, paint("Glint", "#FFFFFF", 0.1), 5) for s in (-1, 1)]
    cheeks = [egg(f"Cheek{s}", (s * 0.225, 0.42, 0.235), (0.05, 0.035, 0.03)) for s in (-1, 1)]
    return {BODY: [sheet] + arms, SECOND: holes, GLINT: glints, THIRD: cheeks}


def gull():
    """Everything but the wings and legs, which move."""
    body = weld([egg("Body", (0, 0.0, 0.0), (0.34, 0.33, 0.62), 0.12), egg("Neck", (0, 0.26, 0.42), (0.2, 0.30, 0.2), -0.35), egg("Head", (0, 0.55, 0.52), (0.235, 0.225, 0.25)),
                 egg("Rump", (0, 0.0, -0.55), (0.2, 0.14, 0.3), 0.1)], 0.026, 0.2)
    tail = slab("Tail", [(-0.2, 0), (-0.13, -0.42), (0.13, -0.42), (0.2, 0)][::-1], 0.05, lambda a, b, o: (a, 0.0 + o, -0.62 + b), paint("Plain", "#FFC928", 0.3), bevel=0.02)
    beak = weld([egg("Beak", (0, 0.52, 0.86), (0.07, 0.065, 0.24), 0.06), egg("Hook", (0, 0.485, 1.05), (0.045, 0.07, 0.05))], 0.016, 0.4)
    spot = egg("Spot", (0, 0.462, 0.98), (0.05, 0.03, 0.05))
    dark, glints = eyes(0.165, 0.62, 0.66, 0.05)
    return {BODY: [body], BLACK: dark + [tail], GLINT: glints, THIRD: [beak], FOURTH: [spot]}


def gull_wing():
    """The right wing, held out, hinged where it meets the body."""
    front = [(0.0, 0.24), (0.45, 0.36), (0.9, 0.26), (1.45, 0.0), (1.8, -0.22)]
    back = [(1.72, -0.36), (1.35, -0.34), (0.95, -0.36), (0.5, -0.34), (0.0, -0.26)]
    ring = [p for p in front + back]
    split = 1.36
    cut = lambda keep_it: [p for p in ring if keep_it(p[0])]
    place = lambda a, b, o: (a, 0.10 * math.sin(a * 1.7) + o, b)
    thick, plain_paint = 0.07, paint("Plain", "#FFC928", 0.3)
    near = slab("Wing", cut(lambda x: x <= split)[::1], thick, place, plain_paint, bevel=0.03)
    tip = slab("Tip", [(1.3, 0.07), (1.8, -0.22), (1.72, -0.36), (1.3, -0.34)], thick * 0.9, place, plain_paint, bevel=0.025)
    return {SECOND: [near], BLACK: [tip]}


def gull_leg():
    """One leg, hinged at the top."""
    leg = [rod("Leg", (0, 0, 0), (0, -0.34, 0), 0.032, paint("Plain", "#FFC928", 0.3), 10)]
    foot = slab("Foot", [(-0.02, -0.06), (0.02, -0.06), (0.15, 0.2), (0.05, 0.17), (0, 0.24), (-0.05, 0.17), (-0.15, 0.2)], 0.03, lambda a, b, o: (a, -0.36 + o, b), paint("Plain", "#FFC928", 0.3), bevel=0.01)
    return {THIRD: leg + [foot]}


PRIZES = {"duck": duck, "rock": rock, "parrot": parrot, "alien": alien, "dog": dog, "ghost": ghost}
OTHERS = {"gull": gull, "gull_wing": gull_wing, "gull_leg": gull_leg, **tricks.SHAPES}


def soft_normals(points, faces):
    out = np.zeros_like(points)
    a, b, c = (points[faces[:, i]] for i in range(3))
    lean = np.cross(b - a, c - a)
    for i in range(3):
        np.add.at(out, faces[:, i], lean)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


def write(name, build):
    fresh()
    points, faces, normals, parts, count = [], [], [], [], 0
    for number, things in sorted(build().items()):
        p, f = triangles(things)
        if name in PRIZES:
            p[:, 1] = np.maximum(p[:, 1], SITS_AT)  # a flat bottom, so it sits
        points.append(p), faces.append(f + count), normals.append(soft_normals(p, f)), parts.append(np.full((len(p), 2), number, np.float32))
        count += len(p)
    save_shape(GAME / "art" / f"{name}.glb", np.concatenate(points), np.concatenate(faces), np.concatenate(normals), np.concatenate(parts))
    print(name, count, "points", sum(len(f) for f in faces), "triangles")


def picture(kind, number, prize, samples=48):
    fresh()
    stills.glow_all_round("#FFEFE6", 0.7)
    lamp("Key", (-3, 5, 4), (0, 0, 0), (3, 2), 420, "#FFF6EA")
    lamp("Edge", (4, 2.5, -2), (0, 0.2, 0), (1.5, 3), 260, "#FFD0DC")
    colours = [*prize["paints"][:2], "#15151a", "#FFFFFF", *prize["paints"][2:]]
    for part, things in PRIZES[kind]().items():
        for thing in things:
            thing.data.materials.clear()
            thing.data.materials.append(paint(f"Part{part}", colours[part], 0.22, coat=1.0))
    view = bpy.data.cameras.new("Side")
    view.angle = math.radians({"duck": 24, "dog": 22}.get(kind, 25))
    thing = bpy.data.objects.new("Side", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    thing.location = at(*{"duck": (3.3, 1.5, 3.0), "rock": (2.6, 1.9, 3.3), "parrot": (2.6, 1.2, 3.7), "alien": (1.3, 1.1, 4.4), "dog": (1.9, 1.1, 4.1), "ghost": (1.7, 1.0, 4.2)}[kind])
    thing.rotation_euler = (at(0, {"rock": -0.15, "dog": 0.22}.get(kind, 0.24), 0) - thing.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera, scene.render.film_transparent = thing, True
    scene.render.resolution_x = scene.render.resolution_y = 256
    render(GAME / "art" / "prizes" / f"{kind}_{number}.png", samples)


def main():
    only = sys.argv[2:]
    if sys.argv[1] == "shapes":
        for name, build in {**PRIZES, **OTHERS}.items():
            if not only or name in only:
                write(name, build)
    if sys.argv[1] == "pictures":
        for family in json.loads((GAME / "rules" / "prizes.json").read_text()):
            for number, prize in enumerate(family["prizes"]):
                if not only or family["kind"] in only:
                    picture(family["kind"], number, prize)
        for kind in PRIZES:
            small = Image.open(GAME / "art" / "prizes" / f"{kind}_0.png").resize((96, 96), Image.LANCZOS)
            small.save(GAME / "art" / "prizes" / f"{kind}_icon.png")


if __name__ == "__main__":
    main()
