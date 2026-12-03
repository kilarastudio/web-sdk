import * as PIXI from 'pixi.js';

import { PALETTE } from './constants';

// A pillow feather: a quill and a soft vane, drawn pointing up, 48 units long (the anticipation
// lane and the pillows' trigger use it).
export const featherGraphic = () => {
	const graphics = new PIXI.Graphics();
	graphics
		.moveTo(0, -24)
		.bezierCurveTo(13, -14, 12, 10, 0, 24)
		.bezierCurveTo(-12, 10, -13, -14, 0, -24)
		.fill(0xfffdf5)
		.stroke({ color: PALETTE.outline, width: 4, join: 'round' });
	graphics.moveTo(0, -16).lineTo(0, 30).stroke({ color: PALETTE.outline, width: 3, cap: 'round' });
	graphics.visible = false;
	return graphics;
};
