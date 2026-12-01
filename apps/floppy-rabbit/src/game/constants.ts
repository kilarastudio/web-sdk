import _ from 'lodash';

import type { PayingSymbol, RawSymbol } from './types';

// The board: 5 reels × 4 rows of square cells on a panel, in board units. A cell is 200 units,
// the size every symbol SVG is drawn at (viewBox 0 0 200 200), so a symbol fills its cell 1:1.
export const REELS = 5;
export const ROWS = 4;
export const CELL = 200;
export const GAP = 10;
export const PITCH = CELL + GAP;
// the panel's border round the cells
export const PANEL_PAD = 20;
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

// The style sheet's Palette (docs/style.md): B · Padang for the base game, A · Sore for Flop Time.
// Symbols and the rabbit keep B's colours in both; only the world and the board change.
export const PALETTE = {
	outline: 0x1f2a44,
	kilau: 0xffc53d,
	malam: 0x0e1014,
	kertas: 0xf3f4f6,
	kabut: 0x8a92a0,
	base: {
		panel: 0x1f2a44,
		panelAlpha: 0.45,
		cells: [0xf5fbef, 0xe7f4dd],
		scatter: 0xfffbe0,
		wild: 0xffe08a,
		sky: 0x7cc8f4,
	},
	flop: {
		panel: 0x3a2418,
		panelAlpha: 0.55,
		cells: [0xf7e6bf, 0xf1dcaa],
		scatter: 0xfff3d6,
		// a sleeping rabbit lies on a blanket: pale blue, so the sleepers read as staying
		wild: 0xcfe0ea,
		sky: 0xf0a85a,
	},
} as const;

export const FONT =
	"'Geist Variable', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const PAYING: PayingSymbol[] = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4'];

// The board before the first spin, a padding symbol above and below every reel: no win, one
// pillow.
const INITIAL_NAMES = [
	['L2', 'H1', 'L3', 'H4', 'L1', 'L4'],
	['H3', 'L4', 'H2', 'L1', 'S', 'L2'],
	['L1', 'H2', 'L4', 'H3', 'L2', 'H1'],
	['H4', 'L3', 'H1', 'L2', 'H3', 'L1'],
	['L3', 'H4', 'L1', 'H2', 'L4', 'H3'],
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

// Flop Time: rabbits per pillow count, and the Fluffle cap (math-sdk/games/floppy_rabbit/MATH.md)
export const RABBITS_BY_PILLOWS = (pillows: number) => (pillows >= 5 ? 3 : pillows === 4 ? 2 : 1);
export const FLUFFLE_CAP = 256;
export const fluffleOf = (asleep: number) =>
	Math.min(2 ** Math.max(0, asleep - 1), FLUFFLE_CAP);
