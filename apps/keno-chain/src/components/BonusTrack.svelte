<script lang="ts">
	import { stateI18nDerived } from 'state-shared';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';
	import { fitText } from 'components-ui-html/src/components/fitText';

	import config from '../game/config';
	import { getContext } from '../game/context';

	// Unbroken Chain and Golden Chain: a purchase is five draws. This row is the purchase's own
	// line over the board: one slot per draw, lit while its draw is on the board and showing what
	// it won when it is over, and the total so far at the end. It stands over the board while a
	// bonus level is armed, so the player sees the five draws before the first one.
	const context = getContext();
	const t = stateI18nDerived.translate;

	const bonus = $derived(context.stateGame.bonus);
	const slots = Array.from({ length: config.bonus.draws }, (_, index) => index);
	// the purchase is over: the slots and the total stay until the board changes
	const over = $derived(
		!!bonus && (bonus.wins.length === bonus.draws || (bonus.settled && !!context.stateGame.win)),
	);
</script>

<div
	class="track"
	class:idle={!bonus}
	data-test="bonus-track"
	data-draw={bonus?.draw ?? 0}
	data-done={bonus?.wins.length ?? 0}
	aria-label={t('DRAWS')}
>
	<ol use:fitText={{ items: 'b', smallest: 0.2 }}>
		{#each slots as index}
			{@const win = bonus?.wins[index]}
			<li
				class:now={!!bonus && !over && index === bonus.draw - 1}
				class:done={win !== undefined}
				class:won={(win ?? 0) > 0}
				data-test="bonus-draw"
			>
				<span>{index + 1}</span>
				{#key win}
					<b>{win === undefined ? '' : bookEventAmountToCurrencyString(win)}</b>
				{/key}
			</li>
		{/each}
	</ol>
	<div
		class="total"
		class:has={(bonus?.total ?? 0) > 0}
		use:fitText={{ items: 'b', smallest: 0.2 }}
	>
		<span>{t('TOTAL')}</span>
		{#key bonus?.total}
			<b data-test="bonus-total">{bookEventAmountToCurrencyString(bonus?.total ?? 0)}</b>
		{/key}
	</div>
</div>

<style lang="scss">
	/* lengths in the HUD's unit */
	.track {
		display: flex;
		align-items: stretch;
		gap: 0.6em;
		min-width: 0;
		font-variant-numeric: tabular-nums;
	}

	ol {
		flex: 1;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 0.45em;
		min-width: 0;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li,
	.total {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-width: 0;
		height: 3.6em;
		border-radius: var(--rad);
		background-color: rgba(4, 16, 32, 0.62);
		box-shadow: inset 0 0 0 0.1em rgba(140, 180, 220, 0.2);
		overflow: hidden;
		transition:
			box-shadow 0.2s,
			background-color 0.2s;
	}

	span {
		color: var(--muted);
		font-size: 0.95em;
		font-weight: 700;
		letter-spacing: 0.08em;
		line-height: 1.1;
		white-space: nowrap;
	}

	/* the amount's box takes its width from the slot, so fitText can measure what runs past it */
	b {
		width: 100%;
		min-height: 1.15em;
		text-align: center;
		color: var(--muted);
		font-size: calc(1.3em * var(--ui-fit, 1));
		font-weight: 700;
		line-height: 1.15;
		white-space: nowrap;
		animation: slot-in 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
	}

	/* the draw on the board */
	li.now {
		background-color: rgba(60, 46, 8, 0.72);
		box-shadow:
			inset 0 0 0 0.16em var(--gold),
			0 0 1em rgba(255, 201, 60, 0.3);

		span {
			color: var(--gold);
		}
	}

	li.won b {
		color: var(--hit);
	}

	.total {
		flex: none;
		width: 10.5em;
		padding: 0 0.6em;
		box-sizing: border-box;
		background-color: rgba(42, 34, 16, 0.78);
		box-shadow: inset 0 0 0 0.1em var(--gold-muted);

		b {
			font-size: calc(1.55em * var(--ui-fit, 1));
		}

		&.has b {
			color: var(--gold);
		}
	}

	/* armed, before a purchase: the five draws wait */
	.idle li span {
		opacity: 0.75;
	}

	@keyframes slot-in {
		from {
			opacity: 0;
			transform: translateY(0.35em) scale(0.9);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		b {
			animation: none;
		}
	}
</style>
