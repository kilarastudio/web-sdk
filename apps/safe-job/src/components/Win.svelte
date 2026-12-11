<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventWin =
		| { type: 'winShow' }
		| { type: 'winHide' }
		| { type: 'winUpdate'; amount: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { CanvasSizeRectangle } from 'components-layout';
	import { OnMount } from 'components-shared';
	import { stateBetDerived, stateI18nDerived } from 'state-shared';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';

	import PressToContinue from './PressToContinue.svelte';
	import { FONT, GREY } from '../game/constants';
	import { getContext } from '../game/context';
	import { animate, cubicOut } from '../game/motion';
	import { shown } from '../game/debug';

	// Grey box: a spin's win counts up over the board. A big win darkens the screen, names its
	// level (it drops in, and swells once more when the count arrives) and waits for the count to
	// finish; a press skips the count.
	const context = getContext();
	const layout = $derived(context.stateGameDerived.boardLayout());

	let show = $state(false);
	let amount = $state(0);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let pop = $state(1);
	let title = $state(1);

	context.eventEmitter.subscribeOnMount({
		winShow: () => (show = true),
		winHide: () => (show = false),
		winUpdate: async (emitterEvent) => {
			amount = emitterEvent.amount;
			winLevelData = emitterEvent.winLevelData;
			shown.win = bookEventAmountToCurrencyString(emitterEvent.amount);
			shown.winLevel = emitterEvent.winLevelData.text ?? '';
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});
</script>

<FadeContainer {show} duration={140}>
	{#if winLevelData}
		{@const isBigWin = winLevelData.type === 'big'}
		{@const duration = winLevelData.presentDuration / stateBetDerived.timeScale()}
		{#key amount}
			<WinCountUpProvider {amount} {duration} oncomplete={() => {}}>
				{#snippet children({ countUpText, startCountUp, finishCountUp, countUpCompleted })}
					{#if isBigWin}
						<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.6} />
					{/if}

					<OnMount
						onmount={async () => {
							animate(260, (p) => (pop = 0.7 + 0.3 * cubicOut(p)));
							if (isBigWin) animate(360, (p) => (title = 1.6 - 0.6 * cubicOut(p)));
							await startCountUp();
							// the amount has arrived: one more swell
							animate(240, (p) => (pop = 1 + 0.12 * Math.sin(Math.PI * p)));
							await waitForTimeout((isBigWin ? 900 : 220) / stateBetDerived.timeScale());
							oncomplete();
						}}
					/>

					<Container x={layout.centre.x} y={layout.centre.y} scale={layout.scale}>
						{#if isBigWin && winLevelData?.text}
							<Text
								anchor={0.5}
								y={-110}
								scale={title}
								text={stateI18nDerived.translate(winLevelData.text)}
								style={{
									fontFamily: FONT,
									fontSize: 64,
									fontWeight: '800',
									fill: GREY.text,
									stroke: { color: GREY.textDark, width: 8 },
								}}
							/>
						{/if}
						<Text
							anchor={0.5}
							scale={pop}
							text={countUpText}
							style={{
								fontFamily: FONT,
								fontSize: isBigWin ? 110 : 84,
								fontWeight: '800',
								fill: GREY.text,
								stroke: { color: GREY.textDark, width: 10 },
							}}
						/>
					</Container>

					<PressToContinue
						label={false}
						onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())}
					/>
				{/snippet}
			</WinCountUpProvider>
		{/key}
	{/if}
</FadeContainer>
