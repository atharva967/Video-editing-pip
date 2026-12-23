#!/usr/bin/env bash
# hr/render_meme.sh r01 OUTNAME  -> out/hr/OUTNAME.mp4 (-14 LUFS)
set -euo pipefail; cd "$(dirname "$0")/.."; CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
npx remotion render src/index.ts HrMemeReel "out/hr/.$1.mp4" --props="props/hr-memes/$1.json" --browser-executable="$CH" --concurrency=${CONC:-3} --jpeg-quality=95 --crf=17 --timeout=60000 --offthreadvideo-cache-size-in-bytes=900000000 --log=error
ffmpeg -y -loglevel error -i "out/hr/.$1.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart "out/hr/$2.mp4"; rm "out/hr/.$1.mp4"; echo rendered
