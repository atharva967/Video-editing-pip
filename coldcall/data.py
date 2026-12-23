"""Corrected captions + per-piece head position -> src/coldcall/data.json. usage: data.py WORKDIR PUBLICDIR"""
import sys, json, cv2, numpy as np
W, O = sys.argv[1:3]; P = json.load(open(f"{W}/pieces.json")); w = json.load(open(f"{W}/cutwords.json"))
FIX = {"preaching": "pitching", "eat.": "see.", "logged": "loved", "piece.": "pieces.", "your...": "yours?", "goes.": "goes.", "personalised": "personalized", "recognised.": "recognized."}
D = [x for x in w if not (22.8 <= x[0] < 27.8 or 38.0 <= x[0] < 40.3 or 49.3 <= x[0] < 51.4 or x[0] >= 58.4)]
D = [[a, b, FIX.get(t, t)] for a, b, t in D]
def spread(txt, a, b):
    t = txt.split(); l = np.cumsum([0] + [len(x) + 2 for x in t]); return [[round(a + (b - a) * l[i] / l[-1], 2), round(a + (b - a) * l[i + 1] / l[-1], 2), x] for i, x in enumerate(t)]
# phone line heard by ear-model on isolated clips; timings follow the speech bursts
D += spread("Ours is a homegrown brand,", 22.92, 24.3) + spread("we deal with personalized lehengas and lacy wear.", 24.4, 26.9) + spread("But we don't have any website.", 27.05, 27.88)
D += spread("I don't know,", 38.12, 38.75) + spread("it's kind of hard to do.", 38.85, 40.1) + spread("Okay, but do we get a demo?", 49.45, 51.4)
D += [[40.3, 40.42, "I"], [40.42, 40.7, "completely"]]
D = [x if x[2] != "-bye." else [x[0], x[1], "bye."] for x in D]
D += [[58.42, 58.54, "I"], [58.54, 58.76, "think"], [58.76, 58.86, "I"], [58.86, 59.0, "got"], [59.0, 59.12, "my"], [59.12, 59.36, "first"], [59.36, 59.7, "client,"], [59.72, 59.86, "so"], [59.86, 60.05, "that's"], [60.05, 60.15, "a"], [60.15, 60.55, "win-win"], [60.55, 61.0, "situation."]]
D.sort()
who = lambda t: "P" if (12.3 <= t < 12.8 or 16.5 <= t < 17.2 or 22.8 <= t < 27.8 or 38 <= t < 40.25 or 49.3 <= t < 51.45) else "D"
chunks = []; cur = []
for x in D:
    if cur and (who(cur[0][0]) != who(x[0]) or cur[-1][2][-1] in ".?" or (cur[-1][2][-1] == "," and len(cur) > 2) or len(cur) >= 7 or sum(len(c[2]) + 1 for c in cur) + len(x[2]) > 33 or x[0] - cur[-1][1] > .5): chunks.append(cur); cur = []
    cur.append(x)
chunks.append(cur)
for i in range(len(chunks) - 1, 0, -1):   # no orphan words
    if len(chunks[i]) == 1 and len(chunks[i - 1]) > 1 and chunks[i - 1][-1][2][-1] not in '.?' and who(chunks[i][0][0]) == who(chunks[i - 1][0][0]): chunks[i - 1] += chunks.pop(i)
caps = [dict(who=who(c[0][0]), a=c[0][0], ws=c) for c in chunks]
for i, c in enumerate(caps): c["b"] = round(min(caps[i + 1]["a"] if i + 1 < len(caps) else 61.07, c["ws"][-1][1] + .55), 2)
v = cv2.VideoCapture(f"{O}/src.mp4")
for p in P:
    xs = []
    for q in (.2, .5, .8):
        v.set(cv2.CAP_PROP_POS_FRAMES, int((p["t"] + p["d"] * q) * 30)); ok, f = v.read(); g = cv2.cvtColor(cv2.resize(f, (1280, 720)), cv2.COLOR_BGR2GRAY)[60:420, 400:800] < 42
        r = np.where(g.sum(1) > 45)[0]; r = r[0] if len(r) else 60; col = np.where(g[r:r + 25].any(0))[0]; xs.append(400 + (col.mean() if len(col) else 200))
    p["cx"] = round(float(np.median(xs)))
json.dump(dict(pieces=P, caps=caps), open("../src/coldcall/data.json", "w")); print([(round(p["t"], 1), p["cx"]) for p in P]); print(" | ".join(f"{c['who']}{c['a']}:" + " ".join(x[2] for x in c["ws"]) for c in caps))
# ceiling continued upwards for the vertical frame
v.set(cv2.CAP_PROP_POS_FRAMES, 330); f = v.read()[1]; row = f[:6].astype("f4").mean(0); wide = cv2.GaussianBlur(f[:40].astype("f4").mean(0)[None], (0, 0), 90)[0]; k = (np.linspace(1, 0, 300) ** .6)[:, None, None]   # 0 at the seam
t = (wide[None] * k + cv2.GaussianBlur(row[None], (0, 0), 3) * (1 - k)); t = t.clip(0, 255).astype("u1"); cv2.imwrite(f"{O}/top.jpg", t, [1, 92])
