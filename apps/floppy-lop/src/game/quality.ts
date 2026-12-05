import type * as PIXI from 'pixi.js';

import { capRenderResolution } from './art.svelte';

// Adaptive sharpness (user, 2026-12-06): the canvas draws at up to 3× on a 3× phone, where the
// art and the quilt's stitches are sharpest, and steps down to 2× for the rest of the session if
// the device cannot hold the frame rate there (3× is 2.25 times the pixels of 2×). The frame rate
// is read over two-second stretches of play; two slow stretches in a row are needed, so one
// hitch (a big win's scene being built) is not enough.
const LOW = 2;
const STRETCH_MS = 2000;
const SLOW_FPS = 48;
const STRIKES = 2;
// a gap this long is a pause (the tab hidden, the page busy loading), not the device's pace
const PAUSE_MS = 250;

// returns the function that stops watching
export const adaptResolution = (app: PIXI.Application) => {
	const { renderer, ticker } = app;
	if (renderer.resolution <= LOW) return () => {};
	let elapsed = 0;
	let frames = 0;
	let strikes = 0;
	const watch = () => {
		const gap = ticker.deltaMS;
		if (gap > PAUSE_MS) {
			elapsed = frames = 0;
			return;
		}
		elapsed += gap;
		frames++;
		if (elapsed < STRETCH_MS) return;
		const fps = (frames * 1000) / elapsed;
		elapsed = frames = 0;
		strikes = fps < SLOW_FPS ? strikes + 1 : 0;
		if (strikes < STRIKES) return;
		ticker.remove(watch);
		capRenderResolution(LOW);
		renderer.resize(renderer.screen.width, renderer.screen.height, LOW);
	};
	ticker.add(watch);
	return () => ticker.remove(watch);
};
