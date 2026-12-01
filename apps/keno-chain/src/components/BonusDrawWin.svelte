<script lang="ts">
	import { fade } from 'svelte/transition';

	import { stateI18nDerived } from 'state-shared';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';
	import { fitText } from 'components-ui-html/src/components/fitText';

	import { chainMultiplier, luckyMultiplier } from '../game/keno';
	import { getContext } from '../game/context';

	// A draw of a bonus purchase has ended: what it won stands on the board's top edge, where the
	// round's result stands in the 1× game, with how it came about (hits, chain, lucky), until the
	// board is swept for the next draw. The last draw has no plate of its own: the purchase's
	// result follows it at once.
	const context = getContext();
	const t = stateI18nDerived.translate;

	const bonus = $derived(context.stateGame.bonus);
	const round = $derived(context.stateGame.round);
	const win = $derived(bonus?.settled ? (bonus.wins[bonus.draw - 1] ?? 0) : 0);
	// (not once the result is up: a bonus round that reached the top win ends before its last draw)
	const show = $derived(
		!!bonus &&
			!!round &&
			bonus.settled &&
			bonus.draw < bonus.draws &&
			win > 0 &&
			!context.stateGame.win,
	);
</script>

{#if show && bonus && round}
	<div
		class="plate"
		data-test="bonus-draw-win"
		use:fitText={{ smallest: 0.3 }}
		out:fade={{ duration: 110 }}
	>
		<small>
			{t('{hits} OF {picks} HIT', { hits: round.hits, picks: round.selected.length })}&nbsp;·
			{t('CHAIN')} ×{chainMultiplier(bonus.links)}{#if luckyMultiplier(round.luckySum) > 1}&nbsp;·
				{t('LUCKY')} ×{luckyMultiplier(round.luckySum)}{/if}
		</small>
		<b>+{bookEventAmountToCurrencyString(win)}</b>
	</div>
{/if}

<style lang="scss">
	/* the docked result plate of the 1× game (ResultCard), in the hit colour */
	.plate {
		position: absolute;
		z-index: 6;
		left: 50%;
		top: 0;
		box-sizing: border-box;
		display: flex;
		align-items: baseline;
		justify-content: center;
		gap: calc(0.9em * var(--ui-fit, 1));
		width: max-content;
		max-width: 100%;
		overflow: hidden;
		padding: 0.2em 1.3em 0.25em;
		border: 2px solid var(--hit);
		border-radius: var(--rad-l);
		background-color: rgba(8, 14, 26, 0.96);
		white-space: nowrap;
		transform: translate(-50%, calc(-100% - 0.15em));
		animation: plate-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}

	small {
		color: var(--muted);
		font-size: calc(1.15em * var(--ui-fit, 1));
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	b {
		color: var(--hit);
		font-size: calc(1.75em * var(--ui-fit, 1));
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	@keyframes plate-in {
		from {
			opacity: 0;
			transform: translate(-50%, calc(-100% + 0.5em)) scale(0.92);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.plate {
			animation: none;
		}
	}
</style>
