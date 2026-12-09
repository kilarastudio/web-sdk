<script lang="ts">
	import { type Snippet } from 'svelte';
	import { dev } from '$app/env';
	import { GlobalStyle, StudioIntro } from 'components-ui-html';
	import { Authenticate } from 'components-shared';
	import { stateModal, stateUi } from 'state-shared';
	import Game from '../components/Game.svelte';
	import LoadLanguage from '../components/LoadLanguage.svelte';
	import { setContext } from '../game/context';
	import { loadLanguage } from '../i18n/language';

	type Props = { children: Snippet };

	const props: Props = $props();

	setContext();
	// asked for now, while the player is authenticated, not after
	loadLanguage();

	// Kilara Studio's stage (apps/studio): the game's address with ?studio, inside the studio
	const studio = dev && new URLSearchParams(location.search).has('studio');
</script>

<GlobalStyle>
	{#if studio}
		{#await import('../dev/StudioStage.svelte') then { default: StudioStage }}
			<LoadLanguage>
				<StudioStage />
			</LoadLanguage>
		{/await}
	{:else}
		<Authenticate>
			<LoadLanguage>
				{#if stateUi.loaderAssetsReady || stateModal.modal}
					<Game />
				{/if}
			</LoadLanguage>
		</Authenticate>
	{/if}
</GlobalStyle>

<!--
	The Kilara Studio intro. Never show a Stake Engine loader or logo. hooks.server.ts writes it into
	the page to end on time by itself, onto the game's HTML loading screen (LoadingScreen), so it
	waits for nothing.
-->
{#if !studio}
	<StudioIntro />
{/if}

{@render props.children()}
