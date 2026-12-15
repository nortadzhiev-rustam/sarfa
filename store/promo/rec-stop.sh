#!/bin/sh
DIR="$(dirname "$0")"
PID="$(cat "$DIR/rec.pid")"
kill -INT "$PID"
while kill -0 "$PID" 2>/dev/null; do sleep 0.2; done
cat "$DIR/rec.log"
