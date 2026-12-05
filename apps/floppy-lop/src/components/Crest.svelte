<script lang="ts">
	import _ from 'lodash';
	import * as PIXI from 'pixi.js';
	import { onMount } from 'svelte';

	import { stateI18nDerived, stateUi } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { art, renderResolution } from '../game/art.svelte';
	import { FEATURE } from '../game/betModeMeta';
	import { FONT, PALETTE, REELS, ROWS } from '../game/constants';
	import { TITLE } from '../game/loader';
	import { clamp01, flourish, mixColor, quadIn } from '../game/motion';
	import { createRig, hasAnimation, RIG_CELL } from '../game/rig.svelte';
	import { reelView } from '../game/reels.svelte';
	import { cellKey } from '../game/stateGame.svelte';

	// The crest (style.md, Crest): the game's title with a row of three pillows under it,
	// in the open sky beside the board. With no character beside the board, it is what the eye
	// rests on there, and it changes every spin: each pillow that lands on the board fills
	// one of the three, and three start Flop Time (in Flop Time: five more spins). A fourth and
	// fifth pillow join the row. The pillows lie loose in the sky, with no frame round them (user,
	// 2026-12-05: boxes were "terlalu kaku dan static"): one not yet landed is the pillow's outline
	// sewn into the sky, bobbing a little; a landed one is the pillow's rig, which thumps down and then
	// breathes. The line under the row names what the pillows bring; in Flop Time it counts the
	// free spins.
	// It stands above the board on a tall screen and left of it on a wide one, and is left out
	// where neither has room.
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.boardLayout());
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	// the design, in crest units: the title, the row of patches, the line under them
	// (the patches are what changes, so they get the room: the title is no wider than their row)
	const WIDTH = 340;
	const TITLE_WIDTH = 300;
	const TITLE_HEIGHT = TITLE_WIDTH / TITLE.ratio;
	const SLOT = 118;
	const STEP = 106;
	const ROW_Y = TITLE_HEIGHT + 4;
	const LINE_Y = ROW_Y + SLOT + 10;
	const LINE_SIZE = 32;
	const HEIGHT = LINE_Y + LINE_SIZE + 6;
	const NEEDED = 3;
	// how strongly an empty place shows
	const SHADE = 0.9;
	// too small to read: left out
	const MIN_SCALE = 0.3;
	const MAX_SCALE = 0.85;

	// the pillows that count on the stopped columns: not one under a rabbit's blanket
	const pillows = $derived(
		_.sum(
			_.range(REELS).map((reel) =>
				reelView.spinning[reel]
					? 0
					: _.range(ROWS).filter(
							(row) =>
								reelView.board[reel][row + 1]?.name === 'S' &&
								!((context.stateGame.covers[cellKey({ reel, row })] ?? 0) > 0),
						).length,
			),
		),
	);

	const root = addLayer(new PIXI.Container());

	const title = new PIXI.Sprite();
	title.anchor.set(0.5, 0);
	title.position.set(WIDTH / 2, 0);
	root.addChild(title);

	// An empty place: the pillow's outline sewn into the sky with a running stitch (cream on the
	// outline colour, as on the quilt), over a pale cloth. A pillow's shape: four corners with the
	// sides drawn in between them.
	const drawShade = (graphics: PIXI.Graphics) => {
		const half = SLOT * 0.37;
		const corners = [
			[-half, -half],
			[half, -half],
			[half, half],
			[-half, half],
		];
		const points: [number, number][] = [];
		const PER_SIDE = 10;
		corners.forEach(([x1, y1], index) => {
			const [x2, y2] = corners[(index + 1) % 4];
			// the side's middle, pulled a fifth of the way to the centre
			const cx = ((x1 + x2) / 2) * 0.8;
			const cy = ((y1 + y2) / 2) * 0.8;
			for (let step = 0; step < PER_SIDE; step++) {
				const t = step / PER_SIDE;
				const u = 1 - t;
				points.push([
					u * u * x1 + 2 * u * t * cx + t * t * x2,
					u * u * y1 + 2 * u * t * cy + t * t * y2,
				]);
			}
		});
		graphics.poly(points.flat()).fill({ color: 0xffffff, alpha: 0.3 });
		const lay = () => {
			points.forEach(([x, y], index) => {
				if (index % 2) return;
				const [nx, ny] = points[(index + 1) % points.length];
				graphics.moveTo(x, y).lineTo(nx, ny);
			});
		};
		lay();
		graphics.stroke({ color: PALETTE.outline, width: 8, cap: 'round', alpha: 0.75 });
		lay();
		graphics.stroke({ color: 0xfff8e3, width: 4, cap: 'round' });
	};

	// a place in the row: the pillow's shade while it is empty, the pillow once it has landed (its
	// rig, or its still picture where the rig failed to load)
	const slots = _.range(REELS).map(() => {
		const view = new PIXI.Container();
		const shade = new PIXI.Graphics();
		drawShade(shade);
		const rig = createRig('S');
		const still = new PIXI.Sprite();
		still.anchor.set(0.5);
		const pillow = new PIXI.Container();
		if (rig) {
			rig.scale.set(SLOT / RIG_CELL);
			rig.position.set(0, SLOT / 2);
			rig.play('rest', false, 0);
			pillow.addChild(rig);
		} else pillow.addChild(still);
		view.addChild(shade, pillow);
		root.addChild(view);
		// `at`: when it was filled or emptied (ms on the clock); `shown`: how far it is in the row
		return { view, shade, pillow, rig, still, filled: false, at: -1e6, shown: 0 };
	});

	const line = new PIXI.Text({
		text: '',
		style: {
			fontFamily: FONT,
			fontSize: LINE_SIZE,
			fontWeight: '800',
			fill: 0xffffff,
			letterSpacing: 2,
			stroke: { color: PALETTE.outline, width: 8, join: 'round' },
		},
	});
	line.anchor.set(0.5, 0);
	line.position.set(WIDTH / 2, LINE_Y);
	root.addChild(line);

	const lineText = $derived(
		stateUi.freeSpinCounterShow
			? `${stateI18nDerived.translate('FREE SPINS')} ${stateUi.freeSpinCounterCurrent} / ${stateUi.freeSpinCounterTotal}`
			: FEATURE.toUpperCase(),
	);
	$effect(() => {
		line.text = lineText;
		line.scale.set(1);
		line.scale.set(Math.min(1, WIDTH / Math.max(1, line.width)));
	});

	// where it stands: the larger of the room above the board and the room left of it
	const place = $derived.by(() => {
		const { top, side } = stateUi.hudInset;
		const fit = (box: { x: number; y: number; width: number; height: number }) => {
			const scale = Math.min(box.width / WIDTH, box.height / HEIGHT, MAX_SCALE);
			return { scale, x: box.x + (box.width - WIDTH * scale) / 2, box };
		};
		const above = fit({
			x: 12,
			y: top + 4,
			width: canvas.width - 24,
			height: layout.panel.y - top - 12,
		});
		const beside = fit({
			x: side + 16,
			// under the sun and above the hammock
			y: layout.panel.y + layout.panel.height * 0.18,
			width: layout.panel.x - side - 32,
			height: layout.panel.height * 0.46,
		});
		if (above.scale >= beside.scale)
			return {
				scale: above.scale,
				x: above.x,
				// resting on the board's top edge
				y: above.box.y + above.box.height - HEIGHT * above.scale,
			};
		return {
			scale: beside.scale,
			x: beside.x,
			y: beside.box.y + (beside.box.height - HEIGHT * beside.scale) / 2,
		};
	});

	$effect(() => {
		root.scale.set(place.scale);
		root.position.set(place.x, place.y);
		// the title's and the pillow's pictures at the size they show here
		const pixels = place.scale * renderResolution();
		void art.request('ui/title', (viewBox) => Math.min(2, (TITLE_WIDTH * pixels) / viewBox.width));
	});
	$effect(() => {
		const texture = art.texture('ui/title');
		if (!texture) return;
		title.texture = texture;
		title.width = TITLE_WIDTH;
		title.height = TITLE_HEIGHT;
	});
	$effect(() => {
		const texture = art.texture('symbols/S');
		if (!texture) return;
		for (const slot of slots) {
			slot.still.texture = texture;
			slot.still.width = slot.still.height = SLOT;
		}
	});

	// it goes away and comes back with the board (the sunset into Flop Time and the sunrise out)
	const shown = $derived(context.stateGame.board.alpha);
	const visible = $derived(place.scale >= MIN_SCALE && shown > 0);
	$effect(() => {
		root.visible = visible;
		root.alpha = shown;
	});

	// The clock. The row bobs all the time, each pillow in its own turn. A pillow fills its place
	// as it lands on the board: it comes down in 220 ms, thumps (its rig's `land`) and breathes
	// (`wait`). It leaves as the next spin starts, and its shade comes back (180 ms). The line swells
	// once and turns gold when the third pillow is in.
	const FILL = { fall: 220, empty: 180, row: 200, line: 520 };
	const BOB = { period: 3200, rise: 3.5, lean: 0.035 };
	// the clock reads the count as a plain number, not the derived on every frame
	let pillowCount = 0;
	$effect(() => {
		pillowCount = pillows;
	});
	let lineAt = -1e6;
	let lineGold = false;
	let last = performance.now();
	onMount(() => {
		const tick = () => {
			const now = performance.now();
			const elapsed = now - last;
			last = now;
			if (!root.visible) {
				// a rig out of sight is not updated
				for (const slot of slots) if (slot.rig) slot.rig.autoUpdate = false;
				return;
			}
			const motion = flourish();
			// a fourth and fifth place join the row for a fourth and fifth pillow
			const count = Math.max(NEEDED, Math.min(REELS, pillowCount));
			let width = 0;
			slots.forEach((slot, index) => {
				const wanted = index < count ? 1 : 0;
				const step = elapsed / FILL.row;
				slot.shown +=
					Math.sign(wanted - slot.shown) * Math.min(step, Math.abs(wanted - slot.shown));
				width += slot.shown;
			});
			let x = WIDTH / 2 - ((width - 1) * STEP) / 2;
			slots.forEach((slot, index) => {
				const filled = index < pillowCount;
				if (filled !== slot.filled) {
					slot.filled = filled;
					slot.at = now;
					if (filled && slot.rig) {
						slot.rig.play('land', false, 0);
						slot.rig.queue(hasAnimation('S', 'wait') ? 'wait' : 'rest', true, 0.15);
					}
				}
				const since = now - slot.at;
				// the row is a loose fan: the outer pillows lean out and hang a little lower
				const off = (x + (slot.shown - 1) * (STEP / 2) - WIDTH / 2) / STEP;
				const wave = Math.sin((now / BOB.period + index * 0.23) * Math.PI * 2) * motion;
				slot.view.visible = slot.shown > 0;
				slot.view.alpha = slot.shown;
				slot.view.scale.set(0.6 + 0.4 * slot.shown);
				slot.view.position.set(
					WIDTH / 2 + off * STEP,
					ROW_Y + SLOT / 2 + off * off * 7 + wave * BOB.rise,
				);
				slot.view.rotation = off * 0.12 + wave * BOB.lean;
				x += STEP * slot.shown;
				if (slot.filled) {
					const fall = clamp01(since / FILL.fall);
					slot.pillow.visible = true;
					slot.pillow.alpha = clamp01(since / 90);
					slot.pillow.y = -(1 - quadIn(fall)) * 46 * motion;
					slot.shade.alpha = SHADE * (1 - clamp01(since / FILL.fall));
				} else {
					const gone = clamp01(since / FILL.empty);
					slot.pillow.visible = gone < 1;
					slot.pillow.alpha = 1 - gone;
					slot.pillow.y = 0;
					slot.shade.alpha = SHADE * gone;
				}
				if (slot.rig) slot.rig.autoUpdate = slot.view.visible && slot.pillow.visible;
			});
			const gold = pillowCount >= NEEDED;
			if (gold !== lineGold) {
				lineGold = gold;
				lineAt = now;
			}
			const turn = clamp01((now - lineAt) / 160);
			line.tint = mixColor(0xfff8e3, PALETTE.kilau, lineGold ? turn : 1 - turn);
			const swell = lineGold ? Math.sin(clamp01((now - lineAt) / FILL.line) * Math.PI) : 0;
			line.pivot.y = (-swell * 6 * motion) / Math.max(0.01, line.scale.y);
		};
		PIXI.Ticker.shared.add(tick);
		return () => PIXI.Ticker.shared.remove(tick);
	});
</script>
