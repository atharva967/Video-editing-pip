"""Cut-out person (RGBA webp, 2x) for the moments with type behind her. BiRefNet every 2nd frame, mask averaged between. usage: matte.py SRC.mp4 OUTDIR"""
import sys, os, glob, cv2, numpy as np, onnxruntime as ort
src, out = sys.argv[1:3]; RANGES = [(1.1, 2.72), (3.36, 4.67), (5.4, 7.12), (7.42, 9.42), (27.2, 27.92), (43.44, 44.62), (59.04, 61.08)]; STEP = 3
f = glob.glob(os.path.expanduser("~/.cache/huggingface/hub/models--onnx-community--BiRefNet_512x512-ONNX/snapshots/*/onnx/model*.onnx")); print(f, flush=True)
o = ort.SessionOptions(); o.intra_op_num_threads = 4; o.enable_cpu_mem_arena = False; ss = ort.InferenceSession(f[0], o, providers=["CPUExecutionProvider"]); inp = ss.get_inputs()[0]; T = np.float16 if "16" in inp.type else np.float32
def mask(fr):
    x = (cv2.cvtColor(cv2.resize(fr, (512, 512), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB) / 255. - [.485, .456, .406]) / [.229, .224, .225]
    y = ss.run(None, {inp.name: x.transpose(2, 0, 1)[None].astype(T)})[-1].astype("f4").squeeze(); y = 1 / (1 + np.exp(-y)) if y.min() < 0 or y.max() > 1.01 else y
    return cv2.resize(y, (fr.shape[1], fr.shape[0]), interpolation=cv2.INTER_CUBIC)
os.makedirs(out, exist_ok=True)
def save(i, fr, m):
    m = np.clip((m - .08) / .84, 0, 1); cv2.imwrite(f"{out}/{i:04d}.webp", np.dstack([fr, (m * 255).astype("u1")]), [cv2.IMWRITE_WEBP_QUALITY, 90])
gr = lambda z: cv2.resize(cv2.cvtColor(z, cv2.COLOR_BGR2GRAY), (640, 360))
def warp(m, src, dst):
    fl = cv2.calcOpticalFlowFarneback(gr(dst), gr(src), None, .5, 3, 21, 3, 5, 1.1, 0); h, w = m.shape; fl = cv2.resize(fl, (w, h)) * (w / 640); y, x = np.mgrid[0:h, 0:w].astype("f4")
    return cv2.remap(m, x + fl[..., 0], y + fl[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
from concurrent.futures import ThreadPoolExecutor
pool = ThreadPoolExecutor(2)
for a, b in RANGES:
    a, b = int(a * 30), int(b * 30); c = cv2.VideoCapture(src); c.set(cv2.CAP_PROP_POS_FRAMES, a); fr = {i: c.read()[1] for i in range(a, min(b, 1831) + 1)}; b = max(fr); M = {}; jobs = []
    keys = sorted(set(range(a, b + 1, STEP)) | {b})
    for q, n in enumerate(keys):
        M[n] = mask(fr[n]); jobs.append(pool.submit(save, n, fr[n], M[n]))
        if q:
            r = keys[q - 1]
            for k in range(r + 1, n):
                t = (k - r) / (n - r); jobs.append(pool.submit(save, k, fr[k], (1 - t) * warp(M[r], fr[r], fr[k]) + t * warp(M[n], fr[n], fr[k])))
            del M[r]
    [z.result() for z in jobs]; print("range", a, b, flush=True)
print("MATTE DONE")
