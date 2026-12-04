<script lang="ts">
	import { OnPressFullScreen } from 'components-layout';
	import { OnHotkey } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';
	import { Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { FONT, PALETTE } from '../game/constants';

	type Props = {
		onpress: () => void;
		// false: a press is taken without the words being shown (skipping a win's count)
		label?: boolean;
		// true: the words stand on the board's panel, near its bottom edge (on the win scene's
		// blanket), where the HUD can never cover them
		inside?: boolean;
	};

	const props: Props = $props();
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const layout = $derived(context.stateLayoutDerived.boardLayout());
	const fontSize = $derived(Math.max(15, Math.min(24, canvas.width * 0.018)));
	// under the board, never past the screen's bottom edge
	const y = $derived(
		props.inside
			? layout.panel.y + layout.panel.height - fontSize * 2
			: Math.min(
					layout.panel.y + layout.panel.height + fontSize * 1.6,
					canvas.height - fontSize * 1.8,
				),
	);
</script>

{#if props.label ?? true}
	<Text
		anchor={0.5}
		x={canvas.width / 2}
		{y}
		text={stateI18nDerived.translate('PRESS TO CONTINUE')}
		style={{
			fontFamily: FONT,
			fontSize,
			fontWeight: '700',
			fill: PALETTE.kertas,
			letterSpacing: 2,
			stroke: { color: PALETTE.malam, width: 4, join: 'round' },
		}}
	/>
{/if}
<OnHotkey hotkey="Space" onpress={() => props.onpress()} />
<OnPressFullScreen onpress={() => props.onpress()} />
