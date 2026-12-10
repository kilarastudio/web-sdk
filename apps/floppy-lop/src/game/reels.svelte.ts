import { stateBet, stateBetDerived } from 'state-shared';

import { stateGame } from './stateGame.svelte';
import { flourish, onFrame } from './motion';

import type { RawSymbol } from './types';
import { clearPillowMarks, pillowLanded, rabbitLanded, setLane } from './marks.svelte';
import { sfx, sfxColumnLanded, sfxLoop, sfxSpinStart, sfxStop } from './sfx';
import { hit } from './impact.svelte';
import {
	BOARD_SIZES,
	CELL,
	DROP,
	FRAME,
	INITIAL_BOARD,
	ROWS,
	REELS,
	cellMiddle,
	cellY,
	streamSymbol,
} from './constants';

// The reels: the drop onto the bed (docs/style.md, Reel motion; the user chose it on 2026-12-07,
// when the spinning strip felt "junky": its crisp symbols slid a third of a cell a frame, half a
// cell in turbo, which strobes, and its stop sound came after the eye had seen it stop).
//
// On the press every symbol breathes in (it rises a little) and the bed is cleared at once: every
// old symbol falls out through the bottom rail, bottom row first, the columns a moment apart, and
// a rabbit lying there from the last round falls out as it lies, on its blanket. The press is
// answered whatever the server takes: the bed stands empty until the result is in. (Until
// 2026-12-10 the old symbols stayed, lifted and bobbing, until the result was known; on a slow
// connection the user read that as stuck: "kurang responsive, seperti stuck di symbol yang
// naik".) Then the new symbols rain in, column by column, each column bottom first with its
// symbols a beat apart, so they are seen and heard landing one on another. (Until 2026-12-08 a
// column fell as one tight stack of old and new symbols; the user: "masih tidak satisfying".)
// Everything falls under gravity with air drag: speed builds towards a soft top speed and never
// passes it. A new symbol lands on its pad and sinks into it with one soft swing (soft things
// give more than hard ones; the pillow and the rabbit have landings of their own, a thump and a
// hop). What a landing sets off - the column's sound, the knock, the hop, the pillow's thump, the
// next lane lighting - happens on the frame the symbol touches the pad, timed on the clock.
//
// What the board draws (`reelItems`): per column, items { k, y, symbol }, y the top edge of the
// symbol's cell in board units. k is the row (0 to 4) for a symbol at rest, lifted or falling in,
// and row − 10 for an old symbol falling out, so the two never share a key.

// `dx`, `rot`: how far it is off its column's middle and how far it is turned as it falls
export type ReelItem = { k: number; y: number; symbol: RawSymbol; dx: number; rot: number };

type Law = { g: number; vt: number };

// how far a symbol has fallen `t` ms after it let go, and how fast it goes then
const fallen = ({ g, vt }: Law, t: number) =>
	t <= 0 ? 0 : ((vt * vt) / g) * Math.log(Math.cosh(Math.min(40, (g * t) / vt)));
const speedOf = ({ g, vt }: Law, t: number) => (t <= 0 ? 0 : vt * Math.tanh((g * t) / vt));
// how long a fall of `distance` takes
const fallTime = ({ g, vt }: Law, distance: number) =>
	(vt / g) * Math.acosh(Math.exp((distance * g) / (vt * vt)));

// a symbol on its way: `start` is when it lets go; an arriving one lands at `contact`. `from`: for
// an old symbol the height it lets go at, for a new one 0
type Fall = {
	symbol: RawSymbol;
	row: number;
	start: number;
	law: Law;
	contact: number;
	from: number;
	// no two symbols fall alike (DROP.loose): how far it is turned and off its column's middle on
	// the way, and how deep it sinks into its pad, as a share of its kind's
	tilt: number;
	dx: number;
	give: number;
};

type Column = {
	// the column's seven symbols at rest (the padding rows above and below the board included)
	board: RawSymbol[];
	// the board it is going to: set when the result is known
	next?: RawSymbol[];
	// since the press: lifted and bobbing until its old symbols let go
	lifted?: { start: number; length: number; by: number };
	// the cells whose old symbols are not drawn (a rabbit has left them, or Flop Time cleared them)
	gone: boolean[];
	leaving: (Fall | undefined)[];
	arriving: (Fall | undefined)[];
	// the column's symbols are in their cells (its last symbol has touched its pad)
	landed?: number;
	// and have come back into shape
	done?: number;
	touched: boolean[];
	heard: boolean;
	felt: boolean;
	resolve?: () => void;
};

const fresh = (board: RawSymbol[]): Column => ({
	board,
	gone: Array.from({ length: ROWS }, () => false),
	leaving: [],
	arriving: [],
	touched: Array.from({ length: ROWS }, () => false),
	heard: false,
	felt: true,
});

const columns: Column[] = INITIAL_BOARD.map((reel) => fresh([...reel]));

const flowOf = () => (stateBet.isTurbo ? DROP.turbo : DROP.normal);

export const reelView = $state({
	// a column is spinning from the press until its symbols are all in their cells
	spinning: Array.from({ length: REELS }, () => false),
	// a column's symbols are moving through the cells (drawn inside the board's edges) from when its
	// old symbols let go until the new ones are all in their cells and the old ones out of sight
	dropping: Array.from({ length: REELS }, () => false),
	anticipating: Array.from({ length: REELS }, () => false),
	// the last round's rabbits are falling out with the old symbols: they are cut at the rails
	clearing: false,
	// the board the reels last stopped on, padding rows included
	board: INITIAL_BOARD.map((reel) => [...reel]),
	// cells of that board left empty until the next spin, by "reel:row" (a rabbit has left them)
	vacant: {} as Record<string, boolean>,
});

// The rabbits on the stopped board have gone (Flop Time is starting): their cells stay empty
// until the reels spin again, rather than showing a rabbit that is no longer there.
export const vacateRabbitCells = () => {
	reelView.board.forEach((reel, reelIndex) => {
		if (reelView.spinning[reelIndex]) return;
		reel.forEach((symbol, index) => {
			if (symbol.name === 'W') reelView.vacant[`${reelIndex}:${index - 1}`] = true;
		});
	});
};

// Flop Time's board, while it is away: the trigger's symbols stay, but where a rabbit lay or a
// pillow stood a plain symbol takes its place, and the pillows' patches are gone. It comes back
// full, the sleepers drop onto it and the first free spin drops through it (a strict blind
// review, 2026-12-07: the bare quilt it came back as stood empty for about 1.4 s).
export const clearBoard = () => {
	reelView.vacant = {};
	columns.forEach((column, reelIndex) => {
		if (reelView.spinning[reelIndex] || column.next) return;
		column.board = column.board.map((symbol) =>
			symbol.name === 'W' || symbol.name === 'S' ? streamSymbol() : { name: symbol.name },
		);
		reelView.board[reelIndex] = column.board;
	});
	clearPillowMarks();
};

// a symbol is drawn while any of it may be inside the board (the board's mask cuts it)
const SHOWN = { top: -CELL * 1.2, bottom: BOARD_SIZES.height + FRAME.inner };

// how high a lifted symbol stands now: it rises from rest with its column, then bobs, each cell
// starting a little after its neighbour, so a wave runs over the waiting board
const liftOf = (reelIndex: number, column: Column, now: number, row = 0) => {
	const lifted = column.lifted;
	if (!lifted || !flourish()) return 0;
	const t = now - lifted.start;
	if (t <= 0) return 0;
	if (t < lifted.length) return lifted.by * (0.5 - 0.5 * Math.cos((Math.PI * t) / lifted.length));
	const late = reelIndex * DROP.bob.wave.col + row * DROP.bob.wave.row;
	const bob = Math.max(0, (t - lifted.length) / DROP.bob.period - late);
	return lifted.by + DROP.bob.by * (0.5 - 0.5 * Math.cos(Math.PI * 2 * bob));
};

// a number between -1 and 1
const either = () => Math.random() * 2 - 1;
// how far along its way a falling symbol is, 0 to 1
const wayOf = (fall: Fall, now: number) =>
	Math.min(1, fallen(fall.law, now - fall.start) / DROP.distance);
// An old symbol turns and drifts more the further it has fallen; a new one comes in turned and
// off its line and is straight and in line as it touches its pad, then rocks once as it sinks.
const looseScratch = { dx: 0, rot: 0 };
const looseOf = (fall: Fall, now: number, arriving: boolean) => {
	const much = flourish();
	if (!much) {
		looseScratch.dx = 0;
		looseScratch.rot = 0;
		return looseScratch;
	}
	if (!arriving) {
		const way = wayOf(fall, now);
		looseScratch.dx = fall.dx * way * much;
		looseScratch.rot = fall.tilt * way * much;
		return looseScratch;
	}
	if (now >= fall.contact) {
		const rock = sink((now - fall.contact) / sinkLength());
		looseScratch.dx = 0;
		looseScratch.rot = -fall.tilt * DROP.loose.rock * rock * much;
		return looseScratch;
	}
	const left = 1 - wayOf(fall, now);
	looseScratch.dx = fall.dx * left * left * much;
	looseScratch.rot = fall.tilt * left * much;
	return looseScratch;
};

const leavingY = (fall: Fall, now: number) => fall.from + fallen(fall.law, now - fall.start);
const arrivingY = (fall: Fall, now: number) =>
	now >= fall.contact
		? cellY(fall.row)
		: cellY(fall.row) - DROP.distance - fall.from + fallen(fall.law, now - fall.start);

// Zero-allocation imperative visitor for Board's pooled symbol sprites:
// slots 0..ROWS-1 are resting/lifted/arriving (k = row), slots ROWS..2*ROWS-1 are leaving (k = row - 10).
export const forEachReelItem = (
	reelIndex: number,
	now: number,
	visit: (slot: number, k: number, y: number, dx: number, rot: number, symbol: RawSymbol) => void,
) => {
	const column = columns[reelIndex];
	if (!column.lifted && !column.leaving.length && !column.arriving.length) {
		for (let row = 0; row < ROWS; row++) {
			visit(row, row, cellY(row), 0, 0, column.board[row + 1]);
		}
		return;
	}
	for (let row = 0; row < ROWS; row++) {
		const leaving = column.leaving[row];
		const arriving = column.arriving[row];
		if (leaving && now >= leaving.start) {
			const y = leavingY(leaving, now);
			if (y < SHOWN.bottom) {
				const l = looseOf(leaving, now, false);
				visit(ROWS + row, row - 10, y, l.dx, l.rot, leaving.symbol);
			}
		} else if (!column.gone[row] && (leaving || !(arriving && now >= arriving.start))) {
			visit(
				row,
				row,
				cellY(row) - liftOf(reelIndex, column, now, row),
				0,
				0,
				column.board[row + 1],
			);
		}
		if (arriving && now >= arriving.start) {
			const y = arrivingY(arriving, now);
			if (y > SHOWN.top) {
				const l = looseOf(arriving, now, true);
				visit(row, row, y, l.dx, l.rot, arriving.symbol);
			}
		}
	}
};

export const isReelsAnimating = () =>
	Boolean(stopTick) ||
	columns.some((c) => Boolean(c.lifted || c.leaving.length || c.arriving.length));

// The sink into the pad (user, 2026-12-04: Floppy Lop's symbols may give like soft things; the
// solid-symbol rule is Pratala's): flatter and wider about its foot, deepest soon after it lands,
// then back with one soft swing. 0 at rest, 1 at its deepest, a little below 0 as it swings back.
const sink = (t: number) => {
	if (t <= 0 || t >= 1) return 0;
	const { deepest } = DROP.sink;
	if (t < deepest) return Math.sin(((t / deepest) * Math.PI) / 2) ** 2;
	const e = (t - deepest) / (1 - deepest);
	return Math.cos(1.5 * Math.PI * e) * (1 - e * e * (3 - 2 * e));
};
const sinkLength = () => DROP.sink.length / stateBetDerived.timeScale();
// the stretch of a fall goes out of a symbol this fast once it has landed
const UNSTRETCH_MS = 60;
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

// The shape of the symbol drawn with key `k` in a column now: its width and height as shares of
// its own. Only soft symbols stretch and sink; the pillow and the rabbit keep their shape.
export const landPoseAt = (
	now: number,
	reelIndex: number,
	k: number,
	name: string,
	out: { sx: number; sy: number },
) => {
	const kind = GIVE[name];
	if (!kind || !flourish()) {
		out.sx = 1;
		out.sy = 1;
		return out;
	}
	const column = columns[reelIndex];
	const give = kind * ((k >= 0 && column.arriving[k]?.give) || 1);
	let stretch: number;
	let depth = 0;
	if (k < 0) {
		const fall = column.leaving[k + 10];
		if (!fall) {
			out.sx = 1;
			out.sy = 1;
			return out;
		}
		stretch =
			DROP.lifted +
			(DROP.stretch - DROP.lifted) * (speedOf(fall.law, now - fall.start) / fall.law.vt);
	} else {
		const fall = column.arriving[k];
		if (fall && now >= fall.start) {
			if (now < fall.contact)
				stretch = DROP.stretch * (speedOf(fall.law, now - fall.start) / fall.law.vt);
			else {
				const since = now - fall.contact;
				const atContact = speedOf(fall.law, fall.contact - fall.start) / fall.law.vt;
				stretch = DROP.stretch * atContact * Math.max(0, 1 - since / UNSTRETCH_MS);
				depth = sink(since / sinkLength());
			}
		} else if (column.lifted) {
			const t = now - column.lifted.start;
			stretch = DROP.lifted * Math.min(1, Math.max(0, t / column.lifted.length));
		} else {
			out.sx = 1;
			out.sy = 1;
			return out;
		}
	}
	out.sx = (1 - stretch * 0.4) * (1 + give * 0.5 * depth);
	out.sy = (1 + stretch) * (1 - give * depth);
	return out;
};

// Things that end later (a pillow's thump, the pillows' breath easing out, a column coming back
// into shape) are deadlines on the same clock, checked every frame, not timers of their own.
type Deadline = { at: number; run: () => void };
let deadlines: Deadline[] = [];
const after = (ms: number, run: () => void) => {
	deadlines.push({ at: performance.now() + ms, run });
	loop();
};

// A pillow lands with a soft thump (its rig's `land`, components/WinRigs.svelte): for that long
// its rig stands in for its still picture.
const THUMP_MS = 450;
let thumpId = 0;
// the pillows landed this spin, each knocking the bed harder than the one before
let pillowsLanded = 0;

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
		const added: { reel: number; row: number; name: string; id: number }[] = [];
		for (let reelIndex = 0; reelIndex < reelView.board.length; reelIndex++) {
			if (reelView.spinning[reelIndex]) continue;
			const board = reelView.board[reelIndex];
			for (let row = 0; row < ROWS; row++) {
				if (
					board[row + 1]?.name === 'S' &&
					!waits.acts.some((act) => act.reel === reelIndex && act.row === row)
				) {
					added.push({ reel: reelIndex, row, name: 'S', id: ++waitId });
				}
			}
		}
		if (!added.length && !waits.ending) return;
		waitRun++;
		waits.acts = [...waits.acts, ...added];
		waits.ending = false;
		waits.n++;
	} else if (waits.acts.length && !waits.ending) {
		const run = ++waitRun;
		waits.ending = true;
		waits.n++;
		after(WAIT_END_MS, () => {
			if (run === waitRun) clearWaits();
		});
	}
};

let onLanded: (reelIndex: number) => void = () => {};
let anticipated: number[] = [];

// A symbol has touched its pad. `felt`: the column really fell (not one finished at once by the
// next spin), so what it brings is heard and knocks the bed (game/impact.svelte.ts).
const touch = (reelIndex: number, column: Column, row: number) => {
	column.touched[row] = true;
	const symbol = column.next?.[row + 1];
	if (!symbol) return;
	const key = `${reelIndex}:${row}`;
	// a sleeper already lying there has not landed again
	const sleeper = (stateGame.covers[key] ?? 0) > 0;
	if (symbol.name === 'W') {
		rabbitLanded(reelIndex, row);
		if (column.felt && !sleeper) {
			hit(0.2, cellMiddle({ reel: reelIndex, row }));
			sfx('sfx_rabbit_land');
		}
	}
	if (symbol.name === 'S') {
		pillowLanded(reelIndex, row);
		const act = { reel: reelIndex, row, name: 'S', id: ++thumpId };
		if (column.felt) hit(0.3 + 0.14 * pillowsLanded, cellMiddle(act));
		pillowsLanded++;
		stateGame.thumps.acts = [...stateGame.thumps.acts, act];
		stateGame.thumps.n++;
		after(THUMP_MS / stateBetDerived.timeScale(), () => {
			stateGame.thumps.acts = stateGame.thumps.acts.filter((other) => other.id !== act.id);
			stateGame.thumps.n++;
		});
	}
	// the column is heard as its first symbol lands, or as its first pillow does
	let pillowCount = 0;
	for (let index = 0; index < ROWS; index++) {
		if (column.next?.[index + 1]?.name === 'S') pillowCount++;
	}
	if (column.felt && !column.heard && (pillowCount ? symbol.name === 'S' : true)) {
		column.heard = true;
		sfxColumnLanded(reelIndex, pillowCount);
	}
};

// Every symbol of a column is in its cell: it counts as stopped.
const land = (reelIndex: number, now: number) => {
	const column = columns[reelIndex];
	if (!column.next) return;
	column.landed = now;
	column.done = now + sinkLength();
	column.board = column.next;
	column.lifted = undefined;
	reelView.board[reelIndex] = column.board;
	reelView.spinning[reelIndex] = false;
	reelView.anticipating[reelIndex] = false;
	setLane(reelIndex, false);
	onLanded(reelIndex);
	updateWaits();
};

// It has come back into shape: it is drawn at rest again, and its part of the spin is over.
const settle = (reelIndex: number) => {
	const column = columns[reelIndex];
	column.leaving = [];
	column.arriving = [];
	column.next = undefined;
	column.landed = undefined;
	column.done = undefined;
	reelView.dropping[reelIndex] = false;
	const resolve = column.resolve;
	column.resolve = undefined;
	resolve?.();
};

// The last round's rabbits (base game) fall out with the old symbols, as they lie: each lets go
// with the cell it lies on, its blanket under it (stateGame.drops), and is gone once it is out of
// sight. (Until 2026-12-08 they faded as the spin began and the sitting rabbit of the reel showed
// under them; the user: "kelinci yang rebah, saat fase clean kembali duduk".)
type Rider = { id: number; keys: string[]; row: number; start: number; law: Law; loose: boolean };
let riders: Rider[] = [];
const endRiders = () => {
	if (!riders.length && !reelView.clearing) return;
	const ids = new Set(riders.map((rider) => rider.id));
	riders = [];
	stateGame.rabbits = stateGame.rabbits.filter((rabbit) => !ids.has(rabbit.id));
	stateGame.drops = {};
	reelView.clearing = false;
};
// the last round's rabbits have been sent out with this spin's clearing
let rode = false;
const ride = (startOf: (reel: number, row: number) => number, law: Law) => {
	endRiders();
	rode = true;
	riders = stateGame.rabbits.map((rabbit) => {
		const row = rabbit.cells[0].row;
		return {
			id: rabbit.id,
			keys: rabbit.cells.map((cell) => `${cell.reel}:${cell.row}`),
			row,
			start: Math.min(...rabbit.cells.map((cell) => startOf(cell.reel, cell.row))),
			law,
			loose: false,
		};
	});
};
const moveRiders = (now: number) => {
	if (!riders.length) return;
	riders = riders.filter((rider) => {
		if (now < rider.start) return true;
		const rabbit = stateGame.rabbits.find((other) => other.id === rider.id);
		if (!rider.loose) {
			rider.loose = true;
			for (const key of rider.keys) {
				delete stateGame.covers[key];
				delete stateGame.wipes[key];
			}
		}
		const dy = fallen(rider.law, now - rider.start);
		// a lying rabbit stands up to a cell above its own
		const out = !rabbit || cellY(rider.row) - CELL + dy >= SHOWN.bottom;
		if (out) {
			stateGame.rabbits = stateGame.rabbits.filter((other) => other.id !== rider.id);
			for (const key of rider.keys) delete stateGame.drops[key];
			return false;
		}
		rabbit.dy = dy;
		for (const key of rider.keys) stateGame.drops[key] = dy;
		return true;
	});
	reelView.clearing = riders.some((rider) => rider.loose);
};

let stopTick: (() => void) | undefined;
const tick = (now: number) => {
	let busy = false;
	columns.forEach((column, reelIndex) => {
		const active = Boolean(column.lifted || column.leaving.length || column.arriving.length);
		if (!active) return;
		busy = true;
		if (
			column.landed === undefined &&
			!reelView.dropping[reelIndex] &&
			column.leaving.some((fall) => fall && now >= fall.start)
		)
			reelView.dropping[reelIndex] = true;
		column.arriving.forEach((fall, row) => {
			if (fall && !column.touched[row] && now >= fall.contact) touch(reelIndex, column, row);
		});
		if (
			column.landed === undefined &&
			column.next &&
			column.arriving.length &&
			column.touched.every(Boolean)
		)
			land(reelIndex, now);
		// Once its symbols are all in their cells and the old ones are out of sight, the column is
		// drawn outside the board's mask again: a rabbit's hop and the sink are not cut at the edge.
		if (
			column.landed !== undefined &&
			reelView.dropping[reelIndex] &&
			column.leaving.every((fall) => !fall || leavingY(fall, now) >= SHOWN.bottom)
		)
			reelView.dropping[reelIndex] = false;
		if (column.done !== undefined && now >= column.done) settle(reelIndex);
	});
	const due = deadlines.filter((deadline) => now >= deadline.at);
	if (due.length) {
		deadlines = deadlines.filter((deadline) => now < deadline.at);
		for (const deadline of due) deadline.run();
	}
	moveRiders(now);
	if (!busy && !deadlines.length && !riders.length && stopTick) {
		stopTick();
		stopTick = undefined;
	}
};
const loop = () => {
	stopTick ??= onFrame(tick);
};

// A column still on its way from the last round ends at once, without a sound.
const finishNow = (reelIndex: number) => {
	const column = columns[reelIndex];
	if (column.next) {
		column.felt = false;
		column.arriving.forEach((_fall, row) => {
			if (!column.touched[row]) touch(reelIndex, column, row);
		});
		if (column.landed === undefined) land(reelIndex, performance.now());
	}
	column.lifted = undefined;
	settle(reelIndex);
};

// The press: every column breathes in and its old symbols fall out, the columns a moment apart;
// the base game's rabbits of the last round fall out with them. Returns at once; the result lands
// later (landSpin). A column still landing from the last round finishes at once.
export const startSpin = () => {
	sfxSpinStart();
	const flow = flowOf();
	const now = performance.now();
	// the bed is cleared once the columns have breathed in
	const clearAt = (reelIndex: number) => now + flow.lift + reelIndex * flow.out.col;
	// the pillows lying on the board as it was, before the columns leave it
	const resting: string[] = [];
	for (let reelIndex = 0; reelIndex < columns.length; reelIndex++) {
		const column = columns[reelIndex];
		if (column.next || reelView.spinning[reelIndex]) continue;
		for (let row = 0; row < ROWS; row++) {
			if (column.board[row + 1]?.name === 'S') resting.push(`${reelIndex}:${row}`);
		}
	}
	columns.forEach((column, reelIndex) => {
		if (column.next || column.lifted) finishNow(reelIndex);
		// what is not drawn now stays undrawn as the column leaves: an emptied cell and the cells
		// under a rabbit's blanket. Flop Time's sleepers stay where they lie; the base game's rabbits
		// lie on until the bed is cleared and fall out with it (ride).
		column.gone = Array.from({ length: ROWS }, (_, row) => {
			const key = `${reelIndex}:${row}`;
			return Boolean(
				reelView.vacant[key] || (stateGame.covers[key] ?? 0) > 0 || column.board[row + 1]?.under,
			);
		});
		column.lifted = { start: now, length: flow.lift, by: flow.liftBy };
		column.touched = Array.from({ length: ROWS }, () => false);
		column.heard = false;
		column.felt = true;
		reelView.spinning[reelIndex] = true;
		planOut(reelIndex, { start: clearAt(reelIndex), row: flow.out.row, law: flow.out.fall });
	});
	rode = false;
	if (stateGame.gameType === 'basegame')
		ride((reel, row) => outStart(reel, row, clearAt(reel), flow.out.row), flow.out.fall);
	reelView.vacant = {};
	pillowsLanded = 0;
	clearPillowMarks(resting);
	clearWaits();
	slammed = false;
	loop();
};

export const isSpinning = () => reelView.spinning.some(Boolean);

// how far each column's newest symbols have fallen, in all (the dev checks read the curve)
const fallenBefore = Array.from({ length: REELS }, () => 0);
export const reelTravel = () =>
	columns.map((column, reelIndex) => {
		const fall = column.arriving[ROWS - 1];
		const now = performance.now();
		if (!fall || now < fall.start) return fallenBefore[reelIndex];
		return fallenBefore[reelIndex] + Math.min(DROP.distance, fallen(fall.law, now - fall.start));
	});

let slammed = false;

// A column's old symbols let go, bottom first, each `row` ms after the one below it.
const planOut = (
	reelIndex: number,
	{ start, row, law }: { start: number; row: number; law: Law },
) => {
	const column = columns[reelIndex];
	const loose = DROP.loose;
	column.leaving = Array.from({ length: ROWS }, (_, index) => {
		if (column.gone[index]) return undefined;
		// not on the dot: each lets go a little early or late
		const begin = start + (ROWS - 1 - index + either() * loose.out) * row;
		// it lets go from where its lift has it then
		return {
			symbol: column.board[index + 1],
			row: index,
			start: Math.max(start, begin),
			law: { g: law.g, vt: law.vt * (1 + either() * loose.speed) },
			contact: Infinity,
			from: cellY(index) - liftOf(reelIndex, column, begin, index),
			tilt: either() * loose.tumble,
			dx: either() * loose.drift,
			give: 1,
		};
	});
};
// when the old symbol of a cell lets go
const outStart = (reelIndex: number, row: number, start: number, gap: number) =>
	start + (ROWS - 1 - row) * gap;

// A column's new symbols fall in from one board height above their cells, bottom first: the
// bottom one lands at `contact`, each next one `row` ms after the one below it. Returns `contact`:
// the column's beat.
const planIn = (
	reelIndex: number,
	board: RawSymbol[],
	{ contact, row, law }: { contact: number; row: number; law: Law },
) => {
	const column = columns[reelIndex];
	const loose = DROP.loose;
	column.next = board;
	column.arriving = Array.from({ length: ROWS }, (_, index) => {
		// the bottom one keeps the beat; the others land a little early or late, each at its own
		// speed, turned and off its line until it touches its pad
		const above = ROWS - 1 - index;
		const lands = contact + (above ? above + either() * loose.land : 0) * row;
		const own = { g: law.g, vt: law.vt * (1 + either() * loose.speed) };
		return {
			symbol: board[index + 1],
			row: index,
			start: lands - fallTime(own, DROP.distance),
			law: own,
			contact: lands,
			from: 0,
			tilt: either() * loose.tilt,
			dx: either() * loose.side,
			give: 1 + either() * loose.give,
		};
	});
	fallenBefore[reelIndex] += DROP.distance;
	return contact;
};

// The result is in: the new symbols rain onto the bed the press cleared, column by column, each
// column's bottom symbol `stagger` ms after the one before; a column the book anticipates (it may
// bring the last pillow) a second later than that, its lane lit while its symbols float down.
// Resolves once every column is still.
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
	const flow = flowOf();
	const fast = slammed;
	anticipated = anticipation.map((value) => value || 0);
	const firstAnticipated = anticipated.findIndex(Boolean);
	const now = performance.now();
	// the drop begins when the clearing has (the columns have breathed in), and not before the
	// result is here
	// when the press began clearing the bed
	const cleared = Math.max(
		...columns.map((column) => (column.lifted ? column.lifted.start + column.lifted.length : now)),
	);
	const begin = Math.max(now, cleared);

	onLanded = (reelIndex) => {
		const next = reelIndex + 1;
		if (next < REELS && anticipated[next] > 0 && reelView.spinning[next]) {
			reelView.anticipating[next] = true;
			setLane(next, true);
		}
		onReelLanded?.(reelIndex);
	};

	const promises = columns.map(
		(column) => new Promise<void>((resolve) => (column.resolve = resolve)),
	);

	const out = fast ? DROP.slam.out : flow.out;
	// the new symbols: when each column's bottom one lands
	let beat = 0;
	columns.forEach((_column, reelIndex) => {
		const waits = firstAnticipated >= 0 && reelIndex >= firstAnticipated;
		const quick = fast && !waits;
		const awaited = anticipated[reelIndex] > 0;
		const law = quick ? DROP.slam.fall : awaited ? DROP.anticipation.fall : flow.fall;
		const row = quick ? DROP.slam.row : awaited ? DROP.anticipation.row : flow.row;
		// its symbols come in behind its old ones, never through them
		const earliest =
			Math.max(now, cleared + reelIndex * out.col + out.row) + fallTime(law, DROP.distance);
		const wanted = quick
			? reelIndex === 0
				? earliest
				: beat + DROP.slam.stagger
			: reelIndex === 0
				? // `first` gives the old symbols time to leave; a result that comes after that finds
					// the bed clear and drops at once (user, 2026-12-10)
					Math.max(now, cleared + flow.first) + fallTime(law, DROP.distance)
				: beat +
					flow.stagger * (1 + (awaited ? 0 : either() * DROP.loose.beat)) +
					(awaited ? DROP.anticipation.wait : 0);
		beat = planIn(reelIndex, board[reelIndex], { contact: Math.max(wanted, earliest), row, law });
	});
	// The press cleared the bed. Rabbits still lying on it (the press came before the game knew it
	// was back in the base game) fall out now.
	if (stateGame.gameType === 'basegame' && !rode)
		ride((reel, row) => outStart(reel, row, begin + reel * out.col, out.row), out.fall);
	loop();

	return Promise.all(promises).then(() => undefined);
};

// The stop button: old symbols still in their cells let go now, and every column whose new
// symbols have not let go and that is not waiting on a pillow pours in at once, never landing
// before the column on its left. Before the result is in, the drop is planned that way when it
// comes.
export const slamSpin = () => {
	slammed = true;
	const now = performance.now();
	const firstAnticipated = anticipated.findIndex(Boolean);
	const { row, fall: law, stagger, out } = DROP.slam;
	let before = -Infinity;
	columns.forEach((column, reelIndex) => {
		const bottom = column.arriving[ROWS - 1];
		const waits = firstAnticipated >= 0 && reelIndex >= firstAnticipated;
		const started = Boolean(bottom && now >= bottom.start);
		if (column.landed === undefined)
			column.leaving.forEach((fall, index) => {
				if (!fall || now >= fall.start) return;
				const begin = Math.min(fall.start, now + (ROWS - 1 - index) * out.row);
				fall.start = begin;
				fall.from = cellY(index) - liftOf(reelIndex, column, begin, index);
			});
		if (!column.next || column.landed !== undefined || waits || !bottom || started) {
			if (bottom) before = Math.max(before, bottom.contact);
			return;
		}
		fallenBefore[reelIndex] -= DROP.distance;
		before = planIn(reelIndex, column.next, {
			contact: Math.max(now + out.row * ROWS + fallTime(law, DROP.distance), before + stagger),
			row,
			law,
		});
	});
	for (const rider of riders) if (!rider.loose) rider.start = Math.min(rider.start, now);
	loop();
};

// A board set at once: a resumed round, or the request failed and the old board comes back.
export const settleReels = (board?: RawSymbol[][]) => {
	sfxStop('sfx_anticipation');
	if (stopTick) {
		stopTick();
		stopTick = undefined;
	}
	// what was to end later ends now (a pillow's thump would otherwise stay)
	const due = deadlines;
	deadlines = [];
	for (const deadline of due) deadline.run();
	columns.forEach((column, reelIndex) => {
		const symbols = board?.[reelIndex] ?? reelView.board[reelIndex];
		column.board = symbols;
		column.lifted = undefined;
		column.leaving = [];
		column.arriving = [];
		column.next = undefined;
		column.landed = undefined;
		column.done = undefined;
		const resolve = column.resolve;
		column.resolve = undefined;
		resolve?.();
		reelView.board[reelIndex] = symbols;
		reelView.spinning[reelIndex] = false;
		reelView.dropping[reelIndex] = false;
		reelView.anticipating[reelIndex] = false;
		setLane(reelIndex, false);
	});
	reelView.vacant = {};
	endRiders();
	clearWaits();
};

// The request failed: the old board drops back in.
export const failSpin = () => {
	if (!isSpinning()) return;
	landSpin({ board: reelView.board.map((reel) => [...reel]), anticipation: [] });
};
