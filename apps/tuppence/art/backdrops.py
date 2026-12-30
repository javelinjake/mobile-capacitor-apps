"""The pictures behind the pins, one for each machine. Each is a little stage set about two and a half units deep."""
import math
import random

from kit import *

BACK = -2.6


def sky(stops, glow=0.55, rough=0.6):
    """The board at the back, shaded from the bottom up."""
    material = bpy.data.materials.new("SkyShade")
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    where, split, ramp = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeSeparateXYZ"), nodes.new("ShaderNodeValToRGB")
    links.new(where.outputs["Generated"], split.inputs[0])
    links.new(split.outputs["Z"], ramp.inputs[0])
    links.new(ramp.outputs[0], surface.inputs["Base Color"])
    links.new(ramp.outputs[0], surface.inputs["Emission Color"])
    surface.inputs["Emission Strength"].default_value, surface.inputs["Roughness"].default_value = glow, rough
    ends = ramp.color_ramp.elements
    ends[0].position, ends[0].color = stops[0][0], linear(stops[0][1])
    ends[1].position, ends[1].color = stops[-1][0], linear(stops[-1][1])
    for place, colour in stops[1:-1]:
        ends.new(place).color = linear(colour)
    box("Sky", (-6.5, 0.5, BACK), (6.5, 9.6, BACK + 0.1), material)


def disc(name, middle, radius, z, material, depth=0.06, squash=1.0, bevel=0.0):
    ring = [(middle[0] + radius * math.cos(i * math.tau / 48), middle[1] + radius * squash * math.sin(i * math.tau / 48)) for i in range(48)]
    return slab(name, ring, depth, facing(z), material, bevel=bevel)


def wave(name, y, z, high, wide, shift, colour, foam):
    outline = [(-6.2, 1.8)]
    steps = 160
    for i in range(steps + 1):
        x = -6.2 + 12.4 * i / steps
        outline.append((x, y + high * (abs(math.sin((x + shift) * math.pi / wide)) ** 0.7)))
    outline.append((6.2, 1.8))
    body = [(a, b - 0.09) if 0 < i < len(outline) - 1 else (a, b) for i, (a, b) in enumerate(outline)]
    slab(name + "Foam", outline, 0.07, facing(z), foam, bevel=0.015)
    slab(name, body, 0.12, facing(z + 0.01), colour, bevel=0.02)


def sea(colours, foam_colour, high=1.0):
    foam = paint("Foam", foam_colour, 0.45, coat=0.4)
    wave("SeaFar", 3.62, -1.55, 0.2 * high, 0.95, 0.2, paint("SeaFar", colours[0], 0.35, coat=0.6), foam)
    wave("SeaMid", 3.34, -1.2, 0.24 * high, 1.2, 0.7, paint("SeaMid", colours[1], 0.35, coat=0.6), foam)
    wave("SeaNear", 3.02, -0.86, 0.28 * high, 1.45, 0.1, paint("SeaNear", colours[2], 0.4, coat=0.4), foam)


def strings(colours, wire="#0E4450"):
    """Two strings of bulbs along the front."""
    dark = paint("Wire", wire, 0.5)
    glows = [paint(f"Bulb{i}", colour, 0.4, glow=9.0) for i, colour in enumerate(colours)]
    for string, (y, sag, loops) in enumerate(((8.05, 0.75, 3), (7.7, 0.55, 2))):
        last = None
        for i in range(29):
            t = i / 28
            spot = (-5.2 + 10.4 * t, y - sag * abs(math.sin(t * math.pi * loops)), -1.0 - string * 0.35)
            if last:
                rod(f"Wire{string}{i}", last, spot, 0.012, dark, sides=6)
            if i % 2:
                ball(f"String{string}{i}", (spot[0], spot[1] - 0.08, spot[2]), 0.07, glows[(i // 2 + string) % len(glows)], 8)
            last = spot


def pier():
    """Penny Falls: dusk on the pier, with the sun just going."""
    dusk = ((0.30, "#F7A08B"), (0.42, "#D8768A"), (0.55, "#3E8E9B"), (0.75, "#17606C"), (1.0, "#0C3B4A"))
    sky(dusk)
    disc("Sun", (3.1, 4.15), 0.85, -2.45, paint("Sun", "#FFE9A0", 0.5, glow=2.2))
    sea(("#2F7FA8", "#4BA9D2", "#5FBCE4"), "#F4FCFF")
    near, far = paint("PierNear", "#0E4450", 0.5), paint("PierFar", "#1C6673", 0.5)
    lit = paint("Window", "#FFD27A", 0.5, glow=3.2)
    deck = 4.35
    box("Deck", (-6.4, deck - 0.14, -2.1), (1.55, deck, -1.85), near, 0.02)
    box("DeckEdge", (-6.4, deck - 0.34, -2.05), (1.55, deck - 0.24, -1.9), far, 0.02)
    for i in range(8):
        x = -6.0 + i * 1.02
        rod(f"Leg{i}", (x, 2.8, -1.97), (x, deck - 0.1, -1.97), 0.07, near)
        if i < 7:
            rod(f"BraceA{i}", (x, 3.5, -1.97), (x + 1.02, deck - 0.2, -1.97), 0.035, far)
            rod(f"BraceB{i}", (x + 1.02, 3.5, -1.97), (x, deck - 0.2, -1.97), 0.035, far)
    rail = deck + 0.42
    box("Rail", (-6.4, rail - 0.05, -1.9), (1.5, rail, -1.85), far, 0.01)
    for i in range(27):
        rod(f"Post{i}", (-6.3 + i * 0.3, deck, -1.87), (-6.3 + i * 0.3, rail, -1.87), 0.018, far, sides=8)
    # The pavilion at the end of the pier, with its dome and its flag.
    left, right, eaves = -3.5, 0.3, deck + 1.35
    middle = (left + right) / 2
    pavilion, trim = paint("Pavilion", "#1E7683", 0.45), paint("PavilionTrim", "#62C2C6", 0.4)
    box("Hall", (left, deck, -2.35), (right, eaves, -2.05), pavilion, 0.02)
    roof = [(left - 0.35, eaves), (right + 0.35, eaves), (right - 0.35, eaves + 0.75), (left + 0.35, eaves + 0.75)]
    slab("Roof", roof, 0.36, facing(-2.35), near, bevel=0.03)
    dome = [(middle + 0.85 * math.cos(i * math.pi / 24), eaves + 0.72 + 0.85 * math.sin(i * math.pi / 24) ** 0.85) for i in range(25)]
    slab("Dome", dome, 0.3, facing(-2.32), near, bevel=0.05)
    rod("Pole", (middle, eaves + 1.4, -2.2), (middle, eaves + 2.35, -2.2), 0.03, trim)
    slab("Flag", [(middle + 0.03, eaves + 2.32), (middle + 0.62, eaves + 2.14), (middle + 0.03, eaves + 1.94)], 0.04, facing(-2.22), paint("FlagRed", "#FF5C7E", 0.5, glow=0.4))
    for i in range(6):
        x = left + 0.42 + i * (right - left - 0.84) / 5
        arch = [(x - 0.17, deck + 0.3), (x + 0.17, deck + 0.3), (x + 0.17, deck + 0.85)] + [(x + 0.17 * math.cos(j * math.pi / 10), deck + 0.85 + 0.17 * math.sin(j * math.pi / 10)) for j in range(1, 10)] + [(x - 0.17, deck + 0.85)]
        slab(f"Window{i}", arch, 0.04, facing(-2.05), lit)
    bulb = paint("Bulb", "#FFDF94", 0.4, glow=9.0)
    for i in range(17):
        x = left - 0.35 + i * (right - left + 0.7) / 16
        ball(f"Eaves{i}", (x, eaves - 0.02, -1.93), 0.055, bulb, 6)
    strings(("#FFDF94",))


def mile():
    """Golden Mile: the front at night, with every light on and a tram going past."""
    sky(((0.28, "#FF7FB0"), (0.42, "#B0408F"), (0.58, "#6A35B4"), (0.8, "#36207A"), (1.0, "#180E45")))
    dark, far = paint("Iron", "#2A1A60", 0.4, coat=0.4), paint("FarTown", "#4A2C8E", 0.5)
    bright = [paint(f"Lamp{c}", c, 0.4, glow=8.0) for c in ("#FFD84A", "#FF6FB0", "#6FE8FF", "#FFF0C0")]
    window = paint("Window", "#FFD27A", 0.5, glow=3.0)
    _tower(1.75, dark, bright)
    _wheel((-2.9, 5.5), 1.6, dark, bright)
    # The town behind, all of it still open.
    heights = (1.15, 0.8, 1.35, 0.95, 1.2, 0.75, 1.3, 1.0, 0.85, 1.25, 0.9)
    for i, high in enumerate(heights):
        left = -5.6 + i * 1.03
        box(f"House{i}", (left, 3.0, -1.95), (left + 0.98, 3.35 + high, -1.7), far, 0.02)
        for row in range(2):
            for column in range(3):
                if (i * 7 + row * 3 + column * 5) % 4:
                    x, y = left + 0.17 + column * 0.27, 3.95 + row * 0.34
                    if y + 0.2 < 3.3 + high:
                        box(f"Pane{i}{row}{column}", (x, y, -1.7), (x + 0.13, y + 0.2, -1.68), window)
    for text, spot, colour in (("BINGO", (0.55, 5.35), "#FF4FA0"), ("CHIPS", (3.95, 5.2), "#FFC21E")):
        x, y = spot
        box(f"Board{text}", (x - 1.0, y - 0.36, -1.72), (x + 1.0, y + 0.36, -1.6), dark, 0.06)
        words(f"Neon{text}", text, 1.05, facing(-1.6), paint(f"Neon{text}", colour, 0.4, glow=1.7), 0.06, middle=(x, y), bevel=0.015)
        for side in (-1, 1):
            rod(f"BoardLeg{text}{side}", (x + side * 0.7, 4.1, -1.7), (x + side * 0.7, y - 0.3, -1.7), 0.04, dark, 8)
    _tram()
    strings(("#FFD84A", "#FF7FC0", "#7FE8FF", "#FFF4D0"), "#1C1140")


def _tower(x, dark, bright):
    foot, top, half = 3.0, 7.1, 0.98
    at_height = lambda y: half * (1 - (y - foot) / (top - foot)) ** 1.35 + 0.09
    levels = [foot + (top - foot) * t for t in (0, 0.16, 0.31, 0.45, 0.57, 0.68, 0.78, 0.87, 0.94, 1.0)]
    for i, (low, high) in enumerate(zip(levels, levels[1:])):
        a, b = at_height(low), at_height(high)
        for side in (-1, 1):
            rod(f"TowerLeg{i}{side}", (x + side * a, low, -2.25), (x + side * b, high, -2.25), 0.05, dark, 10)
            rod(f"TowerBrace{i}{side}", (x + side * a, low, -2.25), (x - side * b, high, -2.25), 0.028, dark, 8)
            for step in range(3):
                t = step / 3
                ball(f"TowerLamp{i}{side}{step}", (x + side * (a + (b - a) * t), low + (high - low) * t, -2.17), 0.055, bright[(i + step) % 2 * 3], 6)
        rod(f"TowerBar{i}", (x - b, high, -2.25), (x + b, high, -2.25), 0.03, dark, 8)
    box("TowerDeck", (x - 0.36, 6.2, -2.4), (x + 0.36, 6.34, -2.08), dark, 0.03)
    rod("TowerMast", (x, top, -2.25), (x, top + 0.55, -2.25), 0.03, dark, 8)
    ball("TowerTop", (x, top + 0.58, -2.25), 0.13, bright[1], 8)


def _wheel(middle, radius, dark, bright):
    x, y, z = *middle, -2.2
    spokes = 12
    for ring, thick in ((radius, 0.05), (radius * 0.55, 0.03)):
        for i in range(48):
            a, b = math.tau * i / 48, math.tau * (i + 1) / 48
            rod(f"Rim{ring:.1f}{i}", (x + ring * math.cos(a), y + ring * math.sin(a), z), (x + ring * math.cos(b), y + ring * math.sin(b), z), thick, dark, 8)
    for i in range(spokes):
        a = math.tau * i / spokes + 0.13
        out = (x + radius * math.cos(a), y + radius * math.sin(a), z)
        rod(f"Spoke{i}", (x, y, z), out, 0.022, dark, 6)
        for step in range(1, 5):
            t = step / 5
            ball(f"SpokeLamp{i}{step}", (x + (out[0] - x) * t, y + (out[1] - y) * t, z + 0.06), 0.045, bright[(i + step) % 3], 6)
        ball(f"RimLamp{i}", (out[0], out[1], z + 0.07), 0.075, bright[3], 8)
        cabin = paint(f"Cabin{i % 3}", ("#FF6F9C", "#FFD84A", "#58C8E8")[i % 3], 0.35, coat=0.8, glow=0.25)
        box(f"Cabin{i}", (out[0] - 0.14, out[1] - 0.32, z - 0.08), (out[0] + 0.14, out[1] - 0.06, z + 0.14), cabin, 0.05)
    ball("Hub", (x, y, z + 0.05), 0.2, bright[1], 10)
    for side in (-1, 1):
        rod(f"WheelLeg{side}", (x, y, z - 0.06), (x + side * 1.05, 3.0, z - 0.06), 0.065, dark, 10)


def _tram():
    cream, green, glass = paint("TramCream", "#FFF3D6", 0.3, coat=0.9), paint("TramGreen", "#1C8A5E", 0.3, coat=0.9), paint("TramGlass", "#FFDD8A", 0.4, glow=3.4)
    dark = paint("TramDark", "#1A1238", 0.5)
    left, right, z = -4.6, -0.9, -1.25
    box("TramSkirt", (left, 3.12, z), (right, 3.5, z + 0.42), green, 0.08)
    box("TramLow", (left, 3.46, z), (right, 3.98, z + 0.4), cream, 0.05)
    box("TramBand", (left - 0.03, 3.94, z - 0.01), (right + 0.03, 4.12, z + 0.44), green, 0.05)
    box("TramHigh", (left + 0.08, 4.08, z), (right - 0.08, 4.55, z + 0.38), cream, 0.05)
    box("TramRoof", (left + 0.02, 4.52, z - 0.02), (right - 0.02, 4.68, z + 0.42), green, 0.07)
    for row, (low, high) in enumerate(((3.56, 3.88), (4.18, 4.46))):
        for i in range(7):
            x = left + 0.26 + i * 0.46
            box(f"TramWindow{row}{i}", (x, low, z + 0.38), (x + 0.35, high, z + 0.425), glass, 0.015)
    for x in (left + 0.75, right - 0.75):
        for shift in (-0.24, 0.24):
            rod(f"TramWheel{x}{shift}", (x + shift, 3.12, z + 0.2), (x + shift, 3.12, z + 0.44), 0.17, dark, 20)
    rod("TramPole", (left + 2.0, 4.66, z + 0.2), (left + 1.35, 5.3, z + 0.2), 0.025, dark, 8)
    rod("TramLine", (-5.4, 5.3, z + 0.2), (5.4, 5.3, z + 0.2), 0.016, dark, 6)
    ball("TramLight", (right + 0.02, 3.62, z + 0.34), 0.09, paint("TramLight", "#FFFBE0", 0.3, glow=9.0), 8)
    # The sea wall, with a rail to lean on.
    box("SeaWall", (-5.6, 2.4, -0.98), (5.6, 3.05, -0.72), paint("SeaWall", "#5A3FA8", 0.5, coat=0.3), 0.04)
    rail = paint("PromRail", "#9FE8F0", 0.35, metal=0.6)
    rod("PromRail", (-5.4, 3.42, -0.85), (5.4, 3.42, -0.85), 0.035, rail, 10)
    for i in range(16):
        rod(f"PromPost{i}", (-5.25 + i * 0.7, 3.0, -0.85), (-5.25 + i * 0.7, 3.42, -0.85), 0.03, rail, 8)


def cove():
    """Treasure Cove: a hot day, an island and a ship that shouldn't be there."""
    sky(((0.28, "#D8F7EC"), (0.42, "#7FDCE4"), (0.6, "#38AACB"), (0.82, "#1878A8"), (1.0, "#0F5C86")))
    disc("Sun", (3.9, 6.95), 0.55, -2.45, paint("Sun", "#FFF6C8", 0.5, glow=3.2))
    cloud = paint("Cloud", "#FFFFFF", 0.7, glow=0.35)
    for i, (x, y, wide) in enumerate(((-4.2, 6.7, 1.2), (0.5, 7.2, 1.4), (1.9, 6.35, 0.9))):
        for j, (dx, up, half) in enumerate(((0, 0, 1.0), (0.12, 0.2, 0.6), (-0.2, -0.16, 0.7))):
            slab(f"Cloud{i}{j}", rounded(x + dx * wide - wide * half / 2, y + up - 0.12, x + dx * wide + wide * half / 2, y + up + 0.12, 0.119, 8), 0.1, facing(-2.4 + j * 0.05), cloud, bevel=0.03)
    sea(("#1C94B8", "#2FB6CE", "#5AD3DC"), "#F4FFFC", 1.15)
    _island()
    _ship()


def _island():
    sand, leaf, leaf_dark, trunk = paint("Sand", "#F4D9A0", 0.6, coat=0.2, bump=0.2, bump_scale=9), paint("Leaf", "#2FB870", 0.4, coat=0.5), paint("LeafDark", "#178A56", 0.4, coat=0.5), paint("Trunk", "#9A6638", 0.6, bump=0.3, bump_scale=14)
    hill = [(0.4 + 4.9 * i / 40, 3.1 + 1.2 * math.sin(math.pi * i / 40) ** 0.7) for i in range(41)] + [(5.3, 2.6), (0.4, 2.6)]
    slab("Island", hill[::-1], 0.5, facing(-1.98), sand, bevel=0.12)
    grass = [(1.5 + 2.6 * i / 30, 4.02 + 0.5 * math.sin(math.pi * i / 30)) for i in range(31)]
    slab("Grass", grass[::-1], 0.2, facing(-2.0), leaf_dark, bevel=0.05)
    for tree, (x, tall, lean) in enumerate(((3.75, 2.35, 0.7), (2.1, 1.75, -0.5))):
        last, z = None, -1.75
        for i in range(10):
            t = i / 9
            spot = (x + lean * t * t, 4.0 + tall * t, z)
            if last:
                rod(f"Trunk{tree}{i}", last, spot, 0.13 - 0.05 * t, trunk, 12)
            last = spot
        for i in range(8):
            way = math.pi * (i / 7) * 1.3 - 0.47
            tip = (1.15 * math.cos(way), 0.35 + 0.75 * math.sin(way))
            points = []
            for step in range(9):
                t = step / 8
                points.append((last[0] + tip[0] * t, last[1] + tip[1] * t - 0.62 * t * t))
            wide = [0.02 + 0.17 * math.sin(math.pi * min(t / 8 * 1.15, 1)) for t in range(9)]
            slab(f"Frond{tree}{i}", [(a, b + w) for (a, b), w in zip(points, wide)][::-1] + [(a, b - w * 0.5) for (a, b), w in zip(points, wide)], 0.05, facing(z - 0.1 + 0.05 * (i % 4)), leaf if i % 2 else leaf_dark, bevel=0.015)
        for i, (dx, dy) in enumerate(((-0.12, -0.1), (0.1, -0.13), (0.0, -0.2))):
            ball(f"Coconut{tree}{i}", (last[0] + dx, last[1] + dy, z + 0.12), 0.11, paint("Coconut", "#6B4022", 0.5), 10)
    # A chest somebody forgot to lock.
    wood, gold = paint("ChestWood", "#8A4A24", 0.45, coat=0.4), paint("Brass", "#E9B64A", 0.18, metal=1.0)
    box("Chest", (2.35, 3.98, -1.45), (3.35, 4.4, -1.0), wood, 0.03)
    slab("ChestLid", [(2.32, 4.62), (3.38, 4.62), (3.38, 5.02), (2.32, 5.02)], 0.12, facing(-1.5), wood, bevel=0.04)
    for x in (2.5, 3.2):
        box(f"ChestBand{x}", (x - 0.05, 3.97, -1.46), (x + 0.05, 4.42, -0.98), gold, 0.01)
    box("ChestLock", (2.77, 4.18, -1.02), (2.93, 4.4, -0.95), gold, 0.02)
    pick = random.Random(4)
    for i in range(34):
        x, z = pick.uniform(2.45, 3.25), pick.uniform(-1.42, -1.06)
        rod(f"Loot{i}", (x, 4.38 + pick.uniform(0, 0.16), z), (x + pick.uniform(-0.03, 0.03), 4.42 + pick.uniform(0, 0.16), z + 0.02), 0.085, paint("Loot", "#FFC93A", 0.2, metal=0.9, glow=0.25), 16)


def _ship():
    wood, dark, cream, black = paint("Hull", "#7A3F22", 0.4, coat=0.6), paint("HullDark", "#4E2614", 0.45, coat=0.4), paint("Sail", "#FFF6E4", 0.6, glow=0.12), paint("Jolly", "#1C1A24", 0.5)
    gold, z = paint("Brass", "#E9B64A", 0.18, metal=1.0), -2.0
    hull = [(-4.75, 5.05), (-4.35, 4.0), (-3.9, 3.4), (-1.5, 3.4), (-0.95, 4.0), (-0.55, 4.85), (-1.2, 4.62), (-3.6, 4.62), (-3.75, 5.05)]
    slab("Hull", hull, 0.5, facing(z), wood, bevel=0.1)
    slab("HullBand", [(-4.32, 4.28), (-0.88, 4.28), (-0.8, 4.42), (-4.4, 4.42)], 0.06, facing(z + 0.5), gold, bevel=0.02)
    slab("HullStripe", [(-4.1, 3.72), (-1.2, 3.72), (-1.08, 3.88), (-4.2, 3.88)], 0.05, facing(z + 0.5), dark, bevel=0.015)
    for i in range(5):
        disc(f"Port{i}", (-3.7 + i * 0.55, 4.08), 0.105, z + 0.5, paint("Port", "#FFD27A", 0.4, glow=1.8), 0.05)
    for i, (x, top) in enumerate(((-3.35, 6.95), (-1.95, 7.25))):
        rod(f"Mast{i}", (x, 4.5, z + 0.2), (x, top, z + 0.2), 0.06, dark, 12)
        for j, (low, tall, half) in enumerate(((4.95, 1.05, 0.72), (6.12, 0.66, 0.5))):
            up = low + (0.2 if i else 0)
            left = [(x - half * (1 - 0.1 * t) - 0.0, up + tall * t) for t in (0, 0.25, 0.5, 0.75, 1)]
            belly = [(x + half + 0.16 * math.sin(math.pi * t) - 0.05 * t, up + tall * t) for t in (1, 0.75, 0.5, 0.25, 0)]
            slab(f"Sail{i}{j}", (left + belly)[::-1], 0.1, facing(z + 0.24), cream, bevel=0.04)
            rod(f"Yard{i}{j}", (x - half - 0.12, up + tall, z + 0.3), (x + half + 0.12, up + tall, z + 0.3), 0.035, dark, 8)
    flag = [(-1.93, 7.62), (-1.1, 7.5), (-1.14, 7.1), (-1.93, 7.22)]
    slab("Flag", flag[::-1], 0.05, facing(z + 0.2), black, bevel=0.01)
    rod("FlagPole", (-1.95, 7.2, z + 0.2), (-1.95, 7.7, z + 0.2), 0.03, dark, 8)
    # The skull goes on the big sail, where you can see it.
    disc("Skull", (-1.92, 5.83), 0.34, z + 0.36, black, 0.05, 0.88, 0.015)
    slab("Jaw", rounded(-2.09, 5.34, -1.75, 5.66, 0.05), 0.05, facing(z + 0.36), black, bevel=0.01)
    for side in (-1, 1):
        disc(f"Socket{side}", (-1.92 + side * 0.13, 5.8), 0.095, z + 0.42, cream, 0.02)
    rod("Bowsprit", (-0.75, 4.7, z + 0.2), (-0.05, 5.25, z + 0.2), 0.045, dark, 8)


def space():
    """Space Race: the far side of the moon, at rush hour."""
    sky(((0.25, "#7A4BD0"), (0.42, "#3B2A9C"), (0.62, "#1C1560"), (1.0, "#080522")), 0.5)
    pick, star = random.Random(11), paint("Star", "#FFFFFF", 0.4, glow=6.0)
    for i in range(130):
        ball(f"Star{i}", (pick.uniform(-5.6, 5.6), pick.uniform(4.3, 9.2), -2.44), pick.choice((0.018, 0.024, 0.034)), star, 4)
    for i, (x, y, big) in enumerate(((-2.0, 8.2, 0.26), (1.0, 7.5, 0.2), (4.5, 5.6, 0.22), (-4.6, 6.2, 0.18))):
        slab(f"Spark{i}", [((big if j % 2 == 0 else big * 0.2) * math.cos(j * math.pi / 4) + x, (big if j % 2 == 0 else big * 0.2) * math.sin(j * math.pi / 4) + y) for j in range(8)], 0.02, facing(-2.42), star)
    _planets()
    _rocket(-1.15, 4.05)
    _saucer((3.2, 4.95, -1.5))
    dust = [paint(f"Moon{i}", colour, 0.75, bump=0.35, bump_scale=5) for i, colour in enumerate(("#7C74B4", "#9C96CC", "#BCB7E0"))]
    shade = [paint(f"Crater{i}", colour, 0.8) for i, colour in enumerate(("#5F579A", "#7D76B2", "#9D97C8"))]
    for i, (y, z, high, wide, shift) in enumerate(((3.75, -1.7, 0.3, 3.1, 0.4), (3.4, -1.3, 0.24, 2.5, 1.5), (3.02, -0.9, 0.2, 3.6, 0.0))):
        ridge = [(-6.2 + 12.4 * j / 90, y + high * math.sin((-6.2 + 12.4 * j / 90 + shift) * math.tau / wide / 2) ** 2) for j in range(91)]
        slab(f"Ridge{i}", [(6.2, 1.8), *ridge[::-1], (-6.2, 1.8)][::-1], 0.3, facing(z), dust[i], bevel=0.05)
        for j in range(5):
            x = -4.7 + j * 2.25 + i * 0.7
            disc(f"CraterRim{i}{j}", (x, y - 0.14), 0.27 - 0.04 * (j % 3), z + 0.3, dust[min(i + 1, 2)], 0.05, 0.42, 0.015)
            disc(f"CraterPit{i}{j}", (x, y - 0.13), 0.2 - 0.03 * (j % 3), z + 0.33, shade[i], 0.03, 0.4)


def _planets():
    x, y, z, r = 3.1, 6.75, -1.95, 0.66
    ball("Ringed", (x, y, z), r, paint("Ringed", "#FF9E4A", 0.45, coat=0.4, glow=0.18), 24)
    band = paint("RingedBand", "#D9622E", 0.5, glow=0.12)
    for i, (up, thick) in enumerate(((0.3, 0.05), (-0.02, 0.08), (-0.34, 0.04))):
        rod(f"Band{i}", (x, y + up - thick, z), (x, y + up + thick, z), math.sqrt(r * r - up * up) + 0.012, band, 48)
    ring = lambda out: [(out * math.cos(i * math.tau / 64), out * math.sin(i * math.tau / 64)) for i in range(64)]
    lean = math.radians(20)
    place = lambda a, b, o: (x + a * math.cos(lean) - b * 0.18, y - a * math.sin(lean) + b * 0.32 + o, z + b * 0.93)
    slab("Ring", ring(1.32), 0.03, place, paint("Ring", "#FFD9A0", 0.4, coat=0.5, glow=0.3), holes=[ring(0.94)[::-1]])
    ball("Earth", (-3.85, 6.85, -2.0), 0.48, paint("Earth", "#3FA8E8", 0.35, coat=0.8, glow=0.25), 20)
    for i, (dx, dy, big) in enumerate(((-0.14, 0.16, 0.2), (0.17, -0.02, 0.16), (-0.1, -0.24, 0.13))):
        ball(f"Land{i}", (-3.85 + dx, 6.85 + dy, -2.0 + 0.30), big, paint("Land", "#4FCB74", 0.5, glow=0.2), 10)


def _rocket(x, foot):
    """Pointing up and a bit to the left, about to go."""
    white, red, steel = paint("RocketWhite", "#FBF7FF", 0.25, coat=1.0), paint("RocketRed", "#F2405F", 0.25, coat=1.0), paint("RocketSteel", "#C4CBE0", 0.25, metal=0.8)
    z, tilt = -1.55, math.radians(7)
    turn = lambda a, b: (x + a * math.cos(tilt) - b * math.sin(tilt), foot + a * math.sin(tilt) + b * math.cos(tilt))
    body = [(0.0, 0.3), (0.34, 0.3), (0.47, 0.7), (0.55, 1.25), (0.54, 1.8), (0.45, 2.35)]
    nose = [(0.455, 2.33), (0.33, 2.8), (0.17, 3.15), (0.0, 3.36)]
    for name, profile, material in (("RocketBody", body, white), ("RocketNose", nose, red), ("Nozzle", [(0.0, 0.12), (0.34, 0.08), (0.25, 0.32), (0, 0.32)], steel), ("RocketBelt", [(0.482, 0.72), (0.52, 0.72), (0.545, 0.86), (0.5, 0.86)], red)):
        lathe(name, profile, lambda r, y, a: (*turn(r * math.cos(a), y), z + r * math.sin(a)), material)
    for i, side in enumerate((-1, 1)):
        fin = [(side * 0.42, 1.15), (side * 0.98, 0.42), (side * 0.98, 0.0), (side * 0.36, 0.42)]
        slab(f"Fin{i}", [turn(a, b) for a, b in fin][::-side], 0.1, facing(z - 0.05), red, bevel=0.03)
    slab("FinFront", [turn(-0.05, 1.0), turn(0.05, 1.0), turn(0.05, 0.1), turn(-0.05, 0.1)][::-1], 0.45, facing(z + 0.35), red, bevel=0.03)
    glass = paint("Porthole", "#6FE8FF", 0.15, coat=1.0, glow=1.6)
    for i, (up, big) in enumerate(((1.92, 0.2), (1.38, 0.14))):
        middle = turn(0, up)
        disc(f"PortRim{i}", middle, big + 0.06, z + 0.5, steel, 0.09, bevel=0.03)
        disc(f"PortGlass{i}", middle, big, z + 0.56, glass, 0.06, bevel=0.02)
    flame = [(0.0, -0.75), (0.13, -0.38), (0.2, -0.05), (0.17, 0.12), (0, 0.14)]
    lathe("Flame", flame, lambda r, y, a: (*turn(r * math.cos(a), y), z + r * math.sin(a)), paint("Flame", "#FFB43A", 0.5, glow=8.0))
    pick, smoke = random.Random(3), paint("Smoke", "#EDE6FF", 0.9, glow=0.12)
    for i in range(16):
        ball(f"Smoke{i}", (x + pick.uniform(-1.0, 1.05), foot - pick.uniform(0.25, 0.65), z + pick.uniform(-0.25, 0.3)), pick.uniform(0.16, 0.33), smoke, 12)


def _saucer(middle):
    x, y, z = middle
    hull, rim, dome = paint("Saucer", "#A9F05A", 0.25, coat=1.0), paint("SaucerRim", "#58B52C", 0.3, coat=0.8), paint("SaucerDome", "#BFF4FF", 0.08, coat=1.0, glow=0.35)
    turned = lambda r, up, a: (x + r * math.cos(a), y + up - 0.12 * r * math.cos(a), z + r * math.sin(a) * 0.8)
    lathe("Saucer", [(0, -0.16), (0.4, -0.13), (0.92, 0.03), (0.92, 0.1), (0.45, 0.22), (0, 0.24)], turned, hull)
    lathe("SaucerRim", [(0.88, 0.02), (0.98, 0.04), (0.98, 0.1), (0.88, 0.12)], turned, rim)
    lathe("SaucerDome", [(0.44, 0.2), (0.4, 0.42), (0.26, 0.58), (0, 0.65)], turned, dome)
    for i in range(12):
        a = math.tau * i / 12
        spot = turned(0.72, 0.0, a)
        ball(f"SaucerLamp{i}", spot, 0.065, paint(f"SaucerLamp{i % 2}", ("#FFE45A", "#FF6FC0")[i % 2], 0.4, glow=7.0), 6)
    beam = [(x - 0.3, y - 0.16), (x + 0.3, y - 0.16), (x + 0.85, 3.7), (x - 0.85, 3.7)]
    light = paint("Beam", "#D6FF9A", 0.5, glow=0.8)
    next(n for n in light.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Alpha"].default_value = 0.2
    slab("Beam", beam[::-1], 0.02, facing(z - 0.35), light)


def hall():
    """The Big Tuppence: a stage, a curtain and the biggest coin in England."""
    sky(((0.2, "#D8622A"), (0.5, "#A83418"), (1.0, "#4A140A")), 0.3)
    rays = paint("Ray", "#FFB23E", 0.6, glow=0.3)
    for i in range(18):
        a, b = math.tau * i / 18, math.tau * (i + 0.5) / 18
        ray = _within([(0, 5.55), (8 * math.cos(a), 5.55 + 8 * math.sin(a)), (8 * math.cos(b), 5.55 + 8 * math.sin(b))], -5.6, 2.7, 5.6, 9.0)
        slab(f"Ray{i}", ray, 0.02, facing(-2.49), rays)
    import faces
    import stills
    coin = stills.coin_thing("Giant", stills.stamped(faces.tuppence_front(), "GiantCopper", "#C9652F", 0.28))
    coin.location, coin.scale, coin.rotation_euler = at(0, 5.55, -2.1), (3.7, 3.7, 3.0), (math.radians(80), 0, 0)
    bulb, brass = paint("StageBulb", "#FFE7A8", 0.4, glow=10.0), paint("Brass", "#E9B64A", 0.18, metal=1.0)
    for i in range(30):
        a = math.tau * i / 30
        ball(f"CoinLamp{i}", (2.04 * math.cos(a), 5.55 + 2.04 * math.sin(a), -2.1), 0.075, bulb, 8)
    _curtains(brass)
    boards = paint("Boards", "#9A5A2C", 0.35, coat=0.6)
    for i in range(12):
        box(f"StageBoard{i}", (-5.6 + i * 0.94, 2.6, -2.2), (-5.6 + i * 0.94 + 0.92, 3.45, -1.0), boards, 0.02)
    box("StageEdge", (-5.6, 3.36, -1.02), (5.6, 3.5, -0.9), brass, 0.04)
    shell = paint("Shell", "#FFE9C8", 0.3, coat=0.8)
    for i in range(9):
        x = -4.4 + i * 1.1
        fan = [(x, 3.42)] + [(x + 0.27 * math.cos(math.pi * j / 12), 3.46 + 0.27 * math.sin(math.pi * j / 12)) for j in range(13)]
        slab(f"Footlight{i}", fan, 0.12, facing(-0.92), shell, bevel=0.03)
        ball(f"FootBulb{i}", (x, 3.56, -1.02), 0.09, bulb, 8)
    front = paint("StageFront", "#7A1A10", 0.4, coat=0.5)
    box("StageFront", (-5.6, 2.3, -0.96), (5.6, 3.38, -0.8), front, 0.02)
    flags = [paint(f"Bunting{i}", c, 0.5, glow=0.25) for i, c in enumerate(("#FFF6E9", "#FF6F7C", "#FFD84A", "#58BDEB"))]
    for i in range(17):
        t = (i + 0.5) / 17
        x, y = -5.1 + 10.2 * t, 8.05 - 0.42 * abs(math.sin(t * math.pi * 2))
        slab(f"Flag{i}", [(x - 0.24, y), (x, y - 0.46), (x + 0.24, y)], 0.03, facing(-1.05), flags[i % 4], bevel=0.008)


def _within(shape, left, low, right, high):
    """The part of a flat shape that's inside a box, so nothing pokes out of the top of the machine."""
    for axis, edge, way in ((0, left, 1), (0, right, -1), (1, low, 1), (1, high, -1)):
        kept = []
        for one, two in zip(shape, shape[1:] + shape[:1]):
            here, there = (one[axis] - edge) * way, (two[axis] - edge) * way
            if here >= 0:
                kept.append(one)
            if here * there < 0:
                part = here / (here - there)
                kept.append((one[0] + (two[0] - one[0]) * part, one[1] + (two[1] - one[1]) * part))
        shape = kept
    return shape


def _curtains(brass):
    velvet, deep = paint("Velvet", "#C4202E", 0.55, coat=0.15), paint("VelvetDeep", "#8E1220", 0.6)
    for side in (-1, 1):
        for i in range(6):
            # Each fold falls straight to the tie, then flares out again.
            top, tie, foot = 2.75 + i * 0.52, 4.05 + i * 0.24, 3.55 + i * 0.4
            points = [(side * (top + (tie - top) * (1 - math.cos(math.pi * t / 8)) / 2), 8.9 - (8.9 - 5.0) * t / 8, -1.75 + 0.05 * (i % 2)) for t in range(9)]
            points += [(side * (tie + (foot - tie) * t / 4), 5.0 - 1.6 * t / 4, -1.75 + 0.05 * (i % 2)) for t in range(1, 5)]
            tube(f"Fold{side}{i}", points, 0.3, velvet if i % 2 else deep)
        rod(f"Tie{side}", (side * 3.8, 4.98, -1.62), (side * 5.6, 5.12, -1.62), 0.12, brass, 14, bevel=0.03)
        ball(f"Tassel{side}", (side * 3.86, 4.78, -1.4), 0.16, brass, 12)
    for i in range(8):
        x = -5.0 + i * 1.43
        swag = [(x - 0.74, 9.2)] + [(x - 0.74 + 1.48 * j / 16, 8.72 - 0.42 * math.sin(math.pi * j / 16)) for j in range(17)] + [(x + 0.74, 9.2)]
        slab(f"Swag{i}", swag, 0.25, facing(-1.6 + 0.04 * (i % 2)), velvet if i % 2 else deep, bevel=0.08)
        slab(f"SwagTrim{i}", [(a, b - 0.02) for a, b in swag[1:-1]] + [(a, b - 0.1) for a, b in swag[-2:0:-1]], 0.05, facing(-1.33 + 0.04 * (i % 2)), brass, bevel=0.015)
