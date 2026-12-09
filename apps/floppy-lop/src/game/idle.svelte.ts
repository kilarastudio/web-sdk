import { prefersReducedMotion } from 'svelte/motion';

import { stateReplay } from 'state-shared';

import { stateGame, cellKey } from './stateGame.svelte';
import { stateXstateDerived } from './stateXstate';
import { onBreezeWave } from './breeze.svelte';
import { sfxBreeze, sfxBreezeCut } from './sfx';
import { world } from './world.svelte';
import { isSpinning, reelView } from './reels.svelte';
import { hasAnimation } from './rig.svelte';
import { nodOff } from './rabbits.svelte';
import { REELS, ROWS } from './constants';

// The board at rest (user, 2026-12-04: sleepy and breezy; one random symbol every half second
// was restless). Two things, both slow:
// - The breeze crosses the board (game/breeze.svelte.ts): once in every loop of the tree's sway
//   the symbols lean with the wind and swell a little, column after column from the left, and
//   then the board lies still until the next one. Heavy things lean less than soft ones.
// - In the stillness between, now and then one high symbol stirs on its own (its rig's `idle`:
//   the chair's cloth sways, the mask blinks, the clock's hammer beats once, the book's cover
//   lifts), never the same one twice running.
// - The board breathes (2026-12-08, the fourth blind review: "the board is dead at rest"; measured
//   with the real clock it lay quite still for 2 to 3 s between two winds). While it rests every
//   symbol swells and sinks a little, slowly, like something asleep, and the breath travels
//   across the board from the lower left so no two neighbours are in step. It is not the restless
//   "one random symbol every half second" the user turned down on 2026-12-04: nothing starts or
//   stops, it is one slow curve. It comes in over the first second of rest and goes with a spin.
// - After `NAP_AFTER_MS` of rest the rabbits on the board nod off (game/rabbits.svelte.ts).
// The cells under a rabbit are left alone. With reduced motion nothing stirs.
const WAVE = { column: 170, row: 26, length: 1500 };
const WAVE_MS = WAVE.column * (REELS - 1) + WAVE.row * (ROWS - 1) + WAVE.length;
const CUT_MS = 160;
// how far a symbol leans (degrees) and swells (share of its size) in a full breeze
const GIVE: Record<string, { lean: number; swell: number }> = {
	H: { lean: 4.5, swell: 0.035 },
	L: { lean: 8, swell: 0.07 },
	S: { lean: 5, swell: 0.07 },
};
// the breath: its period, how far the pillow, a low and a high swell (share of their size), how
// far each column and row is behind the one before (share of a breath), how long it takes to come
const BREATH = {
	ms: 3400,
	give: { H: 0.03, L: 0.045, S: 0.06 } as Record<string, number>,
	column: 0.16,
	row: 0.11,
	come: 1100,
};
const STIR_EVERY_MS = [2600, 4400];
const NAP_AFTER_MS = 9000;
const IDLE_MS: Record<string, number> = { H1: 600, H2: 400, H3: 300, H4: 600 };

// the wave now crossing the board: when it reached the left edge, how strong it is (no two are
// quite alike), and when a spin cut it short. Plain object read imperatively by Board's ticker loop
// so idle breathing never triggers 60fps Svelte signal updates.
const wave = { start: -Infinity, strength: 1, cut: Infinity };
// the breath: since when the board has rested (0: it does not), and when a spin ended it
const breath = { from: 0, cut: -Infinity, was: 0 };

let idleId = 0;
let lastCell = '';

// nothing is spinning, landing, winning or waiting, and no round is being played
const atRest = () =>
	stateXstateDerived.isIdle() &&
	stateReplay.phase !== 'playing' &&
	!isSpinning() &&
	!stateGame.win.acts.length &&
	!stateGame.thumps.acts.length &&
	!stateGame.waits.acts.length;

const crossing = (now = performance.now()) => now < wave.start + WAVE_MS && now < wave.cut + CUT_MS;

const breathing = (now = performance.now()) => breath.from > 0 || now < breath.cut + CUT_MS;

export const isIdleAnimating = (now: number) => crossing(now) || breathing(now);

const blow = () => {
	if (prefersReducedMotion.current || !atRest() || crossing()) return;
	wave.start = performance.now();
	// lighter in the still afternoon of Flop Time, and never twice the same
	wave.strength = (0.75 + Math.random() * 0.25) * (0.55 + 0.45 * world.sway);
	wave.cut = Infinity;
	sfxBreeze(wave.strength);
	// a high that was stirring finishes on its still picture before the wind gets to it
	clearStirs();
};

// The breath in a cell now, as a share of the symbol's size: how much of it there is (coming in
// with the rest, dying with a spin) and where this cell is in it. WinRigs.svelte reads it for a
// high that is stirring, so its rig stands as large as its still picture did.
export const breathAt = (now: number, reel: number, row: number, name: string) => {
	const since = breath.from ? now - breath.from : breath.cut - breath.was;
	const come = Math.min(1, Math.max(0, since / BREATH.come));
	const gone = breath.from ? 1 : Math.max(0, 1 - (now - breath.cut) / CUT_MS);
	const air = come * come * (3 - 2 * come) * gone;
	if (!air) return 0;
	const turn = now / BREATH.ms - reel * BREATH.column + row * BREATH.row;
	return (BREATH.give[name[0]] ?? 0) * air * (0.5 - 0.5 * Math.cos(2 * Math.PI * turn));
};

// What the breeze does to the symbol in a cell now: its lean (radians, about its foot) and its
// swell (1: its own size). One curve from rest to rest, quicker in than out; the swell comes a
// beat after the lean. A wave a spin cut short dies away at once but not in one frame.
// Writes into `out` when provided to avoid per-frame object allocations in hot ticker loops.
const REST = { lean: 0, swell: 1 };
export const breezePoseAt = (
	now: number,
	reel: number,
	row: number,
	name: string,
	out?: { lean: number; swell: number },
) => {
	const target = out ?? { lean: 0, swell: 1 };
	const give = GIVE[name[0]];
	if (!give) {
		target.lean = 0;
		target.swell = 1;
		return out ? target : REST;
	}
	const breathe = breathAt(now, reel, row, name);
	if (now >= wave.start + WAVE_MS || now >= wave.cut + CUT_MS) {
		target.lean = 0;
		target.swell = 1 + breathe;
		return out ? target : breathe ? target : REST;
	}
	const at = (lag: number) => {
		const t = (now - wave.start - reel * WAVE.column - row * WAVE.row - lag) / WAVE.length;
		return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t ** 0.65) ** 2;
	};
	const left = wave.strength * Math.min(1, Math.max(0, 1 - (now - wave.cut) / CUT_MS));
	target.lean = ((give.lean * Math.PI) / 180) * at(0) * left;
	target.swell = 1 + give.swell * at(140) * left + breathe;
	return target;
};
export const breezePose = (reel: number, row: number, name: string) =>
	breezePoseAt(performance.now(), reel, row, name);

const candidates = () => {
	const list: { reel: number; row: number; name: string }[] = [];
	for (let reel = 0; reel < REELS; reel++) {
		for (let row = 0; row < ROWS; row++) {
			const name = reelView.board[reel]?.[row + 1]?.name ?? '';
			const key = cellKey({ reel, row });
			if (!/^H\d$/.test(name) || !hasAnimation(name, 'idle')) continue;
			if ((stateGame.covers[key] ?? 0) > 0 || reelView.vacant[key]) continue;
			list.push({ reel, row, name });
		}
	}
	return list;
};

const stir = () => {
	if (prefersReducedMotion.current || !atRest() || crossing()) return;
	const all = candidates().filter((cell) => cellKey(cell) !== lastCell);
	const pick = all[Math.floor(Math.random() * all.length)];
	if (!pick) return;
	lastCell = cellKey(pick);
	const id = ++idleId;
	const { idles } = stateGame;
	idles.acts = [...idles.acts, { ...pick, id }];
	idles.n++;
	setTimeout(() => {
		if (!idles.acts.some((act) => act.id === id)) return;
		idles.acts = idles.acts.filter((act) => act.id !== id);
		idles.n++;
	}, IDLE_MS[pick.name] ?? 600);
};

const clearStirs = () => {
	if (!stateGame.idles.acts.length) return;
	stateGame.idles.acts = [];
	stateGame.idles.n++;
};

// the board stops resting: the breath dies away from where it was
const holdBreath = () => {
	if (!breath.from) return;
	breath.cut = performance.now();
	breath.was = breath.from;
	breath.from = 0;
};

// a spin begins: whatever was stirring stops, and a wave that was crossing dies away
export const clearIdles = () => {
	clearStirs();
	holdBreath();
	if (crossing() && wave.cut === Infinity) {
		wave.cut = performance.now();
		sfxBreezeCut(CUT_MS * 2);
	}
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
			STIR_EVERY_MS[0] + Math.random() * (STIR_EVERY_MS[1] - STIR_EVERY_MS[0]),
		);
	};
	next();
	const stopWave = onBreezeWave(blow);
	// how long the board has been at rest; the rabbits nod off once per rest
	let restedFrom = 0;
	let napped = false;
	const watch = window.setInterval(() => {
		const now = performance.now();
		if (!atRest()) {
			restedFrom = 0;
			napped = false;
			holdBreath();
			return;
		}
		restedFrom ||= now;
		if (!breath.from && !prefersReducedMotion.current) {
			breath.from = now;
		}
		if (napped || prefersReducedMotion.current || now - restedFrom < NAP_AFTER_MS) return;
		napped = true;
		nodOff();
	}, 500);
	return () => {
		window.clearTimeout(timer);
		window.clearInterval(watch);
		stopWave();
		clearIdles();
	};
};
