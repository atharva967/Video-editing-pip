#!/usr/bin/env bash
# Render the cold-call reel in sections (each retried once) -> out/TechnoTribes_Cold_Call_Reel.mp4 (-14 LUFS)
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p out; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; K=out/.cold; mkdir -p $K;   # sections are kept in out/.cold: delete one to re-render only that part
 CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
npx remotion bundle src/index.ts --out-dir "$T/b" --log=error >/dev/null
r() { npx remotion render "$T/b" ColdCallReel "$T/$1.mp4" --frames="$1" --muted --browser-executable="$CH" --concurrency="${CONC:-3}" --jpeg-quality=95 --crf=17 --timeout=60000 --log=error; }
for x in 0-473 474-947 948-1421 1422-1895; do [ -f $K/$x.mp4 ] || { r $x || r $x; mv "$T/$x.mp4" $K/; }; echo "file '$PWD/$K/$x.mp4'" >> "$T/l.txt"; echo "section $x"; done
ffmpeg -y -loglevel error -f concat -safe 0 -i "$T/l.txt" -i public/coldcall/mix.wav -map 0:v -map 1:a -t 63.2 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/TechnoTribes_Cold_Call_Reel.mp4; echo rendered
