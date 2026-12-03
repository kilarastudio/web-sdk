<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventWin =
		| { type: 'winShow' }
		| { type: 'winHide' }
		| {
				type: 'winUpdate';
				amount: number;
				// the base bet, in book amounts: what the levels are measured against
				bet: number;
				winLevelData: WinLevelData;
				// a single free spin's win shows quicker: the feature goes on
				quick?: boolean;
		  };
</script>

<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { CanvasSizeRectangle } from 'components-layout';
	import { OnMount } from 'components-shared';
	import { countUpEasing } from 'utils-shared/amount';
	import { stateI18nDerived } from 'state-shared';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';

	import PressToContinue from './PressToContinue.svelte';
	import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
	import { FONT, PALETTE } from '../game/constants';
	import { getContext } from '../game/context';
	import { winClimb } from '../game/winLevelMap';

	// A spin's win counts up over the board, in Kilau. Under the bet it is only acknowledged
	// (small, quick); a big win darkens the screen and climbs its levels, each named as the count
	// reaches it. In Flop Time every win is a small one; the outro names the total's level. A press
	// finishes the count.
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.boardLayout());

	let show = $state(false);
	let amount = $state(0);
	let bet = $state(BOOK_AMOUNT_MULTIPLIER);
	let quick = $state(false);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		winShow: () => (show = true),
		winHide: () => (show = false),
		winUpdate: async (emitterEvent) => {
			amount = emitterEvent.amount;
			bet = emitterEvent.bet;
			quick = emitterEvent.quick ?? false;
			winLevelData = emitterEvent.winLevelData;
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
	});

	const textStyle = (fontSize: number, fill: number) => ({
		fontFamily: FONT,
		fontSize,
		fontWeight: '800' as const,
		fill,
		stroke: { color: PALETTE.outline, width: fontSize * 0.12, join: 'round' as const },
	});
</script>

<FadeContainer {show}>
	{#if winLevelData}
		{@const isBigWin = winLevelData.type === 'big'}
		{@const climb = winClimb({ amount, bet, level: winLevelData, quick })}
		{@const below = amount < bet}
		{@const present = quick ? winLevelData.presentDuration * 0.6 : winLevelData.presentDuration}
		<WinCountUpProvider
			{amount}
			duration={isBigWin ? climb.duration : present}
			easing={isBigWin ? climb.easing : countUpEasing}
			oncomplete={() => {}}
		>
			{#snippet children({ countUpText, countUpAmount, startCountUp, finishCountUp, countUpCompleted })}
				{@const level = climb.levelAt({ shown: countUpAmount, completed: countUpCompleted })}
				{#if isBigWin}
					<CanvasSizeRectangle backgroundColor={PALETTE.malam} backgroundAlpha={0.6} />
				{/if}

				<OnMount
					onmount={async () => {
						await startCountUp();
						await waitForTimeout(isBigWin ? (quick ? 700 : 1200) : below ? 150 : 350);
						oncomplete();
					}}
				/>

				<Container x={layout.centre.x} y={layout.centre.y} scale={layout.scale}>
					{#if isBigWin}
						<Text
							anchor={0.5}
							y={-130}
							text={stateI18nDerived.translate(level.text)}
							style={textStyle(110, PALETTE.kertas)}
						/>
						<Text anchor={0.5} y={40} text={countUpText} style={textStyle(170, PALETTE.kilau)} />
					{:else}
						<Text
							anchor={0.5}
							text={countUpText}
							style={textStyle(below ? 90 : 130, PALETTE.kilau)}
						/>
					{/if}
				</Container>

				<PressToContinue
					label={false}
					onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())}
				/>
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
