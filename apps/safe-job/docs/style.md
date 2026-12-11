# Safe Job: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-12-11: the game is a **grey box** on the three-crew math (`math-sdk/games/safe_job`,
pass 5): every screen and every mode plays from the math's books with squares, plain shapes and
words in place of art. Nothing in the grey box is a decision about the look; theme, art style,
palette and sound are all still open. What is meant to be judged is the mechanic, the pacing and
the layout.

## Rules the grey box plays

The rules are the math's (`math-sdk/games/safe_job/readme.txt`); the game's rules page and
paytable are written from the same file and from the game config (`src/game/config.ts`, written
by `scripts/sync_math_config.py`).

- 5×5, 15 lines, three crew wilds: Driver (WD), Safecracker (WC), Muscle (WM). There is no fourth
  crew member (the Hacker was removed on 2026-12-10).
- Modes BASE 1×, ANTE 2×, BONUS 100×, INSIDE 200×, HEIST 650×; max win 50,000×.
- The feature has three tiers by the scatters that start it: THE JOB (3), INSIDE JOB (4), THE
  HEIST (5).

## What the shapes stand for

- **Paying symbols** (H1–H4, L1–L4): grey squares with their math names, high symbols lighter
  than low ones.
- **Scatter** (S): a black square with a white edge, marked SCATTER.
- **Crew wilds**: white squares that stand for one-pose portraits: the crew member's letter where
  the face will be (D Driver, S Safecracker, M Muscle) and its multiplier on a dark plate along
  the bottom, e.g. "×12" (the Muscle multiplies by 1 and has no plate). The Safecracker also
  carries a small dial. A crew member that is sticky in The Job has a lit frame: the whole cell
  white around its square.
- **The crew layer**: crew stand in a layer over the reels, masked to the board. Sticky crew stay
  in their cells while the other cells drop; crew that land with the reels join the layer when
  the reels stop. The reels do not draw a cell the crew layer holds, so a Driver that drives on
  leaves an empty cell behind, not a copy of itself. What the layer shows as lines are paid is exactly the math's `crewBoard`
  event. When the feature ends the crew leave and the reels go back to a board without crew.
- **The dial** (`components/SafeDial.svelte`): the Safecracker's ladder as a big dial beside the
  board, always there. It shows the highest multiplier a Safecracker on the board carries (in the
  base game ×2, ×3 or ×5 while one is on the board). The ring carries the ladder
  (1-2-3-4-5-6-8-10-15-20-30-50-100-150-250-500-1,000) and turns one notch a step under a fixed
  pointer; the number in the middle rolls with it; under it, the next step (NEXT ×8) in the
  feature and UP TO ×1,000 outside it. With no Safecracker on the board it rests at ×1, dimmed.
  The dial has no clock of its own: as it draws it reads the leading Safecracker's value and
  the very roll its plate is drawing (`crewState.lead` in `game/crewState.svelte.ts`), so the dial
  and the number in the cell agree on every frame, however fast the climb (until 2026-12-11 the
  dial walked the ladder on its own timer and could be a step behind). The books carry the value
  in `crewStart`, `crewBoard`, `crewGetaway` and `crewUpgrade`.
- **The Safecracker figure**: a loose placeholder silhouette standing at the dial with its hand
  on it, on the game's ground (a shadow under its feet), not in a box or frame. It breathes; it
  works the dial on every step, hops when a climb ends, and throws its other arm up and hops
  twice when the climb is three steps or more or reaches ×50.
- **A paid line**: drawn through the board (thick over the symbols that pay), with what it pays
  in words: line number, how many of which symbol, the crew multiplier, the amount.
- **Words**: the free spin counter and what the crew just did (DRIVERS DRIVE, GETAWAY: +2 STEPS
  EACH, MUSCLE: WILD REEL, SAFECRACKERS CLIMB, MAX WIN).
- **The Job**: the background a shade lighter and the board's edge white. Its intro names the
  tier, the free spins and the crew it starts with; its outro names the tier again and counts up
  what it won.

## Layout

`game/stateLayout.ts` places everything in canvas px from the room the shared HUD leaves
(`stateUi.hudInset`): the board is as large as that room allows and never under the HUD. Of the
two arrangements the one that gives the larger board is used.

| Screen | Board | Dial and Safecracker | Words |
| --- | --- | --- | --- |
| Tall (phone upright, 412×915: board 381 px wide) | as wide as the screen | in a band above the board: figure on the left, dial on the right (about 150 px across), the next step under the dial | counter above the board's left corner, crew action above its right corner, paid line on a tab under the board |
| Wide (phone on its side, tablet, desktop) | full height, in the middle | in the left margin: dial above, figure under it reaching up; the next step above the dial | in the right margin: counter at the top, crew action under it, the paid line as lines of text at the board's middle |

## Names

Feature and mode names stay English in every language: THE JOB, INSIDE JOB, THE HEIST; modes
ANTE, BONUS, INSIDE, HEIST; crew DRIVER, SAFECRACKER, MUSCLE.

## Reel motion

The owner chose the drop-in of Floppy Lop over the spinning strip on 2026-12-11. The code is
`game/reels.svelte.ts` (a port of `apps/floppy-lop/src/game/reels.svelte.ts` without what belongs
to that game's art); the numbers are `DROP` in `game/constants.ts`, Floppy Lop's with the
distances brought to this board's cell size.

- **The press**: every symbol rises a little (120 ms) and the board is cleared at once: every old
  symbol falls out through the bottom edge, bottom row first, the columns 30 ms apart. The board
  stands empty until the result is in.
- **The drop**: the new symbols rain in from one board height above, column by column (150 ms
  apart), each column bottom first with its symbols 38 ms apart. Everything falls under gravity
  with air drag. A symbol lands in its cell and gives once (320 ms). No two symbols fall alike:
  each is a little early or late, a little turned and off its line until it lands.
- **Turbo**: the same, about three times as fast (50 ms between columns). The **stop button**
  pours in at once every column that has not let go.
- **Anticipation**: a column the book marks (it may bring the scatter that starts The Job) comes
  a second after the one before, lit, its symbols floating down slowly.
- **Free spins**: the same clearing and drop start each free spin. The cells sticky crew stand in
  are kept: nothing falls out of them and nothing is drawn falling into them.
- **A resumed round** and the end of The Job set the board at once, without a drop
  (`settleReels`).
- With reduced motion the rise, the tilt and the give are left out.

Measured headless (slow-motion frames, 2026-12-11): base spin, press to last symbol in its cell
about 1.4 s; turbo about 0.6 s.

## Crew motion

Decided by the user on 2026-12-02 (direction A): a crew member is a half-body portrait in one
pose; it does not walk, grow or change shape. What it does is done by an object or a number, moved
by code. The grey box plays exactly that, with squares for portraits (`components/Crew.svelte`,
`components/SafeDial.svelte`, `game/motion.ts`). These timings are the grey box's, not yet
accepted by the user.

| Action | Kind | What moves | Time |
| --- | --- | --- | --- |
| Sticky (crew of The Job arrive) | code | The square comes up to size, then its frame closes in around it, lights and stays lit | 300 ms + 260 ms each, one after another |
| Sticky (crew that land in The Job) | code | The square swells once while its frame lights | 260 ms |
| Driver drives | code | A car comes up under the square (bonnet with a headlight ahead of it, boot behind, two turning wheels) and carries it one reel left on its row in one curve, leaving a streak that fades; the car sinks away when it stops | 110 ms car, 460 ms drive, streak 260 ms |
| Driver leaves (from reel 1) | code | The car gathers speed and goes out through the board's left edge | 110 ms + 420 ms |
| Getaway | code | Where the Driver left, one token per Safecracker (an up-arrow per ladder step) flies to its number plate in an arc, all together; each Safecracker climbs when its token lands, and the dial with it | 440 ms + the climb |
| Safecracker climbs | code | The number on its plate rolls to the next ladder value, one step at a time, while its small dial turns an eighth of a turn a step. The big dial shows the same roll on the same frame; when the climb ends it swells and sends out a ring, and the figure hops | 280 ms a step, down to 150 ms for long climbs; the dial's ending 320 to 520 ms, running into the next spin |
| Muscle fills its reel | code | The Muscle swells; then a steel door as tall as the reel (riveted plates marked WILD) drops over it in one piece, lands with a knock (the door springs back a little and the board dips with it), behind the crew standing in that reel; it has a window where a scatter or another crew member stands | 180 ms swell, 440 ms fall, 200 ms knock |
| Crew leave (The Job ends) | code | Behind the outro the crew layer fades and the reels are set to a board without crew | 220 ms |

Every time is divided by the turbo time scale (2). Arcs, overshoots, the knock and the figure's
hops are dropped with reduced motion.

## Wins

- A win's level is measured against what the round cost, not taken from the book
  (`game/winLevelMap.ts`, the studio's steps as in Floppy Lop): BIG WIN above 10×, SUPER WIN above
  25×, MEGA WIN above 75×, EPIC WIN above 250× the bet, MAX WIN at 50,000×. With ANTE on, the bet
  is 2× the base bet. A bought feature's total is a big win only above its price.
- Many lines in one spin are shown faster (five lines at full pace, more at down to half the
  time each), so the amount is never far away.
- In The Job every spin's win counts up as a small win; the big screen and the level's name are
  kept for the feature's total at the outro, under the tier's own name.
- The max win ends the round: what the books still list after it (a climb, added spins) is not
  acted out.
- At the spin press the last round's crew squares, steel doors and win line leave at once
  (`game/actor.ts`), and the symbols under them fall out with the rest of the board.

## Checking it

- The motion test: open the game on the dev server with `?bench` in the link. A row of buttons
  plays each action alone on a set board (`components/MotionBench.svelte`, dev server only): DIAL
  is a long climb for the dial and the figure, and ALL plays one free spin with everything in it
  in the order a round plays it. The same code plays in real rounds.
- On the dev server `window.__safeJob` (`game/debug.ts`) gives the headless tools what the game
  shows: the crew layer, the dial's value, the amounts and names the win screens showed, the book
  events played and how long each took.
- Pictures of the grey box of 2026-12-11: `reports/shots/safe-job/greybox-2026-12-11/` in the
  workspace. Frame sheets of the first crew motion test (four crew, 2026-12-02):
  `reports/review/safe-job-2026-12-02-crew-motion/`.

## Known gaps of the grey box

- No sound is loaded (every sound call is silent).
- A text that moves or fades every frame stands in a `Container` that takes the motion
  (pixi-svelte sets all of a Text's props when one changes, which draws the text again); the
  rolling numbers of the crew squares and the dial are built that way.
- The shapes are mounted with pixi-svelte's own components, not with the `addLayer` /
  `destroyTree` pattern the art build will need.
