import { clamp01, cubicOut, flourish, sineInOut } from './motion';

// A winning symbol's own act, read at phone size (2026-12-07; the third blind review: "the
// symbols themselves barely move" - their rigs' win motions are drawn inside a 200-unit cell and
// at 66 px on a phone they read as a twitch). The whole symbol, still picture or rig, is moved by
// code round its rig's act: it crouches, jumps off its pad, hangs there larger and rocks while
// its rig plays, drops back and lands with a squash. Highs jump higher and grow more than lows.
// Each starts on its column's turn, which follows the ribbon along the line (board.svelte.ts,
// WIN_STEP_MS), and it is over within the time the round already gives a win (WIN_MS), so it
// holds nothing up. Reduced motion: a small swell in place, no jump, no rocking.
//
// `at`: ms since the symbol's own turn (time-scaled). Returns the lift (board units, upwards),
// the scale across and down, and the tilt (radians), all about the foot of the symbol.
export const POP = {
	// ms: crouch, rise, hang, fall, land; 860 in all
	crouch: 80,
	rise: 170,
	hang: 330,
	fall: 160,
	land: 120,
	high: { lift: 38, grow: 0.26, rock: 0.09 },
	low: { lift: 24, grow: 0.16, rock: 0.05 },
	// a five in a row or a line a rabbit multiplied 10x or more: half as much again
	big: 1.5,
} as const;
// the top row jumps this much of the lift, so it does not leap over the top rail
export const TOP_ROW_REACH = 0.5;
export const POP_MS = POP.crouch + POP.rise + POP.hang + POP.fall + POP.land;

export type PopPose = { lift: number; sx: number; sy: number; rot: number; up: number };
export const REST_POSE: PopPose = { lift: 0, sx: 1, sy: 1, rot: 0, up: 0 };

export const winPop = (at: number, name: string, big = false): PopPose => {
	if (at <= 0 || at >= POP_MS) return REST_POSE;
	const kind = name.startsWith('H') ? POP.high : POP.low;
	const more = big ? POP.big : 1;
	const lift = kind.lift * more;
	const grow = kind.grow * more;
	if (!flourish()) {
		const swell = Math.sin((at / POP_MS) * Math.PI);
		return { lift: 0, sx: 1 + grow * 0.4 * swell, sy: 1 + grow * 0.4 * swell, rot: 0, up: 0 };
	}
	let t = at;
	// crouch: it sinks into the pad, wider and lower
	if (t < POP.crouch) {
		const k = sineInOut(t / POP.crouch);
		return { lift: 0, sx: 1 + 0.07 * k, sy: 1 - 0.1 * k, rot: 0, up: 0 };
	}
	t -= POP.crouch;
	// rise: off the pad, stretched as it leaves, growing
	if (t < POP.rise) {
		const k = cubicOut(t / POP.rise);
		const stretch = 0.08 * Math.sin(k * Math.PI);
		return {
			lift: lift * k,
			sx: 1 + 0.07 * (1 - k) + grow * k - stretch * 0.5,
			sy: 1 - 0.1 * (1 - k) + grow * k + stretch,
			rot: 0,
			up: k,
		};
	}
	t -= POP.rise;
	// hang: it floats, larger, and rocks once each way while its rig acts
	if (t < POP.hang) {
		const k = t / POP.hang;
		const bob = Math.sin(k * Math.PI * 2) * 0.12;
		return {
			lift: lift * (1 + bob * 0.5),
			sx: 1 + grow,
			sy: 1 + grow,
			rot: kind.rock * more * Math.sin(k * Math.PI * 2),
			up: 1,
		};
	}
	t -= POP.hang;
	// fall: back down onto the pad, a little faster at the end
	if (t < POP.fall) {
		const k = t / POP.fall;
		const fall = k * k;
		return {
			lift: lift * (1 - fall),
			sx: 1 + grow * (1 - fall),
			sy: 1 + grow * (1 - fall) + 0.05 * fall,
			rot: 0,
			up: 1 - fall,
		};
	}
	t -= POP.fall;
	// land: a squash that springs back
	const k = clamp01(t / POP.land);
	const squash = Math.sin(k * Math.PI) * (1 - k * 0.3);
	return { lift: 0, sx: 1 + 0.08 * squash, sy: 1 - 0.11 * squash, rot: 0, up: 0 };
};

// When the current win began (performance.now()), set by ringWin: every act's time is read
// from it, so the rigs and the still pictures move together.
export const winClock = { start: 0, timeScale: 1 };
export const popAt = (now: number, delay = 0) =>
	(now - winClock.start) * winClock.timeScale - delay;
