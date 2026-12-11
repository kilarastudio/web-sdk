<script lang="ts" module>
	import type { Tier } from '../game/constants';

	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		| {
				type: 'freeSpinIntroUpdate';
				tier: Tier;
				scatters: number;
				totalFreeSpins: number;
				clashCells: number;
				clashMin: number;
				clashMax: number;
		  };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut, cubicOut } from 'svelte/easing';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { FadeContainer } from 'components-pixi';
	import { stateI18nDerived } from 'state-shared';
	import { waitForResolve } from 'utils-shared/wait';
	import { Container, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { FONT, GREY, TIERS, SIDE_COLOR } from '../game/constants';
	import PressToContinue from './PressToContinue.svelte';

	// Grey box: the Duel is announced by its tier's own name, with the scatters that started it,
	// its free spins and the territory it starts on. The name lands first, the lines follow one by
	// one; then it waits for a press (autoplay goes on by itself).
	const context = getContext();
	const t = stateI18nDerived.translate;
	const AUTO_CONTINUE = 4500;

	let show = $state(false);
	let tier = $state<Tier>('duel');
	let scatters = $state(3);
	let freeSpins = $state(0);
	let clashCells = $state(0);
	let clashMin = $state(0);
	let clashMax = $state(0);
	let oncomplete = $state(() => {});

	const title = new Tween(0);
	const lines = new Tween(0);

	const startsOn = $derived(
		tier === 'eclipse'
			? t(
					'THE BOARD STARTS SPLIT:\nPHOENIX LEFT, DRAGON RIGHT,\nA FRONT LINE OF {count} CLASH CELLS, ×{min} TO ×{max}',
					{ count: clashCells, min: clashMin, max: clashMax },
				)
			: tier === 'blaze'
				? t('STARTS WITH\n{count} CLASH CELLS AT ×{value}', { count: clashCells, value: clashMax })
				: t('STARTS ON AN EMPTY TERRITORY.\nIT STAYS FOR THE WHOLE DUEL'),
	);

	const accent = $derived(
		tier === 'eclipse' ? GREY.text : tier === 'blaze' ? SIDE_COLOR.phoenix : GREY.text,
	);

	context.eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => (show = true),
		freeSpinIntroHide: () => (show = false),
		freeSpinIntroUpdate: async (emitterEvent) => {
			tier = emitterEvent.tier;
			scatters = emitterEvent.scatters;
			freeSpins = emitterEvent.totalFreeSpins;
			clashCells = emitterEvent.clashCells;
			clashMin = emitterEvent.clashMin;
			clashMax = emitterEvent.clashMax;
			title.set(0, { duration: 0 });
			lines.set(0, { duration: 0 });
			title.set(1, { duration: 520, easing: backOut });
			lines.set(1, { duration: 900, delay: 320, easing: cubicOut });
			let autoTimer: ReturnType<typeof setTimeout> | undefined;
			await waitForResolve((resolve) => {
				oncomplete = resolve;
				if (context.stateXstateDerived.isAutoBetting())
					autoTimer = setTimeout(resolve, AUTO_CONTINUE);
			});
			if (autoTimer !== undefined) clearTimeout(autoTimer);
		},
	});

	// each line comes in a little after the one before
	const line = (index: number) => {
		const along = Math.min(1, Math.max(0, lines.current * 3 - index * 0.8));

		return { alpha: along, offset: (1 - along) * 24 };
	};
</script>

<FadeContainer {show}>
	<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.8} />

	<MainContainer>
		<Container
			x={context.stateGameDerived.boardLayout().x}
			y={context.stateGameDerived.boardLayout().y}
		>
			<Text
				anchor={0.5}
				y={-190 + line(0).offset}
				alpha={line(0).alpha}
				text={t('{count} SCATTERS', { count: scatters })}
				style={{ fontFamily: FONT, fontSize: 40, fontWeight: '700', fill: GREY.muted }}
			/>
			<Text
				anchor={0.5}
				y={-105}
				scale={0.4 + 0.6 * title.current}
				alpha={Math.min(1, title.current * 2)}
				text={TIERS[tier].name}
				style={{ fontFamily: FONT, fontSize: 118, fontWeight: '800', fill: accent }}
			/>
			<Text
				anchor={0.5}
				y={10 + line(1).offset}
				alpha={line(1).alpha}
				text={t('{count} FREE SPINS', { count: freeSpins })}
				style={{ fontFamily: FONT, fontSize: 56, fontWeight: '700', fill: GREY.text }}
			/>
			<!-- wraps to the board's width so it fits a phone -->
			<Text
				anchor={{ x: 0.5, y: 0 }}
				y={66 + line(2).offset}
				alpha={line(2).alpha}
				text={startsOn}
				style={{
					fontFamily: FONT,
					fontSize: 36,
					fontWeight: '600',
					fill: GREY.muted,
					align: 'center',
					wordWrap: true,
					wordWrapWidth: context.stateGameDerived.boardLayout().width * 0.94,
				}}
			/>
		</Container>
	</MainContainer>

	<PressToContinue onpress={() => oncomplete()} />
</FadeContainer>
