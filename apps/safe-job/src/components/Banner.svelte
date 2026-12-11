<script lang="ts" module>
	export type EmitterEventBanner = { type: 'bannerShow'; text: string; hold?: number };
</script>

<script lang="ts">
	import { Text } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';
	import { stateBetDerived } from 'state-shared';
	import { waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { FONT, GREY } from '../game/constants';

	// Grey box: what the crew just did, in words. On a tall screen above the board's right
	// corner; on a wide one in the margin right of the board, under the free spin counter.
	const context = getContext();
	let text = $state('');
	let show = $state(false);
	const layout = $derived(context.stateGameDerived.boardLayout());
	const position = $derived(
		layout.stacked
			? { x: layout.notes.x + layout.notes.width, y: layout.notes.y - 12 * layout.scale }
			: { x: layout.notes.x, y: layout.notes.y + 70 * layout.scale },
	);

	context.eventEmitter.subscribeOnMount({
		bannerShow: async (emitterEvent) => {
			text = emitterEvent.text;
			show = true;
			await waitForTimeout((emitterEvent.hold ?? 700) / stateBetDerived.timeScale());
			show = false;
		},
	});
</script>

<FadeContainer {show} {...position} scale={layout.scale}>
	<Text
		anchor={layout.stacked ? { x: 1, y: 1 } : { x: 0, y: 0 }}
		{text}
		style={{
			fontFamily: FONT,
			fontSize: 28,
			fontWeight: '800',
			fill: GREY.text,
			wordWrap: !layout.stacked,
			wordWrapWidth: Math.max(120, layout.notes.width / layout.scale),
		}}
	/>
</FadeContainer>
