"""Dad's hand, coming down with a tuppence in it. Writes dad.png, and dad_empty.png for once he has let go.
python hand.py [samples]"""
import sys

import coins
import stills
from kit import *


def limb(balls, points, thick):
    """A row of overlapping blobs along a bent line, thick at the start and thin at the end."""
    for (a, b), (ra, rb) in zip(zip(points, points[1:]), zip(thick, thick[1:])):
        for i in range(9):
            t = i / 8
            blob = balls.elements.new()
            blob.co = at(*[p + (q - p) * t for p, q in zip(a, b)])
            blob.radius = ra + (rb - ra) * t


def build(holding):
    balls = bpy.data.metaballs.new("Hand")
    balls.resolution, balls.render_resolution, balls.threshold = 0.05, 0.03, 0.42
    thing = bpy.data.objects.new("Hand", balls)
    bpy.context.scene.collection.objects.link(thing)
    balls.materials.append(paint("Skin", "#F0B08C", 0.5, coat=0.15))
    # The back of the hand, then four fingers curled over and a thumb coming to meet them.
    limb(balls, [(0.0, 3.1, -0.1), (0.0, 2.3, 0.0), (0.02, 1.75, 0.1)], [0.62, 0.78, 0.74])
    limb(balls, [(-0.35, 2.0, 0.15), (0.25, 1.95, 0.2)], [0.6, 0.6])
    for x, down in ((0.52, 0.66), (0.18, 0.54), (-0.17, 0.57), (-0.51, 0.74)):
        limb(balls, [(x, 1.75, 0.35), (x * 0.9, 1.15, 0.62), (x * 0.66, down, 0.38)], [0.33, 0.285, 0.24])
    limb(balls, [(0.62, 2.0, 0.0), (0.72, 1.35, -0.25), (0.22, 0.72, -0.14)], [0.42, 0.34, 0.29])
    # A jumper with a cuff, in the arcade's colours.
    cuff, sleeve, stripe = paint("Cuff", "#FFF4EC", 0.8, bump=0.6, bump_scale=60), paint("Sleeve", "#17606C", 0.8, bump=0.6, bump_scale=50), paint("SleeveStripe", GOLD, 0.8)
    rod("Cuff", (0, 2.95, -0.08), (0, 3.45, -0.12), 0.80, cuff, 48, bevel=0.14)
    rod("Sleeve", (0, 3.4, -0.12), (0, 6.6, -0.3), 0.92, sleeve, 48, bevel=0.1)
    for y in (3.95, 4.7, 5.45):
        rod(f"Stripe{y}", (0, y, -0.15), (0, y + 0.26, -0.17), 0.935, stripe, 48, bevel=0.02)
    if not holding:
        return
    coin = stills.coin_thing("Coin", stills.stamped(coins.tuppence_front(), "Copper", "#F0A06C", 0.22))
    coin.location, coin.rotation_euler = at(0.04, 0.30, 0.16), (math.radians(78), 0, math.radians(6))


def picture(name, holding, samples):
    fresh()
    stills.glow_all_round("#FFEFE6", 0.6)
    build(holding)
    lamp("Key", (-4, 7, 7), (0, 1.5, 0), (4, 3), 900, "#FFF1DE")
    lamp("Edge", (5, 3, 1), (0, 1.5, 0), (2, 5), 420, "#FFC4D2")
    view = bpy.data.cameras.new("Hand")
    view.type, view.ortho_scale = "ORTHO", 6.6
    thing = bpy.data.objects.new("HandEye", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    thing.location = at(0, 3.0 + 6, 12)
    thing.rotation_euler = (at(0, 3.0, 0) - thing.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera, scene.render.film_transparent = thing, True
    scene.render.resolution_x, scene.render.resolution_y = 256, 640
    render(GAME / "art" / f"{name}.png", samples)


if __name__ == "__main__":
    many = int(sys.argv[1]) if len(sys.argv) > 1 else 64
    picture("dad", True, many)
    picture("dad_empty", False, many)
