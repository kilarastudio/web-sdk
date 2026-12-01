import { stateGame, cellKey, newRabbitId, type Rabbit, type RabbitPose } from './stateGame.svelte';
import { animate, cubicOut, flourish, lerp, quadIn, wait } from './motion';
import { PITCH, CELL } from './constants';
import { vacateRabbitCells } from './reels.svelte';
import type { Cell } from './types';

// The rabbit (style.md, Motion): it lands in one cell (a character, so it may squash a little as
// it lands; the symbols never do), wobbles, then tips over sideways onto the next one or two
// cells and lies still. The cells under it turn to the wild tone. In Flop Time it closes its eyes
// and stays asleep where it lies until the feature ends.

const poseOf = (cells: Cell[]): RabbitPose =>
	cells.length >= 3 ? 'bigflop' : cells.length === 2 ? 'flop' : 'land';

const dirOf = (cells: Cell[]): -1 | 0 | 1 =>
	cells.length < 2 ? 0 : cells[1].reel > cells[0].reel ? 1 : -1;

const add = (rabbit: Omit<Rabbit, 'id'>) => {
	stateGame.rabbits.push({ ...rabbit, id: newRabbitId() });
	// the state's own (reactive) copy, which the animation then moves
	return stateGame.rabbits[stateGame.rabbits.length - 1];
};

const cover = (cells: Cell[], duration = 160) => {
	const keys = cells.map(cellKey);
	const from = keys.map((key) => stateGame.covers[key] ?? 0);
	return animate(duration, (progress) =>
		keys.forEach((key, index) => (stateGame.covers[key] = lerp(from[index], 1, progress))),
	);
};

const squash = (rabbit: Rabbit, x: number, y: number, duration: number) => {
	const amount = flourish();
	return animate(duration, (progress) => {
		const settle = cubicOut(progress);
		rabbit.squashX = lerp(1 + (x - 1) * amount, 1, settle);
		rabbit.squashY = lerp(1 + (y - 1) * amount, 1, settle);
	});
};

// from above the board down onto its cell, gathering speed as it falls
const drop = (rabbit: Rabbit, row: number, duration: number) => {
	const height = (row + 1) * PITCH + CELL * 0.6;
	return animate(duration, (progress) => {
		rabbit.dy = -height * (1 - quadIn(progress));
		rabbit.alpha = Math.min(1, progress * 4);
	});
};

const wobble = (rabbit: Rabbit, duration: number) => {
	const amount = flourish();
	return animate(duration, (progress) => {
		rabbit.rotation = amount * 0.1 * Math.sin(progress * Math.PI * 3) * (1 - progress);
	});
};

// it tips about the corner of its cell on the side it falls to, gathering speed
const tip = (rabbit: Rabbit, duration: number) => {
	rabbit.pivot = 'corner';
	return animate(duration, (progress) => {
		rabbit.rotation = rabbit.dir * (Math.PI / 2.4) * quadIn(progress);
	});
};

// A rabbit lands at cells[0] and falls onto the rest. `guaranteed`: the never-alone rule brings
// it, so it was not on the revealed board and drops in from above.
export const flopRabbit = async ({
	cells,
	guaranteed,
	asleep,
}: {
	cells: Cell[];
	guaranteed: boolean;
	asleep: boolean;
}) => {
	const at = cells[0];
	const dir = dirOf(cells);
	const rabbit = add({
		cells: [at],
		dir,
		pose: 'land',
		asleep: false,
		dx: 0,
		dy: 0,
		pivot: 'feet',
		rotation: 0,
		squashX: 1,
		squashY: 1,
		alpha: guaranteed ? 0 : 1,
	});
	// The rabbit on the reel gives way to the rabbit drawn by itself, on the wild tone: the tone
	// covers the reel symbol. A rabbit that drops in turns its cell wild as it lands.
	if (guaranteed) {
		await drop(rabbit, at.row, 420);
		stateGame.covers[cellKey(at)] = 1;
		await squash(rabbit, 1.12, 0.84, 220);
	} else {
		stateGame.covers[cellKey(at)] = 1;
	}
	await wobble(rabbit, 380);

	if (dir !== 0) {
		await tip(rabbit, 230);
		// it lies across its cells, the hind end on the cell it landed on
		rabbit.cells = cells;
		rabbit.pose = poseOf(cells);
		rabbit.pivot = 'feet';
		rabbit.rotation = 0;
		await Promise.all([squash(rabbit, 1.05, 0.84, 240), cover(cells.slice(1))]);
	}

	if (asleep) {
		await wait(200);
		rabbit.asleep = true;
		await wait(180);
	}
};

// Flop Time starts with the rabbits the pillows bring, already asleep: each one drops onto its
// cells lying down, one after another.
export const sleepersEnter = async (rabbits: Cell[][]) => {
	await Promise.all(
		rabbits.map(async (cells, index) => {
			await wait(index * 220);
			const rabbit = add({
				cells,
				dir: dirOf(cells),
				pose: poseOf(cells),
				asleep: true,
				dx: 0,
				dy: 0,
				pivot: 'feet',
				rotation: 0,
				squashX: 1,
				squashY: 1,
				alpha: 0,
			});
			await drop(rabbit, Math.min(...cells.map((cell) => cell.row)), 420);
			await Promise.all([squash(rabbit, 1.04, 0.86, 240), cover(cells)]);
		}),
	);
};

// A round resumed in Flop Time: the sleepers as they lay, at once.
export const placeSleepers = (rabbits: Cell[][]) => {
	stateGame.rabbits = [];
	stateGame.covers = {};
	rabbits.forEach((cells) => {
		add({
			cells,
			dir: dirOf(cells),
			pose: poseOf(cells),
			asleep: true,
			dx: 0,
			dy: 0,
			pivot: 'feet',
			rotation: 0,
			squashX: 1,
			squashY: 1,
			alpha: 1,
		});
		cells.forEach((cell) => (stateGame.covers[cellKey(cell)] = 1));
	});
};

// Flop Time is over: the sleepers wake where they lie, and leave with the next spin.
export const wakeRabbits = () => stateGame.rabbits.forEach((rabbit) => (rabbit.asleep = false));

// The base game's rabbits leave before the next spin. `vacate`: no spin follows (Flop Time is
// starting), so the cells they stood on stay empty until one does.
export const rabbitsLeave = async ({ vacate = false }: { vacate?: boolean } = {}) => {
	if (!stateGame.rabbits.length && !Object.keys(stateGame.covers).length) return;
	const rabbits = stateGame.rabbits;
	const covers = { ...stateGame.covers };
	await animate(200, (progress) => {
		rabbits.forEach((rabbit) => {
			rabbit.alpha = 1 - progress;
			rabbit.dy = -40 * progress;
		});
		for (const key of Object.keys(covers)) stateGame.covers[key] = covers[key] * (1 - progress);
	});
	stateGame.rabbits = [];
	stateGame.covers = {};
	if (vacate) vacateRabbitCells();
};
