"""Clean one shot of the finished Manjot edit so it can be re-edited.
 - title chip over the turban: restored from the shot's first (chip-free) frame, tracked to the head
 - stickers on the plain black T-shirt: filled column-wise from the rows above/below
 - captions: cropped (everything below SRC_H); room extended upwards by TOP px for the big type
usage: clean.py VIDEO OUTDIR SEG"""
import sys, os, json, cv2, numpy as np
import onnxruntime as ort
from huggingface_hub import hf_hub_download
TOP, SRC_H, W = 480, 1560, 1080
FIT = os.environ.get('FIT')   # fg dir of a previous cutout: refines the turban join
# donor frame, first/last frame used, chip rect (x0,y0,x1,y1), sticker rects [(from_sec,x0,y0,x1,y1)]
SEGS = {
 "A": dict(d=0,    r=(0, 131),     chip=(165, 95, 915, 358), st=[(2.0, 110, 1020, 980, 1140)]),
 "B": dict(d=136,  r=(136, 247),   chip=(80, 95, 1000, 272),  st=[]),
 "C": dict(d=324,  r=(414, 517),   chip=(80, 95, 1000, 272),  st=[]),
 "D": dict(d=527,  r=(527, 657),   chip=(80, 95, 1000, 272),  st=[(19.2, 260, 1105, 830, 1345)]),
 "E": dict(d=1554, r=(1554, 1714), chip=(80, 95, 1000, 272),  st=[(53.7, 30, 1015, 1050, 1140)]),
 "F": dict(d=1727, r=(1727, 1850), chip=None, st=[]),
}
def session():
    so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get("T", "4"))
    return ort.InferenceSession(hf_hub_download("onnx-community/BiRefNet_512x512-ONNX", "onnx/model.onnx"), so, providers=["CPUExecutionProvider"])
def matte(s, im):
    x = cv2.cvtColor(cv2.resize(im, (512, 512), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB).astype("f4") / 255
    x = ((x - np.array([.485, .456, .406], "f4")) / np.array([.229, .224, .225], "f4")).transpose(2, 0, 1)[None]
    a = s.run(None, {s.get_inputs()[0].name: x})[-1].squeeze()
    a = 1 / (1 + np.exp(-a)) if a.min() < -.01 or a.max() > 1.01 else a
    return cv2.resize(a.astype("f4"), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC).clip(0, 1)
def main(video, out, seg):
    S = SEGS[seg]; a, b = S["r"]; os.makedirs(f"{out}/{seg}", exist_ok=True); cap = cv2.VideoCapture(video)
    def rd(n): cap.set(cv2.CAP_PROP_POS_FRAMES, n); return cap.read()[1]
    def prep(f): f = f[:SRC_H].copy(); f[:18] = f[18:36][::-1]; return f
    donor = prep(rd(S["d"])); dm = matte(session(), donor)
    hole = cv2.dilate((dm > .05).astype("u1"), np.ones((25, 25), np.uint8))
    small = cv2.inpaint(cv2.resize(donor, None, fx=.25, fy=.25), cv2.resize(hole, None, fx=.25, fy=.25, interpolation=cv2.INTER_NEAREST), 5, cv2.INPAINT_TELEA)
    plate = cv2.GaussianBlur(cv2.resize(small, (W, SRC_H), interpolation=cv2.INTER_CUBIC), (0, 0), 6)
    h3 = cv2.GaussianBlur(hole.astype("f4"), (0, 0), 6)[..., None]; plate = plate * h3 + donor * (1 - h3)
    top = cv2.GaussianBlur(cv2.copyMakeBorder(plate[:TOP + 60].astype("u1"), TOP, 0, 0, 0, cv2.BORDER_REFLECT_101), (0, 0), 14)
    ramp = np.linspace(.55, 1, TOP)[:, None, None]
    g = lambda im: cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 2)
    warp = np.eye(2, 3, dtype="f4"); dg = g(donor); info = []; hist = []; cap.set(cv2.CAP_PROP_POS_FRAMES, S["d"])
    for n in range(S["d"], b):
        ok, f = cap.read(); f = prep(f)
        if S["chip"]:
            x0, y0, x1, y1 = S["chip"]; ty0, ty1 = y1 + 4, y1 + 230
            cols = np.where(dm[ty0:ty1].mean(0) > .9)[0]; cx0, cx1 = cols[0], cols[-1]
            T = np.array([[1, 0, cx0], [0, 1, ty0]], "f4"); w = warp.copy()       # template coords -> frame coords
            w[:, 2] = warp @ np.array([cx0, ty0, 1], "f4")
            mask = np.ones(f.shape[:2], "u1"); mask[y0:y1, x0:x1] = 0
            try:
                cc, w = cv2.findTransformECC(dg[ty0:ty1, cx0:cx1], g(f), w, cv2.MOTION_AFFINE, (3, 50, 1e-4), mask, 5)
                warp = w.copy(); warp[:, 2] = w[:, 2] - w[:, :2] @ np.array([cx0, ty0], "f4"); info.append(cc)
            except cv2.error: info.append(-1)
            wd = cv2.warpAffine(donor, warp, (W, SRC_H), borderMode=cv2.BORDER_REPLICATE).astype("f4")
            wm = cv2.warpAffine(dm, warp, (W, SRC_H))[..., None]
            if FIT and n >= a:      # pull the restored crown out to the real silhouette just below the chip
                al = cv2.imread(f"{FIT}/{seg}/{n - a:04d}.webp", cv2.IMREAD_UNCHANGED)[TOP + y1 + 6:TOP + y1 + 14, :, 3].mean(0) > 127
                wr = wm[y1 + 6:y1 + 14, :, 0].mean(0) > .5; c0 = int(np.where(wr)[0].mean())
                def ends(v):
                    l = r_ = c0
                    while l > 0 and v[l - 1]: l -= 1
                    while r_ < W - 1 and v[r_ + 1]: r_ += 1
                    return l, r_
                (eL, eR), (dL, dR) = ends(al), ends(wr); sh = np.clip([eL - dL, eR - dR], -45, 45).astype("f4"); hist.append(sh); sh = np.median(hist[-7:], 0)
                ytop = np.where(wm[..., 0].max(1) > .5)[0][0]; gy, gx = np.mgrid[0:SRC_H, 0:W].astype("f4")
                t = np.clip((gy - ytop) / max(1, y1 - ytop), 0, 1) ** .8; u = np.clip((gx - eL) / (eR - eL), 0, 1)
                mx = (gx - t * (sh[0] * (1 - u) + sh[1] * u)).astype("f4")
                wd = cv2.remap(wd, mx, gy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); wm = cv2.remap(wm[..., 0], mx, gy, cv2.INTER_LINEAR)[..., None]
                os.makedirs(f"{out}/{seg}_a", exist_ok=True); cv2.imwrite(f"{out}/{seg}_a/{n - a:04d}.png", (wm[:y1 + 20, :, 0] * 255).astype("u1"))
            fill = wd * wm + plate * (1 - wm)
            r = np.zeros(f.shape[:2], "f4"); r[y0:y1, x0:x1] = 1; r = cv2.GaussianBlur(r, (0, 0), 5)[..., None]
            if n > S["d"]: f = (fill * r + f * (1 - r)).astype("u1")
        for (t, x0, y0, x1, y1) in S["st"]:
            if n / 30 >= t:
                A = f[y0 - 8:y0, x0:x1].mean(0); B = f[y1:y1 + 8, x0:x1].mean(0); k = np.linspace(0, 1, y1 - y0)[:, None, None]
                A, B = (cv2.blur(v[None].astype('f4'), (41, 1))[0] for v in (A, B))
                p = A * (1 - k) + B * k + np.random.default_rng(n).normal(0, 1.2, (y1 - y0, x1 - x0, 1))
                q = np.zeros(f.shape[:2], "f4"); q[y0:y1, x0:x1] = 1; q = cv2.GaussianBlur(q, (0, 0), 3)[y0:y1, x0:x1, None] ** .5
                f[y0:y1, x0:x1] = (p * q + f[y0:y1, x0:x1] * (1 - q)).clip(0, 255)
        if n >= a:
            t = top[:TOP].astype("f4") * ramp; c = np.vstack([t.astype("u1"), f])
            band = cv2.GaussianBlur(c[TOP - 40:TOP + 40], (0, 0), 8); k = (1 - np.abs(np.linspace(-1, 1, 80)))[:, None, None]
            c[TOP - 40:TOP + 40] = (band * k + c[TOP - 40:TOP + 40] * (1 - k)).astype("u1")
            cv2.imwrite(f"{out}/{seg}/{n - a:04d}.jpg", c, [1, 94])
    print(seg, b - a, "frames; track min/median cc", (round(min(info), 3), round(float(np.median(info)), 3)) if info else "-")
if __name__ == "__main__": main(*sys.argv[1:4])
