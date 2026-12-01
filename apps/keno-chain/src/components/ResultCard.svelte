<script lang="ts" module>
	// amount: hundredths of the base bet; ratio: the win against what the round cost
	export type EmitterEventWin = { type: 'winPresent'; amount: number; ratio: number; max: boolean };
</script>

<script lang="ts">
	import { fade } from 'svelte/transition';

	import { stateBet, stateBetDerived, stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { bookEventAmountToCountUpCurrencyString } from 'utils-shared/amount';
	import { waitForTimeout } from 'utils-shared/wait';
	import { fitText } from 'components-ui-html/src/components/fitText';

	import { chainMultiplier, ladderMultiplier, luckyMultiplier } from '../game/keno';
	import { sound } from '../game/sound';
	import { getContext } from '../game/context';
	import WinShow from './WinShow.svelte';

	// The round's result, in the middle of the board: a dark card with what was hit and the amount,
	// shown whole at once. Only a round that wins shows it. A win of the round's cost or more is
	// green and has a sound, ten times the cost or more is in the win colour; a win below the cost
	// is shown without a sound. The card stays until the next round or the next change of the
	// numbers, and leaves in a short fade. It is never wider than the board: an amount too long
	// for it (a weak currency, the largest bet) shrinks to fit, the line over it too (fitText).
	const context = getContext();
	const t = stateI18nDerived.translate;
	const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const HOLD = 350;
	// Three sizes of win, each shown its own way (review 2026-11-30: the top win of 50,000× looked
	// like a win of a few cents). Under ten times the round's cost: this card, the amount whole at
	// once (user, 2026-11-27: no count on an ordinary win). From ten times: the card grows, is
	// headed BIG WIN and its amount runs up. From a hundred times, and a mode's top win: the whole
	// screen (WinShow.svelte), which this card waits behind and then stays after.
	const BIG = 10;
	const HUGE = 30;
	const MEGA = 100;
	const COUNT_BIG = 1300;
	const COUNT_MEGA = 2800;
	// the show stands this long for a press; autoplay, Space held and a replay go on by themselves sooner
	const HELD = 6000;
	const HELD_AUTO = 1800;

	const round = $derived(context.stateGame.round);
	const bonus = $derived(context.stateGame.bonus);
	const win = $derived(context.stateGame.win);
	const tier = $derived(!win ? 0 : win.max || win.ratio >= MEGA ? 2 : win.ratio >= BIG ? 1 : 0);

	// A win of ten times the cost or more is counted in the middle of the board; then, like every
	// other result, it docks as a slim plate on the board's top edge, over the row of the draw, so
	// the hits, the chain and the pearls stay in view (blind review, 2026-12-01: the card hid the
	// numbers it was about).
	let centre = $state(false);
	// the pearls of a big win: fixed places and speeds, so it looks the same every time
	const PEARLS = Array.from({ length: 16 }, (_, i) => ({
		left: (i * 41 + 7) % 100,
		size: 1.4 + ((i * 7) % 5) * 0.5,
		time: 1.5 + ((i * 5) % 6) * 0.22,
		delay: ((i * 13) % 12) * 0.09,
	}));

	// a press (or Space, Enter) during the show: first it ends the count, then it closes the show
	let press: (() => void) | null = null;
	const onPress = () => press?.();
	const onkeydown = (event: KeyboardEvent) => {
		if (!context.stateGame.show) return;
		if (event.key === ' ' || event.key === 'Enter') {
			event.preventDefault();
			onPress();
		}
	};

	// the amount runs up, fast at first and slowing into its last figures; a press ends it at once
	const count = (amount: number, duration: number) =>
		new Promise<void>((resolve) => {
			const started = performance.now();
			let ticks = 0;
			let frame = 0;
			const finish = () => {
				cancelAnimationFrame(frame);
				press = null;
				if (context.stateGame.win) context.stateGame.win.shown = amount;
				resolve();
			};
			press = finish;
			const step = (now: number) => {
				const at = Math.min(1, (now - started) / duration);
				if (at >= 1 || !context.stateGame.win || context.stateGame.skip) return finish();
				context.stateGame.win.shown = Math.floor(amount * (1 - (1 - at) ** 3));
				// a note for every tenth of the way, climbing the scale
				if (at * 10 >= ticks + 1) sound.deal(++ticks);
				frame = requestAnimationFrame(step);
			};
			frame = requestAnimationFrame(step);
		});

	const held = (duration: number) =>
		new Promise<void>((resolve) => {
			const timer = setTimeout(done, duration);
			function done() {
				clearTimeout(timer);
				press = null;
				resolve();
			}
			press = done;
		});

	context.eventEmitter.subscribeOnMount({
		winPresent: async ({ amount, ratio, max }) => {
			const size = max || ratio >= MEGA ? 2 : ratio >= BIG ? 1 : 0;
			const fast = stateBet.isTurbo;
			if (size === 0 || context.stateGame.skip || reducedMotion()) {
				context.stateGame.win = { shown: amount, amount, ratio, max };
				if (ratio >= 1) sound.win(ratio >= BIG ? 3 : ratio >= 3 ? 2 : 1, max);
				await waitForTimeout(context.stateGame.skip ? 0 : HOLD);
				return;
			}
			context.stateGame.win = { shown: 0, amount, ratio, max };
			sound.win(3, max);
			if (size === 1) {
				centre = true;
				// from thirty times the cost the count is longer and the plate larger (HUGE WIN)
				const long = ratio >= HUGE ? 1.6 : 1;
				await count(amount, (fast ? COUNT_BIG / 2 : COUNT_BIG) * long);
				sound.lucky(fast);
				await waitForTimeout(fast ? HOLD : HOLD * 3);
				centre = false;
				return;
			}
			context.stateGame.show = 'counting';
			await count(amount, fast ? COUNT_MEGA / 2 : COUNT_MEGA);
			sound.lucky(false);
			context.stateGame.show = 'held';
			const alone = stateBetDerived.isContinuousBet() || stateUrlDerived.replay() || fast;
			await held(alone ? HELD_AUTO : HELD);
			context.stateGame.show = null;
			await waitForTimeout(HOLD);
		},
	});
</script>

<svelte:window {onkeydown} />

{#if win && round?.done}
	<div
		class="result"
		class:some={win.ratio < 1}
		class:win={win.ratio >= 1 && win.ratio < BIG}
		class:big={win.ratio >= BIG}
		class:behind={!!context.stateGame.show}
		class:centre
		class:huge={win.ratio >= HUGE}
		data-test="win-overlay"
		data-tier={tier}
		use:fitText={{ smallest: 0.25 }}
		out:fade={{ duration: 110 }}
	>
		{#if tier > 0}
			<strong>
				{win.max
					? t('MAX WIN')
					: tier === 2
						? t('MEGA WIN')
						: win.ratio >= HUGE
							? t('HUGE WIN')
							: t('BIG WIN')}
			</strong>
		{/if}
		<small>
			{#if bonus}
				<!-- a bonus level's purchase: its draws, the chain it built and where that stands -->
				{#if bonus.wins.length === bonus.draws}{t('{draws} DRAWS', { draws: bonus.draws })}&nbsp;·
				{/if}{t('{count} LINKS', {
					count: bonus.links,
				})}&nbsp;· {t('CHAIN')} ×{chainMultiplier(bonus.links)}{#if win.max && tier === 0}&nbsp;·
					{t('MAX WIN')}{/if}
			{:else}
				{t('{hits} OF {picks} HIT', {
					hits: round.hits,
					picks: round.selected.length,
				})}{#if ladderMultiplier(round.best) > 1}&nbsp;· {t('STREAK')} ×{ladderMultiplier(
						round.best,
					)}{/if}{#if luckyMultiplier(round.luckySum) > 1}&nbsp;· {t('LUCKY')} ×{luckyMultiplier(
						round.luckySum,
					)}{/if}{#if win.max && tier === 0}&nbsp;· {t('MAX WIN')}{/if}
			{/if}
		</small>
		<b data-test="win-amount">{bookEventAmountToCountUpCurrencyString(win.shown, win.amount)}</b>
	</div>
{/if}

{#if centre}
	<!-- a big win: pearls rise past the whole screen while it is counted -->
	<div class="burst" aria-hidden="true" out:fade={{ duration: 400 }}>
		{#each PEARLS as pearl}
			<i
				style:left="{pearl.left}%"
				style:--size="{pearl.size}em"
				style:--time="{pearl.time}s"
				style:--delay="{pearl.delay}s"
			></i>
		{/each}
	</div>
{/if}

{#if context.stateGame.show && win && round}
	<WinShow
		{win}
		title={win.max ? t('MAX WIN') : t('MEGA WIN')}
		held={context.stateGame.show === 'held'}
		onpress={onPress}
	>
		{#if bonus}
			{#if bonus.wins.length === bonus.draws}{t('{draws} DRAWS', { draws: bonus.draws })} ·
			{/if}{t('{count} LINKS', { count: bonus.links })} ·
			{t('CHAIN')} ×{chainMultiplier(bonus.links)}
		{:else}
			{t('{hits} OF {picks} HIT', { hits: round.hits, picks: round.selected.length })}
			{#if ladderMultiplier(round.best) > 1}· {t('STREAK')} ×{ladderMultiplier(round.best)}{/if}
			{#if luckyMultiplier(round.luckySum) > 1}· {t('LUCKY')} ×{luckyMultiplier(
					round.luckySum,
				)}{/if}
		{/if}
	</WinShow>
{/if}

<style lang="scss">
	/* docked: one slim line on the board's top edge, over the draw row */
	.result {
		position: absolute;
		z-index: 6;
		left: 50%;
		top: 0;
		box-sizing: border-box;
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: calc(0.9em * var(--ui-fit, 1));
		/* never wider than the board: a long line shrinks as one (fitText measures the plate) */
		width: max-content;
		max-width: 100%;
		overflow: hidden;
		padding: 0.2em 1.3em 0.25em;
		border: 2px solid var(--field-hover);
		border-radius: var(--rad-l);
		background-color: rgba(8, 14, 26, 0.96);
		text-align: center;
		white-space: nowrap;
		transform: translate(-50%, calc(-100% - 0.15em));
		transition:
			top 0.45s cubic-bezier(0.3, 0, 0.2, 1),
			transform 0.45s cubic-bezier(0.3, 0, 0.2, 1);
		animation: result-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both;

		b {
			--result-font: 1.75em;
		}

		/* under the round's cost: a quiet note of what came back, not a win to cheer */
		&.some {
			border-color: transparent;

			b {
				color: var(--muted);
			}
		}

		/* the full-screen show is up: the card waits behind it and is there when it leaves */
		&.behind {
			visibility: hidden;
		}

		&.win {
			border-color: var(--hit);

			b {
				color: var(--hit);
			}
		}

		&.big {
			border-color: var(--gold);
			box-shadow: 0 0 1.4em rgba(255, 201, 60, 0.35);

			b {
				color: var(--gold);
			}

			strong {
				font-size: calc(1.5em * var(--ui-fit, 1));
				margin: 0;
			}
		}

		/* a large win being counted: the plate stands in the middle of the board, grown, its
		   heading over the amount; when the count is done it docks */
		&.centre {
			top: 50%;
			flex-direction: column;
			align-items: center;
			gap: 0;
			min-width: 62%;
			padding: 1.2em 2.2em 1.5em;
			border-width: 3px;
			background:
				radial-gradient(120% 90% at 50% 0%, rgba(255, 201, 60, 0.22), transparent 60%),
				rgba(9, 14, 26, 0.97);
			box-shadow:
				0 0 0 0.5em rgba(255, 201, 60, 0.12),
				0 1.2em 3em rgba(0, 0, 0, 0.55);
			transform: translate(-50%, -50%);
			animation: big-in 0.5s cubic-bezier(0.25, 1.4, 0.4, 1) both;

			b {
				--result-font: 4.2em;
				/* it does not stand still while it counts */
				animation: big-amount 0.9s 0.3s ease-in-out infinite alternate;
			}

			strong {
				font-size: calc(2.3em * var(--ui-fit, 1));
				margin-bottom: 0.15em;
			}
		}
	}

	/* thirty times the cost and more: the plate is larger and shakes as it counts */
	.result.centre.huge {
		min-width: 78%;
		animation:
			big-in 0.5s cubic-bezier(0.25, 1.4, 0.4, 1) both,
			huge-shake 0.5s 0.5s ease-in-out 3;

		b {
			--result-font: 5.2em;
		}

		strong {
			font-size: calc(3em * var(--ui-fit, 1));
		}
	}

	@keyframes huge-shake {
		25% {
			transform: translate(-50%, -50%) rotate(-1.2deg) scale(1.03);
		}
		75% {
			transform: translate(-50%, -50%) rotate(1.2deg) scale(1.03);
		}
	}

	.burst {
		position: fixed;
		z-index: 30;
		inset: 0;
		overflow: hidden;
		pointer-events: none;

		i {
			position: absolute;
			bottom: -4em;
			width: var(--size);
			height: var(--size);
			border-radius: 50%;
			background:
				radial-gradient(circle at 32% 28%, #fff 0 14%, transparent 15%),
				radial-gradient(circle at 44% 42%, #f6f1ea 0 62%, #c9c2e0 63%);
			opacity: 0;
			animation: burst-rise var(--time) var(--delay) cubic-bezier(0.25, 0.4, 0.5, 1) both;
		}
	}

	@keyframes burst-rise {
		0% {
			transform: translateY(0);
			opacity: 0;
		}
		12% {
			opacity: 0.95;
		}
		80% {
			opacity: 0.9;
		}
		100% {
			transform: translateY(-115vh);
			opacity: 0;
		}
	}

	/* BIG WIN: the card's own heading, in the win colour with a dark edge under it like the play bar's */
	strong {
		display: block;
		color: var(--gold);
		font-weight: 800;
		letter-spacing: 0.12em;
		line-height: 1.2;
		text-shadow: 0 0.09em 0 var(--gold-edge);
		text-transform: uppercase;
		white-space: nowrap;
	}

	@keyframes big-in {
		from {
			transform: translate(-50%, -50%) scale(0.6);
			opacity: 0;
		}
	}

	small {
		display: block;
		color: var(--muted);
		font-size: calc(1.15em * var(--ui-fit, 1));
		font-weight: 600;
		letter-spacing: 0.07em;
		text-transform: uppercase;
		white-space: nowrap;
	}

	b {
		display: block;
		font-size: calc(var(--result-font, 3.2em) * var(--ui-fit, 1));
		font-weight: 700;
		line-height: 1.15;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	@keyframes big-amount {
		to {
			scale: 1.07;
		}
	}

	@keyframes result-in {
		from {
			transform: translate(-50%, calc(-100% + 8px)) scale(0.96);
			opacity: 0;
		}
	}

	/* a phone: the docked plate of a big win keeps its heading and amount; what was hit stays on
	   the board and in the meter, so the line never has to shrink to nothing */
	@media (max-width: 600px) {
		.result.big:not(.centre) small {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.burst {
			display: none;
		}

		.result {
			animation-duration: 0.01s;
		}
	}
</style>
