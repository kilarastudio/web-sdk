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
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { OnMount } from 'components-shared';
	import { countUpEasing } from 'utils-shared/amount';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';

	import BigWinScene from './BigWinScene.svelte';
	import SmallWin from './SmallWin.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
	import { getContext } from '../game/context';
	import { winClimb } from '../game/winLevelMap';

	// A spin's win counts up over the board, in the game's gold digits. Under the bet it is only
	// acknowledged (small, quick); a big win is its own scene (BigWinScene) and climbs its levels,
	// each named as the count reaches it. In Flop Time every win is a small one; the outro names the total's level. A press
	// finishes the count.
	const context = getContext();

	let show = $state(false);
	let amount = $state(0);
	let bet = $state(BOOK_AMOUNT_MULTIPLIER);
	let quick = $state(false);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	// counts the wins shown: each big win gets a scene of its own
	let run = $state(0);

	context.eventEmitter.subscribeOnMount({
		winShow: () => (show = true),
		winHide: () => (show = false),
		winUpdate: async (emitterEvent) => {
			amount = emitterEvent.amount;
			bet = emitterEvent.bet;
			quick = emitterEvent.quick ?? false;
			winLevelData = emitterEvent.winLevelData;
			run++;
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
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
				<OnMount
					onmount={async () => {
						await startCountUp();
						await waitForTimeout(isBigWin ? (quick ? 700 : 1200) : below ? 150 : 350);
						oncomplete();
					}}
				/>

				{#if isBigWin}
					{#key run}
						<BigWinScene
							level={level.level}
							title={level.text}
							amount={countUpText}
							leaving={!show}
						/>
					{/key}
				{:else}
					{#key run}
						<SmallWin
							amount={countUpText}
							size={below ? 90 : 130}
							feathers={!below}
							leaving={!show}
						/>
					{/key}
				{/if}

				<PressToContinue
					label={false}
					onpress={() => (countUpCompleted ? oncomplete() : finishCountUp())}
				/>
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
