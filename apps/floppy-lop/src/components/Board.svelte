<script lang="ts">
	import _ from 'lodash';
	import type * as PIXI from 'pixi.js';
	import { AlphaFilter } from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { BaseSprite, BitmapText, Container, Graphics, Rectangle } from 'pixi-svelte';
	import { TITLE_FONT } from '../game/gameFont';

	import { getContext } from '../game/context';
	import { art, renderResolution } from '../game/art.svelte';
	import { landPose, reelItems, reelView, slamSpin, type ReelItem } from '../game/reels.svelte';
	import { cellKey } from '../game/stateGame.svelte';
	import { world } from '../game/world.svelte';
	import { sfx } from '../game/sfx';
	import { clamp01, flourish, mixColor } from '../game/motion';
	import { fadingNight, marks } from '../game/marks.svelte';
	import { sceneTexture } from '../game/scene.svelte';
	import {
		CONTACT_GROW,
		PAD_RADIUS,
		SHADOW_GROW,
		destroyBedTextures,
		makeBedTextures,
	} from '../game/bed';
	import { impact, joltAt, liftAt, trembleAt } from '../game/impact.svelte';
	import { POP_MS, REST_POSE, popLift, popShift, popAt, winPop } from '../game/winPop';
	import {
		BOARD_SIZES,
		CELL,
		FRAME,
		GAP,
		PALETTE,
		PANEL_PAD,
		PANEL_SIZES,
		REELS,
		ROWS,
		SYMBOL_SCALE,
		cellX,
		cellY,
	} from '../game/constants';
	import type { Cell, RawSymbol } from '../game/types';
	import Rabbits from './Rabbits.svelte';
	import WinRigs from './WinRigs.svelte';
	import { hasRig } from '../game/rig.svelte';
	import LaneFeathers from './LaneFeathers.svelte';
	import TriggerFeathers from './TriggerFeathers.svelte';
	import { breezePose, startIdle } from '../game/idle.svelte';

	// The board (style.md, Board): the rabbit's bed. A painted wooden frame with a post at each
	// corner stands in the meadow and throws a shadow on the grass; in it lies a tufted quilt whose
	// pads are the cells, stuffed and in two alternating tones. A cell a pillow has landed on is a night-blue pad; a cell under a rabbit has the
	// wild tone (a pale blue blanket in Flop Time). A winning pad swells, turns warm and is piped
	// round with gold, a gold ribbon runs along a winning line, and what did not win goes into a
	// warm dusk shade. A column that may bring the last pillow stands in a shaft of light while the
	// rest of the bed dims and trembles, more the longer it is awaited. What lands on the bed knocks it (game/impact.svelte.ts).
	// Everything is drawn in board units (a cell is 200) and the board is scaled to the room the
	// HUD leaves (stateLayout.ts).
	// (Until 2026-12-07 the board was a flat quilt with a folded border and sewn marks; the user:
	// "ubah design board, semua yang berhubungan dengan board, mulai dari frame, box, efek menang,
	// line menang, anticipate".)
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.boardLayout());

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => slamSpin(),
	});

	// the symbols' and the rabbit's still pictures at the board's size on screen
	$effect(() => {
		const resolution = Math.min(2.5, Math.max(0.3, layout.scale * renderResolution() * 1.05));
		for (const name of ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'])
			art.request(`symbols/${name}`, resolution);
		for (const still of ['land', 'flop']) art.request(`rabbit/${still}`, resolution);
	});

	const bed = makeBedTextures();
	onMount(() => () => destroyBedTextures(bed));
	const frame = sceneTexture('frame');
	// the cloth of an awaited column: the pillow's night-blue quilt with its moons, painted
	// (output/floppy-lop/art/bigwin); without it the column is a plain night-blue
	const cloth = sceneTexture('lane');

	const tone = $derived({
		cells: [0, 1].map((index) =>
			mixColor(PALETTE.base.cells[index], PALETTE.flop.cells[index], world.mix),
		),
		wild: mixColor(PALETTE.base.wild, PALETTE.flop.wild, world.mix),
		sheet: mixColor(PALETTE.base.bed.sheet, PALETTE.flop.bed.sheet, world.mix),
		// the wood in the late light, and a little of the evening as Flop Time goes on
		wood: mixColor(mixColor(0xffffff, 0xf9d2b4, world.mix), 0xb9a3c6, world.dusk * 0.4 * world.mix),
		// the bed's shadow on the grass
		shadow: mixColor(0x0f3a2a, 0x3a1c2c, world.mix),
		// the light on an awaited column: the sun's by day, the moon's in Flop Time
		beam: mixColor(0xfff1c2, 0xdfe7ff, world.mix),
	});

	// The bed is knocked and trembles: a clock that runs only while something moves it. `clock` is
	// the time everything that answers a knock is drawn at.
	let clock = $state(0);
	const awaited = $derived(Math.max(...marks.lane));
	const waiting = $derived(awaited > 0);

	// Anticipation builds (2026-12-07; the blind review: "anticipation has no build"). The longer
	// the awaited column spins, the higher the stage: 1 the lane lights and the light falls in,
	// 2 the light grows and the bed starts to tremble, 3 the shaft is full, the rest of the bed goes
	// darker and the tremble is strongest. Each step comes in with a flare of the light. A second
	// awaited column in the same spin starts a stage higher. The column's timing is the reels' own
	// (SPIN.anticipation); nothing here holds the round. Reduced motion keeps the light, drops
	// the tremble. The pillows' breath (sfx_anticipation) loops under it all; stages 2 and 3 each
	// step up with the flare, a note higher (2026-12-07 sound pass).
	const BUILD = { steps: [0, 330, 660], ease: 110, flare: 240 };
	const build = $state({ stage: 0, level: 0, flare: 0, phase: 0 });
	const litAt = [-1, -1, -1, -1, -1];
	let streak = 0;
	let stepAt = 0;
	let last = 0;
	const follow = (now: number) => {
		const dt = last ? Math.max(0, Math.min(64, now - last)) : 16;
		last = now;
		marks.lane.forEach((lane, reel) => {
			if (lane > 0 && litAt[reel] < 0) {
				litAt[reel] = now;
				streak++;
			}
			if (lane <= 0) litAt[reel] = -1;
		});
		if (awaited <= 0) {
			// the shade the waiting left is carried on until the win's dim takes over, or fades
			if (streak > 0) {
				carryFrom = [...passedLast];
				passedLast.fill(0);
				carryAt = now;
			}
			streak = 0;
			Object.assign(build, { stage: 0, level: 0, flare: 0 });
			const fade = carryAt ? 1 - clamp01((now - carryAt - CARRY.hold) / CARRY.fade) : 0;
			carry.forEach((_value, reel) => (carry[reel] = carryFrom[reel] * fade));
			if (fade <= 0) carryAt = 0;
			return;
		}
		carryAt = 0;
		const since = now - Math.max(...litAt);
		const byTime = BUILD.steps.filter((step) => since >= step).length;
		const stage = Math.min(3, byTime + Math.max(0, streak - 1));
		if (stage !== build.stage) {
			build.stage = stage;
			stepAt = now;
			if (stage >= 2) sfx(stage === 2 ? 'sfx_anticipation_2' : 'sfx_anticipation_3');
		}
		build.level += (stage / 3 - build.level) * Math.min(1, dt / BUILD.ease);
		build.flare = Math.exp(-(now - stepAt) / BUILD.flare);
		// the light breathes faster at each stage
		build.phase += dt / (125 - 22 * stage);
		// the deepest shade each column has had while waiting (the lanes fade out before the
		// waiting ends, and the shade with them): it is held until the waiting ends
		marks.lane.forEach((lane, reel) => {
			passedLast[reel] =
				lane <= 0 ? Math.max(passedLast[reel], awaited * (0.2 + 0.75 * build.level)) : 0;
			carry[reel] = passedLast[reel];
		});
	};
	// When the waiting ends the board did brighten for a moment before a win dimmed it again (the
	// third blind review: "the board flashes bright once"): the columns that were in the shade
	// keep it for `hold` ms, then brighten over `fade` ms; a win's dim, coming in meanwhile, takes
	// over from it without a flash.
	const CARRY = { hold: 520, fade: 380 };
	const passedLast = [0, 0, 0, 0, 0];
	let carryFrom = [0, 0, 0, 0, 0];
	let carryAt = 0;
	const carry = $state([0, 0, 0, 0, 0]);
	const carrying = (now: number) => carryAt > 0 && now - carryAt < CARRY.hold + CARRY.fade + 50;
	// a win's symbols are still jumping (game/winPop.ts); the latest column starts up to 4 turns late
	const popping = (now: number) =>
		context.stateGame.win.acts.length > 0 && popAt(now) < POP_MS + 500;
	$effect(() => {
		void impact.n;
		void context.stateGame.win.act;
		const active = (now: number) => waiting || joltAt(now).live || carrying(now) || popping(now);
		// The waiting has ended: its shade starts to be carried from here. This has to happen in
		// the effect's body, which sees the lanes as they are now. It used to happen in the
		// teardown below, and a teardown reads the state as it was before the change, so there the
		// waiting never looked over: with no win and no knock to start the frames again, the shade
		// stayed on the board into the next round (the user, 2026-12-09: "saat mode anticipate, tapi
		// tidak masuk ke flop time, di ronde berikutnya board tetap gelap, dan akan terang lagi saat
		// ada win").
		if (!waiting) untrack(() => follow(performance.now()));
		if (!active(performance.now())) return;
		let request = 0;
		const tick = (now: number) => {
			clock = now;
			follow(now);
			request = active(now) ? requestAnimationFrame(tick) : 0;
		};
		request = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(request);
			last = 0;
		};
	});
	// how far what is not awaited goes into the shade, by stage
	const awaitShade = $derived(0.2 + 0.75 * build.level);
	// where the knocks and the trembling have the whole bed, in board units; the tremble starts at
	// stage 2
	const jolt = $derived.by(() => {
		const knock = joltAt(clock);
		const shiver = trembleAt(clock, awaited * Math.max(0, build.level * 2.4 - 0.8));
		return { x: knock.side + shiver.x, y: knock.dip + shiver.y, punch: knock.punch };
	});
	// how high a knock's wave lifts what rests on a cell
	const liftOf = (reel: number, row: number) =>
		liftAt(cellX(reel) + CELL / 2, cellY(row) + CELL / 2, clock);

	// How far a cell has turned into a night-blue pad: a pillow that has landed there (growing as
	// it lands; a board that was simply set shows it at once).
	const nightOf = (reel: number, row: number) => {
		const mark = marks.night[cellKey({ reel, row })] ?? fadingNight[cellKey({ reel, row })];
		if (mark !== undefined) return mark;
		// a cell whose symbol has been taken away (the bare bed Flop Time starts on) has no pillow
		if (reelView.vacant[cellKey({ reel, row })]) return 0;
		return !reelView.spinning[reel] && reelView.board[reel][row + 1]?.name === 'S' ? 1 : 0;
	};

	const cells: Cell[] = _.range(REELS).flatMap((reel) =>
		_.range(ROWS).map((row) => ({ reel, row })),
	);
	const OPENING = {
		x: -FRAME.inner,
		y: -FRAME.inner,
		width: BOARD_SIZES.width + FRAME.inner * 2,
		height: BOARD_SIZES.height + FRAME.inner * 2,
	};
	const MIDDLE = { x: BOARD_SIZES.width / 2, y: BOARD_SIZES.height / 2 };
	// how far the rails' shade starts under the rails, in board units
	const SHADE_UNDER = 5;

	// The sheet the pads lie on shows between them. Drawn again only when the light turns.
	const drawSheet = (graphics: PIXI.Graphics) => {
		// the sheet goes into the shade with the pads on it
		const sheet = multiply(tone.sheet, veilOf());
		// it runs on under the rails to their middle: the painted rails' inner edges are not ruler
		// straight, and the meadow showed through between rail and sheet (user, 2026-12-07: "ada
		// kebocoran di board sebelah kiri, background hijau nya kurang penuh ke kiri")
		const under = FRAME.rail / 2;
		graphics
			.rect(
				OPENING.x - under,
				OPENING.y - under,
				OPENING.width + under * 2,
				OPENING.height + under * 2,
			)
			.fill(sheet);
		// no painted frame (its file failed to load): the sheet is bound in plain wood
		if (!frame)
			graphics
				.rect(
					-PANEL_PAD / 2,
					-PANEL_PAD / 2,
					BOARD_SIZES.width + PANEL_PAD,
					BOARD_SIZES.height + PANEL_PAD,
				)
				.stroke({ color: 0xc98a3c, width: PANEL_PAD - FRAME.inner });
	};
	// the shade over the whole bed (the sheet) while a win or an awaited column dims it
	const veilOf = () =>
		mixColor(0xffffff, SHADE, Math.max(context.stateGame.win.dim, awaited * awaitShade, ...carry));
	// What did not win, and what is not awaited, stands in a warm dusk shade: its pad and its
	// symbol are darkened toward a brownish rose (first toward grey, which turned the warm cloth
	// muddy, then toward the night blue 0x95a2ca, which the second blind review of 2026-12-07 named
	// a cold slate against the warm art). The winners, the awaited columns, the pillows and the
	// rabbits keep their light.
	// Third blind review (2026-12-07): the brown read as mud on the symbols, and an orange A on a
	// brown pad had little contrast. The cloth (pads, sheet) is dimmed by value with a
	// slight warmth; the symbols on it are dimmed less and almost neutrally, so they keep their own
	// colours and stand off their pads.
	const SHADE = 0x93877f;
	const SHADE_SYMBOL = 0xb9b2ab;
	const shadeOf = (reel: number, row: number, name?: string) => {
		const { win } = context.stateGame;
		const lost = win.dim > 0 && !win.cells[cellKey({ reel, row })] ? win.dim : 0;
		const passed = awaited > 0 && marks.lane[reel] <= 0 && name !== 'S' ? awaited * awaitShade : 0;
		// a winner comes out of the carried shade as its win comes on
		const held = name === 'S' || win.cells[cellKey({ reel, row })] ? 0 : carry[reel];
		return Math.max(lost, passed, held);
	};
	const multiply = (colour: number, by: number) =>
		[16, 8, 0].reduce(
			(all, shift) =>
				all | (Math.round((((colour >> shift) & 0xff) * ((by >> shift) & 0xff)) / 255) << shift),
			0,
		);
	const tintOf = (reel: number, row: number, name?: string, symbol = false) => {
		const shade = shadeOf(reel, row, name);
		return shade <= 0 ? 0xffffff : mixColor(0xffffff, symbol ? SHADE_SYMBOL : SHADE, shade);
	};

	// A win comes on column by column: how far a cell's win has come on (0 to 1) from its turn in
	// the sweep (`delays`, ms). Once the win's motion is over it simply stands.
	const WIN = { rise: 0.3, swell: 0.08, pop: 0.13, pad: 0xffe7a0, inset: 6, under: 17, gold: 10 };
	// The book (H4) is yellow and nearly vanished on the gold winning pad (third blind review): its
	// pad turns a warm apricot instead, with a coral light under it, so the book keeps its edge.
	const WIN_PAD: Record<string, { pad: number; glow: number }> = {
		H4: { pad: 0xffcfae, glow: 0xff8f5c },
	};
	const nameAt = (reel: number, row: number) => reelView.board[reel]?.[row + 1]?.name ?? '';
	const winPadOf = (reel: number, row: number) =>
		WIN_PAD[nameAt(reel, row)] ?? { pad: WIN.pad, glow: 0xffd257 };
	const turnOf = (delay: number) => {
		const { win } = context.stateGame;
		return win.pulse > 0 ? clamp01((win.pulse * win.span - delay) / (WIN.rise * win.span)) : 1;
	};
	const wonOf = (reel: number, row: number) => {
		const { win } = context.stateGame;
		const key = cellKey({ reel, row });
		if (!win.cells[key] || win.alpha <= 0) return undefined;
		const turn = turnOf(win.delays[key] ?? 0);
		// it swells as its win comes on and settles
		const swell = (win.pop ? WIN.pop : WIN.swell) * Math.sin(turn * Math.PI) * flourish();
		return { turn, swell, light: turn * win.alpha };
	};
	// a pad: where it stands, how large and in what colour
	const padOf = ({ reel, row }: Cell) => {
		const won = wonOf(reel, row);
		const lift = liftOf(reel, row);
		const base = tone.cells[(reel + row) % 2];
		const colour = won ? mixColor(base, winPadOf(reel, row).pad, won.light) : base;
		return {
			x: cellX(reel) + CELL / 2,
			y: cellY(row) + CELL / 2 - lift * 0.3,
			scale: (CELL / bed.pad.width) * (1 + (won?.swell ?? 0) + (lift / CELL) * 0.45),
			tint: multiply(colour, tintOf(reel, row)),
			won,
		};
	};

	// An awaited column: night-blue cloth runs down it from the top (the painted quilt, laid under
	// this by the template; until 2026-12-08 a flat fill, which a blind review named "a flat blue
	// band drawn by code" in a painted world), and gold runs down both its sides, wider and
	// brighter at each stage of the build.
	const drawLanes = (graphics: PIXI.Graphics) => {
		const lit = marks.lane.map((lane, reel) => ({ lane, reel })).filter(({ lane }) => lane > 0);
		if (!cloth)
			for (const { lane, reel } of lit)
				graphics
					.rect(cellX(reel) - GAP / 2, OPENING.y, CELL + GAP, OPENING.height * lane)
					.fill(PALETTE.night);
		const sides = () => {
			for (const { lane, reel } of lit)
				for (const x of [cellX(reel) - GAP / 2, cellX(reel) + CELL + GAP / 2])
					graphics.moveTo(x, OPENING.y).lineTo(x, OPENING.y + OPENING.height * lane);
			return graphics;
		};
		const width = 6 + 12 * build.level + 6 * build.flare;
		// on a navy line, so the gold reads on the shaded quilt beside it
		sides().stroke({ color: PALETTE.outline, width: width + 6 });
		sides().stroke({ color: PALETTE.kilau, width });
	};
	// the shaft of light on it comes in over the top rail and breathes, faster than anything else
	// on the screen; it widens and brightens with the build, and flares as each stage comes in
	const BEAM = { over: 96, side: 22, grow: 34, alpha: 0.14, rise: 0.3, flare: 0.3, breath: 0.08 };
	const beamOf = (reel: number) => {
		const lane = marks.lane[reel];
		const side = BEAM.side + BEAM.grow * build.level;
		return {
			x: cellX(reel) - side,
			y: -PANEL_PAD - BEAM.over,
			scale: {
				x: (CELL + side * 2) / bed.beam.width,
				y: ((PANEL_PAD + BEAM.over + OPENING.height * lane) * 1.04) / bed.beam.height,
			},
			alpha:
				lane *
				(BEAM.alpha +
					BEAM.rise * build.level +
					BEAM.flare * build.flare +
					BEAM.breath * (0.5 + build.level) * flourish() * Math.sin(build.phase)),
		};
	};

	// the wild tone under the rabbits: opaque, so it covers the reel symbol there; neighbouring
	// covered cells join across the gap into one blanket
	const drawCovers = (graphics: PIXI.Graphics) => {
		const covers = context.stateGame.covers;
		for (const [key, alpha] of Object.entries(covers)) {
			if (alpha <= 0) continue;
			const [reel, row] = key.split(':').map(Number);
			// a neighbour still being spread over is joined by its own wipe, under its symbol
			const joins = (r: number, y: number) => {
				const next = cellKey({ reel: r, row: y });
				const value = covers[next] ?? 0;
				return value >= 1 || (value > 0 && !context.stateGame.wipes[next]);
			};
			const wipe = context.stateGame.wipes[key];
			// still spreading with the rabbit: drawn under the symbols (drawWipes)
			if (wipe && alpha < 1) continue;
			graphics
				.roundRect(cellX(reel), cellY(row), CELL, CELL, PAD_RADIUS)
				.fill({ color: tone.wild, alpha });
			// the blanket runs on over the gap to a covered neighbour, square where the two meet
			if (joins(reel + 1, row))
				graphics
					.rect(cellX(reel) + CELL - PAD_RADIUS, cellY(row), GAP + PAD_RADIUS * 2, CELL)
					.fill({ color: tone.wild, alpha });
			if (joins(reel, row + 1))
				graphics
					.rect(cellX(reel), cellY(row) + CELL - PAD_RADIUS, CELL, GAP + PAD_RADIUS * 2)
					.fill({ color: tone.wild, alpha });
		}
	};

	// the blankets of the last round's rabbits, falling out with the old symbols (reels.svelte.ts,
	// ride): a rabbit's cells fall as one blanket
	const drawDrops = (graphics: PIXI.Graphics) => {
		const drops = context.stateGame.drops;
		for (const [key, dy] of Object.entries(drops)) {
			const [reel, row] = key.split(':').map(Number);
			graphics.roundRect(cellX(reel), cellY(row) + dy, CELL, CELL, PAD_RADIUS).fill(tone.wild);
			if (drops[cellKey({ reel: reel + 1, row })] === dy)
				graphics
					.rect(cellX(reel) + CELL - PAD_RADIUS, cellY(row) + dy, GAP + PAD_RADIUS * 2, CELL)
					.fill(tone.wild);
		}
	};

	// A blanket still spreading with a flopping rabbit: it runs across its cell from the side the
	// rabbit comes from, under the symbol there (which is tucked away before the edge reaches it,
	// tuckOf), with a rounded leading edge piped in a darker tone like a pad's seam, so it reads
	// as the blanket's edge and not as a box (third blind review, 2026-12-07).
	const drawWipes = (graphics: PIXI.Graphics) => {
		const { covers, wipes } = context.stateGame;
		const seam = mixColor(tone.wild, PALETTE.outline, 0.35);
		for (const [key, wipe] of Object.entries(wipes)) {
			const alpha = covers[key] ?? 0;
			if (alpha <= 0 || alpha >= 1) continue;
			const [reel, row] = key.split(':').map(Number);
			// it reaches back over the gap into the cell it comes from, under that cell's blanket
			const back = GAP + PAD_RADIUS;
			const reached = (CELL + GAP / 2) * alpha;
			const x = wipe > 0 ? cellX(reel) - back : cellX(reel) + CELL - reached;
			const width = reached + back;
			graphics
				.roundRect(x, cellY(row), width, CELL, Math.min(PAD_RADIUS, width / 2))
				.fill(tone.wild)
				.stroke({ color: seam, width: 5, alpha: 0.8 });
		}
	};

	// The cells under the rabbits as one shape, joined across the gaps: a winning line's ribbon
	// is drawn once more inside it, on the blanket and behind the rabbit (user, 2026-12-07: "line
	// kemenangan tidak ada di kotak kelinci, harusnya tetap ada di kotak kelinci, di belakang
	// kelinci"; the blanket had covered it).
	const PIPING_OUT = 4;
	const covered = $derived(
		Object.entries(context.stateGame.covers).filter(([, alpha]) => alpha > 0).length > 0,
	);
	const drawCoverShape = (graphics: PIXI.Graphics) => {
		const covers = context.stateGame.covers;
		const joins = (reel: number, row: number) => (covers[cellKey({ reel, row })] ?? 0) > 0;
		for (const [key, alpha] of Object.entries(covers)) {
			if (alpha <= 0) continue;
			const [reel, row] = key.split(':').map(Number);
			const right = joins(reel + 1, row) ? GAP : 0;
			const down = joins(reel, row + 1) ? GAP : 0;
			// a little past the cell, as far as the piping's outer line reaches
			graphics
				.rect(
					cellX(reel) - PIPING_OUT,
					cellY(row) - PIPING_OUT,
					CELL + right + PIPING_OUT * 2,
					CELL + down + PIPING_OUT * 2,
				)
				.fill(0xffffff);
		}
	};

	// A winning pad is piped round with gold on an outline-coloured line (gold alone is too weak
	// on the light cloth). The piping comes on with the pad's swell, a little wide, and settles
	// round it; then it stays until the win is cleared.
	// `covered`: the cells under a rabbit, whose piping lies on the rabbit's blanket; the others'
	// lies on the pad, behind the symbol (user, 2026-12-02: "symbol harus di depan penanda sel
	// menang").
	const drawPiping = (graphics: PIXI.Graphics, covered: boolean) => {
		const { win } = context.stateGame;
		// each patch to pipe: a cell on its own, or a rabbit a win ran through as one patch over
		// all its cells, not one per cell (user, 2026-12-02)
		const patches: { x: number; y: number; width: number; turn: number }[] = [];
		if (covered) {
			for (const rabbit of context.stateGame.rabbits) {
				const crossed = rabbit.cells.filter((cell) => win.cells[cellKey(cell)]);
				if (!crossed.length) continue;
				const reels = rabbit.cells.map((cell) => cell.reel);
				patches.push({
					x: cellX(Math.min(...reels)),
					y: cellY(rabbit.cells[0].row),
					width: reels.length * CELL + (reels.length - 1) * GAP,
					turn: turnOf(Math.min(...crossed.map((cell) => win.delays[cellKey(cell)] ?? 0))),
				});
			}
		} else {
			for (const key of Object.keys(win.cells)) {
				if ((context.stateGame.covers[key] ?? 0) > 0) continue;
				const [reel, row] = key.split(':').map(Number);
				patches.push({
					x: cellX(reel),
					y: cellY(row),
					width: CELL,
					turn: turnOf(win.delays[key] ?? 0),
				});
			}
		}
		for (const { x, y, width, turn } of patches) {
			if (turn <= 0) continue;
			const inset = WIN.inset - 9 * Math.sin(turn * Math.PI) * flourish();
			const alpha = clamp01(turn * 3);
			for (const [color, line] of [
				[PALETTE.outline, WIN.under],
				[PALETTE.kilau, WIN.gold],
				[0xfff0b0, 3],
			] as const)
				graphics
					.roundRect(
						x + inset,
						y + inset - (line === 3 ? 2 : 0),
						width - inset * 2,
						CELL - inset * 2,
						PAD_RADIUS - inset / 2,
					)
					.stroke({ color, width: line, alpha });
		}
	};

	// A winning line is shown as a line (2026-12-07: the reviewers saw every winning cell light at
	// once and no line): a gold ribbon runs through the line's cells from the left, as fast as the
	// win's sweep crosses the board, and stays until the win is cleared. It lies on the quilt,
	// behind the symbols and the rabbits, everywhere (the user's rule of 2026-12-02). Its head is
	// the bright, wide tip of the ribbon itself while it is drawn, so the line is seen being drawn
	// without anything passing over the symbols. It adds no time to the round.
	// After the second blind review ("thin and pale, nearly vanishes on the gold pads"): wider, on
	// a thick dark edge and a soft drop shadow, with a deeper amber body and a pale core, so it
	// reads on the gold pads, the cream and green pads and the rabbits' blankets alike.
	const LINE = {
		reach: CELL * 0.42,
		drawn: 0.6,
		shadow: 44,
		drop: 7,
		under: 36,
		gold: 24,
		light: 7,
		head: CELL * 0.9,
		amber: 0xf2a516,
		core: 0xfff3c4,
	};
	type Point = [x: number, y: number];
	const pathOf = (line: Cell[]): Point[] => {
		const points = line.map((cell): Point => [
			cellX(cell.reel) + CELL / 2,
			cellY(cell.row) + CELL / 2,
		]);
		// the ribbon starts and ends a little outside the middle of the first and the last symbol
		const first = points[0];
		const last = points[points.length - 1];
		return [[first[0] - LINE.reach, first[1]], ...points, [last[0] + LINE.reach, last[1]]];
	};
	const lengthOf = (path: Point[]) =>
		path
			.slice(1)
			.reduce(
				(sum, point, index) =>
					sum + Math.hypot(point[0] - path[index][0], point[1] - path[index][1]),
				0,
			);
	// the part of a path between two distances along it
	const cut = (path: Point[], from: number, to: number): Point[] => {
		const part: Point[] = [];
		let walked = 0;
		for (let index = 1; index < path.length; index++) {
			const [x1, y1] = path[index - 1];
			const [x2, y2] = path[index];
			const length = Math.hypot(x2 - x1, y2 - y1);
			const start = Math.max(from, walked);
			const end = Math.min(to, walked + length);
			if (end > start && length > 0) {
				const at = (distance: number): Point => [
					x1 + ((x2 - x1) * (distance - walked)) / length,
					y1 + ((y2 - y1) * (distance - walked)) / length,
				];
				if (!part.length) part.push(at(start));
				part.push(at(end));
			}
			walked += length;
		}
		return part;
	};
	const lay = (graphics: PIXI.Graphics, parts: Point[][], dy = 0) => {
		for (const part of parts) {
			if (part.length < 2) continue;
			graphics.moveTo(part[0][0], part[0][1] + dy);
			for (const [x, y] of part.slice(1)) graphics.lineTo(x, y + dy);
		}
		return graphics;
	};
	const paths = $derived(context.stateGame.win.lines.map(pathOf));
	// how far the lines are drawn, 0 to 1
	const drawn = $derived(
		context.stateGame.win.pulse > 0 ? clamp01(context.stateGame.win.pulse / LINE.drawn) : 1,
	);
	const stroke = (color: number, width: number, alpha = 1) =>
		({ color, width, alpha, cap: 'round', join: 'round' }) as const;
	const drawLines = (graphics: PIXI.Graphics) => {
		if (!paths.length || drawn <= 0) return;
		const parts = paths.map((path) => cut(path, 0, lengthOf(path) * drawn));
		lay(graphics, parts, LINE.drop).stroke(stroke(PALETTE.malam, LINE.shadow, 0.28));
		lay(graphics, parts).stroke(stroke(PALETTE.outline, LINE.under));
		lay(graphics, parts).stroke(stroke(LINE.amber, LINE.gold));
		lay(graphics, parts, -3).stroke(stroke(LINE.core, LINE.light));
		// the head while the line is drawn: the last stretch wider and pale, longest in the middle of
		// its run and gone as it arrives
		if (drawn >= 1 || !flourish()) return;
		const length = LINE.head * Math.sin(drawn * Math.PI) ** 0.5;
		const heads = paths.map((path) => {
			const at = lengthOf(path) * drawn;
			return cut(path, at - length, at);
		});
		lay(graphics, heads).stroke(stroke(PALETTE.outline, LINE.under + 10));
		lay(graphics, heads).stroke(stroke(LINE.core, LINE.gold + 8));
	};

	const textureOf = (symbol: RawSymbol) =>
		art.texture(symbol.name === 'W' ? 'rabbit/land' : `symbols/${symbol.name}`);

	// a winning symbol's rig plays over its cell; its still picture is away meanwhile. A symbol
	// with no rig (its files failed to load) grows a little and back instead.
	const actOf = (reel: number, k: number) =>
		!reelView.spinning[reel] &&
		context.stateGame.win.acts.find((act) => act.reel === reel && act.row === k);
	// the win's jump (game/winPop.ts) of the symbol on this cell; the rigs take it in WinRigs.svelte
	const popOf = (reel: number, k: number) => {
		const act = actOf(reel, k);
		if (!act) return REST_POSE;
		return winPop(
			popAt(clock, act.delay ?? 0),
			act.name,
			!context.stateGame.win.pop && !!act.big,
			context.stateGame.win.small,
		);
	};
	// A symbol on a cell the rabbit's blanket is spreading over goes before the blanket's edge
	// reaches it (third blind review: the spreading tone sliced the book next to a flopping rabbit
	// in half): it is tucked away, smaller, pushed from the edge and down, gone by half way.
	const tuckOf = (reel: number, k: number) => {
		const key = cellKey({ reel, row: k });
		const wipe = context.stateGame.wipes[key];
		const cover = context.stateGame.covers[key] ?? 0;
		if (!wipe || cover >= 1) return { t: 0, dir: 0 };
		const t = clamp01(cover / 0.45);
		return { t: t * t * (3 - 2 * t), dir: wipe };
	};
	const riggedOf = (reel: number, k: number) => {
		const act = actOf(reel, k);
		if (act && hasRig(act.name)) return true;
		// a high symbol stirring while the board rests
		const idle = idleOf(reel, k);
		if (idle && idle.name.startsWith('H') && hasRig(idle.name)) return true;
		// a pillow that has just landed plays its thump, and breathes while the last one is awaited
		const here = (act: { reel: number; row: number }) => act.reel === reel && act.row === k;
		return (
			hasRig('S') &&
			(context.stateGame.thumps.acts.some(here) || context.stateGame.waits.acts.some(here))
		);
	};
	// the board at rest (game/idle.svelte.ts): now and then one high symbol stirs on its own
	const idleOf = (reel: number, k: number) =>
		!reelView.spinning[reel] &&
		context.stateGame.idles.acts.find((act) => act.reel === reel && act.row === k);
	// the breeze crossing the board: a symbol leans with it about the foot of its cell and swells
	// a little (a symbol under a rabbit's blanket is not seen and is left alone)
	const still = { lean: 0, swell: 1 };
	const breezeOf = (reel: number, k: number, name: string) =>
		k < 0 || k >= ROWS || (context.stateGame.covers[cellKey({ reel, row: k })] ?? 0) > 0
			? still
			: breezePose(reel, k, name);

	// a rabbit on the reels hops once as its column stops: up 9% of a cell and back, from rest to rest
	const hopOf = (reel: number, k: number) => {
		const hop = marks.hop[cellKey({ reel, row: k })];
		return hop === undefined
			? 0
			: -CELL * 0.09 * (0.5 - 0.5 * Math.cos(hop * Math.PI * 2)) * flourish();
	};

	onMount(() => startIdle());

	// The board goes away and comes back as one thing (game/board.svelte.ts): faded as a whole,
	// not symbol by symbol through the cells, and stepping back 4% as it goes.
	const fade = new AlphaFilter({ alpha: 1, resolution: 'inherit' });
	const shown = $derived(context.stateGame.board.alpha);
	$effect(() => {
		fade.alpha = shown;
	});
	// with the knocks: the whole bed dips, shakes and comes a little closer
	const step = $derived(layout.scale * (0.96 + 0.04 * shown) * jolt.punch);
</script>

{#snippet symbolSprite(reel: number, item: ReelItem, resting: boolean)}
	{@const texture = textureOf(item.symbol)}
	{@const blown = breezeOf(reel, item.k, item.symbol.name)}
	{@const land = landPose(reel, item.k, item.symbol.name)}
	{@const pop = resting ? popOf(reel, item.k) : REST_POSE}
	{@const tuck = resting ? tuckOf(reel, item.k) : { t: 0, dir: 0 }}
	{@const size = CELL * (SYMBOL_SCALE[item.symbol.name] ?? 1) * blown.swell * (1 - 0.3 * tuck.t)}
	{@const lean = blown.lean + pop.rot}
	{#if texture && !item.symbol.under && !(item.k >= 0 && reelView.vacant[`${reel}:${item.k}`]) && !riggedOf(reel, item.k)}
		<!-- a rabbit that will fall to the left already faces left as it comes down the reel -->
		<BaseSprite
			{texture}
			anchor={0.5}
			x={cellX(reel) +
				CELL / 2 +
				item.dx +
				popShift(pop, size, reel === 0 ? 1 : reel === REELS - 1 ? -1 : 0) +
				(size / 2) * Math.sin(lean) +
				tuck.dir * CELL * 0.2 * tuck.t}
			y={item.y +
				CELL / 2 +
				(size / 2) * (1 - Math.cos(lean)) +
				hopOf(reel, item.k) -
				(resting ? liftOf(reel, item.k) : 0) +
				(size * (1 - land.sy * pop.sy)) / 2 -
				popLift(pop, size, item.k === 0) +
				CELL * 0.12 * tuck.t}
			scale={{
				x: ((size * land.sx * pop.sx) / texture.width) * (item.symbol.left ? -1 : 1),
				y: (size * land.sy * pop.sy) / texture.height,
			}}
			rotation={lean + item.rot}
			alpha={1 - tuck.t}
			tint={tintOf(reel, item.k, item.symbol.name, true)}
		/>
	{/if}
{/snippet}

<Container
	x={layout.x + ((layout.scale - step) * BOARD_SIZES.width) / 2 + jolt.x * layout.scale}
	y={layout.y + ((layout.scale - step) * BOARD_SIZES.height) / 2 + jolt.y * layout.scale}
	scale={step}
	visible={shown > 0}
	filters={shown < 1 ? [fade] : []}
>
	<!-- the bed's shadow on the grass: a soft one a little under it, and a dark one where it
	     stands, so it rests on the meadow with its weight (2026-12-07: it floated) -->
	<BaseSprite
		texture={bed.shadow}
		anchor={0.5}
		x={MIDDLE.x + 8}
		y={MIDDLE.y + 40}
		scale={((PANEL_SIZES.width + 40) * SHADOW_GROW) / bed.shadow.width}
		tint={tone.shadow}
		alpha={0.55}
	/>
	<BaseSprite
		texture={bed.contact}
		anchor={0.5}
		x={MIDDLE.x + 3}
		y={MIDDLE.y + FRAME.depth}
		scale={{
			x: ((PANEL_SIZES.width + 14) * CONTACT_GROW) / bed.contact.width,
			y: ((PANEL_SIZES.height + 10) * CONTACT_GROW) / bed.contact.height,
		}}
		tint={tone.shadow}
		alpha={0.85}
	/>
	<Graphics draw={drawSheet} />
	{#each cells as cell (cellKey(cell))}
		{@const pad = padOf(cell)}
		<BaseSprite
			texture={bed.pad}
			anchor={0.5}
			x={pad.x}
			y={pad.y}
			scale={pad.scale}
			tint={pad.tint}
		/>
	{/each}
	<!-- a landed pillow lies on a night-blue pad that grows from the middle of its cell; the pillow
	     is larger than the cell, so the pad reaches over the gaps round it -->
	<Container>
		{#each cells as cell (cellKey(cell))}
			{@const night = nightOf(cell.reel, cell.row)}
			{#if night > 0}
				<BaseSprite
					texture={bed.pad}
					anchor={0.5}
					x={cellX(cell.reel) + CELL / 2}
					y={cellY(cell.row) + CELL / 2}
					scale={((CELL + GAP * 2) / bed.pad.width) *
						night *
						(1 + 0.07 * Math.sin(night * Math.PI) * flourish())}
					tint={PALETTE.night}
				/>
			{/if}
		{/each}
	</Container>
	<!-- An awaited column's cloth, shown from the top rail down as far as the lane has run. Always
	     on the stage and only hidden: a node made when a lane lights would be added last, over the
	     feathers and the symbols that fall down the lane (2026-12-08: the feathers were gone). -->
	{#if cloth}
		{#each marks.lane as lane, reel (reel)}
			<Container visible={lane > 0}>
				<Rectangle
					isMask
					x={cellX(reel) - GAP / 2}
					y={OPENING.y}
					width={CELL + GAP}
					height={Math.max(1, OPENING.height * lane)}
				/>
				<BaseSprite
					texture={cloth}
					x={cellX(reel) - GAP / 2}
					y={OPENING.y}
					scale={(CELL + GAP) / cloth.width}
				/>
			</Container>
		{/each}
	{/if}
	<Graphics draw={drawLanes} />
	<!-- The rails' shade on the quilt, then the frame itself. The shade starts under the rails: it
	     began at the opening's edge, a little inside the painted rails' own edge, and the strip of
	     unshaded sheet between the two showed as a pale line down the rail (user, 2026-12-07:
	     "masih tidak pas ini"). -->
	<BaseSprite
		texture={bed.shade}
		x={OPENING.x - SHADE_UNDER}
		y={OPENING.y - SHADE_UNDER}
		scale={(OPENING.width + SHADE_UNDER * 2) / bed.shade.width}
	/>
	<Container>
		{#if frame}
			<!-- placed by its opening, measured on the picture by export.py, not by its middle -->
			<BaseSprite
				texture={frame}
				x={MIDDLE.x - FRAME.open}
				y={MIDDLE.y - FRAME.open}
				scale={1 / FRAME.px}
				tint={tone.wood}
			/>
		{/if}
	</Container>
	<!-- the light on an awaited column falls in over the top rail -->
	<Container>
		{#each marks.lane as lane, reel (reel)}
			{#if lane > 0}
				<BaseSprite texture={bed.beam} {...beamOf(reel)} tint={tone.beam} blendMode="add" />
			{/if}
		{/each}
	</Container>

	<!-- a win: warm light under the winning symbols, gold piping round their pads, the ribbon -->
	<Container alpha={context.stateGame.win.alpha}>
		{#each cells as cell (cellKey(cell))}
			{@const won = wonOf(cell.reel, cell.row)}
			{#if won && !((context.stateGame.covers[cellKey(cell)] ?? 0) > 0)}
				<BaseSprite
					texture={bed.glow}
					anchor={0.5}
					x={cellX(cell.reel) + CELL / 2}
					y={cellY(cell.row) + CELL / 2}
					scale={((CELL * 0.96) / bed.glow.width) * (1 + won.swell)}
					tint={winPadOf(cell.reel, cell.row).glow}
					alpha={0.8 * won.turn}
				/>
			{/if}
		{/each}
	</Container>
	<Graphics draw={drawWipes} />
	<Graphics draw={(graphics) => drawPiping(graphics, false)} alpha={context.stateGame.win.alpha} />
	<Graphics draw={drawLines} alpha={context.stateGame.win.alpha * context.stateGame.win.thread} />

	<Container>
		<!-- A moving column shows only inside the cells (user, 2026-12-04: the symbols ran out over
		     the seam and the border at the top and bottom): cut at the edge of the top and bottom
		     rows. -->
		<!-- (2026-12-07, the drop: cut at the sheet's edge under the rails, FRAME.inner further out,
		     so a landed pillow, larger than its cell, is whole while its column settles) -->
		<Rectangle
			isMask
			x={-PANEL_PAD}
			y={-FRAME.inner}
			width={PANEL_SIZES.width}
			height={BOARD_SIZES.height + FRAME.inner * 2}
		/>
		{#each reelItems() as items, reel (reel)}
			{#if reelView.dropping[reel]}
				{#each items as item (item.k)}
					{@render symbolSprite(reel, item, false)}
				{/each}
			{/if}
		{/each}
	</Container>
	<!-- A column at rest is not cut: the pillow is larger than its cell, and a rabbit hops. They sit in
	     a container of their own, so they keep this place in the drawing order (under the rabbits'
	     blanket) when a column stops and its symbols are made anew. -->
	<Container>
		{#each reelItems() as items, reel (reel)}
			{#if !reelView.dropping[reel]}
				{#each items as item (item.k)}
					{#if item.k >= 0 && item.k < ROWS}
						{@render symbolSprite(reel, item, true)}
					{/if}
				{/each}
			{/if}
		{/each}
	</Container>

	<!-- a column that may bring the last pillow: feathers drift down its night-blue lane -->
	<LaneFeathers />

	<WinRigs />

	<Graphics draw={drawCovers} />
	<!-- the last round's rabbits fall out with the old symbols, on their blankets, cut at the rails
	     like the symbols (only while they fall: a rabbit at rest hops and rolls over the rails) -->
	<Container>
		<Rectangle
			isMask={reelView.clearing}
			visible={reelView.clearing}
			x={-PANEL_PAD}
			y={-FRAME.inner}
			width={PANEL_SIZES.width}
			height={BOARD_SIZES.height + FRAME.inner * 2}
		/>
		<Graphics draw={drawDrops} />
		{#if reelView.clearing}
			<Rabbits />
		{/if}
	</Container>
	<Graphics draw={(graphics) => drawPiping(graphics, true)} alpha={context.stateGame.win.alpha} />
	<!-- the ribbon runs on over a rabbit's blanket and its piping, as over a plain pad's, behind
	     the rabbit (user, 2026-12-07: "line untuk kelinci, saat melewati frame box tidak sama dengan
	     box biasa") -->
	<Container
		visible={covered && paths.length > 0}
		alpha={context.stateGame.win.alpha * context.stateGame.win.thread}
	>
		<Graphics isMask draw={drawCoverShape} />
		<Graphics draw={drawLines} />
	</Container>

	{#if !reelView.clearing}
		<Rabbits />
	{/if}

	<!-- the pillows that start Flop Time send their feathers to the middle of the board -->
	<TriggerFeathers />

	{#if context.stateGame.message.alpha > 0}
		<!-- in the game's own letters (2026-12-07; it was the UI font) -->
		<BitmapText
			anchor={0.5}
			x={BOARD_SIZES.width / 2}
			y={BOARD_SIZES.height / 2 - context.stateGame.message.rise * 60}
			alpha={context.stateGame.message.alpha}
			text={context.stateGame.message.text}
			style={{ fontFamily: TITLE_FONT, fontSize: 112 }}
		/>
	{/if}
</Container>
