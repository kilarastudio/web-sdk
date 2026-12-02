import type * as PIXI from 'pixi.js';

// The board is a hand-sewn quilt (style.md, Board): everything that marks it is a line of
// running stitches. These helpers lay the stitches as short strokes on a Graphics; the caller
// strokes them (once per colour).

export type Stitch = [x1: number, y1: number, x2: number, y2: number];

// evenly spaced stitches along a straight line, centred on it
export const stitchLine = (
	x1: number,
	y1: number,
	x2: number,
	y2: number,
	dash: number,
	gap: number,
): Stitch[] => {
	const length = Math.hypot(x2 - x1, y2 - y1);
	const count = Math.max(1, Math.floor((length + gap) / (dash + gap)));
	const start = (length - (count * dash + (count - 1) * gap)) / 2;
	const ux = (x2 - x1) / length;
	const uy = (y2 - y1) / length;
	return Array.from({ length: count }, (_, index) => {
		const from = start + index * (dash + gap);
		return [x1 + ux * from, y1 + uy * from, x1 + ux * (from + dash), y1 + uy * (from + dash)];
	});
};

// stitches round a rectangle, in sewing order: from the top left corner clockwise
export const stitchRect = (
	x: number,
	y: number,
	width: number,
	height: number,
	dash: number,
	gap: number,
): Stitch[] => [
	...stitchLine(x, y, x + width, y, dash, gap),
	...stitchLine(x + width, y, x + width, y + height, dash, gap),
	...stitchLine(x + width, y + height, x, y + height, dash, gap),
	...stitchLine(x, y + height, x, y, dash, gap),
];

export const layStitches = (graphics: PIXI.Graphics, stitches: Stitch[]) => {
	for (const [x1, y1, x2, y2] of stitches) graphics.moveTo(x1, y1).lineTo(x2, y2);
	return graphics;
};
