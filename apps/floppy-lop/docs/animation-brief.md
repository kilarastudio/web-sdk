# Floppy Lop: symbol animation brief (2026-12-02)

**Status:** the list was agreed by the user on 2026-12-02 ("setuju"). All five numbers were built
the same day and are in the game; what was built, where, and the lead's decisions are in `style.md`
("Art and animation", second round). Not yet judged by the user on a phone. The briefs below are
kept as the spec.

All sizes are at cell size. Durations follow turbo. With `prefers-reduced-motion` the timings stay
and overshoot and particles drop out. Reel symbols stay solid: no squash, stretch or wobble. The
rabbit gets no new pose: every reaction is inside its sitting or lying pose.

## What existed before this round

| Thing                | Animations                                             |
| -------------------- | ------------------------------------------------------ |
| Rabbit sitting (rig) | `idle`, `land`, `doze`, `sleep`, `tip`                 |
| Rabbit lying (rig)   | `settle`, `idle`, `doze`, `sleep`                      |
| Rabbit flop (sheet)  | sit to lie, 30 fps                                     |
| Pillow S (rig)       | `land` (thump), `win` (fluffed twice, three feathers)  |
| H1–H4, L1–L4 (rigs)  | `win` (0.9 s on screen)                                |
| Board (code)         | fall, land, stitched win patch, anticipation lane tone |

The board is still between spins, and the rabbit does not react when a line it multiplies wins.

## Build order

1. Rabbit reactions and the win order
2. Pillow anticipation and trigger
3. Non-winning symbols dim
4. Idle
5. Big win for the highs

One number at a time; each is shown to the user when done.

## 1. Rabbit and the win order

| Animation                                   | Kind       | Stays still            | Moves                                                                                                                           | Length                 | Plays when                |
| ------------------------------------------- | ---------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------- |
| Rabbit awake wins (sitting and lying, base) | rig        | rear and legs          | head rises 6% of body height, both ears lift 25° then fall slowly, one blink, chest swells once                                 | 0.9 s, back to `idle`  | a winning line crosses it |
| Rabbit asleep wins (Flop Time)              | rig        | eyes stay closed, body | one ear lifts 18° and comes down, one deep breath                                                                               | 0.9 s, back to `sleep` | a winning line crosses it |
| Number doubles (Fluffle)                    | rig + code | eyes stay closed       | body starts a little (up 4%, down), ears follow late; the old number lifts off and the new number drops into its place          | 0.5 s                  | a new rabbit falls asleep |
| Win order                                   | code       | symbols in their cells | symbols light and start their act column by column from the left, 70 ms apart; the rabbit's number turns gold on its turn, last | whole win stays 0.9 s  | every win                 |

All wins of one spin are still shown together; only their start sweeps from left to right.

## 2. Pillow

| Animation    | Kind                   | Moves                                                                                                                  | Length   | Plays when                       |
| ------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------- |
| Anticipation | rig                    | a landed pillow swells 5% and back, like breathing                                                                     | 1 s loop | while the next column is awaited |
| Trigger      | rig + feathers by code | patted three times, each higher (not two), then five feathers from each pillow fly to the middle of the board and sink | 1.4 s    | 3 or more pillows                |

A sleeping rabbit lifts one ear during anticipation: the "asleep wins" motion at half its size.

## 3. Non-winning symbols

Code only. They dim to 55% brightness in 120 ms when the win starts and return in 200 ms after
it. Rabbits never dim.

## 4. Idle

**Replaced on 2026-12-04** by the breeze wave and the slow lone stir (style.md, "Breeze, idle and
soft landing"); the rig idles in the table are still what a stirring high plays. Since the same
day symbols may squash softly on landing.

One random symbol every 0.4 to 0.9 s, never the same one twice running, only while the board is
at rest.

| Symbol        | Kind | Idle motion                            | Length |
| ------------- | ---- | -------------------------------------- | ------ |
| H1 chair      | rig  | the cloth sways once, the frame stays  | 0.6 s  |
| H2 mask       | rig  | one blink                              | 0.4 s  |
| H3 clock      | rig  | the hammer beats once, the clock stays | 0.3 s  |
| H4 book       | rig  | the front cover lifts 12° and closes   | 0.6 s  |
| L1–L4 letters | code | leans 4° and back                      | 0.5 s  |

## 5. Big win for the highs

Used for five in a row, or when a line is multiplied by a rabbit of ×10 or more. The same act,
1.3× as far, and the symbol grows 12% instead of 6%. Length stays 0.9 s.

## Left out on purpose

- `land` for ordinary symbols: 25 symbols land every spin; if all acted it would be noise.
- Idle on every symbol at once: the board is never still, but never stirs all together.
- New rabbit poses.

## How the result is judged

- A frame sheet of each animation, in the tool and in the game, at phone and desktop size.
- 60 fps with the CPU slowed 4× on a full-board win.
- A blind reviewer's score, reported as given.
- Feel is judged by the user on a phone.
