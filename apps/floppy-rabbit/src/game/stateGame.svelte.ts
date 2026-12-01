import type { Cell, GameType } from './types';

export type RabbitPose = 'land' | 'flop' | 'bigflop';

// A rabbit on the board. `cells` starts with the cell it landed on (its hind end when it lies);
// `dir` is the side it fell to (0: it stands, no room). The rest is its animation, in board
// units: an offset, a turn round `pivot`, a squash (x, y) about its feet, and its opacity.
export type Rabbit = {
	id: number;
	cells: Cell[];
	dir: -1 | 0 | 1;
	pose: RabbitPose;
	asleep: boolean;
	dx: number;
	dy: number;
	pivot: 'feet' | 'corner';
	rotation: number;
	squashX: number;
	squashY: number;
	alpha: number;
};

export const cellKey = ({ reel, row }: Cell) => `${reel}:${row}`;

export const stateGame = $state({
	gameType: 'basegame' as GameType,
	// the rabbits on the board: in the base game until the next spin, in Flop Time asleep until
	// the feature ends
	rabbits: [] as Rabbit[],
	// the cells under a rabbit, wild: the wild cell tone (a blanket in Flop Time), by cellKey,
	// each with its opacity as it comes and goes. The tone is opaque: it covers the reel symbol
	// there, and in Flop Time the reels spin on under the blanket.
	covers: {} as Record<string, number>,
	// the last win's cells, ringed in Kilau until the next spin; `pulse` runs 0 to 1 as the
	// symbols on them grow a little and back (`pop`: more, for the pillows that start Flop Time)
	win: { cells: {} as Record<string, boolean>, alpha: 0, pulse: 0, pop: false },
	// Flop Time's multiplier: 2^(rabbits asleep − 1); `pop` runs 0 to 1 as it changes
	fluffle: { show: false, value: 1, pop: 0, glow: 0 },
	// a word over the board for a moment ("+5 FREE SPINS")
	message: { text: '', alpha: 0, rise: 0 },
});

let nextRabbitId = 1;
export const newRabbitId = () => nextRabbitId++;
