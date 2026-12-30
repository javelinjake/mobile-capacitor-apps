"""The things each machine's own way of playing needs, as shapes: the chest, the stars and the ghost train.
And what moves on the two side stalls: tins, their shelf, bags to throw, the hook and what it hooks.

models.py writes them out: python models.py shapes chest star engine carriage
Each returns its pieces by part, the same as the prizes. The colours are in game/look/looks.gd.
"""
from kit import *

BODY, SECOND, BLACK, GLINT, THIRD, FOURTH = range(6)
# The chest's size in the game, and how long a carriage is and how much of it is open. See tuning.gd and train.gd.
CHEST = (2.1, 1.1, 1.4)
LONG, OPENING, DEEP = 1.9, 1.72, 0.44


def egg(name, middle, size, turn=0.0, roll=0.0):
    build = bmesh.new()
    bmesh.ops.create_uvsphere(build, u_segments=32, v_segments=20, radius=1.0)
    x, y, z = size
    spin = Matrix.Translation(at(*middle)) @ Matrix.Rotation(turn, 4, "X") @ Matrix.Rotation(roll, 4, "Y") @ Matrix.Diagonal((x, z, y, 1))
    bmesh.ops.transform(build, matrix=spin, verts=build.verts)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return keep(mesh, name, _any(), smooth=True)


def _any():
    return paint("Plain", "#FFC928", 0.3)


def chest():
    """Planks, brass bands and a round lid. The lock's been done with a kebab skewer before."""
    wide, tall, deep = (c / 2 for c in CHEST)
    seam, plain_paint = 0.12, _any()
    end_on = lambda a, b, o: (o, b, a)

    def lid(grow, steps=14):
        return [(-(deep + grow) * math.cos(math.pi * i / steps), seam + (tall - seam + grow) * math.sin(math.pi * i / steps)) for i in range(steps + 1)]

    across = lambda low, high: (lambda a, b, o: end_on(a, b, low + o * (high - low)))
    planks, bands = [], []
    for i in range(3):
        low = -tall + i * (tall + seam) / 3
        planks.append(box(f"Plank{i}", (-wide, low + 0.012, -deep), (wide, low + (tall + seam) / 3 - 0.012, deep), plain_paint, 0.03))
    top = [slab("Lid", lid(-0.02), CHEST[0] - 0.04, lambda a, b, o: (o - wide + 0.02, b, -a), plain_paint, bevel=0.03)]
    for i, x in enumerate((-wide + 0.13, 0.0, wide - 0.13)):
        half = 0.13
        bands.append(slab(f"BandLid{i}", lid(0.028), half * 2, lambda a, b, o, x=x: (x - half + o, b, -a), plain_paint, bevel=0.02))
        bands.append(box(f"Band{i}", (x - half, -tall - 0.005, -deep - 0.028), (x + half, seam, deep + 0.028), plain_paint, 0.02))
    bands.append(box("Seam", (-wide - 0.02, seam - 0.055, -deep - 0.035), (wide + 0.02, seam + 0.055, deep + 0.035), plain_paint, 0.02))
    lock = [slab("Lock", rounded(-0.2, seam - 0.3, 0.2, seam + 0.16, 0.12, 6), 0.09, facing(deep + 0.02), plain_paint, bevel=0.025)]
    hole = [ball("Keyhole", (0, seam - 0.03, deep + 0.10), 0.05, plain_paint, 8), box("KeyholeFoot", (-0.022, seam - 0.18, deep + 0.09), (0.022, seam - 0.04, deep + 0.118), plain_paint)]
    studs = [ball(f"Stud{x}{y}", (x, y, deep + 0.03), 0.045, plain_paint, 6) for x in (-wide + 0.13, wide - 0.13) for y in (-0.4, -0.12)]
    return {BODY: planks, SECOND: bands + studs, BLACK: hole, THIRD: top, FOURTH: lock}


def star():
    """A fat, puffy one, facing you."""
    build = bmesh.new()
    points = 10
    ring = lambda r, z, grow: [build.verts.new(at((r if i % 2 == 0 else r * 0.40) * grow * math.sin(math.tau * i / points), (r if i % 2 == 0 else r * 0.40) * grow * math.cos(math.tau * i / points), z)) for i in range(points)]
    front, back = build.verts.new(at(0, 0, 0.34)), build.verts.new(at(0, 0, -0.34))
    rings = [ring(0.74, 0.0, 1.0)]
    for i in range(points):
        a, b = rings[0][i], rings[0][(i + 1) % points]
        build.faces.new([front, b, a])
        build.faces.new([back, a, b])
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new("Star")
    build.to_mesh(mesh)
    build.free()
    thing = keep(mesh, "Star", _any(), smooth=True)
    puff = thing.modifiers.new("Puff", "SUBSURF")
    puff.levels = puff.render_levels = 2
    puff.subdivision_type = "CATMULL_CLARK"
    grown = thing.modifiers.new("Grow", "DISPLACE")
    grown.strength, grown.mid_level = 0.05, 0.0
    return {BODY: [thing]}


def _wheels(places, big):
    tyres, hubs = [], []
    for x in places:
        tyres.append(rod(f"Tyre{x}", (x, -0.42 + big, DEEP - 0.06), (x, -0.42 + big, DEEP + 0.05), big, _any(), 24, bevel=0.02))
        hubs.append(rod(f"Hub{x}", (x, -0.42 + big, DEEP + 0.03), (x, -0.42 + big, DEEP + 0.09), big * 0.45, _any(), 16, bevel=0.012))
    return tyres, hubs


def engine():
    """It runs from left to right, so its nose is at the right. Whoever's driving is in the cab."""
    plain_paint = _any()
    boiler = [rod("Boiler", (-0.42, 0.12, 0), (0.66, 0.12, 0), 0.35, plain_paint, 36, bevel=0.03),
              box("Frame", (-0.92, -0.32, -DEEP + 0.04), (0.8, -0.12, DEEP - 0.04), plain_paint, 0.03)]
    cab = [box("CabFront", (-0.92, -0.2, DEEP - 0.12), (-0.36, 0.34, DEEP - 0.04), plain_paint, 0.03), box("CabBack", (-0.92, -0.2, -DEEP + 0.04), (-0.36, 0.34, -DEEP + 0.12), plain_paint, 0.03),
           box("CabEnd", (-0.92, -0.2, -DEEP + 0.04), (-0.84, 0.34, DEEP - 0.04), plain_paint, 0.03)]
    trims = [rod(f"Ring{x}", (x - 0.035, 0.12, 0), (x + 0.035, 0.12, 0), 0.372, plain_paint, 36, bevel=0.01) for x in (-0.2, 0.18, 0.6)]
    turned = lambda x, z=0.0: (lambda r, y, a: (x + r * math.cos(a), y, z + r * math.sin(a)))
    chimney = lathe("Chimney", [(0.0, 0.4), (0.13, 0.4), (0.12, 0.62), (0.2, 0.84), (0.21, 0.92), (0.15, 0.92), (0.1, 0.8), (0.0, 0.78)], turned(0.42), plain_paint, 28)
    dome = lathe("Dome", [(0.15, 0.42), (0.15, 0.52), (0.12, 0.6), (0.06, 0.64), (0.0, 0.65)], turned(0.0), plain_paint, 24)
    lamp_shape = rod("Lamp", (0.62, 0.3, 0.0), (0.84, 0.3, 0.0), 0.14, plain_paint, 24, bevel=0.03)
    nose = slab("Scoop", [(0.78, -0.12), (1.08, -0.42), (0.7, -0.42)][::-1], DEEP * 1.6, lambda a, b, o: (a, b, -DEEP * 0.8 + o), plain_paint, bevel=0.02)
    tyres, hubs = _wheels((-0.6, -0.08, 0.42), 0.19)
    # Keith again. He's got a licence for it.
    driver = [egg("Driver", (-0.63, 0.5, 0.02), (0.235, 0.33, 0.24)), egg("DriverArm", (-0.42, 0.42, 0.24), (0.15, 0.07, 0.08))]
    holes = [egg(f"DriverEye{z}", (-0.63 + x, 0.62, 0.225 + 0.02 * z), (0.034, 0.055, 0.03)) for z, x in ((0, -0.02), (1, 0.105))]
    return {BODY: boiler + cab, SECOND: trims + [dome, nose] + hubs, BLACK: tyres + holes, THIRD: driver, FOURTH: [chimney, lamp_shape]}


def carriage():
    """A tub with no lid, so whatever falls in stays in."""
    plain_paint, half, wall = _any(), LONG / 2 - 0.07, 0.07
    low, high = -0.3, 0.2
    tub = [box("Floor", (-half, low, -DEEP), (half, low + 0.08, DEEP), plain_paint, 0.02), box("Front", (-half, low, DEEP - wall), (half, high, DEEP), plain_paint, 0.02),
           box("Back", (-half, low, -DEEP), (half, high + 0.14, -DEEP + wall), plain_paint, 0.02)]
    tub += [box(f"End{s}", (min(s * half, s * (half - wall)), low, -DEEP), (max(s * half, s * (half - wall)), high + 0.05, DEEP), plain_paint, 0.02) for s in (-1, 1)]
    rim = [box("RimFront", (-half - 0.02, high - 0.03, DEEP - wall - 0.02), (half + 0.02, high + 0.045, DEEP + 0.03), plain_paint, 0.02), box("RimBack", (-half - 0.02, high + 0.12, -DEEP - 0.02), (half + 0.02, high + 0.18, -DEEP + wall + 0.02), plain_paint, 0.02)]
    rim += [box(f"RimEnd{s}", (min(s * (half + 0.03), s * (half - wall - 0.02)), high + 0.03, -DEEP), (max(s * (half + 0.03), s * (half - wall - 0.02)), high + 0.09, DEEP), plain_paint, 0.02) for s in (-1, 1)]
    teeth = [slab(f"Tooth{i}", [(-half + 0.16 + i * 0.24, high - 0.03), (-half + 0.28 + i * 0.24, high - 0.24), (-half + 0.40 + i * 0.24, high - 0.03)][::-1], 0.035, facing(DEEP - 0.005), plain_paint, bevel=0.006) for i in range(6)]
    tyres, hubs = _wheels((-0.5, 0.5), 0.16)
    hook = [rod("Hook", (half, -0.22, 0.2), (half + 0.14, -0.22, 0.2), 0.045, plain_paint, 10)]
    return {BODY: tub, SECOND: rim + hubs, BLACK: tyres + hook, THIRD: teeth}


def tin():
    """A bean tin with the label still on. No beans."""
    plain_paint = _any()
    turned = lambda r, y, a: (r * math.cos(a), y, r * math.sin(a))
    label = lathe("Label", [(0.5, -0.5), (0.5, 0.5)], turned, plain_paint, 36)
    band = [lathe(f"Band{i}", [(0.503, low), (0.508, low + 0.01), (0.508, high - 0.01), (0.503, high)], turned, plain_paint, 36) for i, (low, high) in enumerate(((-0.16, 0.22),))]
    ribs = lambda low, high: [(0.5, low), (0.535, low + 0.02), (0.535, low + 0.05), (0.51, low + 0.07), (0.53, low + 0.09), (0.51, high)]
    ends = [lathe("Top", [(0.5, 0.48), (0.51, 0.5), (0.53, 0.56), (0.51, 0.6), (0.54, 0.63), (0.54, 0.67), (0.5, 0.67), (0.49, 0.6), (0.0, 0.6)], turned, plain_paint, 36),
            lathe("Foot", [(0.0, -0.6), (0.49, -0.6), (0.5, -0.67), (0.54, -0.67), (0.54, -0.63), (0.51, -0.6), (0.53, -0.56), (0.51, -0.5), (0.5, -0.48)], turned, plain_paint, 36)]
    return {BODY: [label], SECOND: band, THIRD: ends}


def tin_shelf():
    """What the tins stand on. It runs along the rail behind it."""
    plain_paint = _any()
    board = [box("Board", (-3.3, -0.3, -0.85), (3.3, 0.0, 0.85), plain_paint, 0.05)]
    trim = [box("Trim", (-3.36, -0.52, 0.72), (3.36, -0.06, 0.92), plain_paint, 0.05)]
    knobs = [ball(f"Knob{x}", (x, -0.29, 0.95), 0.12, plain_paint, 10) for x in (-2.8, -1.4, 0, 1.4, 2.8)]
    return {BODY: board, SECOND: trim, FOURTH: knobs}


def bag():
    """Two handfuls of dried peas in a sock."""
    return {BODY: [egg("Bag", (0, 0, 0), (0.5, 0.42, 0.5))], SECOND: [tube("Seam", [(0.505 * math.cos(math.tau * i / 40), 0.0, 0.505 * math.sin(math.tau * i / 40)) for i in range(41)], 0.03, _any())]}


def hoop():
    """The ring on a duck's head that you're after."""
    return {FOURTH: [tube("Hoop", [(0.25 * math.cos(math.tau * i / 28), 0.25 + 0.25 * math.sin(math.tau * i / 28), 0) for i in range(29)], 0.045, _any())]}


def hook():
    """The hook on the end of the line. Where the line joins is the middle."""
    bend = [(0.0, 0.0, 0.0), (0.0, -0.42, 0.0)] + [(0.2 - 0.2 * math.cos(math.pi * i / 12), -0.42 - 0.2 * math.sin(math.pi * i / 12), 0.0) for i in range(1, 13)] + [(0.4, -0.3, 0.0)]
    return {THIRD: [tube("Hook", bend, 0.05, _any())], SECOND: [ball("Weight", (0, 0.05, 0), 0.13, _any(), 14)]}


SHAPES = {"chest": chest, "star": star, "engine": engine, "carriage": carriage, "tin": tin, "tin_shelf": tin_shelf, "bag": bag, "hoop": hoop, "hook": hook}
