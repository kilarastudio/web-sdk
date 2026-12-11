<script lang="ts" module>
	export type EmitterEventFreeSpinCounter =
		| { type: 'freeSpinCounterShow' }
		| { type: 'freeSpinCounterHide' }
		| { type: 'freeSpinCounterUpdate'; current?: number; total?: number }
		| { type: 'freeSpinCounterRetrigger'; added: number };
</script>

<script lang="ts">
	import { Text } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';
	import { stateBetDerived, stateI18nDerived } from 'state-shared';
	import { waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { FONT, GREY } from '../game/constants';
	import { animate } from '../game/motion';

	// Grey box: which free spin this is: above the board's left corner on a tall screen, at the
	// top of the margin right of the board on a wide one. A retrigger shows what it added for a
	// moment, swelling.
	const context = getContext();
	let show = $state(false);
	let current = $state(0);
	let total = $state(0);
	let added = $state(0);
	let swell = $state(1);
	const layout = $derived(context.stateGameDerived.boardLayout());
	const position = $derived(
		layout.stacked
			? { x: layout.notes.x, y: layout.notes.y - 12 * layout.scale }
			: { x: layout.notes.x, y: layout.notes.y + 34 * layout.scale },
	);

	context.eventEmitter.subscribeOnMount({
		freeSpinCounterShow: () => (show = true),
		freeSpinCounterHide: () => (show = false),
		freeSpinCounterUpdate: (emitterEvent) => {
			if (emitterEvent.current !== undefined) current = emitterEvent.current;
			if (emitterEvent.total !== undefined) total = emitterEvent.total;
		},
		freeSpinCounterRetrigger: async (emitterEvent) => {
			added = emitterEvent.added;
			animate(360, (p) => (swell = 1 + 0.25 * Math.sin(Math.PI * p)));
			await waitForTimeout(900 / stateBetDerived.timeScale());
			added = 0;
		},
	});
</script>

<FadeContainer {show} {...position} scale={layout.scale * swell}>
	<Text
		anchor={{ x: 0, y: 1 }}
		text={current
			? `${stateI18nDerived.translate('FREE SPIN')} ${current} / ${total}${added ? `  +${added}` : ''}`
			: stateI18nDerived.translate('{count} FREE SPINS', { count: total })}
		style={{ fontFamily: FONT, fontSize: 32, fontWeight: '700', fill: GREY.text }}
	/>
</FadeContainer>
