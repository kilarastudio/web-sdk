#!/bin/zsh
# One-time setup on a machine: fetches the Rigby2D editor next to the repos and fills the viewer's lib folder.
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; HOME_DIR=${RIGBY_HOME:-"$(cd "$KIT/../../.." && pwd)/tools/rigby2d"}; VERSION=0.6.2
if [ ! -f "$HOME_DIR/bin/rigby.js" ]; then
  git clone https://github.com/jaisurya-dev-art/rigby2d.git "$HOME_DIR"
  (cd "$HOME_DIR" && npm install)
fi
mkdir -p "$KIT/viewer/lib"
cp "$HOME_DIR/dist-pixi/rigby2d-pixi-$VERSION.mjs" "$KIT/viewer/lib/rigby2d-pixi.mjs"
PIXI=$(ls -d "$KIT"/../../node_modules/.pnpm/pixi.js@*/node_modules/pixi.js/dist/pixi.min.mjs | tail -1)
cp "$PIXI" "$KIT/viewer/lib/pixi.min.mjs"
"$KIT/rigby" --help | head -1
