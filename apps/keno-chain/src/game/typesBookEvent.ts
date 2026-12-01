import type { BetType } from 'rgs-requests';

import type { Level } from './keno';

// math-sdk/games/keno_chain/readme.txt, "Books"
type BookEventDraw = {
	index: number;
	type: 'draw';
	level: Level;
	picks: number;
	// the balls of the regular draw
	draws: number;
	// balls drawn after them while the chain was alive (0 to 5)
	extra: number;
	// the book's own picks, ascending
	selected: number[];
	// the book's lucky numbers (marked numbers that were not picked), ascending
	kilau: number[];
	// the multiplier each lucky number shows on its tile, in the order of "kilau"
	kilauValues: number[];
	// a level that marks 1 lucky number marks 3 in this round (never in Chain Max, which always
	// marks 3)
	kilauRound: boolean;
	// the numbers drawn, in order: the regular draw, then the extra balls
	numbers: number[];
	// 1 = hit, 2 = lucky ball, 0 = miss, in draw order
	pattern: number[];
	hits: number;
	// the best run of hits
	streak: number;
	round?: undefined;
	// lucky balls drawn
	kilauHits: number;
	// the streak multiplier: the ladder's value for the best run
	multiplier: number;
	// the values of the lucky balls drawn, added up (1 when none was drawn)
	luckyMultiplier: number;
	// hundredths of the base bet, before the multipliers
	pay: number;
};

// Unbroken Chain and Golden Chain: a purchase is five draws on the same numbers, each a "draw"
// event with these fields beside the ones above (no "streak": the chain replaces the run).
type BookEventBonusDraw = Omit<BookEventDraw, 'streak' | 'round'> & {
	// this draw's place in the purchase, from 1, and how many draws the purchase has
	round: number;
	rounds: number;
	// the chain before this draw and after its hits were added; links are never lost
	linksBefore: number;
	links: number;
	// here "multiplier" is the chain multiplier after this draw's hits
	// this draw's win and the purchase's total so far, in hundredths of the base bet
	win: number;
	total: number;
};

type BookEventFinalWin = {
	index: number;
	type: 'finalWin';
	// hundredths of the base bet: pay × streak multiplier × lucky multiplier (a bonus level: the
	// sum of its five draws), at most the mode's top win
	amount: number;
};

export type BookEvent = BookEventDraw | BookEventBonusDraw | BookEventFinalWin;
export type BookEventBonus = BookEventBonusDraw;
// a draw of the base game (not one of a bonus round's five)
export type BookEventBase = BookEventDraw;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
