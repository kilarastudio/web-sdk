import { stateGame, cellKey, newRabbitId, type Rabbit, type RabbitPose } from './stateGame.svelte';
import { animate, clamp01, flourish, lerp, quadIn, sineInOut, wait } from './motion';
import { WIN_MS, winOrder } from './board.svelte';
import { PITCH, CELL, cellMiddle } from './constants';
import { hit } from './impact.svelte';
import { flopSheet, rollSheet, sheetAt, sheetFrame } from './rig.svelte';
import { vacateRabbitCells } from './reels.svelte';
import type { Cell } from './types';
import { sfx, sfxCapped, sfxPaced } from './sfx';

// The rabbit (style.md, Motion): it lands in one cell, sitting, then flops over sideways onto the
// next one or two cells and lies still. The cells under it turn to the wild tone. In Flop Time it
// closes its eyes and stays asleep where it lies until the feature ends. Every rabbit carries a
// number, shown on a tag over it once it has fallen: a line win that crosses it pays times it. In
// Flop Time a new sleeper doubles the numbers of the rabbits already asleep (Fluffle).
// Motion inside a pose is that pose's rig; the change of pose is the flop sheet, 30 frames a
// second (components/RabbitView.svelte). This file directs them.

const poseOf = (cells: Cell[]): RabbitPose =>
	cells.length >= 3 ? 'bigflop' : cells.length === 2 ? 'flop' : 'land';

// the middle of what a rabbit lies on, in board units
const middleOf = (cells: Cell[]) => {
	const middles = cells.map(cellMiddle);
	return {
		x: middles.reduce((sum, middle) => sum + middle.x, 0) / middles.length,
		y: middles.reduce((sum, middle) => sum + middle.y, 0) / middles.length,
	};
};

const dirOf = (cells: Cell[]): -1 | 0 | 1 =>
	cells.length < 2 ? 0 : cells[1].reel > cells[0].reel ? 1 : -1;

// how long the rigs' one-off animations last (ms; the rigs' own lengths,
// output/floppy-lop/rig/rabbit_*/anim.py)
// Tempo (user, 2026-12-02: the flop was too slow beside the reels, "setiap momen pemain harus
// merasakan feel dan dopamine"): the reels give a beat every 0.2 s, so nothing here holds the
// round for long. The flop plays all its drawn frames in FLOP_MS (the sheet's own 30 a second
// took 1.33 s), nothing stands still before or after it, the number shows as the belly touches
// down, several rabbits fall together (game/bookEventHandlerMap.ts), and falling asleep does not
// hold the round.
// Smoother (user, 2026-12-07: "mulusjan animasi kelinci rebah, mungkin durasinya"): measured in a
// stepped replay, the 43 frames ran in 0.75 s straight off the clock, one frame every 17 ms, while
// the clip holds every second frame at its start and end (7 of 42 steps did not move) and draws
// the rest in uneven steps; the motion began at full speed the moment the hop ended. Now the sheet
// has no held frames (re-cut, output/floppy-lop/seq/retime), the rabbit moves through it by how far
// the drawing has gone, not by frame number, on one curve that gathers speed as it tips over and
// slows into its belly (FLOP_EASE; at its fastest 1.6 times its mean pace, so no drawing is
// skipped at 60 frames a second), and it lasts 0.95 s (turbo 0.48 s). The number still shows as
// the belly touches down, 0.6 s in, as before.
const FLOP_MS = 950;
// a rabbit on the reels hops as its column stops (game/marks.svelte.ts); the flop waits it out
const HOP_WAIT_MS = 180;
// cubic-bezier easing (as in CSS), for a curve with its own start and end
const bezier = (x1: number, y1: number, x2: number, y2: number) => {
	const at = (a: number, b: number, t: number) =>
		3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
	return (x: number) => {
		if (x <= 0 || x >= 1) return clamp01(x);
		let low = 0;
		let high = 1;
		for (let i = 0; i < 24; i++) {
			const t = (low + high) / 2;
			if (at(x1, x2, t) < x) low = t;
			else high = t;
		}
		return at(y1, y2, (low + high) / 2);
	};
};
// the flop: from rest (the hop has landed), gathering speed as it tips, slowing into its belly
const FLOP_EASE = bezier(0.25, 0.05, 0.5, 1);
const LAND_MS = 460;
const SETTLE_MS = 690;
const DOZE_MS = { land: 600, flop: 500, bigflop: 500 };

// how much larger than drawn each pose is shown (components/RabbitView.svelte): the lying rabbit
// fills two cells; over three cells it is the same rabbit enlarged
export const RABBIT_GROW = { land: 1, flop: 1.18, bigflop: 1.7 };

const add = (
	rabbit: Omit<
		Rabbit,
		| 'id'
		| 'act'
		| 'frame'
		| 'roll'
		| 'rollOver'
		| 'rollHop'
		| 'rollGive'
		| 'grow'
		| 'flip'
		| 'numberPop'
		| 'numberWin'
		| 'numberOld'
		| 'numberSwap'
	> & {
		act: string;
	},
) => {
	stateGame.rabbits.push({
		...rabbit,
		numberPop: 0,
		numberWin: 0,
		numberOld: 0,
		numberSwap: 0,
		id: newRabbitId(),
		act: { name: rabbit.act, loop: true, n: 0 },
		frame: -1,
		roll: -1,
		rollOver: 0,
		rollHop: 0,
		rollGive: 0,
		grow: 1,
		// the art faces right; a rabbit that falls (or fell) to the left is mirrored from the start
		flip: rabbit.dir < 0 ? -1 : 1,
	});
	// the state's own (reactive) copy, which the animation then moves
	return stateGame.rabbits[stateGame.rabbits.length - 1];
};

// its rig plays an animation: a loop, or a one-off followed by the loop `next`. `mix`: seconds
// over which it eases in from what the rig was doing (a reaction starts in the middle of a breath)
const play = (rabbit: Rabbit, name: string, next?: string, mix = 0) => {
	rabbit.act = {
		name,
		loop: !next && name !== 'doze',
		next,
		mix,
		n: rabbit.act.n + 1,
	};
};
const REACT_MIX = 0.08;
// the loop a rabbit goes back to after a reaction
const restOf = (rabbit: Rabbit) => (rabbit.asleep ? 'sleep' : 'idle');

const cover = (cells: Cell[], duration = 160) => {
	const keys = cells.map(cellKey);
	const from = keys.map((key) => stateGame.covers[key] ?? 0);
	return animate(duration, (progress) =>
		keys.forEach((key, index) => (stateGame.covers[key] = lerp(from[index], 1, progress))),
	);
};

// from above the board down onto its cell, gathering speed as it falls
const drop = (rabbit: Rabbit, row: number, duration: number) => {
	const height = (row + 1) * PITCH + CELL * 0.6;
	return animate(duration, (progress) => {
		rabbit.dy = -height * (1 - quadIn(progress));
		rabbit.alpha = Math.min(1, progress * 4);
	});
};

// its number appears, or changes: the tag swells once and settles
const NUMBER_MS = 250;
const popNumber = async (rabbit: Rabbit, value: number) => {
	rabbit.number = value;
	sfx('sfx_number_pop');
	await animate(NUMBER_MS, (progress) => (rabbit.numberPop = progress));
	rabbit.numberPop = 0;
};

// its number doubles: the sleeper starts a little (its rig's `start`, eyes closed), the old number
// lifts off and the new one drops into its place (components/RabbitView.svelte)
const SWAP_MS = 500;
const swapNumber = async (rabbit: Rabbit, value: number) => {
	rabbit.numberOld = rabbit.number;
	rabbit.number = value;
	if (rabbit.asleep) play(rabbit, 'start', 'sleep', REACT_MIX);
	sfx('sfx_number_double');
	hit(0.45, middleOf(rabbit.cells));
	// the new number swells once as it drops into its place
	await animate(SWAP_MS, (progress) => {
		rabbit.numberSwap = progress;
		rabbit.numberPop = Math.max(0, (progress - 0.45) / 0.55);
	});
	rabbit.numberSwap = 0;
	rabbit.numberPop = 0;
	rabbit.numberOld = 0;
};

// Fluffle: the rabbits already on the board take their new numbers, one after another in the
// order they came, each a beat after the one before
// The doubling is shown as coming from the newcomer (blind review 5, 2026-12-08: "the doubling
// reads as a label swap"; the user, 2026-12-09: "dilanjutkan"): a gold x2 pops up over the rabbit
// that has just come (`from`: its cells), flies in an arc to each sleeper's number, and the number
// changes as it lands. With reduced motion the numbers change as before.
const DOUBLE_MS = 460;
const DOUBLE_STEP_MS = 90;
let doubleId = 0;
const sendDouble = async (from: { x: number; y: number }, rabbit: Rabbit) => {
	const id = ++doubleId;
	stateGame.doubles.push({
		id,
		from,
		// a sleeper's number stands over the upper part of its first row
		to: { x: middleOf(rabbit.cells).x, y: rabbit.cells[0].row * PITCH + CELL * 0.26 },
		progress: 0,
	});
	await animate(DOUBLE_MS, (progress) => {
		const token = stateGame.doubles.find((double) => double.id === id);
		if (token) token.progress = progress;
	});
	stateGame.doubles = stateGame.doubles.filter((double) => double.id !== id);
};
export const setNumbers = async (numbers: number[], from: Cell[] = []) => {
	const changed = stateGame.rabbits.filter(
		(rabbit, index) =>
			index < numbers.length && rabbit.number > 0 && rabbit.number !== numbers[index],
	);
	const source = from.length && flourish() ? middleOf(from) : undefined;
	await Promise.all(
		changed.map(async (rabbit, order) => {
			await wait(order * (source ? DOUBLE_STEP_MS : 120));
			if (source) await sendDouble(source, rabbit);
			await swapNumber(rabbit, numbers[stateGame.rabbits.indexOf(rabbit)]);
		}),
	);
};

// A win ran through these rabbits (by their place among the round's rabbits). Each reacts on
// the turn of the first column it lies on. A lying rabbit rolls right round (user, 2026-12-07:
// a win animation "yang lebih terlihat, misal animasi kelincinya berguling guling"; then "bukan
// telentang, tapi kelincinya berguling 360 derajat, jadi dari posisi tengkurap ke berguling
// sampai tengkurap"): from its belly over its near side, its back with the paws passing over
// the top, its far side, where it is seen from behind, and onto its belly again, where it
// settles with a small plop; asleep or not. It is the roll sheet. By code it leaves the bed a
// little while it turns and gives as it plops down (`rollHop`, `rollGive`; RabbitView draws them),
// and the bed takes a soft knock.
// Retimed 2026-12-07 after a blind review (the first and last frames nearly held, so the turn
// itself took about 0.7 s and felt rushed; the settle rocked back onto its paws and then jumped
// flat): the sheet was re-cut (output/floppy-lop/seq/retime: held frames out, in-betweens in the
// fast middle, the rock cut and the bunched belly-down pose plopped flat through three
// in-betweens), and the rabbit moves through it by how far the drawing has gone, on a gentle
// ease (ROLL_EASE), 1.35 s in all (turbo 0.68 s): the turn now takes about 0.93 s, one new drawing
// about every 33 ms.
// Nothing waits for it. A sitting rabbit (one with no room to fall) keeps its rig's reaction:
// the head comes up and the ears lift. So does every rabbit with reduced motion. Their numbers
// turn gold on the last turn, after every column, and stay gold while the win is shown.
// the roll in the sheet's frames: the turn starts at `from`, the sheet's `land` is the belly
// down again, and `plop` frames later it lies flat (its plop), giving over `give` frames
const ROLL = { from: 5, plop: 1, give: 4 };
const ROLL_MS = 1350;
const ROLL_EASE = bezier(0.35, 0.08, 0.6, 1);
const smooth = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
// the big win scene plays the same two sheets on the same curves (components/BigWinScene.svelte)
export const FLOP_PLAY = { ms: FLOP_MS, ease: FLOP_EASE };
export const ROLL_PLAY = { ...ROLL, ms: ROLL_MS, ease: ROLL_EASE, smooth };
const roll = async (rabbit: Rabbit) => {
	const sheet = rollSheet();
	// already rolling, or still falling: that motion goes on
	if (!sheet || rabbit.roll >= 0 || rabbit.frame >= 0) return;
	const count = sheet.textures.length;
	const land = Math.min(sheet.land || count - 1, count - 1);
	let down = false;
	// heard as wool and bedding rustling up through the turn, then the plop as it lands (one or
	// two rabbits at a time: several rolling together are not piled up)
	sfxCapped('sfx_roll_turn', { span: 900 });
	await animate(ROLL_MS, (time) => {
		if (!stateGame.rabbits.includes(rabbit)) return;
		// where it is in the sheet's frames (fractional), evenly in the drawn motion
		const at = sheetAt(sheet, ROLL_EASE(time));
		rabbit.roll = Math.min(count - 1, Math.round(at));
		// how far into the turn it is: its size, its shadow and its number follow this
		rabbit.rollOver = smooth((at - ROLL.from) / 5) * (1 - smooth((at - (land - 4)) / 5));
		// off the bed while it turns, highest half way round
		rabbit.rollHop = Math.sin(Math.PI * clamp01((at - ROLL.from) / (land - ROLL.from)));
		// it gives once as the settle's flop lands
		const since = (at - (land + ROLL.plop)) / ROLL.give;
		rabbit.rollGive = since >= 0 && since < 1 ? Math.sin(Math.PI * since) : 0;
		if (since >= 0 && !down) {
			down = true;
			hit(0.2, middleOf(rabbit.cells));
			sfxCapped('sfx_roll_plop', { gap: 60, span: 300 });
		}
	});
	rabbit.roll = -1;
	rabbit.rollOver = rabbit.rollHop = rabbit.rollGive = 0;
};
const GOLD_IN_MS = 120;
const GOLD_OUT_MS = 200;
// the rabbits the win now showing runs through, so its amount can stand clear of them
// (components/SmallWin.svelte)
let crossed: Rabbit[] = [];
export const winningRabbits = () => crossed.filter((rabbit) => stateGame.rabbits.includes(rabbit));
// what a rabbit covers, in board units: it stands on the bottom of its row and is a little
// taller than a cell when it lies (the Big Flop taller still)
const TALL = { land: 1, flop: 1.1, bigflop: 1.6 };
export const rabbitBox = (rabbit: Rabbit) => {
	const reels = rabbit.cells.map((cell) => cell.reel);
	const bottom = rabbit.cells[0].row * PITCH + CELL;
	return {
		left: Math.min(...reels) * PITCH,
		right: Math.max(...reels) * PITCH + CELL,
		top: bottom - CELL * TALL[rabbit.pose],
		bottom,
	};
};
export const winRabbits = async (ids: number[], cells: Cell[]) => {
	const rabbits = ids.map((id) => stateGame.rabbits[id]).filter(Boolean);
	crossed = rabbits;
	if (!rabbits.length) return;
	const order = winOrder(cells);
	const gold = (value: number) => rabbits.forEach((rabbit) => (rabbit.numberWin = value));
	rabbits.forEach(async (rabbit) => {
		await wait(order.delayOf(Math.min(...rabbit.cells.map((cell) => cell.reel))));
		if (!stateGame.rabbits.includes(rabbit)) return;
		if (rabbit.pose !== 'land' && flourish() && rollSheet()) void roll(rabbit);
		else play(rabbit, rabbit.asleep ? 'win_sleep' : 'win', restOf(rabbit), REACT_MIX);
	});
	await wait(order.last);
	// the numbers turning gold is the multiplier at work: a warm chord
	sfx('sfx_win_rabbit');
	await animate(GOLD_IN_MS, gold);
	await wait(WIN_MS - GOLD_IN_MS);
	await animate(GOLD_OUT_MS, (progress) => gold(1 - progress));
	gold(0);
};

// A pillow is awaited (a column's lane has lit): the sleepers stir, one ear lifting half as far
// as for a win.
export const stirSleepers = () =>
	stateGame.rabbits.forEach((rabbit) => {
		if (rabbit.asleep) play(rabbit, 'stir', 'sleep', REACT_MIX);
	});

// it falls asleep where it is: the eyes close, then the slow breathing of sleep
// It counts as asleep from the moment its eyes start to close, and nothing waits for it: a win
// or a doubling that comes meanwhile plays its asleep motion.
const fallAsleep = async (rabbit: Rabbit) => {
	play(rabbit, 'doze');
	rabbit.asleep = true;
	const dozing = rabbit.act.n;
	await wait(DOZE_MS[rabbit.pose]);
	if (rabbit.act.n === dozing) play(rabbit, 'sleep');
};

// The board has lain at rest for a while (game/idle.svelte.ts): the base game's rabbits nod off
// where they are, one after another, eyes drooping and then the slow breathing of sleep. It is
// only a nap: they are not Flop Time's sleepers, and they leave with the next spin as always.
const NOD_GAP_MS = 700;
export const nodOff = () =>
	stateGame.rabbits
		.filter((rabbit) => !rabbit.asleep && rabbit.frame < 0 && rabbit.act.name === 'idle')
		.forEach(async (rabbit, index) => {
			const before = rabbit.act.n;
			await wait(index * NOD_GAP_MS, { timeScaled: false });
			if (rabbit.act.n !== before || !stateGame.rabbits.includes(rabbit)) return;
			if (index === 0) sfx('sfx_doze');
			play(rabbit, 'doze');
			const dozing = rabbit.act.n;
			await wait(DOZE_MS[rabbit.pose], { timeScaled: false });
			if (rabbit.act.n === dozing) play(rabbit, 'sleep');
		});

// A rabbit lands at cells[0] and falls onto the rest. `guaranteed`: the never-alone rule brings
// it, so it was not on the revealed board and drops in from above.
export const flopRabbit = async ({
	cells,
	guaranteed,
	asleep,
	number,
}: {
	cells: Cell[];
	guaranteed: boolean;
	asleep: boolean;
	number: number;
}) => {
	const at = cells[0];
	const dir = dirOf(cells);
	const rabbit = add({
		cells: [at],
		dir,
		pose: 'land',
		asleep: false,
		number: 0,
		act: 'idle',
		dx: 0,
		dy: 0,
		alpha: guaranteed ? 0 : 1,
	});
	// The rabbit on the reel gives way to the rabbit drawn by itself, on the wild tone: the tone
	// covers the reel symbol. A rabbit that drops in turns its cell wild as it lands.
	if (guaranteed) {
		await drop(rabbit, at.row, 420);
		stateGame.covers[cellKey(at)] = 1;
		sfx('sfx_rabbit_land');
		hit(0.3, cellMiddle(at));
		play(rabbit, 'land', 'idle');
		await wait(LAND_MS * flourish() + 60);
	} else {
		stateGame.covers[cellKey(at)] = 1;
		await wait(HOP_WAIT_MS);
	}
	let shown: Promise<void> | undefined;

	if (dir !== 0) {
		// it already faces the side it falls to (on the reel, and dropping in), and tips over its
		// front paws
		// The flop itself is the sheet: the rabbit sinks forward and down onto its belly over its
		// first two cells, 30 frames a second. The wild tone spreads across a cell with the body, from
		// the side the rabbit comes from: turned all at once it either stands empty before the rabbit
		// arrives or pops in under it, and faded in the symbol shows through. A Big Flop is the same
		// fall growing as it goes, out over the third cell.
		const sheet = flopSheet();
		const big = cells.length >= 3;
		rabbit.lieOn = cells;
		rabbit.cells = cells.slice(0, 2);
		if (sheet) {
			const count = sheet.textures.length;
			const grown = RABBIT_GROW.bigflop / RABBIT_GROW.flop;
			sfxPaced(big ? 'sfx_bigflop' : 'sfx_rabbit_flop');
			const spread = (cell: Cell, progress: number, from: number, to: number) => {
				if (progress < from) return;
				stateGame.wipes[cellKey(cell)] = dir > 0 ? 1 : -1;
				stateGame.covers[cellKey(cell)] = clamp01((progress - from) / (to - from));
			};
			let down = false;
			// how far the drawing has gone when its belly touches down
			const touch = sheet.progress[Math.min(count - 1, sheet.land || Math.round(count * 0.85))];
			await animate(FLOP_MS, (time) => {
				// everything follows the drawn motion: the frame, the tone spreading, the growth
				const progress = FLOP_EASE(time);
				rabbit.frame = sheetFrame(sheet, progress);
				if (progress >= touch) shown ??= popNumber(rabbit, number);
				// its belly touches down: the bed takes it, and what lies near hops
				if (progress >= touch && !down) {
					down = true;
					hit(big ? 0.65 : 0.45, cellMiddle(cells[1]));
				}
				spread(cells[1], progress, 0.22, 0.62);
				if (big) {
					rabbit.grow = lerp(1, grown, sineInOut(clamp01((progress - 0.25) / 0.75)));
					spread(cells[2], progress, 0.55, 0.92);
				}
			});
		}
		stateGame.wipes = {};
		// it lies across its cells, the hind end on the cell it landed on
		cells.slice(1).forEach((cell) => (stateGame.covers[cellKey(cell)] = 1));
		rabbit.cells = cells;
		rabbit.pose = poseOf(cells);
		play(rabbit, 'idle');
		rabbit.frame = -1;
		rabbit.grow = 1;
	}

	// its number shows as it comes to lie (or at once, standing with no room to fall)
	await (shown ?? popNumber(rabbit, number));

	if (asleep) void fallAsleep(rabbit);
};

// Flop Time starts with the rabbits the pillows bring: each one drops onto its cells lying down,
// one after another, settles, and is asleep.
export const sleepersEnter = async (rabbits: { cells: Cell[]; number: number }[]) => {
	await Promise.all(
		rabbits.map(async ({ cells, number }, index) => {
			await wait(index * 150);
			const lying = cells.length > 1;
			const rabbit = add({
				cells,
				dir: dirOf(cells),
				pose: poseOf(cells),
				asleep: false,
				number: 0,
				act: 'idle',
				dx: 0,
				dy: 0,
				alpha: 0,
			});
			await drop(rabbit, Math.min(...cells.map((cell) => cell.row)), 420);
			sfx('sfx_sleeper_drop');
			hit(lying ? 0.5 : 0.35, middleOf(cells));
			play(rabbit, lying ? 'settle' : 'land', 'idle');
			await Promise.all([wait((lying ? SETTLE_MS : LAND_MS) * 0.7), cover(cells)]);
			await popNumber(rabbit, number);
			void fallAsleep(rabbit);
		}),
	);
};

// A round resumed in Flop Time: the sleepers as they lay, at once.
export const placeSleepers = (rabbits: { cells: Cell[]; number: number }[]) => {
	stateGame.rabbits = [];
	stateGame.covers = {};
	stateGame.wipes = {};
	rabbits.forEach(({ cells, number }) => {
		add({
			cells,
			dir: dirOf(cells),
			pose: poseOf(cells),
			asleep: true,
			number,
			act: 'sleep',
			dx: 0,
			dy: 0,
			alpha: 1,
		});
		cells.forEach((cell) => (stateGame.covers[cellKey(cell)] = 1));
	});
};

// Flop Time is over: the sleepers wake where they lie, and leave with the next spin.
export const wakeRabbits = () =>
	stateGame.rabbits.forEach((rabbit) => {
		rabbit.asleep = false;
		play(rabbit, 'idle');
	});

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
	stateGame.wipes = {};
	if (vacate) vacateRabbitCells();
};
