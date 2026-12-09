import * as PIXI from 'pixi.js';

import { FONT, PALETTE } from './constants';
import { TITLE_FONT, supportsTitleFont } from './gameFont';

// Words on the canvas are set in the game's own drawn letters (Floppy Cream, Floppy Gold) wherever
// those have every character of the line; a line they cannot set (another script, an accent) is
// drawn whole in the UI font with the same outline, so one line is never set in two fonts
// (2026-12-07: the reviewers' "standard fonts"; the canvas had been set in the UI font).
export const CREAM = 0xfff1d6;

export type GameLabel = {
	view: PIXI.Container;
	readonly text: string;
	set: (text: string) => void;
	// the scale at which the line is no wider than `width`, never more than 1
	fit: (width: number) => number;
	// the line's width and height at scale 1
	width: () => number;
	height: () => number;
};

export const gameLabel = (
	size: number,
	{
		font = TITLE_FONT,
		supports = supportsTitleFont,
		fill = CREAM,
		outline = PALETTE.outline,
	}: {
		font?: string;
		supports?: (text: unknown) => boolean;
		fill?: number;
		outline?: number;
	} = {},
): GameLabel => {
	const drawn = new PIXI.BitmapText({ text: '', style: { fontFamily: font, fontSize: size } });
	// Lazy fallback Text: only constructed when a string contains characters outside the game font
	// (e.g. non-Latin locales), avoiding unused canvas-backed PIXI.Text instances on every label.
	let plain: PIXI.Text | undefined;
	const view = new PIXI.Container();
	drawn.anchor.set(0.5);
	view.addChild(drawn);
	let shown = '';
	let cachedWidth = 1;
	let cachedHeight = 1;
	const width = () => cachedWidth;
	return {
		view,
		get text() {
			return shown;
		},
		set(text: string) {
			if (text === shown) return;
			shown = text;
			const game = supports(text);
			drawn.visible = game;
			if (game) {
				if (plain) plain.visible = false;
				drawn.text = text;
				cachedWidth = Math.max(1, drawn.width);
				cachedHeight = Math.max(1, drawn.height);
			} else {
				if (!plain) {
					plain = new PIXI.Text({
						text: '',
						style: {
							fontFamily: FONT,
							fontSize: size * 0.92,
							fontWeight: '800',
							fill,
							stroke: { color: outline, width: size * 0.11, join: 'round' },
						},
					});
					plain.anchor.set(0.5);
					view.addChild(plain);
				}
				plain.visible = true;
				plain.text = text;
				cachedWidth = Math.max(1, plain.width);
				cachedHeight = Math.max(1, plain.height);
			}
		},
		fit: (room: number) => Math.min(1, room / cachedWidth),
		width,
		height: () => cachedHeight,
	};
};

// one Z of a snore: drawn, cream with the navy outline
export const snoreGraphic = () => {
	const z = new PIXI.Graphics();
	z.moveTo(-16, -18).lineTo(16, -18).lineTo(-16, 18).lineTo(16, 18);
	z.stroke({ color: PALETTE.outline, width: 17, cap: 'round', join: 'round' });
	z.moveTo(-16, -18).lineTo(16, -18).lineTo(-16, 18).lineTo(16, 18);
	z.stroke({ color: CREAM, width: 8, cap: 'round', join: 'round' });
	z.visible = false;
	return z;
};

// Where a snore's Z is `share` (0 to 1) of the way up from a sleeper's head, in the sleeper's own
// units, and how it looks there: it grows as it rises and fades at both ends.
export const snorePose = (z: PIXI.Graphics, x: number, y: number, share: number, size = 1) => {
	z.position.set(x + share * 120 * size, y - share * 210 * size);
	z.scale.set((0.7 + share * 1.1) * size);
	z.rotation = -0.2 + 0.25 * Math.sin(share * 5);
	z.alpha = Math.min(1, share / 0.15, (1 - share) / 0.35);
};
