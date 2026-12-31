"""Every noise in the game, made from sums: python sounds.py

Nothing's recorded. The night and the evening go round and round, so their ends are joined up.
"""
import pathlib
import wave

import numpy as np
from scipy import signal

RATE = 32000
OUT = pathlib.Path(__file__).parent.parent / "game" / "sound" / "files"
random = np.random.default_rng(77)


def time(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def noise(seconds):
    return random.standard_normal(int(seconds * RATE))


def band(x, low, high, order=2):
    return signal.sosfilt(signal.butter(order, [low, min(high, RATE / 2 - 100)], "band", fs=RATE, output="sos"), x)


def below(x, high, order=2):
    return signal.sosfilt(signal.butter(order, high, "low", fs=RATE, output="sos"), x)


def fall(t, quick, attack=0.002):
    return np.minimum(t / attack, 1) * np.exp(-t * quick)


def glide(t, start, end, quick):
    """A note that slides from one pitch to another."""
    pitch = end + (start - end) * np.exp(-t * quick)
    return np.sin(2 * np.pi * np.cumsum(pitch) / RATE)


def put(whole, sound, at):
    i = int(at * RATE)
    n = min(len(sound), len(whole) - i)
    if n > 0:
        whole[i : i + n] += sound[:n]
    return whole


def room(x, seconds=0.5, much=0.2, dark=3000):
    """A bit of the garden round it."""
    tail = noise(seconds) * np.exp(-time(seconds) * 6 / seconds)
    tail = below(tail, dark) / np.sqrt(np.sum(tail**2))
    wet = signal.fftconvolve(x, tail)
    dry = np.pad(x, (0, len(wet) - len(x)))
    return dry + wet * much


def keep(name, x, loud=0.7, loop=False):
    x = x - x.mean()
    x = x / np.abs(x).max() * loud
    if not loop:
        end = min(len(x), int(0.01 * RATE))
        x[-end:] *= np.linspace(1, 0, end)
    OUT.mkdir(exist_ok=True)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((x * 32767).astype("<i2").tobytes())
    print(f"{name} {len(x) / RATE:.2f}s", end="  ")


def munch(seed):
    """Lots of tiny rasps. A slug's tongue is a file."""
    whole = np.zeros(int(0.42 * RATE))
    for i in range(3):
        t = time(0.09)
        rasp = band(noise(0.09), 900 + 300 * ((seed + i) % 3), 4200) * fall(t, 45, 0.006) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (70 + 9 * seed) * t)))
        crisp = band(noise(0.09), 2500, 9000) * fall(t, 90)
        put(whole, rasp + crisp * 0.5, 0.02 + i * 0.115 + random.uniform(0, 0.02))
    return whole


def pluck():
    """Coming unstuck."""
    t = time(0.17)
    suck = band(noise(0.17), 500, 2400) * np.exp(-(((t - 0.045) / 0.022) ** 2)) * 0.5
    pop = glide(np.maximum(t - 0.055, 0), 340, 980, 26) * np.where(t > 0.055, fall(np.maximum(t - 0.055, 0), 48), 0)
    return room(suck + pop, 0.2, 0.08)


def fling():
    t = time(0.42)
    pitch = 500 + 1900 * np.exp(-(((t - 0.11) / 0.09) ** 2))
    raw = noise(0.42)
    whole = np.zeros_like(t)
    for f in (500, 900, 1500, 2300):
        whole += band(raw, f * 0.8, f * 1.25) * np.exp(-(((pitch - f) / 520) ** 2))
    return whole * np.exp(-(((t - 0.13) / 0.11) ** 2))


def splat(size=1.0):
    t = time(0.3)
    slap = band(noise(0.3), 250, 2600) * fall(t, 32, 0.001)
    thump = glide(t, 210 * size, 70 * size, 40) * fall(t, 26)
    wet = band(noise(0.3), 1500, 5000) * np.exp(-(((t - 0.05) / 0.02) ** 2)) * 0.35
    return room(slap * 0.8 + thump + wet, 0.25, 0.12)


def far():
    """Landing in next door's flower bed."""
    x = below(splat(0.8), 1100)
    leaves = band(noise(0.35), 1800, 5200) * fall(time(0.35), 14, 0.02) * 0.05
    return room(np.concatenate([x, np.zeros(2000)])[: len(leaves)] + leaves, 0.6, 0.35, 1600)


def smash():
    whole = np.zeros(int(1.5 * RATE))
    t = time(0.25)
    put(whole, band(noise(0.25), 1200, 11000) * fall(t, 24, 0.001) * 1.2, 0.0)
    for i in range(46):
        at = abs(random.normal(0, 0.22)) if i < 26 else random.uniform(0.2, 1.05)
        f = random.uniform(2100, 7600)
        t = time(0.3)
        ping = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2.76, 5.4) if f * k < 14000) * fall(t, random.uniform(18, 50), 0.0008)
        put(whole, ping * random.uniform(0.05, 0.4) * np.exp(-at * 1.7), at)
    return room(whole, 0.5, 0.16, 6000)


def plop():
    t = time(0.5)
    drop = glide(t, 240, 950, 14) * fall(t, 30, 0.004)
    whole = np.zeros(int(0.7 * RATE))
    put(whole, band(noise(0.1), 600, 3500) * fall(time(0.1), 60) * 0.4, 0)
    put(whole, drop, 0.03)
    for i in range(5):
        t = time(0.08)
        put(whole, glide(t, 700 + 260 * i, 1300 + 240 * i, 40) * fall(t, 60) * 0.18, 0.2 + i * 0.055 + random.uniform(0, 0.03))
    return room(whole, 0.3, 0.12)


def copper():
    t = time(0.6)
    ring = sum(np.sin(2 * np.pi * 1660 * k * t + k) * a * np.exp(-t * q) for k, a, q in ((1, 1, 9), (2.42, 0.5, 15), (4.1, 0.3, 24), (6.2, 0.12, 40)))
    fizz = band(noise(0.6), 4000, 9000) * fall(t, 30) * 0.4
    return room(ring * np.minimum(t / 0.001, 1) * 0.6 + fizz, 0.4, 0.12)


def crunch():
    whole = np.zeros(int(0.5 * RATE))
    for i in range(26):
        t = time(0.03)
        put(whole, band(noise(0.03), random.uniform(1500, 3500), random.uniform(5000, 11000)) * fall(t, 190, 0.0005) * random.uniform(0.3, 1), abs(random.normal(0.09, 0.09)))
    return room(whole, 0.2, 0.08)


def drop():
    """Putting something down on soil."""
    t = time(0.22)
    return room(glide(t, 190, 85, 30) * fall(t, 28) + band(noise(0.22), 300, 1800) * fall(t, 50) * 0.5, 0.15, 0.08)


def tap():
    t = time(0.07)
    return glide(t, 900, 520, 60) * fall(t, 75, 0.001) + band(noise(0.07), 1500, 5000) * fall(t, 160) * 0.2


def coin():
    whole = np.zeros(int(0.7 * RATE))
    for at, f in ((0.0, 2093), (0.07, 2794), (0.13, 3136)):
        t = time(0.5)
        put(whole, (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.71 * t) * np.exp(-t * 20)) * fall(t, 11, 0.001), at)
    return room(whole, 0.3, 0.1)


def snuffle():
    whole = np.zeros(int(1.3 * RATE))
    at = 0.02
    for i in range(7):
        long = random.uniform(0.07, 0.13)
        t = time(long)
        breath = band(noise(long), 350 if i % 2 else 550, 1900 if i % 2 else 2700) * np.sin(np.pi * t / long) ** 1.5
        grunt = np.sign(np.sin(2 * np.pi * (62 + 10 * (i % 3)) * t)) * np.sin(np.pi * t / long) ** 2
        put(whole, breath * random.uniform(0.6, 1) + below(grunt, 500) * 0.45, at)
        at += long + random.uniform(0.03, 0.11)
    return room(whole, 0.2, 0.08)


def croak():
    t = time(0.5)
    pulse = (np.sin(2 * np.pi * 46 * t) > 0.2) * np.exp(-((t * 46 % 1) * 5))
    tone = np.sin(2 * np.pi * (410 + 60 * t) * t) + 0.6 * np.sin(2 * np.pi * (860 + 80 * t) * t)
    return room(tone * pulse * np.sin(np.pi * np.minimum(t / 0.42, 1)) ** 0.7, 0.3, 0.15)


def quack():
    whole = np.zeros(int(0.95 * RATE))
    for at, high, loud in ((0.0, 1.05, 1.0), (0.27, 1.0, 0.8), (0.5, 0.94, 0.55)):
        t = time(0.2)
        pitch = 300 * high * (1.12 - 0.9 * t)
        saw = signal.sawtooth(2 * np.pi * np.cumsum(pitch) / RATE)
        voice = band(saw, 900, 1700) * 1.6 + band(saw, 2200, 3300) + below(saw, 700) * 0.3
        put(whole, voice * np.sin(np.pi * t / 0.2) ** 0.6 * loud, at)
    return room(whole, 0.25, 0.1)


def up():
    """Soil lifting."""
    whole = np.zeros(int(0.7 * RATE))
    for i in range(30):
        t = time(0.04)
        put(whole, band(noise(0.04), 200, random.uniform(900, 2200)) * fall(t, 90, 0.002) * random.uniform(0.2, 1), random.uniform(0, 0.55))
    return whole


def bird(t, base, notes):
    whole = np.zeros_like(t)
    for at, long, start, end, wobble in notes:
        n = time(long)
        pitch = base * (start + (end - start) * n / long + wobble * np.sin(2 * np.pi * 22 * n))
        put(whole, np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.sin(np.pi * n / long) ** 0.8, at)
    return whole


def bell(f, long=1.6):
    t = time(long)
    return sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * q) for k, a, q in ((1, 1, 3.2), (2, 0.4, 5), (3.01, 0.18, 9), (5.4, 0.06, 16))) * np.minimum(t / 0.004, 1)


def morning():
    t = time(2.6)
    song = bird(t, 2300, [(0.05, 0.16, 1.0, 1.12, 0), (0.24, 0.2, 1.3, 1.05, 0.01), (0.5, 0.13, 1.1, 1.36, 0), (0.68, 0.32, 1.2, 1.0, 0.03), (1.15, 0.1, 1.7, 1.9, 0.05), (1.3, 0.1, 1.9, 1.6, 0.05)])
    whole = song * 0.32
    for at, f in ((0.0, 523.25), (0.14, 659.26), (0.28, 783.99), (0.5, 1046.5)):
        put(whole, bell(f) * 0.42, at)
    return room(whole, 0.9, 0.3, 5000)


def prize():
    """A brass band, or as much of one as could make it."""
    whole = np.zeros(int(3.0 * RATE))

    def horn(f, long):
        t = time(long)
        lip = f * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(t * 3, 1))
        saw = signal.sawtooth(2 * np.pi * np.cumsum(lip * np.ones_like(t)) / RATE)
        shape = np.minimum(t / 0.03, 1) * np.minimum((long - t) / 0.06, 1)
        return below(saw, 900 + f * 2.2) * shape

    for at, long, chord in ((0.0, 0.16, (392, 494, 587)), (0.18, 0.16, (392, 494, 587)), (0.36, 0.16, (392, 494, 587)), (0.54, 0.42, (523, 659, 784)), (0.98, 0.2, (440, 587, 698)), (1.2, 1.2, (523, 659, 784, 1047))):
        for f in chord:
            put(whole, horn(f, long) * 0.3, at)
        put(whole, horn(chord[0] / 2, long) * 0.4, at)
        t = time(0.2)
        put(whole, (glide(t, 120, 60, 30) + band(noise(0.2), 2000, 9000) * 0.12) * fall(t, 22) * 0.8, at)
    return room(whole, 0.8, 0.22, 4000)


def clap(many=26, long=2.6):
    """People who'd rather be having their tea."""
    whole = np.zeros(int(long * RATE))
    for person in range(many):
        every, at = random.uniform(0.20, 0.32), random.uniform(0, 0.3)
        tone, loud = random.uniform(800, 1700), random.uniform(0.2, 1)
        stop = random.uniform(1.2, long - 0.2)
        while at < stop:
            t = time(0.05)
            put(whole, band(noise(0.05), tone * 0.7, tone * 2.2) * fall(t, 95, 0.001) * loud * min(1, (stop - at) * 2), at)
            at += every * random.uniform(0.93, 1.07)
    return room(whole, 0.5, 0.25, 3500)


def joined(x, lap=1.0):
    """Fades the end into the beginning, so it goes round without a join."""
    n = int(lap * RATE)
    fade = np.linspace(0, 1, n)
    start = x[:n] * np.sqrt(fade) + x[-n:] * np.sqrt(1 - fade)
    return np.concatenate([start, x[n:-n]])


def night(long=17.0):
    t = time(long)
    air = below(noise(long), 420) * 0.5 * (1 + 0.4 * np.sin(2 * np.pi * t / 8)) + band(noise(long), 2500, 6000) * 0.012
    whole = air * 0.22
    for f, rate, start, loud in ((4350, 31, 0.0, 0.050), (4720, 27, 0.33, 0.032), (3980, 35, 0.61, 0.024)):
        trill = np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * rate * t), 0, 1) ** 1.5
        chirp = np.clip(np.sin(2 * np.pi * (t * 0.95 + start)) * 3 - 0.4, 0, 1)
        whole += trill * chirp * loud * (0.75 + 0.25 * np.sin(2 * np.pi * t / 5.5 + start * 9))
    owl = np.zeros_like(t)
    for at, beat in ((6.0, 0.35), (6.75, 0.10), (6.95, 0.10), (7.15, 0.75)):
        n = time(beat)
        put(owl, np.sin(2 * np.pi * np.cumsum(355 + 14 * np.sin(np.pi * n / beat) + 4 * np.sin(2 * np.pi * 9 * n)) / RATE) * np.sin(np.pi * n / beat) ** 0.6, at)
    whole += room(owl, 1.2, 0.8, 900)[: len(t)] * 0.055
    return joined(whole)


def evening(long=15.0):
    t = time(long)
    whole = below(noise(long), 700) * 0.05
    for at, base, loud in ((0.8, 2450, 0.10), (4.6, 2100, 0.05), (8.2, 2600, 0.09), (11.9, 2250, 0.05)):
        notes, x = [], 0.0
        for i in range(random.integers(4, 8)):
            n = random.uniform(0.08, 0.28)
            a = random.uniform(0.9, 1.5)
            notes.append((x, n, a, a * random.uniform(0.8, 1.25), random.choice([0, 0.02, 0.05])))
            x += n + random.uniform(0.02, 0.12)
        put(whole, room(bird(time(3.0), base, notes), 1.0, 0.5, 5000) * loud, at)
    hum = signal.sawtooth(2 * np.pi * 172 * t + 3 * np.sin(2 * np.pi * 0.7 * t))
    whole += band(hum, 200, 900) * 0.010 * np.exp(-(((t - 7) / 1.4) ** 2))
    return joined(whole)


if __name__ == "__main__":
    for i in range(3):
        keep(f"munch_{i + 1}", munch(i), 0.55)
    keep("pluck", pluck())
    keep("fling", fling(), 0.6)
    keep("splat", splat(), 0.75)
    keep("far", far(), 0.6)
    keep("smash", smash(), 0.8)
    keep("plop", plop(), 0.6)
    keep("copper", copper(), 0.45)
    keep("crunch", crunch(), 0.6)
    keep("drop", drop(), 0.65)
    keep("tap", tap(), 0.35)
    keep("coin", coin(), 0.4)
    keep("snuffle", snuffle(), 0.55)
    keep("croak", croak(), 0.55)
    keep("quack", quack(), 0.5)
    keep("up", up(), 0.5)
    keep("morning", morning(), 0.6)
    keep("prize", prize(), 0.7)
    keep("clap", clap(), 0.55)
    keep("night", night(), 0.5, loop=True)
    keep("evening", evening(), 0.4, loop=True)
    print()
