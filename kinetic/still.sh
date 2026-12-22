#!/usr/bin/env bash
# kinetic/still.sh OUT.jpg FRAME...  -> contact sheet (one bundle, frames in parallel)
set -e; out=$1; shift; cd "$(dirname "$0")/.."; T=$(mktemp -d); CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
B=${BUNDLE:-$T/b}; [ -d "$B" ] || npx remotion bundle src/index.ts --out-dir "$B" --log=error >/dev/null
printf "%s\n" "$@" | xargs -P "${P:-2}" -I{} npx remotion still "$B" KineticReel "$T/{}.png" --frame={} --scale=0.5 --browser-executable="$CH" --log=error >/dev/null
python3 - "$out" "$T" "$@" <<'P'
import sys; from PIL import Image
o,t,*f=sys.argv[1:]; im=[Image.open(f"{t}/{x}.png").convert("RGB") for x in f]; c=min(len(im),5); r=(len(im)+c-1)//c
s=Image.new("RGB",(c*400,r*711)); [s.paste(i.resize((400,711)),(k%c*400,k//c*711)) for k,i in enumerate(im)]; s.save(o,quality=88)
P
