# Floppy Lop: sound map

Made 2026-12-05 from the game's animations (timings from `src/game/*.ts` and `docs/style.md`).
Every sound is generated with ElevenLabs (music: `/v1/music`, effects: `/v1/sound-generation`);
the prompts, takes and build scripts are in the workspace's `output/floppy-lop/audio`.

## Direction

- **Vibe:** a lazy, sleepy, breezy meadow ("mengantuk", "sepoi-sepoi"). Soft, woolly, warm.
  Midday in the base game, late afternoon (nap time) in Flop Time.
- **Instruments:** plucked and touched only, gone after the touch: ukulele, nylon guitar,
  kalimba, marimba, felt piano, glockenspiel, music box, harp plucks, pizzicato bass, brushes,
  shaker, handclaps. **No** held or bowed tones (no violin, pads, swells, whistles), no brass.
- **Foley:** cloth, quilt, pillows, feathers, soft paws. Nothing metal or hard.
- **Key:** F major; notes for steps come from F major pentatonic (F G A C D), so stacked
  effects always sit with the music.
- **Length:** each effect ends with its animation (the table's "Anim" column); no tail or echo
  under the next motion.
- **Phone:** every effect has its body above 450 Hz (a phone speaker plays nothing below); lows are
  only weight under it.

## Music and beds

| Name                 | When                                                     | Length     | What                                                                                        |
| -------------------- | -------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `bgm_main`           | base game                                                | loop ~60 s | 82 BPM, F major. Fingerpicked ukulele, kalimba melody, felt piano, brushes, shaker, plucked bass. Lazy, sunny. |
| `bgm_freespin`       | Flop Time (from the sunset)                              | loop ~60 s | 70 BPM, F major lullaby. Music box + nylon guitar + kalimba, brushes, soft woodblock. Same family, slower, warmer. |
| `bgm_bigwin`         | big win screen (BIG to MAX) and the FLOP TIME WON screen | loop ~16 s | 112 BPM, F major. Ukulele strums, handclaps, glockenspiel and marimba, plucked bass. Happy. |
| `jng_flop_time`      | Flop Time intro screen shows                             | 3.0 s      | Lullaby-ish stinger: music box + ukulele rising, ends on a soft chord.                      |
| `jng_flop_time_won`  | FLOP TIME WON screen shows                               | 3.0 s      | Bright ukulele + glockenspiel flourish, ends on a strum.                                    |
| `amb_day`            | under `bgm_main`                                         | loop ~30 s | Gentle breeze in grass, sparse songbirds far off.                                           |
| `amb_dusk`           | under `bgm_freespin`                                     | loop ~30 s | Gentle breeze, soft crickets, one far bird now and then.                                    |

## Effects

| Name                     | When (code)                                                      | Anim   | Sound   | What                                                                                     |
| ------------------------ | ---------------------------------------------------------------- | ------ | ------- | ---------------------------------------------------------------------------------------- |
| `sfx_btn_general`        | any HUD button                                                   | -      | 0.10 s  | Felt button tap.                                                                         |
| `sfx_btn_spin`           | spin press                                                       | -      | 0.4 s   | A hand presses into the quilt: a muffled woolly sink, no note (fourth pass, 2026-12-05: the user disliked the felt-piano pair, "aku tidak suka suara saat tombol spin ditekan, dan saat spin berakhir", and chose A "Bantal" of four candidates, `tools/spin_candidates.py`). |
| `sfx_reel_stop_1..4`     | a column lands, `finish` in `reels.svelte.ts` (columns 0.2 s apart) | 0.34 s | 0.20 s | One soft woolly touch into the quilt, no note; third pass: one per column instead of two, attack rounded, top off at 1.4 kHz, 5 dB softer, volume 0.6 (2026-12-05 second pass: the user found a pluck per column "terlalu cepat temponya, dan kurang vibe mengantuk"). |
| `sfx_reel_stop_5`        | the last column lands: the spin has ended                        | -      | 0.5 s   | The column's soft touch, then the same quilt sink 0.1 s later, a little deeper. Same material as the press, so a spin's end and the next press still join. Level by peak (-8.8 / -7.3 dBFS), as loud as heard in the choice. |
| `sfx_breeze`             | the idle breeze wave crosses the board (`blow` in `idle.svelte.ts`, every 7 s, 9 s in Flop Time) | 2.3 s | 2.0 s | Wind in grass swelling at 0.85 s and fading, panned left to right with the wave, volume = the wave's strength; a spin fades it out in 0.32 s (user: angin sepoi-sepoi when the symbols are blown). |
| `sfx_scatter_stop_1..5`  | a pillow lands, `thump` (nth pillow of the spin)                  | 0.45 s | 0.45 s  | Plush pillow thump + two-note chime, a step higher per pillow.                          |
| `sfx_anticipation`       | loop while a column is awaited (lane lit, pillows breathe)       | 1 s/col, breath 0.6 s | loop 1.2 s | Two soft pats per 1.2 s (the breath) over a quiet plucked tick; stops when it lands. |
| `sfx_rabbit_land`        | the rabbit lands in its cell and hops, `rabbitLanded`            | 0.46 s | 0.45 s  | Furry paw bump + tiny wooden "boop".                                                    |
| `sfx_rabbit_flop`        | the flop, `flopRabbit` (belly down at 80%)                       | 0.75 s | 0.75 s  | Cloth swish, three plucks falling, plush belly thud at 0.6 s.                           |
| `sfx_bigflop`            | three-cell flop                                                  | 0.75 s | 0.80 s  | The flop a step lower and heavier (derived).                                            |
| `sfx_number_pop`         | the rabbit's number pops in                                      | 0.25 s | 0.25 s  | Round bubbly pluck + one glockenspiel note.                                              |
| `sfx_number_double`      | Fluffle: a sleeper's number doubles, `swapNumber`                | 0.5 s  | 0.5 s   | Two rising glockenspiel notes, "ba-ding".                                               |
| `sfx_sleeper_drop`       | sleepers drop in lying down, `sleepersEnter`                     | 0.48 s | 0.45 s  | Soft plop into a quilt.                                                                  |
| `sfx_doze`               | base rabbits nod off after 9 s, `nodOff`                         | 0.6 s  | 0.6 s   | Three falling music-box notes, very soft.                                               |
| `sfx_sym_clock`          | H3 wins (its column's turn), `ringWin` → `sfxSymbolWins`          | 0.9 s  | 0.8 s   | Alarm clock ringing under a sock, three bursts on the hammer's beats (0.05, 0.34, 0.61 s). User's ask, 2026-12-05: every high has its own sound. |
| `sfx_sym_chair`          | H1 wins                                                          | 0.9 s  | 0.7 s   | Creak as it lifts, wooden clack on each landing (0.27, 0.56 s), cloth flutter.          |
| `sfx_sym_mask`           | H2 wins                                                          | 0.9 s  | 0.9 s   | Zip as the eyes look left (0.15 s) and right (0.34 s), a click and a tiny bell on the blink (0.65 s). |
| `sfx_sym_book`           | H4 wins                                                          | 0.9 s  | 0.8 s   | Covers flap twice like wings (0.14, 0.45 s), a breath of pages.                        |
| `sfx_sym_letter`         | a letter wins (one sound for A K Q J)                            | 0.9 s  | 0.8 s   | Button pops off (0.11 s), spins, clicks back (0.59 s) and bounces.                      |
| `sfx_win_low`            | a win lights, only letters in it, `ringWin`                      | 0.9 s  | 0.35 s  | Three rising ukulele plucks, 70 ms apart like the win's column sweep.                   |
| `sfx_win_high`           | a win lights with a high symbol                                  | 0.9 s  | 0.9 s   | Four rising kalimba + glockenspiel notes.                                               |
| `sfx_win_rabbit`         | a rabbit's number turns gold on a win (multiplier)               | 0.9 s  | 0.6 s   | Warm ukulele chord strum + bell.                                                        |
| `sfx_win_countup`        | loop while a small/medium amount counts                          | 0.6-1.8 s | loop 1.0 s | Quick soft marimba ticks.                                                           |
| `sfx_win_collect`        | count-up ends                                                    | -      | 0.5 s   | Felt pluck + bell "plink".                                                              |
| `sfx_win_medium`         | nice / substantial win (2x-10x) starts counting                  | 1.4-1.8 s | 1.4 s | Short happy ukulele + glockenspiel flourish.                                           |
| `sfx_winlevel_big..epic` | each big win level lands (BIG, SUPER, MEGA, EPIC)                | -      | 1.0 s   | Strum + clap + bell hit, a step higher per level (derived from one take).               |
| `sfx_winlevel_max`       | MAX WIN lands                                                    | -      | 2.0 s   | Bigger strum, claps, glockenspiel run.                                                  |
| `sfx_winlevel_end`       | big win count-up finished                                        | -      | 1.1 s   | Final strum + bell.                                                                      |
| `sfx_scatter_win`        | pillows trigger Flop Time (three pats 24/48/80 px, feathers 0.65 s) | 1.4 s | 1.4 s  | Three pillow pats, each with a higher pluck, then a feather whoosh.                     |
| `sfx_retrigger`          | pillows add spins in Flop Time                                   | 1.1 s  | 1.1 s   | Two fluffs + feather puff + two rising plucks.                                          |
| `sfx_sunset`             | into Flop Time: board away, sun goes down (0.26 + 2.0 s)          | 2.3 s  | 2.3 s   | Slow falling harp plucks over a breeze that settles.                                     |
| `sfx_sunrise`            | back to base: sun climbs (0.26 + 2.0 s)                           | 2.3 s  | 2.3 s   | Rising harp plucks, a bird chirps at the end.                                           |

## How it was made (2026-12-05)

- **Straight from ElevenLabs:** the music (`/v1/music`), both beds, both jingles, the HUD tap,
  the count-up ticks and the medium-win flourish. Picks: music and beds take A, big win music B,
  Flop Time jingle A, FLOP TIME WON jingle B; the other takes are on the listening page.
- **Composed from an ElevenLabs kit:** the sound model makes one good sound but not a run of notes,
  and "soft pillow" prompts come back as bass a phone cannot play. So single notes and single foley
  hits were generated (kalimba, glockenspiel, harp, ukulele note and strum, music box, clap, cotton
  pat, cloth swish, feathers, breeze puff, boop, alarm clock, wood clack, creak, book flap, button
  click, pop, zip; `kitgen/`), each note's pitch measured and tuned to F major pentatonic, and every
  effect laid out by `tools/compose.py` on its animation's beats (rig time × 0.9 for symbol wins,
  × 1.1 for the pillow's retrigger, × 1 for its 1.4 s trigger).
- **Build:** `tools/build.py` trims, high-passes (body above 450 Hz for phone speakers), levels
  and packs the sprite into `static/assets/audio/sounds.{json,m4a,mp3}` (48 sounds, 3.3 MB).
- **Music rules in the game:** the base music stops when the Flop Time screen shows (its jingle
  plays alone), Flop Time's music starts with the sunset; a big win switches to `bgm_bigwin` and
  back; the FLOP TIME WON screen plays `bgm_bigwin` for a big total, else its jingle alone. Free
  spin wins get the tally and plink only, no flourish.
- Checked in the game (desktop, local server): base spins, a rabbit flop and win, a Flop Time and a
  Snuggle buy to the end, with every sound's start time logged against the animations. Not yet
  heard on a phone.

## Transition audit (2026-12-05)

The user asked for every join between animations and sounds to be smooth (timing, ease, sound). Rounds were played
through the replay path in headless Chrome (eight books: plain win, rabbit win, two rabbits, big win, anticipation that
misses, a natural trigger into Flop Time, a bought Flop Time with a retrigger, a Snuggle with a big total) while every
frame's motion values (`window.__floppyMotion`, dev only), every Howler call and the screen were recorded
(`output/floppy-lop/audio/tools/av_audit.py`, `av_report.py`, `av_pops.py`, `av_mix.py`, `av_respin.py`).

Seams found and fixed:

| Seam | Fix |
| ---- | --- |
| Every music change was a cut (base → big win → back, base → Flop Time, the outro) and the beds swapped in one frame | `Sound.svelte`: the old music fades out (0.25 s around a big win, 0.5 s otherwise), the new one fades in (0.3 / 0.9 s); beds cross-fade over 1.6 s |
| Count-up and anticipation loops stopped mid-tick | `sfxStop` fades 70 ms before the stop |
| Stacked sounds peaked at +1.1 to +2.3 dBFS | a limiter on Howler's master (only touches peaks) |
| A big win count that passed several levels at once played every level's hit together (+4 dBFS) | only the highest level reached in that moment is heard, with one thump |
| The spin button is a stop button while a round runs (shared HUD), but every press played the spin's breathe-in, so a stop sounded like a spin that never came | only a press from idle breathes in; a stop is the soft HUD tap |
| Up to 7 one-shots at once on a Flop Time win | at most two symbols are heard per win, the two that pay most |
| Balance: pillows 14 dB over the soft column landings, book and letter 5 dB under the clock, HUD tap too quiet | volumes and a soft saturation on the transient symbol sounds (`build.py`, `compose.py`) |
| A pillow's night-blue patch vanished in one frame as a spin started | fades in 180 ms (`clearPillowMarks`), also on a board that was set at once |
| A rabbit's number popped in at the sitting rabbit's corner and jumped to the middle when the flop ended | it shows over the cells the rabbit will lie on from the start (`lieOn`) |
| A symbol's win or idle rig cut short by a spin vanished mid-motion | rigs that leave fade in 120 ms (`WinRigs.svelte`) |
| The breeze's strength jumped 0.66 → 0.25 when the tree's loop restarted with the light (clouds braked) | the level eases towards its beat (0.35 s) |

Shared HUD, round end (2026-12-05): a press after the reels are still was a stop with nothing to stop. First the press was kept and started the next round as soon as this one ended; the user found that bug-like (the next spin could be sent while the win notice was still on screen: "spin lagi bisa kalau round sebelumnya sudah benar-benar selesai") and it was taken out the same day. Now the game sends `stopButtonDone` once a one-spin round's reels have landed, and until the round has ended the spin button shows BET, muted, and a press does nothing (no sound). A base round ends only after the win notice has faded (WIN_LEAVE_MS 400 ms, in bookEventHandlerMap.ts). Tests: no press in a round's end started a spin (Floppy Lop 3 of 16 presses fell there, Pratala 4 of 10), nothing started by itself, and screenshots at the moment a winning round ended show no notice. A stop while the columns run is unchanged.

Checked and left as they are: no dead holds inside a round (nothing still for more than 0.35 s without a sound
starting); win stitches, pulse and number pops reset at the point where the picture is the same; the screen pops at
the sunset and sunrise were the recorder's own (screencast pauses after a click; the game's frames ran at 16 ms).

A whole spin (press + five columns) is about 4 dB quieter since the third pass, peak -7.4 dBFS (was -4.0), no energy above 3 kHz. The fourth pass dropped the notes from the press and the end (choice A, above).

Not given a sound on purpose: the idle breeze wave (the bed carries it), dimming, the dusk step
per free spin, board fades on their own.
