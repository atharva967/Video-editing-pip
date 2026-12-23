"""Processed source: CFR frames, neutral white balance, denoise + 2x upscale, re-timed to the cut. usage: prep.py WORKDIR OUTDIR"""
import sys, json, cv2, numpy as np, subprocess
W, O = sys.argv[1:3]; P = json.load(open(f"{W}/pieces.json")); F = 30; TOT = round((P[-1]["t"] + P[-1]["d"]) * F); m = []
for f in range(TOT):
    t = f / F + 1e-4; p = [q for q in P if q["t"] <= t][-1]; m.append(int((p["a"] + (t - p["t"]) / p["d"] * (p["b"] - p["a"])) * F))
c = cv2.VideoCapture(f"{W}/cfr.mov"); need = {}; [need.setdefault(x, []).append(i) for i, x in enumerate(m)]
vf = "hqdn3d=2:1.5:4:4,scale=2560:1440:flags=lanczos,unsharp=7:7:0.55:5:5:0,colorbalance=rs=.05:gs=-.045:bs=.03:rm=.05:gm=-.05:bm=.035:rh=.02:gh=-.03:bh=.03,eq=contrast=1.09:saturation=1.1:brightness=-.015"
ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1280x720", "-r", "30", "-i", "-", "-vf", vf, "-c:v", "libx264", "-crf", "15", "-preset", "veryfast", "-g", "15", "-pix_fmt", "yuv420p", f"{O}/src.mp4"], stdin=subprocess.PIPE)
det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml") if hasattr(cv2, "CascadeClassifier") else None
n = 0; k = 0; last = None; face = []
while k < TOT:
    while n <= m[k]: ok, fr = c.read(); n += 1; last = fr if ok else last
    ff.stdin.write(last.tobytes())
    if k % 10 == 0 and det is not None:
        r = det.detectMultiScale(cv2.resize(cv2.cvtColor(last, cv2.COLOR_BGR2GRAY), (640, 360)), 1.1, 5, minSize=(70, 70))
        if len(r): b = max(r, key=lambda z: z[2]); face.append((k, int(b[0] * 2 + b[2]), int(b[1] * 2 + b[3])))
    k += 1
ff.stdin.close(); ff.wait(); json.dump(face, open(f"{W}/face.json", "w")); print("frames", TOT, "faces", len(face)); print(face[::4])
