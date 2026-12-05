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
		--ui-accent: #9b87ff;
		--ui-accent-hover: #a898ff;
		--ui-win: #ffc53d;
		--ui-accent-contrast: #0e1014;
		--ui-activate: #7ab8ff;
		--ui-activate-contrast: #0e1014;
		--ui-text: #f3f4f6;
		--ui-text-muted: #8a92a0;
		--ui-text-disabled: rgba(138, 146, 160, 0.5);
		--ui-surface: rgba(14, 16, 20, 0.84);
		--ui-surface-raised: rgba(30, 32, 37, 0.97);
		/*
			The dock is clear frosted glass: a thin Malam over the game's art, blurred so the art
			comes through as its colour and never as its lines. The backdrop is dimmed (brightness)
			rather than covered, which keeps the glass clear and the white text readable on bright
			art; without the dimming, more saturation turns bright art muddy (green grass went olive
			at 160%). Where the browser cannot blur, the dock falls back to --ui-surface.
		*/
		--ui-surface-glass: rgba(14, 16, 20, 0.48);
		--ui-glass-filter: blur(20px) saturate(135%) brightness(0.85);
		/* under the glass's edge pixel: about as dark as the glass looks on art (see UiBar) */
		--ui-glass-edge: rgba(14, 16, 20, 0.55);
		--ui-field: rgba(243, 244, 246, 0.07);
		--ui-button-bg: var(--ui-surface);
		/*
			The spin's body: solid, so the game's art never shows through the one primary action,
			and a dark neutral grey rather than black, a step up from Malam.
		*/
		--ui-spin-bg: #23262c;
		--ui-spin-hover-bg: #2d3037;
		--ui-disabled-bg: rgba(243, 244, 246, 0.12);
		--ui-scrim: rgba(14, 16, 20, 0.5);
		/* two layers: a tight contact shadow gives a thing weight, the wide one lifts it off the art */
		--ui-shadow-contact: 0 2px 3px rgba(14, 16, 20, 0.45);
		--ui-shadow-ambient: 0 14px 34px rgba(14, 16, 20, 0.36);
		--ui-shadow: var(--ui-shadow-contact), var(--ui-shadow-ambient);
		--ui-text-shadow: 0 2px 8px rgba(14, 16, 20, 0.65);
		/*
			Text that sits straight on the game's art (the header, and the labels of the layouts
			without a dock) has to read on any picture, bright or dark. It stands on a scrim, a fade
			to Malam from the screen's edge, and that scrim carries the contrast: the text is nearly
			Kertas and has no shadow of its own. Only text above the scrim (the win line of the
			upright phone) keeps a tight dark edge.
		*/
		--ui-text-on-art: #e6e9ee;
		--ui-text-shadow-on-art: 0 1px 2px rgba(14, 16, 20, 0.9), 0 2px 10px rgba(14, 16, 20, 0.7);
		--ui-scrim-edge: rgba(14, 16, 20, 0.86);
		--ui-scrim-mid: rgba(14, 16, 20, 0.55);
		--ui-scrim-top: rgba(14, 16, 20, 0.52);

		/*
			Corners: 2px on screen, on every control and surface. Still square to the eye, but the
			edge is clean where a hard corner would look ragged once the stage is scaled.
		*/
		--ui-corner: 2px;

		position: fixed;
		inset: 0;
		overflow: hidden;
		color: var(--ui-text);
		font-family: var(--font-family);
		pointer-events: none;
		-webkit-tap-highlight-color: transparent;
	}
</style>
