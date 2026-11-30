<script lang="ts">
	import { type Snippet } from 'svelte';
	import GlobalStyle from 'components-ui-html/src/components/GlobalStyle.svelte';
	import StudioIntro from 'components-ui-html/src/components/StudioIntro.svelte';
	import Authenticate from 'components-shared/src/components/Authenticate.svelte';
	import Game from '../components/Game.svelte';
	import LoadLanguage from '../components/LoadLanguage.svelte';
	import { setContext } from '../game/context';
	import { loadLanguage } from '../i18n/language';

	type Props = { children: Snippet };

	const props: Props = $props();

	setContext();
	// asked for now, while the player is authenticated, not after
	loadLanguage();
</script>

<GlobalStyle>
	<Authenticate>
		<LoadLanguage>
			<Game />
		</LoadLanguage>
	</Authenticate>
</GlobalStyle>

<!--
	The Kilara Studio intro. hooks.server.ts writes it into the page to end on time by itself, onto
	the game's HTML loading screen (LoadingScreen), so it waits for nothing.
-->
<StudioIntro />

{@render props.children()}
