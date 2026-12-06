# Art path: cartoon from an image model

Flat cartoon art made with an image model: one even outline, flat fills, one shadow tone. Built
for Floppy Lop (`apps/floppy-lop`), whose `docs/style.md` holds the worked example. The stages,
the checks and the rules every path shares are in [`game-workflow.md`](game-workflow.md); this file
says how the art itself is made on this path.

**Gives:** detail and charm code cannot draw, a character with a face, fast first drawings.
**Costs:** every drawing after the first must be kept the same drawing (place, line, colours), and
that takes checking; a new pose is an art decision for the user.

## What is made how

| Thing                 | How                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| Reel symbols          | Generated from the symbol table; each moving part its own layer; one Rigby2D rig per symbol           |
| Character             | One approved master drawing; rigs for motion inside a pose, one sprite sheet for a change of pose     |
| Background            | Generated in the symbols' line style, calmer than the symbols, split into layers; moving parts rigged |
| Board, frames, panels | Generated or code, in the same line style                                                             |
| Effects and particles | Code (skill anim-code): feathers, dimming, win lines, count-up                                        |
| Game font (amounts)   | Its own digits, chosen per game; HUD and menus keep the UI font                                       |
| Logo, HUD, menus      | Code                                                                                                  |

## Steps

1. **Style block in `style.md`** before any prompt: outline colour and weight, fills, the one
   shadow rule, light from the upper left, the palette with hex values, the symbol table (hue,
   value, silhouette) and the character's fixed features. Prompts take their words from it.
2. **Plan the motion before the first drawing** (skill kilara-anim). A part that will move (a
   pupil, a button, a hammer) is asked for as "one clean separate shape" in the first prompt.
3. **First drawings from words, two or three candidates each; the user picks.** The model is
   GPT Image 2.6 Sunburst on OpenRouter (skill anim-art, which holds the prompt templates and the
   fixed wording). Every image after an approved one is an edit of it, with it attached.
4. **Layers by remove-only edits**, one part per edit; the part is what the two drawings differ by,
   so nothing shifts. Check each with `art edit` and every set with `art stack`.
5. **Character poses:** a new pose needs an approved reason and a reference (the user's picture or
   approved art). Check it against the master with `tools/rigby/consistency.py`.
6. **Animation** (skill kilara-anim decides the kind):
   - motion inside one pose: Rigby2D rig (skill anim-rigby, `tools/rigby`)
   - a change of pose: a 30 fps sprite sheet from an image-to-video model run between two of our
     own drawings on flat green, keyed and packed (skill anim-sequence); at most one per game
   - a whole picture moving, particles, light: code (skill anim-code)
7. **Fit the set together.** Lines must match across symbols, character and background (Floppy
   Lop's rabbit got a bolder pen by code, `final/bold.py`, to sit with the symbols).
8. **Readability check** of the whole set (see "Checking work") before the user sees it.

## Lessons

- A symbol must read as its thing: the clock's sock and the book were drawn again so the sock
  showed cuff, stripes, heel and toe and the book a spine, page block and label.
- Two invented character poses were rejected hard; poses come from a reference.
- Never draw glow, floor shadows, dust or motion lines into art that will move; code adds them.
- Text is never generated into art.

## Where files go

Prompts, candidates and checks: the workspace's `output/<game>/art/<thing>/`. Chosen drawings,
layer scripts, rigs (`rig/<name>/`: layers, `rig.py`, `anim.py`) and sheets: `output/<game>/final`
and `output/<game>/rig`. Only the shipped files go in `apps/<game>/static/assets` (`rig/`,
`sheet/`, `svg/`).
