<!--
	The HUD's layer and tokens, without a HUD in it: HTML on top of the game, below the modals. UI
	puts the slot HUD in it; a game with a HUD of its own imports this file alone, so the slot HUD
	stays out of its bundle.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	import { zIndex } from 'constants-shared/zIndex';

	import './font.css';

	type Props = { children: Snippet };

	const props: Props = $props();
</script>

<div class="ui" style:z-index={zIndex.ui}>
	{@render props.children()}
</div>

<style lang="scss">
	.ui {
		/*
			Kilara HUD tokens (direction A), the same in every game. Clean, app-like: flat surfaces
			without borders, one shadow level, and Kilau reserved for the Kilau dot (logo, spin icon,
			buy bonus), wins and active toggles; the spin button itself stays neutral. Palette: Kilau
			#9b87ff (violet, the brand), Emas #ffc53d (wins only), Malam #0e1014, Arang #1a1d24, Kertas #f3f4f6, Kabut #8a92a0, Langit #7ab8ff; the
			other values are derived from them. The HUD's own surfaces are Malam, a near black without
			Arang's blue cast, so they sit on warm and cool game art alike: see-through on the small
			buttons, nearly solid under the spin, buy bonus and dock.
		*/
		--ui-accent: #b5a4ff;
		--ui-accent-deep: #6b4eff;
		--ui-accent-hover: #c3b5ff;
		--ui-win: #b5a4ff;
		--ui-accent-contrast: #ffffff;
		--ui-activate: #7ab8ff;
		--ui-activate-contrast: #0e1014;
		--ui-outline: #0e1014;
		--ui-text: #ffffff;
		--ui-text-muted: #c2c8d4;
		--ui-text-disabled: rgba(194, 200, 212, 0.45);
		--ui-surface: rgba(14, 16, 20, 0.86);
		--ui-surface-raised: rgba(24, 26, 32, 0.96);
		--ui-bet-field: rgba(8, 10, 14, 0.92);
		--ui-field: rgba(255, 255, 255, 0.1);
		--ui-button-bg: var(--ui-surface);
		--ui-spin-bg: #ffffff;
		--ui-spin-hover-bg: #f3f1ff;
		--ui-circle-bg: #ffffff;
		--ui-circle-hover-bg: #f3f1ff;
		--ui-circle-icon: #0e1014;
		--ui-disabled-bg: rgba(255, 255, 255, 0.14);
		--ui-scrim: rgba(14, 16, 20, 0.55);
		/* two layers: a tight contact shadow gives a thing weight, the wide one lifts it off the art */
		--ui-shadow-contact: 0 2px 4px rgba(14, 16, 20, 0.55);
		--ui-shadow-ambient: 0 12px 28px rgba(14, 16, 20, 0.4);
		--ui-shadow: var(--ui-shadow-contact), var(--ui-shadow-ambient);
		--ui-text-shadow: 0 2px 8px rgba(14, 16, 20, 0.65);
		--ui-text-on-art: #ffffff;
		--ui-text-shadow-on-art: 0 1px 2px rgba(14, 16, 20, 0.9), 0 2px 10px rgba(14, 16, 20, 0.7);
		--ui-scrim-edge: rgba(14, 16, 20, 0.88);
		--ui-scrim-mid: rgba(14, 16, 20, 0.58);
		--ui-scrim-top: rgba(14, 16, 20, 0.52);

		/* proportional rounded corners in stage px so every screen size (400×225 to 4K) keeps the same shape */
		--ui-radius: 16px;

		position: fixed;
		inset: 0;
		overflow: hidden;
		color: var(--ui-text);
		font-family: var(--font-family);
		pointer-events: none;
		-webkit-tap-highlight-color: transparent;
	}
</style>
