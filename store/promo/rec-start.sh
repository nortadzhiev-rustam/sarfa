#!/bin/sh
# usage: rec-start.sh <udid> <out.mp4> — records the simulator screen until rec-stop.sh
DIR="$(dirname "$0")"
xcrun simctl io "$1" recordVideo --codec=h264 --force "$2" > "$DIR/rec.log" 2>&1 &
echo $! > "$DIR/rec.pid"
sleep 1.5
cat "$DIR/rec.log"
