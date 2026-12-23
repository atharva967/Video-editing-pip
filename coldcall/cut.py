"""Cold-call reel: drop dead air, fillers and repeats, speed up at natural pitch. usage: cut.py WORKDIR (needs a48.wav) -> cut.wav, pieces.json"""
import sys, json, subprocess, numpy as np, soundfile as sf
W = sys.argv[1]; a, sr = sf.read(f"{W}/a48.wav", dtype="float32"); F = 30; SP = 1.22
# (from, to, who) in source seconds; D = Diti, P = prospect on the phone, R = ringing time-lapse (silent, out length in 4th field)
KEEP = [(.85, 7.0, "D"), (8.3, 14.12, "D"), (17.55, 18.55, "D"), (19.4, 28.6, "R", 1.8), (29.6, 30.45, "D"), (31.75, 32.3, "P"), (32.72, 37.4, "D"), (38.85, 39.95, "P"),
        (40.5, 43.98, "D"), (45.98, 49.5, "D"), (51.3, 56.69, "P"), (59.75, 60.95, "P"), (65.9, 72.95, "D"), (73.28, 79.0, "D"), (81.3, 84.55, "P"), (87.25, 90.05, "D"), (93.05, 101.2, "D"), (107.85, 108.85, "D"),
        (110.1, 112.8, "P"), (113.15, 117.75, "D"), (120.7, 121.95, "D"), (126.3, 127.75, "D"), (131.75, 136.35, "D")]
def lvl(x0, x1):
    s = a[int(x0 * sr):int(x1 * sr)]; n = int(.01 * sr); r = np.sqrt((s[:len(s) // n * n].reshape(-1, n) ** 2).mean(1)); return 20 * np.log10(np.convolve(r, np.ones(5) / 5, "same") + 1e-6)
pieces = []; out = []; t = 0.0
for k in KEEP:
    x0, x1, who = k[:3]
    if who == "R": pieces.append(dict(a=x0, b=x1, t=t, d=k[3], who=who)); out.append(np.zeros(int(k[3] * sr), "f4")); t += k[3]; continue
    d = lvl(x0, x1); on = d > np.percentile(d, 92) - 24; idx = np.where(on)[0]; runs = []; s = p = idx[0]
    for i in idx[1:]:
        if i - p > 12: runs.append((s, p)); s = i
        p = i
    runs.append((s, p))
    for i, j in runs:
        if j - i < 6: continue
        u, v = max(x0, x0 + i * .01 - .045), min(x1, x0 + j * .01 + .075); n = max(3, round((v - u) / SP * F)); dur = n / F; sp = (v - u) / dur
        c = a[int(u * sr):int(v * sr)]; sf.write(f"{W}/_p.wav", c, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{W}/_p.wav", "-af", f"rubberband=tempo={sp}:formant=preserved:pitchq=quality", f"{W}/_q.wav"], check=True)
        q = sf.read(f"{W}/_q.wav", dtype="float32")[0]; N = round(dur * sr); q = np.pad(q, (0, max(0, N - len(q))))[:N]
        # level each piece towards the same loudness (the phone voice is quieter)
        g = min(6, .085 / (np.sqrt((q ** 2).mean()) + 1e-6)); q = np.tanh(q * g * 1.0); m = int(.008 * sr); q[:m] *= np.linspace(0, 1, m); q[-m:] *= np.linspace(1, 0, m)
        pieces.append(dict(a=round(float(u), 3), b=round(float(v), 3), t=round(t, 4), d=dur, who=who)); out.append(q); t += dur
sf.write(f"{W}/cut.wav", np.concatenate(out), sr); json.dump(pieces, open(f"{W}/pieces.json", "w")); print("total", round(t, 2), "pieces", len(pieces)); print(*[(p["a"], p["b"], round(p["t"], 2), p["who"]) for p in pieces])
