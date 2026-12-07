<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer, destroyTree } from '../game/layer';
	import { PALETTE, PANEL_SIZES } from '../game/constants';
	import { fluffGraphic } from '../game/feather';
	import { GAME_FONT, supportsGameFont } from '../game/gameFont';
	import { gameLabel, snoreGraphic, snorePose } from '../game/lettering';
	import { clamp01, cubicOut, flourish, quadIn } from '../game/motion';
	import { createRig, type Rig } from '../game/rig.svelte';
	import { gust } from '../game/world.svelte';
	import { hit as knock } from '../game/impact.svelte';

	// Flop Time is announced as a scene, not a card (2026-12-07: the reviewers saw a static text
	// card on a dark screen, and every bonus, bought ones too, passes through here). In order:
	//   the meadow dims a little and FLOP TIME drops in and thumps; stuffing bursts from under it
	//   and a gust goes through the tree;
	//   the number of free spins pops up in gold, FREE SPINS beside it;
	//   the rabbits the pillows bring drop in one after another, each with a thump, and fall
	//   asleep in a row (the count is shown, not written).
	// Then it waits for a press and stays alive while it waits: the rabbits breathe and snore, the
	// title breathes with them, tufts of stuffing keep drifting down, and the meadow behind goes
	// on moving. One clock read every frame; turbo runs it faster; reduced motion leaves out the
	// falls, the thumps and the stuffing.
	type Props = { title: string; freeSpins: number; words: string; rabbits: number };
	const { title, freeSpins, words, rabbits }: Props = $props();

	// board units, from the panel's middle
	const ROOM = PANEL_SIZES.width - 90;
	const PLACE = { title: -330, count: -96, feet: 300 };
	const SIZE = { title: 150, number: 200, words: 92, gap: 34 };
	// the lying rabbit's drawing is this wide on its canvas (rig/rabbit_lie)
	const RABBIT = { drawn: 762, width: 400, gap: 26 };
	const AT = { title: 120, number: 560, words: 660, rabbits: 980, step: 240, rain: 700 };
	const RISE_MS = 320;
	const DROP_MS = 380;
	const FALL_MS = 340;
	const POP_MS = 320;
	const SNORE_MS = 2600;
	const DIM = 0.5;
	const BURST = 18;
	const DRIFT = 10;

	const context = getContext();
	const root = new PIXI.Container();
	const dim = new PIXI.Graphics();
	const bed = new PIXI.Container();
	const air = new PIXI.Container();
	root.addChild(dim, bed, air);
	addLayer(root);

	const heading = gameLabel(SIZE.title);
	const number = gameLabel(SIZE.number, {
		font: GAME_FONT,
		supports: supportsGameFont,
		fill: PALETTE.kilau,
	});
	const naming = gameLabel(SIZE.words);
	const line = new PIXI.Container();
	line.addChild(number.view, naming.view);
	const sleepers = new PIXI.Container();
	bed.addChild(sleepers, heading.view, line);
	$effect(() => heading.set(title));
	$effect(() => number.set(String(freeSpins)));
	$effect(() => naming.set(words));

	// one sleeper: the ground's shade under it, the rabbit, its snore
	type Sleeper = {
		box: PIXI.Container;
		shade: PIXI.Graphics;
		rig?: Rig;
		zs: PIXI.Graphics[];
		landed: number;
	};
	let made: Sleeper[] = [];
	const makeSleepers = (count: number) => {
		for (const sleeper of made) destroyTree(sleeper.box);
		made = Array.from({ length: count }, () => {
			const box = sleepers.addChild(new PIXI.Container());
			const shade = box.addChild(
				new PIXI.Graphics().ellipse(0, 0, 190, 26).fill({ color: PALETTE.outline, alpha: 0.4 }),
			);
			const rig = createRig('rabbit_lie');
			if (rig) {
				rig.scale.set(RABBIT.width / RABBIT.drawn);
				box.addChild(rig);
				if (rig.hasAnimation('idle')) rig.play('idle', true, 0);
			}
			const zs = [0, 1].map(() => box.addChild(snoreGraphic()));
			return { box, shade, rig, zs, landed: 0 };
		});
	};
	$effect(() => {
		const count = Math.max(1, Math.min(5, rabbits));
		untrack(() => makeSleepers(count));
	});

	let seed = 20261207;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	const burst = Array.from({ length: BURST }, (_, index) => {
		const angle = (index / BURST) * Math.PI * 2 + random() * 0.5;
		return {
			view: air.addChild(fluffGraphic()),
			late: random() * 110,
			x: Math.cos(angle) * (330 + random() * 330),
			y: Math.sin(angle) * (190 + random() * 210) - 60,
			sway: 14 + random() * 18,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 3,
			size: 1.5 + random() * 0.9,
		};
	});
	const drift = Array.from({ length: DRIFT }, () => ({
		view: air.addChild(fluffGraphic()),
		x: random(),
		period: 3600 + random() * 2600,
		offset: random(),
		sway: 26 + random() * 34,
		phase: random() * Math.PI * 2,
		turn: (random() - 0.5) * 1.6,
		size: 1.2 + random() * 1.0,
	}));

	const born = performance.now();
	const thumps: { at: number; power: number }[] = [];
	let struck = false;
	const speed = () => stateBetDerived.timeScale();
	const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

	const frame = (now: number) => {
		const layout = context.stateLayoutDerived.boardLayout();
		const canvas = context.stateLayoutDerived.canvasSizes();
		const unit = layout.scale;
		const lively = flourish() > 0;
		const age = (now - born) * speed();
		const since = (at: number) => (now - at) * speed();

		const rise = lively ? cubicOut(clamp01(age / RISE_MS)) : 1;
		dim.clear();
		dim.rect(0, 0, canvas.width, canvas.height).fill({ color: PALETTE.malam, alpha: DIM * rise });

		// a thump: everything dips and springs
		let shake = 0;
		let jump = 0;
		for (const thump of thumps) {
			const past = since(thump.at);
			if (past < 0 || past > 520) continue;
			shake += thump.power * 110 * Math.exp(-past / 95) * Math.cos(past / 30);
			jump += thump.power * (1 - clamp01(past / 320)) ** 2;
		}
		if (!lively) shake = jump = 0;
		bed.position.set(layout.centre.x, layout.centre.y + shake * unit);
		bed.scale.set(unit);

		// the title drops in and lands; once it stands it breathes with the sleepers
		const drop = lively ? clamp01((age - AT.title) / DROP_MS) : 1;
		if (drop >= 1 && !struck) {
			struck = true;
			thumps.push({ at: now, power: 0.26 });
			// the meadow takes the knock too (and a gust goes through the tree)
			if (lively) gust();
			knock(0.9);
		}
		const breath = lively && drop >= 1 ? 0.014 * Math.sin((age / SNORE_MS) * Math.PI * 2) : 0;
		heading.view.position.set(0, PLACE.title - (1 - backOut(drop)) * 520);
		heading.view.scale.set(heading.fit(ROOM) * (1 + breath + jump * 0.5));
		heading.view.alpha = clamp01(drop * 5);

		// the count: the number pops up, the words come in beside it
		const pop = lively ? clamp01((age - AT.number) / POP_MS) : 1;
		const slide = lively ? cubicOut(clamp01((age - AT.words) / 260)) : 1;
		const numberWidth = number.width();
		const wordsWidth = naming.width();
		const whole = numberWidth + SIZE.gap + wordsWidth;
		const fit = Math.min(1, ROOM / whole);
		line.position.set(0, PLACE.count);
		line.scale.set(fit);
		number.view.position.set(-whole / 2 + numberWidth / 2, 0);
		number.view.scale.set(Math.max(0.001, backOut(pop)) * (1 + jump));
		number.view.alpha = clamp01(pop * 4);
		naming.view.position.set(whole / 2 - wordsWidth / 2 + (1 - slide) * 90, 10);
		naming.view.alpha = slide;

		// the sleepers: in a row, each dropping in after the one before it
		const count = made.length;
		const each = Math.min(RABBIT.width, (ROOM - RABBIT.gap * (count - 1)) / count);
		const size = each / RABBIT.width;
		made.forEach((sleeper, index) => {
			const from = AT.rabbits + index * AT.step;
			const fall = lively ? clamp01((age - from) / FALL_MS) : 1;
			const x = (index - (count - 1) / 2) * (each + RABBIT.gap);
			sleeper.box.position.set(x, PLACE.feet);
			sleeper.box.scale.set(size);
			sleeper.box.visible = age >= from || !lively;
			sleeper.shade.alpha = fall * fall;
			sleeper.shade.scale.set(0.4 + 0.6 * fall);
			if (sleeper.rig) {
				sleeper.rig.position.set(0, -(1 - quadIn(fall)) * (1100 / size));
				if (fall >= 1 && !sleeper.landed) {
					sleeper.landed = now;
					thumps.push({ at: now, power: 0.16 });
					knock(0.5);
					sleeper.rig.timeScale = speed();
					if (sleeper.rig.hasAnimation('settle')) {
						sleeper.rig.play('settle', false, 0);
						if (sleeper.rig.hasAnimation('sleep')) sleeper.rig.queue('sleep', true, 0.15);
					} else if (sleeper.rig.hasAnimation('sleep')) sleeper.rig.play('sleep', true, 0.15);
				}
			}
			sleeper.zs.forEach((z, order) => {
				const snoring = sleeper.landed ? since(sleeper.landed) - 500 - index * 380 : -1;
				const turns = snoring / SNORE_MS + order / 2;
				z.visible = lively && snoring >= 0 && turns >= order / 2 + 0.001;
				if (z.visible) snorePose(z, 150, -150, turns % 1, 0.9);
			});
		});

		// stuffing: a burst from under the title as it lands, then a few tufts keep drifting down
		for (const item of burst) {
			const life = (age - AT.title - DROP_MS * 0.85 - item.late) / 1500;
			if (!lively || !(life > 0 && life < 1)) {
				item.view.visible = false;
				continue;
			}
			const fly = cubicOut(clamp01(life / 0.38));
			const swing = Math.sin(life * 7 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				layout.centre.x + (item.x * fly + swing * item.sway * life) * unit,
				layout.centre.y + (PLACE.title + 60 + item.y * fly + 330 * life * life) * unit,
			);
			const puff = 0.1 * Math.sin(life * 16 + item.phase);
			const grow = unit * item.size * (0.5 + 0.5 * clamp01(life / 0.1));
			item.view.rotation = item.turn * (0.6 + life * 2.4) + swing * 0.25;
			item.view.scale.set(grow * (1 + puff), grow * (1 - puff));
			item.view.alpha = Math.min(1, life / 0.05, (1 - life) / 0.3);
		}
		const falling = lively ? age - AT.rain : -1;
		for (const item of drift) {
			if (falling < 0) {
				item.view.visible = false;
				continue;
			}
			const turns = falling / item.period + item.offset;
			const share = turns % 1;
			const swing = Math.sin(share * 9 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				item.x * canvas.width + swing * item.sway * unit,
				-60 * unit + (canvas.height + 120 * unit) * share,
			);
			const puff = 0.09 * Math.sin(turns * 23 + item.phase);
			item.view.rotation = item.turn * (1 + turns * 3.2) + swing * 0.3;
			item.view.scale.set(unit * item.size * (1 + puff), unit * item.size * (1 - puff));
			// a tuft is not there before its first fall from the top
			item.view.alpha =
				turns - item.offset < 1 - item.offset && share > item.offset ? 0 : clamp01(falling / 500);
		}
	};

	onMount(() => {
		let request = 0;
		const tick = (now: number) => {
			frame(now);
			request = requestAnimationFrame(tick);
		};
		frame(performance.now());
		request = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(request);
	});
</script>
