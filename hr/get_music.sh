#!/usr/bin/env bash
# Kevin MacLeod tracks (incompetech.com, CC BY 4.0: credit "Music: <title> by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0").
set -e; cd "$(dirname "$0")/../public" && mkdir -p hr/music && cd hr/music
for t in "Sneaky Snitch" "Monkeys Spinning Monkeys" "Fluffing a Duck" "Scheming Weasel faster" "Investigations" "Run Amok" \
  "Pixel Peeker Polka - faster" "Life of Riley" "Happy Happy Game Show" "Carefree" "Local Forecast - Elevator" "Funkorama" "Merry Go" "Hep Cats" "Wallpaper"; do
  f="$(echo "$t" | tr ' ' '_').mp3"; [ -f "$f" ] || curl -sSf -o "$f" "https://incompetech.com/music/royalty-free/mp3-royaltyfree/$(python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))' "$t").mp3"
done
