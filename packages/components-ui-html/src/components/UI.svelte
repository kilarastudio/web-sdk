<script lang="ts">
	import type { Snippet } from 'svelte';

	import { stateUi } from 'state-shared';

	import UiRoot from './UiRoot.svelte';
	import UIDefault from './UIDefault.svelte';
	import UIReplay from './UIReplay.svelte';

	type Props = {
		// the slot HUD's header; a HUD of its own (children) shows the name itself
		gameName?: Snippet;
		logo?: Snippet;
		// a HUD of its own in place of the slot one (UiBurst), on the same tokens and layer
		children?: Snippet;
	};

	const props: Props = $props();

	const UI_COMPONENT_MAP = {
		default: UIDefault,
		replay: UIReplay,
	};

	const UIComponent = $derived(UI_COMPONENT_MAP[stateUi.config.mode]);
</script>

<UiRoot>
	{#if props.children}
		{@render props.children()}
	{:else if props.gameName}
		<UIComponent gameName={props.gameName} logo={props.logo} />
	{/if}
</UiRoot>
