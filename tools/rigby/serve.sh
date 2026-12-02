#!/bin/zsh
# Serves the viewer so a phone can open it: http://<this machine>:3098/?c=<character name>
exec python3 -m http.server ${1:-3098} -d "$(dirname "$0")/viewer"
