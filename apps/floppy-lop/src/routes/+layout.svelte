<script lang="ts">
	import { type Snippet } from 'svelte';
	import { dev } from '$app/environment';
	import { GlobalStyle } from 'components-ui-html';
	import { Authenticate, LoadI18n } from 'components-shared';
	import Game from '../components/Game.svelte';
	import { setContext } from '../game/context';

	import messagesMap from '../i18n/messagesMap';

	type Props = { children: Snippet };

	const props: Props = $props();

	setContext();

	// Kilara Studio's stage (apps/studio): the game's address with ?studio, inside the studio
	const studio = dev && new URLSearchParams(location.search).has('studio');
</script>

<GlobalStyle>
	{#if studio}
		{#await import('../dev/StudioStage.svelte') then { default: StudioStage }}
			<LoadI18n {messagesMap}>
				<StudioStage />
			</LoadI18n>
		{/await}
	{:else}
		<Authenticate>
			<LoadI18n {messagesMap}>
				<Game />
			</LoadI18n>
		</Authenticate>
	{/if}
</GlobalStyle>

<!-- No page loader and no studio intro yet: the game's own first screen is the loading screen. -->

{@render props.children()}
