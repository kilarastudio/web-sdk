<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';
	import type { Tier } from '../game/constants';

	export type EmitterEventFreeSpinOutro =
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| { type: 'freeSpinOutroCountUp'; tier: Tier; amount: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut } from 'svelte/easing';
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve } from 'utils-shared/wait';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { OnMount } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { FONT, GREY, TIERS } from '../game/constants';
	import PressToContinue from './PressToContinue.svelte';

	// Grey box: the Duel's end, under its tier's own name: what it won in all, counted up (a big
	// win names its level), waiting for a press. Autoplay goes on by itself once the count is done.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const AUTO_CONTINUE = 3000;

	let show = $state(false);
	let tier = $state<Tier>('duel');
	let amount = $state(0);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let run = $state(0);
	const title = new Tween(0);

	context.eventEmitter.subscribeOnMount({
		freeSpinOutroShow: () => (show = true),
		freeSpinOutroHide: () => (show = false),
		freeSpinOutroCountUp: async (emitterEvent) => {
			tier = emitterEvent.tier;
			amount = emitterEvent.amount;
			winLevelData = emitterEvent.winLevelData;
			run++;
			title.set(0, { duration: 0 });
			title.set(1, { duration: 480, easing: backOut });
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});

	const counted = () => {
		if (context.stateXstateDerived.isAutoBetting()) setTimeout(() => oncomplete(), AUTO_CONTINUE);
	};
</script>

<FadeContainer {show}>
	{#if winLevelData}
		{#key run}
			{@const duration = winLevelData.presentDuration}
			<WinCountUpProvider {amount} {duration} oncomplete={counted}>
				{#snippet children({ countUpText, startCountUp, finishCountUp, countUpCompleted })}
					<OnMount onmount={() => startCountUp()} />

					<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.8} />

					<MainContainer>
						<Container
							x={context.stateGameDerived.boardLayout().x}
							y={context.stateGameDerived.boardLayout().y}
						>
							<Text
								anchor={0.5}
								y={-170}
								scale={0.5 + 0.5 * title.current}
								alpha={Math.min(1, title.current * 2)}
								text={t('{tier} COMPLETE', { tier: TIERS[tier].name })}
								style={{ fontFamily: FONT, fontSize: 72, fontWeight: '800', fill: GREY.text }}
							/>
							<Text
								anchor={0.5}
								y={-85}
								text={winLevelData?.text ?? t('TOTAL WIN')}
								style={{ fontFamily: FONT, fontSize: 44, fontWeight: '700', fill: GREY.muted }}
							/>
							<Text
								anchor={0.5}
								y={25}
								scale={countUpCompleted ? 1.08 : 1}
								text={countUpText}
								style={{ fontFamily: FONT, fontSize: 120, fontWeight: '800', fill: GREY.text }}
							/>
						</Container>
					</MainContainer>

					<PressToContinue onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())} />
				{/snippet}
			</WinCountUpProvider>
		{/key}
	{/if}
</FadeContainer>
