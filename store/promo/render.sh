#!/bin/sh
# Renders the promo video for one language from its Simulator recording (see README.md):
#   store/promo/render.sh en   ->  store/promo/en-US/sarfa-promo.mp4
#   store/promo/render.sh ru   ->  store/promo/ru/sarfa-promo.mp4
# Needs Google Chrome, Node 22+ and Xcode's swiftc (macOS).
set -eu
cd "$(dirname "$0")"
case "${1:-}" in
  en) OUT=en-US ;;
  ru) OUT=ru ;;
  *) echo "usage: render.sh en|ru" >&2; exit 2 ;;
esac
[ -f "clips/$1-take1.mp4" ] || { echo "missing clips/$1-take1.mp4: record it first (README.md)" >&2; exit 1; }
mkdir -p .build "$OUT"
[ -x .build/encode ] && [ .build/encode -nt encode.swift ] || swiftc -O -swift-version 5 encode.swift -o .build/encode
node render.mjs audio "composition.html?lang=$1" ".build/audio-$1.wav"
node render.mjs frames "composition.html?lang=$1" ".build/frames-$1" 30
.build/encode ".build/frames-$1" 30 "$OUT/sarfa-promo.mp4" ".build/audio-$1.wav" 10
