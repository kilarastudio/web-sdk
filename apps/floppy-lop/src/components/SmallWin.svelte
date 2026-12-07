<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { BOARD_MIDDLE, CELL, FONT, PALETTE, ROWS, cellX, cellY } from '../game/constants';
	import { hit } from '../game/impact.svelte';
	import { fluffGraphic } from '../game/feather';
	import { GAME_FONT, supportsGameFont } from '../game/gameFont';
	import { gameLabel } from '../game/lettering';
	import { clamp01, cubicOut, flourish } from '../game/motion';
	import { rabbitBox, winningRabbits } from '../game/rabbits.svelte';
	import { winFieldOnce } from '../game/winField';

	// A small win: its gold digits drop in one after another and bounce once (40 ms apart, 220 ms
	// each, so the whole amount stands within a third of a second and the round is no longer than
	// before), a few feathers puff out of the cells that won (`feathers`), and when the display
	// ends the amount flies to the HUD's WIN field. An amount the game's font cannot set is drawn
	// whole in the UI font and fades in. Reduced motion: no drop, no feathers, no flight.
	// `title`: a free spin's big win, celebrated on the board without stopping the feature
	// (2026-12-07; the reviewers saw only a floating number): the level's name drops in over the
	// amount, both jump as it lands, and a pillow's worth of stuffing bursts from the middle. The
	// screen is not dimmed and nothing waits: the full scene is kept for MEGA and above.
	// The amount stands on the board's middle row unless a rabbit the win runs through lies under
	// it: then it stands on the nearest row that leaves the rabbit in view (2026-12-07: the amount
	// hid the rabbit rolling over, and its number).
	type Props = {
		amount: string;
		size: number;
		feathers: boolean;
		leaving: boolean;
		title?: string;
	};
	const { amount, size, feathers, leaving, title = '' }: Props = $props();

	const STEP_MS = 40;
	const DROP_MS = 220;
	const PUFF_MS = 620;
	const LEAVE_MS = 300;
	// the font's glyphs overlap a little (build_font.py)
	const ADVANCE = 0.86;
	const MAX_CELLS = 8;
	// the title: its height against the amount's (font units of 100), where it stands over it,
	// when it starts to drop and how long the drop takes
	const TITLE = { size: 62, y: -122, after: 120, drop: 300, from: 300 };
	const BURST = 14;

	const context = getContext();
	const root = new PIXI.Container();
	const line = new PIXI.Container();
	const air = new PIXI.Container();
	root.addChild(air, line);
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
	const named = gameLabel(TITLE.size);
	named.view.visible = false;
	line.addChild(named.view);
	$effect(() => {
		named.set(title);
		named.view.visible = title !== '';
	});
	// each character's place on the line, in font units of 100, centred
	let places: number[] = [];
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
			places = places.map((at) => at - width / 2);
			glyphs.forEach((glyph, index) => (glyph.visible = index < characters.length));
		});
	});

	// the cells that won, each with two feathers
	let seed = 20261205;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	const cells = untrack(() =>
		feathers && flourish() > 0
			? context.stateGame.win.acts
					.slice(0, MAX_CELLS)
					.map((act) => ({ reel: act.reel, row: act.row }))
			: [],
	);
	const puffs = cells.flatMap((cell) =>
		[-1, 1].map((side) => ({
			view: air.addChild(fluffGraphic()),
			cell,
			x: side * (30 + random() * 50),
			y: -(70 + random() * 70),
			late: random() * 90,
			turn: side * (0.4 + random() * 0.8),
			size: 0.9 + random() * 0.5,
		})),
	);

	const burst = untrack(() =>
		title && flourish() > 0
			? Array.from({ length: BURST }, (_, index) => {
					const angle = (index / BURST) * Math.PI * 2 + random() * 0.5;
					return {
						view: air.addChild(fluffGraphic()),
						late: random() * 90,
						x: Math.cos(angle) * (260 + random() * 280),
						y: Math.sin(angle) * (170 + random() * 190) - 90,
						sway: 12 + random() * 16,
						phase: random() * Math.PI * 2,
						turn: (random() - 0.5) * 3,
						size: 1.3 + random() * 0.8,
					};
				})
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
		const up = (title ? 34 - TITLE.y + TITLE.size / 2 : 62) * k;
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
	let struck = false;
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
		let scale = (unit * size) / 100;
		const to = left && lively ? field() : undefined;
		if (to) {
			from ??= at;
			const fly = cubicOut(gone);
			at = { x: from.x + (to.x - from.x) * fly, y: from.y + (to.y - from.y) * fly };
			scale *= 1 - 0.7 * fly;
		}
		// the title lands on the amount: both jump once, and the bed under them takes the knock
		const landing = (age - TITLE.after - TITLE.drop) / 320;
		if (named.view.visible && landing > 0 && !struck) {
			struck = true;
			hit(0.75, BOARD_MIDDLE);
		}
		const jump =
			named.view.visible && lively && landing > 0 && landing < 1 ? 0.16 * (1 - landing) ** 2 : 0;
		line.position.set(at.x, at.y + (named.view.visible ? 34 * unit : 0));
		line.scale.set(scale * (1 + jump));
		if (named.view.visible) {
			const drop = lively ? clamp01((age - TITLE.after) / TITLE.drop) : 1;
			named.view.position.set(0, TITLE.y - (1 - backOut(drop)) * TITLE.from);
			named.view.scale.set(named.fit(760));
			named.view.alpha = clamp01(drop * 5) * (1 - gone);
		}
		for (const item of burst) {
			const life = (age - TITLE.after - TITLE.drop * 0.8 - item.late) / 1300;
			if (!(life > 0 && life < 1)) {
				item.view.visible = false;
				continue;
			}
			const fly = cubicOut(clamp01(life / 0.38));
			const swing = Math.sin(life * 7 + item.phase);
			item.view.visible = true;
			item.view.position.set(
				middle.x + (item.x * fly + swing * item.sway * life) * unit,
				middle.y + (item.y * fly + 300 * life * life) * unit,
			);
			const puff = 0.1 * Math.sin(life * 16 + item.phase);
			const grow = unit * item.size * (0.5 + 0.5 * clamp01(life / 0.1));
			item.view.rotation = item.turn * (0.6 + life * 2.4) + swing * 0.25;
			item.view.scale.set(grow * (1 + puff), grow * (1 - puff));
			item.view.alpha = Math.min(1, life / 0.05, (1 - life) / 0.3);
		}

		plain.alpha = clamp01(age / 120);
		glyphs.forEach((glyph, index) => {
			if (!glyph.visible) return;
			const drop = lively ? clamp01((age - index * STEP_MS) / DROP_MS) : 1;
			glyph.position.set(places[index] ?? 0, -(1 - backOut(drop)) * 90);
			glyph.alpha = clamp01(drop * 4);
		});

		for (const puff of puffs) {
			const life = (age - puff.late) / PUFF_MS;
			if (!(life > 0 && life < 1)) {
				puff.view.visible = false;
				continue;
			}
			const out = cubicOut(life);
			puff.view.visible = true;
			puff.view.position.set(
				layout.x + (cellX(puff.cell.reel) + CELL / 2 + puff.x * out) * unit,
				layout.y + (cellY(puff.cell.row) + CELL / 2 + puff.y * out + 50 * life * life) * unit,
			);
			const swell = 0.12 * Math.sin(life * 12);
			puff.view.rotation = puff.turn * (out + life * 1.6);
			puff.view.scale.set(unit * puff.size * (1 + swell), unit * puff.size * (1 - swell));
			puff.view.alpha = Math.min(1, life / 0.1, (1 - life) / 0.4);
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
