<script lang="ts">
	import { stateBet } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import UiLabel from './UiLabel.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		stacked?: boolean;
	};

	const props: Props = $props();
	const label = $derived(i18nDerived.balance());
	const value = $derived(numberToCurrencyString(stateBet.balanceAmount));

	// the balance is set in one step and its changed digits roll into place: down when a bet is
	// taken, up when a win is paid
	let shown = stateBet.balanceAmount;
	let roll = $state(0);

	$effect.pre(() => {
		const amount = stateBet.balanceAmount;
		if (amount === shown) return;
		roll = amount > shown ? 1 : -1;
		shown = amount;
	});
</script>

<div class="label-balance">
	<UiLabel {label} {value} {roll} stacked={props.stacked} />
</div>

<style lang="scss">
	.label-balance {
		--ui-label-name-color: var(--ui-accent);
	}
</style>
