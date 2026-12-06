# Art path: modelled in 3D (Blender)

Symbols and props modelled in Blender by a Python script and rendered as stylized 3D, with no
image model. The stages, the checks and the rules every path shares are in
[`game-workflow.md`](game-workflow.md); this file says how the art itself is made on this path.

**Status:** agreed as a workflow on 4 December 2026 after one test, the Floppy Lop H3 alarm clock
(workspace `output/art-test/h3`; the user: "bentuk nya sudah oke"). No game uses it yet. The
user's direction: not pixel art, and a 3D render carries no outline stroke ("kalau dibuat 3D,
harusnya tidak ada stroke"). Pratala's earlier Blender round failed on poor model quality, so the
effort goes into the model.

**Gives:** exact, consistent art like code, with real volume; the same light on every symbol;
animation frames rendered straight from the model.
**Costs:** organic forms (characters) are hard to model by script; a set needs a locked studio;
it changes the look, so a game whose style is flat with outlines (Floppy Lop) needs an in-game
test before switching.

## What is made how

| Thing                           | How                                                                    |
| ------------------------------- | ---------------------------------------------------------------------- |
| Reel symbols, props             | Modelled by script, rendered in the game's studio                      |
| Low symbols (A K Q J)           | Extruded letters with a bevel, same studio                             |
| Symbol win acts that move parts | Keyed in the script, rendered as frames, packed as a 30 fps atlas      |
| Character                       | Not by script: drawn (path [`art-cartoon.md`](art-cartoon.md)), rigged |
| Background                      | Can be rendered; a painted one also works                              |
| Logo, HUD, menus                | Code                                                                   |

## Running Blender

Headless: `/Applications/Blender.app/Contents/MacOS/Blender -b -P <script.py> -- <args>` (it is
not on the PATH). Cycles on the Metal GPU.

## Steps

1. **One studio per game, locked.** `output/<game>/blender/studio.py` holds the orthographic
   camera and its angle (objects yawed about 16° so their thickness shows), the light (sun from
   the upper left, a warm fill, a soft sky world), the materials made from the palette in
   `style.md`, the Standard view transform (AgX washes the palette out) and the render settings.
   Every symbol renders in the same studio; nothing in it changes per symbol. This is where a set
   gets its consistency.
2. **Symbol table plus recognition cues.** The symbol table (hue, value, silhouette) as for any
   slot, and for each symbol three to five cues that make it read as that thing (alarm clock: two
   bells, dial, hands, feet). Write them down before modelling and check them at phone cell size.
3. **One script per symbol on a shared kit.** Clean primitives with bevels, subdivision and smooth
   normals; tubes along a path, lathes, extruded type. Sizes are normalised per tier so every high
   symbol fills its cell alike.
4. **Render the set with one command.** A still at 4× the shipped size, cropped to its alpha with a
   margin and downsampled (Lanczos); a spin-blur variant; animation frames.
5. **Check the set** with the readability check (see "Checking work") before anything is shown.
6. **Animation.** Blender renders exact frames: no video model, no keying, the same light on every
   frame. A win act that moves parts (bells shaking, hands turning, a hop) is keyed in the script
   and packed like a sheet animation (skill anim-sequence). A whole-picture move (grow, turn)
   stays in code (skill anim-code).
7. **Into the game**, the Kilara Studio symbols view, then a blind review.

## Lessons

- The H3 sock failed three times (it read as a hat, then as a boxing glove) because its cues (a
  flat cross-section, an L silhouette, heel and toe patches, a ribbed cuff) were not listed first.
  The sock was dropped ("buat tanpa kaos kaki saja").
- A flat no-outline render (toon bands from light passes) was weaker than the stylized 3D render:
  cloth shading went blotchy and the shape lost its edge without a line.
- Without an outline a light object on a light cell loses its edge at phone size; check it on the
  real board.

## Still to build

The shared kit and studio template (planned in `tools/blender`, from the H3 scripts `build.py` and
`crop.py`), a shared readability sheet tool, and an `art-blender` skill.

## Where files go

A game's studio and symbol scripts: the workspace's `output/<game>/blender`. Renders and review
sheets stay there; only the shipped files go in `apps/<game>/static/assets`.
