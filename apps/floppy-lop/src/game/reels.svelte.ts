import _ from 'lodash';

import { stateBet, stateBetDerived } from 'state-shared';

import { stateGame } from './stateGame.svelte';
import { flourish } from './motion';

import type { RawSymbol } from './types';
import { clearPillowMarks, pillowLanded, rabbitLanded, setLane } from './marks.svelte';
import { sfx, sfxColumnLanded, sfxLoop, sfxSpinStart, sfxStop } from './sfx';
import { hit } from './impact.svelte';
import {
	BOARD_SIZES,
	CELL,
	INITIAL_BOARD,
	PITCH,
	REELS,
	ROWS,
	SPIN,
	cellMiddle,
	streamSymbol,
} from './constants';

// The reels: five columns that spin down and stop left to right. A column's scroll is one
// function of time: from rest it gathers speed (quadratic), runs steady, and once the result is
// known it slows into place on a cubic ease-out that starts at the running speed, so the speed
// never jumps and nothing bounces (docs/kilara/style-kilara.md, Motion). The stop is planned so
// the slowing ends exactly on the result: its length is picked so the scroll lands on a whole
// symbol, and the result is written into the strip above the window before it comes into view.
//
// A strip index k sits at y = k × PITCH + scroll (board units, the cell's top edge). At rest the
// scroll is 0 and k = -1 … 4 hold the reveal's six symbols: the padding row above, the four
// visible rows, the padding row below. A spinning column counts down from there: new symbols
// come in from above at k = -2, -3, …

export type ReelItem = { k: number; y: number; symbol: RawSymbol };

type Plan = { at: number; from: number; distance: number; duration: number; final: number };
type Run = {
	t0: number;
	speed: number;
	gather: number;
	plan?: Plan;
	resolve?: () => void;
};

type Reel = {
	strip: Map<number, RawSymbol>;
	scroll: number;
	// how far the column has moved in all, across its stops (the dev checks read the curve)
	travelled: number;
	run?: Run;
};

const reels: Reel[] = _.range(REELS).map((reelIndex) => ({
	strip: stripOf(INITIAL_BOARD[reelIndex]),
	scroll: 0,
	travelled: 0,
}));

function stripOf(symbols: RawSymbol[]) {
	return new Map(symbols.map((symbol, index) => [index - 1, symbol]));
}

// what the board draws: the symbols in view, replaced as a whole every frame the reels move
let items = $state.raw<ReelItem[][]>([]);
export const reelItems = () => items;

// Soft landing (user, 2026-12-04: Floppy Lop's symbols may give like soft things; the solid-symbol
// rule is Pratala's). A symbol is a little longer while its column runs, and as the column comes
// to rest it sinks into the quilt: flatter and wider about its foot, then back with one soft
// swing. It is deepest at `deepestAt` of the slowing-in, when the column has a few pixels left to
// go and looks as if it has just arrived (the last quarter of a cubic ease-out is all but still:
// sinking only then read as a stop and then a squash). The bottom row goes
// first, each row above `row` ms later. Soft things give more than hard ones; the pillow and the
// rabbit have landings of their own (a thump, a hop). The column counts as landed when its
// symbols are back in shape.
const SETTLE = { deepestAt: 0.76, length: 340, row: 22, deepest: 0.35 };
const STRETCH = 0.08;
const GIVE: Record<string, number> = {
	H1: 0.1,
	H2: 0.15,
	H3: 0.09,
	H4: 0.12,
	L1: 0.19,
	L2: 0.19,
	L3: 0.19,
	L4: 0.19,
};
type Settle = { start: number; length: number; row: number };
const settles: (Settle | undefined)[] = _.range(REELS).map(() => undefined);
const settleEnd = (settle: Settle) => settle.start + settle.length + settle.row * (ROWS - 1);
// the time the reels were last drawn at: what reads it is drawn again every frame they move
let clock = $state(0);

// how deep a symbol has sunk, over its landing (0 to 1): 0 at rest, 1 at its deepest, a little
// below 0 as it swings back past its shape
const sink = (t: number) => {
	if (t <= 0 || t >= 1) return 0;
	if (t < SETTLE.deepest) return Math.sin(((t / SETTLE.deepest) * Math.PI) / 2) ** 2;
	const e = (t - SETTLE.deepest) / (1 - SETTLE.deepest);
	return Math.cos(1.5 * Math.PI * e) * (1 - e * e * (3 - 2 * e));
};

const REST = { sx: 1, sy: 1 };
// The shape of the symbol at strip index `k` of a column now: its width and height as shares of
// its own.
export const landPose = (reelIndex: number, k: number, name: string) => {
	const now = clock;
	const { run } = reels[reelIndex];
	const settle = settles[reelIndex];
	if (!run && !settle) return REST;
	let sx = 1;
	let sy = 1;
	if (run) {
		const { plan } = run;
		const time = now - run.t0;
		const share =
			plan && now >= plan.at
				? (1 - Math.min(1, (now - plan.at) / plan.duration)) ** 2
				: Math.min(1, Math.max(0, time / run.gather));
		sy += STRETCH * share * flourish();
		sx -= STRETCH * 0.4 * share * flourish();
	}
	const give = GIVE[name];
	if (settle && give) {
		// the row it lands on: a column still coming down counts its strip from further up
		const row = k + (run?.plan ? Math.round(run.plan.final / PITCH) : 0);
		if (row >= 0 && row < ROWS) {
			const depth = sink((now - settle.start - (ROWS - 1 - row) * settle.row) / settle.length);
			sy *= 1 - give * depth * flourish();
			sx *= 1 + give * 0.5 * depth * flourish();
		}
	}
	return { sx, sy };
};

export const reelView = $state({
	spinning: _.range(REELS).map(() => false),
	anticipating: _.range(REELS).map(() => false),
	// the board the reels last stopped on, padding rows included
	board: INITIAL_BOARD.map((reel) => [...reel]),
	// cells of that board left empty until the next spin, by "reel:row" (a rabbit has left them)
	vacant: {} as Record<string, boolean>,
});

// The rabbits on the stopped board have gone (Flop Time is starting): their cells stay empty
// until the reels spin again, rather than showing a rabbit that is no longer there.
export const vacateRabbitCells = () => {
	reelView.board.forEach((reel, reelIndex) => {
		if (reels[reelIndex].run) return;
		reel.forEach((symbol, index) => {
			if (symbol.name === 'W') reelView.vacant[`${reelIndex}:${index - 1}`] = true;
		});
	});
};

// Flop Time starts on the bare quilt: every cell of the stopped board is empty, and the pillows'
// patches are gone, until the reels spin again.
export const clearBoard = () => {
	reelView.board.forEach((reel, reelIndex) => {
		if (reels[reelIndex].run) return;
		reel.forEach((_symbol, index) => (reelView.vacant[`${reelIndex}:${index - 1}`] = true));
	});
	clearPillowMarks();
};

// the symbols that may be drawn: a little past the board's top and bottom (the mask cuts them)
const MARGIN = 24;
const firstVisible = (scroll: number) => Math.floor((-CELL - MARGIN - scroll) / PITCH);
const lastVisible = (scroll: number) => Math.ceil((BOARD_SIZES.height + MARGIN - scroll) / PITCH);

const symbolAt = (reel: Reel, k: number) => {
	let symbol = reel.strip.get(k);
	if (!symbol) {
		symbol = streamSymbol();
		reel.strip.set(k, symbol);
	}
	return symbol;
};

const itemsOf = (reel: Reel) => {
	const list: ReelItem[] = [];
	for (let k = firstVisible(reel.scroll); k <= lastVisible(reel.scroll); k++) {
		list.push({ k, y: k * PITCH + reel.scroll, symbol: symbolAt(reel, k) });
	}
	return list;
};

const publish = () => {
	items = reels.map(itemsOf);
};
publish();

const scrollAt = (run: Run, now: number) => {
	const { plan } = run;
	if (plan && now >= plan.at) {
		const u = Math.min(1, (now - plan.at) / plan.duration);
		return plan.from + plan.distance * (1 - (1 - u) ** 3);
	}
	const time = now - run.t0;
	if (time <= 0) return 0;
	if (time < run.gather) return (run.speed * time * time) / (2 * run.gather);
	return run.speed * (time - run.gather / 2);
};

let frame = 0;
const tick = () => {
	frame = 0;
	const now = performance.now();
	let moving = false;
	reels.forEach((reel, reelIndex) => {
		const { run } = reel;
		if (!run) return;
		reel.scroll = scrollAt(run, now);
		const { plan } = run;
		if (plan && now >= plan.at + plan.duration) finish(reelIndex);
		else moving = true;
	});
	// a column that has stopped is still drawn while its symbols come back into shape
	if (settles.some((settle) => settle && now < settleEnd(settle))) moving = true;
	clock = now;
	publish();
	if (moving) frame = requestAnimationFrame(tick);
};
const loop = () => {
	if (!frame) frame = requestAnimationFrame(tick);
};

// A pillow lands with a soft thump (its rig's `land`, components/WinRigs.svelte): for that long
// its rig stands in for its still picture.
const THUMP_MS = 450;
let thumpId = 0;
// `felt`: the column really travelled, so what it brings knocks the bed (game/impact.svelte.ts)
const thump = (reelIndex: number, board: RawSymbol[], felt: boolean) => {
	for (const row of _.range(ROWS)) {
		if (board[row + 1]?.name !== 'W') continue;
		rabbitLanded(reelIndex, row);
		// a sleeper already lying there has not landed again
		if (felt && !((stateGame.covers[`${reelIndex}:${row}`] ?? 0) > 0))
			hit(0.2, cellMiddle({ reel: reelIndex, row }));
	}
	const acts = _.range(ROWS)
		.filter((row) => board[row + 1]?.name === 'S')
		.map((row) => ({ reel: reelIndex, row, name: 'S', id: ++thumpId }));
	if (!acts.length) return;
	for (const act of acts) pillowLanded(act.reel, act.row);
	if (felt) {
		// each pillow lands harder than the one before: the count is felt before it is read
		const lying = reels.reduce(
			(sum, reel, index) =>
				sum +
				(reel.run
					? 0
					: reelView.board[index].slice(1, ROWS + 1).filter((s) => s.name === 'S').length),
			0,
		);
		acts.forEach((act, index) =>
			hit(0.3 + 0.14 * Math.max(0, lying - acts.length + index), cellMiddle(act)),
		);
	}
	const ids = new Set(acts.map((act) => act.id));
	stateGame.thumps.acts = [...stateGame.thumps.acts, ...acts];
	stateGame.thumps.n++;
	setTimeout(() => {
		stateGame.thumps.acts = stateGame.thumps.acts.filter((act) => !ids.has(act.id));
		stateGame.thumps.n++;
	}, THUMP_MS / stateBetDerived.timeScale());
};

// While a column that may bring the last pillow is awaited, the pillows that have landed breathe
// (their rigs' `wait` loop, components/WinRigs.svelte). When the waiting is over they ease back
// to rest before their still pictures return.
const WAIT_END_MS = 220;
let waitId = 0;
let waitRun = 0;
const clearWaits = () => {
	waitRun++;
	if (!stateGame.waits.acts.length && !stateGame.waits.ending) return;
	stateGame.waits.acts = [];
	stateGame.waits.ending = false;
	stateGame.waits.n++;
};
const updateWaits = () => {
	const { waits } = stateGame;
	// the pillows' breath is heard for as long as a column is awaited
	if (reelView.anticipating.some(Boolean)) sfxLoop('sfx_anticipation');
	else sfxStop('sfx_anticipation');
	if (reelView.anticipating.some(Boolean)) {
		const fresh = reels.flatMap((reel, reelIndex) =>
			reel.run
				? []
				: _.range(ROWS)
						.filter(
							(row) =>
								reelView.board[reelIndex][row + 1]?.name === 'S' &&
								!waits.acts.some((act) => act.reel === reelIndex && act.row === row),
						)
						.map((row) => ({ reel: reelIndex, row, name: 'S', id: ++waitId })),
		);
		if (!fresh.length && !waits.ending) return;
		waitRun++;
		waits.acts = [...waits.acts, ...fresh];
		waits.ending = false;
		waits.n++;
	} else if (waits.acts.length && !waits.ending) {
		const run = ++waitRun;
		waits.ending = true;
		waits.n++;
		setTimeout(() => {
			if (run === waitRun) clearWaits();
		}, WAIT_END_MS);
	}
};

// A column has landed: its strip becomes the six symbols it shows, at scroll 0.
const finish = (reelIndex: number) => {
	const reel = reels[reelIndex];
	const run = reel.run;
	if (!run?.plan) return;
	const shift = Math.round(run.plan.final / PITCH);
	const board = _.range(-1, ROWS + 1).map((k) => symbolAt(reel, k - shift));
	reel.strip = stripOf(board);
	reel.travelled += run.plan.final;
	reel.scroll = 0;
	reel.run = undefined;
	reelView.board[reelIndex] = board;
	reelView.spinning[reelIndex] = false;
	reelView.anticipating[reelIndex] = false;
	setLane(reelIndex, false);
	// a column that really travelled (not one cut short by the next spin) is heard landing
	if (run.plan.distance > 0) {
		const pillowsHere = _.range(ROWS).filter((row) => board[row + 1]?.name === 'S').length;
		sfxColumnLanded(reelIndex, pillowsHere);
		// only a rabbit that has just come: a sleeper already lying there is not heard again
		const fresh = (row: number) =>
			board[row + 1]?.name === 'W' && !((stateGame.covers[`${reelIndex}:${row}`] ?? 0) > 0);
		if (_.range(ROWS).some(fresh)) sfx('sfx_rabbit_land');
	}
	thump(reelIndex, board, run.plan.distance > 0);
	onLanded(reelIndex);
	updateWaits();
	const settle = settles[reelIndex];
	const left = settle ? settleEnd(settle) - performance.now() : 0;
	if (left > 0) setTimeout(() => run.resolve?.(), left);
	else run.resolve?.();
};

let onLanded: (reelIndex: number) => void = () => {};
let anticipated: number[] = [];

// The press: every column starts to spin from rest. Returns at once; the result lands later
// (landSpin). A column still landing from the last round finishes at once first.
export const startSpin = () => {
	sfxSpinStart();
	const flow = stateBet.isTurbo ? SPIN.turbo : SPIN.normal;
	const now = performance.now();
	// the pillows lying on the board as it was, before the columns leave it
	const resting = reels.flatMap((reel, reelIndex) =>
		reel.run || reelView.spinning[reelIndex]
			? []
			: _.range(ROWS)
					.filter((row) => reelView.board[reelIndex][row + 1]?.name === 'S')
					.map((row) => `${reelIndex}:${row}`),
	);
	reels.forEach((reel, reelIndex) => {
		if (reel.run) {
			// unplanned, it lands back on the board it left
			reel.run.plan ??= { at: now, from: reel.scroll, distance: 0, duration: 1, final: 0 };
			settles[reelIndex] = undefined;
			finish(reelIndex);
		}
		settles[reelIndex] = undefined;
		reel.run = { t0: now, speed: flow.speed, gather: flow.gather };
		reelView.spinning[reelIndex] = true;
	});
	reelView.vacant = {};
	clearPillowMarks(resting);
	clearWaits();
	slammed = false;
	loop();
};

export const isSpinning = () => reels.some((reel) => reel.run);

export const reelTravel = () => reels.map((reel) => reel.travelled + reel.scroll);

let slammed = false;

// Plans where a column stops: `at` is when it should be still. The slowing must begin after the
// column has gathered speed and not before now, and the result must go into the strip above
// what is already on screen: the stop moves later when either asks for it.
const planStop = (reelIndex: number, wanted: number, distance: number, board: RawSymbol[]) => {
	const reel = reels[reelIndex];
	const run = reel.run!;
	const now = performance.now();
	const { speed, gather, t0 } = run;
	// the scroll at a time if the column never slowed (only once it has gathered speed)
	const steady = (time: number) => speed * (time - t0 - gather / 2);
	const longest = (3 * (distance + PITCH / 2)) / speed;
	// the result's lowest symbol (k = 4 - n) must be above the first symbol now in view
	const nMin = 5 - firstVisible(scrollAt(run, now));
	const at = Math.max(
		wanted,
		now + longest,
		t0 + gather + longest,
		t0 + gather / 2 + (nMin * PITCH + 2 * distance) / speed,
	);
	const reach = steady(at);
	const n = Math.max(nMin, Math.floor((reach - 2 * distance) / PITCH));
	const slow = (reach - n * PITCH) / 2;
	const duration = (3 * slow) / speed;
	run.plan = {
		at: at - duration,
		from: steady(at - duration),
		distance: slow,
		duration,
		final: n * PITCH,
	};
	board.forEach((symbol, index) => reel.strip.set(index - 1 - n, symbol));
	const scale = stateBetDerived.timeScale();
	settles[reelIndex] = {
		start: run.plan.at + SETTLE.deepestAt * duration - (SETTLE.deepest * SETTLE.length) / scale,
		length: SETTLE.length / scale,
		row: SETTLE.row / scale,
	};
	return at;
};

// The result is in: each column lands in its turn, 200 ms apart, and a column the book
// anticipates (it may bring the last pillow) about a second after the one before, its lane lit
// while it waits. Resolves once every column is still.
export const landSpin = ({
	board,
	anticipation,
	onReelLanded,
}: {
	board: RawSymbol[][];
	anticipation: number[];
	onReelLanded?: (reelIndex: number) => void;
}) => {
	if (!isSpinning()) startSpin();
	const flow = stateBet.isTurbo ? SPIN.turbo : SPIN.normal;
	const fast = slammed;
	anticipated = anticipation.map((value) => value || 0);
	const firstAnticipated = anticipated.findIndex(Boolean);

	onLanded = (reelIndex) => {
		const next = reelIndex + 1;
		if (next < REELS && anticipated[next] > 0 && reels[next].run) {
			reelView.anticipating[next] = true;
			setLane(next, true);
		}
		onReelLanded?.(reelIndex);
	};

	const promises = reels.map(
		(reel) => new Promise<void>((resolve) => (reel.run!.resolve = resolve)),
	);

	let previous = 0;
	reels.forEach((reel, reelIndex) => {
		const run = reel.run!;
		const waits = firstAnticipated >= 0 && reelIndex >= firstAnticipated;
		const quick = fast && !waits;
		const distance = quick ? SPIN.slam.stop : flow.stop;
		const first = run.t0 + (quick ? 0 : flow.firstStop);
		const wanted =
			reelIndex === 0
				? first
				: Math.max(
						first,
						previous +
							(quick ? 0 : flow.stagger) +
							(anticipated[reelIndex] > 0 ? SPIN.anticipation : 0),
					);
		previous = planStop(reelIndex, wanted, distance, board[reelIndex]);
	});
	loop();

	return Promise.all(promises).then(() => undefined);
};

// The stop button: every column that is not waiting on a pillow lands as soon as it can. Before
// the result is in, the landing is planned that way when it comes.
export const slamSpin = () => {
	slammed = true;
	const now = performance.now();
	const firstAnticipated = anticipated.findIndex(Boolean);
	reels.forEach((reel, reelIndex) => {
		const run = reel.run;
		if (!run?.plan || now >= run.plan.at) return;
		if (firstAnticipated >= 0 && reelIndex >= firstAnticipated) return;
		// the planned result is taken back out of the strip and written in again, nearer
		const shift = Math.round(run.plan.final / PITCH);
		const board = _.range(-1, ROWS + 1).map((k) => symbolAt(reel, k - shift));
		_.range(-1, ROWS + 1).forEach((k) => reel.strip.delete(k - shift));
		run.plan = undefined;
		planStop(reelIndex, now, SPIN.slam.stop, board);
	});
};

// A board set at once: a resumed round, or the request failed and the old board comes back.
export const settleReels = (board?: RawSymbol[][]) => {
	sfxStop('sfx_anticipation');
	if (frame) cancelAnimationFrame(frame);
	frame = 0;
	reels.forEach((reel, reelIndex) => {
		const symbols = board?.[reelIndex] ?? reelView.board[reelIndex];
		reel.strip = stripOf(symbols);
		reel.scroll = 0;
		reel.run?.resolve?.();
		reel.run = undefined;
		settles[reelIndex] = undefined;
		reelView.board[reelIndex] = symbols;
		reelView.spinning[reelIndex] = false;
		reelView.anticipating[reelIndex] = false;
		setLane(reelIndex, false);
	});
	reelView.vacant = {};
	clearWaits();
	clock = performance.now();
	publish();
};

// The request failed: the columns land back on the board they left.
export const failSpin = () => {
	if (!isSpinning()) return;
	landSpin({ board: reelView.board.map((reel) => [...reel]), anticipation: [] });
};
