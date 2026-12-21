#!/usr/bin/env bash
# Render HR reels: hr/render.sh r01-cameras-on r02-... -> out/hr/<id>.mp4 (loudness -14 LUFS)
set -euo pipefail
cd "$(dirname "$0")/.."
CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | head -1)
mkdir -p out/hr
for id in "$@"; do
  npx remotion render HrReel "out/hr/.$id.raw.mp4" --props="props/hr/$id.json" --browser-executable="$CH" \
    --jpeg-quality=95 --crf=17 --x264-preset=medium --timeout=180000 --concurrency=${CONC:-2} --log=error
  ffmpeg -y -loglevel error -i "out/hr/.$id.raw.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 "out/hr/$id.mp4"
  rm -f "out/hr/.$id.raw.mp4"; echo "done $id"
done
