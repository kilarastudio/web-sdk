<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { stateI18nDerived } from 'state-shared';

	import { loadLanguage } from '../i18n/language';

	// The game's text in the player's language (language.ts): the game shows once it is in.
	type Props = { children: Snippet };

	const props: Props = $props();

	let loaded = $state(false);

	onMount(async () => {
		const { lang, messages } = await loadLanguage();
		stateI18nDerived.init(lang, messages);
		loaded = true;
	});
</script>

{#if loaded}
	{@render props.children()}
{/if}
