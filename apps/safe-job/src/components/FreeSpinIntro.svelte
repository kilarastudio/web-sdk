<script lang="ts" module>
	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		| { type: 'freeSpinIntroUpdate'; totalFreeSpins: number; crew: string; scatters: number };
</script>

<script lang="ts">
	import { CanvasSizeRectangle } from 'components-layout';
	import { FadeContainer } from 'components-pixi';
	import { stateI18nDerived } from 'state-shared';
	import { waitForResolve } from 'utils-shared/wait';
	import { Container, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { FONT, GREY, TIER_NAMES } from '../game/constants';
	import { animate, cubicOut } from '../game/motion';
	import { shown } from '../game/debug';
	import PressToContinue from './PressToContinue.svelte';

	// Grey box: The Job is announced with its free spins and the crew it starts with, and waits
	// for a press.
	const context = getContext();
	const t = stateI18nDerived.translate;

	let show = $state(false);
	let freeSpins = $state(0);
	let crew = $state('');
	// the tier, by the scatters that started it
	let title = $state(TIER_NAMES[3]);
	// the title drops in, the lines under it follow
	let drop = $state(1);
	let lines = $state(1);
	const layout = $derived(context.stateGameDerived.boardLayout());
	let oncomplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => (show = true),
		freeSpinIntroHide: () => (show = false),
		freeSpinIntroUpdate: async (emitterEvent) => {
			freeSpins = emitterEvent.totalFreeSpins;
			crew = emitterEvent.crew;
			title = TIER_NAMES[emitterEvent.scatters] ?? TIER_NAMES[3];
			shown.intro = title;
			lines = 0;
			animate(360, (p) => (drop = 1.6 - 0.6 * cubicOut(p)), { timeScaled: false }).then(() =>
				animate(260, (p) => (lines = p), { timeScaled: false }),
			);
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});
</script>

<FadeContainer {show}>
	<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.75} />

	<Container x={layout.centre.x} y={layout.centre.y} scale={layout.scale}>
		<Text
			anchor={0.5}
			y={-110}
			scale={drop}
			text={title}
			style={{ fontFamily: FONT, fontSize: 100, fontWeight: '800', fill: GREY.text }}
		/>
		<Text
			anchor={0.5}
			y={10}
			alpha={lines}
			text={t('{count} FREE SPINS', { count: freeSpins })}
			style={{ fontFamily: FONT, fontSize: 56, fontWeight: '700', fill: GREY.text }}
		/>
		<Text
			anchor={0.5}
			y={90 + 14 * (1 - lines)}
			alpha={lines}
			text={crew}
			style={{
				fontFamily: FONT,
				fontSize: 40,
				fontWeight: '600',
				fill: GREY.muted,
				align: 'center',
				wordWrap: true,
				wordWrapWidth: 640,
			}}
		/>
	</Container>

	<PressToContinue onpress={() => oncomplete()} />
</FadeContainer>
