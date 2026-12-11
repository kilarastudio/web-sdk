<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventFreeSpinOutro =
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| { type: 'freeSpinOutroCountUp'; amount: number; winLevelData: WinLevelData; title: string };
</script>

<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve } from 'utils-shared/wait';
	import { CanvasSizeRectangle } from 'components-layout';
	import { OnMount } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';

	import { getContext } from '../game/context';
	import { FONT, GREY } from '../game/constants';
	import { animate, cubicOut } from '../game/motion';
	import { shown } from '../game/debug';
	import PressToContinue from './PressToContinue.svelte';

	// Grey box: what the feature won, under the name of its own tier (THE JOB, INSIDE JOB, THE
	// HEIST), counted up, waiting for a press. A total that is a big win is named by its level
	// here: the free spins themselves only show small wins.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const layout = $derived(context.stateGameDerived.boardLayout());

	let show = $state(false);
	let amount = $state(0);
	let title = $state('');
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let drop = $state(1);
	let pop = $state(1);

	context.eventEmitter.subscribeOnMount({
		freeSpinOutroShow: () => (show = true),
		freeSpinOutroHide: () => (show = false),
		freeSpinOutroCountUp: async (emitterEvent) => {
			amount = emitterEvent.amount;
			title = emitterEvent.title;
			winLevelData = emitterEvent.winLevelData;
			shown.outro = bookEventAmountToCurrencyString(emitterEvent.amount);
			shown.outroTitle = emitterEvent.title;
			shown.outroLevel = emitterEvent.winLevelData.text ?? '';
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});
</script>

<FadeContainer {show}>
	{#if winLevelData}
		{@const duration = winLevelData.presentDuration}
		{@const level = winLevelData.type === 'big' ? winLevelData.text : null}
		{#key amount}
			<WinCountUpProvider {amount} {duration} oncomplete={() => {}}>
				{#snippet children({ countUpText, startCountUp, finishCountUp, countUpCompleted })}
					<OnMount
						onmount={async () => {
							animate(360, (p) => (drop = 1.5 - 0.5 * cubicOut(p)));
							await startCountUp();
							animate(260, (p) => (pop = 1 + 0.14 * Math.sin(Math.PI * p)));
						}}
					/>

					<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.75} />

					<Container x={layout.centre.x} y={layout.centre.y} scale={layout.scale}>
						<Text
							anchor={0.5}
							y={-150}
							scale={drop}
							text={title}
							style={{ fontFamily: FONT, fontSize: 76, fontWeight: '800', fill: GREY.text }}
						/>
						<Text
							anchor={0.5}
							y={-80}
							text={level ? t(level) : t('TOTAL WIN')}
							style={{ fontFamily: FONT, fontSize: 44, fontWeight: '700', fill: GREY.muted }}
						/>
						<Text
							anchor={0.5}
							y={30}
							scale={pop}
							text={countUpText}
							style={{ fontFamily: FONT, fontSize: 110, fontWeight: '800', fill: GREY.text }}
						/>
					</Container>

					<PressToContinue onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())} />
				{/snippet}
			</WinCountUpProvider>
		{/key}
	{/if}
</FadeContainer>
