"""Models made for the other digging game, Deeper Than Dave: everything there is to find, some of the places, the tools
and what sticks out of the walls. Its own scripts make them; this only puts them in our files.

python borrowed.py <path to deeper-than-dave/art>
"""
import pathlib
import sys

from packing import Box

HOW_MUCH = {"finds": 0.5, "rooms": 0.42, "walls": 0.55, "tools": 0.7}
# Ours, and which of theirs it is, worst first.
TOOLS = ("toothpick", "teaspoon", "kitchen_fork", "trowel", "garden_fork", "spade", "pickaxe", "big_shovel", "drill0", "drill2")
ROOMS = {"shelter": "shelter", "railway": "tube", "train": "train", "lake": "lake", "ship": "ship", "cave": "mushrooms", "cafe": "middle"}
WALLS = {"ribs": "ribs", "dinosaur": "dinosaur", "roots": "roots", "water_pipe": "water_pipe", "pots": "pots", "moles": "moles", "spiral": "spiral", "worm": "worm"}
# Theirs run on past the edge of the picture. What is further out than this is never seen.
EDGE = 2.9


def crop(bpy, edge):
    for it in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        xs = [(it.matrix_world @ v.co).x for v in it.data.vertices]
        if xs and (min(xs) > edge or max(xs) < -edge):
            bpy.data.objects.remove(it)


def main(theirs):
    # Theirs and ours are both called kit. `packing` has ours already, so theirs goes first from here on.
    del sys.modules["kit"]
    sys.path.insert(0, str(theirs))
    import bpy
    import kit
    import finds_deep
    import finds_middle
    import finds_top
    import rooms
    import tools
    import walls

    finds = Box("finds")
    for make in [*finds_top.ALL, *finds_middle.ALL, *finds_deep.ALL]:
        kit.fresh()
        make()
        finds.add(make.__name__, 0.22, dark=0.75, keep=HOW_MUCH["finds"])
    finds.write()

    scenery = Box("scenery")
    for name, ours_ in ROOMS.items():
        kit.fresh()
        rooms.ROOMS[name]()
        if name != "train":
            crop(bpy, EDGE)
        scenery.add(ours_, 0.7, dark=0.8, keep=HOW_MUCH["rooms"])
    for name, ours_ in WALLS.items():
        kit.fresh()
        getattr(walls, name)()
        scenery.add(ours_, 0.25, dark=0.7, keep=HOW_MUCH["walls"])
    scenery.write()

    held = Box("tools")
    for n, name in enumerate(TOOLS):
        kit.fresh()
        tools.drill(int(name[-1])) if name.startswith("drill") else getattr(tools, name)()
        held.add(f"tool{n}", 0.25, keep=HOW_MUCH["tools"])
    held.write()


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]).resolve())
