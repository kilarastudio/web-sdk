import type { BetType } from 'rgs-requests';

import type { SymbolName, RawSymbol, GameType, Position } from './types';

// The books' events (math-sdk/games/floppy_lop/game_events.py; their order is the one
// verify_books.py checks). Positions count the padding row above the board, so the visible rows
// are 1 to 5.

type BookEventReveal = {
	index: number;
	type: 'reveal';
	// seven symbols per reel: the padding row above, the five visible rows, the padding row below
	board: RawSymbol[][];
	paddingPositions: number[];
	anticipation: number[];
	gameType: GameType;
};

type BookEventWinInfo = {
	index: number;
	type: 'winInfo';
	totalWin: number;
	wins: {
		symbol: SymbolName;
		kind: number;
		win: number;
		positions: Position[];
		meta: {
			// the line (1 to 15), the rabbits it crosses (by `id`) and the sum of their numbers,
			// which the line's pay is multiplied by (1 without a rabbit)
			lineIndex: number;
			multiplier: number;
			rabbits: number[];
			winWithoutMult: number;
		};
	}[];
};

type BookEventSetTotalWin = { index: number; type: 'setTotalWin'; amount: number };
type BookEventSetWin = { index: number; type: 'setWin'; amount: number; winLevel: number };
type BookEventFinalWin = { index: number; type: 'finalWin'; amount: number };
type BookEventWincap = { index: number; type: 'wincap'; amount: number };

type BookEventFreeSpinTrigger = {
	index: number;
	type: 'freeSpinTrigger';
	totalFs: number;
	positions: Position[];
};

type BookEventFreeSpinRetrigger = {
	index: number;
	type: 'freeSpinRetrigger';
	totalFs: number;
	positions: Position[];
};

type BookEventUpdateFreeSpin = {
	index: number;
	type: 'updateFreeSpin';
	amount: number;
	total: number;
};

type BookEventFreeSpinEnd = {
	index: number;
	type: 'freeSpinEnd';
	amount: number;
	winLevel: number;
};

// Flop Time starts: the rabbits the pillows bring, asleep. Each rabbit's cells, the cell it
// landed on first, and the number it carries.
type BookEventRabbitsEnter = {
	index: number;
	type: 'rabbitsEnter';
	rabbits: { cells: Position[]; number: number }[];
};

// A rabbit lands on `at` and falls onto `cells` (none: no room, it stays on one cell), which
// turn wild. `id` is its place among the round's rabbits (winInfo names rabbits by it) and
// `number` what it carries; `numbers` is every rabbit's number after it came: in Flop Time the
// ones already asleep have just doubled (Fluffle). `guaranteed`: the never-alone rule brought it,
// it was not on the revealed board. `asleep`: it stays (Flop Time). `extraSpins`: the free spins
// its arrival adds.
type BookEventRabbitFlop = {
	index: number;
	type: 'rabbitFlop';
	at: Position;
	cells: Position[];
	bigFlop: boolean;
	id: number;
	number: number;
	numbers: number[];
	guaranteed: boolean;
	asleep: boolean;
	extraSpins: number;
};

// customised: a round resumed in the middle of Flop Time
type BookEventCreateBonusSnapshot = {
	index: number;
	type: 'createBonusSnapshot';
	bookEvents: BookEvent[];
};

export type BookEvent =
	| BookEventReveal
	| BookEventWinInfo
	| BookEventSetTotalWin
	| BookEventSetWin
	| BookEventFinalWin
	| BookEventWincap
	| BookEventFreeSpinTrigger
	| BookEventFreeSpinRetrigger
	| BookEventUpdateFreeSpin
	| BookEventFreeSpinEnd
	| BookEventRabbitsEnter
	| BookEventRabbitFlop
	| BookEventCreateBonusSnapshot;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
