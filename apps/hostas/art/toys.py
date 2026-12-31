"""The toy cars, for anybody who can't look at a slug: python toys.py

Each goes where a slug of the same name would, facing the same way and about as long. They're die-cast, a bit
chipped, and they've been left out in the garden since 1987.
"""
import numpy as np

from shapes import TAU, Shape, ball, box, grid, join, lathe, linear, lump, mix, save, shade, tube, turn

random = np.random.default_rng(8)
GLASS, TYRE, CHROME, RED, LAMP = "#9cc3cf", "#1b1a1c", "#c9ccd0", "#c5262b", "#fff2c4"


def shell(line, wide, colour, pinch=0.86, bevel=0.012):
    """A car body from its side: the outline goes round once as (z, y), and it's narrower at the top."""
    line = np.array(line, float)
    top, low = line[:, 1].max(), line[:, 1].min()
    points = []
    for side in (-1, 1):
        for inset in (0.0, bevel):
            half = wide / 2 * (1 - (1 - pinch) * ((line[:, 1] - low) / (top - low)) ** 1.5) - (bevel - inset)
            middle = line.mean(0)
            scaled = line + (middle - line) * (inset * 2.2)
            points.append(np.stack([side * (half + 0 * inset), scaled[:, 1], scaled[:, 0]], 1))
    return points


def body(line, wide, colour, pinch=0.86):
    """Sides and a strip over the top, with the corners knocked off."""
    outer_left, inner_left, outer_right, inner_right = shell(line, wide, colour, pinch)
    n = len(line)
    rings = [inner_left, outer_left * 1.0, outer_right * 1.0, inner_right]
    at = np.concatenate(rings)
    faces = []
    for r in range(3):
        for i in range(n):
            j = (i + 1) % n
            a, b, c, d = r * n + i, r * n + j, (r + 1) * n + i, (r + 1) * n + j
            faces += [[a, b, c], [b, d, c]]
    for r, flip in ((0, False), (3, True)):
        middle = len(at)
        at = np.concatenate([at, rings[r].mean(0, keepdims=True)])
        for i in range(n):
            j = (i + 1) % n
            faces.append([middle, r * n + j, r * n + i] if not flip else [middle, r * n + i, r * n + j])
    made = Shape(at, faces, None, colour)
    if np.einsum("ij,ij->i", made.normal, made.at - made.at.mean(0)).mean() < 0:
        made.faces = made.faces[:, ::-1]
        made.smooth()
    return made.flat()


def wheel(x, z, r=0.045, thick=0.032, hub=CHROME):
    tyre = lathe([(0, -thick / 2), (r * 0.82, -thick / 2), (r, -thick * 0.32), (r, thick * 0.32), (r * 0.82, thick / 2), (0, thick / 2)], TYRE, 16)
    if np.einsum("ij,ij->i", tyre.normal, tyre.at).mean() < 0:
        tyre.faces = tyre.faces[:, ::-1]
        tyre.smooth()
    cap = lathe([(r * 0.55, thick / 2 + 0.001), (r * 0.45, thick / 2 + 0.007), (0.0, thick / 2 + 0.008)], hub, 12)
    if cap.normal[:, 1].mean() < 0:
        cap.faces = cap.faces[:, ::-1]
        cap.smooth()
    made = join([tyre, cap]).move(turned=turn(0, 0, -90 if x > 0 else 90))
    return made.move(x, r, z)


def pane(x, y, z, w, h, d, tilt=(0, 0, 0), colour=GLASS):
    return box(w, h, d, colour, 0.004).move(x, y, z, turn(*tilt))


def lights(wide, y, front, back):
    parts = []
    for way in (-1, 1):
        parts.append(ball((0.017, 0.017, 0.010), LAMP, 10, 6).move(way * (wide / 2 - 0.030), y, front))
        parts.append(ball((0.013, 0.012, 0.007), RED, 8, 5).move(way * (wide / 2 - 0.024), y, back))
    parts.append(box(wide * 0.98, 0.018, 0.014, CHROME, 0.005).move(0, y - 0.030, front - 0.004))
    parts.append(box(wide * 0.98, 0.018, 0.014, CHROME, 0.005).move(0, y - 0.030, back + 0.004))
    return parts


def chips(shape, much=0.05):
    """Paint knocked off the edges."""
    knocked = random.random(len(shape.at) // 3).repeat(3) < much
    shape.colour[knocked, :3] = linear("#b8bcc0")
    return shape


def car(colour, long=0.52, wide=0.225, roof="low", wheels=0.044):
    f, b = -long / 2, long / 2
    if roof == "taxi":
        line = [(f, 0.040), (f, 0.105), (f + 0.03, 0.128), (f + 0.16, 0.140), (f + 0.20, 0.235), (f + 0.24, 0.250), (b - 0.08, 0.252), (b - 0.03, 0.225), (b, 0.120), (b, 0.040)]
        front, back = (0.183, f + 0.178, -62), (0.185, b - 0.012, 72)
        side = (0.188, (f + 0.20 + b - 0.05) / 2, long * 0.42)
    else:
        line = [(f, 0.040), (f, 0.090), (f + 0.02, 0.108), (f + 0.15, 0.122), (f + 0.22, 0.195), (f + 0.26, 0.204), (b - 0.14, 0.204), (b - 0.05, 0.130), (b - 0.01, 0.120), (b, 0.040)]
        front, back = (0.158, f + 0.183, -46), (0.165, b - 0.092, 50)
        side = (0.163, (f + 0.22 + b - 0.12) / 2, long * 0.34)
    parts = [chips(body(line, wide, colour))]
    parts.append(pane(0, front[0], front[1], wide * 0.74, 0.006, 0.075, (front[2], 0, 0)))
    parts.append(pane(0, back[0], back[1], wide * 0.70, 0.006, 0.065, (back[2], 0, 0)))
    for way in (-1, 1):
        for k in (-1, 1):
            parts.append(pane(way * wide * 0.462, side[0], side[1] + k * side[2] * 0.27, 0.006, 0.050, side[2] * 0.46, (0, 0, way * 9)))
        for z in (f + 0.115, b - 0.115):
            parts.append(wheel(way * (wide / 2 - 0.006), z, wheels))
    parts += lights(wide, 0.086, f - 0.002, b + 0.002)
    return parts


def usual():
    parts = car("#d8452f")
    for x in (-0.018, 0.018):
        parts.append(box(0.016, 0.003, 0.17, "#f5ecd8").move(x, 0.2062, 0.02))
    return parts


def big_black():
    parts = car("#17181c", 0.56, 0.235, "taxi", 0.050)
    parts.append(box(0.085, 0.026, 0.026, "#f0a21e", 0.006).move(0, 0.264, -0.055))
    return parts


def breakdown():
    """The one on your side. It's yellow, with a crane."""
    cab = body([(-0.27, 0.045), (-0.27, 0.135), (-0.245, 0.215), (-0.225, 0.228), (-0.12, 0.228), (-0.11, 0.215), (-0.11, 0.045)], 0.225, "#f0b41e")
    bed = box(0.215, 0.060, 0.36, "#d9dde0", 0.008).move(0, 0.095, 0.08)
    parts = [chips(cab), bed, pane(0, 0.178, -0.262, 0.17, 0.062, 0.006, (-16, 0, 0))]
    parts.append(ball((0.024, 0.022, 0.024), "#f2801a", 10, 6).move(0, 0.236, -0.17))
    parts.append(tube([[0, 0.12, 0.02], [0, 0.20, 0.10], [0, 0.315, 0.255]], [0.017, 0.016, 0.012], "#d6452c", 7))
    for way in (-1, 1):
        parts.append(tube([[way * 0.07, 0.12, -0.06], [0, 0.20, 0.10]], 0.009, "#d6452c", 6))
        parts.append(pane(way * 0.108, 0.175, -0.185, 0.006, 0.055, 0.085, (0, 0, way * 6)))
        for z in (-0.185, 0.115, 0.20):
            parts.append(wheel(way * 0.108, z, 0.045))
    parts.append(tube([[0, 0.312, 0.252], [0, 0.17, 0.262]], 0.004, "#55585c", 5))
    hook = [[0.018 * np.sin(t), 0.155 + 0.018 * np.cos(t), 0.262] for t in np.linspace(0, 4.4, 8)]
    parts.append(tube(hook, 0.006, "#8c9196", 5))
    for i in range(6):
        parts.append(box(0.036, 0.022, 0.003, "#1d1e22" if i % 2 else "#f0b41e").move(-0.09 + i * 0.036, 0.095, 0.2615))
    return parts + lights(0.225, 0.090, -0.273, 0.262)


def caravan():
    """A car with its house on the back."""
    tow = [p.move(0, 0, -0.155, size=(0.86, 0.86, 0.62)) for p in car("#3f8fb5", 0.46, 0.215)]
    line = [(-0.005, 0.055), (-0.02, 0.13), (0.015, 0.235), (0.05, 0.262), (0.25, 0.262), (0.285, 0.235), (0.305, 0.13), (0.295, 0.055)]
    van = chips(body(line, 0.235, "#f3ead4", 0.94), 0.02)
    parts = [*tow, van]
    parts.append(tube([[0, 0.052, -0.03], [0, 0.052, 0.02]], 0.008, "#55585c", 6))
    for way in (-1, 1):
        parts.append(box(0.004, 0.028, 0.30, "#d98a3a").move(way * 0.1175, 0.105, 0.143))
        for z in (0.075, 0.215):
            parts.append(pane(way * 0.1135, 0.178, z, 0.006, 0.060, 0.080, (0, 0, way * 3)))
            parts.append(box(0.003, 0.060, 0.016, "#c25b6c").move(way * 0.117, 0.178, z - 0.030))
        parts.append(wheel(way * 0.112, 0.145, 0.040))
    parts.append(pane(0, 0.185, -0.002, 0.150, 0.070, 0.006, (-14, 0, 0)))
    parts.append(pane(0, 0.185, 0.293, 0.150, 0.070, 0.006, (14, 0, 0)))
    parts.append(box(0.07, 0.016, 0.07, "#cfd3d6", 0.004).move(0.03, 0.268, 0.14))
    return parts


def little():
    parts = car("#f2c62e", 0.40, 0.205, "low", 0.046)
    parts = [p.move(size=(1.05, 1.12, 1.0)) for p in parts]
    return parts + [ball((0.030, 0.012, 0.030), "#f5ecd8", 12, 5).move(0, 0.137, -0.115)]


def digger():
    """It comes up from underneath, so of course it is."""
    yellow = "#f0a818"
    cab = body([(-0.05, 0.10), (-0.05, 0.17), (-0.02, 0.285), (0.13, 0.285), (0.14, 0.10)], 0.19, yellow)
    parts = [chips(cab), chips(box(0.175, 0.095, 0.25, yellow, 0.012).move(0, 0.115, -0.02)), pane(0, 0.225, -0.040, 0.145, 0.080, 0.006, (-14, 0, 0))]
    for way in (-1, 1):
        parts.append(pane(way * 0.094, 0.225, 0.055, 0.006, 0.075, 0.11, (0, 0, way * 3)))
        parts += [wheel(way * 0.105, 0.115, 0.066, 0.045, yellow), wheel(way * 0.105, -0.105, 0.050, 0.040, yellow)]
        parts.append(tube([[way * 0.075, 0.15, -0.02], [way * 0.075, 0.13, -0.17], [way * 0.075, 0.055, -0.235]], 0.012, yellow, 6))
    scoop = grid(lambda u, v: ((v * 2 - 1) * 0.125, 0.055 + 0.048 * np.cos(u * 3.4 + 0.1), -0.245 - 0.045 * np.sin(u * 3.4 + 0.1)), 9, 2, "#c98a12")
    other = scoop.copy()
    other.faces = other.faces[:, ::-1]
    other.normal = -other.normal
    parts += [scoop, other]
    parts += [box(0.014, 0.012, 0.030, "#8c9196", 0.002).move(x, 0.012, -0.262) for x in np.linspace(-0.11, 0.11, 6)]
    parts.append(tube([[0, 0.14, 0.13], [0, 0.27, 0.20], [0, 0.16, 0.285]], [0.016, 0.014, 0.011], yellow, 6))
    parts.append(lump([[-0.035, 0.16, 0.265], [0.035, 0.16, 0.265], [-0.035, 0.16, 0.305], [0.035, 0.16, 0.305], [-0.03, 0.105, 0.255], [0.03, 0.105, 0.255], [-0.03, 0.115, 0.285], [0.03, 0.115, 0.285]], "#c98a12"))
    parts.append(ball((0.016, 0.014, 0.016), "#f2801a", 8, 5).move(0.05, 0.292, 0.09))
    return parts


def lorry():
    """Orange, enormous, and it bends in the middle."""
    orange = "#ea6a16"
    cab = body([(-0.30, 0.045), (-0.30, 0.15), (-0.285, 0.225), (-0.265, 0.238), (-0.175, 0.238), (-0.165, 0.225), (-0.165, 0.045)], 0.225, orange)
    box_ = chips(box(0.225, 0.195, 0.415, orange, 0.010).move(0, 0.168, 0.075), 0.02)
    parts = [chips(cab), box_, pane(0, 0.180, -0.296, 0.175, 0.060, 0.006, (-10, 0, 0))]
    for way in (-1, 1):
        parts.append(box(0.003, 0.075, 0.33, "#fff0d6").move(way * 0.1135, 0.180, 0.075))
        parts.append(pane(way * 0.110, 0.180, -0.225, 0.006, 0.050, 0.070, (0, 0, way * 4)))
        for z in (-0.225, 0.045, 0.145, 0.225):
            parts.append(wheel(way * 0.105, z, 0.042))
    return parts + lights(0.225, 0.085, -0.303, 0.284)


if __name__ == "__main__":
    cars = dict(grey=usual(), black=big_black(), leopard=breakdown(), snail=caravan(), baby=little(), digger=digger(), orange=lorry())
    save("toys", {name: shade(join(parts), reach=0.10, looks=24, dark=0.35) for name, parts in cars.items()})
