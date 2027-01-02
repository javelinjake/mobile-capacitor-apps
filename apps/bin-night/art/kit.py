"""Everything in the gardens, made the size each garden needs it. python kit.py [kind ...]

Roofs belong to the houses, so they're in houses.py.
"""
import sys
from multiprocessing import Pool

import kit_big
import kit_small
import places
from shapes import save

SMALL = {"crate", "butt", "planter", "step", "logs", "kennel", "pallet", "mixer", "table", "speaker", "barbecue", "sofa", "bale", "rock", "stone", "bath"}
BIG = {"shed", "playhouse", "greenhouse", "skip", "car", "tub", "coop", "fence", "plank", "trampoline", "birdtable", "gazebo", "pergola", "parasol", "bridge"}
TINY = {"trampoline": 0.25, "stone": 0.2}
GREENS = ("#3d7a55", "#3a5f94", "#5b5f6e")


def planter_full(wide, high):
    t = kit_small.planter(wide, high)
    many = max(2, round(wide / 0.42))
    for k in range(many):
        x = ((k + 0.5) / many - 0.5) * wide * 0.86
        for z in (-0.16, 0.16):
            for skin, shape in kit_small.plant(k * 2 + (z > 0), ("#4f8a5d", "#6a9a66", "#7c6a9a")[k % 3], 0.26, 9, 0.6).bits:
                t.add(shape, skin, x, high - 0.05, z - 0.06)
    return t


def one(job):
    kind, name, wide, high = job
    if kind == "bin":
        return [(f"bin_{k}", kit_small.bin_body(wide, high, tone).done(0.5, 0.2)) for k, tone in enumerate(GREENS)] + [(f"lid_{k}", kit_small.bin_lid(wide, tone).done(0.15, floor=False)) for k, tone in enumerate(GREENS)]
    if kind == "planter":
        made = planter_full(wide, high)
    elif kind in SMALL:
        made = getattr(kit_small, kind)(wide, high)
    else:
        made = getattr(kit_big, kind)(wide, high)
    done = [(name, made.done(0.5, 0.35 if kind in ("shed", "table", "step", "tub", "gazebo") else None, 48, dark=0.14))]
    if kind == "trampoline":
        done.append((name + "_mat", kit_big.mat(wide, high).done(0.2, floor=False)))
    return done


def jobs():
    wanted = {}
    for place in places.every():
        for kind, name, _, wide, high, _ in places.things(place):
            if kind == "bin":
                name = "bin"
            if kind not in ("roof", "brick"):
                wanted[name] = (kind, name, wide, high)
    return list(wanted.values())


if __name__ == "__main__":
    todo = [job for job in jobs() if not sys.argv[1:] or job[0] in sys.argv[1:]]
    with Pool(4) as pool:
        made = [pair for pairs in pool.map(one, todo, 1) for pair in pairs]
    made.append(("side_fence", kit_big.fence(5.4, 1.75).done(0.4)))
    made.append(("chicken_box", kit_small.chicken_box().done(0.2, floor=False)))
    by_kind = {}
    for name, shape in made:
        by_kind.setdefault(name.split("_")[0], []).append(sum(len(s.faces) for s in shape.values()))
    print({kind: max(counts) for kind, counts in by_kind.items()})
    save("kit", dict(made))
