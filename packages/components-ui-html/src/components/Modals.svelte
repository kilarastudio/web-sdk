<script lang="ts">
	import type { Snippet } from 'svelte';

	import ModalError from './ModalError.svelte';
	import ModalBetMenu from './ModalBetMenu.svelte';
	import ModalBuyBonus from './ModalBuyBonus.svelte';
	import ModalBuyBonusConfirm from './ModalBuyBonusConfirm.svelte';
	import ModalAutoSpin from './ModalAutoSpin.svelte';
	import type { AutoplayOptions } from '../types';
	import ModalAutoSpinMessage from './ModalAutoSpinMessage.svelte';
	import ModalInfo from './ModalInfo.svelte';
	import ModalSettings from './ModalSettings.svelte';
	import ModalReplay from './ModalReplay.svelte';

	type Props = {
		version: Snippet;
		// what the game's info sheet shows: its paytable, then its rules, then the version
		payTable?: Snippet;
		gameRules?: Snippet;
		// what the game adds to the autoplay sheet (ModalAutoSpin); nothing keeps it as it was
		autoplay?: AutoplayOptions;
		// what the game adds to the replay's summary, above its general note (ModalReplay)
		replayNote?: Snippet;
	};

	const props: Props = $props();
</script>

<ModalError />
<ModalBetMenu />
<ModalBuyBonus />
<ModalBuyBonusConfirm keepLimits={props.autoplay?.limitsInModes} />
<ModalAutoSpin options={props.autoplay} />
<ModalAutoSpinMessage />
<ModalInfo payTable={props.payTable} gameRules={props.gameRules} version={props.version} />
<ModalSettings />
<ModalReplay note={props.replayNote} />
