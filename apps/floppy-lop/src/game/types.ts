import type config from './config';

export type SymbolName = keyof typeof config.symbols;
export type PayingSymbol = Exclude<SymbolName, 'W' | 'S'>;
// `left`: a rabbit that will fall to the left, drawn facing left on the reel (set by the game)
export type RawSymbol = { name: SymbolName; scatter?: boolean; wild?: boolean; left?: boolean };
export type BetMode = keyof typeof config.betModes;
export type GameType = (typeof config.gameTypes)[number];

// A board position as the books write it: the row counts the padding row above the board, so the
// visible rows are 1 to 4.
export type Position = {
	reel: number;
	row: number;
};

// A board cell as the game draws it: the visible rows are 0 to 3.
export type Cell = {
	reel: number;
	row: number;
};
