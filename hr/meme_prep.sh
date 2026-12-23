#!/usr/bin/env bash
# hr/meme_prep.sh IN.mp4 NAME [CROP=w:h:x:y]  -> public/hr/memes/NAME.mp4 (borders cropped, 1080 wide, 30 fps, level matched)
set -e; cd "$(dirname "$0")/.."; mkdir -p public/hr/memes; C=${3:+crop=$3,}
ffmpeg -y -loglevel error -i "$1" -vf "fps=30,${C}hqdn3d=1.5:1.2:3:3,scale=1080:-2:flags=lanczos,unsharp=7:7:0.7:5:5:0" -c:v libx264 -crf 15 -preset fast -pix_fmt yuv420p -af "loudnorm=I=-15:TP=-1.5" -ar 48000 -c:a aac -b:a 192k "public/hr/memes/$2.mp4"
