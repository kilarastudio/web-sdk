import * as PIXI from 'pixi.js';
import { prefersReducedMotion } from 'svelte/motion';

import { stateBetDerived } from 'state-shared';

// Unified frame clock on PIXI.Ticker.shared: runs at HIGH priority (before Rigby2D rigs at NORMAL
// and before Pixi renders at LOW) with one shared timestamp per frame, eliminating competing
// requestAnimationFrame loops and 1-frame shearing between meadow, board, reels, and rigs.
type FrameListener = (now: number) => void;
const frameListeners = new Set<FrameListener>();
let frameSnapshot: FrameListener[] = [];
let frameDirty = false;
let frameHooked = false;
const runFrames = () => {
	if (frameDirty) {
		frameSnapshot = [...frameListeners];
		frameDirty = false;
	}
	const now = performance.now();
	for (let i = 0; i < frameSnapshot.length; i++) {
		const listener = frameSnapshot[i];
		if (frameListeners.has(listener)) listener(now);
	}
};
export const onFrame = (listener: FrameListener) => {
	frameListeners.add(listener);
	frameDirty = true;
	if (!frameHooked) {
		frameHooked = true;
		PIXI.Ticker.shared.add(runFrames, undefined, PIXI.UPDATE_PRIORITY.HIGH);
	}
	return () => {
		if (frameListeners.delete(listener)) frameDirty = true;
		if (frameHooked && frameListeners.size === 0) {
			frameHooked = false;
			frameSnapshot = [];
			frameDirty = false;
			PIXI.Ticker.shared.remove(runFrames);
		}
	};
};

// Shared tween loop on the same unified frame clock: active tweens cost zero extra RAF callbacks
// and unregister completely once all tweens finish.
type Tween = {
	start: number;
	total: number;
	update: (progress: number) => void;
	resolve: () => void;
};
const activeTweens = new Set<Tween>();
let stopTweens: (() => void) | undefined;
const stepTweens = (now: number) => {
	for (const tween of activeTweens) {
		const progress = Math.min(1, Math.max(0, (now - tween.start) / tween.total));
		tween.update(progress);
		if (progress >= 1) {
			activeTweens.delete(tween);
			tween.resolve();
		}
	}
	if (activeTweens.size === 0 && stopTweens) {
		stopTweens();
		stopTweens = undefined;
	}
};

// Code-driven animation: one time-based loop per animation, so it runs the same at 30, 60 or
// 120 frames a second, and faster in turbo.
export const animate = (
	duration: number,
	update: (progress: number) => void,
	{ timeScaled = true }: { timeScaled?: boolean } = {},
) =>
	new Promise<void>((resolve) => {
		const total = Math.max(1, duration / (timeScaled ? stateBetDerived.timeScale() : 1));
		const start = performance.now();
		update(0);
		activeTweens.add({ start, total, update, resolve });
		stopTweens ??= onFrame(stepTweens);
	});

export const wait = (duration: number, { timeScaled = true }: { timeScaled?: boolean } = {}) =>
	new Promise<void>((resolve) =>
		setTimeout(resolve, duration / (timeScaled ? stateBetDerived.timeScale() : 1)),
	);

export const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

// a colour between two 0xRRGGBB colours
export const mixColor = (from: number, to: number, progress: number) => {
	const channel = (shift: number) =>
		Math.round(lerp((from >> shift) & 0xff, (to >> shift) & 0xff, clamp01(progress)));
	return (channel(16) << 16) | (channel(8) << 8) | channel(0);
};

export const quadIn = (t: number) => t * t;
export const cubicOut = (t: number) => 1 - (1 - t) ** 3;
export const sineInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

// how much of an overshoot, squash or wobble to play: none with reduced motion
export const flourish = () => (prefersReducedMotion.current ? 0 : 1);
