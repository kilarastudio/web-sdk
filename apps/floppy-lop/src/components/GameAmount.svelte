<script lang="ts">
	import { BitmapText, Text } from 'pixi-svelte';

	import { FONT, PALETTE } from '../game/constants';
	import { GAME_FONT, supportsGameFont } from '../game/gameFont';

	type Props = {
		text: string;
		// the height of the digits, in the parent's units
		fontSize: number;
		x?: number;
		y?: number;
	};
	const { text, fontSize, x = 0, y = 0 }: Props = $props();

	// An amount in the game's number font, centred on (x, y). Where the font lacks a character of
	// the amount (see gameFont.ts) the whole amount is drawn in the UI font, gold with an outline.
	const drawn = $derived(supportsGameFont(text));
</script>

{#if drawn}
	<BitmapText anchor={0.5} {x} {y} {text} style={{ fontFamily: GAME_FONT, fontSize }} />
{:else}
	<Text
		anchor={0.5}
		{x}
		{y}
		{text}
		style={{
			fontFamily: FONT,
			fontSize: fontSize * 0.92,
			fontWeight: '800',
			fill: PALETTE.kilau,
			stroke: { color: PALETTE.outline, width: fontSize * 0.11, join: 'round' },
		}}
	/>
{/if}
