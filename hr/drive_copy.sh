#!/usr/bin/env bash
# Make <7 MB copies of finished reels for the Drive connector: out/hr/drive/<id>.mp4 (2-pass x264, AAC 128k)
set -euo pipefail
cd "$(dirname "$0")/../out/hr"; mkdir -p drive
for f in "$@"; do
  id=$(basename "$f" .mp4); [ -f "drive/$id.mp4" ] && continue
  d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$id.mp4")
  vb=$(python3 -c "print(max(600, int(6.9*8*1000/$d - 128)))")
  ffmpeg -y -loglevel error -i "$id.mp4" -c:v libx264 -preset slow -b:v ${vb}k -pass 1 -passlogfile /tmp/x264_$id -an -f mp4 /dev/null
  ffmpeg -y -loglevel error -i "$id.mp4" -c:v libx264 -preset slow -b:v ${vb}k -pass 2 -passlogfile /tmp/x264_$id -c:a aac -b:a 128k -movflags +faststart "drive/$id.mp4"
  echo "$id $(du -h drive/$id.mp4 | cut -f1) ${vb}k"
done
