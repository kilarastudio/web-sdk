<script lang="ts">
	import { onMount } from 'svelte';

	import EnableHotkey from 'components-shared/src/components/EnableHotkey.svelte';
	import { stateI18nDerived, stateMeta, stateModal, stateUrlDerived } from 'state-shared';

	// the files themselves, not the packages' indexes, which would bring the slot HUD along
	import GameVersion from 'components-ui-html/src/components/GameVersion.svelte';
	import Modals from 'components-ui-html/src/components/Modals.svelte';
	import UiChoiceGrid from 'components-ui-html/src/components/UiChoiceGrid.svelte';
	import UiSheetSection from 'components-ui-html/src/components/UiSheetSection.svelte';

	import { version as gameVersion } from '../../package.json';
	import { getContext } from '../game/context';
	import { betModeMeta } from '../game/betModeMeta';
	import EnableGameActor from './EnableGameActor.svelte';
	import ResumeBet from './ResumeBet.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import KenoTable from './KenoTable.svelte';
	import ScenePixi from './ScenePixi.svelte';
	import PayTable from './PayTable.svelte';
	import GameRules from './GameRules.svelte';

	// The whole game is HTML and SVG drawn by code, over an illustrated scene of the deep sea
	// (ScenePixi.svelte, a canvas); its sounds are a synth and a few recordings (game/sound.ts).
	const context = getContext();

	stateMeta.betModeMeta = betModeMeta(stateUrlDerived.social());

	onMount(() => {
		context.stateLayout.showLoadingScreen = true;
		// the painted stone the game's sheets and the menus stand on: set here, so the path stays
		// relative to the page wherever the game is served from
		document.documentElement.style.setProperty('--kc-panel', "url('./assets/ui/panel.webp')");
	});

	// Autoplay, as keno players know it: the numbers of each round (the same set, or a fresh
	// Random Pick each time) and a stop on profit beside the shell's limits. The limits also hold
	// in Unbroken Chain and Golden Chain, counted in what their rounds really cost, and autoplay
	// waits until the board holds a set the level plays.
	const t = stateI18nDerived.translate;
	const AUTO_NUMBERS = ['same', 'random'] as const;
	const autoNumbersLabel = (option: (typeof AUTO_NUMBERS)[number]) =>
		option === 'same' ? t('Same numbers') : t('New Random Pick');
	const autoplayBlocked = $derived(
		context.stateGameDerived.ready()
			? ''
			: t('Numbers still to pick: {count}', {
					count: Math.max(1, context.stateGameDerived.missing()),
				}),
	);

	// the shell's mode scene (its feature button lists the Chain modes) asks the game to open the
	// confirmation of the card that was chosen
	context.eventEmitter.subscribeOnMount({
		buyBonusConfirm: () => {
			stateModal.modal = { name: 'buyBonusConfirm' };
		},
	});
</script>

<EnableHotkey />
<EnableGameActor />

<ScenePixi />

{#if context.stateLayout.showLoadingScreen}
	<LoadingScreen onloaded={() => (context.stateLayout.showLoadingScreen = false)} />
{:else}
	<ResumeBet />
	<KenoTable />
{/if}

{#snippet autoNumbers()}
	<UiSheetSection label={t('NUMBERS EACH ROUND')}>
		<UiChoiceGrid
			data-test="auto-numbers"
			value={context.stateGame.autoNumbers}
			options={AUTO_NUMBERS}
			format={autoNumbersLabel}
			min={130}
			onchange={(value) => {
				context.stateGame.autoNumbers = value;
				context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
			}}
		/>
	</UiSheetSection>
{/snippet}

<Modals
	gameRulesSize="large"
	autoplay={{
		extra: autoNumbers,
		profitLimit: true,
		limitsInModes: true,
		blocked: autoplayBlocked,
	}}
>
	{#snippet payTable()}
		<PayTable />
	{/snippet}
	{#snippet gameRules()}
		<GameRules />
	{/snippet}
	{#snippet version()}
		<GameVersion version={gameVersion} />
	{/snippet}
	{#snippet replayNote()}
		<!-- the RGS never receives the player's numbers, so a replay plays the book's own board -->
		{t(
			'The numbers on the board can differ from the ones picked in the original round: the round does not keep them. The number of picks, the mode, the hits, their order, the lucky balls and the win are the same.',
		)}
	{/snippet}
</Modals>

<style>
	/* the bonus modes' names are long (UNBROKEN CHAIN): smaller on their cards, so each keeps to one line */
	/* the menus, the bonus cards and the dialogs are made of the same stone and brass as the game */
	:global(.ui-sheet .panel),
	:global(.bonus-scene .card),
	:global(.error-modal .panel),
	:global(.menu-card) {
		background-image:
			linear-gradient(180deg, rgba(40, 84, 128, 0.3), rgba(6, 24, 44, 0.55) 30%), var(--kc-panel);
		background-size:
			auto,
			340px auto;
		box-shadow:
			inset 0 0 0 2px rgba(196, 150, 70, 0.75),
			inset 0 0 0 4px rgba(20, 10, 0, 0.35),
			0 18px 40px rgba(0, 6, 16, 0.55);
	}

	:global(html:root) {
		/* the menus, sheets and the bonus screen stand in the game's own water and brass, not the
		   shell's near black and sky blue (Engine's reviewers, 2026-11-28: the menus read as another
		   system): dark sea for surfaces, gold for a mode switched on, the HUD's pale blue for quiet text */
		--ui-surface: rgba(6, 24, 44, 0.93);
		--ui-surface-hover: rgba(12, 38, 66, 0.95);
		--ui-surface-raised: rgba(10, 32, 56, 0.98);
		--ui-field: rgba(120, 180, 230, 0.1);
		--ui-scrim: rgba(2, 10, 22, 0.62);
		--ui-scene-scrim-mid: rgba(3, 16, 32, 0.66);
		--ui-scene-scrim-edge: rgba(2, 10, 22, 0.9);
		--ui-text-muted: #a4bdd6;
		--ui-accent: #ffc93c;
		--ui-accent-contrast: #2e2100;
		--ui-activate: #ffc93c;
		--ui-activate-hover: #ffd96b;
		--ui-activate-contrast: #2e2100;
		--ui-bonus-title-scale: 0.74;
		--ui-bonus-title-wrap: nowrap;
		/* the menus' buttons in the game's colours, not the shell's white: the main action is the
		   Play button's green, a chosen option the board's violet for a picked number */
		--ui-primary: #2fdc6f;
		--ui-primary-hover: #55e88b;
		--ui-primary-active: #17964a;
		--ui-primary-ink: #052412;
		--ui-chosen: #9b87ff;
		--ui-chosen-ink: #150c40;
		/* the bonus emblems are painted, not pixel art */
		--ui-bonus-image-rendering: auto;
		/* the paytable and the info: larger where the screen has room (user, 2026-11-27) */
		--ui-sheet-large: 1080px;
		--ui-sheet-max-height: 920px;
		/* soft corners for the menus, sheets and the bonus screen, which stand outside the HUD (its
		   own, in its unit, are in KenoTable); the shared shell stays square for the other games */
		--rad-s: 4px;
		--rad: 8px;
		--rad-l: 14px;
		--ui-radius: var(--rad);
		--ui-radius-large: var(--rad-l);
	}
</style>
