import type { BetType } from 'rgs-requests';

import type { SymbolName, RawSymbol, GameType, Position } from './types';

// The books' events (math-sdk/games/floppy_rabbit/game_events.py; their order is the one
// verify_books.py checks). Positions count the padding row above the board, so the visible rows
// are 1 to 4.

type BookEventReveal = {
	index: number;
	type: 'reveal';
	// six symbols per reel: the padding row above, the four visible rows, the padding row below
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
			// the symbol's ways, and how many of them run through a rabbit (those pay × Fluffle)
			ways: number;
			fluffleWays: number;
			globalMult: number;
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
// landed on first; `fluffle` is the multiplier they make.
type BookEventRabbitsEnter = {
	index: number;
	type: 'rabbitsEnter';
	rabbits: Position[][];
	fluffle: number;
};

// A rabbit lands on `at` and falls onto `cells` (none: no room, it stays on one cell), which
// turn wild. `guaranteed`: the never-alone rule brought it, it was not on the revealed board. In
// Flop Time it falls asleep: `asleep` and `fluffle` are the counts afterwards (0 and 1 in the
// base game).
type BookEventRabbitFlop = {
	index: number;
	type: 'rabbitFlop';
	at: Position;
	cells: Position[];
	bigFlop: boolean;
	guaranteed: boolean;
	asleep: number;
	fluffle: number;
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
