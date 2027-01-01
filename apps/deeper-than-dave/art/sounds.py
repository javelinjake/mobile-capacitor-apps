"""Every noise in the game, made from scratch. python sounds.py [name...]  (about ten seconds for the lot)"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

OUT = Path(__file__).parent.parent / "game" / "sound" / "files"
RATE = 32000
rng = np.random.default_rng(1)


def t(long):
    return np.arange(int(long * RATE)) / RATE


def noise(long):
    return rng.uniform(-1, 1, int(long * RATE))


def band(x, low=None, high=None, order=2):
    if low and high:
        return sosfilt(butter(order, [low, min(high, RATE * 0.49)], "band", fs=RATE, output="sos"), x)
    return sosfilt(butter(order, low or min(high, RATE * 0.49), "high" if low else "low", fs=RATE, output="sos"), x)


def fall(long, quick, attack=0.002):
    x = t(long)
    return np.exp(-x * quick) * np.minimum(x / attack, 1)


def tone(pitch, long, shape=((1, 1.0),), quick=6, attack=0.003, bend=0.0):
    """`shape` is (times the pitch, how loud, how much quicker it dies)."""
    x, out = t(long), np.zeros(int(long * RATE))
    for part in shape:
        times, loud, sooner = (*part, 1.0)[:3]
        way = 2 * np.pi * np.cumsum(pitch * times * (1 + bend * np.exp(-x * 30))) / RATE
        out += loud * np.sin(way) * np.exp(-x * quick * sooner)
    return out * np.minimum(x / attack, 1)


def mix(long, *parts):
    """Parts are (when, how loud, sound)."""
    out = np.zeros(int(long * RATE))
    for when, loud, sound in parts:
        at = int(when * RATE)
        n = min(len(sound), len(out) - at)
        if n > 0:
            out[at:at + n] += sound[:n] * loud
    return out


def room(x, long=0.5, wet=0.2, dark=2600):
    """A bit of a hole to stand in."""
    tail = band(noise(long), high=dark) * np.exp(-t(long) * 6 / long)
    n = len(x) + len(tail)
    far = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(tail, n), n)
    near = np.zeros(n)
    near[:len(x)] = x
    return near + far / (np.abs(far).max() + 1e-9) * np.abs(x).max() * wet


def grit(long, how_many, low, high, quick=60, spread=1.0):
    out = np.zeros(int(long * RATE))
    for _ in range(how_many):
        n = int(rng.uniform(0.004, 0.018) * RATE)
        at = int(min(rng.exponential(0.25 * long * spread), long * 0.9) * RATE)
        bit = band(rng.uniform(-1, 1, n), low * rng.uniform(0.8, 1.3), high * rng.uniform(0.8, 1.2)) * np.exp(-np.arange(n) / RATE * quick * 4)
        n = min(n, len(out) - at)
        out[at:at + n] += bit[:n] * rng.uniform(0.2, 1.0)
    return out


def dig_soft(n):
    thud = tone(rng.uniform(88, 108), 0.16, ((1, 1), (1.9, 0.3, 2)), 32, 0.002, 0.7)
    push = band(noise(0.16), 250, 1500) * fall(0.16, 26, 0.012)
    return mix(0.42, (0, 0.8, thud), (0, 0.65, push), (0.05, 0.55, grit(0.35, 26, 700, 3200)))


def dig_sand(n):
    x = t(0.30)
    push = band(noise(0.30), 1100, 6500) * np.sin(np.pi * np.minimum(x / 0.24, 1)) ** 1.3 * np.exp(-x * 5)
    return mix(0.42, (0, 0.75, push), (0, 0.35, tone(92, 0.1, quick=40, bend=0.5)), (0.10, 0.35, grit(0.3, 40, 2500, 8000)))


def dig_hard(n):
    p = rng.uniform(1500, 1900)
    ring = tone(p, 0.35, ((1, 1), (1.52, 0.5, 1.4), (2.63, 0.35, 2), (3.9, 0.2, 3)), 24, 0.0007)
    crack = band(noise(0.06), 900, 7000) * fall(0.06, 80, 0.0006)
    return mix(0.5, (0, 0.20, ring), (0, 0.9, crack), (0, 0.55, tone(150, 0.1, quick=45, bend=0.6)), (0.04, 0.6, grit(0.4, 18, 1200, 5000)))


def dig_wet(n):
    x = t(0.24)
    squelch = band(noise(0.24), 220, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * (26 + 30 * x) * x)) * np.exp(-x * 9)
    pop = tone(rng.uniform(210, 260), 0.07, quick=38, bend=-0.5)
    return mix(0.4, (0, 0.95, squelch), (0.11, 0.5, pop), (0, 0.55, tone(80, 0.14, quick=30, bend=0.5)), (0.06, 0.25, grit(0.3, 12, 500, 2000)))


def dig_glass(n):
    p = rng.choice([1318, 1568, 1760, 2093])
    out = [(0, 0.24, tone(p, 0.8, ((1, 1), (2.76, 0.4, 1.8), (5.4, 0.2, 3)), 7, 0.0008)), (0, 0.6, band(noise(0.05), 2500, 9000) * fall(0.05, 90, 0.0005))]
    for k in range(5):
        out.append((0.04 + 0.05 * k, 0.07, tone(p * rng.choice([1.5, 2, 2.5, 3]), 0.4, quick=14, attack=0.0008)))
    return mix(0.85, *out)


def poke(n):
    """A toothpick, going into a garden."""
    return mix(0.12, (0, 0.5, band(noise(0.03), 1800, 7000) * fall(0.03, 150, 0.0006)), (0, 0.4, tone(rng.uniform(900, 1100), 0.05, quick=70, attack=0.0008, bend=-0.2)), (0.02, 0.3, grit(0.09, 5, 1800, 6000)))


def tink(n):
    """Cutlery."""
    p = rng.uniform(2300, 2700)
    ring = tone(p, 0.30, ((1, 1), (2.71, 0.45, 1.5), (5.1, 0.2, 2.5)), 20, 0.0006)
    return mix(0.34, (0, 0.35, ring), (0, 0.6, band(noise(0.04), 1200, 6500) * fall(0.04, 90, 0.0006)), (0.02, 0.4, grit(0.16, 10, 1300, 5000)))


def scrape(n):
    """A blade going in."""
    x = t(0.17)
    slide = band(noise(0.17), 900, 5200) * np.sin(np.pi * np.minimum(x / 0.13, 1)) ** 0.8 * np.exp(-x * 9)
    return mix(0.36, (0, 0.8, slide), (0, 0.14, tone(rng.uniform(1150, 1350), 0.22, ((1, 1), (2.4, 0.4, 1.6)), 22, 0.002)), (0, 0.6, tone(120, 0.10, quick=42, bend=0.5)), (0.05, 0.4, grit(0.25, 16, 900, 4000)))


def clang(n):
    """The pick."""
    p = rng.uniform(1350, 1500)
    ring = tone(p, 0.5, ((1, 1), (1.47, 0.6, 1.2), (2.56, 0.4, 1.8), (4.1, 0.25, 2.6)), 13, 0.0006)
    return mix(0.6, (0, 0.30, ring), (0, 0.8, band(noise(0.05), 800, 6500) * fall(0.05, 80, 0.0005)), (0, 0.8, tone(105, 0.14, quick=32, bend=0.7)), (0.04, 0.5, grit(0.35, 20, 900, 4500)))


def rattle(n):
    """One bite of the road drill: three quick knocks and the motor under them."""
    parts = []
    for k in range(3):
        parts.append((k * 0.052, 0.8 - 0.08 * k, band(noise(0.045), 350, 3600) * fall(0.045, 75, 0.001)))
        parts.append((k * 0.052, 0.8, tone(rng.uniform(92, 104), 0.06, ((1, 1), (2.1, 0.4, 1.5)), 48, 0.001, 0.4)))
        parts.append((k * 0.052, 0.12, tone(rng.uniform(1500, 1700), 0.07, ((1, 1), (2.3, 0.4, 1.4)), 45, 0.0006)))
    return mix(0.28, *parts, (0.02, 0.35, grit(0.22, 14, 900, 3800)))


def patter(n):
    return grit(0.7, 34, 500, 2600, 40, 1.4) * 0.8


def step(n):
    return mix(0.16, (0, 0.8, tone(rng.uniform(100, 125), 0.09, quick=52, bend=0.4)), (0, 0.4, band(noise(0.07), 500, 2200) * fall(0.07, 60, 0.004)))


def land():
    return mix(0.5, (0, 1, tone(72, 0.22, ((1, 1), (2.1, 0.3, 2)), 20, 0.002, 0.8)), (0, 0.5, band(noise(0.2), 200, 1400) * fall(0.2, 24)), (0.05, 0.4, grit(0.4, 26, 500, 2600)))


def voice(notes, long, gap=0.0, breath=0.05, big=1.0):
    """Somebody saying something, near enough. Notes are (pitch, vowel, how long)."""
    vowels = {"oo": (330, 870, 2250), "oh": (470, 920, 2500), "ah": (700, 1180, 2500), "eh": (530, 1720, 2450), "ee": (300, 2200, 2950), "mm": (240, 900, 2100)}
    pitch, forms, loud = [], [], []
    for p, v, l in notes:
        n = int(l * RATE)
        x = np.linspace(0, 1, n)
        pitch.append(np.linspace(p[0], p[1], n) if isinstance(p, tuple) else np.full(n, p))
        forms.append(np.tile(vowels[v], (n, 1)))
        loud.append((0.45 if v == "mm" else 1.0) * np.minimum(np.minimum(x / 0.18, (1 - x) / 0.25), 1))
    pitch, forms, loud = np.concatenate(pitch), np.concatenate(forms).astype(float), np.concatenate(loud)
    smooth = np.hanning(int(0.045 * RATE))
    smooth /= smooth.sum()
    forms = np.stack([np.convolve(np.pad(forms[:, k], (len(smooth) // 2, len(smooth) // 2), "edge"), smooth, "same")[len(smooth) // 2:len(smooth) // 2 + len(forms)] for k in range(3)], 1)
    x = np.arange(len(pitch)) / RATE
    pitch = pitch * (1 + 0.012 * np.sin(2 * np.pi * 5.2 * x))
    way = np.cumsum(pitch) / RATE
    out = np.zeros(len(pitch))
    for k in range(1, 26):
        freq = pitch * k
        gain = sum(g / (1 + ((freq - forms[:, f] * big) / w) ** 2) for f, w, g in ((0, 90, 1.0), (1, 120, 0.5), (2, 180, 0.22)))
        out += gain * np.sin(2 * np.pi * way * k) / k ** 0.35
    out += band(noise(len(out) / RATE + 0.001)[:len(out)], 600, 3000) * breath
    return mix(long, (gap, 0.5, out * loud))


def oof():
    return voice([((210, 150), "oo", 0.15), ((150, 120), "oh", 0.10)], 0.4, breath=0.2)


def effort(n):
    return voice([((165 + n * 9, 135), "mm", 0.11)], 0.2, breath=0.3)


def morning(n):
    lines = (
        [((150, 175), "oh", 0.17), ((175, 130), "ee", 0.16), ((128, 118), "mm", 0.16)],
        [((130, 160), "eh", 0.12), ((165, 150), "oh", 0.13), ((150, 180), "ah", 0.14), ((170, 115), "ee", 0.22)],
        [((120, 125), "mm", 0.16), ((150, 190), "ah", 0.16), ((165, 120), "oh", 0.24)],
    )
    return room(voice(lines[n], 0.85, big=0.94), 0.25, 0.10)


def coin(n):
    p = (2093, 2349, 2637, 3136)[n]
    return mix(0.6, (0, 0.5, tone(p, 0.1, ((1, 1), (2.4, 0.5, 2)), 20, 0.0008)), (0.055, 0.6, tone(p * 1.335, 0.5, ((1, 1), (2.4, 0.4, 2), (3.9, 0.2, 3)), 9, 0.0008)))


def till():
    bell = tone(2637, 0.9, ((1, 1), (2.0, 0.4, 1.5), (3.01, 0.25, 2), (5.2, 0.1, 3)), 5, 0.001)
    return mix(1.1, (0, 0.7, band(noise(0.07), 700, 4500) * fall(0.07, 50)), (0.07, 0.6, band(noise(0.09), 400, 3000) * fall(0.09, 40)), (0.12, 0.5, bell), (0.16, 0.35, grit(0.4, 16, 3000, 9000, 40)))


def loose():
    """A find coming free: a pop, and three notes that say it was worth it."""
    pop = tone(300, 0.10, quick=32, bend=-0.6)
    parts = [(0, 0.9, pop)]
    for n, p in enumerate((784, 988, 1175)):
        parts.append((0.06 + n * 0.075, 0.42, tone(p, 0.6, ((1, 1), (2, 0.35, 1.6), (4, 0.15, 3)), 8, 0.002)))
    return room(mix(0.9, *parts), 0.4, 0.15, 5000)


def first():
    parts = []
    for n, p in enumerate((523, 659, 784, 1047, 1319)):
        parts.append((n * 0.085, 0.36, tone(p, 1.3, ((1, 1), (2, 0.5, 1.4), (3, 0.2, 2), (4, 0.12, 3)), 3.8, 0.003)))
    for n in range(14):
        parts.append((0.4 + n * 0.045, 0.07, tone(rng.choice([2093, 2637, 3136, 4186]), 0.4, quick=12, attack=0.001)))
    return room(mix(1.8, *parts), 0.7, 0.2, 6000)


def broke():
    return mix(0.6, (0, 0.8, band(noise(0.08), 800, 6000) * fall(0.08, 50, 0.0008)), (0, 0.5, tone(190, 0.2, quick=22, bend=0.4)), (0.05, 0.8, grit(0.5, 22, 1800, 7000, 40)), (0.12, 0.30, tone(392, 0.28, ((1, 1), (2, 0.3)), 9)), (0.26, 0.30, tone(311, 0.34, ((1, 1), (2, 0.3)), 9)))


def tin(n):
    p = (620, 700, 780)[n]
    return mix(0.6, (0, 0.55, tone(p, 0.5, ((1, 1), (2.32, 0.7, 1.4), (3.87, 0.5, 2), (5.6, 0.3, 3)), 13, 0.0008)), (0, 0.6, band(noise(0.04), 900, 6000) * fall(0.04, 90, 0.0006)))


def full():
    return mix(0.5, (0, 0.6, tone(330, 0.3, ((1, 1), (2.32, 0.6, 1.5), (3.9, 0.3, 2)), 18, 0.001)), (0.13, 0.6, tone(294, 0.35, ((1, 1), (2.32, 0.6, 1.5), (3.9, 0.3, 2)), 15, 0.001)))


def tap():
    return mix(0.12, (0, 0.8, tone(520, 0.08, ((1, 1), (2, 0.3)), 60, 0.001, 0.3)))


def buy():
    parts = [(0, 0.8, mix(0.3, (0, 1, tone(140, 0.1, quick=40, bend=0.6)), (0.0, 0.5, band(noise(0.05), 1200, 5000) * fall(0.05, 80))))]
    for n, p in enumerate((587, 740, 880, 1175)):
        parts.append((0.08 + n * 0.07, 0.36, tone(p, 0.7, ((1, 1), (2, 0.4, 1.6), (3, 0.15, 2.4)), 7, 0.002)))
    return room(mix(1.0, *parts), 0.4, 0.14, 6000)


def brass(p, long, loud=1.0):
    x = t(long)
    swell = np.minimum(x / 0.05, 1) * np.minimum((long - x) / 0.10, 1)
    return loud * swell * sum(np.sin(2 * np.pi * p * k * x + 0.02 * k * np.sin(2 * np.pi * 5 * x)) / k * np.exp(-((k - 1) * (0.42 - 0.18 * swell))) for k in range(1, 10))


def deeper():
    """Something to shout about."""
    parts = [(0, 0.34, brass(392, 0.16)), (0.17, 0.34, brass(392, 0.16)), (0.34, 0.34, brass(523, 0.62)), (0.34, 0.24, brass(659, 0.62)), (0.34, 0.22, brass(784, 0.62))]
    return room(mix(1.15, *parts), 0.6, 0.18, 4000)


def through():
    """Breaking into somewhere."""
    fall_ = band(noise(1.2), high=900) * np.exp(-t(1.2) * 4) * (1 + 0.6 * np.sin(2 * np.pi * 9 * t(1.2)))
    return room(mix(1.8, (0, 0.9, tone(58, 0.6, ((1, 1), (1.7, 0.5)), 7, 0.003, 0.6)), (0, 0.8, fall_), (0.1, 0.8, grit(1.4, 90, 500, 3200, 30, 1.2))), 0.9, 0.3, 2000)


def bell():
    shape = ((0.5, 0.35, 0.5), (1, 1, 1), (1.19, 0.6, 1.2), (1.5, 0.5, 1.4), (2, 0.6, 1.8), (2.74, 0.3, 2.4), (4.1, 0.15, 3.5))
    one = tone(660, 2.2, shape, 1.9, 0.001)
    return room(mix(2.6, (0, 0.4, one), (0.42, 0.36, one)), 0.8, 0.2, 5000)


def train():
    x = t(3.6)
    rush = band(noise(3.6), 120, 1400) * np.interp(x, [0, 0.8, 2.2, 3.0, 3.6], [0.05, 0.7, 0.5, 0.08, 0])
    squeal = np.sin(2 * np.pi * np.cumsum(np.interp(x, [0, 1.2, 2.6, 3.6], [2300, 2300, 1700, 1500])) / RATE) * np.interp(x, [0, 1.2, 1.7, 2.5, 2.8], [0, 0, 0.10, 0.05, 0])
    parts = [(0, 0.9, rush), (0, 0.8, squeal)]
    when, gap = 0.1, 0.19
    while when < 2.7:
        parts.append((when, 0.5, tone(85, 0.12, ((1, 1), (3.1, 0.3, 2)), 30, 0.002, 0.3)))
        parts.append((when + 0.06, 0.35, tone(95, 0.12, ((1, 1), (3.1, 0.3, 2)), 30, 0.002, 0.3)))
        gap *= 1.10
        when += gap
    parts.append((2.85, 0.5, band(noise(0.6), 1500, 7000) * fall(0.6, 8, 0.02)))
    return room(mix(3.6, *parts), 0.7, 0.2, 2200)


def wipe():
    x = t(0.5)
    return mix(0.55, (0, 0.6, band(noise(0.5), 300, 2400) * np.sin(np.pi * x / 0.5) ** 2), (0.05, 0.4, grit(0.45, 40, 600, 3000)))


# Loops. The end runs into the beginning.

def loop(x, over=0.5):
    n = int(over * RATE)
    ramp = np.linspace(0, 1, n)
    out = x[n:].copy()
    out[-n:] = out[-n:] * np.sqrt(1 - ramp) + x[:n] * np.sqrt(ramp)
    return out


def garden():
    long = 24.5
    parts = [(0, 0.05, band(noise(long), 200, 900) * (0.7 + 0.3 * np.sin(2 * np.pi * t(long) / 6)))]
    for _ in range(26):
        when, kind, p, loud = rng.uniform(0, long - 1.6), rng.integers(3), rng.uniform(2600, 4200), rng.uniform(0.03, 0.12)
        if kind == 0:
            for n in range(rng.integers(3, 8)):
                x = t(0.07)
                parts.append((when + n * 0.11, loud, np.sin(2 * np.pi * np.cumsum(p * (1 + 0.25 * np.sin(np.pi * x / 0.07))) / RATE) * np.sin(np.pi * x / 0.07) ** 2))
        elif kind == 1:
            for n, q in enumerate((1.0, 0.8, 0.94, 0.75)):
                x = t(0.15)
                parts.append((when + n * 0.19, loud, np.sin(2 * np.pi * p * q * x + 2 * np.sin(2 * np.pi * 28 * x)) * np.sin(np.pi * x / 0.15) ** 2))
        else:
            for n in range(3):
                x = t(0.26)
                parts.append((when + n * 0.36, loud * 0.8, np.sin(2 * np.pi * np.cumsum(np.interp(x, [0, 0.1, 0.26], [560, 620, 520])) / RATE) * np.sin(np.pi * x / 0.26)))
    return loop(room(mix(long, *parts), 0.5, 0.14, 6000)[:int(long * RATE)])


def underground():
    long = 20.5
    low = band(noise(long), high=130) * 1.1 + band(noise(long), 150, 420) * 0.10 * (1 + 0.6 * np.sin(2 * np.pi * t(long) / 7))
    parts = [(0, 0.30, low)]
    for _ in range(13):
        p = rng.uniform(900, 1700)
        parts.append((rng.uniform(0, long - 1), rng.uniform(0.05, 0.16), tone(p, 0.16, ((1, 1), (2.1, 0.2)), 30, 0.001, -0.35)))
    for _ in range(4):
        parts.append((rng.uniform(0, long - 1), 0.10, grit(0.8, 16, 500, 2200, 40)))
    return loop(room(mix(long, *parts), 1.2, 0.4, 2600)[:int(long * RATE)])


def winch():
    long = 3.7
    x = t(long)
    parts = [(0, 0.10, band(noise(long), 150, 700) * (0.8 + 0.2 * np.sin(2 * np.pi * 4 * x)))]
    for n in range(int(long / 0.1)):
        parts.append((n * 0.1, 0.32 if n % 4 else 0.46, tone(900 if n % 2 else 780, 0.05, ((1, 1), (2.7, 0.5, 1.5)), 85, 0.0006)))
    for n in range(4):
        y = t(0.5)
        parts.append((0.2 + n * 0.8, 0.05, np.sin(2 * np.pi * np.cumsum(420 + 90 * np.sin(2 * np.pi * 1.6 * y)) / RATE) * np.sin(np.pi * y / 0.5) ** 2))
    return loop(mix(long, *parts), 0.5)


def humming():
    """Dave, through several feet of earth. He only knows the one."""
    tune = ((196, 0.42), (196, 0.22), (220, 0.42), (247, 0.42), (196, 0.42), (165, 0.62), (147, 0.42), (165, 0.42), (196, 0.62), (0, 0.4), (247, 0.42), (247, 0.22), (262, 0.42), (247, 0.42), (220, 0.42), (196, 0.62), (165, 0.42), (185, 0.42), (196, 0.82), (0, 0.6))
    parts, when = [], 0.0
    for p, long in tune:
        if p:
            parts.append((when, 1.0, voice([(p, "mm", long * 0.96)], long, breath=0.02)))
        when += long
    return band(room(mix(when, *parts), 0.6, 0.35, 900)[:int(when * RATE)], high=1200)


def spade_far(n):
    return band(room(dig_soft(n), 0.5, 0.4, 700), high=650) * 1.6


MANY = {"dig_soft": (dig_soft, 5), "dig_sand": (dig_sand, 5), "dig_hard": (dig_hard, 5), "dig_wet": (dig_wet, 5), "dig_glass": (dig_glass, 5), "patter": (patter, 3), "step": (step, 4), "effort": (effort, 3), "morning": (morning, 3), "coin": (coin, 4), "tin": (tin, 3), "spade_far": (spade_far, 3), "poke": (poke, 3), "tink": (tink, 3), "scrape": (scrape, 3), "clang": (clang, 3), "rattle": (rattle, 4)}
ONCE = {f.__name__: f for f in (land, oof, till, loose, first, broke, full, tap, buy, deeper, through, bell, train, wipe)}
LOOPS = {f.__name__: f for f in (garden, underground, winch, humming)}


def write(name, sound, peak=0.86):
    sound = sound - np.mean(sound)
    sound = np.tanh(sound / (np.abs(sound).max() + 1e-9) * 1.15) / np.tanh(1.15) * peak
    if name not in LOOPS:
        n = min(len(sound), int(0.012 * RATE))
        sound[-n:] *= np.linspace(1, 0, n)
    path = OUT / f"{name}.wav"
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((sound * 32767).astype("<i2").tobytes())
    if name in LOOPS:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(path), "-c:a", "libvorbis", "-q:a", "3", str(path.with_suffix(".ogg"))], check=True)
        path.unlink()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    only = sys.argv[1:]
    for name, (make, many) in MANY.items():
        for n in range(many):
            if not only or name in only:
                write(f"{name}_{n + 1}", make(n))
    for name, make in {**ONCE, **LOOPS}.items():
        if not only or name in only:
            write(name, make())
    print(sum(f.stat().st_size for f in OUT.glob("*.*g")) // 1000, "KB of loops,", sum(f.stat().st_size for f in OUT.glob("*.wav")) // 1000, "KB of the rest")


if __name__ == "__main__":
    main()
