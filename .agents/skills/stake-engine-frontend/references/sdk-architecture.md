# web-sdk architecture and workflows

Distilled from Engine Studio front-end docs (file structure, flowchart, adding new events, task breakdown, context, Storybook, UI) plus this repo's code, 2026-10; Kilara parts re-checked against the code 2026-12-06. Archive copies, if present: `../docs/sources/studio/front-end/*.md`.

## Contents
1. Package map
2. Event model
3. Adding a book event
4. Resume and progress recording
5. Task breakdown
6. Context
7. Kilara Studio and Storybook
8. UI packages
9. Commands and build output

## 1. Package map

| Location | Responsibility |
| --- | --- |
| `apps/<game>/src/game/` | `config.ts`, `constants.ts`, `stateGame.svelte.ts`, `typesBookEvent.ts`, `typesEmitterEvent.ts`, `bookEventHandlerMap.ts`, `eventEmitter.ts`, `context.ts`, `utils.ts` (`playBookEvent(s)`, resume conversion), `assets.ts`, `sound.ts` |
| `apps/<game>/src/components/` | Svelte components: visuals, animation, one concern per component (`Game.svelte` composes them) |
| `apps/<game>/src/stories/` | Storybook stories, where the app still has them; `data/{base,bonus}_{books,events}.ts` fixtures copied from math output |
| `apps/<game>/src/dev/StudioStage.svelte` | Kilara Studio's stage: the game at `?studio` (dev only), playing books the studio sends, no RGS (section 7) |
| `apps/<game>/src/routes/+layout.svelte` | Entry: context, `Authenticate`, language loading, `Game`, the `?studio` branch (`+page.svelte` is empty) |
| `apps/<game>/src/hooks.server.ts`, `src/game/loader.ts` | The opening: studio intro and game loader written into the page's HTML (see "A new game's opening" in section 8) |
| `apps/<game>/static/` | Runtime assets (sprites, frame strips, backgrounds, bitmap fonts, the audio sprite) referenced with `asset('…')` |
| `apps/studio`, `packages/studio-bridge` | Kilara Studio: per-game config in `apps/studio/games/<id>.js`; the bridge puts the stage on the studio's clock and answers RGS calls |
| `packages/state-shared` | `stateBet`, `stateConfig`, `stateUi`, `stateModal`, `stateMeta`, `stateReplay`, `stateI18n`, `stateUrlDerived` |
| `packages/rgs-fetcher`, `rgs-requests` | Transport + typed request wrappers |
| `packages/utils-book` | `createPlayBookUtils` (sequential playback), `recordBookEvent` |
| `packages/utils-event-emitter` | `createEventEmitter` → `broadcast`, `broadcastAsync`, `subscribeOnMount` |
| `packages/utils-xstate` | Bet lifecycle machines (bet, autoBet, resumeBet) |
| `packages/components-ui-html` | Default HUD (HTML over the canvas: bet, autoplay, turbo, buy bonus, balance/win/bet, menu, replay) and HTML modals (rules, paytable, buy bonus, settings, autoplay) — the one Kilara HUD shared by every game |
| `packages/components-shared` | `Authenticate`, `LoadI18n`, hotkeys, loaders |
| `packages/pixi-svelte` | Declarative Svelte components for PixiJS (consumed as a built package) |
| `packages/utils-shared` | `amount.ts`, `currency.ts`, `sequence`, `wait`, … |
| `packages/config-*` | Shared Svelte/Vite/TS/Storybook/Lingui config |

Local packages link with `workspace:*`.

## 2. Event model

```
RGS round.state  /  fixture book.events
  → playBookEvents(bookEvents)            sequential, awaits each event
    → bookEventHandlerMap[event.type]      one handler per book event type
      → eventEmitter.broadcast(...)        fire-and-forget emitter event
      → await eventEmitter.broadcastAsync  wait for components' async handlers
        → component subscribeOnMount({...}) handlers update state / run animations
```

- **Book**: one round's result, a sequence of book events from math.
- **Book event**: `{ index, type, ...payload }` — information math says must be shown.
- **Emitter event**: a small frontend command (`xShow`, `xHide`, `xUpdate`, `xAnimate`) owned by one component.
- Use `broadcastAsync` when the next step must wait (animations, counters); `broadcast` otherwise.
- Never `Promise.all` across book events — order is game logic.
- Missing handler → `console.error('Missing bookEventHandler…')`; every type in the math output needs a handler.

## 3. Adding a book event

Example: math adds `updateGlobalMult { globalMult }` to the BONUS mode of `apps/lines`. Do the steps in this order so you can test as soon as the handler exists. Steps 1, 2 and 10 are for an app with Storybook; a Kilara game without one (Floppy Lop) plays the event in the Kilara Studio scene instead: a real book from the math, cut down or edited there (section 7). Studio has Floppy Lop and Pratala so far; add a game before relying on it.

1. **Fixtures.** Add the event to `src/stories/data/bonus_events.ts` (keyed by type) and to at least one book in `bonus_books.ts`, copying real values from the math output. Do the same for `base_*` if base mode can emit it.
2. **Story.** In `src/stories/ModeBonusBookEvent.stories.svelte` add
   ```svelte
   <Story
   	name="updateGlobalMult"
   	args={templateArgs({
   		skipLoadingScreen: true,
   		data: events.updateGlobalMult,
   		action: async (data) => await playBookEvent(data, { bookEvents: [] }),
   	})}
   	{template}
   />
   ```
3. **Type.** In `src/game/typesBookEvent.ts` add `type BookEventUpdateGlobalMult = { index: number; type: 'updateGlobalMult'; globalMult: number }` and include it in the `BookEvent` union.
4. **Handler.** In `src/game/bookEventHandlerMap.ts` add `updateGlobalMult: async (bookEvent: BookEventOfType<'updateGlobalMult'>) => { … }` that only orchestrates emitter events (and shared state).
5. **Emitter types.** In the owning component, export them from a module script:
   ```svelte
   <script lang="ts" module>
   	export type EmitterEventGlobalMultiplier =
   		| { type: 'globalMultiplierShow' }
   		| { type: 'globalMultiplierHide' }
   		| { type: 'globalMultiplierUpdate'; multiplier: number };
   </script>
   ```
   and add the union to `EmitterEventGame` in `src/game/typesEmitterEvent.ts` (which feeds `EmitterEvent` in `eventEmitter.ts`).
6. **Subscribe.** In the component: `context.eventEmitter.subscribeOnMount({ globalMultiplierShow: …, globalMultiplierUpdate: async (e) => { … } })`. Return/await promises for anything `broadcastAsync` waits on.
7. **Render.** Mount the component in `Game.svelte` (inside `<App>`); unmounted components receive nothing.
8. **Resume.** If the event carries state that must survive a reconnect mid-bonus (multipliers, counters, totals), add its type to `BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT` in `src/game/utils.ts` and restore it in the `createBonusSnapshot` handler. See section 4.
9. **Money/text.** Win amounts in book events are ×100 of the bet — format with `bookEventAmountToCurrencyString`. Any new label goes through i18n with a social variant.
10. **Test.** Run the single-event story (Action must resolve ✅), then `MODE_BONUS/book/random` until the event appears. If a component is hard to debug, add a props-driven `COMPONENTS/<X>/component` story.

## 4. Resume and progress recording

- In bonus games the handler for each reveal calls `recordBookEvent({ bookEvent })`, which posts `/bet/event` with the event index (skipped in replay and Chromatic). Authenticate later returns it as `round.event`.
- On resume, `convertTorResumableBet` (`apps/<game>/src/game/utils.ts`) keeps book events from `round.event` onward and replaces earlier ones with one synthetic `createBonusSnapshot` event built from the types in `BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT`. A stateful event missing from that list is silently lost on resume.
- Replay does not use this conversion: it plays the full book from event `0`.

## 5. Task breakdown

If an emitter handler does too much, split it. Cluster's `tumbleBoard` book event becomes `tumbleBoardInit → tumbleBoardExplode (await) → tumbleBoardRemoveExploded → tumbleBoardSlideDown (await) → boardSettle → tumbleBoardReset/Hide → boardShow`. Small steps are testable one by one in `COMPONENTS/<Game>/emitterEvent` stories and isolate timing bugs. Different emitter events of one book event may belong to different components.

Stateless games (slots): one RGS request finishes the round. Stateful games (e.g. mines) need several requests — design those flows explicitly.

## 6. Context

Contexts must exist before game components render (`setContext()` in `+layout.svelte` and at the top of every story file):

- `eventEmitter` — the bus between book handlers, UI and components
- layout — sizes, orientation, responsive layout (`stateLayoutDerived`)
- xstate — bet lifecycle (`stateXstateDerived.isIdle()`, etc.)
- app — Pixi application / renderer state

See `apps/<game>/src/game/context.ts`.

## 7. Kilara Studio and Storybook

**Kilara Studio** (`apps/studio`, `./dev-studio.sh` from the workspace root, port 3090; `apps/studio/README.md`) replaces Storybook for Kilara games: symbols with their readability checks, every rig and sheet, and a Scene that plays the game itself at phone, sideways, tablet and desktop size. The scene opens the game's dev server at `?studio` (`src/dev/StudioStage.svelte`): `studio-bridge` puts the page on a clock the studio pauses and steps, answers the RGS calls, and plays books the studio sends through the game's own `playBookEvent`. A new game is added with `apps/studio/games/<id>.js`, a `StudioStage.svelte`, the `?studio` branch in `+layout.svelte` and `studio-bridge` in its `package.json`. Real rounds, replay and phone tests run on `./dev-<game>.sh` (local game server and dev server on one HTTPS address).

**Storybook**, in the apps that still have it (not Floppy Lop or Keno Chain). From `apps/<game>`: `PUBLIC_CHROMATIC=true pnpm exec storybook dev -p <free port>`. The app's own `storybook` script is currently broken (see known-gaps.md); keep `PUBLIC_CHROMATIC` so stories don't post `/bet/event`.

| Story | Tests |
| --- | --- |
| `COMPONENTS/<Game>/component` | Game with loading screen |
| `COMPONENTS/<Game>/preSpin` | Pre-bet transition |
| `COMPONENTS/<Game>/emitterEvent: <name>` | One emitter event in isolation |
| `COMPONENTS/<Symbol>/component`, `/symbols` | Symbol states via controls |
| `MODE_<MODE>/bookEvent/<type>` | One book event |
| `MODE_<MODE>/book/random` | A full random round from fixtures |

- Viewports: default `stake iframe` 1200×675; also `stake mini player` 400×225 and `stake mini player (expanded)` 800×450 (`packages/config-storybook/src/preview.ts`).
- An Action that never shows "resolved" means a promise or animation never completed.
- Fixtures must track the latest math output, or the stories prove nothing.
- `number-picker` has no stories.

## 8. UI packages

Both come from `components-ui-html`; the game itself stays in the Pixi canvas.

- `<UI>` is the HUD: plain HTML in a fixed overlay above the canvas (`zIndex.ui`, below the modals), mounted in `Game.svelte` *outside* `<App>` once the loading screen is gone. It renders `UIDefault` (one `Layout*` per `layoutType()`) or `UIReplay` when `stateUi.config.mode === 'replay'` (set by `Authenticate`). `gameName` / `logo` are HTML snippets.
- Kilara HUD design (clean, app-like): desktop and tablet share `HudBar`, a floating dock (`UiBar`) of frosted glass (`--ui-surface-glass` with `--ui-glass-filter`). Left to right: menu, balance, win (hidden at zero), then the play group: bet, the round spin button sticking out of the dock in a round notch (`UiBar notch`, placed by `notchX`; the drop shadow follows the cut), autoplay and turbo. Desktop stacks the bet's ▲ ▼ beside the amount and autoplay over turbo; tablet keeps − amount + and the two in a row. Free spins replace the bet. Buy Bonus is its own square badge left of the dock. Phones (portrait and landscape, which includes the Stake mini players) have no dock: the controls float over the game on a stage that covers the canvas (`UiStage fill`) so they sit against the screen edges and the game's art can stand behind them. Portrait: a footer (menu, balance, bet or the free spins counter; autoplay and turbo at the right), above it − SPIN + with Buy Bonus at the left edge and the drawer button at the right, above that the win line; everything above the footer folds away with the drawer. Landscape: + SPIN − in a column halfway down the right edge, Buy Bonus opposite on the left, and a footer (menu, balance, bet; the win in the middle under the board; autoplay and turbo at the right); its columns are published as `stateUi.hudInset.side`. During free spins − and + hide and the counter takes the bet's place. Replay uses the dock too. The menu is a popover card of labelled rows (Info, Settings, an Audio switch) above the menu button. Rules (the full list is in `docs/kilara/style-kilara.md`): flat surfaces without borders and one shadow level (`--ui-shadow`), 2px corners (`--ui-corner`; Keno Chain is rounded, a new game asks), and only true circles round (the spin/stop button, the Kilau dot, switch knobs, the dock's notch). The spin button stays neutral, a solid dark grey (`--ui-spin-bg` `#23262c`). Buy Bonus is filled violet (`#7458ff`, ring `#3a1fc4`, white label). The tokens live on the `.ui` root in `UiRoot.svelte`, not in `global.scss`. Palette: Kilau `#9b87ff` (violet, `--ui-accent`) for the Kilau dot, Buy Bonus and active toggles; Emas `#ffc53d` (`--ui-win`) for wins only; Malam `#0e1014` (surfaces are see-through Malam, `--ui-surface: rgba(14, 16, 20, 0.84)`); Kertas `#f3f4f6` text; Kabut `#8a92a0` muted text; Langit `#7ab8ff` for an armed activate mode; the remaining tokens are derived from these.
- `UiStage` is the HTML twin of `<MainContainer standard alignVertical="bottom">`: children are positioned in the standard design size (1920×1080, 1920×1920 or 1080×1920) and the stage is scaled to the canvas, so the HUD lines up with the board at every size, Popout S included. Layouts set `--ui-font-size`, `--ui-button-size`, `--ui-button-size-large`, the `--bar-*`, `--stepper-height` and `--ui-feature-*` sizes and the menu anchor (`--menu-x`, `--menu-bottom`). `UiButton kind` is `icon` (square, background from `--ui-button-bg`, flat inside the dock), `spin` (a neutral circle: dark body, ring and icon in the text colour, the only gold is the Kilau dot in the icon) or `stop` (the same circle while a round runs, only the icon changes; `ButtonBet` switches between them and the change animates), `feature` (square Buy Bonus button) or `row` (icon and visible label in the menu); `toggle` makes it report `aria-pressed="false"` when off.
- The overlay ignores pointer events except on controls, so taps elsewhere still reach the canvas ("press anywhere to continue"). `uiShow` / `uiHide` fade it (and make it non-interactive while hidden); `drawer*` events drive the portrait drawer.
- HUD buttons are icon buttons: `UiButton icon="…"` renders `UiIcon` (Kilara's own icon set, bundled as SVG paths in `kilaraIcons.ts`; the spin icon's Kilau dot is drawn in `--ui-icon-dot`, the accent by default) and uses the translated `label` as `aria-label` and tooltip. `kilaraIcons.ts` is generated by `brand/icons/source/kilara_icons.py` in the stake-engine workspace, so change the drawings there. Buy Bonus and the replay button keep visible text. Game rules must explain every control, so list each icon there.
- `<Modals>` renders buy bonus, info, settings, autoplay. Every menu uses the shared `UiSheet` frame (with `UiSheetSection`, `UiInfoSection`, `UiPayGrid`, `UiPayCard`); a game supplies only the content, its own `PayTable.svelte` and `GameRules.svelte` as the `payTable` and `gameRules` snippets of `Modals`. Since 2026-12-05 one `ModalInfo` (modal name `info`) shows the paytable, then the game rules, then the version; rules text that describes the menu must say so. Buy bonus is not a sheet but a scene over the darkened game (`ModalBuyBonus`).
- **A new game's opening** (as Floppy Lop): `<StudioIntro />` in `+layout.svelte`, the two placeholders in `app.html`, a `src/game/loader.ts` with the game's loading look, `hooks.server.ts` writing both into the page (`injectStudioIntro(html, { autoEnd: true })` and `injectGameLoader`, skipped for `?studio`), and `<GameLoader>` in the loading screen. Keep heavy assets (audio) out of the preload; the intro must not wait for them.

This is the one Kilara HUD shared by every game: do not restyle it per game. Change it in `components-ui-html` for all games, and keep its behaviours (confirmations, social text, sound toggle, bet menu from server levels, space bar through `OnHotkey`). Social text lives in `components-ui-html/src/i18n/i18nDerived.ts`.

## 9. Commands and build output

```sh
pnpm install
pnpm run dev --filter=lines          # needs RGS launch params for normal play; use Storybook otherwise
./dev-<game>.sh                      # from the workspace root: a Kilara game with its local game server
./dev-studio.sh                      # from the workspace root: Kilara Studio, port 3090
(cd apps/lines && PUBLIC_CHROMATIC=true pnpm exec storybook dev -p 6001)
pnpm run build --filter=lines        # static site in apps/lines/build (adapter-static, inline bundle)
pnpm run build --filter=pixi-svelte  # after editing packages/pixi-svelte
pnpm run lint
```

The old README flow of assembling `.svelte-kit/output` by hand is obsolete; `apps/<game>/build` is the upload artifact.
