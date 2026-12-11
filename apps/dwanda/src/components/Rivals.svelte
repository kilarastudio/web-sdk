<script lang="ts" module>
	export type EmitterEventRivals = {
		type: 'rivalsUpdate';
		phoenix: number;
		dragon: number;
		// the Clash cells: they are part of both sides' numbers
		shared: number;
		gainedPhoenix: number;
		gainedDragon: number;
		clash: boolean;
	};
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Container, Graphics, Text, type GraphicsProps } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { FONT, GREY, SIDE_COLOR, SIDE_SHADE, SIDE_NAME, type Side } from '../game/constants';

	type Pen = Parameters<GraphicsProps['draw']>[0];

	// Grey box: the two sides, as flat stand-in shapes loose in the world, the phoenix on the
	// board's left and the dragon on its right, each facing the board. They breathe while nothing
	// happens; a side that takes cells lunges at the board and shows how many it took, and both
	// strike when a Clash cell is made or doubles. Under each is how many cells show its side's
	// colour: its own cells plus the Clash cells, which carry both colours and count for both. A
	// small line under it says how many of those are Clash cells.
	// On an upright phone they stand above the board's two top corners, so the board keeps its size.
	const context = getContext();

	const SIDES: Side[] = ['phoenix', 'dragon'];
	const LUNGE = 420;

	let time = $state(0);
	const held = $state({ phoenix: 0, dragon: 0, shared: 0 });
	const gained = $state({ phoenix: 0, dragon: 0 });
	// when each side last lunged (ms on `time`), and how hard
	const lunge = $state({ phoenix: -9999, dragon: -9999 });
	const force = $state({ phoenix: 0, dragon: 0 });

	onMount(() => {
		let frame = 0;
		let last = performance.now();
		const tick = (now: number) => {
			time += (now - last) * stateBetDerived.timeScale();
			last = now;
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);

		return () => cancelAnimationFrame(frame);
	});

	const strike = (side: Side, cells: number, hard: boolean) => {
		gained[side] = cells;
		lunge[side] = time;
		force[side] = hard ? 1 : Math.min(1, 0.45 + cells * 0.06);
	};

	context.eventEmitter.subscribeOnMount({
		rivalsUpdate: (emitterEvent) => {
			held.phoenix = emitterEvent.phoenix;
			held.dragon = emitterEvent.dragon;
			held.shared = emitterEvent.shared;
			if (emitterEvent.gainedPhoenix || emitterEvent.clash)
				strike('phoenix', emitterEvent.gainedPhoenix, emitterEvent.clash);
			if (emitterEvent.gainedDragon || emitterEvent.clash)
				strike('dragon', emitterEvent.gainedDragon, emitterEvent.clash);
		},
	});

	// where each stands, and how large: beside the board where the screen is wide, above its top
	// corners where it is upright, as large as the room there allows
	const TOP = 165;
	const BOTTOM = 215;
	const places = $derived.by(() => {
		const board = context.stateGameDerived.boardLayout();
		const main = context.stateLayoutDerived.mainLayout();
		const canvas = context.stateLayoutDerived.canvasSizes();
		if (context.stateLayoutDerived.layoutType() === 'portrait') {
			// the room between the top bar and the line of the counter and the win above the board
			const seenTop = main.height / 2 - canvas.height / main.scale / 2 + 44;
			const floor = board.y - board.height / 2 - 64;
			const scale = Math.max(0.35, Math.min(1, (floor - seenTop) / (TOP + BOTTOM)));
			const y = floor - BOTTOM * scale;

			return {
				scale,
				phoenix: { x: board.x - board.width * 0.27, y },
				dragon: { x: board.x + board.width * 0.27, y },
			};
		}
		const margin = (main.width - board.width) / 2;
		const scale = Math.min(1, margin / 300);

		return {
			scale,
			phoenix: { x: margin / 2, y: board.y - 10 },
			dragon: { x: main.width - margin / 2, y: board.y - 10 },
		};
	});

	const pose = (side: Side) => {
		const toward = side === 'phoenix' ? 1 : -1;
		const phase = side === 'phoenix' ? 0 : 1.7;
		const since = time - lunge[side];
		const along = since >= 0 && since < LUNGE ? since / LUNGE : 1;
		// out fast, back slower
		const reach = along < 0.3 ? along / 0.3 : 1 - (along - 0.3) / 0.7;
		const push = reach * force[side];

		return {
			x: toward * push * 46,
			y: Math.sin(time / 900 + phase) * 7 - push * 10,
			scale: 1 + push * 0.16 + Math.sin(time / 900 + phase) * 0.012,
			rotation: toward * (Math.sin(time / 1300 + phase) * 0.03 + push * 0.1),
			// the cells just taken rise from the figure and fade
			gain: since >= 0 && since < 1100 ? since / 1100 : 1,
		};
	};

	// The phoenix, facing right: tail feathers, a raised wing, body, head with a crest and a beak.
	const drawPhoenix = (graphics: Pen) => {
		const main = SIDE_COLOR.phoenix;
		const shade = SIDE_SHADE.phoenix;
		graphics.poly([-20, 70, -95, 165, -50, 95]).fill(shade);
		graphics.poly([-5, 80, -45, 165, -15, 100]).fill(main);
		graphics.poly([10, 85, 5, 165, 30, 95]).fill(shade);
		graphics
			.poly([-10, -5, -125, -150, -92, -70, -138, -62, -100, -12, -128, 22, -30, 42])
			.fill(shade);
		graphics.ellipse(5, 25, 52, 74).fill(main);
		graphics.poly([20, -30, 38, -80, 62, -58, 48, -10]).fill(main);
		graphics.circle(52, -86, 30).fill(main);
		graphics.poly([34, -110, 22, -150, 48, -116]).fill(shade);
		graphics.poly([50, -114, 52, -158, 66, -112]).fill(shade);
		graphics.poly([76, -98, 122, -84, 78, -72]).fill(0xffd27a);
		graphics.circle(60, -92, 5).fill(GREY.textDark);
	};

	// The dragon, facing left: a coiled body and tail, a spread wing, a horned head.
	const drawDragon = (graphics: Pen) => {
		const main = SIDE_COLOR.dragon;
		const shade = SIDE_SHADE.dragon;
		graphics.poly([10, -15, 122, -150, 104, -62, 138, -44, 98, 4, 128, 36, 32, 46]).fill(shade);
		graphics
			.moveTo(-40, -70)
			.bezierCurveTo(40, -60, 50, 30, -10, 60)
			.bezierCurveTo(-60, 85, -40, 140, 40, 135)
			.stroke({ width: 54, color: main, cap: 'round', join: 'round' });
		graphics.poly([30, 112, 118, 150, 34, 158]).fill(main);
		graphics.poly([-18, -128, -112, -100, -122, -78, -36, -56, 12, -86]).fill(main);
		graphics.poly([-10, -122, 34, -164, 10, -108]).fill(shade);
		graphics.poly([8, -104, 60, -128, 22, -88]).fill(shade);
		graphics.poly([-112, -80, -92, -62, -78, -74]).fill(0xe8f6fa);
		graphics.circle(-52, -98, 6).fill(GREY.textDark);
	};

	const draws = { phoenix: drawPhoenix, dragon: drawDragon };
</script>

{#each SIDES as side}
	{@const place = places[side]}
	{@const now = pose(side)}
	<Container x={place.x} y={place.y} scale={places.scale}>
		<Container x={now.x} y={now.y} scale={now.scale} rotation={now.rotation}>
			<Graphics draw={draws[side]} />
		</Container>
		<Text
			anchor={{ x: 0.5, y: 0 }}
			y={held.shared > 0 ? 160 : 172}
			text={held[side] > 0 ? `${SIDE_NAME[side]} ${held[side]}` : SIDE_NAME[side]}
			style={{ fontFamily: FONT, fontSize: 34, fontWeight: '800', fill: SIDE_COLOR[side] }}
		/>
		{#if held.shared > 0}
			<Text
				anchor={{ x: 0.5, y: 0 }}
				y={197}
				text={`${held[side] - held.shared} OWN + ${held.shared} CLASH`}
				style={{ fontFamily: FONT, fontSize: 20, fontWeight: '700', fill: GREY.text }}
			/>
		{/if}
		{#if now.gain < 1 && gained[side] > 0}
			<Text
				anchor={0.5}
				y={-150 - now.gain * 50}
				alpha={1 - now.gain}
				text={`+${gained[side]}`}
				style={{
					fontFamily: FONT,
					fontSize: 64,
					fontWeight: '800',
					fill: GREY.text,
					stroke: { color: GREY.textDark, width: 8 },
				}}
			/>
		{/if}
	</Container>
{/each}
