import { stateBet, stateBetDerived } from 'state-shared';

import { flourish } from './motion';
import { stateGame } from './stateGame.svelte';
import { BOARD_DIMENSIONS, BOARD_SIZES, DROP, INITIAL_BOARD, SYMBOL_SIZE } from './constants';
import type { Position, RawSymbol, SymbolState } from './types';

// The reels: symbols drop in from above (the studio's reel motion since Floppy Lop; the owner
// asked for it here on 2026-12-11 in place of the spinning strip). The motion is Floppy Lop's
// (apps/floppy-lop/src/game/reels.svelte.ts), without what belongs to that game's art.
//
// On the press every symbol rises a little and the board is cleared at once: every old symbol
// falls out through the bottom edge, bottom row first, the columns a moment apart. The press is
// answered whatever the server takes: the board stands empty until the result is in. Then the new
// symbols rain in, column by column, each column bottom first with its symbols a beat apart.
// Everything falls under gravity with air drag: speed builds towards a soft top speed and never
// passes it. A new symbol lands in its cell and gives once. No two symbols fall alike
// (DROP.loose). A column the book anticipates (it may bring the scatter that starts The Job) comes
// a second later, its symbols floating down slowly.
//
// Sticky crew stand in the crew layer (components/Crew.svelte), not on the reels: the cells they
// stand in are `kept` through a spin (nothing leaves them, nothing is drawn arriving in them), and
// a cell the crew layer has taken is not drawn by the reels at all (`taken`), so a Driver that
// drives off leaves an empty cell behind, not a copy of itself.
//
// Rows here are the board's own, 0 at the top; the books count the padding row above the board,
// so a book's row is this row + 1 (the `board` arrays keep the padding rows).

const REELS = BOARD_DIMENSIONS.x;
const ROWS = BOARD_DIMENSIONS.y;
const cellY = (row: number) => row * SYMBOL_SIZE;

type Law = { g: number; vt: number };

// how far a symbol has fallen `t` ms after it let go, and how fast it goes then
const fallen = ({ g, vt }: Law, t: number) =>
	t <= 0 ? 0 : ((vt * vt) / g) * Math.log(Math.cosh(Math.min(40, (g * t) / vt)));
const speedOf = ({ g, vt }: Law, t: number) => (t <= 0 ? 0 : vt * Math.tanh((g * t) / vt));
// how long a fall of `distance` takes
const fallTime = ({ g, vt }: Law, distance: number) =>
	(vt / g) * Math.acosh(Math.exp((distance * g) / (vt * vt)));

// a symbol on its way: `start` is when it lets go; an arriving one lands at `contact`. `from`: for
// an old symbol the height it lets go at
type Fall = {
	symbol: RawSymbol;
	row: number;
	start: number;
	law: Law;
	contact: number;
	from: number;
	tilt: number;
	dx: number;
	give: number;
};

type Column = {
	// the column's seven symbols at rest (the padding rows above and below the board included)
	board: RawSymbol[];
	// the board it is going to: set when the result is known
	next?: RawSymbol[];
	// since the press: its symbols rise before they let go
	lifted?: { start: number; length: number; by: number };
	// cells whose old symbol is not drawn and does not fall out (the crew layer has them)
	gone: boolean[];
	// cells a sticky crew member stands in through this spin
	kept: boolean[];
	leaving: (Fall | undefined)[];
	arriving: (Fall | undefined)[];
	// when the column's bottom symbol lets go and lands
	inStart?: number;
	contact?: number;
	landed?: number;
	done?: number;
	touched: boolean[];
	resolve?: () => void;
};

const flags = () => Array.from({ length: ROWS }, () => false);
const columns: Column[] = INITIAL_BOARD.map((reel) => ({
	board: [...reel],
	gone: flags(),
	kept: flags(),
	leaving: [],
	arriving: [],
	touched: flags(),
}));

// What the board draws, per column: slots 0 to 4 are the symbols at rest, lifted or falling in
// (by row), slots 5 to 9 the old symbols falling out. `y` is the top edge of the symbol's cell in
// board units, `dx` and `rot` how far it is off its column's middle and turned as it falls, `sx`
// and `sy` its shape (it stretches a little as it falls and gives as it lands).
type Slot = {
	on: boolean;
	y: number;
	dx: number;
	rot: number;
	sx: number;
	sy: number;
	symbol: RawSymbol;
};
const slot = (symbol: RawSymbol, row: number, on: boolean): Slot => ({
	on,
	y: cellY(row),
	dx: 0,
	rot: 0,
	sx: 1,
	sy: 1,
	symbol,
});

export const reelView = $state({
	slots: INITIAL_BOARD.map((reel) => [
		...Array.from({ length: ROWS }, (_, row) => slot(reel[row + 1], row, true)),
		...Array.from({ length: ROWS }, (_, row) => slot(reel[row + 1], row, false)),
	]),
	// a symbol at rest: static, playing its win, or marked after it
	states: INITIAL_BOARD.map(() => Array.from({ length: ROWS }, () => 'static' as SymbolState)),
	// a column is spinning from the press until its symbols are all in their cells
	spinning: Array.from({ length: REELS }, () => false),
	anticipating: Array.from({ length: REELS }, () => false),
	// the board the reels last stopped on, padding rows included
	board: INITIAL_BOARD.map((reel) => [...reel]),
});

// cells the crew layer has taken, by "reel:row" (the board's rows)
let taken: Record<string, boolean> = {};
const keyOf = (reel: number, row: number) => `${reel}:${row}`;

const flowOf = () => (stateBet.isTurbo ? DROP.turbo : DROP.normal);
const either = () => Math.random() * 2 - 1;
// a symbol is drawn while any of it may be inside the board (the board's mask cuts it)
const SHOWN = { top: -SYMBOL_SIZE * 1.2, bottom: BOARD_SIZES.height + SYMBOL_SIZE * 0.2 };

const liftOf = (column: Column, now: number) => {
	const lifted = column.lifted;
	if (!lifted || !flourish()) return 0;
	const t = now - lifted.start;
	if (t <= 0) return 0;
	if (t >= lifted.length) return lifted.by;
	return lifted.by * (0.5 - 0.5 * Math.cos((Math.PI * t) / lifted.length));
};

// The give as a symbol lands: flatter and wider about its foot, deepest soon after it lands, then
// back with one soft swing. 0 at rest, 1 at its deepest, a little below 0 as it swings back.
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

const leavingY = (fall: Fall, now: number) => fall.from + fallen(fall.law, now - fall.start);
const wayOf = (fall: Fall, now: number) =>
	Math.min(1, fallen(fall.law, now - fall.start) / DROP.distance);

const rest = (target: Slot, symbol: RawSymbol, y: number, on: boolean) => {
	target.on = on;
	target.symbol = symbol;
	target.y = y;
	target.dx = 0;
	target.rot = 0;
	target.sx = 1;
	target.sy = 1;
};

// one column as it is drawn now
const draw = (reelIndex: number, now: number) => {
	const column = columns[reelIndex];
	const slots = reelView.slots[reelIndex];
	const much = flourish();
	const active = Boolean(column.lifted || column.leaving.length || column.arriving.length);
	for (let row = 0; row < ROWS; row++) {
		const still = slots[row];
		const out = slots[ROWS + row];
		const symbol = column.board[row + 1];
		if (!active) {
			rest(still, symbol, cellY(row), !taken[keyOf(reelIndex, row)]);
			out.on = false;
			continue;
		}
		const leaving = column.leaving[row];
		const arriving = column.arriving[row];
		out.on = false;
		still.on = false;
		if (leaving && now >= leaving.start) {
			const y = leavingY(leaving, now);
			if (y < SHOWN.bottom) {
				const way = wayOf(leaving, now);
				const stretch =
					much *
					(DROP.lifted +
						(DROP.stretch - DROP.lifted) *
							(speedOf(leaving.law, now - leaving.start) / leaving.law.vt));
				out.on = true;
				out.symbol = leaving.symbol;
				out.y = y;
				out.dx = leaving.dx * way * much;
				out.rot = leaving.tilt * way * much;
				out.sx = 1 - stretch * 0.4;
				out.sy = 1 + stretch;
			}
		} else if (!column.gone[row] && (leaving || !(arriving && now >= arriving.start))) {
			// at rest or lifted, until it lets go; after the column has landed, the new symbol
			const lifted = column.lifted
				? DROP.lifted *
					Math.min(1, Math.max(0, (now - column.lifted.start) / column.lifted.length)) *
					much
				: 0;
			rest(still, symbol, cellY(row) - liftOf(column, now), true);
			still.sx = 1 - lifted * 0.4;
			still.sy = 1 + lifted;
		}
		if (arriving && now >= arriving.start) {
			const landed = now >= arriving.contact;
			const y = landed
				? cellY(row)
				: cellY(row) - DROP.distance + fallen(arriving.law, now - arriving.start);
			if (y > SHOWN.top) {
				let stretch: number;
				let depth = 0;
				still.on = true;
				still.symbol = arriving.symbol;
				still.y = y;
				if (landed) {
					const since = now - arriving.contact;
					const atContact =
						speedOf(arriving.law, arriving.contact - arriving.start) / arriving.law.vt;
					stretch = DROP.stretch * atContact * Math.max(0, 1 - since / UNSTRETCH_MS);
					depth = sink(since / sinkLength());
					still.dx = 0;
					still.rot = -arriving.tilt * DROP.loose.rock * depth * much;
				} else {
					const left = 1 - wayOf(arriving, now);
					stretch = DROP.stretch * (speedOf(arriving.law, now - arriving.start) / arriving.law.vt);
					still.dx = arriving.dx * left * left * much;
					still.rot = arriving.tilt * left * much;
				}
				const give = DROP.give * arriving.give * much;
				still.sx = (1 - stretch * much * 0.4) * (1 + give * 0.5 * depth);
				still.sy = (1 + stretch * much) * (1 - give * depth);
			}
		}
	}
};
const drawAll = (now = performance.now()) => columns.forEach((_column, index) => draw(index, now));

let onLanded: (reelIndex: number) => void = () => {};
let onSymbolLanded: (symbol: RawSymbol) => void = () => {};
let anticipated: number[] = [];
let slammed = false;

// Every symbol of a column is in its cell: it counts as stopped.
const land = (reelIndex: number, now: number) => {
	const column = columns[reelIndex];
	if (!column.next) return;
	column.landed = now;
	column.done = now + sinkLength();
	column.board = column.next;
	column.lifted = undefined;
	// what dropped into a cell is the reels' to draw again
	column.arriving.forEach((fall, row) => {
		if (fall) delete taken[keyOf(reelIndex, row)];
	});
	column.gone = column.kept.map((kept, row) => kept || Boolean(taken[keyOf(reelIndex, row)]));
	reelView.board[reelIndex] = column.board;
	reelView.spinning[reelIndex] = false;
	reelView.anticipating[reelIndex] = false;
	onLanded(reelIndex);
};

// It has come back into shape: it is drawn at rest again, and its part of the spin is over.
const settle = (reelIndex: number) => {
	const column = columns[reelIndex];
	column.leaving = [];
	column.arriving = [];
	column.next = undefined;
	column.landed = undefined;
	column.done = undefined;
	column.inStart = undefined;
	column.contact = undefined;
	const resolve = column.resolve;
	column.resolve = undefined;
	resolve?.();
};

let frame = 0;
const tick = () => {
	frame = 0;
	const now = performance.now();
	let busy = false;
	columns.forEach((column, reelIndex) => {
		if (!(column.lifted || column.leaving.length || column.arriving.length)) return;
		busy = true;
		column.arriving.forEach((fall, row) => {
			if (!fall || column.touched[row] || now < fall.contact) return;
			column.touched[row] = true;
			onSymbolLanded(fall.symbol);
		});
		if (
			column.landed === undefined &&
			column.next &&
			column.contact !== undefined &&
			now >= column.contact &&
			column.touched.every(Boolean)
		)
			land(reelIndex, now);
		if (column.done !== undefined && now >= column.done) settle(reelIndex);
		draw(reelIndex, now);
	});
	if (busy) loop();
};
const loop = () => {
	frame ||= requestAnimationFrame(tick);
};

// A column still on its way from the last round ends at once.
const finishNow = (reelIndex: number) => {
	const column = columns[reelIndex];
	if (column.next && column.landed === undefined) {
		column.touched = column.touched.map(() => true);
		land(reelIndex, performance.now());
	}
	column.lifted = undefined;
	settle(reelIndex);
};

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
		const begin = Math.max(start, start + (ROWS - 1 - index + either() * loose.out) * row);
		return {
			symbol: column.board[index + 1],
			row: index,
			start: begin,
			law: { g: law.g, vt: law.vt * (1 + either() * loose.speed) },
			contact: Infinity,
			from: cellY(index) - liftOf(column, begin),
			tilt: either() * loose.tumble,
			dx: either() * loose.drift,
			give: 1,
		};
	});
};

// A column's new symbols fall in from one board height above their cells, bottom first: the
// bottom one lands at `contact`, each next one `row` ms after the one below it. Nothing falls
// into a kept cell. Returns `contact`: the column's beat.
const planIn = (
	reelIndex: number,
	board: RawSymbol[],
	{ contact, row, law }: { contact: number; row: number; law: Law },
) => {
	const column = columns[reelIndex];
	const loose = DROP.loose;
	column.next = board;
	column.contact = contact;
	column.inStart = contact - fallTime(law, DROP.distance);
	column.arriving = Array.from({ length: ROWS }, (_, index) => {
		if (column.kept[index]) return undefined;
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
	column.touched = column.kept.map((kept) => kept);
	return contact;
};

export const isSpinning = () => reelView.spinning.some(Boolean);

// The press (or, in The Job, the start of a free spin): every column rises and its old symbols
// fall out, the columns a moment apart. `keep`: the cells sticky crew stand in, as the books
// count rows. Returns at once; the result lands later (landSpin).
export const startSpin = ({ keep = [] }: { keep?: Position[] } = {}) => {
	const flow = flowOf();
	const now = performance.now();
	columns.forEach((column, reelIndex) => {
		if (column.next || column.lifted) finishNow(reelIndex);
		column.kept = flags();
		keep.forEach((cell) => {
			if (cell.reel !== reelIndex || cell.row < 1 || cell.row > ROWS) return;
			column.kept[cell.row - 1] = true;
			taken[keyOf(reelIndex, cell.row - 1)] = true;
		});
		column.gone = column.kept.map((kept, row) => kept || Boolean(taken[keyOf(reelIndex, row)]));
		column.lifted = { start: now, length: flow.lift, by: flow.liftBy };
		column.touched = flags();
		reelView.spinning[reelIndex] = true;
		reelView.states[reelIndex] = reelView.states[reelIndex].map(() => 'static');
		planOut(reelIndex, {
			start: now + flow.lift + reelIndex * flow.out.col,
			row: flow.out.row,
			law: flow.out.fall,
		});
	});
	slammed = false;
	anticipated = [];
	drawAll(now);
	loop();
};

// The result is in: the new symbols rain onto the board the press cleared, column by column, each
// column's bottom symbol `stagger` ms after the one before; a column the book anticipates a
// second later than that, lit while its symbols float down. Resolves once every column is still.
export const landSpin = ({
	board,
	anticipation = [],
	keep,
	onReelLanded,
	onSymbolLand,
}: {
	board: RawSymbol[][];
	anticipation?: number[];
	keep?: Position[];
	onReelLanded?: (reelIndex: number) => void;
	onSymbolLand?: (symbol: RawSymbol) => void;
}) => {
	if (!isSpinning()) startSpin({ keep });
	const flow = flowOf();
	const fast = slammed;
	anticipated = anticipation.map((value) => value || 0);
	const firstAnticipated = anticipated.findIndex(Boolean);
	const now = performance.now();
	// the drop begins when the clearing has (the columns have risen), and not before the result
	const cleared = Math.max(
		...columns.map((column) => (column.lifted ? column.lifted.start + column.lifted.length : now)),
	);

	onSymbolLanded = onSymbolLand ?? (() => {});
	onLanded = (reelIndex) => {
		const next = reelIndex + 1;
		if (next < REELS && anticipated[next] > 0 && reelView.spinning[next])
			reelView.anticipating[next] = true;
		onReelLanded?.(reelIndex);
	};

	const promises = columns.map(
		(column) => new Promise<void>((resolve) => (column.resolve = resolve)),
	);

	const out = fast ? DROP.slam.out : flow.out;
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
					// the board clear and drops at once
					Math.max(now, cleared + flow.first) + fallTime(law, DROP.distance)
				: beat +
					flow.stagger * (1 + (awaited ? 0 : either() * DROP.loose.beat)) +
					(awaited ? DROP.anticipation.wait : 0);
		beat = planIn(reelIndex, board[reelIndex], { contact: Math.max(wanted, earliest), row, law });
	});
	loop();

	return Promise.all(promises).then(() => undefined);
};

// The stop button: old symbols still in their cells let go now, and every column whose new
// symbols have not let go and that is not awaited pours in at once, never landing before the
// column on its left. Before the result is in, the drop is planned that way when it comes.
export const slamSpin = () => {
	if (!isSpinning()) return;
	slammed = true;
	const now = performance.now();
	const firstAnticipated = anticipated.findIndex(Boolean);
	const { row, fall: law, stagger, out } = DROP.slam;
	let before = -Infinity;
	columns.forEach((column, reelIndex) => {
		const waits = firstAnticipated >= 0 && reelIndex >= firstAnticipated;
		const started = column.inStart !== undefined && now >= column.inStart;
		if (column.landed === undefined)
			column.leaving.forEach((fall, index) => {
				if (!fall || now >= fall.start) return;
				fall.start = Math.min(fall.start, now + (ROWS - 1 - index) * out.row);
				fall.from = cellY(index) - liftOf(column, fall.start);
			});
		if (!column.next || column.landed !== undefined || waits || started) {
			if (column.contact !== undefined) before = Math.max(before, column.contact);
			return;
		}
		before = planIn(reelIndex, column.next, {
			contact: Math.max(now + out.row * ROWS + fallTime(law, DROP.distance), before + stagger),
			row,
			law,
		});
	});
	loop();
};

// A board set at once: a resumed round, the end of The Job, or the motion test.
export const settleReels = (board?: RawSymbol[][]) => {
	taken = {};
	columns.forEach((column, reelIndex) => {
		const symbols = board?.[reelIndex] ?? reelView.board[reelIndex];
		column.board = [...symbols];
		column.lifted = undefined;
		column.gone = flags();
		column.kept = flags();
		reelView.board[reelIndex] = column.board;
		reelView.spinning[reelIndex] = false;
		reelView.anticipating[reelIndex] = false;
		reelView.states[reelIndex] = reelView.states[reelIndex].map(() => 'static');
		settle(reelIndex);
	});
	drawAll();
};

// The request failed: the old board drops back in.
export const failSpin = () => {
	if (!isSpinning()) return;
	landSpin({ board: reelView.board.map((reel) => [...reel]) });
};

// The crew layer has these cells (rows as the books count them): the reels do not draw them.
export const takeCells = (cells: Position[]) => {
	cells.forEach((cell) => {
		if (cell.row >= 1 && cell.row <= ROWS) taken[keyOf(cell.reel, cell.row - 1)] = true;
	});
	drawAll();
};
// The crew layer lets cells go (all of them without `cells`): the reels draw them again, and the
// symbols under the crew fall out with the rest.
export const releaseCells = (cells?: Position[]) => {
	if (cells) cells.forEach((cell) => delete taken[keyOf(cell.reel, cell.row - 1)]);
	else taken = {};
	drawAll();
};

// A symbol at rest plays its win (row as the books count it); resolves when it has played. A
// cell the crew layer has is marked there (crewMark), for as long as a symbol's win takes.
const WIN_MS = 300;
const winDone: Record<string, () => void> = {};
export const playWin = ({ reel, row }: Position) =>
	new Promise<void>((resolve) => {
		const index = row - 1;
		const length = (WIN_MS * stateGame.winPace) / stateBetDerived.timeScale();
		if (index < 0 || index >= ROWS || !reelView.slots[reel][index].on) {
			setTimeout(resolve, length);
			return;
		}
		const key = keyOf(reel, index);
		winDone[key]?.();
		const done = () => {
			if (winDone[key] !== done) return;
			delete winDone[key];
			reelView.states[reel][index] = 'postWinStatic';
			resolve();
		};
		winDone[key] = done;
		reelView.states[reel][index] = 'win';
		// should the symbol not report back (it was redrawn meanwhile), the round still goes on
		setTimeout(done, length + 400);
	});
export const winPlayed = (reel: number, index: number) => winDone[keyOf(reel, index)]?.();
