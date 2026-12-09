<script lang="ts">
	import * as PIXI from 'pixi.js';

	import { getContext } from '../game/context';
	import { addLayer, destroyTree } from '../game/layer';
	import { PALETTE } from '../game/constants';
	import { gameLabel } from '../game/lettering';
	import { clamp01, cubicOut, sineInOut } from '../game/motion';

	// Fluffle, shown (game/rabbits.svelte.ts, setNumbers): a gold x2 pops up over the rabbit that
	// has just come, then flies in an arc to a sleeper's number, which changes as it lands. One
	// label for each sleeper, in the game's own letters. The first quarter is the pop (it comes
	// up out of the newcomer and swells), the rest the flight (it gathers speed, slows in and
	// shrinks into the number).
	const context = getContext();
	const SIZE = 116;
	const POP = 0.26;
	// board units: how far it comes up over the newcomer, and how high the flight's arc stands
	// over the straight way
	const RISE = 70;
	const ARC = 150;

	const layer = addLayer(new PIXI.Container());
	const labels = new Map<number, ReturnType<typeof gameLabel>>();

	$effect(() => {
		const tokens = context.stateGame.doubles;
		const live = new Set(tokens.map((token) => token.id));
		for (const [id, label] of labels) {
			if (live.has(id)) continue;
			layer.removeChild(label.view);
			destroyTree(label.view);
			labels.delete(id);
		}
		for (const token of tokens) {
			let label = labels.get(token.id);
			if (!label) {
				label = gameLabel(SIZE);
				label.set('×2');
				label.view.tint = PALETTE.kilau;
				layer.addChild(label.view);
				labels.set(token.id, label);
				// over every rabbit, also the ones that came after this layer was made
				layer.parent?.addChild(layer);
			}
			const { from, to, progress } = token;
			const up = cubicOut(clamp01(progress / POP));
			const fly = sineInOut(clamp01((progress - POP) / (1 - POP)));
			const start = { x: from.x, y: from.y - RISE * up };
			label.view.position.set(
				start.x + (to.x - start.x) * fly,
				start.y + (to.y - start.y) * fly - ARC * Math.sin(fly * Math.PI),
			);
			label.view.scale.set((0.4 + 0.75 * up) * (1 - 0.35 * fly));
			label.view.alpha = clamp01(progress / 0.08) * (1 - clamp01((progress - 0.93) / 0.07));
		}
	});
</script>
