<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { addLayer } from '../game/layer';
	import { art } from '../game/art.svelte';
	import { createRig, flopSheet, RIG_CELL, type Rig } from '../game/rig.svelte';
	import { CELL, FONT, GAP, PALETTE, cellX, cellY } from '../game/constants';
	import { clamp01, cubicOut, flourish, mixColor, quadIn } from '../game/motion';
	import { RABBIT_GROW } from '../game/rabbits.svelte';
	import type { Rabbit, RabbitPose } from '../game/stateGame.svelte';

	// One rabbit. Inside a pose it is a rig (sitting, or lying): breathing, blinking, ears, landing,
	// settling, sleeping. The change from sitting to lying is the flop sheet: 30 drawn frames a
	// second, shown in place of the rigs. A rabbit over three cells (Big Flop) is the lying rabbit
	// enlarged (user, 2026-12-02). Everything is centred on the cells the rabbit covers, its feet
	// on the bottom of its row. The art lies with the head on the right; a rabbit that fell to the
	// left is mirrored. Over it stands its number: cream letters with a navy outline, gold while a
	// win runs through the rabbit (gold is for wins only).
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

	const root = addLayer(new PIXI.Container());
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

	// the number: its own container, so a mirrored rabbit does not mirror its number. Letters only,
	// no plate (user, 2026-12-02): cream with a navy outline, like the win amount.
	const TAG = { top: 50, font: 84, outline: 16 };
	const tag = addLayer(new PIXI.Container());
	tag.visible = false;
	const label = new PIXI.Text({
		text: '',
		style: {
			fontFamily: FONT,
			fontSize: TAG.font,
			fontWeight: '800',
			fill: PALETTE.base.quilt.stitch,
			stroke: { color: PALETTE.outline, width: TAG.outline, join: 'round' },
		},
	});
	label.anchor.set(0.5);
	tag.addChild(label);
	// the number it had, while it doubles: it lifts off as the new one drops into its place
	const labelOld = new PIXI.Text({ text: '', style: label.style.clone() });
	labelOld.anchor.set(0.5);
	labelOld.visible = false;
	tag.addChild(labelOld);
	const SWAP = { lift: 70, drop: 90 };

	$effect(() => {
		const { number, numberPop, numberWin, numberOld, numberSwap, pose, alpha, dy } = rabbit;
		tag.visible = number > 0;
		if (!number) return;
		label.text = `×${number}`;
		label.style.fill = mixColor(PALETTE.base.quilt.stitch, PALETTE.kilau, numberWin);
		// doubling: the old number gathers speed upward and is gone by the middle; the new one
		// comes down from above and slows into its place (with reduced motion they change in place)
		const swapping = numberSwap > 0 && numberOld > 0;
		labelOld.visible = swapping;
		if (swapping) {
			const off = quadIn(clamp01(numberSwap / 0.45));
			const on = cubicOut(clamp01((numberSwap - 0.45) / 0.55));
			labelOld.text = `×${numberOld}`;
			labelOld.y = -SWAP.lift * off * flourish();
			labelOld.alpha = 1 - off;
			label.y = -SWAP.drop * (1 - on) * flourish();
			label.alpha = clamp01((numberSwap - 0.45) / 0.15);
		} else {
			label.y = 0;
			label.alpha = 1;
		}
		const reels = (rabbit.lieOn ?? rabbit.cells).map((cell) => cell.reel);
		const left = Math.min(...reels);
		const span = reels.length * CELL + (reels.length - 1) * GAP;
		// over the middle of a lying rabbit (or one falling to lie); in the top corner of a sitting one, clear of its head
		const x =
			pose === 'land' && !rabbit.lieOn
				? cellX(left) + CELL - label.width / 2 - 4
				: cellX(left) + span / 2;
		tag.position.set(x, cellY(rabbit.cells[0].row) + TAG.top + dy);
		tag.scale.set(1 + (0.35 * Math.sin(numberPop * Math.PI) + 0.12 * numberWin) * flourish());
		tag.alpha = alpha;
	});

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
		// a rig out of sight is not updated: it picks up where it was when it shows again
		for (const [key, other] of Object.entries(rigs))
			if (other) other.visible = other.autoUpdate = !onSheet && key === pose;
	});

	// what its rig plays
	$effect(() => {
		const { name, loop, next, mix } = rabbit.act;
		void rabbit.act.n;
		const pose = rabbit.pose;
		untrack(() => {
			const rig = rigFor(pose);
			if (!rig || !rig.hasAnimation(name)) return;
			rig.timeScale = stateBetDerived.timeScale();
			rig.play(name, loop, mix ?? 0);
			if (next && rig.hasAnimation(next)) rig.queue(next, true, 0.12);
		});
	});
</script>
