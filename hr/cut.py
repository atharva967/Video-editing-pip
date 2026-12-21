"""Cut reel clips from the 3 HR-call parts by GLOBAL timestamps (Part1 0-1500 s, Part2 1500-3000, Part3 3000-end).
Denoise + Lanczos upscale to 1920x1080 + light sharpen; level the call audio. Several segments are joined.

  python3 hr/cut.py SRC_DIR reels.json      # SRC_DIR holds p1.mp4 p2.mp4 p3.mp4
Writes public/hr/clips/<id>.mp4 for every reel whose clip is missing (delete a clip to re-cut it).
"""
import json, os, subprocess, sys, tempfile

src, spec = sys.argv[1], sys.argv[2]
out = os.path.join(os.path.dirname(__file__), "..", "public", "hr", "clips")
os.makedirs(out, exist_ok=True)
VF = "hqdn3d=1.5:1.5:4:4,scale=1920:1080:flags=lanczos,unsharp=5:5:0.7:5:5:0.0,eq=saturation=1.12:contrast=1.04,fps=30"
AF = "dynaudnorm=f=250:g=15:p=0.9,highpass=f=80"


def ts(s):
    if isinstance(s, (int, float)):
        return float(s)
    m, sec = s.split(":")
    return int(m) * 60 + float(sec)


for r in json.load(open(spec)):
    dest = os.path.join(out, f"{r['id']}.mp4")
    if os.path.exists(dest):
        continue
    parts = []
    with tempfile.TemporaryDirectory() as td:
        for k, (a, b) in enumerate(r["segments"]):
            a, b = ts(a), ts(b)
            p = 1 if a < 1500 else 2 if a < 3000 else 3
            off = (p - 1) * 1500
            seg = os.path.join(td, f"s{k}.mp4")
            speed = r.get("speed", 1.0)
            vf = VF + (f",setpts=PTS/{speed}" if speed != 1 else "")
            af = AF + (f",atempo={speed}" if speed != 1 else "")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a - off:.2f}", "-to", f"{b - off:.2f}", "-i", f"{src}/p{p}.mp4",
                            "-vf", vf, "-af", af, "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", seg], check=True)
            parts.append(seg)
        lst = os.path.join(td, "l.txt")
        open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", dest], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dest], capture_output=True, text=True).stdout)
    print(f"{r['id']}: {d:.2f}s")
