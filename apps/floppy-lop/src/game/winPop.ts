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
// What each symbol does while it hangs (2026-12-08; the fourth blind review: "Q, J, chair, clock
// and book all grow and hop"). The jump is the same for all, so a win still reads as one beat;
// the half second in the air is the symbol's own, played by the whole picture round its rig's
// act: the deck chair tips back on its hind legs, the sleep mask swings like something on a
// string, the alarm clock rattles as it tries to ring, the book flaps its covers like wings; the
// carrot rocks, the slipper takes two steps, the mug sloshes, the nightcap swings like a bell.
// Every curve starts and ends at rest, so it joins the rise and the fall without a step.
//
// `at`: ms since the symbol's own turn (time-scaled). Returns the lift (board units, upwards),
// the shift sideways, the scale across and down, and the tilt (radians), all about the foot of
// the symbol.
export const POP = {
	// ms: crouch, rise, hang, fall, land; 860 in all
	crouch: 80,
	rise: 170,
	hang: 330,
	fall: 160,
	land: 120,
	// growing halved 2026-12-09 (0.26 and 0.16 until then; with a larger act a high stood 1.5 times
	// its size over its neighbours, the lines and the amount: blind reviews 5 and 6, the user:
	// "lanjut perbaiki"). The jump and the symbol's own act carry the win; it grows only a little.
	high: { lift: 38, grow: 0.13 },
	low: { lift: 24, grow: 0.08 },
	// a five in a row or a line a rabbit multiplied 10x or more: half as much again
	big: 1.5,
	// a win under the bet: the symbols only nod (blind review 5, 2026-12-08: "wins under the bet
	// are shown like 5x wins"; the user, 2026-12-09: "dilanjutkan")
	small: 0.45,
} as const;
// The top row may rise this far above where it rests (board units): its jump is held under the
// top rail, and what it cannot rise it swells in place (the fourth blind review: "the top row
// jumps over the wooden frame").
export const TOP_HEAD = 10;
export const POP_MS = POP.crouch + POP.rise + POP.hang + POP.fall + POP.land;

export type PopPose = {
	lift: number;
	dx: number;
	sx: number;
	sy: number;
	rot: number;
	up: number;
};
export const REST_POSE: PopPose = { lift: 0, dx: 0, sx: 1, sy: 1, rot: 0, up: 0 };

// in the air, `k` from 0 to 1: tilt (radians), shift sideways (board units), how much higher or
// lower than the jump's height (share of it), how much wider (share of its size; as much lower)
type Hang = { rot: number; dx: number; bob: number; wide: number };
type Act = { lift: number; hang: (k: number) => Hang };
const wave = (k: number, turns = 1) => Math.sin(k * Math.PI * 2 * turns);
const arch = (k: number) => Math.sin(k * Math.PI);
const ACTS: Record<string, Act> = {
	// the deck chair, heavy: a low jump, and it tips back on its hind legs once
	H1: {
		lift: 0.6,
		hang: (k) => ({ rot: -0.17 * arch(k) ** 1.4, dx: 0, bob: 0.1 * arch(k), wide: 0 }),
	},
	// the sleep mask, light: the highest, swinging like something on a string
	H2: { lift: 1.35, hang: (k) => ({ rot: 0.13 * wave(k), dx: 16 * wave(k), bob: 0, wide: 0 }) },
	// the alarm clock: it rattles
	H3: {
		lift: 0.9,
		hang: (k) => ({
			rot: 0.085 * wave(k, 5) * arch(k),
			dx: 6 * wave(k, 5) * arch(k),
			bob: 0,
			wide: 0,
		}),
	},
	// the book: its covers beat twice, and each beat carries it a little higher
	H4: {
		lift: 1.1,
		hang: (k) => ({
			rot: 0,
			dx: 0,
			bob: -0.12 * wave(k, 2) * arch(k),
			wide: 0.11 * wave(k, 2) * arch(k),
		}),
	},
};
// the letters, the pillow, and anything without an act of its own: it rocks once each way
const PLAIN: Act = {
	lift: 1,
	hang: (k) => ({ rot: 0.06 * wave(k), dx: 0, bob: 0.06 * wave(k), wide: 0 }),
};

export const winPop = (at: number, name: string, big = false, small = false): PopPose => {
	if (at <= 0 || at >= POP_MS) return REST_POSE;
	const kind = name.startsWith('H') ? POP.high : POP.low;
	const act = ACTS[name] ?? PLAIN;
	const more = small ? POP.small : big ? POP.big : 1;
	const lift = kind.lift * act.lift * more;
	// a larger act jumps higher; it does not grow much more
	const grow = kind.grow * Math.min(more, 1.2);
	if (!flourish()) {
		const swell = Math.sin((at / POP_MS) * Math.PI);
		const size = 1 + grow * 0.4 * swell;
		return { lift: 0, dx: 0, sx: size, sy: size, rot: 0, up: 0 };
	}
	let t = at;
	// crouch: it sinks into the pad, wider and lower
	if (t < POP.crouch) {
		const k = sineInOut(t / POP.crouch);
		return { lift: 0, dx: 0, sx: 1 + 0.07 * k, sy: 1 - 0.1 * k, rot: 0, up: 0 };
	}
	t -= POP.crouch;
	// rise: off the pad, stretched as it leaves, growing
	if (t < POP.rise) {
		const k = cubicOut(t / POP.rise);
		const stretch = 0.08 * Math.sin(k * Math.PI);
		return {
			lift: lift * k,
			dx: 0,
			sx: 1 + 0.07 * (1 - k) + grow * k - stretch * 0.5,
			sy: 1 - 0.1 * (1 - k) + grow * k + stretch,
			rot: 0,
			up: k,
		};
	}
	t -= POP.rise;
	// hang: it floats, larger, and does its own thing while its rig acts
	if (t < POP.hang) {
		const own = act.hang(t / POP.hang);
		return {
			lift: lift * (1 + own.bob),
			dx: own.dx * more,
			sx: 1 + grow + own.wide,
			sy: 1 + grow - own.wide * 0.55,
			rot: own.rot * Math.min(more, 1.25),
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
			dx: 0,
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
	return { lift: 0, dx: 0, sx: 1 + 0.08 * squash, sy: 1 - 0.11 * squash, rot: 0, up: 0 };
};

// How far the symbol is lifted on the screen: the jump as it is, or in the top row no further
// than `TOP_HEAD` above where it rests, counting what its growing adds at its top (`height`: the
// symbol's size on the board). Below that limit nothing changes, so the curve has no step.
export const popLift = (pose: PopPose, height: number, top: boolean) =>
	top ? pose.lift - Math.max(0, pose.lift + (pose.sy - 1) * height - TOP_HEAD) : pose.lift;

// When the current win began (performance.now()), set by ringWin: every act's time is read
// from it, so the rigs and the still pictures move together.
export const winClock = { start: 0, timeScale: 1 };
export const popAt = (now: number, delay = 0) =>
	(now - winClock.start) * winClock.timeScale - delay;

// And sideways: a symbol in the first or the last column grows away from the side rail once it
// has reached `TOP_HEAD` over it (`edge`: 1 in the first column, -1 in the last, 0 between).
export const popShift = (pose: PopPose, width: number, edge: number) =>
	pose.dx + edge * Math.max(0, ((pose.sx - 1) * width) / 2 + Math.abs(pose.dx) - TOP_HEAD);
