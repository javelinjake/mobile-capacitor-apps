"""The sounds of 0.3: each machine's own trick, the lucky 2p, the camera and the two side stalls. Made the
same way as the rest. python sounds_tricks.py"""
import math

from sounds import *
from sounds_fun import boom, coins_out, sweep


def lamp():
    """A neon tube catching, then a bell. The game plays it a note higher each time."""
    whole = silence(0.9)
    t = times(0.12)
    add(whole, np.sign(np.sin(2 * np.pi * 100 * t)) * np.abs(np.sin(2 * np.pi * 9 * t)) * 0.3, 0, 0.5)
    return add(whole, bell(1047, 0.8, 1.4), 0.05, 0.9)


def chest_came():
    """Something heavy, landing on something metal."""
    whole = add(silence(1.0), boom(85, 0.9, 1.4), 0, 0.9)
    return coins_out(whole, 0.05, 0.5, 14, 0.3)


def chest():
    """A lid that hasn't been opened since 1974, and what's under it."""
    whole = silence(2.4)
    turn, t = sweep([130, 210, 170, 330, 260], 0.42)
    creak = np.sign(np.sin(turn)) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 37 * t)))
    add(whole, band(creak, 250, 2600) * np.sin(np.pi * t / 0.42) ** 0.5, 0, 0.45)
    add(whole, boom(110, 0.5, 0.6), 0.40, 0.5)
    add(whole, notes([784, 988, 1175, 1568, 1976], 0.06, 1.5), 0.42, 0.8)
    return coins_out(whole, 0.42, 1.4, 60, 0.4)


def star():
    whole = notes([1568, 2093, 3136], 0.05, 1.1)
    turn, t = sweep([2600, 4200], 0.35)
    return add(whole, np.sin(turn) * np.exp(-t / 0.10), 0, 0.12)


def on_time():
    """Tick, tock."""
    whole = add(silence(0.5), ring([1320, 2650, 4100], [0.07, 0.05, 0.03], [1, 0.5, 0.3], 0.5), 0, 0.8)
    return add(whole, ring([1760, 3520, 5400], [0.10, 0.06, 0.03], [1, 0.5, 0.3], 0.4), 0.075, 0.9)


def _chuff(whole, start, every, many, loud):
    for i in range(many):
        t = times(0.13)
        add(whole, band(noise(0.13), 300, 2600) * np.exp(-t / 0.045), start + i * every, loud * (1.0 if i % 4 == 0 else 0.6))
    return whole


def train():
    """Two toots, then it comes round the corner."""
    whole = silence(3.0)
    for at, long in ((0.0, 0.20), (0.27, 0.55)):
        turn, t = sweep([620, 700, 690, 640], long)
        toot = np.sin(turn) + 0.8 * np.sin(1.26 * turn) + 0.6 * np.sin(1.5 * turn) + 0.25 * np.sin(2.52 * turn) + band(noise(long), 900, 5000) * 0.35
        add(whole, toot * np.clip(np.minimum(t / 0.03, (long - t) / 0.09), 0, 1), at, 0.5)
    return _chuff(whole, 0.75, 0.17, 12, 0.55)


def aboard():
    """A coin landing in a tin tub."""
    return add(ring([540, 1130, 1870, 2900], [0.10, 0.07, 0.05, 0.03], [1, 0.7, 0.5, 0.3], 0.5, 0.002), coin(2200, 0.6, 0.7, 0.3), 0.01, 0.5)


def train_paid():
    """The till at the far end."""
    whole = add(silence(2.0), notes([1047, 1319, 1568, 2093], 0.05, 1.6), 0.0, 0.9)
    add(whole, bell(2349, 1.2, 1.4), 0.24, 0.6)
    return coins_out(whole, 0.2, 1.3, 46, 0.35)


def boo():
    """Somebody who's been told to say boo, and is giving it everything."""
    seconds = 1.5
    turn, t = sweep([210, 330, 300, 240, 170], seconds)
    voice = sum(np.sin(k * turn + 0.5 * np.sin(2 * np.pi * 5.5 * t)) / k**0.8 for k in range(1, 12))
    low = band(voice, 220, 620) * 1.6 + band(voice, 700, 1000) * 0.6
    whole = low * np.clip(np.minimum(t / 0.06, (seconds - t) / 0.5), 0, 1)
    for after, loud in ((0.19, 0.4), (0.37, 0.22)):
        whole = add(np.concatenate([whole, np.zeros(max(0, int(RATE * (seconds + after)) - len(whole)))]), low * np.clip(np.minimum(t / 0.06, (seconds - t) / 0.5), 0, 1), after, loud)
    return whole


def ghost():
    """A smaller one, trying to be polite about it."""
    turn, t = sweep([420, 610, 560, 480], 0.6)
    voice = sum(np.sin(k * turn + 0.4 * np.sin(2 * np.pi * 6.5 * t)) / k for k in range(1, 7))
    return add(silence(0.75), band(voice, 350, 1700) * np.sin(np.pi * t / 0.6) ** 0.5, 0, 0.8)


def runaway():
    """It comes past, and past, and past. Then it doesn't."""
    whole = silence(5.8)
    for at, long, pitch in ((0.0, 1.2, 640), (1.3, 0.75, 760), (2.1, 0.45, 900)):
        turn, t = sweep([pitch, pitch * 1.03, pitch * 0.8], long)
        shape = np.sin(np.pi * t / long)
        add(whole, (np.sin(turn) + 0.8 * np.sin(1.26 * turn) + 0.6 * np.sin(1.5 * turn)) * shape, at, 0.4)
        _chuff(whole, at, long / 8, 8, 0.7)
    turn, t = sweep([2400, 3100, 1500], 0.6)
    add(whole, band(np.sin(turn) + noise(0.6) * 0.5, 1200, 7000) * np.exp(-t / 0.4), 2.45, 0.5)
    add(whole, boom(46, 1.8, 1.8), 2.65, 1.5)
    for i in range(14):
        add(whole, ring([random.uniform(300, 900), random.uniform(1200, 2600)], [0.16, 0.08], [1, 0.6], 0.5, 0.002), 2.7 + i * 0.13 + random.uniform(0, 0.08), 0.5 * (1 - i / 18))
    return coins_out(whole, 2.7, 2.7, 330, 0.5)


def slow():
    """The world, being slowed down by hand."""
    turn, t = sweep([300, 120, 62, 58], 1.7)
    whole = (np.sin(turn) + 0.5 * np.sin(2 * turn)) * np.clip(np.minimum(t / 0.04, (1.7 - t) / 0.7), 0, 1) * 0.8
    air = band(noise(1.7), 200, 1400) * np.interp(t, [0, 0.25, 1.7], [0, 0.7, 0])
    return whole + air


def camera():
    """Clunk, whirr."""
    whole = silence(0.75)
    for at, loud in ((0.0, 1.0), (0.085, 0.8)):
        add(whole, band(noise(0.03), 1200, 7000) * np.linspace(1, 0, int(RATE * 0.03)), at, loud)
        add(whole, ring([900, 2300], [0.02, 0.012], [1, 0.6], 0.1), at, 0.5)
    t = times(0.42)
    return add(whole, band(np.sign(np.sin(2 * np.pi * (210 + 60 * t) * t)) * 0.5, 300, 3200) * np.sin(np.pi * t / 0.42) ** 0.4, 0.2, 0.4)


def scratch():
    """A nail, on copper."""
    t = times(0.16)
    return band(noise(0.16), 2600, 8500) * np.sin(np.pi * t / 0.16) * (0.7 + 0.3 * np.sin(2 * np.pi * 55 * t))


def lucky():
    """It's come back."""
    return add(notes([1175, 1568, 2349], 0.07, 1.4), coin(2350, 1.0, 1.2, 0.4), 0.0, 0.5)


def splash():
    t = times(0.7)
    whole = band(noise(0.7), 400, 3600) * np.exp(-t / 0.11) + under(noise(0.7), 420) * np.exp(-t / 0.16) * 0.8
    for i in range(7):
        long = random.uniform(0.03, 0.06)
        turn, g = sweep([random.uniform(500, 900), random.uniform(1100, 1900)], long)
        add(whole, np.sin(turn) * np.hanning(len(turn)), 0.12 + i * 0.05, 0.35)
    return whole


def throw():
    t = times(0.3)
    return band(noise(0.3), 350, 1900) * np.sin(np.pi * np.clip(t / 0.3, 0, 1)) ** 2


def tin(pitch):
    """An empty bean tin, being hit."""
    parts = [pitch, pitch * 1.52, pitch * 2.31, pitch * 3.4, pitch * 4.7]
    return add(ring(parts, [0.20, 0.13, 0.09, 0.06, 0.03], [1, 0.8, 0.7, 0.5, 0.3], 0.7, 0.002), band(noise(0.02), 800, 5000), 0, 0.5)


def whistle():
    """Time's up. The man's got a whistle and he's going to use it."""
    turn, t = sweep([2150, 2300, 2280, 2200], 0.85)
    pea = 0.55 + 0.45 * np.sin(2 * np.pi * 34 * t)
    return add(silence(1.0), (np.sin(turn) + 0.3 * np.sin(1.06 * turn)) * pea * np.clip(np.minimum(t / 0.02, (0.85 - t) / 0.12), 0, 1), 0, 0.7)


def rattle():
    """Something in the bottom of the machine that wants to come out."""
    whole = silence(1.1)
    for i in range(11):
        add(whole, ring([random.uniform(170, 240), random.uniform(700, 1100), 2100], [0.08, 0.05, 0.03], [1, 0.6, 0.3], 0.3, 0.003), i * 0.085 + random.uniform(0, 0.02), 0.4 + 0.5 * math.sin(math.pi * i / 11))
    return coins_out(whole, 0.0, 0.9, 20, 0.2)


def nan():
    """A music box. It's a bit slow, but so's the tune."""
    whole = silence(7.0)
    tune = ((0.0, 784), (0.45, 988), (0.9, 1175), (1.35, 1568), (2.25, 1319), (2.7, 1175), (3.15, 988), (4.05, 880), (4.5, 988), (4.95, 784))
    for at, pitch in tune:
        add(whole, bell(pitch, 2.2, 0.8), at, 0.55)
    for at, pitch in ((0.0, 392), (1.35, 392), (2.25, 330), (3.15, 294), (4.95, 392)):
        add(whole, bell(pitch, 2.4, 0.6), at, 0.3)
    return whole


TRICKS = {
    "lamp": lamp, "chest_came": chest_came, "chest": chest, "star": star, "on_time": on_time, "train": train, "aboard": aboard, "train_paid": train_paid,
    "boo": boo, "ghost": ghost, "runaway": runaway, "slow": slow, "camera": camera, "scratch": scratch, "lucky": lucky, "splash": splash, "throw": throw,
    "tin_01": lambda: tin(610), "tin_02": lambda: tin(690), "tin_03": lambda: tin(560), "tin_04": lambda: tin(760), "whistle": whistle, "rattle": rattle, "nan": nan,
}

if __name__ == "__main__":
    for name, make in TRICKS.items():
        save(name, make())
        print(name, round((OUT / f"{name}.wav").stat().st_size / 1024), "KB")
