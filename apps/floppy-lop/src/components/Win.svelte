<script lang="ts" module>
	import type { BigWinLevelData, WinLevelData } from '../game/winLevelMap';

	export type EmitterEventWin =
		| { type: 'winShow' }
		| { type: 'winHide' }
		| {
				type: 'winUpdate';
				amount: number;
				// the bet the levels are measured against, in book amounts
				bet: number;
				winLevelData: WinLevelData;
				// a single free spin's win shows quicker: the feature goes on
				quick?: boolean;
				// the big level a win reached that is shown on the board as a small one (a free spin's
				// BIG or SUPER win): its name drops in over the amount
				named?: BigWinLevelData;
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
	import { sfx, sfxLoop, sfxStop } from '../game/sfx';
	import { stateGame } from '../game/stateGame.svelte';

	// A spin's win counts up over the board, in the game's gold digits. Under the bet it is only
	// acknowledged (small, quick); a big win is its own scene (BigWinScene) and climbs its levels,
	// each named as the count reaches it. In Flop Time the feature goes on: a spin's BIG, SUPER
	// or MEGA win is celebrated on the board (its name drops in over the amount, `named`), and
	// only EPIC and MAX get the scene (bookEventHandlerMap.ts, setWin). A press finishes the count.
	const context = getContext();
	// how long a named win on the board counts for: long enough to read its name
	const NAMED_MS = 1500;

	let show = $state(false);
	let amount = $state(0);
	let bet = $state(BOOK_AMOUNT_MULTIPLIER);
	let quick = $state(false);
	let winLevelData = $state<WinLevelData>();
	let named = $state<BigWinLevelData>();
	let oncomplete = $state(() => {});
	// counts the wins shown: each big win gets a scene of its own
	let run = $state(0);

	// the count is heard: a big win brings its own music (its levels' hits are BigWinScene's), a
	// smaller one ticks while it climbs and ends on a plink
	const soundsStart = (data: WinLevelData, below: boolean, quick: boolean) => {
		if (data.type === 'big') {
			context.eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_bigwin' });
			return;
		}
		// a free spin's win stays small: no flourish, only the tally (the feature goes on)
		if (data.type === 'medium' && !quick) sfx('sfx_win_medium');
		if (!below && data.presentDuration) sfxLoop('sfx_win_countup');
	};
	const soundsEnd = (data: WinLevelData) => {
		sfxStop('sfx_win_countup');
		if (data.type === 'big') sfx('sfx_winlevel_end');
		else if (data.presentDuration) sfx('sfx_win_collect');
	};
	const musicBack = (data: WinLevelData) => {
		if (data.type !== 'big') return;
		context.eventEmitter.broadcast({
			type: 'soundMusic',
			name: stateGame.gameType === 'freegame' ? 'bgm_freespin' : 'bgm_main',
		});
	};

	context.eventEmitter.subscribeOnMount({
		winShow: () => (show = true),
		winHide: () => (show = false),
		winUpdate: async (emitterEvent) => {
			amount = emitterEvent.amount;
			bet = emitterEvent.bet;
			quick = emitterEvent.quick ?? false;
			winLevelData = emitterEvent.winLevelData;
			named = emitterEvent.named;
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
		{@const present = named
			? NAMED_MS
			: quick
				? winLevelData.presentDuration * 0.6
				: winLevelData.presentDuration}
		<WinCountUpProvider
			{amount}
			duration={isBigWin ? climb.duration : present}
			easing={isBigWin ? climb.easing : countUpEasing}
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
						const data = winLevelData!;
						soundsStart(data, below, quick);
						// a named win's hit is heard as its name lands on the amount, on SmallWin's frames
						await startCountUp();
						soundsEnd(data);
						await waitForTimeout(isBigWin ? (quick ? 700 : 1200) : below ? 150 : 350);
						musicBack(data);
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
							size={named ? 140 + 12 * (named.level - 6) : below ? 90 : 130}
							feathers={!below}
							leaving={!show}
							title={named?.text ?? ''}
							level={named?.level ?? 6}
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
