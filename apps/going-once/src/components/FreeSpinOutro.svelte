<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventFreeSpinOutro =
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| { type: 'freeSpinOutroCountUp'; amount: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { OnMount } from 'components-shared';
	import { stateBetDerived, stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { FONT, GREY } from '../game/constants';
	import PressToContinue from './PressToContinue.svelte';

	// Grey box: what the Auction won, counted up. It goes on by itself a moment after the count
	// ends; a press ends the count, a second press goes on at once.
	const context = getContext();

	const HOLD = 1600;
	const COUNT_MAX = 6000;

	let show = $state(false);
	let amount = $state(0);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		freeSpinOutroShow: () => (show = true),
		freeSpinOutroHide: () => (show = false),
		freeSpinOutroCountUp: async (emitterEvent) => {
			amount = emitterEvent.amount;
			winLevelData = emitterEvent.winLevelData;
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});
</script>

<FadeContainer {show}>
	{#if winLevelData}
		<!-- the hammer has already shown the sum: the count is kept short -->
		{@const duration =
			Math.min(winLevelData.presentDuration, COUNT_MAX) / stateBetDerived.timeScale()}
		{@const levelText = winLevelData.text}
		<WinCountUpProvider
			{amount}
			{duration}
			oncomplete={async () => {
				await waitForTimeout(HOLD / stateBetDerived.timeScale());
				oncomplete();
			}}
		>
			{#snippet children({ countUpText, startCountUp, finishCountUp, countUpCompleted })}
				<OnMount onmount={() => startCountUp()} />

				<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.92} />

				<MainContainer>
					<Container
						x={context.stateGameDerived.boardLayout().x}
						y={context.stateGameDerived.boardLayout().y}
					>
						{#if levelText}
							<!-- a big win is named by its level, above what the Auction won -->
							<Text
								anchor={0.5}
								y={-200}
								text={stateI18nDerived.translate(levelText)}
								style={{ fontFamily: FONT, fontSize: 84, fontWeight: '800', fill: GREY.text }}
							/>
						{/if}
						<Text
							anchor={0.5}
							y={-110}
							text={stateI18nDerived.translate('THE AUCTION WON')}
							style={{ fontFamily: FONT, fontSize: 56, fontWeight: '800', fill: GREY.muted }}
						/>
						<Text
							anchor={0.5}
							y={10}
							text={countUpText}
							style={{ fontFamily: FONT, fontSize: 130, fontWeight: '800', fill: GREY.text }}
						/>
					</Container>
				</MainContainer>

				<PressToContinue onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())} />
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
