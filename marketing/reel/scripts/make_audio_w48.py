"""Original soundtracks for the 24-30 Nov Reels: a calm electric-piano groove with soft drums, a click on every tap
and a small chime on every reveal. Synthesised with numpy (no samples, no licensing). Beats come from src/w48.json,
the same file the video reads.

Run: py scripts/make_audio_w48.py  ->  public/w48/R1.wav ... R4.wav (44.1 kHz, 16-bit stereo)
"""
import json
import math
import os
import wave

import numpy as np

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(ROOT, "src", "w48.json"), encoding="utf-8"))
FPS = TL["fps"]
BPM = 96
BEAT = 60 / BPM


def tt(sec):
    return np.arange(int(sec * SR)) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n, a=0.01, r=0.4):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))
    return e


def epiano(freq, dur):
    t = tt(dur)
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 3) + 0.12 * np.sin(2 * np.pi * 3.01 * freq * t) * np.exp(-t * 6)
    return s * env(len(t), 0.006, 0.9)


def kick():
    t = tt(0.32)
    f = 48 + 70 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def hat(rng):
    t = tt(0.05)
    n = rng.standard_normal(len(t))
    n = np.diff(np.concatenate([[0], n]))  # crude high-pass
    return n * np.exp(-t * 90) * 0.5


def click():
    t = tt(0.045)
    return (np.sin(2 * np.pi * 2300 * t) * 0.6 + np.sin(2 * np.pi * 3400 * t) * 0.3) * np.exp(-t * 110)


def chime():
    out = np.zeros(int(0.5 * SR))
    for i, m in enumerate([88, 95]):
        t = tt(0.42)
        s = np.sin(2 * np.pi * mtof(m) * t) * np.exp(-t * 7)
        o = int(i * 0.07 * SR)
        out[o:o + len(s)] += s * 0.5
    return out


def place(bus, sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= bus.shape[1]:
        return
    j = min(bus.shape[1], i + len(sig))
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    bus[0, i:j] += sig[: j - i] * gain * l
    bus[1, i:j] += sig[: j - i] * gain * r


CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7


def make(name, spec, seed):
    rng = np.random.default_rng(seed)
    dur = spec["dur"] / FPS
    n = int(math.ceil(dur * SR))
    music = np.zeros((2, n))
    fx = np.zeros((2, n))
    bar = BEAT * 4
    b = 0
    while b * BEAT < dur:
        t0 = b * BEAT
        chord = CHORDS[(b // 4) % 4]
        if b % 4 == 0:
            for k, m in enumerate(chord):
                place(music, epiano(mtof(m), bar * 0.95), t0 + k * 0.012, 0.16, -0.3 + k * 0.2)
            place(music, epiano(mtof(chord[0] - 12), bar * 0.9), t0, 0.22)
        if b % 2 == 0:
            place(music, kick(), t0, 0.55)
        for h in range(2):
            place(music, hat(rng), t0 + h * BEAT / 2, 0.10 if h else 0.06, 0.3)
        b += 1
    for t in spec["taps"]:
        place(fx, click(), t / FPS, 0.55)
    for t in spec["pops"]:
        place(fx, chime(), t / FPS, 0.35)
    place(fx, chime(), spec["end"] / FPS + 0.15, 0.3)
    mix = music + fx
    fade_in = np.minimum(1, np.arange(n) / (0.08 * SR))
    fade_out = np.clip((n - np.arange(n)) / (0.7 * SR), 0, 1)
    mix *= fade_in * fade_out
    mix /= max(1e-9, np.abs(mix).max()) / 0.8
    pcm = (mix.T * 32767).astype(np.int16)
    out = os.path.join(ROOT, "public", "w48", name + ".wav")
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(out, f"{dur:.1f}s")


for i, (name, spec) in enumerate(TL["reels"].items()):
    make(name, spec, 11 + i)
