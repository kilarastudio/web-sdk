<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { FONT, PALETTE, PANEL_SIZES } from '../game/constants';
	import { fluffGraphic } from '../game/feather';
	import { GAME_FONT, TITLE_FONT, supportsGameFont, supportsTitleFont } from '../game/gameFont';
	import { clamp01, cubicOut, flourish, quadIn } from '../game/motion';
	import { createRig, type Rig } from '../game/rig.svelte';
	import { duskFor, gust, toFlopTime, toMidday, world } from '../game/world.svelte';
	import { hit as knock } from '../game/impact.svelte';
	import { winFieldOnce } from '../game/winField';
	import { sfxWinLevel } from '../game/sfx';

	// A big win's scene: the deeper the sleep, the bigger the win (user, 2026-12-04: the win must
	// not be monotonous; "lakukan sesuai saranmu"). Each level adds one thing that happens, so a
	// level is seen, not only read:
	//   BIG    the screen dims a little, the title drops in over the board, the amount counts in
	//          gold, and a pillow's worth of stuffing bursts from the middle
	//   SUPER  the rabbit drops in above the title and falls asleep; everything thumps
	//   MEGA   tufts of stuffing rain over the whole screen, gusts go through the tree and the day turns to
	//          late afternoon
	//   EPIC   night falls: the sky deepens and the moon climbs, the rabbit snores (Z's rise from
	//          it) and the amount breathes with it
	//   MAX    the hardest thump, a second rain of feathers, and the amount grows
	// A new level's title drops in and knocks the old one off; the amount jumps and feathers burst
	// again.
	// The rabbit sleeps on the title's letters, so it rests on something. When the win ends the
	// amount flies to the HUD's WIN field. Everything is one clock read every frame; turbo
	// runs it faster, reduced motion leaves out the falls, the thumps and the feathers.
	// `leaving`: the win is over; the dim lifts and the day returns
	// `headline`: a line that stands at the top of the board from the start (FLOP TIME WON, on the
	// feature's total); the rest then sits a little lower. A `level` under BIG shows no title and
	// plays none of the levels' events. The total waits for a press, so its screen stays alive
	// for as long as it stands (2026-12-07: it froze once the count was done, and the reviewers
	// wait on it): at any level the rabbit drops in and falls asleep (on the title, or on the
	// amount when there is none), it snores, the amount breathes with it, and a few tufts of
	// stuffing keep drifting down.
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
	// board units, from the panel's middle
	const BED = {
		halfWidth: PANEL_SIZES.width / 2 + 34,
		halfHeight: PANEL_SIZES.height / 2 + 34,
		fold: 84,
	};
	const PLACE = { title: -84, amount: 104, headline: -394, lower: 150 };
	const SIZE = { title: 124, amount: 176, rabbit: 0.8, headline: 92 };
	const RISE_MS = 320;
	const DROP_MS = 380;
	const LEAVE_MS = 320;
	const SNORE_MS = 2600;
	const FALL_MS = 340;
	const BURST = 18;
	const RAIN = 26;
	// on a total: when the rabbit comes, how many tufts keep drifting down, and from when
	const TOTAL = { rabbit: 650, tufts: 9, rain: 700 };

	const context = getContext();
	const root = new PIXI.Container();
	const bed = new PIXI.Container();
	const dim = new PIXI.Graphics();
	const air = new PIXI.Container();
	root.addChild(dim, bed, air);
	addLayer(root);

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
	let asleep = false;

	let seed = 20261204;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	const burst = Array.from({ length: BURST }, (_, index) => {
		const angle = (index / BURST) * Math.PI * 2 + random() * 0.5;
		return {
			view: air.addChild(fluffGraphic()),
			late: random() * 110,
			x: Math.cos(angle) * (320 + random() * 330),
			y: Math.sin(angle) * (200 + random() * 220) - 120,
			sway: 14 + random() * 18,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 3,
			size: 1.5 + random() * 0.9,
		};
	});
	const rain = Array.from({ length: RAIN * 2 }, (_, index) => ({
		// the second half only falls from MAX on
		storm: index >= RAIN,
		view: air.addChild(fluffGraphic()),
		x: random(),
		period: 3200 + random() * 2200,
		offset: random(),
		sway: 26 + random() * 34,
		phase: random() * Math.PI * 2,
		turn: (random() - 0.5) * 1.6,
		size: 1.3 + random() * 1.1,
	}));

	// the clock: when the scene began, when each level was reached, when each thump struck
	const born = performance.now();
	const reached: Record<number, number> = {};
	const thumps: { at: number; power: number }[] = [];
	let dropped = born;
	let knocked = born;
	let landed = 0;
	let gusted = 0;
	let dusk = false;
	let left = 0;
	let night = false;
	let flyFrom: { x: number; y: number; scale: number } | undefined;
	const field = winFieldOnce();
	const speed = () => stateBetDerived.timeScale();

	$effect(() => {
		const now = performance.now();
		const to = level;
		untrack(() => {
			let hit = 0;
			for (let step = BIG; step <= to; step++) {
				if (reached[step] !== undefined) continue;
				// the first burst waits for the dim; a level reached later strikes at once
				reached[step] = step === BIG && now - born < RISE_MS ? born + RISE_MS * 0.7 : now;
				hit = step;
			}
			// one thump for the moment, however many levels it passed
			if (hit > BIG) {
				thumps.push({ at: now, power: hit === MAX ? 0.34 : 0.1 });
				// the bed and the meadow behind the scene take it too
				knock(hit === MAX ? 1 : 0.6);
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
			if (heading.text) {
				fallen.set(heading.text);
				knocked = now;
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
			if (dusk) void toMidday(700);
			dusk = false;
		});
	});

	const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

	// The board stays in view under the win (user, 2026-12-04: "bagaimana kalau background birunya
	// dihilangkan saja": a night-blue blanket over the board was built first and taken out). The
	// whole screen is dimmed a little so the letters stand clear of the symbols.
	const DIM = 0.42;
	const draw = (share: number) => {
		const canvas = context.stateLayoutDerived.canvasSizes();
		dim.clear();
		if (share <= 0) return;
		dim.rect(0, 0, canvas.width, canvas.height).fill({ color: PALETTE.malam, alpha: DIM * share });
	};

	const frame = (now: number) => {
		const layout = context.stateLayoutDerived.boardLayout();
		const canvas = context.stateLayoutDerived.canvasSizes();
		const unit = layout.scale;
		const lively = flourish() > 0;
		const since = (at: number) => (now - at) * speed();

		const gone = left ? clamp01(since(left) / LEAVE_MS) : 0;
		const rise = (lively ? cubicOut(clamp01(since(born) / RISE_MS)) : 1) * (1 - quadIn(gone));
		draw(rise);
		air.alpha = 1 - gone;
		const fading = 1 - clamp01(gone / 0.4);
		if (rabbit) rabbit.alpha = fading;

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

		const lower = banner.text ? PLACE.lower : 0;
		banner.view.position.set(0, PLACE.headline);
		banner.view.scale.set(banner.fit());
		banner.view.alpha = banner.text ? clamp01((since(born) - RISE_MS * 0.8) / 160) * fading : 0;

		// the title drops in; the one before it is knocked off, down and away
		const drop = lively ? clamp01((since(dropped) - 120) / DROP_MS) : 1;
		heading.view.position.set(0, PLACE.title + lower - (1 - backOut(drop)) * 460);
		heading.view.scale.set(heading.fit());
		heading.view.alpha = heading.text ? clamp01(drop * 5) * rise * fading : 0;
		const off = clamp01(since(knocked) / 420);
		fallen.view.visible = lively && fallen.text !== '' && off < 1;
		fallen.view.position.set(-90 * off, PLACE.title + lower + 560 * off * off);
		fallen.view.rotation = -0.5 * off;
		fallen.view.scale.set(fallen.fit());
		fallen.view.alpha = (1 - off * off) * fading;

		// the amount: it breathes with the snore from EPIC, grows at MAX, and flies to the HUD's WIN
		// field when the win ends
		// the snore starts at EPIC, or on a total once the rabbit is asleep
		const snoring = reached[EPIC] ?? (banner.text && asleep ? landed + 500 : undefined);
		const breath =
			lively && snoring !== undefined && now >= snoring
				? 0.03 * Math.sin((since(snoring) / SNORE_MS) * Math.PI * 2)
				: 0;
		const grown =
			reached[MAX] !== undefined ? 1 + 0.2 * cubicOut(clamp01(since(reached[MAX]) / 420)) : 1;
		const widest =
			(canvas.width * 0.94) / unit / Math.max(1, count.view.width / count.view.scale.x);
		const size = Math.min(count.fit() * grown, widest) * (1 + jump + breath);
		let place = { x: 0, y: PLACE.amount + lower, scale: size };
		if (left && lively) {
			flyFrom ??= place;
			const to = field();
			if (to) {
				const fly = cubicOut(gone);
				place = {
					x: flyFrom.x + ((to.x - layout.centre.x) / unit - flyFrom.x) * fly,
					y: flyFrom.y + ((to.y - layout.centre.y) / unit - flyFrom.y) * fly,
					scale: flyFrom.scale * (1 - 0.72 * fly),
				};
			}
		}
		count.view.position.set(place.x, place.y);
		count.view.scale.set(place.scale);
		count.view.alpha = clamp01((since(born) - RISE_MS * 0.5) / 160);

		// SUPER: the rabbit drops onto the bed (on a total it comes at any level)
		const bedtime = reached[SUPER] ?? (banner.text ? born + TOTAL.rabbit : undefined);
		if (bedtime !== undefined && now >= bedtime) {
			if (!rabbit) {
				rabbit = createRig('rabbit_lie');
				if (rabbit) {
					rabbit.scale.set(SIZE.rabbit);
					bed.addChildAt(rabbit, bed.getChildIndex(fallen.view));
					if (rabbit.hasAnimation('idle')) rabbit.play('idle', true, 0);
				}
			}
			if (rabbit) {
				const fall = lively ? clamp01(since(bedtime) / FALL_MS) : 1;
				// it sleeps on the title's letters, or on the amount's digits when there is no title
				const rest = heading.text
					? PLACE.title + lower - SIZE.title * 0.5 * heading.fit() + 22
					: PLACE.amount + lower - SIZE.amount * 0.5 * Math.min(count.fit() * grown, widest) + 2;
				rabbit.position.set(0, rest - (1 - quadIn(fall)) * 1100);
				if (fall >= 1 && !asleep) {
					asleep = true;
					landed = now;
					thumps.push({ at: now, power: 0.22 });
					knock(0.8);
					rabbit.timeScale = speed();
					if (rabbit.hasAnimation('settle')) {
						rabbit.play('settle', false, 0);
						if (rabbit.hasAnimation('sleep')) rabbit.queue('sleep', true, 0.15);
					} else if (rabbit.hasAnimation('sleep')) rabbit.play('sleep', true, 0.15);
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
			z.visible = since(snoring) / SNORE_MS + index / 3 >= 1;
			z.position.set(rabbit.position.x + 190 + share * 120, rabbit.position.y - 150 - share * 210);
			z.scale.set(0.7 + share * 1.1);
			z.rotation = -0.2 + 0.25 * Math.sin(share * 5);
			z.alpha = Math.min(1, share / 0.15, (1 - share) / 0.35);
		});

		// feathers: a burst from the middle at BIG and at each thump after it, rain from MEGA on
		// (a feature's total under BIG still gets the opening burst)
		const opening = reached[BIG] ?? (banner.text ? born + RISE_MS * 0.7 : Infinity);
		const struck = Math.max(opening, landed, ...thumps.map((thump) => thump.at));
		for (const item of burst) {
			const life = (since(struck) - item.late) / 1500;
			if (!lively || !(life > 0 && life < 1)) {
				item.view.visible = false;
				continue;
			}
			const fly = cubicOut(clamp01(life / 0.38));
			const swing = Math.sin(life * 7 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				layout.centre.x + (item.x * fly + swing * item.sway * life) * unit,
				layout.centre.y + (item.y * fly + 330 * life * life) * unit,
			);
			// a tuft tumbles as it flies and puffs a little, wider then taller
			const puff = 0.1 * Math.sin(life * 16 + item.phase);
			const grow = unit * item.size * (0.5 + 0.5 * clamp01(life / 0.1));
			item.view.rotation = item.turn * (0.6 + life * 2.4) + swing * 0.25;
			item.view.scale.set(grow * (1 + puff), grow * (1 - puff));
			item.view.alpha = Math.min(1, life / 0.05, (1 - life) / 0.3);
		}
		const falling = lively && reached[MEGA] !== undefined ? since(reached[MEGA]) : -1;
		const storming = lively && reached[MAX] !== undefined ? since(reached[MAX]) : -1;
		// a total's own slow fall of a few tufts, for as long as it stands
		const drifting = lively && banner.text ? since(born) - TOTAL.rain : -1;
		rain.forEach((item, index) => {
			const raining = item.storm
				? storming
				: falling >= 0
					? falling
					: index < TOTAL.tufts
						? drifting
						: -1;
			if (raining < 0) {
				item.view.visible = false;
				return;
			}
			const turns = raining / item.period + item.offset;
			const fallShare = turns % 1;
			const swing = Math.sin(fallShare * 9 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				item.x * canvas.width + swing * item.sway * unit,
				-60 * unit + (canvas.height + 120 * unit) * fallShare,
			);
			const puff = 0.09 * Math.sin(turns * 23 + item.phase);
			item.view.rotation = item.turn * (1 + turns * 3.2) + swing * 0.3;
			item.view.scale.set(unit * item.size * (1 + puff), unit * item.size * (1 - puff));
			// a feather comes in with the rain, and is not there before its first fall from the top
			item.view.alpha =
				turns - item.offset < 1 - item.offset && fallShare > item.offset
					? 0
					: clamp01(raining / 500);
		});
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
