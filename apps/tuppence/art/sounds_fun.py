"""The sounds of the extras: party pieces, banging the glass, the gull, Dad's dares, the prizes and the
endings. Made the same way as the rest. python sounds_fun.py"""
from sounds import *


def sweep(pitches, seconds, shape=None):
    """A tone that slides through `pitches`."""
    t = times(seconds)
    turn = 2 * np.pi * np.cumsum(np.interp(t, np.linspace(0, seconds, len(pitches)), pitches)) / RATE
    return turn, t


def boom(low=70, seconds=1.4, crack=1.0):
    t = times(seconds)
    turn, _ = sweep([low * 2.6, low, low * 0.6], seconds)
    whole = np.sin(turn) * np.exp(-t / 0.28) * 1.4
    whole += under(noise(seconds), 420) * np.exp(-t / 0.22) * 2.4
    return whole + band(noise(seconds), 900, 6000) * np.exp(-t / 0.03) * 0.6 * crack


def bang():
    """A fist on thick glass, with everything inside jumping."""
    t = times(0.8)
    whole = np.sin(2 * np.pi * (128 - 70 * t) * t) * np.exp(-t / 0.06) * 1.5 + band(noise(0.8), 180, 1500) * np.exp(-t / 0.025)
    whole += ring([310, 505, 830], [0.12, 0.09, 0.05], [0.5, 0.35, 0.2], 0.8, 0.003)
    for _ in range(16):
        add(whole, coin(2500 * 2 ** random.uniform(-0.4, 0.5), 0.8, 0.6, 0.25), 0.03 + random.beta(1.3, 4) * 0.5, random.uniform(0.08, 0.3))
    return whole


def alarm():
    """The tilt alarm: an old bell that's cross with you."""
    whole = silence(2.2)
    for i in range(34):
        add(whole, bell(1180 if i % 2 else 1240, 0.35, 1.6), i * 0.052, 0.5 * (1 - i / 60))
    t = times(2.2)
    return whole + np.sign(np.sin(2 * np.pi * 220 * t)) * np.clip(np.sin(2 * np.pi * 2.6 * t), 0, 1) * 0.12 * np.exp(-t / 1.6)


def gull():
    """The gull arrives, and says so."""
    whole = silence(1.35)
    for at, long, top in ((0.0, 0.30, 1500), (0.33, 0.26, 1620), (0.62, 0.22, 1560), (0.86, 0.36, 1440)):
        turn, t = sweep([top * 0.72, top, top * 1.04, top * 0.8], long)
        cry = np.sin(turn) + 0.7 * np.sin(2 * turn) + 0.5 * np.sin(3 * turn) + 0.3 * np.sin(4 * turn)
        rasp = 1 + 0.35 * np.sin(2 * np.pi * 62 * t)
        add(whole, band(cry * rasp, 700, 6500) * np.sin(np.pi * t / long) ** 0.6, at, 0.8)
    return whole


def flap():
    """Off it goes: one indignant squawk and a lot of wings."""
    whole = silence(1.1)
    turn, t = sweep([1900, 2300, 1300], 0.24)
    add(whole, band(np.sin(turn) + 0.8 * np.sin(2 * turn) + 0.6 * np.sin(3 * turn), 700, 7000) * np.sin(np.pi * t / 0.24) ** 0.5, 0, 0.9)
    for i in range(8):
        add(whole, band(noise(0.09), 250, 1900) * np.hanning(int(RATE * 0.09)), 0.10 + i * 0.105, 1.5 * (1 - i / 10))
    return whole


def tide():
    """A wave comes up behind the pins and goes all the way through."""
    seconds = 3.0
    t = times(seconds)
    shape = np.interp(t, [0, 0.9, 1.4, 2.0, 3.0], [0, 0.6, 1.0, 0.45, 0])
    whole = under(noise(seconds), 380) * shape * 1.8 + band(noise(seconds), 380, 2600) * shape * 1.1 + band(noise(seconds), 2600, 8000) * shape**2 * 0.55
    for _ in range(70):
        add(whole, coin(2350 * 2 ** random.uniform(-0.5, 0.5), 0.7, 0.7, 0.25), 0.5 + random.beta(2, 2) * 1.8, random.uniform(0.05, 0.22))
    return whole


def lights():
    """The switch-on: a big lever, a hum, then the whole front at once."""
    whole = silence(2.6)
    add(whole, coin(420, 1.0, 1.6, 0.4), 0, 1.0)
    add(whole, band(noise(0.06), 200, 2600) * np.linspace(1, 0, int(RATE * 0.06)), 0, 1.0)
    turn, t = sweep([60, 110, 120], 0.7)
    add(whole, (np.sin(turn) + 0.5 * np.sin(2 * turn)) * np.clip(t / 0.5, 0, 1) * 0.4, 0.1)
    return add(whole, notes([523, 659, 784, 1047, 1319, 1568, 2093], 0.055, 1.9), 0.55, 1.0)


def cannon():
    return boom(62, 1.5)


def meteor():
    """A long whistle, coming down. Then it stops."""
    whole = silence(2.9)
    turn, t = sweep([1500, 1250, 700, 420], 0.85)
    add(whole, (np.sin(turn) * 0.5 + band(noise(0.85), 500, 3000) * 0.5) * np.clip(t / 0.85, 0, 1) ** 1.5, 0, 0.7)
    add(whole, boom(48, 2.0, 1.5), 0.85, 1.2)
    for _ in range(90):
        add(whole, coin(2350 * 2 ** random.uniform(-0.5, 0.6), 0.8, 0.8, 0.25), 1.0 + random.beta(1.4, 3) * 1.6, random.uniform(0.08, 0.3))
    return whole


def bag():
    """Click, click, and then everything Nan owns."""
    whole = silence(2.6)
    add(whole, coin(1250, 1.0, 0.5, 0.2), 0.42, 0.8)
    add(whole, band(noise(0.12), 300, 2200) * np.hanning(int(RATE * 0.12)), 0.45, 0.5)
    for i in range(26):
        add(whole, coin(2900 * 2 ** random.uniform(-0.3, 0.4), 0.8, 1.0, 0.3), 0.72 + i * 0.052 + random.uniform(0, 0.03), random.uniform(0.3, 0.6))
    return whole


def dare():
    """Dad clears his throat, in the form of two bells."""
    return add(notes([988, 784], 0.13, 0.9), coin(1500, 0.6, 0.5, 0.2), 0, 0.3)


def dare_lost():
    """Two notes going down. He's not laughing. He is."""
    whole = silence(1.0)
    for i, (pitch, long) in enumerate(((330, 0.28), (262, 0.55))):
        turn, t = sweep([pitch * 1.02, pitch, pitch * 0.94], long)
        reed = np.sin(turn) + 0.6 * np.sin(2 * turn) + 0.4 * np.sin(3 * turn) + 0.25 * np.sin(5 * turn)
        add(whole, under(reed, 1800) * np.sin(np.pi * t / long) ** 0.4, i * 0.3, 0.6)
    return whole


def crunch():
    """A stick of rock: hard, sweet, and bad for you."""
    whole = add(silence(0.5), ring([1720, 2590, 3900, 5150], [0.05, 0.04, 0.03, 0.02], [1, 0.7, 0.5, 0.3], 0.5), 0)
    for at in (0.0, 0.09, 0.15):
        add(whole, band(noise(0.03), 1800, 7500) * np.linspace(1, 0, int(RATE * 0.03)), at, 0.7)
    return whole


def squawk():
    """The one word."""
    whole = silence(0.7)
    for at, long, pitches in ((0.0, 0.16, [900, 1500, 1200]), (0.22, 0.34, [1100, 1900, 1650, 900])):
        turn, t = sweep(pitches, long)
        rasp = 0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 88 * t))
        add(whole, band((np.sin(turn) + 0.8 * np.sin(2 * turn) + 0.6 * np.sin(3 * turn)) * rasp, 700, 6500) * np.sin(np.pi * t / long) ** 0.5, at, 0.8)
    return whole


def warble():
    """It says hello, probably."""
    turn, t = sweep([420, 980, 560, 1240, 760], 0.62)
    turn = turn + 2.6 * np.sin(2 * np.pi * 17 * t)
    return add(silence(0.75), (np.sin(turn) + 0.35 * np.sin(2 * turn)) * np.sin(np.pi * t / 0.62) ** 0.5, 0, 0.8)


def woof():
    """A small china woof."""
    whole = silence(0.6)
    for at, loud in ((0.0, 0.7), (0.2, 1.0)):
        turn, t = sweep([380, 560, 300], 0.13)
        bark = np.sin(turn) + 0.7 * np.sin(2 * turn) + 0.5 * np.sin(3 * turn) + band(noise(0.13), 400, 2600) * 0.5
        add(whole, under(bark, 3000) * np.sin(np.pi * t / 0.13) ** 0.5, at, loud)
    return add(whole, ring([2100, 3300, 5200], [0.09, 0.07, 0.04], [0.3, 0.2, 0.15], 0.5), 0.2, 0.8)


def coins_out(whole, start, long, many, loud=0.42):
    for _ in range(many):
        add(whole, coin(2350 * 2 ** random.uniform(-0.5, 0.6), 0.8, random.uniform(0.5, 1.2), 0.3), start + random.beta(1.5, 2.4) * long, random.uniform(0.1, loud))
    return whole


def dark():
    """The tram line: a fat blue spark, three more, and every light on the front."""
    whole = silence(4.4)
    for at, long in ((0.0, 0.5), (0.55, 0.2), (0.85, 0.35), (1.5, 0.6), (2.3, 0.25)):
        t = times(long)
        buzz = np.sign(np.sin(2 * np.pi * 100 * t)) * (0.5 + 0.5 * np.sign(noise(long))) + band(noise(long), 1500, 9000) * 0.9
        add(whole, buzz * np.exp(-t / (long * 0.6)), at, 0.55)
    add(whole, boom(55, 1.2), 0.0, 0.5)
    return coins_out(whole, 0.4, 3.2, 260)


def flood():
    seconds = 5.6
    t = times(seconds)
    shape = np.interp(t, [0, 1.8, 2.3, 3.6, 5.6], [0.1, 0.6, 1.0, 0.7, 0])
    whole = under(noise(seconds), 500) * shape * 1.6 + band(noise(seconds), 500, 3200) * shape * 0.8
    for _ in range(60):
        at, long = random.uniform(0, 3.6), random.uniform(0.04, 0.10)
        turn, g = sweep([random.uniform(260, 700), random.uniform(700, 1500)], long)
        add(whole, np.sin(turn) * np.hanning(len(turn)), at, random.uniform(0.15, 0.5))
    return coins_out(whole, 2.0, 3.0, 230, 0.34)


def gravity():
    """Off, for a bit. Then back on."""
    whole = silence(6.0)
    turn, t = sweep([190, 60, 95, 130, 170], 2.55)
    add(whole, (np.sin(turn) + 0.5 * np.sin(1.5 * turn) + 0.3 * np.sin(3.01 * turn)) * np.sin(np.pi * t / 2.55) ** 0.4, 0, 0.7)
    for i, pitch in enumerate((1568, 1976, 2349, 1865, 2794, 2093, 3136)):
        add(whole, bell(pitch, 1.4), 0.2 + i * 0.3, 0.16)
    add(whole, boom(45, 1.8, 1.6), 2.6, 1.5)
    return coins_out(whole, 2.65, 2.9, 340, 0.5)


FUN = {
    "bang": bang, "alarm": alarm, "gull": gull, "flap": flap, "tide": tide, "lights": lights, "cannon": cannon, "meteor": meteor, "bag": bag,
    "dare": dare, "dare_lost": dare_lost, "rock": crunch, "parrot": squawk, "alien": warble, "dog": woof,
    "dark": dark, "flood": flood, "gravity": gravity,
}

if __name__ == "__main__":
    for name, make in FUN.items():
        save(name, make())
        print(name, round((OUT / f"{name}.wav").stat().st_size / 1024), "KB")
