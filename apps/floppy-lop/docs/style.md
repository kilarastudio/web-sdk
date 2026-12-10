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
  rabbit; in the top corner of a sitting one. Since 2026-12-08 a lying rabbit carries it over its
  rump, half a cell toward its tail, not over the middle where its ear and brow are (the fourth
  blind review: "the number covers the rabbit's face"), and it never stands above the top row's
  own cell (it stood on the top rail while a rabbit in the top row turned).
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

**Reverted (2026-12-09): the lows are the felt letters A K Q J again.** The themed lows described
in the next paragraph were in the working copy for one night, on the lead's reading of the user's
"iya kerjakan sekarang". The user on seeing them: "tidak setuju, susah di bedakan low dan high.
kembalikan ke JQKA". The decision of 2026-12-01 stands (letters with an identity). Lesson: four
more objects beside four object highs erase the tier difference that letters give for free. The
candidates stay in `output/floppy-lop/art/lows/` (not shipped).

**Changed** (2026-12-08, night): the lows are a **carrot, a slipper, a mug of milk and a nightcap**
instead of the felt A K Q J. Two blind reviews named the royals as the game's most generic part
("one low symbol cut out does not identify the game"). The lead put the change to the user as a
decision with no suggestion of its own; the answer to that message was "iya kerjakan sekarang,
saya akan tidur sekarang". The lead read it as yes to the whole list. **It reverses the decision
above and is to be confirmed by the user**; how to bring the letters back is under
[After the fourth blind review](#after-the-fourth-blind-review-what-the-user-agreed-to-2026-12-08-night).
Each new low keeps the hue and value slot of the letter it replaces, so the table's separation
holds.

How a tier reads without the pay table:

|                  | Low                              | High                                                 | Special                                                                                 |
| ---------------- | -------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Size in the cell | about 65%, with air around it    | about 90%, fills the cell                            | breaks the cell: the rabbit spans 1–3 cells, the pillow overlaps the cell edge a little |
| Colour           | two colours, plain               | three or more colours, may carry a pattern (stripes) | the brightest: the pillow is the only pure white, the rabbit the only fur               |
| Content          | one family (felt royals A K Q J) | different objects, each with one joke                | the only face                                                                           |
| Win motion       | grows a little and back          | one short motion that plays the joke                 | character animation                                                                     |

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
| Sitting → lying                | Sprite sheet, painted, 43 frames (remade 2026-12-07, see "The two sheets painted"), played by how far the drawing has gone, 0.95 s       | `static/assets/sheet/flop.webp`, `flop.json`                              |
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
  (Since 2026-12-07 the reels drop instead of spinning, see "Reel motion: the drop onto the bed":
  each symbol now sinks from the moment it touches its pad, deepest 58 ms later, 320 ms in all,
  and the row stagger comes from the drop itself. The give per symbol is unchanged.)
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
- The flop's timing: the re-cut sheet's 44 frames in 0.95 s on an ease (turbo 0.48 s), then the
  lying rig's idle; see "The flop made smoother" (2026-12-07). (From 2026-12-02 to 2026-12-07 all
  43 frames in 0.75 s straight off the clock; until 2026-12-02 the sheet's own 30 a second, 1.33 s.)

### Reel motion: the drop onto the bed (2026-12-07)

The user: "animasi spin reel, saat ini terasa junky, berikan ide mekanik reel yang bisa
diterapkan, yang mulus untuk game kita dan enak dilihat pemain". Of four options (a repaired
strip, the drop, a pour-in strip, a tuck-in in place) the user chose **"B"**, the drop.

**Why the strip felt janky** (measured with the clock stepped at 16 ms, phone layout):

- Crisp symbols with no blur slid 0.32 cell a frame at 60 fps, and 0.49-0.51 in turbo: half a
  cell a frame is where the eye cannot tell which way a row of different pictures moves. At 30
  fps, or on any dropped frame, normal stepped 0.64 cell and could read as moving backwards. An
  awaited column ran at that speed for 1.2 s more.
- The stop was a cubic ease-out: it braked twice as hard at first as an even brake would, then
  crept the last 10 px for about 110 ms.
- The stop sound, hop, thump and knock came when the column was exactly still, 65-80 ms after it
  had looked still.
- Each stop rebuilt its column's sprites and moved them out of the mask, so a top-row pillow's
  clipped top appeared in one frame.

**Clear, then rain (2026-12-08; this replaces the tight stack described below).** The user, after
playing the stack on a phone: "saya masih belum puas dengan cara animasi reel nya. masih tidak
satisfying", and "kelinci yang rebah, saat fase clean kembali duduk". My reading: the stack (old
and new symbols 10 ms apart, made so the bed never showed a hole) moved as one block, so nothing
was seen to fall or land on its own; it was no longer the drop the user chose. Now:

- The press is as before: every symbol rises 12 units and bobs until the result is in.
- **The bed is cleared:** every old symbol falls out through the bottom rail, bottom row first
  (20 ms between rows, 30 ms between columns; g 0.03, top speed 5 units/ms). A rabbit lying there
  from the last round **falls out as it lies, on its blanket**, cut at the rails like the symbols
  (`ride` in `reels.svelte.ts`, `stateGame.drops`). It no longer fades to show the reel's sitting
  rabbit under it.
- **The new symbols rain in:** a column's bottom symbol lands 150 ms after the one before it, and
  in a column each symbol lands 38 ms after the one below it (g 0.028, top speed 4.6 units/ms,
  0.36 cell a frame; a fall of 339 ms). Each sinks into its pad as before.
- Turbo: rows 8 ms and columns 10 ms apart on the way out; columns 50 ms and rows 16 ms apart on
  the way in. The stop button: columns 25 ms, rows 12 ms apart.
- A column from the first awaited one on keeps its old symbols, lifted, until 80 ms before its own
  new ones come, then they drop out fast and the new ones float down (as before: 1 s after the
  column before, top speed 1.6 units/ms).
- Measured (phone, stepped clock, book 6 then book 1): bottom landings 144-160 ms apart; every
  symbol in its cell 1.33 s after the press (turbo about 0.6 s); bare cells peak 19 for about
  0.2 s in the middle of the clearing (book 41 with three awaited columns: peak 7). No page
  errors in normal, turbo, stop button and anticipation runs. Not yet judged by the user.
- **No two symbols fall alike (2026-12-08, later).** The user on the clear-then-rain: "sudah oke.
  aku merasa terlalu static, tidak kesan random atau dinamis nya". My reading: every symbol moved
  on the same schedule and stayed upright. Now (`DROP.loose`, drawn fresh every spin): an old
  symbol lets go up to 0.9 of a row gap early or late, turns up to 17° and drifts up to 16 units
  sideways as it falls out; a new one lands up to a third of a row gap early or late, at a top
  speed 7% faster or slower, comes in turned up to 9° and up to 12 units off its line, is straight
  and in line as it touches its pad, rocks back once as it sinks, and sinks up to 30% deeper or
  shallower than its kind. A column's beat moves up to 14% (the bottom symbol still carries the
  sound; awaited columns keep their second). While the result is awaited the bob runs over the
  board as a wave instead of all cells together. Reduced motion: none of this. Not yet judged by
  the user.
- The tight stack is kept in the scratchpad of that session only; its numbers are in the text
  below and in Git history once committed.
- **The bed is cleared at the press (2026-12-10).** The user, playing on a phone: "saat spin
  kadang kurang responsive, seperti stuck di symbol yang naik". Measured on the build machine: the
  result is ready 6 to 33 ms after the press (40 spins, also with the CPU slowed 4 times; no frame
  over 50 ms), and the game adds no wait of its own, so a visible hold is the server's answer
  arriving late on the player's connection; the lifted symbols with their small bob read as stuck.
  Of two options (old symbols fall out at the press; a livelier bob) the user chose the first.
  Now the old symbols and the last round's rabbits let go 120 ms after the press (turbo 50), the
  columns 30 ms apart, whatever the server takes, and the new symbols rain in when the result is
  in; with a quick answer the timing is as before. This replaces "the press is as before" and the
  bob above, and awaited columns no longer keep their old symbols: they stand empty, lane lit,
  until their turn. While a slow answer is awaited the bed is empty (on Pratala, 2026-11-17, the
  user disliked an empty board during the wait and a falling stream filled it; not built here).
  Checked: answer held 1.5 s (bed empty, then the rain, four spins), 40 quick spins and one Flop
  Time through, no page errors. Not seen frame by frame: turbo, the stop button, anticipation.
  Not yet judged by the user.
- **A late result drops at once (2026-12-10).** The 120 ms `first` hold before column 1 falls
  gives the old symbols time to leave, so it now counts from the press, not from the result: a
  result that comes after it finds the bed clear and column 1 starts falling at once (the user
  agreed: "ya, kerjakan"). Measured from the press, answer held 0 / 300 / 600 / 1500 ms: column 1
  starts falling at about 260 / 335 / 630 / 1530 ms (10 to 25 ms after the result; it was 120 ms
  after) and lands about 340 ms later. With a quick answer nothing changes. Ten spins, no page
  errors. Not yet judged by the user.

**What plays now** (`game/reels.svelte.ts`, numbers in `DROP`, `game/constants.ts`):

- On the press every symbol breathes in: it rises 12 units over 120 ms (turbo 8 over 50 ms) and,
  while the round is on its way, bobs 5 units once every 0.9 s. The board is never empty, and
  nothing stands still.
- Then each column drops as **one stack** (since the second pass, 2026-12-07): its five old
  symbols fall out through the bottom rail with its five new ones right behind them, bottom
  first, each symbol letting go 10 ms after the one below it (turbo 5). Each cell is left by an
  old symbol as a new one comes into it, so the bed never shows a hole, and a column keeps its old
  symbols, lifted and bobbing, until its stack lets go. (The first build let the old symbols fall
  out early and the new ones follow 30 ms apart, 60 ms behind: a strict blind review the same day
  found the board half bare from about 0.4 to 1.5 s.)
- Everything falls under gravity with air drag (`fallen = vt²/g · ln cosh(g t / vt)`): speed
  builds towards a soft top speed and never passes it, the way a cushion falls. Normal g 0.024,
  vt 4.2 units/ms (0.31 cell a frame at most), a fall of 368 ms; turbo g 0.06, vt 5.2 (0.39 cell
  a frame), 262 ms. The new symbols start one board height above their cells, plus the lift.
- A soft symbol is up to 6% longer as it falls (4% while lifted). The moment it touches its pad
  the stretch goes out in 60 ms and it sinks into the pad (the soft landing above, deepest 58 ms
  after it lands, 320 ms in all).
- What a landing sets off happens on the frame the symbol touches its pad, timed on the clock:
  the column's sound as its first symbol lands (or as its first pillow lands, if it has pillows),
  a rabbit's hop and knock, a pillow's thump, its night-blue pad and its knock. The next lane
  lights when the last symbol of a column is in its cell. The last column still carries the
  phrase. The clean-ups that were timers (a thump ending, the pillows' breath easing out) are
  deadlines on the same clock.
- A column whose bottom symbol lands every 200 ms (turbo 60) sets the beat. An awaited column's
  bottom symbol lands 1.2 s after the one before (as before), its lane lit, its whole stack
  floating through slowly (top speed 1.6 units/ms, 40 ms between symbols), the old symbols
  drifting out as the new ones drift in.
- The stop button: every column that is not awaited and whose stack has not let go pours in at
  once (6 ms between symbols, top speed 5.6 units/ms), never before the column on its left.
- Flop Time's sleepers stay where they lie; the other symbols of their columns fall behind their
  blanket. Base game rabbits and their blankets fade as before (200 ms); the symbols under them
  show through and fall out with the rest, rather than leaving bare pads.
- A column is drawn inside the board's mask only while symbols move through its edges: once its
  new symbols are all in their cells and the old ones out of sight it is drawn outside the mask
  again, so a top-row rabbit's hop (18 units up) and the sink are never cut at the rail.
- A failed request drops the old board back in. A resumed round sets the board at once.
- Reduced motion: no lift, bob, stretch or sink; the timings are the same.

**Measured** (phone and desktop, stepped clock):

|                                                        | Before (strip)                     | Now (drop)                                                                                                                                                                                                        |
| ------------------------------------------------------ | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Column beat, normal                                    | 200 ms                             | 192-208 ms between bottom landings (one frame)                                                                                                                                                                    |
| Column beat, turbo                                     | 60 ms                              | 48-64 ms                                                                                                                                                                                                          |
| Top speed                                              | 0.32 cell a frame, turbo 0.49-0.51 | 0.31, turbo 0.39, stop button 0.43                                                                                                                                                                                |
| Sound and reactions after the visible stop             | 65-80 ms late                      | on the frame of contact                                                                                                                                                                                           |
| All symbols in their cells, normal                     | 1.42 s                             | 1.43 s (the first build 1.54 s)                                                                                                                                                                                   |
| All symbols in their cells, turbo                      | 0.62 s                             | 0.63 s (the first build 0.67 s)                                                                                                                                                                                   |
| Board back at rest, normal                             | about 1.66 s (from the curves)     | 1.84 s                                                                                                                                                                                                            |
| Longest a column stands empty                          | 0 (the strip)                      | 0 ms: plain book, book 41, normal and turbo (the first build: 2.5 s in book 41's last column, turbo 2.3 s)                                                                                                        |
| Bare cells (under half covered), peak and time above 5 | 0 (the strip)                      | plain 0 / 0 ms, turbo 0 / 0 ms, book 41 2 / 0 ms (turbo 2 / 0 ms), stop button 0, first free spin 5 / 0 ms. The first build: plain 10 / 688 ms, turbo 8 / 176 ms, book 41 7 / 880 ms, first free spin 25 / 1.26 s |

Flop Time's board comes back full (`clearBoard`): the trigger's symbols, with a plain symbol
where a rabbit lay or a pillow stood. The sleepers drop onto it and the first free spin drops
through it; the sleeper stays put and the others pass behind its blanket. (Until the second pass
it came back as the bare quilt and stood empty about 1.4 s before the first free spin filled it.)

Not yet judged by the user on a phone.

### Tempo (2026-12-02)

The user: the flop felt too slow beside the reels, and "setiap momen pemain harus merasakan feel
dan dopamine". Rounds were measured in the game (`output/floppy-lop/final/timeline.py`) and the
user approved all of these ("kerjakan semua"). Rule that came out of it: the reels beat every
0.2 s; nothing after them may hold the round without giving the player something, and the reward
(a rabbit's number, the win amount) shows as early as it can. Slow is kept only where it builds
tension (a column awaited for a pillow, 1 s) or celebrates (the trigger, 1.4 s).

| Part                          | Before                       | Now                                                    |
| ----------------------------- | ---------------------------- | ------------------------------------------------------ |
| Flop (43 frames)              | 1.43 s                       | 0.75 s (0.95 s eased since 2026-12-07)                 |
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

Since the drop (2026-12-07, "Reel motion: the drop onto the bed") the reels take as long as the
strip did to all symbols in place (1.43 s, turbo 0.63 s, after the second pass; the first build
took 1.54 s and 0.67 s) and a little longer to rest, as the last column sinks into its pads; the
beat, the anticipation and the order of what follows are unchanged.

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
  line is a little thinner and the fur smoother than the lying drawing.
- **Second pass, the review's four points (2026-12-07):**
  1. _Pale lump from behind:_ while it turns a warm dusk lies under it (`pool` in
     `RabbitView.svelte`: 24 faint rings of #4a2c1a, darkest in the middle, as wide as its strip
     and a little taller than a cell, at 85% while it turns, fading in over the first frames of the turn and out
     as it lands), and the navy contact shadow is stronger (20% to 32%).
  2. _The turn rushed:_ the sheet was re-cut (below) and is played by how far the drawing has
     gone, not by frame number, on a gentle ease (`ROLL_EASE`, cubic-bezier 0.35, 0.08, 0.6, 1;
     at its fastest 1.55 times its mean pace): 1.35 s in all (turbo 0.68 s, before 1.27 / 0.63 s),
     and the turn itself, from the first lift to the belly down again, 0.93 s (before 0.72 s).
     No frame is shown twice in a row at 30 frames a second; 44 drawings in 1.35 s.
  3. _The settle's rock and jump:_ the settle take's frames that show the paws again and then
     jump flat (old frames 25 to 36) are cut out. The bunched belly-down pose at the end of the
     turn (old 24, `land`) goes flat onto the lying drawing (old 37) through three in-betweens
     made by optical flow (the lying drawing warped back 40%, 22% and 8% of the way), and the
     code's give (8%) and soft knock fall on the first of them, so it reads as one plop.
  4. _Paws under the number:_ the number rides on the drawing: the JSON gives each frame's
     highest drawn point (`top`, smoothed), and the number stands as far above it as it stands
     over the lying rabbit (with the code's swell and hop), so it rises with the paws and comes
     down with them (`rollLift`). It no longer lifts by a fixed 62 units.
- **The re-cut** (no new take, nothing spent; `output/floppy-lop/seq/retime/retime.py`, from
  `seq/roll/roll.*`): 38 frames to 44. Old frame 1 (a hold) out, old 25 to 36 out, 13 flow
  in-betweens where a step was more than 1.45 times a step of 8 (the turn over the side and
  the back, old 6 to 24) and the three of the plop. In-betweens are made by `seq/retime/tween.py`:
  the nearer drawing warped along the optical flow (OpenCV DIS), never two drawings mixed, so
  each frame has one outline. JSON: `frames` 44, `land` 36, `progress`, `top`, `source` (which
  old frame or in-between each one is). The last frame of the settle take was the model's copy of the lying drawing (outline 97.3%,
  colour 14/255 off: the fur sharpened and the eye changed where the rig took over), so the sheet
  now ends on the approved lying drawing itself, reached by two dissolve frames (the same pose,
  so no ghost). `seq check`: 0 FAIL, both joins pass (start 99.6%, end 100%). 44 frames, 663 KB.

### The flop made smoother (2026-12-07)

The user: **"mulusjan animasi kelinci rebah, mungkin durasinya"**. Diagnosed in a stepped replay
(the clock moved 33 ms at a time, base book 19, desktop and phone) and in the sheet's own steps:

- **How it played:** the 43 frames ran in 0.75 s (turbo 0.375 s) straight off the clock,
  `floor(progress × 43)`, one frame every 17 ms: faster than the sheet's 30 a second, and
  driven linearly, so the rabbit left its sitting pose at full speed the moment the hop ended.
- **Where it held and jumped:** the clip (take soft-2, frames 16 to 58) holds every second
  frame where the motion starts and ends: of 42 steps, 7 hardly move (frames 1-2, 3-4, 6-7 at the
  start; 35-36, 37-38, 39-40, 40-41 at the end), and the steps between are about twice the usual
  size (10 against 5), so the start played as about 15 drawings a second. In the middle the
  steps alternate small and large (3.4 / 15.9, 3.5 / 15.9, 5.7 / 14.4): uneven pace. The last
  8 frames are almost still (0.14 s of near hold) before the rig takes over.
- **What was fine:** the joins. The sheet's first frame meets the sitting rig (outline overlap
  99.6%) and its last the lying rig (99.6%); in the stepped run no pop is seen at either swap.
  Code motion does not fight the drawing: the flop has no code travel or give; only the wild
  tone spreading and, for a Big Flop, the growth, which followed the clock and now follow the
  drawn motion. Several rabbits flop together, 0.12 s apart, each on its own clock.
- **What changed:**
  - Sheet re-cut from the same take (no new take, nothing spent;
    `output/floppy-lop/seq/retime/retime.py`): the held frames out (old 2, 4, 7, 36, 38, 40,
    41), one optical-flow in-between in each step more than 1.45 times the median (old 6-8,
    9-10, 12-13, 14-15, 17-18, 26-27, 29-30, 31-32): 44 frames, every one a new drawing, steps
    3.4 to 11.7 (before 0.5 to 15.9).
  - Played by drawn progress: the JSON's `progress` says how far the drawing has gone at each
    frame, and `game/rabbits.svelte.ts` moves through it on one curve, `FLOP_EASE`
    (cubic-bezier 0.25, 0.05, 0.5, 1): from rest, gathering speed as it tips, slowing into its
    belly. At its fastest it is 1.6 times its mean pace, so at 60 frames a second no drawing is
    skipped in normal speed.
  - Length 0.95 s (turbo 0.48 s); before 0.75 / 0.375 s. The number and the knock come as the
    belly touches down (frame `land` 34, 81% of the drawn motion), 0.6 s in, as before.
    The wild tone and the Big Flop's growth follow the drawn motion.
  - Picture: `reports/review/floppy-lop-2026-12-07-rework/31-flop-*` (timing chart, stepped
    frames before and after, desktop and phone).
- **For the remake** (the rabbit is to be repainted in the background's painted style, and the
  flop and roll sheets made again from the new drawings): the game plays any sheet by its
  `progress` table, so a new sheet needs `retime.py` (or the same steps) after `seq sheet`:
  - Flop: 40 to 50 frames from the first move to the belly settled, cut so its first frame is
    the sitting drawing and its last the lying drawing; no held frames anywhere, above all at
    the start (where soft-2 held every second frame) and in the settle; steps even (largest no
    more than about 1.5 times the median); `land` = the frame the belly touches the bed. The
    ease in the game makes the start and the settle; the drawing should not slow down by
    holding.
  - Roll: about 40 frames: belly, near side, back with the paws over the top, far side from
    behind, belly; the turn itself at least 28 of them; then a settle that goes straight down
    onto the lying drawing in 4 to 6 frames with no paws shown again and no ear thrown out;
    `land` = the frame the belly is down again; no held frames at the ends.
  - Both: `top` per frame for the number; the joins measured with `seq check --first --last`.
  - Both: frames of at least 560 px wide for a two-cell strip. At 480 px the sheet is upscaled on
    a desktop screen (two cells are about 500 device pixels there) and reads softer than the rig
    it hands over to, so the fur sharpens at the swap; on a phone 480 px is enough.
  - Both: end on the approved drawing itself, not the model's copy of it (the roll's settle
    take ended 14/255 off the lying drawing and needed two dissolve frames).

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
and snores, the amount breathes with it, nine tufts keep drifting (since the second pass: warm
beams and dandelion seeds, see below). Before this the screen stood still once the count had
ended.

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
  **named**: the title drops over the amount in Floppy Cream, both jump, tufts burst, and the
  level's sound plays (`SmallWin.svelte` with `title`; 1.5 s). Each level has its own show since
  the second pass (below).
- **EPIC and MAX** (250× and more: under one a session even in Fluffle) get the full scene.
  (A first cut at MEGA would have put about three scenes into every Fluffle session.)
- **In a bought feature** a free spin's level still counts from the base bet: a 48× spin in a
  110× Flop Time is named SUPER WIN. (Before, the rule "a bought feature's win is big only above
  its price" also silenced every spin inside it, and bought features are what a reviewer
  plays.) Only the scene keeps the price's rule: a spin that pays less than the feature cost is
  named, not staged. The feature's total is unchanged: it is a big win only above the price.

Code: `SCENE_FROM` in `bookEventHandlerMap.ts`.

### Win and feature screens, second pass (2026-12-07)

After the second blind review (overall 5.7, effects 5), which named four things on these
screens: the total's amount met PRESS TO CONTINUE at the sunrise; stuffing puffs covered the
titles and were the only effect in the game; the named win in Flop Time had no show of its own;
parts of the scenes still read as text cards. Lead's work under the user's mandate; not judged
by the user.

**Things in the air, one kind per moment** (`game/airborne.ts`, new; the stuffing in
`game/feather.ts` is unchanged). Each kind is one picture drawn once on a 2D canvas, navy
outline, shared by every sprite (no Graphics built while they fly):

| Kind           | Drawn                                                    | Motion                                                                |
| -------------- | -------------------------------------------------------- | --------------------------------------------------------------------- |
| Dandelion seed | cream parachute of 9 rays on a thin stalk, 44 × 60 u     | lifts quickly, then sails up slower, swaying under its parachute      |
| Leaf           | two-tone leaf with midrib, green or dusk gold, 60 × 34 u | flutters: turns over about its long axis (width through zero), rocks  |
| Sun beam       | soft warm beam, 120 × 600 u, fades to its sides and foot | added onto the picture, leans in from the upper left, breathes slowly |
| Shade          | soft round navy shade, gone at its rim                   | under a named win's words on the board, for the 1.5 s it stands       |

No sparkles, glints, light specks, gems, coins or sun rings. Everything in the air passes
**behind** the words (the air layer lies under the text in every screen), and bursts of
stuffing now leave from both ends of the words outward, never across them.

| Moment          | What is in the air                                                                                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Small win       | two dandelion seeds lift off each winning cell (up to 8 cells), 0.95 s; until now two tufts per cell                                                                                           |
| Named BIG       | 12 tufts out of both ends of the words                                                                                                                                                         |
| Named SUPER     | 14 tufts, and a gust carries 12 green leaves across the board behind the words                                                                                                                 |
| Named MEGA      | 14 tufts, 14 gold leaves, three beams of low sun lean over the board for about 1 s                                                                                                             |
| Scene BIG       | 14 tufts out of both sides of the words (was 18 from the middle, over the title)                                                                                                               |
| Scene SUPER     | + a gust sweeps 14 leaves across the screen, left to right, 1.7 s                                                                                                                              |
| Scene MEGA      | + four beams of low sun; 16 gold leaves and 10 tufts fall (was 26 tufts)                                                                                                                       |
| Scene EPIC      | + the beams turn to moonlight (cool tint, 45% weaker); 14 dandelion seeds rise slowly through the night                                                                                        |
| Scene MAX       | + a storm: 14 more tufts and 10 green leaves                                                                                                                                                   |
| Flop Time total | the opening tufts; then warm beams of the coming morning breathe behind the headline, seeds sail across                                                                                        |
| Flop Time intro | tufts out of both ends of FLOP TIME; its gust tears 16 leaves off the tree, blown left over the meadow, 1.9 s; while it waits, 8 leaves drift down (were 10 tufts); three beams of the low sun |

**Named wins in Flop Time** (`SmallWin.svelte`, `title` + `level`; still 1.5 s, the round never
waits, no dim). The amount stands at once; the name comes in 120 ms later over 300 ms; each
level is bigger than the one before:

| Level | Name's height (amount = 100) | Amount size | Entry                                 | Give on landing | Knocks (`hit`)              | Shade |
| ----- | ---------------------------- | ----------- | ------------------------------------- | --------------- | --------------------------- | ----- |
| BIG   | 62                           | 140         | drops 300                             | 12%             | 0.6                         | 46%   |
| SUPER | 72                           | 152         | drops 380 and swings in from −0.2 rad | 16%             | 0.8                         | 58%   |
| MEGA  | 84                           | 164         | comes in from close up (1.8× to 1×)   | 20%             | 1.0, then 0.55 after 430 ms | 70%   |

"Give" is one soft swing (wider and lower, then back, 260 ms); the amount jumps with it. The
level's hit sound now plays as the name lands (420 ms, turbo-scaled) instead of at the start.

**The scenes no longer stand still as cards:** a title that lands gives once (16%, 260 ms) and
then breathes 1.5% on a 2.8 s cycle; FLOP TIME on the intro gives 18%. A title knocked off by
the next level fades as it falls ((1 − t)², 420 ms), so it is gone before it reaches the words
below it.

**Long amounts.** The scene's amount, with its jumps and breath, is never wider than 94% of the
screen (a jump could push a 14-character amount past both sides). The spin win and the named
win on the board had no width limit at all: their amount is now no wider than 96% of the board
and 94% of the screen.

**The total and PRESS TO CONTINUE.** The words' place is one function now (`game/pressSlot.ts`),
read by `PressToContinue.svelte` and by the scene. On a total the amount (and the title and the
rabbit on it) moves up until it stands at least 150 board units, and three times the words'
height, above them (at most 190 units up), and shrinks only if it still must. The words fade out
in 140 ms as soon as the screen is left (`label={show}` in `FreeSpinOutro.svelte`, also on the
intro), and on a total the amount no longer flies to the WIN field (the HUD is hidden then; it
fell through the words at the sunrise): it rises 60 units and fades where it stands. A spin's big
win still flies to the WIN field.

**Cost.** The big win scene had up to 70 tufts (each about 20 Graphics, all stirred every frame);
now at most 38 tufts plus 54 sprites. The dim of the scene and of the intro was cleared and
redrawn every frame; it is now one rectangle drawn once and stretched.

Reduced motion keeps all timings; it drops the falls, overshoot, give, knocks and everything in
the air; beams and shade still fade in and out. Turbo runs every clock faster.

Evidence: `reports/review/floppy-lop-2026-12-07-rework/33-screens-*.jpg` (before and after,
desktop 1280 × 800 and phone 390 × 844), stepped with Playwright's clock from the `&wins=1`
events, not from played rounds.

### Win screens, third pass (2026-12-07, after the strict blind review at 5/9)

The review (`50-blind-review.md`) named on these screens: seeds as paper fans, half a cell big,
from every winning symbol and out over the frame (fault 1); a big win that is "a label and a
count over a board dimmed a little", the rabbit half under the title, a 400× count of about 13 s
(2); BIG to SUPER crossfading two titles (10); small amounts bare on the symbols (10); the
total's tier label on the rabbit's face (9). Lead's work under the user's mandate; not judged by
the user. Some numbers of the second pass above are replaced here.

**Small-win seeds** (`SmallWin.svelte`, `game/airborne.ts`). Only a **high** symbol lets a seed
go: one per high cell, at most 5, at that cell's own turn in the win (`act.delay`); a line of low
symbols lets none, so the symbols' own win acts carry the win. Size 1.15–1.35 (about a quarter of
a cell, was 2.2–2.8 and two per cell), 1.25 s, rising 80–120 units and never past the board's
inner edge (40 units kept from each side and the top). The seed is redrawn: a **round white fluff
ball** (radius 11 u, fuzzy rim of 28 hairs, soft navy halo) on a darker, longer stalk; a half-ball
tried in between read as an umbrella.

**Every amount stands on a soft shade** (the navy round shade, no panel): 30% under a win below
the bet, 40% above it, sized to the line (1.3 × its width + 160, 2.3 × its height); the named
wins keep their 46/58/70%.

**The big win scene is one column** (`BigWinScene.svelte`, rebuilt): (FLOP TIME WON,) the rabbit,
the level's title, the amount, top to bottom, with gaps of 44 / 30 / 18 units; nothing in it
covers anything else. It is centred in the screen (a spin, at most 60 units past the panel's top)
or in the panel down to PRESS TO CONTINUE (a total: at least 70 units, and 1.6 × the words'
height, above them). A column too tall for its room is made smaller as a whole, never
overlapped. The rabbit comes at every level now (from BIG, 220 ms in; on a total 650 ms), at
scale 1 (762 × 314 u, was 0.8 and only from SUPER, lying on the title's letters).

(EPIC, MAX, the title's ribbon and what falls were changed later the same day: see "After the
third blind review: what the user agreed to".)

**Every level is its own show (2026-12-08).** The blind review of 2026-12-08 named the scene as
its first finding: "one picture for five levels, MAX WIN looks like BIG WIN and is over in about
7 s". What the rabbit does now tells the levels apart, and it is all drawings the board already
plays (the sitting rig, the flop sheet, the lying rig, the roll sheet): no new pose. Lead's
design after the user's "setuju, lanjutkan" to the work order; **the user has not judged it**.

| Level | Scrim         | Light behind the column | Title's tint | Rabbit                                                                                  | Rabbit / title grow    |
| ----- | ------------- | ----------------------- | ------------ | --------------------------------------------------------------------------------------- | ---------------------- |
| BIG   | 70% malam     | 10%, warm white         | cream        | drops in **sitting up** (`land`, `idle`), perks its ears 0.7 s later (`win`)            | 1.0 / 0.86             |
| SUPER | 74%           | 20%, warm white         | `#ffe9ad`    | **flops** onto its belly (the flop sheet, 0.95 s; knock 0.7 as the belly lands)         | +8% / +7%              |
| MEGA  | 78%           | 28%, amber              | `#ffc67a`    | **rolls** right round (the roll sheet, 1.35 s, 120 u off the title, knock 0.6, a plop)  | +8% / +7%              |
| EPIC  | 84%           | 26%, moonlight          | `#e9efff`    | `doze` into `sleep`, snores                                                             | +8% / +7%              |
| MAX   | 74% `#6e440c` | 70%, gold               | `#ffd04a`    | wakes with a `start`, hops 230, then goes on: a roll, a hop (230), a roll, ...          | +8% / +7%, amount +20% |
| total | as the level  | as the level (BIG 14%)  | as the level | drops in lying, asleep; `win_sleep` at each level, a small hop; MAX: `start`, sleeps on | as above               |

- **The sitting rabbit** is shown at the lying rabbit's drawing scale (1.18 times its size beside
  the lying one on the board), so it fills its place in the column; the flop's frames shrink from
  that to the board's proportion while it falls, and slide so that it sits and lies in the
  column's middle. The column is 157 u taller while it sits.
- **One act at a time.** A level reached while the rabbit is in a sheet waits for it (a count
  that passes all levels: flop at SUPER, roll at MEGA, doze at EPIC, each inside its stage). A
  count that is already past BIG when the rabbit arrives, a feature's total and reduced motion
  bring the rabbit lying, and it reacts with its lying rig as before (hops 90 / 150 / – / 230).
- **MAX is morning:** the night's scrim turns to gold (`#6e440c`, 74%) over 0.9 s, the beams
  turn gold and twice as strong, the light behind the column is the strongest, a flash of warm
  light (50%, 0.38 s, under the column) strikes with the level, the title is 14% larger, and the storm is 26 tufts
  and 18 leaves. The rabbit's acts of joy go on for as long as the win stands, a roll and a 230 u
  hop in turn, 140 ms apart; a landing throws stuffing again at most every 1.3 s.
- **Nothing stands still while the win shows.** An awake rabbit with nothing to do perks up and
  makes a hop every second (130 u sitting, landing on its rig's `land`; 96 u lying; a soft knock
  of 0.2; a first build's 64 and 56 u hardly showed on a phone). **The count's end is a beat of its own** (`done` from `Win.svelte`): the amount
  jumps, stuffing bursts again, a rabbit that is free hops 150 u (asleep it lifts an ear). MAX is
  reached at that moment and has its own.
- **How long a big win stands after its count** (`components/Win.svelte`, `STAND`): 0.9 s (was
  1.2 s), EPIC 1.5 s, MAX 4.2 s (a free spin's: 0.7 s, MAX 3 s). EPIC and MAX are only reached
  when the count ends, so they had 1.2 s to be seen. A press ends it sooner.
- The sheets play on the board's own curves and lengths (`FLOP_PLAY`, `ROLL_PLAY` in
  `game/rabbits.svelte.ts`) with the board's sounds (`sfx_rabbit_flop`, `sfx_roll_turn`,
  `sfx_roll_plop`); turbo halves them.
- **Room above a rolling rabbit.** A rolling rabbit reaches about 270 u (times its scale) above
  its lying top: its drawing at its highest, swollen by 12%, and the hop. At MEGA and at MAX
  the column and that reach must fit between the screen's top and the column's bottom, so on a
  low screen (desktop) the column is a little smaller and lower meanwhile; on a phone there is
  room above it anyway. (First build: the rabbit left the top of a 720p screen at MAX.)
- **A total keeps its own acts:** its rabbit sleeps under FLOP TIME WON, so it does not roll or
  go on celebrating; its hops stay inside the gap under the headline (38 u; a 90 u hop crossed
  the headline).

**Blind reviews (2026-12-08): 4 → 5 → 5, target 7 not met.** Pictures only, fresh reviewers. The
old scene 4, the first build 5 (an unlabelled pair; "far less likely to draw the tag" but still
"Poor animations: yes, from at least one reviewer"); after the second round (MAX as morning, the
count's end beat, stand times) another fresh reviewer again 5: "no longer the static big win
failure, but reads as modest". The last two changes (the rabbit keeps moving after the count, the
flash under the column) were checked in pictures but not reviewed again. What the reviewers still
name is design, not tuning, and each point touches a decision of the user's, so the fixing
stopped here:

- no full-screen takeover: board, logo and HUD stay in view (the user's "no backdrop behind the
  win", 2026-12-04);
- no designed title plate or banner (no boxed elements on game art, 2026-12-05);
- no themed material pouring (coins, a heap); the tufts and leaves read as generic;
- EPIC grows darker as the win grows (the night idea); BIG and SUPER, MEGA and EPIC still close;
- the roll's frames read off-model (wool like rope, thin legs); the sheet is approved;
- the column is small on a desktop; a max win's count jumps through MEGA and EPIC; "$10,000.00"
  is tight on a phone.

Evidence: `reports/review/floppy-lop-2026-12-07-rework/75-bigwin-*` (first build) and
`76-bigwin-*` (second round; `76-bigwin-big-phone-100ms` and `76-bigwin-max-phone-100ms` are the
last build). Not judged on a real phone, by ear, or for frame rate.

**Full blind review 3 (2026-12-08): 5, fails at the 6/9 line** (`80-blind-review.md` and
`80-blind-*.jpg` in the same folder; frontend without the bet bar and menus). Assets 5, tidiness 5,
animation 6, effects 5, sound 6 (not heard). Predicted tags: Low quality assets ×2, Poor
animations ×1 (at risk of ×2). Idle motion is no longer a finding (every screen above 1.8). Its
list, in order: four of eight symbols are A K Q J and symbols fill 55 to 65% of a pale cell; the
board is plain squares and losing cells go grey; the win amount stands on the symbols with no
backing ("$1.92K"); anticipation is a flat blue band drawn by code; BIG and SUPER are plain; the
roll is untidy (number, line, face); the background reads generic; intro and total are loosely
composed. Two findings were bugs and are fixed: PRESS TO CONTINUE stood for one frame at full
size in the screen's corner (`PressToContinue.svelte`: unseen until placed), and the welcome's
tree had no crown, which only a test clock installed late does (the wind's clock in
`game/breeze.svelte.ts` took a negative step; guarded there, in `Board.svelte` and
`Crest.svelte`; the guard put in `Background.svelte` earlier was not the cause).

The scrim was 42%. The light is the new `halo` (a soft round light, no edge or ring, added on
the picture). What flies stays as in the table above (tufts, SUPER's sweep, MEGA's rain and
beams, EPIC's seeds, MAX's storm). A hop is one rise and fall (460 ms) and ends with a knock
(0.5); sizes ease over 420 ms. The Z's of the snore go out past the head and only a little up,
so they stay in the rabbit's space (they crossed the total's headline).

**A level's title swaps on the knock:** the old title shrinks to 65% and fades in place
((1 − t)², 150 ms); the new one grows into its place (from 50%, back-out, 320 ms) after 110 ms,
when the old one has gone (2026-12-08; it was 240 / 380 / 220 ms, and for a third of a second
no title could be read). Titles no longer travel (dropping in from above, a title crossed the
rabbit).

**The count lasts at most 6 s** (a free spin's 4.5 s), however many levels it passes: the
stages share it (`winLevelMap.ts`, `winClimb`; a stage is at most 2.2 s, was 3 s each, so a
400× win took 12.6 s). The stages between levels run at an even pace, so the count no longer
seems to stop at each level; the last stage eases in. A press still finishes it.

Reduced motion: no fall, hop, knock, growth curves or air; the rabbit's rig animations, the
scrim and the light stay. Evidence: `41-screens2-*.jpg` in the same folder (`before-*` are the
review's own pictures).

### The board is a bed

**Calmer board (2026-12-08).** The user: "bayangan di bawah symbol dan kancing di sudut sudut reel
membuat board terlihat ramai dan suram". Removed: the contact shade under each symbol and the
tufting buttons. The pads are nearly flat (a breath of shade at the seams) and the sheet between
them is close to their tones (`#a9cfa6`, Flop Time `#cf9f6c`). Where the text below still speaks of
buttons, tufting or a contact shade under symbols, this paragraph wins. The board's depth comes
only from the frame's shade on the quilt.

**Symbol tone pass (2026-12-08).** After the board went pale the user asked whether the symbols were
too dark. Kept as a whole (their depth is what lifts them off the pale pads); three were adjusted by
code, no new art: Q (L3) and the mask (H2) had their coloured shadows lifted (mean L\* 41.6 → 45.0
and 45.6 → 48.0), J (L4) is lighter and cooler, silver instead of dull grey (L\* 64.5 → 70.1).
Script `output/floppy-lop/art/painted/tone.py` (sources before it in `roll/<ID>.pre-tone`), then
`install.sh L3 L4 H2`.

The user, 2026-12-07, after the first pass of this rework: "ubah design board, semua yang
berhubungan dengan board, mulai dari frame, box, efek menang, line menang, anticipate.
tambahkan efek gerakan saat menang, yang memberikan effect saat key moment. misal berguncang,
atau background juga berguncang, pikirkan hal yang bagus." The blind review of the first pass
had called the board pale, its frame thin and a win "only dim and stitches".

The idea: the board is the rabbit's bed. It stands in the meadow as a solid thing, and what
lands on it is felt.

| Part                         | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frame                        | A painted wooden bed frame in the background's own style: four honey-wood rails 58 units thick and a turned post at each corner (`static/assets/bg/frame.webp`, loaded with the meadow), with a 16-unit front face below it, so the bed reads as a solid block seen a little from the front. It stands on the grass on a tight dark contact shadow and throws a soft wider one; it shades the quilt under its top rail. In Flop Time it takes the late light by tint. |
| Cells                        | The pads of a tufted quilt: stuffed, with rounded corners, the cell's own colour in the middle (the symbol stands there, so the symbol contrast is as before) and darker toward the seams. A darker sheet shows between them, with a tufting button where four pads meet (a domed cloth button with two thread holes, sunk into a dimple of shade over the pads' corners). The two alternating tones and Flop Time's tones are unchanged.                             |
| Landed pillow                | A night-blue pad grows from the middle of the cell (260 ms, a little over its size and back) and reaches over the gaps round it.                                                                                                                                                                                                                                                                                                                                      |
| Rabbit's cells               | The wild tone as one blanket with rounded corners, joined across the gap.                                                                                                                                                                                                                                                                                                                                                                                             |
| Winning cell                 | Its pad swells once (8%, 13% for the pillows that start Flop Time), turns warm gold-cream (the book's, H4, a warm apricot `#ffcfae` with a coral light, so the yellow book keeps its edge), has a warm light under the symbol and gold piping round it on a navy line. All behind the symbol (the 2026-12-02 rule), column by column from the left. The symbol itself jumps (below).                                                                                  |
| Everything else during a win | Goes into a warm shade, by value: pad, sheet and buttons are multiplied by `#93877f`, the symbols on them by `#b9b2ab`, so they keep their colours and stand off their pads (before: everything by `#a98e86`, which read as brown mud; before that a cold night blue `#95a2ca`). The rabbits keep their light.                                                                                                                                                        |
| Win line                     | A gold ribbon runs through the line's cells from the left in the first 0.6 of the win and stays. It lies on the quilt behind the symbols and the rabbits, everywhere; its head is the ribbon's own wider, pale tip while it is drawn. All lines at once, no added time.                                                                                                                                                                                               |
| Anticipation                 | The awaited column turns night blue from the top as before, with gold down both its sides and a shaft of light falling in over the top rail (the sun's by day, the moon's in Flop Time). It builds in three stages while the column spins (below). Every other column goes into the shade, except the pillows that have landed. The feathers stay.                                                                                                                    |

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
  frame picture is placed by its opening, not its middle (`FRAME.open`, measured by `export.py`). Nothing of the bed may
  begin exactly at a rail's edge; start it under the wood.

Code: `components/Board.svelte` (the bed and everything on it), `game/bed.ts` (the pictures of
light and shade, painted on small canvases and tinted), `game/impact.svelte.ts` (knocks, waves,
the tremble), `components/Background.svelte` (the meadow's share), `FRAME` in `constants.ts`.
Frame source and build: `output/floppy-lop/final/board/v2` in the stake-engine workspace
(`prompts/frame.txt`, `frame-1.png`, `export.py`, which cuts the painted corners and rails,
rebuilds them at the board's proportions and prints the numbers `FRAME` holds). `game/quilt.ts`
(stitches) is now used only by the welcome cards.

The board takes more room round its cells than the quilt's border did (68 units instead of 30;
52 before the frame was thickened), so on a phone the cells are about 7% smaller than with the
quilt (2.8% smaller than with the first frame).

**After the second blind review (2026-12-07).** It scored the game 5.7 and named five things on
the board; each was changed (lead's work, not judged by the user):

| Named                                                                 | Now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The frame reads light, "a craft photo frame, not a solid main object" | Rails 42 → 58 units, posts grow with them (overhang 12 → 17 units). `export.py` adds a front face 16 units deep (and a quarter of that to the right, light from the upper left): the frame pushed down step by step, each step taking the wood from a row further up the rail, so the face carries the rail's grain, at 66% brightness at its top edge to 36% at the ground. Outside the opening only. A contact shadow (blur about 28 units, alpha 0.85) lies right under the bed, the soft shadow below it grew (alpha 0.5 → 0.55, 40 units under). No new painting; no image spend. |
| The buttons read as stray dots                                        | A tufting button (`bed.ts`, `button`): 30 units across, domed, lit from the upper left, a sunk ring and two thread holes, its shadow below it, in a dimple of shade 96 units wide that darkens the pads' corners; drawn over the pads. Its cloth is the quilt's cream 30% toward the sheet, so it tufts the quilt and does not shine out of it. The letters' own sewn buttons echo it.                                                                                                                                                                                                 |
| The shade is a cold slate blue                                        | `SHADE` `#95a2ca` → `#a98e86`, a warm dusk (brownish rose); the winners keep their gold-cream pad, light and piping, so they still stand clear.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| The ribbon is thin and pale and nearly vanishes on the gold pads      | Width 16 → 24 units of amber `#f2a516` (was the gold `#ffc53d`, close to the winning pads) on a 36-unit navy edge (was 25), a 7-unit pale core `#fff3c4` set 3 units high, and a soft drop shadow (44 units, 7 down, 28%). Drawn in the same two places (on the pads, and on a rabbit's blanket behind the rabbit), so it reads alike on gold, cream and green pads and blankets.                                                                                                                                                                                                      |
| Anticipation has no build                                             | Three stages, by how long the awaited column has spun: 1 from 0 ms, 2 from 330 ms, 3 from 660 ms (the column waits about 1 s, `SPIN.anticipation`); a second awaited column in the same spin starts one stage higher, a third at stage 3. Each stage eases in over 110 ms and comes in with a flare of the light (dying in 240 ms). See below.                                                                                                                                                                                                                                         |

| Stage | Rest of the bed in shade | Gold sides (units) | Light down the column (alpha)        | Light breathes every | Tremble (units, sideways / down) |
| ----- | ------------------------ | ------------------ | ------------------------------------ | -------------------- | -------------------------------- |
| 1     | 45%                      | 10                 | 0.24, 67 units wider than the column | 0.65 s               | none                             |
| 2     | 70%                      | 14                 | 0.34, 89 wider                       | 0.51 s               | 2.1 / 1.6                        |
| 3     | 95%                      | 18                 | 0.44, 112 wider                      | 0.37 s               | 4.2 / 3.2                        |

(Plus up to 6 units of gold and 0.3 of light in each step's flare.) Reduced motion keeps the
stages and their light and drops the tremble and the breathing. The sound is unchanged. The
column's timing is the reels' own: the build adds no time to the round (the tempo rule).

**The ribbon's head no longer passes over the symbols.** It was there so the reviewers would see
a line being drawn, against the user's rule of 2026-12-02 (win markers behind the symbol). With
the ribbon wide and dark-edged, the line is seen being drawn between the symbols, so the head is
now the ribbon's own tip, 10 units wider and pale, behind the symbols like the rest of it
(`drawHeads` is gone).

Measured on the stepped replays of 2026-12-07: nothing of the bed begins at a rail's inner edge
at phone size (3×): the sheet runs under all four rails. Evidence: `30-board-*.jpg` in
`reports/review/floppy-lop-2026-12-07-rework` (stake-engine workspace).

**After the third blind review (2026-12-07, overall 5).** It found that the symbols themselves
hardly move on a win, that the rabbit's spreading blanket sliced the symbol next to it in half,
that the board flashed bright between anticipation and the win, that the dim read as brown mud,
and that the book vanished on the gold pad. Lead's work, not judged by the user.

- **Every winning symbol jumps** (`game/winPop.ts`, used by `WinRigs.svelte` round the rig and by
  `Board.svelte` for a symbol with no rig). The rigs' own win acts are drawn inside the cell and
  read as a twitch at 66 px; now the whole symbol, its rig playing inside, crouches (80 ms,
  squash 7% wide / 10% low), leaps off its pad (170 ms), hangs there larger and rocks once each
  way (330 ms), drops (160 ms) and lands with a squash (120 ms): 860 ms in all, inside the time a
  win is already shown. Highs leap 38 units and grow 26% and rock 0.09 rad; lows 24 units, 16%,
  0.05 rad; a five in a row or a line a rabbit multiplied 10× or more half as much again. The top
  row leaps half as high, so it stays inside the top rail. Each symbol starts on its column's
  turn, now 90 ms apart (`WIN_STEP_MS`, was 70), which is about the pace of the ribbon along the
  line; a rabbit's number turns gold 0.1 s later than before. One loop sets only the holders'
  transforms (no Graphics are rebuilt). Reduced motion: a 6% to 10% swell in place, no leap.
- **A contact shade under every symbol** at rest (warm dark `#3b2612`, 30%, 70% × 17% of a cell
  at its foot): it shrinks by 30% and pales by half as the symbol leaps, and gives the pale and
  yellow symbols an edge on pale pads. Not under the pillow, a rabbit or a blanket.
- **The blanket no longer cuts a symbol.** While it spreads with a flopping rabbit (and over the
  third cell in a Big Flop) it is drawn under the symbols, with a rounded leading edge piped in a
  darker tone of its own; the symbol on that cell is tucked away before the edge reaches it
  (smaller by 30%, pushed 20% of a cell away from the edge and 12% down, faded, gone at 45% of
  the spread). The covered neighbour does not reach over a cell that is still being spread over.
- **No flash between anticipation and the win.** When the waiting ends, the columns that were in
  its shade keep it for 520 ms and then brighten over 380 ms; a win's dim (120 ms in) takes over
  from it on the way.

Evidence: `42-board2-*.jpg` in the same evidence folder.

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

### The reel symbols are painted like the world (2026-12-07)

**Decided** (user, 2026-12-07): "ubah semua symbol dan karanter jadi gaya dunia lukis". A style
test on H1, H3, L1, S and both rabbits was shown the same day and approved with "setuju"
(evidence `35-painted-style-compare.jpg`). The nine reel symbols were then rolled out in that
style and are in the game. The rabbit followed on its own the same day, with its shape and
colours kept: see [The rabbit is painted](#the-rabbit-is-painted-its-shape-and-colours-kept-2026-12-07).

**The painted style** (what "approved" means, for any later symbol):

- Modelled volume like the background's tree house and bed posts: warm sunlight from the upper
  left, a soft core shadow to the lower right, a faint warm bounce, smooth brush blending.
- No navy sticker outline. A crisp outer line on the whole silhouette in deep warm brown
  `#3a2a24` mixed a little with the local colour (35%), 7.5 px at the 512 cell, about 1 px at a
  66 px phone cell. It is added by code (the image model will not hold a dark outline). The style
  test used 5 px; at phone size that line vanished and the set read softer than the old one, so
  the roll-out uses 7.5 px. The silhouette is never soft (the painted edge is tightened to about
  1 px of anti-aliasing).
- Thinner inner lines in each shape's own deepest shade (drawn by the model).
- Quiet material texture: wood grain, canvas, felt fuzz, cotton.
- The same big shapes as before; nothing smaller than reads at a 70 px cell.
- Each symbol keeps the hue, lightness and silhouette of the symbol table, a little more
  saturated than the world: the finish multiplies colour by 1.14 and contrast by 1.06, locks the
  main fill's hue to the table where it drifted more than 3°, and lifts L4's silver felt by 6 L*
  (it came out darker than the table).

**Route** (the test proved it; scripts in `output/floppy-lop/art/painted/`, stake-engine workspace):

1. Each painted drawing is an edit of the approved drawing (`final/pick/<ID>.png`) on the same
   1024 canvas, with the painted background as style reference (`src/style-ref.png`). Prompts are
   beside the results (`b/*.txt`, `r/*.txt`).
2. Moving parts that lie over another part are made again from the painted drawing by
   remove-only edits (and one "only this part"), checked with `art edit`: the chair without its
   cloth and the cloth alone, the mask without its pupils and with its eyes closed (the lids), the
   clock without its hammer, each letter without its button. One-piece layers (the book, the
   pillow) are cut with the old layer masks.
3. `rollout.py` places every drawing on the rig's 512 cell exactly as the approved one was placed,
   moves it back by one whole-pixel shift onto the old silhouette, cuts the layers (the cloth by the
   cloth-only edit, the rails in front of it from the bare frame where the drawing equals it; the
   button as a circle round its face, so no felt comes with it), redraws the code-drawn parts in the
   style (the clock's ring arcs in the outline brown; the pillow's five stuffing tufts lit from the
   upper left with a brown edge) and does the finish above. The woolly SCATTER plaque is laid over
   the finished pillow as before.
4. `install.sh` puts the layers in `rig/<ID>/layers` (the navy layers are kept in
   `rig/<ID>/layers.navy`, the navy still as `still.navy.png`), builds each rig with
   `tools/rigby/build.py --view --to … --webp`, and `stills.py` writes the game's stills. Each
   rig's `rig.py` and `anim.py` are unchanged; boxes moved by a few pixels, pivots of the moving
   parts (pupils, lids, buttons) were measured again on the painted parts.

**Masters now:** each symbol's master is its painted drawing: `b/H1.png`, `r/H2.png`,
`r/H3.png` (drawn again: the test's clock had drifted about 8° toward green and had a double
edge), `r/H4.png`, `b/L1.png`, `r/L2.png`, `r/L3.png`, `r/L4.png`, `b/S.png`; their remove-only
edits are `r/<ID>-*.png`. The finished parts are `rig/<ID>/layers`, the still `rig/<ID>/still.png`.

**In the game:** the rigs (`static/assets/rig/<ID>.*`, one WebP page each, 18–80 KB, 351 KB for
all nine) and the stills (`static/assets/svg/symbols/<ID>.svg`, a 420 px WebP in the SVG the game
already loads, 19–68 KB). The board, the pay table in the info sheet, the crest, the welcome
screen and the buy-bonus cards all load those stills, so no game code changed.

**Measured:** silhouette overlap with the old drawing 0.95–0.98 (IoU); main fill hue against the
table within 4.5° on every coloured symbol (H3 teal 181° against 184°); in the readability check at
a 66 px cell the closest pairs are no closer than in the old set under deuteranopia and protanopia
(lowest ΔE 6.5 and 8.1, old 6.0 and 6.5). Grey-value pairs that differ only in value (H3 and L4,
H2 and L3, H4 and the pillow) differ in shape and tier, as they did before. Evidence:
`36-painted-symbols-*.jpg`.

**Known:** the book's right cover shows a small kink near the spine at the top of its big flap
(`win_big`, 3 frames). It is in the rig's mesh and was there before the repaint; it was not
changed here. The game's own flying tufts (`game/feather.ts`, win effects) still have the navy
edge.

### The rabbit is painted, its shape and colours kept (2026-12-07)

**Decided** (user, 2026-12-07): the rabbit keeps its approved shape and colours. Three new rabbit
shapes were shown (A big face, B clear profile, C sable points; `output/floppy-lop/art/rabbit-v3`,
evidence `37-rabbit-candidates.jpg`) and all three were rejected: "tidak, aku lebih suka bentuk
dan warna kelinci yang sebelumnya" (no, I prefer the shape and the colour of the rabbit as it
was). So only the rendering became painted, like the symbols: proportions, pose, face, ear shape
and colours are the master's; no new pose. This replaces the line above that the rabbit was
"being redesigned separately". Do not offer new rabbit shapes or colourings again unless asked.

**Also decided** (user, 2026-12-07): "garis tepi kelinci dibuat lebih gelap dan telinga lebih
kontras supaya terbaca di atas selimut" (make the rabbit's outer line darker and the ears more
contrasting, so it reads on the blanket). Chosen numbers:

- **Outer line:** deep brown `#2c1e19` (L\* 12.8; the old navy `#1f2a44` was L\* 17.3), unmixed,
  10 px at the sitting rig's 512 canvas and 8.5 px on the lying rig (shown 1.18×, so about 10 on
  the cell), as heavy as the old navy line (9 and 8 px measured). The symbols' finish line is
  `#3a2a24` mixed 35% with the local colour, so the rabbit's is clearly the darker.
- **Ears:** the master's grey-brown taupe hue held (hue 28-31° in Lab, chroma 8; the painted edit
  had drifted to a chestnut 60°, chroma 18), one step deeper: mean L\* 46 against the master's 53
  (`#7d6a67` against `#8e7a79`), with a firm line round each ear (5 px sit, 4.5 px lie, same brown).
- Wool, muzzle, eye and nose stay on the master's colours (below).

**Masters now:** the painted drawings `output/floppy-lop/art/rabbit-painted/sit.png` (1024, the
master drawn at 1.8× with its rig canvas at (52, 70)) and `lie.png` (1536×1024, 1.8×), each an
edit of the approved rig drawing (`src/sit-master.png`, `src/lie-master.png`) with the painted
background as style reference; the lying one also had the finished painted sitting rabbit as
reference, so the two poses are painted alike. Their edits (all `art edit` PASS, the eye edits
one small place): `sit-noear`, `sit-body`, `sit-closed`, `sit-half`, `lie-noear`, `lie-body`,
`lie-closed`. Prompts beside them (`*.txt`). The navy layers are kept in
`rig/rabbit_sit/layers.outlined` and `rig/rabbit_lie/layers.outlined`.

**Route** (`build.py sit|lie`, `export.py` in that folder):

1. Each drawing is moved back by one whole-pixel shift onto the master (sit 1 px, lie 1 px at
   1.8×; under a rig pixel) and brought to the rig canvas.
2. Cut by the old layers, so `rig.py`, `anim.py`, the pivots and the boxes stay (only the front
   ear's box grew, by up to 3 px): front ear = what the no-ear edit took away, by its own paint;
   head = the no-ear edit in the old head mask (the cheek under the ear is painted); body = the
   body-only edit (the chest under the head is painted); back ear and tail = the drawing where they
   show, the old layer recoloured behind the head and body; eye states from the eye edits.
3. Colour hold per region of the old layer (wool, muzzle, ear): the painted lightness spread is
   mapped onto the master's, chroma moved onto the master's mean; ears one step deeper (above).
4. The lying body's fine texture is kept at half strength (it came out busier), the lying head is
   sharpened a little; then the outer line (drawn only where a layer shows at rest, so it never
   rides on a covered layer), the ear lines, a line on the tail's outer edge, and a line on the
   body's own edge where the back ear lies behind it (the chest under the jaw), so no lineless gap
   opens when that ear swings out in `start`, `win` and `tip`.
5. `export.py` builds both rigs into `static/assets/rig` (WebP pages, about 70 KB each), writes
   the rabbit stills the game and menus use (`svg/rabbit/land`, `land-asleep`, `flop`,
   `flop-asleep`, `bigflop-asleep`) and runs `scripts/art/mode_icons.py` (Snuggle, Fluffle cards).

**Measured (rig canvas):** silhouette overlap with the old drawing 0.990 (sit) and 0.996 (lie);
mean colour against the master's, Lab ΔE of the means: wool 0.1 / 0.2, muzzle 0.5 / 0.3 (sit / lie);
ears as chosen above. `tools/rigby/consistency.py` (`rabbit-painted/cons`): painted lie against
painted sit: every row passes (ear length +1%, slenderness +4%, head size -4%, head shape 0.94,
body +12%, texture business -2%, crispness 101%) except line thickness, 8.0 against 6.0 px. That
row is the median over all parts together and steps between whole values; per part the body lines
are 8.0 (lie) and 8.2 px (sit), and on the stills the outer line is 9.6 px (sit) and 8.4 px (lie,
shown 1.18×), the old navy's 9 and 7.9 px. Against the navy master the shape rows
pass (ear length +1/+2%, head size 0/-4%, head shape 0.998/0.941, body -1/+10%, texture +6/+4%),
while its colour and line-colour rows fail by design (they test flat fills and the navy line) and
crispness reads 71/71% (a painting is softer than flat fills). Grayscale at the phone cell
(`readgray.py`), outlined → painted: L\* step across the silhouette on the cream cell 73 → 77, on
the green cell 69 → 74, lying on the blanket 67 → 71; wool against ear 34 → 38 (sit) and 35 → 41
(lie).

### The two sheets painted (2026-12-07)

The flop and the roll were made again from the painted drawings, so the sheets no longer show
the old navy-outlined rabbit for their second or so. Both start and end on the approved painted
drawings themselves (the stills in `output/floppy-lop/seq/painted/`, made from the new rigs'
layers: `sit`, `lie`; the lying one cut to 1024×512 as before), placed by `seq space` at the old
spaces' size and place (1050×560 art px, sitting at x 256 ×1.0, lying at x 525 ×1.18; outline
overlap with the old spaces' drawings 99.0% and 99.5%), so they drop into the game without
refitting. Key colour green: no pixel of the painted art leans to it (the old navy art leaned 15%
to blue).

| Sheet  | Frames                                                                              | Frame, atlas                  | File                                     | Plays                                                                                                             | Joins (`seq check`)                  |
| ------ | ----------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `flop` | 43 (first move to the belly settled), no held frame, steps 0.66 to 1.17× the median | 600×320, 6 columns, 3600×2560 | 618 KB (outlined: 608 KB, 44 of 480×256) | 0.95 s, turbo 0.48 s; touchdown (`land` 33) at 0.60 s, turbo 0.30 s                                               | start 100%, end 100%, colour 2.1/255 |
| `roll` | 39: the turn 34 (frames 1 to `land` 34), the plop 4 onto the drawing                | 600×320, 6 columns, 3600×2240 | 608 KB (outlined: 663 KB, 44 of 480×256) | 1.35 s, turbo 0.68 s; turn starts (frame 5) 0.23 s, belly down (`land`) 0.98 s, give 1.05 s, turbo 0.49 / 0.525 s | start 100%, end 100%, colour 2.1/255 |

- **Times kept as built.** The sounds are cut to the sheets' times, so no duration in code
  changed: `progress` is the drawn motion stretched piecewise so the anchor frames keep the
  outlined sheets' shares (flop `land` 0.8149; roll frame 5 0.1011, `land` 0.855, `land` + 1
  0.9043). `top` per frame for the roll's number, as before.
- **Flop:** Wan 3.0, take `flop-painted/take-2` (`prompt-2.txt`: the old prompt in the painted
  style, plus "its eyelids droop half closed at the start and stay half closed, the chest and
  head sink forward and down and never lift again"), clip frames 20 to 57. Take 1 (the old
  prompt with the painted style) closed its eyes, opened them again and lifted its head half way,
  so it was not used. Held frames dropped (a step under 20% of the 75th percentile step: 26 of 38
  clip frames kept), 17 optical-flow in-betweens (`../retime/tween.py`, the nearer drawing
  warped) where a step was more than 1.45 × 6.3; first frame the sitting drawing itself (the
  clip's copy was 0.8 off), last the lying drawing itself in place of clip 57. `land` = clip 47,
  where the chest is down and the paws begin to slide.
- **Roll:** Wan 3.0 with only the first frame. Take 1 (`prompt.txt`: the proven
  `prompt-360-free` in the painted style) went over the back to the far side and came back the
  same way; take 2 (`prompt-2.txt`, adding "then it keeps turning the same way and comes down
  onto its belly again with its face toward the camera ... After the far side it never goes back
  onto its back the way it came") turns right round once: clip frames 13 to 55 (belly, near side
  17 to 24, back with the paws over the top 27 to 37, far side from behind 39 to 49, belly 51,
  gathered 55). Take 3 (5 s, "two turns, about two seconds each", to get more drawings per turn)
  turned its head to the left and lay the wrong way round: not used. A settle take from clip 55's
  belly-down pose to the lying drawing (`roll-painted/settle`, 2 s) gathered up, jumped and threw
  the ear out: not used. So the 20 clip frames chosen by eye (after the drawing) are joined by 14 flow in-betweens,
  each chosen by eye from both warp directions for no tearing (the three in the fastest part,
  near side to back, at a third of the way, warped from the earlier drawing; three steps there,
  22 to 24, 29 to 32 and 32 to 34, have no in-between because every try tore the belly or the
  ear), and the plop
  is the lying drawing warped back 34%, 20% and 8%. Clip 55 showed a pink tongue under the nose
  that neither drawing has; it is painted out from the ear around it (`no_tongue` in the script).
  The eyes stay closed throughout, so sleepers use the same sheet.
- **Spend:** six takes, $1.14 (Wan 3.0 at 720p: four 3 s takes at $0.18, one 5 s take at
  $0.30, one 2 s settle at $0.12); two of them used.
- **`seq check`:** flop 0 FAIL, 2 LOOK (the sitting drawing's ears reach the top edge in frames
  0 to 6, as they do in the drawing; whisker tips as loose specks in 8 frames); roll 0 FAIL, 2
  LOOK (whisker tips in 2 frames; the lowest row moves at frames 10 and 14, where the paws leave
  the bed as it tips). Holds: every frame moves in both.
- **Known limits.** On its back and from behind the roll's fur is the model's smooth cream with a
  thinner line, not the painted wool (the outlined roll had the same, thinner navy); the wool
  comes back with the plop. The three steps without an in-between are about twice the median, so
  the turn over the top reads a little faster there. At 60 frames a second two of the roll's
  in-betweens (22, 26) can be passed over at its fastest.
- **In the game** (stepped replays, 33 ms a step, base book 19 on desktop and phone, the flop
  also in turbo, the roll also as a Big Flop, book 6, and with the rabbits asleep): no pop in
  size, place, colour or line weight at any rig/sheet swap; touchdown 0.6 s after the flop's
  first frame (turbo 0.33 s at 33 ms steps); the number rides `top` through the roll.
- **Blind review** (fresh reviewer, strongest model, from the evidence pictures only): flop drawn
  motion 7, in the game 6; roll 6 and 5 (the outlined roll had 5 and 4). Both judged better than
  the outlined sheets. What it names: the roll's back and far side lose the wool (above) and the
  plop brings the wool back over three frames; the eyes of the flop close in one step (clip 28 to
  29); in the game, the wild tone widens in steps and its edge cuts the neighbouring symbol
  during the flop, and the tufts and the hop cover the roll (code, unchanged by this pass).
- **Where:** `output/floppy-lop/seq/flop-painted` and `seq/roll-painted` (spaces, prompts,
  takes, `clip.*` = the `seq sheet` intermediate at q100, the sheets, `*-frames.jpg`,
  `*-check.txt`, previews on the cell `#fbf5e1` and the yellow blanket `#ffe08a`); the build
  script `seq/flop-painted/retime.py flop|roll`; `final/export_game.py sheets` copies them into
  the game. The outlined sheets stay in `seq/retime`. Evidence
  `reports/review/floppy-lop-2026-12-07-rework/40-sheets-*`.

### The roll with its wool on (2026-12-08): approved by the user

State: **approved** (user, 2026-12-08: "setuju, lanjutkan", to the four repainted key poses and
the sheet built from them). It is the game's roll sheet (`static/assets/sheet/roll.*`), and
`output/floppy-lop/final/export_game.py sheets` copies it from `seq/roll-keys`. In the working
copy, not committed yet.

- **Why:** the blind review of 2026-12-08 named the roll going off-model mid-turn: the model
  invented the sides the lying drawing does not show (belly, back) as smooth cream, and the wool
  snapped back on the plop.
- **How** (`output/floppy-lop/seq/roll-keys`): four frames of the shipped roll's take (clip 24
  near side, 32 on its back, 44 far side, 51 almost on its belly) were repainted by the image
  model with the lying drawing as the style reference and the frame as the pose reference
  (`key-N-b.txt`: "large, soft, swept locks", after a first try gave small bobbles), then finished
  by code (`keys.py`: placed on the pose by outline overlap 96.5 to 98%, cream and ear means moved
  to the master's in Lab, the outer line at the master's 14 px and colour). No pose is new: they
  are the poses the game already plays. Five stretches between those drawings (drawing → 24 → 32 →
  44 → 51 → drawing), one Wan 3.0 take of 2 s each with both ends given, so the wool is on both
  ends of every stretch. `build.py` keys them, lays them end to end, drops held frames and picks
  46 at even drawn steps; first and last frame are the lying drawing itself.
- **What had to be repaired by code** (all in `build.py`, each with its reason):
  - Going straight from the far side (44) to the drawing rolled the wrong way with the ears in
    the air in three takes, so key 51 was added; the stretch 44 → 51 still swings the ears
    through the air after its frame 24, so frames 25 to 44 are left out (one cut, a usual step).
  - Stretch 1 turns past its key and comes back, stretch 2 starts from it again: 1 ends at its
    frame 30 and 2 starts at 26, so the turn never goes back.
  - An ear that hangs under the body left the video frame: its cut end is rounded (a disc
    opening) and outlined, and those frames are raised up to 37 rows on a smooth curve.
  - The last stretch settles 6.3% smaller and 32 rows higher than the drawing and snaps onto it:
    grown and lowered onto the drawing's box over its frames 12 to 38. It also gathers itself up
    17% taller than it lies ("sits up" to a reviewer): frames taller than 70% of the space are
    pressed down. Two frames of the ear swinging back are kept so it does not land in one frame.
  - The keys' wool is firmer strands than the drawing's soft locks ("rope" to a reviewer): the
    mid detail in the cream is turned down to 40% (`soften`).
- **Sheet:** 46 frames of 600×320, 3600×2560, 724 KB; `land` 31 (belly down at key 51; the game's
  plop, give and knock follow one frame later, by frame), then 14 frames of the head coming round
  and the settle; anchors frame 5 at 0.1011 and `land` at 0.855, so the turn's sound still fits.
  `seq check`: 0 FAIL, 1 LOOK (the lowest row moves where the rabbit is off the bed).
- **In the game** (stepped replay, phone, base book 19 and the Big Flop of book 6): plays
  through, no cut edge, the win lines are behind the rabbit (the earlier report of lines over it
  was a misreading), no page error.
- **Blind reviews** (fresh reviewers, pictures only): first build, against the shipped sheet
  unlabelled: shipped 4, new 5, "better by about a point"; in the game 4. After the repairs
  above: drawn motion 5, in the game 4. Still named: the wool reads as another material than the
  drawing's; the head is a smudge on the far side; the legs vanish in one step where the take
  was cut (4:20 → 4:24) and the face comes back in one step (4:24 → 4:45); the pink inner ear
  comes and goes; "reads as AI video in-betweens". In the game: the ×N number covers the head
  for most of the roll, the rabbit looks smaller mid-roll, the cell highlight drops away.
  **The target (7) is not met by this method.**
- **Spend:** $1.51 (seven images $0.43, nine 2 s takes $1.08).
- **In the game, after those reviews** (`components/RabbitView.svelte`, `ROLL`): the rabbit
  swells by 0.16 while it turns (was 0.1; on its back it is 85% as long as it lies, so it looked
  smaller mid-roll), and its ×N number moves half a cell toward its tail and 12 units up while it
  turns and comes back as it lands, so the face shows through the roll. The yellow blanket under
  the rabbit stays on through the roll (checked frame by frame; "the highlight drops away" was a
  misreading). Checked in a stepped phone replay of book 19; not seen on a Big Flop or a mirrored
  rabbit, and not reviewed blind again.
- Evidence: `reports/review/floppy-lop-2026-12-07-rework/74-roll-*`.

### After the third blind review: what the user agreed to (2026-12-08)

The review's faults and the big win's open points were put to the user as suggestions; the answer
was **"setuju semua saran, lanjutkan"**. What that covers, and what it changed:

| Suggestion                                        | Built                                                                                                                                                                                                                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Symbols larger in their cells                     | `SYMBOL_SCALE` (`game/constants.ts`): letters ×1.3 (0.61 → 0.8 of a cell's height), highs ×1.06 (they touch the cell's edge), pillow ×1.1. A high is still larger than a low. Stills and win rigs share the number.                                                                  |
| What is behind the win amount is dimmed, no panel | `SmallWin.svelte`: the soft shade under an amount is 0.62 (under the bet) and 0.7 (was 0.3 and 0.4) and a third larger; the amount itself 108 and 136 (was 90 and 130). A letter behind it read as part of it ("$1.92K").                                                            |
| Anticipation painted                              | The awaited column's cloth is a painted quilt, the pillow's night blue with embroidered moons (`static/assets/bg/lane.webp`), shown from the top rail down as the lane runs; painted feathers fall down it, turning over (`LaneFeathers.svelte`). Gold sides and the beam as before. |
| EPIC and MAX take the whole screen                | On a spin's win the board and the HUD step away at EPIC (`hideBoard`, `uiHide`) and come back as the win leaves; the column may grow 25% into the room. This lifts "no backdrop behind the win" (2026-12-04) for these two levels only. A total already stands on the bare meadow.   |
| The title on a cloth ribbon                       | A painted night-blue ribbon with gold piping (`ribbon.webp`, its ends keep their shape, its middle stretches to the words): it unrolls with the first title and stays through the swaps. Every level, and the total's level name. Not a box.                                         |
| EPIC is a warm dusk                               | The scrim turns from night to `#4a1a26` at 56% (was `malam` at 84%), the light behind the column to sunset orange, the beams to the last red sun, the title to `#ffb38f`; in the base game the sun comes down and the sky's dusk goes to 0.45. No longer darker than MEGA.           |
| Pillows and feathers fall                         | Painted feathers (four shapes) burst from the words and fall from MEGA; five pillows fall among them from EPIC; MAX is a storm of 22 feathers and 9 pillows. The tufts and gold leaves are gone from the scene (SUPER's gust of leaves stays).                                       |

MAX on a spin: the sun climbs back as the scrim turns to gold (50%), so it is morning on the
whole meadow. The sky is eased every frame toward its level's (no tweens that could overlap when a
press ends the count), and only in the base game: in Flop Time the sky is the feature's.

Not covered by the answer, and not changed: **A K Q J stay** (the review's first fault; replacing
them was put as a question, with no suggestion of mine, and needs the user's own yes), the board's
pads and the grey of the losing cells, the roll's frames, the background.

The new pictures: `output/floppy-lop/art/bigwin` (three generations of GPT Image 2.6 Sunburst with
the painted pillow as the style reference: `feathers`, `ribbon`, `lane`, $0.16 together; prompts
beside them; `export.py` cuts them into `static/assets/bg` and prints the ribbon's numbers). The
falling pillow is the painted pillow without its plaque (`art/painted/a/S.png`), finished like the
shipped symbol.

### Blind review 4 (2026-12-08, after the agreed changes): 6, corrected 5

A fresh blind reviewer played the whole game on the working copy (HUD and menus not judged; report
`reports/review/floppy-lop-2026-12-07-rework/90-blind-review.md`, pictures `90-blind-*`).

- **6 as scored, 5 after the skill's one-point correction; "on the pass line, leaning to a fail".**
  Assets 6, tidiness 6, animation 6, effects 6, sound 7 (provisional, not heard). Review 3 was 5
  with assets 5, tidiness 5, effects 5.
- Predicted tags: **Poor animations ×1, Low quality assets ×1**; no ×2 in the judged part. The
  bet bar as it stands would still draw Poor bet UI bar ×2 (the other session's work).
- The target of 7 is not met.

Its faults, in its order, and what became of each:

| #   | Fault                                                                                                                  | State                                                                                                                                                                                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | The board is dead at rest: all idle motion is the background                                                           | Partly a sampling artefact (with the real clock the board moved with each wind and lay still 2 to 3 s between). **Built the same night:** the board breathes; it never lies still now.                                                                 |
| 2   | The awaited column is a plain quilt strip for about 2.2 s, no symbols, no feathers                                     | **A defect of mine, fixed.** The cloth was made when a lane lit, so it was added last and covered the feathers and the falling symbols. It is now always on the stage and only hidden (`Board.svelte`). Evidence `91-anticipation-feathers-phone.jpg`. |
| 3   | Win acts are one shared grow-and-hop; top-row symbols jump over the frame                                              | **Built the same night:** an act of its own for every symbol; the top row and the outer columns are held inside the frame.                                                                                                                             |
| 4   | Some roll frames are off-model                                                                                         | Open (the roll was approved by the user on 2026-12-08).                                                                                                                                                                                                |
| 5   | A rabbit's ×N sits on its face, or on the frame's top edge in Flop Time                                                | **Built the same night:** a lying rabbit's number stands over its rump and never above the top row's cell.                                                                                                                                             |
| 6   | BIG, SUPER and MEGA hardly escalate and are small on desktop; only EPIC and MAX are an event                           | Open.                                                                                                                                                                                                                                                  |
| 7   | Flop Time's intro and total are sparse on desktop                                                                      | Open.                                                                                                                                                                                                                                                  |
| 8   | Generic vocabulary: A K Q J, a treehouse meadow, a pale mint board                                                     | Lows replaced the same night (carrot, slipper, mug, nightcap), on the lead's reading of the user's answer; **rejected by the user 2026-12-09 and reverted to A K Q J**. Meadow and board unchanged.                                                    |
| 9   | The end of a win is cluttered: amount on symbols, digits mid-roll as the count starts, gold lines stay after the round | **Partly built:** the ribbons fade when the win's show is over (the piping stays). The digits' roll at the count's start is as designed.                                                                                                               |
| 10  | The dandelion puffs read as generic white glints                                                                       | Open.                                                                                                                                                                                                                                                  |

Not judged by anyone: frame rate and look on a real phone, sound by ear, a real total at EPIC or
MAX, the paid modes.

### After the fourth blind review: what the user agreed to (2026-12-08, night)

Review 4's faults were put to the user with three decisions (the board alive between two winds:
the lead's yes; a win act of its own for each high and the top row inside the frame: the lead's
yes; A K Q J replaced by themed objects: no suggestion, "needs your own decision") and two small
fixes (the rabbit's number, the cluttered end of a win). The answer was **"iya kerjakan sekarang,
saya akan tidur sekarang"**. The lead read it as yes to all of it. Built that night, not judged
by the user:

| Agreed                           | Built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The board alive at rest          | `game/idle.svelte.ts` (`BREATH`): while the board rests every symbol swells and sinks, slowly (3.4 s), by 3% (highs), 4.5% (lows) and 6% (the pillow), and the breath travels across the board from the lower left (each column 0.16 of a breath behind, each row 0.11 ahead), so no two neighbours are in step. It comes in over the first second of rest and dies in 160 ms with a spin; a high that stirs breathes on in its rig (`WinRigs.svelte`). Not the "one random symbol every half second" the user turned down on 2026-12-04: nothing starts or stops. Reduced motion: none. Measured with the real clock on a phone, 16 shots 1 s apart, board area: 5.2 to 15.7 (before: 0 to 0.4 for 2 to 3 s between two winds).                     |
| A win act per symbol             | `game/winPop.ts` (`ACTS`): the jump (crouch, rise, hang, fall, land; 860 ms) is the same for all, so a win is still one beat; the 330 ms in the air are the symbol's own, played by the whole picture round its rig's act. Deck chair: a low jump, tips back on its hind legs once (0.17 rad). Sleep mask: the highest, swings like something on a string (0.13 rad, 16 units). Alarm clock: rattles five times (0.085 rad, 6 units). Book: its covers beat twice (11% wider and back), each beat a little higher. Carrot: rocks (0.12 rad). Slipper: two steps, down to the pad and up. Mug: sloshes (0.07 rad, 8 units). Nightcap: swings like a bell, less each way. Pillow: rocks once each way, as before. Every curve starts and ends at rest. |
| The top row inside the frame     | `popLift`, `popShift`: a symbol in the top row rises at most 10 units above where it rests, counting what its growing adds; what it cannot rise it swells in place. The first and last columns are held off the side rails the same way. A rabbit that rolls in the top row is lowered by what it would rise above its cell (`RabbitView.svelte`, `ROLL.head`). (Was: the top row jumped half as high, which still crossed the rail once the symbols were enlarged.)                                                                                                                                                                                                                                                                                 |
| The rabbit's number off its face | See [Rabbit numbers](#rabbit-numbers-2026-12-02).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| The end of a win tidier          | The ribbons along the lines fade over 320 ms when the win's show is over (`stateGame.win.thread`, `game/board.svelte.ts`); the gold piping round the winning pads stays until the next spin, so what won is still marked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Themed lows                      | See the table under [Symbols](#symbols). One picture each, no rig: `SYMBOL_RIGS` (`game/rig.svelte.ts`) no longer lists L1 to L4 and they are moved by code. They are drawn at 0.80 to 0.88 of the cell, so `SYMBOL_SCALE` has no entry for them. Their sound is still the letters' soft click (`sfx_sym_letter`).                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**The lows' art:** `output/floppy-lop/art/lows` (stake-engine workspace): one prompt per object
(template A of the anim-art skill with the painted style block; style references the painted
clock and the painted letter A), two candidates each (GPT Image 2.6 Sunburst, eight images,
$0.57), the lead's picks `L1-1`, `L2-2`, `L3-1`, `L4-1`; `export.py` finishes them as the painted
symbols were (alpha tightened, the 7.5 px line in `#3a2a24`, colour ×1.14, contrast ×1.06),
turns the carrot's orange 11° back to the table, deepens the slipper's pink to the table's value,
fits each into the 512 cell and writes `ship/<ID>.png` and the game's stills
(`static/assets/svg/symbols/L?.svg`). Kilara Studio lists no rig for the lows now.

**Readability** (`92-lows-readability-phone.jpg`, numbers by the method of the painted set, mean
colour at a 66 px cell): every pair differs in shape. Closest pairs: colour, mask and mug 12.7
(the letters: J and pillow 4.6); deuteranopia, clock and nightcap 4.2 (letters: J and pillow
3.4); protanopia, clock and nightcap 3.1 (letters: J and pillow 2.8). So the weakest pair is no
weaker than before, and it is now a round clock against a drooping cone instead of a pale letter
against the pale pillow.

**To bring the letters back:** `git checkout static/assets/svg/symbols/L?.svg`, put `'L1', 'L2',
'L3', 'L4'` back into `SYMBOL_RIGS`, `L1` to `L4: 1.3` back into `SYMBOL_SCALE`
(`game/constants.ts`) and the rig filter out of `apps/studio/games/floppy-lop.js`. The letters'
rigs are still in `static/assets/rig`; a reviewer's file audit noted them as shipped but unused.

Evidence: `92-lows-*.jpg`, `93-*.jpg`.

### Blind review 5 (2026-12-08, night, after those changes): 6, corrected 5

Report `reports/review/floppy-lop-2026-12-07-rework/95-blind-review.md`, pictures `95-blind-*`.

- **6 as scored, 5 after the correction: "a coin flip that leans to a fail".** Assets 6, tidiness
  6, animation 6, effects 6, sound 7 (not heard). The same numbers as review 4. Predicted Poor
  animations ×1, Low quality assets ×1, no ×2 in the judged part. **The target of 7 is not met.**
- It measured the resting board at 4.8 to 5.0 and called the board "never dead"; review 4's first
  fault is gone. It names the breath as its ninth fault: all symbols pulse alike, "wobbling
  rather than alive"; it would rather see small events that take turns.
- Its faults, in its order: (1) winning symbols grow to 1.6 to 2 cells, cover their neighbours
  and cross the frame, and the rolling rabbit goes over the top rail; (2) BIG, SUPER and MEGA
  stand on a board that is only darkened, so symbols, numbers and rabbits show through; (3) the
  rabbit holds one pose on the win screens and MAX looks much like EPIC; (4) no rabbit in the
  resting base game, the hammock empty; (5) the Flop Time intro is sparse; (6) a win under the
  bet is shown like a 5× win (dim, line, large count); (7) tidy but common "generated" look, the
  new lows are stock objects that do not identify the game; (8) sleeping rabbits and their
  numbers overlap in Flop Time, a new rabbit falls in over the free-spin counter; (9) the breath;
  (10) the Fluffle's doubling reads as a label swap.
- After it, one thing was fixed because it was part of what had been agreed ("the top row inside
  the frame"): the rabbit rolling in the top row (`93-top-row-roll-held-desk.jpg`). Nothing else
  was changed: (4) is the user's decision (the hammock stays empty), the rest are design steps.

### The frame rebuilt from one post and one rail (2026-12-09)

The user, with crops of the left rail and two posts: "ini ada ketidak rapian". Cause: the frame
picture's four posts were four different drawings sitting off their rails, the source's floor
shadow had been keyed in as dark wood beside the right-hand posts, and the rails' edges were the
painting's own, not straight. `output/floppy-lop/final/board/v2/export.py` now builds the frame
from two clean pieces of `frame-1.png`: the top-left post cut as a true circle and used on all four
corners (centred where the rails' centre lines cross), and one ruler-straight band of the top rail,
repeated and mirrored at the joins (the side rails are that band turned a quarter). The front face
goes straight down, with no side shift. Size and opening are unchanged; `FRAME.open` is 605.2.
The second build is kept as `export-v2.py` / `frame-built-v2.png`. Evidence:
`reports/review/floppy-lop-2026-12-07-rework/96-frame-rebuilt-*.jpg`. Not yet judged by the user.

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
   Since 2026-12-07 the rabbit is painted (shading inside each part) and its ears sit one step
   deeper, mean `#7d6a67` at the same hue (user: ears more contrasting); fills are held to these
   colours by region means, see "The rabbit is painted" above.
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

### After blind review 5: what the user decided (2026-12-09)

The user: "tidak setuju, susah di bedakan low dan high. kembalikan ke JQKA ... jadi dilanjutkan.
sesi HUD sudah diselesaikan, dan sudah jauh improve dari versi awal, jadi HUD aku anggap lolos."
The lows are the felt letters again (see Symbols). Of the design steps put after review 5, three
were built the same day (the fourth, a rabbit seen at rest, touches the empty hammock and stays
the user's decision):

| Step                                              | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                       | Where                                                                                                                                          |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Wins under the bet are shown small                | The rest of the board dims to 0.3 (not 1), the winning symbols only nod (`POP.small` 0.45 of the jump and of the growing), the bed's knock is 0.1, the amount is 96 high (was 118; 144 from the bet up). Ribbons and piping as before.                                                                                                                                                                                                             | `game/board.svelte.ts` (`ringWin`, `small`, `DIM_SMALL`), `game/winPop.ts`, `game/bookEventHandlerMap.ts` (`winInfo`), `components/Win.svelte` |
| BIG, SUPER and MEGA have the screen to themselves | Every big level on a spin now clears the board and the HUD (until now only EPIC and MAX). The scrim no longer hides a board, it sets the hour: a deep afternoon blue `#10263c` at 0.52 (BIG) and 0.55 (SUPER), turning to late-afternoon brown `#3b2416` at 0.58 (MEGA), then EPIC's dusk and MAX's morning as before. A feature's total keeps its night scrim. This lifts the user's 2026-12-04 "no backdrop behind the win" for all five levels. | `components/BigWinScene.svelte` (`SCRIM`, `DAY`, `clear`)                                                                                      |
| Fluffle's doubling comes from the newcomer        | A gold x2 in the game's letters pops up over the rabbit that has just come (26% of 460 ms), flies in an arc (150 units high) to each sleeper's number, 90 ms apart, and the number changes as it lands; the new number swells once as it drops in. Reduced motion: the numbers change as before. It adds about 0.45 s to a spin that brings a rabbit into Flop Time.                                                                               | `game/rabbits.svelte.ts` (`sendDouble`, `setNumbers`), `components/Doubles.svelte`, `stateGame.doubles`                                        |

Evidence: `reports/review/floppy-lop-2026-12-07-rework/97-*.jpg`. None of it judged by the user
on a phone yet.

### Blind review 6 (2026-12-09, whole frontend, the HUD included for the first time): 6, Engine prediction 5.0 to 5.7

Report `reports/review/floppy-lop-2026-12-07-rework/98-blind-review.md` (19 pictures). Taken after
the letters came back, the small wins, the whole-screen BIG/SUPER/MEGA and the Fluffle x2; the new
sounds were unheard. Areas: assets 6, tidiness 6, animation 6, effects 6, sound 6 (unheard), bet UI
bar and menus 5. Predicted tags: **Poor bet UI bar x2** (the flat dark dock on desktop and plain
dark Bet / Auto Spins / Settings / Info panels beside bright art), Poor animations x1, Low quality
assets x1. Target 7 not met (the sixth review at 5 to 6). Idle motion passes everywhere (phone
base 2.5 to 9.8, median 5.3).

What it named, in its order: (1) the bet bar and menus; (2) in a large feature a full-screen big
win after nearly every spin (Fluffle book 3, an 11,981x round: about 8 scenes in 8 spins); (3) a
"BIG WIN $16.29" named on a $500 Fluffle, since levels count from the base bet; (4) the Flop Time
intro is thin; (5) A K Q J lows read as stock (the user's decision, twice); (6) winning symbols
grow about 1.5x over their neighbours and the amount stands on symbols; (7) the board's amount
shows faded under the BIG WIN ribbon as the scene comes in; (8) overlaps on the welcome card
("SCATTER" labels, "x3" over the rabbit's head); (9) replay: an empty "PLAYING" pill under the
board, the HUD's win counting a second time; (10) after a feature the daytime board still shows
the feature's rabbits and numbers; (11) at risk: the current bet not highlighted in the bet menu;
(12) housekeeping: `build/` out of date, 21 unreferenced files, audio in two formats. It did not
see the Fluffle x2 or the small-win change as faults. Not judged: sound by ear, real frame pacing
(software rendering), desktop intro and total.

### After blind review 6: eight faults fixed (2026-12-09)

The user listed eight of the review's faults ("lanjut perbaiki"). The HUD's look was not touched
(one HUD for every game, the user's rule of the same day); the two replay faults are behaviour.

| Fault                                                 | What changed                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A full-screen big win after nearly every feature spin | Inside a feature only MAX gets the scene (`SCENE_FROM` = level 10; it was EPIC and MAX). EPIC is named on the board like BIG, SUPER and MEGA, with MEGA's show. The feature's total keeps its scene. Fluffle book 3 (11,981x): 0 scenes in 8 spins, was about 8.                                                                                                                                                               |
| A win under the feature's price was named             | In a bought feature a spin is named only when it pays more than the feature cost (`named` in `setWin`); under it the amount is counted on the board without a name. Fluffle costs 1000x: a 995x spin is counted, a 1,095x spin is EPIC WIN.                                                                                                                                                                                    |
| The Flop Time intro was thin                          | The title stands on the big win's cloth ribbon; the count is larger (number 250, words 108); one sleeper lies 680 wide (was 400), two 540, three 400, four and five in two rows of at most 420; each has its head on the painted pillow, which gives as the head lands; six painted feathers puff out from under each one as it lands. No new pose: the lying rig, the pillow, ribbon and feathers already in the game.        |
| Winning symbols grew about 1.5x                       | Growing halved (`POP.high.grow` 0.13, `low` 0.08; were 0.26 and 0.16) and a larger act grows at most 1.2 times that (it jumps higher instead). A high on a big line stands 1.16x, was 1.39x on top of its 1.06 size.                                                                                                                                                                                                           |
| The amount showed faded under the BIG WIN ribbon      | The scene's title, ribbon and amount wait until the board has gone (`SETTLE`: 190 ms, then in over 130 ms), so nothing of the scene shows through the leaving board.                                                                                                                                                                                                                                                           |
| Welcome cards: SCATTER labels collided, x3 on a head  | The three pillows stand a full cell apart (`PILLOW_STEP` = cell + gap, was 168); a rabbit's number stands at the upper left of its cell (`NUMBER_X`), over its back, not its head.                                                                                                                                                                                                                                             |
| Replay: pale PLAYING pill, HUD win counted twice      | Shared HUD (`packages/components-ui-html`): while a replay plays, its button is a readable status (dock surface, muted text) instead of a washed-out disabled button. New `stateUi.winCountUp` (default true): a game whose board counts every win sets it false and the HUD's WIN takes the amount at once as the board's amount lands in it. Floppy Lop sets it false (`Game.svelte`); Pratala and the others are unchanged. |
| After a feature the day board showed the rabbits      | `freeSpinEnd`: once the board is hidden the rabbits go home (`rabbitsLeave({ vacate: true })`) and the board is cleared, so the day board comes back with symbols only.                                                                                                                                                                                                                                                        |

Checks: prettier, eslint, svelte-check (the five old errors only). Evidence:
`reports/review/floppy-lop-2026-12-07-rework/99-*.jpg`. Not judged by the user on a phone, and no
blind review has been run after these fixes.

### A sitting rabbit's number stands clear of its face (2026-12-09)

The user, with a crop of a one-cell sleeper carrying x10: "di kelinci duduk, angka xN menutup
wajah kelinci", "khusus untuk kelinci yang duduk, 1 cell". The number stood in the cell's top
right corner, which is where the sitting drawing has its head. A sitting rabbit fills its one
cell and its head is the top half of it, so no top corner is free: the top left corner was tried
first and two digits still covered the crown and the brow. Now, for the sitting rabbit only
(`RabbitView.svelte`, `TAG.sit`, `TAG.edge`): the number stands low in the cell, centred, over the
chest and the paws (158 from the cell's top to its middle), and is scaled down when it would be
wider than the cell (x1000 and up). Lying rabbits (two and three cells) are unchanged: theirs
stands at the top of the row, toward the tail.

### Bug: the board stayed dark after an anticipation without a trigger (fixed 2026-12-09)

The user: "saat mode anticipate, tapi tidak masuk ke flop time, di ronde berikutnya board tetap
gelap, dan akan terang lagi saat ada win". Reproduced with base book 425 (two pillows, no third,
no win): the four columns that had been in the shade kept it after the round. Cause: the shade the
waiting leaves is "carried" for 520 ms and then fades (`CARRY` in `Board.svelte`), and that
hand-over was started from the frame effect's teardown with `if (!waiting)`. A Svelte effect's
teardown reads the state as it was before the change, so `waiting` was still true there and the
carry never started; only a win or a knock, which start the frames again, cleared it. The
hand-over now happens in the effect's body (`untrack(() => follow(...))`), which sees the current
lanes. After the fix the board is bright again about 1 s after the awaited column stops; with a
win after the waiting (book 318) the shade still passes into the win's dim without a flash.
Evidence: `reports/review/floppy-lop-2026-12-07-rework/99-anticipation-*.jpg`.

## Textures and build as shipped (2026-12-10)

- **Large textures are KTX2 with a WebP twin** (web-sdk `627d050`, 2026-12-09): the two rabbit
  sheets (`assets/sheet/flop`, `roll`) and 16 background pieces (`assets/bg/**`), 18 files. Every
  one has the same name as `.webp` beside it. `game/ktx.ts` loads the `.ktx2` where the GPU takes
  a compressed format (BC7, ASTC, ETC2 or BC3) and the `.webp` otherwise or on any error; the
  transcoder (`assets/ktx/libktx.{js,wasm}`) is served by the game and fetched only on the KTX2
  path. The commit measured 81 MB less GPU memory. A changed drawing needs both files remade;
  the KTX2 encode step is not scripted in the repo.
- **Rigs, fonts, symbols and the remaining art stay WebP** (q92 from 2026-12-06, q85 since
  2026-12-10, see the end of this file).
- **Unused art removed** (web-sdk `eddeb4d`, 2026-12-10): `rabbit/flop-asleep.webp` and
  `rabbit/bigflop-asleep.webp`; nothing in the game, loader, menus or Studio named them.
- **Build size** (production build of web-sdk `f00e172`, Node 24.18.1): `build/` 14.4 MB in 133
  files; `index.html` 1.72 MB (0.57 MB gzip) holds the one JS bundle. What one device fetches,
  estimated from file sizes with gzip on text (not measured on a network): about 5.9 MB to enter
  the game and 7.2 MB with the music (KTX2 + WebM); 5.8 / 7.4 MB on the WebP + M4A path. It was
  8.1 MB on 2026-12-06.
- **Uploaded** to Engine by the user on 2026-12-10 from that build
  (`output/floppy-lop/build/floppy-lop-fe-f00e172-2026-12-10.zip`).

## Loading on a phone connection (2026-12-10)

A tester on Engine's Discord, on an iPhone: a black screen first, then "I got stuck here for a
minute. Please optimize the slot" (the loading screen, bar at about a fifth).

- **Measured** from Engine's share link in a phone-sized Chrome (CPU slowed 4 times, not a real
  iPhone), FE build `f00e172`: the welcome screen is reached after about 13 s unthrottled, 17 to
  20 s at 4 Mbps, 35 to 40 s at 1.5 Mbps. No request fails; the wait is the download. Engine's own
  wrapper takes 1 s (fast) to 5-10 s (throttled) before the game's page is even requested, and
  the frame is black for that long.
- **What the loading screen waits for** (as served by Engine, gzip on text and KTX2): page with
  all the JS 0.57 MB, WebP art (symbols, rigs, fonts, UI) 1.5 MB, the two rabbit sheets 1.32 MB,
  the day's meadow 0.47 MB, Flop Time's meadow 0.49 MB, frame/clouds/fronts 0.42 MB, the KTX2
  transcoder 0.38 MB, the effects sprite 0.49 MB: about 5.7 MB. The music (0.64 MB) already came
  after the loading screen. KTX2 is not heavier to fetch than WebP (2.71 MB against 2.87 MB for
  the 18 pictures); its cost on the wire is the transcoder.
- **Changed:** Flop Time's four meadow pictures load after the loading screen, while the player
  reads the welcome screen (`loadFlopScene`, `game/scene.svelte.ts`), then the music. Until they
  are in, the day's picture stands in for each under the dusk light (`sceneTexture`), and
  `Background.svelte` takes the real ones when they arrive. Measured on the local preview: the
  welcome screen comes about 1 s sooner at 4 Mbps and 3 s sooner at 1.5 Mbps (9% of the wait).
  Checked: dusk shows the sunset pictures; with those four files blocked the game runs on with
  the day's pictures tinted, no page error.
- **Kept on the loading screen by the user:** the two rabbit sheets ("animasi kelinci sangat
  penting"). They are the largest single part of the wait.
- **The HUD font was refused on Engine (found 2026-12-10, fixed in `packages/config-vite`).**
  The build inlined Outfit into the page as data; Engine's game host sends
  `font-src 'self' https://fonts.gstatic.com`, which refuses a data font, so on Engine the HUD
  and menus showed in the system font (`document.fonts` status "error" on the uploaded build
  `f00e172`, "loaded" locally). Now `.woff2` files are not inlined
  (`_app/immutable/assets/outfit-*.woff2`, 47 KB) and a small build step writes their address
  from the page's folder, because the page carries its CSS inline. Checked: the new build served
  as plain files under Engine's header loads the font (status "loaded", 200); the page is 67 KB
  smaller. The fix is in the shared config, so every game gets it at its next build; a build
  uploaded before it (Pratala's live one included, not checked) still shows the system font.
  A `vite preview` started before the rebuild answers 404 for the new font files until it is
  restarted.- **WebP art re-encoded at quality 85 (2026-12-10, at the user's request).** Every WebP except
  the two rabbit sheets, the two loading pictures and three files that would not shrink (title,
  two clouds) was re-encoded in place from its q92 file: quality 85, alpha kept lossless, sharp
  YUV, same pixel sizes (atlases and `.fnt` files untouched). 43 files, 3.02 MB to 2.43 MB.
  Colour PSNR against the q92 files 39 to 50 dB; at twice life size the lowest ones (pillow,
  ribbon, deck chair, clock, digits) show no difference to my eye; not yet judged by the user on
  a phone. It is a second lossy pass over the q92 files, not a fresh encode from the sources. The
  KTX2 files were not remade (they were made from the q92 pictures), so on a KTX2 device only the
  WebP-only art changed. What the loading screen waits for is now about 5.0 MB on the KTX2 path
  and 4.7 MB on the WebP path (was about 5.7). Checked on the production build: three runs of 20
  spins, meadow and frame drawn throughout, HUD font loaded, no page error or failed request.
  Once, on a dev server started right after a build, the meadow and the bed frame were missing
  after 25 spins with no error logged; it did not happen again in one more dev run or the three
  production runs, and its cause is not known.
