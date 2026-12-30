"""A machine: the cabinet, the picture behind the pins, the bed and the chute. Everything that never moves.

All six are nearly the same shape. `wear()` says which one is being built: see looks.py.
"""
import math

from kit import *
import backdrops
import haunted
from looks import LOOKS

# The glass leans back like an old display case, so its frame faces the player.
LEAN_FOOT, LEAN_HEAD = (-0.5, 10.95), (8.95, 0.5)
FRAME = 0.52


look = dict(LOOKS["falls"])
SCENES = {**vars(backdrops), "haunted": haunted.haunted}


def wear(name):
    """Builds the machine called `name` from now on."""
    look.clear()
    look.update(LOOKS[name])


def _lean():
    dy, dz = LEAN_HEAD[0] - LEAN_FOOT[0], LEAN_HEAD[1] - LEAN_FOOT[1]
    long = math.hypot(dy, dz)
    return dy / long, dz / long, long


def glass(a, b, out):
    """The leaning front: a across, b up the slope, out towards the player."""
    uy, uz, _ = _lean()
    return a, LEAN_FOOT[0] + b * uy - out * uz, LEAN_FOOT[1] + b * uz + out * uy


def build(shelf=True):
    _frame()
    _board()
    _bed()
    _sides()
    _chute()
    lights()
    if shelf:
        build_shelf(0.6)


def _frame():
    _, _, long = _lean()
    gloss = paint("Frame", look["frame"], 0.28, coat=1.0)
    gold = paint("Brass", "#E9B64A", 0.18, metal=1.0)
    half = WIDTH / 2 - 0.05
    inner = rounded(-half, 0, half, long, 0.7, 12)
    outer = rounded(-half - FRAME, -FRAME - 0.55, half + FRAME, long + FRAME, 1.1, 14)
    slab("Frame", outer, 0.7, lambda a, b, o: glass(a, b, o - 0.2), gloss, bevel=0.14, holes=[list(reversed(inner))], steps=5)
    trim_in = rounded(-half + 0.02, 0.02, half - 0.02, long - 0.02, 0.68, 12)
    trim_out = rounded(-half - 0.1, -0.1, half + 0.1, long + 0.1, 0.8, 12)
    slab("Trim", trim_out, 0.16, lambda a, b, o: glass(a, b, o + 0.42), gold, bevel=0.05, holes=[list(reversed(trim_in))])
    for i, (a, b) in enumerate(bulbs()):
        rod(f"Socket{i}", glass(a, b, 0.44), glass(a, b, 0.54), 0.14, gold, bevel=0.03)
    # Seaside stripes, above and below.
    pink, paper = paint("Stripe", look["stripe"], 0.4, coat=0.6), paint("StripePaper", look["paper"], 0.4, coat=0.6)
    for i in range(-15, 16):
        x, colour = i * 1.1, pink if i % 2 else paper
        ends = [(-22, -FRAME)] if abs(x) < 5.4 else [(-22, long + 14)]
        for low, high in ends + ([(long + 0.4, long + 14)] if abs(x) < 5.4 else []):
            stripe = [(x - 0.55, low), (x + 0.55, low), (x + 0.55, high), (x - 0.55, high)]
            slab(f"Stripe{i}{low:.0f}", stripe, 0.12, lambda a, b, o: glass(a, b, o - 0.7), colour, bevel=0.03)


def bulbs():
    """Where the bulbs sit round the frame, as points on the glass: up the left, over the top and down the right."""
    _, _, long = _lean()
    side, top = WIDTH / 2 + FRAME / 2, long + FRAME / 2 + 0.05
    up = [(-side, 0.55 + i * (top - 1.35) / 12) for i in range(13)]
    over = [(-side + 0.78 + i * (2 * side - 1.56) / 11, top) for i in range(12)]
    return up + over + [(-a, b) for a, b in reversed(up)]


def _board():
    SCENES[look["scene"]]()
    # The ramp the coins slide down: the beach, a road or the moon.
    slope = math.hypot(-BOARD_Z, RAMP_TOP - RAMP_FOOT)
    uy, uz = (RAMP_TOP - RAMP_FOOT) / slope, BOARD_Z / slope
    shore = lambda a, b, o: (a, RAMP_FOOT + b * uy - o * uz, b * uz + o * uy)
    slab("Ramp", [(-5, 0), (5, 0), (5, slope), (-5, slope)], 0.1, lambda a, b, o: shore(a, b, o - 0.1), paint("Ramp", look["ramp"], 0.5, coat=0.25, bump=0.25, bump_scale=9))
    brass = paint("Brass", "#E9B64A", 0.18, metal=1.0)
    # Space Race has no pins: nothing up there to fall off.
    for i, (x, y) in enumerate(pins() if look.get("pins", True) else ()):
        rod(f"Pin{i}", (x, y, -1.0), (x, y, -0.16), 0.05, brass)
        ball(f"PinHead{i}", (x, y, -0.15), 0.135, brass)
    # The wiper: the wall that holds the coins still. It carries the house rules.
    box("Wiper", (-5, SHELF_TOP + 0.03, -0.35), (5, RAMP_FOOT - 0.01, 0.0), paint("Sign", look["sign"], 0.45, coat=0.25), 0.03)
    box("WiperTrim", (-5, RAMP_FOOT - 0.1, -0.02), (5, RAMP_FOOT + 0.02, 0.05), brass, 0.03)
    if look["scene"] == "haunted":
        _rail(brass)
    words("Rules", look["rules"], 0.62 if len(look["rules"]) < 29 else 0.54, facing(0.0), paint("Cream", PAPER, 0.4), 0.04, middle=(0, 2.12), spacing=1.05)


def _rail(brass):
    """What the little train runs along. It hangs on by its far wheels, so the coins can fall past in front."""
    iron = paint("RailIron", "#3A3550", 0.35, metal=1.0)
    rod("Rail", (-5, 1.86, 0.06), (5, 1.86, 0.06), 0.06, brass, 12)
    for i in range(26):
        box(f"Sleeper{i}", (-4.98 + i * 0.4, 1.7, 0.0), (-4.86 + i * 0.4, 1.8, 0.05), iron, 0.01)


def _bed():
    box("Bed", (-5, -0.5, -1), (5, 0, BED_END - 0.12), brushed("BedSteel", look["bed"], 0.3, "y", 0.55))
    rod("Lip", (-5, -0.13, BED_END - 0.13), (5, -0.13, BED_END - 0.13), 0.13, paint("Brass", "#E9B64A", 0.18, metal=1.0), 24)
    box("LipFace", (-5, -0.62, BED_END - 0.2), (5, -0.14, BED_END - 0.04), paint("Frame", look["frame"], 0.28, coat=1.0), 0.03)


def _sides():
    wall = paint("Wall", look["wall"], 0.25, coat=1.0)
    brass = paint("Brass", "#E9B64A", 0.18, metal=1.0)
    uy, uz, long = _lean()
    foot, head = (LEAN_FOOT[1] - 0.1, LEAN_FOOT[0]), (LEAN_HEAD[1] - 0.1, LEAN_HEAD[0])
    slot = BED_END - SLOT
    for side in (-1, 1):
        # Board coordinates run along z, then up y.
        place = lambda a, b, o, s=side: (s * (5 + o), b, a)
        flipped = [(-2.6, head[1]), (head[0], head[1]), (foot[0], foot[1] - 1.5), (BED_END, foot[1] - 1.5), (BED_END, 0.92), (slot, 0.92), (slot, -0.6), (-2.6, -0.6)]
        slab(f"Side{side}", flipped, 0.3, place, wall, bevel=0.0)
        box(f"Gully{side}", (side * 5.32, -3, slot - 0.5), (side * 5.5, 1.1, BED_END + 0.3), paint("Hollow", "#1a0a12", 0.8))
        box(f"GullyFloor{side}", (side * 5.0, -0.8, slot), (side * 5.35, -0.45, BED_END), paint("Gully", look["gully"], 0.5))
        rod(f"SlotTop{side}", (side * 5.0, 0.95, slot), (side * 5.0, 0.95, BED_END), 0.045, brass, 12)
        rod(f"SlotBack{side}", (side * 5.0, -0.02, slot), (side * 5.0, 0.95, slot), 0.045, brass, 12)


def _chute():
    dark = paint("Chute", look["chute"], 0.3, coat=0.8)
    box("ChuteBack", (-5.3, -5, BED_END - 0.6), (5.3, -0.5, BED_END - 0.35), dark)
    slab("ChuteFloor", [(-5.3, 0), (5.3, 0), (5.3, 1.6), (-5.3, 1.6)], 0.1, lambda a, b, o: (a, -2.6 + o + b * 0.12, BED_END - 0.5 + b), dark)
    box("ChuteGlow", (-4.7, -0.74, BED_END - 0.3), (4.7, -0.66, BED_END - 0.16), paint("Strip", "#FFE7C0", 0.5, glow=7.0))


def lights():
    world = bpy.context.scene.world.node_tree.nodes["Background"]
    world.inputs[0].default_value, world.inputs[1].default_value = linear(look["around"]), 0.35
    lamp("Ceiling", (0, 9.2, 4.6), (0, 0, 4.4), (9.5, 3.0), 900, "#FFF1DA")
    lamp("Front", (0, 14, 17), (0, 0, 6), (14, 6), 900, "#FFEBDD")
    lamp("Left", (-9, 8, 9), (0, 1, 5), (2, 8), 260, look["left"])
    lamp("Right", (9, 8, 9), (0, 1, 5), (2, 8), 260, look["right"])
    lamp("Signs", (0, 5.0, 17), (0, 0.6, 3), (12, 2), 420, "#FFF1DA")
    lamp("Stripes", (0, 1, 26), (0, -8, 18), (14, 6), 900, "#FFF4EA")
    lamp("Board", (0, 8.6, 1.2), (0, 4.5, -1.6), (9, 0.6), 260, "#FFE2B0")


def build_shelf(forward):
    """The sliding shelf, drawn `forward` of its resting place. It is long enough to stay under the wiper at full stretch."""
    front = SHELF_DEPTH + forward
    top = box("ShelfTop", (-4.97, 1.3, front - 5.4), (4.97, SHELF_TOP, front - 0.1), brushed("ShelfSteel", look["shelf"], 0.3, "y", 0.55))
    face = box("ShelfFace", (-4.97, 0.02, front - 0.4), (4.97, 1.36, front - 0.06), paint("StripePaper", look["paper"], 0.4, coat=0.6))
    nose = rod("ShelfNose", (-4.97, SHELF_TOP - 0.1, front - 0.1), (4.97, SHELF_TOP - 0.1, front - 0.1), 0.1, paint("Brass", "#E9B64A", 0.18, metal=1.0), 24)
    stripe = paint("Stripe", look["stripe"], 0.4, coat=0.6)
    parts = [top, face, nose]
    for i in range(10):
        parts.append(box(f"ShelfStripe{i}", (-4.97 + i * 0.994, 0.02, front - 0.2), (-4.97 + i * 0.994 + 0.497, 1.36, front - 0.045), stripe))
    plate = rounded(-2.95, 0.18, 2.95, 1.22, 0.42, 10)
    parts.append(slab("ShelfPlate", plate, 0.1, facing(front - 0.06), paint("Sign", look["sign"], 0.45, coat=0.25), bevel=0.03))
    parts.append(words("ShelfName", look["name"], 0.7 if len(look["name"]) < 14 else 0.58, facing(front + 0.03), paint("Letters", look["letters"], 0.35, coat=0.8), 0.07, middle=(0, 0.69), spacing=1.04))
    return parts


def build_half(side, forward):
    """One of The Big Tuppence's two shelves: -1 is the left one. They go in and out in turn."""
    front, gap = SHELF_DEPTH + forward, 0.03
    ends = sorted((side * 4.97, side * gap))
    across = lambda y, z: ((ends[0], y, z), (ends[1], y, z))
    brass = paint("Brass", "#E9B64A", 0.18, metal=1.0)
    parts = [box(f"HalfTop{side}", *zip(*[ends, (1.3, SHELF_TOP), (front - 5.4, front - 0.1)]), brushed("ShelfSteel", look["shelf"], 0.3, "y", 0.55)),
             box(f"HalfFace{side}", *zip(*[ends, (0.02, 1.36), (front - 0.4, front - 0.06)]), paint("StripePaper", look["paper"], 0.4, coat=0.6)),
             rod(f"HalfNose{side}", *across(SHELF_TOP - 0.1, front - 0.1), 0.1, brass, 24)]
    for i in range(5):
        left = ends[0] + i * 0.994 + (0 if side < 0 else 0.46)
        parts.append(box(f"HalfStripe{side}{i}", (left, 0.02, front - 0.2), (min(left + 0.497, ends[1]), 1.36, front - 0.045), paint("Stripe", look["stripe"], 0.4, coat=0.6)))
    middle = side * 2.5
    parts.append(slab(f"HalfPlate{side}", rounded(middle - 1.95, 0.18, middle + 1.95, 1.22, 0.42, 10), 0.1, facing(front - 0.06), paint("Sign", look["sign"], 0.45, coat=0.25), bevel=0.03))
    parts.append(words(f"HalfName{side}", look["halves"][side > 0], 0.62, facing(front + 0.03), paint("Letters", look["letters"], 0.35, coat=0.8), 0.07, middle=(middle, 0.69), spacing=1.04))
    return parts


def build_guards():
    """Brass plates over the side slots, for "Block the sides"."""
    brass, screw = brushed("GuardBrass", "#E9B64A", 0.3, "y"), paint("Screw", "#8A6420", 0.3, metal=1.0)
    parts, back = [], BED_END - SLOT
    for side in (-1, 1):
        parts.append(box(f"Guard{side}", (side * 4.93, 0.0, back - 0.12), (side * 5.03, 1.02, BED_END - 0.05), brass, 0.02))
        for z in (back + 0.1, BED_END - 0.3):
            for y in (0.2, 0.82):
                parts.append(rod(f"Screw{side}{z}{y}", (side * 4.95, y, z), (side * 4.90, y, z), 0.07, screw, 12, bevel=0.01))
    return parts


def build_magnet():
    """A horseshoe magnet, taped up under the lip where nobody will look."""
    red, steel, tape = paint("MagnetRed", "#E0202B", 0.25, coat=1.0), paint("MagnetTip", "#E6EAEE", 0.2, metal=1.0), paint("Tape", "#C9CED6", 0.55)
    z, y, parts = BED_END + 0.12, -1.0, []
    ring = [(0.95 * math.cos(math.pi + i * math.pi / 24), 0.95 * math.sin(math.pi + i * math.pi / 24)) for i in range(25)]
    inner = [(0.5 * math.cos(math.tau - i * math.pi / 24), 0.5 * math.sin(math.tau - i * math.pi / 24)) for i in range(25)]
    lean = lambda a, b, o: (a, y + b * 0.75 + o * 0.66, z - b * 0.66 + o * 0.75)
    parts.append(slab("MagnetBow", ring + inner, 0.36, lean, red, bevel=0.07))
    for side in (-1, 1):
        a, b = sorted((side * 0.5, side * 0.95))
        parts.append(slab(f"MagnetTip{side}", [(a, 0), (b, 0), (b, 0.36), (a, 0.36)], 0.36, lean, steel, bevel=0.05))
        parts.append(slab(f"Tape{side}", [(side * 0.72 - 0.42, -0.04), (side * 0.72 + 0.42, -0.12), (side * 0.72 + 0.44, 0.1), (side * 0.72 - 0.4, 0.17)][::side], 0.02, lambda a, b, o: lean(a, b, o + 0.37), tape))
    return parts


def build_plank():
    """The third shelf. Dad said it wouldn't fit, and it doesn't."""
    wood, steel = _wood(), paint("Bracket", "#B9C0C8", 0.35, metal=1.0)
    tilt = 0.10
    place = lambda a, b, o: (a * math.cos(tilt) - o * math.sin(tilt), 3.35 + a * math.sin(tilt) + o * math.cos(tilt), 1.9 - b)
    parts = [slab("Plank", [(-5.5, -0.85), (5.5, -0.85), (5.5, 0.85), (-5.5, 0.85)], 0.34, place, wood, bevel=0.04)]
    for x in (-3.4, -0.4, 3.1):
        parts.append(slab(f"Strap{x}", [(x - 0.22, -0.93), (x + 0.22, -0.93), (x + 0.22, 0.86), (x - 0.22, 0.86)], 0.03, lambda a, b, o: place(a, b, o + 0.34), paint("Tape", "#C9CED6", 0.55)))
        parts.append(slab(f"StrapFront{x}", [(x - 0.22, 0.0), (x + 0.22, 0.0), (x + 0.22, 0.36), (x - 0.22, 0.36)], 0.03, lambda a, b, o: place(a, -0.86 - o, b), paint("Tape", "#C9CED6", 0.55)))
    for x in (-4.6, -2.1, 1.4, 4.5):
        parts.append(rod(f"Nail{x}", place(x, -0.4, 0.33), place(x + 0.05, -0.4, 0.5), 0.09, steel, 12, bevel=0.01))
    return parts


def _wood():
    material = paint("Wood", "#C98B4E", 0.55)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    where, stretch, noise, ramp = (nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeValToRGB"))
    stretch.inputs["Scale"].default_value = (0.35, 5.0, 5.0)
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value, noise.inputs["Distortion"].default_value = 2.2, 8, 1.4
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.34, linear("#7A4A22")
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.66, linear("#E0A766")
    links.new(where.outputs["Object"], stretch.inputs["Vector"])
    links.new(stretch.outputs["Vector"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], ramp.inputs[0])
    links.new(ramp.outputs[0], surface.inputs["Base Color"])
    return material


def build_sign():
    """A bit of cardboard on a string."""
    card, ink = paint("Cardboard", "#D9AE78", 0.8, bump=0.2, bump_scale=8), paint("Marker", "#2A1410", 0.6)
    tilt = -0.07
    middle = _lean()[2] * 0.66
    place = lambda a, b, o: glass(a * math.cos(tilt) - b * math.sin(tilt), middle + a * math.sin(tilt) + b * math.cos(tilt), o + 0.1)
    parts = [slab("Card", [(-2.75, -0.95), (2.8, -1.0), (2.72, 0.98), (-2.8, 0.92)], 0.08, place, card, bevel=0.015)]
    parts.append(words("SignTop", "OUT OF", 1.05, lambda a, b, o: place(a, b, o + 0.08), ink, 0.02, bevel=0.004, middle=(0, 0.44)))
    parts.append(words("SignFoot", "ORDER", 1.2, lambda a, b, o: place(a, b, o + 0.08), ink, 0.02, bevel=0.004, middle=(0, -0.40)))
    for side in (-1, 1):
        parts.append(rod(f"String{side}", place(side * 2.3, 0.85, 0.06), glass(side * 1.1, _lean()[2] + 0.1, 0.2), 0.022, paint("String", "#F2E6D0", 0.8), 6))
    return [p for p in parts if p]
