// The stage's clock: a time the studio can slow down, speed up, stop and step a frame at a time.
// Every game moves by performance.now, requestAnimationFrame and timers (game/motion.ts, Pixi's
// ticker, Svelte's transitions, the rigs), so replacing those four on the page puts all of its
// motion on one clock without touching the game. Sound keeps real time: it is not on this clock.

type Timer = { id: number; at: number; every?: number; run: () => void };

const real = {
	now: performance.now.bind(performance),
	dateNow: Date.now,
	raf: window.requestAnimationFrame.bind(window),
	setTimeout: window.setTimeout.bind(window),
	setInterval: window.setInterval.bind(window),
	clearInterval: window.clearInterval.bind(window),
};

export const clock = {
	speed: 1,
	paused: false,
	installed: false,
};

let virtual = 0;
let lastReal = 0;
let nextId = 1;
const timers = new Map<number, Timer>();
const frames = new Map<number, FrameRequestCallback>();

const advance = () => {
	const now = real.now();
	if (!clock.paused) virtual += (now - lastReal) * clock.speed;
	lastReal = now;
	return virtual;
};

// the time on the stage's clock, in ms, as performance.now would give it
export const clockNow = () => advance();

const runDue = () => {
	const now = advance();
	// timers added while these run wait for the next frame, as a browser's do
	const due = [...timers.values()].filter((timer) => timer.at <= now).sort((a, b) => a.at - b.at);
	for (const timer of due) {
		if (!timers.has(timer.id)) continue;
		if (timer.every !== undefined) timer.at += Math.max(1, timer.every);
		else timers.delete(timer.id);
		try {
			timer.run();
		} catch (error) {
			console.error(error);
		}
	}
	const callbacks = [...frames.values()];
	frames.clear();
	for (const callback of callbacks) {
		try {
			callback(now);
		} catch (error) {
			console.error(error);
		}
	}
};

const loop = () => {
	runDue();
	real.raf(loop);
};

const addTimer = (
	handler: TimerHandler,
	delay: number | undefined,
	args: unknown[],
	every: boolean,
) => {
	const id = nextId++;
	const wait = Math.max(0, Number(delay) || 0);
	const run =
		typeof handler === 'function'
			? () => (handler as (...a: unknown[]) => void)(...args)
			: () => (0, eval)(handler);
	timers.set(id, { id, at: advance() + wait, every: every ? wait : undefined, run });
	return id;
};

// Puts the page on the stage's clock. Call once, before the game starts moving.
export const installClock = () => {
	if (clock.installed) return;
	clock.installed = true;
	virtual = real.now();
	lastReal = virtual;
	const dateAtStart = real.dateNow();
	const virtualAtStart = virtual;

	performance.now = () => advance();
	Date.now = () => Math.round(dateAtStart + (advance() - virtualAtStart));
	window.requestAnimationFrame = (callback) => {
		const id = nextId++;
		frames.set(id, callback);
		return id;
	};
	window.cancelAnimationFrame = (id) => void frames.delete(id);
	window.setTimeout = ((handler: TimerHandler, delay?: number, ...args: unknown[]) =>
		addTimer(handler, delay, args, false)) as typeof window.setTimeout;
	window.setInterval = ((handler: TimerHandler, delay?: number, ...args: unknown[]) =>
		addTimer(handler, delay, args, true)) as typeof window.setInterval;
	window.clearTimeout = ((id?: number) =>
		void (id !== undefined && timers.delete(id))) as typeof window.clearTimeout;
	window.clearInterval = window.clearTimeout;

	real.raf(loop);
	// a hidden page gets no frames; timers still run, slowly, so a round is not left hanging
	real.setInterval(() => document.hidden && runDue(), 250);
};

export const setSpeed = (speed: number) => {
	advance();
	clock.speed = Math.max(0.01, speed);
};

export const setPaused = (paused: boolean) => {
	advance();
	clock.paused = paused;
};

// moves the stopped clock on by `ms` (one frame at 60 fps by default) and draws that frame
export const step = (ms = 1000 / 60) => {
	advance();
	virtual += ms;
	runDue();
};

// what the bridge itself needs: real time, whatever the stage's clock does
export const realTimers = {
	setTimeout: real.setTimeout,
	setInterval: real.setInterval,
	clearInterval: real.clearInterval,
	now: real.now,
};
