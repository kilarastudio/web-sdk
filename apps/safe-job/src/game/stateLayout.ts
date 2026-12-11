import { stateUi } from 'state-shared';
import { createLayout } from 'utils-layout';

import { BOARD_SIZES, BOARD_FRAME, BOARD_STRIPS, SIDE_MIN, DIAL_BAND } from './constants';

const layout = createLayout({
	backgroundRatio: {
		normal: 2039 / 1000,
		portrait: 1242 / 2208,
	},
	mainSizesMap: {
		desktop: { width: 1422, height: 800 },
		tablet: { width: 1000, height: 1000 },
		landscape: { width: 1600, height: 900 },
		portrait: { width: 800, height: 1422 },
	},
});

// What the board keeps clear, in CSS px: from the screen's sides, and from the HUD's header and
// controls.
const FIT = { edge: 8, gap: 12 };
const PANEL = {
	width: BOARD_SIZES.width + BOARD_FRAME * 2,
	height: BOARD_SIZES.height + BOARD_FRAME * 2,
};

type Area = { x: number; y: number; width: number; height: number };

// The board on the screen, in canvas px: `x`, `y` is the top-left corner of the first cell and
// `scale` the CSS px per board unit. The reels are the focus (studio rule): the board is as large
// as the HUD leaves room for, and what stands beside it takes the room that is left.
//   wide     the board in the middle at full height; the dial and the Safecracker in the left
//            margin (`dial`), the words in the right one (`notes`)
//   stacked  the board as wide as the screen; the dial and the Safecracker in a band above it,
//            the words in strips right above and below the board
// Whichever of the two gives the larger board is used, so a phone held upright, a phone on its
// side, a tablet and a desktop all get their own.
const boardLayout = () => {
	const canvas = layout.stateLayoutDerived.canvasSizes();
	const { top, bottom, side } = stateUi.hudInset;
	const room = {
		x: side + FIT.edge,
		y: top + FIT.gap,
		width: Math.max(1, canvas.width - (side + FIT.edge) * 2),
		height: Math.max(1, canvas.height - bottom - top - FIT.gap * 2),
	};
	const strips = BOARD_STRIPS.top + BOARD_STRIPS.bottom;
	const wideScale = Math.min(
		room.height / PANEL.height,
		room.width / (PANEL.width + SIDE_MIN * 2),
	);
	const stackedScale = Math.min(
		room.width / PANEL.width,
		room.height / (PANEL.height + strips + DIAL_BAND.min),
	);
	const stacked = stackedScale > wideScale;
	const scale = Math.max(0.05, stacked ? stackedScale : wideScale);
	const panel = { x: 0, y: 0, width: PANEL.width * scale, height: PANEL.height * scale };
	let dial: Area;
	let notes: Area;

	panel.x = canvas.width / 2 - panel.width / 2;
	if (stacked) {
		const fixed = panel.height + strips * scale;
		const band = Math.min(DIAL_BAND.max * scale, Math.max(DIAL_BAND.min * scale, room.height - fixed)); // prettier-ignore
		const start = room.y + Math.max(0, room.height - fixed - band) / 2;
		panel.y = start + band + BOARD_STRIPS.top * scale;
		dial = { x: room.x, y: start, width: room.width, height: band };
		notes = { x: panel.x, y: panel.y, width: panel.width, height: panel.height };
	} else {
		panel.y = room.y + (room.height - panel.height) / 2;
		const margin = Math.max(1, panel.x - room.x - FIT.gap);
		dial = { x: room.x, y: panel.y, width: margin, height: panel.height };
		notes = { x: panel.x + panel.width + FIT.gap, y: panel.y, width: margin, height: panel.height }; // prettier-ignore
	}

	return {
		scale,
		x: panel.x + BOARD_FRAME * scale,
		y: panel.y + BOARD_FRAME * scale,
		width: BOARD_SIZES.width * scale,
		height: BOARD_SIZES.height * scale,
		centre: { x: panel.x + panel.width / 2, y: panel.y + panel.height / 2 },
		panel,
		stacked,
		dial,
		notes,
	};
};

export const { stateLayout } = layout;
export const stateLayoutDerived = { ...layout.stateLayoutDerived, boardLayout };
