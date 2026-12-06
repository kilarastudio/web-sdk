# Safe Job: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-11-25 (crew motion test added 2026-12-02): the math is finished (`math-sdk/games/safe_job`) and the game exists as a
**grey box** (`apps/safe-job`, built from the SDK's lines sample): every screen and every mode
plays from the math's books with squares and words in place of art. Nothing in the grey box is a
decision about the look; theme, art style, palette and sound are all still open.

## What the squares stand for

- **Paying symbols** (H1–H4, L1–L4): grey squares with their math names, high symbols lighter
  than low ones.
- **Scatter** (S): a black square with a white edge, marked SCATTER.
- **Crew wilds**: white squares that stand for one-pose portraits: the crew member's letter where
  the face will be (D Driver WD, S Safecracker WC, M Muscle WM, H Hacker WH) and its multiplier on
  a dark plate along the bottom, e.g. "×12" (the Muscle multiplies by 1 and has no plate). The
  Safecracker also carries a small dial. A crew member that is sticky in The Job has a lit frame:
  the whole cell white around its square.
- **The crew layer**: crew stand in a layer over the reels, masked to the board. Sticky crew stay
  in their cells while the reels spin under them; crew that land with the reels join the layer
  when the reels stop. What the layer shows as lines are paid is exactly the math's `crewBoard`
  event. What each crew member does is in "Crew motion" below.
- **A paid line**: drawn through the board (thick over the symbols that pay), with a white tab
  under the board: line number, how many of which symbol, the crew multiplier, the amount.
- **Words above the board**: the free spin counter on the left; what the crew just did on the
  right (DRIVERS DRIVE, MUSCLE FILLS THE REEL, HACKER COPIES ×80, SAFECRACKERS CLIMB, MAX WIN).
- **The Job**: the background a shade lighter and the board's edge white. Its intro names the
  free spins and the crew it starts with; its outro counts up what it won.

## Names

Feature and mode names stay English in every language: THE JOB (free spins); modes ANTE, BONUS,
INSIDE, HEIST; crew DRIVER, SAFECRACKER, MUSCLE, HACKER.

## Crew motion

Decided by the user on 2026-12-02 (direction A): a crew member is a half-body portrait in one
pose; it does not walk, grow or change shape. What it does is done by an object or a number, moved
by code. The grey box tests exactly that, with squares for portraits (`components/Crew.svelte`,
`game/motion.ts`). These timings are the test's, not yet accepted by the user.

| Action | Kind | What moves | Time |
| --- | --- | --- | --- |
| Sticky (crew of The Job arrive) | code | The square comes up to size, then its frame closes in around it, lights and stays lit | 340 ms + 300 ms each, one after another |
| Driver drives | code | The square slides one reel left on its row in one curve, leaving a streak that fades | 460 ms, streak 260 ms |
| Driver leaves (from reel 1) | code | The square gathers speed and goes out through the board's left edge | 420 ms |
| Getaway | code | Where the Driver left, one token per Safecracker (an up-arrow per ladder step) flies to its number plate in an arc, all together; each Safecracker climbs when its token lands | 440 ms |
| Safecracker climbs | code | The number on its plate rolls to the next ladder value, one step at a time, while the dial turns an eighth of a turn a step; the old number is gone before the new one shows; a larger swell on the last step | 280 ms a step, down to 150 ms for long climbs |
| Muscle fills its reel | code | The Muscle swells; then a door as tall as the reel drops over it in one piece, behind the crew standing in that reel; it has a window where a scatter or another crew member stands, so they are never covered | 240 ms swell, 560 ms fall |
| Hacker copies | code | The copied crew member swells; a line runs from its number plate to the Hacker's, then the Hacker's number rolls | 340 ms line, 280 ms roll |

Every time is divided by the turbo time scale. The token's arc is dropped with reduced motion.

The motion test: open the game on the dev server with `?bench` in the link. A row of buttons plays
each action alone on a set board (`components/MotionBench.svelte`, dev server only), and ALL plays
one free spin with everything in it in the order a round plays it. The same code plays in real
rounds.

Frame sheets and recordings of the test: `reports/review/safe-job-2026-12-02-crew-motion/` in the
workspace.
