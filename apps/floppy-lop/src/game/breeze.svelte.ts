import { prefersReducedMotion } from 'svelte/motion';

import { onFrame } from './motion';

// The breeze: one wind for the whole screen (user, 2026-12-04: idle and spin should feel sleepy
// and breezy). It swells and dies away once in every loop of the tree's sway, so what the tree,
// the clouds, the feathers and the board do is one wind passing, not five clocks. The tree's rig
// sets the beat (`syncBreeze`, called when its loop starts); the wind crosses the board from the
// left a moment after a swell begins (`onBreezeWave`) and reaches the tree, on the right, as the
// crown leans. A spin sends a small puff of its own.
//
// `level` is how hard it blows now, 0 to 1; `run` is the time the clouds have drifted for, in
// seconds, running faster while it blows (so their speed never jumps). Plain mutable object
// (read inside imperative ticker loops) so updating 60 times a second never churns Svelte signals.
export const breeze = { level: 0, run: 0 };

let origin = performance.now();
let period = 7000;
let puffAt = -Infinity;
const PUFF_MS = 1400;
// the share of the loop at which the wind reaches the board's left edge
const WAVE_AT = 0.07;
// the tree's crown leans furthest a quarter of the way through its loop
const PEAK_AT = 0.25;
// how quickly the wind's strength follows its beat (s)
const LAG_S = 0.35;

const turnAt = (now: number) => ((((now - origin) % period) + period) % period) / period;

const swellAt = (now: number) => (0.5 + 0.5 * Math.cos(2 * Math.PI * (turnAt(now) - PEAK_AT))) ** 2;

const puffShare = (now: number) => {
	const age = (now - puffAt) / PUFF_MS;
	if (age < 0 || age >= 1) return 0;
	// up in the first fifth, then dying away
	return age < 0.2
		? Math.sin((age / 0.2) * (Math.PI / 2)) ** 2
		: Math.cos(((age - 0.2) / 0.8) * (Math.PI / 2)) ** 2;
};

// the tree's sway has started a loop of `seconds`: the wind's beat starts with it
export const syncBreeze = (seconds: number) => {
	origin = performance.now();
	period = seconds * 1000;
};

// a spin: a small puff on top of the swell
export const puff = () => {
	if (!prefersReducedMotion.current) puffAt = performance.now();
};

const listeners = new Set<() => void>();
// `listener` is called each time the wind reaches the board; returns the function that stops it
export const onBreezeWave = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

// runs for as long as the game is on screen; returns the function that stops it
export const startBreeze = () => {
	let last = performance.now();
	let lastTurn = turnAt(last);
	return onFrame((now) => {
		// never negative: a clock that steps back (a test's fake clock put in late; a browser's
		// never does) made the level blow up, and the tree's crown, which leans by it, was pressed
		// flat for some seconds (seen in two blind reviews as 'the tree is cut off')
		const dt = Math.max(0, Math.min(100, now - last)) / 1000;
		last = now;
		const calm = prefersReducedMotion.current;
		const target = calm ? 0.3 : Math.min(1, swellAt(now) + 0.6 * puffShare(now));
		// eased towards, never set: when the tree's loop restarts with the light (syncBreeze) the
		// beat jumps, and the clouds' speed must not (2026-12-05 audit: 0.66 to 0.25 in a frame)
		breeze.level += (target - breeze.level) * (1 - Math.exp(-dt / LAG_S));
		breeze.run += dt * (0.7 + 0.9 * breeze.level);
		const turn = turnAt(now);
		const crossed = lastTurn < WAVE_AT ? turn >= WAVE_AT : turn >= WAVE_AT && turn < lastTurn;
		lastTurn = turn;
		if (crossed && !calm) for (const listener of listeners) listener();
	});
};
