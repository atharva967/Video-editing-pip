#!/usr/bin/env bash
# hr/denoise.sh CLIP_ID SECONDS [LIMIT_DB=18]  -> public/hr/clips/CLIP_ID-clean.mp4 (DeepFilterNet; 18 dB keeps quiet speech readable, no limit eats words)
# needs DF=path to the deep-filter v0.5.6 binary (github.com/Rikorose/DeepFilterNet releases)
set -e; cd "$(dirname "$0")/../public/hr/clips"; T=$(mktemp -d)
ffmpeg -y -loglevel error -i "$1.mp4" -t "$2" -ac 1 -ar 48000 -c:a pcm_s16le $T/a.wav; mkdir $T/o; "$DF" -D -a "${3:-18}" -o $T/o $T/a.wav
ffmpeg -y -loglevel error -i "$1.mp4" -i $T/o/a.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t "$2" "$1-clean.mp4"; cp "bg/$1.mp4" "bg/$1-clean.mp4"
