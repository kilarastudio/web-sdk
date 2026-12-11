import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived } from 'state-shared';
import { waitForTimeout } from 'utils-shared/wait';
import { SECOND } from 'constants-shared/time';

import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { winLevelMap, type WinLevel } from './winLevelMap';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { MARK, type Tier } from './constants';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import type { Position } from './types';

// What a Duel starts on, read from its territory "start" event: its tier, how many Clash cells it
// starts with and the smallest and largest of them.
const duelStart = (territory?: BookEventOfType<'territory'>) => {
	const values = territory
		? territory.marks.flatMap((reel, reelIndex) =>
				reel.flatMap((mark, rowIndex) =>
					mark === MARK.clash ? [territory.clash[reelIndex][rowIndex]] : [],
				),
			)
		: [];

	return {
		tier: (territory?.tier ?? 'duel') as Tier,
		clashCells: values.length,
		clashMin: values.length ? Math.min(...values) : 0,
		clashMax: values.length ? Math.max(...values) : 0,
	};
};

const findDuelStart = (bookEvents: BookEvent[], after: number) =>
	bookEvents.find(
		(event): event is BookEventOfType<'territory'> =>
			event.type === 'territory' && event.reason === 'start' && event.index > after,
	);

const animateSymbols = async ({ positions }: { positions: Position[] }) => {
	eventEmitter.broadcast({ type: 'boardShow' });
	await eventEmitter.broadcastAsync({
		type: 'boardWithAnimateSymbols',
		symbolPositions: positions,
	});
};

// the cells of the clusters that just won, for the territory event that follows them: they are
// marked first, the cells the mark spreads to after
let wonPositions: string[] = [];

// In the Duel a spin's win is shown small and short, whatever its size: the Duel's whole win gets
// the big screen once, at its end.
const DUEL_SPIN_WIN_MS = 1.2 * SECOND;

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		eventEmitter.broadcast({ type: 'tumbleWinAmountReset' });
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		// The territory belongs to one base game round: it fades as the old board falls away. In the
		// Duel it stays.
		if (bookEvent.gameType === 'basegame') eventEmitter.broadcast({ type: 'territoryClear' });
		wonPositions = [];
		stateGame.gameType = bookEvent.gameType;
		await stateGameDerived.enhancedBoard.spin({ revealEvent: bookEvent });
		eventEmitter.broadcast({ type: 'soundScatterCounterClear' });
		// a round of one spin has nothing left to stop: the spin button waits, muted, for the round
		// to end
		if (!isBonusGame) eventEmitter.broadcast({ type: 'stopButtonDone' });
	},
	// After a winning cascade (before the tumble): the clusters mark their cells, new Clash cells
	// are struck, old ones double. At the Duel's start: its starting board is set.
	territory: async (bookEvent: BookEventOfType<'territory'>) => {
		await eventEmitter.broadcastAsync({
			type: 'territoryUpdate',
			marks: bookEvent.marks,
			clash: bookEvent.clash,
			reason: bookEvent.reason,
			tier: bookEvent.tier,
			winPositions: wonPositions,
		});
		wonPositions = [];
		// the starting board stays still long enough to be read before the first free spin
		if (bookEvent.reason === 'start') await waitForTimeout(650 / stateBetDerived.timeScale());
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		const positions = _.flatten(bookEvent.wins.map((win) => win.positions));
		wonPositions = positions.map((position) => `${position.reel}:${position.row}`);

		const symbols = async () => {
			eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_winlevel_small' });
			await animateSymbols({ positions });
		};

		const amounts = async () => {
			await eventEmitter.broadcastAsync({
				type: 'showClusterWinAmounts',
				wins: bookEvent.wins.map((win) => ({
					win: win.meta.winWithoutMult,
					mult: win.meta.clusterMult,
					result: win.win,
					reel: win.meta.overlay.reel,
					row: win.meta.overlay.row,
				})),
			});
		};

		// the Clash cells under a cluster that they multiply pulse while its amount shows
		eventEmitter.broadcast({
			type: 'territoryApply',
			positions: _.flatten(
				bookEvent.wins.filter((win) => win.meta.clusterMult > 1).map((win) => win.positions),
			),
		});

		await Promise.all([symbols(), amounts()]);
	},
	updateTumbleWin: async (bookEvent: BookEventOfType<'updateTumbleWin'>) => {
		if (bookEvent.amount > 0) {
			eventEmitter.broadcast({ type: 'tumbleWinAmountShow' });
			eventEmitter.broadcast({ type: 'tumbleWinAmountUpdate', amount: bookEvent.amount });
		}
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	// The max win ends the round where it stands: no territory, tumble or spin win follows it, only
	// the totals (and the Duel's end). So the moment itself is shown here.
	wincap: async (bookEvent: BookEventOfType<'wincap'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_winlevel_small' });
		await eventEmitter.broadcastAsync({ type: 'maxWinShow', amount: bookEvent.amount });
	},
	freeSpinTrigger: async (
		bookEvent: BookEventOfType<'freeSpinTrigger'>,
		{ bookEvents }: BookEventContext,
	) => {
		// the territory "start" event that follows says which Duel this is and what it starts on
		const start = duelStart(findDuelStart(bookEvents, bookEvent.index));
		stateGame.tier = start.tier;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await animateSymbols({ positions: bookEvent.positions });
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		await eventEmitter.broadcastAsync({ type: 'transition' });
		// whatever the triggering round marked goes: the Duel's own start is set after the intro
		eventEmitter.broadcast({ type: 'territoryClear' });
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
		eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinIntroUpdate',
			tier: start.tier,
			scatters: bookEvent.positions.length,
			totalFreeSpins: bookEvent.totalFs,
			clashCells: start.clashCells,
			clashMin: start.clashMin,
			clashMax: start.clashMax,
		});
		stateGame.gameType = 'freegame';
		eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
		eventEmitter.broadcast({ type: 'boardFrameGlowShow' });
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			current: 0,
			total: bookEvent.totalFs,
		});
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
		eventEmitter.broadcast({ type: 'drawerFold' });
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await animateSymbols({ positions: bookEvent.positions });
		const added = bookEvent.totalFs - stateGame.freeSpinsTotal;
		stateGame.freeSpinsTotal = bookEvent.totalFs;
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			current: undefined,
			total: bookEvent.totalFs,
		});
		await eventEmitter.broadcastAsync({ type: 'freeSpinCounterRetrigger', added });
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		stateGame.freeSpinsTotal = bookEvent.total;
		eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
		eventEmitter.broadcast({
			type: 'freeSpinCounterUpdate',
			// the books number the free spins from 1: `amount` is the spin about to start
			current: bookEvent.amount,
			total: bookEvent.total,
		});
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			tier: stateGame.tier,
			amount: bookEvent.amount,
			winLevelData,
		});
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
		stateGame.gameType = 'basegame';
		eventEmitter.broadcast({ type: 'boardFrameGlowHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		eventEmitter.broadcast({ type: 'freeSpinCounterHide' });
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
		// the Duel is over: its territory goes with it
		eventEmitter.broadcast({ type: 'territoryClear' });
		await eventEmitter.broadcastAsync({ type: 'transition' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	tumbleBoard: async (bookEvent: BookEventOfType<'tumbleBoard'>) => {
		eventEmitter.broadcast({ type: 'boardHide' });
		eventEmitter.broadcast({ type: 'tumbleBoardShow' });
		eventEmitter.broadcast({ type: 'tumbleBoardInit', addingBoard: bookEvent.newSymbols });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_multiplier_explosion_b' });
		await eventEmitter.broadcastAsync({
			type: 'tumbleBoardExplode',
			explodingPositions: bookEvent.explodingSymbols,
		});
		eventEmitter.broadcast({ type: 'tumbleBoardRemoveExploded' });
		await eventEmitter.broadcastAsync({ type: 'tumbleBoardSlideDown' });
		eventEmitter.broadcast({
			type: 'boardSettle',
			board: stateGameDerived
				.tumbleBoardCombined()
				.map((tumbleReel) => tumbleReel.map((tumbleSymbol) => tumbleSymbol.rawSymbol)),
		});
		eventEmitter.broadcast({ type: 'tumbleBoardReset' });
		eventEmitter.broadcast({ type: 'tumbleBoardHide' });
		eventEmitter.broadcast({ type: 'boardShow' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		const level = winLevelMap[bookEvent.winLevel as WinLevel];
		const winLevelData =
			stateGame.gameType === 'freegame'
				? {
						alias: level.alias,
						type: 'small' as const,
						presentDuration: Math.min(level.presentDuration, DUEL_SPIN_WIN_MS),
					}
				: level;

		eventEmitter.broadcast({ type: 'winShow' });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			winLevelData,
		});
		eventEmitter.broadcast({ type: 'winHide' });
	},
	finalWin: async () => {
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
	},
	// customised: a round resumed in the middle of the Duel is brought back to where it was
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;

		function findLastBookEvent<T>(type: T) {
			return _.findLast(bookEvents, (event) => event.type === type) as
				BookEventOfType<T> | undefined;
		}

		const lastFreeSpinTriggerEvent = findLastBookEvent('freeSpinTrigger' as const);
		const lastUpdateFreeSpinEvent = findLastBookEvent('updateFreeSpin' as const);
		const lastSetTotalWinEvent = findLastBookEvent('setTotalWin' as const);

		if (lastFreeSpinTriggerEvent) await playBookEvent(lastFreeSpinTriggerEvent, { bookEvents });
		if (lastUpdateFreeSpinEvent) playBookEvent(lastUpdateFreeSpinEvent, { bookEvents });
		if (lastSetTotalWinEvent) playBookEvent(lastSetTotalWinEvent, { bookEvents });

		// the territory as it stood, from the last territory event since the Duel began
		const duelStartIndex = _.findLastIndex(bookEvents, (event) => event.type === 'freeSpinTrigger');
		const lastTerritory = _.findLast(
			bookEvents.slice(duelStartIndex + 1),
			(event): event is BookEventOfType<'territory'> => event.type === 'territory',
		);
		if (lastFreeSpinTriggerEvent && lastTerritory) {
			eventEmitter.broadcast({
				type: 'territorySet',
				marks: lastTerritory.marks,
				clash: lastTerritory.clash,
			});
		}
	},
};
