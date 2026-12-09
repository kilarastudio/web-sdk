<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import {
		BOARD_MIDDLE,
		BOARD_SIZES,
		CELL,
		FONT,
		PALETTE,
		ROWS,
		cellX,
		cellY,
	} from '../game/constants';
	import { hit } from '../game/impact.svelte';
	import { fluffGraphic } from '../game/feather';
	import { airScale, airSprite, flutter, lifeAlpha, sail } from '../game/airborne';
	import { GAME_FONT, supportsGameFont } from '../game/gameFont';
	import { gameLabel } from '../game/lettering';
	import { clamp01, cubicOut, flourish } from '../game/motion';
	import { rabbitBox, winningRabbits } from '../game/rabbits.svelte';
	import { winFieldOnce } from '../game/winField';
	import { sfx, sfxPaced, sfxSeeds, sfxWinLevel } from '../game/sfx';

	// A small win: its gold digits drop in one after another and bounce once (40 ms apart, 220 ms
	// each, so the whole amount stands within a third of a second and the round is no longer than
	// before), dandelion seeds lift off the cells that won and sail up (`feathers`; until
	// 2026-12-07 tufts of stuffing, which were then the only effect in the game), and when the
	// display ends the amount flies to the HUD's WIN field. An amount the game's font cannot set is
	// drawn whole in the UI font and fades in. Reduced motion: no drop, no seeds, no flight.
	// `title` and `level`: a free spin's BIG, SUPER or MEGA win, celebrated on the board without
	// stopping the feature (2026-12-07: the reviewers saw "a small label" with no show of its own).
	// The amount stands at once (the reward first); the name comes in over it 120 ms later and each
	// level has its own show, bigger with the level, all within the 1.5 s the win is shown:
	//   BIG    the name drops in and gives as it lands, the bed takes a knock, stuffing bursts out
	//          to both sides of the words
	//   SUPER  larger; the name swings in as it drops, a harder knock, and a gust carries leaves
	//          across the board behind the words
	//   MEGA   larger still; the name comes in from close up, two knocks, beams of low sun lean
	//          over the board for a moment, more stuffing and leaves
	// Everything in the air passes behind the words. The screen is not dimmed and nothing waits:
	// the full scene is kept for EPIC and MAX.
	// The amount stands on the board's middle row unless a rabbit the win runs through lies under
	// it: then it stands on the nearest row that leaves the rabbit in view (2026-12-07: the amount
	// hid the rabbit rolling over, and its number).
	type Props = {
		amount: string;
		size: number;
		feathers: boolean;
		leaving: boolean;
		title?: string;
		// the big level the name stands for (6 BIG, 7 SUPER, 8 MEGA)
		level?: number;
	};
	const { amount, size, feathers, leaving, title = '', level = 6 }: Props = $props();

	const STEP_MS = 40;
	const DROP_MS = 220;
	const SEED_MS = 1250;
	const LEAVE_MS = 300;
	// the font's glyphs overlap a little (build_font.py)
	const ADVANCE = 0.86;
	const MAX_SEEDS = 5;
	// board units a seed keeps from the board's inner edges (about half its own height)
	const SEED_ROOM = 40;
	// the soft shade under an amount with no name over it: below the bet, and above it. It was
	// 0.3 and 0.4, and a letter in the row behind read as part of the amount ("$1.92K", blind
	// review 2026-12-08; the user agreed to dim what is behind the amount, no panel)
	const SHADE = { below: 0.62, above: 0.7 };
	// the title: where it stands over the amount (font units of 100), when it starts to come in
	// and how long that takes
	const TITLE = { y: -122, after: 120, drop: 300 };
	// each named level's show: the name's height against the amount's, how far it drops, how
	// much it swings in or comes from close up, how much it gives as it lands, the knocks, and
	// what is in the air (tufts, leaves, beams of sun)
	const SHOWS = {
		6: {
			size: 62,
			from: 300,
			swing: 0,
			close: 0,
			give: 0.12,
			knocks: [0.6],
			tufts: 12,
			leaves: 0,
			sun: 0,
			shade: 0.46,
		},
		7: {
			size: 72,
			from: 380,
			swing: 0.2,
			close: 0,
			give: 0.16,
			knocks: [0.8],
			tufts: 14,
			leaves: 12,
			sun: 0,
			shade: 0.58,
		},
		8: {
			size: 84,
			from: 0,
			swing: 0,
			close: 0.8,
			give: 0.2,
			knocks: [1, 0.55],
			tufts: 14,
			leaves: 14,
			sun: 1,
			shade: 0.7,
		},
	} as const;
	const show = untrack(() => SHOWS[Math.min(8, Math.max(6, level)) as 6 | 7 | 8]);
	const KNOCK_GAP = 430;
	const LAYER = { 6: 'sfx_named_big', 7: 'sfx_named_super', 8: 'sfx_named_mega' } as const;
	const GIVE_MS = 260;

	const context = getContext();
	const root = new PIXI.Container();
	const line = new PIXI.Container();
	const glow = new PIXI.Container();
	const air = new PIXI.Container();
	// under a named win's words: a soft shade, so they stand clear of the symbols (no panel)
	const shade = airSprite('shade');
	root.addChild(shade, glow, air, line);
	addLayer(root);

	const glyphs: PIXI.BitmapText[] = [];
	const plain = new PIXI.Text({
		text: '',
		style: {
			fontFamily: FONT,
			fontSize: 100,
			fontWeight: '800',
			fill: PALETTE.kilau,
			stroke: { color: PALETTE.outline, width: 11, join: 'round' },
		},
	});
	plain.anchor.set(0.5);
	line.addChild(plain);
	const named = gameLabel(show.size);
	named.view.visible = false;
	line.addChild(named.view);
	$effect(() => {
		named.set(title);
		named.view.visible = title !== '';
	});
	// each character's place on the line, in font units of 100, centred
	let places: number[] = [];
	// the line's width in font units of 100
	let lineWidth = 0;
	let drawn = false;

	$effect(() => {
		const text = amount;
		untrack(() => {
			drawn = supportsGameFont(text);
			plain.visible = !drawn;
			if (!drawn) {
				plain.text = text;
				for (const glyph of glyphs) glyph.visible = false;
				return;
			}
			const characters = [...text];
			while (glyphs.length < characters.length) {
				const glyph = new PIXI.BitmapText({
					text: '',
					style: { fontFamily: GAME_FONT, fontSize: 100 },
				});
				glyph.anchor.set(0, 0.5);
				glyphs.push(line.addChild(glyph));
			}
			let x = 0;
			places = characters.map((character, index) => {
				const glyph = glyphs[index];
				glyph.text = character;
				const at = x;
				x += character.trim() ? glyph.width * ADVANCE : 26;
				return at;
			});
			const last = glyphs[characters.length - 1];
			const width = x + (last ? last.width * (1 - ADVANCE) : 0);
			lineWidth = width;
			places = places.map((at) => at - width / 2);
			glyphs.forEach((glyph, index) => (glyph.visible = index < characters.length));
		});
	});

	// The seeds: an accent, so the symbols' own win acts carry the win (2026-12-07 blind review:
	// two large seeds burst from every winning cell, low or high alike, and flew out over the
	// frame). Only a high symbol lets one go, a small one, at its own turn in the win; a line of
	// low symbols lets none. Each stays inside the bed's frame.
	let seed = 20261205;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	const cells = untrack(() =>
		feathers && flourish() > 0
			? context.stateGame.win.acts
					.filter((act) => act.name.startsWith('H'))
					.slice(0, MAX_SEEDS)
					.map((act) => ({ reel: act.reel, row: act.row, delay: act.delay ?? 0 }))
			: [],
	);
	const puffs = cells.map((cell) => {
		const start = cellY(cell.row) + CELL * 0.45;
		const side = random() < 0.5 ? -1 : 1;
		const x = side * (12 + random() * 26);
		const middle = cellX(cell.reel) + CELL / 2;
		return {
			view: air.addChild(airSprite('seed')),
			cell,
			start,
			// never past the frame: the board's inner edges, less the seed's own size
			x: Math.max(SEED_ROOM - middle, Math.min(BOARD_SIZES.width - SEED_ROOM - middle, x)),
			y: -Math.min(80 + random() * 40, start - SEED_ROOM),
			late: cell.delay + random() * 60,
			sway: 6 + random() * 8,
			phase: random() * Math.PI * 2,
			size: 1.15 + random() * 0.2,
		};
	});

	const lively0 = untrack(() => title !== '' && flourish() > 0);
	// the stuffing bursts out from both sides of the words, outward, never across them
	const burst = lively0
		? Array.from({ length: show.tufts }, (_, index) => {
				const side = index % 2 ? 1 : -1;
				const angle = (random() - 0.5) * 1.4;
				const reach = 220 + random() * 260;
				return {
					view: air.addChild(fluffGraphic()),
					late: random() * 90,
					from: side * (230 + random() * 60),
					fromY: -110 + random() * 150,
					x: side * Math.cos(angle) * reach,
					y: Math.sin(angle) * reach * 0.8,
					sway: 12 + random() * 16,
					phase: random() * Math.PI * 2,
					turn: (random() - 0.5) * 3,
					size: 1.5 + random() * 0.8,
				};
			})
		: [];
	// SUPER and MEGA: a gust carries leaves across the board, left to right, behind the words
	const leaves = lively0
		? Array.from({ length: show.leaves }, () => ({
				view: air.addChild(airSprite(level >= 8 ? 'leafGold' : 'leaf')),
				late: random() * 260,
				y: -420 + random() * 840,
				lift: 60 + random() * 120,
				phase: random() * Math.PI * 2,
				size: 1.5 + random() * 0.6,
				spin: 0.7 + random() * 0.7,
			}))
		: [];
	// MEGA: beams of low sun lean over the board for a moment
	const beams = untrack(() =>
		title !== '' && show.sun
			? [-1, 0, 1].map((index) => ({
					view: glow.addChild(airSprite('shaft')),
					x: index * 0.32 + (random() - 0.5) * 0.08,
					width: 0.2 + random() * 0.08,
					phase: random() * Math.PI * 2,
				}))
			: [],
	);

	// The row the amount stands on (board units from the board's top). Decided once, when the
	// amount first shows: of the rows' middles, the one where it covers least of the rabbits the
	// win runs through; among equals the one nearest the board's middle, the lower one first.
	let home: number | undefined;
	const homeRow = () => {
		const rabbits = winningRabbits().map(rabbitBox);
		if (!rabbits.length) return BOARD_MIDDLE.y;
		const k = size / 100;
		// the line's box about its place, in board units: digits about 100 font units tall, with
		// room for one digit more than now; a title stands over it
		const half = Math.max(210, (-(places[0] ?? 0) + 45) * k);
		const up = (title ? 34 - TITLE.y + show.size / 2 : 62) * k;
		const down = (title ? 34 + 62 : 62) * k;
		let best = BOARD_MIDDLE.y;
		let least = Infinity;
		for (let row = 0; row < ROWS; row++) {
			const y = cellY(row) + CELL / 2;
			const covered = rabbits.reduce(
				(sum, box) =>
					sum +
					Math.max(
						0,
						Math.min(box.right, BOARD_MIDDLE.x + half) - Math.max(box.left, BOARD_MIDDLE.x - half),
					) *
						Math.max(0, Math.min(box.bottom, y + down) - Math.max(box.top, y - up)),
				0,
			);
			// a row off the middle costs a little, the upper one a little more
			const cost = covered + Math.abs(y - BOARD_MIDDLE.y) + (y < BOARD_MIDDLE.y ? 1 : 0);
			if (cost < least) {
				least = cost;
				best = y;
			}
		}
		return best;
	};

	const born = performance.now();
	let left = 0;
	let knocks = 0;
	let from: { x: number; y: number } | undefined;
	const field = winFieldOnce();
	$effect(() => {
		if (leaving) untrack(() => (left ||= performance.now()));
	});

	const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

	const frame = (now: number) => {
		const layout = context.stateLayoutDerived.boardLayout();
		const unit = layout.scale;
		const lively = flourish() > 0;
		const age = (now - born) * stateBetDerived.timeScale();
		const gone = left ? clamp01(((now - left) * stateBetDerived.timeScale()) / LEAVE_MS) : 0;

		// the line: on its row in the board's middle, or on its way to the WIN field
		home ??= homeRow();
		const middle = { x: layout.centre.x, y: layout.y + home * unit };
		let at = { x: middle.x, y: middle.y };
		// a long amount (many digits, a long currency) is made smaller to fit the board and the screen
		const canvas = context.stateLayoutDerived.canvasSizes();
		const wide = Math.max(1, drawn ? lineWidth : plain.width);
		let scale = Math.min(
			(unit * size) / 100,
			Math.min(layout.width * 0.96, canvas.width * 0.94) / wide,
		);
		const to = left && lively ? field() : undefined;
		if (to) {
			from ??= at;
			const fly = cubicOut(gone);
			at = { x: from.x + (to.x - from.x) * fly, y: from.y + (to.y - from.y) * fly };
			scale *= 1 - 0.7 * fly;
		}
		// the title lands on the amount: both jump once, and the bed under them takes the knock
		// (MEGA's second knock follows a moment later, smaller)
		const landed = age - TITLE.after - TITLE.drop;
		const landing = landed / 320;
		while (named.view.visible && knocks < show.knocks.length && landed >= knocks * KNOCK_GAP) {
			hit(show.knocks[knocks], BOARD_MIDDLE);
			// heard on the same frames: the level's strum as the name lands, under it the show's
			// own layer (the thump, the tufts, SUPER's gust, MEGA's warm air), and MEGA's second knock
			if (knocks === 0) {
				sfxWinLevel(level);
				if (lively0) sfxPaced(LAYER[Math.min(8, Math.max(6, level)) as 6 | 7 | 8]);
			} else if (lively0) sfx('sfx_named_knock');
			knocks++;
		}
		const jump =
			named.view.visible && lively && landing > 0 && landing < 1
				? (show.give + 0.04) * (1 - landing) ** 2
				: 0;
		line.position.set(at.x, at.y + (named.view.visible ? 34 * unit : 0));
		line.scale.set(scale * (1 + jump));
		if (named.view.visible) {
			const drop = lively ? clamp01((age - TITLE.after) / TITLE.drop) : 1;
			const arrive = lively ? backOut(drop) : 1;
			// one soft swing as it lands: wider and lower, then back
			const u = clamp01(landed / GIVE_MS);
			const give = lively && u > 0 && u < 1 ? Math.sin(Math.PI * u) * (1 - u) * show.give : 0;
			const fit = named.fit(760) * (1 + show.close * (1 - arrive));
			named.view.position.set(0, TITLE.y - (1 - arrive) * show.from);
			named.view.rotation = -show.swing * (1 - arrive);
			named.view.scale.set(fit * (1 + give), fit * (1 - give));
			named.view.alpha = clamp01(drop * (show.close ? 3 : 5)) * (1 - gone);
		}
		// the stuffing and the leaves stand about the words' middle
		const words = { x: middle.x, y: middle.y - 20 * (size / 100) * unit };
		for (const item of burst) {
			const life = (landed + 60 - item.late) / 1100;
			if (!(life > 0 && life < 1)) {
				item.view.visible = false;
				continue;
			}
			const fly = cubicOut(clamp01(life / 0.38));
			const swing = Math.sin(life * 7 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				words.x + (item.from + item.x * fly + swing * item.sway * life) * unit,
				words.y + (item.fromY + item.y * fly + 300 * life * life) * unit,
			);
			const puff = 0.1 * Math.sin(life * 16 + item.phase);
			const grow = unit * item.size * (0.5 + 0.5 * clamp01(life / 0.1));
			item.view.rotation = item.turn * (0.6 + life * 2.4) + swing * 0.25;
			item.view.scale.set(grow * (1 + puff), grow * (1 - puff));
			item.view.alpha = lifeAlpha(life, 0.05, 0.3);
		}
		for (const leaf of leaves) {
			const life = (landed - leaf.late) / 1100;
			if (!(life > 0 && life < 1)) {
				leaf.view.visible = false;
				continue;
			}
			const across = life * 0.7 + life * life * 0.3;
			leaf.view.visible = true;
			leaf.view.position.set(
				layout.x + (-120 + across * (layout.width / unit + 240)) * unit,
				words.y + (leaf.y - Math.sin(life * Math.PI) * leaf.lift) * unit,
			);
			flutter(leaf.view, life, leaf.phase, airScale(unit, leaf.size), leaf.spin);
			leaf.view.alpha = lifeAlpha(life, 0.08, 0.25);
		}
		// the beams: in as the name lands, out before the win ends; they lean a little
		// the shade: under a named win's words, and (lighter, sized to the line) under every amount,
		// so digits never stand bare on the symbols (2026-12-07 blind review); it stays where the
		// amount stood when the amount flies to the WIN field, and fades
		shade.visible = !left || gone < 1;
		if (named.view.visible) {
			const k = size / 100;
			shade.position.set(middle.x, middle.y + (TITLE.y / 2 + 20) * k * unit);
			shade.width = Math.max(named.width() * named.fit(760), 600) * 1.5 * k * unit;
			shade.height = 520 * k * unit;
			shade.alpha = show.shade * clamp01(age / 160) * (1 - gone);
		} else {
			const resting = Math.min(
				(unit * size) / 100,
				Math.min(layout.width * 0.96, canvas.width * 0.94) / wide,
			);
			shade.position.set(middle.x, middle.y);
			// wide enough to take the symbols beside the amount into the shade with those behind it
			shade.width = Math.max(wide * 1.35 + 220, 1150) * resting;
			shade.height = 380 * resting;
			shade.alpha = (size < 130 ? SHADE.below : SHADE.above) * clamp01(age / 120) * (1 - gone);
		}
		const sun = clamp01((landed + 120) / 260) * (1 - clamp01((landed - 650) / 500)) * (1 - gone);
		for (const beam of beams) {
			beam.view.visible = sun > 0;
			if (!beam.view.visible) continue;
			beam.view.position.set(
				layout.centre.x + beam.x * layout.width,
				layout.y - layout.height * 0.25,
			);
			beam.view.rotation = -0.34 + (lively ? 0.03 * Math.sin(age / 700 + beam.phase) : 0);
			beam.view.width = layout.width * beam.width;
			beam.view.height = layout.height * 1.5;
			beam.view.tint = 0xffd49a;
			beam.view.alpha = 0.46 * sun;
		}

		plain.alpha = clamp01(age / 120);
		glyphs.forEach((glyph, index) => {
			if (!glyph.visible) return;
			const drop = lively ? clamp01((age - index * STEP_MS) / DROP_MS) : 1;
			glyph.position.set(places[index] ?? 0, -(1 - backOut(drop)) * 90);
			glyph.alpha = clamp01(drop * 4);
		});

		// a seed lifts off its symbol quickly, then sails up slower and slower, swaying a little,
		// and is gone before the frame
		for (const puff of puffs) {
			const life = (age - puff.late) / SEED_MS;
			if (!(life > 0 && life < 1)) {
				puff.view.visible = false;
				continue;
			}
			const out = cubicOut(life);
			puff.view.visible = true;
			puff.view.position.set(
				layout.x +
					(cellX(puff.cell.reel) +
						CELL / 2 +
						puff.x * out +
						Math.sin(life * 5 + puff.phase) * puff.sway * life) *
						unit,
				layout.y + (puff.start + puff.y * out) * unit,
			);
			sail(
				puff.view,
				life,
				puff.phase,
				airScale(unit, puff.size * (0.7 + 0.3 * clamp01(life / 0.15))),
			);
			puff.view.alpha = lifeAlpha(life, 0.1, 0.4);
		}
	};

	onMount(() => {
		// the seeds leave the cells: one quiet puff of air for all of them
		if (puffs.length) sfxSeeds();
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
