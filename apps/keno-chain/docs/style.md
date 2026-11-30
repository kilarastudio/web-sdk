# Keno Chain: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-11-28: see the next section; what follows it is the screen as built 2026-11-27, still
true except where that section says otherwise. Status 2026-11-27: the grey box is replaced by the game's own screen, taken from the playable
prototype `output/kilara-keno/ui-design/keno-chain-prototype-pixel.html` (the "pixel" variant: flat
square blocks on navy, smooth type and line icons). Math is v2, tag `keno-chain-math-v2` (`math-sdk/games/keno_chain`:
three volatility levels, Calm, Bold and Wild, each with 3, 4, 5, 6, 8 or 10 numbers; Chain 10× and
Chain Max 100× with 10 numbers; lucky rounds). The screen follows it since 2026-11-27.
Market convention comes first here (Stake's Keno frame and colour meanings); where it and the
studio style differ, the market wins (user, 2026-11-26).

## 2026-11-28: the look after Engine's rejection

Engine's three reviewers failed the build of 2026-11-27 (Poor animations ×2, Poor bet UI bar ×2,
Low quality assets, Weak Burst concept, Limited gameplay depth; report
`reports/review/keno-chain-2026-11-28-engine-result.md`). The user's decisions the same day, which
replace what the sections below say where they differ:

- **Math v3** (`math-sdk/games/keno_chain/MATH.md`): extra balls while the chain is alive, and
  lucky numbers that carry ×2, ×3, ×5 or ×10. Win = hits value × streak multiplier × lucky
  multiplier, up to the mode's top win.
- **A world, drawn in SVG for now** ("untuk sekarang buat art dengan full ilustrasi SVG dulu,
  sebelum diganti dengan art gambar"): the deep sea a chain hauls from (`Scene.svelte`, removed 2026-11-30 once the painted scene
  replaced it). Light
  shafts, the surface seen from below, bubbles, drifting specks, kelp, a ray and a school of fish
  far off, and a lantern fish. Flat shapes in two or three tones, no outlines. It is always in
  motion: measured idle motion at 1280×800 is 2.7 to 4.2 (welcome, empty board, picked board,
  after a round), where the rejected build measured 0.0 and reviewers tag under 1.8. Surfaces are
  dark water the scene shows through. Image art is to replace the SVG later; no art direction
  for that is decided.
- **The streak is a thing** (`HaulMeter.svelte`, replaces the stairs): a chain hauling a diving
  bell up a shaft beside the board. A hit that follows a hit hauls it one mark higher, a miss drops
  it; at the end of the round it is hauled to the best mark and stays. Tall screens keep the
  marks in a row with the bell riding along them. The readout is streak × lucky.
- **Lucky numbers** show their value on a gold plate along the tile's foot (no arrow); drawn, the
  whole tile turns gold.
- **The draw**: a ball drops onto each drawn tile and leaves a ring; one ball every 190 ms (45 ms
  in turbo), still at an even beat. **Extra balls are a second act**: a gold plate CHAIN ALIVE ·
  EXTRA BALLS over the board, a held breath (760 ms), then one ball every 560 ms; their squares
  in the draw row are framed gold and stand apart.
- **Wins move the world**: a round that pays its cost sends a surge of bubbles up the screen and
  lets light in; more from 3×, a flood of gold light from 10×. The water also lightens as the
  bell climbs. A large win's amount swells slowly on its card.
- **Between rounds** nothing is still: light crosses the picked numbers in a slow wave, the play
  bar breathes, the bell hangs and sways, a lucky number waiting to be drawn breathes.
- **Controls at the game's full size** on wide screens (they were at 0.72, which the user had
  asked for three times; after the reviewers' tag the user said "ikuti saran kamu"): the column
  stands on its own sheet of dark water, and autoplay, turbo and menu carry their names. Wide
  screens may now grow to a unit of 22 px (was 16), so a large monitor is filled.
- The name has a mark: two links of a chain, white and gold.
- The welcome screen stands in the same sea and shows four features, each picture playing what
  it shows; the fourth is EXTRA BALLS.

Not decided by the user: every drawing in the scene (the lantern fish, the bell, the kelp), the
timings above, the wording of the two new welcome lines. No tile or cover art was made for the
new look.

## 2026-11-30: image art for the scene

Decisions by the user, 2026-11-30:

- **Style: painted** ("gaya A"): hand-painted game background, painterly brushwork, soft far
  edges and crisp near ones, layered depth. Chosen over flat graphic and stylised 3D from a
  comparison of four image models (`output/kilara-keno/background/key-v2/compare-models.jpg`).
- **No anchor in the background**: the anchor will be an object in the game itself. The chain was
  removed with it (my reading; the user named only the anchor).
- **Canvas or Pixi is allowed** now that the art is image art.
- Image model: GPT Image 2.6 Sunburst, not 2.5.

- **Logo: "Keno" + chain** (concept A of four, `output/kilara-keno/logo/v1/sheet.jpg`; B, the o
  as a chain link, was tried in the game first and swapped for A the same day): the painted word
  Keno in cream to cyan with a brass chain of five links under it as an underline. It replaces the
  written name KENO CHAIN and the two-link SVG mark on the loading screen, the welcome screen and
  the game screen. Game file `static/assets/ui/logo.webp` (768 x 398 since the 2026-11-30 cleanup: the largest it is shown is 368 px wide), master
  `output/kilara-keno/logo/ship/keno-chain-logo-a.png`. Sizes on each screen are my choice.

- **Key image approved** (user, 2026-11-30): a clean painted plate (water, surface, sand, low
  rocks; no creatures, plants or light rays in the picture) with kelp, corals, a sponge and sea
  grass as separate pictures laid on it. Wide and tall plates are separate pictures. Masters in
  `output/kilara-keno/background/plate-v1` and `objects-v1`; game files in `static/assets/scene`.
- **The lantern fish** is the game's one character: the second GPT candidate
  (`objects-v1/fish-gpt-2.png`), side view, no teeth. It swims behind the board (user's idea).
- **The scene shown**: `ScenePixi.svelte`, since the user opened the game over Tailscale and saw
  the old one (2026-11-30). The SVG scene and its `?scene=svg` switch were removed the same day.
  Pixi moves the pictures: the water wobbles, light shafts lean, kelp and corals bend
  from the foot, bubbles rise, the fish is one picture bent like a swimming fish with its lamp
  alight.
- **After the user's first look (2026-11-30)**: on wide screens the game keeps to the top and
  leaves the sea floor under it open (`sceneLayout.svelte.ts`; not on screens under 600 px tall);
  the fish swims in that open water, about six tenths as tall as it, and no longer behind the board, so the
  panels keep their own opacity. The sea plants are about a quarter smaller. Phones have no fish.
- **The fish's acts** (the moments are the user's request, each act is my choice): the round
  starts, it looks up at the board; a hit, a hop; a lucky ball, a higher hop and its lamp flares;
  extra balls, it paces fast with a flickering lamp; nothing won, it droops; a win, a wiggle; 3
  times the cost or more, a full turn; 10 times or more, it shoots across the screen and turns
  over on the way.
- **Rounded corners** (user, 2026-11-30: "UI jangan buat terlalu kaku tanpa border radius ...
  buat menjadi smooth supaya cocok dengan tema laut"): the square corners were Pratala's
  direction; Keno Chain's surfaces are rounded. The shared shell follows through `--ui-radius`,
  which is 0 for every other game.

- **A hit leaves a pearl** on its tile, not the green octagon (user, 2026-11-30). It is drawn flat
  in SVG, three tones (shaded rim, body, a patch of light), because it is part of the board: the
  user turned down a painted one ("karena in game, mutiaranya flat svg saja"). The number stands
  on it in the picked tile's dark ink. The draw row, the chain lines and the win stay green.

- **No fish** (user, 2026-11-30, after seeing it swim under the game and react to the round:
  "hilangkan saja ikannya"). The game has no character. The version with the fish and its acts
  is kept in `output/kilara-keno/background/proto-v1/ScenePixi-with-fish.svelte`; the notes above
  about the fish describe that version. With the fish gone the game stands in the middle of
  wide screens again (user, the same day), so the open floor under it and `sceneLayout.ts` are gone too.

Not decided: the bonus modes' colour grades, the scene's other reactions to a round, whether
the fish is cut into parts.

## How the screen is built

- The game has its own HUD (`src/components/KenoTable.svelte`), not `UiBurst`: it reuses the
  shell's controls (amount − / +, amount menu, autoplay, turbo, menu, sound, the play logic) on its
  own layout and colours. Menus, sheets and confirmations are the shell's own.
- Tall screens, top to bottom: the name KENO CHAIN (KENO white, CHAIN gold, no mark) with the last
  three results and the menu button; the multiplier stairs; the draw as a row of squares; the
  8 × 5 board; what each number of hits wins; balance and win; the green play bar; the amount; the
  Risk select (Calm, Bold, Wild) beside the bonus button; Random Pick, Clear, autoplay and turbo.
- Risk is a select, as in Stake's Keno (user, 2026-11-27). Chain and Chain Max are not levels in
  that row: they are bonus modes, opened from the bonus button into the shell's bonus scene (cost,
  return, top prize, confirmation). While one is armed the button is filled gold, names the mode
  and its cost, and a press switches it off; choosing a risk also switches it off.
- Wide screens (user, 2026-11-27, after Keno Xtreme's layout: "saya tidak suka bagian header.
  dan button menu terlalu jauh", "lebih seamless"): no head and no framed boxes. The controls
  stand on the screen itself, left of the game and as tall as it: the name at the top, then
  amount, Risk and Bonus, Random Pick and Clear, balance and win, play, and at the foot autoplay,
  turbo and the menu button (the menu opens over it). The game is one surface; the last six
  results stand in its top right corner. The controls are drawn at 0.72 of the game's unit (the user found
  them too large beside the board, three times), so the column is narrow and the board leads.
- The bonus button is a solid gold block with a hard edge under it, dark ink: with Play, the only
  coloured field in the controls (user, 2026-11-27: it must stand out). Armed, it is held down
  (its edge above it) and shows the mode's name, its cost and a cross.
- The amount field always shows the base amount, also while a bonus mode is armed (user,
  2026-11-27, as Keno Xtreme does): the mode's times stand in gold beside the word (BET 10×), and
  what a round costs is on the armed bonus button and the play bar.
- The last results are written as multiples of the base bet, the unit of the win table (user,
  2026-11-27); a chip's colour still follows the win against what the round cost, so green means
  the round paid its cost or more.
- The menu holds Paytable, Info and the Audio switch. No Settings row (user, 2026-11-27): the game
  has no tune, only a bed of water (2026-11-30) that the switch silences with the effects, so
  its only setting would be the sound the switch already covers. On wide screens
  the menu card is as wide as the controls and flush with them, over the row of its button.
- No stop button (user, 2026-11-27): while a round runs the play bar stays "Play", a little
  quieter, and takes no press. Autoplay is stopped from the autoplay button.
- No selector for how many numbers: the count picked on the board is the count played. The 1× levels
  play 3, 4, 5, 6, 8 or 10 numbers. Until the level can play the count (nothing picked, 1, 2, 7 or
  9 picked, Chain with fewer than 10) the pay row is a line that lists the sizes and says how many
  more reach the next one ("Pick 3, 4, 5, 6, 8 or 10 numbers: pick 1 more"), the play bar is dimmed, and a press shakes that line. No path
  asks the RGS for a mode the math does not publish.
- Random Pick takes a fresh set of as many numbers as are picked (10 with none picked or in Chain);
  they light up one after another.
- Everything is sized in one unit, the largest at which the screen fits without scrolling. On a
  long phone the tiles grow a little taller and the room left is shared above and under the game.
  Checked at 390×844, 360×640, 375×667, 768×1024, 1280×800, 844×390 and the 400×225 mini player.
- **Sound** (`src/game/sound.ts`; designed 2026-11-27, the user asked for sounds that fit the
  animations and reward the player; not yet heard and approved by them). No files: one small
  instrument played by the browser's synth, so each sound starts on the frame of its animation.
  They follow the sound settings.
  - One key (C major pentatonic): whatever a round plays is in tune with itself. Two voices: a
    mallet (wooden bar, warm) for the player's numbers, a bell (metal bar, bright) for gold.
  - Picking a number plays the next note up, freeing one the note it had; Random Pick is a quick
    run up; a press that did nothing is two low notes down; buttons are a dry click.
  - A round starts with a low knock and a breath of air while the old tokens fade. A lucky mark
    is one quiet bell; a lucky round's three marks climb the chord on the beat.
  - A hit plays the note of the meter's level, so a chain climbs the scale and rings brighter
    with each hit; a hit that raises the multiplier adds weight and a bell a fifth above; a
    faint high note goes with the light crossing the token. A miss is a soft low thud (with a
    middle C in it, for phone speakers). A lucky ball is three bells up the chord.
  - The last ball's held beat rises (tone and air) for its 520 ms and stops as the ball lands.
  - A win finishes the phrase as the card comes in: 4 notes from the round's cost, 6 and a held
    chord from 3×, 7 with a low root, the full chord and an answer from 10×, and the figure
    again an octave up for the mode's largest win. Below the cost: silence, a loss is not
    celebrated.
  - An echo one beat long (150 ms) and a short room hold the notes together; a limiter keeps a
    fast draw from clipping. Turbo plays shorter, quieter notes.
  - Checked by rendering scenes offline (`createKit` takes any audio context): peak under 0.9,
    tails end clean. Previews: `output/kilara-keno/sound/*.wav`.
  - The sea (2026-11-30, with the painted scene): recordings of the scene over the instrument, and
    a quiet bed of water under everything. Anchor chain when a hit raises the multiplier, iron
    with it from ×10 up, the rush of the scene's own bubble surge on a win (bubbles are heard
    only then; the drifting ones are silent), a ship's bell in a rush of
    bubbles on a win of 10× the cost or more. The bed is a calm 20 s loop of water (a slow wash; a busier, bubbling take and bubbles on
    every miss felt like drowning and were dropped the same day), no tune (a round
    is two seconds and repeats), about 12 dB under the effects' peaks, on the music volume, so
    the Audio switch silences it; it stops while the page is hidden. Files:
    `static/assets/audio/*.mp3` (ElevenLabs sound generation; takes, prompts and the levelling
    script in `output/kilara-keno/audio-v1`), loaded after the first press.

## How the game opens

Added 2026-11-27 at the user's request ("tambahkan intro studio dan welcome screen"), in the
studio's order for every game:

1. The Kilara Studio intro (`StudioIntro`, written into the page by `hooks.server.ts`).
2. The loading screen (`game/loader.ts`, HTML, on the intro's Malam): KENO CHAIN, a flat gold bar,
   "by kilara".
3. The welcome screen (`LoadingScreen.svelte`, HTML, on the game's navy): the name, the most a
   round of the 1× game can win (from the config), and three features drawn with the board's own
   tiles: pick your numbers, chain your hits, lucky numbers. A press anywhere, or Space, opens the
   game. The features and their wording are the builder's choice, not yet confirmed by the user.

## What the screen shows

- **Untouched**: slate tile with a darker edge under it. **Picked**: violet (`#9b87ff`).
- **Miss** (drawn, not picked): the tile sinks, its face flat dark, its number red.
- **Hit**: a flat green regular octagon (one flat colour, no edge or shadow, as large as the
  tile lets it be: on a tall tile its width follows the tile's) lands on the tile, and light
  gleams across its face once, a wide band and a thin one, as on a cut stone. Nothing leaves the
  token. The user's choices, 2026-11-27, in order: no diamond; hexagon; no shadow; a shine; larger;
  shine instead of the eight flying blocks; always regular; then eight sides, and the gleam on the
  face instead of an outline spreading outwards.
  Nothing on the screen is pixelated any more (the sunk tile's dotted face went 2026-11-27, at the
  user's request: a miss is a flat dark sunk tile with a red number); type and icons stay smooth.
- **Lucky number**: gold frame and a small up arrow, marked before the first ball on a number that
  was not picked; drawn, it carries a gold octagon and the meter goes up one step.
- **Lucky round** (Calm, Bold, Wild, Chain; 1 round in 5): 3 lucky numbers marked one beat (150 ms)
  apart, and the first ball follows the last mark as in any round (180 ms): marks and balls are
  one run. A long rest before the first ball read as a stutter (user, 2026-11-27). The meter's label STREAK gives its place to LUCKY ROUND.
- **Multiplier stairs**: seven blocks, each taller and a lighter gold; filled up to the best level
  reached. Steps the numbers in play cannot reach are dimmed; steps only a lucky round reaches are
  outlined until one starts.
- **Draw row**: one square per ball; a hit green, a lucky ball gold, a miss small and grey; hits
  that follow each other are joined.
- **Chain links**: lines between the hits that were joined, in the gaps between tiles, never
  across a number. The run in play is bright green; a link that a miss broke stays in its place,
  dimmed, so the round's broken chains remain readable. When the round ends, the chain that set
  the multiplier turns gold where it lies (a colour change, the line is not drawn again).
- **Pay row**: the cell of the hits so far is lit green, gold when the round wins its cost or more.
- **Result**: a dark card in the middle of the board, only when the round wins: "N OF M HIT ·
  STREAK ×K" and the amount. The amount shows whole at once, no count-up (user,
  2026-11-27). Green with a sound from 1× the cost, gold from 10×; below the cost no sound. No card when nothing is won, no sparks.
- **Timing and motion**: one ball every 150 ms (40 ms in turbo) at an even beat, with no pauses
  on hits; the only held beat is the last ball when one more hit would win ten times the cost or
  more. Every animation is one eased move (token, links, pips, meter step, result card), none is
  stepped or held. The user found the earlier version (irregular holds on hits, stepped
  "pixel" animations) stuttering, 2026-11-27. Measured: no long tasks and steady 60 fps at 4× CPU
  slowdown, so the stutter was the design, not the machine.
- **Joins between animations** (checked frame by frame, 2026-11-27; the user feels a stutter
  where one animation hands over to the next): nothing that is still moving is cut or started
  again, and nothing appears or leaves in a cut.
  - Press: the last round's tokens and result card fade out (110 ms) while the sunk tiles rise;
    the play bar goes down and comes back in 80 ms. The win beside the balance clears at the
    press. The balance is written at once, no count through the cents.
  - A token grows in and settles in one curve (280 ms), then light crosses it; a tile sinks and
    rises in 120 ms. A lucky mark (170 ms) and a meter step (200 ms) end before the next ball.
  - The last ball's held beat is one swell of the open numbers that is back at rest when the ball
    lands (2 × 260 ms = the 520 ms wait).
  - End: the last ball lands, the result card comes 240 ms after it (120 ms in turbo) and the
    controls open 350 ms later.
  - Autoplay and Space held: the finished board rests 300 ms, 700 ms after a win (half in turbo),
    before the next round, so a result is never cut off by the next press.

## Paytable and info

Redesigned 2026-11-27 at the user's request ("lebih mudah dibaca dan dilihat"); the builder's
design, not yet confirmed by the user. Both stay in the shell's sheet.

- **Paytable** (`PayTable.svelte`): the win as three blocks (hits value × multiplier = win), then
  one level at a time behind tabs (Calm, Bold, Wild, and the two bonus modes with their cost),
  opening on the level in play. A row per number of hits, a column per count of numbers; the
  column of the numbers picked now stands on the pick colour. Each column's top prize is gold,
  wins under 1× are muted, no win is a dash. A bonus mode shows its values as the pay row under
  the board does. The multiplier is the meter's own staircase (`LadderStairs.svelte`) with a
  worked example from the config.
- **Info** (`GameRules.svelte`): short, after Keno Xtreme's info page (user, 2026-11-27: "lebih
  sederhana, contoh dari keno xtrem"): what the game is in one paragraph, the board's five tiles
  drawn as the board draws them, a line per risk with its top prize, the multiplier's staircase
  with three lines, lucky numbers in two, a few lines per bonus mode, the buttons, and the return
  and top prize of every mode as two small grids (numbers down, risks across). The math's mode
  names are tied to the game's in one line under the grids.
- On wide screens both sheets are larger than the shell's (user, 2026-11-27): 1080 px wide, up to
  920 px tall (`--ui-sheet-large`, `--ui-sheet-max-height` in `Game.svelte`; the info asks for
  the large sheet through `Modals`' `gameRulesSize`). Other games keep the shell's sizes.

## Names

Risk names stay English in every language: CALM, BOLD, WILD. The two bonus modes have names of
their own since 2026-11-27 (the user asked for attractive names; these are my proposal, applied):
**Unbroken Chain** (math `chain_10`, 10×: a miss lowers the run one step and never breaks it) and
**Golden Chain** (math `chainmax_10`, 100×: three lucky numbers, gold on the board, in every
round). Anything above that still says Chain or Chain Max means these two. The 1× modes are named
as the math names them (CALM_3 … WILD_10). Where a bonus mode is listed (rules' mode table, replay
summary) the math's name stands beside the game's, as Engine asks. Each bonus mode's card in the
bonus scene has a picture in the lobby tile's own drawing (square links, each with a hard edge
under it, rising to the right): two green links for Unbroken Chain, three gold ones for Golden
Chain. The bonus button is the word "Bonus" alone, no icon (user, 2026-11-27). Those drawn
pictures were replaced by painted ones (`static/assets/ui/bonus-*.webp`, `betModeMeta.ts`).
