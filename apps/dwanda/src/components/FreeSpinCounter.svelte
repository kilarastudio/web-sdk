<script lang="ts" module>
	export type EmitterEventFreeSpinCounter =
		| { type: 'freeSpinCounterShow' }
		| { type: 'freeSpinCounterHide' }
		| { type: 'freeSpinCounterUpdate'; current?: number; total?: number }
		| { type: 'freeSpinCounterRetrigger'; added: number };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut } from 'svelte/easing';
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer } from 'components-pixi';
	import { stateBetDerived, stateI18nDerived } from 'state-shared';
	import { waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { FONT, GREY, TIERS } from '../game/constants';

	// Grey box: which free spin of which Duel this is, above the board's left corner under the
	// tier's name. A retrigger says what it added in the middle of the board, then the total grows.
	const context = getContext();
	const t = stateI18nDerived.translate;
	let show = $state(false);
	let current = $state(0);
	let total = $state(0);
	let added = $state(0);
	const banner = new Tween(0);
	const bump = new Tween(1);

	const board = $derived(context.stateGameDerived.boardLayout());
	const position = $derived({
		x: board.x - board.width / 2,
		y: board.y - board.height / 2 - 18,
	});

	context.eventEmitter.subscribeOnMount({
		freeSpinCounterShow: () => (show = true),
		freeSpinCounterHide: () => (show = false),
		freeSpinCounterUpdate: (emitterEvent) => {
			if (emitterEvent.current !== undefined) current = emitterEvent.current;
			if (emitterEvent.total !== undefined) total = emitterEvent.total;
		},
		freeSpinCounterRetrigger: async (emitterEvent) => {
			const speed = stateBetDerived.timeScale();
			added = emitterEvent.added;
			banner.set(0, { duration: 0 });
			await banner.set(1, { duration: 380 / speed, easing: backOut });
			bump.set(1.35, { duration: 120 / speed }).then(() => bump.set(1, { duration: 220 / speed }));
			await waitForTimeout(800 / speed);
			await banner.set(0, { duration: 200 / speed });
			added = 0;
		},
	});
</script>

<FadeContainer {show} {...position}>
	<Text
		anchor={{ x: 0, y: 1 }}
		scale={bump.current}
		text={`${TIERS[context.stateGame.tier].short}  ${Math.min(current, total)} / ${total}`}
		style={{ fontFamily: FONT, fontSize: 38, fontWeight: '700', fill: GREY.text }}
	/>
</FadeContainer>

{#if added > 0}
	<Container x={board.x} y={board.y} scale={0.5 + 0.5 * banner.current} alpha={banner.current}>
		<Text
			anchor={0.5}
			text={t('+{count} FREE SPINS', { count: added })}
			style={{
				fontFamily: FONT,
				fontSize: 92,
				fontWeight: '800',
				fill: GREY.text,
				stroke: { color: GREY.textDark, width: 12 },
			}}
		/>
	</Container>
{/if}
