#!/usr/bin/env bash
# Render the cold-call reel -> out/TechnoTribes_Cold_Call_Reel.mp4 (-14 LUFS)
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p out; CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
npx remotion render src/index.ts ColdCallReel out/.c.mp4 --browser-executable="$CH" --concurrency="${CONC:-3}" --jpeg-quality=95 --crf=17 --timeout=180000 --log=error
ffmpeg -y -loglevel error -i out/.c.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/TechnoTribes_Cold_Call_Reel.mp4; rm out/.c.mp4; echo rendered
