import _ from 'lodash';

import type { PayingSymbol, RawSymbol } from './types';

// The board: 5 reels × 5 rows of square cells on a panel, in board units. A cell is 200 units,
// the size every symbol SVG is drawn at (viewBox 0 0 200 200), so a symbol fills its cell 1:1.
export const REELS = 5;
export const ROWS = 5;
export const CELL = 200;
export const GAP = 10;
export const PITCH = CELL + GAP;
// The bed frame round the quilt (static/assets/bg/frame.webp, built by
// output/floppy-lop/final/board/v2/export.py in the stake-engine workspace, which prints these
// numbers): `inner` is the strip of sheet between the cells and the rails, `rail` the rails'
// width, `side` the square of the rails' tops with the corner posts, which stand out past the
// rails, `depth` the front face that shows below them, `px` the picture's pixels per board unit,
// `open` where the opening's middle lies in the picture (from its top-left corner, both ways).
// Rails 42 thick until 2026-12-07; the blind review: "a craft photo frame, not a solid main object".
export const FRAME = { inner: 10, rail: 58, side: 1210.4, depth: 16, px: 1.25, open: 605.2 };
// the room the board takes round its cells: to the rails' outer edge
export const PANEL_PAD = FRAME.inner + FRAME.rail;
export const BOARD_SIZES = {
	width: REELS * CELL + (REELS - 1) * GAP,
	height: ROWS * CELL + (ROWS - 1) * GAP,
};
export const PANEL_SIZES = {
	width: BOARD_SIZES.width + PANEL_PAD * 2,
	height: BOARD_SIZES.height + PANEL_PAD * 2,
};

// the top-left corner of a cell, in board units
export const cellX = (reel: number) => reel * PITCH;
export const cellY = (row: number) => row * PITCH;
// the middle of a cell and of the board
export const cellMiddle = ({ reel, row }: { reel: number; row: number }) => ({
	x: cellX(reel) + CELL / 2,
	y: cellY(row) + CELL / 2,
});
export const BOARD_MIDDLE = { x: BOARD_SIZES.width / 2, y: BOARD_SIZES.height / 2 };

// The style sheet's Palette (docs/style.md): B · Padang for the base game, A · Sore for Flop Time.
// Symbols and the rabbit keep B's colours in both; only the world and the board change.
export const PALETTE = {
	outline: 0x1f2a44,
	kilau: 0xffc53d,
	// the night-blue cloth under a landed pillow and down an awaited column
	night: 0x27407e,
	malam: 0x0e1014,
	kertas: 0xf3f4f6,
	base: {
		cells: [0xfbf5e1, 0xddefd0],
		wild: 0xffe08a,
		sky: 0x7cc8f4,
		// the quilt: its folded border, the seams between the patches, the stitches, its outline
		quilt: { border: 0x9ec98a, seam: 0x86b673, stitch: 0xfff8e3, outline: 0x1f2a44 },
		// the bed: the sheet that shows between the pads, close to the pads' own tones so the
		// board does not read as a grid (2026-12-08)
		bed: { sheet: 0xa9cfa6 },
	},
	flop: {
		cells: [0xf7e6bf, 0xf1dcaa],
		// a sleeping rabbit lies on a blanket: pale blue, so the sleepers read as staying
		wild: 0xcfe0ea,
		sky: 0xf0a85a,
		quilt: { border: 0xc79a55, seam: 0xad7f3f, stitch: 0xfff0cf, outline: 0x3a2418 },
		bed: { sheet: 0xcf9f6c },
	},
} as const;

export const FONT =
	"'Outfit Variable', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const PAYING: PayingSymbol[] = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4'];

// The board before the first spin, a padding symbol above and below every reel: no win, one
// pillow.
const INITIAL_NAMES = [
	['L2', 'H1', 'L3', 'H4', 'L1', 'L4', 'H2'],
	['H3', 'L4', 'H2', 'L1', 'S', 'L2', 'H4'],
	['L1', 'H2', 'L4', 'H3', 'L2', 'H1', 'L3'],
	['H4', 'L3', 'H1', 'L2', 'H3', 'L1', 'L4'],
	['L3', 'H4', 'L1', 'H2', 'L4', 'H3', 'L2'],
] as const;
export const INITIAL_BOARD: RawSymbol[][] = INITIAL_NAMES.map((reel) =>
	reel.map((name) => (name === 'S' ? { name, scatter: true } : { name })),
);

// a random paying symbol, for the stream that runs through a spinning reel
export const streamSymbol = (): RawSymbol => ({ name: _.sample(PAYING)! });

// How large a symbol is drawn in its cell. The pillow is a little larger than its cell
// (style.md: it breaks the cell edge), the highs touch its edge and the felt letters, which fill
// 0.61 of their picture, are scaled up to 0.8 (blind review 2026-12-08: "symbols fill 55 to 65%
// of their cell"; the user: "setuju semua saran"). A high is still larger than a low.
export const SYMBOL_SCALE: Partial<Record<RawSymbol['name'], number>> = {
	S: 1.1,
	H1: 1.06,
	H2: 1.06,
	H3: 1.06,
	H4: 1.06,
	L1: 1.3,
	L2: 1.3,
	L3: 1.3,
	L4: 1.3,
};

// Reel motion (docs/kilara/style-kilara.md, Motion): one curve per column, from rest, gathering
// speed, a steady run, slowing into place with no bounce. Columns land 200 ms apart; a column
// that may bring the last pillow lands about a second after the one before. Speeds in board
// units per ms, times in ms. `stop` is the length of the slowing-in, as a distance: the slowing
// takes 3 × distance / speed (a cubic ease-out that starts at the running speed).
export const SPIN = {
	normal: { speed: 4.2, gather: 180, firstStop: 560, stagger: 200, stop: 2.1 * PITCH },
	turbo: { speed: 6.4, gather: 110, firstStop: 280, stagger: 60, stop: 1.4 * PITCH },
	// the stop button: every column that is not waiting on a pillow lands as soon as it can
	slam: { stop: 0.9 * PITCH },
	anticipation: 1000,
} as const;

// The drop onto the bed (user, 2026-12-07: the spinning strip felt "junky"; they chose "B",
// docs/style.md, Reel motion). On the press every symbol breathes in (rises `liftBy` over `lift`
// ms) and, while the round is on its way, bobs gently. When the result is in the bed is cleared
// (`out`): every old symbol falls out through the bottom rail, the columns `col` ms apart, each
// symbol `row` ms after the one below it. Then the new symbols rain in: the first column's bottom
// symbol lands `first` ms plus one fall after the clearing begins, each next column's `stagger`
// ms after the one before, and in a column each symbol lands `row` ms after the one below it; a
// column that may bring the last pillow `wait` ms later still, its symbols floating down slowly.
// Everything falls under gravity with air drag: speed builds at `g` (units/ms²) towards a soft
// top speed `vt` (units/ms) and never passes it. (2026-12-08: until then each column fell as one
// tight stack of old and new symbols, 10 ms apart, so the bed never showed a hole; the user:
// "masih tidak satisfying".)
export const DROP = {
	normal: {
		lift: 120,
		liftBy: 12,
		out: { col: 30, row: 20, fall: { g: 0.03, vt: 5 } },
		first: 120,
		stagger: 150,
		row: 38,
		fall: { g: 0.028, vt: 4.6 },
	},
	turbo: {
		lift: 50,
		liftBy: 8,
		out: { col: 10, row: 8, fall: { g: 0.07, vt: 6 } },
		first: 40,
		stagger: 50,
		row: 16,
		fall: { g: 0.06, vt: 5.2 },
	},
	// the stop button: every column that has not let go and is not awaited pours in at once
	slam: {
		out: { col: 8, row: 6, fall: { g: 0.1, vt: 6 } },
		stagger: 25,
		row: 12,
		fall: { g: 0.1, vt: 5.6 },
	},
	// `clear`: an awaited column's old symbols let go this long before its new ones come
	anticipation: { wait: 1000, row: 40, clear: 80, fall: { g: 0.008, vt: 1.6 } },
	// how far a new symbol falls: one board height
	distance: BOARD_SIZES.height + GAP,
	// while the round is on its way the lifted symbols bob this far, once every `period` ms
	// (a cell starts its bob `col` of a period after the column on its left, `row` after the cell
	// above it: a wave runs over the waiting board)
	bob: { by: 5, period: 900, wave: { col: 0.14, row: 0.09 } },
	// No two symbols fall alike (user, 2026-12-08: "terlalu static, tidak kesan random atau
	// dinamis nya"). Shares of a row gap an old symbol lets go early or late (`out`) and a new one
	// lands early or late (`land`); of the column gap a column's beat moves (`beat`); of its top
	// speed a symbol is faster or slower (`speed`). An old symbol turns up to `tumble` (radians) and
	// drifts up to `drift` units sideways as it falls out; a new one comes in turned up to `tilt`
	// and `side` units off its line, straight and in line as it touches its pad, then rocks back
	// `rock` of its tilt as it sinks; it sinks `give` deeper or shallower than its kind.
	loose: {
		out: 0.9,
		land: 0.32,
		beat: 0.14,
		speed: 0.07,
		tumble: 0.3,
		drift: 16,
		tilt: 0.16,
		side: 12,
		rock: 0.45,
		give: 0.3,
	},
	// a falling soft symbol is this much longer at top speed; a lifted one `lifted`
	stretch: 0.06,
	lifted: 0.04,
	// the sink into the pad after a symbol lands: deepest at `deepest` of `length` ms
	sink: { length: 320, deepest: 0.18 },
} as const;

// The 15 lines: the row each one takes on reels 1 to 5, 0 the top row (readme.txt of the math).
export const LINES = [
	[0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [2, 2, 2, 2, 2], [3, 3, 3, 3, 3], [4, 4, 4, 4, 4],
	[0, 1, 2, 1, 0], [4, 3, 2, 3, 4], [1, 2, 3, 2, 1], [3, 2, 1, 2, 3], [2, 1, 0, 1, 2],
	[2, 3, 4, 3, 2], [0, 0, 1, 0, 0], [4, 4, 3, 4, 4], [1, 0, 0, 0, 1], [3, 4, 4, 4, 3],
] as const; // prettier-ignore

// Flop Time: the highest number a doubling can reach, the free spin on which a lone rabbit gets
// company, and rabbits per pillow count (math-sdk/games/floppy_lop/MATH.md)
export const NUMBER_CAP = 5000;
export const NEVER_ALONE_SPIN = 3;
// a high symbol's larger win act: five in a row, or a line a rabbit multiplied this much or more
export const BIG_WIN_TIMES = 10;
export const RABBITS_BY_PILLOWS = (pillows: number) => (pillows >= 5 ? 3 : pillows === 4 ? 2 : 1);
