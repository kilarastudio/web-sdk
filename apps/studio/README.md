# Kilara Studio

A light studio for developing a game: its symbols, every animation, the game put together, its
references, docs and the state of its asset pipeline, on one page. It does what Storybook did for
us without stories: it reads the game's own files and plays the game's own code.

```sh
pnpm --filter studio dev        # http://localhost:3090
```

or `./dev-studio.sh` from the workspace root, which prints the Tailscale link
(`http://<tailscale-ip>:3090`). Every server listens on all addresses and the stage frames follow
the address the studio was opened at, so the whole studio works from a phone or another computer
on the tailnet; on a narrow screen the tabs move to a bar along the top.

## Tabs

| Tab            | What it shows                                                                                                                                                                                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Symbols**    | Every symbol as the game ships it, beside its reference; its drawings and rig layers (stacked on the canvas, each one toggled); a random board of them; the readability checks (grey, spin blur, phone size, protan, deutan, tritan). Pratala also has its live gallery.   |
| **Animations** | Each Rigby rig with all its animations, each frame sheet or pose strip, each video: play, pause, scrub, step a frame, 0.1× to 2×, loop, cell guide, phone or desktop cell size.                                                                                            |
| **Scene**      | The game itself, at phone, sideways, tablet and desktop size side by side, playing events put together here: a real book from the math (templates or a search), cut down, edited as JSON or with the board painted cell by cell. A clock that pauses, steps and runs slow. |
| **References** | The game's reference folders as pictures; two side by side to hold a reference against what was made.                                                                                                                                                                      |
| **Docs**       | The game's style, briefs and math docs, and the studio-wide ones, read from the files.                                                                                                                                                                                     |
| **Pipeline**   | Each asset's steps (reference, drawing, layers, rig build, in game): done, stale (the step before changed after it) or missing. Read from the files only; it runs nothing.                                                                                                 |

Keys: `1`-`6` tabs; Space play/pause; `,` `.` or ← → a frame; Enter plays the scene.

## How the scene works

The scene is the game's own dev server opened with `?studio` (`src/dev/StudioStage.svelte` in the
game), inside a frame. The studio starts that server itself on the game's stage port when the tab
first needs it, and stops it with the studio. The stage:

- puts the page on a clock the studio controls (`packages/studio-bridge/src/clock.ts`: it replaces
  `performance.now`, `requestAnimationFrame` and the timers, so every motion in the game follows it;
  sound keeps real time);
- skips the loading and welcome screens once the art is in, and answers the game server's calls
  itself, so no RGS is needed;
- plays the events the studio sends through the game's own `playBookEvent`, and reports when each
  one starts (the timeline).

Nothing of the game's drawing is copied into the studio, so what the scene shows is what the game
shows.

## Adding a game

1. A config in `games/<id>.js` (copy `floppy-lop.js`): symbols, rigs, sheets, templates, reference
   folders, docs, pipeline steps, and a free stage port. Add it to `games/index.js`.
2. In the game, `src/dev/StudioStage.svelte` (copy Floppy Lop's: say when the art is in and how to
   play an event), the `?studio` branch in `src/routes/+layout.svelte`, and `studio-bridge` in its
   `package.json`.
