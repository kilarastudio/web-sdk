<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount } from 'svelte';

	import { OnPressFullScreen } from 'components-layout';
	import { OnHotkey } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import config from '../game/config';
	import { art } from '../game/art.svelte';
	import { FEATURE, FLUFFLE } from '../game/betModeMeta';
	import { CELL, FONT, GAP, NUMBER_CAP, PALETTE } from '../game/constants';
	import { GAME_FONT, TITLE_FONT, supportsGameFont, supportsTitleFont } from '../game/gameFont';
	import { TITLE } from '../game/loader';
	import { clamp01, cubicOut, flourish, mixColor, quadIn } from '../game/motion';
	import { PAD_RADIUS } from '../game/bed';
	import { layStitches, stitchRect } from '../game/quilt';
	import { RABBIT_GROW } from '../game/rabbits.svelte';
	import { createRig, flopSheet, RIG_CELL } from '../game/rig.svelte';

	// The welcome screen, the first screen that stands in the meadow (after the studio intro and the
	// loading screen): the game's title, the top prize, and the game in three cards, each a small
	// piece of the board that plays what it says, so a player sees how the game pays before the
	// first spin.
	//   1  RABBIT WILDS  a rabbit sits on a cell, flops over onto the next, both cells turn wild,
	//                    and its number pops up over it
	//   2  FLOP TIME     three pillows land one after another
	//   3  FLUFFLE       a sleeping rabbit on Flop Time's blue cells, its number doubling
	// Cards stack as rows on a tall screen and stand side by side on a wide one. Everything is one
	// clock read every frame; reduced motion keeps the changes and leaves out the movement.
	type Props = { onpress: () => void };
	const props: Props = $props();

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	const t = stateI18nDerived.translate;
	const NAVY = PALETTE.outline;
	const CREAM = 0xfff8e3;
	const PATCH = 0xfbf5e1;
	const SEAM = 0x86b673;
	const QUILT = PALETTE.base.quilt;

	// the design boxes, in welcome units; each is scaled to fit the screen
	const TALL = { width: 600, card: { width: 580, height: 196 }, gap: 16, picture: 224 };
	const WIDE = { width: 1380, card: { width: 430, height: 334 }, gap: 26, picture: 140 };
	const TYPE = {
		heading: { tall: 30, wide: 30 },
		body: { tall: 20, wide: 23 },
		upTo: 28,
		amount: 92,
		prompt: 26,
	};

	const root = addLayer(new PIXI.Container());

	// --- the title and the top prize ---------------------------------------------------------

	const title = new PIXI.Sprite();
	title.anchor.set(0.5);
	root.addChild(title);

	const prize = new PIXI.Container();
	root.addChild(prize);
	// A short line over the meadow, in the game's own letters where they can set it (2026-12-07),
	// else in the UI font with the same outline. The cards' copy stays in the UI font: it is read,
	// not shouted, and it is translated.
	const words = (text: string, size: number, outline: number, weight: '700' | '800') =>
		supportsTitleFont(text)
			? new PIXI.BitmapText({ text, style: { fontFamily: TITLE_FONT, fontSize: size * 1.3 } })
			: new PIXI.Text({
					text,
					style: {
						fontFamily: FONT,
						fontSize: size,
						fontWeight: weight,
						fill: CREAM,
						letterSpacing: 2,
						stroke: { color: NAVY, width: outline, join: 'round' },
					},
				});
	const upTo = words(t('WIN UP TO'), TYPE.upTo, 8, '800');
	upTo.anchor.set(0.5, 0);
	prize.addChild(upTo);
	// the top prize in the game's gold digits, or the UI font where they lack a character
	const maxWin = `${stateI18nDerived.number(config.betModes.base.max_win)}x`;
	const amount = supportsGameFont(maxWin)
		? new PIXI.BitmapText({ text: maxWin, style: { fontFamily: GAME_FONT, fontSize: TYPE.amount } })
		: new PIXI.Text({
				text: stateI18nDerived.times(config.betModes.base.max_win),
				style: {
					fontFamily: FONT,
					fontSize: TYPE.amount * 0.9,
					fontWeight: '800',
					fill: PALETTE.kilau,
					stroke: { color: NAVY, width: 12, join: 'round' },
				},
			});
	amount.anchor.set(0.5, 0);
	prize.addChild(amount);

	// --- the cards -------------------------------------------------------------------------

	type Card = {
		view: PIXI.Container;
		patch: PIXI.Graphics;
		picture: PIXI.Container;
		// the picture's size in board units, before it is scaled into its card
		size: { width: number; height: number };
		heading: PIXI.Text;
		body: PIXI.Text;
	};

	const card = (heading: string, body: string, size: Card['size']): Card => {
		const view = new PIXI.Container();
		const patch = new PIXI.Graphics();
		const picture = new PIXI.Container();
		const headingText = new PIXI.Text({
			text: heading,
			style: { fontFamily: FONT, fontSize: 30, fontWeight: '800', fill: NAVY, letterSpacing: 1 },
		});
		const bodyText = new PIXI.Text({
			text: body,
			style: {
				fontFamily: FONT,
				fontSize: 21,
				fontWeight: '600',
				fill: 0x3a4766,
				wordWrap: true,
				// Chinese, Japanese and similar text has no spaces to wrap at
				breakWords: true,
			},
		});
		view.addChild(patch, picture, headingText, bodyText);
		root.addChild(view);
		return { view, patch, picture, size, heading: headingText, body: bodyText };
	};

	const PAIR = 2 * CELL + GAP;
	// the pillows stand a cell and its gap apart, as on the board (they overlapped, 168 apart, and
	// their SCATTER plaques ran into one word: blind review 6, 2026-12-09)
	const PILLOW_STEP = CELL + GAP;
	// a lying rabbit carries its number over its rump, as on the board (it stood over the middle,
	// on the rabbit's head: same review)
	const NUMBER_X = PAIR / 2 - CELL * 0.5;
	const cards = [
		card(
			t('RABBIT WILDS'),
			t(
				'The rabbit is wild. It flops onto 1 or 2 cells and multiplies every line through it by its number.',
			),
			{ width: PAIR, height: CELL + 70 },
		),
		card(
			FEATURE.toUpperCase(),
			t(
				'3 or more pillows start {spins} free spins. Sleeping rabbits stay put and keep their numbers.',
				{
					spins: 7,
				},
			),
			// with room for the outer two's tilt
			{ width: 2 * PILLOW_STEP + CELL * 1.08 + 50, height: CELL + 70 },
		),
		card(
			FLUFFLE.toUpperCase(),
			// in every Flop Time, not only the Fluffle mode that shares the name
			t(
				'In every {feature}, each new sleeper doubles the number of every rabbit already asleep, up to {cap}.',
				{ feature: FEATURE, cap: stateI18nDerived.times(NUMBER_CAP) },
			),
			{ width: PAIR, height: CELL + 70 },
		),
	];

	// a quilt cell, in board units: a patch with its running stitch
	const cell = (graphics: PIXI.Graphics, x: number, fill: number, stitch: number) => {
		graphics.clear();
		// a pad of the board's quilt under a rabbit: the same rounded corner
		graphics.roundRect(x, 0, CELL, CELL, PAD_RADIUS).fill(fill);
		layStitches(graphics, stitchRect(x + 12, 12, CELL - 24, CELL - 24, 16, 11)).stroke({
			color: stitch,
			width: 5,
			cap: 'round',
		});
	};

	// a rabbit's number, as it stands over a rabbit on the board
	const numberText = (fill: number) => {
		const text = new PIXI.Text({
			text: '',
			style: {
				fontFamily: FONT,
				fontSize: 84,
				fontWeight: '800',
				fill,
				stroke: { color: NAVY, width: 16, join: 'round' },
			},
		});
		text.anchor.set(0.5);
		return text;
	};

	// 1: a rabbit flops over two cells. Board units, the cells' top left at 0,0; above them room
	// for the number.
	const wild = (() => {
		const view = new PIXI.Container();
		view.position.set(-PAIR / 2, -CELL / 2 + 35);
		const cells = [new PIXI.Graphics(), new PIXI.Graphics()];
		view.addChild(...cells);
		const sit = createRig('rabbit_sit');
		const lie = createRig('rabbit_lie');
		const sheet = new PIXI.Sprite();
		sheet.anchor.set(0.5, 1);
		sheet.position.set(PAIR / 2, CELL);
		for (const rig of [sit, lie]) if (rig) view.addChild(rig);
		view.addChild(sheet);
		sit?.scale.set((CELL / RIG_CELL) * RABBIT_GROW.land);
		sit?.position.set(CELL / 2, CELL);
		lie?.scale.set((CELL / RIG_CELL) * RABBIT_GROW.flop);
		lie?.position.set(PAIR / 2, CELL);
		const number = numberText(QUILT.stitch);
		number.position.set(NUMBER_X, 50);
		number.text = '×3';
		view.addChild(number);
		cards[0].picture.addChild(view);
		sit?.play('idle', true, 0);
		lie?.play('idle', true, 0);

		// the loop, in ms: sitting, the flop, lying with its number, then it fades and starts again
		const SIT = 1300;
		const FADE = 280;
		const LIE = 2200;
		// the cell under the sitting rabbit is wild already; the next turns wild as it comes down
		cell(cells[0], 0, PALETTE.base.wild, SEAM);
		let drawnCover = -1;
		return (ms: number) => {
			const flop = flopSheet();
			// without the sheet the rabbit simply lies there with its number
			if (!flop) {
				if (sit) sit.visible = false;
				if (drawnCover !== 1) cell(cells[1], CELL + GAP, PALETTE.base.wild, SEAM);
				drawnCover = 1;
				return;
			}
			const frames = flop.textures.length;
			const flopMs = (frames / flop.fps) * 1000;
			const loop = SIT + flopMs + LIE + FADE;
			const at = ms % loop;
			const flopping = at >= SIT && at < SIT + flopMs;
			const lying = at >= SIT + flopMs;
			const cover = Math.round(clamp01((at - SIT - flopMs * 0.45) / (flopMs * 0.4)) * 20) / 20;
			if (cover !== drawnCover) {
				cell(cells[1], CELL + GAP, mixColor(PALETTE.base.cells[1], PALETTE.base.wild, cover), SEAM);
				drawnCover = cover;
			}
			if (sit) sit.visible = sit.autoUpdate = !flopping && !lying;
			if (lie) lie.visible = lie.autoUpdate = lying;
			sheet.visible = flopping;
			if (flopping) {
				const frame = Math.min(frames - 1, Math.floor(((at - SIT) / 1000) * flop.fps));
				sheet.texture = flop.textures[frame];
				sheet.scale.set(PAIR / sheet.texture.width);
			}
			// the number pops in once it lies
			const since = at - SIT - flopMs;
			number.visible = lying;
			number.scale.set(1 + 0.35 * Math.sin(clamp01(since / 260) * Math.PI) * flourish());
			number.alpha = clamp01(since / 120);
			// the loop fades out at its end and in at its start
			view.alpha = Math.min(clamp01(at / FADE), 1 - clamp01((at - (loop - FADE)) / FADE));
		};
	})();

	// 2: three pillows land one after another, a beat apart, then rest
	const pillows = (() => {
		const view = new PIXI.Container();
		view.position.set(-PILLOW_STEP - CELL / 2, -CELL / 2 + 35);
		cards[1].picture.addChild(view);
		const scale = (CELL / RIG_CELL) * 1.08;
		const rigs = [0, 1, 2].map((index) => {
			const rig = createRig('S');
			if (!rig) {
				const still = new PIXI.Sprite(art.texture('symbols/S'));
				still.anchor.set(0.5);
				still.width = still.height = CELL * 1.08;
				still.position.set(CELL / 2 + index * PILLOW_STEP, CELL / 2);
				view.addChild(still);
				return undefined;
			}
			rig.scale.set(scale);
			rig.position.set(CELL / 2 + index * PILLOW_STEP, CELL / 2 + (RIG_CELL / 2) * scale);
			rig.rotation = ((index - 1) * 7 * Math.PI) / 180;
			view.addChild(rig);
			rig.play('rest', false, 0);
			return rig;
		});
		const BEAT = 260;
		const LOOP = 4200;
		const FALL = 220;
		// the loop in which each pillow last landed
		const landed = [-1, -1, -1];
		return (ms: number) => {
			const at = ms % LOOP;
			const loop = Math.floor(ms / LOOP);
			// they fade away together at the loop's end
			view.alpha = 1 - clamp01((at - (LOOP - 320)) / 320);
			rigs.forEach((rig, index) => {
				if (!rig) return;
				const start = 300 + index * BEAT;
				// it comes down from above (unless motion is reduced) and lands; out of sight before
				const fall = clamp01((at - start) / FALL);
				rig.alpha = at >= start ? 1 : 0;
				rig.autoUpdate = at >= start;
				rig.pivot.y = ((1 - quadIn(fall)) * 60 * flourish()) / scale;
				if (fall >= 1 && landed[index] !== loop) {
					landed[index] = loop;
					rig.play('land', false, 0);
					rig.queue('rest', true, 0.1);
				}
			});
		};
	})();

	// 3: a sleeping rabbit on Flop Time's blue cells; each time a rabbit would join, its number
	// doubles: the old one lifts off and the new one drops into its place
	const fluffle = (() => {
		const view = new PIXI.Container();
		view.position.set(-PAIR / 2, -CELL / 2 + 35);
		const cells = [new PIXI.Graphics(), new PIXI.Graphics()];
		cell(cells[0], 0, PALETTE.flop.wild, PALETTE.flop.quilt.seam);
		cell(cells[1], CELL + GAP, PALETTE.flop.wild, PALETTE.flop.quilt.seam);
		view.addChild(...cells);
		const rig = createRig('rabbit_lie');
		if (rig) {
			rig.scale.set((CELL / RIG_CELL) * RABBIT_GROW.flop);
			rig.position.set(PAIR / 2, CELL);
			view.addChild(rig);
			rig.play('sleep', true, 0);
		} else {
			const still = new PIXI.Sprite(art.texture('rabbit/flop'));
			still.anchor.set(0.5, 1);
			still.position.set(PAIR / 2, CELL);
			still.scale.set((CELL / 200) * RABBIT_GROW.flop);
			view.addChild(still);
		}
		const now = numberText(PALETTE.flop.quilt.stitch);
		const old = numberText(PALETTE.flop.quilt.stitch);
		for (const text of [now, old]) text.position.set(NUMBER_X, 50);
		view.addChild(old, now);
		cards[2].picture.addChild(view);
		const STEPS = [2, 4, 8, 16];
		const HOLD = 1150;
		const SWAP = 420;
		return (ms: number) => {
			const step = HOLD + SWAP;
			const index = Math.floor(ms / step) % STEPS.length;
			const at = ms % step;
			const next = STEPS[index];
			const before = index === 0 ? 0 : STEPS[index - 1];
			now.text = `×${next}`;
			old.text = `×${before}`;
			const swap = clamp01(at / SWAP);
			const motion = flourish();
			// back to ×2: the number simply shows again
			const off = quadIn(clamp01(swap / 0.45));
			const on = cubicOut(clamp01((swap - 0.45) / 0.55));
			old.visible = before > 0 && swap < 1;
			old.y = 50 - 70 * off * motion;
			old.alpha = 1 - off;
			now.y = 50 - 90 * (1 - on) * motion;
			now.alpha = clamp01((swap - 0.45) / 0.15);
			now.scale.set(1 + 0.25 * Math.sin(on * Math.PI) * motion);
		};
	})();

	// --- the prompt ------------------------------------------------------------------------

	const prompt = words(stateI18nDerived.translate('PRESS TO CONTINUE'), TYPE.prompt, 6, '700');
	prompt.anchor.set(0.5);
	root.addChild(prompt);

	// --- layout ----------------------------------------------------------------------------

	// a text's scale at which it fits the box
	const fitText = (text: PIXI.Text | PIXI.BitmapText, width: number, height = Infinity) => {
		text.scale.set(1);
		const scale = Math.min(1, width / Math.max(1, text.width), height / Math.max(1, text.height));
		text.scale.set(scale);
	};

	const drawPatch = (graphics: PIXI.Graphics, width: number, height: number) => {
		graphics.clear();
		graphics.roundRect(-width / 2, -height / 2, width, height, 14).fill(PATCH);
		graphics
			.roundRect(-width / 2, -height / 2, width, height, 14)
			.stroke({ color: NAVY, width: 5 });
		layStitches(
			graphics,
			stitchRect(-width / 2 + 11, -height / 2 + 11, width - 22, height - 22, 13, 9),
		).stroke({
			color: SEAM,
			width: 3,
			cap: 'round',
		});
	};

	// where each part stands, in design units, and the design's height
	let design = { width: TALL.width, height: 0 };
	// the rest position of each part, which the entrance offsets
	const rest = new Map<PIXI.Container, { x: number; y: number }>();
	const place = (view: PIXI.Container, x: number, y: number) => {
		view.position.set(x, y);
		rest.set(view, { x, y });
	};

	const layout = (wide: boolean) => {
		const box = wide ? WIDE : TALL;
		const titleTexture = art.texture('ui/title');
		if (titleTexture) title.texture = titleTexture;
		const titleWidth = wide ? 360 : 380;
		title.width = titleWidth;
		title.height = titleWidth / TITLE.ratio;
		let y = 0;
		place(title, box.width / 2, y + title.height / 2);
		y += title.height + (wide ? 8 : 14);
		place(prize, box.width / 2, y);
		upTo.position.set(0, 0);
		fitText(upTo, box.width * 0.8);
		amount.position.set(0, upTo.height + 2);
		amount.scale.set(1);
		amount.scale.set(Math.min(1, (box.width * 0.9) / Math.max(1, amount.width)));
		y += upTo.height + 2 + amount.height + (wide ? 24 : 22);

		const { width, height } = box.card;
		cards.forEach((card, index) => {
			drawPatch(card.patch, width, height);
			card.heading.style.fontSize = wide ? TYPE.heading.wide : TYPE.heading.tall;
			card.body.style.fontSize = wide ? TYPE.body.wide : TYPE.body.tall;
			card.body.style.lineHeight = (wide ? TYPE.body.wide : TYPE.body.tall) * 1.3;
			if (wide) {
				// picture above, then the heading and the text, centred
				const pictureHeight = box.picture;
				const scale = Math.min((width - 60) / card.size.width, pictureHeight / card.size.height);
				card.picture.scale.set(scale);
				card.picture.position.set(0, -height / 2 + 24 + pictureHeight / 2);
				card.heading.anchor.set(0.5, 0);
				card.heading.position.set(0, -height / 2 + 24 + pictureHeight + 14);
				fitText(card.heading, width - 50);
				card.body.anchor.set(0.5, 0);
				card.body.style.align = 'center';
				card.body.style.wordWrapWidth = width - 50;
				card.body.position.set(0, card.heading.y + card.heading.height + 8);
				fitText(card.body, width - 50, height / 2 - card.body.y - 18);
				place(card.view, box.width / 2 + (index - 1) * (width + box.gap), y + height / 2);
			} else {
				// picture on the left, the heading and the text beside it
				const pictureWidth = box.picture;
				const scale = Math.min(pictureWidth / card.size.width, (height - 30) / card.size.height);
				card.picture.scale.set(scale);
				card.picture.position.set(-width / 2 + 18 + pictureWidth / 2, 0);
				const left = -width / 2 + 18 + pictureWidth + 18;
				const textWidth = width / 2 - 24 - left;
				card.heading.anchor.set(0, 0);
				card.heading.position.set(left, -height / 2 + 22);
				fitText(card.heading, textWidth);
				card.body.anchor.set(0, 0);
				card.body.style.align = 'left';
				card.body.style.wordWrapWidth = textWidth;
				card.body.position.set(left, card.heading.y + card.heading.height + 6);
				fitText(card.body, textWidth, height / 2 - card.body.y - 18);
				place(card.view, box.width / 2, y + height / 2 + index * (height + box.gap));
			}
		});
		// the three descriptions keep one size: the smallest any of them needs to fit
		const bodyScale = Math.min(...cards.map((card) => card.body.scale.x));
		for (const card of cards) card.body.scale.set(bodyScale);
		y += wide ? height : 3 * height + 2 * box.gap;
		y += wide ? 34 : 30;
		fitText(prompt, box.width * 0.9);
		place(prompt, box.width / 2, y + prompt.height / 2);
		y += prompt.height;
		design = { width: box.width, height: y };
	};

	// laid out again when the screen's shape or size changes (and once the title's picture is in)
	$effect(() => {
		const wide = canvas.width >= canvas.height * 1.15;
		void art.texture('ui/title');
		layout(wide);
		const margin = Math.min(canvas.width, canvas.height) * 0.04;
		const scale = Math.min(
			(canvas.width - 2 * margin) / design.width,
			(canvas.height - 2 * margin) / design.height,
			wide ? 1.15 : 1.6,
		);
		root.scale.set(scale);
		root.position.set(
			(canvas.width - design.width * scale) / 2,
			(canvas.height - design.height * scale) / 2,
		);
	});

	// --- the clock -------------------------------------------------------------------------

	// The entrance: the title settles from a little above, the prize pops, the cards rise one after
	// another; then the prompt breathes. Reduced motion: they only fade in.
	const ENTER = { title: 0, prize: 160, cards: 300, cardStep: 110, prompt: 760 };
	const entrance = (view: PIXI.Container, ms: number, start: number, rise: number) => {
		const at = rest.get(view);
		if (!at) return;
		const progress = cubicOut(clamp01((ms - start) / 380));
		view.alpha = progress;
		view.position.set(at.x, at.y + (1 - progress) * rise * flourish());
	};

	onMount(() => {
		const began = performance.now();
		const tick = () => {
			const ms = performance.now() - began;
			entrance(title, ms, ENTER.title, -30);
			entrance(prize, ms, ENTER.prize, 0);
			prize.scale.set(1 + 0.12 * (1 - cubicOut(clamp01((ms - ENTER.prize) / 420))) * flourish());
			cards.forEach((card, index) =>
				entrance(card.view, ms, ENTER.cards + index * ENTER.cardStep, 36),
			);
			const shown = clamp01((ms - ENTER.prompt) / 300);
			prompt.alpha = shown * (0.72 + 0.28 * Math.cos(((ms - ENTER.prompt) / 1700) * Math.PI * 2));
			// the cards' pictures start playing as they come in
			const play = ms - ENTER.cards;
			if (play > 0) {
				wild(play);
				pillows(play);
				fluffle(play);
			}
		};
		PIXI.Ticker.shared.add(tick);
		return () => PIXI.Ticker.shared.remove(tick);
	});
</script>

<OnHotkey hotkey="Space" onpress={() => props.onpress()} />
<OnPressFullScreen onpress={() => props.onpress()} />
