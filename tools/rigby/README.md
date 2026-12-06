# Rigby tools

Skeleton animation for any game's characters, with [Rigby2D](https://rigby2d.com) (our tool
instead of Spine). A character is drawn once as parts, gets bones and animations from two short
scripts, and is built into the three files a game loads: `.skel`, `.atlas`, `.png`.

Nothing here belongs to one game. A character is a folder; these tools take its path.

## Set up (once per machine)

```sh
tools/rigby/setup.sh
```

Fetches the Rigby2D editor to `<workspace>/tools/rigby2d` (next to `web-sdk`, about 1 GB with its
packages; `RIGBY_HOME` points elsewhere), puts it on the pinned commit (`COMMIT` in `setup.sh`),
builds its Pixi runtime and fills the viewer's `lib/`. `tools/rigby/rigby` then runs the editor's
command-line tool from anywhere: `tools/rigby/rigby inspect X.rigby`.

Do not `git pull` the editor: builds are only byte-identical on one commit. To update it, change
`COMMIT` (and `VERSION` if `package.json` changed) in `setup.sh`, run it again, rebuild
`output/floppy-lop/rig/rabbit-parts` and compare with the old build before using it.

## A character folder

```
<character>/
  character.json   {"name": "rabbit", "hide": ["eye_closed"], "fades": {"flop": {"eye_half": [0.2, 0.46]}}}
  layers/          layers.json + one .rgba per part
  rig.py           bones and meshes
  anim.py          animations
  build/           written by the build; build/out holds the game files
```

Keep it with the game's art: `output/<game>/rig/<character>/`. The worked example is
`output/floppy-lop/rig/rabbit-parts/`.

- **`layers/`** comes from drawings: one PNG per part, each the size of the whole canvas, back to
  front. `layers_from_png.py OUT_DIR back.png ... front.png` trims them and writes `layers.json`.
  Joints and ground points measured on the drawing go under `"pivots"` in `layers.json`.
- **`rig.py`** and **`anim.py`** use `rigkit.py` (`Rig`, `Anim`); its header shows both. Positions
  are canvas pixels as measured on the drawing; the rig's origin is the canvas's bottom centre.
- **`hide`**: layers hidden in the rig's own pose. **`fades`**: layers that fade in during an
  animation (Rigby's tools have no colour key; the build writes it into the project).

## Build, look, check

| Step  | Command                                                                                             | Gives                                                                              |
| ----- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Build | `python3 tools/rigby/build.py CHARACTER_DIR --view`                                                 | `build/out/<name>.skel .atlas .png`; `--to DIR` also copies them into a game, `--webp` as a WebP page (q92) |
| Look  | `tools/rigby/serve.sh`, then `http://<machine>:3098/?c=<name>`                                      | every animation as a button, 1 to 20 copies, frame rate; `?bg=` sets the back      |
| Sheet | `tools/rigby/serve.sh`, then `http://<machine>:3098/sheet.html?c=<name>,<name>,...`                 | every character on one page, a button per animation, tempo, phone size, cell tones |
| Read  | `uv run --no-project --with playwright --with pillow python tools/rigby/frames.py NAME OUT_DIR`     | a contact sheet per animation (`anim:step:count[:start[:cols]]` picks frames)      |
| Check | `uv run --no-project --with numpy --with scipy --with pillow python tools/rigby/consistency.py ...` | are all poses the same character? colours, ears, head, line; exit 1 on a fail      |
| Edit  | `OPENROUTER_API_KEY=... python3 tools/rigby/image_edit.py PROMPT.txt OUT.png ASPECT REF.png ...`    | a part made by a remove-only edit of an approved drawing                           |

The build is repeatable: the same folder gives the same bytes.

## In a game

```sh
pnpm --filter <app> add @rigby2d/pixi-js
```

```ts
import * as PIXI from 'pixi.js';
import { rigbyPixi } from '@rigby2d/pixi-js';
const { loadRigby, RigbySkeleton } = rigbyPixi(PIXI);
const data = await loadRigby('/assets/rig/rabbit.skel', '/assets/rig/rabbit.atlas');
const rabbit = new RigbySkeleton(data, { ticker: app.ticker }); // a PixiJS Container
rabbit.play('land', false);
rabbit.queue('sit_idle', true, 0.1);
```

Keep the package at the editor's version (0.6.2 now; `setup.sh` names it). `viewer/main.js` is a
complete small example.

## Rules that came out of the first character

- **One set of parts for the whole character.** Swapping a whole drawing between poses reads as a
  sprite sheet, with a cut and with a cross-fade alike.
- **One move, one progress curve.** Every channel of a pose change follows the same curve, keyed
  every 1/30 s with straight keys (`Anim.sampled`). Channels on their own curves drift apart.
- **Parts that slide stay attached.** A limb that reaches gets two bones, one end under the body.
  To scale a body about a fixed ground point, move it by `rigkit.pinned_scale`.
- **Parts come from the approved drawing by remove-only edits**, so they stay in place and stay
  the same character. New poses need the art lead's own reference first.
- **These tools prove that it builds, plays and keeps its frame rate.** Whether the motion is good
  is judged on a phone by a person.
