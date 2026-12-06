# Art path: pixel art

Pixel art on a fixed palette and grid, mostly drawn by code. Built for Pratala (`apps/pratala`),
whose `docs/style.md` holds the worked example. The stages, the checks and the rules every path
shares are in [`game-workflow.md`](game-workflow.md); this file says how the art itself is made on
this path.

**Status:** not the default for new games. On 4 December 2026 the user said the target is no
longer pixel art. On Engine few pixel games rank and pixel titles sold far less than cartoon ones
(a market study of 16 November 2026), though reviewers do not mark pixel art down. Use it only
when the user picks it for a game.

**Gives:** exact, cheap-to-change art that code animates freely; a strong, consistent look.
**Costs:** detail is limited by the grid; generated pictures must be forced onto the palette and
grid.

## What is made how

| Thing                                  | How                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------- |
| Reel symbols, board, panels, particles | Drawn by code in `apps/<game>/src/pixel`                                  |
| Logo                                   | Drawn by code on the art-pixel grid                                       |
| Backgrounds, a character's frames      | Generated, then locked to the palette and grid (`tools/play/pixelize.py`) |
| Game font                              | Its own bitmap fonts in an atlas; HUD and menus keep the UI font          |
| Flames, smoke                          | Simulated in code (Pratala's torch flames are a heat simulation)          |
| Mode pictures                          | Built by code from the game's own reel art                                |

## Steps

1. **Lock the grid in `style.md`:** one palette file (`apps/<game>/art/palette.txt`, Pratala uses
   Endesga 64; nothing outside it), the density (Pratala: one art pixel is 2.5 game units, a reel
   cell is 40 art pixels), the light direction and the outline (one dark pixel round symbols).
2. **Draw by code.** `src/pixel` has palette, canvas, shapes, drawings and textures, with no DOM or
   Pixi dependency, so `node scripts/pixel-preview.ts` renders review sheets without a browser.
   Draw, render the sheet, look at it, repeat.
3. **Generated pictures:** generate a key image first and get it approved; make everything else
   from it with region-locked edits, so only the part that should change can change. Then lock
   it to the palette and grid with `tools/play/pixelize.py`. Check each frame against the key:
   parts that should not move must be pixel-identical; open the frames enlarged and look.
4. **Animation** is code: poses as functions of time, sampled on the grid (skill anim-code).
   Textures are made four screen-texture pixels to an art pixel and sampled linearly.

## Lessons

- At this size a round dot of about one pixel radius and a small diamond both draw as a plus,
  which reads as the banned sparkle: tiny jewels and ember cores are square blocks with the
  highlight in one corner.
- A pixel logo is drawn, not typed: Pratala's came from real pixel-art logos, with one pen angle
  for every cut. Plain vector capitals read as a "paragraph header".
- The 3D detour of 17 November 2026 (Blender models made into pixel art) failed on model quality;
  see [`art-3d.md`](art-3d.md) for the path that came out of it.
