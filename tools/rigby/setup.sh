#!/bin/zsh
# Setup on a machine: fetches the Rigby2D editor next to the repos at the pinned commit, builds its
# Pixi runtime and fills the viewer's lib folder. Run it again after changing COMMIT, or to put a
# copy that was pulled to another commit back on the pinned one.
set -e
KIT="$(cd "$(dirname "$0")" && pwd)"; HOME_DIR=${RIGBY_HOME:-"$(cd "$KIT/../../.." && pwd)/tools/rigby2d"}
# Upstream has no release tags. Builds are only repeatable on one commit: update on purpose, rebuild
# a rig and compare before changing these two lines. VERSION is package.json's version at COMMIT.
COMMIT=2e06806d29a09ccbd3b535f148b1dfce67410383
VERSION=0.6.2

if [ ! -f "$HOME_DIR/bin/rigby.js" ]; then
  git clone https://github.com/jaisurya-dev-art/rigby2d.git "$HOME_DIR"
fi
if [ "$(git -C "$HOME_DIR" rev-parse HEAD)" != "$COMMIT" ]; then
  git -C "$HOME_DIR" fetch --quiet origin
  git -C "$HOME_DIR" checkout --quiet "$COMMIT"
  rm -rf "$HOME_DIR/node_modules" "$HOME_DIR/dist-pixi"
fi
# npm ci installs exactly the lock file and leaves it unchanged (npm install rewrites it)
[ -d "$HOME_DIR/node_modules" ] || (cd "$HOME_DIR" && npm ci)
[ -f "$HOME_DIR/dist-pixi/rigby2d-pixi-$VERSION.mjs" ] || (cd "$HOME_DIR" && npm run build:pixi)

mkdir -p "$KIT/viewer/lib"
cp "$HOME_DIR/dist-pixi/rigby2d-pixi-$VERSION.mjs" "$KIT/viewer/lib/rigby2d-pixi.mjs"
PIXI=$(ls -d "$KIT"/../../node_modules/.pnpm/pixi.js@*/node_modules/pixi.js/dist/pixi.min.mjs | tail -1)
cp "$PIXI" "$KIT/viewer/lib/pixi.min.mjs"
"$KIT/rigby" --help | head -1
