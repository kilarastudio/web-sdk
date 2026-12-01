<script lang="ts" module>
	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		| { type: 'freeSpinIntroUpdate'; totalFreeSpins: number; rabbits: number; fluffle: number };
</script>

<script lang="ts">
	import { CanvasSizeRectangle } from 'components-layout';
	import { FadeContainer } from 'components-pixi';
	import { stateI18nDerived } from 'state-shared';
	import { waitForResolve } from 'utils-shared/wait';
	import { Container, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { FONT, PALETTE } from '../game/constants';
	import { FEATURE, FLUFFLE } from '../game/betModeMeta';
	import PressToContinue from './PressToContinue.svelte';

	// Flop Time is announced over the darkened meadow: its free spins, how many rabbits the
	// pillows bring asleep, and the Fluffle they start with. It waits for a press; during autoplay
	// it goes on by itself.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const layout = $derived(context.stateLayoutDerived.boardLayout());
	const AUTO_CONTINUE = 2500;

	let show = $state(false);
	let freeSpins = $state(0);
	let rabbits = $state(1);
	let fluffle = $state(1);
	let oncomplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => (show = true),
		freeSpinIntroHide: () => (show = false),
		freeSpinIntroUpdate: async (emitterEvent) => {
			freeSpins = emitterEvent.totalFreeSpins;
			rabbits = emitterEvent.rabbits;
			fluffle = emitterEvent.fluffle;
			await waitForResolve((resolve) => {
				oncomplete = resolve;
				if (context.stateXstateDerived.isAutoBetting()) setTimeout(resolve, AUTO_CONTINUE);
			});
		},
	});

	const sleepers = $derived(
		rabbits === 1 ? t('ONE RABBIT ASLEEP') : t('{count} RABBITS ASLEEP', { count: rabbits }),
	);
	const style = (fontSize: number, fill: number, weight: '700' | '800' = '800') => ({
		fontFamily: FONT,
		fontSize,
		fontWeight: weight,
		fill,
		align: 'center' as const,
		stroke: { color: PALETTE.outline, width: fontSize * 0.1, join: 'round' as const },
	});
</script>

<FadeContainer {show}>
	<CanvasSizeRectangle backgroundColor={PALETTE.malam} backgroundAlpha={0.7} />

	<Container x={layout.centre.x} y={layout.centre.y} scale={layout.scale}>
		<Text anchor={0.5} y={-190} text={FEATURE.toUpperCase()} style={style(150, PALETTE.kertas)} />
		<Text
			anchor={0.5}
			y={-20}
			text={t('{count} FREE SPINS', { count: freeSpins })}
			style={style(96, PALETTE.kertas)}
		/>
		<Text anchor={0.5} y={110} text={sleepers} style={style(64, PALETTE.kertas, '700')} />
		<Text
			anchor={0.5}
			y={220}
			text={`${FLUFFLE.toUpperCase()} ×${fluffle}`}
			style={style(84, PALETTE.kilau)}
		/>
	</Container>

	<PressToContinue onpress={() => oncomplete()} />
</FadeContainer>
