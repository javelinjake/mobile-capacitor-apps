"""What every sound's made with: waves, filters, a bit of garden round it, and a throat for anybody who shouts."""
import pathlib
import wave

import numpy as np
from scipy import signal

RATE = 32000
OUT = pathlib.Path(__file__).parent.parent / "game" / "sound" / "files"
random = np.random.default_rng(2)


def time(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def noise(seconds):
    return random.standard_normal(int(seconds * RATE))


def band(x, low, high, order=2):
    return signal.sosfilt(signal.butter(order, [low, min(high, RATE / 2 - 100)], "band", fs=RATE, output="sos"), x)


def below(x, high, order=2):
    return signal.sosfilt(signal.butter(order, high, "low", fs=RATE, output="sos"), x)


def above(x, low, order=2):
    return signal.sosfilt(signal.butter(order, low, "high", fs=RATE, output="sos"), x)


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


def rings(seconds, parts, quick):
    """Something hard that's been hit: a few notes that don't belong together, the high ones going first."""
    t = time(seconds)
    whole = np.zeros(len(t))
    for pitch, much in parts:
        whole += much * np.sin(2 * np.pi * pitch * t + random.uniform(0, 6)) * np.exp(-t * quick * (pitch / parts[0][0]) ** 0.6)
    return whole * np.minimum(t / 0.0008, 1)


def room(x, seconds=0.5, much=0.2, dark=3000):
    """A bit of the garden round it."""
    tail = noise(seconds) * np.exp(-time(seconds) * 6 / seconds)
    tail = below(tail, dark) / np.sqrt(np.sum(tail**2))
    wet = signal.fftconvolve(x, tail)
    dry = np.pad(x, (0, len(wet) - len(x)))
    return dry + wet * much


def throat(seconds, pitch, shapes, rough=0.02, breath=0.05):
    """A voice. `pitch` and each of `shapes` are lists of (when, what), from nought to one. A shape is where one
    of the mouth's echoes is, how wide and how strong."""
    n = int(seconds * RATE)
    k = np.linspace(0, 1, n)
    hz = np.interp(k, *zip(*pitch)) * (1 + rough * below(random.standard_normal(n), 60) * 12)
    phase = np.cumsum(hz) / RATE % 1.0
    # A quick open and a quicker shut, over and over.
    buzz = np.where(phase < 0.6, np.sin(np.pi * phase / 0.6) ** 2, 0.0)
    buzz = np.diff(buzz, prepend=0.0) * 30 + breath * random.standard_normal(n)
    whole = np.zeros(n)
    for where, wide, much in shapes:
        at = np.interp(k, *zip(*where))
        r = np.exp(-np.pi * wide / RATE)
        a1 = 2 * r * np.cos(2 * np.pi * at / RATE)
        a2 = -r * r
        out = np.zeros(n)
        one = two = 0.0
        for i in range(n):
            now = buzz[i] * (1 - r) + a1[i] * one + a2 * two
            out[i] = now
            two = one
            one = now
        whole += out * much
    return whole


def joined(x, lap=1.0):
    """Ends up where it started, so it can go round and round."""
    n = int(lap * RATE)
    k = np.linspace(0, 1, n)
    out = x[:-n].copy()
    out[:n] = out[:n] * np.sqrt(k) + x[-n:] * np.sqrt(1 - k)
    return out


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
    print(f"{name} {len(x) / RATE:.2f}s", end="  ", flush=True)
