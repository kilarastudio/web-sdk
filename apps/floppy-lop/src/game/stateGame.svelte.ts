import type { Cell, GameType } from './types';

export type RabbitPose = 'land' | 'flop' | 'bigflop';

// what a rabbit's rig plays: an animation, looping or once, and the loop that follows a one-off
// (`mix`: seconds over which it eases in from what the rig was doing)
export type RabbitAct = { name: string; loop: boolean; next?: string; mix?: number; n: number };

// A rabbit on the board. `cells` are the cells it covers now, starting with the cell it landed
// on (its hind end when it lies); `dir` is the side it fell to (0: it stands, no room). `pose`
// picks its rig (land: sitting; flop and bigflop: lying, over two cells or enlarged over three)
// and `act` what that rig plays. While `frame` is 0 or more, that frame of the flop sheet shows
// instead of a rig, enlarged by `grow` (a Big Flop grows as it falls). `flip` mirrors it (-1: it
// fell to the left). The rest is its place: an offset in board units and its opacity.
// `number` is the multiplier it carries (0: not shown yet): a line win that crosses it pays times
// it. `numberPop` runs 0 to 1 as the number appears, `numberWin` as a win uses it. When the number
// doubles, `numberOld` is the number it had and `numberSwap` runs 0 to 1 as that one lifts off and
// the new one drops into its place.
export type Rabbit = {
	id: number;
	cells: Cell[];
	dir: -1 | 0 | 1;
	pose: RabbitPose;
	asleep: boolean;
	number: number;
	numberPop: number;
	numberWin: number;
	numberOld: number;
	numberSwap: number;
	act: RabbitAct;
	// the frame of the flop sheet it shows, and of the roll sheet (-1: its rig shows)
	frame: number;
	roll: number;
	// while it rolls: how far into the turn it is (0 lying, 1 turning), how high it is off the bed
	// (0 to 1) and how far it gives as it lands (0 to 1)
	rollOver: number;
	rollHop: number;
	rollGive: number;
	grow: number;
	flip: number;
	dx: number;
	dy: number;
	alpha: number;
	// while it falls: the cells it will lie on, so its number already stands over their middle
	lieOn?: Cell[];
};

// a winning symbol whose rig plays its win motion over its cell. `delay` (ms): its column's turn in
// the win's sweep from the left; `big`: the larger act of a five in a row or a line a rabbit
// multiplied ten times or more (highs only)
export type WinAct = Cell & { name: string; delay?: number; big?: boolean };

export const cellKey = ({ reel, row }: Cell) => `${reel}:${row}`;

export const stateGame = $state({
	gameType: 'basegame' as GameType,
	// the rabbits on the board: in the base game until the next spin, in Flop Time asleep until
	// the feature ends
	rabbits: [] as Rabbit[],
	// Fluffle, shown: a gold x2 on its way from the rabbit that has just come to a sleeper whose
	// number it doubles (board units; `progress` 0 to 1)
	doubles: [] as {
		id: number;
		from: { x: number; y: number };
		to: { x: number; y: number };
		progress: number;
	}[],
	// the cells under a rabbit, wild: the wild cell tone (a blanket in Flop Time), by cellKey,
	// each with its opacity as it comes and goes. The tone is opaque: it covers the reel symbol
	// there, and in Flop Time the reels spin on under the blanket.
	covers: {} as Record<string, number>,
	// a cover that is still spreading with a flopping rabbit: it grows across its cell from the
	// side the rabbit comes from (1: from the left edge, -1: from the right edge), fully opaque,
	// and its value in `covers` is how far it has got
	wipes: {} as Record<string, -1 | 1>,
	// the blankets of the last round's rabbits as they fall out with the old symbols: how far each
	// has fallen, by cellKey (game/reels.svelte.ts, ride)
	drops: {} as Record<string, number>,
	// the last win's cells, ringed in Kilau until the next spin; `pulse` runs 0 to 1 as the
	// win motion plays (`pop`: the pillows that start Flop Time). `acts` are the symbols whose
	// rigs play it, in place of their still pictures; `act` counts the wins, so the same cells
	// winning again play again. A win starts column by column from the left: `delays` is each
	// cell's turn (ms, by cellKey) and `span` how long the win is shown (ms), so a cell's stitches
	// are sewn from its own turn. `dim` runs 0 to 1 as the symbols that did not win darken.
	win: {
		cells: {} as Record<string, boolean>,
		// the winning lines, each as its cells from the left: a thread is sewn along each
		lines: [] as Cell[][],
		alpha: 0,
		// how much of the ribbons along the lines is left: all while the win is shown, none once it
		// is over (the gold piping round the winning pads stays until the next spin)
		thread: 1,
		pulse: 0,
		pop: false,
		// what the pillows of a `pop` play: `trigger` (Flop Time starts) or `win` (more free spins)
		popAct: 'trigger' as 'trigger' | 'win',
		acts: [] as WinAct[],
		act: 0,
		delays: {} as Record<string, number>,
		span: 900,
		dim: 0,
		// a win under the bet: it is marked and acknowledged, not celebrated (a smaller jump, the
		// rest of the board hardly dimmed)
		small: false,
	},
	// pillows whose rigs play their thump as their reel stops, in place of their still pictures;
	// `n` counts the landings
	thumps: { acts: [] as (WinAct & { id: number })[], n: 0 },
	// landed pillows that breathe while a column that may bring the last one is awaited (their
	// rigs' `wait` loop); `ending`: the waiting is over and they ease back to rest
	waits: { acts: [] as (WinAct & { id: number })[], ending: false, n: 0 },
	// high symbols that stir while the board is at rest, one at a time, each playing its rig's
	// `idle` (game/idle.svelte.ts)
	idles: { acts: [] as (WinAct & { id: number })[], n: 0 },
	// how much of the board shows: it goes away while the sun sets into Flop Time (0 to 1)
	board: { alpha: 1 },
	// a word over the board for a moment ("+5 FREE SPINS")
	message: { text: '', alpha: 0, rise: 0 },
});

let nextRabbitId = 1;
export const newRabbitId = () => nextRabbitId++;
