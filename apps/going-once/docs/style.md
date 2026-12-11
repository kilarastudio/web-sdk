# Going Once: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

Status 2026-12-11: the game is a **grey box** (`apps/going-once`) that plays the math's second
version, the one with the bid meter (`math-sdk/games/going_once`, rules in its `readme.txt`).
Every screen and every mode plays from the math's books with squares and words in place of art.
The layout and the motion of the key moments are meant to be judged; nothing in the grey box is a
decision about the look. Theme, art style, palette and sound are all still open.

## What the squares stand for

- **Paying symbols** (H1–H4, L1–L4): grey squares with their math names, high symbols lighter
  than low ones. **Wild** (W): a white square.
- **Lot** (P): a black square with a white edge showing its value in multiples of the base bet
  ("5×"). A lot seen while the reels spin, before it has a value, reads LOT.
- **Gavel** (G) and **buyer** (B): black squares with a white edge marked GAVEL and BUYER.
- **Base game gavel**: the gavel's cell swells; when the spin has a line win the words
  GAVEL: LINE WINS ×2 show above the board before the lines are paid.
- **A paid line**: drawn through the board (thick over the symbols that pay), with a white tab
  under the board: line number, how many of which symbol, the multiplier, the amount.

## The Auction

The Auction runs by itself from its opening to the fall of the hammer. Nothing in it waits for
the player: the opening screen and the closing count go on after a moment, and a press only
shortens the wait.

It is played on its own board over the reels, on the same 15 cells, with three things around it
that stay in view for the whole auction:

- **The bid meter.** All eleven steps are drawn from the start (×1, ×2, ×3, ×5, ×8, ×12, ×25,
  ×50, ×125, ×300, ×1000), so the steps still to climb are always in sight. Steps passed are
  grey, the step the meter stands on is white, the steps above are dark. A large figure beside
  it repeats the step it stands on. On upright screens the meter is a staircase above the board
  that rises to the right, as tall as the room above the board allows; on wide screens it is a
  ladder to the right of the board.
- **The hammer's count.** RESPINS and the number left, then three lamps: GOING ONCE, GOING
  TWICE, SOLD. A respin on which nothing lands lights the next lamp; anything landing puts all
  three out again. It sits above the meter on upright screens and to the left of the board on
  wide ones.
- **The running sum.** LOTS (their total) × BID (the meter) = what the auction is worth at that
  moment. Under the board on upright screens, in the left column on wide ones. A line of words
  under the board says what just happened (GOING ONCE, BID RAISED TO ×5, BUYER COLLECTS REEL 3).

What moves:

- **A respin**: a bar runs down every empty cell; what lands drops into its cell from above,
  reel by reel.
- **A gavel** swings back and strikes, the board shakes, a tag with the new step flies from the
  gavel to the meter, the meter moves up one step with a jolt of the step and of the large
  figure, and the gavel fades from its cell. A raise a buy mode starts with is struck by a large
  gavel over the middle of the board (OPENING BID), once per raise, from ×1 upwards. A gavel
  that lands while the meter is on ×1000 strikes the same way and the words say the meter stays.
- **A buyer**: every other lot in its reel sends a tag with its value to the buyer, the buyer
  shows the sum growing ("+5×"), then turns over into a lot of that value.
- **The fall of the hammer**: SOLD lights, every lot swells, and the sum is written over the
  board in the order it is made: LOTS 37×, then × BID ×50, then = 1,850× with the amount in
  money. A **Full House** adds its own line (FULL HOUSE ×2) before the total doubles. No
  result on screen goes above the max win (25,000×): where the lots × the meter would, the
  running sum, the hammer's result and its money amount read MAX WIN and 25,000×, while the
  lots' total and the meter keep their real values. After
  that the amount is counted up once on a dark screen (THE AUCTION WON).

The background is a shade lighter and the board's edge white while the Auction runs. Turbo runs
every one of these motions at twice the speed; none is skipped.

Nothing is ever called a jackpot, Grand, Major or Mini: the full board doubling is FULL HOUSE.
There is no multiplier that is not on the meter, and no draw at the hammer.

## Names

Feature and mode names stay English in every language: THE AUCTION, BID METER, FULL HOUSE; modes
ANTE, BONUS, GAVEL, PRIVATE.

## Playing it locally

`./dev-going-once.sh` (workspace root) starts this game's own local game server on port 3015 and
the dev server on port 3072, and prints the phone link. The game server reads a small package of
the math's books (`.lgs-math/going_once`), written by `tools/lgs_preview_math.py` from the math's
publish files; it keeps the rare rounds (a Full House, every step of the meter, the max win) so
they can be played, and its odds are not the game's. `src/game/config.ts` is written from the
math's own frontend config by `scripts/sync_math_config.py`.
