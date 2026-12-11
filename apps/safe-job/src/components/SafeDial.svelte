<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { crewState } from '../game/crewState.svelte';
	import { animate, lerp, cubicOut, flourish } from '../game/motion';
	import { LADDER, LADDER_TOP, FONT, GREY } from '../game/constants';

	// Grey box: the Safecracker's ladder as a big dial beside the board, always there, with the
	// Safecracker standing at it as a loose figure (a placeholder silhouette, no box round it).
	// The dial shows the highest multiplier a Safecracker on the board carries: its ring turns one
	// notch for every step of the ladder and the number in its middle rolls with it, in step with
	// the number on the Safecracker's own plate. With no Safecracker on the board it rests at ×1,
	// dimmed, and says how far it goes. The figure has its hand on the dial: it works the dial on
	// every step, hops when a climb ends and throws its other arm up when the climb is a big one.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const layout = $derived(context.stateGameDerived.boardLayout());

	// The two arrangements, in the group's own units: side by side in the band above the board of
	// a tall screen, one above the other in the margin of a wide one.
	const ROW = { width: 620, height: 300, dial: { x: 440, y: 126, r: 116 }, feet: { x: 150, y: 292 }, tall: 262 }; // prettier-ignore
	const COLUMN = { width: 340, height: 690, dial: { x: 170, y: 196, r: 140 }, feet: { x: 150, y: 680 }, tall: 280 }; // prettier-ignore
	const shape = $derived(layout.stacked ? ROW : COLUMN);
	const fit = $derived(
		Math.min(layout.dial.width / shape.width, layout.dial.height / shape.height),
	);
	const origin = $derived({
		x: layout.dial.x + (layout.dial.width - shape.width * fit) / 2,
		y: layout.dial.y + (layout.dial.height - shape.height * fit) / 2,
	});

	// the ladder round the ring: one notch a step, one notch left empty between the top and ×1
	const NOTCH = (Math.PI * 2) / (LADDER.length + 1);
	const LABELLED = [1, 5, 10, 30, 100, 250, 1000];
	const short = (value: number) => (value >= 1000 ? `${value / 1000}K` : `${value}`);
	const indexOf = (value: number) => Math.max(0, LADDER.indexOf(value));

	// What the dial shows now is what the leading Safecracker's own plate shows (crewState.lead):
	// the same value and, while the plate's number rolls up a step, the same roll, read as the
	// dial draws. The ring is between the two notches of a roll, a little past and back like a dial
	// clicking in; a value that changes without a roll (a new spin, a Safecracker landing, the end
	// of The Job) turns the ring there in one quick turn.
	const lead = $derived(crewState.lead());
	const roll = $derived(lead.roll);
	let rest = $state(0); // in notches: the ladder index under the pointer, with no roll on
	const turn = $derived(
		roll
			? lerp(indexOf(roll.from), indexOf(roll.to), roll.progress) +
					0.12 * Math.sin(Math.PI * roll.progress) * flourish()
			: rest,
	);
	let swell = $state(0);
	let ring = $state(0); // the ring of light a finished climb sends out, 0..1
	let lit = $state(0); // 0 resting, 1 a Safecracker is on the board
	// the figure
	let breath = $state(0);
	// its hand on the dial: a twist per step
	const work = $derived(roll ? Math.sin(Math.PI * roll.progress) : 0);
	let hop = $state(0);
	let cheer = $state(0);

	const shown = $derived(lead.value);
	const next = $derived(LADDER[indexOf(shown) + 1]);
	const caption = $derived(
		crewState.safecrackers === 0 || context.stateGame.gameType !== 'freegame'
			? t('UP TO ×{top}', { top: LADDER_TOP.toLocaleString('en-US') })
			: next
				? t('NEXT ×{next}', { next: next.toLocaleString('en-US') })
				: t('TOP OF THE LADDER'),
	);

	const celebrate = async (steps: number, value: number) => {
		const big = steps >= 3 || value >= 50;
		animate(420, (p) => (ring = p)).then(() => (ring = 0));
		animate(big ? 520 : 320, (p) => (swell = Math.sin(Math.PI * p) * (big ? 0.16 : 0.09)));
		animate(big ? 900 : 0, (p) => (cheer = big ? Math.sin(Math.PI * Math.min(1, p * 1.15)) : 0));
		for (let i = 0; i < (big ? 2 : 1); i++) {
			await animate(240, (p) => (hop = Math.sin(Math.PI * p) * (big ? 26 : 14) * flourish()));
		}
		hop = 0;
	};

	// the ring at rest: on the value's notch when a roll ends, turned there when it changes without one
	let rolled = false;
	let turnId = 0;
	$effect(() => {
		const target = indexOf(shown);
		const rolling = roll !== undefined;
		untrack(() => {
			crewState.dial = shown;
			if (rolling) {
				rolled = true;
				turnId++;
				return;
			}
			if (rolled) {
				rolled = false;
				rest = target;
				return;
			}
			if (rest === target) return;
			const start = rest;
			const id = ++turnId;
			animate(260, (p) => id === turnId && (rest = lerp(start, target, cubicOut(p))));
		});
	});
	// a Safecracker the dial shows has climbed: the figure reacts
	let climbs = crewState.climbed.n;
	$effect(() => {
		const { n, steps, value } = crewState.climbed;
		if (n === climbs) return;
		climbs = n;
		untrack(() => celebrate(steps, value));
	});
	let litId = 0;
	$effect(() => {
		const target = crewState.safecrackers > 0 ? 1 : 0;
		// `lit` is read untracked: tracked, every frame of the fade would start another fade
		untrack(() => {
			const start = lit;
			const id = ++litId;
			if (start !== target)
				animate(240, (p) => id === litId && (lit = lerp(start, target, p)), { timeScaled: false });
		});
	});

	// the figure breathes, so it is never a still picture
	onMount(() => {
		let frame = 0;
		const tick = (now: number) => {
			breath = Math.sin(now / 900) * flourish();
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	const numberStyle = (value: number, r: number) => ({
		fontFamily: FONT,
		fontSize: r * (value >= 1000 ? 0.4 : value >= 100 ? 0.5 : 0.62),
		fontWeight: '800' as const,
		fill: GREY.text,
	});
	const progress = $derived(roll?.progress ?? 1);
	const rolling = $derived(roll !== undefined);
	const from = $derived(roll?.from ?? 1);
	const fromStyle = $derived(numberStyle(from, shape.dial.r * 0.52));
	const shownStyle = $derived(numberStyle(shown, shape.dial.r * 0.52));
	const clamp = (value: number) => Math.min(1, Math.max(0, value));

	// the figure's hand rests on the dial's rim, on the side the figure stands on
	const hand = $derived.by(() => {
		const { dial, feet } = shape;
		const angle = Math.atan2(feet.y - shape.tall * 0.72 - dial.y, feet.x - dial.x);
		const twist = angle + work * 0.5;
		return {
			x: dial.x + Math.cos(twist) * dial.r * 0.86 - feet.x,
			y: dial.y + Math.sin(twist) * dial.r * 0.86 - feet.y,
		};
	});
</script>

<Container x={origin.x} y={origin.y} scale={fit}>
	<!-- the Safecracker: feet on the ground, hand on the dial -->
	<Container x={shape.feet.x} y={shape.feet.y}>
		<Graphics
			draw={(graphics) => graphics.ellipse(0, 0, 92, 13).fill({ color: 0x000000, alpha: 0.45 })}
		/>
		<Container y={-hop} scale={{ x: 1, y: 1 + breath * 0.012 }} rotation={work * 0.03}>
			<Graphics
				draw={(graphics) => {
					const h = shape.tall;
					// legs, body, head: one flat shade, a lighter band for the eyes
					graphics.roundRect(-46, -h * 0.4, 36, h * 0.4, 8).roundRect(10, -h * 0.4, 36, h * 0.4, 8); // prettier-ignore
					graphics.fill(GREY.figure);
					graphics.poly([-62, -h * 0.76, 62, -h * 0.76, 46, -h * 0.36, -46, -h * 0.36]).fill(GREY.figure); // prettier-ignore
					graphics.circle(0, -h * 0.88, h * 0.115).fill(GREY.figure);
					graphics.rect(-h * 0.1, -h * 0.905, h * 0.2, h * 0.04).fill(GREY.steel);
					// the cap's peak, towards the dial
					graphics.roundRect(-h * 0.13, -h * 1.0, h * 0.32, h * 0.045, 4).fill(GREY.steelDark);
				}}
			/>
			<!-- the other arm: at its side, thrown up when a climb is a big one -->
			<Graphics
				draw={(graphics) => {
					const h = shape.tall;
					const shoulder = { x: -54, y: -h * 0.72 };
					const angle = lerp(Math.PI * 0.42, -Math.PI * 0.62, cheer);
					const reach = h * 0.34;
					graphics.moveTo(shoulder.x, shoulder.y);
					graphics.lineTo(shoulder.x - Math.cos(angle) * reach * 0.5, shoulder.y + Math.sin(angle) * reach); // prettier-ignore
					graphics.stroke({ color: GREY.figure, width: 26, cap: 'round' });
				}}
			/>
			<!-- the arm that works the dial -->
			<Graphics
				draw={(graphics) => {
					const shoulder = { x: 50, y: -shape.tall * 0.72 };
					graphics.moveTo(shoulder.x, shoulder.y).lineTo(hand.x, hand.y + hop);
					graphics.stroke({ color: GREY.figure, width: 24, cap: 'round' });
					graphics.circle(hand.x, hand.y + hop, 17).fill(GREY.steel);
				}}
			/>
		</Container>
		<Text
			anchor={{ x: 0.5, y: 0 }}
			y={-shape.tall * 0.66}
			text="SAFECRACKER"
			style={{ fontFamily: FONT, fontSize: 17, fontWeight: '700', fill: GREY.text }}
		/>
	</Container>

	<!-- the dial -->
	<Container x={shape.dial.x} y={shape.dial.y} scale={1 + swell} alpha={0.55 + 0.45 * lit}>
		{#if ring > 0}
			<Graphics
				alpha={1 - ring}
				scale={1 + ring * 0.3}
				draw={(graphics) => {
					graphics.circle(0, 0, shape.dial.r).stroke({ color: GREY.text, width: 8 });
				}}
			/>
		{/if}
		<Graphics
			draw={(graphics) => {
				const r = shape.dial.r;
				graphics.circle(0, 0, r).fill(GREY.cell).stroke({ color: GREY.muted, width: 5 });
			}}
		/>
		<!-- the ring with the ladder on it: it turns, the pointer stays -->
		<Container rotation={-turn * NOTCH}>
			<Graphics
				draw={(graphics) => {
					const r = shape.dial.r;
					LADDER.forEach((value, index) => {
						const angle = index * NOTCH - Math.PI / 2;
						const long = LABELLED.includes(value);
						graphics.moveTo(Math.cos(angle) * r * (long ? 0.84 : 0.88), Math.sin(angle) * r * (long ? 0.84 : 0.88)); // prettier-ignore
						graphics.lineTo(Math.cos(angle) * r * 0.96, Math.sin(angle) * r * 0.96);
						graphics.stroke({ color: GREY.text, width: long ? 5 : 3 });
					});
				}}
			/>
			{#each LADDER as value, index}
				{#if LABELLED.includes(value)}
					{@const angle = index * NOTCH - Math.PI / 2}
					<Text
						anchor={0.5}
						x={Math.cos(angle) * shape.dial.r * 0.69}
						y={Math.sin(angle) * shape.dial.r * 0.69}
						rotation={index * NOTCH}
						text={short(value)}
						style={{
							fontFamily: FONT,
							fontSize: shape.dial.r * 0.17,
							fontWeight: '700',
							fill: GREY.muted,
						}}
					/>
				{/if}
			{/each}
		</Container>
		<!-- the pointer -->
		<Graphics
			draw={(graphics) => {
				const r = shape.dial.r;
				graphics.poly([-13, -r - 16, 13, -r - 16, 0, -r + 8]).fill(GREY.text);
			}}
		/>
		<!-- the middle: the multiplier, rolling from one ladder value to the next -->
		<Graphics
			draw={(graphics) => {
				const r = shape.dial.r * 0.52;
				graphics.circle(0, 0, r).fill(GREY.textDark).stroke({ color: GREY.text, width: 4 });
			}}
		/>
		<!-- the numbers move in containers: a text whose own props change every frame is drawn
		     again every frame (pixi-svelte sets all of a Text's props when one changes) -->
		{#if rolling && progress < 1}
			<Container y={-shape.dial.r * 0.3 * progress} alpha={1 - clamp(progress / 0.6)}>
				<Text anchor={0.5} text={`×${from}`} style={fromStyle} />
			</Container>
		{/if}
		<Container y={shape.dial.r * 0.3 * (1 - progress)} alpha={clamp((progress - 0.4) / 0.6)}>
			<Text anchor={0.5} text={`×${shown.toLocaleString('en-US')}`} style={shownStyle} />
		</Container>
	</Container>
	<Text
		anchor={{ x: 0.5, y: 0 }}
		x={shape.dial.x}
		y={layout.stacked ? shape.dial.y + shape.dial.r + 12 : shape.dial.y - shape.dial.r - 54}
		text={caption}
		style={{ fontFamily: FONT, fontSize: 24, fontWeight: '700', fill: GREY.muted }}
	/>
</Container>
