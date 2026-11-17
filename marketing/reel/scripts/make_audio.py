"""Original soundtrack for the Xarajat Reel: a lo-fi electric-piano loop plus paper sound effects,
synthesised from scratch with numpy (no samples, no licensing). Every effect is placed on the beat
it belongs to by reading src/timing.json, the same file the video reads.

Run: py scripts/make_audio.py  ->  public/sound/reel.wav (44.1 kHz, 16-bit stereo)
"""
import json
import math
import os
import wave

import numpy as np

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = json.load(open(os.path.join(ROOT, "src", "timing.json"), encoding="utf-8"))
FPS = T["fps"]
FRAMES = T["sceneA"] + T["sceneB"] + T["sceneC"] - T["tear"] - T["fade"]
DUR = FRAMES / FPS
N = int(math.ceil(DUR * SR))
rng = np.random.default_rng(7)

music = np.zeros((2, N))
sfx = np.zeros((2, N))


def sec(frame):
    return frame / FPS


def tt(length):
    return np.arange(int(length * SR)) / SR


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def place(bus, sig, at, gain=1.0, pan=0.0):
    """Add a mono signal at time `at` (s) with equal-power pan (-1 left .. 1 right)."""
    i = int(at * SR)
    if i >= N or i + len(sig) <= 0:
        return
    if i < 0:
        sig, i = sig[-i:], 0
    seg = sig[: N - i] * gain
    th = (pan + 1) * math.pi / 4
    bus[0, i : i + len(seg)] += seg * math.cos(th)
    bus[1, i : i + len(seg)] += seg * math.sin(th)


def band(x, lo, hi):
    """Static band-pass by FFT mask with soft 1-octave edges."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.clip(np.log2(np.maximum(f, 1) / lo) + 1, 0, 1) * np.clip(np.log2(hi / np.maximum(f, 1)) + 1, 0, 1)
    return np.fft.irfft(X * m, len(x))


def noise(length):
    return rng.standard_normal(int(length * SR))


def vlp(x, fc):
    """One-pole low-pass with a time-varying cutoff (fc: array, Hz)."""
    alpha = 1 - np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    a = 0.0
    for i in range(len(x)):
        a += alpha[i] * (x[i] - a)
        y[i] = a
    return y


# ───────── instruments ─────────
def ep(freq, length=1.8, vel=1.0):
    """Rhodes-like electric piano: 2-op FM with a decaying index and a short tine."""
    t = tt(length)
    idx = 1.8 * np.exp(-t * 7) + 0.25
    car = np.sin(2 * np.pi * freq * t + idx * np.sin(2 * np.pi * freq * t))
    tine = 0.12 * np.sin(2 * np.pi * freq * 4.0 * t) * np.exp(-t * 20)
    env = np.minimum(1, t / 0.004) * np.exp(-t * 1.9)
    return (car + tine) * env * vel


def bass(freq, length=0.55, vel=1.0):
    t = tt(length)
    s = np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(4 * np.pi * freq * t)
    env = np.minimum(1, t / 0.008) * np.exp(-t * 3.2)
    return np.tanh(1.6 * s * env) * 0.8 * vel


def kick(vel=1.0):
    t = tt(0.35)
    f = 44 + 80 * np.exp(-t * 32)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * vel


def rim(vel=1.0):
    t = tt(0.14)
    return (band(noise(0.14), 1400, 6000) * 0.5 + np.sin(2 * np.pi * 340 * t) * 0.6) * np.exp(-t * 38) * vel


def hat(vel=1.0):
    t = tt(0.06)
    return band(noise(0.06), 7000, 16000) * np.exp(-t * 70) * vel


def bell(freq, length=1.6, vel=1.0):
    t = tt(length)
    parts = [(1.0, 1.0, 3.0), (2.0, 0.45, 4.5), (3.01, 0.22, 6.5), (4.2, 0.12, 9.0)]
    s = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * d) for r, a, d in parts)
    return s * np.minimum(1, t / 0.002) * vel


# ───────── paper sound effects ─────────
def crinkle(length, grains, lo=1500, hi=9000, ramp=True):
    out = np.zeros(int(length * SR))
    for _ in range(grains):
        p = rng.random() ** (0.6 if ramp else 1.0)  # denser towards the end when ramping
        g_len = rng.uniform(0.003, 0.014)
        g = band(noise(g_len), lo, hi) * np.exp(-tt(g_len) * rng.uniform(150, 400))
        i = int(p * (len(out) - len(g)))
        out[i : i + len(g)] += g * rng.uniform(0.25, 1.0)
    return out


def whoosh(length, peak=0.6, lo=300, hi=2600):
    t = tt(length)
    shape = np.where(t / length < peak, np.sin(0.5 * np.pi * t / (peak * length)) ** 2, np.cos(0.5 * np.pi * (t / length - peak) / (1 - peak)) ** 2)
    fc = lo + (hi - lo) * shape
    y = vlp(vlp(noise(length), fc), fc)
    return y / (np.max(np.abs(y)) + 1e-9) * shape


def pop(f0=560, f1=260, vel=1.0):
    t = tt(0.09)
    f = f1 + (f0 - f1) * np.exp(-t * 45)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40) + band(noise(0.09), 2000, 9000) * 0.2 * np.exp(-t * 200)) * vel


def tick(vel=1.0):
    t = tt(0.05)
    return (band(noise(0.05), 2000, 9000) * np.exp(-t * 260) * 0.8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 70) * 0.6) * vel


def rip(length=0.42):
    t = tt(length)
    flutter = np.abs(band(noise(length), 25, 120))
    flutter /= flutter.max() + 1e-9
    body = band(noise(length), 700, 9500) * (0.35 + 0.65 * flutter)
    env = np.minimum(1, t / 0.01) * np.exp(-t * 7)
    return body * env


def thump(vel=1.0):
    t = tt(0.3)
    f = 38 + 60 * np.exp(-t * 25)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11) * vel


def scratch(length):
    t = tt(length)
    return band(noise(length), 2500, 7500) * np.sin(np.pi * t / length) ** 1.5


# ───────── music: 100 BPM, Fmaj7 · Em7 · Dm7 · Cmaj7 · Fmaj7 · Cmaj9 ─────────
BEAT = 60 / 100
BAR = 4 * BEAT
CHORDS = [
    ([53, 57, 60, 64], 41),  # Fmaj7
    ([52, 55, 59, 62], 40),  # Em7
    ([50, 53, 57, 60], 38),  # Dm7
    ([48, 52, 55, 59], 36),  # Cmaj7
    ([53, 57, 60, 64], 41),  # Fmaj7
]
FINAL = ([48, 52, 55, 59, 62], 36)  # Cmaj9

tear_rip = sec(T["sceneA"] - T["tear"]) + 0.22 * sec(T["tear"])  # the rip runs at 20-28% of the tear
final_at = len(CHORDS) * BAR
if final_at > DUR - 1.0:
    final_at = DUR - 1.4

def stab(notes, at, vel):
    for k, m in enumerate(notes):
        place(music, ep(mtof(m + 12), vel=vel * 0.22), at + k * 0.012, pan=-0.35 + 0.7 * k / max(1, len(notes) - 1))

for b, (notes, root) in enumerate(CHORDS):
    t0 = b * BAR
    if t0 >= final_at:
        break
    for beat_pos, vel in ((0, 1.0), (1.5, 0.62), (3, 0.5)):
        at = t0 + beat_pos * BEAT
        if at < final_at:
            stab(notes, at, vel)
    for beat_pos, vel, ln in ((0, 1.0, 0.55), (2, 0.85, 0.45), (2.5, 0.45, 0.2)):
        at = t0 + beat_pos * BEAT
        if at < final_at:
            place(music, bass(mtof(root), ln, vel), at, gain=0.5)
    for q in range(8):
        at = t0 + q * BEAT / 2 + (0.05 if q % 2 else 0)  # light swing
        if at >= final_at or abs(at - tear_rip) < 0.45:  # leave a breath before the rip
            continue
        place(music, hat(0.5 if q % 2 else 0.8), at, gain=0.09, pan=0.4)
        if q in (0, 4):
            place(music, kick(), at, gain=0.55)
        if q in (2, 6):
            place(music, rim(), at, gain=0.16, pan=-0.1)

notes, root = FINAL
for k, m in enumerate(notes):
    place(music, ep(mtof(m + 12), length=DUR - final_at + 0.2, vel=0.2), final_at + k * 0.03, pan=-0.4 + 0.8 * k / (len(notes) - 1))
place(music, bass(mtof(root), 1.2, 0.9), final_at, gain=0.5)
place(music, kick(0.8), final_at, gain=0.5)

# vinyl / paper crackle bed
for _ in range(int(DUR * 9)):
    place(music, band(noise(0.002), 1500, 9000) * rng.uniform(0.2, 1), rng.uniform(0, DUR), gain=0.05, pan=rng.uniform(-0.8, 0.8))

# ───────── effects on the picture's beats ─────────
c0, c1 = sec(T["crumpleAt"]), sec(T["crumpleEnd"])
place(sfx, crinkle(c1 - c0 - 0.15, 140), c0, gain=0.42)
place(sfx, whoosh(0.42, peak=0.35, lo=500, hi=3200), c1 - 0.35, gain=0.28, pan=0.5)  # the toss
place(sfx, pop(), sec(T["swap"]), gain=0.32)
for r in T["rows"]:
    place(sfx, tick(), sec(r), gain=0.35, pan=rng.uniform(-0.2, 0.2))
place(sfx, bell(1568, vel=1.0), sec(T["total"]), gain=0.16)
place(sfx, bell(2349, vel=1.0), sec(T["total"]) + 0.07, gain=0.08)

strain_at = sec(T["sceneA"] - T["tear"])
place(sfx, crinkle(tear_rip - strain_at, 30, ramp=True), strain_at, gain=0.18)
place(sfx, rip(), tear_rip, gain=0.55)
place(sfx, thump(), tear_rip + 0.08, gain=0.6)

# pen hatching: three passes of strokes while the "0" is shaded in
b0 = sec(T["sceneA"] - T["tear"]) + 0.3
b_end = sec(T["sceneA"] - T["tear"]) + 56 / T["hatchSpeed"] / FPS * 1.0 + 0.6
at = b0
k = 0
while at < b_end:
    ln = rng.uniform(0.07, 0.13)
    place(sfx, scratch(ln), at, gain=0.16, pan=-0.3 if k % 2 else 0.3)
    at += ln + rng.uniform(0.02, 0.06)
    k += 1

# the paper plane: one long flight whoosh panning left to right, then the landing
c_start = sec(T["sceneA"] + T["sceneB"] - T["tear"] - T["fade"])
land = c_start + sec(T["planeLand"] / T["planeSpeed"])
fl = whoosh(land - c_start - 0.2, peak=0.75, lo=250, hi=2200)
pan_curve = np.linspace(-0.7, 0.6, len(fl))
th = (pan_curve + 1) * math.pi / 4
i = int((c_start + 0.2) * SR)
seg = fl[: N - i] * 0.3
sfx[0, i : i + len(seg)] += seg * np.cos(th[: len(seg)])
sfx[1, i : i + len(seg)] += seg * np.sin(th[: len(seg)])
place(sfx, pop(700, 350), land, gain=0.38, pan=0.4)
cta = c_start + sec(T["ctaAt"])
for k, m in enumerate([84, 88, 91, 98]):  # C6 E6 G6 D7
    place(sfx, bell(mtof(m), vel=1.0), cta + k * 0.08, gain=0.07, pan=-0.3 + 0.2 * k)

# ───────── mix ─────────
mrms = np.sqrt(np.mean(music**2)) + 1e-9
music *= 0.11 / mrms
mix = music + sfx
fade_len = int(0.8 * SR)
mix[:, -fade_len:] *= np.linspace(1, 0, fade_len) ** 2
mix[:, : int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
mix = np.tanh(mix * 1.3) / np.tanh(1.3)
mix *= 0.89 / (np.max(np.abs(mix)) + 1e-9)

out = os.path.join(ROOT, "public", "sound", "reel.wav")
os.makedirs(os.path.dirname(out), exist_ok=True)
pcm = (mix.T * 32767).astype("<i2")
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"wrote {out}: {DUR:.2f}s, {FRAMES} frames, rip at {tear_rip:.2f}s, landing at {land:.2f}s")
