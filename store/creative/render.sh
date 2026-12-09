#!/bin/sh
# Renders the store artwork from creative.html with headless Google Chrome (macOS):
#   store/creative/<lang>/header.png                         3840 x 1646  App Store header
#   store/creative/<lang>/search-results.png                 3840 x 2560  App Store search results
#   store/google-play/<locale>/images/featureGraphic.png     1024 x 500   Google Play feature graphic
set -eu
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROFILE="$(mktemp -d)"
trap 'rm -rf "$PROFILE"' EXIT

render() { # kind lang width height out
  mkdir -p "$(dirname "$5")"
  "$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --user-data-dir="$PROFILE" '--screen-info={0,0 4000x3000}' --window-size="$3,$4" \
    --screenshot="$PWD/$5" "file://$PWD/creative.html?kind=$1&lang=$2" 2>/dev/null
  # Apple and Google both reject artwork with an alpha channel.
  if sips -g hasAlpha "$5" | grep -q 'hasAlpha: yes'; then
    echo "error: $5 has an alpha channel" >&2; exit 1
  fi
  echo "$5: $(sips -g pixelWidth -g pixelHeight "$5" | awk '/pixel/ {printf "%s ", $2}')"
}

for lang in ru en-US; do
  render header "$lang" 3840 1646 "$lang/header.png"
  render search "$lang" 3840 2560 "$lang/search-results.png"
done
render feature ru 1024 500 ../google-play/ru-RU/images/featureGraphic.png
render feature en-US 1024 500 ../google-play/en-US/images/featureGraphic.png
