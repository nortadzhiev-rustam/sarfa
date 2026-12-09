#!/bin/sh
# Renders the App Store header and search-results artwork from creative.html
# with headless Google Chrome (macOS), one PNG per language:
#   store/creative/<lang>/header.png          3840 x 1646
#   store/creative/<lang>/search-results.png  3840 x 2560
set -eu
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT

render() { # kind lang width height out
  mkdir -p "$2"
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --user-data-dir="$PROFILE" '--screen-info={0,0 4000x3000}' --window-size="$3,$4" \
    --screenshot="$PWD/$2/$5" "file://$PWD/creative.html?kind=$1&lang=$2" 2>/dev/null
  # Apple rejects artwork with an alpha channel.
  if sips -g hasAlpha "$2/$5" | grep -q 'hasAlpha: yes'; then
    echo "error: $2/$5 has an alpha channel" >&2; exit 1
  fi
  echo "$2/$5: $(sips -g pixelWidth -g pixelHeight "$2/$5" | awk '/pixel/ {printf "%s ", $2}')"
}

for lang in ru en-US; do
  render header "$lang" 3840 1646 header.png
  render search "$lang" 3840 2560 search-results.png
done
