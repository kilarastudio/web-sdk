# Floppy Lop: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-11-28: the concept was reworked as **Flop Wild** (5×4 board, 1,024 ways). Its math
design sheet is `math-sdk/games/floppy_lop/MATH.md`; it waits for the user's approval, and no
SDK build has been done yet. The grey box in `apps/floppy-lop` still plays the old Hop & Flop math (7×7,
footprints) and says nothing about the look. The colour direction was picked from an SVG
mock-up: the Design canvas "Floppy Lop, arah art SVG"
(https://claude.ai/artifact/Tm8VNfMYf3Fv6q8S1zqSUn), whose source is kept in
`output/floppy-lop/svg-direction/canvas/` (gitignored, so the palette is copied below). Lines
marked **decided** are the user's; lines marked **proposed** are the lead's and wait for the user.

## Theme

A lazy, woolly lop-eared rabbit in a meadow. In the base game it is midday and the rabbit lands
on the board, then flops over on its side across two or three cells. In Flop Time (free spins)
the same meadow has turned to late afternoon: nap time, and every rabbit that lies down stays
asleep for the rest of the feature.

- **Decided** (user, 2026-11-16): the mascot is an American Fuzzy Lop rabbit, not a capybara.
- **Decided** (user, 2026-12-01): the name is Floppy Lop (math and RGS id `floppy_lop`,
  app folder `apps/floppy-lop`); it was Floppy Rabbit from 2026-11-23 until then. Feature and
  mode names stay English in every language.
- **Decided** (user, 2026-11-28): no character beside the board. The rabbit stays as the mascot
  on the board, as the wild ("tanpa karakter di samping maksudnya, tetap ada maskot kelinci fuzzy
  lop"), and the art budget goes to the symbols and the background. The art must stay light to
  make: flat cartoon and light skeleton animation.
- **Decided** (user, 2026-11-28): the mechanic is Flop Wild (replaces Hop & Flop).
- **Decided** (user, 2026-11-28): base game in direction **B · Padang**, Flop Time in direction
  **A · Sore** ("B untuk base, A untuk Flop Time").
- **Proposed:** one set of symbols and one rabbit for both modes, in B's colours. In Flop Time
  only the world changes to A: sky, hills, grass, tree, stone, board panel and cells. A player
  then sees the time of day change, not a different game, and the art is made once.

## Look

- **Decided** (user, 2026-11-23): flat cartoon. Big simple shapes, one thick dark outline of even
  weight, flat block colours with one shadow tone per shape. No gradients, no textures, no
  highlights. Not pixel art (`reports/Riset pixel art di Engine 2026-11-16.md`).
- **Light** from the upper left on symbols and the rabbit: the shadow tone sits on the right and
  below. The mock's sun is on the right; the final background moves it to the upper left.
- **The mascot is an adult.** Heavy body, wool in a few large clumps, long lop ears hanging past
  the cheeks, half-closed eyes, a flat bored face. Dry adult humour. Engine bans child-like
  characters, and a small fluffy rabbit is close to nursery and Easter imagery, so never: big
  round eyes, blush marks, bows, eggs, pastel nursery colours, baby proportions.
- **It must read as a rabbit at a glance**, not a sheep or a cloud. Lying down it read as a sheep
  until the head grew, the lop ear got long, the long hind feet and the cotton tail showed, and
  the wool marks became short tildes (arcs looked like smiling eyes). Keep those.
- **Decided** (user, 2026-12-01): the rabbit must look like a real fuzzy lop and be cuter. The
  user said the chestnut mock rabbit was "kurang lucu, tidak seperti fuzzy lop" and gave a photo
  as the reference. Since then the rabbit is:
  - cream wool, with grey-brown points on the lop ears and a light tint on the muzzle
  - a round, soft, heavy body with a fuzzy edge and no neck
  - a big round head framed by both lop ears hanging past the cheeks
  - a calm dark eye with one small catchlight

  The adult rule above still holds, except the old "flat bored face": the face is now calm
  rather than bored. Still never: blush, oversized eyes, baby proportions.
- **Decided** (user, 2026-12-01, "kunci konsep A sebagai keputusan"): the symbols are the
  **Nap Kit** set in [Symbols](#symbols) below. It replaces the SVG mock's carrot, apple, clover,
  dandelion and garden tools, which read as an Easter garden and showed no tier. Scatter: a
  pillow with a crescent moon. Wild: the rabbit, in three poses: landed (1 cell), Flop (2 cells),
  Big Flop (3 cells). No eggs, carrots or anything Easter.
- **Board:** square cells on a translucent panel, two alternating cell tones. A scatter cell has
  its own light tone. A cell under a rabbit is the wild cell; in Flop Time it is pale blue, like
  a blanket, so the sleeping rabbits stand out and read as staying (A's own olive made them
  muddy).
- **Win highlight:** a Kilau gold ring (`#ffc53d`) with a thin outline-coloured line inside it.
  Gold alone was too weak on the light cells.
- **HUD** is the shared Kilara HUD. Gold only for wins and buying (win amounts, the Fluffle
  multiplier, the Buy Bonus edge). Buy Bonus is square. On phones there is no dock and the HUD
  stands on a dark scrim.
- **No sparkles and no gems as decoration**, as in every Kilara game.

### Symbols

**Decided** (user, 2026-12-01): concept A, "Nap Kit". The rabbit is a professional napper who
has brought its gear to the meadow, and every time it flops onto its pillow a button pops off.
The highs are its nap gear, each with one dry joke. The pillow is the scatter. The rabbit stays
the only face on the board.

**Decided** (user, 2026-12-01, "JQK tapi punya identitas, karena banyak game top leaderboard
engine yang pakai JQK juga"): the lows are the royals **A K Q J** (L1 A down to L4 J, following
the pay table) instead of the four buttons first drawn. The buttons live on as the identity: each
letter is cut from thick felt, with a cream running stitch down the middle of every stroke and one
small button sewn on (the buttons that pop off the pillow when the rabbit flops).

The objects, the tier rules and the silhouettes are decided. The colours below are the lead's
starting values, picked so that each symbol's lightness (L*) differs in grayscale. They stay
**proposed** until the set passes the readability check in `docs/kilara/style-kilara.md`.

How a tier reads without the pay table:

| | Low | High | Special |
| --- | --- | --- | --- |
| Size in the cell | about 65%, with air around it | about 90%, fills the cell | breaks the cell: the rabbit spans 1–3 cells, the pillow overlaps the cell edge a little |
| Colour | two colours, plain | three or more colours, may carry a pattern (stripes) | the brightest: the pillow is the only pure white, the rabbit the only fur |
| Content | one family (felt royals A K Q J), each its own letter | different objects, each with one joke | the only face |
| Win motion | grows a little and back | one short motion that plays the joke | character animation |

| Id | Object | Hue | Fill / shadow | L* | Silhouette | Joke and win motion |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | Folding deck chair | red | `#d93339` / `#b0242c`, cream stripes `#fff1d6`, frame `#9a6a44` | 49 | side-on zig-zag, the tallest high | folds halfway and opens again |
| H2 | Sleep mask with wide-awake eyes printed on it | deep violet | `#5a3fb0` / `#45308c`, printed eyes `#fff1d6` | 36 | wide horizontal band with a strap loop | the printed eyes blink once |
| H3 | Alarm clock gagged with a sock | teal | `#1fb5a6` / `#158f83`, sock cream with an outline-coloured stripe | 67 | round body, two bells on top, two feet | the hammer shakes; the ring comes out muffled |
| H4 | Book lying face down | lemon yellow | `#ffe03d` / `#d9c72a`, pages `#fff1d6`, small red bookmark | 89 | tent or roof triangle | one page lifts and drops back; the bookmark is still at page 2 |
| L1 | Felt A with a sewn button on the bar | orange | `#f5821f` / `#d0661a` | 66 | A | grows a little |
| L2 | Felt K, button at the joint | pink | `#e8559a` / `#c63f7f` | 58 | K | grows a little |
| L3 | Felt Q, button on top | blue | `#2d63d8` / `#2149ac` | 45 | Q | grows a little |
| L4 | Felt J, button at the top | silver grey | `#b9c1c9` / `#939ca6` | 78 | J | grows a little |
| S | Pillow with a crescent moon, tufted | white | see Palette | 100 | soft, puffy square, a little larger than the cell | — |
| W | The rabbit (fuzzy lop) | cream wool, grey-brown points | see Palette | — | 1, 2 or 3 cells | landing, Flop, Big Flop |

- The felt letters are drawn as thick strokes by code (no font: SVG in the game cannot load one,
  and system fonts are not licensed for this), so they stay free to use.
- Kept off the paying symbols: pure white (pillow only), the win gold `#ffc53d` and anything
  amber (H4's shadow leans olive, not gold), the rabbit's chestnut and the meadow green as a
  main fill.
- Win motions move rigid parts only (a chair leg turning, a page lifting). The symbols never
  squash or stretch.
- Pairs to check first: H1 red against H3 teal in grayscale; H2 violet against L3 blue (Q) under
  protanopia; L1 orange against H4 yellow under
  deuteranopia; the pillow's amber stripe `#f5b83d` against the win gold; H4 (L* 89) on the
  Flop Time cells (L* 92), where only the outline holds it.

### Background

**Decided** (user, 2026-12-01, "kunci opsi 1"): **Hammock Kosong**, chosen over a burrow with a
mailbox of unopened bills, and over an empty hill with a rabbit-shaped cloud. One big old shade
tree with an empty rope hammock that still sags where the rabbit lay: the rabbit has left its
hammock to flop on the player's reels. The concept images are in
`output/floppy-lop/bg-concept` (stake-engine workspace, gitignored): `sheet-o1.png`, made with
GPT Image 2.6 and laid under a 5×4 board and the real Kilara HUD captured from Pratala. They show
the composition and the time-of-day change. They are not the final art.

- **One place, two times of day.** Base game is midday in B · Padang, Flop Time the same spot in
  the late afternoon in A · Sore. The tree, hammock, post and hills do not move between them; only
  light and colour change. The transition into Flop Time is that change played as a short time
  lapse.
- **Desktop and tablet:** the tree stands at the right edge, partly cut off, its crown in the top
  right corner. The hammock hangs from its lowest branch to a short wooden post, entirely in the
  strip right of the board (about 79–97% of the width), so the board never covers the dent. The
  upper left is open sky with the sun. The horizon is low behind the board.
- **Phone:** the crown fills the top right corner above the board, and the trunk runs down the
  right edge. The hammock hangs in the band between the board and the controls (about 61–76% of
  the height), clear of the spin row.
- **Base game motion:** clouds drift slowly, the hammock sways a little, the grass tufts sway.
- **Flop Time:**
  - The sun sits low on the left above the hills, shadows run long to the right, and the hammock
    hangs still.
  - A thin crescent moon, the pillow's moon, stands in the sky. It must sit where the board
    does not cover it on every layout. In the concept images it fell behind the board on desktop.
  - Every free spin the sky deepens one step and the moon climbs a little, so the sky counts the
    spins.
  - On a retrigger (+5 spins) the sun climbs back a little: "five more minutes", the snooze joke
    that matches the alarm clock symbol (H3).
- **Never in the background:**
  - any reel symbol's object (deck chair, sleep mask, alarm clock, book, letters, pillow)
  - other animals or people
  - light specks or fireflies
  - eggs or carrots
  - signs with text
- **Quieter than the symbols:** the concept images' midday sky and grass are still too bright and
  saturated. Lower saturation and contrast when the symbols go onto the board, and check the
  symbol set on this background (grayscale, spin blur, colour blindness) before either is locked.
- Not included: the mailbox of bills from the burrow option. The user did not take it as an extra.

### Palette

Proposed values from the SVG mock. The art is not final; these are the starting values for it.

Symbols and rabbit, both modes (from B):

| Part | Colour | Shadow |
| --- | --- | --- |
| Outline (symbols, rabbit, logo) | `#1f2a44` | |
| Rabbit wool (since 2026-12-01, after the user's photo) | `#f3e8d6` | `#dccab0` |
| Rabbit points: ears, muzzle | `#a28d7a`, `#ddcab4` | `#836e5c` |
| Paying symbols | see [Symbols](#symbols) | |
| Pillow, stripe, moon | `#ffffff`, `#f5b83d`, `#3b82f6` | `#dbe5ee` |
| Logo letters | `#ffffff`, `#ff8a2a` | |

World:

| Part | Base game (B · Padang) | Flop Time (A · Sore) |
| --- | --- | --- |
| World outline | `#1f2a44` | `#3a2418` |
| Sky, lower sky | `#7cc8f4`, `#bfe7fb` | `#f0a85a`, `#f7c886` |
| Sun, clouds | `#fff6c4`, `#ffffff` | `#fff0c8`, `#fbdcaa` |
| Far hills, shadow, near hills | `#9bd47f`, `#82bf69`, `#6cbb5c` | `#b3a552`, `#9a8e45`, `#86903c` |
| Grass, shadow, tufts | `#86cf5d`, `#6ab649`, `#4e9a3a` | `#e7c35b`, `#cfa944`, `#b48c33` |
| Tree, shadow | `#3f9f50`, `#2f8340` | `#748236`, `#5d6a2b` |
| Trunk, shadow | `#7c5236`, `#5f3c26` | `#7a4a2c`, `#5f3820` |
| Stone, shadow | `#d8cfbf`, `#b8ad9a` | `#c8724a`, `#a65a39` |
| Board panel | `rgba(31,42,68,0.45)` | `rgba(58,36,24,0.55)` |
| Cells | `#f5fbef`, `#e7f4dd` | `#f7e6bf`, `#f1dcaa` |
| Scatter cell | `#fffbe0` | `#fff3d6` |
| Wild cell (under a rabbit) | `#ffe08a` | `#cfe0ea` |

## What is drawn by code and what is generated

**SVG guide art (2026-12-01).** The user asked for a playable version with SVG assets, "sebagai
panduan nanti sebelum pakai art asli": a guide to play and judge before the real art is made.

All of it is in `static/assets/svg`, made by `scripts/art` (run from the app folder):

| Asset | How it is made |
| --- | --- |
| Reel symbols and pillow | Code-drawn by `symbols.py` from the Symbols table. |
| Background | Code-drawn by `background.py`: option 1 in layers, in wide and tall, for base and Flop Time, plus `bg/layout.json` for the sprite positions. |
| Rabbit poses | Generated with GPT Image 2.6 after the user's photo, then vectorised with vtracer by `vectorize_rabbit.py`. A code-drawn rabbit did not read as a cute fuzzy lop. The sources and prompts are in `output/floppy-lop/svg-game/rabbit`. |

Two scripts render check pages:

- `check_sheet.py`: the symbols at phone cell size, plain, in grayscale, with spin blur, and
  under deuteranopia and protanopia.
- `preview_scene.py`: the four screens with the board and the real HUD.

Commands:

- Symbols and background: `python3 scripts/art/make_art.py`
- Rabbit: `uv run --no-project --with vtracer --with pillow python scripts/art/vectorize_rabbit.py <rabbit source folder>`

The final art is still open: these files may be redrawn by hand or replaced. Whatever replaces
them keeps the file names, the viewBoxes and the layout keys, so the game code stays as it is.
Sound comes from the sound model.

## Motion

To be written as each layer is shown to the user. Fixed from the start:

- A Flop must read without words: the rabbit lands in one cell, wobbles, then falls onto its side
  across two or three cells and goes still. In Flop Time it closes its eyes and stays.
- Reel symbols are solid objects (studio rule): no squash or stretch on symbols. The rabbit is a
  character, not a symbol, and may squash on landing.

## Sound

**Proposed.** Slow music with light percussion and grass; a landing is one soft note, a flop one
soft thud and then a long falling note; Flop Time is the same tune, slower and warmer.
