<script lang="ts" module>
	import type { WinLevelData } from '../game/winLevelMap';

	export type EmitterEventFreeSpinOutro =
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| { type: 'freeSpinOutroCountUp'; amount: number; bet: number; winLevelData: WinLevelData };
</script>

<script lang="ts">
	import { FadeContainer, WinCountUpProvider } from 'components-pixi';
	import { waitForResolve } from 'utils-shared/wait';
	import { OnMount } from 'components-shared';

	import { getContext } from '../game/context';
	import { FEATURE } from '../game/betModeMeta';
	import { winClimb } from '../game/winLevelMap';
	import BigWinScene from './BigWinScene.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import { sfx } from '../game/sfx';

	// What Flop Time won, counted up on the win scene's blanket under FLOP TIME WON (a big total
	// names its level and plays that level's events, as a spin's big win does), then a press back
	// to midday; during autoplay it goes on by itself.
	const context = getContext();
	const AUTO_CONTINUE = 2500;

	let show = $state(false);
	let amount = $state(0);
	let bet = $state(100);
	let winLevelData = $state<WinLevelData>();
	let oncomplete = $state(() => {});
	let autoTimer: ReturnType<typeof setTimeout> | undefined;
	const finish = () => {
		if (autoTimer !== undefined) {
			clearTimeout(autoTimer);
			autoTimer = undefined;
		}
		oncomplete();
	};
	// counts the totals shown: each gets a scene of its own
	let run = $state(0);

	context.eventEmitter.subscribeOnMount({
		freeSpinOutroShow: () => (show = true),
		freeSpinOutroHide: () => (show = false),
		freeSpinOutroCountUp: async (emitterEvent) => {
			amount = emitterEvent.amount;
			bet = emitterEvent.bet;
			winLevelData = emitterEvent.winLevelData;
			run++;
			await waitForResolve((resolve) => (oncomplete = resolve));
			if (autoTimer !== undefined) {
				clearTimeout(autoTimer);
				autoTimer = undefined;
			}
		},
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
			{#snippet children({
				countUpText,
				countUpAmount,
				startCountUp,
				finishCountUp,
				countUpCompleted,
			})}
				{@const level = climb.levelAt({ shown: countUpAmount, completed: countUpCompleted })}
				<OnMount
					onmount={async () => {
						// a big total gets the big win's music (its levels' hits are BigWinScene's); a
						// smaller one its own short tune, alone
						if (isBigWin)
							context.eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bigwin' });
						else {
							context.eventEmitter.broadcast({ type: 'soundStop', name: 'bgm_freespin' });
							sfx('jng_flop_time_won');
						}
						await startCountUp();
						sfx(isBigWin ? 'sfx_winlevel_end' : 'sfx_win_collect');
						if (context.stateXstateDerived.isAutoBetting())
							autoTimer = setTimeout(finish, AUTO_CONTINUE);
					}}
				/>

				{#key run}
					<BigWinScene
						headline={`${FEATURE.toUpperCase()} WON`}
						level={isBigWin ? level.level : 0}
						title={isBigWin ? level.text : ''}
						amount={countUpText}
						leaving={!show}
					/>
				{/key}

				<!-- the words go as the total leaves, before its amount moves -->
				<PressToContinue
					inside
					label={show}
					onpress={() => (countUpCompleted ? finish() : finishCountUp())}
				/>
			{/snippet}
		</WinCountUpProvider>
	{/if}
</FadeContainer>
