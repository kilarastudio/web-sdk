import * as PIXI from 'pixi.js';

import { PALETTE } from './constants';

// Pillow stuffing: a soft tuft of filling, about 50 units across (user, 2026-12-04: the feather
// drawn here before was "terlalu statis"; "bagaimana kalau dibuat isi bantal? untuk win effect dan
// scatter"). A first tuft of even round puffs with wool marks was "terlalu kaku bentuknya", so a
// tuft is now an uneven clump: puffs of very different sizes, a few torn-off bits beside it, a
// thin outline, and every puff drifts and swells a little on its own all the time, so the clump
// never holds one shape. Used by the anticipation lane, the pillows' trigger and the win
// displays; the pillow's own rig carries the same tufts as still layers
// (output/floppy-lop/final/font/pillow_fluff.py reads TUFTS from this file).
// Each puff is [x, y, radius].
export const TUFTS: [number, number, number][][] = [
	[
		[-10, 3, 12],
		[4, -4, 14],
		[15, 6, 9],
		[-2, 11, 8],
		[-19, -5, 7],
		[10, -14, 7],
		[27, -12, 3.5],
	],
	[
		[0, 0, 13],
		[-12, -7, 9],
		[11, -6, 10],
		[-9, 9, 10],
		[9, 10, 8],
		[19, 3, 6],
		[-20, 4, 6],
		[-27, 14, 3],
	],
	[
		[-5, -2, 13],
		[8, 3, 12],
		[-13, 8, 7],
		[2, -13, 8],
		[17, -6, 6],
	],
	[
		[0, 0, 8],
		[7, 3, 6],
		[-6, 4, 5],
		[13, -4, 3],
	],
];
const TONE = { fill: 0xfffdf5, shade: 0xd9e3ee };
const OUTLINE = 2.6;

type Puff = {
	back: PIXI.Graphics;
	front: PIXI.Graphics;
	lit: PIXI.Graphics;
	x: number;
	y: number;
	r: number;
	phase: number;
};
const alive = new Set<{ view: PIXI.Container; puffs: Puff[] }>();
let ticking = false;
// every puff of every tuft on screen drifts and swells a little, each in its own time
const stir = () => {
	if (alive.size === 0) {
		ticking = false;
		PIXI.Ticker.shared.remove(stir);
		return;
	}
	let anyVisible = false;
	for (const tuft of alive) {
		if (tuft.view.destroyed) {
			alive.delete(tuft);
			continue;
		}
		if (tuft.view.visible) {
			anyVisible = true;
			break;
		}
	}
	if (!anyVisible) return;
	const t = performance.now() / 1000;
	for (const tuft of alive) {
		if (tuft.view.destroyed) {
			alive.delete(tuft);
			continue;
		}
		if (!tuft.view.visible) continue;
		for (const puff of tuft.puffs) {
			const x = puff.x + Math.sin(t * 2.3 + puff.phase) * 1.8;
			const y = puff.y + Math.cos(t * 1.9 + puff.phase * 1.7) * 1.8;
			const swell = 1 + 0.09 * Math.sin(t * 2.9 + puff.phase * 2.3);
			puff.back.position.set(x, y);
			puff.front.position.set(x, y);
			puff.lit.position.set(x - puff.r * 0.14 * swell, y - puff.r * 0.14 * swell);
			puff.back.scale.set(swell);
			puff.front.scale.set(swell);
			puff.lit.scale.set(swell);
		}
	}
};

// A puff's three drawings, made once for each size and shared by every tuft (a big win puts some
// seventy tufts on screen): its outline, its shaded body, and its lit part. They are never
// destroyed; a tuft's Graphics only borrow them.
type PuffShapes = {
	back: PIXI.GraphicsContext;
	front: PIXI.GraphicsContext;
	lit: PIXI.GraphicsContext;
};
const shapes = new Map<number, PuffShapes>();
const shapesOf = (r: number) => {
	let made = shapes.get(r);
	if (!made) {
		made = {
			back: new PIXI.GraphicsContext().circle(0, 0, r + OUTLINE).fill(PALETTE.outline),
			front: new PIXI.GraphicsContext()
				.circle(0, 0, r)
				.fill(TONE.shade)
				.circle(-r * 0.14, -r * 0.14, r * 0.86)
				.fill(TONE.fill),
			lit: new PIXI.GraphicsContext().circle(0, 0, r * 0.86).fill(TONE.fill),
		};
		shapes.set(r, made);
	}
	return made;
};

let made = 0;
export const fluffGraphic = (shape = made++) => {
	const view = new PIXI.Container();
	// the outline of every puff lies under the fill of every puff, so the clump has one outline
	const backs = view.addChild(new PIXI.Container());
	const fronts = view.addChild(new PIXI.Container());
	const puffs = TUFTS[shape % TUFTS.length].map(([x, y, r], index) => {
		const back = backs.addChild(new PIXI.Graphics(shapesOf(r).back));
		const front = fronts.addChild(new PIXI.Graphics(shapesOf(r).front));
		back.position.set(x, y);
		front.position.set(x, y);
		return { back, front, x, y, r, phase: shape * 1.3 + index * 2.1 };
	});
	// the shade of one puff must not show on its neighbour: the lit parts go on top again
	const lit = puffs.map((puff) => {
		const top = fronts.addChild(new PIXI.Graphics(shapesOf(puff.r).lit));
		top.position.set(puff.x - puff.r * 0.14, puff.y - puff.r * 0.14);
		return { ...puff, lit: top };
	});
	alive.add({ view, puffs: lit });
	if (!ticking) {
		ticking = true;
		PIXI.Ticker.shared.add(stir);
	}
	view.visible = false;
	return view;
};
