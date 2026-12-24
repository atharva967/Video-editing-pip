"""Short version of the finished cold-call reel: same edit, only the main parts. usage: trim.py plan | trim.py build WORKDIR (after audio.py and the re-rendered parts)"""
import sys, json, subprocess, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = 30
# (from, to, captions end, re-render?) seconds on the long reel
K = [(0, 4.667, 4.667, 0), (6.433, 8.433, 8.3, 1), (10.067, 11.267, 11.267, 1), (12.8, 15.467, 15.45, 0), (17.267, 21.9, 21.9, 0), (27.0, 27.9, 27.8, 1), (29.633, 33.667, 33.6, 1), (38.1, 40.267, 40.2, 0),
     (41.367, 42.433, 42.35, 1), (42.433, 46.9, 46.8, 1), (49.433, 51.467, 51.467, 0), (53.267, 55.2, 55.2, 1), (58.367, 61.067, 61.067, 0), (61.067, 63.2, 63.2, 0)]
fr = [(round(a * F), round(b * F)) for a, b, _, _ in K]
if sys.argv[1] == "plan":
    caps = json.load(open(f"{R}/src/coldcall/data.json"))["caps"]; out = []
    for (a, b, e, _), (f0, f1) in zip(K, fr):
        for c in caps:
            ws = [w for w in c["ws"] if a - .04 <= w[0] < e - .02]
            if ws: out.append(dict(who=c["who"], a=round(max(a, ws[0][0]), 2), b=round(min(b + .05, c["b"]), 2), ws=ws))
    for i in range(len(out) - 2, -1, -1):   # a lone word left by a cut joins the next line
        if len(out[i]["ws"]) == 1 and out[i]["ws"][0][2] == "don't": n = out.pop(i + 1); out[i]["ws"] += n["ws"]; out[i]["b"] = n["b"]
    json.dump(out, open(f"{R}/src/coldcall/caps_short.json", "w"), ensure_ascii=False)
    print("length", round(sum(y - x for x, y in fr) / F, 2)); print(" | ".join(" ".join(w[2] for w in c["ws"]) for c in out)); print("RENDER", " ".join(f"{x}-{y - 1}" for (x, y), k in zip(fr, K) if k[3]))
else:
    import numpy as np, soundfile as sf
    W = sys.argv[2]; sr = 48000; st, _ = sf.read(f"{W}/stem.wav", dtype="float32"); mu, _ = sf.read(f"{W}/mu.wav", dtype="float32"); mu = mu / np.sqrt((mu ** 2).mean()); m = int(.006 * sr); out = []; at = [0]
    for x, y in fr:
        s = st[x * sr // F:y * sr // F].copy(); s[:m] *= np.linspace(0, 1, m); s[-m:] *= np.linspace(1, 0, m); out.append(s); at.append(at[-1] + (y - x) / F)
    v = np.concatenate(out); N = len(v); t = np.arange(N) / sr; ring, call, win, end, T = at[2], at[3], at[12], at[13], at[14]
    lv = np.interp(t, [0, ring - .1, ring + .1, call - .1, call + .1, win - .1, win + .3, end - .05, end + .2, T - .6, T], [.02, .02, .008, .008, .011, .011, .02, .02, .06, .05, 0])   # one unbroken music bed
    sf.write(f"{W}/short.wav", np.tanh((mu[:N] * lv[:, None] + v[:, None]) * 1.05), sr)
    L = f"{R}/out/TechnoTribes_Cold_Call_Reel.mp4"; parts = []; fl = []; inp = ["-i", L]; n = 1
    for (x, y), k in zip(fr, K):
        if k[3]: inp += ["-i", f"{R}/out/.cold/s_{x}-{y - 1}.mp4"]; fl.append(f"[{n}:v]setpts=PTS-STARTPTS[p{len(fl)}]"); n += 1
        else: fl.append(f"[0:v]trim=start_frame={x}:end_frame={y},setpts=PTS-STARTPTS[p{len(fl)}]")
    g = ";".join(fl) + ";" + "".join(f"[p{i}]" for i in range(len(K))) + f"concat=n={len(K)}:v=1:a=0,fps=30[v]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-i", f"{W}/short.wav", "-filter_complex", g, "-map", "[v]", "-map", f"{n}:a", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", f"{R}/out/TechnoTribes_Cold_Call_Reel_Short.mp4"], check=True); print("built", [round(q, 2) for q in at])
