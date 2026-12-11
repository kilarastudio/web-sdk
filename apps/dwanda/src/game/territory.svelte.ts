import _ from 'lodash';

import { stateBetDerived } from 'state-shared';

import { BOARD_DIMENSIONS, MARK, type Tier } from './constants';

// The territory as the board shows it, and the timing of how it gets there. One clock (ms, already
// sped up by turbo) runs from the moment the territory changes; every cell knows when on that
// clock it changes and for how long its own motion lasts, and is drawn from that alone
// (components/TerritoryFloor.svelte under the symbols, components/Territory.svelte over them).
//
// What a cell does when the territory changes:
//   mark    an empty cell takes a side: the colour grows out of the cell's middle
//   clash   a cell becomes a Clash cell: the two colours slam together, a flash, the value pops in
//   double  a Clash cell's value doubles: the value punches up and a ring leaves the cell
export type CellMotion = 'none' | 'mark' | 'clash' | 'double';

export type Cell = {
	mark: number;
	value: number;
	fromMark: number;
	fromValue: number;
	motion: CellMotion;
	at: number;
	duration: number;
};

export type Grid = Cell[][];

const still = (mark = 0, value = 0): Cell => ({
	mark,
	value,
	fromMark: mark,
	fromValue: value,
	motion: 'none',
	at: 0,
	duration: 0,
});

const emptyGrid = (): Grid =>
	_.range(BOARD_DIMENSIONS.x).map(() => _.range(BOARD_DIMENSIONS.y).map(() => still()));

export const DURATION = { mark: 300, clash: 460, double: 360, startClash: 560, sweep: 520 };
const SPREAD_DELAY = 170;

export const territory = $state({
	cells: emptyGrid() as Grid,
	clock: 0,
	// 1 while the territory stands; runs down to 0 when it is cleared
	fade: 1,
	// the light that crosses an empty board when the Duel starts on nothing: 0 to 1, -1 when off
	sweep: -1,
	// Clash cells that are multiplying a win right now ("reel:row"), and how far their pulse is
	applied: [] as string[],
	applyClock: 1,
});

export const key = (reel: number, row: number) => `${reel}:${row}`;

export const cellProgress = (cell: Cell, clock: number) =>
	cell.motion === 'none' ? 1 : Math.min(1, Math.max(0, (clock - cell.at) / cell.duration));

// what the cell shows at this moment of the clock: its old state until its turn comes
export const shownMark = (cell: Cell, clock: number) =>
	cell.motion === 'none' || clock >= cell.at ? cell.mark : cell.fromMark;

// How the board is counted for the two sides. A Clash cell carries both colours, so it counts for
// both: a side's number is every cell that shows its colour (its own cells plus the Clash cells).
// `own` is the cells only that side holds, `clash` the cells the two share.
export const countMarks = (grid: Grid) => {
	const marks = grid.flat();
	const own = {
		phoenix: marks.filter((cell) => cell.mark === MARK.phoenix).length,
		dragon: marks.filter((cell) => cell.mark === MARK.dragon).length,
	};
	const clash = marks.filter((cell) => cell.mark === MARK.clash).length;

	return { own, clash, phoenix: own.phoenix + clash, dragon: own.dragon + clash };
};

// How strong a Clash cell looks, from its value: ×2 is step 1, ×4 step 2 ... ×1,024 step 10.
export const clashStep = (value: number) => Math.max(1, Math.round(Math.log2(Math.max(2, value))));
// the colour that marks strong ground: none below ×8, then pale to full
export const STRONG_COLOR = 0xffd23f;

type Change = {
	marks: number[][];
	clash: number[][];
	reason: 'marked' | 'start';
	tier?: Tier;
	// the cells of the clusters that just won: they are marked first, cells the mark spread to after
	winPositions: string[];
};

// Lays the new territory over the old one and gives every changed cell its turn. Returns how long
// the whole change takes on the clock.
const plan = ({ marks, clash, reason, winPositions }: Change) => {
	const before = territory.cells;
	const won = new Set(winPositions);
	const cells: Grid = marks.map((reel, reelIndex) =>
		reel.map((mark, rowIndex) => {
			const old = before[reelIndex]?.[rowIndex] ?? still();
			const value = mark === MARK.clash ? (clash[reelIndex]?.[rowIndex] ?? 0) : 0;
			const cell = { ...still(mark, value), fromMark: old.mark, fromValue: old.value };
			if (mark === old.mark && value === old.value) return cell;
			if (mark === MARK.clash) cell.motion = old.mark === MARK.clash ? 'double' : 'clash';
			else if (mark !== MARK.none) cell.motion = 'mark';

			return cell;
		}),
	);
	const each = (motion: CellMotion) =>
		cells.flatMap((reel, reelIndex) =>
			reel.flatMap((cell, rowIndex) =>
				cell.motion === motion ? [{ cell, reelIndex, rowIndex }] : [],
			),
		);
	let end = 0;

	if (reason === 'start') {
		// the Duel's starting board is set in front of the player: each side's territory rolls in
		// from its own edge, then the Clash cells are struck one by one, the biggest last
		const last = BOARD_DIMENSIONS.x - 1;
		for (const { cell, reelIndex, rowIndex } of each('mark')) {
			const fromEdge = cell.mark === MARK.phoenix ? reelIndex : last - reelIndex;
			cell.at = fromEdge * 130 + rowIndex * 18;
			cell.duration = DURATION.mark;
			end = Math.max(end, cell.at + cell.duration);
		}
		const struck = _.sortBy(each('clash'), [
			({ cell }) => cell.value,
			({ reelIndex }) => reelIndex,
			({ rowIndex }) => rowIndex,
		]);
		const first = end > 0 ? end - 60 : 120;
		const gap = struck.length > 5 ? 130 : 220;
		struck.forEach(({ cell }, index) => {
			const biggest = index === struck.length - 1 && cell.value > struck[0].cell.value;
			cell.at = first + index * gap + (biggest ? 160 : 0);
			cell.duration = DURATION.startClash;
			end = Math.max(end, cell.at + cell.duration);
		});

		territory.cells = cells;

		return end;
	}

	// a winning cascade: the clusters' own cells, then the cells the mark spread to (the Duel),
	// then every new Clash cell, then every doubling; each kind has its own beat
	const marking = each('mark');
	for (const { cell, reelIndex, rowIndex } of marking) {
		cell.at = won.has(key(reelIndex, rowIndex)) ? 0 : SPREAD_DELAY;
		cell.duration = DURATION.mark;
		end = Math.max(end, cell.at + cell.duration);
	}
	const made = each('clash');
	const madeStart = Math.max(0, end - 90);
	made.forEach(({ cell }, index) => {
		cell.at = madeStart + index * (made.length > 6 ? 55 : 90);
		cell.duration = DURATION.clash;
		end = Math.max(end, cell.at + cell.duration);
	});
	const doubled = each('double');
	const doubledStart = made.length ? Math.max(0, end - 160) : end;
	doubled.forEach(({ cell }, index) => {
		cell.at = doubledStart + index * (doubled.length > 6 ? 45 : 70);
		cell.duration = DURATION.double;
		end = Math.max(end, cell.at + cell.duration);
	});

	territory.cells = cells;

	return end;
};

// One clock at a time: a newer change takes the clock over and lets the older one's wait go.
let run = 0;

const runClock = (set: (clock: number) => void, end: number) =>
	new Promise<void>((resolve) => {
		const mine = ++run;
		let clock = 0;
		let last = performance.now();
		set(0);
		if (end <= 0) return resolve();
		const frame = (now: number) => {
			if (mine !== run) return resolve();
			clock += (now - last) * stateBetDerived.timeScale();
			last = now;
			set(Math.min(clock, end));
			if (clock >= end) return resolve();
			requestAnimationFrame(frame);
		};
		requestAnimationFrame(frame);
	});

export const changeTerritory = async (change: Change) => {
	territory.fade = 1;
	const end = plan(change);
	const empty = change.reason === 'start' && end === 0;
	if (empty) {
		// the Duel starts on nothing: a light crosses the empty board
		await runClock((clock) => (territory.sweep = clock / DURATION.sweep), DURATION.sweep);
		territory.sweep = -1;

		return;
	}
	await runClock((clock) => (territory.clock = clock), end);
};

// Puts the territory on the board as it stands, with no motion (a round resumed mid-Duel).
export const setTerritory = (marks: number[][], clash: number[][]) => {
	run++;
	territory.fade = 1;
	territory.sweep = -1;
	territory.cells = marks.map((reel, reelIndex) =>
		reel.map((mark, rowIndex) =>
			still(mark, mark === MARK.clash ? (clash[reelIndex]?.[rowIndex] ?? 0) : 0),
		),
	);
};

export const isEmpty = () => territory.cells.every((reel) => reel.every((cell) => !cell.mark));

// The territory leaves the board: it fades, then the cells are empty.
export const clearTerritory = async () => {
	if (isEmpty()) {
		territory.fade = 1;

		return;
	}
	const mine = ++run;
	const start = performance.now();
	const LENGTH = 240;
	await new Promise<void>((resolve) => {
		const frame = (now: number) => {
			if (mine !== run) return resolve();
			const progress = Math.min(1, ((now - start) * stateBetDerived.timeScale()) / LENGTH);
			territory.fade = 1 - progress;
			if (progress >= 1) return resolve();
			requestAnimationFrame(frame);
		};
		requestAnimationFrame(frame);
	});
	if (mine !== run) return;
	territory.cells = emptyGrid();
	territory.clock = 0;
	territory.fade = 1;
};

// The Clash cells under a paying cluster pulse while they multiply its win.
let applyRun = 0;

export const pulseApplied = (keys: string[]) => {
	if (!keys.length) return;
	const mine = ++applyRun;
	const start = performance.now();
	const LENGTH = 520;
	territory.applied = keys;
	territory.applyClock = 0;
	const frame = (now: number) => {
		if (mine !== applyRun) return;
		const progress = Math.min(1, ((now - start) * stateBetDerived.timeScale()) / LENGTH);
		territory.applyClock = progress;
		if (progress >= 1) {
			territory.applied = [];

			return;
		}
		requestAnimationFrame(frame);
	};
	requestAnimationFrame(frame);
};
