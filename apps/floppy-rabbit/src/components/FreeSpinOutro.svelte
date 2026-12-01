<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventFreeSpinOutro =
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| { type: 'freeSpinOutroCountUp'; amount: number; bet: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve } from 'utils-shared/wait';
	import { CanvasSizeRectangle } from 'components-layout';
	import { OnMount } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { FONT, PALETTE } from '../game/constants';
	import { FEATURE } from '../game/betModeMeta';
	import { winClimb } from '../game/winLevelMap';
	import PressToContinue from './PressToContinue.svelte';

	// What Flop Time won, counted up over the darkened meadow (a big total names its level), then
	// a press back to midday; during autoplay it goes on by itself.
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.boardLayout());
	const AUTO_CONTINUE = 2500;

	let show = $state(false);
	let amount = $state(0);
	let bet = $state(100);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		freeSpinOutroShow: () => (show = true),
		freeSpinOutroHide: () => (show = false),
		freeSpinOutroCountUp: async (emitterEvent) => {
			amount = emitterEvent.amount;
			bet = emitterEvent.bet;
			winLevelData = emitterEvent.winLevelData;
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});

	const style = (fontSize: number, fill: number) => ({
		fontFamily: FONT,
		fontSize,
		fontWeight: '800' as const,
		fill,
		stroke: { color: PALETTE.outline, width: fontSize * 0.1, join: 'round' as const },
	});
</script>

<FadeContainer {show}>
	{#if winLevelData}
		{@const isBigWin = winLevelData.type === 'big'}
		{@const climb = winClimb({ amount, bet, level: winLevelData })}
		<WinCountUpProvider
			{amount}
			duration={isBigWin ? climb.duration : Math.max(1200, winLevelData.presentDuration)}
			easing={isBigWin ? climb.easing : undefined}
			oncomplete={() => {}}
		>
			{#snippet children({ countUpText, countUpAmount, startCountUp, finishCountUp, countUpCompleted })}
				{@const level = climb.levelAt({ shown: countUpAmount, completed: countUpCompleted })}
				<OnMount
					onmount={async () => {
						await startCountUp();
						if (context.stateXstateDerived.isAutoBetting()) setTimeout(oncomplete, AUTO_CONTINUE);
					}}
				/>

				<CanvasSizeRectangle backgroundColor={PALETTE.malam} backgroundAlpha={0.7} />

				<Container x={layout.centre.x} y={layout.centre.y} scale={layout.scale}>
					<Text
						anchor={0.5}
						y={-170}
						text={stateI18nDerived.translate('{feature} WON', { feature: FEATURE.toUpperCase() })}
						style={style(96, PALETTE.kertas)}
					/>
					<Text anchor={0.5} y={10} text={countUpText} style={style(170, PALETTE.kilau)} />
					{#if isBigWin}
						<Text
							anchor={0.5}
							y={180}
							text={stateI18nDerived.translate(level.text)}
							style={style(84, PALETTE.kertas)}
						/>
					{/if}
				</Container>

				<PressToContinue onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())} />
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
