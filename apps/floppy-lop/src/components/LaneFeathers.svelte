<script lang="ts">
	import * as PIXI from 'pixi.js';

	import { addLayer } from '../game/layer';
	import { marks } from '../game/marks.svelte';
	import { breeze } from '../game/breeze.svelte';
	import { flourish, onFrame } from '../game/motion';
	import { fluffGraphic } from '../game/feather';
	import { sceneTexture } from '../game/scene.svelte';
	import { BOARD_SIZES, CELL, GAP, REELS, cellX } from '../game/constants';

	// Anticipation (style.md, Board): while a column that may bring the last pillow keeps
	// spinning, pillow feathers drift down its night-blue lane, over the spinning symbols. Each
	// feather falls at its own speed, swaying from side to side and turning with the sway; it
	// fades in at the top and out at the bottom. The feathers are the same every time (seeded),
	// pooled, and absent under reduced motion. They are the painted feathers of the big win
	// (static/assets/bg/feather-N.webp; until 2026-12-08 tufts drawn by code, "white dots" to a
	// blind reviewer), turning over as they fall; a tuft stands in where a picture is missing.
	const PER_LANE = 6;
	// board units per pixel of a feather's picture (192 px) at size 1
	const FEATHER = 0.3;
	const FALL = BOARD_SIZES.height + CELL * 0.4;

	const root = addLayer(new PIXI.Container());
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

	let drawn = 0;
	const feather = (index: number) => {
		const texture = sceneTexture(`feather-${(index + drawn++) % 4}`);
		if (!texture) return { view: root.addChild(fluffGraphic()), k: 1, painted: false };
		const sprite = new PIXI.Sprite(texture);
		sprite.anchor.set(0.5);
		sprite.visible = false;
		return { view: root.addChild(sprite), k: FEATHER, painted: true };
	};
	const lanes = Array.from({ length: REELS }, () =>
		Array.from({ length: PER_LANE }, (_, index) => ({
			...feather(index),
			offset: (index + random() * 0.6) / PER_LANE,
			period: 1.5 + random() * 0.7,
			x: 0.2 + random() * 0.6,
			sway: 14 + random() * 14,
			swing: 2.2 + random() * 1.4,
			phase: random() * Math.PI * 2,
			size: 1.25 + random() * 0.6,
		})),
	);

	const active = $derived(marks.lane.some((lane) => lane > 0));

	const hideAll = () => {
		for (let reel = 0; reel < REELS; reel++) {
			for (const item of lanes[reel]) item.view.visible = false;
		}
	};

	// the clock runs only while a lane is lit, directly on the unified ticker (zero Svelte churn)
	$effect(() => {
		if (!active) {
			hideAll();
			return;
		}
		const start = performance.now();
		return onFrame((now) => {
			if (root.destroyed) return;
			const time = (now - start) / 1000;
			const shown = flourish();
			const wind = breeze.level * 16;
			for (let reel = 0; reel < REELS; reel++) {
				const lane = marks.lane[reel] * shown;
				const feathers = lanes[reel];
				const baseX = cellX(reel);
				for (let i = 0; i < feathers.length; i++) {
					const item = feathers[i];
					if (lane <= 0) {
						item.view.visible = false;
						continue;
					}
					const age = (time / item.period + item.offset) % 1;
					const swing = Math.sin(time * item.swing + item.phase);
					item.view.visible = true;
					item.view.position.set(
						baseX + CELL * item.x + swing * item.sway + wind,
						-CELL * 0.2 + FALL * age,
					);
					item.view.rotation = swing * 0.5 + (item.painted ? item.phase : 0);
					const turned = item.painted ? Math.cos(time * 2.3 + item.phase) : 1;
					item.view.scale.set(
						item.size * item.k * (turned < 0 ? -1 : 1) * Math.max(0.3, Math.abs(turned)),
						item.size * item.k,
					);
					item.view.alpha = lane * Math.min(1, age / 0.12, (1 - age) / 0.18);
				}
			}
		});
	});
</script>
