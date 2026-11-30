# Floppy Rabbit: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-11-28: the concept was reworked as **Flop Wild** (5×4 board, 1,024 ways). Its math
design sheet is `math-sdk/games/floppy_rabbit/MATH.md`; it waits for the user's approval, and no
SDK build has been done yet. The grey box in `apps/floppy-rabbit` still plays the old Hop & Flop math (7×7,
footprints) and says nothing about the look. The colour direction was picked from an SVG
mock-up: the Design canvas "Floppy Rabbit, arah art SVG"
(https://claude.ai/artifact/Tm8VNfMYf3Fv6q8S1zqSUn), whose source is kept in
`output/floppy-rabbit/svg-direction/canvas/` (gitignored, so the palette is copied below). Lines
marked **decided** are the user's; lines marked **proposed** are the lead's and wait for the user.

## Theme

A lazy, woolly lop-eared rabbit in a meadow. In the base game it is midday and the rabbit lands
on the board, then flops over on its side across two or three cells. In Flop Time (free spins)
the same meadow has turned to late afternoon: nap time, and every rabbit that lies down stays
asleep for the rest of the feature.

- **Decided** (user, 2026-11-16): the mascot is an American Fuzzy Lop rabbit, not a capybara.
- **Decided** (user, 2026-11-23): the name is Floppy Rabbit (math and RGS id `floppy_rabbit`,
  app folder `apps/floppy-rabbit`). Feature and mode names stay English in every language.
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
- **Symbols** (drawn in the SVG mock): high H1 carrot, H2 apple, H3 clover, H4 dandelion; low L1
  watering can, L2 flower pot, L3 trowel, L4 seed packet. Scatter: a pillow with a crescent moon.
  Wild: the rabbit, in three poses: landed (1 cell), Flop (2 cells), Big Flop (3 cells). No eggs
  or anything Easter.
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

### Palette

Proposed values from the SVG mock. The art is not final; these are the starting values for it.

Symbols and rabbit, both modes (from B):

| Part | Colour | Shadow |
| --- | --- | --- |
| Outline (symbols, rabbit, logo) | `#1f2a44` | |
| Rabbit fur | `#cf9460` | `#ab7442` |
| Rabbit ear, nose | `#b9804d`, `#6f4426` | |
| Carrot | `#ff8a2a` | `#e0661a` |
| Leaves | `#55b940` | `#3e9a2f` |
| Apple | `#ef3e3e` | `#c82b2f` |
| Clover | `#32b56c` | `#239356` |
| Dandelion | `#ffd400` | `#f0b000` |
| Watering can | `#3b82f6` | `#2a62c8` |
| Flower pot, soil | `#e2723f`, soil `#5a3a26` | `#c05631` |
| Trowel blade, handle | `#c0c9d1`, `#c98b55` | `#9aa5ae`, `#a56c3c` |
| Seed packet, its picture | `#ffffff`, `#bfe7fb` | `#dfe6ee` |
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

**Proposed.** Everything is flat vector, so it can be drawn by code or as SVG and animated with a
light skeleton: the reel symbols, the rabbit's poses (landed, Flop, Big Flop, asleep), the two
backgrounds in wide and tall, the board and panels. Whether the final art stays code-drawn or is
redrawn by hand from the SVG mock is still open. Sound from the sound model.

## Motion

To be written as each layer is shown to the user. Fixed from the start:

- A Flop must read without words: the rabbit lands in one cell, wobbles, then falls onto its side
  across two or three cells and goes still. In Flop Time it closes its eyes and stays.
- Reel symbols are solid objects (studio rule): no squash or stretch on symbols. The rabbit is a
  character, not a symbol, and may squash on landing.

## Sound

**Proposed.** Slow music with light percussion and grass; a landing is one soft note, a flop one
soft thud and then a long falling note; Flop Time is the same tune, slower and warmer.
