<script lang="ts">
	import _ from 'lodash';
	import type * as PIXI from 'pixi.js';
	import { AlphaFilter } from 'pixi.js';
	import { onMount } from 'svelte';

	import { BaseSprite, Container, Graphics, Rectangle, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { art, renderResolution } from '../game/art.svelte';
	import { landPose, reelItems, reelView, slamSpin } from '../game/reels.svelte';
	import { cellKey } from '../game/stateGame.svelte';
	import { world } from '../game/world.svelte';
	import { clamp01, flourish, mixColor } from '../game/motion';
	import { fadingNight, marks } from '../game/marks.svelte';
	import { layStitches, stitchLine, stitchRect, type Stitch } from '../game/quilt';
	import {
		BOARD_SIZES,
		CELL,
		FONT,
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
	import type { RawSymbol } from '../game/types';
	import Rabbits from './Rabbits.svelte';
	import WinRigs from './WinRigs.svelte';
	import { hasRig } from '../game/rig.svelte';
	import LaneFeathers from './LaneFeathers.svelte';
	import TriggerFeathers from './TriggerFeathers.svelte';
	import { breezePose, startIdle } from '../game/idle.svelte';

	// The board (style.md, Board): a hand-sewn quilt. Square cloth patches in two alternating
	// tones, seams with a running stitch between them, a folded border with the same stitch and
	// the world's outline. A cell a pillow has landed on is night-blue cloth; a cell under a
	// rabbit has the wild tone (a pale blue blanket in Flop Time). A winning cell is sewn round
	// with gold. Everything is drawn in board units (a cell is 200) and the board is scaled to
	// the room the HUD leaves (stateLayout.ts).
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

	const tone = $derived({
		cells: [0, 1].map((index) =>
			mixColor(PALETTE.base.cells[index], PALETTE.flop.cells[index], world.mix),
		),
		wild: mixColor(PALETTE.base.wild, PALETTE.flop.wild, world.mix),
		border: mixColor(PALETTE.base.quilt.border, PALETTE.flop.quilt.border, world.mix),
		seam: mixColor(PALETTE.base.quilt.seam, PALETTE.flop.quilt.seam, world.mix),
		stitch: mixColor(PALETTE.base.quilt.stitch, PALETTE.flop.quilt.stitch, world.mix),
		outline: mixColor(PALETTE.base.quilt.outline, PALETTE.flop.quilt.outline, world.mix),
	});

	// How far a cell has turned into night-blue cloth: a pillow that has landed there (growing as
	// it lands; a board that was simply set shows it at once).
	const nightOf = (reel: number, row: number) => {
		const mark = marks.night[cellKey({ reel, row })] ?? fadingNight[cellKey({ reel, row })];
		if (mark !== undefined) return mark;
		return !reelView.spinning[reel] && reelView.board[reel][row + 1]?.name === 'S' ? 1 : 0;
	};

	const OUTLINE = 6;
	const PATCH = 16;
	const STITCH = { dash: 16, gap: 11, width: 3.5 };
	// the seams' and the border's stitches never change: laid out once
	const seamStitches = [
		...stitchRect(
			-PANEL_PAD / 2 - 1,
			-PANEL_PAD / 2 - 1,
			BOARD_SIZES.width + PANEL_PAD + 2,
			BOARD_SIZES.height + PANEL_PAD + 2,
			STITCH.dash,
			STITCH.gap,
		),
		..._.range(1, REELS).flatMap((reel) =>
			stitchLine(
				cellX(reel) - GAP / 2,
				0,
				cellX(reel) - GAP / 2,
				BOARD_SIZES.height,
				STITCH.dash,
				STITCH.gap,
			),
		),
		..._.range(1, ROWS).flatMap((row) =>
			stitchLine(
				0,
				cellY(row) - GAP / 2,
				BOARD_SIZES.width,
				cellY(row) - GAP / 2,
				STITCH.dash,
				STITCH.gap,
			),
		),
	];

	// The quilt itself: drawn again only when its tones change (the light turning), not when a mark
	// on it moves. Its stitches are most of the board's geometry.
	const drawQuilt = (graphics: PIXI.Graphics) => {
		// the folded border and the seams' cloth, then the outline round it all
		graphics
			.rect(-PANEL_PAD, -PANEL_PAD, PANEL_SIZES.width, PANEL_SIZES.height)
			.fill(tone.border)
			.stroke({ color: tone.outline, width: OUTLINE, alignment: 1 });
		graphics
			.rect(-GAP / 2, -GAP / 2, BOARD_SIZES.width + GAP, BOARD_SIZES.height + GAP)
			.fill(tone.seam);
		for (const reel of _.range(REELS)) {
			for (const row of _.range(ROWS)) {
				graphics.rect(cellX(reel), cellY(row), CELL, CELL).fill(tone.cells[(reel + row) % 2]);
			}
		}
		layStitches(graphics, seamStitches).stroke({
			color: tone.stitch,
			width: STITCH.width,
			cap: 'round',
		});
	};

	// What lies on the quilt and moves: the patches under landed pillows and the awaited lanes.
	const drawMarks = (graphics: PIXI.Graphics) => {
		// A landed pillow lies on a night-blue patch sewn over its cell. The pillow is larger than
		// the cell, so the patch reaches PATCH past the cell on every side to show round it.
		for (const reel of _.range(REELS)) {
			for (const row of _.range(ROWS)) {
				const night = nightOf(reel, row);
				if (night <= 0) continue;
				const size = (CELL + PATCH * 2) * night;
				const x = cellX(reel) + (CELL - size) / 2;
				const y = cellY(row) + (CELL - size) / 2;
				graphics
					.rect(x, y, size, size)
					.fill(PALETTE.night)
					.stroke({ color: tone.outline, width: 4, alignment: 1 });
				if (night >= 1)
					layStitches(
						graphics,
						stitchRect(x + 7, y + 7, size - 14, size - 14, STITCH.dash, STITCH.gap),
					).stroke({ color: tone.stitch, width: STITCH.width, cap: 'round' });
			}
		}
		// an awaited column: night-blue cloth runs down it from the top, seams and all
		marks.lane.forEach((lane, reel) => {
			if (lane <= 0) return;
			graphics
				.rect(cellX(reel) - GAP / 2, -GAP / 2, CELL + GAP, (BOARD_SIZES.height + GAP) * lane)
				.fill(PALETTE.night);
		});
	};

	// the wild tone under the rabbits: opaque, so it covers the reel symbol there; neighbouring
	// covered cells join across the gap into one blanket
	const drawCovers = (graphics: PIXI.Graphics) => {
		const covers = context.stateGame.covers;
		for (const [key, alpha] of Object.entries(covers)) {
			if (alpha <= 0) continue;
			const [reel, row] = key.split(':').map(Number);
			const joins = (r: number, y: number) => (covers[cellKey({ reel: r, row: y })] ?? 0) > 0;
			// a little past the middle of the gap, so the two never leave a seam between them
			const reach = GAP / 2 + 1;
			const left = joins(reel - 1, row) ? reach : 0;
			const right = joins(reel + 1, row) ? reach : 0;
			const up = joins(reel, row - 1) ? reach : 0;
			const down = joins(reel, row + 1) ? reach : 0;
			const wipe = context.stateGame.wipes[key];
			const width = CELL + left + right;
			if (wipe && alpha < 1) {
				// spreading with the rabbit: opaque, and only as far as it has got
				const reached = width * alpha;
				const x = wipe > 0 ? cellX(reel) - left : cellX(reel) - left + width - reached;
				graphics.rect(x, cellY(row) - up, reached, CELL + up + down).fill({ color: tone.wild });
				continue;
			}
			graphics
				.rect(cellX(reel) - left, cellY(row) - up, width, CELL + up + down)
				.fill({ color: tone.wild, alpha });
		}
	};

	// A winning cell is sewn round with thick gold stitches, each on an outline-coloured stitch
	// (gold alone was too weak on the light cloth). They are sewn in order, from the top left
	// corner clockwise, over the first part of the win's pulse, and then stay until the win is
	// cleared.
	const WIN_STITCH = { inset: 8, dash: 24, gap: 13, width: 10, under: 16, sewn: 0.3 };
	const winStitches = stitchRect(
		WIN_STITCH.inset,
		WIN_STITCH.inset,
		CELL - WIN_STITCH.inset * 2,
		CELL - WIN_STITCH.inset * 2,
		WIN_STITCH.dash,
		WIN_STITCH.gap,
	);
	// `covered`: the cells under a rabbit, whose stitches lie on the rabbit's blanket; the others'
	// lie on the patch, behind the symbol (user, 2026-12-02: "symbol harus di depan penanda sel
	// menang").
	const drawRings = (graphics: PIXI.Graphics, covered: boolean) => {
		const { win } = context.stateGame;
		// how far a patch is sewn: from its column's turn in the win's sweep (`delay`, ms)
		const sewnOf = (delay: number) =>
			win.pulse > 0 ? clamp01((win.pulse * win.span - delay) / (WIN_STITCH.sewn * win.span)) : 1;
		// each patch to sew round: its top-left corner and its stitches. A cell on its own is one
		// patch; a rabbit that a win ran through is one patch over all its cells, not one per cell
		// (user, 2026-12-02).
		const patches: { x: number; y: number; stitches: Stitch[] }[] = [];
		if (covered) {
			for (const rabbit of context.stateGame.rabbits) {
				const crossed = rabbit.cells.filter((cell) => win.cells[cellKey(cell)]);
				if (!crossed.length) continue;
				const sewn = sewnOf(Math.min(...crossed.map((cell) => win.delays[cellKey(cell)] ?? 0)));
				const reels = rabbit.cells.map((cell) => cell.reel);
				const span = reels.length * CELL + (reels.length - 1) * GAP;
				const stitches = stitchRect(
					WIN_STITCH.inset,
					WIN_STITCH.inset,
					span - WIN_STITCH.inset * 2,
					CELL - WIN_STITCH.inset * 2,
					WIN_STITCH.dash,
					WIN_STITCH.gap,
				);
				patches.push({
					x: cellX(Math.min(...reels)),
					y: cellY(rabbit.cells[0].row),
					stitches: stitches.slice(0, Math.ceil(stitches.length * sewn)),
				});
			}
		} else {
			for (const key of Object.keys(win.cells)) {
				if ((context.stateGame.covers[key] ?? 0) > 0) continue;
				const [reel, row] = key.split(':').map(Number);
				const count = Math.ceil(winStitches.length * sewnOf(win.delays[key] ?? 0));
				patches.push({ x: cellX(reel), y: cellY(row), stitches: winStitches.slice(0, count) });
			}
		}
		if (!patches.some((patch) => patch.stitches.length)) return;
		const lay = () => {
			for (const { x, y, stitches } of patches)
				for (const [x1, y1, x2, y2] of stitches)
					graphics.moveTo(x + x1, y + y1).lineTo(x + x2, y + y2);
		};
		lay();
		graphics.stroke({ color: PALETTE.outline, width: WIN_STITCH.under, cap: 'round' });
		lay();
		graphics.stroke({ color: PALETTE.kilau, width: WIN_STITCH.width, cap: 'round' });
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
	// While a win shows, the symbols that did not win are dim: 55% as bright (docs/
	// animation-brief.md). The winners and the rabbits keep their light.
	const DIM = 0x8c8c8c;
	const tintOf = (reel: number, k: number) => {
		const { win } = context.stateGame;
		if (win.dim <= 0 || win.cells[cellKey({ reel, row: k })]) return 0xffffff;
		return mixColor(0xffffff, DIM, win.dim);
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
	const step = $derived(layout.scale * (0.96 + 0.04 * shown));
</script>

{#snippet symbolSprite(reel: number, item: { k: number; y: number; symbol: RawSymbol })}
	{@const texture = textureOf(item.symbol)}
	{@const blown = breezeOf(reel, item.k, item.symbol.name)}
	{@const land = landPose(reel, item.k, item.symbol.name)}
	{@const size = CELL * (SYMBOL_SCALE[item.symbol.name] ?? 1) * growOf(reel, item.k) * blown.swell}
	{@const lean = blown.lean}
	{#if texture && !(item.k >= 0 && reelView.vacant[`${reel}:${item.k}`]) && !riggedOf(reel, item.k)}
		<!-- a rabbit that will fall to the left already faces left as it comes down the reel -->
		<BaseSprite
			{texture}
			anchor={0.5}
			x={cellX(reel) + CELL / 2 + (size / 2) * Math.sin(lean)}
			y={item.y +
				CELL / 2 +
				(size / 2) * (1 - Math.cos(lean)) +
				hopOf(reel, item.k) +
				(size * (1 - land.sy)) / 2}
			scale={{
				x: ((size * land.sx) / texture.width) * (item.symbol.left ? -1 : 1),
				y: (size * land.sy) / texture.height,
			}}
			rotation={lean}
			tint={tintOf(reel, item.k)}
		/>
	{/if}
{/snippet}

<Container
	x={layout.x + ((layout.scale - step) * BOARD_SIZES.width) / 2}
	y={layout.y + ((layout.scale - step) * BOARD_SIZES.height) / 2}
	scale={step}
	visible={shown > 0}
	filters={shown < 1 ? [fade] : []}
>
	<Graphics draw={drawQuilt} />
	<Graphics draw={drawMarks} />
	<Graphics draw={(graphics) => drawRings(graphics, false)} alpha={context.stateGame.win.alpha} />

	<Container>
		<!-- A moving column shows only inside the cells (user, 2026-12-04: the symbols ran out over
		     the seam and the border at the top and bottom): cut at the edge of the top and bottom
		     rows. -->
		<Rectangle isMask x={-PANEL_PAD} y={0} width={PANEL_SIZES.width} height={BOARD_SIZES.height} />
		{#each reelItems() as items, reel (reel)}
			{#if reelView.spinning[reel]}
				{#each items as item (item.k)}
					{@render symbolSprite(reel, item)}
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
						{@render symbolSprite(reel, item)}
					{/if}
				{/each}
			{/if}
		{/each}
	</Container>

	<!-- a column that may bring the last pillow: feathers drift down its night-blue lane -->
	<LaneFeathers />

	<WinRigs />

	<Graphics draw={drawCovers} />
	<Graphics draw={(graphics) => drawRings(graphics, true)} alpha={context.stateGame.win.alpha} />

	<Rabbits />

	<!-- the pillows that start Flop Time send their feathers to the middle of the board -->
	<TriggerFeathers />

	{#if context.stateGame.message.alpha > 0}
		<Text
			anchor={0.5}
			x={BOARD_SIZES.width / 2}
			y={BOARD_SIZES.height / 2 - context.stateGame.message.rise * 60}
			alpha={context.stateGame.message.alpha}
			text={context.stateGame.message.text}
			style={{
				fontFamily: FONT,
				fontSize: 104,
				fontWeight: '800',
				fill: PALETTE.kertas,
				stroke: { color: PALETTE.outline, width: 14, join: 'round' },
				letterSpacing: 2,
			}}
		/>
	{/if}
</Container>
