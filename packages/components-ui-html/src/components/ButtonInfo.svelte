<script lang="ts">
	import { stateModal } from 'state-shared';

	import UiButton from './UiButton.svelte';
	import { getContext } from '../context';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();

	// the info sheet holds the paytable, the rules and the version
	const onpress = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'info' };
	};
</script>

<UiButton kind="row" label={i18nDerived.info()} icon="info" {onpress} />
