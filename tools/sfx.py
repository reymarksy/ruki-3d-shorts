"""Synthesised cartoon SFX bed, placed from film/sfx.json.
python -I sfx.py <film/sfx.json> <film/words.json> <out sfx.wav> [duration]
sfx.json: [{"at": 2.6, "k": "whoosh", "v": 0.8}, {"word": "takes", "k": "crash"}, ...]
  "at" = seconds, or "word" (+ optional "occ", "off") anchors to words.json.  "v" = volume 0..1.
Kinds: whoosh, carby, impact, crash, pop, ding, thud, rumble, thunder, rain, cash, chop, sparkle, screech, hammer, rage, boing, wind."""
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
def t_(d): return np.arange(int(SR * d)) / SR
def env(n, a=0.005, r=0.2, d=None):
    e = np.ones(n); na = max(1, int(SR * a)); e[:na] = np.linspace(0, 1, na)
    nr = min(n, int(SR * r)); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def noise(d): return rng.standard_normal(int(SR * d))
def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= ((f > lo) & (f < hi)); return np.fft.irfft(X, len(x))
def sweep(f0, f1, d, shape='sin'):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if shape == 'sin' else np.sign(np.sin(ph)) * 0.6

def whoosh(d=0.7):
    n = noise(d); t = t_(d); e = np.sin(np.pi * t / d) ** 2
    lo = bp(n, 250, 1800) * e; hi = bp(n, 1800, 6000) * e ** 3 * 0.5; return (lo + hi) * 2.2
def carby(d=1.1):   # engine doppler pass
    t = t_(d); f = 95 * (1.35 - 0.7 / (1 + np.exp(-(t - d / 2) * 9))); ph = 2 * np.pi * np.cumsum(f) / SR
    eng = np.sign(np.sin(ph)) * 0.25 + np.sin(2 * ph) * 0.2; e = np.exp(-((t - d / 2) / (d / 4)) ** 2)
    return lp_fast(eng, 900) * e * 1.6 + whoosh(d) * 0.6
def thud(d=0.45): t = t_(d); return (np.sin(2 * np.pi * 70 * t * (1 - t)) * np.exp(-t * 11) + lp_fast(noise(d), 400) * np.exp(-t * 30) * 0.6) * 1.2
def impact(d=0.9): t = t_(d); return thud(d) + bp(noise(d), 600, 5000) * np.exp(-t * 14) * 0.7
def crash(d=1.6):
    t = t_(d); x = impact(d) * 1.1 + bp(noise(d), 2500, 11000) * np.exp(-t * 4) * 0.45
    for k in range(14):   # glass/metal tinkles
        s = int(SR * (0.05 + rng.random() * 0.9)); f = 2500 + rng.random() * 4000; tt = t_(0.12)
        x[s:s + len(tt)] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 40) * 0.12
    return x
def pop(d=0.18): t = t_(d); return sweep(300, 1400, d) * np.exp(-t * 22) * 0.9
def boing(d=0.5): t = t_(d); return np.sin(2 * np.pi * (180 + 60 * np.sin(t * 60)) * t) * np.exp(-t * 6) * 0.7
def ding(d=1.2): t = t_(d); return (np.sin(2 * np.pi * 1318 * t) + 0.5 * np.sin(2 * np.pi * 2636 * t) + 0.25 * np.sin(2 * np.pi * 3951 * t)) * np.exp(-t * 4) * 0.4
def sparkle(d=0.8):
    x = np.zeros(int(SR * d))
    for k in range(9):
        s = int(SR * k * d / 11); tt = t_(0.25); f = 1800 + k * 260
        x[s:s + len(tt)] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 14) * 0.25
    return x
def cash(d=0.9): return ding(d) * 0.8 + np.concatenate([bp(noise(0.12), 2000, 8000) * np.linspace(1, 0, int(SR * 0.12)) * 0.5, np.zeros(int(SR * (d - 0.12)))])
def rumble(d=1.8): t = t_(d); return lp_fast(noise(d), 120) * np.sin(np.pi * t / d) * 3.0
def thunder(d=2.6):
    t = t_(d); crack = bp(noise(d), 800, 9000) * np.exp(-t * 9) * 0.9; return crack + lp_fast(noise(d), 160) * np.exp(-t * 1.2) * 3.5
def rain(d=4.0): return bp(noise(d), 1200, 9000) * 0.18
def wind(d=3.0): t = t_(d); return bp(noise(d), 200, 900) * (0.6 + 0.4 * np.sin(t * 2.3)) * 0.5
def chop(d=0.35): t = t_(d); return bp(noise(d), 300, 3000) * np.exp(-t * 25) * 1.3 + thud(d) * 0.4
def hammer(d=0.22): t = t_(d); return (np.sin(2 * np.pi * 2100 * t) * 0.35 + bp(noise(d), 1500, 7000)) * np.exp(-t * 35) * 0.9
def screech(d=0.9): t = t_(d); f = 1900 + 250 * np.sin(t * 50); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.02, 0.3) * 0.28 + bp(noise(d), 2000, 6000) * 0.15
def rage(d=1.0):   # angry growl + rising tone
    t = t_(d); g = np.sign(np.sin(2 * np.pi * (90 + 40 * t) * t)) * 0.25 * env(len(t), 0.05, 0.3)
    return lp_fast(g, 1200) + sweep(200, 700, d) * 0.2 * env(len(t), 0.05, 0.3)

KINDS = {k: v for k, v in globals().items() if k in 'whoosh carby impact crash pop ding thud rumble thunder rain cash chop sparkle screech hammer rage boing wind'.split()}

def main():
    ev = json.load(open(sys.argv[1], encoding='utf-8')); words = json.load(open(sys.argv[2], encoding='utf-8'))
    W = [((w.get('w') or w.get('word', '')).lower().strip('.,!?;:"\''), w.get('s', w.get('start'))) for w in words]
    dur = float(sys.argv[4]) if len(sys.argv) > 4 else (words[-1].get('e', words[-1].get('end')) + 1.0)
    out = np.zeros(int(SR * (dur + 3)))
    for e in ev:
        at = e.get('at')
        if at is None:
            hits = [s for w, s in W if w == e['word'].lower().strip('.,!?;:"\'')]; at = hits[min(e.get('occ', 0), len(hits) - 1)] if hits else None
            if at is None: print('word not found:', e['word']); continue
            at += e.get('off', 0)
        x = KINDS[e['k']](*([e['d']] if 'd' in e else [])) * e.get('v', 0.7)
        s = max(0, int(SR * at)); out[s:s + len(x)] += x[:len(out) - s]
    out = out[:int(SR * dur)]; pk = np.abs(out).max() or 1; out = np.tanh(out / pk * 1.4) * 0.8
    with wave.open(sys.argv[3], 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())
    print(len(ev), 'events ->', sys.argv[3], f'{dur:.2f}s')

if __name__ == '__main__': main()
