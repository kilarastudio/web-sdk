<script lang="ts">
	import type { Snippet } from 'svelte';

	import { stateUi } from 'state-shared';

	import UiLogo from './UiLogo.svelte';

	type Props = {
		gameName: Snippet;
		logo?: Snippet;
	};

	const props: Props = $props();
</script>

<!--
	the scrim: its own layer under the header, one even band across the top of the screen that
	fades out downward, so the game name, the clock and the logo all stand on the same ground
-->
<div class="ui-top-scrim"></div>

<!-- its height is published to the game as stateUi.hudInset.top -->
<header class="ui-header" bind:clientHeight={stateUi.hudInset.top}>
	<div>{@render props.gameName()}</div>
	<!-- every game shows the Kilara logo; the logo snippet only replaces it when a game passes one -->
	<div>
		{#if props.logo}
			{@render props.logo()}
		{:else}
			<UiLogo />
		{/if}
	</div>
</header>

<style lang="scss">
	.ui-header {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		justify-content: space-between;
		/* the logo sits on the game name's baseline */
		align-items: baseline;
		gap: 1rem;
		padding: 0.5em 0.9em;
		color: var(--ui-text-on-art);
		font-size: clamp(10px, 1.8vmin, 15px);
		font-weight: 600;
		letter-spacing: 0.06em;
		line-height: 1.4;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		isolation: isolate;
	}

	.ui-top-scrim {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		/* about three header heights: dark enough behind the text, gone well before the board */
		height: 7em;
		font-size: clamp(10px, 1.8vmin, 15px);
		/* eased stops, so the band has no edge the eye can find */
		background: linear-gradient(
			to bottom,
			var(--ui-scrim-top),
			color-mix(in srgb, var(--ui-scrim-top) 74%, transparent) 19%,
			color-mix(in srgb, var(--ui-scrim-top) 46%, transparent) 40%,
			color-mix(in srgb, var(--ui-scrim-top) 20%, transparent) 63%,
			color-mix(in srgb, var(--ui-scrim-top) 6%, transparent) 83%,
			transparent
		);
		pointer-events: none;
	}
</style>
