import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived, stateUi, stateI18nDerived } from 'state-shared';
import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { bookEventAmountToCurrencyString } from 'utils-shared/amount';

import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { winLevelFor, winLevelMap } from './winLevelMap';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { CREW_LOOK, TIER_NAMES, INITIAL_BOARD } from './constants';
import { wait } from './motion';
import { shown } from './debug';
import { landSpin } from './reels.svelte';
import { crewState } from './crewState.svelte';
import type { BookEvent, BookEventOfType, BookEventContext, CrewMember } from './typesBookEvent';
import type { Position } from './types';
import config from './config';

const t = stateI18nDerived.translate;

// A win's level is measured against what the round cost (winLevelMap.ts). ANTE is paid on every
// spin, so it raises the bet the levels count from. A bought feature keeps the base bet's
// levels, but its total gets the big screen only when it is more than the price: a round that
// lost is not celebrated.
const BET = BOOK_AMOUNT_MULTIPLIER;
const MAX_WIN = config.betModes.base.max_win * BOOK_AMOUNT_MULTIPLIER;
const stake = () => {
	const mode = stateBetDerived.activeBetMode();
	return mode?.type === 'activate' ? BET * mode.costMultiplier : BET;
};
const price = () => {
	const mode = stateBetDerived.activeBetMode();
	return mode?.type === 'buy' ? BET * mode.costMultiplier : 0;
};
const SMALL_TOP = winLevelMap[5];
const levelOf = (amount: number) => {
	const level = winLevelFor({ amount, bet: stake(), maxWin: MAX_WIN });
	return level.type === 'big' && amount <= price() ? SMALL_TOP : level;
};

// what the round has been through: the scatters that started The Job (its tier), and whether the
// max win ended it (nothing after that is acted out)
const round = { scatters: 3, capped: false };

const animateSymbols = async ({ positions }: { positions: Position[] }) => {
	eventEmitter.broadcast({ type: 'boardShow' });
	eventEmitter.broadcast({ type: 'crewMark', positions });
	await eventEmitter.broadcastAsync({
		type: 'boardWithAnimateSymbols',
		symbolPositions: positions,
	});
};

// the free spins The Job has in all, for what a retrigger adds
let freeSpinsTotal = 0;

const setFreeSpinCounter = (current: number | undefined, total: number) => {
	freeSpinsTotal = total;
	eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
	eventEmitter.broadcast({ type: 'freeSpinCounterUpdate', current, total });
	stateUi.freeSpinCounterShow = true;
	if (current !== undefined) stateUi.freeSpinCounterCurrent = current;
	stateUi.freeSpinCounterTotal = total;
};

// "SAFECRACKER ×1" or "3 SAFECRACKERS ×1 ×3 ×3": the crew The Job starts with
const describeCrew = (crew: Omit<CrewMember, 'sticky'>[]) =>
	_.map(_.groupBy(crew, 'crew'), (members, name) => {
		const look = CREW_LOOK[name as CrewMember['crew']];
		const multipliers = members.map((member) => `×${member.multiplier}`).join(' ');
		return members.length > 1
			? `${members.length} ${look.name}S ${multipliers}`
			: `${look.name} ${multipliers}`;
	}).join(', ');

const startJob = async (bookEvent: BookEventOfType<'freeSpinTrigger'>, bookEvents: BookEvent[]) => {
	const crewStart = bookEvents.find((event) => event.type === 'crewStart') as
		BookEventOfType<'crewStart'> | undefined;

	round.scatters = bookEvent.positions.length;
	await eventEmitter.broadcastAsync({ type: 'uiHide' });
	await eventEmitter.broadcastAsync({ type: 'transition' });
	eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
	eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
	await eventEmitter.broadcastAsync({
		type: 'freeSpinIntroUpdate',
		totalFreeSpins: bookEvent.totalFs,
		crew: crewStart ? describeCrew(crewStart.crew) : '',
		scatters: bookEvent.positions.length,
	});
	stateGame.gameType = 'freegame';
	eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
	eventEmitter.broadcast({ type: 'boardFrameGlowShow' });
	setFreeSpinCounter(undefined, bookEvent.totalFs);
	await eventEmitter.broadcastAsync({ type: 'uiShow' });
	await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
	eventEmitter.broadcast({ type: 'drawerFold' });
};

const handlers: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (bookEvent.index === 0) round.capped = false;
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		eventEmitter.broadcast({ type: 'winLineHide' });
		// sticky crew stay in their cells while the other cells drop; nothing else stays
		eventEmitter.broadcast({
			type: bookEvent.gameType === 'freegame' ? 'crewKeepSticky' : 'crewClear',
		});
		stateGame.gameType = bookEvent.gameType;
		// the cells sticky crew stand in keep them while the other cells drop
		await landSpin({
			board: bookEvent.board,
			anticipation: bookEvent.anticipation,
			keep:
				bookEvent.gameType === 'freegame'
					? crewState.members
							.filter((member) => member.sticky)
							.map((member) => ({ reel: member.reel, row: member.row }))
					: [],
			onSymbolLand: stateGameDerived.onSymbolLand,
		});
		eventEmitter.broadcast({ type: 'soundScatterCounterClear' });
		// crew that landed with the reels join the crew layer
		eventEmitter.broadcast({ type: 'crewLand' });
		// a round of one spin has nothing left to stop: the spin button waits, muted, for the round
		// to end (studio rule: spin only after the round ends)
		if (!isBonusGame) eventEmitter.broadcast({ type: 'stopButtonDone' });
	},
	crewStart: async (bookEvent: BookEventOfType<'crewStart'>) => {
		await eventEmitter.broadcastAsync({
			type: 'crewArrive',
			crew: bookEvent.crew.map((member) => ({ ...member, sticky: true })),
		});
	},
	crewMove: async (bookEvent: BookEventOfType<'crewMove'>) => {
		eventEmitter.broadcast({ type: 'bannerShow', text: t('DRIVERS DRIVE') });
		await eventEmitter.broadcastAsync({ type: 'crewDrive', moves: bookEvent.moves });
	},
	crewGetaway: async (bookEvent: BookEventOfType<'crewGetaway'>) => {
		// a Driver drove off: every Safecracker climbs two steps before the reels spin
		eventEmitter.broadcast({ type: 'bannerShow', text: t('GETAWAY: +2 STEPS EACH') });
		await eventEmitter.broadcastAsync({ type: 'crewGetaway', changes: bookEvent.upgrades });
	},
	crewExpand: async (bookEvent: BookEventOfType<'crewExpand'>) => {
		eventEmitter.broadcast({ type: 'bannerShow', text: t('MUSCLE: WILD REEL') });
		await eventEmitter.broadcastAsync({
			type: 'crewExpand',
			reels: bookEvent.reels.map((reel) => reel.reel),
		});
	},
	crewBoard: async (bookEvent: BookEventOfType<'crewBoard'>) => {
		// what the math pays the lines with: the crew layer shows exactly this
		eventEmitter.broadcast({ type: 'crewSet', crew: bookEvent.crew });
	},
	crewUpgrade: async (bookEvent: BookEventOfType<'crewUpgrade'>) => {
		// the max win ended the round: the crew layer still takes the values, without the show
		if (round.capped) return;
		eventEmitter.broadcast({ type: 'bannerShow', text: t('SAFECRACKERS CLIMB') });
		await eventEmitter.broadcastAsync({ type: 'crewClimb', changes: bookEvent.upgrades });
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_winlevel_small' });
		// every line is shown; many lines run faster, so the amount is never far away (tempo rule)
		stateGame.winPace = Math.min(1, Math.max(0.5, 5 / bookEvent.wins.length));
		for (const win of bookEvent.wins) {
			const times = win.meta.multiplier > 1 ? `×${win.meta.multiplier}` : '';
			eventEmitter.broadcast({
				type: 'winLineShow',
				lineIndex: win.meta.lineIndex,
				kind: win.kind,
				parts: [
					`${t('LINE')} ${win.meta.lineIndex}`,
					`${win.kind} ${win.symbol === 'W' ? t('CREW') : win.symbol}`,
					times,
					bookEventAmountToCurrencyString(win.win),
				].filter(Boolean),
			});
			await animateSymbols({ positions: win.positions });
		}
		stateGame.winPace = 1;
		eventEmitter.broadcast({ type: 'winLineHide' });
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	wincap: async () => {
		// The max win ends the round; the amount is shown when The Job ends (or right here, when
		// it was reached without The Job).
		round.capped = true;
		eventEmitter.broadcast({ type: 'winLineHide' });
		await eventEmitter.broadcastAsync({ type: 'bannerShow', text: t('MAX WIN'), hold: 1400 });
	},
	freeSpinTrigger: async (
		bookEvent: BookEventOfType<'freeSpinTrigger'>,
		{ bookEvents }: BookEventContext,
	) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await animateSymbols({ positions: bookEvent.positions });
		await startJob(bookEvent, bookEvents);
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		// the max win ended the round: no spins are added to a feature that is over
		if (round.capped) return;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await animateSymbols({ positions: bookEvent.positions });
		const added = bookEvent.totalFs - freeSpinsTotal;
		setFreeSpinCounter(undefined, bookEvent.totalFs);
		await eventEmitter.broadcastAsync({ type: 'freeSpinCounterRetrigger', added });
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		setFreeSpinCounter(bookEvent.amount, bookEvent.total);
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'winLineHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			winLevelData: levelOf(bookEvent.amount),
			title: TIER_NAMES[round.scatters] ?? TIER_NAMES[3],
		});
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
		stateGame.gameType = 'basegame';
		eventEmitter.broadcast({ type: 'boardFrameGlowHide' });
		eventEmitter.broadcast({ type: 'freeSpinCounterHide' });
		stateUi.freeSpinCounterShow = false;
		// The Job is over: its crew leave the board behind the outro, and the reels go back to a
		// board without crew (the last free spin's board has the sticky crew in it), before the
		// base game is back
		await eventEmitter.broadcastAsync({ type: 'crewLeave' });
		eventEmitter.broadcast({ type: 'boardSettle', board: INITIAL_BOARD });
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		await eventEmitter.broadcastAsync({ type: 'transition' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		// In The Job every spin's win counts up as a small win, however large: the big screen is
		// kept for the feature's total at the outro, so the free spins keep their pace.
		const level = levelOf(bookEvent.amount);
		const winLevelData = stateGame.gameType === 'freegame' && level.type === 'big' ? SMALL_TOP : level; // prettier-ignore

		eventEmitter.broadcast({ type: 'winShow' });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			winLevelData,
		});
		eventEmitter.broadcast({ type: 'winHide' });
		// the notice is gone before the round ends or the next spin starts
		await wait(150);
	},
	finalWin: async () => {
		eventEmitter.broadcast({ type: 'winLineHide' });
	},
	// customised: a round resumed in the middle of The Job is brought back to where it was
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;

		function findLastBookEvent<T>(type: T) {
			return _.findLast(bookEvents, (event) => event.type === type) as
				BookEventOfType<T> | undefined;
		}

		const lastFreeSpinTriggerEvent = findLastBookEvent('freeSpinTrigger' as const);
		const lastUpdateFreeSpinEvent = findLastBookEvent('updateFreeSpin' as const);
		const lastSetTotalWinEvent = findLastBookEvent('setTotalWin' as const);

		if (lastFreeSpinTriggerEvent) await startJob(lastFreeSpinTriggerEvent, bookEvents);
		if (lastUpdateFreeSpinEvent) playBookEvent(lastUpdateFreeSpinEvent, { bookEvents });
		if (lastSetTotalWinEvent) playBookEvent(lastSetTotalWinEvent, { bookEvents });

		// the sticky crew as they stand now: the last crew board, its Safecrackers' climbs and the
		// Drivers' moves since
		let crew: CrewMember[] = [];
		const at = (cell: Position) => `${cell.reel}:${cell.row}`;
		for (const event of bookEvents) {
			if (event.type === 'crewStart') {
				crew = event.crew.map((member) => ({ ...member, sticky: true }));
			} else if (event.type === 'crewBoard') {
				crew = event.crew.filter((member) => member.sticky).map((member) => ({ ...member }));
			} else if (event.type === 'crewUpgrade' || event.type === 'crewGetaway') {
				for (const upgrade of event.upgrades) {
					const member = crew.find((m) => at(m.cell) === at(upgrade.cell));
					if (member) member.multiplier = upgrade.multiplier;
				}
			} else if (event.type === 'crewMove') {
				for (const move of event.moves) {
					const member = crew.find((m) => at(m.cell) === at(move.from));
					if (!member) continue;
					if (move.to) member.cell = move.to;
					else crew = crew.filter((m) => m !== member);
				}
			}
		}
		if (lastFreeSpinTriggerEvent) eventEmitter.broadcast({ type: 'crewSet', crew });
	},
};

// every handler, with the event's type and how long it took noted for the headless checks
// (game/debug.ts)
export const bookEventHandlerMap = Object.fromEntries(
	Object.entries(handlers).map(([type, handler]) => [
		type,
		async (bookEvent: BookEvent, context: BookEventContext) => {
			if (bookEvent.index === 0 && type === 'reveal') {
				shown.events = [];
				shown.times = [];
			}
			const start = performance.now();
			shown.events.push(type);
			await (handler as (bookEvent: BookEvent, context: BookEventContext) => Promise<void>)(
				bookEvent,
				context,
			);
			shown.times.push([type, Math.round(performance.now() - start)]);
		},
	]),
) as BookEventHandlerMap<BookEvent, BookEventContext>;
