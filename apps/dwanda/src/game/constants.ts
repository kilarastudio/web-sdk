import _ from 'lodash';

import type { RawSymbol, SymbolName, SymbolState } from './types';

export const SYMBOL_SIZE = 80;

export const REEL_PADDING = 0.5;

const PAYING: SymbolName[] = ['P1', 'D2', 'P3', 'D4', 'P2', 'D1', 'P4', 'D3'];

// The board shown before the first spin (a padding symbol above and below every reel). No two
// neighbours are the same symbol, so it shows no win.
export const INITIAL_BOARD: RawSymbol[][] = _.range(7).map((reel) =>
	_.range(9).map((row) => ({ name: PAYING[(reel * 3 + row * 2) % PAYING.length] })),
);

export const BOARD_DIMENSIONS = { x: INITIAL_BOARD.length, y: INITIAL_BOARD[0].length - 2 };

export const BOARD_SIZES = {
	width: SYMBOL_SIZE * BOARD_DIMENSIONS.x,
	height: SYMBOL_SIZE * BOARD_DIMENSIONS.y,
};

// How much larger than its own units the board is drawn, and where its middle sits down the main
// layout, per layout: as large as the screen allows with the HUD, the counter and the win amount
// above it. Where the screen is wide the board sits above the middle so its last row clears the
// bet bar; on an upright phone it sits below the middle, which leaves the two sides room above it.
export const BOARD_PLACE = {
	portrait: { scale: 1.3, y: 0.52 },
	landscape: { scale: 1.12, y: 0.465 },
	tablet: { scale: 1.0, y: 0.455 },
	desktop: { scale: 1.0, y: 0.455 },
};

// How much of its cell a symbol's square takes: the rest is where the territory's colour shows.
export const SYMBOL_BOX = 0.7;

export const INITIAL_SYMBOL_STATE: SymbolState = 'static';

const SPIN_OPTIONS_SHARED = {
	reelFallInDelay: 80,
	reelPaddingMultiplierNormal: 1.25,
	reelPaddingMultiplierAnticipated: 18,
	reelFallOutDelay: 145,
};

export const SPIN_OPTIONS_DEFAULT = {
	...SPIN_OPTIONS_SHARED,
	symbolFallInSpeed: 3.5,
	symbolFallInInterval: 30,
	symbolFallInBounceSpeed: 0.15,
	symbolFallInBounceSizeMulti: 0.5,
	symbolFallOutSpeed: 3.5,
	symbolFallOutInterval: 20,
};

export const SPIN_OPTIONS_FAST = {
	...SPIN_OPTIONS_SHARED,
	symbolFallInSpeed: 7,
	symbolFallInInterval: 0,
	symbolFallInBounceSpeed: 0.3,
	symbolFallInBounceSizeMulti: 0.25,
	symbolFallOutSpeed: 7,
	symbolFallOutInterval: 0,
};

// Grey box: every symbol is a square with its math name on it. The side is the whole mechanic, so
// it reads twice over: phoenix symbols are light and warm with a "▲", dragon symbols dark and cool
// with a "▼". Rank 1 is the outermost shade of each side; the scatter is the only white one. The
// two side colours are stand-ins to tell the sides apart, not a palette.
export const GREY = {
	canvas: 0x15171b,
	canvasFeature: 0x1d2027,
	board: 0x0d0e11,
	cell: 0x23262c,
	line: 0x3a3e46,
	text: 0xf3f4f6,
	textDark: 0x0e1014,
	muted: 0x8a92a0,
};

export type Side = 'phoenix' | 'dragon';

export const SIDE_GLYPH: Record<Side, string> = { phoenix: '▲', dragon: '▼' };

// The territory's two colours, and a darker shade of each for the stand-in characters.
export const SIDE_COLOR: Record<Side, number> = { phoenix: 0xff6a1f, dragon: 0x19b8d8 };
export const SIDE_SHADE: Record<Side, number> = { phoenix: 0xb8400a, dragon: 0x0c7388 };
export const SIDE_NAME: Record<Side, string> = { phoenix: 'PHOENIX', dragon: 'DRAGON' };

export const SYMBOL_LOOK: Record<
	SymbolName,
	{ fill: number; text: number; label: string; side: Side | null }
> = {
	P1: { fill: 0xffe6cf, text: GREY.textDark, label: 'P1', side: 'phoenix' },
	P2: { fill: 0xf3cfae, text: GREY.textDark, label: 'P2', side: 'phoenix' },
	P3: { fill: 0xdfb692, text: GREY.textDark, label: 'P3', side: 'phoenix' },
	P4: { fill: 0xc79f7c, text: GREY.textDark, label: 'P4', side: 'phoenix' },
	D1: { fill: 0x14303a, text: GREY.text, label: 'D1', side: 'dragon' },
	D2: { fill: 0x23434e, text: GREY.text, label: 'D2', side: 'dragon' },
	D3: { fill: 0x345762, text: GREY.text, label: 'D3', side: 'dragon' },
	D4: { fill: 0x486b76, text: GREY.text, label: 'D4', side: 'dragon' },
	S: { fill: 0xffffff, text: GREY.textDark, label: 'S', side: null },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const SCATTER_LAND_SOUND_MAP = {
	1: 'sfx_scatter_stop_1',
	2: 'sfx_scatter_stop_2',
	3: 'sfx_scatter_stop_3',
	4: 'sfx_scatter_stop_4',
	5: 'sfx_scatter_stop_5',
} as const;

// Territory (math-sdk/games/dwanda/readme.txt): `marks` values of the territory event.
export const MARK = { none: 0, phoenix: 1, dragon: 2, clash: 3 } as const;

// The Duel's three tiers, set by the scatters that start it (`tier` of the territory "start"
// event). Their names stay English in every language.
export type Tier = 'duel' | 'blaze' | 'eclipse';

export const TIERS: Record<Tier, { name: string; short: string; scatters: number }> = {
	duel: { name: 'THE DUEL', short: 'DUEL', scatters: 3 },
	blaze: { name: 'BLAZE', short: 'BLAZE', scatters: 4 },
	eclipse: { name: 'ECLIPSE', short: 'ECLIPSE', scatters: 5 },
};
