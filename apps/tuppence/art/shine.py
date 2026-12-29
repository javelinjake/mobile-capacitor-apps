"""What the coins reflect: the inside of the machine seen from the middle of the pile, sharp, soft and as plain light.

Writes shine.png, three square maps side by side. Each folds every direction into a square (up is the middle),
and stores the square root of the light over 12, so bright lamps still fit.

python shine.py a_file_to_work_in.exr [machine]
"""
import math
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

from kit import *
import cabinet
from looks import ORDER

TILE, BRIGHTEST = 256, 12.0
MIDDLE = (0.0, 1.2, 5.0)


def take(path):
    fresh()
    cabinet.build(shelf=False)
    for thing in bpy.context.scene.objects:
        if thing.type == "LIGHT":
            thing.visible_camera = True
    # A flat coin seen from the front reflects the top of the backboard, which is dark. A photographer
    # would hang a white card there, so there's one here. It's only in the reflections.
    card = paint("Card", "#FFF0DC", 0.5, glow=3.4)
    for i, (low, high) in enumerate(((5.6, 6.5), (6.9, 8.5))):
        box(f"Card{i}", (-4.6, low, -1.72), (4.6, high, -1.70), card)
    box("CardAbove", (-4.6, 8.9, -1.6), (4.6, 8.92, 1.4), paint("CardAbove", "#FFE2C0", 0.5, glow=2.2))
    view = bpy.data.cameras.new("Around")
    view.type, view.panorama_type = "PANO", "EQUIRECTANGULAR"
    thing = bpy.data.objects.new("Around", view)
    scene = bpy.context.scene
    scene.collection.objects.link(thing)
    thing.location, thing.rotation_euler = at(*MIDDLE), (math.pi / 2, 0, 0)
    scene.camera = thing
    scene.render.resolution_x, scene.render.resolution_y = 768, 384
    scene.cycles.samples = 40
    scene.render.filepath = str(path)
    scene.render.image_settings.file_format = "OPEN_EXR"
    bpy.ops.render.render(write_still=True)
    picture = bpy.data.images.load(str(path))
    pixels = np.empty(768 * 384 * 4, np.float32)
    picture.pixels.foreach_get(pixels)
    return pixels.reshape(384, 768, 4)[::-1, :, :3]


def unfold(size):
    """The direction each spot on a square map stands for."""
    edge = 4 / size  # a little border, so softened lookups never leave the tile
    u = ((np.arange(size) + 0.5) / size - edge) / (1 - 2 * edge) * 2 - 1
    x, z = np.meshgrid(u, u)
    y = 1 - abs(x) - abs(z)
    under = y < 0
    fx, fz = (1 - abs(z)) * np.where(x >= 0, 1, -1), (1 - abs(x)) * np.where(z >= 0, 1, -1)
    x, z = np.where(under, fx, x), np.where(under, fz, z)
    way = np.stack([x, y, z], -1)
    return way / np.linalg.norm(way, axis=-1, keepdims=True)


def look(around, way):
    """Reads the all-round picture in some directions. Straight ahead in it is the backboard."""
    x, y, z = way[..., 0], way[..., 1], way[..., 2]
    across = np.arctan2(x, -z) / math.tau + 0.5
    down = np.arccos(np.clip(y, -1, 1)) / math.pi
    spots = [down * around.shape[0] - 0.5, across * around.shape[1] - 0.5]
    return np.stack([ndimage.map_coordinates(around[..., c], spots, order=1, mode="grid-wrap") for c in range(3)], -1)


def soften(around, way, tight):
    small = around.reshape(64, 6, 128, 6, 3).mean((1, 3))
    down, across = (np.arange(64) + 0.5) / 64 * math.pi, ((np.arange(128) + 0.5) / 128 - 0.5) * math.tau
    d, a = np.meshgrid(down, across, indexing="ij")
    from_way = np.stack([np.sin(d) * np.sin(a), np.cos(d), -np.sin(d) * np.cos(a)], -1).reshape(-1, 3)
    size = np.sin(d).reshape(-1)
    flat, out = way.reshape(-1, 3), []
    for part in np.array_split(flat, 64):
        weight = np.clip(part @ from_way.T, 0, 1) ** tight * size
        out.append(weight @ small.reshape(-1, 3) / weight.sum(1, keepdims=True))
    return np.concatenate(out).reshape(way.shape)


def main():
    machine = sys.argv[2] if len(sys.argv) > 2 else ORDER[0]
    cabinet.wear(machine)
    around = np.minimum(take(sys.argv[1]), BRIGHTEST)
    way = unfold(TILE)
    tiles = [look(ndimage.gaussian_filter(around, (2, 2, 0), mode="wrap"), way), soften(around, way, 60), soften(around, way, 1)]
    print("light", [t.mean((0, 1)).round(3).tolist() for t in tiles], "peak", around.max())
    sheet = np.sqrt(np.clip(np.concatenate(tiles, 1) / BRIGHTEST, 0, 1))
    Image.fromarray((sheet * 255 + 0.5).astype(np.uint8)).save(GAME / "art" / machine / "shine.png")


main()
