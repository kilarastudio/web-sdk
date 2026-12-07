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
// width, `side` the whole picture with its corner posts, which stand out past the rails.
export const FRAME = { inner: 10, rail: 42, side: 1168.8 };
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
		// the bed: the sheet that shows between the pads and the buttons that tuft it
		bed: { sheet: 0x4f8f63, button: 0xfff8e3 },
	},
	flop: {
		cells: [0xf7e6bf, 0xf1dcaa],
		// a sleeping rabbit lies on a blanket: pale blue, so the sleepers read as staying
		wild: 0xcfe0ea,
		sky: 0xf0a85a,
		quilt: { border: 0xc79a55, seam: 0xad7f3f, stitch: 0xfff0cf, outline: 0x3a2418 },
		bed: { sheet: 0x8a5740, button: 0xfff0cf },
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

// The pillow is drawn a little larger than its cell (style.md: it breaks the cell edge).
export const SYMBOL_SCALE: Partial<Record<RawSymbol['name'], number>> = { S: 1.08 };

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
