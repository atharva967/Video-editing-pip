#!/usr/bin/env python3
"""Generate images/videos through MuAPI, the backend behind github.com/anil-matcha/open-generative-ai.

Needs: env MUAPI_API_KEY, and network access to api.muapi.ai.

  python3 tools/muapi_gen.py flux-3-text-to-image --prompt "..." --aspect_ratio 4:5 -o out/img.png
  python3 tools/muapi_gen.py <endpoint> --json '{"prompt": "...", "duration": 8}' -o out/clip.mp4
  python3 tools/muapi_gen.py --list veo        # search model endpoints in the cloned repo

Same flow as the app (src/lib/muapi.js): POST /api/v1/<endpoint>, then poll
GET /api/v1/predictions/<request_id>/result until status is completed/succeeded.
"""
import argparse, json, os, re, sys, time, urllib.request, urllib.error, pathlib

BASE = os.environ.get("MUAPI_BASE_URL", "https://api.muapi.ai")
REPO = pathlib.Path(os.environ.get("OGA_REPO", "/home/user/anil-matcha/open-generative-ai"))
OK, BAD = {"completed", "succeeded", "success"}, {"failed", "error", "cancelled", "canceled"}


def call(method, url, key, body=None):
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json", "x-api-key": key})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        sys.exit(f"MuAPI {e.code}: {e.read()[:300].decode(errors='replace')}")


def outputs(res):
    for k in ("outputs", "output", "images", "videos", "urls"):
        v = res.get(k) or (res.get("data") or {}).get(k)
        if v:
            v = v if isinstance(v, list) else [v]
            return [x if isinstance(x, str) else x.get("url") for x in v]
    return []


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("endpoint", nargs="?")
    ap.add_argument("--list", metavar="QUERY")
    ap.add_argument("--prompt")
    ap.add_argument("--aspect_ratio")
    ap.add_argument("--image_url")
    ap.add_argument("--json", default="{}", help="extra payload fields as JSON")
    ap.add_argument("-o", "--out", default="muapi_out", help="output file (first result) or prefix")
    ap.add_argument("--timeout", type=int, default=1800)
    a = ap.parse_args()

    if a.list is not None:
        src = (REPO / "packages/studio/src/models.js").read_text()
        eps = sorted(set(re.findall(r'endpoint"?\s*:\s*"([a-z0-9.\-]+)"', src)))
        print("\n".join(e for e in eps if a.list.lower() in e))
        return
    key = os.environ.get("MUAPI_API_KEY") or sys.exit("Set MUAPI_API_KEY in the environment settings.")
    if not a.endpoint:
        ap.error("endpoint required")

    body = json.loads(a.json)
    for k in ("prompt", "aspect_ratio", "image_url"):
        if getattr(a, k):
            body[k] = getattr(a, k)
    sub = call("POST", f"{BASE}/api/v1/{a.endpoint}", key, body)
    rid = sub.get("request_id") or sub.get("id")
    res = sub
    if rid and not outputs(sub):
        print("request_id", rid, file=sys.stderr)
        t0 = time.time()
        while True:
            time.sleep(3)
            res = call("GET", f"{BASE}/api/v1/predictions/{rid}/result", key)
            st = str(res.get("status", "")).lower()
            if st in OK:
                break
            if st in BAD:
                sys.exit(f"generation failed: {json.dumps(res)[:400]}")
            if time.time() - t0 > a.timeout:
                sys.exit(f"timed out, request_id {rid}")
    urls = outputs(res)
    if not urls:
        sys.exit(f"no outputs in result: {json.dumps(res)[:400]}")
    for i, u in enumerate(urls):
        ext = pathlib.Path(u.split("?")[0]).suffix or ".bin"
        dest = pathlib.Path(a.out if len(urls) == 1 and pathlib.Path(a.out).suffix else f"{a.out}-{i + 1}{ext}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(u, dest)
        print(dest)


if __name__ == "__main__":
    main()
