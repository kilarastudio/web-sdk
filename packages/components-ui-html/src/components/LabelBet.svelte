<script lang="ts">
	import { stateBetDerived, stateModal } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import UiLabel from './UiLabel.svelte';
	import { getContext } from '../context';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		stacked?: boolean;
	};

	const props: Props = $props();
	const context = getContext();
	const label = $derived(stateBetDerived.activeBetMode()?.text.betAmountLabel || i18nDerived.bet());
	const value = $derived(numberToCurrencyString(stateBetDerived.betCost()));

	// the amount's changed digits roll into place: up when the bet is raised, down when lowered
	let shown = stateBetDerived.betCost();
	let roll = $state(0);

	$effect.pre(() => {
		const amount = stateBetDerived.betCost();
		if (amount === shown) return;
		roll = amount > shown ? 1 : -1;
		shown = amount;
	});

	const disabled = $derived(!context.stateXstateDerived.isIdle());

	const onpress = () => {
		if (disabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'betAmountMenu' };
	};
</script>

<button type="button" class="label-bet" {disabled} onclick={onpress}>
	<UiLabel {label} {value} {roll} stacked={props.stacked} />
</button>

<style lang="scss">
	.label-bet {
		--ui-label-name-color: var(--ui-accent);

		display: block;
		padding: 0;
		border: none;
		background: none;
		font: inherit;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;

		&:disabled {
			cursor: not-allowed;
		}
	}
</style>
