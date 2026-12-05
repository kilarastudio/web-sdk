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
- **Board: a hand-sewn quilt** (user, 2026-12-02: "A", chosen over a wooden frame lashed with
  rope and a flat sticker sheet). Drawn by code, so it is sharp at any size:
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
- **Flop Time intro:** FLOP TIME is set in Floppy Cream; the free spins and sleepers lines stay
  translated in the UI font; PRESS TO CONTINUE stands on the panel as on the total screen.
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
| Background                     | Generated with GPT Image 2.6 in the symbols' bold-line style, split into layers; tree and hammock are rigs (see Background, final art)   | `static/assets/svg/bg`, `static/assets/rig/bg_*`                          |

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
