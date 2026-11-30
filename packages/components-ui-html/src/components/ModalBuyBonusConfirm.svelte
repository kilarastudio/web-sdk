<script lang="ts">
	import { zIndex } from 'constants-shared/zIndex';
	import { stateBet, stateI18nDerived, stateModal, stateUi, INFINITY_MARK } from 'state-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import UiSheet from './UiSheet.svelte';
	import UiAction from './UiAction.svelte';
	import { fitText } from './fitText';
	import { stateBonus, stateBonusDerived } from '../stateBonus.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { EmitterEventModal } from '../types';

	// keepLimits: the game's autoplay limits also hold in an armed mode (Modals' autoplay option)
	type Props = { keepLimits?: boolean };

	const props: Props = $props();
	const { eventEmitter } = getContextEventEmitter<EmitterEventModal>();

	const mode = $derived(stateBonusDerived.selectedBetModeData());
	const cost = $derived(stateBet.betAmount * mode.costMultiplier);

	const confirm = () => {
		stateBet.activeBetModeKey = stateBonus.selectedBetModeKey;

		if (mode.type === 'buy') {
			eventEmitter.broadcast({ type: 'bet' });
		}

		if (mode.type === 'activate' && !props.keepLimits) {
			stateUi.autoSpinsLossLimitText = INFINITY_MARK;
			stateUi.autoSpinsSingleWinLimitText = INFINITY_MARK;
		}
		if (mode.type === 'activate') {
			eventEmitter.broadcast({ type: 'soundBetMode', betModeKey: stateBonus.selectedBetModeKey });
		}

		eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = null;
	};
</script>

<!--
	The step between choosing a mode and paying for it: the mode's picture, what confirming does,
	and what it costs at the current bet. Closing it goes back to the list of modes.
-->
{#if stateModal.modal?.name === 'buyBonusConfirm'}
	<UiSheet
		title={mode.text.title}
		size="small"
		zIndex={zIndex.dialog}
		onclose={() => (stateModal.modal = { name: 'buyBonus' })}
	>
		<div class="summary">
			{#if mode.image}
				<img src={mode.image} alt="" draggable="false" />
			{/if}
			<p>{mode.text.dialog}</p>
		</div>

		{#if mode.rtp !== undefined || mode.maxWin !== undefined}
			<dl class="facts">
				{#if mode.rtp !== undefined}
					<div>
						<dt>{i18nDerived.rtp()}</dt>
						<dd>{stateI18nDerived.percent(mode.rtp)}</dd>
					</div>
				{/if}
				{#if mode.maxWin !== undefined}
					<div>
						<dt>{i18nDerived.maxWin()}</dt>
						<dd>{stateI18nDerived.times(mode.maxWin)}</dd>
					</div>
				{/if}
			</dl>
		{/if}

		<!-- a cost too long for the row (a weak currency, the largest bet, a narrow phone) shrinks
			to it, its multiplier with it -->
		<div class="cost">
			<div class="cost-row" use:fitText={{ smallest: 0.4 }}>
				<span class="label">{i18nDerived.realCost()}</span>
				<span class="amount">{numberToCurrencyString(cost)}</span>
				<span class="times">{stateI18nDerived.times(mode.costMultiplier)}</span>
			</div>
		</div>

		{#snippet footer()}
			<UiAction block data-test="confirm-button" onpress={confirm}>
				{i18nDerived.confirm()}
			</UiAction>
		{/snippet}
	</UiSheet>
{/if}

<style lang="scss">
	.summary {
		display: flex;
		align-items: center;
		gap: 1em;
	}

	img {
		flex: none;
		width: 5.4em;
		height: 5.4em;
		object-fit: contain;
		/* the games' mode pictures are pixel art, scaled without smoothing; a game with painted
		   pictures sets --ui-bonus-image-rendering to auto */
		image-rendering: var(--ui-bonus-image-rendering, pixelated);
	}

	p {
		margin: 0;
		color: #d5d9df;
		line-height: 1.45;
		text-wrap: pretty;
		white-space: pre-line;
	}

	.facts {
		display: flex;
		gap: 1.6em;
		margin: 0;

		div {
			display: flex;
			gap: 0.5em;
			align-items: baseline;
		}

		dt {
			color: var(--ui-text-muted);
			font-size: 0.75em;
			font-weight: 600;
			letter-spacing: 0.1em;
		}

		dd {
			margin: 0;
			font-weight: 700;
			font-variant-numeric: tabular-nums;
		}
	}

	.cost {
		padding: 0.7em 0.9em;
		border-radius: var(--ui-radius, 0);
		background-color: var(--ui-field);
	}

	.cost-row {
		display: flex;
		align-items: baseline;
		gap: 0.6em;
		min-width: 0;
	}

	.label {
		margin-right: auto;
		color: var(--ui-text-muted);
		font-size: calc(0.75em * var(--ui-fit, 1));
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}

	.amount {
		flex: none;
		font-size: calc(1.3em * var(--ui-fit, 1));
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.times {
		flex: none;
		color: var(--ui-text-muted);
		font-size: calc(0.85em * var(--ui-fit, 1));
		font-weight: 600;
		white-space: nowrap;
	}

	@media (max-height: 299px) {
		img {
			width: 4em;
			height: 4em;
		}
	}
</style>
