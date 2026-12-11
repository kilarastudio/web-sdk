# Fang & Flame: style

This game's own look and feel. What it shares with every Kilara game is in
`docs/kilara/style-kilara.md`; how it is built is in `docs/kilara/game-workflow.md`.

The name players see is **Fang & Flame** (since 2026-12-11; before that Dwanda, then Phoenix
Dragon). Every code id stays `dwanda`: math and RGS id, app folder `apps/dwanda`, package name.

Status 2026-12-11: the game is a **grey box** on math v2 (`math-sdk/games/dwanda`, rules in its
`readme.txt`, numbers in `MATH.md`): every screen, every mode and every book event plays from the
math's books, with squares, flat shapes and words in place of art, and no sound files. Layout and
the motion of the key moments are meant to be judged; nothing in it is a decision about the look.

- **Decided** (2026-12-10 and 2026-12-11): the name; an own world, apart from Pratala's dragon;
  the board stays 7×7; three tiers of the Duel by scatter count; the two-sided territory is the
  headline; max win 45,000×. Feature and mode names (the Duel, Blaze, Eclipse, Clash cell) stay
  English in every language.
- **Not decided**: palette, art style, the two characters, symbols, sound, final motion. The
  orange and teal in the grey box only tell the two sides apart.

## Rules the grey box follows (math v2)

- 7×7 cluster pays with tumble. Phoenix symbols P1 to P4 and dragon symbols D1 to D4 pay the same
  by rank; scatter S; no wilds.
- A winning cluster marks its cells for its side. A cell the other side had becomes a Clash cell
  at ×2; a Clash cell under a later win doubles, up to ×1,024. A cluster pays times the sum of the
  Clash cells under it. In the base game the territory is cleared at every round.
- The Duel: 10 free spins in every tier, +5 for 3 or more scatters during it. The territory stays,
  and a winning cluster's mark also spreads to the cells next to it.

| Scatters  | Tier     | Mode that buys it | The Duel starts on                                                                                                        |
| --------- | -------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 3         | The Duel | bonus, 160×       | an empty territory                                                                                                        |
| 4         | Blaze    | blaze, 250×       | 5 Clash cells at ×4 on random cells                                                                                       |
| 5 or more | Eclipse  | eclipse, 500×     | reels 1 to 3 phoenix, reels 5 to 7 dragon, the middle reel a front line of 7 Clash cells at ×4 with its centre cell at ×8 |

All three tiers also come from a base or ante spin. Ante costs 3×.

## What the grey box shows

- **Symbols** are squares with their math names, smaller than their cells so the territory shows
  around them. Phoenix symbols are light and warm with a "▲" in the top left corner, dragon
  symbols dark and cool with a "▼"; rank 1 is the outermost shade of each side. The scatter S is
  the only white square. Scatters that start or extend the Duel beat three times.
- **Territory** belongs to the positions. Its colour lies on the board under the symbols (orange
  phoenix, teal dragon, in a calm tone), with an edge in the same colour over them. Where a
  phoenix cell touches a dragon cell a thick white **front line** runs between the cells.
- **A Clash cell** is both colours at full strength, cut corner to corner: phoenix upper left,
  dragon lower right, the same in every cell, with an edge half orange and half teal. There is no
  white fill and nothing over the symbol but a small **badge** in the lower right corner with the
  value ("×16"). The front line runs through the cell along the cut. The value shows in three
  ways, so strong ground stands out on a full board: the badge is dark at ×2, white at ×4 and ×8,
  yellow and larger from ×16, larger again from ×128; the cut widens with every doubling and is
  yellow from ×8; from ×8 the cell has a yellow frame that thickens with the value.
- **The two sides** stand loose in the world as flat stand-in shapes: the phoenix left of the
  board and the dragon right of it, each facing the board, on an upright phone above the board's
  two top corners (the board keeps its full width).
- **The count under each side** is every cell that shows its colour: its own cells plus the Clash
  cells, which carry both colours and count for both ("PHOENIX 36"). While there are Clash cells
  a small line under it splits the number ("1 OWN + 35 CLASH"), so a side whose ground has all
  become shared does not read as having lost it. "+N" on a lunge counts the same way.

## Motion of the key moments

Timing is in `src/game/territory.svelte.ts` (one clock per change, every cell knows its turn);
turbo runs everything at twice the speed.

| Moment                        | What moves                                                                                                                                                                                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marking                       | The colour grows out of the middle of each cell with a white flash: first the cells of the winning clusters, then (the Duel) the cells the mark spread to. The side that took cells lunges at the board and shows "+N".                                   |
| Clash cell made               | After the marks: the two colours slide in from left and right and meet, the cell flashes white, a ring leaves it and the badge pops in. New Clash cells go one after another. Both sides strike.                                                          |
| Doubling                      | After the new Clash cells: the badge punches up and changes (and steps up in colour and size), a ring leaves the cell.                                                                                                                                    |
| Clash cells multiplying a win | A white ring closes in on each Clash cell under the cluster while "win × multiplier" shows on it.                                                                                                                                                         |
| Base round start              | The last round's territory fades while the board falls away.                                                                                                                                                                                              |
| The Duel starts               | Scatters beat three times, the screen dips, then the tier's intro: scatter count, the tier's name landing, free spins, what it starts on. A press goes on (autoplay after 4.5 s).                                                                         |
| Starting board                | The Duel: a light crosses the empty board. Blaze: the five Clash cells are struck one by one. Eclipse: phoenix territory rolls in from the left edge and dragon territory from the right, then the front line is struck cell by cell, the ×8 centre last. |
| Free spin counter             | "BLAZE 3 / 10" above the board's left corner; a retrigger shows "+5 FREE SPINS" over the board and the total bumps.                                                                                                                                       |
| Wins in the Duel              | Every spin's win shows small and short; the big screen comes once, at the end.                                                                                                                                                                            |
| Max win                       | "MAX WIN" slams in over the board with 45,000× and the amount, and says the round ends here.                                                                                                                                                              |
| The Duel ends                 | "<TIER> COMPLETE", the win level's name for a big win, the total counted up; a press goes on. The territory fades and the base game returns.                                                                                                              |

## Layout

`BOARD_PLACE` in `src/game/constants.ts` sets the board's size and height per layout. Checked at
412×915, 360×640, 820×1180, 915×412, 1024×768 and 1280×720: nothing overlaps the HUD.

## Playing a chosen round

`./dev-dwanda.sh` (workspace root) starts the local game server on port 3016 and the dev server
on 3082. The game server plays a small package of the books (`.lgs-math/dwanda`, made by
`tools/lgs_preview_math.py` with `--keep` for rare rounds), so a round can be forced by its id:

```sh
curl -sk -X POST https://localhost:3016/api/devtool/force-event \
  -H 'content-type: application/json' -d '{"mode":"base","eventId":66452}'
curl -sk -X DELETE https://localhost:3016/api/devtool/force-event   # back to random
```

The forced round is played by every bet in that mode until it is cleared. Rounds kept on purpose:

| Mode                          | The Duel                          | Blaze                          | Eclipse                                        | Max win 45,000×             |
| ----------------------------- | --------------------------------- | ------------------------------ | ---------------------------------------------- | --------------------------- |
| base / ante (natural trigger) | 28310 (72.6×), 127369 (retrigger) | 154199 (125×), 110844 (1×)     | 66452 (26.8×), 141081 (792×), 188280 (20,909×) | 85741 (Duel), 86911 (Blaze) |
| bonus                         | 86670 (7.8×), 55284 (retrigger)   |                                |                                                | 39023                       |
| blaze                         |                                   | 22761 (19×), 59273 (retrigger) |                                                | 29931                       |
| eclipse                       |                                   |                                | 85983 (41×), 32930 (retrigger)                 | 20469                       |

On the dev server every book event is noted on `window.__bookEvents` as it starts and ends, for
the play tools (`tools/play`); a built game does not have it.
