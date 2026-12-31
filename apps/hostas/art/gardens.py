"""What's round each bed: the fence, the edging, what's over the fence and what's been left lying about.
python gardens.py

Each bed comes out as a few shapes, one for each surface it's made of. The soil isn't here: the game lays
that itself, because the slime's on it. Next door's greenhouse is in its own file, so a slug can go through it.
"""
import numpy as np

from shapes import TAU, Shape, ball, box, grid, join, lathe, linear, lump, mix, save, shade, towards, tube, turn

random = np.random.default_rng(21)
# The soil's edges, a bit outside where a slug can go.
SIDE, TOP, LOW = 3.42, -6.05, 5.18
FENCE = -6.42
# How far the lawn goes to either side, and towards you. A tablet sees more of it than a phone.
FAR, NEAR = 13.0, 20.0


def lay(x0, x1, z0, z1, y=0.0, step=0.5, scale=2.6, tint="#ffffff"):
    """A flat bit of ground."""
    long, wide = max(1, int((z1 - z0) / step)), max(1, int((x1 - x0) / step))
    made = grid(lambda u, v: (x0 + (x1 - x0) * v, np.full_like(u, y), z0 + (z1 - z0) * u), long, wide, tint)
    made.uv = made.at[:, [0, 2]] / scale
    if made.normal[:, 1].mean() < 0:
        made.faces = made.faces[:, ::-1]
        made.smooth()
    return made


def wrap(shape, scale=1.2, spin=False):
    """Lays a picture over a boxy shape from whichever way each point faces."""
    n = np.abs(shape.normal)
    x, y, z = shape.at.T
    face = n.argmax(1)
    u = np.where(face == 0, z, x)
    v = np.where(face == 1, z, y)
    shape.uv = np.stack([v, u] if spin else [u, v], 1) / scale + random.random(2)
    return shape


def tint(shape, dark=0.75, light=1.15, warm=0.05):
    c = random.uniform(dark, light) * (1 + np.array([1, 0, -1]) * random.uniform(-warm, warm))
    shape.colour[:, :3] = np.clip(shape.colour[:, :3] * c, 0, 1)
    return shape


def tufts(places, tall=0.26, colours=("#2b5a22", "#6da23c")):
    """Clumps of grass, for hiding where one thing meets another."""
    made = []
    for x, z in places:
        for i in range(random.integers(4, 8)):
            a = random.uniform(0, TAU)
            high = tall * random.uniform(0.5, 1.25)
            out = high * random.uniform(0.15, 0.6)
            w = random.uniform(0.012, 0.022)
            t = np.linspace(0, 1, 4)
            side = np.array([-np.sin(a), 0, np.cos(a)])
            line = np.stack([np.cos(a) * out * t**1.8, high * t, np.sin(a) * out * t**1.8], 1) + [x + random.normal(0, 0.05), 0, z + random.normal(0, 0.05)]
            left, right = line - side * (w * (1 - t**2))[:, None], line + side * (w * (1 - t**2))[:, None]
            at = np.stack([left, right], 1).reshape(-1, 3)
            faces = [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4], [4, 5, 6], [5, 7, 6]]
            blade = Shape(at, faces, None, "#ffffff")
            blade.normal = np.tile([0, 1.0, 0], (8, 1)) * 0.8 + np.tile([np.cos(a), 0, np.sin(a)], (8, 1)) * 0.4
            pick = random.random() * 0.6
            blade.paint(np.stack([mix(colours[0], colours[1], np.clip(pick + k * 0.5 - 0.1, 0, 1)) for k in t for _ in (0, 1)]))
            blade.colour[:, 3] = np.repeat(0.35 + 0.65 * t, 2)
            made.append(blade)
    return join(made)


def edge_places(many, out=0.22, front=True):
    """Along the outside of the edging."""
    found = []
    for i in range(many):
        k = random.random()
        if front and k < 0.24:
            found.append((random.uniform(-SIDE, SIDE), LOW + out + random.exponential(0.12)))
        else:
            way = random.choice([-1, 1])
            found.append((way * (SIDE + out + random.exponential(0.14)), random.uniform(TOP, LOW)))
    return found


def fence(style="boards", tone="#ffffff", high=1.5, x0=-FAR, x1=FAR):
    parts = []
    x = x0
    while x < x1:
        wide = random.uniform(0.30, 0.36) if style != "picket" else 0.26
        tall = high + random.uniform(-0.03, 0.05)
        board = box(wide - 0.025, tall, 0.05, tone, 0.012)
        if style == "picket":
            board = box(wide - 0.05, tall, 0.05, tone, 0.012)
            top = board.at[:, 1] > 0
            board.at[top, 1] -= np.abs(board.at[top, 0]) * 1.1
            board.flat()
        board.move(x + wide / 2, tall / 2 + 0.04, FENCE + random.uniform(-0.012, 0.012), turn(random.normal(0, 0.5), 0, random.normal(0, 0.5)))
        parts.append(tint(wrap(board, 1.3), 0.72, 1.1))
        x += wide + (0.10 if style == "picket" else 0)
    for y in (0.32, 1.18):
        rail = box(x1 - x0, 0.10, 0.07, tone, 0.012).move((x0 + x1) / 2, y * high / 1.5, FENCE + 0.055)
        parts.append(tint(wrap(rail, 1.3, True), 0.8, 0.95))
    for px in np.arange(x0 + 1.0, x1, 2.6):
        post = box(0.13, high + 0.12, 0.13, tone, 0.015).move(px, (high + 0.12) / 2, FENCE - 0.02)
        parts.append(tint(wrap(post, 1.3), 0.7, 0.85))
    return join(parts)


def pot(x, z, size=0.3, colour="#b4633f", plant=None):
    outline = [(0, 0), (0.62, 0), (0.66, 0.02), (0.86, 0.92), (0.98, 0.94), (1.0, 0.98), (1.0, 1.2), (0.97, 1.23), (0.87, 1.23), (0.84, 1.15), (0.82, 1.05), (0, 1.02)]
    made = lathe(np.array(outline) * size, colour, 22)
    made.colour[np.hypot(made.at[:, 0], made.at[:, 2]) < size * 0.83, :3] *= np.where(made.at[np.hypot(made.at[:, 0], made.at[:, 2]) < size * 0.83, 1] > size * 0.9, 0.25, 1.0)[:, None]
    parts = [made]
    if plant == "daisies":
        for i in range(16):
            a, r = i * 2.4, size * 0.75 * np.sqrt((i + 0.5) / 16)
            up = np.array([np.cos(a) * r, size * random.uniform(1.6, 2.1), np.sin(a) * r])
            parts.append(tube([[up[0] * 0.6, size, up[2] * 0.6], up], [0.008, 0.006], "#3f7a2c", 4))
            head = ball((0.05, 0.012, 0.05), "#f4f0e2", 9, 4).move(*up)
            parts += [head, ball(0.018, "#e6b32e", 7, 4).move(up[0], up[1] + 0.012, up[2])]
        for i in range(40):
            a, r = i * 2.4, size * 1.05 * np.sqrt((i + 0.5) / 40)
            parts.append(ball((0.06, 0.02, 0.035), mix("#2d5e24", "#5b8f35", random.random()), 6, 4).move(np.cos(a) * r, size * random.uniform(1.15, 1.6), np.sin(a) * r, turn(random.uniform(-40, 40), a * 57, 0)))
    if plant == "ball":
        for i in range(150):
            d = np.array([np.cos(i * 2.4) * np.sqrt(1 - (i / 150 * 1.7 - 0.7) ** 2), i / 150 * 1.7 - 0.7, np.sin(i * 2.4) * np.sqrt(1 - (i / 150 * 1.7 - 0.7) ** 2)])
            parts.append(ball((0.07, 0.03, 0.045), mix("#1f4a22", "#4d8435", random.random()), 6, 4).move(*(d * size * 1.15 + [0, size * 2.1, 0]), towards(d + random.normal(0, 0.3, 3))))
    return join(parts).move(x, 0, z)


def watering_can(x, z, facing):
    c = "#6f8f7a"
    parts = [
        lathe([(0, 0), (0.17, 0), (0.18, 0.02), (0.165, 0.30), (0.15, 0.32), (0.135, 0.31), (0.13, 0.22), (0, 0.2)], c, 22),
        tube([[0.16, 0.06, 0], [0.30, 0.17, 0], [0.42, 0.34, 0]], [0.035, 0.026, 0.02], c, 9),
        lathe([(0.0, 0), (0.02, 0), (0.058, 0.05), (0.055, 0.056), (0, 0.062)], mix(c, "#c9a24a", 0.7), 14).move(0.41, 0.32, 0, turn(0, 0, -42)),
        tube([[-0.13, 0.30, 0], [-0.2, 0.42, 0], [-0.06, 0.52, 0], [0.09, 0.42, 0], [0.12, 0.31, 0]], 0.015, c, 7),
        tube([[-0.16, 0.26, 0], [-0.28, 0.24, 0], [-0.27, 0.10, 0], [-0.17, 0.07, 0]], 0.014, c, 7),
    ]
    return join(parts).move(x, 0, z, turn(0, facing, 0))


def wellies(x, z, facing):
    parts = []
    for i, lean in ((0, 4), (1, -9)):
        green = "#3d5a36"
        leg = tube([[0, 0.05, 0], [0, 0.18, 0.005], [0, 0.34, 0.0], [0, 0.46, -0.01]], [0.062, 0.066, 0.080, 0.088], green, 14)
        inside = lathe([(0.088, 0.462), (0.078, 0.42), (0.0, 0.40)], "#141d12", 14).move(0, 0, -0.01)
        foot = ball((0.068, 0.062, 0.15), green, 14, 9).move(0, 0.055, 0.075)
        foot.at[:, 1] = np.maximum(foot.at[:, 1], 0.012)
        sole = ball((0.076, 0.022, 0.16), "#1d1a16", 14, 6).move(0, 0.014, 0.075)
        parts.append(join([leg, inside, foot.smooth(), sole]).move(i * 0.19, 0, i * 0.03, turn(0, lean * 1.6, lean * 0.4)))
    return join(parts).move(x, 0, z, turn(0, facing, 0))


def greenhouse(x, z, facing=0.0, size=(1.9, 2.4)):
    """Comes in two: the frame, and the glass."""
    w, d = size[0] / 2, size[1] / 2
    eave, ridge, t = 1.05, 1.62, 0.028
    white = "#e8ece6"
    bars, glass = [], []

    def bar(a, b, thick=t):
        bars.append(tube([a, b], thick, white, 4))

    for sx in (-w, w):
        bar((sx, 0.2, -d), (sx, 0.2, d)); bar((sx, eave, -d), (sx, eave, d))
        for k in np.linspace(-d, d, 5):
            bar((sx, 0, k), (sx, eave, k), 0.02); bar((sx, eave, k), (0, ridge, k), 0.02)
    bar((0, ridge, -d), (0, ridge, d), 0.035)
    for k in (-d, d):
        for kx in np.linspace(-w, w, 4):
            bar((kx, 0, k), (kx, eave + (ridge - eave) * (1 - abs(kx) / w), k), 0.02)
        bar((-w, eave, k), (w, eave, k), 0.02)
    ks = np.linspace(-d, d, 5)
    for i in range(4):
        for sx in (-1, 1):
            a = [[sx * w, 0.2, ks[i]], [sx * w, 0.2, ks[i + 1]], [sx * w, eave, ks[i + 1]], [sx * w, eave, ks[i]]]
            b = [[sx * w, eave, ks[i]], [sx * w, eave, ks[i + 1]], [0, ridge, ks[i + 1]], [0, ridge, ks[i]]]
            for quad in (a, b):
                pane = Shape(quad, [[0, 1, 2], [0, 2, 3]], [[0, 0], [1, 0], [1, 1], [0, 1]], mix("#a9d4d8", "#d5eef0", random.random()))
                if np.dot(pane.normal[0], [sx, 0.6, 0]) < 0:
                    pane.faces = pane.faces[:, ::-1]
                    pane.smooth()
                glass.append(pane)
    base = [wrap(box(size[0] + 0.1, 0.2, 0.12, "#a4583f").move(0, 0.1, k)) for k in (-d, d)] + [wrap(box(0.12, 0.2, size[1] + 0.1, "#a4583f").move(k, 0.1, 0)) for k in (-w, w)]
    inside = []
    for i in range(14):
        px, pz = (-0.6 if i % 2 else 0.6) * w, -d + 0.25 + (i // 2) * (size[1] - 0.5) / 6
        for k in range(7):
            a = k * 0.9
            inside.append(ball((0.05, 0.02, 0.12), mix("#3b7a2c", "#74a843", random.random()), 6, 4).move(px + np.sin(a) * 0.1, 0.45 + 0.07 * k, pz + np.cos(a) * 0.1, turn(-35, a * 57, 0)))
        if i % 3 == 0:
            inside.append(ball(0.05, "#d8402b", 9, 6).move(px + 0.05, 0.62, pz + 0.05))
    where = dict(x=x, z=z, turned=turn(0, facing, 0))
    return join(bars + base + inside).move(**where), join(glass).move(**where)


def bricks():
    made = []
    for way in (-1, 1):
        z = TOP - 0.1
        while z < LOW + 0.1:
            long = random.uniform(0.40, 0.46)
            b = box(0.21, 0.2, long - 0.025, "#ffffff", 0.022).move(way * (SIDE + 0.09) + random.normal(0, 0.012), 0.055 + random.normal(0, 0.012), z + long / 2, turn(random.normal(0, 1.5), random.normal(0, 2.5), random.normal(0, 2)))
            made.append(tint(wrap(b, 1.4), 0.66, 1.12, 0.06))
            z += long
    x = -SIDE - 0.18
    while x < SIDE + 0.15:
        long = random.uniform(0.40, 0.46)
        b = box(long - 0.025, 0.2, 0.21, "#ffffff", 0.022).move(x + long / 2, 0.055 + random.normal(0, 0.012), LOW + 0.1 + random.normal(0, 0.012), turn(random.normal(0, 1.5), random.normal(0, 2.5), random.normal(0, 2)))
        made.append(tint(wrap(b, 1.4), 0.66, 1.12, 0.06))
        x += long
    return join(made)


def logs():
    """Log roll, for the shady side."""
    made = []
    def one(x, z):
        r = random.uniform(0.07, 0.085)
        tall = random.uniform(0.20, 0.30)
        side = lathe([(r, 0), (r, tall - 0.01), (r - 0.012, tall)], "#8b6c4c", 11)
        end = lathe([(r - 0.012, tall), (r * 0.6, tall + 0.002), (0.0, tall + 0.004)], "#c7a273", 11)
        end.colour[:, :3] *= (0.8 + 0.2 * np.sin(np.hypot(end.at[:, 0], end.at[:, 2]) * 160))[:, None]
        if random.random() < 0.35:
            end.paint(mix("#6f8c3a", "#8aa552", random.random()))
        log = join([wrap(side, 0.9), wrap(end, 0.9)]).move(x, 0, z, turn(random.normal(0, 3), random.uniform(0, 360), random.normal(0, 3)))
        made.append(tint(log, 0.7, 1.05))
    for way in (-1, 1):
        for z in np.arange(TOP - 0.1, LOW + 0.1, 0.162):
            if way < 0 and z < -3.5:
                continue
            one(way * (SIDE + 0.08) + random.normal(0, 0.01), z)
    for x in np.arange(-SIDE - 0.05, SIDE + 0.1, 0.162):
        one(x, LOW + 0.1 + random.normal(0, 0.01))
    return join(made)


def slabs_round():
    """Neat stone, for next door."""
    made = []
    for way in (-1, 1):
        for z in np.arange(TOP - 0.1, LOW, 0.94):
            made.append(tint(wrap(box(0.42, 0.14, 0.92, "#ffffff", 0.02).move(way * (SIDE + 0.2), 0.05, z + 0.46), 1.7), 0.9, 1.05, 0.02))
    for x in np.arange(-SIDE - 0.41, SIDE + 0.3, 0.925):
        made.append(tint(wrap(box(0.90, 0.14, 0.42, "#ffffff", 0.02).move(x + 0.46, 0.05, LOW + 0.2), 1.7), 0.9, 1.05, 0.02))
    return join(made)


def patio(z0, z1, x0=-6, x1=6):
    made = []
    z = z0
    row = 0
    while z < z1:
        x = x0 - (row % 2) * 0.55
        while x < x1:
            made.append(tint(wrap(box(1.06, 0.08, 0.80, "#ffffff", 0.018).move(x + 0.55, 0.02 + random.normal(0, 0.006), z + 0.42, turn(random.normal(0, 0.4), random.normal(0, 0.4), 0)), 1.9), 0.82, 1.06, 0.03))
            x += 1.10
        z += 0.84
        row += 1
    return join(made)


def shed(x, z):
    """In two: the boards, and the felt on the roof."""
    w, d, eave, ridge = 1.75, 2.5, 1.5, 2.05
    boards = []
    for k in range(9):
        y = 0.16 + k * 0.165
        boards.append(tint(wrap(box(0.05, 0.17, d, "#ffffff", 0.01).move(w / 2, y + 0.08, 0, turn(0, 0, -4)), 1.3, True), 0.55, 0.78))
        boards.append(tint(wrap(box(w, 0.17, 0.05, "#ffffff", 0.01).move(0, y + 0.08, d / 2, turn(4, 0, 0)), 1.3, True), 0.55, 0.78))
    for corner in ((w / 2, d / 2), (w / 2, -d / 2), (-w / 2, d / 2)):
        boards.append(tint(wrap(box(0.1, eave + 0.1, 0.1, "#ffffff", 0.01).move(corner[0], (eave + 0.1) / 2, corner[1]), 1.3), 0.6, 0.7))
    # It's up on bearers, with a dark gap under it. That's where they come out.
    for k in (-0.8, 0.0, 0.8):
        boards.append(tint(wrap(box(w, 0.12, 0.12, "#ffffff", 0.01).move(0, 0.07, k * d / 2), 1.3, True), 0.3, 0.4))
    felt = []
    for way in (-1, 1):
        slope = np.degrees(np.arctan2(ridge - eave, w / 2 + 0.12))
        long = np.hypot(ridge - eave, w / 2 + 0.12)
        for strip in range(3):
            piece = box(long, 0.035, d / 3 + 0.13, mix("#39433b", "#4b574a", random.random()), 0.008)
            felt.append(piece.move(way * (w / 4 + 0.06), (eave + ridge) / 2 + 0.03 + strip * 0.004, (strip - 1) * (d / 3 + 0.05), turn(0, 0, -way * slope)))
    moss = [ball((random.uniform(0.06, 0.16), 0.03, random.uniform(0.06, 0.16)), mix("#4c6a2a", "#7c9a45", random.random()), 9, 5).move(a, eave + (ridge - eave) * (1 - abs(a) / (w / 2 + 0.12)) + 0.05, random.uniform(-d / 2, d / 2), turn(0, 0, -np.sign(a) * 28)) for a in random.uniform(-w / 2, w / 2, 26)]
    return join(boards).move(x, 0, z), join(felt + moss).move(x, 0, z)


def fern(x, z, size=0.6):
    made = []
    for i in range(9):
        a = i * TAU / 9 + random.uniform(-0.2, 0.2)
        long = size * random.uniform(0.8, 1.1)
        t = np.linspace(0, 1, 9)
        line = np.stack([t * long * 0.85, np.sin(t * 2.3) * long * 0.42, np.zeros(9)], 1)
        frond = [tube(line, 0.008 * (1.1 - t), "#48682c", 4)]
        for k in range(1, 9):
            for way in (-1, 1):
                leaf = long * 0.34 * np.sin(np.pi * min(1, k / 9 + 0.18)) ** 0.8
                p = line[k]
                q = p + [leaf * 0.35, -leaf * 0.12, way * leaf]
                w = np.array([leaf * 0.16, 0, 0])
                piece = Shape([p - w * 0.6, p + w * 0.6, (p + q) / 2 + w + [0, 0.012, 0], (p + q) / 2 - w + [0, 0.012, 0], q], [[0, 1, 2], [0, 2, 3], [3, 2, 4]], None, mix("#33602a", "#6c9a3c", 0.3 + 0.6 * k / 9))
                piece.normal[piece.normal[:, 1] < 0] *= -1
                frond.append(piece)
        made.append(join(frond).move(turned=turn(0, np.degrees(a), 0)))
    return join(made).move(x, 0.02, z).wind()


def gnome(x, z, facing=0.0):
    red, blue, skin, white = "#c0392f", "#3c6fa8", "#e2a886", "#f1ece0"
    parts = [
        ball((0.13, 0.15, 0.12), blue, 14, 9).move(0, 0.19, 0), box(0.09, 0.05, 0.14, "#2a211c", 0.02).move(-0.06, 0.03, 0.03), box(0.09, 0.05, 0.14, "#2a211c", 0.02).move(0.06, 0.03, 0.03),
        ball(0.088, skin, 14, 9).move(0, 0.38, 0.01), ball((0.085, 0.12, 0.06), white, 12, 8).move(0, 0.30, 0.065), ball(0.024, "#d98a70", 8, 6).move(0, 0.375, 0.105),
        lathe([(0.105, 0), (0.10, 0.03), (0.055, 0.16), (0.012, 0.29), (0, 0.30)], red, 16).move(0, 0.415, -0.005, turn(-6, 0, 5)),
        ball(0.011, "#1b1512", 6, 4).move(-0.033, 0.402, 0.085), ball(0.011, "#1b1512", 6, 4).move(0.033, 0.402, 0.085),
        tube([[-0.11, 0.27, 0], [-0.17, 0.21, 0.05], [-0.15, 0.17, 0.12]], [0.04, 0.036, 0.03], blue, 8), tube([[0.11, 0.27, 0], [0.17, 0.21, 0.05], [0.15, 0.19, 0.12]], [0.04, 0.036, 0.03], blue, 8),
        tube([[0.15, 0.02, 0.13], [0.15, 0.5, 0.11]], 0.011, "#a7794c", 6), lathe([(0.0, 0), (0.05, 0.02), (0.0, 0.1)], "#9aa3a5", 8).move(0.15, 0.5, 0.11),
    ]
    return join(parts).move(x, 0.02, z, turn(0, facing, 0), 1.25)


def note(x, y, z):
    """The one she's left on the greenhouse."""
    paper = box(0.42, 0.32, 0.01, "#fbf6e2").move(turned=turn(0, 0, -5))
    lines = [box(random.uniform(0.2, 0.32), 0.012, 0.012, "#55607c").move(-0.01, 0.09 - i * 0.05, 0.003, turn(0, 0, -5)) for i in range(5)]
    return join([paper, *lines, box(0.09, 0.05, 0.014, "#d7c67c").move(0, 0.165, 0.002, turn(0, 0, 8))]).move(x, y, z, turn(-12, 0, 0))


def stones(places, small=0.02, large=0.06, colours=("#6a5f52", "#a59a88")):
    made = []
    for x, z in places:
        r = random.uniform(small, large)
        points = random.standard_normal((11, 3))
        points = points / np.linalg.norm(points, axis=1, keepdims=True) * r * [1.2, 0.65, 1.0]
        made.append(lump(points, mix(*colours, random.random())).move(x, r * 0.2, z, turn(0, random.uniform(0, 360), 0)))
    return join(made)


def on_soil(many):
    return [(random.uniform(-SIDE + 0.1, SIDE - 0.1), random.uniform(TOP + 0.1, LOW - 0.1)) for _ in range(many)]


def lawn(shapes, scale=2.6):
    return join(shapes)


def back_door():
    grass = [lay(SIDE, FAR, -7, NEAR), lay(-FAR, -SIDE, -7, NEAR), lay(-FAR, FAR, -20, FENCE - 0.02, tint="#d8e8c8")]
    frame, glass = greenhouse(3.0, -11.2, 12)
    solid = [
        pot(-4.05, 5.75, 0.27, plant="daisies"), pot(-3.5, 6.35, 0.2, "#c98a55"), wellies(3.75, 6.05, 200), watering_can(4.05, 3.6, 120),
        stones(on_soil(46)), frame,
    ]
    everything = {
        "grass": join(grass), "blades": tufts(edge_places(210) + [(random.uniform(-6, 6), FENCE + 0.25 + random.exponential(0.1)) for _ in range(30)] + [(random.uniform(-6.5, 6.5), random.uniform(-13, -6.8)) for _ in range(60)]),
        "wood": fence(), "brick": bricks(), "slab": patio(5.48, NEAR, -7.7, 7.7), "solid": join(solid), "glass": glass,
    }
    return everything


def shady_side():
    grass = [lay(SIDE, FAR, -7, NEAR, tint="#a9b890"), lay(-FAR, -SIDE, -3.4, NEAR, tint="#a9b890"), lay(-SIDE, SIDE, 5.2, NEAR, tint="#a9b890"), lay(-FAR, -5.4, -7, -3.4, tint="#a9b890"), lay(-FAR, FAR, -20, FENCE - 0.02, tint="#c8d8b8")]
    boards, felt = shed(-4.32, -5.0)
    ferns = [fern(4.05, -4.9, 0.7), fern(4.2, -2.2, 0.55), fern(-4.15, 0.6, 0.6), fern(4.1, 3.9, 0.7), fern(-4.0, 4.6, 0.65), fern(-3.2, 5.95, 0.6), fern(2.6, 6.0, 0.7)]
    butt = lathe([(0, 0), (0.30, 0), (0.34, 0.25), (0.34, 0.55), (0.30, 0.82), (0.32, 0.84), (0.32, 0.88), (0, 0.9)], "#2f4a3a", 22).move(-3.85, 0, -3.35)
    frame, glass = greenhouse(3.0, -11.2, 12)
    solid = [felt, butt, *ferns, pot(3.95, 1.3, 0.24, "#8d6a4f"), stones(on_soil(24), 0.03, 0.08, ("#565a4a", "#8f947c")), frame]
    dark = lay(-5.4, -SIDE + 0.02, -6.35, -3.7, 0.004, tint="#2a2018")
    return {
        "grass": join(grass + [dark]), "blades": tufts(edge_places(150), 0.24, ("#23451f", "#587f38")), "wood": join([fence(tone="#b9b48f"), boards, logs()]),
        "solid": join(solid), "glass": glass,
    }


def next_door():
    grass = [lay(SIDE + 0.35, FAR, -7, NEAR, tint="#e4ffd0"), lay(-FAR, -SIDE - 0.35, -7, NEAR, tint="#e4ffd0"), lay(-SIDE - 0.4, SIDE + 0.4, 5.55, NEAR, tint="#e4ffd0"), lay(-FAR, FAR, -20, FENCE - 0.02)]
    frame, glass = greenhouse(2.6, -8.3, 0, (2.3, 2.6))
    solid = [
        frame, note(2.15, 1.0, -6.93), gnome(-4.2, 4.7, 25), gnome(4.25, -4.6, -30), pot(4.25, 5.9, 0.3, "#5a7f94", "ball"), pot(-4.25, -5.4, 0.3, "#5a7f94", "ball"), pot(4.2, 1.0, 0.24, "#e9e2d0", "daisies"),
    ]
    return {
        "grass": join(grass), "blades": tufts([(x, z) for x, z in edge_places(70, 0.5)], 0.14), "wood": fence("picket", "#ffffff", 1.05),
        "slab": slabs_round(), "solid": join(solid), "glass": glass,
    }


if __name__ == "__main__":
    for i, made in enumerate((back_door(), shady_side(), next_door())):
        # What one thing does to the light on another is worked out with all of them there.
        names = [name for name in made if name not in ("blades", "glass")]
        whole = shade(join([made[name] for name in names]), reach=0.9, looks=20, dark=0.2)
        start = 0
        for name in names:
            made[name].colour = whole.colour[start : start + len(made[name].at)]
            start += len(made[name].at)
        save(f"bed_{i}", made)
