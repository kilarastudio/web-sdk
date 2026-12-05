<script lang="ts">
	import { stateModal, stateBet, stateBetDerived, stateConfig } from 'state-shared';

	import UiButton from './UiButton.svelte';
	import { getContext } from '../context';
	import { i18nDerived } from '../i18n/i18nDerived';

	const { stateXstateDerived, eventEmitter } = getContext();
	const disabled = $derived(
		!stateXstateDerived.isIdle() || stateConfig.jurisdiction.disabledBuyFeature,
	);
	const active = $derived(stateBetDerived.activeBetMode()?.type === 'activate');

	const openModal = () => (stateModal.modal = { name: 'buyBonus' });
	const disableActiveBetMode = () => (stateBet.activeBetModeKey = 'BASE');
	const onpress = () => {
		eventEmitter.broadcast({ type: 'soundPressGeneral' });

		if (active) {
			disableActiveBetMode();
		} else {
			openModal();
		}
	};
</script>

<!--
	While a mode is on, the badge says DISABLE in the activate colour, also during a round (it only
	sinks toward Malam while it cannot be pressed): it never turns back into BUY BONUS mid-spin.
-->
<UiButton
	kind="feature"
	label={active ? i18nDerived.disable() : i18nDerived.buyBonus()}
	{active}
	{disabled}
	{onpress}
/>
