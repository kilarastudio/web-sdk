import { stateGame, cellKey } from './stateGame.svelte';
import { animate, lerp, wait } from './motion';
import { isSpinning, reelView, startSpin } from './reels.svelte';
import { hit } from './impact.svelte';
import { BOARD_MIDDLE } from './constants';
import { clearIdles } from './idle.svelte';
import { puff } from './breeze.svelte';
import { stateBetDerived } from 'state-shared';
import { sfxSymbolWins } from './sfx';
import type { Cell } from './types';
import { winClock } from './winPop';

// What happens on the board between the reels' spins: the win rings and the message over the
// board.

// A win: its cells are ringed in Kilau and the symbols on them play their win motion (their
// rigs, components/WinRigs.svelte). The rings stay until the next spin; the ribbons along the
// lines go when the win's show is over. `pop`: the pillows that
// start or add free spins. A cell under a rabbit shows the rabbit, not a symbol.
//
// The win order (docs/animation-brief.md): all wins of a spin show together, but they start
// column by column from the left, WIN_STEP_MS apart; a rabbit's number takes the last turn. The
// round moves on after WIN_MS as before; a later column plays its act out (it starts up to
// 0.28 s later and lasts as long as the first). Meanwhile the symbols that did not win are dim
// (rabbits never are).
export const WIN_MS = 900;
export const WIN_POP_MS = 1400;
// more free spins in Flop Time: the pillows are fluffed twice (their rigs' `win`)
export const WIN_MORE_MS = 1100;
// 90 since 2026-12-07 (was 70): each symbol jumps (game/winPop.ts) as the ribbon reaches its
// column, which the ribbon does about 95 ms apart
export const WIN_STEP_MS = 90;
const DIM_IN_MS = 120;
const DIM_OUT_MS = 200;
// how far the rest of the board dims for a win under the bet
const DIM_SMALL = 0.3;
const THREAD_OUT_MS = 320;

// each winning column's turn, in ms, and the turn after the last column (the rabbits' numbers)
export const winOrder = (cells: Cell[], pop = false) => {
	const columns = [...new Set(cells.map((cell) => cell.reel))].sort((a, b) => a - b);
	const step = pop ? 0 : WIN_STEP_MS;
	return {
		delayOf: (reel: number) => Math.max(0, columns.indexOf(reel)) * step,
		last: columns.length * step,
	};
};

let dimRun = 0;
const dimTo = (to: number, duration: number) => {
	const run = ++dimRun;
	const from = stateGame.win.dim;
	return animate(duration, (progress) => {
		if (run === dimRun) stateGame.win.dim = lerp(from, to, progress);
	});
};

export const ringWin = async (
	cells: Cell[],
	{
		pop = false,
		more = false,
		big = [],
		lines = [],
		small = false,
	}: { pop?: boolean; more?: boolean; big?: Cell[]; lines?: Cell[][]; small?: boolean } = {},
) => {
	const order = winOrder(cells, pop);
	const bigKeys = new Set(big.map(cellKey));
	const span = pop ? (more ? WIN_MORE_MS : WIN_POP_MS) : WIN_MS;
	stateGame.win.cells = Object.fromEntries(cells.map((cell) => [cellKey(cell), true]));
	stateGame.win.lines = lines;
	stateGame.win.delays = Object.fromEntries(
		cells.map((cell) => [cellKey(cell), order.delayOf(cell.reel)]),
	);
	stateGame.win.span = span;
	stateGame.win.pop = pop;
	stateGame.win.small = small;
	stateGame.win.popAct = more ? 'win' : 'trigger';
	stateGame.win.alpha = 1;
	stateGame.win.thread = 1;
	stateGame.win.acts = cells
		.filter((cell) => !((stateGame.covers[cellKey(cell)] ?? 0) > 0))
		.map((cell) => ({
			...cell,
			name: reelView.board[cell.reel]?.[cell.row + 1]?.name ?? '',
			delay: order.delayOf(cell.reel),
			big: bigKeys.has(cellKey(cell)),
		}))
		.filter((act) => act.name && act.name !== 'W');
	winClock.start = performance.now();
	winClock.timeScale = stateBetDerived.timeScale();
	const run = ++stateGame.win.act;
	// each winning symbol is heard with its act, on its column's turn (the pillows' own sounds are
	// the trigger's and the retrigger's)
	if (!pop)
		sfxSymbolWins(
			[...stateGame.win.acts]
				.sort((a, b) => (a.delay ?? 0) - (b.delay ?? 0))
				.map((act) => ({ name: act.name, delay: (act.delay ?? 0) / stateBetDerived.timeScale() })),
		);
	// the bed feels the win: a nudge for a line, more for a symbol's larger act; the pillows that
	// start Flop Time strike it as hard as anything does, and a wave runs out from its middle
	if (pop) hit(more ? 0.6 : 1, BOARD_MIDDLE);
	else hit(big.length ? 0.4 : small ? 0.1 : 0.22);
	void dimTo(small ? DIM_SMALL : 1, DIM_IN_MS);
	await animate(span, (progress) => (stateGame.win.pulse = progress));
	if (run !== stateGame.win.act) return;
	stateGame.win.pulse = 0;
	// the round goes on; the later columns finish their acts, then the board brightens again
	void (async () => {
		await wait(order.last);
		if (run !== stateGame.win.act) return;
		// The ribbons go with the win's show; the gold piping round the winning pads stays until
		// the next spin (the fourth blind review, 2026-12-08: "after the round the gold lines stay
		// drawn across a board that is no longer dimmed").
		void animate(THREAD_OUT_MS, (progress) => {
			if (run === stateGame.win.act) stateGame.win.thread = 1 - progress;
		});
		if (!stateGame.win.acts.length) return;
		stateGame.win.acts = [];
		void dimTo(0, DIM_OUT_MS);
	})();
};

// what is left of a win's motion goes at once: a new spin has begun
const endWinActs = () => {
	if (stateGame.win.acts.length) stateGame.win.acts = [];
	if (stateGame.win.dim > 0) void dimTo(0, DIM_IN_MS);
};

export const clearWin = async () => {
	endWinActs();
	if (!stateGame.win.alpha) return;
	const from = stateGame.win.alpha;
	await animate(120, (progress) => (stateGame.win.alpha = lerp(from, 0, progress)));
	stateGame.win.cells = {};
	stateGame.win.lines = [];
};

// The board steps back and is gone, and comes back: the way into Flop Time is watched on the bare
// meadow (user, 2026-12-03: "board dan HUD menghilang, animasi matahari turun dan cahaya berubah
// jadi senja. setelah itu board dan HUD muncul lagi").
const BOARD_OUT_MS = 260;
const BOARD_IN_MS = 320;
const fadeBoard = (to: number, duration: number) => {
	const from = stateGame.board.alpha;
	return animate(duration, (progress) => (stateGame.board.alpha = lerp(from, to, progress)));
};
export const hideBoard = () => fadeBoard(0, BOARD_OUT_MS);
export const showBoard = () => fadeBoard(1, BOARD_IN_MS);

// a word over the board for a moment: it fades in, rises a little and fades out
export const showMessage = async (text: string) => {
	stateGame.message.text = text;
	await animate(1300, (progress) => {
		stateGame.message.rise = progress;
		stateGame.message.alpha =
			progress < 0.15 ? progress / 0.15 : progress > 0.75 ? (1 - progress) / 0.25 : 1;
	});
	stateGame.message.alpha = 0;
};

// A spin begins: the last win's rings go and the reels start if they are not running yet. The
// base game's rabbits lie on until the bed is cleared, and fall out with it (reels.svelte.ts).
export const beginSpin = () => {
	clearIdles();
	puff();
	clearWin();
	if (!isSpinning()) startSpin();
};
