<script lang="ts" module>
	export type EmitterEventWinLines =
		| { type: 'winLineShow'; lineIndex: number; kind: number; parts: string[] }
		| { type: 'winLineHide' };
</script>

<script lang="ts">
	import { Container, Graphics, Rectangle, Text } from 'pixi-svelte';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
	import config from '../game/config';
	import { SYMBOL_SIZE, BOARD_SIZES, FONT, GREY } from '../game/constants';

	// Grey box: the line being paid is drawn through the board, solid over the symbols that pay
	// and thin over the rest, with what it pays in words: on a tab under the board on a tall
	// screen, as lines in the margin right of the board on a wide one.
	const context = getContext();
	const LINES = config.paylines as Record<string, number[]>;

	let line = $state<{ rows: number[]; kind: number; parts: string[]; lineIndex: number }>();
	const layout = $derived(context.stateGameDerived.boardLayout());

	context.eventEmitter.subscribeOnMount({
		winLineShow: ({ lineIndex, kind, parts }) => {
			line = { rows: LINES[String(lineIndex)] ?? [], kind, parts, lineIndex };
		},
		winLineHide: () => (line = undefined),
	});

	const point = (reel: number, row: number) => ({
		x: (reel + 0.5) * SYMBOL_SIZE,
		y: (row + 0.5) * SYMBOL_SIZE,
	});
</script>

{#if line}
	{@const shown = line}
	<BoardContainer>
		<Graphics
			draw={(graphics) => {
				const points = shown.rows.map((row, reel) => point(reel, row));
				graphics.moveTo(points[0].x, points[0].y);
				points.slice(1).forEach((p, index) => {
					graphics.lineTo(p.x, p.y);
					graphics.stroke({ color: GREY.text, width: index + 1 < shown.kind ? 8 : 3, alpha: 0.9 });
					graphics.moveTo(p.x, p.y);
				});
				points.slice(0, shown.kind).forEach((p) => graphics.circle(p.x, p.y, 9).fill(GREY.text));
			}}
		/>
		{#if layout.stacked}
			<Container x={BOARD_SIZES.width / 2} y={BOARD_SIZES.height + 18}>
				<Rectangle
					anchor={{ x: 0.5, y: 0 }}
					width={BOARD_SIZES.width * 0.9}
					height={46}
					backgroundColor={GREY.text}
				/>
				<Text
					anchor={{ x: 0.5, y: 0.5 }}
					y={23}
					text={shown.parts.join('   ')}
					style={{ fontFamily: FONT, fontSize: 26, fontWeight: '700', fill: GREY.textDark }}
				/>
			</Container>
		{/if}
	</BoardContainer>
{/if}
{#if line && !layout.stacked}
	<Text
		x={layout.notes.x}
		y={layout.centre.y}
		scale={layout.scale}
		anchor={{ x: 0, y: 0.5 }}
		text={line.parts.join('\n')}
		style={{ fontFamily: FONT, fontSize: 30, fontWeight: '700', fill: GREY.text, lineHeight: 40 }}
	/>
{/if}
