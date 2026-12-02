import { stateGame, cellKey } from './stateGame.svelte';
import { animate, lerp } from './motion';
import { rabbitsLeave } from './rabbits.svelte';
import { isSpinning, reelView, startSpin } from './reels.svelte';
import { gust } from './world.svelte';
import type { Cell } from './types';

// What happens on the board between the reels' spins: the win rings, the Fluffle badge, the
// message over the board.

// A win: its cells are ringed in Kilau and the symbols on them play their win motion (their
// rigs, components/WinRigs.svelte). The rings stay until the next spin. `pop`: the pillows that
// start or add free spins. A cell under a rabbit shows the rabbit, not a symbol.
export const WIN_MS = 900;
export const WIN_POP_MS = 1100;
export const ringWin = async (cells: Cell[], { pop = false }: { pop?: boolean } = {}) => {
	stateGame.win.cells = Object.fromEntries(cells.map((cell) => [cellKey(cell), true]));
	stateGame.win.pop = pop;
	stateGame.win.alpha = 1;
	stateGame.win.acts = cells
		.filter((cell) => !((stateGame.covers[cellKey(cell)] ?? 0) > 0))
		.map((cell) => ({ ...cell, name: reelView.board[cell.reel]?.[cell.row + 1]?.name ?? '' }))
		.filter((act) => act.name && act.name !== 'W');
	stateGame.win.act++;
	if (pop) gust();
	await animate(pop ? WIN_POP_MS : WIN_MS, (progress) => (stateGame.win.pulse = progress));
	stateGame.win.pulse = 0;
	stateGame.win.acts = [];
};

export const clearWin = async () => {
	if (!stateGame.win.alpha) return;
	const from = stateGame.win.alpha;
	await animate(120, (progress) => (stateGame.win.alpha = lerp(from, 0, progress)));
	stateGame.win.cells = {};
};

// Flop Time's multiplier: it shows when Flop Time starts and pops each time it changes.
export const setFluffle = async (value: number) => {
	const changed = !stateGame.fluffle.show || stateGame.fluffle.value !== value;
	stateGame.fluffle.show = true;
	stateGame.fluffle.value = value;
	if (changed) await animate(420, (progress) => (stateGame.fluffle.pop = progress));
	stateGame.fluffle.pop = 0;
};

// a win that ran through a rabbit was multiplied: the badge lights for a moment
export const glowFluffle = () =>
	animate(600, (progress) => (stateGame.fluffle.glow = Math.sin(progress * Math.PI)));

export const hideFluffle = () => {
	stateGame.fluffle.show = false;
	stateGame.fluffle.value = 1;
};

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

// A spin begins: the last win's rings go, the base game's rabbits leave (Flop Time's sleepers
// stay), and the reels start if they are not running yet.
export const beginSpin = () => {
	clearWin();
	if (stateGame.gameType === 'basegame') rabbitsLeave();
	if (!isSpinning()) startSpin();
};
