"""Cut the person out of the cleaned shots. Matte every 2nd frame (BiRefNet 512), flow-interpolate the rest.
Writes bg/<seg>/NNNN.jpg (person removed around the edges, upper room softly defocused) and fg/<seg>/NNNN.webp (RGBA).
usage: cutout.py CLEAN_DIR OUT_DIR  (resumable)"""
import sys, os, glob, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
from clean import session, matte, TOP, W
src, out = sys.argv[1:3]; s = session(); pool = ThreadPoolExecutor(3); H = TOP + 1560
cv2.setNumThreads(2)
def write(seg, n, c, m, plate):
    f = c.astype("f4"); inv = 1 - cv2.dilate(m, np.ones((9, 9), np.uint8))
    q = lambda a: cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    num = cv2.GaussianBlur(q(f * inv[..., None]), (0, 0), 4); den = cv2.GaussianBlur(q(inv), (0, 0), 4)[..., None]
    wide = cv2.GaussianBlur(q(f * inv[..., None]), (0, 0), 40) / (cv2.GaussianBlur(q(inv), (0, 0), 40)[..., None] + 1e-3)
    k = np.clip(den * 4, 0, 1); soft = cv2.resize(num / (den + 1e-3) * k + wide * (1 - k), (W, H), interpolation=cv2.INTER_CUBIC)
    y = np.arange(H)[:, None, None]
    up = np.clip((TOP + 440 - y) / 160, 0, 1); soft = plate * up + soft * (1 - up)      # chip zone: static plate, no patch edges
    low = np.clip((y - (TOP + 900)) / 250, 0, 1)                                         # desk/laptop stay untouched
    bg = soft * (1 - low) + f * low
    cv2.imwrite(f"{out}/bg/{seg}/{n:04d}.jpg", bg.clip(0, 255).astype("u1"), [1, 92])
    a = (m * 255).astype("u1"); cv2.imwrite(f"{out}/fg/{seg}/{n:04d}.webp", np.dstack([c, a]), [cv2.IMWRITE_WEBP_QUALITY, 88])
def full(im):
    m = matte(s, im[TOP:]); m = np.clip((m - .06) / .88, 0, 1); return np.vstack([np.zeros((TOP, W), "f4"), m])
sm = lambda im: cv2.cvtColor(cv2.resize(im, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
def warp(m, a, b):
    fl = cv2.resize(cv2.calcOpticalFlowFarneback(sm(b), sm(a), None, .5, 3, 21, 3, 5, 1.1, 0), (W, H)) * 4
    gy, gx = np.mgrid[0:H, 0:W].astype("f4"); return cv2.remap(m, gx + fl[..., 0], gy + fl[..., 1], cv2.INTER_LINEAR)
for seg in "ABCDEF":
    fs = sorted(glob.glob(f"{src}/{seg}/*.jpg")); [os.makedirs(f"{out}/{d}/{seg}", exist_ok=True) for d in ("bg", "fg")]
    if len(glob.glob(f"{out}/fg/{seg}/*.webp")) == len(fs): continue
    im0 = cv2.imread(fs[0]); m0 = full(im0); inv = 1 - cv2.dilate(m0, np.ones((31, 31), np.uint8)); q = lambda a: cv2.resize(a, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    A, D = q(im0.astype("f4") * inv[..., None]), q(inv); pl = 0; wt = 0
    for sg in (4, 12, 40, 90):
        d = cv2.GaussianBlur(D, (0, 0), sg)[..., None]; v = cv2.GaussianBlur(A, (0, 0), sg) / (d + 1e-3); k = np.clip(d * 3, 0, 1) if sg < 90 else 1
        pl = pl + (1 - wt) * k * v; wt = wt + (1 - wt) * k
    plate = cv2.resize(pl.astype("f4"), (W, H), interpolation=cv2.INTER_CUBIC)
    prev = (0, im0, m0); jobs = [pool.submit(write, seg, 0, im0, m0, plate)]
    for n in range(2, len(fs) + 1, 2):
        n = min(n, len(fs) - 1)
        if n == prev[0]: break
        c = cv2.imread(fs[n]); m = full(c)
        for j in range(prev[0] + 1, n):
            mid = cv2.imread(fs[j]); jobs.append(pool.submit(write, seg, j, mid, .5 * warp(prev[2], prev[1], mid) + .5 * warp(m, c, mid), plate))
        jobs.append(pool.submit(write, seg, n, c, m, plate)); prev = (n, c, m)
        if len(jobs) > 12: [j.result() for j in jobs]; jobs = []
    [j.result() for j in jobs]; print(seg, len(fs), flush=True)
