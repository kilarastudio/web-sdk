<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount } from 'svelte';

	import { getContextParent } from 'pixi-svelte';

	import { marks } from '../game/marks.svelte';
	import { flourish } from '../game/motion';
	import { BOARD_SIZES, CELL, GAP, PALETTE, REELS, cellX } from '../game/constants';

	// Anticipation (style.md, Board): while a column that may bring the last pillow keeps
	// spinning, pillow feathers drift down its night-blue lane, over the spinning symbols. Each
	// feather falls at its own speed, swaying from side to side and turning with the sway; it
	// fades in at the top and out at the bottom. The feathers are the same every time (seeded),
	// pooled, and absent under reduced motion.
	const PER_LANE = 7;
	const FALL = BOARD_SIZES.height + CELL * 0.4;

	const root = new PIXI.Container();
	getContextParent().addToParent(root);
	const mask = new PIXI.Graphics()
		.rect(-GAP / 2, -GAP / 2, BOARD_SIZES.width + GAP, BOARD_SIZES.height + GAP)
		.fill(0xffffff);
	root.addChild(mask);
	root.mask = mask;

	// a small seeded generator, so the feathers are the same on every run
	let seed = 20261202;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};

	const feather = () => {
		const graphics = new PIXI.Graphics();
		// a quill and a soft vane, drawn pointing up
		graphics
			.moveTo(0, -24)
			.bezierCurveTo(13, -14, 12, 10, 0, 24)
			.bezierCurveTo(-12, 10, -13, -14, 0, -24)
			.fill(0xfffdf5)
			.stroke({ color: PALETTE.outline, width: 4, join: 'round' });
		graphics
			.moveTo(0, -16)
			.lineTo(0, 30)
			.stroke({ color: PALETTE.outline, width: 3, cap: 'round' });
		graphics.visible = false;
		return graphics;
	};

	const lanes = Array.from({ length: REELS }, () =>
		Array.from({ length: PER_LANE }, (_, index) => ({
			view: root.addChild(feather()),
			offset: (index + random() * 0.6) / PER_LANE,
			period: 1.5 + random() * 0.7,
			x: 0.2 + random() * 0.6,
			sway: 14 + random() * 14,
			swing: 2.2 + random() * 1.4,
			phase: random() * Math.PI * 2,
			size: 1.25 + random() * 0.6,
		})),
	);

	let time = $state(0);
	const active = $derived(marks.lane.some((lane) => lane > 0));
	onMount(() => () => root.destroy({ children: true }));

	// the clock runs only while a lane is lit
	$effect(() => {
		if (!active) return;
		let frame = 0;
		const start = performance.now();
		const tick = (now: number) => {
			time = (now - start) / 1000;
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	$effect(() => {
		const shown = flourish();
		lanes.forEach((feathers, reel) => {
			const lane = marks.lane[reel] * shown;
			for (const item of feathers) {
				if (lane <= 0) {
					item.view.visible = false;
					continue;
				}
				const age = (time / item.period + item.offset) % 1;
				const swing = Math.sin(time * item.swing + item.phase);
				item.view.visible = true;
				item.view.position.set(
					cellX(reel) + CELL * item.x + swing * item.sway,
					-CELL * 0.2 + FALL * age,
				);
				item.view.rotation = swing * 0.5;
				item.view.scale.set(item.size);
				item.view.alpha = lane * Math.min(1, age / 0.12, (1 - age) / 0.18);
			}
		});
	});
</script>
