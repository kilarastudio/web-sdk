<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { FONT, PALETTE, PANEL_SIZES } from '../game/constants';
	import { fluffGraphic } from '../game/feather';
	import { airScale, airSprite, flutter, lifeAlpha, sail } from '../game/airborne';
	import { GAME_FONT, TITLE_FONT, supportsGameFont, supportsTitleFont } from '../game/gameFont';
	import { clamp01, cubicOut, flourish, quadIn } from '../game/motion';
	import { pressSlot } from '../game/pressSlot';
	import { createRig, type Rig } from '../game/rig.svelte';
	import { duskFor, gust, toFlopTime, toMidday, world } from '../game/world.svelte';
	import { hit as knock } from '../game/impact.svelte';
	import { winFieldOnce } from '../game/winField';
	import { sfx, sfxWinLevel } from '../game/sfx';

	// A big win's scene (rebuilt 2026-12-07 after a blind review: "a label and a count over a
	// board dimmed a little; the levels differ only in their label; the rabbit sits half under the
	// title"). The board recedes under a dark scrim and the scene stands in one column, top to
	// bottom: (the feature's headline,) the rabbit in its own space, the level's title, the amount.
	// Nothing in the column covers anything else; on a small screen the whole column is made
	// smaller, never overlapped. The deeper the sleep, the bigger the win (user, 2026-12-04). Each
	// level changes how big things are, the light, what flies and what the rabbit does (its lying
	// rig's own animations, no new pose):
	//   BIG    the scrim comes down, the rabbit drops into its place and settles, awake; the title
	//          drops in and gives; the amount counts in gold; stuffing bursts out beside the words
	//   SUPER  the rabbit perks up (head and ears up, a blink) and hops; a warm light comes up
	//          behind it; a gust sweeps leaves across the screen; rabbit and title grow
	//   MEGA   a bigger hop; the day turns to late afternoon, beams of low sun lean in, gold leaves
	//          and tufts fall, gusts go through the tree; the light turns amber
	//   EPIC   night: the scrim deepens, the rabbit dozes off and snores, the light and the beams
	//          turn to moonlight, dandelion seeds rise through it, the amount breathes
	//   MAX    the rabbit starts in its sleep and makes its biggest hop, the hardest thump, a
	//          storm of stuffing and leaves, the amount grows
	// A new level's title swaps on the knock: the old one drops away and is gone before the new
	// one comes in (2026-12-07: they crossfaded, two titles over each other). The count lasts at
	// most about 6 s, whatever it passes (winLevelMap.ts, winClimb). Everything in the air passes
	// behind the column. When the win ends the amount flies to the HUD's WIN field. One clock
	// read every frame; turbo runs it faster; reduced motion leaves out the falls, hops, thumps,
	// overshoot and everything in the air (the light and the rabbit's breathing stay).
	// `leaving`: the win is over; the scrim lifts and the day returns
	// `headline`: FLOP TIME WON on the feature's total, at the column's top. The total waits for a
	// press, so it stays alive: the rabbit drops in and falls asleep, snores, the amount breathes
	// with it, warm beams of the coming morning breathe and seeds sail across. Its column stays
	// clear of PRESS TO CONTINUE. A `level` under BIG shows no title and plays no level's events.
	type Props = {
		level: number;
		title: string;
		amount: string;
		leaving: boolean;
		headline?: string;
	};
	const { level, title, amount, leaving, headline = '' }: Props = $props();

	const BIG = 6;
	const SUPER = 7;
	const MEGA = 8;
	const EPIC = 9;
	const MAX = 10;
	const LEVELS = [SUPER, MEGA, EPIC, MAX];
	const BED = { halfWidth: PANEL_SIZES.width / 2 + 34 };
	const SIZE = { title: 124, amount: 176, headline: 92 };
	// the lying rabbit at scale 1, in rig units (rabbit_lie: 762 wide, 314 tall over its origin
	// at its bottom middle); its head is to the right of the middle
	const RABBIT = { height: 314, head: 200 };
	// the column's gaps, board units: under the headline, under the rabbit, under the title; and
	// the room kept from the screen's (or the panel's) edges and from PRESS TO CONTINUE
	const GAP = { headline: 44, rabbit: 30, title: 18, edge: 46, press: 70 };
	// per level: what each level adds to the rabbit's and the title's size, the scrim, the light
	// behind the column (strength, colour) and the rabbit's hop (board units)
	const GROW = { rabbit: 0.08, title: 0.07 };
	const SCRIM: Record<number, number> = { 0: 0.7, 6: 0.7, 7: 0.74, 8: 0.78, 9: 0.84, 10: 0.86 };
	const HALO: Record<number, { strength: number; tint: number }> = {
		0: { strength: 0.14, tint: 0xffe6bf },
		6: { strength: 0.1, tint: 0xfff0d6 },
		7: { strength: 0.2, tint: 0xfff0d6 },
		8: { strength: 0.28, tint: 0xffc07a },
		9: { strength: 0.26, tint: 0xa9bfff },
		10: { strength: 0.36, tint: 0xffd59a },
	};
	const HOP: Record<number, number> = { 7: 90, 8: 150, 9: 0, 10: 230 };
	const RISE_MS = 320;
	const DROP_MS = 380;
	// a title's delay before it drops in: the first after the scrim, a new level's after the old
	// title has gone
	const AFTER = { first: 120, swap: 220 };
	const OFF_MS = 240;
	const GIVE_MS = 260;
	const LEAVE_MS = 320;
	const SNORE_MS = 2600;
	const FALL_MS = 340;
	const HOP_MS = 460;
	const GROW_MS = 420;
	const BURST = 14;
	const RAIN = { tufts: 10, leaves: 16, storm: 14, stormLeaves: 10 };
	const SWEEP = 14;
	const SEEDS = 14;
	const SHAFTS = 4;
	// when the rabbit comes: on a spin after the scrim, on a total a little later
	const ARRIVE = { spin: 220, total: 650 };
	const TOTAL_SEEDS = 500;

	const context = getContext();
	const root = new PIXI.Container();
	// the scrim is one rectangle drawn once and stretched to the screen
	const dim = new PIXI.Graphics().rect(0, 0, 1, 1).fill(PALETTE.malam);
	const glow = new PIXI.Container();
	const air = new PIXI.Container();
	const bed = new PIXI.Container();
	root.addChild(dim, glow, air, bed);
	addLayer(root);
	const halo = glow.addChild(airSprite('halo'));

	// a line of the game's letters, with the UI font standing in where they lack a character
	const label = (
		font: string,
		size: number,
		fill: number,
		supports: (text: unknown) => boolean,
	) => {
		const drawn = new PIXI.BitmapText({ text: '', style: { fontFamily: font, fontSize: size } });
		const plain = new PIXI.Text({
			text: '',
			style: {
				fontFamily: FONT,
				fontSize: size * 0.92,
				fontWeight: '800',
				fill,
				stroke: { color: PALETTE.outline, width: size * 0.11, join: 'round' },
			},
		});
		const view = new PIXI.Container();
		drawn.anchor.set(0.5);
		plain.anchor.set(0.5);
		view.addChild(drawn, plain);
		let shown = '';
		return {
			view,
			get text() {
				return shown;
			},
			set(text: string) {
				if (text === shown) return;
				shown = text;
				const game = supports(text);
				drawn.visible = game;
				plain.visible = !game;
				(game ? drawn : plain).text = text;
			},
			// the scale at which the line fits the bed
			fit: () =>
				Math.min(
					1,
					(BED.halfWidth * 2 - 190) / Math.max(1, drawn.visible ? drawn.width : plain.width),
				),
			// the line's width and height at scale 1
			width: () => Math.max(1, drawn.visible ? drawn.width : plain.width),
			height: () => Math.max(1, drawn.visible ? drawn.height : plain.height),
		};
	};
	const fallen = label(TITLE_FONT, SIZE.title, 0xfff1d6, supportsTitleFont);
	const heading = label(TITLE_FONT, SIZE.title, 0xfff1d6, supportsTitleFont);
	const count = label(GAME_FONT, SIZE.amount, PALETTE.kilau, supportsGameFont);
	const banner = label(TITLE_FONT, SIZE.headline, 0xfff1d6, supportsTitleFont);
	bed.addChild(banner.view, fallen.view, heading.view, count.view);

	// the snore: three Z's, drawn (the title font has no Z)
	const snore = Array.from({ length: 3 }, () => {
		const z = new PIXI.Graphics();
		z.moveTo(-16, -18).lineTo(16, -18).lineTo(-16, 18).lineTo(16, 18);
		z.stroke({ color: PALETTE.outline, width: 17, cap: 'round', join: 'round' });
		z.moveTo(-16, -18).lineTo(16, -18).lineTo(-16, 18).lineTo(16, 18);
		z.stroke({ color: 0xfff1d6, width: 8, cap: 'round', join: 'round' });
		z.visible = false;
		return bed.addChild(z);
	});

	let rabbit: Rig | undefined;
	// the rabbit has landed (when), and whether it is asleep now
	let landed = 0;
	let asleep = false;
	// a reaction waiting for the rabbit to land, and the hop playing
	let waiting = 0;
	let hop = { at: 0, height: 0 };

	let seed = 20261204;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	// the burst leaves from both sides of the words and flies outward, so it never crosses them
	const burst = Array.from({ length: BURST }, (_, index) => {
		const side = index % 2 ? 1 : -1;
		const angle = (random() - 0.55) * 1.3;
		const reach = 300 + random() * 300;
		return {
			view: air.addChild(fluffGraphic()),
			late: random() * 110,
			from: { x: side * (300 + random() * 90), y: -60 + random() * 200 },
			x: side * Math.cos(angle) * reach,
			y: Math.sin(angle) * reach * 0.8,
			sway: 14 + random() * 18,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 3,
			size: 1.4 + random() * 0.8,
		};
	});
	// what falls from MEGA on (and in the storm at MAX): tufts and gold leaves over the whole screen
	type Faller = {
		view: PIXI.Container;
		leaf: PIXI.Sprite | undefined;
		storm: boolean;
		x: number;
		period: number;
		offset: number;
		sway: number;
		phase: number;
		turn: number;
		size: number;
	};
	const faller = (storm: boolean, leaf: boolean): Faller => {
		const sprite = leaf ? air.addChild(airSprite(storm ? 'leaf' : 'leafGold')) : undefined;
		return {
			view: sprite ?? air.addChild(fluffGraphic()),
			leaf: sprite,
			storm,
			x: random(),
			period: (leaf ? 4200 : 3200) + random() * 2400,
			offset: random(),
			sway: (leaf ? 60 : 26) + random() * 40,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 1.6,
			size: leaf ? 1.5 + random() * 0.6 : 1.2 + random() * 1.0,
		};
	};
	const rain = [
		...Array.from({ length: RAIN.tufts }, () => faller(false, false)),
		...Array.from({ length: RAIN.leaves }, () => faller(false, true)),
		...Array.from({ length: RAIN.storm }, () => faller(true, false)),
		...Array.from({ length: RAIN.stormLeaves }, () => faller(true, true)),
	];
	// SUPER's gust: green leaves swept across the screen from the left, low and high
	const sweep = Array.from({ length: SWEEP }, () => ({
		view: air.addChild(airSprite('leaf')),
		late: random() * 420,
		y: random(),
		lift: 80 + random() * 160,
		phase: random() * Math.PI * 2,
		size: 1.5 + random() * 0.6,
		spin: 0.7 + random() * 0.7,
	}));
	// EPIC and the total: dandelion seeds sail up and across, slowly, on a loop
	const seeds = Array.from({ length: SEEDS }, () => ({
		view: air.addChild(airSprite('seed')),
		x: random(),
		period: 7000 + random() * 4000,
		offset: random(),
		rise: 0.35 + random() * 0.3,
		sway: 20 + random() * 30,
		phase: random() * Math.PI * 2,
		size: 1.9 + random() * 0.6,
	}));
	// MEGA on (and the total): beams of low sun lean in from the upper left
	const shafts = Array.from({ length: SHAFTS }, (_, index) => ({
		view: glow.addChild(airSprite('shaft')),
		x: 0.12 + index * 0.21 + random() * 0.06,
		width: 0.1 + random() * 0.07,
		phase: random() * Math.PI * 2,
		strength: 0.7 + random() * 0.3,
	}));

	// the clock: when the scene began, when each level was reached, when each thump struck
	const born = performance.now();
	const reached: Record<number, number> = {};
	const thumps: { at: number; power: number }[] = [];
	let dropped = born;
	let delay = AFTER.first;
	let knocked = born;
	let fallenScale = 1;
	let gusted = 0;
	let dusk = false;
	let left = 0;
	let night = false;
	let flyFrom: { x: number; y: number; scale: number } | undefined;
	const field = winFieldOnce();
	const speed = () => stateBetDerived.timeScale();
	const total = () => banner.text !== '';
	// the highest level reached so far (0: a total under BIG)
	const top = () =>
		LEVELS.reduce(
			(high, step) => (reached[step] !== undefined ? step : high),
			reached[BIG] !== undefined ? BIG : 0,
		);

	// The rabbit reacts to a level with its rig's own animations: awake it perks up (`win`), asleep
	// it lifts an ear (`win_sleep`); at EPIC it dozes off into its sleep; at MAX it starts in its
	// sleep (`start`). A hop goes with SUPER, MEGA and MAX.
	const react = (step: number, now: number) => {
		if (!rabbit || !landed) {
			waiting = Math.max(waiting, step);
			return;
		}
		const play = (name: string, then: string) => {
			if (!rabbit?.hasAnimation(name)) return;
			rabbit.play(name, false, 0.12);
			if (rabbit.hasAnimation(then)) rabbit.queue(then, true, 0.2);
		};
		if (step === EPIC && !asleep) {
			asleep = true;
			play('doze', 'sleep');
		} else if (step === MAX) {
			asleep = true;
			play('start', 'sleep');
		} else play(asleep ? 'win_sleep' : 'win', asleep ? 'sleep' : 'idle');
		if (HOP[step] && flourish() > 0) hop = { at: now, height: HOP[step] };
	};

	$effect(() => {
		const now = performance.now();
		const to = level;
		untrack(() => {
			let hit = 0;
			for (let step = BIG; step <= to; step++) {
				if (reached[step] !== undefined) continue;
				// the first burst waits for the scrim; a level reached later strikes at once
				reached[step] = step === BIG && now - born < RISE_MS ? born + RISE_MS * 0.7 : now;
				hit = step;
			}
			// one thump and one reaction for the moment, however many levels it passed
			if (hit > BIG) {
				thumps.push({ at: now, power: hit === MAX ? 0.34 : 0.1 });
				// the bed and the meadow behind the scene take it too
				knock(hit === MAX ? 1 : 0.6);
				react(hit, now);
			}
			// the level's hit strikes with its burst; levels passed in one moment (a count finished at
			// once) are heard as the highest of them only (2026-12-05 audit: three hits stacked)
			if (hit) setTimeout(() => sfxWinLevel(hit), Math.max(0, reached[hit] - now));
		});
	});

	$effect(() => {
		const next = title;
		untrack(() => {
			if (next === heading.text) return;
			const now = performance.now();
			// the swap: the old title drops away at once, the new one comes in after it has gone
			if (heading.text) {
				fallen.set(heading.text);
				fallenScale = heading.view.scale.y;
				knocked = now;
				delay = AFTER.swap;
			}
			heading.set(next);
			dropped = now;
		});
	});

	$effect(() => count.set(amount));
	$effect(() => banner.set(headline));

	$effect(() => {
		if (!leaving) return;
		untrack(() => {
			if (left) return;
			left = performance.now();
			// a total's amount rises and fades where it stands: one airy breath
			if (banner.text !== '' && flourish() > 0) sfx('sfx_total_leave');
			if (dusk) void toMidday(700);
			dusk = false;
		});
	});

	const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
	// a line that has landed gives once: wider and lower, then back (one soft swing)
	const give = (age: number) => {
		const u = clamp01(age / GIVE_MS);
		return u > 0 && u < 1 ? Math.sin(Math.PI * u) * (1 - u) * 0.16 : 0;
	};
	// eases from one level's value to the next as levels are reached
	const byLevel = (
		table: Record<number, number>,
		since: (at: number) => number,
		lively: boolean,
	) => {
		let value = table[reached[BIG] !== undefined ? BIG : 0];
		for (const step of LEVELS) {
			if (reached[step] === undefined) continue;
			const share = lively ? cubicOut(clamp01(since(reached[step]) / GROW_MS)) : 1;
			value += (table[step] - value) * share;
		}
		return value;
	};

	const frame = (now: number) => {
		const layout = context.stateLayoutDerived.boardLayout();
		const canvas = context.stateLayoutDerived.canvasSizes();
		const unit = layout.scale;
		const lively = flourish() > 0;
		const since = (at: number) => (now - at) * speed();
		const isTotal = total();
		const tier = top();

		const gone = left ? clamp01(since(left) / LEAVE_MS) : 0;
		const rise = (lively ? cubicOut(clamp01(since(born) / RISE_MS)) : 1) * (1 - quadIn(gone));
		dim.scale.set(canvas.width, canvas.height);
		dim.alpha = byLevel(SCRIM, since, lively) * rise;
		air.alpha = 1 - gone;
		const fading = 1 - clamp01(gone / 0.4);

		// a thump: the bed dips and springs, the amount jumps
		let shake = 0;
		let jump = 0;
		for (const thump of thumps) {
			const age = since(thump.at);
			if (age < 0 || age > 520) continue;
			shake += thump.power * 110 * Math.exp(-age / 95) * Math.cos(age / 30);
			jump += thump.power * (1 - clamp01(age / 320)) ** 2;
		}
		if (!lively) shake = jump = 0;
		bed.position.set(layout.centre.x, layout.centre.y + shake * unit);
		bed.scale.set(unit);

		// the sizes, at scale 1 of the column: they grow with each level
		const grows = (step: number) =>
			reached[step] === undefined
				? 0
				: lively
					? cubicOut(clamp01(since(reached[step]) / GROW_MS))
					: 1;
		const grown = LEVELS.reduce((sum, step) => sum + grows(step), 0);
		const rabbitScale = 1 + GROW.rabbit * grown;
		const titleScale = heading.fit() * (0.86 + GROW.title * grown);
		const maxGrow = reached[MAX] !== undefined ? 1 + 0.2 * grows(MAX) : 1;
		const widest = (canvas.width * 0.94) / unit / count.width();
		const amountScale = Math.min(count.fit() * maxGrow, widest);
		const heights = {
			headline: isTotal ? banner.height() * banner.fit() : 0,
			rabbit: RABBIT.height * rabbitScale,
			title: heading.text ? heading.height() * titleScale : 0,
			amount: count.height() * amountScale,
		};
		const column =
			(heights.headline ? heights.headline + GAP.headline : 0) +
			heights.rabbit +
			GAP.rabbit +
			(heights.title ? heights.title + GAP.title : 0) +
			heights.amount;

		// the room for the column: the screen (a spin's win) or the panel down to PRESS TO CONTINUE
		// (a total), less the edges; a column too tall for it is made smaller as a whole
		const panelTop = (layout.panel.y - layout.centre.y) / unit;
		const screenTop = -layout.centre.y / unit;
		const screenBottom = (canvas.height - layout.centre.y) / unit;
		const from = (isTotal ? panelTop : Math.max(screenTop, panelTop - 60)) + GAP.edge;
		const slot = pressSlot(canvas, layout.panel, true);
		const to = isTotal
			? (slot.top - layout.centre.y) / unit - Math.max(GAP.press, (slot.height * 1.6) / unit)
			: Math.min(screenBottom, (layout.panel.y + layout.panel.height - layout.centre.y) / unit) -
				GAP.edge;
		const k = Math.min(1, (to - from) / column);
		let y = from + (to - from - column * k) / 2;
		const headlineY = y + (heights.headline * k) / 2;
		if (heights.headline) y += (heights.headline + GAP.headline) * k;
		const rabbitBottom = y + heights.rabbit * k;
		y = rabbitBottom + GAP.rabbit * k;
		const titleY = y + (heights.title * k) / 2;
		if (heights.title) y += (heights.title + GAP.title) * k;
		const amountY = y + (heights.amount * k) / 2;

		banner.view.position.set(0, headlineY);
		banner.view.scale.set(banner.fit() * k);
		banner.view.alpha = isTotal ? clamp01((since(born) - RISE_MS * 0.8) / 160) * fading : 0;

		// the light behind the column: it grows with the levels, amber at MEGA, moonlight at EPIC
		const glowing = byLevel(
			Object.fromEntries(Object.entries(HALO).map(([step, value]) => [step, value.strength])),
			since,
			lively,
		);
		halo.visible = true;
		halo.position.set(
			layout.centre.x,
			layout.centre.y + ((rabbitBottom - heights.rabbit * k * 0.5 + amountY) / 2) * unit,
		);
		halo.width = Math.min(canvas.width * 1.1, 1500 * k * unit);
		halo.height = (column * k + 420) * unit;
		halo.tint = HALO[tier]?.tint ?? HALO[0].tint;
		halo.alpha = glowing * rise * (lively ? 0.92 + 0.08 * Math.sin(now / 1500) : 1);

		// the title grows into its place (it never travels: on its way it would cross the rabbit or
		// the amount), gives as it lands and then breathes a little; the one before it shrinks away
		// where it stands and has gone before the new one shows
		const drop = lively
			? clamp01((since(dropped) - delay) / DROP_MS)
			: clamp01(since(dropped) - delay);
		const sinceLanding = since(dropped) - delay - DROP_MS;
		const squash = lively ? give(sinceLanding) : 0;
		const idle =
			lively && sinceLanding > 0 ? 0.015 * Math.sin((sinceLanding / 2800) * Math.PI * 2) : 0;
		heading.view.position.set(0, titleY);
		const shownTitle = titleScale * k * (1 + idle) * (lively ? 0.5 + 0.5 * backOut(drop) : 1);
		heading.view.scale.set(shownTitle * (1 + squash), shownTitle * (1 - squash));
		heading.view.alpha = heading.text ? clamp01(drop * 4) * rise * fading : 0;
		const off = clamp01(since(knocked) / OFF_MS);
		fallen.view.visible = fallen.text !== '' && off < 1;
		fallen.view.position.set(0, titleY);
		fallen.view.scale.set(fallenScale * (lively ? 1 - 0.35 * cubicOut(off) : 1));
		fallen.view.alpha = (1 - off) ** 2 * fading;

		// the amount: it breathes with the snore, jumps with a thump; on a total it rises and fades
		// where it stands as the scene leaves, a spin's win flies to the HUD's WIN field
		const snoring = reached[EPIC] ?? (isTotal && asleep && landed ? landed + 500 : undefined);
		const breath =
			lively && snoring !== undefined && now >= snoring
				? 0.03 * Math.sin((since(snoring) / SNORE_MS) * Math.PI * 2)
				: 0;
		const size = Math.min(amountScale * k * (1 + jump + breath), widest);
		let place = { x: 0, y: amountY, scale: size };
		if (left && lively) {
			if (isTotal) place = { ...place, y: amountY - 60 * cubicOut(gone) };
			else {
				flyFrom ??= place;
				const target = field();
				if (target) {
					const fly = cubicOut(gone);
					place = {
						x: flyFrom.x + ((target.x - layout.centre.x) / unit - flyFrom.x) * fly,
						y: flyFrom.y + ((target.y - layout.centre.y) / unit - flyFrom.y) * fly,
						scale: flyFrom.scale * (1 - 0.72 * fly),
					};
				}
			}
		}
		count.view.position.set(place.x, place.y);
		count.view.scale.set(place.scale);
		count.view.alpha = clamp01((since(born) - RISE_MS * 0.5) / 160) * (isTotal ? fading : 1);

		// the rabbit: it drops into its place (on a spin awake, on a total to sleep), then reacts to
		// each level; a hop is one rise and fall
		const arrive = born + (isTotal ? ARRIVE.total : ARRIVE.spin);
		if (now >= arrive) {
			if (!rabbit) {
				rabbit = createRig('rabbit_lie');
				if (rabbit) {
					bed.addChildAt(rabbit, bed.getChildIndex(fallen.view));
					if (rabbit.hasAnimation('idle')) rabbit.play('idle', true, 0);
				}
			}
			if (rabbit) {
				const fall = lively ? clamp01(since(arrive) / FALL_MS) : 1;
				const hopping = lively && hop.height ? clamp01(since(hop.at) / HOP_MS) : 1;
				const lift =
					hopping < 1 ? hop.height * Math.sin(Math.PI * hopping) * (1 - 0.15 * hopping) : 0;
				rabbit.position.set(0, rabbitBottom - (1 - quadIn(fall)) * 1100 - lift * k);
				rabbit.scale.set(rabbitScale * k);
				rabbit.alpha = fading;
				rabbit.timeScale = speed();
				if (fall >= 1 && !landed) {
					landed = now;
					asleep = isTotal;
					thumps.push({ at: now, power: 0.22 });
					if (lively) knock(0.8);
					const rest = asleep ? 'sleep' : 'idle';
					if (rabbit.hasAnimation('settle')) {
						rabbit.play('settle', false, 0);
						if (rabbit.hasAnimation(rest)) rabbit.queue(rest, true, 0.15);
					} else if (rabbit.hasAnimation(rest)) rabbit.play(rest, true, 0.15);
					if (waiting) {
						const step = waiting;
						waiting = 0;
						setTimeout(() => react(step, performance.now()), 700 / speed());
					}
				}
				if (hopping >= 1 && hop.height) {
					hop = { at: 0, height: 0 };
					if (lively) knock(0.5);
				}
			}
		}

		// MEGA: gusts in the tree, and the day turns to late afternoon
		if (reached[MEGA] !== undefined && !left) {
			if (!gusted || now - gusted > 2400) {
				gusted = now;
				gust();
			}
			if (!dusk && world.mix < 0.5) {
				dusk = true;
				void toFlopTime(1600);
			}
		}

		// EPIC: night falls and the rabbit snores
		if (reached[EPIC] !== undefined && !left && !night && world.mix >= 0.5) {
			night = true;
			void duskFor(1, 1);
		}
		snore.forEach((z, index) => {
			const on = lively && asleep && rabbit && snoring !== undefined && now >= snoring && !left;
			if (!on || !rabbit || snoring === undefined) {
				z.visible = false;
				return;
			}
			const share = (since(snoring) / SNORE_MS + index / 3) % 1;
			const s = rabbitScale * k;
			z.visible = since(snoring) / SNORE_MS + index / 3 >= 1;
			// out past the head and only a little up, so they stay in the rabbit's own space
			// (2026-12-07: rising high they crossed the total's headline)
			z.position.set(
				rabbit.position.x + (RABBIT.head + 70 + share * 190) * s,
				rabbit.position.y - (RABBIT.height * 0.62 + share * 90) * s,
			);
			z.scale.set((0.7 + share * 1.1) * s);
			z.rotation = -0.2 + 0.25 * Math.sin(share * 5);
			z.alpha = Math.min(1, share / 0.15, (1 - share) / 0.35);
		});

		// the beams: low sun from MEGA (and on a total, the coming morning's), moonlight from EPIC;
		// they breathe slowly and lean a little with the breeze
		const lightFrom = reached[MEGA] ?? (isTotal ? born + RISE_MS : undefined);
		const light = lightFrom !== undefined ? clamp01(since(lightFrom) / 1200) * (1 - gone) : 0;
		const moon = reached[EPIC] !== undefined ? clamp01(since(reached[EPIC]) / 1400) : 0;
		for (const shaft of shafts) {
			const breathe = 0.75 + 0.25 * Math.sin(now / 1900 + shaft.phase);
			const lean = lively ? 0.035 * Math.sin(now / 3100 + shaft.phase) : 0;
			shaft.view.visible = light > 0;
			shaft.view.position.set(canvas.width * shaft.x, -canvas.height * 0.08);
			shaft.view.rotation = -0.42 + lean;
			shaft.view.width = canvas.width * shaft.width;
			shaft.view.height = canvas.height * 1.45;
			shaft.view.tint = moon > 0.5 ? 0xa8bcff : isTotal ? 0xffe2b0 : 0xffc98a;
			shaft.view.alpha =
				light * shaft.strength * breathe * (isTotal ? 0.3 : 0.26) * (1 - 0.45 * moon);
		}

		// stuffing: a burst out to both sides of the words at BIG and at each thump after it (a
		// feature's total under BIG still gets the opening burst)
		const textY = heading.text ? (titleY + amountY) / 2 : amountY;
		const opening = reached[BIG] ?? (isTotal ? born + RISE_MS * 0.7 : Infinity);
		const struck = Math.max(opening, landed, ...thumps.map((thump) => thump.at));
		for (const item of burst) {
			const life = (since(struck) - item.late) / 1400;
			if (!lively || !(life > 0 && life < 1)) {
				item.view.visible = false;
				continue;
			}
			const fly = cubicOut(clamp01(life / 0.4));
			const swing = Math.sin(life * 7 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				layout.centre.x + (item.from.x + item.x * fly + swing * item.sway * life) * unit,
				layout.centre.y + (textY + item.from.y + item.y * fly + 300 * life * life) * unit,
			);
			// a tuft tumbles as it flies and puffs a little, wider then taller
			const puff = 0.1 * Math.sin(life * 16 + item.phase);
			const grow = unit * item.size * (0.5 + 0.5 * clamp01(life / 0.1));
			item.view.rotation = item.turn * (0.6 + life * 2.4) + swing * 0.25;
			item.view.scale.set(grow * (1 + puff), grow * (1 - puff));
			item.view.alpha = lifeAlpha(life, 0.05, 0.3);
		}

		// SUPER: one gust sweeps leaves across the screen, left to right
		const swept = lively && reached[SUPER] !== undefined ? since(reached[SUPER]) : -1;
		for (const leaf of sweep) {
			const life = (swept - leaf.late) / 1700;
			if (!(life > 0 && life < 1)) {
				leaf.view.visible = false;
				continue;
			}
			const across = quadIn(life) * 0.35 + life * 0.65;
			leaf.view.visible = true;
			leaf.view.position.set(
				-0.08 * canvas.width + across * canvas.width * 1.16,
				canvas.height * (0.2 + leaf.y * 0.65) - Math.sin(life * Math.PI) * leaf.lift * unit,
			);
			flutter(leaf.view, life, leaf.phase, airScale(unit, leaf.size), leaf.spin);
			leaf.view.alpha = lifeAlpha(life, 0.06, 0.2);
		}

		// MEGA on: tufts and gold leaves fall over the whole screen; MAX adds a storm of both
		const falling = lively && reached[MEGA] !== undefined ? since(reached[MEGA]) : -1;
		const storming = lively && reached[MAX] !== undefined ? since(reached[MAX]) : -1;
		for (const item of rain) {
			const raining = item.storm ? storming : falling;
			if (raining < 0) {
				item.view.visible = false;
				continue;
			}
			const turns = raining / item.period + item.offset;
			const share = turns % 1;
			const swing = Math.sin(share * (item.leaf ? 6 : 9) + item.phase);
			item.view.visible = true;
			item.view.position.set(
				item.x * canvas.width + swing * item.sway * unit,
				-60 * unit + (canvas.height + 120 * unit) * share,
			);
			if (item.leaf) flutter(item.leaf, turns, item.phase, airScale(unit, item.size), 0.6);
			else {
				const puff = 0.09 * Math.sin(turns * 23 + item.phase);
				item.view.rotation = item.turn * (1 + turns * 3.2) + swing * 0.3;
				item.view.scale.set(unit * item.size * (1 + puff), unit * item.size * (1 - puff));
			}
			// a piece comes in with the rain, and is not there before its first fall from the top
			item.view.alpha =
				turns - item.offset < 1 - item.offset && share > item.offset ? 0 : clamp01(raining / 500);
		}

		// EPIC and the total: dandelion seeds sail up and across on the night (or morning) air
		const sailing =
			lively && reached[EPIC] !== undefined
				? since(reached[EPIC])
				: lively && isTotal
					? since(born) - TOTAL_SEEDS
					: -1;
		for (const item of seeds) {
			if (sailing < 0) {
				item.view.visible = false;
				continue;
			}
			const turns = sailing / item.period + item.offset;
			const share = turns % 1;
			item.view.visible = true;
			item.view.position.set(
				canvas.width * (item.x * 1.05 - 0.12 + share * 0.3) +
					Math.sin(share * 7 + item.phase) * item.sway * unit,
				canvas.height * (0.95 - share * item.rise * 1.5),
			);
			sail(item.view, share, item.phase, airScale(unit, item.size));
			item.view.alpha =
				Math.min(1, share / 0.12, (1 - share) / 0.25) * clamp01(sailing / 600) * (1 - gone);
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
		return () => {
			cancelAnimationFrame(request);
			if (dusk) void toMidday(700);
		};
	});
</script>
