<script lang="ts">
	import { stateBet, stateBetDerived, stateConfig } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import LabelBet from './LabelBet.svelte';
	import ButtonDecrease from './ButtonDecrease.svelte';
	import ButtonIncrease from './ButtonIncrease.svelte';
	import { getContext } from '../context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { fitText } from './fitText';

	type Props = {
		// ▲ and ▼ stacked outside right of the bet box (desktop); otherwise − [box] + (tablet)
		stacked?: boolean;
	};

	const props: Props = $props();
	const context = getContext();

	const sortedOptions = $derived([...stateConfig.betAmountOptions].sort((a, b) => a - b));
	const betIndex = $derived.by(() => {
		const idx = sortedOptions.indexOf(stateBet.betAmount);
		return idx < 0 ? 0 : idx;
	});
	const betProgress = $derived(
		sortedOptions.length > 1 ? betIndex / (sortedOptions.length - 1) : 1,
	);
	const disabled = $derived(!context.stateXstateDerived.isIdle() || sortedOptions.length <= 1);

	const onSliderInput = (event: Event) => {
		if (disabled) return;
		const nextIdx = Number((event.currentTarget as HTMLInputElement).value);
		const nextAmount = sortedOptions[nextIdx];
		if (nextAmount === undefined || nextAmount === stateBet.betAmount) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBetDerived.setBetAmount(nextAmount);
	};
</script>

<!--
	The bet in a dark rounded box with an interactive bet-level slider bar underneath; press the
	amount for the bet menu or drag/click the bar to step through valid bet levels. On desktop,
	large white ▲ ▼ chevrons sit outside on the right.
-->
<div class="bet-stepper" class:stacked={props.stacked}>
	{#if !props.stacked}
		<ButtonDecrease />
	{/if}
	<div class="box-column">
		<div class="bet-box">
			<div class="value" use:fitText={{ smallest: 0.35 }}>
				<LabelBet stacked />
			</div>
		</div>
		<div class="level-slider" class:disabled>
			<div class="level-track" aria-hidden="true">
				<div
					class="level-fill"
					style:transform="scaleX({Math.max(0.06, betProgress)})"
				></div>
			</div>
			<input
				type="range"
				class="level-input"
				min="0"
				max={Math.max(0, sortedOptions.length - 1)}
				step="1"
				value={betIndex}
				{disabled}
				aria-label={i18nDerived.bet()}
				aria-valuetext={numberToCurrencyString(stateBetDerived.betCost())}
				oninput={onSliderInput}
			/>
		</div>
	</div>
	{#if props.stacked}
		<div class="arrows">
			<ButtonIncrease chevron />
			<ButtonDecrease chevron />
		</div>
	{:else}
		<ButtonIncrease />
	{/if}
</div>

<style lang="scss">
	.bet-stepper {
		--ui-button-size: calc(var(--stepper-height) - 16px);
		--ui-button-bg: transparent;
		--ui-button-hover-bg: rgba(255, 255, 255, 0.12);
		--ui-icon-scale: 0.64;
		--ui-label-align: center;

		display: flex;
		align-items: center;
		gap: 8px;
	}

	.box-column {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.bet-box {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		height: calc(var(--stepper-height) - 10px);
		padding: 0 22px;
		border-radius: calc(var(--ui-radius, 12px) * 0.72);
		background-color: var(--ui-bet-field, rgba(10, 12, 16, 0.9));

		/* a long amount shrinks to fit (fitText) rather than widening the box past this */
		.value {
			display: flex;
			justify-content: center;
			min-width: calc(var(--ui-font-size) * 4.4);
			max-width: calc(var(--ui-font-size) * 5.6);
		}
	}

	.level-slider {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
		height: 6px;

		&.disabled {
			opacity: 0.5;
		}
	}

	.level-track {
		width: 100%;
		height: 6px;
		border-radius: 999px;
		background-color: rgba(10, 12, 16, 0.72);
		overflow: hidden;
		pointer-events: none;
	}

	.level-fill {
		width: 100%;
		height: 100%;
		border-radius: 999px;
		background-color: #ffffff;
		transform-origin: left center;
		transition: transform 0.14s ease-out;
	}

	/* generous hit target over the slim 6px track; thumb appears subtly on hover/focus */
	.level-input {
		position: absolute;
		inset: -8px 0;
		width: 100%;
		height: 22px;
		margin: 0;
		appearance: none;
		-webkit-appearance: none;
		background: transparent;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;

		&:disabled {
			cursor: not-allowed;
		}

		&::-webkit-slider-runnable-track {
			height: 6px;
			background: transparent;
		}

		&::-webkit-slider-thumb {
			-webkit-appearance: none;
			width: 14px;
			height: 14px;
			margin-top: -4px;
			border: 2px solid var(--ui-outline, #0e1014);
			border-radius: 50%;
			background: #ffffff;
			opacity: 0;
			transition: opacity 0.12s ease;
		}

		&::-moz-range-track {
			height: 6px;
			background: transparent;
		}

		&::-moz-range-thumb {
			width: 14px;
			height: 14px;
			border: 2px solid var(--ui-outline, #0e1014);
			border-radius: 50%;
			background: #ffffff;
			opacity: 0;
			transition: opacity 0.12s ease;
		}

		&:not(:disabled):hover::-webkit-slider-thumb,
		&:not(:disabled):active::-webkit-slider-thumb,
		&:focus-visible::-webkit-slider-thumb {
			opacity: 1;
		}

		&:not(:disabled):hover::-moz-range-thumb,
		&:not(:disabled):active::-moz-range-thumb,
		&:focus-visible::-moz-range-thumb {
			opacity: 1;
		}

		&:focus-visible {
			outline: 2px solid var(--ui-text);
			outline-offset: 2px;
			border-radius: 999px;
		}
	}

	/* two bold outer chevrons stacked right of the bet box, floating on the dock */
	.arrows {
		--ui-button-size: 50px;
		--ui-button-height: calc(var(--stepper-height) / 2);
		--ui-button-bg: transparent;
		--ui-button-hover-bg: rgba(255, 255, 255, 0.12);
		--ui-button-radius: calc(var(--ui-radius, 12px) * 0.5);
		--ui-icon-scale: 1;

		display: flex;
		flex-direction: column;
		gap: 2px;
	}
</style>
