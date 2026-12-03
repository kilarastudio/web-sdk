import { prefersReducedMotion } from 'svelte/motion';

import { stateReplay } from 'state-shared';

import { stateGame, cellKey } from './stateGame.svelte';
import { stateXstateDerived } from './stateXstate';
import { animate } from './motion';
import { isSpinning, reelView } from './reels.svelte';
import { hasAnimation } from './rig.svelte';
import { REELS, ROWS } from './constants';

// Idle (docs/animation-brief.md): while the board is at rest, one symbol stirs every 0.4 to
// 0.9 s, never the same one twice running, and never all together. A high plays its rig's
// `idle` (the chair's cloth sways, the mask blinks, the clock's hammer beats once, the book's
// cover lifts); a letter leans 4 degrees and back, by code. Rabbits, pillows and the cells under
// a rabbit are left alone. With reduced motion nothing stirs.
const EVERY_MS = [400, 900];
const LEAN_MS = 500;
const IDLE_MS: Record<string, number> = { H1: 600, H2: 400, H3: 300, H4: 600 };
export const LEAN_DEG = 4;

let idleId = 0;
let lastCell = '';
let lastName = '';

// nothing is spinning, landing, winning or waiting, and no round is being played
const atRest = () =>
	stateXstateDerived.isIdle() &&
	stateReplay.phase !== 'playing' &&
	!isSpinning() &&
	!stateGame.win.acts.length &&
	!stateGame.thumps.acts.length &&
	!stateGame.waits.acts.length;

const candidates = () => {
	const list: { reel: number; row: number; name: string }[] = [];
	for (let reel = 0; reel < REELS; reel++) {
		for (let row = 0; row < ROWS; row++) {
			const name = reelView.board[reel]?.[row + 1]?.name ?? '';
			const key = cellKey({ reel, row });
			if (!/^[HL]\d$/.test(name)) continue;
			if ((stateGame.covers[key] ?? 0) > 0 || reelView.vacant[key]) continue;
			if (name.startsWith('H') && !hasAnimation(name, 'idle')) continue;
			if (stateGame.idles.acts.some((act) => act.reel === reel && act.row === row)) continue;
			list.push({ reel, row, name });
		}
	}
	return list;
};

const stir = () => {
	if (prefersReducedMotion.current || !atRest()) return;
	const all = candidates().filter((cell) => cellKey(cell) !== lastCell);
	// a different kind of symbol than the last one, when there is one
	const other = all.filter((cell) => cell.name !== lastName);
	const pick = (other.length ? other : all)[
		Math.floor(Math.random() * (other.length ? other : all).length)
	];
	if (!pick) return;
	lastCell = cellKey(pick);
	lastName = pick.name;
	const id = ++idleId;
	const { idles } = stateGame;
	idles.acts = [...idles.acts, { ...pick, id, lean: 0 }];
	idles.n++;
	const done = () => {
		if (!idles.acts.some((act) => act.id === id)) return;
		idles.acts = idles.acts.filter((act) => act.id !== id);
		idles.n++;
	};
	if (pick.name.startsWith('L')) {
		void animate(
			LEAN_MS,
			(progress) => {
				const act = idles.acts.find((item) => item.id === id);
				if (act) act.lean = progress;
			},
			{ timeScaled: false },
		).then(done);
	} else setTimeout(done, IDLE_MS[pick.name] ?? 600);
};

// a spin begins: whatever was stirring stops at once
export const clearIdles = () => {
	if (!stateGame.idles.acts.length) return;
	stateGame.idles.acts = [];
	stateGame.idles.n++;
};

// runs for as long as the board is on screen; returns the function that stops it
export const startIdle = () => {
	let timer = 0;
	const next = () => {
		timer = window.setTimeout(
			() => {
				stir();
				next();
			},
			EVERY_MS[0] + Math.random() * (EVERY_MS[1] - EVERY_MS[0]),
		);
	};
	next();
	return () => {
		window.clearTimeout(timer);
		clearIdles();
	};
};
