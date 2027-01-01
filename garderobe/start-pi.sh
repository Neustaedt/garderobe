#!/bin/sh
# Startet die Garderobe auf dem Raspberry Pi im Vollbild. Braucht nur Python 3 und Chromium.
cd "$(dirname "$0")" || exit 1
python3 -m http.server 8080 --bind 127.0.0.1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1
$(command -v chromium || command -v chromium-browser) --app=http://localhost:8080/ --start-fullscreen
