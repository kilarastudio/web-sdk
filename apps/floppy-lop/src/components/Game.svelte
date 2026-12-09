<script lang="ts">
	import { onMount } from 'svelte';
	import { dev } from '$app/env';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { App } from 'pixi-svelte';
	import { stateConfig, stateMeta, stateModal, stateUi, stateUrlDerived } from 'state-shared';

	import { UI, UiGameName, GameVersion, Modals } from 'components-ui-html';

	import { version as gameVersion } from '../../package.json';
	import { getContext } from '../game/context';
	import { betModeMeta } from '../game/betModeMeta';
	import { MAX_RENDER_RESOLUTION } from '../game/art.svelte';
	import { exposeDebug } from '../game/debug';
	import { adaptResolution } from '../game/quality';
	import EnableSound from './EnableSound.svelte';
	import EnableGameActor from './EnableGameActor.svelte';
	import ResumeBet from './ResumeBet.svelte';
	import Sound from './Sound.svelte';
	import Background from './Background.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import Board from './Board.svelte';
	import Crest from './Crest.svelte';
	import Win from './Win.svelte';
	import FreeSpinIntro from './FreeSpinIntro.svelte';
	import FreeSpinOutro from './FreeSpinOutro.svelte';
	import PayTable from './PayTable.svelte';
	import GameRules from './GameRules.svelte';

	// The game plays its math (Flop Wild) end to end. Symbols and the rabbit are final art with
	// rigs (static/assets/rig, game/rig.svelte.ts); the background is layered art with a rig for
	// the tree and the hammock.
	const context = getContext();

	stateMeta.betModeMeta = betModeMeta(stateUrlDerived.social());
	// every win is counted on the board, then lands in the HUD: the HUD does not count it again
	stateUi.winCountUp = false;

	onMount(() => {
		context.stateLayout.showLoadingScreen = true;
		if (dev) exposeDebug();
	});

	// the sharpness steps down if the device cannot hold the frame rate; watched from the first
	// press on, since loading is no measure of play
	$effect(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || context.stateLayout.showLoadingScreen) return;
		return adaptResolution(app);
	});

	// The HUD is mounted from the loading screen on (below); meanwhile Space only leaves the
	// loading screen, the spin button's Space is held off until play.
	let spacebarHeld: { jurisdiction: object; was: boolean } | undefined;
	$effect(() => {
		const jurisdiction = stateConfig.jurisdiction;
		if (context.stateLayout.showLoadingScreen) {
			if (spacebarHeld?.jurisdiction !== jurisdiction) {
				spacebarHeld = { jurisdiction, was: jurisdiction.disabledSpacebar };
				jurisdiction.disabledSpacebar = true;
			}
		} else if (spacebarHeld) {
			if (spacebarHeld.jurisdiction === jurisdiction)
				jurisdiction.disabledSpacebar = spacebarHeld.was;
			spacebarHeld = undefined;
		}
	});

	context.eventEmitter.subscribeOnMount({
		buyBonusConfirm: () => {
			stateModal.modal = { name: 'buyBonusConfirm' };
		},
	});
</script>

<!-- up to 3× so the art stays sharp on a 3× phone; 2× where the device cannot keep up (game/quality.ts) -->
<App maxResolution={MAX_RENDER_RESOLUTION} sharedTicker>
	<EnableSound />
	<EnableHotkey />
	<EnableGameActor />
	<EnablePixiExtension />

	<Background />

	{#if context.stateLayout.showLoadingScreen}
		<LoadingScreen onloaded={() => (context.stateLayout.showLoadingScreen = false)} />
	{:else}
		<ResumeBet />
		<!--
			<Sound /> is rendered after the press on the loading screen: sound may only start once
			the player has interacted with the page.
		-->
		<Sound />

		<Crest />
		<Board />

		<Win />
		<FreeSpinIntro />
		<FreeSpinOutro />
	{/if}
</App>

<!--
	The HUD is mounted from the loading screen on, hidden and inert, so the board is laid out round
	it from the first frame.
-->
<div
	class="hud"
	class:waiting={context.stateLayout.showLoadingScreen}
	inert={context.stateLayout.showLoadingScreen}
>
	<UI>
		{#snippet gameName()}
			<UiGameName name="FLOPPY LOP" />
		{/snippet}
	</UI>
</div>

<Modals>
	{#snippet payTable()}
		<PayTable />
	{/snippet}
	{#snippet gameRules()}
		<GameRules />
	{/snippet}
	{#snippet version()}
		<GameVersion version={gameVersion} />
	{/snippet}
</Modals>

<style>
	.hud.waiting {
		visibility: hidden;
	}

	/* the mode pictures are the game's flat vector art, not pixel art */
	:global(:root) {
		--ui-bonus-image-rendering: auto;
		--ui-bonus-title-scale: 0.82;
	}
</style>
