<script lang="ts">
	import _ from 'lodash';
	import type * as PIXI from 'pixi.js';
	import { AlphaFilter } from 'pixi.js';
	import { onMount } from 'svelte';

	import { BaseSprite, BitmapText, Container, Graphics, Rectangle } from 'pixi-svelte';
	import { TITLE_FONT } from '../game/gameFont';

	import { getContext } from '../game/context';
	import { art, renderResolution } from '../game/art.svelte';
	import { landPose, reelItems, reelView, slamSpin } from '../game/reels.svelte';
	import { cellKey } from '../game/stateGame.svelte';
	import { world } from '../game/world.svelte';
	import { clamp01, flourish, mixColor } from '../game/motion';
	import { fadingNight, marks } from '../game/marks.svelte';
	import { sceneTexture } from '../game/scene.svelte';
	import { PAD_RADIUS, SHADOW_GROW, destroyBedTextures, makeBedTextures } from '../game/bed';
	import { impact, joltAt, liftAt, trembleAt } from '../game/impact.svelte';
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
	// pads are the cells, stuffed and in two alternating tones, with a cloth button where four of
	// them meet. A cell a pillow has landed on is a night-blue pad; a cell under a rabbit has the
	// wild tone (a pale blue blanket in Flop Time). A winning pad swells, turns warm and is piped
	// round with gold, a gold ribbon runs along a winning line, and what did not win goes into a
	// cool shade. A column that may bring the last pillow stands in a shaft of light while the rest
	// of the bed dims and trembles. What lands on the bed knocks it (game/impact.svelte.ts).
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

	const tone = $derived({
		cells: [0, 1].map((index) =>
			mixColor(PALETTE.base.cells[index], PALETTE.flop.cells[index], world.mix),
		),
		wild: mixColor(PALETTE.base.wild, PALETTE.flop.wild, world.mix),
		sheet: mixColor(PALETTE.base.bed.sheet, PALETTE.flop.bed.sheet, world.mix),
		button: mixColor(PALETTE.base.bed.button, PALETTE.flop.bed.button, world.mix),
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
	$effect(() => {
		void impact.n;
		if (!waiting && !joltAt(performance.now()).live) return;
		let request = 0;
		const tick = (now: number) => {
			clock = now;
			request = waiting || joltAt(now).live ? requestAnimationFrame(tick) : 0;
		};
		request = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(request);
	});
	// where the knocks and the trembling have the whole bed, in board units
	const jolt = $derived.by(() => {
		const knock = joltAt(clock);
		const shiver = trembleAt(clock, awaited);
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
	// how far the rails' shade starts under the rails, and the painted frame's own offset from its
	// picture's middle (its opening is 0.4 units left of and 0.8 above the middle; measured on
	// static/assets/bg/frame.webp), both in board units
	const SHADE_UNDER = 5;
	const FRAME_NUDGE = { x: 0.4, y: 0.8 };

	// The sheet the pads lie on shows between them, and a cloth button tufts the quilt where four
	// pads meet. Drawn again only when the light turns.
	const BUTTON = 8.5;
	const drawSheet = (graphics: PIXI.Graphics) => {
		// the sheet goes into the shade with the pads on it
		const veil = mixColor(
			0xffffff,
			SHADE,
			Math.max(context.stateGame.win.dim, awaited * AWAIT_SHADE),
		);
		const sheet = multiply(tone.sheet, veil);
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
		const rim = mixColor(sheet, 0x10241c, 0.45);
		for (const reel of _.range(1, REELS))
			for (const row of _.range(1, ROWS))
				graphics
					.circle(cellX(reel) - GAP / 2, cellY(row) - GAP / 2, BUTTON)
					.fill(multiply(tone.button, veil))
					.stroke({ color: rim, width: 3 });
	};

	// What did not win, and what is not awaited, stands in a cool shade: its pad and its symbol
	// are darkened toward night blue (until 2026-12-07 toward grey, which turned the warm cloth
	// muddy). The winners, the awaited columns, the pillows and the rabbits keep their light.
	const SHADE = 0x95a2ca;
	const AWAIT_SHADE = 0.8;
	const shadeOf = (reel: number, row: number, name?: string) => {
		const { win } = context.stateGame;
		const lost = win.dim > 0 && !win.cells[cellKey({ reel, row })] ? win.dim : 0;
		const passed = awaited > 0 && marks.lane[reel] <= 0 && name !== 'S' ? awaited * AWAIT_SHADE : 0;
		return Math.max(lost, passed);
	};
	const multiply = (colour: number, by: number) =>
		[16, 8, 0].reduce(
			(all, shift) =>
				all | (Math.round((((colour >> shift) & 0xff) * ((by >> shift) & 0xff)) / 255) << shift),
			0,
		);
	const tintOf = (reel: number, row: number, name?: string) => {
		const shade = shadeOf(reel, row, name);
		return shade <= 0 ? 0xffffff : mixColor(0xffffff, SHADE, shade);
	};

	// A win comes on column by column: how far a cell's win has come on (0 to 1) from its turn in
	// the sweep (`delays`, ms). Once the win's motion is over it simply stands.
	const WIN = { rise: 0.3, swell: 0.08, pop: 0.13, pad: 0xffe7a0, inset: 6, under: 17, gold: 10 };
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
		const colour = won ? mixColor(base, WIN.pad, won.light) : base;
		return {
			x: cellX(reel) + CELL / 2,
			y: cellY(row) + CELL / 2 - lift * 0.3,
			scale: (CELL / bed.pad.width) * (1 + (won?.swell ?? 0) + (lift / CELL) * 0.45),
			tint: multiply(colour, tintOf(reel, row)),
			won,
		};
	};

	// An awaited column: night-blue cloth runs down it from the top, and gold runs down both its
	// sides.
	const drawLanes = (graphics: PIXI.Graphics) => {
		marks.lane.forEach((lane, reel) => {
			if (lane <= 0) return;
			const height = OPENING.height * lane;
			graphics.rect(cellX(reel) - GAP / 2, OPENING.y, CELL + GAP, height).fill(PALETTE.night);
			for (const x of [cellX(reel) - GAP / 2, cellX(reel) + CELL + GAP / 2])
				graphics.moveTo(x, OPENING.y).lineTo(x, OPENING.y + height);
		});
		graphics.stroke({ color: PALETTE.kilau, width: 6, alpha: 0.9 });
	};
	// the shaft of light on it comes in over the top rail and breathes, faster than anything else
	// on the screen
	const BEAM = { over: 96, side: 30, alpha: 0.42, breath: 0.12 };
	const beamOf = (reel: number) => {
		const lane = marks.lane[reel];
		return {
			x: cellX(reel) - BEAM.side,
			y: -PANEL_PAD - BEAM.over,
			scale: {
				x: (CELL + BEAM.side * 2) / bed.beam.width,
				y: ((PANEL_PAD + BEAM.over + OPENING.height * lane) * 1.04) / bed.beam.height,
			},
			alpha: lane * (BEAM.alpha + BEAM.breath * flourish() * Math.sin(clock / 105)),
		};
	};

	// the wild tone under the rabbits: opaque, so it covers the reel symbol there; neighbouring
	// covered cells join across the gap into one blanket
	const drawCovers = (graphics: PIXI.Graphics) => {
		const covers = context.stateGame.covers;
		for (const [key, alpha] of Object.entries(covers)) {
			if (alpha <= 0) continue;
			const [reel, row] = key.split(':').map(Number);
			const joins = (r: number, y: number) => (covers[cellKey({ reel: r, row: y })] ?? 0) > 0;
			const wipe = context.stateGame.wipes[key];
			if (wipe && alpha < 1) {
				// spreading with the rabbit: opaque, and only as far as it has got
				const left = joins(reel - 1, row) ? GAP / 2 + 1 : 0;
				const right = joins(reel + 1, row) ? GAP / 2 + 1 : 0;
				const width = CELL + left + right;
				const reached = width * alpha;
				const x = wipe > 0 ? cellX(reel) - left : cellX(reel) - left + width - reached;
				graphics.rect(x, cellY(row), reached, CELL).fill({ color: tone.wild });
				continue;
			}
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
	// win's sweep crosses the board, and stays until the win is cleared. The ribbon lies on the
	// quilt, behind the symbols; its head, a short streak of light, runs over them, so the line is
	// seen being drawn. It adds no time to the round.
	const LINE = { reach: CELL * 0.42, drawn: 0.6, under: 25, gold: 16, light: 4, head: CELL * 1.1 };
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
	const lay = (graphics: PIXI.Graphics, parts: Point[][]) => {
		for (const part of parts) {
			if (part.length < 2) continue;
			graphics.moveTo(part[0][0], part[0][1]);
			for (const [x, y] of part.slice(1)) graphics.lineTo(x, y);
		}
		return graphics;
	};
	const paths = $derived(context.stateGame.win.lines.map(pathOf));
	// how far the lines are drawn, 0 to 1
	const drawn = $derived(
		context.stateGame.win.pulse > 0 ? clamp01(context.stateGame.win.pulse / LINE.drawn) : 1,
	);
	const drawLines = (graphics: PIXI.Graphics) => {
		if (!paths.length || drawn <= 0) return;
		const parts = paths.map((path) => cut(path, 0, lengthOf(path) * drawn));
		lay(graphics, parts).stroke({
			color: PALETTE.outline,
			width: LINE.under,
			cap: 'round',
			join: 'round',
		});
		lay(graphics, parts).stroke({
			color: PALETTE.kilau,
			width: LINE.gold,
			cap: 'round',
			join: 'round',
		});
		lay(graphics, parts).stroke({
			color: 0xfff0b0,
			width: LINE.light,
			cap: 'round',
			join: 'round',
		});
	};
	const drawHeads = (graphics: PIXI.Graphics) => {
		if (!paths.length || drawn <= 0 || drawn >= 1 || !flourish()) return;
		// the streak is longest in the middle of its run and has shrunk to nothing as it arrives
		const length = LINE.head * Math.sin(drawn * Math.PI) ** 0.5;
		const parts = paths.map((path) => {
			const at = lengthOf(path) * drawn;
			return cut(path, at - length, at);
		});
		lay(graphics, parts).stroke({
			color: PALETTE.kilau,
			width: LINE.under + 6,
			cap: 'round',
			join: 'round',
			alpha: 0.55,
		});
		lay(graphics, parts).stroke({ color: 0xfff6d2, width: LINE.gold, cap: 'round', join: 'round' });
	};

	const textureOf = (symbol: RawSymbol) =>
		art.texture(symbol.name === 'W' ? 'rabbit/land' : `symbols/${symbol.name}`);

	// a winning symbol's rig plays over its cell; its still picture is away meanwhile. A symbol
	// with no rig (its files failed to load) grows a little and back instead.
	const actOf = (reel: number, k: number) =>
		!reelView.spinning[reel] &&
		context.stateGame.win.acts.find((act) => act.reel === reel && act.row === k);
	const growOf = (reel: number, k: number) => {
		const { win } = context.stateGame;
		if (!win.pulse || !actOf(reel, k)) return 1;
		return 1 + (win.pop ? 0.14 : 0.07) * Math.sin(win.pulse * Math.PI);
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

{#snippet symbolSprite(
	reel: number,
	item: { k: number; y: number; symbol: RawSymbol },
	resting: boolean,
)}
	{@const texture = textureOf(item.symbol)}
	{@const blown = breezeOf(reel, item.k, item.symbol.name)}
	{@const land = landPose(reel, item.k, item.symbol.name)}
	{@const size = CELL * (SYMBOL_SCALE[item.symbol.name] ?? 1) * growOf(reel, item.k) * blown.swell}
	{@const lean = blown.lean}
	{#if texture && !item.symbol.under && !(item.k >= 0 && reelView.vacant[`${reel}:${item.k}`]) && !riggedOf(reel, item.k)}
		<!-- a rabbit that will fall to the left already faces left as it comes down the reel -->
		<BaseSprite
			{texture}
			anchor={0.5}
			x={cellX(reel) + CELL / 2 + (size / 2) * Math.sin(lean)}
			y={item.y +
				CELL / 2 +
				(size / 2) * (1 - Math.cos(lean)) +
				hopOf(reel, item.k) -
				(resting ? liftOf(reel, item.k) : 0) +
				(size * (1 - land.sy)) / 2}
			scale={{
				x: ((size * land.sx) / texture.width) * (item.symbol.left ? -1 : 1),
				y: (size * land.sy) / texture.height,
			}}
			rotation={lean}
			tint={tintOf(reel, item.k, item.symbol.name)}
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
	<!-- the bed's shadow on the grass, a little under it -->
	<BaseSprite
		texture={bed.shadow}
		anchor={0.5}
		x={MIDDLE.x}
		y={MIDDLE.y + 30}
		scale={((PANEL_SIZES.width + 24) * SHADOW_GROW) / bed.shadow.width}
		tint={tone.shadow}
		alpha={0.5}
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
			<BaseSprite
				texture={frame}
				anchor={0.5}
				x={MIDDLE.x + FRAME_NUDGE.x}
				y={MIDDLE.y + FRAME_NUDGE.y}
				scale={FRAME.side / frame.width}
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
					tint={0xffd257}
					alpha={0.8 * won.turn}
				/>
			{/if}
		{/each}
	</Container>
	<Graphics draw={(graphics) => drawPiping(graphics, false)} alpha={context.stateGame.win.alpha} />
	<Graphics draw={drawLines} alpha={context.stateGame.win.alpha} />

	<Container>
		<!-- A moving column shows only inside the cells (user, 2026-12-04: the symbols ran out over
		     the seam and the border at the top and bottom): cut at the edge of the top and bottom
		     rows. -->
		<Rectangle isMask x={-PANEL_PAD} y={0} width={PANEL_SIZES.width} height={BOARD_SIZES.height} />
		{#each reelItems() as items, reel (reel)}
			{#if reelView.spinning[reel]}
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
			{#if !reelView.spinning[reel]}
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
	<Graphics draw={(graphics) => drawPiping(graphics, true)} alpha={context.stateGame.win.alpha} />
	<!-- the ribbon runs on over a rabbit's blanket and its piping, as over a plain pad's, behind
	     the rabbit (user, 2026-12-07: "line untuk kelinci, saat melewati frame box tidak sama dengan
	     box biasa") -->
	<Container visible={covered && paths.length > 0} alpha={context.stateGame.win.alpha}>
		<Graphics isMask draw={drawCoverShape} />
		<Graphics draw={drawLines} />
	</Container>

	<Rabbits />

	<!-- the head of a winning line's ribbon, over everything it runs past -->
	<Graphics draw={drawHeads} alpha={context.stateGame.win.alpha} />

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
