"""Every sound in the game, made from scratch. python sounds.py

Metal rings at a handful of pitches that aren't neat multiples of each other, each dying away at its
own speed. So each clink here is a stack of dying sine waves struck by a very short burst of noise,
which is close to what a real coin does. Real recordings can replace any of these files by name.
"""
import subprocess

import numpy as np
from scipy import signal

from kit import GAME

RATE = 44100
OUT = GAME / "sound" / "files"
random = np.random.default_rng(7)


def silence(seconds):
    return np.zeros(int(RATE * seconds))


def times(seconds):
    return np.arange(int(RATE * seconds)) / RATE


def noise(seconds):
    return random.standard_normal(int(RATE * seconds))


def band(sound, low, high, order=2):
    return signal.sosfilt(signal.butter(order, [low, high], "bandpass", fs=RATE, output="sos"), sound)


def under(sound, high, order=2):
    return signal.sosfilt(signal.butter(order, high, "lowpass", fs=RATE, output="sos"), sound)


def over(sound, low, order=2):
    return signal.sosfilt(signal.butter(order, low, "highpass", fs=RATE, output="sos"), sound)


def add(whole, sound, at, loud=1.0):
    start = int(at * RATE)
    end = min(start + len(sound), len(whole))
    if end > start:
        whole[start:end] += sound[: end - start] * loud
    return whole


def ring(pitches, dying, loud, seconds, wobble=0.0):
    t, whole = times(seconds), silence(seconds)
    for pitch, die, level in zip(pitches, dying, loud):
        for side in (1 - wobble, 1 + wobble) if wobble else (1,):
            whole += level * np.sin(2 * np.pi * pitch * side * t + random.uniform(0, 6.28)) * np.exp(-t / die)
    return whole


# How a thin round disc rings: each pitch as a multiple of the lowest.
DISC = np.array([1.0, 1.73, 2.33, 3.91, 4.11, 6.30, 6.71, 8.9])


def coin(pitch, hard=1.0, long=1.0, seconds=0.5):
    """One coin hitting another. Harder knocks are brighter; coins in a heap are damped, so they're short."""
    spread = DISC * pitch * random.uniform(0.985, 1.015, len(DISC))
    keep = spread < 17000
    loud = (np.array([0.55, 0.9, 1.0, 0.75, 0.6, 0.45, 0.35, 0.25]) * random.uniform(0.5, 1.2, len(DISC)))[keep]
    dying = (0.052 * long * (spread / 3000) ** -0.75 * random.uniform(0.7, 1.3, len(DISC)))[keep]
    body = ring(spread[keep], dying, loud, seconds, 0.0012)
    tick = over(noise(0.006), 2500) * np.linspace(1, 0, int(RATE * 0.006)) ** 2
    thud = np.sin(2 * np.pi * 210 * times(0.03)) * np.exp(-times(0.03) / 0.007)
    whole = add(body, tick, 0, 0.9 * hard)
    return add(whole, thud, 0, 0.5)


def clink(number):
    """A coin landing: one good knock, then one or two smaller ones as it rattles flat."""
    pitch = 2350 * 2 ** (random.uniform(-0.28, 0.28)) * (1.12 if number % 3 == 0 else 1.0)
    whole = add(silence(0.7), coin(pitch, 1.0, random.uniform(0.7, 1.3)), 0)
    at, loud = 0.0, 1.0
    for _ in range(int(random.integers(1, 4))):
        at += random.uniform(0.028, 0.085)
        loud *= random.uniform(0.3, 0.55)
        add(whole, coin(pitch * random.uniform(0.96, 1.07), 0.7, 0.7), at, loud)
    return whole


def tray(number):
    """A coin landing in the metal tray at the bottom: a clink with the tin tray humming under it."""
    whole = clink(number)
    box = ring([412, 655, 1040, 1530, 2210], [0.11, 0.09, 0.06, 0.05, 0.03], [0.5, 0.6, 0.4, 0.3, 0.2], 0.7, 0.004)
    return add(whole * 0.8, box, 0.001, 0.55)


def pin(number):
    """A coin glancing off a brass pin: higher, thinner and shorter."""
    pitch = 3900 * 2 ** random.uniform(-0.3, 0.3)
    return add(silence(0.3), coin(pitch, 0.6, 0.8, 0.3), 0)


def slot():
    """The coin going in: a scrape down the slot, then a tick."""
    scrape = band(noise(0.07), 1800, 6500) * np.hanning(int(RATE * 0.07)) * 0.35
    whole = add(silence(0.3), scrape, 0)
    return add(whole, coin(2900, 0.8, 0.5, 0.2), 0.055, 0.7)


def empty():
    """Nothing ready: a dull knock on the glass."""
    t = times(0.16)
    return np.sin(2 * np.pi * (150 - 160 * t) * t) * np.exp(-t / 0.03) + under(noise(0.16), 900) * np.exp(-t / 0.012) * 0.4


def bell(pitch, seconds=1.4, bright=1.0):
    return ring(pitch * np.array([0.5, 1, 1.19, 1.5, 2.0, 2.74, 4.07]), seconds * np.array([0.5, 0.42, 0.24, 0.2, 0.2, 0.12, 0.07]),
                np.array([0.25, 1, 0.3, 0.25, 0.5, 0.4 * bright, 0.22 * bright]), seconds, 0.0008)


def buy():
    """An old till: the drawer, then two bells."""
    whole = silence(1.3)
    add(whole, band(noise(0.05), 300, 2400) * np.linspace(1, 0, int(RATE * 0.05)), 0, 0.8)
    add(whole, coin(1500, 1.0, 0.6, 0.2), 0.045, 0.4)
    add(whole, bell(1568, 1.1), 0.09, 0.55)
    return add(whole, bell(2093, 1.1), 0.17, 0.6)


def notes(pitches, gap, seconds, kind=bell):
    whole = silence(seconds)
    for i, pitch in enumerate(pitches):
        add(whole, kind(pitch), i * gap, 0.6)
    return whole


def quack():
    """A squeaky rubber duck: two squeezes of air through a small reed."""
    whole = silence(0.62)
    for at, long, top in ((0.0, 0.15, 1150), (0.21, 0.24, 1380)):
        t = times(long)
        bend = top * (0.62 + 0.38 * np.sin(np.pi * np.clip(t / long * 1.25, 0, 1)))
        turn = 2 * np.pi * np.cumsum(bend) / RATE
        reed = np.sign(np.sin(turn)) * 0.35 + np.sin(turn) * 0.6 + np.sin(turn * 2) * 0.4 + np.sin(turn * 3) * 0.2
        puff = np.sin(np.pi * t / long) ** 0.5
        add(whole, (band(reed, 500, 5200) + band(noise(long), 2000, 7000) * 0.12) * puff, at, 0.8)
    return whole


def magnet():
    """A big transformer waking up and letting go."""
    t = times(0.95)
    up = np.clip(t / 0.12, 0, 1) * np.clip((0.75 - t) / 0.2, 0, 1)
    hum = sum(np.sin(2 * np.pi * 50 * n * t + n) * level for n, level in ((1, 0.8), (2, 1.0), (3, 0.5), (4, 0.6), (6, 0.35), (8, 0.25), (12, 0.12)))
    whole = hum * up * 0.5
    add(whole, coin(700, 1.0, 1.4, 0.3), 0.02, 0.7)
    return add(whole, coin(520, 1.0, 1.0, 0.2), 0.74, 0.5)


def spill():
    """The third shelf goes in, then two hundred coins come out."""
    whole = silence(4.2)
    for at in (0.0, 0.16, 0.34):
        t = times(0.3)
        add(whole, np.sin(2 * np.pi * (95 - 60 * t) * t) * np.exp(-t / 0.07) * 1.6 + band(noise(0.3), 120, 900) * np.exp(-t / 0.04), at, 1.4)
    for _ in range(330):
        at = 0.35 + random.beta(1.5, 2.6) * 3.3
        add(whole, coin(2350 * 2 ** random.uniform(-0.5, 0.6), 0.8, random.uniform(0.5, 1.2), 0.3), at, random.uniform(0.1, 0.42))
    rush = band(noise(4.2), 2200, 9000) * np.interp(times(4.2), [0, 0.35, 0.9, 2.2, 4.0], [0, 0, 1, 0.5, 0]) * 0.22
    return whole + rush


def power_down():
    t = times(1.5)
    turn = 2 * np.pi * np.cumsum(180 * np.exp(-t * 2.4) + 22) / RATE
    return (np.sin(turn) + 0.5 * np.sin(turn * 2) + 0.3 * np.sin(turn * 3)) * np.exp(-t / 0.7) * 0.6


def looped(sound, over_seconds=1.0):
    """Joins the end to the start so it can go round for ever."""
    n = int(RATE * over_seconds)
    fade = np.sin(np.linspace(0, np.pi / 2, n))
    sound = sound.copy()
    sound[:n] = sound[:n] * fade + sound[-n:] * fade[::-1]
    return sound[:-n]


def motor():
    """A small tired motor that has been pushing this shelf since 1983. It loops on whole turns."""
    seconds = 4.0
    t = times(seconds)
    load = 1 + 0.12 * np.sin(2 * np.pi * 0.5 * t)
    hum = sum(np.sin(2 * np.pi * pitch * t + phase) * level for pitch, phase, level in ((50, 0, 0.7), (100, 1, 1.0), (150, 2, 0.35), (200, 0.5, 0.42), (300, 1.2, 0.2), (25, 0.4, 0.4)))
    squeak = np.sin(2 * np.pi * 846 * t + 3 * np.sin(2 * np.pi * 5 * t)) * np.clip(np.sin(2 * np.pi * 0.25 * t - 0.6) - 0.93, 0, 1) * 1.6
    ticks = silence(seconds)
    for i in range(32):
        add(ticks, band(noise(0.012), 900, 3200) * np.linspace(1, 0, int(RATE * 0.012)), i / 8, 0.32 + 0.12 * (i % 4 == 0))
    return hum * load * 0.5 + squeak * 0.25 + ticks


def sea():
    """Waves on shingle, heard from inside."""
    seconds = 25.0
    t = times(seconds)
    whole = under(noise(seconds), 320) * 0.7
    for start, long, loud in ((0.5, 8, 1.0), (7.0, 9, 0.75), (14.5, 8, 1.0), (19.5, 6, 0.65)):
        shape = np.interp(t, [start, start + long * 0.3, start + long * 0.42, start + long], [0, 0.55, 1, 0])
        whole += (band(noise(seconds), 260, 2300) * 0.9 + band(noise(seconds), 2300, 6500) * shape * 0.35) * shape * loud
    for start, pitch in ((4.2, 1500), (4.75, 1420), (5.2, 1360), (17.5, 1620), (18.0, 1500)):
        long = 0.34
        g = times(long)
        turn = 2 * np.pi * np.cumsum(pitch * (1 + 0.28 * np.sin(np.pi * g / long))) / RATE
        cry = (np.sin(turn) + 0.5 * np.sin(2 * turn) + 0.3 * np.sin(3 * turn)) * np.sin(np.pi * g / long) ** 0.7
        add(whole, under(cry, 2600), start, 0.10)
    return looped(whole, 2.0)


def arcade():
    """The rest of the arcade, through a doorway: other people's machines, a tune nobody asked for, and somebody winning."""
    seconds = 34.0
    whole = silence(seconds)
    tune = [523, 659, 784, 1047, 784, 659, 587, 698, 880, 1175, 880, 698, 494, 587, 784, 988, 784, 587, 523, 659, 784, 1047, 1319, 1047]
    for i, pitch in enumerate(tune * 2):
        t = times(0.26)
        add(whole, (np.sign(np.sin(2 * np.pi * pitch * t)) * 0.4 + np.sin(2 * np.pi * pitch * t)) * np.exp(-t / 0.11), 2 + i * 0.29, 0.15)
    for start, up in ((9.5, 1), (19.0, 1), (27.0, -1)):
        for i in range(14):
            t = times(0.08)
            add(whole, np.sin(2 * np.pi * (420 * 2 ** (up * i / 12)) * t) * np.hanning(len(t)), start + i * 0.075, 0.30)
    for _ in range(46):
        add(whole, coin(2000 * 2 ** random.uniform(-0.4, 0.5), 0.8, 0.9, 0.3), 21.5 + random.beta(2, 2) * 3.2, random.uniform(0.05, 0.2))
    for start in (5.5, 13.8, 30.0):
        for i in range(5):
            add(whole, bell(1319 if i % 2 else 1568, 0.5), start + i * 0.12, 0.12)
    # Down the hall: the top end goes, and every sound arrives a few times over.
    hall = silence(1.1)
    hall[0] = 0.5
    hall += noise(1.1) * np.exp(-times(1.1) / 0.28) * 0.035
    heard = signal.fftconvolve(under(whole, 1500), hall)[: len(whole)]
    murmur = band(noise(seconds), 180, 900) * (1 + 0.5 * under(noise(seconds), 3) / 0.012 * 0.1) * 0.05
    return looped(heard + murmur, 2.0)


def save(name, sound, loud=0.9):
    OUT.mkdir(parents=True, exist_ok=True)
    sound = np.asarray(sound, float)
    sound = sound / np.abs(sound).max() * loud
    tail = min(int(RATE * 0.01), len(sound))
    if name not in LOOPS:
        sound[-tail:] *= np.linspace(1, 0, tail)
    raw = (sound * 32767).astype("<i2").tobytes()
    from scipy.io import wavfile

    wavfile.write(OUT / f"{name}.wav", RATE, np.frombuffer(raw, "<i2"))
    if name in LOOPS:
        # The long ones are squeezed, or they'd be most of the download.
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", OUT / f"{name}.wav", "-c:a", "libvorbis", "-q:a", "4", OUT / f"{name}.ogg"], check=True)
        (OUT / f"{name}.wav").unlink()


LOOPS = {"motor": motor, "sea": sea, "arcade": arcade}
ONCE = {
    "slot": slot, "empty": empty, "buy": buy, "quack": quack, "magnet": magnet, "spill": spill, "power_down": power_down,
    "tap": lambda: add(silence(0.12), coin(1800, 0.5, 0.35, 0.12), 0, 0.6),
    "big_fall": lambda: notes([1047, 1319, 1568, 2093, 2637], 0.085, 1.9),
    "new_prize": lambda: notes([784, 988, 1175, 1568], 0.11, 1.8),
    "tada": lambda: notes([523, 659, 784, 1047, 784, 1047, 1319], 0.12, 2.4),
}

if __name__ == "__main__":
    for name, make in {**ONCE, **LOOPS}.items():
        save(name, make())
    for i in range(16):
        save(f"clink_{i + 1:02}", clink(i))
        if i < 12:
            save(f"tray_{i + 1:02}", tray(i))
        if i < 8:
            save(f"pin_{i + 1:02}", pin(i))
    print("made", len(list(OUT.glob("*.wav")) + list(OUT.glob("*.ogg"))), "sounds")
