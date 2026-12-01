<script lang="ts">
	import EnableSpaceHold from 'components-shared/src/components/EnableSpaceHold.svelte';
	import {
		stateBet,
		stateConfig,
		stateI18nDerived,
		stateModal,
		stateReplay,
		stateUi,
		stateUrlDerived,
	} from 'state-shared';
	import { i18nDerived } from 'components-ui-html/src/i18n/i18nDerived';
	import UiRoot from 'components-ui-html/src/components/UiRoot.svelte';
	// the shell's own controls, each with its rules (limits, jurisdiction switches, menus); the
	// package exports its HUDs, not their parts
	import UiFadeContainer from 'components-ui-html/src/components/UiFadeContainer.svelte';
	import UiLabel from 'components-ui-html/src/components/UiLabel.svelte';
	import ButtonDecrease from 'components-ui-html/src/components/ButtonDecrease.svelte';
	import ButtonIncrease from 'components-ui-html/src/components/ButtonIncrease.svelte';
	import ButtonMenu from 'components-ui-html/src/components/ButtonMenu.svelte';
	import ButtonMenuClose from 'components-ui-html/src/components/ButtonMenuClose.svelte';
	import ButtonPayTable from 'components-ui-html/src/components/ButtonPayTable.svelte';
	import ButtonGameRules from 'components-ui-html/src/components/ButtonGameRules.svelte';
	import ButtonSoundSwitch from 'components-ui-html/src/components/ButtonSoundSwitch.svelte';
	import ButtonAutoSpin from 'components-ui-html/src/components/ButtonAutoSpin.svelte';
	import ButtonTurbo from 'components-ui-html/src/components/ButtonTurbo.svelte';
	import { fitText } from 'components-ui-html/src/components/fitText';
	import {
		bookEventAmountToCountUpCurrencyString,
		bookEventAmountToCurrencyString,
		numberToCurrencyString,
	} from 'utils-shared/amount';

	import config from '../game/config';
	import { LEVEL_NAMES } from '../game/betModeMeta';
	import { getContext } from '../game/context';
	import { sound } from '../game/sound';
	import KenoBoard from './KenoBoard.svelte';
	import KenoChoices from './KenoChoices.svelte';
	import KenoActions from './KenoActions.svelte';
	import KenoPlay from './KenoPlay.svelte';
	import HaulMeter from './HaulMeter.svelte';
	import DrawPips from './DrawPips.svelte';
	import PayStrip from './PayStrip.svelte';
	import BonusTrack from './BonusTrack.svelte';
	import BonusDrawWin from './BonusDrawWin.svelte';
	import ResultCard from './ResultCard.svelte';

	// Keno Chain's own screen: the frame players know from Stake's Keno, in flat square blocks on
	// navy. Tall screens: the name and the last results, the game (multiplier stairs, the draw, the
	// 8 × 5 board, what the hits win), then balance and win beside the play bar, the amount, the
	// level and the picking tools with autoplay and turbo. Wide screens: no head; the controls
	// stand left of the game with the name at their top and autoplay, turbo and the menu at their
	// foot, the last results over the game. Everything is sized in one unit, the largest at which the whole screen fits
	// without scrolling; on a long phone the tiles take the room left over.
	const context = getContext();
	const replay = stateUrlDerived.replay();
	// the shell's bet label reads "SPIN" in social play; keno has no spin, so it is the play amount
	const betLabel = $derived(stateUrlDerived.social() ? 'PLAY AMOUNT' : i18nDerived.bet());

	const idle = $derived(context.stateXstateDerived.isIdle());
	const editable = $derived(idle && !replay);
	const ready = $derived(context.stateGameDerived.ready());
	const win = $derived(context.stateGame.win);
	// a draw of a bonus purchase has ended with a win: its plate stands over the row of the draw
	const drawPlate = $derived.by(() => {
		const bonus = context.stateGame.bonus;
		return (
			!!bonus && bonus.settled && bonus.draw < bonus.draws && (bonus.wins[bonus.draw - 1] ?? 0) > 0
		);
	});
	// the regular draw is over and extra balls are being drawn
	const aliveBanner = $derived(!!context.stateGame.round?.extra && !context.stateGame.round.done);
	// A bonus mode armed: the game says so once, with the mode's own painted chain, and its sheet
	// keeps a rim in the mode's metal while it stays on (builder's choice, 2026-12-01).
	const bonusLevel = $derived.by(() => {
		const level = context.stateGameDerived.level();
		return level === 'chain' || level === 'chainmax' ? level : null;
	});
	let bonusIntro = $state<null | 'chain' | 'chainmax'>(null);
	let lastBonus: null | 'chain' | 'chainmax' = null;
	$effect(() => {
		const now = bonusLevel;
		if (now && now !== lastBonus && !replay && !context.stateLayout.showLoadingScreen) {
			lastBonus = now;
			// after the confirmation has left the screen (its fade), with a sound of its own
			const start = setTimeout(() => {
				bonusIntro = now;
				sound.alive();
			}, 320);
			const end = setTimeout(() => (bonusIntro = null), 320 + 2000);
			return () => {
				clearTimeout(start);
				clearTimeout(end);
			};
		}
		lastBonus = now;
	});

	// the measures of both layouts, in the unit
	const TALL = { column: 39, gap: 0.6, lip: 0.4, tileFont: 1.95, tile: [4.1, 5.2] };
	const WIDE = {
		// the panel's width in its own unit, which is the game's unit × the panel's scale
		panel: 27,
		// the board, the haul shaft beside it and the surface's own padding
		stage: 78,
		inner: 60,
		gap: 1,
		lip: 0.6,
		tileFont: 2.7,
		tile: 5.6,
	};
	const PAD = 1;
	const TOP = 0.6;
	const GAP = 1.1;
	// wide: air around the game and between its two halves, and a cap so a large monitor does not
	// blow it up to the edges
	const GAP_WIDE = 3.2;
	const PAD_WIDE = 3;
	const PAD_WIDE_DOWN = 1.6;
	const LARGEST_WIDE = 22;
	// Wide: the controls are drawn at the game's own unit. They were at 0.72 of it until Engine's
	// reviewers marked the bet bar down twice (2026-11-28): small words beside the board and a
	// third of the column empty. The user agreed to the full size the same day. On a small wide
	// screen (a laptop under 700px tall, Stake's mini players, a phone on its side) the scale still
	// grows until the controls' own unit is PANEL_MIN px: at most to PANEL_SCALE_MOST, and never
	// taller than the game beside them.
	const PANEL_SCALE = 1;
	const PANEL_SCALE_MOST = 1.3;
	const PANEL_MIN = 8;
	const ROWS = 5;
	const LARGEST = 20;

	let width = $state(0);
	let height = $state(0);
	// below this shape the column fits a larger unit than the game beside its panel
	const tall = $derived(width < height * 1.35);

	// The blocks are measured where they stand, at the unit they were laid out with, and turned
	// into units: those hold still when the unit changes, so the unit settles in one or two rounds.
	let headEl = $state<HTMLElement>();
	let stageEl = $state<HTMLElement>();
	let panelEl = $state<HTMLElement>();
	let resized = $state(0);
	let unit = $state(10);
	let tileTall = $state(TALL.tile[0]);
	let panelScale = $state(PANEL_SCALE);
	let measured = $state(false);

	// the wide layout has no head: the name and the menu stand in its panel
	$effect(() => {
		if (!stageEl || !panelEl) return;
		const observer = new ResizeObserver(() => (resized += 1));
		[headEl, stageEl, panelEl].forEach((el) => el && observer.observe(el));
		return () => observer.disconnect();
	});

	$effect(() => {
		void resized;
		if (!stageEl || !panelEl || !width || !height) return;
		if (tall && !headEl) return;
		const head = (headEl?.offsetHeight ?? 0) / unit;
		const stage = stageEl.offsetHeight / unit;
		// the wide panel stretches to the game's height: what it holds is what it needs
		const panel = (tall ? panelEl.offsetHeight : panelEl.scrollHeight) / unit;
		if ((tall && !head) || !stage) return;

		let nextUnit: number;
		let nextTile = tileTall;
		let nextScale = panelScale;
		if (tall) {
			// everything but the tiles' own height, which follows the room left over
			const fixed = TOP + head + GAP + stage - ROWS * tileTall + GAP + panel + PAD;
			nextUnit = Math.min(
				LARGEST,
				width / (TALL.column + PAD * 2),
				height / (fixed + ROWS * TALL.tile[0]),
			);
			nextTile = Math.min(TALL.tile[1], Math.max(TALL.tile[0], (height / nextUnit - fixed) / ROWS));
		} else {
			// what the panel holds, in its own unit: its height less the room its foot was pushed down by
			const foot = panelEl.querySelector<HTMLElement>('.foot');
			const pushed = foot ? parseFloat(getComputedStyle(foot).marginTop) || 0 : 0;
			const holds = (panelEl.scrollHeight - pushed) / (unit * panelScale);
			const rest = GAP_WIDE + WIDE.stage + PAD_WIDE * 2;
			const unitAt = (scale: number) =>
				Math.min(
					LARGEST_WIDE,
					width / (WIDE.panel * scale + rest),
					height / (Math.max(stage, holds * scale) + PAD_WIDE_DOWN * 2),
				);
			// the smallest scale at which the controls' unit is PANEL_MIN px, by the screen's height
			// and by its width (a wider panel leaves the game less of the width)
			const byHeight = (PANEL_MIN * (stage + PAD_WIDE_DOWN * 2)) / height;
			const byWidth =
				width > WIDE.panel * PANEL_MIN
					? (PANEL_MIN * rest) / (width - WIDE.panel * PANEL_MIN)
					: PANEL_SCALE_MOST;
			const wanted = Math.max(PANEL_MIN / LARGEST_WIDE, byHeight, byWidth);
			// never taller than the game: its foot stays level with the game's
			const most = Math.max(PANEL_SCALE, Math.min(PANEL_SCALE_MOST, (stage / holds) * 0.98));
			const scale = Math.round(Math.min(most, Math.max(PANEL_SCALE, wanted)) * 100) / 100;
			// a hundredth either way is the wobble of whole px, not a change
			if (Math.abs(scale - panelScale) > 0.015) nextScale = scale;
			nextUnit = unitAt(nextScale);
		}
		// whole px measured at a small unit wobble by a fraction: a change that small is not one
		const settled =
			Math.abs(nextUnit - unit) <= unit * 0.004 &&
			Math.abs(nextTile - tileTall) <= 0.02 &&
			nextScale === panelScale;
		if (settled) measured = true;
		else {
			unit = nextUnit;
			tileTall = nextTile;
			panelScale = nextScale;
		}
	});

	const board = $derived(
		tall
			? {
					width: TALL.column,
					gap: TALL.gap,
					lip: TALL.lip,
					tileFont: TALL.tileFont,
					tileHeight: tileTall,
				}
			: {
					width: WIDE.inner,
					gap: WIDE.gap,
					lip: WIDE.lip,
					tileFont: WIDE.tileFont,
					tileHeight: WIDE.tile,
				},
	);

	// how many times the amount the mode in play costs (a bonus mode: 10 or 100)
	const modeCost = $derived(config.levelCost[context.stateGameDerived.level()]);

	// the last results, as multiples of the base bet (the win table's unit)
	// tall: two, so the name and its mark keep their room beside them
	// The last results, newest first. A phone has room for two beside the logo; a wide screen's
	// row shows as many as fit, from the right edge to the left (user, 2026-12-01: six chips left
	// most of the row empty).
	const recent = $derived(context.stateGame.recent.slice(tall ? -2 : -20).reverse());
	// two decimals, none from 100× up, so a large win keeps to its chip
	const ratio = (value: number) => {
		const digits = value >= 100 ? 0 : 2;
		return `${stateI18nDerived.number(value, { minimumFractionDigits: digits, maximumFractionDigits: digits })}×`;
	};

	// the round's win beside the balance: it counts with the card on the board
	const winText = $derived(
		win
			? bookEventAmountToCountUpCurrencyString(win.shown, win.amount)
			: bookEventAmountToCurrencyString(stateBet.winBookEventAmount),
	);
	const winSize = $derived(
		!win ? 'none' : win.ratio >= 10 ? 'big' : win.ratio >= 1 ? 'won' : 'some',
	);

	// the shell's "BASE" (before the first choice, or Chain switched off from a menu) becomes a
	// mode the RGS plays
	$effect(() => {
		void stateBet.activeBetModeKey;
		context.stateGameDerived.settleMode();
	});

	// once the game is entered, the replay's summary opens before anything plays (ModalReplay)
	let summaryShown = false;
	$effect(() => {
		if (!replay || summaryShown || context.stateLayout.showLoadingScreen) return;
		if (!stateReplay.bet || stateReplay.phase !== 'ready') return;
		summaryShown = true;
		stateModal.modal = { name: 'replay' };
	});

	// a sheet or modal opened from the menu takes its place
	$effect(() => {
		if (stateModal.modal !== null) stateUi.menuOpen = false;
	});

	// this screen holds the game inside it, so it keeps nothing clear for a game outside
	$effect(() => {
		stateUi.hudInset.top = 0;
		stateUi.hudInset.bottom = 0;
		stateUi.hudInset.side = 0;
	});

	// The menu opens beside its button: under it at the top of a tall screen, over it at the foot
	// of the wide panel. Paytable, info and the sound switch: no settings sheet, since the game has
	// no music and its only setting would be the sound the switch already covers (user, 2026-11-27).
	let menuEl = $state<HTMLElement>();
	let hudEl = $state<HTMLElement>();
	const menuPlace = $derived.by(() => {
		void unit;
		void panelScale;
		if (!stateUi.menuOpen || !menuEl || !hudEl) return '';
		const button = menuEl.getBoundingClientRect();
		const hud = hudEl.getBoundingClientRect();
		const gap = unit * 0.6;
		if (tall) return `top:${button.bottom - hud.top + gap}px;right:${hud.right - button.right}px`;
		// wide: as wide as the controls and flush with them, over the row the button stands in
		const panel = panelEl?.getBoundingClientRect() ?? button;
		return `bottom:${hud.bottom - button.top + gap}px;left:${panel.left - hud.left}px;width:${panel.width}px`;
	});

	// the shell's buttons ask for their press sound
	context.eventEmitter.subscribeOnMount({
		soundPressGeneral: () => sound.press(),
		// the play bar: a round that starts has its own sound (actor), one that cannot has the
		// "no" of the line under the board, so the press itself adds none
		soundPressBet: () => {},
	});
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && stateUi.menuOpen) stateUi.menuOpen = false;
	}}
/>

{#if !replay && !stateConfig.jurisdiction.disabledSpacebar}
	<EnableSpaceHold />
{/if}

{#snippet money()}
	<div class="money" use:fitText>
		<!-- a replay does not use the balance -->
		{#if !replay}
			<!-- the balance is written at once, like the win: no count through the cents between
				(the shell's own label counts) -->
			<div class="balance">
				<UiLabel
					stacked
					label={i18nDerived.balance()}
					value={numberToCurrencyString(stateBet.balanceAmount)}
				/>
			</div>
		{/if}
		<div class="win {winSize}" data-test="win" aria-live="polite">
			<UiLabel stacked label={i18nDerived.win()} value={winText} />
		</div>
	</div>
{/snippet}

{#snippet logo()}
	<div class="logo" aria-label="Keno Chain">
		<!-- the painted name: Keno, its o the first link of a chain -->
		<img src="./assets/ui/logo.webp" alt="" draggable="false" />
	</div>
{/snippet}

{#snippet recentResults()}
	<div class="recent" aria-label={stateI18nDerived.translate('Recent results')}>
		{#each recent as result (result.id)}
			<span class:won={result.ratio >= 1 && result.ratio < 10} class:big={result.ratio >= 10}>
				{ratio(result.times)}
			</span>
		{/each}
	</div>
{/snippet}

{#snippet menuButton()}
	<div class="menu-button" bind:this={menuEl}>
		{#if stateUi.menuOpen}
			<ButtonMenuClose />
		{:else}
			<ButtonMenu />
		{/if}
	</div>
{/snippet}

{#snippet betField()}
	<div class="bet" class:locked={!idle}>
		<ButtonDecrease />
		<div class="bet-value" use:fitText>
			<!-- The amount is always the base one, as players of Keno know it; a bonus mode's times
				stand beside the word, and what a round costs is on the bonus button and the play bar. -->
			<button
				type="button"
				class="bet-amount"
				data-test="bet-amount"
				disabled={!idle}
				onclick={() => {
					sound.press();
					stateModal.modal = { name: 'betAmountMenu' };
				}}
			>
				<span class="name">
					{betLabel}
					{#if modeCost > 1}<b>{stateI18nDerived.times(modeCost)}</b>{/if}
				</span>
				<span class="value">{numberToCurrencyString(stateBet.betAmount)}</span>
			</button>
		</div>
		<ButtonIncrease />
	</div>
{/snippet}

{#snippet replayLabels()}
	<div class="replay-labels" use:fitText>
		<UiLabel stacked label={betLabel} value={numberToCurrencyString(stateBet.wageredBetAmount)} />
		<UiLabel
			stacked
			label={`${i18nDerived.realCost()} (×${stateReplay.costMultiplier})`}
			value={numberToCurrencyString(stateBet.wageredBetAmount * stateReplay.costMultiplier)}
		/>
	</div>
{/snippet}

<UiRoot>
	<UiFadeContainer>
		<div
			class="hud"
			class:tall
			class:measured
			class:steel={bonusLevel === 'chain'}
			class:golden={bonusLevel === 'chainmax'}
			style:--u="{unit}px"
			style:--hud-u="{unit}px"
			style:--panel-scale={panelScale}
			style:--frame="url('./assets/ui/frame.webp')"
			style:font-size="{unit}px"
			bind:clientWidth={width}
			bind:clientHeight={height}
			bind:this={hudEl}
		>
			<!-- tall: the name, the last results and the menu in a row over the game. Wide: no head;
				the name stands at the top of the panel, the menu at its foot, the results over the game -->
			{#if tall}
				<header class="head" bind:this={headEl}>
					{@render logo()}
					{@render recentResults()}
					{@render menuButton()}
				</header>
			{/if}

			<div class="body">
				<div
					class="stage"
					class:steel={bonusLevel === 'chain'}
					class:golden={bonusLevel === 'chainmax'}
					bind:this={stageEl}
				>
					{#if !tall}
						{@render recentResults()}
					{/if}
					{#if tall}
						<HaulMeter vertical={false} />
					{/if}
					<div class="play-area">
						<div class="draw">
							{#if bonusLevel || context.stateGame.bonus}
								<!-- a bonus level's purchase: its five draws and the total so far -->
								<BonusTrack />
							{/if}
							<!-- the result docks over this row: the row steps back for it -->
							<div
								class="pips"
								class:quiet={(!!win || drawPlate) && !!context.stateGame.round?.done}
							>
								<DrawPips />
							</div>
							<div class="board">
								{#if aliveBanner}
									<!-- the second act: the board holds its breath in gold light while the plate
										stands large in its middle, then the plate rises to the board's top edge -->
									<div class="alive-veil" aria-hidden="true"></div>
									<div class="alive-banner" class:fast={stateBet.isTurbo} data-test="chain-alive">
										<b>{stateI18nDerived.translate('CHAIN ALIVE')}</b>
										<span>{stateI18nDerived.translate('EXTRA BALLS')}</span>
									</div>
								{/if}
								{#if bonusIntro}
									<!-- light in the mode's metal crosses the board as the mode comes on -->
									<div class="bonus-sweep {bonusIntro}" aria-hidden="true"></div>
									<div class="bonus-intro {bonusIntro}" data-test="bonus-intro" aria-hidden="true">
										<img
											src="./assets/ui/bonus-{bonusIntro === 'chain' ? 'unbroken' : 'golden'}.webp"
											alt=""
											draggable="false"
										/>
										<b>{LEVEL_NAMES[bonusIntro]}</b>
										<span>{stateI18nDerived.times(config.levelCost[bonusIntro])}</span>
									</div>
								{/if}
								<KenoBoard {editable} {unit} {...board} />
								<ResultCard />
								<BonusDrawWin />
							</div>
							<PayStrip />
						</div>
						{#if !tall}
							<div class="shaft-column"><HaulMeter vertical /></div>
						{/if}
					</div>
				</div>

				<!--
					The controls keep the order of Stake's own games. Tall: balance and win, play, amount,
					level, tools (the play bar is the first thing under the game). Wide: amount, level,
					tools, then balance and win over the play bar at the panel's foot.
				-->
				<div class="panel" bind:this={panelEl}>
					{#if !tall}
						{@render logo()}
					{/if}
					{#if replay}
						{@render money()}
						<KenoPlay {ready} replay />
						<div class="toggles one"><ButtonTurbo /></div>
						{@render replayLabels()}
						{#if !tall}
							<div class="toggles foot one">{@render menuButton()}</div>
						{/if}
					{:else if tall}
						{@render money()}
						<KenoPlay ready={ready || !idle} replay={false} />
						{@render betField()}
						<KenoChoices disabled={!idle} />
						<div class="actions toggles">
							<KenoActions disabled={!idle} />
							<ButtonAutoSpin />
							<ButtonTurbo />
						</div>
					{:else}
						{@render betField()}
						<KenoChoices disabled={!idle} />
						<div class="actions"><KenoActions disabled={!idle} /></div>
						{@render money()}
						<KenoPlay ready={ready || !idle} replay={false} />
						<div class="toggles foot three">
							<div class="captioned">
								<ButtonAutoSpin /><small use:fitText>{i18nDerived.autoSpin()}</small>
							</div>
							<div class="captioned">
								<ButtonTurbo /><small use:fitText>{i18nDerived.turbo()}</small>
							</div>
							<div class="captioned">
								{@render menuButton()}<small use:fitText>{i18nDerived.menu()}</small>
							</div>
						</div>
					{/if}
				</div>
			</div>

			{#if stateUi.menuOpen}
				<div
					class="menu-backdrop"
					role="presentation"
					onclick={() => (stateUi.menuOpen = false)}
				></div>
				<nav class="menu-card" style={menuPlace}>
					<ButtonPayTable />
					<ButtonGameRules />
					<ButtonSoundSwitch />
				</nav>
			{/if}
		</div>
	</UiFadeContainer>
</UiRoot>

<style lang="scss">
	/*
		One dark look, by choice: flat rounded blocks on navy, 1px lines, smooth type and line icons.
		The tiles keep the meanings players know from Stake's Keno: violet is picked, green is a hit,
		a drawn tile that was not picked sinks dark with a red number; gold is the multiplier and the
		wins. Nothing is pixelated.
	*/
	.hud {
		/* the deep sea of the scene behind (ScenePixi.svelte): surfaces are dark water, a little of the
		   scene shows through them, so the screen is never still */
		--bg: #06182c;
		--panel: rgba(5, 17, 33, 0.97);
		/* the two sheets of the wide screen: the controls and the game */
		/* dense enough that the plants behind do not read through the controls (blind review,
		   2026-12-01), thin enough that the light of the water still moves in them */
		--sheet: rgba(5, 19, 38, 0.7);
		/* the brass of the chain, as a thin frame on the two sheets */
		--rim: rgba(196, 150, 70, 0.55);
		--line: #1d3d5e;
		--field: #123050;
		--field-hover: #1a4470;
		--tile: rgba(34, 76, 116, 0.86);
		--tile-lip: rgba(6, 22, 40, 0.9);
		--tile-hover: #2f6497;
		--sunk: rgba(3, 10, 20, 0.92);
		--sunk-edge: #010204;
		--text: #f3f5fb;
		--muted: #a4bdd6;
		--faint: #6a8aaa;
		--pick: #9b87ff;
		--pick-lip: #6450d6;
		--pick-ink: #150c40;
		--pick-hit: #6f5be0;
		--pick-wait: #c9bcff;
		--hit: #3fe082;
		--hit-edge: #1c9f55;
		--hit-ink: #06381a;
		--hit-dim: #17402b;
		--hit-lit: #1d5a39;
		--miss: #ff5d62;
		--gold: #ffc93c;
		--gold-token: #ffcf45;
		--gold-hover: #ffd96b;
		--gold-edge: #c2850a;
		--gold-ink: #2e2100;
		--gold-dim: #4a3a0c;
		--gold-muted: #a8872c;
		--gold-ground: #2a2210;
		--gold-lip: #5f4a12;
		--gold-face: #8a6a12;
		--play: #2fdc6f;
		--play-hover: #55e88b;
		--play-ink: #052412;
		--play-edge: #17964a;
		--play-h: 5.6em;
		--play-lip: 0.4em;

		/* soft corners, as water wears them (user, 2026-11-30: smooth, for the sea), in the game's
		   unit so they scale with the screen: small for chips, pips and cells, the middle one for
		   tiles, buttons and fields, large for the two sheets and the cards */
		--rad-s: calc(var(--hud-u) * 0.45);
		--rad: calc(var(--hud-u) * 0.8);
		--rad-l: calc(var(--hud-u) * 1.4);

		/* the shell's buttons and labels, on this screen's colours; their sizes are lengths in --u */
		--ui-text: var(--text);
		--ui-text-muted: var(--muted);
		--ui-text-disabled: rgba(149, 163, 188, 0.45);
		--ui-accent: var(--hit);
		--ui-accent-contrast: var(--hit-ink);
		--ui-field: var(--field);
		--ui-button-bg: var(--field);
		--ui-button-hover-bg: var(--field-hover);
		--ui-surface-raised: var(--panel);
		--ui-disabled-bg: var(--field-hover);
		--ui-scrim: rgba(5, 8, 14, 0.74);
		--ui-shadow: none;
		--ui-font-size: calc(var(--u) * 1.5);
		--ui-button-size: calc(var(--u) * 4.6);
		--ui-radius: var(--rad);
		--ui-radius-large: var(--rad-l);

		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		box-sizing: border-box;
		padding: calc(var(--u) * 0.6) calc(var(--u) * 1) calc(var(--u) * 1);
		color: var(--text);
		line-height: 1.45;
		pointer-events: auto;
		user-select: none;
		touch-action: manipulation;
		/* nothing shows until the unit is worked out, so the first frame never shows a wrong size */
		visibility: hidden;

		&.measured {
			visibility: visible;
		}
	}

	.head {
		flex: none;
		display: flex;
		align-items: center;
		gap: 0.8em;
		height: 3.8em;
		/* above the menu's backdrop: the close button stands where the menu button was */
		position: relative;
		z-index: 2;
	}

	.logo {
		display: flex;
		align-items: center;
		margin-right: auto;
		font-size: 2.4em;
		line-height: 1;

		/* drawn larger than the line it stands on, so the letters match the old name's weight */
		img {
			flex: none;
			display: block;
			height: 2.4em;
			width: auto;
			aspect-ratio: 1024 / 530;
			margin: -0.7em 0;
			user-select: none;
		}
	}

	/* the newest stands at the right and older ones run to the left; one that does not fit whole
	   goes to a second line, which the row's height hides, so no chip is ever cut */
	.recent {
		display: flex;
		flex-flow: row-reverse wrap;
		align-content: flex-start;
		gap: 0.4em;
		min-width: 0;
		height: 2.4em;
		overflow: hidden;

		/* lengths in the unit: a chip's own text is 1.25 of it */
		span {
			flex: none;
			min-width: 3.68em;
			padding: 0 0.48em;
			border-radius: var(--rad-s);
			background-color: var(--field);
			color: var(--muted);
			font-size: 1.25em;
			font-weight: 600;
			line-height: 1.92;
			text-align: center;
			font-variant-numeric: tabular-nums;
		}

		span:first-child {
			animation: chip-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}

		span.won {
			background-color: var(--hit-dim);
			color: var(--hit);
		}

		span.big {
			background-color: var(--gold-dim);
			color: var(--gold);
		}
	}

	/* wide screens: the chips share what is left of the row (each at most a quarter wider), so the
	   oldest one shown stands against the row's left end */
	.hud:not(.tall) .recent span {
		flex: 1 0 auto;
		max-width: 4.6em;
	}

	@keyframes chip-in {
		from {
			transform: translateX(12px);
			opacity: 0;
		}
	}

	.menu-button {
		--ui-button-size: calc(var(--u) * 3.6);
		--ui-icon-scale: 0.55;

		flex: none;
		/* above the menu's backdrop: the close button stands where the menu button was */
		position: relative;
		z-index: 2;
		color: var(--muted);
	}

	.body {
		flex: 1;
		display: flex;
		min-height: 0;
	}

	.stage {
		flex: none;
		display: flex;
		flex-direction: column;
		gap: 0.8em;
		min-width: 0;
	}

	.board {
		position: relative;
	}

	.play-area {
		display: flex;
		align-items: stretch;
		gap: 1.8em;
		min-width: 0;
	}

	.draw {
		flex: none;
		display: flex;
		flex-direction: column;
		gap: 0.8em;
		width: 39em;
		min-width: 0;
	}

	.shaft-column {
		flex: none;
		width: 10em;
	}

	/* Every button answers the pointer the same way: it lights up (user, 2026-12-01: a hover on
	   all buttons). The buttons' own hover changes a background colour, which the painted stone
	   on most of them covers; light on the whole button shows on stone, gold and green alike.
	   Not the board's tiles, which light their own face, and not where there is no pointer to
	   hover with (a phone would keep the light after a tap). */
	@media (hover: hover) {
		.hud :global(button:not(:disabled):not(.tile):not(.busy):hover),
		.hud :global(label.risk:not(.disabled):hover) {
			filter: brightness(1.18);
		}
	}

	/* The shell's buttons (amount − / +, autoplay, turbo, menu) are the same stone with a brass
	   line as the game's own fields. An icon button paints its background on ::before, over the
	   button's own, so the stone goes there too: on the button alone it was covered by a flat
	   plate, and these buttons did not match the others (user, 2026-12-01). */
	.hud :global(.ui-button),
	.hud :global(.ui-button.icon::before) {
		background-image:
			linear-gradient(180deg, rgba(120, 178, 226, 0.2), rgba(3, 16, 34, 0.18)), var(--kc-panel);
		background-size:
			auto,
			14em auto;
		box-shadow:
			inset 0 0 0 0.09em rgba(196, 150, 70, 0.6),
			inset 0 0.14em 0 rgba(190, 226, 255, 0.16);
	}

	/* the painted brass frame of the two sheets (static/assets/ui/frame.webp, 2026-12-01), laid
	   over each as a nine-slice so it keeps its rivets and thickness at every size */
	/* under everything on a sheet: the painted stone of the sea floor, faint, so the sheet is a
	   surface of this world and the light of the water still moves through it */
	.hud:not(.tall) .panel,
	.hud:not(.tall) .stage {
		isolation: isolate;
	}

	.hud:not(.tall) .panel::before,
	.hud:not(.tall) .stage::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0;
		border-radius: inherit;
		background: var(--kc-panel) 0 0 / 26em auto;
		opacity: 0.6;
		pointer-events: none;
	}

	.hud:not(.tall) .panel::after,
	.hud:not(.tall) .stage::after {
		content: '';
		position: absolute;
		inset: -0.25em;
		border: 1.1em solid transparent;
		border-image: var(--frame) 20 / 1.1em stretch;
		/* The frame shades the sheet it stands on, so the sheet lies in the frame; without a shade
		   it was a flat plate beside a painted frame (user, 2026-12-01: the board's background did
		   not join its frame). The shade is the frame's own shadow, cast from its picture: it
		   follows the brass round every corner and rivet. A box shadow did not (its corners were
		   rounder than the frame's, user the same day). The picture is cropped to the brass on all
		   four sides (it had 7 px of clear margin under it and 5 px on its left, so the sheet
		   showed outside those two bars). */
		filter: var(--frame-filter, brightness(1)) drop-shadow(0 0 0.3em rgba(2, 8, 40, 0.9))
			drop-shadow(0 0.25em 0.7em rgba(1, 6, 28, 0.7));
		pointer-events: none;
	}

	/* A bonus mode is on: the board is cast in the mode's metal (blind review, 2026-12-01: a bonus
	   round looked like any other with a border). Unbroken Chain: steel. Golden Chain: bronze. */
	.hud.steel {
		--tile-edge: rgba(214, 232, 255, 0.8);
		--tile: rgba(58, 84, 132, 0.92);
		--tile-lip: rgba(10, 18, 48, 0.94);
		--tile-hover: #5578b8;
		--sheet: rgba(8, 16, 46, 0.86);
		--rim: rgba(150, 200, 255, 0.75);
		--frame-filter: grayscale(1) brightness(1.25) sepia(0.35) hue-rotate(175deg) saturate(2.2);
		--tile-filter: hue-rotate(18deg) saturate(1.5) brightness(1.18);
		--faint: #7f95c4;
		--field: #1b2c62;
		--field-hover: #27408a;
		--line: #2c3f7a;
	}

	.hud.golden {
		--tile: rgba(176, 126, 36, 0.96);
		--tile-lip: rgba(66, 40, 4, 0.96);
		--tile-hover: #d09a3c;
		--tile-edge: rgba(255, 232, 160, 0.9);
		--sheet: rgba(30, 18, 4, 0.86);
		--rim: rgba(255, 201, 60, 0.85);
		--frame-filter: brightness(1.25) saturate(1.3);
		--tile-filter: sepia(1) saturate(2.6) hue-rotate(-12deg) brightness(1.05);
		--faint: #b3975c;
		--field: #3b2a0c;
		--field-hover: #553c10;
		--line: #5a4416;
		--muted: #d9c08a;
	}

	/* a bonus mode is on: the game's sheet wears a rim of its metal (wide screens have the sheet) */
	.hud:not(.tall) .stage {
		transition: box-shadow 0.6s ease-in-out;
	}

	.hud:not(.tall) .stage.steel {
		box-shadow: 0 0 3em rgba(120, 180, 255, 0.3);
	}

	.hud:not(.tall) .stage.golden {
		box-shadow: 0 0 3em rgba(255, 201, 60, 0.32);
	}

	.pips {
		transition: opacity 0.2s ease-out;

		&.quiet {
			opacity: 0;
		}
	}

	.bonus-sweep {
		position: absolute;
		z-index: 7;
		inset: -0.7em;
		overflow: hidden;
		border-radius: var(--rad-l);
		pointer-events: none;

		&::before {
			content: '';
			position: absolute;
			inset: -20% -60%;
			background: linear-gradient(
				105deg,
				transparent 35%,
				var(--metal) 48%,
				#fff 50%,
				var(--metal) 52%,
				transparent 65%
			);
			opacity: 0.75;
			animation: bonus-sweep 1.1s cubic-bezier(0.3, 0, 0.3, 1) both;
		}

		&.chain {
			--metal: rgba(150, 200, 255, 0.85);
		}

		&.chainmax {
			--metal: rgba(255, 205, 80, 0.9);
		}
	}

	@keyframes bonus-sweep {
		from {
			transform: translateX(-70%);
		}
		to {
			transform: translateX(70%);
		}
	}

	/* the plate that names a bonus mode as it is armed: it drops in over the board with the
	   mode's painted chain, stands a beat and leaves upwards */
	.bonus-intro {
		position: absolute;
		z-index: 8;
		left: 50%;
		top: 50%;
		display: flex;
		align-items: center;
		gap: 0.5em;
		padding: 0.5em 1.3em 0.5em 0.7em;
		border-radius: var(--rad-l);
		background-color: rgba(6, 16, 34, 0.94);
		box-shadow:
			inset 0 0 0 0.12em var(--metal),
			0 0.8em 2em rgba(0, 0, 0, 0.5);
		color: var(--metal);
		font-size: 2.4em;
		line-height: 1.1;
		white-space: nowrap;
		pointer-events: none;
		transform: translate(-50%, -50%);
		animation: bonus-intro 2s cubic-bezier(0.3, 0, 0.3, 1) both;

		&.chain {
			--metal: #a9d0ff;
		}

		&.chainmax {
			--metal: var(--gold);
		}

		img {
			width: 2.3em;
			height: 2.3em;
			object-fit: contain;
			animation: bonus-emblem 2s ease-in-out both;
		}

		b {
			font-weight: 800;
			letter-spacing: 0.08em;
		}

		span {
			color: var(--text);
			font-size: 0.7em;
			font-weight: 700;
		}
	}

	@keyframes bonus-intro {
		0% {
			transform: translate(-50%, -140%) scale(0.7);
			opacity: 0;
		}
		14% {
			transform: translate(-50%, -50%) scale(1.08);
			opacity: 1;
		}
		20%,
		80% {
			transform: translate(-50%, -50%) scale(1);
			opacity: 1;
		}
		100% {
			transform: translate(-50%, -120%) scale(0.9);
			opacity: 0;
		}
	}

	@keyframes bonus-emblem {
		0%,
		15% {
			transform: rotate(-25deg) scale(0.6);
		}
		35% {
			transform: rotate(8deg) scale(1.1);
		}
		50%,
		100% {
			transform: none;
		}
	}

	/* The chain is alive (extra balls): the game's own second act, so it is shown as one (review
	   2026-11-30: the plate was three tiles wide and gone in a second). The board is lit gold from
	   its middle and framed in gold while the extra balls are drawn; the plate arrives large in the
	   middle of the board, stands for the held beat (ALIVE_HOLD), then rises to the top edge. */
	.alive-veil {
		position: absolute;
		z-index: 5;
		inset: -0.7em;
		border-radius: var(--rad-l);
		background: radial-gradient(70% 60% at 50% 50%, rgba(255, 201, 60, 0.3), transparent 75%);
		box-shadow:
			inset 0 0 0 0.22em var(--gold),
			0 0 2.6em rgba(255, 201, 60, 0.4);
		pointer-events: none;
		animation:
			veil-in 0.35s ease-out both,
			veil-beat 0.56s 0.35s ease-in-out infinite alternate;
	}

	@keyframes veil-in {
		from {
			opacity: 0;
			transform: scale(1.04);
		}
	}

	@keyframes veil-beat {
		to {
			box-shadow:
				inset 0 0 0 0.22em var(--gold),
				0 0 1.2em rgba(255, 201, 60, 0.2);
			background-color: rgba(255, 201, 60, 0.04);
		}
	}

	.alive-banner {
		position: absolute;
		z-index: 7;
		left: 50%;
		top: 0;
		display: flex;
		align-items: baseline;
		gap: 0.6em;
		padding: 0.25em 1em 0.3em;
		border-radius: var(--rad);
		background-color: var(--gold);
		box-shadow: 0 0.2em 0 var(--gold-edge);
		color: var(--gold-ink);
		font-size: 1.9em;
		line-height: 1.3;
		white-space: nowrap;
		transform: translate(-50%, -60%);
		animation: alive-in 1.15s cubic-bezier(0.3, 0, 0.3, 1) both;

		b {
			font-weight: 800;
			letter-spacing: 0.06em;
		}

		span {
			font-size: 0.75em;
			font-weight: 700;
			letter-spacing: 0.08em;
		}
	}

	/* turbo: the plate goes straight to its place */
	.alive-banner.fast {
		animation: alive-fast 0.25s cubic-bezier(0.3, 1.5, 0.5, 1) both;
	}

	@keyframes alive-fast {
		from {
			transform: translate(-50%, -60%) scale(0.6);
			opacity: 0;
		}
	}

	@keyframes alive-in {
		0% {
			top: 50%;
			transform: translate(-50%, -50%) scale(0.4);
			opacity: 0;
		}
		16% {
			top: 50%;
			transform: translate(-50%, -50%) scale(1.75);
			opacity: 1;
		}
		24%,
		48% {
			top: 50%;
			transform: translate(-50%, -50%) scale(1.6);
		}
		74% {
			top: 0;
			transform: translate(-50%, -60%) scale(1);
		}
		100% {
			top: 0;
			transform: translate(-50%, -60%) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.alive-veil,
		.alive-banner {
			animation: none;
		}

		.bonus-intro,
		.bonus-sweep {
			display: none;
		}
	}

	/* the play bar is the one thing to press: it breathes while the game waits for it */
	.hud :global(.play:not(:disabled):not(.running)) {
		animation: play-wait 1.5s ease-in-out infinite alternate;
	}

	/* under the pointer it stops breathing and stays lit: the animation would otherwise hold the
	   filter and the hover would not show */
	@media (hover: hover) {
		.hud :global(.play:not(:disabled):not(.busy):hover) {
			animation: none;
			filter: brightness(1.22);
		}
	}

	@keyframes play-wait {
		to {
			filter: brightness(1.16);
		}
	}

	.captioned {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 0.3em;
		min-width: 0;

		small {
			overflow: hidden;
			color: var(--muted);
			font-size: calc(1.05em * var(--ui-fit, 1));
			font-weight: 600;
			letter-spacing: 0.06em;
			text-align: center;
			text-transform: uppercase;
			white-space: nowrap;
		}
	}

	.panel {
		flex: none;
		display: flex;
		flex-direction: column;
		gap: 0.8em;
		min-width: 0;
	}

	/* balance and win stand beside the play bar, where the thumb already is */
	.money {
		--ui-font-size: calc(var(--u) * 2);

		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1.2em;
		min-width: 0;
		padding: 0 0.2em;
	}

	.balance {
		--ui-label-align: flex-start;
	}

	.win {
		--ui-label-align: flex-end;
		--ui-label-value-color: var(--faint);

		margin-left: auto;

		&.some {
			--ui-label-value-color: var(--text);
		}

		&.won {
			--ui-label-value-color: var(--hit);
		}

		&.big {
			--ui-label-value-color: var(--gold);
		}
	}

	/* the amount in one field: − amount +, each a full-size target; press the amount for the menu */
	.bet {
		--ui-button-bg: transparent;
		--ui-button-width: calc(var(--u) * 4.8);
		--ui-icon-scale: 0.5;
		--ui-font-size: calc(var(--u) * 1.9);

		flex: none;
		display: flex;
		align-items: center;
		min-width: 0;
		border-radius: var(--rad);
		background-color: var(--field);
		/* a field is a piece of the same stone, with a thin brass line: not a flat pill */
		background-image:
			linear-gradient(180deg, rgba(120, 178, 226, 0.2), rgba(3, 16, 34, 0.18)), var(--kc-panel);
		background-size:
			auto,
			14em auto;
		box-shadow:
			inset 0 0 0 0.09em rgba(196, 150, 70, 0.6),
			inset 0 0.14em 0 rgba(190, 226, 255, 0.16);
		transition: opacity 0.15s;

		&.locked {
			opacity: 0.45;
		}
	}

	.bet-value {
		flex: 1;
		display: flex;
		justify-content: center;
		min-width: 0;
	}

	/* the shell's stacked label, with the mode's times in gold beside the word */
	.bet-amount {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.1em;
		padding: 0;
		border: none;
		background: none;
		color: var(--text);
		font: inherit;
		font-size: calc(var(--ui-font-size) * var(--ui-fit, 1));
		line-height: 1.15;
		white-space: nowrap;
		cursor: pointer;
		touch-action: manipulation;

		&:disabled {
			cursor: not-allowed;
		}

		.name {
			color: var(--muted);
			font-size: 0.55em;
			font-weight: 500;
			letter-spacing: 0.08em;
			text-transform: uppercase;

			b {
				margin-left: 0.4em;
				color: var(--gold);
				font-weight: 700;
			}
		}

		.value {
			font-weight: 600;
			font-variant-numeric: tabular-nums;
		}
	}

	.actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.8em;
	}

	/* autoplay and turbo: lit green while they are on */
	.toggles {
		:global(.ui-button.active::before) {
			background-color: var(--hit-dim);
			background-image: linear-gradient(180deg, rgba(160, 255, 190, 0.16), rgba(3, 16, 34, 0.2));
		}
	}

	.replay-labels {
		display: flex;
		justify-content: space-around;
		align-items: center;
		min-width: 0;
	}

	/* tall: one column, the name at the top, the controls at the foot, the game between them */
	.tall {
		.head,
		.body {
			width: 39em;
		}

		/* the painted name stands whole inside the head: the head is as tall as the name, which no
		   longer hangs over its edges (it was cut off at the top of the screen; user, 2026-11-30) */
		.head {
			height: 5.2em;
		}

		.logo {
			font-size: 2.2em;

			img {
				height: calc(5.2em / 2.2);
				margin: 0;
			}
		}

		.body {
			flex-direction: column;
			gap: 1.1em;
			padding-top: 1.1em;
		}

		/* room left over on a long screen is shared above and under the game */
		.stage {
			margin: auto 0;
		}

		/* the picking tools and the two switches share one row; the switches are icons */
		.actions {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 4.6em 4.6em;
		}
	}

	/* wide: the controls in a panel on the left, the game beside it, both centred as one */
	.hud:not(.tall) {
		--play-h: 5.8em;
		--play-lip: 0.6em;
		--result-font: 4em;

		/* no head and no frames: the controls stand on the screen itself, beside the game's one
		   surface, as tall as it; the name at their top, the switches and the menu at their foot */
		.body {
			/* as tall as the game, not the screen: the panel's foot lines up with the game's */
			flex: none;
			/* room left over on a tall window is shared above and under */
			margin: auto 0;
			justify-content: center;
			align-items: stretch;
			gap: 3.2em;
		}

		.panel {
			order: -1;
			box-sizing: border-box;
			/* the controls are drawn at --panel-scale of the game's unit: 0.72, since beside the board
			   they read as too large at its size, and more on a small wide screen, where that would
			   leave their words too small to read (user, 2026-11-27) */
			--u: calc(var(--hud-u) * var(--panel-scale));
			--ui-font-size: calc(var(--u) * 1.5);
			--ui-button-size: calc(var(--u) * 4.6);

			width: 27em;
			gap: 1.2em;
			/* the controls stand on a sheet of dark water, the same water as the game beside them:
			   one tone for both, so neither reads darker (user, 2026-11-30) */
			padding: 1.6em 1.6em 1.4em;
			border-radius: var(--rad-l);
			background:
				linear-gradient(180deg, rgba(40, 84, 128, 0.32), rgba(4, 14, 30, 0) 22%), var(--sheet);
			/* a plate of dark glass; its painted brass frame is laid over it (::after) */
			position: relative;
			box-shadow: 0 1em 2.4em rgba(0, 6, 16, 0.45);
			font-size: calc(1em * var(--panel-scale));
		}

		/* centred on the sheet, with the same clear space over it as between it and the bet */
		.logo {
			justify-content: center;
			margin: 0 0 0.4em;
			font-size: 1em;

			img {
				height: 6.4em;
				margin: 0;
			}
		}

		.stage {
			align-self: flex-start;
			box-sizing: border-box;
			width: 78em;
			gap: 1.5em;
			padding: 2.2em 3em 2.8em;
			border-radius: var(--rad-l);
			background:
				linear-gradient(180deg, rgba(40, 84, 128, 0.32), rgba(4, 14, 30, 0) 22%), var(--sheet);
			/* a plate of dark glass; its painted brass frame is laid over it (::after) */
			position: relative;
			box-shadow: 0 1em 2.4em rgba(0, 6, 16, 0.45);
		}

		/* the 40 numbers stand apart from the meter and the draw over them and the win table under
		   them (user, 2026-11-27) */
		.board {
			margin: 1.5em 0;
		}

		.draw {
			width: 60em;
		}

		/* the last results keep their row over the game, also while there are none */
		.recent {
			height: 2.4em;
		}

		.menu-button {
			--ui-button-size: calc(var(--u) * 4.6);

			display: grid;
			color: var(--text);
		}

		/* the panel is narrower than a phone's column: its words are a size smaller */
		.panel {
			--ctl: 0.9;
			--play-h: 5.2em;
		}

		.money {
			--ui-font-size: calc(var(--u) * 1.7);

			margin-top: 0.6em;
		}

		.bet {
			--ui-font-size: calc(var(--u) * 1.6);
		}

		.toggles.foot {
			margin-top: auto;
			padding-top: 2em;
		}

		/* three equal buttons across the sheet's own width, with clear water between them: each
		   fills its column, so the row ends where the fields above it end (user, 2026-11-30) */
		.toggles.three {
			--ui-button-width: 100%;

			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 1.2em;
			justify-items: stretch;

			small {
				font-size: calc(0.92em * var(--ui-fit, 1));
			}

			.captioned {
				gap: 0.5em;
			}
		}
	}

	.toggles.one {
		display: flex;
		justify-content: flex-end;
	}

	.menu-backdrop {
		position: absolute;
		inset: 0;
		z-index: 1;
		background-color: var(--ui-scrim);
		cursor: pointer;
	}

	/* under the menu button, which is the close button while the menu is open */
	.menu-card {
		--ui-row-height: calc(var(--ui-button-size) * 0.92);
		--ui-button-bg: transparent;

		position: absolute;
		z-index: 2;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: calc(var(--ui-font-size) * 9.5);
		padding: calc(var(--u) * 0.8);
		border: 1px solid var(--line);
		border-radius: var(--rad-l);
		background-color: var(--panel);
	}

	@media (prefers-reduced-motion: reduce) {
		.recent span:first-child {
			animation: none;
		}
	}
</style>
