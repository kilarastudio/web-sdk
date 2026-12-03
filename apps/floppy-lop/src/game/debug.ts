import { stateBet, stateReplay, stateReplayDerived, stateUi } from 'state-shared';

import { stateGame } from './stateGame.svelte';
import { stateLayout } from './stateLayout';
import { stateXstate } from './stateXstate';
import { reelTravel, reelView } from './reels.svelte';
import { world } from './world.svelte';
import { artLoad } from './art.svelte';
import { eventEmitter } from './eventEmitter';
import type { BookEvent } from './typesBookEvent';
import { marks } from './marks.svelte';

// Dev server only: what the headless checks read from the page (the canvas has no DOM text), and
// a way to play a book through the replay path (a page opened with replay=true) without loading
// the page again for each one.
export const exposeDebug = () => {
	const target = window as unknown as Record<string, unknown>;
	target.__floppy = () => ({
		loading: stateLayout.showLoadingScreen,
		loaded: artLoad.ready,
		xstate: JSON.stringify(stateXstate.value),
		replay: stateReplay.phase,
		gameType: stateGame.gameType,
		rabbits: stateGame.rabbits.map((rabbit) => ({
			cells: rabbit.cells,
			pose: rabbit.pose,
			asleep: rabbit.asleep,
			number: rabbit.number,
			numberWin: Math.round(rabbit.numberWin * 100) / 100,
		})),
		covers: Object.keys(stateGame.covers).length,
		winActs: stateGame.win.acts.map((act) => act.name).join(''),
		winRun: stateGame.win.act,
		boardAlpha: Math.round(stateGame.board.alpha * 100) / 100,
		waits: stateGame.waits.acts.length,
		idles: stateGame.idles.acts.map((act) => act.name).join(''),
		anticipating: reelView.anticipating.some(Boolean),
		dim: Math.round(stateGame.win.dim * 100) / 100,
		acts: stateGame.rabbits.map((rabbit) => rabbit.act.name).join(','),
		lanes: marks.lane.map((lane) => Math.round(lane * 100) / 100),
		freeSpins: stateUi.freeSpinCounterShow
			? [stateUi.freeSpinCounterCurrent, stateUi.freeSpinCounterTotal]
			: null,
		spinning: reelView.spinning.some(Boolean),
		board: reelView.board.map((reel) => reel.map((symbol) => symbol.name).join('')),
		world: { ...world },
		balance: stateBet.balanceAmount,
		win: stateBet.winBookEventAmount,
		mode: stateBet.activeBetModeKey,
	});
	target.__floppyReplay = (state: BookEvent[], mode: string, cost: number, payout: number) => {
		const amount = 1_000_000;
		stateBet.activeBetModeKey = mode;
		stateReplayDerived.prepare(
			{
				amount,
				payout: Math.round((amount * payout) / 100),
				payoutMultiplier: payout / 100,
				state,
				event: '0',
				active: true,
				mode,
			} as Parameters<typeof stateReplayDerived.prepare>[0],
			cost,
		);
		if (stateReplayDerived.start()) eventEmitter.broadcast({ type: 'resumeBet' });
	};
	target.__floppyTurbo = (on: boolean) => (stateBet.isTurbo = on);
	target.__floppyScrolls = reelTravel;
};
