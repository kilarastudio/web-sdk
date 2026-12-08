import * as PIXI from 'pixi.js';

import { CELL } from './constants';

// The board is the rabbit's bed (style.md, Board): a painted wooden frame, and in it a
// quilt whose pads are the cells. What gives the bed its depth is light, and light is drawn by
// code (kilara-anim: soft and see-through things are never baked into art): each picture here is
// painted once on a small canvas, in white and shade, and takes its colour from the tint of the
// sprite that shows it.

// a pad's corner, in board units
export const PAD_RADIUS = 26;

const paint = (
	width: number,
	height: number,
	draw: (context: CanvasRenderingContext2D) => void,
) => {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	if (context) draw(context);
	return PIXI.Texture.from(canvas);
};

// One pad of the quilt: the cell's own colour, nearly flat, with only a breath of shade toward its
// seams and a faint line at its edge. (Until 2026-12-08 it fell away much darker; the user: the
// board looked "ramai dan suram".)
const pad = () =>
	paint(256, 256, (context) => {
		const size = 256;
		const radius = (PAD_RADIUS / CELL) * size;
		context.fillStyle = '#fff';
		context.beginPath();
		context.roundRect(0, 0, size, size, radius);
		context.fill();
		context.globalCompositeOperation = 'source-atop';
		const puff = context.createRadialGradient(
			size * 0.47,
			size * 0.43,
			size * 0.2,
			size * 0.5,
			size * 0.5,
			size * 0.74,
		);
		puff.addColorStop(0, 'rgba(84,62,30,0)');
		puff.addColorStop(0.62, 'rgba(84,62,30,0.02)');
		puff.addColorStop(1, 'rgba(84,62,30,0.08)');
		context.fillStyle = puff;
		context.fillRect(0, 0, size, size);
		const under = context.createLinearGradient(0, size * 0.74, 0, size);
		under.addColorStop(0, 'rgba(70,48,20,0)');
		under.addColorStop(1, 'rgba(70,48,20,0.07)');
		context.fillStyle = under;
		context.fillRect(0, 0, size, size);
		context.strokeStyle = 'rgba(60,40,14,0.12)';
		context.lineWidth = 3;
		context.beginPath();
		context.roundRect(1.5, 1.5, size - 3, size - 3, radius - 1.5);
		context.stroke();
	});

// the warm light under a winning symbol: strongest in the middle of its pad, gone at the seams
const glow = () =>
	paint(128, 128, (context) => {
		const light = context.createRadialGradient(64, 64, 0, 64, 64, 64);
		light.addColorStop(0, 'rgba(255,255,255,0.95)');
		light.addColorStop(0.45, 'rgba(255,255,255,0.6)');
		light.addColorStop(1, 'rgba(255,255,255,0)');
		context.fillStyle = light;
		context.fillRect(0, 0, 128, 128);
	});

// The shadow the bed throws on the grass: a soft dark square. The square itself is drawn off the
// canvas and only its shadow falls on it, so this needs no canvas filter (Safari has none).
const SHADOW = { size: 256, edge: 34, blur: 22 };
const shadow = () =>
	paint(SHADOW.size, SHADOW.size, (context) => {
		const { size, edge, blur } = SHADOW;
		context.shadowColor = 'rgba(0,0,0,1)';
		context.shadowBlur = blur;
		context.shadowOffsetX = size * 2;
		context.fillStyle = '#000';
		context.beginPath();
		context.roundRect(edge - size * 2, edge, size - edge * 2, size - edge * 2, 10);
		context.fill();
	});
// how much larger than the thing that throws it the shadow's picture is
export const SHADOW_GROW = SHADOW.size / (SHADOW.size - SHADOW.edge * 2);
// The contact shadow: tight and dark right where the bed stands on the grass.
const CONTACT = { size: 256, edge: 12, blur: 6 };
const contact = () =>
	paint(CONTACT.size, CONTACT.size, (context) => {
		const { size, edge, blur } = CONTACT;
		context.shadowColor = 'rgba(0,0,0,1)';
		context.shadowBlur = blur;
		context.shadowOffsetX = size * 2;
		context.fillStyle = '#000';
		context.fillRect(edge - size * 2, edge, size - edge * 2, size - edge * 2);
	});
export const CONTACT_GROW = CONTACT.size / (CONTACT.size - CONTACT.edge * 2);

// The shade the rails throw into the bed: deepest under the top rail (the light comes from
// above), lighter down the sides, a breath along the bottom.
const shade = () =>
	paint(256, 256, (context) => {
		const size = 256;
		const band = (
			x0: number,
			y0: number,
			x1: number,
			y1: number,
			alpha: number,
			rect: [number, number, number, number],
		) => {
			const fall = context.createLinearGradient(x0, y0, x1, y1);
			fall.addColorStop(0, `rgba(20,26,48,${alpha})`);
			fall.addColorStop(1, 'rgba(20,26,48,0)');
			context.fillStyle = fall;
			context.fillRect(...rect);
		};
		band(0, 0, 0, 16, 0.5, [0, 0, size, 16]);
		band(0, 0, 9, 0, 0.3, [0, 0, 9, size]);
		band(size, 0, size - 9, 0, 0.3, [size - 9, 0, 9, size]);
		band(0, size, 0, size - 5, 0.18, [0, size - 5, size, 5]);
	});

// A shaft of light down an awaited column: it fades in above the bed, is brightest where it
// crosses the top rail and soft at both sides.
const beam = () =>
	paint(64, 128, (context) => {
		const fall = context.createLinearGradient(0, 0, 0, 128);
		fall.addColorStop(0, 'rgba(255,255,255,0)');
		fall.addColorStop(0.16, 'rgba(255,255,255,1)');
		fall.addColorStop(0.5, 'rgba(255,255,255,0.62)');
		fall.addColorStop(1, 'rgba(255,255,255,0.3)');
		context.fillStyle = fall;
		context.fillRect(0, 0, 64, 128);
		context.globalCompositeOperation = 'destination-in';
		const across = context.createLinearGradient(0, 0, 64, 0);
		across.addColorStop(0, 'rgba(0,0,0,0)');
		across.addColorStop(0.3, 'rgba(0,0,0,1)');
		across.addColorStop(0.7, 'rgba(0,0,0,1)');
		across.addColorStop(1, 'rgba(0,0,0,0)');
		context.fillStyle = across;
		context.fillRect(0, 0, 64, 128);
	});

export type BedTextures = Record<
	'pad' | 'glow' | 'shadow' | 'contact' | 'shade' | 'beam',
	PIXI.Texture
>;
export const makeBedTextures = (): BedTextures => ({
	pad: pad(),
	glow: glow(),
	shadow: shadow(),
	contact: contact(),
	shade: shade(),
	beam: beam(),
});
export const destroyBedTextures = (textures: BedTextures) => {
	for (const texture of Object.values(textures)) texture.destroy(true);
};
