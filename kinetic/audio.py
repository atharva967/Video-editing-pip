"""Cut the voice to the new timeline and synthesise whoosh/pop/hit SFX -> public/kinetic/{vo,sfx}.wav"""
import sys, numpy as np, soundfile as sf
a, sr = sf.read(sys.argv[1], dtype="float32"); a = a.mean(1); F = 30
CUTS = [(0, 129), (136, 178), (193, 246), (415, 516), (528, 655), (1554, 1650), (1666, 1713), (1728, 1849)]
out = []
for x, y in CUTS:
    c = a[int(x / F * sr):int(y / F * sr)].copy(); n = int(.012 * sr); c[:n] *= np.linspace(0, 1, n); c[-n:] *= np.linspace(1, 0, n); out.append(c)
vo = np.concatenate(out); TOT = 796; sf.write("public/kinetic/vo.wav", vo, sr); print("vo", len(vo) / sr)
rng = np.random.default_rng(3); L = np.zeros(int(TOT / F * sr) + sr, "f4")
def bp(n, lo, hi):
    X = np.fft.rfft(rng.normal(0, 1, n)); f = np.fft.rfftfreq(n, 1 / sr); X[(f < lo) | (f > hi)] = 0; x = np.fft.irfft(X, n); return x / np.abs(x).max()
def add(t, x, g): i = max(0, int(t * sr)); L[i:i + len(x)] += x[:len(L) - i] * g
def whoosh(d=.38):
    n = int(d * sr); e = np.sin(np.linspace(0, np.pi, n)) ** 2; k = np.linspace(0, 1, n); return (bp(n, 300, 1800) * (1 - k) + bp(n, 1200, 7000) * k) * e
def pop(f=520): n = int(.09 * sr); t = np.arange(n) / sr; return np.sin(2 * np.pi * (f * t + 900 * t * t)) * np.exp(-t * 45)
def hit(): n = int(.55 * sr); t = np.arange(n) / sr; return np.sin(2 * np.pi * (46 * t + 9 * (1 - np.exp(-t * 22)))) * np.exp(-t * 7) + bp(n, 1500, 6000) * np.exp(-t * 40) * .3
def click(): n = int(.03 * sr); return bp(n, 2000, 9000) * np.exp(-np.arange(n) / sr * 220)
for f in (0, 60, 129, 171, 224, 325, 452, 548, 595, 716): add(f / F - .16, whoosh(), .20)
for t in (.36, 1.32, 3.16, 5.23, 9.29, 11.31, 14.53, 17.86, 19.37, 19.87, 22.87, 24.35): add(t, hit(), .34)
for i, t in enumerate((5.82, 6.14, 6.6, 7.14, 15.92, 16.42, 20.5, 23.4)): add(t, pop(440 + 60 * (i % 4)), .22)
for t in (10.35, 16.0, 16.5, 20.95): add(t, click(), .5)
for k in range(9): add(20.27 + k * .055, click(), .28)
sf.write("public/kinetic/sfx.wav", np.tanh(L[:int(TOT / F * sr)]), sr)
