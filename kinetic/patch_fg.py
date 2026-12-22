"""Put the refined turban (clean.py with FIT=...) into existing cut-out frames. usage: patch_fg.py CLEAN2 ORIG_FG FG SEG"""
import sys, glob, cv2, numpy as np
from clean import SEGS, TOP
src, orig, fg, seg = sys.argv[1:5]; y1 = SEGS[seg]["chip"][3]
for p in sorted(glob.glob(f"{src}/{seg}/*.jpg")):
    n = p[-8:-4]; f = f"{fg}/{seg}/{n}.webp"; o = cv2.imread(f"{orig}/{seg}/{n}.webp", -1); c = cv2.imread(p); m = cv2.imread(f"{src}/{seg}_a/{n}.png", 0).astype("f4")
    h = m.shape[0]; al = o[..., 3].astype("f4"); z = al[TOP:TOP + h]; y = np.arange(h)[:, None]
    al[TOP:TOP + h] = np.where(y < y1 - 14, m, np.where(y < y1 + 10, np.maximum(m, z), z)); al[:TOP] = 0
    lim = cv2.dilate(al[TOP + y1 + 10:TOP + y1 + 16].max(0)[None], np.ones((1, 5), np.uint8)); al[TOP:TOP + y1 + 10] = np.minimum(al[TOP:TOP + y1 + 10], lim)
    cv2.imwrite(f, np.dstack([c, al.astype("u1")]), [cv2.IMWRITE_WEBP_QUALITY, 88])
