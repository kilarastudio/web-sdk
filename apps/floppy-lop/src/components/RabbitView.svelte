<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { untrack } from 'svelte';

	import { getContextParent } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { art } from '../game/art.svelte';
	import { createRig, flopSheet, RIG_CELL, type Rig } from '../game/rig.svelte';
	import { CELL, GAP, cellX, cellY } from '../game/constants';
	import { RABBIT_GROW } from '../game/rabbits.svelte';
	import type { Rabbit, RabbitPose } from '../game/stateGame.svelte';

	// One rabbit. Inside a pose it is a rig (sitting, or lying): breathing, blinking, ears, landing,
	// settling, sleeping. The change from sitting to lying is the flop sheet: 30 drawn frames a
	// second, shown in place of the rigs. A rabbit over three cells (Big Flop) is the lying rabbit
	// enlarged (user, 2026-12-02). Everything is centred on the cells the rabbit covers, its feet
	// on the bottom of its row. The art lies with the head on the right; a rabbit that fell to the
	// left is mirrored.
	const { rabbit }: { rabbit: Rabbit } = $props();

	const RIG_OF: Record<RabbitPose, string> = {
		land: 'rabbit_sit',
		flop: 'rabbit_lie',
		bigflop: 'rabbit_lie',
	};
	// the still shown if a rig's files failed to load
	const STILL_OF: Record<RabbitPose, string> = {
		land: 'rabbit/land',
		flop: 'rabbit/flop',
		bigflop: 'rabbit/flop',
	};
	const SCALE = CELL / RIG_CELL;
	// The lying drawing is smaller on its canvas than the sitting one, and a wild should fill its
	// cells: it is shown this much larger, about its feet (game/rabbits.svelte.ts reads these too).
	const GROW = RABBIT_GROW;

	const root = new PIXI.Container();
	getContextParent().addToParent(root);
	// where the sheet's strip is held while it grows into a Big Flop, from the strip's middle
	const sheetAnchor = (strip: number) => {
		const k = GROW.bigflop / GROW.flop;
		const wide = 3 * CELL + 2 * GAP;
		return (wide / 2 - (strip / 2) * k) / (1 - k) - strip / 2;
	};
	const sheet = new PIXI.Sprite();
	sheet.anchor.set(0.5, 1);
	sheet.visible = false;
	root.addChild(sheet);

	const rigs: Partial<Record<RabbitPose, Rig | null>> = {};
	const rigFor = (pose: RabbitPose) => {
		if (rigs[pose] === undefined) {
			const rig = createRig(RIG_OF[pose]) ?? null;
			if (rig) {
				rig.scale.set(SCALE * GROW[pose]);
				rig.visible = false;
				root.addChild(rig);
			}
			rigs[pose] = rig;
		}
		return rigs[pose];
	};

	// where it is
	$effect(() => {
		const reels = rabbit.cells.map((cell) => cell.reel);
		const left = Math.min(...reels);
		const span = reels.length * CELL + (reels.length - 1) * GAP;
		root.position.set(
			cellX(left) + span / 2 + rabbit.dx,
			cellY(rabbit.cells[0].row) + CELL + rabbit.dy,
		);
		root.scale.set(rabbit.flip, 1);
		root.alpha = rabbit.alpha;
	});

	// what shows: a frame of the flop sheet, or the rig of its pose
	$effect(() => {
		const { frame, pose, grow } = rabbit;
		const flop = flopSheet();
		const rig = untrack(() => rigFor(pose));
		const onSheet = frame >= 0 && Boolean(flop);
		if (onSheet && flop) {
			// the strip is its cells and the gaps between them wide; it grows about a point on the
			// ground on the side the rabbit sat, placed so the lying rabbit ends centred on its cells
			const strip = flop.stripCells * CELL + (flop.stripCells - 1) * GAP;
			const texture = flop.textures[Math.min(frame, flop.textures.length - 1)];
			sheet.texture = texture;
			sheet.scale.set((strip / texture.width) * grow);
			sheet.position.x = sheetAnchor(strip) * (1 - grow);
		} else if (!rig) {
			const texture = art.texture(STILL_OF[pose]);
			if (texture) {
				sheet.texture = texture;
				sheet.scale.set((CELL / texture.height) * GROW[pose]);
				sheet.position.x = 0;
			}
		}
		sheet.visible = onSheet || (!rig && Boolean(art.texture(STILL_OF[pose])));
		for (const [key, other] of Object.entries(rigs))
			if (other) other.visible = !onSheet && key === pose;
	});

	// what its rig plays
	$effect(() => {
		const { name, loop, next } = rabbit.act;
		void rabbit.act.n;
		const pose = rabbit.pose;
		untrack(() => {
			const rig = rigFor(pose);
			if (!rig || !rig.hasAnimation(name)) return;
			rig.timeScale = stateBetDerived.timeScale();
			rig.play(name, loop, 0);
			if (next && rig.hasAnimation(next)) rig.queue(next, true, 0.12);
		});
	});
</script>
