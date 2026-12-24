"""Ring/pickup/whoosh/pop SFX and a ducked music bed under the cut voice -> public/coldcall/mix.wav. usage: audio.py WORKDIR"""
import sys, subprocess, json, numpy as np, soundfile as sf
W = sys.argv[1]; sr = 48000; TOT = 63.4; N = int(TOT * sr); vo = sf.read(f"{W}/cut.wav", dtype="float32")[0]; vo = np.pad(vo, (0, N))[:N]
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{W}/cut.wav", "-af", "highpass=f=85,afftdn=nr=8:nf=-45,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=6:release=120:makeup=2", "-ar", "48000", "-ac", "1", f"{W}/vo2.wav"], check=True)
vo = np.pad(sf.read(f"{W}/vo2.wav", dtype="float32")[0], (0, N))[:N]; vo *= .11 / np.sqrt((vo[np.abs(vo) > .01] ** 2).mean())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "0", "-t", str(TOT), "-i", "../public/music/pumpupthemind-creative-technology-showreel-241274.mp3", "-ar", "48000", "-ac", "2", f"{W}/mu.wav"], check=True)
mu = sf.read(f"{W}/mu.wav", dtype="float32")[0]; mu = np.pad(mu, ((0, max(0, N - len(mu))), (0, 0)))[:N]; mu /= np.sqrt((mu ** 2).mean())
t = np.arange(N) / sr; lv = np.interp(t, [0, .2, 9.9, 10.2, 11.7, 12.0, 56.9, 57.3, 61.0, 61.3, 62.6, 63.35], [.02, .02, .02, .008, .008, .011, .011, .02, .02, .06, .05, 0])
rng = np.random.default_rng(5); L = np.zeros(N + sr, "f4")
def add(at, x, g): i = max(0, int(at * sr)); L[i:i + len(x)] += x[:len(L) - i] * g
def bp(n, lo, hi):
    X = np.fft.rfft(rng.normal(0, 1, n)); f = np.fft.rfftfreq(n, 1 / sr); X[(f < lo) | (f > hi)] = 0; x = np.fft.irfft(X, n); return x / np.abs(x).max()
def whoosh(d=.34): n = int(d * sr); k = np.linspace(0, 1, n); return (bp(n, 300, 1800) * (1 - k) + bp(n, 1200, 7000) * k) * np.sin(np.pi * k) ** 2
def pop(f=520): n = int(.09 * sr); q = np.arange(n) / sr; return np.sin(2 * np.pi * (f * q + 900 * q * q)) * np.exp(-q * 45)
def hit(): n = int(.5 * sr); q = np.arange(n) / sr; return np.sin(2 * np.pi * (46 * q + 9 * (1 - np.exp(-q * 22)))) * np.exp(-q * 7) + bp(n, 1500, 6000) * np.exp(-q * 40) * .3
def ring(d): n = int(d * sr); q = np.arange(n) / sr; e = np.clip(np.minimum(q, d - q) / .02, 0, 1); return (np.sin(2 * np.pi * 400 * q) + np.sin(2 * np.pi * 450 * q)) * .5 * e
def ding(f): n = int(.5 * sr); q = np.arange(n) / sr; return (np.sin(2 * np.pi * f * q) + .4 * np.sin(4 * np.pi * f * q)) * np.exp(-q * 9)
def beep(f, d=.16): n = int(d * sr); q = np.arange(n) / sr; return np.sin(2 * np.pi * f * q) * np.clip(np.minimum(q, d - q) / .01, 0, 1)
for i in range(3): add(10.12 + i * .58, ring(.36), .11)
add(11.86, pop(700), .22)
for a in (4.67, 9.4, 17.27, 27.9, 40.27, 42.43, 51.47, 57.33, 61.07): add(a - .15, whoosh(), .13)
for a in (1.14, 5.42, 7.44, 27.3, 43.56, 59.12, 61.1): add(a, hit(), .26)
for i, a in enumerate((3.4, 3.8, 4.2, 19.3, 21.05, 34.2, 35.5, 37.5, 45.86, 46.46, 47.3)): add(a, pop(440 + 70 * (i % 4)), .16)
add(54.1, ding(1320), .12); add(54.22, ding(1760), .1)
for i in range(3): add(56.98 + i * .13, beep(480, .08), .1)
for i, f in enumerate((784, 988, 1175, 1568)): add(59.3 + i * .07, ding(f), .09)
sf.write(f"{W}/stem.wav", vo + L[:N], sr)   # voice + effects without music, for trim.py
mix = mu * lv[:, None] + (vo + L[:N])[:, None]; sf.write("../public/coldcall/mix.wav", np.tanh(mix * 1.05), sr); print("mix ok", np.abs(mix).max())
env = np.array([np.sqrt((vo[int(i / 30 * sr):int((i + 1) / 30 * sr)] ** 2).mean()) for i in range(int(TOT * 30) - 1)]); json.dump([round(float(min(1, x / .16)), 2) for x in env], open("../src/coldcall/env.json", "w"))
