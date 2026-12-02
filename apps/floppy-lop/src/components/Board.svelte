<script lang="ts">
	import _ from 'lodash';
	import type * as PIXI from 'pixi.js';

	import { BaseSprite, Container, Graphics, Rectangle, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { art, renderResolution } from '../game/art.svelte';
	import { reelItems, reelView, slamSpin } from '../game/reels.svelte';
	import { cellKey } from '../game/stateGame.svelte';
	import { world } from '../game/world.svelte';
	import { mixColor } from '../game/motion';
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
	import FluffleBadge from './FluffleBadge.svelte';

	// The board (style.md, Look): square cells in two alternating tones on a see-through panel. A
	// pillow's cell has its own light tone, a cell under a rabbit the wild tone (a pale blue
	// blanket in Flop Time). Everything is drawn in board units (a cell is 200) and the board is
	// scaled to the room the HUD leaves (stateLayout.ts).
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
		panel: mixColor(PALETTE.base.panel, PALETTE.flop.panel, world.mix),
		panelAlpha:
			PALETTE.base.panelAlpha + (PALETTE.flop.panelAlpha - PALETTE.base.panelAlpha) * world.mix,
		cells: [0, 1].map((index) =>
			mixColor(PALETTE.base.cells[index], PALETTE.flop.cells[index], world.mix),
		),
		scatter: mixColor(PALETTE.base.scatter, PALETTE.flop.scatter, world.mix),
		wild: mixColor(PALETTE.base.wild, PALETTE.flop.wild, world.mix),
	});

	// a pillow that has landed lights its cell
	const isPillowCell = (reel: number, row: number) =>
		!reelView.spinning[reel] && reelView.board[reel][row + 1]?.name === 'S';

	const drawCells = (graphics: PIXI.Graphics) => {
		graphics
			.rect(-PANEL_PAD, -PANEL_PAD, PANEL_SIZES.width, PANEL_SIZES.height)
			.fill({ color: tone.panel, alpha: tone.panelAlpha });
		for (const reel of _.range(REELS)) {
			for (const row of _.range(ROWS)) {
				graphics
					.rect(cellX(reel), cellY(row), CELL, CELL)
					.fill(isPillowCell(reel, row) ? tone.scatter : tone.cells[(reel + row) % 2]);
			}
		}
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

	// Kilau gold round each winning cell, a thin outline-coloured line inside it (gold alone was
	// too weak on the light cells)
	const RING = 12;
	const drawRings = (graphics: PIXI.Graphics) => {
		for (const key of Object.keys(context.stateGame.win.cells)) {
			const [reel, row] = key.split(':').map(Number);
			const x = cellX(reel);
			const y = cellY(row);
			graphics
				.rect(x + RING / 2, y + RING / 2, CELL - RING, CELL - RING)
				.stroke({ color: PALETTE.kilau, width: RING, alignment: 0.5 });
			graphics
				.rect(x + RING + 1.5, y + RING + 1.5, CELL - RING * 2 - 3, CELL - RING * 2 - 3)
				.stroke({ color: PALETTE.outline, width: 3, alignment: 0.5 });
		}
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
		// a pillow that has just landed plays its thump
		return (
			hasRig('S') &&
			context.stateGame.thumps.acts.some((thump) => thump.reel === reel && thump.row === k)
		);
	};
</script>

<Container x={layout.x} y={layout.y} scale={layout.scale}>
	<Graphics draw={drawCells} />

	<Container>
		<!-- the reels show only inside the board: the padding rows above and below are cut off -->
		<Rectangle
			isMask
			x={-PANEL_PAD}
			y={-GAP + 1}
			width={PANEL_SIZES.width}
			height={BOARD_SIZES.height + GAP * 2 - 2}
		/>
		{#each reelItems() as items, reel (reel)}
			{#each items as item (item.k)}
				{@const texture = textureOf(item.symbol)}
				{@const size = CELL * (SYMBOL_SCALE[item.symbol.name] ?? 1) * growOf(reel, item.k)}
				{#if texture && !(item.k >= 0 && reelView.vacant[`${reel}:${item.k}`]) && !riggedOf(reel, item.k)}
					<BaseSprite
						{texture}
						anchor={0.5}
						x={cellX(reel) + CELL / 2}
						y={item.y + CELL / 2}
						width={size}
						height={size}
					/>
				{/if}
			{/each}
		{/each}
	</Container>

	<!-- a reel that may bring the last pillow is lit while it keeps spinning -->
	{#each reelView.anticipating as anticipating, reel (reel)}
		{#if anticipating}
			<Rectangle
				x={cellX(reel) - GAP / 2}
				y={-GAP / 2}
				width={CELL + GAP}
				height={BOARD_SIZES.height + GAP}
				backgroundColor={0xffffff}
				backgroundAlpha={0.22}
				borderColor={0xffffff}
				borderWidth={8}
			/>
		{/if}
	{/each}

	<WinRigs />

	<Graphics draw={drawCovers} />
	<Graphics draw={drawRings} alpha={context.stateGame.win.alpha} />

	<Rabbits />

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

<FluffleBadge />
