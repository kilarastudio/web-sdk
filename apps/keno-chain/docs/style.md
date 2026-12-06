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

## 2026-12-01: finishing pass (the user's notes from the phone, same day)

- No dropping ball and no ring of light: a drawn tile answers by itself, at once. Turbo lands a
  draw at once; it does not play it faster.
- Sound: see **Sound** under "How the screen is built" (plucked, short, as long as its animation,
  heard on a phone).
- The pearl of a hit is white almost to its edge with a pale lavender rim and a soft white light
  around it. When it lands only that light swells; the pearl is never brightened (a brighter
  moment burnt it to a flat white disc).
- A lucky tile waiting and drawn is the same tile in another colour: same number size and weight
  (700), same plate, same place (measured). The plate does not swell when its ball is drawn.
- The two sheets' brass frame (`static/assets/ui/frame.webp`) is cropped to the brass on all four
  sides, and shades the sheet with its own drop shadow, which follows its corners and rivets (a
  box shadow did not). The original picture is in `output/kilara-keno/ui-frame/`.
- Every button of the game's screen lights up under a pointer (brightness 1.18; not on touch):
  the shell's icon buttons, the bet field, Risk, Bonus, Random Pick, Clear, Play (which stops
  breathing while hovered). The shell's icon buttons wear the same stone and brass line as the
  game's fields: their background is painted on `::before`, so the stone goes there.
- Info page, THE BOARD: the five tiles are the board's painted slabs with its pearl and lucky
  plate, in the board's proportions. Welcome screen: see "How the game opens".
- A bonus mode's card and confirmation carry a short text (five draws, links never lost, the top
  multiplier, the starting chain, lucky numbers per draw; the confirmation adds the other size's
  RTP and top win, the cost and how to leave). With the full rules on them the amount stepper
  under the cards was cut off on a phone and the confirmation's REAL COST row lay under the fold
  at 320×568 and 400×225. The full rules and the paytable are on the info page.
- Wording: no translation says "purchase" or "pays" for a bonus round or a win, and "win table"
  is a win table in every language (pt, tr, pl, zh said pay table). Japanese says 獲得額 for a
  win and 当たり表 for the win table, not 配当 (payout); the shared UI's Japanese still says 配当,
  so this game's catalog gives the shared words it shows (PAYTABLE, TOTAL WIN, WIN MULTIPLIER,
  SINGLE WIN LIMIT) in its own terms. The i18n check lists those five as unused: they are used
  by the shared UI.

## 2026-12-01: bonus modes as five draws with a carried chain (math v4)

The user chose this on 2026-12-01 from three forms (math-sdk `games/keno_chain/MATH-bonus-v4.md`),
because five blind reviewers and Engine read the bonus modes as "a normal round in another colour".

- **One play of Unbroken Chain or Golden Chain is five draws** of 10 balls on the same numbers.
  Every hit adds a link to a chain that is never lost; every 3 links raise the chain multiplier
  (×1 to ×100). Each draw wins its hits × chain × lucky; the play wins the sum. Golden Chain starts
  with 6 links (×3) and marks 3 lucky numbers in every draw. Rules: math `readme.txt`.
- **What the screen adds**, all from things already on it:
  - `BonusTrack`: a row over the draw with a slot per draw (lit while it is on the board, its win
    when it ends) and the total so far. It stands there while a bonus mode is armed.
  - `HaulMeter` becomes the chain: its marks are the chain multiplier's rungs, the anchor only
    rises, and the links are counted under the multiplier with three dots for the rung in progress.
  - On the board every hit of a draw joins the one before it (the chain is never broken or dimmed),
    and a hit that reaches a new rung shows the multiplier on its tile.
  - `BonusDrawWin`: a draw that wins shows it on the board's top edge (hits, chain, lucky, amount)
    before the board is swept for the next draw. The last draw goes straight to the result.
  - The result plate reads "5 DRAWS · n LINKS · CHAIN ×m".
- **Timing** (builder's choice): about 19 s a play (250 ms a ball, 1.15 s on each draw's win),
  about 5 s in turbo. The stop button shows the rest at once, as in a round.
- **Words**: English never says "purchase", "pays" or "buy" (social play shows the same English):
  a play of a bonus mode is a "bonus round".
- Gone from the bonus modes: the soft run (a miss lowers it by one), lucky rounds, extra balls,
  12 balls.

## 2026-12-01: after the scored review of 30 November

The review (`reports/review/keno-chain-2026-11-30.md`) put the build at 5.3 to 6.0 on Engine's
scale. The user asked for every fix to be made overnight and left the choices to the builder
("buat keputusan mu sendiri"). **Everything in this section is the builder's choice and not yet
seen by the user.** Three of them go against earlier decisions of the user, named here so they
can be taken back:

- **Wins in three sizes** (`ResultCard.svelte`, `WinShow.svelte`). Against "the amount shows whole
  at once, no count-up" (2026-11-27), for large wins only. Under 10 times the round's cost: the
  card as before, the amount whole at once; under the cost the card is smaller and grey, no
  colour, no sound. From 10 times: the card grows, is headed BIG WIN and the amount runs up in
  1.3 s with a note for each tenth. From 100 times, and every mode's top win: the whole screen
  (MEGA WIN, MAX WIN): deep water lit from above, the anchor hauled up on its chain, pearls
  rising, the amount running up in 2.8 s. A press ends the count, a second one leaves; alone it
  leaves after 6 s (1.8 s in autoplay, Space held, turbo and replays). No coins, no sparks.
- **The pearl is shaded** (`KenoBoard.svelte`). Against "the pearl is flat SVG" (2026-11-30). It is
  still SVG, with a nacre gradient, a rim and a soft shade under it.
- **Tiles have material**: wet slate lit from above for an open number, violet mother-of-pearl
  for a picked one, a hollow for a miss, bronze in a brass frame for a lucky number. The colours
  and their meanings are unchanged.
- A round that wins its cost or more: its pearls and lucky balls hop one after another in the
  order drawn, for as long as the win stands.
- **Extra balls as an act**: the plate CHAIN ALIVE · EXTRA BALLS arrives large in the middle of
  the board, which is lit and framed in gold, stands for the held beat (now 1150 ms, was 760) and
  rises to the top edge. Turbo: straight to its place.
- **Menus in the game's colours** (`Game.svelte`, through the shell's variables): dark sea for
  sheets and cards, gold for ACTIVATE and prices (was the shell's sky blue on near black). The
  shared `ModalBuyBonus.svelte` gained three variables with the old values as fallbacks, so the
  other games are unchanged. The bonus tables in the paytable carry their painted chain.
- The welcome screen's four pictures use the board's new tiles; its first line names the sizes
  ("4, 6, 8 or 10 numbers", was "4 to 10").
- HOW TO PLAY names the amount list, the Menu button and the Audio switch (Engine's guideline 235).
- A round resumed on a device that did not keep its numbers leaves the book's numbers as the
  selection, so the play bar is ready afterwards.
- **A bonus mode has its own water** (`ScenePixi.svelte`; the user had left "the bonus modes'
  colour grades" open): Unbroken Chain plays in deeper, steel-blue water, Golden Chain under gold
  light, fading in and out over 0.9 s. On wide screens the game's sheet wears a rim of the mode's
  metal while it is on. When a mode is armed a plate with its painted chain, its name and its
  cost drops in over the board for 1.7 s.
- **A rise of the streak multiplier is shown where it happens**: its new value (×2, ×3 …) lifts
  off the tile of the hit that raised it, in the win colour, and fades (0.95 s).
- The win show stands on the scene's own sea floor (kelp at the sides, coral low), darkened.
- **After a blind second review the same night** (a separate reviewer who had not seen the first
  review: frontend 5, "poor animations" from two reviewers; `reports/review/keno-chain-2026-12-01/blind6`):
  - The result is a slim plate on the board's top edge, over the draw row, so it never covers a
    number. A win of 10 times the cost or more is counted in the middle of the board first, then
    docks there too.
  - The ball is a pearl that falls from higher. A hit makes its tile hop, a miss knocks it down,
    a lucky ball turns its plate over.
  - The chain between hits is drawn as a chain: a dark bed, the metal (green in play, gold for
    the run that set the multiplier, with a glow) and the gaps between links, 5 px wide (was a
    2 px line).
  - The two sheets (controls and game) are denser (0.84, were 0.5), so the plants behind do not
    read through the controls, and wear a thin brass frame with a lit top edge. Still one tone
    for both (user, 2026-11-30).
  - In a bonus mode the board itself is cast in the mode's metal: steel-blue tiles and fields in
    Unbroken Chain, bronze in Golden Chain.
  - The menu's card is opaque. The welcome screen names the game's highest win (100,000×), as
    the info page does.
  - After a second blind review (frontend 5 again; `blind2`): one ball every 250 ms (was 190) and
    420 ms before the result (was 320), so each ball's act is seen; from 3 times the cost the sun
    comes down through the water in shafts (gold from 10 times); a big win sends pearls up the
    whole screen while it is counted; the draw row steps back for the docked result; a bonus mode
    comes on with a sweep of light in its metal, its plate (2 s) and a sound, after the
    confirmation has left; Golden Chain's tiles are gold with gilded edges (they read as olive);
    Escape closes the menu.
  - After a third blind review (frontend 6; "low quality assets" and "poor bet UI bar" from two
    reviewers each, because the board and the sheets were still code-drawn): **painted tiles and
    a painted brass frame**. Tiles: sea slate (open), violet mother-of-pearl (picked), a hollow
    (miss), bronze in a brass rim (lucky number), brass-gold (lucky ball); the two sheets wear a
    brass frame with rivets, laid on as a nine-slice. Made with the Codex image tool from the
    anchor's style (masters and the sheet in `output/kilara-keno/ui-v1`, game files
    `static/assets/ui/tile-*.webp` and `frame.webp`, about 90 KB together). This goes against
    "the board's pieces are flat SVG" (2026-11-30) for the tiles; the pearl is still SVG. A bonus
    mode tints the open tiles and the frame through a filter (steel-blue, gold).
  - After a fourth blind review (frontend 6, assets 6; the flat navy sheets and the menus now
    decided the bet UI tag): the two sheets stand on painted sea stone (`panel.webp`, faint under
    the sheet's tone), and the menus, bonus cards, dialogs and the menu card are made of the same
    stone with a brass line; the chain between hits is the game's own painted chain
    (`chain.webp`, link after link on a dark bed; dull when a miss broke it, lit gold for the run
    that set the multiplier), no longer a drawn line; the meter's heading reads STREAK × LUCKY
    when a lucky ball multiplies it; the gleam on picked tiles keeps to the tile's shape.
  - After a fifth blind review (frontend 5; its reviewer weighed the flat controls harder): the
    fields and buttons of the controls are pieces of the same stone with a brass line, the play
    bar is sea-glass in a brass rim, light crosses the open tiles in a slow wave at rest, and a
    win of 30 times the cost or more is a HUGE WIN (larger plate, longer count, a shake).
  - **Where it stands**: five blind reviews gave the frontend 5, 5, 6, 6, 5 and an Engine
    estimate of 4.7 to 5.7 each time (once "up to 6.0"). The target of 7.4 was not reached.
  - Not done, the user's to decide: music (the reviewer's rubric wants a base and a bonus loop;
    "no tune" stands), the two flat sheets replaced by painted plates, a character.
- **Math, 2026-12-01**: `calm_10` has a new table (0 · 0 · 0.2 · 0.3 · 0.4 · 0.7 · 1 · 1.6 · 2.8 ·
  4 · 35), so its top win of 1,000× is reached 1 round in 4.7 million (was 8.9 million). RTP of
  the mode 96.53%. The bonus modes' tables were searched again and left as they are; the reasons
  are in `math-sdk/games/keno_chain/MATH.md`.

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
- The menu holds Info and the Audio switch (Paytable merged into Info, 2026-12-05). No Settings
  row (user, 2026-11-27): the game has no tune, only a bed of water (2026-11-30) that the switch silences with the effects, so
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
- **Sound** (`src/game/sound.ts`; redesigned 2026-12-01 for the board without a dropping ball:
  the user asked for sounds that calm and still reward; not yet heard and approved by them. The
  mallet-and-bell kit of 2026-11-27 is in git). No files: one small instrument played by the
  browser's synth, so each sound starts on the frame of its animation. They follow the sound
  settings.
  - Calm: no clicks or strikes (every note swells in over 5 to 12 ms), voices close to pure
    tones, hits from G4 up (the old kit started at C5 with a bell an octave above), the mix
    turned down 7 dB above 4 kHz, and a small dark room (0.45 s).
  - Everything is plucked: touched, then gone within half a second. The first take of this kit
    had held tones, slow swells and two tones a hair apart that shimmered; the user heard a
    violin and disliked it (2026-12-01). Do not bring held or bowed-sounding tones back.
  - A sound is as long as its animation and no longer (user, 2026-12-01: longer notes ran past
    their tiles into the next number, so sound and picture came apart). Heard lengths (to 30 dB
    under the peak; `tails.py`): hit 130 ms and a hit that raises the multiplier 175 ms (a
    number lands every 250 ms, the tile's hop is 360 ms), miss 50 ms, lucky ball 220 ms (tile
    turn 500 ms), lucky mark 105 ms, win 375 to 410 ms (card 280 ms). The old kit: 355, 910, 60,
    500, 350, 520 to 705 ms. No echo; the chain recording (0.9 s) is cut to 0.3 s; a part of a
    sound never starts later than the animation it belongs to.
  - Reward: one key (C major pentatonic), so a round is in tune with itself. Two voices: a drop
    (a kalimba tine through water, its pitch rising into the note like a bubble) for the
    player's numbers, glass (a small clear chime) for gold.
  - Picking a number plays the next note up, freeing one the note it had; Random Pick is a quick
    run up; a press that did nothing is two soft notes down; buttons are a small round blip.
  - A round starts with a soft falling note and a breath of water. A lucky mark is one quiet
    glass note; a lucky round's three marks climb the chord on the beat.
  - A hit plays the note of the meter's level, so a chain climbs the scale with a little more
    glass each time; a hit that raises the multiplier has a warm low chord plucked under its note
    (octave below and the fifth between) and glass a fifth above answers. A miss is a soft low knock (a short note falling from C5, with a dull breath), about 8 dB under a hit on a phone's speaker. The first take was a puff under 420 Hz, which a phone did not give at all; the user asked whether a miss had no sound (2026-12-01). Check every sound after a 450 Hz high-pass (`one.py`). A lucky ball is three glass notes up the chord over a low note.
  - The last ball's held beat is only a breath of water that rises and stops as the number
    lands: no tone.
  - A win finishes the phrase as the card comes in, over plucked low notes: 4 notes from the round's
    cost, 6 and a held chord from 3×, 7 with a low root and the full chord from 10×,
    and the figure again an octave up for the mode's largest win. Below the cost: silence.
  - Turbo: the draw lands at once and its hits are one quick roll up to the meter's note (up to
    four notes, 32 ms apart); no hits, one puff.
  - Checked by rendering the same scenes with the old and new kit offline
    (`output/kilara-keno/sound/v2-tenang/render.py`, `phone.py`): spectral centroid 460 to 850 Hz
    (old 520 to 1480), under 1% of the energy above 3 kHz (old up to 11%), peak under 0.8, and
    after a 450 Hz high-pass (a phone's speaker) the level is within 2 dB of the old kit's.
    Previews, old then new in one file: `output/kilara-keno/sound/v2-tenang/*.mp3`.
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
   While it stands every picture and recording of the game is fetched (`game/assets.svelte.ts`:
   23 pictures decoded and kept, 5 recordings kept as bytes and decoded at the first press); its
   bar is their progress and the welcome screen comes when all are in, so nothing is fetched
   after the player enters (checked on the build: 0 requests after the welcome screen through a
   round, the menus, the bonus sheet and a bonus round). A file that fails or takes more than
   12 s does not hold the game. Added 2026-12-01 at the user's request; before it a tile's
   picture came with its first use and the recordings after the first press.
3. The welcome screen (`LoadingScreen.svelte`, HTML, over the game's sea): the logo, the most
   any round can win (from the config, the bonus modes included), and four features on cards of
   the game's own field (painted stone, thin brass line): pick your numbers, chain your hits,
   lucky numbers, bonus rounds. Updated 2026-12-01 at the user's request: the pictures use the
   board's painted tiles (slate, shell, gold), its pearl and its brass chain, not CSS blocks;
   the fourth card is the bonus rounds (five draw slots lit in turn and a ×100 plate), since the
   largest win is theirs. Extra balls left the welcome screen and are told in the rules. A press
   anywhere, or Space, opens the game. Checked at 412×915, 320×568, 768×1024, 1280×720 and
   400×225. Which four features stand here is the builder's choice, not yet confirmed by the
   user.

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
design, not yet confirmed by the user. Since 2026-12-05 both are one sheet, Info: the paytable
first, then the rules, then the version (the shell's `ModalInfo`).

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
- On wide screens the sheet is larger than the shell's (user, 2026-11-27): 1080 px wide, up to
  920 px tall (`--ui-sheet-large`, `--ui-sheet-max-height` in `Game.svelte`). Other games keep
  the shell's sizes.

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
