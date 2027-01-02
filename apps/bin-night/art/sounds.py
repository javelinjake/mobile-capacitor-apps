"""Every noise in the game, made from sums: python sounds.py

Nothing's recorded, not even whoever's shouting. The night, the rain, the party and the light's hum go round and
round, so their ends are joined up.
"""
import numpy as np

from noises import above, band, below, fall, glide, joined, keep, noise, put, random, rings, room, throat, time


# ---- Feet ----


def paw(k):
    t = time(0.09)
    return below(noise(0.09), 900 + 140 * k) * fall(t, 75) + 0.5 * glide(t, 190 + 20 * k, 90, 60) * fall(t, 60) + 0.10 * band(noise(0.09), 3000, 7000) * fall(t, 190)


def grass(k):
    t = time(0.16)
    return band(noise(0.16), 1800 + 300 * k, 7500) * np.exp(-(((t - 0.035) / 0.030) ** 2)) + 0.5 * below(noise(0.16), 500) * fall(t, 60)


def gravel(k):
    whole = np.zeros(int(0.30 * 32000))
    for _ in range(26):
        at = abs(random.normal(0.03, 0.055))
        f = random.uniform(1800, 6500)
        t = time(0.03)
        put(whole, np.sin(2 * np.pi * f * t) * fall(t, 260) * random.uniform(0.2, 1.0) + band(noise(0.03), 1500, 9000) * fall(t, 200) * 0.4, min(at, 0.25))
    return whole


def wood(k):
    return rings(0.22, [(170 + 22 * k, 1.0), (395 + 30 * k, 0.5), (720, 0.25), (1310, 0.12)], 34) + 0.5 * below(noise(0.22), 1400) * fall(time(0.22), 90)


def plastic(k):
    return rings(0.30, [(112 + 9 * k, 1.0), (205, 0.6), (338, 0.35), (610, 0.15)], 17) + 0.35 * band(noise(0.30), 300, 2200) * fall(time(0.30), 50)


def tin(k):
    return room(rings(0.50, [(310 + 25 * k, 0.8), (713, 0.7), (1187, 0.5), (1930, 0.4), (3120, 0.2)], 11) + 0.4 * band(noise(0.5), 900, 6000) * fall(time(0.5), 60), 0.3, 0.1)


def glass(k):
    return rings(0.35, [(880 + 60 * k, 0.7), (1730, 0.6), (2960, 0.4), (4210, 0.25)], 20) + 0.4 * below(noise(0.35), 900) * fall(time(0.35), 50)


def cloth(k):
    t = time(0.2)
    return band(noise(0.2), 200, 1600) * np.exp(-(((t - 0.04) / 0.035) ** 2)) + 0.6 * glide(t, 140, 70, 30) * fall(t, 30)


def splash(k):
    t = time(0.75)
    whole = band(noise(0.75), 500, 5500) * fall(t, 7.5, 0.012) * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * t))
    for _ in range(14):
        f = random.uniform(450, 1500)
        b = time(0.07)
        put(whole, np.sin(2 * np.pi * np.cumsum(f * (1 + 7 * b)) / 32000) * fall(b, 42, 0.004) * random.uniform(0.3, 1.0), random.uniform(0.02, 0.6))
    return room(whole, 0.3, 0.12)


def boing():
    t = time(0.75)
    wobble = 150 + 70 * np.sin(2 * np.pi * 9.5 * t) * np.exp(-t * 4) + 120 * np.exp(-t * 18)
    return np.sin(2 * np.pi * np.cumsum(wobble) / 32000) * fall(t, 5.5, 0.004) + 0.3 * rings(0.75, [(520, 1.0), (1040, 0.4)], 7) * np.abs(np.sin(2 * np.pi * 9.5 * t))


# ---- Things ----


def lid():
    """The loudest thing on the street."""
    whole = np.zeros(int(1.3 * 32000))
    put(whole, 1.3 * plastic(0), 0.0)
    for at, much in [(0.0, 1.0), (0.17, 0.75), (0.30, 0.5), (0.39, 0.32), (0.45, 0.2)]:
        put(whole, much * (rings(0.5, [(148, 1.0), (263, 0.8), (431, 0.5), (905, 0.35), (1720, 0.2)], 12) + 0.5 * band(noise(0.5), 500, 5000) * fall(time(0.5), 32)), at)
    return room(np.tanh(whole * 0.8), 0.7, 0.28)


def creak():
    t = time(0.6)
    pitch = 210 + 90 * np.sin(2 * np.pi * 1.1 * t) + 30 * np.sin(2 * np.pi * 6 * t)
    teeth = (np.cumsum(pitch) / 32000 % 1.0) < 0.12
    return band(teeth * 1.0, 500, 3200) * np.sin(np.pi * t / 0.6) ** 0.7


def bone():
    whole = np.zeros(int(0.50 * 32000))
    for at, f in [(0.0, 659), (0.075, 988)]:
        t = time(0.35)
        put(whole, (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 20)) * fall(t, 11), at)
    t = time(0.07)
    for at in (0.0, 0.05):
        put(whole, band(noise(0.07), 1200, 6500) * fall(t, 70) * 0.5, at)
    return room(whole, 0.4, 0.16)


def shoe():
    whole = np.zeros(int(1.0 * 32000))
    for i, f in enumerate([523, 659, 784, 1047]):
        t = time(0.6)
        put(whole, (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 3.0 * t) * np.exp(-t * 14)) * fall(t, 7), i * 0.075)
    return room(whole, 0.6, 0.22)


def leap():
    t = time(0.20)
    return band(noise(0.20), 500, 2600) * np.exp(-(((t - 0.07) / 0.05) ** 2))


def push():
    t = time(0.55)
    return band(noise(0.55), 250, 2400) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t))) * np.sin(np.pi * t / 0.55) + 0.3 * rings(0.55, [(240, 1.0), (560, 0.5)], 20)


def brick():
    whole = np.zeros(int(0.9 * 32000))
    for at, much in [(0.0, 1.0), (0.13, 0.45), (0.22, 0.25)]:
        t = time(0.3)
        put(whole, much * (glide(t, 210, 62, 30) * fall(t, 16) + 0.8 * below(noise(0.3), 3800) * fall(t, 34) + 0.3 * rings(0.3, [(980, 1.0), (1730, 0.6)], 40)), at)
    return room(whole, 0.8, 0.3)


def click():
    """A relay in a box on a wall, and then the light. Only the bins are louder."""
    whole = np.zeros(int(0.5 * 32000))
    for at, much in [(0.0, 1.0), (0.030, 0.8)]:
        put(whole, much * (rings(0.16, [(1450, 1.0), (2900, 0.6), (4700, 0.4)], 46) + band(noise(0.16), 1200, 9000) * fall(time(0.16), 90)), at)
        put(whole, much * 1.1 * glide(time(0.14), 420, 150, 40) * fall(time(0.14), 30), at)
    t = time(0.45)
    put(whole, 0.20 * np.sin(2 * np.pi * 100 * t) * fall(t, 5, 0.05) + 0.10 * np.sin(2 * np.pi * 3520 * t) * fall(t, 9), 0.03)
    return room(np.tanh(whole * 1.6), 0.5, 0.25)


def tap():
    t = time(0.06)
    return glide(t, 620, 380, 60) * fall(t, 70) + 0.2 * band(noise(0.06), 2000, 6000) * fall(t, 190)


def stamp():
    t = time(0.3)
    return below(noise(0.3), 1100) * fall(t, 40) + glide(t, 260, 110, 30) * fall(t, 20) + 0.25 * np.sin(2 * np.pi * 784 * t) * fall(t, 12)


# ---- Anybody with a throat ----


def oi(high):
    """Somebody in a dressing gown."""
    f = 212 if high else 128
    k = 1.16 if high else 1.0
    said = throat(0.62, [(0, f * 1.05), (0.25, f * 1.55), (0.6, f * 1.35), (1, f * 0.85)], [
        ([(0, 560 * k), (0.45, 540 * k), (0.8, 350 * k), (1, 330 * k)], 90, 1.0),
        ([(0, 850 * k), (0.40, 950 * k), (0.8, 2050 * k), (1, 2150 * k)], 120, 0.9),
        ([(0, 2450 * k), (1, 2750 * k)], 170, 0.5),
    ], 0.03, 0.06)
    t = time(0.62)
    return room(said * np.minimum(t / 0.03, 1) * np.clip((0.62 - t) / 0.16, 0, 1), 0.9, 0.35)


def bark(size=1.0):
    whole = np.zeros(int((0.55 if size == 1.0 else 0.3) * 32000))
    for at in ([0.0, 0.27] if size == 1.0 else [0.0]):
        said = throat(0.17, [(0, 250 * size), (0.25, 430 * size), (1, 200 * size)], [
            ([(0, 500), (0.3, 850), (1, 500)], 160, 1.0), ([(0, 1100), (0.3, 1500), (1, 1000)], 220, 0.8), ([(0, 2700), (1, 2500)], 300, 0.4),
        ], 0.10, 0.35)
        t = time(0.17)
        put(whole, said * np.minimum(t / 0.008, 1) * np.exp(-t * 9), at)
    return room(whole, 0.6, 0.25)


def cat():
    said = throat(0.55, [(0, 520), (0.3, 880), (0.7, 760), (1, 420)], [([(0, 800), (0.4, 1300), (1, 900)], 150, 1.0), ([(0, 1900), (1, 2300)], 220, 0.8)], 0.06, 0.15)
    t = time(0.55)
    hiss = above(noise(0.55), 2600) * np.exp(-(((t - 0.36) / 0.14) ** 2)) * 0.10
    return room(said / np.abs(said).max() * np.sin(np.pi * np.minimum(t / 0.55, 1)) ** 0.6 + hiss, 0.5, 0.2)


def hen():
    whole = np.zeros(int(1.1 * 32000))
    for at, long, f in [(0.0, 0.07, 520), (0.11, 0.07, 560), (0.21, 0.07, 540), (0.32, 0.34, 820), (0.72, 0.07, 560), (0.83, 0.20, 760)]:
        said = throat(long, [(0, f * 0.8), (0.3, f * 1.25), (1, f * 0.9)], [([(0, 1150), (1, 1500)], 190, 1.0), ([(0, 2600), (1, 3100)], 260, 0.7)], 0.09, 0.2)
        t = time(long)
        put(whole, said / np.abs(said).max() * np.sin(np.pi * t / long) ** 0.5, at)
    for i in range(9):
        t = time(0.05)
        put(whole, band(noise(0.05), 300, 1800) * fall(t, 60) * 0.35, 0.3 + i * 0.055)
    return room(whole, 0.5, 0.2)


def stir():
    """Her in the deckchair. "Hm?" """
    said = throat(0.42, [(0, 170), (0.5, 185), (1, 300)], [([(0, 270), (1, 300)], 70, 1.0), ([(0, 1100), (1, 1300)], 200, 0.12)], 0.03, 0.03)
    t = time(0.42)
    return room(said * np.sin(np.pi * t / 0.42) ** 0.5, 0.5, 0.2)


def snore():
    t = time(1.5)
    return band(noise(1.5), 120, 900) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 27 * t))) * np.sin(np.pi * t / 1.5) ** 2


def pigeons():
    whole = np.zeros(int(1.6 * 32000))
    for i in range(34):
        t = time(0.07)
        put(whole, band(noise(0.07), 400, 3800) * np.exp(-(((t - 0.02) / 0.014) ** 2)) * np.exp(-i * 0.07) * random.uniform(0.6, 1.0), i * 0.042 + random.uniform(0, 0.02))
    return room(whole, 0.6, 0.2)


# ---- How it went ----


def pluck(f, long=0.9, soft=1.0):
    t = time(long)
    return sum(np.sin(2 * np.pi * f * n * t) * np.exp(-t * (3.5 + n * 2.2)) / n**1.5 for n in range(1, 6)) * np.minimum(t / 0.003, 1) * soft


def away():
    """Over the fence. A bit of pizzicato, on tiptoe and then not."""
    whole = np.zeros(int(3.0 * 32000))
    beat = 0.145
    for i, f in [(0, 196.0), (1, 246.9), (2, 293.7), (3, 392.0), (4, 370.0), (5, 293.7), (6, 392.0), (8, 493.9), (10, 587.3)]:
        put(whole, pluck(f * 2, 1.0), i * beat)
    for i, f in [(0, 98.0), (3, 146.8), (6, 98.0), (10, 98.0)]:
        put(whole, pluck(f, 1.1, 1.3), i * beat)
    for f in (392.0, 493.9, 587.3, 784.0):
        put(whole, pluck(f, 1.5, 0.6), 10 * beat)
    return room(whole, 1.0, 0.25)


def seen():
    """Not over the fence."""
    whole = np.zeros(int(1.9 * 32000))
    for i, f in enumerate([392.0, 370.0, 349.2, 277.2]):
        put(whole, pluck(f, 1.0), i * 0.19)
        put(whole, pluck(f / 2, 1.0, 1.1), i * 0.19)
    return room(whole, 0.9, 0.22)


# ---- What's always going on ----


def cricket(t, pitch, rate, starts):
    chirp = np.maximum(0, np.sin(2 * np.pi * rate * t + starts)) ** 6
    return np.sin(2 * np.pi * pitch * t) * chirp * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t))


def night(long=19.0):
    t = time(long + 1.0)
    whole = 0.030 * below(noise(long + 1.0), 380) * (1 + 0.4 * np.sin(2 * np.pi * 0.07 * t))
    for pitch, rate, starts, much in [(4150, 2.1, 0.0, 0.010), (4480, 1.7, 2.0, 0.006), (3890, 2.6, 4.0, 0.004)]:
        whole += much * cricket(t, pitch, rate, starts) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * t + starts))
    # An owl, a long way off, and a car on the main road.
    for at, f in [(6.0, 385), (6.9, 360), (7.25, 380), (7.5, 352)]:
        o = time(0.5)
        put(whole, 0.011 * np.sin(2 * np.pi * np.cumsum(f * (1 - 0.10 * o)) / 32000) * np.sin(np.pi * o / 0.5) ** 2, at)
    car = time(6.0)
    put(whole, 0.05 * band(noise(6.0), 90, 420) * np.exp(-(((car - 3.0) / 1.2) ** 2)), 11.5)
    return joined(room(whole, 0.8, 0.3)[: len(t)])


def rain(long=9.0):
    whole = 0.25 * band(noise(long + 1.0), 700, 8500) + 0.5 * below(noise(long + 1.0), 300)
    for _ in range(520):
        t = time(0.03)
        put(whole, glide(t, random.uniform(900, 2800), 500, 50) * fall(t, 130) * random.uniform(0.3, 1.8), random.uniform(0, long + 0.9))
    return joined(whole)


def party(bars=4):
    """Next door but one, through a wall. It's always that song."""
    beat = 0.5
    long = bars * 4 * beat
    whole = np.zeros(int((long + 1.0) * 32000))
    notes = [55.0, 55.0, 65.4, 73.4, 82.4, 82.4, 73.4, 65.4]
    for i in range(bars * 4 + 2):
        t = time(0.30)
        put(whole, glide(t, 150, 48, 30) * fall(t, 12) * 1.6, i * beat)
        b = time(0.24)
        put(whole, sum(np.sin(2 * np.pi * notes[i // 2 % 8] * n * b) / n for n in (1, 2, 3)) * fall(b, 9, 0.006) * 0.9, (i + 0.5) * beat)
        if i % 2:
            put(whole, band(noise(0.16), 900, 5000) * fall(time(0.16), 30) * 0.5, i * beat)
    tune = [440, 0, 523, 440, 587, 523, 440, 392, 440, 0, 523, 587, 659, 587, 523, 440]
    for i, f in enumerate(tune * (bars // 2)):
        if f:
            t = time(0.22)
            put(whole, np.sign(np.sin(2 * np.pi * f * t)) * fall(t, 9, 0.01) * 0.22, i * beat * 0.5)
    return joined(below(room(whole, 0.4, 0.15)[: int((long + 1.0) * 32000)], 1300), 1.0)


def hum(long=2.0):
    t = time(long + 0.5)
    return joined(sum(np.sin(2 * np.pi * 100 * n * t + n) / n**1.2 for n in range(1, 9)) + 0.15 * band(noise(long + 0.5), 1500, 5000), 0.5)


if __name__ == "__main__":
    for kind in (paw, grass, gravel, wood):
        for k in range(3):
            keep(f"{kind.__name__}_{k}", kind(k), 0.6)
    for kind in (plastic, tin, glass, cloth, splash):
        keep(kind.__name__, kind(0), 0.75)
    for kind in (boing, lid, creak, bone, shoe, leap, push, brick, click, tap, stamp, cat, hen, stir, snore, pigeons, away, seen):
        keep(kind.__name__, kind(), 0.85 if kind in (lid, brick, hen) else 0.8 if kind is click else 0.65)
    keep("oi_low", oi(False), 0.85)
    keep("oi_high", oi(True), 0.85)
    keep("bark", bark(), 0.85)
    keep("woof", bark(1.12), 0.7)
    keep("night", night(), 0.5, True)
    keep("rain", rain(), 0.5, True)
    keep("party", party(), 0.6, True)
    keep("hum", hum(), 0.4, True)
    print()
