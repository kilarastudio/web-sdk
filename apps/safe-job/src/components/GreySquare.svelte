<script lang="ts">
	import { Container, Graphics, Rectangle, Text } from 'pixi-svelte';

	import type { SymbolName } from '../game/types';
	import { SYMBOL_SIZE, SYMBOL_LOOK, FONT, GREY, isCrew } from '../game/constants';

	// Grey box: one cell's square, drawn the same on the reels and in the crew layer. A crew
	// member stands for a portrait: its letter where the face will be, its multiplier on a plate
	// along the bottom (the Muscle multiplies by 1 and has none). The Safecracker also carries a dial. A sticky one has a lit frame.
	type Props = {
		name: SymbolName;
		multiplier?: number;
		// the plate's number on its way from one value to the next (progress 0..1)
		roll?: { from: number; to: number; progress: number };
		// the dial's turn, in radians
		dial?: number;
		// how lit the sticky frame is, 0..1
		glow?: number;
		marked?: boolean;
	};

	const props: Props = $props();
	const look = $derived(SYMBOL_LOOK[props.name]);
	const crew = $derived(isCrew(props.name));
	const BOX = SYMBOL_SIZE * 0.88;
	const PLATE = SYMBOL_SIZE * 0.34;
	const plateY = BOX / 2 - PLATE / 2;
	const ROLL = SYMBOL_SIZE * 0.16;
	const clamp = (value: number) => Math.min(1, Math.max(0, value));
	const fontSize = $derived(
		SYMBOL_SIZE * (look.label.length > 4 ? 0.22 : look.label.length > 2 ? 0.28 : 0.34),
	);
	const numberStyle = (value: number) => ({
		fontFamily: FONT,
		fontSize: SYMBOL_SIZE * (value >= 1000 ? 0.2 : 0.25),
		fontWeight: '800' as const,
		fill: GREY.text,
	});
	const glow = $derived(props.glow ?? 0);
	const progress = $derived(props.roll?.progress ?? 1);
	const shown = $derived(props.roll?.to ?? props.multiplier ?? 1);
	const rolling = $derived(props.roll !== undefined);
	const from = $derived(props.roll?.from ?? 1);
	const fromStyle = $derived(numberStyle(from));
	const shownStyle = $derived(numberStyle(shown));
</script>

<Container>
	<!-- the lit frame of a sticky crew member: the whole cell, around the square -->
	<Rectangle
		anchor={0.5}
		width={SYMBOL_SIZE - 2}
		height={SYMBOL_SIZE - 2}
		backgroundColor={GREY.text}
		alpha={glow}
		scale={1.18 - 0.18 * glow}
	/>
	<!-- a sticky square draws in a little, so its lit frame is a clear band around it -->
	<Container scale={1 - 0.11 * glow}>
		<Rectangle
			anchor={0.5}
			width={BOX}
			height={BOX}
			backgroundColor={look.fill}
			borderColor={props.marked ? GREY.text : glow > 0 ? GREY.textDark : (look.edge ?? GREY.board)}
			borderWidth={props.marked ? 7 : glow > 0 ? 3 : look.edge ? 3 : 1}
		/>
		{#if props.marked && look.fill === GREY.crew}
			<!-- a white square cannot show a white edge: a win on a crew member is marked dark -->
			<Rectangle
				anchor={0.5}
				width={BOX - 14}
				height={BOX - 14}
				backgroundAlpha={0}
				borderColor={GREY.textDark}
				borderWidth={4}
			/>
		{/if}
		{#if crew}
			<Text
				anchor={0.5}
				y={props.name === 'WM' ? 0 : -PLATE / 2}
				text={look.label}
				style={{
					fontFamily: FONT,
					fontSize: SYMBOL_SIZE * 0.36,
					fontWeight: '800',
					fill: look.text,
				}}
			/>
			{#if props.name === 'WC'}
				<Container x={BOX / 2 - SYMBOL_SIZE * 0.18} y={-BOX / 2 + SYMBOL_SIZE * 0.18}>
					<Graphics
						rotation={props.dial ?? 0}
						draw={(graphics) => {
							const r = SYMBOL_SIZE * 0.12;
							graphics.circle(0, 0, r).stroke({ color: GREY.textDark, width: 3 });
							graphics.moveTo(0, 0).lineTo(0, -r).stroke({ color: GREY.textDark, width: 4 });
						}}
					/>
				</Container>
			{/if}
			{#if props.name !== 'WM'}
				<Rectangle
					anchor={0.5}
					y={plateY}
					width={BOX - 6}
					height={PLATE - 3}
					backgroundColor={GREY.textDark}
				/>
				<!-- the numbers move in containers: a text whose own props change every frame is drawn
				     again every frame (pixi-svelte sets all of a Text's props when one changes) -->
				{#if rolling && progress < 1}
					<Container y={plateY - ROLL * progress} alpha={1 - clamp(progress / 0.6)}>
						<Text anchor={0.5} text={`×${from}`} style={fromStyle} />
					</Container>
				{/if}
				<Container y={plateY + ROLL * (1 - progress)} alpha={clamp((progress - 0.4) / 0.6)}>
					<Text anchor={0.5} text={`×${shown}`} style={shownStyle} />
				</Container>
			{/if}
		{:else}
			<Text
				anchor={0.5}
				text={look.label}
				style={{ fontFamily: FONT, fontSize, fontWeight: '800', fill: look.text }}
			/>
		{/if}
	</Container>
</Container>
