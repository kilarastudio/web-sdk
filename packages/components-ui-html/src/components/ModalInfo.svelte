<!--
	The game's one info sheet: its paytable on top (what players look for first), its rules under
	it and its version at the foot, in one scroll. Each part opens with a heading of its own; a part
	the game does not give is left out. (Paytable and info were two sheets until 2026-12-05.)
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	import { zIndex } from 'constants-shared/zIndex';
	import { stateModal } from 'state-shared';

	import UiSheet from './UiSheet.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		payTable?: Snippet;
		gameRules?: Snippet;
		version: Snippet;
	};

	const props: Props = $props();
</script>

{#if stateModal.modal?.name === 'info'}
	<UiSheet
		title={i18nDerived.info()}
		size="large"
		zIndex={zIndex.modal}
		onclose={() => (stateModal.modal = null)}
	>
		{#if props.payTable}
			<h2 class="ui-info-part">{i18nDerived.payTable()}</h2>
			{@render props.payTable()}
		{/if}
		{#if props.gameRules}
			<h2 class="ui-info-part" class:next={!!props.payTable}>{i18nDerived.gameRules()}</h2>
			{@render props.gameRules()}
		{/if}
		{@render props.version()}
	</UiSheet>
{/if}

<style>
	.ui-info-part {
		margin: 0;
		color: var(--ui-text);
		font-size: 1em;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	/* the rules start a new part: more room above than between their sections */
	.ui-info-part.next {
		margin-top: calc(var(--sheet-gap, 16px) * 1.5);
	}
</style>
