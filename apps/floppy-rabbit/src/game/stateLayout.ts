import { stateUi } from 'state-shared';
import { createLayout } from 'utils-layout';

import { BOARD_SIZES, PANEL_PAD, PANEL_SIZES } from './constants';

const layout = createLayout({
	backgroundRatio: {
		normal: 1920 / 1080,
		portrait: 1080 / 1920,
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
// Portrait phones: the board is as wide as the screen allows and its top stands at a quarter of
// the screen's height, so the tree's crown shows above it and the hammock hangs in the band
// between the board and the spin controls (style.md, Background). Never closer to the header
// than the Fluffle badge needs.
const PORTRAIT_TOP = 0.25;
const PORTRAIT_BADGE_ROOM = 64;

// The board on the screen, in canvas px: `x`, `y` is the top-left corner of the first cell,
// `scale` CSS px per board unit. The reels are the focus (studio rule): the board is as large as
// the HUD leaves room for.
const boardLayout = () => {
	const canvas = layout.stateLayoutDerived.canvasSizes();
	const { top, bottom, side } = stateUi.hudInset;
	const portrait = layout.stateLayoutDerived.layoutType() === 'portrait';
	let scale: number;
	let panelTop: number;

	if (portrait) {
		const roomTop = Math.max(canvas.height * PORTRAIT_TOP, top + PORTRAIT_BADGE_ROOM);
		const roomBottom = canvas.height - bottom - FIT.gap;
		scale = Math.min(
			(canvas.width - FIT.edge * 2) / PANEL_SIZES.width,
			Math.max(0, roomBottom - roomTop) / PANEL_SIZES.height,
		);
		panelTop = roomTop;
	} else {
		const roomTop = top + FIT.gap;
		const roomBottom = canvas.height - bottom - FIT.gap;
		const roomWidth = canvas.width - (side + FIT.edge) * 2;
		scale = Math.min(
			roomWidth / PANEL_SIZES.width,
			Math.max(0, roomBottom - roomTop) / PANEL_SIZES.height,
		);
		panelTop = roomTop + (roomBottom - roomTop - PANEL_SIZES.height * scale) / 2;
	}

	scale = Math.max(scale, 0.05);
	const panel = {
		x: canvas.width / 2 - (PANEL_SIZES.width * scale) / 2,
		y: panelTop,
		width: PANEL_SIZES.width * scale,
		height: PANEL_SIZES.height * scale,
	};

	return {
		scale,
		x: panel.x + PANEL_PAD * scale,
		y: panel.y + PANEL_PAD * scale,
		width: BOARD_SIZES.width * scale,
		height: BOARD_SIZES.height * scale,
		panel,
		centre: { x: panel.x + panel.width / 2, y: panel.y + panel.height / 2 },
		portrait,
	};
};

export const { stateLayout } = layout;
export const stateLayoutDerived = { ...layout.stateLayoutDerived, boardLayout };
