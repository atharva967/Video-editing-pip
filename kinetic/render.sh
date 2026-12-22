#!/usr/bin/env bash
# Render the kinetic reel -> out/Buildify_Kinetic_Manjot.mp4 (-14 LUFS)
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p out; CH=$(ls -d /opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
npx remotion render src/index.ts KineticReel out/.k.mp4 --browser-executable="$CH" --concurrency="${CONC:-3}" --jpeg-quality=95 --crf=16 --timeout=180000 --log=error
ffmpeg -y -loglevel error -i out/.k.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/Buildify_Kinetic_Manjot.mp4; rm out/.k.mp4; echo rendered
