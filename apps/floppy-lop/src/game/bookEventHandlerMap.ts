import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived, stateUi } from 'state-shared';
import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';

import config from './config';
import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { wait } from './motion';
import { winLevelFor, winLevelMap } from './winLevelMap';
import { stateGame } from './stateGame.svelte';
import { clearBoard, landSpin, reelView, settleReels } from './reels.svelte';
import {
	flopRabbit,
	placeSleepers,
	rabbitsLeave,
	setNumbers,
	sleepersEnter,
	stirSleepers,
	wakeRabbits,
	winRabbits,
} from './rabbits.svelte';
import { beginSpin, clearWin, hideBoard, ringWin, showBoard, showMessage } from './board.svelte';
import {
	duskFor,
	setWorld,
	sunBack,
	SUNRISE_MS,
	SUNSET_MS,
	toFlopTime,
	toMidday,
} from './world.svelte';
import { BIG_WIN_TIMES, RABBITS_BY_PILLOWS, REELS } from './constants';
import { preloadFlopTimeMusic } from './music.svelte';
import { sfx } from './sfx';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import type { Cell, Position } from './types';

// Book positions count the padding row above the board; the board's cells do not.
const toCell = (position: Position): Cell => ({ reel: position.reel, row: position.row - 1 });

// A win's level is measured against what the round cost (winLevelMap.ts). A mode that is paid on
// every spin (Pillow Hunt, Flop Spin) raises the bet the levels count from: 10× the base bet on a
// 3.7× spin is not a big win. A bought feature keeps the base bet's levels, but its total gets
// the big screen only when it is more than the price: a round that lost is not celebrated.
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
const reachedBy = (amount: number) => winLevelFor({ amount, bet: stake(), maxWin: MAX_WIN });
const levelOf = (amount: number) => {
	const level = reachedBy(amount);
	return level.type === 'big' && amount <= price() ? SMALL_TOP : level;
};

// Things that play on while the round moves on (user, 2026-12-02: no moment may hold the player
// without giving anything): rabbits that fall together, a win's motion under its count-up.
// `settled` is awaited before whatever must not start on top of them (the next spin, the
// feature's screens).
let flops: Promise<void>[] = [];
let fluffles: BookEventOfType<'rabbitFlop'>[] = [];
let ringing: Promise<void> = Promise.resolve();
const settled = () => Promise.all([...flops, ringing]);
// several rabbits of one spin start to fall this far apart
const FLOP_STEP_MS = 120;
// a win's amount starts to count this long after the win lights (a big win waits for the
// symbols' motion: its screen darkens the board)
const COUNT_AFTER_MS = 200;
// a win's notice leaves in this long (its fade in Win.svelte, 400 ms, not turbo-scaled; SmallWin
// and BigWinScene are gone sooner): a base round ends only when it has gone, so the next spin
// cannot start under it (user, 2026-12-05)
const WIN_LEAVE_MS = 400;
// In Flop Time the feature goes on (user, 2026-12-03: a big screen after nearly every free spin
// was too many; Pragmatic's way), but a big spin is not passed over either (2026-12-07: the
// reviewers saw big wins in Flop Time as a floating number). Two tiers, set from the books
// weighted by the lookup tables (2026-12-07; winning free spins a session in Flop Time /
// Snuggle / Fluffle: 10x and more 1.9 / 3.7 / 6.0, 75x and more 0.23 / 0.78 / 2.9, 250x and
// more 0.06 / 0.18 / 0.92):
// - BIG, SUPER, MEGA and EPIC are celebrated on the board: the level's name drops in over the amount
//   with a burst of stuffing, nothing dims and nothing waits (shown as SMALL_TOP, the largest
//   small win, with the level it reached as `named`);
// - MAX gets the big win scene (EPIC too until 2026-12-09, see SCENE_FROM).
// A free spin's level counts from the base bet also in a bought feature: a 48x spin is a big
// spin whatever the feature cost, and bought features are what a reviewer plays. Only the scene
// keeps the price's rule: a spin that pays less than the feature cost is named, not staged.
// The feature's total gets the scene at any big level (the outro).
const SMALL_TOP = winLevelMap[5];
// (Until 2026-12-09 EPIC was staged too, and a level was named whatever the feature had cost: in a
// large bought feature nearly every spin stopped for a full-screen scene (a Fluffle of 11,981x:
// eight scenes in eight spins) and a 16x spin of a 500x feature was called BIG WIN; blind review
// 6, and the user: "lanjut perbaiki". Now only MAX is staged inside the feature, EPIC is named on
// the board like MEGA, and in a bought feature a spin is named only when it pays more than the
// feature cost.)
const SCENE_FROM = winLevelMap[10].level;

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		await settled();
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		stateGame.gameType = bookEvent.gameType;
		// A rabbit faces the side it will fall to from the moment it shows on the reel (user,
		// 2026-12-04): the spin's rabbits that fall to the left are marked on its board.
		const board = bookEvent.board.map((reel) => [...reel]);
		for (const event of bookEvents) {
			if (event.index <= bookEvent.index) continue;
			if (event.type === 'reveal') break;
			if (event.type !== 'rabbitFlop' || event.guaranteed || !event.cells.length) continue;
			const { reel, row } = event.at;
			if (event.cells[0].reel < reel && board[reel]?.[row])
				board[reel][row] = { ...board[reel][row], left: true };
		}
		// a sleeper lies where the book's board has its rabbit: only the sleeper is drawn (the base
		// game's rabbits of the last round are on their way out, not sleepers)
		board.forEach((reel, reelIndex) =>
			reel.forEach((symbol, index) => {
				if (
					stateGame.gameType !== 'basegame' &&
					symbol.name === 'W' &&
					(stateGame.covers[`${reelIndex}:${index - 1}`] ?? 0) > 0
				)
					reel[index] = { ...symbol, under: true };
			}),
		);
		beginSpin();
		await landSpin({
			board,
			anticipation: bookEvent.anticipation,
			// a column's lane lights (it may bring the last pillow): the sleepers stir
			onReelLanded: (reel) => {
				if (reelView.anticipating[reel + 1]) stirSleepers();
			},
		});
		// a round of one spin has nothing left to stop: the spin button waits, muted, for the round to end
		if (!isBonusGame) eventEmitter.broadcast({ type: 'stopButtonDone' });
	},
	rabbitFlop: async (
		bookEvent: BookEventOfType<'rabbitFlop'>,
		{ bookEvents }: BookEventContext,
	) => {
		// the rabbits of one spin fall together, each a step after the one before
		flops.push(
			flopRabbit({
				cells: [toCell(bookEvent.at), ...bookEvent.cells.map(toCell)],
				guaranteed: bookEvent.guaranteed,
				asleep: bookEvent.asleep,
				number: bookEvent.number,
			}),
		);
		fluffles.push(bookEvent);
		const next = bookEvents.find((event) => event.index === bookEvent.index + 1);
		if (next?.type === 'rabbitFlop') {
			await wait(FLOP_STEP_MS);
			return;
		}
		await Promise.all(flops);
		flops = [];
		const arrived = fluffles;
		fluffles = [];
		// Fluffle: the rabbits already asleep double, once for each newcomer in its turn; each
		// newcomer brings a free spin
		for (const event of arrived) {
			await setNumbers(event.numbers, [toCell(event.at), ...event.cells.map(toCell)]);
			if (event.extraSpins > 0) stateUi.freeSpinCounterTotal += event.extraSpins;
		}
	},
	rabbitsEnter: async (bookEvent: BookEventOfType<'rabbitsEnter'>) => {
		await sleepersEnter(
			bookEvent.rabbits.map((rabbit) => ({
				cells: rabbit.cells.map(toCell),
				number: rabbit.number,
			})),
		);
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		const cellMap = new Map<string, Cell>();
		for (const win of bookEvent.wins) {
			for (const pos of win.positions) {
				const cell = toCell(pos);
				const key = `${cell.reel}:${cell.row}`;
				if (!cellMap.has(key)) cellMap.set(key, cell);
			}
		}
		const cells = [...cellMap.values()];
		// the rabbits a winning line crossed multiplied it: they react, and their numbers light
		const crossed = [...new Set(bookEvent.wins.flatMap((win) => win.meta.rabbits))];
		// a high symbol plays its larger act for five in a row, or on a line a rabbit multiplied
		// ten times or more
		const big = bookEvent.wins
			.filter(
				(win) =>
					win.symbol.startsWith('H') && (win.kind >= REELS || win.meta.multiplier >= BIG_WIN_TIMES),
			)
			.flatMap((win) => win.positions.map(toCell));
		// the win is heard as it lights: brighter when a high symbol is in it
		sfx(bookEvent.wins.some((win) => win.symbol.startsWith('H')) ? 'sfx_win_high' : 'sfx_win_low');
		void winRabbits(crossed, cells);
		// the win's motion plays on under its amount (setWin, next)
		// each winning line, from its left end: a thread is sewn along it as the win lights
		const lines = bookEvent.wins.map((win) =>
			win.positions.map(toCell).sort((a, b) => a.reel - b.reel),
		);
		// under the bet the win is marked and acknowledged, not celebrated
		ringing = ringWin(cells, { big, lines, small: bookEvent.totalWin < stake() });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		const feature = stateGame.gameType === 'freegame';
		const won = feature ? reachedBy(bookEvent.amount) : levelOf(bookEvent.amount);
		const staged = !feature || (won.level >= SCENE_FROM && bookEvent.amount > price());
		const onBoard = won.type === 'big' && !staged;
		const level = onBoard ? SMALL_TOP : won;
		// a spin that pays less than the feature cost is counted, not named
		const named = onBoard && bookEvent.amount > price() ? won : undefined;
		// the amount is the reward: it starts to count as soon as the win has lit, not after the
		// symbols have finished
		if (level.type === 'big') await ringing;
		else await wait(COUNT_AFTER_MS);
		eventEmitter.broadcast({ type: 'winShow' });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			bet: stake(),
			winLevelData: level,
			// a single free spin's win shows quicker: the feature goes on
			quick: feature,
			named,
		});
		eventEmitter.broadcast({ type: 'winHide' });
		await Promise.all([ringing, feature ? undefined : wait(WIN_LEAVE_MS, { timeScaled: false })]);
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
		await settled();
		sfx('sfx_scatter_win');
		await ringWin(bookEvent.positions.map(toCell), { pop: true });
		// what the pillows bring, from the event that places them
		const enter = bookEvents.find(
			(event): event is BookEventOfType<'rabbitsEnter'> =>
				event.type === 'rabbitsEnter' && event.index > bookEvent.index,
		);
		const rabbits = enter?.rabbits.length ?? RABBITS_BY_PILLOWS(bookEvent.positions.length);

		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		// The way into Flop Time is watched on the bare meadow (the user's idea, 2026-12-03): the
		// base game's rabbits go home and the board goes away (the HUD is away already), the sun
		// comes down and the light turns to late afternoon, then the board and the HUD come back.
		// The board leaves as the announcement comes in, so the announcement stands on the meadow
		// and not on a board full of symbols (2026-12-07).
		// The board comes back full (clearBoard: the trigger's symbols, a plain symbol where a rabbit
		// lay or a pillow stood): the sleepers drop onto it and the first free spin drops through it.
		// (It came back with a hole where the rabbit had lain, then until 2026-12-07 as the bare quilt.)
		const away = Promise.all([clearWin(), rabbitsLeave({ vacate: true }), hideBoard()]).then(
			clearBoard,
		);
		eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
		// the base game's music makes way for Flop Time's tune
		preloadFlopTimeMusic();
		eventEmitter.broadcast({ type: 'soundStop', name: 'bgm_main' });
		sfx('jng_flop_time');
		await eventEmitter.broadcastAsync({
			type: 'freeSpinIntroUpdate',
			totalFreeSpins: bookEvent.totalFs,
			rabbits,
		});
		eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
		await away;
		stateGame.gameType = 'freegame';
		sfx('sfx_sunset');
		await toFlopTime(SUNSET_MS);
		stateUi.freeSpinCounterShow = true;
		stateUi.freeSpinCounterCurrent = 0;
		stateUi.freeSpinCounterTotal = bookEvent.totalFs;
		await Promise.all([showBoard(), eventEmitter.broadcastAsync({ type: 'uiShow' })]);
		await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
		eventEmitter.broadcast({ type: 'drawerFold' });
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		await settled();
		sfx('sfx_retrigger');
		const added = bookEvent.totalFs - stateUi.freeSpinCounterTotal;
		await ringWin(bookEvent.positions.map(toCell), { pop: true, more: true });
		stateUi.freeSpinCounterTotal = bookEvent.totalFs;
		// "five more minutes": the sun climbs back a little
		// the game's letters have no plus sign: the words say it
		await Promise.all([showMessage(`${added} MORE FREE SPINS`), sunBack()]);
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		stateUi.freeSpinCounterShow = true;
		stateUi.freeSpinCounterCurrent = bookEvent.amount;
		stateUi.freeSpinCounterTotal = bookEvent.total;
		// the sky counts the spins: a step deeper into dusk, the moon a little higher
		duskFor(bookEvent.amount, bookEvent.total);
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		await settled();
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		// The way back is watched on the bare meadow too (user, 2026-12-03: "begitu juga animasi
		// balik dari FS ke normal"): the board goes away with its sleepers (the HUD is away
		// already), the sun climbs back and the light turns to midday, then the board and the HUD
		// come back. The board leaves as the total comes in, so the total stands on the meadow
		// (2026-12-07). The sleepers go home with it: the board comes back to the day without them
		// and with a plain symbol where each lay. (Until 2026-12-09 they woke where they lay and
		// left with the next spin, so the daytime board stood with the feature's rabbits and their
		// x50 and x1000: blind review 6.)
		const away = Promise.all([clearWin(), hideBoard()])
			.then(() => rabbitsLeave({ vacate: true }))
			.then(clearBoard);
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			bet: stake(),
			winLevelData: levelOf(bookEvent.amount),
		});
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
		await away;
		wakeRabbits();
		stateGame.gameType = 'basegame';
		stateUi.freeSpinCounterShow = false;
		sfx('sfx_sunrise');
		await toMidday(SUNRISE_MS);
		await Promise.all([showBoard(), eventEmitter.broadcastAsync({ type: 'uiShow' })]);
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	finalWin: async () => {},
	// customised: a round resumed in the middle of Flop Time is brought back to where it was
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;
		const last = <T extends BookEvent['type']>(type: T) =>
			bookEvents.findLast((event) => event.type === type) as BookEventOfType<T> | undefined;

		const trigger = last('freeSpinTrigger');
		const reveal = last('reveal');
		if (!trigger) {
			if (reveal) settleReels(reveal.board);
			return;
		}

		// the pillows that started it, on the board they landed on; then the board as it was left
		const triggerReveal = bookEvents.findLast(
			(event) => event.type === 'reveal' && event.index < trigger.index,
		) as BookEventOfType<'reveal'> | undefined;
		if (triggerReveal) settleReels(triggerReveal.board);
		await playBookEvent(trigger, { bookEvents });
		if (reveal && reveal !== triggerReveal) settleReels(reveal.board);

		// the sleepers: those the pillows brought, and every rabbit that has fallen since
		const enter = last('rabbitsEnter');
		const flops = bookEvents.filter(
			(event): event is BookEventOfType<'rabbitFlop'> =>
				event.type === 'rabbitFlop' && event.index > trigger.index,
		);
		const sleepers = [
			...(enter?.rabbits ?? []).map((rabbit) => ({ cells: rabbit.cells, number: rabbit.number })),
			...flops.map((event) => ({ cells: [event.at, ...event.cells], number: event.number })),
		];
		// every number as the last rabbit to come left it (the earlier ones have doubled since)
		const numbers = flops.at(-1)?.numbers ?? sleepers.map((rabbit) => rabbit.number);
		placeSleepers(
			sleepers.map((rabbit, index) => ({
				cells: rabbit.cells.map(toCell),
				number: numbers[index] ?? rabbit.number,
			})),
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
