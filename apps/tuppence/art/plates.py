"""The finished pictures the game hangs on its shapes. python plates.py cabinet|props|late|shapes [machine] [samples] [percent]

cabinet  everything that never moves
props    the shelf, the side guards and the magnet, on their own with a clear background
late     what's only there once the machine is broken: the third shelf and the sign
shapes   the plain shapes both pictures are hung on

The machine is a name from looks.py. `late` and the moving shapes are the same for all six, so they come from falls.
The Big Tuppence has two half shelves instead of one, and its own shapes for them.
"""
import json
import math
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from kit import *
import cabinet
from looks import ORDER

# A bit wider and taller than a phone, so the camera can lean and a long phone still fits.
ACROSS = math.tan(math.radians(CAMERA_WIDE / 2)) * 1.25
# The game never draws the machine more than 1080 dots wide, so this is as sharp as it can show.
SIZE = (1640, 3088)
PROPS = (0.0, 0.36, 1.0, 0.70)  # left, top, right, bottom of the part the moving pieces are in
LATE = (0.0, 0.12, 1.0, 0.45)
SHELF_AT = STROKE / 2
OUT = GAME / "art"


def shoot(path, samples, percent):
    eye(math.degrees(math.atan(ACROSS)) * 2, *SIZE, percent)
    render(path, samples)


def spread(picture, reach=24):
    """Carries the edge colours outwards, so the clear background never bleeds in."""
    solid = picture[..., 3] > 250
    away, near = ndimage.distance_transform_edt(~solid, return_indices=True)
    filled = picture[near[0], near[1], :3]
    filled[away > reach] = 0
    return filled


def shelves():
    if "halves" in cabinet.look:
        return cabinet.build_half(-1, SHELF_AT) + cabinet.build_half(1, SHELF_AT)
    return cabinet.build_shelf(SHELF_AT)


def main():
    what = sys.argv[1]
    machine = sys.argv[2] if len(sys.argv) > 2 else ORDER[0]
    samples = int(sys.argv[3]) if len(sys.argv) > 3 else 96
    percent = int(sys.argv[4]) if len(sys.argv) > 4 else 100
    own = OUT / machine
    own.mkdir(parents=True, exist_ok=True)
    cabinet.wear(machine)
    if what == "shapes":
        plain["on"] = True
    fresh()
    if what == "cabinet":
        cabinet.build(shelf=False)
        shoot(own / "cabinet.png", samples, percent)
    if what in ("props", "late"):
        cabinet.build(shelf=what == "late")
        for thing in bpy.context.scene.objects:
            thing.visible_camera = False
        if what == "props":
            shelves(), cabinet.build_guards(), cabinet.build_magnet()
        else:
            cabinet.build_plank(), cabinet.build_sign()
        bpy.context.scene.render.film_transparent = True
        part, path = (PROPS, own / "props.png") if what == "props" else (LATE, OUT / "late.png")
        crop(*part)
        shoot(path, samples, percent)
        whole = np.array(Image.open(path).convert("RGBA"))
        top, bottom = round(part[1] * whole.shape[0]), round(part[3] * whole.shape[0])
        Image.fromarray(spread(whole[top:bottom])).save(path)
    if what == "shapes":
        cabinet.build(shelf=False)
        solid = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE")]
        points, faces = triangles(solid)
        save_shape(own / "cabinet.glb", points, faces)
        print(machine, len(faces), "triangles")
        if "halves" in cabinet.look:
            for side, name in ((-1, "shelf_left"), (1, "shelf_right")):
                save_shape(own / f"{name}.glb", *triangles([t for t in cabinet.build_half(side, SHELF_AT) if t]))
        if machine != ORDER[0]:
            return
        for name, things in (("shelf", cabinet.build_shelf(SHELF_AT)), ("guards", cabinet.build_guards()), ("magnet", cabinet.build_magnet()),
                             ("plank", cabinet.build_plank()), ("sign", cabinet.build_sign())):
            points, faces = triangles([t for t in things if t])
            save_shape(OUT / f"{name}.glb", points, faces)
            print(name, len(faces), "triangles")
        spots = [[round(v, 4) for v in cabinet.glass(a, b, 0.62)] for a, b in cabinet.bulbs()]
        facts = {"across": ACROSS, "tall": SIZE[1] / SIZE[0], "props": PROPS, "shelf_at": SHELF_AT, "pitch": CAMERA_PITCH, "distance": CAMERA_DISTANCE,
                 "target": CAMERA_TARGET, "wide": CAMERA_WIDE, "bulbs": spots, "late": LATE,
                 "head": cabinet.glass(0, cabinet._lean()[2] + cabinet.FRAME, 0.5), "lip": cabinet.glass(0, -cabinet.FRAME * 0.5 - 0.38, 0.5),
                 "foot": cabinet.glass(0, -cabinet.FRAME - 0.55, 0.3)}
        (OUT / "plates.json").write_text(json.dumps(facts, indent=1))


main()
