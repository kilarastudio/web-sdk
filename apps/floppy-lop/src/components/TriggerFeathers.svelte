<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { getContextParent } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { WIN_POP_MS } from '../game/board.svelte';
	import { featherGraphic } from '../game/feather';
	import { clamp01, cubicOut, flourish, sineInOut } from '../game/motion';
	import { BOARD_SIZES, CELL, cellX, cellY } from '../game/constants';

	// The pillows' trigger (docs/animation-brief.md): on the third pat, five feathers leave each
	// pillow, fly in an arc to the middle of the board and sink there, fading. Each feather is one
	// curve: out of the pillow fast, slowing as it arrives, and the sinking starts before the flight
	// has ended, so nothing stops in between. Seeded (the same every time), pooled, and absent
	// under reduced motion. The pats themselves are the pillow's rig (`trigger`).
	const PER_PILLOW = 5;
	const MAX_PILLOWS = 6;
	// shares of the trigger's length: the feathers leave, have arrived, and are gone
	const LEAVE = 0.65 / 1.4;
	const ARRIVE = 1.08 / 1.4;
	const SINK = 110;

	const context = getContext();
	const root = new PIXI.Container();
	getContextParent().addToParent(root);
	onMount(() => () => root.destroy({ children: true }));

	let seed = 20261203;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	const pool = Array.from({ length: PER_PILLOW * MAX_PILLOWS }, (_, index) => ({
		view: root.addChild(featherGraphic()),
		// a little after one another out of the same pillow
		late: (index % PER_PILLOW) * 0.035 + random() * 0.02,
		// where in the middle it ends, how high its arc is and to which side it bows
		aim: { x: (random() - 0.5) * CELL * 2.4, y: (random() - 0.5) * CELL * 1.1 },
		arc: CELL * (0.5 + random() * 0.7),
		bow: (random() - 0.5) * CELL * 0.9,
		sway: 10 + random() * 12,
		swing: 5 + random() * 3,
		phase: random() * Math.PI * 2,
		turn: (random() - 0.5) * 2.4,
		size: 1.5 + random() * 0.6,
	}));

	const centre = { x: BOARD_SIZES.width / 2, y: BOARD_SIZES.height / 2 };
	let pillows: { x: number; y: number }[] = [];

	// a trigger has begun: its pillows, at most six
	$effect(() => {
		void context.stateGame.win.act;
		untrack(() => {
			const { pop, acts } = context.stateGame.win;
			pillows = pop
				? acts
						.filter((act) => act.name === 'S')
						.slice(0, MAX_PILLOWS)
						.map((act) => ({ x: cellX(act.reel) + CELL / 2, y: cellY(act.row) + CELL / 2 }))
				: [];
		});
	});

	$effect(() => {
		const { pulse, pop, span } = context.stateGame.win;
		const on = pop && pulse > 0 && flourish() > 0 && span === WIN_POP_MS;
		pool.forEach((item, index) => {
			const from = pillows[Math.floor(index / PER_PILLOW)];
			const start = LEAVE + item.late;
			if (!on || !from || pulse < start) {
				item.view.visible = false;
				return;
			}
			const flight = cubicOut(clamp01((pulse - start) / (ARRIVE - start)));
			const life = clamp01((pulse - start) / (1 - start));
			const to = { x: centre.x + item.aim.x, y: centre.y + item.aim.y };
			// a quadratic arc from the pillow to its place in the middle, bowed up and to a side
			const mid = {
				x: (from.x + to.x) / 2 + item.bow,
				y: Math.min(from.y, to.y) - item.arc,
			};
			const a = (1 - flight) * (1 - flight);
			const b = 2 * (1 - flight) * flight;
			const c = flight * flight;
			const swing = Math.sin(life * item.swing + item.phase);
			// sinking gathers slowly from the second half of the flight on
			const sink = SINK * sineInOut(clamp01((life - 0.35) / 0.65));
			item.view.visible = true;
			item.view.position.set(
				a * from.x + b * mid.x + c * to.x + swing * item.sway * flight,
				a * from.y + b * mid.y + c * to.y + sink,
			);
			item.view.rotation = item.turn * (1 - flight) + swing * 0.45;
			item.view.scale.set(item.size * (0.45 + 0.55 * clamp01(life / 0.12)));
			item.view.alpha = Math.min(1, life / 0.06, (1 - life) / 0.3);
		});
	});
</script>
