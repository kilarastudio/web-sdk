import _ from 'lodash';

import type { RawSymbol, SymbolName } from './types';

export const SYMBOL_SIZE = 120;

const PAYING: SymbolName[] = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4'];

// The board shown before the first spin (a padding symbol above and below every reel). Reel 1
// only holds even steps of the list and reel 2 only odd ones, so no line can win.
export const INITIAL_BOARD: RawSymbol[][] = _.range(5).map((reel) =>
	_.range(7).map((row) => ({ name: PAYING[(reel * 3 + row * 2) % PAYING.length] })),
);

export const BOARD_DIMENSIONS = { x: INITIAL_BOARD.length, y: INITIAL_BOARD[0].length - 2 };

export const BOARD_SIZES = {
	width: SYMBOL_SIZE * BOARD_DIMENSIONS.x,
	height: SYMBOL_SIZE * BOARD_DIMENSIONS.y,
};

// What stands round the board, in board units (game/stateLayout.ts lays them out). The frame is
// the board's own edge. On a tall screen the words stand in strips above and below the board and
// the dial with the Safecracker in a band above; on a wide screen the dial stands in the left
// margin and the words in the right one, so the board keeps the whole height.
export const BOARD_FRAME = 6;
export const BOARD_STRIPS = { top: 48, bottom: 70 };
export const SIDE_MIN = 250;
export const DIAL_BAND = { min: 230, max: 500 };

// The drop onto the board (game/reels.svelte.ts; Floppy Lop's reel motion, its distances brought
// to this board's cell size). On the press every symbol rises `liftBy` over `lift` ms and the
// board is cleared: every old symbol falls out through the bottom edge, the columns `col` ms
// apart, each symbol `row` ms after the one below it. When the result is in the new symbols rain
// in: the first column's bottom symbol lands `first` ms plus one fall after the clearing begins,
// each next column's `stagger` ms after the one before, and in a column each symbol lands `row`
// ms after the one below it; a column that may bring the scatter that starts The Job `wait` ms
// later still, its symbols floating down slowly. Everything falls under gravity with air drag:
// speed builds at `g` (units/ms²) towards a soft top speed `vt` (units/ms) and never passes it.
export const DROP = {
	normal: {
		lift: 120,
		liftBy: 7,
		out: { col: 30, row: 20, fall: { g: 0.017, vt: 2.9 } },
		first: 120,
		stagger: 150,
		row: 38,
		fall: { g: 0.016, vt: 2.6 },
	},
	turbo: {
		lift: 50,
		liftBy: 5,
		out: { col: 10, row: 8, fall: { g: 0.04, vt: 3.4 } },
		first: 40,
		stagger: 50,
		row: 16,
		fall: { g: 0.034, vt: 3 },
	},
	// the stop button: every column that has not let go and is not awaited pours in at once
	slam: {
		out: { col: 8, row: 6, fall: { g: 0.057, vt: 3.4 } },
		stagger: 25,
		row: 12,
		fall: { g: 0.057, vt: 3.2 },
	},
	anticipation: { wait: 1000, row: 40, fall: { g: 0.0046, vt: 0.91 } },
	// how far a new symbol falls: one board height
	distance: BOARD_SIZES.height,
	// No two symbols fall alike. Shares of a row gap an old symbol lets go early or late (`out`)
	// and a new one lands early or late (`land`); of the column gap a column's beat moves (`beat`);
	// of its top speed a symbol is faster or slower (`speed`). An old symbol turns up to `tumble`
	// (radians) and drifts up to `drift` units sideways as it falls out; a new one comes in turned
	// up to `tilt` and `side` units off its line, straight and in line as it lands, then rocks
	// back `rock` of its tilt; it gives `give` more or less than the usual.
	loose: {
		out: 0.9,
		land: 0.32,
		beat: 0.14,
		speed: 0.07,
		tumble: 0.3,
		drift: 9,
		tilt: 0.16,
		side: 7,
		rock: 0.45,
		give: 0.3,
	},
	// a falling symbol is this much longer at top speed; a lifted one `lifted`
	stretch: 0.06,
	lifted: 0.04,
	// how much flatter a symbol is at the deepest of its landing, and how long the landing takes
	give: 0.1,
	sink: { length: 320, deepest: 0.18 },
} as const;

// Grey box: every symbol is a square in its own shade of grey with its math name on it. High
// symbols are lighter than low ones. The crew are white squares with their letter and their
// multiplier; the scatter is the only black square with a white edge.
export const GREY = {
	canvas: 0x15171b,
	canvasFeature: 0x1d2027,
	board: 0x0d0e11,
	cell: 0x23262c,
	line: 0x3a3e46,
	text: 0xf3f4f6,
	textDark: 0x0e1014,
	muted: 0x8a92a0,
	crew: 0xffffff,
	// the Muscle's door and the Driver's car: objects, not portraits
	steel: 0x9aa1ad,
	steelDark: 0x5b616c,
	figure: 0x666b74,
};

export const CREW = ['WD', 'WC', 'WM'] as const;
export type CrewName = (typeof CREW)[number];
export const isCrew = (name: string): name is CrewName =>
	(CREW as readonly string[]).includes(name);

// The crew's letters on the board and their names in the menus (math-sdk/games/safe_job/readme.txt).
export const CREW_LOOK: Record<CrewName, { letter: string; name: string }> = {
	WD: { letter: 'D', name: 'DRIVER' },
	WC: { letter: 'S', name: 'SAFECRACKER' },
	WM: { letter: 'M', name: 'MUSCLE' },
};

// The Job's three tiers, by the scatters that start it. Names stay English in every language.
export const TIER_NAMES: Record<number, string> = { 3: 'THE JOB', 4: 'INSIDE JOB', 5: 'THE HEIST' };

// The Safecracker's ladder in The Job (math-sdk/games/safe_job/game_config.py); the board and
// the dial beside it show a climb one step at a time.
export const LADDER = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100, 150, 250, 500, 1000];
export const LADDER_TOP = LADDER[LADDER.length - 1];
// how long one step of a climb takes: more steps run faster, so a long climb is not a long wait
export const climbStep = (steps: number) => Math.max(150, 280 - 30 * (steps - 1));

export const SYMBOL_LOOK: Record<
	SymbolName,
	{ fill: number; text: number; label: string; edge?: number }
> = {
	H1: { fill: 0xd2d5da, text: GREY.textDark, label: 'H1' },
	H2: { fill: 0xb9bdc4, text: GREY.textDark, label: 'H2' },
	H3: { fill: 0xa0a5ad, text: GREY.textDark, label: 'H3' },
	H4: { fill: 0x878d96, text: GREY.textDark, label: 'H4' },
	L1: { fill: 0x666b74, text: GREY.text, label: 'L1' },
	L2: { fill: 0x50555d, text: GREY.text, label: 'L2' },
	L3: { fill: 0x3c4047, text: GREY.text, label: 'L3' },
	L4: { fill: 0x2e3137, text: GREY.text, label: 'L4' },
	WD: { fill: GREY.crew, text: GREY.textDark, label: 'D' },
	WC: { fill: GREY.crew, text: GREY.textDark, label: 'S' },
	WM: { fill: GREY.crew, text: GREY.textDark, label: 'M' },
	S: { fill: 0x000000, text: GREY.text, label: 'SCATTER', edge: GREY.text },
	// no symbol on the board: the math's name for a line of crew alone
	W: { fill: GREY.crew, text: GREY.textDark, label: 'W' },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const SCATTER_LAND_SOUND_MAP = {
	1: 'sfx_scatter_stop_1',
	2: 'sfx_scatter_stop_2',
	3: 'sfx_scatter_stop_3',
	4: 'sfx_scatter_stop_4',
	5: 'sfx_scatter_stop_5',
} as const;
