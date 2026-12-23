"""Head x every 3 frames for pieces where she moves; smoothed inside each piece -> data.json pieces[].tr. usage: track.py PUBLICDIR"""
import sys, json, cv2, numpy as np
F = "../src/coldcall/data.json"; D = json.load(open(F)); v = cv2.VideoCapture(f"{sys.argv[1]}/src.mp4"); X = {}; n = 0
while v.grab():
    if n % 3 == 0:
        g = cv2.cvtColor(cv2.resize(v.retrieve()[1], (640, 360), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)[35:215, 200:465] < 42
        r = np.where(g.sum(1) > 24)[0]; r = r[0] if len(r) else 0; c = np.where(g[r:r + 14].any(0))[0]
        # nearer the face than the parting: mean of the dark (hair) mass around eye level
        X[n] = 400 + 2 * (float(np.median(c)) if len(c) else 130)
    n += 1
for p in D["pieces"]:
    p.pop("tr", None); a, b = round(p["t"] * 30), round((p["t"] + p["d"]) * 30); k = [i for i in X if a <= i < b]
    if len(k) < 5 or p["who"] == "R": continue
    x = np.array([X[i] for i in k]); x = np.array([np.median(x[max(0, i - 2):i + 3]) for i in range(len(x))]); w = np.exp(-.5 * (np.arange(-6, 7) / 2.4) ** 2); w /= w.sum(); s = np.convolve(np.pad(x, 6, mode="edge"), w, "valid")
    if round(p["t"], 2) in (4.67, 7.53, 20.2, 57.33):   # the moments she really leans p["tr"] = [[round(i / 30, 3), round(float(q))] for i, q in zip(k, s)]; print(round(p["t"], 2), round(p["d"], 2), [q[1] for q in p["tr"]][::2])
json.dump(D, open(F, "w"))
