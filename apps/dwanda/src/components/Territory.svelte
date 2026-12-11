<script lang="ts" module>
	import type { Tier } from '../game/constants';

	export type EmitterEventTerritory =
		| {
				type: 'territoryUpdate';
				marks: number[][];
				clash: number[][];
				reason: 'marked' | 'start';
				tier?: Tier;
				winPositions: string[];
		  }
		| { type: 'territorySet'; marks: number[][]; clash: number[][] }
		| { type: 'territoryApply'; positions: { reel: number; row: number }[] }
		| { type: 'territoryClear' };
</script>

<script lang="ts">
	import { backOut } from 'svelte/easing';
	import { Container, Graphics, Rectangle, Text, type GraphicsProps } from 'pixi-svelte';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
	import {
		SYMBOL_SIZE,
		BOARD_SIZES,
		BOARD_DIMENSIONS,
		FONT,
		GREY,
		MARK,
		SIDE_COLOR,
	} from '../game/constants';
	import {
		territory,
		cellProgress,
		shownMark,
		changeTerritory,
		setTerritory,
		clearTerritory,
		pulseApplied,
		countMarks,
		key,
		clashStep,
		STRONG_COLOR,
		type Cell,
	} from '../game/territory.svelte';

	type Pen = Parameters<GraphicsProps['draw']>[0];

	// Grey box: what the territory draws over the symbols. A side's own cell has an edge in its
	// colour; where phoenix territory touches dragon territory a thick white front line runs
	// between them (inside a Clash cell the front line is the cut between its two colours, on the
	// floor); a Clash cell has an edge half orange, half blue, a yellow frame from ×8 that thickens
	// with the value, and its value on a small badge in its lower right corner. The badge grows and
	// goes from dark to white to yellow as the value doubles, so strong cells stand out.
	// The colours themselves lie under the symbols (TerritoryFloor.svelte), and when and how each
	// cell changes is in game/territory.svelte.ts.
	const context = getContext();
	const S = SYMBOL_SIZE;
	const BADGE_HEIGHT = S * 0.3;

	const sideOf = (mark: number) =>
		mark === MARK.phoenix ? 'phoenix' : mark === MARK.dragon ? 'dragon' : null;

	const report = (before: ReturnType<typeof countMarks>, clashChanged: boolean) => {
		const after = countMarks(territory.cells);
		context.eventEmitter.broadcast({
			type: 'rivalsUpdate',
			phoenix: after.phoenix,
			dragon: after.dragon,
			shared: after.clash,
			gainedPhoenix: Math.max(0, after.phoenix - before.phoenix),
			gainedDragon: Math.max(0, after.dragon - before.dragon),
			clash: clashChanged,
		});
	};

	context.eventEmitter.subscribeOnMount({
		territoryUpdate: async (emitterEvent) => {
			const before = countMarks(territory.cells);
			const change = changeTerritory(emitterEvent);
			// the two sides answer what the board just did
			report(
				before,
				territory.cells.some((reel) =>
					reel.some((cell) => cell.motion === 'clash' || cell.motion === 'double'),
				),
			);
			await change;
		},
		territorySet: ({ marks, clash }) => {
			setTerritory(marks, clash);
			const now = countMarks(territory.cells);
			context.eventEmitter.broadcast({
				type: 'rivalsUpdate',
				phoenix: now.phoenix,
				dragon: now.dragon,
				shared: now.clash,
				gainedPhoenix: 0,
				gainedDragon: 0,
				clash: false,
			});
		},
		territoryApply: ({ positions }) =>
			pulseApplied(
				positions
					.filter(({ reel, row }) => territory.cells[reel]?.[row]?.mark === MARK.clash)
					.map(({ reel, row }) => key(reel, row)),
			),
		territoryClear: async () => {
			context.eventEmitter.broadcast({
				type: 'rivalsUpdate',
				phoenix: 0,
				dragon: 0,
				shared: 0,
				gainedPhoenix: 0,
				gainedDragon: 0,
				clash: false,
			});
			await clearTerritory();
		},
	});

	const draw = (graphics: Pen) => {
		const { clock, fade, cells, sweep } = territory;
		const marks = cells.map((reel) => reel.map((cell) => shownMark(cell, clock)));

		cells.forEach((reel, reelIndex) =>
			reel.forEach((cell, rowIndex) => {
				const mark = marks[reelIndex][rowIndex];
				if (mark === MARK.none) return;
				const moving = cell.motion !== 'none' && clock >= cell.at;
				const progress = cellProgress(cell, clock);
				const x = reelIndex * S;
				const y = rowIndex * S;
				const side = sideOf(mark);

				if (side) {
					graphics
						.rect(x + 3.5, y + 3.5, S - 7, S - 7)
						.stroke({ width: 3, color: SIDE_COLOR[side], alpha: fade });

					return;
				}

				// the Clash cell's edge: the phoenix's colour round its upper left, the dragon's round its
				// lower right, the same cut as the floor under it
				const a = 3.5;
				const b = S - 3.5;
				graphics
					.moveTo(x + a, y + b)
					.lineTo(x + a, y + a)
					.lineTo(x + b, y + a)
					.stroke({ width: 3, color: SIDE_COLOR.phoenix, alpha: fade });
				graphics
					.moveTo(x + b, y + a)
					.lineTo(x + b, y + b)
					.lineTo(x + a, y + b)
					.stroke({ width: 3, color: SIDE_COLOR.dragon, alpha: fade });
				// strong ground: a yellow frame from ×8, thicker with every doubling
				const step = clashStep(shownValue(cell, clock));
				if (step >= 3) {
					const width = Math.min(9, 2 + (step - 3) * 1.5);
					graphics
						.rect(x + 1 + width / 2, y + 1 + width / 2, S - 2 - width, S - 2 - width)
						.stroke({ width, color: STRONG_COLOR, alpha: fade });
				}
				// a ring leaves the cell when it is made and every time it doubles
				if (moving && progress < 1 && (cell.motion === 'double' || progress > 0.4)) {
					const along = cell.motion === 'double' ? progress : (progress - 0.4) / 0.6;
					const size = S * (1 + along * 0.9);
					graphics
						.rect(x + S / 2 - size / 2, y + S / 2 - size / 2, size, size)
						.stroke({ width: 5, color: 0xffffff, alpha: (1 - along) * fade });
				}
			}),
		);

		// the front line: every edge where phoenix territory touches dragon territory
		const line = (x1: number, y1: number, x2: number, y2: number) => {
			graphics
				.moveTo(x1, y1)
				.lineTo(x2, y2)
				.stroke({ width: 10, color: GREY.textDark, alpha: fade });
			graphics.moveTo(x1, y1).lineTo(x2, y2).stroke({ width: 5, color: 0xffffff, alpha: fade });
		};
		const opposed = (a: number, b: number) =>
			(a === MARK.phoenix && b === MARK.dragon) || (a === MARK.dragon && b === MARK.phoenix);
		for (let reel = 0; reel < BOARD_DIMENSIONS.x; reel++) {
			for (let row = 0; row < BOARD_DIMENSIONS.y; row++) {
				const here = marks[reel][row];
				if (reel + 1 < BOARD_DIMENSIONS.x && opposed(here, marks[reel + 1][row]))
					line((reel + 1) * S, row * S, (reel + 1) * S, (row + 1) * S);
				if (row + 1 < BOARD_DIMENSIONS.y && opposed(here, marks[reel][row + 1]))
					line(reel * S, (row + 1) * S, (reel + 1) * S, (row + 1) * S);
			}
		}

		// Clash cells that multiply a win right now: a white ring closes in on each
		if (territory.applied.length && territory.applyClock < 1) {
			const along = territory.applyClock;
			for (const applied of territory.applied) {
				const [reel, row] = applied.split(':').map(Number);
				const size = S * (1.7 - along * 0.7);
				graphics
					.rect(reel * S + S / 2 - size / 2, row * S + S / 2 - size / 2, size, size)
					.stroke({ width: 6, color: 0xffffff, alpha: Math.sin(Math.PI * along) });
			}
		}

		// the Duel starts on nothing: a light crosses the empty board
		if (sweep >= 0 && sweep <= 1) {
			const width = S * 1.2;
			const x = -width + (BOARD_SIZES.width + width) * sweep;
			const left = Math.max(0, x);
			const right = Math.min(BOARD_SIZES.width, x + width);
			if (right > left)
				graphics
					.rect(left, 0, right - left, BOARD_SIZES.height)
					.fill({ color: 0xffffff, alpha: 0.28 * Math.sin(Math.PI * sweep) });
		}
	};

	// the value a Clash cell shows at this moment: the old one until its doubling lands
	const shownValue = (cell: Cell, clock: number) =>
		cell.motion === 'double' && !(clock >= cell.at && cellProgress(cell, clock) >= 0.35)
			? cell.fromValue
			: cell.value;

	// how the badge looks for a value: larger and brighter as the value doubles
	const badge = (value: number) => {
		const step = clashStep(value);
		const size = step >= 7 ? 1.22 : step >= 4 ? 1.12 : step >= 2 ? 1.05 : 1;
		const text = `×${value}`;

		return {
			text,
			size,
			width: S * (0.2 + 0.1 * text.length),
			fill: step >= 4 ? STRONG_COLOR : step >= 2 ? GREY.text : GREY.textDark,
			ink: step >= 2 ? GREY.textDark : GREY.text,
			edge: step >= 2 ? GREY.textDark : GREY.text,
		};
	};

	// the value badge of a Clash cell: how large it is and which value it shows at this moment
	const tab = (cell: Cell, clock: number) => {
		const progress = cellProgress(cell, clock);
		const moving = cell.motion !== 'none' && clock >= cell.at;
		if (cell.motion === 'clash') {
			if (!moving || progress < 0.4) return { show: false, scale: 1, value: cell.value };
			const along = (progress - 0.4) / 0.6;

			return { show: true, scale: 0.3 + 1.1 * backOut(along) - 0.4 * along, value: cell.value };
		}
		if (cell.motion === 'double') {
			if (!moving) return { show: true, scale: 1, value: cell.fromValue };

			return {
				show: true,
				scale: 1 + 0.75 * Math.sin(Math.PI * progress),
				value: progress < 0.35 ? cell.fromValue : cell.value,
			};
		}

		return { show: true, scale: 1, value: cell.value };
	};
</script>

<BoardContainer>
	<Graphics {draw} />
	{#each territory.cells as reel, reelIndex}
		{#each reel as cell, rowIndex}
			{#if cell.mark === MARK.clash}
				{@const look = tab(cell, territory.clock)}
				{#if look.show}
					{@const chip = badge(look.value)}
					<Container
						x={(reelIndex + 1) * S - 2 - (chip.width * chip.size) / 2}
						y={(rowIndex + 1) * S - 2 - (BADGE_HEIGHT * chip.size) / 2}
						scale={look.scale * chip.size}
						alpha={territory.fade}
						zIndex={look.scale > 1 ? 1 : 0}
					>
						<Rectangle
							anchor={0.5}
							width={chip.width + 4}
							height={BADGE_HEIGHT + 4}
							backgroundColor={chip.edge}
						/>
						<Rectangle
							anchor={0.5}
							width={chip.width}
							height={BADGE_HEIGHT}
							backgroundColor={chip.fill}
						/>
						<Text
							anchor={0.5}
							text={chip.text}
							style={{
								fontFamily: FONT,
								fontSize: S * 0.25,
								fontWeight: '800',
								fill: chip.ink,
							}}
						/>
					</Container>
				{/if}
			{/if}
		{/each}
	{/each}
</BoardContainer>
