<script lang="ts">
	import { zIndex } from 'constants-shared/zIndex';
	import { stateBet, stateConfig, stateI18nDerived, stateModal } from 'state-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';
	import { numberToCurrencyString } from 'utils-shared/amount';
	import { CURRENCY_META } from 'utils-shared/currency';

	import UiSheet from './UiSheet.svelte';
	import UiSheetSection from './UiSheetSection.svelte';
	import UiChoiceGrid from './UiChoiceGrid.svelte';
	import UiStepper from './UiStepper.svelte';
	import UiAction from './UiAction.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { EmitterEventModal } from '../types';

	const { eventEmitter } = getContextEventEmitter<EmitterEventModal>();

	const maxBet = $derived(
		stateConfig.betAmountOptions.length > 0
			? Math.max(...stateConfig.betAmountOptions)
			: stateConfig.betMenuOptions.at(-1),
	);

	// short enough for a chip: 1.50, 2.5K, 1.2M
	const compact = (value: number) => {
		if (value === maxBet) return i18nDerived.max();
		// in the language's own separators, like every other amount (0,20 in German)
		const fixed = (amount: number, digits: number) =>
			stateI18nDerived.number(amount, {
				minimumFractionDigits: digits,
				maximumFractionDigits: digits,
				useGrouping: false,
			});
		if (value > 999999) return `${fixed(value / 1000000, 2)}M`;
		if (value > 999) return `${fixed(value / 1000, 2)}K`;

		// the currency's own decimals (100 for JPY, 0.000010 for BTC), more only when a level needs
		// them to show as itself (a 1.20 level in KRW is 1.2, not 1)
		let digits = CURRENCY_META[stateBet.currency]?.decimals ?? 2;
		while (digits < 6 && Math.abs(Math.round(value * 10 ** digits) - value * 10 ** digits) > 1e-6)
			digits++;
		return fixed(value, digits);
	};

	const choose = (value: number) => {
		stateBet.betAmount = value;
		eventEmitter.broadcast({ type: 'soundPressGeneral' });
	};
</script>

<!-- the bet: step through the levels, or pick one straight from the list the server allows -->
{#if stateModal.modal?.name === 'betAmountMenu'}
	<UiSheet
		title={i18nDerived.betMenu()}
		size="medium"
		zIndex={zIndex.modal}
		onclose={() => (stateModal.modal = null)}
	>
		<UiStepper
			value={stateBet.betAmount}
			options={stateConfig.betAmountOptions}
			format={numberToCurrencyString}
			onchange={choose}
		/>

		<UiSheetSection label={i18nDerived.selectYourBet()}>
			<UiChoiceGrid
				value={stateBet.betAmount}
				options={stateConfig.betMenuOptions}
				format={compact}
				min={84}
				onchange={choose}
			/>
		</UiSheetSection>

		{#snippet footer()}
			<UiAction block data-test="confirm-button" onpress={() => (stateModal.modal = null)}>
				{i18nDerived.confirm()}
			</UiAction>
		{/snippet}
	</UiSheet>
{/if}
