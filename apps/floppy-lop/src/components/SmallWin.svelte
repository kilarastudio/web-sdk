<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { getContextParent } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { CELL, FONT, PALETTE, cellX, cellY } from '../game/constants';
	import { fluffGraphic } from '../game/feather';
	import { GAME_FONT, supportsGameFont } from '../game/gameFont';
	import { clamp01, cubicOut, flourish } from '../game/motion';
	import { winFieldPoint } from '../game/winField';

	// A small win: its gold digits drop in one after another and bounce once (40 ms apart, 220 ms
	// each, so the whole amount stands within a third of a second and the round is no longer than
	// before), a few feathers puff out of the cells that won (`feathers`), and when the display
	// ends the amount flies to the HUD's WIN field. An amount the game's font cannot set is drawn
	// whole in the UI font and fades in. Reduced motion: no drop, no feathers, no flight.
	type Props = { amount: string; size: number; feathers: boolean; leaving: boolean };
	const { amount, size, feathers, leaving }: Props = $props();

	const STEP_MS = 40;
	const DROP_MS = 220;
	const PUFF_MS = 620;
	const LEAVE_MS = 300;
	// the font's glyphs overlap a little (build_font.py)
	const ADVANCE = 0.86;
	const MAX_CELLS = 8;

	const context = getContext();
	const root = new PIXI.Container();
	const line = new PIXI.Container();
	const air = new PIXI.Container();
	root.addChild(air, line);
	getContextParent().addToParent(root);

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
				const glyph = new PIXI.BitmapText({ text: '', style: { fontFamily: GAME_FONT, fontSize: 100 } });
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
			? context.stateGame.win.acts.slice(0, MAX_CELLS).map((act) => ({ reel: act.reel, row: act.row }))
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

	const born = performance.now();
	let left = 0;
	let from: { x: number; y: number } | undefined;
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

		// the line: on the board's middle, or on its way to the WIN field
		let at = { x: layout.centre.x, y: layout.centre.y };
		let scale = (unit * size) / 100;
		const to = left && lively ? winFieldPoint() : undefined;
		if (to) {
			from ??= at;
			const fly = cubicOut(gone);
			at = { x: from.x + (to.x - from.x) * fly, y: from.y + (to.y - from.y) * fly };
			scale *= 1 - 0.7 * fly;
		}
		line.position.set(at.x, at.y);
		line.scale.set(scale);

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
		return () => {
			cancelAnimationFrame(request);
			if (!root.destroyed) root.destroy({ children: true });
		};
	});
</script>
