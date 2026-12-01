<script lang="ts">
	import { BaseSprite, Container } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { art } from '../game/art.svelte';
	import { CELL, GAP, cellX, cellY } from '../game/constants';
	import type { Rabbit } from '../game/stateGame.svelte';

	// The rabbits on the board, drawn by themselves over their cells (game/rabbits.svelte.ts moves
	// them). Standing, a rabbit is one cell and turns about its feet, or about the corner of its
	// cell as it tips over. Lying, its pose spans its cells and the gaps between them; the art lies
	// with the head on the right and the hind end on the cell it landed on, so a rabbit that fell
	// to the left is mirrored.
	const context = getContext();

	const place = (rabbit: Rabbit) => {
		const at = rabbit.cells[0];
		const feet = cellY(at.row) + CELL + rabbit.dy;
		if (rabbit.pose === 'land') {
			const corner = rabbit.pivot === 'corner' && rabbit.dir !== 0;
			const x = corner
				? cellX(at.reel) + (rabbit.dir > 0 ? CELL : 0)
				: cellX(at.reel) + CELL / 2;
			return {
				x: x + rabbit.dx,
				y: feet,
				anchor: { x: corner ? (rabbit.dir > 0 ? 1 : 0) : 0.5, y: 1 },
				width: CELL * rabbit.squashX,
				height: CELL * rabbit.squashY,
				mirror: 1,
			};
		}
		const left = Math.min(...rabbit.cells.map((cell) => cell.reel));
		const span = rabbit.cells.length * CELL + (rabbit.cells.length - 1) * GAP;
		return {
			x: cellX(left) + span / 2 + rabbit.dx,
			y: feet,
			anchor: { x: 0.5, y: 1 },
			width: span * rabbit.squashX,
			height: CELL * rabbit.squashY,
			mirror: rabbit.dir < 0 ? -1 : 1,
		};
	};
</script>

{#each context.stateGame.rabbits as rabbit (rabbit.id)}
	{@const texture = art.texture(`rabbit/${rabbit.pose}${rabbit.asleep ? '-asleep' : ''}`)}
	{@const at = place(rabbit)}
	{#if texture}
		<Container
			x={at.x}
			y={at.y}
			rotation={rabbit.rotation}
			alpha={rabbit.alpha}
			scale={{ x: at.mirror, y: 1 }}
		>
			<BaseSprite {texture} anchor={at.anchor} width={at.width} height={at.height} />
		</Container>
	{/if}
{/each}
