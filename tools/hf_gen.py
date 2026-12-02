#!/usr/bin/env python3
"""Free image/video generation through Hugging Face Spaces (open-source models, no paid API).

Presets (Apache 2.0 models):
  zimage : Tongyi-MAI/Z-Image-Turbo   -> images, presets incl. 9:16 / 3:4 / 1:1
  wan    : Tamnni/Wan2.2-TI2V-5B-Demo -> text-to-video, up to 81 frames (~3.4 s), max 704 px tall
           (asks for 285 s of GPU per run, so it needs Hugging Face PRO)
  wanfast: zerogpu-aoti/wan2-2-fp8da-aoti-faster -> Wan 2.2 14B image-to-video, 6 steps, <=3.5 s
  zwan   : zimage keyframe, then wanfast animates it (use this for B-roll)

Needs network access to huggingface.co and *.hf.space. HF_TOKEN (free account) is optional
but gives you your own ZeroGPU quota instead of the anonymous one.

  python3 tools/hf_gen.py zimage "a founder at a laptop, night, cinematic" --ratio 9:16 -o out/a.png
  python3 tools/hf_gen.py wan "masala chai boiling in a steel pan, slow motion" --ratio 9:16 -o out/chai.mp4
  python3 tools/hf_gen.py --batch flow/hf_shots.json --outdir flow/clips   # many shots, skips done ones
  python3 tools/hf_gen.py --info Tongyi-MAI/Z-Image-Turbo                  # print any Space's API
"""
import argparse, json, os, pathlib, shutil, sys, time

SPACES = {"zimage": "Tongyi-MAI/Z-Image-Turbo", "wan": "Tamnni/Wan2.2-TI2V-5B-Demo",
          "wanfast": "zerogpu-aoti/wan2-2-fp8da-aoti-faster"}
# "zwan" = Z-Image keyframe -> Wan 2.2 14B fast image-to-video (best quality, ~3.5 s clip)
ZIMAGE_RES = {"1:1": "1024x1024 ( 1:1 )", "9:16": "1152x2048 ( 9:16 )", "16:9": "2048x1152 ( 16:9 )",
              "3:4": "1296x1728 ( 3:4 )", "4:3": "1728x1296 ( 4:3 )", "2:3": "1248x1872 ( 2:3 )", "4:5": "1296x1728 ( 3:4 )"}
WAN_SIZE = {"9:16": (704, 400), "16:9": (704, 1248), "1:1": (704, 704), "4:5": (704, 560), "3:4": (704, 528)}  # (h, w), /16


def client(space):
    try:
        from gradio_client import Client
    except ImportError:
        sys.exit("pip install gradio_client")
    tok = os.environ.get("HF_TOKEN")
    try:
        return Client(space, token=tok) if tok else Client(space)
    except Exception as e:
        sys.exit(f"Could not reach Space {space}: {e}\n(allow huggingface.co and *.hf.space in Network access)")


def first_file(res):
    """Gradio returns a path, a dict with 'path'/'video'/'image', or a gallery list."""
    if isinstance(res, (list, tuple)):
        for r in res:
            p = first_file(r)
            if p:
                return p
        return None
    if isinstance(res, dict):
        for k in ("video", "image", "path", "value"):
            if k in res:
                p = first_file(res[k])
                if p:
                    return p
        return None
    if isinstance(res, str) and os.path.exists(res):
        return res
    return None


def gen(kind, prompt, ratio, out, seed=None, frames=81, steps=None, image=None, motion=None, duration=3.5, cache={}):
    c = None if kind == "zwan" else (cache.get(kind) or cache.setdefault(kind, client(SPACES[kind])))
    t0 = time.time()
    if kind == "zimage":
        res = c.predict(prompt=prompt, resolution=ZIMAGE_RES.get(ratio, ZIMAGE_RES["1:1"]),
                        seed=seed if seed is not None else 42, steps=steps or 8, shift=3.0,
                        random_seed=seed is None, api_name="/generate")
    elif kind in ("wanfast", "zwan"):
        from gradio_client import handle_file
        img = image
        if kind == "zwan" or not img:
            img = gen("zimage", prompt, ratio, pathlib.Path(out).with_suffix(".key.png"), seed)
        c = cache.get("wanfast") or cache.setdefault("wanfast", client(SPACES["wanfast"]))
        res = c.predict(input_image=handle_file(str(img)), prompt=motion or prompt, steps=steps or 6,
                        negative_prompt="static, blurry, low quality, extra fingers, deformed, text, watermark",
                        duration_seconds=duration, guidance_scale=1, guidance_scale_2=1,
                        seed=seed if seed is not None else 42, randomize_seed=seed is None, api_name="/generate_video")
    else:
        h, w = WAN_SIZE.get(ratio, WAN_SIZE["9:16"])
        res = c.predict(prompt=prompt, height=h, width=w, num_frames=frames, steps=steps or 30,
                        guidance=5.0, seed=seed if seed is not None else 42, api_name="/generate_video")
    src = first_file(res)
    if not src:
        raise RuntimeError(f"no file in result: {str(res)[:300]}")
    out = pathlib.Path(out)
    if not out.suffix:
        out = out.with_suffix(pathlib.Path(src).suffix)
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(src, out)
    print(f"{out}  ({time.time() - t0:.0f}s)")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("kind", nargs="?", choices=list(SPACES) + ["zwan"])
    ap.add_argument("--image", help="start image for wanfast")
    ap.add_argument("--motion", help="motion prompt for wanfast/zwan (default: the prompt)")
    ap.add_argument("prompt", nargs="?")
    ap.add_argument("--ratio", default="9:16")
    ap.add_argument("--seed", type=int)
    ap.add_argument("--frames", type=int, default=81)
    ap.add_argument("--steps", type=int)
    ap.add_argument("-o", "--out", default="hf_out")
    ap.add_argument("--batch", help="JSON list of {id, kind, prompt, ratio?, seed?}")
    ap.add_argument("--outdir", default="hf_out")
    ap.add_argument("--info", metavar="SPACE")
    a = ap.parse_args()

    if a.info:
        client(a.info).view_api()
        return
    if a.batch:
        shots = json.load(open(a.batch))
        failed = []
        for s in shots:
            ext = ".png" if s["kind"] == "zimage" else ".mp4"
            dest = pathlib.Path(a.outdir) / f"{s['id']}{ext}"
            if dest.exists():
                print(f"skip {dest} (exists)")
                continue
            for attempt in (1, 2):
                try:
                    gen(s["kind"], s["prompt"], s.get("ratio", a.ratio), dest, s.get("seed"), s.get("frames", a.frames),
                        image=s.get("image"), motion=s.get("motion"), duration=s.get("duration", 3.5))
                    break
                except Exception as e:  # ZeroGPU quota / queue errors: wait once, then move on
                    print(f"{s['id']} attempt {attempt} failed: {str(e)[:200]}", file=sys.stderr)
                    if attempt == 1:
                        time.sleep(60)
                    else:
                        failed.append(s["id"])
        print("failed:", ", ".join(failed) if failed else "none")
        return
    if not (a.kind and a.prompt):
        ap.error("give KIND PROMPT, --batch FILE or --info SPACE")
    gen(a.kind, a.prompt, a.ratio, a.out, a.seed, a.frames, a.steps, image=a.image, motion=a.motion)


if __name__ == "__main__":
    main()
