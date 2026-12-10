<script lang="ts" module>
	import * as PIXI_MOD from 'pixi.js';
	import { PALETTE as PAL } from '../game/constants';

	// Shared once across all rabbits: 1 radial-gradient texture for the roll pool (replaces 24
	// overlapping tessellated Graphics ellipses per rabbit) and 1 GraphicsContext for the shadow.
	let sharedPoolTex: PIXI_MOD.Texture | undefined;
	const poolTexture = () => {
		if (!sharedPoolTex) {
			const canvas = document.createElement('canvas');
			canvas.width = 256;
			canvas.height = 128;
			const g = canvas.getContext('2d');
			if (g) {
				g.save();
				g.scale(1, 0.5);
				const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
				grad.addColorStop(0, 'rgba(255,255,255,0.88)');
				grad.addColorStop(0.55, 'rgba(255,255,255,0.52)');
				grad.addColorStop(0.85, 'rgba(255,255,255,0.16)');
				grad.addColorStop(1, 'rgba(255,255,255,0)');
				g.fillStyle = grad;
				g.fillRect(0, 0, 256, 256);
				g.restore();
			}
			sharedPoolTex = PIXI_MOD.Texture.from(canvas);
		}
		return sharedPoolTex;
	};

	let sharedShadeCtx: PIXI_MOD.GraphicsContext | undefined;
	const shadeContext = () =>
		(sharedShadeCtx ??= new PIXI_MOD.GraphicsContext().ellipse(0, 0, 100, 13).fill(PAL.outline));
</script>

<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { addLayer } from '../game/layer';
	import { art } from '../game/art.svelte';
	import { createRig, flopSheet, rollSheet, RIG_CELL, type Rig } from '../game/rig.svelte';
	import { CELL, GAP, PALETTE, cellX, cellY } from '../game/constants';
	import { gameLabel } from '../game/lettering';
	import { clamp01, cubicOut, flourish, mixColor, quadIn } from '../game/motion';
	import { RABBIT_GROW } from '../game/rabbits.svelte';
	import type { Rabbit, RabbitPose } from '../game/stateGame.svelte';

	// One rabbit. Inside a pose it is a rig (sitting, or lying): breathing, blinking, ears, landing,
	// settling, sleeping. The change from sitting to lying is the flop sheet: 30 drawn frames a
	// second, shown in place of the rigs. So is the roll a lying rabbit makes when a win crosses
	// it (the roll sheet): it starts and ends on the lying rabbit. A rabbit over three cells (Big Flop) is the lying rabbit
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
	// the rolling rabbit: how much larger it is while it turns, its hop off the bed as it turns
	// (board units), how far it gives as it lands, the shadow it leaves on the bed meanwhile, and
	// the warm dusk under it (`pool`, its strength and colour). The pool came after a blind review
	// (2026-12-07): the cream rabbit on its cream cells read as one pale lump from behind, "a white
	// pillow" on a phone; on a darker ground its navy outline carries the shape.
	// Two blind reviews of 2026-12-08: mid-roll the rabbit looked smaller than at rest (on its back
	// it is 85% as long as it lies), so it swells by 0.16 (was 0.1), which holds its length; and its
	// number sat on its head for most of the roll, so it stands toward its tail (`aside`, in cells;
	// since the fourth review at rest too) and while it turns a little higher (`clear`, board units).
	const ROLL = {
		swell: 0.16,
		hop: 26,
		give: 0.08,
		shade: 0.32,
		pool: 0.85,
		poolColor: 0x4a2c1a,
		aside: 0.5,
		clear: 12,
		// how far above its own cell a rabbit in the top row may turn (board units)
		head: 10,
	};

	const root = addLayer(new PIXI.Container());
	// where the sheet's strip is held while it grows into a Big Flop, from the strip's middle
	const sheetAnchor = (strip: number) => {
		const k = GROW.bigflop / GROW.flop;
		const wide = 3 * CELL + 2 * GAP;
		return (wide / 2 - (strip / 2) * k) / (1 - k) - strip / 2;
	};
	// under a rolling rabbit: a soft warm dusk over its cells (1 shared textured quad instead of
	// 24 overlapping ellipses), and a shadow on the bed that thins as the rabbit leaves it
	const poolBaseW = (CELL + GAP / 2) * 2.04;
	const poolBaseH = CELL * 1.06;
	const pool = new PIXI.Sprite(poolTexture());
	pool.anchor.set(0.5);
	pool.tint = ROLL.poolColor;
	pool.visible = false;
	root.addChild(pool);
	const shade = new PIXI.Graphics(shadeContext());
	shade.visible = false;
	root.addChild(shade);
	const sheet = new PIXI.Sprite();
	sheet.anchor.set(0.5, 1);
	sheet.visible = false;
	root.addChild(sheet);

	// the number: its own container, so a mirrored rabbit does not mirror its number. Letters only,
	// no plate (user, 2026-12-02): cream with a navy outline, like the win amount.
	// It is set in the game's own letters (Floppy Cream; 2026-12-07, it was the UI font).
	// `top`: where it stands in its row; `floor`: the highest it may stand on the board (both from
	// the top of a cell to its middle, board units)
	// `sit`: where it stands on a sitting rabbit (low, over its chest and paws), and `edge`: how
	// far it keeps from the cell's sides
	const TAG = { top: 50, font: 82, floor: 36, sit: 158, edge: 4 };
	const tag = addLayer(new PIXI.Container());
	tag.visible = false;
	const label = gameLabel(TAG.font);
	tag.addChild(label.view);
	// the number it had, while it doubles: it lifts off as the new one drops into its place
	const labelOld = gameLabel(TAG.font);
	labelOld.view.visible = false;
	tag.addChild(labelOld.view);
	const SWAP = { lift: 70, drop: 90 };

	$effect(() => {
		const { number, numberPop, numberWin, numberOld, numberSwap, pose, alpha, dy } = rabbit;
		const { rollOver } = rabbit;
		void rabbit.roll;
		tag.visible = number > 0;
		if (!number) return;
		label.set(`×${number}`);
		// cream, turning gold while a win runs through the rabbit
		label.view.tint = mixColor(0xffffff, PALETTE.kilau, numberWin);
		// doubling: the old number gathers speed upward and is gone by the middle; the new one
		// comes down from above and slows into its place (with reduced motion they change in place)
		const swapping = numberSwap > 0 && numberOld > 0;
		labelOld.view.visible = swapping;
		if (swapping) {
			const off = quadIn(clamp01(numberSwap / 0.45));
			const on = cubicOut(clamp01((numberSwap - 0.45) / 0.55));
			labelOld.set(`×${numberOld}`);
			labelOld.view.y = -SWAP.lift * off * flourish();
			labelOld.view.alpha = 1 - off;
			label.view.y = -SWAP.drop * (1 - on) * flourish();
			label.view.alpha = clamp01((numberSwap - 0.45) / 0.15);
		} else {
			label.view.y = 0;
			label.view.alpha = 1;
		}
		const reels = (rabbit.lieOn ?? rabbit.cells).map((cell) => cell.reel);
		const left = Math.min(...reels);
		const span = reels.length * CELL + (reels.length - 1) * GAP;
		// Over the middle of a lying rabbit (or one falling to lie), at the top of its row. A sitting
		// rabbit fills its one cell and its head is the top half of it, so there its number stands
		// low, over the chest and the paws, no wider than the cell, and the face is always clear
		// (the user, 2026-12-09: "di kelinci duduk, angka xN menutup wajah kelinci"; it stood in the
		// top right corner, on the head. The top left corner was tried the same day: two digits
		// still covered the crown and the brow).
		const sitting = pose === 'land' && !rabbit.lieOn;
		const fit = sitting ? Math.min(1, (CELL - 2 * TAG.edge) / label.width()) : 1;
		const x = cellX(left) + span / 2;
		// while the rabbit turns its number rides on top of it: it stands as far above the drawing's
		// highest point as it does over the lying rabbit, so the paws never pass under it
		const lift = rollLift(rabbit.roll, rollOver, rabbit.rollHop, pose);
		// and it stands over the rabbit's tail end meanwhile (the head is on the right, or on the
		// left of a mirrored rabbit), so the face shows while it turns
		const large = GROW[pose] / GROW.flop;
		const turning = rabbit.roll >= 0 ? rollOver : 0;
		// A lying rabbit carries its number over its rump, not over the middle, where its ear and
		// brow are (the fourth blind review, 2026-12-08: "the number covers the rabbit's face").
		const lying = pose !== 'land' || !!rabbit.lieOn;
		const row = cellY(rabbit.cells[0].row);
		tag.position.set(
			x - (lying ? rabbit.flip * ROLL.aside * CELL * large : 0),
			// never above the top row's own cell: in the top row a turning rabbit's number stood on
			// the frame's top rail (same review)
			Math.max(
				row + (sitting ? TAG.sit : TAG.top) + dy - lift - ROLL.clear * turning,
				cellY(0) + TAG.floor,
			),
		);
		tag.scale.set(
			fit * (1 + (0.35 * Math.sin(numberPop * Math.PI) + 0.12 * numberWin) * flourish()),
		);
		tag.alpha = alpha;
	});

	// how much higher than over the lying rabbit the drawing of roll frame `frame` reaches, in board
	// units, with the code's swell and hop (the sheet's `top`, smoothed when it was cut)
	const rollLift = (frame: number, over: number, hop: number, pose: RabbitPose) => {
		const rolling = rollSheet();
		if (!rolling || frame < 0 || !rolling.top.length) return 0;
		const large = GROW[pose] / GROW.flop;
		const strip = rolling.stripCells * CELL + (rolling.stripCells - 1) * GAP;
		const texture = rolling.textures[0];
		const high = (strip / texture.width) * texture.height * large;
		const top = rolling.top[Math.min(frame, rolling.top.length - 1)];
		const reach = high * top * (1 + ROLL.swell * over) + ROLL.hop * hop * large;
		return Math.max(0, reach - high * rolling.top[0]);
	};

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

	// what shows: a frame of the flop sheet or of the roll sheet, or the rig of its pose
	$effect(() => {
		const { frame, roll, rollOver, rollHop, rollGive, pose, grow } = rabbit;
		const flop = flopSheet();
		const rolling = rollSheet();
		const rig = untrack(() => rigFor(pose));
		const onRoll = frame < 0 && roll >= 0 && Boolean(rolling);
		const onSheet = onRoll || (frame >= 0 && Boolean(flop));
		if (onRoll && rolling) {
			// the roll's strip is two cells wide with the lying rabbit in its middle, as large as
			// the lying rig is shown over two cells; over three cells both are enlarged alike
			const strip = rolling.stripCells * CELL + (rolling.stripCells - 1) * GAP;
			const texture = rolling.textures[Math.min(roll, rolling.textures.length - 1)];
			sheet.texture = texture;
			// it swells a little as it turns, about its feet, so the roll reads at cell size
			const large = GROW[pose] / GROW.flop;
			const size = (strip / texture.width) * large * (1 + ROLL.swell * rollOver);
			// it gives as it lands: flatter and wider for a moment, about its feet
			sheet.scale.set(size * (1 + 0.6 * ROLL.give * rollGive), size * (1 - ROLL.give * rollGive));
			// In the top row it turns under the top rail: what it would rise above its own cell (or
			// above where it lies, if it lies higher, as a Big Flop does) it is lowered by instead
			// (the fourth and fifth blind reviews, 2026-12-08: "the rolling rabbit goes out over the
			// top edge of the board").
			let held = 0;
			if (rabbit.cells[0].row === 0 && rolling.top.length) {
				const high = (strip / texture.width) * texture.height * large;
				const at = Math.min(roll, rolling.top.length - 1);
				const reach =
					high * rolling.top[at] * (1 + ROLL.swell * rollOver) + ROLL.hop * rollHop * large;
				held = Math.max(0, reach - Math.max(CELL + ROLL.head, high * rolling.top[0]));
			}
			sheet.position.set(0, held - ROLL.hop * rollHop * large);
			shade.visible = true;
			shade.scale.set(large * (1.7 - 0.25 * rollHop), large * (1 - 0.3 * rollHop));
			shade.position.y = -8 * large;
			shade.alpha = ROLL.shade * Math.min(1, rollOver * 4) * (1 - 0.35 * rollHop);
			// the dusk covers the strip the rabbit turns on, a little past its cells' height
			pool.visible = true;
			const poolScale = large * (strip / (2 * CELL + GAP));
			pool.scale.set(
				(poolBaseW * poolScale) / pool.texture.width,
				(poolBaseH * poolScale) / pool.texture.height,
			);
			pool.position.y = -CELL * 0.42 * large;
			pool.alpha = ROLL.pool * Math.min(1, rollOver * 2.5);
			sheet.position.x = 0;
		} else if (onSheet && flop) {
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
			} else {
				void art.request(STILL_OF[pose]);
			}
		}
		if (!onRoll) {
			sheet.position.y = 0;
			shade.visible = pool.visible = false;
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
