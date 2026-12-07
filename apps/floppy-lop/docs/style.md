# Floppy Lop: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-12-02: the reel symbols and the rabbit have their final art and animations (see
[Art and animation](#art-and-animation-2026-12-02)), and so has the background.

Status 2026-12-02: the mechanic was redesigned as **numbered rabbits** on a 5×5 board with 15
lines (user: the game did not feel exciting enough, no multiplier, board too small). The rabbit
still flops sideways into a 2- or 3-cell wild; it now carries a number that multiplies every
line win through it, and in Flop Time a new sleeper doubles the numbers of the rabbits already
asleep (Fluffle). Math and rules: `math-sdk/games/floppy_lop/MATH.md` and `readme.txt`. Text below
that speaks of 5×4, ways or a Fluffle badge describes the earlier design.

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
- **Board:** since 2026-12-07 the rabbit's bed, a painted wooden frame round a tufted quilt; see
  [The board is a bed](#the-board-is-a-bed). What follows is the board until then, kept for its
  reasons (the win mark lies behind the symbol, the pillow's patch is larger than its cell).
- **Board until 2026-12-07: a hand-sewn quilt** (user, 2026-12-02: "A", chosen over a wooden
  frame lashed with rope and a flat sticker sheet). Drawn by code, so it is sharp at any size:
  - Square cloth patches in two alternating tones, seams with a cream running stitch between
    them, a folded border with the same stitch and the world's outline. Flop Time has its own
    tones (Palette). A cell under a rabbit is the wild cell; in Flop Time it is pale blue, like
    a blanket.
  - **Winning cell:** sewn round with thick gold stitches, each on an outline-coloured stitch
    (gold alone was too weak on light cloth). They are sewn in order from the top left corner
    clockwise over the first 0.3 of the win, then stay. They lie **behind** the symbol (user,
    2026-12-02: "symbol harus di depan penanda sel menang"); on a rabbit's cell they lie on its
    blanket, under the rabbit.
  - **Landed pillow:** a night-blue patch (`#27407e`) with cream stitches grows from the cell's
    middle in 260 ms. It reaches 16 units past the cell on every side, because the pillow is
    larger than its cell and would hide a patch of the cell's own size.
  - **Anticipation:** the awaited column turns night blue from the top down (320 ms, back in
    220 ms) and pillow feathers drift down it over the spinning symbols: seven per column,
    seeded, each with its own speed and sway, none under reduced motion.
  - Code: `components/Board.svelte`, `components/LaneFeathers.svelte`, `game/quilt.ts`
    (stitches), `game/marks.svelte.ts` (pillow and lane marks).
  - Not judged yet: how it feels in play, and readability of blue symbols (Q, the mask) on the
    night-blue lane while it spins.
- **HUD** is the shared Kilara HUD. Gold only for wins and buying (win amounts, the Fluffle
  multiplier, the Buy Bonus edge). Buy Bonus is square. On phones there is no dock and the HUD
  stands on a dark scrim.
- **No sparkles and no gems as decoration**, as in every Kilara game.

### Crest (2026-12-05)

With no character beside the board the screen felt empty (user, 2026-12-05), so the open sky
holds one thing that changes every spin: the game's title with a row of three pillows under it.

- Each pillow that lands on the board fills one of the three; three start Flop Time, and the line
  under the row ("FLOP TIME") turns gold. A fourth and fifth pillow join the row. In Flop Time
  the row counts towards more spins and the line counts the free spins.
- The pillows lie loose, with no frame (user: boxes were "terlalu kaku dan static"). An empty
  place is the pillow's outline sewn into the sky with a running stitch; a landed one is the
  pillow's rig, which thumps down and breathes. The row is a loose fan and bobs a little.
- It stands above the board on phones and left of it, under the sun and above the hammock, on
  wide screens; it goes away and comes back with the board.
- Code: `components/Crest.svelte`.
- Not judged yet: on a phone; the title over the cloud and, in Flop Time, close to the moon.

### Rabbit numbers (2026-12-02)

- The number stands over the rabbit as letters only, no plate (user: "tanpa frame kotak"): cream
  (`0xfff8e3`), weight 800, with a navy outline, like the win amount. Over the middle of a lying
  rabbit; in the top corner of a sitting one.
- It appears once the rabbit has fallen, swells once when it doubles, and turns Kilau gold while a
  win runs through that rabbit (gold stays for wins only).
- A rabbit a win ran through is sewn round as one patch over all its cells, not one per cell
  (user, 2026-12-02).
- The Fluffle badge beside the board is gone: the multiplier lives on each rabbit.
- Code: `components/RabbitView.svelte` (the number), `game/rabbits.svelte.ts` (`setNumbers`,
  `winNumbers`), `components/Board.svelte` (`drawRings`).
- Not judged yet: contrast of the cream number on the cream coat on a phone; a Big Flop's enlarged
  rabbit overlapping the row above on the 5×5 board.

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

|                  | Low                                                   | High                                                 | Special                                                                                 |
| ---------------- | ----------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Size in the cell | about 65%, with air around it                         | about 90%, fills the cell                            | breaks the cell: the rabbit spans 1–3 cells, the pillow overlaps the cell edge a little |
| Colour           | two colours, plain                                    | three or more colours, may carry a pattern (stripes) | the brightest: the pillow is the only pure white, the rabbit the only fur               |
| Content          | one family (felt royals A K Q J), each its own letter | different objects, each with one joke                | the only face                                                                           |
| Win motion       | grows a little and back                               | one short motion that plays the joke                 | character animation                                                                     |

| Id  | Object                                        | Hue                           | Fill / shadow                                                     | L*  | Silhouette                                        | Joke and win motion                                            |
| --- | --------------------------------------------- | ----------------------------- | ----------------------------------------------------------------- | --- | ------------------------------------------------- | -------------------------------------------------------------- |
| H1  | Folding deck chair                            | red                           | `#d93339` / `#b0242c`, cream stripes `#fff1d6`, frame `#9a6a44`   | 49  | side-on zig-zag, the tallest high                 | folds halfway and opens again                                  |
| H2  | Sleep mask with wide-awake eyes printed on it | deep violet                   | `#5a3fb0` / `#45308c`, printed eyes `#fff1d6`                     | 36  | wide horizontal band with a strap loop            | the printed eyes blink once                                    |
| H3  | Alarm clock gagged with a sock                | teal                          | `#1fb5a6` / `#158f83`, sock cream with an outline-coloured stripe | 67  | round body, two bells on top, two feet            | the hammer shakes; the ring comes out muffled                  |
| H4  | Book lying face down                          | lemon yellow                  | `#ffe03d` / `#d9c72a`, pages `#fff1d6`, small red bookmark        | 89  | tent or roof triangle                             | one page lifts and drops back; the bookmark is still at page 2 |
| L1  | Felt A with a sewn button on the bar          | orange                        | `#f5821f` / `#d0661a`                                             | 66  | A                                                 | grows a little                                                 |
| L2  | Felt K, button at the joint                   | pink                          | `#e8559a` / `#c63f7f`                                             | 58  | K                                                 | grows a little                                                 |
| L3  | Felt Q, button on top                         | blue                          | `#2d63d8` / `#2149ac`                                             | 45  | Q                                                 | grows a little                                                 |
| L4  | Felt J, button at the top                     | silver grey                   | `#b9c1c9` / `#939ca6`                                             | 78  | J                                                 | grows a little                                                 |
| S   | Pillow with a crescent moon, tufted           | white                         | see Palette                                                       | 100 | soft, puffy square, a little larger than the cell | —                                                              |
| W   | The rabbit (fuzzy lop)                        | cream wool, grey-brown points | see Palette                                                       | —   | 1, 2 or 3 cells                                   | landing, Flop, Big Flop                                        |

- The felt letters are drawn as thick strokes by code (no font: SVG in the game cannot load one,
  and system fonts are not licensed for this), so they stay free to use.
- Kept off the paying symbols: pure white (pillow only), the win gold `#ffc53d` and anything
  amber (H4's shadow leans olive, not gold), the rabbit's chestnut and the meadow green as a
  main fill.
- Win motions move rigid parts only (a chair leg turning, a page lifting). (Since 2026-12-04
  symbols may squash softly; see Motion.)
- Pairs to check first: H1 red against H3 teal in grayscale; H2 violet against L3 blue (Q) under
  protanopia; L1 orange against H4 yellow under
  deuteranopia; the pillow's amber stripe `#f5b83d` against the win gold; H4 (L* 89) on the
  Flop Time cells (L* 92), where only the outline holds it.

### Game font and scatter label (2026-12-04)

The user asked for a custom-designed font in the game and a scatter symbol that carries its own
label. Three lettering directions were shown (`output/floppy-lop/final/font/dir`: A puffy pillow
letters, B chunky bouncy cartoon letters, C woolly letters); the user chose **B for win amounts**
and **C for the scatter label** ("scatter C, angka kemenangan B").

- **Floppy Gold** (win amounts): chunky gold digits with their navy outline, one shadow tone, a
  lighter band and a hard navy drop, all baked into a bitmap font
  (`static/assets/fonts/floppy-gold.fnt` + `.png`, 18 glyphs: digits, `. ,`, `$ € £ ¥`, `x +`).
  Drawn by the image model as one glyph sheet in the style of board B, cut and set on one line by
  `output/floppy-lop/final/font/build_font.py`. Used by `components/GameAmount.svelte` in the spin
  win and the Flop Time total. An amount with any character outside the font (a currency written
  in letters, another script's digits) is drawn whole in the UI font, gold with an outline, so one
  amount is never set in two fonts (`game/gameFont.ts`).
- **Scatter label:** a cream wool plaque with SCATTER in navy woolly capitals across the pillow's
  lower third. It is part of the pillow's layer, so it moves with the pillow in every animation
  (`output/floppy-lop/final/font/scatter_label.py`; the pillow without it is kept as
  `rig/S/layers/pillow.plain.rgba`). SCATTER stays English in every language.
- **Floppy Cream** (win titles): the same lettering in cream, the 18 capitals that BIG, SUPER,
  MEGA, EPIC and MAX WIN and FLOP TIME need (`floppy-cream.fnt`). The win titles are English in
  every language so they can be drawn in it (lead's choice after "lakukan sesuai saranmu"; the
  user has not confirmed it in words). The translated keys are still in the catalogs.
- **Big win scene** (user, 2026-12-04: the win must not be monotonous and should be more
  immersive; the lead's proposal "the deeper the sleep, the bigger the win" was accepted with
  "lakukan sesuai saranmu"). `components/BigWinScene.svelte`, all by code and the lying rabbit's
  rig. Each level adds one thing that happens:
  - BIG: the screen dims by 42%, the title drops in over the board, the amount counts in gold,
    18 feathers burst from the middle;
  - SUPER: the rabbit drops in above the title and falls asleep, everything thumps, the amount
    jumps;
  - MEGA: 26 feathers rain over the whole screen, gusts go through the tree every 2.4 s, and the
    day turns to late afternoon (it turns back when the win ends);
  - a new level's title drops in and knocks the old one off, with a new burst of feathers.
  - EPIC: night falls (the sky deepens, the moon climbs), the rabbit snores (three drawn Z's
    rise from it, 2.6 s apart) and the amount breathes with it;
  - MAX: the hardest thump, a second rain of feathers, and the amount grows by a fifth.
    The rabbit sleeps on the title's letters, so it rests on something (it floated over the
    symbols before). When the win ends the amount flies to the HUD's WIN field (0.32 s).
- **Small win** (`components/SmallWin.svelte`): the gold digits drop in one after another and
  bounce once (40 ms apart, 220 ms each), two feathers puff out of each winning cell (up to
  eight cells, wins of the bet or more), and the amount flies to the WIN field at the end. The
  display is no longer than before.
- **Flop Time intro:** a scene since 2026-12-07, see "Rework after Engine's rejection". (Until
  then: FLOP TIME in Floppy Cream on a dimmed board, the other lines in the UI font.)
- **No backdrop behind the win** (user, 2026-12-04). A night-blue blanket pulled up over the
  board was built first; the user asked "bagaimana kalau background birunya dihilangkan saja" and
  chose the version without it ("iya, pakai ini"): the board stays in view, only dimmed.
- **Flop Time total** uses the same scene with FLOP TIME WON as a headline above it (user:
  "kenapa tidak pakai effect win yang sama dengan win biasa?"); a total under BIG still gets the
  opening feather burst. Its PRESS TO CONTINUE stands on the board's panel near its bottom edge,
  where the HUD cannot cover it (user: "press continue nya ketutup").
- **Preview:** a dev page opened with `&wins=1` shows a button for every kind of win and for the
  Flop Time total at each level (`game/debug.ts`).
- **Stuffing, not feathers** (user, 2026-12-04, on the feather: "aku tidak suka ini. terlalu
  statis, bagaimana kalau dibuat isi bantal? untuk win effect dan scatter"). What flies out of
  pillows and through the wins is now tufts of pillow stuffing: clumps of overlapping white puffs
  with the outline, a shadow tone and short wool marks, in three shapes (`game/feather.ts`). They
  tumble as they fly and puff wider and taller. The pillow's rig throws the same tufts
  (`output/floppy-lop/final/font/pillow_fluff.py`; the layers keep the names `feather_a` to
  `feather_e`). The anticipation lane and the pillows' trigger use them too. Wherever this
  document says "feathers", read tufts.
- **Open:** sound for the scene; none of this has been judged in motion by the user or seen on
  a real phone; the feathers from winning cells and the flight to the WIN field were only seen
  through the preview buttons, not in a played round.
- **Background outline (same day):** the user found the background's outline too thick. Every
  background picture is thinned to 65% of its line width by
  `output/floppy-lop/final/bg/v6/apply.py 0.65` (always from the committed pictures; a first
  version left ragged lines, "terlihat seperti assetsnya pixelated low quality", and was rewritten
  to work at two to three times the size). The far hill's line, which did not join across the
  hammock's left post on wide screens, is repaired in the same step (`v6/hills.py`).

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

#### Background, final art (2026-12-02)

**Superseded on 2026-12-07** by the painted background (see "Background v7, painted" under
"Rework after Engine's rejection"). The place, the two times of day, the way into and out of
Flop Time and the "never in the background" list still hold; the pictures, the layers, the rigs
and the sky described below are no longer in the game.

**Size of the objects (2026-12-03).** The user: "object di background terlalu besar, sehingga
terasa background nya terlalu padat, tidak ada ruang". An open layout with medium objects (tree
about 42% of the screen's height, standing free) was built and shown in the game, and rejected:
"ternyata yang ini terlalu kecil. lebih bagus yang asli. cukup sedikit dikecilkan". What ships
is the first composition with every object about 18% smaller, no chimney, and on phones the
hammock and the door placed below the board (the board covers 25% to 69% of a phone's height).
The user approved this size the same day ("sudah pas").
Everything below describes that composition.

- **Made as before** (`output/floppy-lop/final/bg`; the first, larger pictures are kept in
  `v2-large/`, the rejected open layout in `v3-open/`), with these changes to the pipeline: the
  wide hammock is drawn alone from a close-up crop of the master (`v4/crop`; asked for alone in
  the full picture the model redrew it); the land picture is brought back to the master's
  colours (every edit paled the grass a little); below the line of the hills everything counts
  as land, and anything that runs across more than half the picture is land (in the afternoon
  picture the straw ground is close to the sky's colour).
- **Depth in the sky** (user, 2026-12-03: "aku merasa langit, awan, dan mataharinya terlalu
  flat"; the art's sky was one blue from top to bottom, the sun a plain disc, the clouds' shading
  barely visible). Three things, all in `export_bg.py`:
  - the sky is a designed gradient: day `#5ca8f5` at the top through `#96cdfc` to `#d8eeff` at the
    horizon; afternoon `#e28250` through `#f3ac6c` to `#fbdaa2`. On phones it reaches the
    horizon's colour at a third of the height, since the hills are behind the board;
  - the sun and the three clouds are drawn again with volume in the symbols' cel shading
    (`v5/sprites-day.png`, repainted as `v5/sprites-flop.png`): two shadow tones and a highlight,
    contour lines between the puffs. They take the places and widths of the first ones;
  - soft far clouds behind the drawn ones (one small SVG, no outline, 30% white or pale peach),
    drifting at a third of the near clouds' speed;
    Flat rings of light round the sun were also built and taken out the same day (user: "cincin
    matahari berlebihan, membuat kualitas gambarnya jadi jelek, seperti low quality"): no rings,
    halo or glow round the sun.
    The rest is not yet judged by the user.
- **The way into Flop Time** (the user's idea, 2026-12-03: "dari mode normal, pemain klik lanjut.
  board dan HUD menghilang, animasi matahari turun dan cahaya berubah jadi senja. setelah itu
  board dan HUD muncul lagi"). After the press on the Flop Time screen the board fades away as one
  thing and steps back 4% (0.26 s; the HUD is away already), the sun travels from its midday place
  down to the hills while the picture turns to late afternoon (2 s), then the board and the HUD
  come back (0.32 s) and the sleepers drop in. About 2.6 s, half that in turbo. The sun is one
  sun: both times of day draw it at the same spot, moved by `world.mix` (`sunAt` in
  `Background.svelte`); it rises the same way when Flop Time ends. Code: `freeSpinTrigger` in
  `bookEventHandlerMap.ts`, `hideBoard` / `showBoard` in `board.svelte.ts`. Not yet judged by the
  user.
  - **The way back** is the same in reverse (user, 2026-12-03: "begitu juga animasi balik dari FS
    ke normal"): after the press on the total-win screen the board goes away with its sleepers,
    the sun climbs back to its midday place while the light turns to midday (2 s), then the board
    and the HUD come back; the rabbits are awake by then and leave with the next spin.
  - **Fixed with it:** coming back, the midday picture was put on the stage after the afternoon
    one and covered it at once, so the light jumped to midday instead of turning (it did so
    before this change too, less visibly). The two now have a fixed order.
  - **Lead:** on phones the afternoon sun now rests at the hills too, where the board covers it
    (before, just above the board): with the board away it is watched going down, and during
    Flop Time it has set. The moon and the sky's colour still show the time above the board; the
    sun's step back up on a retrigger is not seen on a phone.
- **Flop Time sun and moon:** the sun sits half behind the hills (on wide screens in the gap
  between the hammock and the board; on phones behind the board); on phones the moon climbs at
  the left, clear of the crown.
- **Sizes:** pictures 587 KB, the four background rigs 737 KB.

- **Wide (desktop, tablet):** the board covers the middle, so the tree with its door stands in
  the right strip and the hammock hangs between two posts in the left strip. (A first wide
  picture had the hammock on the tree; the board hid half of it.)
- **Tall (phone):** crown top right, trunk down the right edge, hammock from the trunk to a post
  under the board, door beside it. A narrow phone cuts both sides of the picture, more on the
  left.
- **Flop Time** is a repaint of the same picture (same shapes, afternoon colours, lit window, a
  crescent moon). The sun is its own layer behind the hills: on wide screens it sits low and
  half hidden by them (user: "senja mataharinya harusnya lebih turun, atau sebagian tertutup
  gunung"). On a phone the hills are behind the board, so there the sun only comes down to just
  above the board.
- **Layers** (`output/floppy-lop/final/bg`, stake-engine workspace):
  - The tree and the hammock are each drawn alone on a transparent canvas by an "only this part"
    edit of the master (`prompts/only-*.txt`). Masks cut from the differences of remove-only
    edits were tried first and left ragged edges and stray bits at this size.
  - The land comes from the master with hammock and tree removed (two remove-only edits). The
    sun, moon and clouds are lifted off its sky; their edge transparency is worked out from the
    sky's known colour, so they stay clean over any sky.
  - The wide day hammock is the afternoon one with its outline turned navy: two edits of the day
    master redrew it elsewhere.
  - `layers.py` splits, `bg_rigs.py` builds the rigs, `export_bg.py` puts everything into the
    game.
- **What moves:**

  | Part              | Motion                                                                                       | How                      |
  | ----------------- | -------------------------------------------------------------------------------------------- | ------------------------ |
  | Clouds            | drift, each at its own speed                                                                 | code                     |
  | Tree crown        | sways with the breeze (7 s loop; 9 s and half as far in Flop Time)                           | rig, `idle` / `calm`     |
  | Hammock           | its belly swings; hangs still in Flop Time                                                   | rig, `idle` / `calm`     |
  | Crown and hammock | a gust shakes them once on a big win (1.1 s)                                                 | rig, `rustle`            |
  | Sun, moon, sky    | Flop Time: sun low, moon climbs and the sky deepens each free spin, sun lifts on a retrigger | code (`world.svelte.ts`) |

- **No chimney** (user, 2026-12-02: "hilangkan saja bagian cerobong asapnya"): the crown had a small
  chimney with smoke puffs; both are removed from the art and the code.
- **Lead decisions the user has not confirmed:** the slipper and the two small stones (not on
  the "never in the background" list, but new); the hammock on two posts in the wide picture;
  the gust on a big win; grass tufts do not sway (they are part of the land layer).
- **Sharpness:** the first pictures were 1536 px on their long side and looked soft in the game
  (user: "gambarnya kurang tajam"). The model returns 3072 px when asked (`size: 3072x1728`), so
  each master was reproduced at that size and the two edits were made again from it. The rigs'
  atlas pages ship as WebP (the atlas file names the `.webp`): 256-colour PNG left blotches on
  the bark and full-colour PNG weighed about 1.8 MB a page.

### Palette

Proposed values from the SVG mock. The art is not final; these are the starting values for it.

Symbols and rabbit, both modes (from B):

| Part                                                   | Colour                          | Shadow    |
| ------------------------------------------------------ | ------------------------------- | --------- |
| Outline (symbols, rabbit, logo)                        | `#1f2a44`                       |           |
| Rabbit wool (since 2026-12-01, after the user's photo) | `#f3e8d6`                       | `#dccab0` |
| Rabbit points: ears, muzzle                            | `#a28d7a`, `#ddcab4`            | `#836e5c` |
| Paying symbols                                         | see [Symbols](#symbols)         |           |
| Pillow, stripe, moon                                   | `#ffffff`, `#f5b83d`, `#3b82f6` | `#dbe5ee` |
| Logo letters                                           | `#ffffff`, `#ff8a2a`            |           |

World:

| Part                          | Base game (B · Padang)          | Flop Time (A · Sore)            |
| ----------------------------- | ------------------------------- | ------------------------------- |
| World outline                 | `#1f2a44`                       | `#3a2418`                       |
| Sky, lower sky                | `#7cc8f4`, `#bfe7fb`            | `#f0a85a`, `#f7c886`            |
| Sun, clouds                   | `#fff6c4`, `#ffffff`            | `#fff0c8`, `#fbdcaa`            |
| Far hills, shadow, near hills | `#9bd47f`, `#82bf69`, `#6cbb5c` | `#b3a552`, `#9a8e45`, `#86903c` |
| Grass, shadow, tufts          | `#86cf5d`, `#6ab649`, `#4e9a3a` | `#e7c35b`, `#cfa944`, `#b48c33` |
| Tree, shadow                  | `#3f9f50`, `#2f8340`            | `#748236`, `#5d6a2b`            |
| Trunk, shadow                 | `#7c5236`, `#5f3c26`            | `#7a4a2c`, `#5f3820`            |
| Stone, shadow                 | `#d8cfbf`, `#b8ad9a`            | `#c8724a`, `#a65a39`            |
| Quilt border, seam, stitch    | `#9ec98a`, `#86b673`, `#fff8e3` | `#c79a55`, `#ad7f3f`, `#fff0cf` |
| Cells (patches)               | `#fbf5e1`, `#ddefd0`            | `#f7e6bf`, `#f1dcaa`            |
| Scatter cell                  | `#fffbe0`                       | `#fff3d6`                       |
| Wild cell (under a rabbit)    | `#ffe08a`                       | `#cfe0ea`                       |

## Art and animation (2026-12-02)

The reel symbols and the rabbit have their final art and animations; the background is still the
SVG guide art. Lines marked **lead** are the lead's decisions; they stand until the user changes
them.

**Second round of animation** (built 2026-12-02 from the list the user agreed, "setuju"; the
briefs are in [animation-brief.md](animation-brief.md)). Not yet judged by the user on a phone.

| Thing                         | Kind       | Where                                                             | Motion                                                                                                                                                               |
| ----------------------------- | ---------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rabbit, awake, a win crosses  | rig        | `rabbit_sit` / `rabbit_lie`: `win`                                | 0.9 s: head up 6% of the body, both ears lift 25° and fall slowly, one blink, the chest swells once; rear and legs still; back to `idle`                             |
| Rabbit, asleep, a win crosses | rig        | `win_sleep`                                                       | 0.9 s: eyes stay closed, one ear lifts 18° and comes down, one deep breath; back to `sleep`                                                                          |
| Number doubles (Fluffle)      | rig + code | `start`; `swapNumber` in `rabbits.svelte.ts`, `RabbitView.svelte` | 0.5 s: the sleeper starts (up 4%, down), ears late; the old number gathers speed upward and fades, the new one comes down and slows into place                       |
| Win order                     | code       | `ringWin`, `winOrder` in `board.svelte.ts`                        | Winning columns start 70 ms apart from the left: stitches, then the symbol's act; a rabbit reacts on its first column's turn, its number turns gold on the last turn |
| Pillow waits                  | rig        | `S`: `wait` (and `rest`)                                          | 1 s loop, swells 5% and back, on every landed pillow while a column is awaited; eases back to rest when the waiting ends                                             |
| Sleeper stirs                 | rig        | `stir`                                                            | When a lane lights in Flop Time: the asleep-win motion at half its size                                                                                              |
| Pillow trigger                | rig + code | `S`: `trigger`; `TriggerFeathers.svelte`                          | 1.4 s: patted three times, each higher (hops 16, 34, 58 px); from 0.65 s five feathers per pillow arc to the middle of the board and sink                            |
| Non-winning symbols           | code       | `win.dim`, `tintOf` in `Board.svelte`                             | To 55% brightness in 120 ms as a win starts, back in 200 ms after the last column's act; rabbits and winners keep their light                                        |
| Idle                          | rig + code | `idle.svelte.ts`, `breeze.svelte.ts`; `idle` on H1–H4             | See "Breeze, idle and soft landing" (2026-12-04), which replaced one symbol every 0.4–0.9 s                                                                          |
| Big win, highs                | rig        | `win_big` on H1–H4                                                | Five in a row, or a line a rabbit multiplied ×10 or more: the same act 1.3× as far, the symbol six points larger; 0.9 s                                              |

**After the user's first look** (2026-12-02, on the preview page: "scatter trigger, scatter win,
potongan kain di kursi kurang rapi, perbesar gerakan big win"):

- **Pillow trigger:** higher pats (hops 24, 48, 80 px) that throw feathers: one on the first pat,
  two on the second, all five on the third; the game's feathers still fly to the middle.
- **Pillow win:** now played when free spins are added in Flop Time (1.1 s; before, no event
  used it). Fluffed twice, two feathers on the first puff and three on the second, flying out of
  the cell.
- **Feathers** are drawn as feathers (quill, vane with a notch, outline), five layers instead of
  three ovals, and fly about 1.5 cells.
- **Chair cloth:** the cloth layer is made whole in `sym_layers.py` (`tidy_cloth`): only cloth
  colours kept, shape closed and smoothed, gaps filled from the nearest cloth, outline redrawn.
- **Big win:** 1.6× as far (book 1.45×, the cloth 1.15× so it does not read as torn) and twelve
  points larger; the mask, whose pupils cannot go farther, tilts 2.4× instead.

**Lead's decisions in this round:**

- Every symbol keeps its full 0.9 s act. The round moves on after 0.9 s as before, so a win is no
  slower; the later columns (up to 0.28 s behind the first) finish their acts while the win
  amount is already showing.
- The pillows that start Flop Time are patted together, without the column sweep.
- A rabbit reacts on the turn of the first column it lies on; only its number waits for the last
  turn.
- With reduced motion: no idle, no trigger feathers, numbers change in place.
- "Grows 12% instead of 6%" is built as six points on top of each act's own growth (the acts
  already grow 10% to 20%).
- The mask's pupils in the big act stop at the edge of the whites (1.2× instead of 1.3×).

How it was checked: `output/floppy-lop/final/brief.py` plays a chosen book through the replay path
and saves a frame sheet, an animated preview or frame gaps; sheets are in `final/brief/` and
`rig/_brief/`. All wins and the trigger hold 60 fps with the CPU slowed 4×.

**How an animation is made** (user, 2026-12-02): skeleton animation (Rigby2D, `tools/rigby`) where
a rig can do it, a sprite sheet where that is better. Motion inside one pose is a rig. A change of
pose is a sheet: the rabbit going from sitting to lying, at 30 frames a second or more ("gerak
rebah, buat lebih halus, minimal animasi spritesheet 30 fps").

**One style for the board** (user, 2026-12-02, picked from a three-row comparison, "B: kelinci
garis tebal"): the rabbit keeps its drawing and gets a bolder pen so it sits with the symbols. Its
silhouette line and inner lines are thickened by code (`final/bold.py`); whiskers, eye and nose
keep their weight. The symbols were not softened.

| What                           | How                                                                                                                                      | Where                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Reel symbols (H1–H4, L1–L4, S) | Generated with GPT Image 2.6 from the Symbols table; each moving part is its own layer (see below); one rig each                         | `static/assets/rig/<ID>.*`, still in `static/assets/svg/symbols/<ID>.svg` |
| Rabbit, sitting (1 cell)       | Rig `rabbit_sit`: `idle`, `land`, `doze`, `sleep`, `win`, `win_sleep`, `stir`, `start`                                                   | `static/assets/rig`                                                       |
| Rabbit, lying                  | Rig `rabbit_lie`: `settle`, `idle`, `doze`, `sleep`, `win`, `win_sleep`, `stir`, `start`. Shown 1.18× over two cells and 1.7× over three | `static/assets/rig`                                                       |
| Sitting → lying                | Sprite sheet, 43 frames at 30 frames a second                                                                                            | `static/assets/sheet/flop.webp`, `flop.json`                              |
| Background                     | Painted pictures (GPT Image 2.6), no outline: a soft plate and sharp tree house, hammock, grass and clouds, bent by code (Background v7) | `static/assets/bg`                                                        |

Sitting rabbit, 2026-12-04 (the user: the strokes round the chin looked wrong, the chest read as a beard and did not join
the body): the head layer is cut along the approved drawing's jaw (`output/floppy-lop/final/rabbit/parts/head_jaw.py`), and
the chest tuft's outline inside the body is a fold in the wool's shadow colour, navy only at the silhouette
(`parts/chest_soft.py`). The flop sheet was made again from that drawing: take `final/flop/soft-2`, clip frames 16 to 58,
same prompt and model (Wan 3.0); the sheet before it is kept in `final/flop/v1`.

**The flop sheet.** Its frames come from an image-to-video model (Wan 3.0 on OpenRouter) that was
given two of our own drawings: the sitting rabbit as the first frame and the lying rabbit as the
last, both on flat green. The 3-second clip is cut to the frames where the rabbit moves, the green
is keyed out, and the frames are packed in one atlas (`final/flop/frames_in.py`, `video.py`,
`sheet.py`). The game plays a sprite sheet; no video file ships, so the 2026-12-01 rule (no video
in the game) holds. A new take costs about $0.30.

**Big Flop** (user, 2026-12-02: "kalau 3 sel, mungkin pakai yang 2 sel tapi diperbesar"): the
three-cell rabbit is the lying rabbit enlarged. The same sheet plays and grows as it falls, held
at the corner where the rabbit sat, so it ends centred on its three cells. The separate long-body
drawing is no longer used.

**Symbol win motions.** Each lasts one second (0.9 s on screen), ends on the pose it started
from, and was planned as parts before cutting: what stays still, what moves and how far, and the
beats. The part that moves is its own layer; a layer is made by a remove-only edit of the chosen
drawing, and the part is what the two drawings differ by, so nothing shifts.

| Symbol        | Layers                                          | Motion                                                                                                                     |
| ------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| H1 chair      | frame, cloth, frame parts in front of the cloth | The frame hops twice and rocks, rigid. The cloth billows out of its sag (cloth is cloth; it is the only thing that bends). |
| H2 mask       | mask, two pupils, two lids                      | The printed eyes look left, look right, then blink once.                                                                   |
| H3 clock      | clock, hammer, ring arcs                        | Three short bursts: the hammer beats, the clock shivers and hops, short arcs either side show the muffled ring.            |
| H4 book       | book (hinged at the spine in the rig)           | It flaps its covers twice like wings and lifts a little; the bookmark trails.                                              |
| L1–L4 letters | letter, button                                  | The letter pops and leans; the button comes off, turns once in the air and lands back.                                     |
| S pillow      | pillow, three feathers                          | `win`: fluffed twice, three feathers fly out and drift away. `land`: a soft thump as its reel stops.                       |

The clock and the book were drawn again on 2026-12-02 so that the sock reads as a sock (cuff,
stripes, heel and toe) and the book as a book (spine with bands, page block, label).

The sources, prompts and build scripts are outside the repo, in the workspace's
`output/floppy-lop`: `final/` (chosen drawings in `pick/`, `sym_layers.py`, `rabbit_layers.py`,
`bold.py`, `flop/`, `export_game.py`, `play.py`) and `rig/<name>/` (one folder per rig: layers,
`rig.py`, `anim.py`). To change an animation: edit that rig's `anim.py`, run `python3
tools/rigby/build.py output/floppy-lop/rig/<name> --view`, then `export_game.py`.

**Lead's decisions:**

- H1 is drawn side-on (the guide art's front view read as a stool).
- The lows are drawn at 62% of the cell and the highs at 92%, so the highs read as worth more.
- A rabbit that falls to the left turns round first with a small hop, then flops. The wild tone
  spreads across a cell together with the body, from the side the rabbit comes from: turned all at
  once it either stands empty first or pops in under the rabbit, and faded in the symbol shows
  through.
- A letter's button stays inside its own cell when it flies off, so it never lands on a
  neighbouring symbol.
- Sleepers that the pillows bring drop in lying down, settle, and then close their eyes.
- A Big Flop is shown 1.7× (a little taller than its row), not 1.8×, so it does not cover the
  row above.

**Not done:** sound is untouched.

## Motion

- A Flop must read without words: the rabbit lands in one cell, then sinks forward onto its
  belly across two or three cells and goes still. In Flop Time it closes its eyes and stays.
- Symbols are soft things here and may squash and stretch (user, 2026-12-04: "tanpa jelly saya
  cabut, karena itu untuk pratala"; the solid-symbol rule is Pratala's). One soft swing, never a
  wobble that goes on. Until that day they were kept solid.

### Breeze, idle and soft landing (2026-12-04)

The user asked for idle and spin to feel sleepy ("mengantuk"), breezy ("sepoi-sepoi") and
satisfying. Built by code, no new art; not yet judged by the user in motion.

- **One breeze** (`game/breeze.svelte.ts`): it swells and dies away once per loop of the tree's
  sway (7 s at midday, 9 s in Flop Time; the tree's rig sets the beat). The clouds drift faster
  while it blows and slower as it dies (0.7 to 1.6 times their speed), anticipation feathers are
  pushed sideways by it, and a spin sends a small puff (1.4 s).
- **Idle** (`game/idle.svelte.ts`): the breeze crosses the board once per loop, a moment before
  the tree's crown leans: column after column from the left (170 ms apart, rows 26 ms apart)
  each symbol leans with it about its foot and swells, 1.5 s from rest to rest, then the board
  lies still. Letters lean 8° and swell 7%, the pillow 5° and 7%, highs 4.5° and 3.5%; each
  wave is 75–100% of that, and 55% in Flop Time. In the stillness one high stirs on its own
  (its rig's `idle`) every 2.6–4.4 s. A spin cuts a wave short in 160 ms.
- **Soft landing** (`landPose` in `game/reels.svelte.ts`): a
  symbol is 8% longer while its column runs. As the column arrives each symbol sinks into the
  quilt: flatter and half as much wider about its foot, deepest at 76% of the slowing-in (when
  the column looks as if it has just arrived; later read as a stop and then a squash), back
  with one soft swing, 340 ms, bottom row first and each row 22 ms later. Nothing is drawn under it: a grey oval, and then a darker cell, both read as a
  dirty flash (two blind reviews) and were taken out.
  Letters give 19%, mask 15%, book 12%, chair 10%, clock 9%. The pillow and the rabbit keep their own landings
  (thump, hop). A column counts as landed when its symbols are back in shape: about 0.2 s more
  per spin (turbo: scaled with the rest).
- Reduced motion: no wave, no stir, no stretch or squash; clouds drift at one speed.
- **Approved** by the user on the two recordings (2026-12-04): "sudah pas, lanjut".
- **Rabbits nod off** (`nodOff` in `game/rabbits.svelte.ts`): after 9 s of rest the base game's
  rabbits on the board play `doze` and then `sleep`, 0.7 s apart. A nap only: they leave with
  the next spin as always. Not with reduced motion.
- **Dropped:** a leaf shadow on the board. The tree stands far to the right of the board, and
  both tries at a soft tone on the cloth read as dirty.
- **Not done yet:** sound (breeze bed, soft landing notes); the game has no audio at all yet.
- **Decided** (user, 2026-12-01): every animation is 2D animation played live in the game
  (skeleton rig, sprite sheet or code tween). No video anywhere, also not for the Flop Time
  entrance or big wins.
- The flop's timing: all 40 sheet frames in 0.75 s, then the lying rig's idle. (Until 2026-12-02 it
  played at the sheet's own 30 frames a second, 1.33 s.)

### Tempo (2026-12-02)

The user: the flop felt too slow beside the reels, and "setiap momen pemain harus merasakan feel
dan dopamine". Rounds were measured in the game (`output/floppy-lop/final/timeline.py`) and the
user approved all of these ("kerjakan semua"). Rule that came out of it: the reels beat every
0.2 s; nothing after them may hold the round without giving the player something, and the reward
(a rabbit's number, the win amount) shows as early as it can. Slow is kept only where it builds
tension (a column awaited for a pillow, 1 s) or celebrates (the trigger, 1.4 s).

| Part                          | Before                       | Now                                                    |
| ----------------------------- | ---------------------------- | ------------------------------------------------------ |
| Flop (43 frames)              | 1.43 s                       | 0.75 s                                                 |
| Still before and after a flop | 0.36 s                       | 0.18 s, filled by the rabbit's hop as its column stops |
| Rabbit's number               | after the flop, 0.38 s       | as the belly touches down (80% of the flop), 0.25 s    |
| Several rabbits in a spin     | one after another            | together, 0.12 s apart                                 |
| Falling asleep (Flop Time)    | held the round 0.6 s         | plays while the round goes on                          |
| Win amount                    | counted after the 0.9 s act  | starts 0.2 s after the win lights (a big win waits)    |
| Into Flop Time                | light (1.6 s), then sleepers | together; sleepers 0.15 s apart                        |
| Pillow's breath while waiting | 1.0 s                        | 0.6 s                                                  |

Measured, reels start to round end: win only 4.16 → 3.45 s; one rabbit 3.56 → 2.54 s; one rabbit
and a win 5.86 → 4.13 s; two rabbits and a win 7.53 → 3.78 s (turbo 4.10 → 2.20 s). Not yet
judged by the user on a phone.

## Rework after Engine's rejection (2026-12-07)

Engine rejected the game on 2026-12-07 with **Poor animations ×2, Poor bet UI bar ×2, Low quality
assets ×1**. The user: the HUD is worked on separately ("kita kesamping HUD untuk saat ini");
"aku merasa paling jelek art nya adalah background nya, buat ulang background kalau perlu, pakai
formula/referensi background dari game-game slot yang sudah berhasil rilis"; the open choices
were left to the lead ("kamu putuskan sendiri"). Targets agreed: idle motion of 1.8 or more on
every screen a reviewer waits on, no UI-font words on the canvas, a fresh blind review at 7 or
more for animation and assets. Everything in this section is the lead's work under that
mandate; none of it has been judged by the user yet.

### Background v7, painted

The user's references were Phoenix 2000, Mayan Gate (Uppercut Gaming) and Snowballin. What they
share, and what the background now follows:

- the world is **painted and soft**, without the symbols' outline, and a little out of focus;
- one or two things stand **painted sharp at the board's distance** (here the tree house and the
  hammock) and frame the board;
- blurred **foreground** growth in the lower corners gives depth;
- the **board is the sharpest and most saturated thing** on screen; outlined art is kept for
  what the game plays with (symbols, rabbit, crest, lettering).

The place is the same (the lazy rabbit's home: tree house right, hammock left, path, hills), in
the same two times of day. The slipper and the stones are gone.

- **Pictures** (`static/assets/bg`, 1.4 MB, laid by `scene.json`): per time of day a blurred
  plate (1600×900), a land strip with alpha that is drawn again over sun, moon and clouds, the
  tree house and the hammock; shared: three front clumps of grass and flowers, three clouds.
  The sun, the moon and the cloud shadows are drawn by code as soft discs (no rings, no rays).
- **Sources** (`output/floppy-lop/final/bg/v7`, stake-engine workspace): prompts in `prompts/`,
  the chosen takes `plate-day-2`, `plate-flop-1`, `tree-1`, `tree-flop-1`, `hammock-1`,
  `hammock-flop-1`, `front-1`, `clouds-1`; `export.py` cuts, blurs, places and writes the game's
  files for the wide and the tall layout. Generated with `gen.py` (GPT Image 2.6).
- **Any shape of window:** the plate covers the canvas; what stands left of the middle keeps its
  distance to the left edge and what stands right of it to the right edge (`backgroundCover().pin`
  in `game/background.ts`), so the hammock and the tree house are in view on 16:9, 16:10, tablet
  and phone. (The old picture's sun and hammock were cut at 16:10.) On a phone the hammock hangs
  under the board.
- **Code:** `components/Background.svelte` (hand-built Pixi, one clock), `game/scene.svelte.ts`
  (loading), `game/background.ts` (cover). The day picture lies under the afternoon one, whose
  alpha is `world.mix`. `BackgroundRig.svelte` and the `bg_*` rigs are gone.

| Part           | Motion                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| Whole view     | drifts slowly, far things less than near ones (parallax 6 / 11 / 22 px), so nothing is ever still    |
| Clouds         | drift across, 13 px a second; two soft cloud shadows cross the meadow                                |
| Tree crown     | bends with the wind (mesh), leans on a gust; eight leaves ride the wind off it                       |
| Hammock        | swings (3.8 s), harder on a gust                                                                     |
| Front grass    | bends with the wind, more than the far things                                                        |
| Sun, moon, sky | as before (`world.svelte.ts`): the sun breathes a little; in Flop Time it goes down, the moon climbs |

Reduced motion keeps the pictures and drops the drift, the bending and the leaves.

### The hammock hangs empty

The hammock is empty, as in the concept the user locked on 2026-12-01 (Hammock Kosong: the
rabbit has left its hammock to flop on the player's reels). It is the painted hammock alone
(`hammock-1.png`, `hammock-flop-1.png`), swinging between its posts.

Decided by the user on 2026-12-07: "kembalikan, kita pakai hammock kosong tanpa kelinci saja
seperti awal". **Do not put a rabbit in or on the hammock again** unless the user asks for it.

What was tried that day and taken out again, so it is not tried a second time:

1. The rabbit sleeping in the hammock, leaving when a rabbit landed on the reels and coming
   back after the round. The user gave two options, "antara kelinci selalu ada di hammock atau
   hilangkan kelinci di hammock sama sekali".
2. The lying rig laid into the empty hammock's picture, always there: behind the cloth ("aku
   merasa kelinci tidak tidur di atas hammock, tapi seperti di belakang hammock"), on top of
   it, and between the cloth and a near side cut from it ("masih tidak pas, ukuran kelinci
   tidak pas hammock, dan hammock yang ditiduri kelinci jadi aneh juga").
3. Hammock and rabbit generated as one painting (the user's suggestion), with swing, breathing
   and a hanging ear by code.
4. That painting cut into layers (head, eye half open and open, a yawning mouth, front paw,
   ear) with answers to the board: ear flick, peek, waking on a big win, waiting with an
   awaited column, a sigh, a yawn at the Flop Time sunset (the user's "kerjakan C"). A blind
   review of the first pass gave art 5 and reactions 4 (the rabbit reads as placed on the
   hammock, flat outlined against a painted prop; the answers too small to read, on a phone
   the face is about 15 px). While they were being enlarged the user ended it with the
   sentence above.

The sources of 3 and 4 stay in `output/floppy-lop/final/bg/v7` (`hammock-rabbit-*.png`,
`nest-*.png`, their prompts, `hammock_rabbit.py`, which is marked as unused and no longer
runs). Nothing of them is in the game.

What the tries taught, for any later character on a painted prop: do not lay a rig into a
picture that was painted empty; a flat outlined character inside a painted prop reads as two
styles; answers to the board must change the character's outline, since a face of a few pixels
does not read on a phone.

Idle motion at rest with the empty hammock (2026-12-07, mean pixel change between frames 1.5 s
apart, four samples): desktop 2.5 to 4.5, phone 1.8 to 8.8. The target is 1.8.

### The rabbit on the reels rolls right round when it wins

Asked for by the user on 2026-12-07, in place of the hammock's rabbit: "sebagai gantinya,
tambahkan animasi untuk kelinci menang di reel yang lebih terlihat, misal animasi kelincinya
berguling guling". The first build rolled the rabbit onto its back, held it there and rolled it
back; the user corrected it the same day: **"maksud saya kelinci saat menang itu bukan
telentang, tapi kelincinya berguling 360 derajat, jadi dari posisi tengkurap ke berguling
sampai tengkurap"**. So the roll is one full turn in one direction, with no stop on the back.

- **What plays.** A lying rabbit (over two cells, or three as the Big Flop) that a winning
  line runs through rolls once right round its long axis: belly, near side, back with the
  paws passing over the top, far side (seen from behind: only its back shows), belly again,
  and it settles with a small plop. It starts and ends on the lying rabbit, so the rig hands
  over to the sheet and back on a frame boundary. The eyes stay closed all the way, so the
  same roll serves Flop Time's sleepers. It plays on the turn of the rabbit's first column,
  like the win reaction it replaced, and nothing waits for it: the round is as long as
  before.
- **Kind: a sequence** (a second sheet, `static/assets/sheet/roll.webp` + `.json`): the
  belly, the paws and the back view are drawings the lying rabbit does not have. The studio's
  guideline is one sheet a game; this is the second, by the user's request.
- **Numbers.** 38 frames of 480×256, atlas 3840×1280, 568 KB, played at the sheet's own 30 a
  second: 1.27 s (`game/rabbits.svelte.ts`, `roll`). `land` in the JSON (frame 24) is the
  belly down again; the frames after it are the settle. By code
  (`components/RabbitView.svelte`, `ROLL`): it leaves the bed by 26 units half way round, is
  10% larger while it turns, gives 8% as the settle's flop lands (five frames after `land`,
  with a soft knock on the bed, `hit(0.2)`), and a soft navy shadow lies under it, since the
  cream rabbit lies on cream cells. Its number lifts 62 units while it turns, clear of the
  paws.
- **Kept as it was.** A sitting rabbit (one cell) and reduced motion keep the rig's win
  reaction. The roll has no sound of its own; the win's sounds are unchanged.
- **The win amount stands clear of it.** The amount stood on the board's middle and hid a
  rabbit lying there, and its number (that morning's blind review had named it). It now
  stands on the row where it covers least of the rabbits the win runs through, the nearest
  to the middle, the lower one first (`homeRow`, `components/SmallWin.svelte`). Without such
  a rabbit it stands on the middle as before.
- **How the sheet was made** (`output/floppy-lop/seq/roll` and `seq/roll-settle` in the
  workspace; Wan 3.0 on OpenRouter):
  1. With the lying drawing as both the first and the last frame the model never turns right
     round: it goes onto the back and returns the way it came (takes 1 to 4, two prompts).
  2. With **only the first frame** (`seq video --first-only`, `prompt-360-free.txt`: "rolls
     over and over like a rolling log, three complete turns", each phase named, the far side
     described as seen from behind) take 5 turns right round once: clip frames 0 to 47.
     Wan 3.0 Prime, same prompt (take 6), went to the far side and came back.
  3. Take 5 ends lying on its belly but not on our drawing, so a 2 s take from its frame 47
     to the lying drawing gives the settle (`roll-settle/take-1`, clip frames 10 to 34).
  4. Both clips hold every second frame; the held frames are dropped (a step under 12% of
     the 75th percentile step), 38 of 73 kept, which is why the sheet plays at a true 30
     drawings a second. `take-360.txt` lists the clip frames kept.
     `seq check`: 0 FAIL, 2 LOOK ("loose specks" that are the whiskers; the ground line at the
     joins of the hop); both joins pass. Spend on the roll: seven takes, $1.31 ($0.36 for the
     first build, $0.95 for the full turn). `final/export_game.py` copies the sheet into the
     game. Kilara Studio's Animations view lists it as `roll`.
- **The first build** (onto the back, a rock there, back by the same frames reversed) scored
  4/4, 5/4, 4/4 in three blind reviews (drawn motion / in the game, out of 9) and is gone.
- **Blind review of the full turn:** drawn motion 5, in the game 4 (fresh reviewer, stills
  every 66 ms on desktop, phone and a Big Flop, plus the sheet's frames). It reads as one
  turn in one direction and both ends join without a pop. What it names: the cream rabbit on
  its cream cells is one pale shape from behind ("a white pillow" on a phone); the first and
  last frames are near holds, so the turn itself takes about 0.7 s and feels rushed; the
  settle shows the paws again (frames 27 to 30), which reads as a rock back, and jumps to
  the flat pose at 30 to 31; the paws pass under the number. Its two fixes, not done: a
  darker tone under the rabbit while it rolls, and a slower middle.
- **Known limits.** The in-betweens are the model's drawing: on its back and from behind the
  line is a little thinner and the fur smoother than the lying drawing, and the settle swings
  an ear out for two frames.

### Flop Time is announced as a scene

`components/FlopTimeIntroScene.svelte`, shown by `FreeSpinIntro.svelte`; every bonus, bought
ones too, passes through it. The board leaves as the announcement comes in, so it stands on the
meadow and not on a board full of symbols.

| When (ms) | What                                                                                                                                                         |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0         | the board fades away, the meadow dims by half                                                                                                                |
| 120–500   | FLOP TIME drops in and thumps; 18 tufts of stuffing burst from under it; a gust goes through the tree                                                        |
| 560       | the number of free spins pops up in gold (Floppy Gold)                                                                                                       |
| 660       | FREE SPINS slides in beside it (Floppy Cream)                                                                                                                |
| 980 +     | the rabbits the pillows bring drop in one after another (240 ms apart), each with a thump, and fall asleep in a row: the count is shown, not written         |
| then      | PRESS TO CONTINUE fades in; the rabbits breathe and snore (drawn Z's), the title breathes with them, ten tufts keep drifting down, the meadow goes on moving |

Autoplay goes on by itself after 2.8 s. Reduced motion leaves out the falls, the thumps and the
stuffing.

### The total stays alive

`BigWinScene.svelte` as before, with FLOP TIME WON as its headline; the board leaves as it comes
in. After the count: the rabbit drops in and sleeps on the title (with no title, on the amount)
and snores, the amount breathes with it, nine tufts keep drifting. Before this the screen stood
still once the count had ended.

### Big wins inside Flop Time: two tiers

Decided 2026-12-03 (user): every Flop Time win shows as a small win and the big screen comes
only at the end, because a big screen after nearly every free spin was too much. The audit of
2026-12-07 found big wins there reading as "only a floating number". Both are kept: a big win is
named where it happens, and the full scene is kept for wins rare enough not to slow the feature.
Winning free spins per session, from the books weighted by the lookup tables:

| Mode      | 10× and more | 25× and more | 75× and more | 250× and more |
| --------- | ------------ | ------------ | ------------ | ------------- |
| Flop Time | 1.9          | 0.8          | 0.23         | 0.06          |
| Snuggle   | 3.7          | 2.1          | 0.78         | 0.18          |
| Fluffle   | 6.0          | 5.0          | 2.9          | 0.92          |

- **BIG, SUPER and MEGA** (10× to under 250×) stay on the board and keep the tempo, but are
  **named**: the title drops over the amount in Floppy Cream, both jump, 14 tufts burst from the
  middle, and the level's sound plays (`SmallWin.svelte` with `title`; 1.5 s).
- **EPIC and MAX** (250× and more: under one a session even in Fluffle) get the full scene.
  (A first cut at MEGA would have put about three scenes into every Fluffle session.)
- **In a bought feature** a free spin's level still counts from the base bet: a 48× spin in a
  110× Flop Time is named SUPER WIN. (Before, the rule "a bought feature's win is big only above
  its price" also silenced every spin inside it, and bought features are what a reviewer
  plays.) Only the scene keeps the price's rule: a spin that pays less than the feature cost is
  named, not staged. The feature's total is unchanged: it is a big win only above the price.

Code: `SCENE_FROM` in `bookEventHandlerMap.ts`.

### The board is a bed

The user, 2026-12-07, after the first pass of this rework: "ubah design board, semua yang
berhubungan dengan board, mulai dari frame, box, efek menang, line menang, anticipate.
tambahkan efek gerakan saat menang, yang memberikan effect saat key moment. misal berguncang,
atau background juga berguncang, pikirkan hal yang bagus." The blind review of the first pass
had called the board pale, its frame thin and a win "only dim and stitches".

The idea: the board is the rabbit's bed. It stands in the meadow as a solid thing, and what
lands on it is felt.

| Part                         | What it is                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frame                        | A painted wooden bed frame in the background's own style: four honey-wood rails and a turned post at each corner (`static/assets/bg/frame.webp`, loaded with the meadow). It throws a soft shadow on the grass and shades the quilt under its top rail. In Flop Time it takes the late light by tint.                                                                          |
| Cells                        | The pads of a tufted quilt: stuffed, with rounded corners, the cell's own colour in the middle (the symbol stands there, so the symbol contrast is as before) and darker toward the seams. A darker sheet shows between them, with a cloth button where four pads meet. The two alternating tones and Flop Time's tones are unchanged.                                         |
| Landed pillow                | A night-blue pad grows from the middle of the cell (260 ms, a little over its size and back) and reaches over the gaps round it.                                                                                                                                                                                                                                               |
| Rabbit's cells               | The wild tone as one blanket with rounded corners, joined across the gap.                                                                                                                                                                                                                                                                                                      |
| Winning cell                 | Its pad swells once (8%, 13% for the pillows that start Flop Time), turns warm gold-cream, has a warm light under the symbol and gold piping round it on a navy line. All behind the symbol (the 2026-12-02 rule), column by column from the left as before.                                                                                                                   |
| Everything else during a win | Goes into a cool shade: pad, sheet and symbol are darkened toward night blue. (It was a grey tint on the symbols only, which turned the warm cloth muddy.) The rabbits keep their light.                                                                                                                                                                                       |
| Win line                     | A gold ribbon on a navy line runs through the line's cells from the left in the first 0.6 of the win and stays. It lies on the quilt behind the symbols; its head, a short streak of light, runs **over** them, so the line is seen being drawn. All lines at once, no added time.                                                                                             |
| Anticipation                 | The awaited column turns night blue from the top as before, now with gold down both its sides and a shaft of light falling in over the top rail (the sun's by day, the moon's in Flop Time) that breathes quickly. Every other column goes into the cool shade, except the pillows that have landed. The bed trembles for as long as the column is awaited. The feathers stay. |

**Knocks** (`game/impact.svelte.ts`). One system moves the board and the meadow together. A
knock has a power from 0 to 1: the bed dips and springs back (30 board units at power 1, dying
away in about 0.5 s), hard knocks also shake it sideways, and the view comes up to 1.6% closer.
The meadow behind takes 40% of the same movement and the same closeness; from 0.6 a gust goes
through the tree and the hammock. A knock that has a place on the board sends a wave out over
the mattress: pads swell and resting symbols hop as it passes, nearest first. The HUD never
moves. Reduced motion: no knocks.

| Moment                                                                    | Power                                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------ |
| A line win; a line win with a symbol's larger act                         | 0.22; 0.4                                                    |
| A rabbit lands on a reel                                                  | 0.2, wave from its cell                                      |
| A pillow lands                                                            | 0.3, +0.14 for each pillow already lying, wave from its cell |
| A rabbit dropped in lands; flops onto its belly; a Big Flop               | 0.3; 0.45; 0.65, wave from where it lies                     |
| A sleeper drops in at the start of Flop Time                              | 0.35 sitting, 0.5 lying                                      |
| A rabbit's number doubles                                                 | 0.45, wave from the rabbit                                   |
| The name of a big win lands on its amount (BIG, SUPER, MEGA in Flop Time) | 0.75, wave from the middle                                   |
| More free spins; the pillows start Flop Time                              | 0.6; 1, wave from the middle                                 |
| Big win scene: a level is reached; the rabbit lands; MAX                  | 0.6; 0.8; 1                                                  |
| Flop Time intro: the title lands; a sleeper lands                         | 0.9; 0.5                                                     |

Column stops do not knock the bed: five small jolts every spin would be noise, and the user
asked for key moments.

Glitches fixed with it: the board that returns after the sunset is a bare bed (no symbols, no
pillow pads left from the trigger), and a rabbit symbol in a cell a sleeper already lies on is
not drawn while the reels drop (`under` in `types.ts`).

After the user's first look on a phone (2026-12-07):

- "line kemenangan tidak ada di kotak kelinci, harusnya tetap ada di kotak kelinci, di belakang
  kelinci", then "line untuk kelinci, saat melewati frame box tidak sama dengan box biasa": the
  ribbon runs over a rabbit's blanket and its gold piping, behind the rabbit, just as it runs
  over a pad's piping (a second copy of the ribbon, masked to the covered cells grown by the
  piping's width, drawn after the blanket and its piping and before the rabbits).
- "ada kebocoran di board sebelah kiri, background hijau nya kurang penuh ke kiri", then "masih
  tidak pas ini" (a pale strip between the left rail and the sheet): the sheet runs half a rail
  width under the rails, the rails' shade starts 5 units under them (`SHADE_UNDER`), and the
  frame picture is placed by its opening, not its middle (`FRAME_NUDGE`). Nothing of the bed may
  begin exactly at a rail's edge; start it under the wood.

Code: `components/Board.svelte` (the bed and everything on it), `game/bed.ts` (the pictures of
light and shade, painted on small canvases and tinted), `game/impact.svelte.ts` (knocks, waves,
the tremble), `components/Background.svelte` (the meadow's share), `FRAME` in `constants.ts`.
Frame source and build: `output/floppy-lop/final/board/v2` in the stake-engine workspace
(`prompts/frame.txt`, `frame-1.png`, `export.py`, which cuts the painted corners and rails,
rebuilds them at the board's proportions and prints the numbers `FRAME` holds). `game/quilt.ts`
(stitches) is now used only by the welcome cards.

The board takes more room round its cells than the quilt's border did (52 units instead of 30),
so on a phone the cells are 4% smaller.

Not judged: how the knocks feel in the hand and whether any is too strong (they were checked as
numbers and as stepped frames, not at full frame rate); frame rate (software rendering on the
build machine: 4 frames a second on any screen, also the welcome screen without a board).

### Words on the canvas are in the game's letters

Floppy Cream now has every capital, the digits, `×` and `/` (38 glyphs,
`output/floppy-lop/final/font/cream/caps.png` + `more-2.png`). `game/lettering.ts`
(`gameLabel`) sets a line in it when the line has only those characters, and otherwise sets the
whole line in the UI font with the same outline, so one line is never in two fonts. In English
every word on the canvas is now drawn lettering: the intro, PRESS TO CONTINUE, WIN UP TO, the
free spins counter under the crest, the rabbits' ×N, the "N MORE FREE SPINS" message. A
translated line with an accent or another script falls back to the UI font. The welcome cards'
headings and body copy stay in the UI font (translated sentences).

### Measured (2026-12-07)

Idle motion: mean absolute change per pixel between two frames 1.5 s apart, lowest of 6 to 14
samples. Before: intro and total 0.6–1.0, base dipping to 0.8.

| Screen          | Desktop | Phone |
| --------------- | ------- | ----- |
| Welcome         | 3.9     | 3.9   |
| Base, at rest   | 2.1     | 2.2   |
| Flop Time intro | 5.2     | 7.4   |
| Flop Time total | 6.7     | 6.7   |

A real `flop_time` book played through the replay path (intro, sunset, free spins with a named
win, total, sunrise) ran without errors on desktop and phone. Frame rate could not be measured
on the build machine (software rendering). Evidence:
`reports/review/floppy-lop-2026-12-07-rework` (stake-engine workspace).

### Blind reviews (2026-12-07)

Both by a fresh reviewer on the strongest model, from the evidence folder only, on the
studio's rubric. Neither meets the target of 7 with no predicted ×2 tag.

| When                                   | Asset quality | Tidiness | Animation | Effects | Predicted tags                            | Overall |
| -------------------------------------- | ------------- | -------- | --------- | ------- | ----------------------------------------- | ------- |
| After the first pass (old quilt board) | 5             | 5        | 5         | 5       | Poor animations ×2, Low quality assets ×2 | 5.0–5.3 |
| After the board became a bed           | 6             | 6        | 6         | 5       | Poor animations ×2, Low quality assets ×1 | 5.7     |

What the second review still names: the frame reads light, not solid; the buttons read as
stray dots; the shade is a cold slate blue; the ribbon is thin and pale on the gold pads;
anticipation has no build; the knock cannot be seen in stills; the win amount lands on a
rabbit's ×N; the total's amount meets PRESS TO CONTINUE at the sunrise; puffs cover headlines
and are the only effect; a named win has no show of its own; painted world against outlined
symbols.

### Kept as they are

- A K Q J as the lows, for this resubmission.
- The HUD (worked on separately).

## Opening (2026-12-05)

The user asked to connect the Kilara Studio intro and to design a welcome screen that shows the
max win and the main gameplay. The order is Pratala's: studio intro (HTML, ends at 2.7 s by CSS)
→ loading screen (HTML, `game/loader.ts`, on the intro's Malam) → welcome screen in the meadow
(`components/WelcomeScreen.svelte`) → a press starts the game. Measured locally: welcome at about
3.7 s.

- **Title:** no drawn logo yet. A stand-in from the palette's logo colours: Geist 800 as paths,
  FLOPPY in white over LOP in orange, LOP tilted 6° as if it flopped, navy outline and drop
  (`static/assets/svg/ui/title.svg`, built by `output/floppy-lop/final/welcome/title.py`). Lead's
  choice; replace the file when the logo is drawn.
- **Loading bar:** a navy trough filled by a cream quilt patch with a green running stitch.
- **Welcome:** the title, WIN UP TO and the max win in Floppy Gold, then three quilt-patch cards
  that each play what they say: RABBIT WILDS (a rabbit sits, flops onto the next cell with the
  flop sheet, both cells turn wild, ×3 pops up), FLOP TIME (three pillows land a beat apart),
  FLUFFLE (a sleeping rabbit on Flop Time's blue cells, its number doubling ×2 → ×16). Rows on a
  tall screen, side by side on a wide one; the three descriptions share one text size, fitted to
  the longest. Reduced motion keeps the changes without the movement.

## Sound

Built 2026-12-05: the map, what plays when and how each sound was made are in
[sound.md](sound.md). Every high symbol and the letters have their own win sound on their rig's
beats (user: "win symbol high harusnya punya sound effect sendiri, misal jam alarm").

## Character consistency (rules and verifier)

Asked by the user on 2026-12-01: poses must be one and the same rabbit (ears, face, fur colour).

The master is the sitting pose (`sit-1.png`). Every other pose is measured against it.

1. One master sheet. A new pose is always an image edit of the master with the master attached as reference, never a fresh generation from text.
2. Reuse before redraw. Head and ears are drawn once, in the master, and reused in every pose by turning and bending them in the rig. Only what a turn cannot give (the body in a new position, paws) is drawn again.
3. If a head or ear must be redrawn for a new view, the edit prompt names what stays: ear length and shape, the grey muzzle patch, eye shape, line thickness, the fixed colours below.
4. Fixed colours (flat fills, taken from the master): fur `#f1e0d4`, fur shade `#cfb8a4`, muzzle patch `#c1afa9`, ear `#927e7c`, ear shade `#796766`. No other fill colour may cover 3% or more of a part.
5. Ears are fully ear-coloured, with no fur-coloured cap at the root.
6. Same line thickness and line colour in every pose, measured at the size the pose is shown in the game.
7. No pose goes into the rig, or is shown, before the verifier passes.

Verifier: `tools/rigby/consistency.py LAYERS_DIR CONFIG.json` (shared by all games, see `tools/rigby/README.md`; `uv run --no-project --with numpy --with scipy --with pillow python ...`). It exits 1 on any failure and writes a sheet.

| Check                                                                                             | Bar                            |
| ------------------------------------------------------------------------------------------------- | ------------------------------ |
| Each fill colour of body, head and ears (3% of the part or more) exists in the master's same part | Lab distance 5 or less         |
| Each master colour is still present in the pose                                                   | Lab distance 5 or less         |
| Front ear length                                                                                  | within 10% of the master       |
| Front ear slenderness (length / width)                                                            | within 12%                     |
| Head size                                                                                         | within 20%                     |
| Head outline overlap after the best turn                                                          | 0.90 or more                   |
| Line colour, line thickness                                                                       | distance 5 or less, within 20% |

Limit: the head outline check is weak (a rabbit head is a round blob), so it does not prove that eyes, nose and cheeks sit in the same place. Rule 2 is what guarantees the face; a redrawn head also needs a blind reviewer's look.
