<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer, destroyTree } from '../game/layer';
	import { PALETTE, PANEL_SIZES } from '../game/constants';
	import { sceneTexture } from '../game/scene.svelte';
	import { fluffGraphic } from '../game/feather';
	import { airScale, airSprite, flutter, lifeAlpha } from '../game/airborne';
	import { GAME_FONT, supportsGameFont } from '../game/gameFont';
	import { gameLabel, snoreGraphic, snorePose } from '../game/lettering';
	import { clamp01, cubicOut, flourish, quadIn } from '../game/motion';
	import { createRig, type Rig } from '../game/rig.svelte';
	import { gust } from '../game/world.svelte';
	import { hit as knock } from '../game/impact.svelte';
	import { sfxPaced } from '../game/sfx';

	// Flop Time is announced as a scene, not a card (2026-12-07: the reviewers saw a static text
	// card on a dark screen, and every bonus, bought ones too, passes through here). In order:
	//   the meadow dims a little and FLOP TIME drops in and thumps; stuffing bursts from under it
	//   and a gust goes through the tree;
	//   the number of free spins pops up in gold, FREE SPINS beside it;
	//   the rabbits the pillows bring drop in one after another, each with a thump, and fall
	//   asleep in a row (the count is shown, not written).
	// Then it waits for a press and stays alive while it waits: the rabbits breathe and snore, the
	// title breathes with them, leaves keep drifting down from the tree through beams of the
	// low sun, and the meadow behind goes on moving. The title's own moment (2026-12-07: puffs
	// covered it and were the only effect): it gives as it lands, the stuffing bursts out to its
	// sides, never across it, and the gust it sends tears a flurry of leaves off the tree, which
	// blows across the meadow. Everything in the air passes behind the words. One clock read
	// every frame; turbo runs it faster; reduced motion leaves out the falls, the thumps, the
	// overshoot and everything in the air (the beams still fade in).
	// Fuller (2026-12-09, blind review 6: "a title and one small rabbit on an empty meadow"): the
	// title stands on the big win's cloth ribbon, the count is larger, a sleeper lies as large as
	// the row allows (one rabbit is the scene's picture, not a cell-sized one) with its head on a
	// pillow, and feathers puff out from under each one as it lands.
	type Props = { title: string; freeSpins: number; words: string; rabbits: number };
	const { title, freeSpins, words, rabbits }: Props = $props();

	// board units, from the panel's middle
	const ROOM = PANEL_SIZES.width - 90;
	const PLACE = { title: -450, count: -205, feet: 345 };
	const SIZE = { title: 150, number: 250, words: 108, gap: 38 };
	// the lying rabbit's drawing is this wide on its canvas (rig/rabbit_lie); a sleeper is built
	// `width` wide and lies as wide as `most` allows for one, two or three of them
	// (four and five lie in two rows, `rows` wide at most, one row `lift` above the other: their
	// own height and a little air); `tall`: a lying rabbit's height against its width
	const RABBIT = {
		drawn: 762,
		width: 400,
		most: [680, 540, 400],
		rows: 420,
		lift: 0.56,
		tall: 0.45,
		gap: 26,
	};
	// the pillow under a sleeper's head (bg/pillow.webp, 256 px), in the sleeper's own units
	const PILLOW = { x: 118, y: -64, size: 0.8, turn: 0.12 };
	// the big win's ribbon (see BigWinScene: its ends, height, band and how far the words keep off)
	const RIBBON = { left: 188, right: 188, height: 150, band: 105, centre: 53, end: 140, tall: 1.3 };
	// feathers that puff out from under a sleeper as it lands; board units per pixel of a feather
	const PUFF = { each: 6, ms: 1300, k: 0.42 };
	const AT = { title: 120, number: 560, words: 660, rabbits: 980, step: 240, rain: 700 };
	const RISE_MS = 320;
	const DROP_MS = 380;
	const FALL_MS = 340;
	const POP_MS = 320;
	const SNORE_MS = 2600;
	const DIM = 0.5;
	const BURST = 14;
	const FLURRY = 16;
	const DRIFT = 8;
	const SHAFTS = 3;
	const GIVE_MS = 260;

	const context = getContext();
	const root = new PIXI.Container();
	// the dim is one rectangle drawn once and stretched to the screen
	const dim = new PIXI.Graphics().rect(0, 0, 1, 1).fill(PALETTE.malam);
	const glow = new PIXI.Container();
	const bed = new PIXI.Container();
	const air = new PIXI.Container();
	root.addChild(dim, glow, air, bed);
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
	const ribbonTexture = sceneTexture('ribbon');
	const ribbon = ribbonTexture
		? new PIXI.NineSliceSprite({
				texture: ribbonTexture,
				leftWidth: RIBBON.left,
				rightWidth: RIBBON.right,
				topHeight: 0,
				bottomHeight: 0,
			})
		: undefined;
	bed.addChild(sleepers);
	if (ribbon) bed.addChild(ribbon);
	bed.addChild(heading.view, line);
	$effect(() => heading.set(title));
	$effect(() => number.set(String(freeSpins)));
	$effect(() => naming.set(words));

	// one sleeper: the ground's shade under it, its pillow, the rabbit, its snore
	type Sleeper = {
		box: PIXI.Container;
		shade: PIXI.Graphics;
		pillow?: PIXI.Sprite;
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
			const cloth = sceneTexture('pillow');
			const pillow = cloth ? box.addChild(new PIXI.Sprite(cloth)) : undefined;
			if (pillow) {
				pillow.anchor.set(0.5, 1);
				pillow.rotation = PILLOW.turn;
			}
			const rig = createRig('rabbit_lie');
			if (rig) {
				rig.scale.set(RABBIT.width / RABBIT.drawn);
				box.addChild(rig);
				if (rig.hasAnimation('idle')) rig.play('idle', true, 0);
			}
			const zs = [0, 1].map(() => box.addChild(snoreGraphic()));
			return { box, shade, pillow, rig, zs, landed: 0 };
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
	// the stuffing bursts out from both ends of the title, outward and down
	const burst = Array.from({ length: BURST }, (_, index) => {
		const side = index % 2 ? 1 : -1;
		const angle = (random() - 0.35) * 1.3;
		const reach = 300 + random() * 320;
		return {
			view: air.addChild(fluffGraphic()),
			late: random() * 110,
			from: { x: side * (360 + random() * 80), y: -40 + random() * 90 },
			x: side * Math.cos(angle) * reach,
			y: Math.sin(angle) * reach * 0.8,
			sway: 14 + random() * 18,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 3,
			size: 1.4 + random() * 0.8,
		};
	});
	// feathers puff out from under each sleeper as it lands (most: five sleepers)
	const puffs = Array.from({ length: 5 * PUFF.each }, (_, index) => {
		const texture = sceneTexture(`feather-${index % 4}`);
		const view = texture ? new PIXI.Sprite(texture) : fluffGraphic();
		if (view instanceof PIXI.Sprite) view.anchor.set(0.5);
		view.visible = false;
		const side = index % 2 ? 1 : -1;
		return {
			view: air.addChild(view),
			k: texture ? PUFF.k : 1,
			sleeper: Math.floor(index / PUFF.each),
			from: side * (0.2 + random() * 0.25),
			x: side * (0.2 + random() * 0.35),
			up: 90 + random() * 150,
			sway: 10 + random() * 16,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 2.4,
			size: 0.7 + random() * 0.5,
			late: random() * 90,
		};
	});
	// the gust tears leaves off the tree (on the right) and blows them across the meadow
	const flurry = Array.from({ length: FLURRY }, () => ({
		view: air.addChild(airSprite('leaf')),
		late: random() * 380,
		from: { x: 0.78 + random() * 0.16, y: 0.12 + random() * 0.3 },
		reach: 0.75 + random() * 0.5,
		drop: 0.15 + random() * 0.4,
		lift: 40 + random() * 120,
		phase: random() * Math.PI * 2,
		size: 1.5 + random() * 0.6,
		spin: 0.7 + random() * 0.8,
	}));
	// then, while it waits, a few leaves drift down
	const drift = Array.from({ length: DRIFT }, () => ({
		view: air.addChild(airSprite('leaf')),
		x: random(),
		period: 5200 + random() * 3000,
		offset: random(),
		sway: 50 + random() * 50,
		phase: random() * Math.PI * 2,
		size: 1.5 + random() * 0.5,
	}));
	// beams of the low sun lean in from the upper left
	const shafts = Array.from({ length: SHAFTS }, (_, index) => ({
		view: glow.addChild(airSprite('shaft')),
		x: 0.16 + index * 0.24 + random() * 0.06,
		width: 0.11 + random() * 0.06,
		phase: random() * Math.PI * 2,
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
		dim.scale.set(canvas.width, canvas.height);
		dim.alpha = DIM * rise;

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
			// the meadow takes the knock too (and a gust goes through the tree); heard as the thump,
			// the tufts and the leaves the gust tears off, under the jingle
			if (lively) {
				gust();
				sfxPaced('sfx_intro_title');
			}
			knock(0.9);
		}
		const breath = lively && drop >= 1 ? 0.014 * Math.sin((age / SNORE_MS) * Math.PI * 2) : 0;
		const landed = age - AT.title - DROP_MS;
		const u = clamp01(landed / GIVE_MS);
		const give = lively && u > 0 && u < 1 ? Math.sin(Math.PI * u) * (1 - u) * 0.18 : 0;
		heading.view.position.set(0, PLACE.title - (1 - (lively ? backOut(drop) : 1)) * 520);
		// the ribbon's pixels are `perTitle` units at title scale 1 (its band is `tall` times the
		// words' height); the words and the ribbon's two ends fit the room together
		const perTitle = (heading.height() * RIBBON.tall) / RIBBON.band;
		const ribbonWide = heading.width() / perTitle + 2 * RIBBON.end;
		const across = ribbon ? ribbonWide * perTitle : heading.width();
		const headingScale = Math.min(1, ROOM / across) * (1 + breath + jump * 0.5);
		heading.view.scale.set(headingScale * (1 + give), headingScale * (1 - give));
		heading.view.alpha = clamp01(drop * 5);
		if (ribbon) {
			ribbon.width = ribbonWide;
			ribbon.height = RIBBON.height;
			ribbon.pivot.set(ribbonWide / 2, RIBBON.centre);
			ribbon.position.copyFrom(heading.view.position);
			ribbon.scale.set(
				perTitle * headingScale * (1 + give * 0.6),
				perTitle * headingScale * (1 - give * 0.6),
			);
			ribbon.alpha = heading.view.alpha;
			ribbon.visible = heading.text !== '';
		}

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
		// up to three lie in one row; four and five in two, the back row first
		const back = count > 3 ? Math.ceil(count / 2) : count;
		const each = Math.min(
			count > 3 ? RABBIT.rows : (RABBIT.most[count - 1] ?? RABBIT.width),
			(ROOM - RABBIT.gap * (back - 1)) / back,
		);
		const size = each / RABBIT.width;
		// a smaller row stands in the middle of the room the largest one would fill
		const high = each * RABBIT.tall * (count > 3 ? 1 + RABBIT.lift : 1);
		const feet = PLACE.feet - Math.max(0, RABBIT.most[0] * RABBIT.tall - high) / 2;
		const spot = (index: number) => {
			const front = index >= back;
			const inRow = front ? count - back : back;
			const place = front ? index - back : index;
			return {
				x: (place - (inRow - 1) / 2) * (each + RABBIT.gap),
				y: feet - (count > 3 && !front ? each * RABBIT.lift : 0),
			};
		};
		made.forEach((sleeper, index) => {
			const from = AT.rabbits + index * AT.step;
			const fall = lively ? clamp01((age - from) / FALL_MS) : 1;
			const at = spot(index);
			sleeper.box.position.set(at.x, at.y);
			sleeper.box.scale.set(size);
			sleeper.box.visible = age >= from - 160 || !lively;
			sleeper.shade.alpha = fall * fall;
			sleeper.shade.scale.set(0.4 + 0.6 * fall);
			if (sleeper.pillow) {
				// the pillow is there first; it gives as the head lands on it
				const past = sleeper.landed ? clamp01(since(sleeper.landed) / GIVE_MS) : 0;
				const press = lively && past > 0 && past < 1 ? Math.sin(Math.PI * past) * 0.14 : 0;
				const come = lively ? backOut(clamp01((age - from + 160) / 220)) : 1;
				sleeper.pillow.position.set(PILLOW.x, PILLOW.y + 96);
				sleeper.pillow.scale.set(
					PILLOW.size * Math.max(0.001, come) * (1 + press),
					PILLOW.size * Math.max(0.001, come) * (1 - press),
				);
			}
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
				// a large sleeper's snore rises no higher on the screen than a small one's, so it
				// stays under the count
				if (z.visible) snorePose(z, 150, -150, turns % 1, 0.9 / Math.max(1, size) ** 0.7);
			});
		});

		// the puff of feathers each landing sends out: up and outward, then down onto the grass
		for (const puff of puffs) {
			const sleeper = made[puff.sleeper];
			const life = sleeper?.landed ? (since(sleeper.landed) - puff.late) / PUFF.ms : -1;
			if (!lively || !(life > 0 && life < 1)) {
				puff.view.visible = false;
				continue;
			}
			const out = cubicOut(clamp01(life / 0.45));
			const swing = Math.sin(life * 8 + puff.phase);
			const at = spot(puff.sleeper);
			const small = Math.min(1, each / RABBIT.most[1]);
			puff.view.visible = true;
			puff.view.position.set(
				layout.centre.x +
					(at.x + each * (puff.from + puff.x * out) + swing * puff.sway * life) * unit,
				layout.centre.y +
					(at.y - 40 - puff.up * Math.sin(Math.PI * Math.min(1, life * 1.25)) * size) * unit,
			);
			puff.view.rotation = puff.turn * (0.5 + life * 2) + swing * 0.3;
			puff.view.scale.set(unit * puff.k * puff.size * small * (0.5 + 0.5 * clamp01(life / 0.12)));
			puff.view.alpha = lifeAlpha(life, 0.05, 0.3);
		}

		// the beams come in with the title and breathe slowly
		const light = clamp01((age - AT.title) / 900);
		for (const shaft of shafts) {
			const breathe = 0.75 + 0.25 * Math.sin(now / 1900 + shaft.phase);
			shaft.view.visible = light > 0;
			shaft.view.position.set(canvas.width * shaft.x, -canvas.height * 0.08);
			shaft.view.rotation = -0.42 + (lively ? 0.035 * Math.sin(now / 3100 + shaft.phase) : 0);
			shaft.view.width = canvas.width * shaft.width;
			shaft.view.height = canvas.height * 1.45;
			shaft.view.tint = 0xffe0a8;
			shaft.view.alpha = light * breathe * 0.26;
		}

		// stuffing: a burst out of both ends of the title as it lands
		for (const item of burst) {
			const life = (landed + DROP_MS * 0.15 - item.late) / 1500;
			if (!lively || !(life > 0 && life < 1)) {
				item.view.visible = false;
				continue;
			}
			const fly = cubicOut(clamp01(life / 0.38));
			const swing = Math.sin(life * 7 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				layout.centre.x + (item.from.x + item.x * fly + swing * item.sway * life) * unit,
				layout.centre.y + (PLACE.title + item.from.y + item.y * fly + 330 * life * life) * unit,
			);
			const puff = 0.1 * Math.sin(life * 16 + item.phase);
			const grow = unit * item.size * (0.5 + 0.5 * clamp01(life / 0.1));
			item.view.rotation = item.turn * (0.6 + life * 2.4) + swing * 0.25;
			item.view.scale.set(grow * (1 + puff), grow * (1 - puff));
			item.view.alpha = lifeAlpha(life, 0.05, 0.3);
		}
		// the flurry: torn off the crown, blown left across the meadow, falling as it slows
		for (const leaf of flurry) {
			const life = (landed - leaf.late) / 1900;
			if (!lively || !(life > 0 && life < 1)) {
				leaf.view.visible = false;
				continue;
			}
			const out = cubicOut(life);
			leaf.view.visible = true;
			leaf.view.position.set(
				canvas.width * (leaf.from.x - out * leaf.reach),
				canvas.height * (leaf.from.y + life * life * leaf.drop) -
					Math.sin(life * Math.PI) * leaf.lift * unit,
			);
			flutter(leaf.view, life, leaf.phase, airScale(unit, leaf.size), leaf.spin);
			leaf.view.alpha = lifeAlpha(life, 0.04, 0.25);
		}
		const falling = lively ? age - AT.rain - 900 : -1;
		for (const item of drift) {
			if (falling < 0) {
				item.view.visible = false;
				continue;
			}
			const turns = falling / item.period + item.offset;
			const share = turns % 1;
			const swing = Math.sin(share * 6 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				item.x * canvas.width + swing * item.sway * unit,
				-60 * unit + (canvas.height + 120 * unit) * share,
			);
			flutter(item.view, turns, item.phase, airScale(unit, item.size), 0.6);
			// a leaf is not there before its first fall from the top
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
