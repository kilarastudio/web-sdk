import { prefersReducedMotion } from 'svelte/motion';

import { stateBetDerived } from 'state-shared';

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
		const tick = (now: number) => {
			const progress = Math.min(1, Math.max(0, (now - start) / total));
			update(progress);
			if (progress < 1) requestAnimationFrame(tick);
			else resolve();
		};

		update(0);
		requestAnimationFrame(tick);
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

// how far through the stretch from `start` to `end` of an act `t` (0..1) is
export const span = (t: number, start: number, end: number) => clamp01((t - start) / (end - start));
