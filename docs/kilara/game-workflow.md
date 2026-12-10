# How a Kilara game gets built

The workflow used for the first release games (Pratala, `apps/pratala`; Floppy Lop,
`apps/floppy-lop`), written so the next game can follow it whatever its theme or art style. It
says how the work is done. What a game should look and feel like is kept apart from it:

- [`style-kilara.md`](style-kilara.md): what every Kilara game shares (HUD, menus, motion and
  sound principles).
- `apps/<game>/docs/style.md`: one game's own theme, palette and art decisions.
- The art path the game uses: [`art-cartoon.md`](art-cartoon.md), [`art-pixel.md`](art-pixel.md)
  or [`art-3d.md`](art-3d.md): how its art is made.

A new game copies the workflow, keeps the studio style, and writes its own game style.

## Roles

- **The user** decides direction and judges feel: theme, what looks good, whether motion and sound
  are right. They test on a real phone over Tailscale.
- **The lead agent** plans, writes the code, checks every result, and reports plainly what was
  verified and what was not.
- **Subagents** take whole, separable jobs (a batch of sounds, a set of animation frames). Use a
  judgment-grade model for work that needs taste and checking, a cheap one for mechanical work;
  never the lead's own model by default. Give each a brief that says what exists, the standard to
  meet, what to report, and what not to touch. Their reports are claims: look at the result.

## Stages

1. **Research and theme.** Research first when the question is open (a report with sources).
   Offer three themes and judge them as a player would, not as a developer. The user picks.
2. **Choose the art path** with the user (see "Art paths" below) and write it into the game's
   `style.md`. The path decides how symbols, character, background and their animation are made.
   Sound comes from a sound model on every path.
3. **Lock the look before making anything.** One palette, light direction, the path's own locks
   (pixel density and outline; outline and shadow rule; the Blender studio), and the symbol table
   (each symbol's hue, value and silhouette; see "Reel symbols" in `style-kilara.md`). Write it
   into the game's `style.md`. Everything made later is checked against it.
4. **Build the game end to end, thin.** Loading, welcome screen (features), base game, every
   mode, bonus, big wins, replay. Platform rules come first (`.agents/skills/stake-engine-frontend`).
5. **Make it feel good, one layer at a time**, in this order, each shown to the user before the
   next: reel motion, win feedback (hit, count-up, coins, sound), escalation over a run of wins,
   each symbol's own win act, idle life, anticipation, the character's reactions, ambient life
   (flames).
6. **Menus and the rest of the UI** through the shared parts (`packages/components-ui-html`).
7. **Commit in parts** when the user asks, straight to `main`.

## Art paths

Each game picks one path for its art, decided with the user in stage 3. A path says how symbols,
character, background, font and their animation are made, and what each costs. A game may borrow
one piece from another path (a pixel game's backgrounds are generated, then locked to its grid),
but the reels and the board follow one path so the set looks like one hand made it.

| Path                                          | Look                                            | Built first for | Status                                    |
| --------------------------------------------- | ----------------------------------------------- | --------------- | ----------------------------------------- |
| [Cartoon from an image model](art-cartoon.md) | Flat cartoon, one even outline, one shadow tone | Floppy Lop      | In use                                    |
| [Pixel art](art-pixel.md)                     | Fixed palette and grid, mostly drawn by code    | Pratala         | Not the default since 4 December 2026     |
| [Modelled in 3D (Blender)](art-3d.md)         | Stylized 3D render, no outline                  | (H3 test only)  | Agreed 4 December 2026; kit not built yet |

## Making assets

What holds on every path:

- **Prompts for generated images** forbid the shine cliché in so many words ("no sparkles, no
  twinkle stars, no plus-shaped glints, no lens flare, no floating light specks, no glow") and
  avoid words that call it up (glowing, shiny, glint, sparkling); gems are described by their
  facets. Check every result for it before showing it.
- **Generated images**: generate a key image first and get it approved; make everything else from
  it as edits of an approved drawing, so only the part that should change can change.
- **Raw material stays outside the repo**: generations, renders, logs and review sheets go in the
  workspace's `output/<game>`; only the shipped files go in `apps/<game>/static/assets`.
- **Sound**: generate two or three takes per sound, pick by measurement (onset, length, spectrum,
  loudness) and say that nobody has listened. One audio sprite per game. Derive families by
  pitch (a rising scale for steps) instead of generating each. Keep the lossless processed clips
  so the sprite can be rebuilt without re-encoding.
- **Separating moving parts from a picture** (the torch flames): erase the part from the
  background by code, keep the original, and draw the moving part over it.

## Checking work

Everything is run and looked at before it is reported. The tools are in `tools/play`:

- Runtime errors and a screenshot: `shot.py --errors`.
- Motion: a frame run (`perf.py --shots`, `sheet.py`), read frame by frame.
- Frame rate: `perf.py` with the CPU slowed 4×. If frames hold at 60 and motion still looks
  wrong, the problem is the motion curve, not performance.
- Sound: `soundlog.py` shows which sounds fire and when.
- Symbol readability: the whole symbol set side by side at phone cell size on the real
  background, in grayscale, with spin-speed motion blur and under a colour-blindness simulation.
  No two symbols may be confusable; this is checked before the art is shown to the user.
- Every screen size: `menus.py` (phone, small phone, sideways phone, mini player 400×225, desktop,
  tablet).
- The real flow: replay URLs of known rounds (a base round with tumbles, a bonus trigger, a big
  win) through the local game server, not only Storybook fixtures.
- Lint, format, build.
- Image weight: lossy WebP at quality 85 with the alpha kept lossless was accepted for Floppy Lop
  (2026-12-10, no visible difference from 92 at twice life size); export new art at 85, not 92.

A hidden browser pane pauses animation; use the headless tools. Report what the tools cannot
judge (feel, how a sound sounds) as unjudged.

## Serving a build to the user's phone

One HTTPS address serves the game and proxies the game server, so the phone accepts one
certificate (`DEV_TLS_DIR` and `DEV_RGS_PROXY` in `packages/config-vite`). The servers must run
somewhere that outlives the agent's turn (a terminal tab, not a preview started by the agent).
Give the link, say it was checked from the desktop only, and ask for a screenshot if it fails.
A preview server started before a rebuild answers 404 for files the new build added (a font, a
new picture): restart it after the build, before judging the result on the phone.

## After an upload: check the game on Engine's own link

A game that passes every local check can still be wrong on Engine: its host serves the page
under its own rules and over a real connection. Floppy Lop's HUD showed in the system font on
Engine for a whole upload while every local and phone-preview check showed Outfit (2026-12-10).
So after every upload, and before asking anyone for a review, open the share link
(`studio.engine.io/share/<team>/<game>/...`) in a phone-sized headless browser and check four
things in the game's own frame (`<team>.live.engine.io/<game>/v<N>/`):

1. **Nothing is refused.** Engine's header (2026-12-10) allows fonts only as files from the game
   (`font-src 'self'`), images from the game or as data, and connections only to the RGS hosts.
   Any console error naming "Content Security Policy" is a fault to fix. Nothing may come from
   another origin, and a font may not be inlined as data: `packages/config-vite` ships `.woff2`
   as files for this reason; do not turn that off.
2. **The UI font is the one we chose.** In the frame, `[...document.fonts].map(f => f.status)`
   must contain "loaded" and no "error". Compare a HUD crop with the local one.
3. **No request fails**, and none goes to a host other than the game's and the RGS.
4. **Time to the welcome screen on a phone connection.** Open the game frame's URL directly (a
   throttle set on the share page does not reach the frame) with the CPU slowed 4 times at
   4 Mbps and at 1.5 Mbps, and note when the loading screen and the welcome screen show. A
   tester on a phone called about a minute "stuck" (Floppy Lop, 5.7 MB waited for). The loading
   screen should wait only for what the first screen and the first spin need: a feature's own
   background and the music load after it, with a stand-in until they arrive. List what is
   waited for by size before cutting anything, and ask the user before deferring something they
   called important (they kept the rabbit's sheets on the loading screen).

Say which of the four were checked and on which build. A check on the local preview does not
count for points 1 and 2. Fix a fault in the shared package when it lives there: it is then a
fault in every Kilara game, and each game already uploaded keeps it until it is rebuilt and
uploaded again.

## Working with feedback

The user's reactions are short and about feel ("stiff", "like jelly", "looks like dancing",
"too generic"). Each one names a class of thing, not one instance:

- Find the cause in the code before changing anything, and say what it was.
- Fix the class: "jelly" on landing also ruled out squash in every later symbol animation.
- When a second attempt of the same kind is rejected, change the approach, not the parameters
  (the flame went from a bent shape to a heat simulation).
- Show motion as a GIF or frames with the reply; never claim it feels right.
- Record the decision in the game's or the studio's style file, with the user's words.

## What goes where

| Thing                                                  | Place                                                     |
| ------------------------------------------------------ | --------------------------------------------------------- |
| Game code, code-drawn art, shipped assets              | `apps/<game>`                                             |
| The game's palette                                     | `apps/<game>/art/palette.txt`                             |
| The game's style decisions                             | `apps/<game>/docs/style.md`                               |
| Shared HUD, menus and their parts                      | `packages/components-ui-html`                             |
| Studio style                                           | `docs/kilara/style-kilara.md`                             |
| Play tools                                             | `tools/play`                                              |
| Skeleton animation (Rigby2D): build, viewer, checks    | `tools/rigby`                                             |
| How art is made, per path                              | `docs/kilara/art-cartoon.md`, `art-pixel.md`, `art-3d.md` |
| Blender kit for modelled art (planned)                 | `tools/blender`                                           |
| A game's Blender studio and symbol scripts             | the workspace's `output/<game>/blender`                   |
| Raw generations, takes, review sheets, asset pipelines | outside the repo (the workspace's `output/<game>`)        |
