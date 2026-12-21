"""reels*.json -> props/hr/<id>.json (caption/pop/punch times mapped from global call time to clip time)."""
import json, sys, pathlib
def ts(s):
    if isinstance(s, (int, float)): return float(s)
    m, sec = s.split(":"); return int(m) * 60 + float(sec)
root = pathlib.Path(__file__).parent.parent
for spec in sys.argv[1:]:
    for r in json.load(open(spec)):
        segs = [(ts(a), ts(b)) for a, b in r["segments"]]; sp = r.get("speed", 1.0)
        dur = sum(b - a for a, b in segs) / sp
        def m(t):
            t = ts(t); acc = 0.0
            for a, b in segs:
                if a <= t <= b: return round((acc + t - a) / sp, 2)
                acc += b - a
            return None
        caps = []
        cl = [(m(t), x) for t, x in r["caps"] if m(t) is not None]
        for i, (t0, x) in enumerate(cl):
            t1 = cl[i + 1][0] if i + 1 < len(cl) else dur
            caps.append({"t0": t0, "t1": round(min(t1, t0 + 4.5), 2), "text": x})
        pos = [(70, 500), (830, 1100), (60, 1090), (840, 500)]
        stickers = [{"t": m(t), "emoji": e, "x": pos[i % 4][0], "y": pos[i % 4][1]} for i, (t, e) in enumerate(r.get("pops", [])) if m(t) is not None]
        punches = [{"t": m(t)} for t in r.get("punch", []) if m(t) is not None]
        p = {"id": r["id"], "fps": 30, "dur": round(dur, 2), "hook": r["hook"], "hookHi": r.get("hookHi"), "label": r.get("label", "Fun Friday 🎉"),
             "captions": caps, "punches": punches, "stickers": stickers, "music": r["music"], "musicStart": r.get("musicStart", 0),
             "musicVol": r.get("musicVol", 0.16), "clipVol": r.get("clipVol", 1.0)}
        json.dump(p, open(root / "props" / "hr" / f"{r['id']}.json", "w"), indent=1, ensure_ascii=False)
        print(r["id"], round(dur, 1), "s")
