import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateUi } from 'state-shared';
import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';

import config from './config';
import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { winLevelFor } from './winLevelMap';
import { stateGame } from './stateGame.svelte';
import { landSpin, settleReels } from './reels.svelte';
import {
	flopRabbit,
	placeSleepers,
	rabbitsLeave,
	sleepersEnter,
	wakeRabbits,
} from './rabbits.svelte';
import {
	beginSpin,
	clearWin,
	glowFluffle,
	hideFluffle,
	ringWin,
	setFluffle,
	showMessage,
} from './board.svelte';
import { duskFor, setWorld, sunBack, toFlopTime, toMidday } from './world.svelte';
import { RABBITS_BY_PILLOWS, fluffleOf } from './constants';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import type { Cell, Position } from './types';

// Book positions count the padding row above the board; the board's cells do not.
const toCell = (position: Position): Cell => ({ reel: position.reel, row: position.row - 1 });

// A win's level is measured against the base bet in every mode (winLevelMap.ts).
const BET = BOOK_AMOUNT_MULTIPLIER;
const MAX_WIN = config.betModes.base.max_win * BOOK_AMOUNT_MULTIPLIER;
const levelOf = (amount: number) => winLevelFor({ amount, bet: BET, maxWin: MAX_WIN });

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		stateGame.gameType = bookEvent.gameType;
		beginSpin();
		await landSpin({ board: bookEvent.board, anticipation: bookEvent.anticipation });
	},
	rabbitFlop: async (bookEvent: BookEventOfType<'rabbitFlop'>) => {
		const asleep = stateGame.gameType === 'freegame';
		await flopRabbit({
			cells: [toCell(bookEvent.at), ...bookEvent.cells.map(toCell)],
			guaranteed: bookEvent.guaranteed,
			asleep,
		});
		if (asleep) await setFluffle(bookEvent.fluffle);
	},
	rabbitsEnter: async (bookEvent: BookEventOfType<'rabbitsEnter'>) => {
		await sleepersEnter(bookEvent.rabbits.map((cells) => cells.map(toCell)));
		await setFluffle(bookEvent.fluffle);
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		const cells = _.uniqBy(
			bookEvent.wins.flatMap((win) => win.positions.map(toCell)),
			(cell) => `${cell.reel}:${cell.row}`,
		);
		// ways through a sleeping rabbit paid × Fluffle: the badge says so
		const multiplied =
			stateGame.gameType === 'freegame' &&
			stateGame.fluffle.value > 1 &&
			bookEvent.wins.some((win) => win.meta.fluffleWays > 0);
		await Promise.all([ringWin(cells), multiplied ? glowFluffle() : undefined]);
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		eventEmitter.broadcast({ type: 'winShow' });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			bet: BET,
			winLevelData: levelOf(bookEvent.amount),
			// a single free spin's win shows quicker: the feature goes on
			quick: stateGame.gameType === 'freegame',
		});
		eventEmitter.broadcast({ type: 'winHide' });
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	wincap: async () => {
		// The max win ends the round: the setTotalWin, freeSpinEnd and finalWin events that follow
		// already carry the capped amount, and the outro names it MAX WIN.
	},
	freeSpinTrigger: async (
		bookEvent: BookEventOfType<'freeSpinTrigger'>,
		{ bookEvents }: BookEventContext,
	) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		await ringWin(bookEvent.positions.map(toCell), { pop: true });
		// what the pillows bring, from the event that places them
		const enter = bookEvents.find(
			(event): event is BookEventOfType<'rabbitsEnter'> =>
				event.type === 'rabbitsEnter' && event.index > bookEvent.index,
		);
		const rabbits = enter?.rabbits.length ?? RABBITS_BY_PILLOWS(bookEvent.positions.length);

		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinIntroUpdate',
			totalFreeSpins: bookEvent.totalFs,
			rabbits,
			fluffle: enter?.fluffle ?? fluffleOf(rabbits),
		});
		eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
		// the base game's rabbits go home; the meadow turns to late afternoon
		await Promise.all([clearWin(), rabbitsLeave({ vacate: true })]);
		stateGame.gameType = 'freegame';
		await toFlopTime();
		stateUi.freeSpinCounterShow = true;
		stateUi.freeSpinCounterCurrent = 0;
		stateUi.freeSpinCounterTotal = bookEvent.totalFs;
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
		eventEmitter.broadcast({ type: 'drawerFold' });
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		const added = bookEvent.totalFs - stateUi.freeSpinCounterTotal;
		await ringWin(bookEvent.positions.map(toCell), { pop: true });
		stateUi.freeSpinCounterTotal = bookEvent.totalFs;
		// "five more minutes": the sun climbs back a little
		await Promise.all([showMessage(`+${added} FREE SPINS`), sunBack()]);
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		stateUi.freeSpinCounterShow = true;
		stateUi.freeSpinCounterCurrent = bookEvent.amount;
		stateUi.freeSpinCounterTotal = bookEvent.total;
		// the sky counts the spins: a step deeper into dusk, the moon a little higher
		duskFor(bookEvent.amount, bookEvent.total);
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			bet: BET,
			winLevelData: levelOf(bookEvent.amount),
		});
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
		// the sleepers wake where they lie (they leave with the next spin); back to midday
		hideFluffle();
		wakeRabbits();
		await clearWin();
		stateGame.gameType = 'basegame';
		stateUi.freeSpinCounterShow = false;
		await toMidday();
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	finalWin: async () => {},
	// customised: a round resumed in the middle of Flop Time is brought back to where it was
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;
		const last = <T extends BookEvent['type']>(type: T) =>
			_.findLast(bookEvents, (event) => event.type === type) as BookEventOfType<T> | undefined;

		const trigger = last('freeSpinTrigger');
		const reveal = last('reveal');
		if (!trigger) {
			if (reveal) settleReels(reveal.board);
			return;
		}

		// the pillows that started it, on the board they landed on; then the board as it was left
		const triggerReveal = _.findLast(
			bookEvents,
			(event) => event.type === 'reveal' && event.index < trigger.index,
		) as BookEventOfType<'reveal'> | undefined;
		if (triggerReveal) settleReels(triggerReveal.board);
		await playBookEvent(trigger, { bookEvents });
		if (reveal && reveal !== triggerReveal) settleReels(reveal.board);

		// the sleepers: those the pillows brought, and every rabbit that has fallen since
		const enter = last('rabbitsEnter');
		const sleepers = [
			...(enter?.rabbits ?? []),
			...bookEvents
				.filter(
					(event): event is BookEventOfType<'rabbitFlop'> =>
						event.type === 'rabbitFlop' && event.index > trigger.index,
				)
				.map((event) => [event.at, ...event.cells]),
		];
		placeSleepers(sleepers.map((cells) => cells.map(toCell)));
		const flop = last('rabbitFlop');
		await setFluffle(
			flop && flop.index > trigger.index ? flop.fluffle : (enter?.fluffle ?? fluffleOf(sleepers.length)),
		);

		const update = last('updateFreeSpin');
		const retriggers = bookEvents.filter((event) => event.type === 'freeSpinRetrigger').length;
		if (update) playBookEvent(update, { bookEvents });
		setWorld({
			dusk: update ? update.amount / Math.max(1, update.total) : 0,
			sunLift: retriggers,
		});
		const total = last('setTotalWin');
		if (total) playBookEvent(total, { bookEvents });
	},
};
