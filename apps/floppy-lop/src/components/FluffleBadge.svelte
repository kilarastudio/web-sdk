<script lang="ts">
	import { stateUi } from 'state-shared';
	import { Container, Rectangle, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { FONT, PALETTE } from '../game/constants';
	import { FLUFFLE } from '../game/betModeMeta';
	import { overlaps, skyMarks, type Rect } from '../game/background';

	// Flop Time's multiplier, ×N in Kilau gold: ways through a sleeping rabbit pay × Fluffle. It
	// stands beside the board where the screen is wide enough, above it on a phone held upright,
	// on a dark plate so it reads on any sky, and never over the moon or the sun (the sky counts
	// the spins with them). It pops when a rabbit falls asleep and lights for a moment when a win
	// ran through a rabbit.
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.boardLayout());
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	// the badge in board units
	const SIZE = { width: 300, height: 156 };
	const GAP = 16;

	const place = $derived.by(() => {
		const { panel, scale } = layout;
		const width = SIZE.width * scale;
		const height = SIZE.height * scale;
		const left = panel.x - GAP - width;
		const right = panel.x + panel.width + GAP;
		const above = panel.y - GAP - height;
		const centre = panel.x + (panel.width - width) / 2;
		const candidates: Rect[] = (
			layout.portrait
				? [
						{ x: centre, y: above },
						{ x: panel.x, y: above },
						{ x: panel.x + panel.width - width, y: above },
					]
				: [
						{ x: left, y: panel.y },
						{ x: left, y: panel.y + (panel.height - height) / 2 },
						{ x: left, y: panel.y + panel.height - height },
						{ x: right, y: panel.y },
						{ x: centre, y: above },
					]
		).map((spot) => ({ ...spot, width, height }));
		const marks = skyMarks();
		const fits = (spot: Rect) =>
			spot.x >= 4 &&
			spot.x + spot.width <= canvas.width - 4 &&
			spot.y >= stateUi.hudInset.top &&
			!marks.some((mark) => overlaps(spot, mark, 6));
		const spot = candidates.find(fits) ?? candidates[0];
		return { x: spot.x + width / 2, y: spot.y + height / 2, scale };
	});

	const fluffle = $derived(context.stateGame.fluffle);
	const swell = $derived(1 + 0.22 * Math.sin(fluffle.pop * Math.PI) + 0.1 * fluffle.glow);
</script>

{#if fluffle.show}
	<Container x={place.x} y={place.y} scale={place.scale}>
		<Rectangle
			anchor={0.5}
			width={SIZE.width}
			height={SIZE.height}
			backgroundColor={PALETTE.malam}
			backgroundAlpha={0.72 + 0.2 * fluffle.glow}
		/>
		<Text
			anchor={0.5}
			y={-SIZE.height * 0.27}
			text={FLUFFLE.toUpperCase()}
			style={{
				fontFamily: FONT,
				fontSize: 34,
				fontWeight: '700',
				fill: PALETTE.kertas,
				letterSpacing: 6,
			}}
		/>
		<Container y={SIZE.height * 0.14} scale={swell}>
			<Text
				anchor={0.5}
				text={`×${fluffle.value}`}
				style={{ fontFamily: FONT, fontSize: 84, fontWeight: '800', fill: PALETTE.kilau }}
			/>
		</Container>
	</Container>
{/if}
