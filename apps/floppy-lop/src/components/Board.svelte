<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { AlphaFilter } from 'pixi.js';
	import { onMount } from 'svelte';

	import { Container, Rectangle, createContextParent } from 'pixi-svelte';
	import { TITLE_FONT } from '../game/gameFont';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { art, renderResolution } from '../game/art.svelte';
	import {
		forEachReelItem,
		isReelsAnimating,
		landPoseAt,
		reelView,
		slamSpin,
	} from '../game/reels.svelte';
	import { cellKey } from '../game/stateGame.svelte';
	import { world } from '../game/world.svelte';
	import { sfx } from '../game/sfx';
	import { clamp01, flourish, mixColor, onFrame } from '../game/motion';
	import { fadingNight, marks } from '../game/marks.svelte';
	import { sceneTexture } from '../game/scene.svelte';
	import {
		CONTACT_GROW,
		PAD_RADIUS,
		SHADOW_GROW,
		destroyBedTextures,
		makeBedTextures,
	} from '../game/bed';
	import { joltAt, liftAt, trembleAt } from '../game/impact.svelte';
	import { REST_POSE, popLift, popShift, popAt, winPop } from '../game/winPop';
	import {
		BOARD_SIZES,
		CELL,
		FRAME,
		GAP,
		PALETTE,
		PANEL_PAD,
		PANEL_SIZES,
		REELS,
		ROWS,
		SYMBOL_SCALE,
		cellX,
		cellY,
	} from '../game/constants';
	import type { Cell, RawSymbol } from '../game/types';
	import Rabbits from './Rabbits.svelte';
	import WinRigs from './WinRigs.svelte';
	import { hasRig } from '../game/rig.svelte';
	import LaneFeathers from './LaneFeathers.svelte';
	import TriggerFeathers from './TriggerFeathers.svelte';
	import { breezePoseAt, startIdle } from '../game/idle.svelte';

	// The board (style.md, Board): the rabbit's bed. A painted wooden frame with a post at each
	// corner stands in the meadow and throws a shadow on the grass; in it lies a tufted quilt whose
	// pads are the cells, stuffed and in two alternating tones. A cell a pillow has landed on is a
	// night-blue pad; a cell under a rabbit has the wild tone (a pale blue blanket in Flop Time). A
	// winning pad swells, turns warm and is piped round with gold, a gold ribbon runs along a
	// winning line, and what did not win goes into a warm dusk shade. A column that may bring the
	// last pillow stands in a shaft of light while the rest of the bed dims and trembles, more the
	// longer it is awaited. What lands on the bed knocks it (game/impact.svelte.ts).
	// Everything is drawn in board units (a cell is 200) and the board is scaled to the room the
	// HUD leaves (stateLayout.ts).
	//
	// Performance architecture: all per-frame visuals (25 pads, 25 night pads, 25 win glows,
	// 5×10 pooled reel symbol sprites, anticipation cloths/beams, and dirty-checked graphics) are
	// driven imperatively inside a single unified onFrame callback on PIXI.Ticker.shared, with zero
	// 60fps Svelte reactivity churn or sprite destroy/recreate across spin phases.
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.boardLayout());

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => slamSpin(),
	});

	// the symbols' and the rabbit's still pictures at the board's size on screen
	$effect(() => {
		const resolution = Math.min(2.5, Math.max(0.3, layout.scale * renderResolution() * 1.05));
		for (const name of ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'])
			art.request(`symbols/${name}`, resolution);
		art.request('rabbit/land', resolution);
	});

	const bed = makeBedTextures();

	const OPENING = {
		x: -FRAME.inner,
		y: -FRAME.inner,
		width: BOARD_SIZES.width + FRAME.inner * 2,
		height: BOARD_SIZES.height + FRAME.inner * 2,
	};
	const MIDDLE = { x: BOARD_SIZES.width / 2, y: BOARD_SIZES.height / 2 };
	const SHADE_UNDER = 5;
	const PIPING_OUT = 4;
	const SHADE = 0x93877f;
	const SHADE_SYMBOL = 0xb9b2ab;
	const WIN = { rise: 0.3, swell: 0.08, pop: 0.13, pad: 0xffe7a0, inset: 6, under: 17, gold: 10 };
	const WIN_PAD: Record<string, { pad: number; glow: number }> = {
		H4: { pad: 0xffcfae, glow: 0xff8f5c },
	};
	const DEFAULT_WIN_PAD = { pad: WIN.pad, glow: 0xffd257 };
	const BEAM = { over: 96, side: 22, grow: 34, alpha: 0.14, rise: 0.3, flare: 0.3, breath: 0.08 };
	const LINE = {
		reach: CELL * 0.42,
		drawn: 0.6,
		shadow: 44,
		drop: 7,
		under: 36,
		gold: 24,
		light: 7,
		head: CELL * 0.9,
		amber: 0xf2a516,
		core: 0xfff3c4,
	};
	const BUILD = { steps: [0, 330, 660], ease: 110, flare: 240 };
	const CARRY = { hold: 520, fade: 380 };

	// Precomputed per-cell metadata (avoids allocating cellKey strings or coordinates every frame)
	const CELL_COUNT = REELS * ROWS;
	const cellMeta = Array.from({ length: CELL_COUNT }, (_, idx) => {
		const reel = Math.floor(idx / ROWS);
		const row = idx % ROWS;
		const x = cellX(reel);
		const y = cellY(row);
		return {
			reel,
			row,
			key: `${reel}:${row}`,
			x,
			y,
			cx: x + CELL / 2,
			cy: y + CELL / 2,
			parity: (reel + row) % 2,
		};
	});
	const reelCellX = Array.from({ length: REELS }, (_, reel) => cellX(reel));

	// --- Scene graph (imperative Pixi layers + z-ordered child slots) -----------------------
	const boardRoot = addLayer(new PIXI.Container());
	boardRoot.sortableChildren = true;
	createContextParent(boardRoot);

	const fade = new AlphaFilter({ alpha: 1, resolution: 'inherit' });
	let filterActive = false;

	// Layer z=10: everything behind LaneFeathers and WinRigs
	const underLayer = new PIXI.Container();
	underLayer.zIndex = 10;
	boardRoot.addChild(underLayer);

	const shadowSprite = new PIXI.Sprite(bed.shadow);
	shadowSprite.anchor.set(0.5);
	shadowSprite.position.set(MIDDLE.x + 8, MIDDLE.y + 40);
	shadowSprite.scale.set(((PANEL_SIZES.width + 40) * SHADOW_GROW) / bed.shadow.width);
	shadowSprite.alpha = 0.55;
	underLayer.addChild(shadowSprite);

	const contactSprite = new PIXI.Sprite(bed.contact);
	contactSprite.anchor.set(0.5);
	contactSprite.position.set(MIDDLE.x + 3, MIDDLE.y + FRAME.depth);
	contactSprite.scale.set(
		((PANEL_SIZES.width + 14) * CONTACT_GROW) / bed.contact.width,
		((PANEL_SIZES.height + 10) * CONTACT_GROW) / bed.contact.height,
	);
	contactSprite.alpha = 0.85;
	underLayer.addChild(contactSprite);

	// Static sheet geometry drawn once in white and tinted per frame (zero re-tessellation)
	const sheetUnder = FRAME.rail / 2;
	const sheetGraphic = new PIXI.Graphics()
		.rect(
			OPENING.x - sheetUnder,
			OPENING.y - sheetUnder,
			OPENING.width + sheetUnder * 2,
			OPENING.height + sheetUnder * 2,
		)
		.fill(0xffffff);
	underLayer.addChild(sheetGraphic);

	const fallbackFrameGraphic = new PIXI.Graphics()
		.rect(
			-PANEL_PAD / 2,
			-PANEL_PAD / 2,
			BOARD_SIZES.width + PANEL_PAD,
			BOARD_SIZES.height + PANEL_PAD,
		)
		.stroke({ color: 0xc98a3c, width: PANEL_PAD - FRAME.inner });
	fallbackFrameGraphic.visible = false;
	underLayer.addChild(fallbackFrameGraphic);

	// 25 pooled quilt pads
	const padBaseScale = CELL / bed.pad.width;
	const padSprites = cellMeta.map((cell) => {
		const sprite = new PIXI.Sprite(bed.pad);
		sprite.anchor.set(0.5);
		sprite.position.set(cell.cx, cell.cy);
		sprite.scale.set(padBaseScale);
		return underLayer.addChild(sprite);
	});

	// 25 pooled night-blue pillow pads
	const nightBaseScale = (CELL + GAP * 2) / bed.pad.width;
	const nightContainer = underLayer.addChild(new PIXI.Container());
	const nightSprites = cellMeta.map((cell) => {
		const sprite = new PIXI.Sprite(bed.pad);
		sprite.anchor.set(0.5);
		sprite.position.set(cell.cx, cell.cy);
		sprite.tint = PALETTE.night;
		sprite.visible = false;
		return nightContainer.addChild(sprite);
	});

	// 5 pooled anticipation lane cloths, masked via scale.y (zero mask redraws)
	const laneClothRoot = underLayer.addChild(new PIXI.Container());
	const laneCloths = Array.from({ length: REELS }, (_, reel) => {
		const box = laneClothRoot.addChild(new PIXI.Container());
		box.visible = false;
		const mask = new PIXI.Graphics().rect(0, 0, CELL + GAP, OPENING.height).fill(0xffffff);
		mask.position.set(reelCellX[reel] - GAP / 2, OPENING.y);
		box.addChild(mask);
		box.mask = mask;
		const sprite = new PIXI.Sprite();
		sprite.position.set(reelCellX[reel] - GAP / 2, OPENING.y);
		box.addChild(sprite);
		return { box, mask, sprite };
	});
	let clothBound: PIXI.Texture | undefined;

	const lanesGraphics = underLayer.addChild(new PIXI.Graphics());
	lanesGraphics.visible = false;

	const railShadeSprite = new PIXI.Sprite(bed.shade);
	railShadeSprite.position.set(OPENING.x - SHADE_UNDER, OPENING.y - SHADE_UNDER);
	railShadeSprite.scale.set((OPENING.width + SHADE_UNDER * 2) / bed.shade.width);
	underLayer.addChild(railShadeSprite);

	const frameSprite = new PIXI.Sprite();
	frameSprite.position.set(MIDDLE.x - FRAME.open, MIDDLE.y - FRAME.open);
	frameSprite.scale.set(1 / FRAME.px);
	frameSprite.visible = false;
	underLayer.addChild(frameSprite);
	let frameBound: PIXI.Texture | undefined;

	// 5 pooled anticipation light beams
	const beamContainer = underLayer.addChild(new PIXI.Container());
	const beamSprites = Array.from({ length: REELS }, () => {
		const sprite = new PIXI.Sprite(bed.beam);
		sprite.blendMode = 'add';
		sprite.visible = false;
		return beamContainer.addChild(sprite);
	});

	// 25 pooled win glows
	const glowBaseScale = (CELL * 0.96) / bed.glow.width;
	const winGlowContainer = underLayer.addChild(new PIXI.Container());
	winGlowContainer.visible = false;
	const glowSprites = cellMeta.map((cell) => {
		const sprite = new PIXI.Sprite(bed.glow);
		sprite.anchor.set(0.5);
		sprite.position.set(cell.cx, cell.cy);
		sprite.visible = false;
		return winGlowContainer.addChild(sprite);
	});

	const wipesGraphics = underLayer.addChild(new PIXI.Graphics());
	wipesGraphics.visible = false;

	const pipingUnderGraphics = underLayer.addChild(new PIXI.Graphics());
	pipingUnderGraphics.visible = false;

	// Shared GraphicsContext for win ribbons: drawn ONCE and rendered both under symbols and over
	// rabbit blankets (cuts stroke tessellation in half)
	const linesContext = new PIXI.GraphicsContext();
	const linesUnderGraphics = underLayer.addChild(new PIXI.Graphics(linesContext));
	linesUnderGraphics.visible = false;

	// Masked container for dropping columns, unmasked container for resting columns.
	// Each column's container holds 10 pooled symbol sprites and simply reparents between the two.
	const dropContainer = underLayer.addChild(new PIXI.Container());
	const dropMask = new PIXI.Graphics()
		.rect(-PANEL_PAD, -FRAME.inner, PANEL_SIZES.width, BOARD_SIZES.height + FRAME.inner * 2)
		.fill(0xffffff);
	dropContainer.addChild(dropMask);
	dropContainer.mask = dropMask;

	const restContainer = underLayer.addChild(new PIXI.Container());

	const colDropping = Array.from({ length: REELS }, () => false);
	const colContainers = Array.from({ length: REELS }, () =>
		restContainer.addChild(new PIXI.Container()),
	);
	const symbolSprites = Array.from({ length: REELS }, (_, reel) =>
		Array.from({ length: ROWS * 2 }, () => {
			const sprite = new PIXI.Sprite();
			sprite.anchor.set(0.5);
			sprite.visible = false;
			return colContainers[reel].addChild(sprite);
		}),
	);

	// Layer z=30: rabbit blankets (covers)
	const coversGraphics = new PIXI.Graphics();
	coversGraphics.zIndex = 30;
	coversGraphics.visible = false;
	boardRoot.addChild(coversGraphics);

	// Layer z=40: clearing container (holds falling blankets + Rabbits while clearing)
	const clearingContainer = new PIXI.Container();
	clearingContainer.zIndex = 40;
	boardRoot.addChild(clearingContainer);
	const clearMask = new PIXI.Graphics()
		.rect(-PANEL_PAD, -FRAME.inner, PANEL_SIZES.width, BOARD_SIZES.height + FRAME.inner * 2)
		.fill(0xffffff);
	clearMask.visible = false;
	clearingContainer.addChild(clearMask);
	const dropsGraphics = clearingContainer.addChild(new PIXI.Graphics());
	dropsGraphics.visible = false;
	let clearMasked = false;

	// Layer z=50: piping & ribbons over rabbit blankets
	const winOverLayer = new PIXI.Container();
	winOverLayer.zIndex = 50;
	boardRoot.addChild(winOverLayer);

	const pipingOverGraphics = winOverLayer.addChild(new PIXI.Graphics());
	pipingOverGraphics.visible = false;

	const linesOverContainer = winOverLayer.addChild(new PIXI.Container());
	linesOverContainer.visible = false;
	const coverMaskGraphics = linesOverContainer.addChild(new PIXI.Graphics());
	linesOverContainer.mask = coverMaskGraphics;
	linesOverContainer.addChild(new PIXI.Graphics(linesContext));

	// Layer z=70: floating board message (retrigger)
	const messageText = new PIXI.BitmapText({
		text: '',
		style: { fontFamily: TITLE_FONT, fontSize: 112 },
	});
	messageText.anchor.set(0.5);
	messageText.zIndex = 70;
	messageText.visible = false;
	boardRoot.addChild(messageText);

	// --- Anticipation build & carry shade state (plain mutable, no 60fps $state churn) ------
	const build = { stage: 0, level: 0, flare: 0, phase: 0 };
	const litAt = [-1, -1, -1, -1, -1];
	const passedLast = [0, 0, 0, 0, 0];
	let carryFrom = [0, 0, 0, 0, 0];
	const carry = [0, 0, 0, 0, 0];
	let streak = 0;
	let stepAt = 0;
	let lastFollow = 0;
	let carryAt = 0;

	const follow = (now: number, awaited: number) => {
		const dt = lastFollow ? Math.max(0, Math.min(64, now - lastFollow)) : 16;
		lastFollow = now;
		for (let reel = 0; reel < REELS; reel++) {
			const lane = laneVal[reel];
			if (lane > 0 && litAt[reel] < 0) {
				litAt[reel] = now;
				streak++;
			}
			if (lane <= 0) litAt[reel] = -1;
		}
		if (awaited <= 0) {
			if (streak > 0) {
				carryFrom = [...passedLast];
				passedLast.fill(0);
				carryAt = now;
			}
			streak = 0;
			build.stage = 0;
			build.level = 0;
			build.flare = 0;
			const fadeShare = carryAt ? 1 - clamp01((now - carryAt - CARRY.hold) / CARRY.fade) : 0;
			for (let reel = 0; reel < REELS; reel++) carry[reel] = carryFrom[reel] * fadeShare;
			if (fadeShare <= 0) carryAt = 0;
			return;
		}
		carryAt = 0;
		let latestLit = -1;
		for (let reel = 0; reel < REELS; reel++) if (litAt[reel] > latestLit) latestLit = litAt[reel];
		const since = now - latestLit;
		let byTime = 0;
		for (let i = 0; i < BUILD.steps.length; i++) if (since >= BUILD.steps[i]) byTime++;
		const stage = Math.min(3, byTime + Math.max(0, streak - 1));
		if (stage !== build.stage) {
			build.stage = stage;
			stepAt = now;
			if (stage >= 2) sfx(stage === 2 ? 'sfx_anticipation_2' : 'sfx_anticipation_3');
		}
		build.level += (stage / 3 - build.level) * Math.min(1, dt / BUILD.ease);
		build.flare = Math.exp(-(now - stepAt) / BUILD.flare);
		build.phase += dt / (125 - 22 * stage);
		const shadeFactor = awaited * (0.2 + 0.75 * build.level);
		for (let reel = 0; reel < REELS; reel++) {
			passedLast[reel] = laneVal[reel] <= 0 ? Math.max(passedLast[reel], shadeFactor) : 0;
			carry[reel] = passedLast[reel];
		}
	};

	// --- Helpers ----------------------------------------------------------------------------
	const multiply = (colour: number, by: number) =>
		(Math.round((((colour >> 16) & 0xff) * ((by >> 16) & 0xff)) / 255) << 16) |
		(Math.round((((colour >> 8) & 0xff) * ((by >> 8) & 0xff)) / 255) << 8) |
		Math.round(((colour & 0xff) * (by & 0xff)) / 255);

	const tone = {
		cell0: PALETTE.base.cells[0],
		cell1: PALETTE.base.cells[1],
		wild: PALETTE.base.wild,
		sheet: PALETTE.base.bed.sheet,
		wood: 0xffffff,
		shadow: 0x0f3a2a,
		beam: 0xfff1c2,
	};
	let lastToneMix = -1;
	let lastToneDusk = -1;
	const syncTone = () => {
		const { mix, dusk } = world;
		if (mix === lastToneMix && dusk === lastToneDusk) return false;
		lastToneMix = mix;
		lastToneDusk = dusk;
		tone.cell0 = mixColor(PALETTE.base.cells[0], PALETTE.flop.cells[0], mix);
		tone.cell1 = mixColor(PALETTE.base.cells[1], PALETTE.flop.cells[1], mix);
		tone.wild = mixColor(PALETTE.base.wild, PALETTE.flop.wild, mix);
		tone.sheet = mixColor(PALETTE.base.bed.sheet, PALETTE.flop.bed.sheet, mix);
		tone.wood = mixColor(mixColor(0xffffff, 0xf9d2b4, mix), 0xb9a3c6, dusk * 0.4 * mix);
		tone.shadow = mixColor(0x0f3a2a, 0x3a1c2c, mix);
		tone.beam = mixColor(0xfff1c2, 0xdfe7ff, mix);
		return true;
	};

	const turnOf = (delay: number) => {
		const { win } = context.stateGame;
		return win.pulse > 0 ? clamp01((win.pulse * win.span - delay) / (WIN.rise * win.span)) : 1;
	};

	// --- Ribbon path cache & drawing (shared GraphicsContext) -------------------------------
	type Point = [x: number, y: number];
	type CachedPath = { points: Point[]; length: number };
	let cachedLinesRef: Cell[][] | undefined;
	let cachedPaths: CachedPath[] = [];

	const syncPaths = (lines: Cell[][]) => {
		if (lines === cachedLinesRef) return cachedPaths;
		cachedLinesRef = lines;
		cachedPaths = lines.map((line) => {
			const pts: Point[] = line.map((c) => [cellX(c.reel) + CELL / 2, cellY(c.row) + CELL / 2]);
			const first = pts[0];
			const last = pts[pts.length - 1];
			const full: Point[] = [
				[first[0] - LINE.reach, first[1]],
				...pts,
				[last[0] + LINE.reach, last[1]],
			];
			let len = 0;
			for (let i = 1; i < full.length; i++)
				len += Math.hypot(full[i][0] - full[i - 1][0], full[i][1] - full[i - 1][1]);
			return { points: full, length: len };
		});
		return cachedPaths;
	};

	const cut = (path: Point[], from: number, to: number): Point[] => {
		const part: Point[] = [];
		let walked = 0;
		for (let index = 1; index < path.length; index++) {
			const [x1, y1] = path[index - 1];
			const [x2, y2] = path[index];
			const length = Math.hypot(x2 - x1, y2 - y1);
			const start = Math.max(from, walked);
			const end = Math.min(to, walked + length);
			if (end > start && length > 0) {
				const f0 = (start - walked) / length;
				const f1 = (end - walked) / length;
				if (!part.length) part.push([x1 + (x2 - x1) * f0, y1 + (y2 - y1) * f0]);
				part.push([x1 + (x2 - x1) * f1, y1 + (y2 - y1) * f1]);
			}
			walked += length;
		}
		return part;
	};

	const lay = (ctx: PIXI.GraphicsContext, parts: Point[][], dy = 0) => {
		for (const part of parts) {
			if (part.length < 2) continue;
			ctx.moveTo(part[0][0], part[0][1] + dy);
			for (let i = 1; i < part.length; i++) ctx.lineTo(part[i][0], part[i][1] + dy);
		}
		return ctx;
	};

	const strokeStyle = (color: number, width: number, alpha = 1) =>
		({ color, width, alpha, cap: 'round', join: 'round' }) as const;

	// Dirty trackers for Graphics layers so static frames do ZERO clear/tessellation
	let lastLanesKey = '';
	let lastPipingKey = '';
	let lastLinesKey = '';

	const drawLanes = (hasCloth: boolean) => {
		lanesGraphics.clear();
		let any = false;
		for (let reel = 0; reel < REELS; reel++) {
			const lane = laneVal[reel];
			if (lane <= 0) continue;
			any = true;
			if (!hasCloth) {
				lanesGraphics
					.rect(reelCellX[reel] - GAP / 2, OPENING.y, CELL + GAP, OPENING.height * lane)
					.fill(PALETTE.night);
			}
		}
		if (!any) {
			lanesGraphics.visible = false;
			return;
		}
		lanesGraphics.visible = true;
		const sides = () => {
			for (let reel = 0; reel < REELS; reel++) {
				const lane = laneVal[reel];
				if (lane <= 0) continue;
				const leftX = reelCellX[reel] - GAP / 2;
				const rightX = reelCellX[reel] + CELL + GAP / 2;
				const bottomY = OPENING.y + OPENING.height * lane;
				lanesGraphics.moveTo(leftX, OPENING.y).lineTo(leftX, bottomY);
				lanesGraphics.moveTo(rightX, OPENING.y).lineTo(rightX, bottomY);
			}
			return lanesGraphics;
		};
		const width = 6 + 12 * build.level + 6 * build.flare;
		sides().stroke({ color: PALETTE.outline, width: width + 6 });
		sides().stroke({ color: PALETTE.kilau, width });
	};

	const drawCoversAndMask = () => {
		const { covers, wipes } = context.stateGame;
		coversGraphics.clear();
		coverMaskGraphics.clear();
		let anyCover = false;
		let anyMask = false;
		const joinsFull = (r: number, y: number) => {
			const next = `${r}:${y}`;
			const value = covers[next] ?? 0;
			return value >= 1 || (value > 0 && !wipes[next]);
		};
		for (const [key, alpha] of Object.entries(covers)) {
			if (alpha <= 0) continue;
			const sep = key.indexOf(':');
			const reel = Number(key.slice(0, sep));
			const row = Number(key.slice(sep + 1));
			const x = reelCellX[reel];
			const y = cellY(row);

			// Cover mask (for win lines over rabbit blankets)
			anyMask = true;
			const rightGap = (covers[`${reel + 1}:${row}`] ?? 0) > 0 ? GAP : 0;
			const downGap = (covers[`${reel}:${row + 1}`] ?? 0) > 0 ? GAP : 0;
			coverMaskGraphics
				.rect(
					x - PIPING_OUT,
					y - PIPING_OUT,
					CELL + rightGap + PIPING_OUT * 2,
					CELL + downGap + PIPING_OUT * 2,
				)
				.fill(0xffffff);

			// Solid blanket
			if (wipes[key] && alpha < 1) continue;
			anyCover = true;
			coversGraphics.roundRect(x, y, CELL, CELL, PAD_RADIUS).fill({ color: tone.wild, alpha });
			if (joinsFull(reel + 1, row))
				coversGraphics
					.rect(x + CELL - PAD_RADIUS, y, GAP + PAD_RADIUS * 2, CELL)
					.fill({ color: tone.wild, alpha });
			if (joinsFull(reel, row + 1))
				coversGraphics
					.rect(x, y + CELL - PAD_RADIUS, CELL, GAP + PAD_RADIUS * 2)
					.fill({ color: tone.wild, alpha });
		}
		coversGraphics.visible = anyCover;
		return anyMask;
	};

	const drawWipes = () => {
		const { covers, wipes } = context.stateGame;
		wipesGraphics.clear();
		let any = false;
		const seam = mixColor(tone.wild, PALETTE.outline, 0.35);
		const back = GAP + PAD_RADIUS;
		for (const [key, wipe] of Object.entries(wipes)) {
			const alpha = covers[key] ?? 0;
			if (alpha <= 0 || alpha >= 1) continue;
			any = true;
			const sep = key.indexOf(':');
			const reel = Number(key.slice(0, sep));
			const row = Number(key.slice(sep + 1));
			const reached = (CELL + GAP / 2) * alpha;
			const x = wipe > 0 ? reelCellX[reel] - back : reelCellX[reel] + CELL - reached;
			const width = reached + back;
			wipesGraphics
				.roundRect(x, cellY(row), width, CELL, Math.min(PAD_RADIUS, width / 2))
				.fill(tone.wild)
				.stroke({ color: seam, width: 5, alpha: 0.8 });
		}
		wipesGraphics.visible = any;
	};

	const drawDrops = () => {
		const drops = context.stateGame.drops;
		dropsGraphics.clear();
		let any = false;
		for (const [key, dy] of Object.entries(drops)) {
			any = true;
			const sep = key.indexOf(':');
			const reel = Number(key.slice(0, sep));
			const row = Number(key.slice(sep + 1));
			const x = reelCellX[reel];
			const y = cellY(row) + dy;
			dropsGraphics.roundRect(x, y, CELL, CELL, PAD_RADIUS).fill(tone.wild);
			if (drops[`${reel + 1}:${row}`] === dy)
				dropsGraphics.rect(x + CELL - PAD_RADIUS, y, GAP + PAD_RADIUS * 2, CELL).fill(tone.wild);
		}
		dropsGraphics.visible = any;
	};

	const drawPiping = (graphics: PIXI.Graphics, overRabbit: boolean) => {
		const { win, covers, rabbits } = context.stateGame;
		graphics.clear();
		if (win.alpha <= 0) {
			graphics.visible = false;
			return;
		}
		const patches: { x: number; y: number; width: number; turn: number }[] = [];
		if (overRabbit) {
			for (const rabbit of rabbits) {
				let minDelay = Infinity;
				let hasCross = false;
				for (const cell of rabbit.cells) {
					const k = cellKey(cell);
					if (win.cells[k]) {
						hasCross = true;
						const d = win.delays[k] ?? 0;
						if (d < minDelay) minDelay = d;
					}
				}
				if (!hasCross) continue;
				let minReel = Infinity;
				for (const cell of rabbit.cells) if (cell.reel < minReel) minReel = cell.reel;
				const count = rabbit.cells.length;
				patches.push({
					x: reelCellX[minReel],
					y: cellY(rabbit.cells[0].row),
					width: count * CELL + (count - 1) * GAP,
					turn: turnOf(minDelay),
				});
			}
		} else {
			for (const key of Object.keys(win.cells)) {
				if ((covers[key] ?? 0) > 0) continue;
				const sep = key.indexOf(':');
				const reel = Number(key.slice(0, sep));
				const row = Number(key.slice(sep + 1));
				patches.push({
					x: reelCellX[reel],
					y: cellY(row),
					width: CELL,
					turn: turnOf(win.delays[key] ?? 0),
				});
			}
		}
		if (!patches.length) {
			graphics.visible = false;
			return;
		}
		const motion = flourish();
		let drawnAny = false;
		for (const { x, y, width, turn } of patches) {
			if (turn <= 0) continue;
			drawnAny = true;
			const inset = WIN.inset - 9 * Math.sin(turn * Math.PI) * motion;
			const alpha = clamp01(turn * 3);
			const w = width - inset * 2;
			const h = CELL - inset * 2;
			const r = PAD_RADIUS - inset / 2;
			graphics
				.roundRect(x + inset, y + inset, w, h, r)
				.stroke({ color: PALETTE.outline, width: WIN.under, alpha });
			graphics
				.roundRect(x + inset, y + inset, w, h, r)
				.stroke({ color: PALETTE.kilau, width: WIN.gold, alpha });
			graphics
				.roundRect(x + inset, y + inset - 2, w, h, r)
				.stroke({ color: 0xfff0b0, width: 3, alpha });
		}
		graphics.visible = drawnAny;
	};

	const drawLinesContext = (paths: CachedPath[], drawn: number) => {
		linesContext.clear();
		if (!paths.length || drawn <= 0) return;
		const parts = paths.map((p) => (drawn >= 1 ? p.points : cut(p.points, 0, p.length * drawn)));
		lay(linesContext, parts, LINE.drop).stroke(strokeStyle(PALETTE.malam, LINE.shadow, 0.28));
		lay(linesContext, parts).stroke(strokeStyle(PALETTE.outline, LINE.under));
		lay(linesContext, parts).stroke(strokeStyle(LINE.amber, LINE.gold));
		lay(linesContext, parts, -3).stroke(strokeStyle(LINE.core, LINE.light));
		if (drawn >= 1 || !flourish()) return;
		const headLen = LINE.head * Math.sin(drawn * Math.PI) ** 0.5;
		const heads = paths.map((p) => {
			const at = p.length * drawn;
			return cut(p.points, at - headLen, at);
		});
		lay(linesContext, heads).stroke(strokeStyle(PALETTE.outline, LINE.under + 10));
		lay(linesContext, heads).stroke(strokeStyle(LINE.core, LINE.gold + 8));
	};

	// Reusable per-frame scratch objects (ZERO per-frame object allocations)
	const breezeScratch = { lean: 0, swell: 1 };
	const landScratch = { sx: 1, sy: 1 };
	let hasAnyCover = false;

	// --- Plain non-proxied snapshots updated by lightweight $effects ------------------------
	// Reading Svelte 5 $state Proxy getters inside a 25-cell 60fps loop triggers ~48k proxy traps/s
	// (seen as top CPU hotspot in CDP profile). Snapshotting discrete state into plain typed arrays
	// and bitmasks eliminates ALL Svelte proxy reads from frame(now) and enables a near-zero-cost
	// idle fast path.
	let cachedLayout = context.stateLayoutDerived.boardLayout();
	const texMap: Record<string, PIXI.Texture | undefined> = {};
	const SYM_NAMES = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'] as const;

	const boardNames: string[] = Array.from({ length: CELL_COUNT }, () => '');
	const boardLeft = new Uint8Array(CELL_COUNT);
	const boardUnder = new Uint8Array(CELL_COUNT);
	let spinningMask = 0;
	let droppingMask = 0;
	let vacantMask = 0;
	let clearingSnap = false;

	const coverAlpha = new Float32Array(CELL_COUNT);
	const wipeDir = new Int8Array(CELL_COUNT);
	let hasActiveWipes = false;
	let hasDropsSnap = false;

	const nightMark = new Float32Array(CELL_COUNT);
	const nightHasMark = new Uint8Array(CELL_COUNT);
	const hopVal = new Float32Array(CELL_COUNT);
	let hasActiveHops = false;
	const laneVal = new Float32Array(REELS);
	let awaitedSnap = 0;

	let winCellMask = 0;
	const winDelay = new Float32Array(CELL_COUNT);
	const winActBig = new Uint8Array(CELL_COUNT);
	const winActDelay = new Float32Array(CELL_COUNT);
	let winActMask = 0;
	let riggedMask = 0;
	let winAlphaSnap = 0;
	let winDimSnap = 0;
	let winPulseSnap = 0;
	let winThreadSnap = 0;
	let winSpanSnap = 900;
	let winPopSnap = false;
	let winSmallSnap = false;
	let winActCountSnap = 0;
	let winLinesSnap: Cell[][] = [];
	let boardAlphaSnap = 1;
	let msgAlphaSnap = 0;
	let msgRiseSnap = 0;
	let msgTextSnap = '';
	let worldMixSnap = 0;
	let worldDuskSnap = 0;
	let rabbitsCountSnap = 0;

	let coverVersion = 0;
	let padsDirty = true;
	let coversDirty = true;
	let wipesDirty = true;
	let dropsDirty = true;
	let pipingDirty = true;
	let linesDirty = true;
	let lanesDirty = true;
	let symbolsDirty = true;
	let transformDirty = true;
	let lastCarryLive = false;
	let lastKnockLive = false;
	let lastReelsLive = false;

	$effect(() => {
		cachedLayout = context.stateLayoutDerived.boardLayout();
		transformDirty = true;
	});

	$effect(() => {
		for (const name of SYM_NAMES) texMap[name] = art.texture(`symbols/${name}`);
		texMap.W = art.texture('rabbit/land');
		symbolsDirty = true;
	});

	$effect(() => {
		let sMask = 0;
		let dMask = 0;
		let vMask = 0;
		for (let reel = 0; reel < REELS; reel++) {
			if (reelView.spinning[reel]) sMask |= 1 << reel;
			if (reelView.dropping[reel]) dMask |= 1 << reel;
			const col = reelView.board[reel];
			for (let row = 0; row < ROWS; row++) {
				const idx = reel * ROWS + row;
				const sym = col?.[row + 1];
				boardNames[idx] = sym?.name ?? '';
				boardLeft[idx] = sym?.left ? 1 : 0;
				boardUnder[idx] = sym?.under ? 1 : 0;
				if (reelView.vacant[cellMeta[idx].key]) vMask |= 1 << idx;
			}
		}
		spinningMask = sMask;
		droppingMask = dMask;
		vacantMask = vMask;
		clearingSnap = reelView.clearing;
		padsDirty = true;
		symbolsDirty = true;
	});

	$effect(() => {
		const { covers, wipes } = context.stateGame;
		let anyWipe = false;
		for (let idx = 0; idx < CELL_COUNT; idx++) {
			const k = cellMeta[idx].key;
			const a = covers[k] ?? 0;
			const w = wipes[k] ?? 0;
			coverAlpha[idx] = a;
			wipeDir[idx] = w;
			if (w && a > 0 && a < 1) anyWipe = true;
		}
		hasActiveWipes = anyWipe;
		coverVersion++;
		coversDirty = true;
		wipesDirty = true;
		padsDirty = true;
		pipingDirty = true;
		symbolsDirty = true;
	});

	$effect(() => {
		const drops = context.stateGame.drops;
		let any = false;
		for (const k in drops) {
			void drops[k];
			any = true;
		}
		hasDropsSnap = any;
		dropsDirty = true;
	});

	$effect(() => {
		let aw = 0;
		for (let reel = 0; reel < REELS; reel++) {
			const l = marks.lane[reel];
			laneVal[reel] = l;
			if (l > aw) aw = l;
		}
		awaitedSnap = aw;
		lanesDirty = true;
		padsDirty = true;
		symbolsDirty = true;
	});

	$effect(() => {
		let hops = false;
		for (let idx = 0; idx < CELL_COUNT; idx++) {
			const k = cellMeta[idx].key;
			const n = marks.night[k] ?? fadingNight[k];
			if (n !== undefined) {
				nightHasMark[idx] = 1;
				nightMark[idx] = n;
			} else {
				nightHasMark[idx] = 0;
				nightMark[idx] = 0;
			}
			const h = marks.hop[k];
			if (h !== undefined) {
				hopVal[idx] = h;
				hops = true;
			} else {
				hopVal[idx] = -1;
			}
		}
		hasActiveHops = hops;
		padsDirty = true;
		symbolsDirty = true;
	});

	$effect(() => {
		const { win, idles, thumps, waits, rabbits } = context.stateGame;
		winAlphaSnap = win.alpha;
		winDimSnap = win.dim;
		winPulseSnap = win.pulse;
		winThreadSnap = win.thread;
		winSpanSnap = win.span;
		winPopSnap = win.pop;
		winSmallSnap = win.small;
		winActCountSnap = win.act;
		winLinesSnap = win.lines;
		rabbitsCountSnap = rabbits.length;

		let cMask = 0;
		for (let idx = 0; idx < CELL_COUNT; idx++) {
			const k = cellMeta[idx].key;
			if (win.cells[k]) {
				cMask |= 1 << idx;
				winDelay[idx] = win.delays[k] ?? 0;
			} else {
				winDelay[idx] = 0;
			}
		}
		winCellMask = cMask;

		let aMask = 0;
		let rMask = 0;
		for (let i = 0; i < win.acts.length; i++) {
			const a = win.acts[i];
			const idx = a.reel * ROWS + a.row;
			if (!(spinningMask & (1 << a.reel))) {
				aMask |= 1 << idx;
				winActBig[idx] = a.big ? 1 : 0;
				winActDelay[idx] = a.delay ?? 0;
				if (hasRig(a.name)) rMask |= 1 << idx;
			}
		}
		for (let i = 0; i < idles.acts.length; i++) {
			const a = idles.acts[i];
			if (!(spinningMask & (1 << a.reel)) && a.name.startsWith('H') && hasRig(a.name)) {
				rMask |= 1 << (a.reel * ROWS + a.row);
			}
		}
		if (hasRig('S')) {
			for (let i = 0; i < thumps.acts.length; i++) {
				const a = thumps.acts[i];
				rMask |= 1 << (a.reel * ROWS + a.row);
			}
			for (let i = 0; i < waits.acts.length; i++) {
				const a = waits.acts[i];
				rMask |= 1 << (a.reel * ROWS + a.row);
			}
		}
		winActMask = aMask;
		riggedMask = rMask;
		padsDirty = true;
		pipingDirty = true;
		linesDirty = true;
		symbolsDirty = true;
	});

	$effect(() => {
		boardAlphaSnap = context.stateGame.board.alpha;
		msgAlphaSnap = context.stateGame.message.alpha;
		msgRiseSnap = context.stateGame.message.rise;
		msgTextSnap = context.stateGame.message.text;
		worldMixSnap = world.mix;
		worldDuskSnap = world.dusk;
		transformDirty = true;
		padsDirty = true;
		coversDirty = true;
		wipesDirty = true;
		dropsDirty = true;
	});

	const frame = (now: number) => {
		if (boardRoot.destroyed) return;
		const shown = boardAlphaSnap;

		boardRoot.visible = shown > 0;
		const wantFilter = shown < 1;
		if (wantFilter !== filterActive) {
			filterActive = wantFilter;
			boardRoot.filters = wantFilter ? [fade] : null;
		}
		if (wantFilter) fade.alpha = shown;
		if (shown <= 0) return;

		// Bind scene textures once loaded
		const frameTex = sceneTexture('frame');
		if (frameTex !== frameBound) {
			frameBound = frameTex;
			if (frameTex) {
				frameSprite.texture = frameTex;
				frameSprite.visible = true;
				fallbackFrameGraphic.visible = false;
			} else {
				frameSprite.visible = false;
				fallbackFrameGraphic.visible = true;
			}
		}
		const clothTex = sceneTexture('lane');
		if (clothTex !== clothBound) {
			clothBound = clothTex;
			if (clothTex) {
				const clothScale = (CELL + GAP) / clothTex.width;
				for (const c of laneCloths) {
					c.sprite.texture = clothTex;
					c.sprite.scale.set(clothScale);
				}
			}
			lanesDirty = true;
		}

		// Anticipation build & carry shade (only advance when active)
		const awaited = awaitedSnap;
		if (awaited > 0 || streak > 0 || carryAt > 0) {
			follow(now, awaited);
		}
		const carryLive = carryAt > 0;
		if (awaited > 0 || carryLive || lastCarryLive) {
			padsDirty = true;
			lanesDirty = true;
			symbolsDirty = true;
		}
		lastCarryLive = carryLive;
		const awaitShade = 0.2 + 0.75 * build.level;

		// Whole-bed knock & tremble
		const knock = joltAt(now);
		const knockLive = knock.live || awaited > 0;
		if (transformDirty || knockLive || lastKnockLive) {
			const shiver = trembleAt(now, awaited * Math.max(0, build.level * 2.4 - 0.8));
			const joltX = knock.side + shiver.x;
			const joltY = knock.dip + shiver.y;
			const layInfo = cachedLayout;
			const step = layInfo.scale * (0.96 + 0.04 * shown) * knock.punch;
			boardRoot.position.set(
				layInfo.x + ((layInfo.scale - step) * BOARD_SIZES.width) / 2 + joltX * layInfo.scale,
				layInfo.y + ((layInfo.scale - step) * BOARD_SIZES.height) / 2 + joltY * layInfo.scale,
			);
			boardRoot.scale.set(step);
			transformDirty = false;
			if (knock.live || lastKnockLive) {
				padsDirty = true;
				symbolsDirty = true;
			}
		}
		lastKnockLive = knockLive;

		// Palette / time-of-day tones
		let toneChanged = false;
		if (worldMixSnap !== lastToneMix || worldDuskSnap !== lastToneDusk) {
			toneChanged = syncTone();
			shadowSprite.tint = tone.shadow;
			contactSprite.tint = tone.shadow;
			if (frameBound) frameSprite.tint = tone.wood;
			padsDirty = true;
			coversDirty = true;
			wipesDirty = true;
			dropsDirty = true;
		}

		const motion = flourish();

		// Pads, night pads, win glows, sheet tint — SKIPPED COMPLETELY ON IDLE FRAMES!
		if (padsDirty) {
			padsDirty = false;
			let maxCarry = 0;
			for (let reel = 0; reel < REELS; reel++) if (carry[reel] > maxCarry) maxCarry = carry[reel];
			const veilShare = Math.max(winDimSnap, awaited * awaitShade, maxCarry);
			const veil = veilShare > 0 ? mixColor(0xffffff, SHADE, veilShare) : 0xffffff;
			sheetGraphic.tint = multiply(tone.sheet, veil);

			const hasWinAlpha = winAlphaSnap > 0;
			winGlowContainer.visible = hasWinAlpha;
			winGlowContainer.alpha = winAlphaSnap;

			for (let idx = 0; idx < CELL_COUNT; idx++) {
				const cell = cellMeta[idx];
				const { reel } = cell;
				const bit = 1 << idx;
				const isWon = hasWinAlpha && (winCellMask & bit) !== 0;
				let wonTurn = 0;
				let wonSwell = 0;
				let wonLight = 0;
				if (isWon) {
					wonTurn =
						winPulseSnap > 0
							? clamp01((winPulseSnap * winSpanSnap - winDelay[idx]) / (WIN.rise * winSpanSnap))
							: 1;
					wonSwell = (winPopSnap ? WIN.pop : WIN.swell) * Math.sin(wonTurn * Math.PI) * motion;
					wonLight = wonTurn * winAlphaSnap;
				}
				const lift = knock.live ? liftAt(cell.cx, cell.cy, now) : 0;
				const baseColor = cell.parity === 0 ? tone.cell0 : tone.cell1;
				const symName = boardNames[idx];
				const winPad = WIN_PAD[symName] ?? DEFAULT_WIN_PAD;
				const colour = isWon ? mixColor(baseColor, winPad.pad, wonLight) : baseColor;

				const lost = winDimSnap > 0 && (winCellMask & bit) === 0 ? winDimSnap : 0;
				const passed = awaited > 0 && laneVal[reel] <= 0 ? awaited * awaitShade : 0;
				const held = (winCellMask & bit) !== 0 ? 0 : carry[reel];
				const shade = Math.max(lost, passed, held);
				const padTint = shade <= 0 ? 0xffffff : mixColor(0xffffff, SHADE, shade);

				const padSprite = padSprites[idx];
				padSprite.position.y = cell.cy - lift * 0.3;
				padSprite.scale.set(padBaseScale * (1 + wonSwell + (lift / CELL) * 0.45));
				padSprite.tint = multiply(colour, padTint);

				let night = nightHasMark[idx] ? nightMark[idx] : -1;
				if (night < 0) {
					night =
						(vacantMask & bit) === 0 && (spinningMask & (1 << reel)) === 0 && symName === 'S'
							? 1
							: 0;
				}
				const nightSprite = nightSprites[idx];
				if (night > 0) {
					nightSprite.visible = true;
					nightSprite.scale.set(
						nightBaseScale * night * (1 + 0.07 * Math.sin(night * Math.PI) * motion),
					);
				} else if (nightSprite.visible) {
					nightSprite.visible = false;
				}

				const glowSprite = glowSprites[idx];
				if (isWon && coverAlpha[idx] <= 0) {
					glowSprite.visible = true;
					glowSprite.scale.set(glowBaseScale * (1 + wonSwell));
					glowSprite.tint = winPad.glow;
					glowSprite.alpha = 0.8 * wonTurn;
				} else if (glowSprite.visible) {
					glowSprite.visible = false;
				}
			}
		}

		// Anticipation lane cloths, borders, and beams (SKIPPED ON IDLE)
		if (lanesDirty) {
			lanesDirty = false;
			let lanesKey = clothBound ? '1' : '0';
			for (let reel = 0; reel < REELS; reel++) {
				const lane = laneVal[reel];
				const clothBox = laneCloths[reel];
				if (clothBound && lane > 0) {
					clothBox.box.visible = true;
					clothBox.mask.scale.y = Math.max(1 / OPENING.height, lane);
				} else if (clothBox.box.visible) {
					clothBox.box.visible = false;
				}
				const beam = beamSprites[reel];
				if (lane > 0) {
					const side = BEAM.side + BEAM.grow * build.level;
					beam.visible = true;
					beam.position.set(reelCellX[reel] - side, -PANEL_PAD - BEAM.over);
					beam.scale.set(
						(CELL + side * 2) / bed.beam.width,
						((PANEL_PAD + BEAM.over + OPENING.height * lane) * 1.04) / bed.beam.height,
					);
					beam.tint = tone.beam;
					beam.alpha =
						lane *
						(BEAM.alpha +
							BEAM.rise * build.level +
							BEAM.flare * build.flare +
							BEAM.breath * (0.5 + build.level) * motion * Math.sin(build.phase));
					lanesKey += `|${reel}:${lane.toFixed(3)}`;
				} else if (beam.visible) {
					beam.visible = false;
				}
			}
			if (awaited > 0) lanesKey += `|${build.level.toFixed(3)}:${build.flare.toFixed(3)}`;
			if (lanesKey !== lastLanesKey) {
				lastLanesKey = lanesKey;
				drawLanes(Boolean(clothBound));
			}
		}

		// Covers & cover mask (only when dirty)
		if (coversDirty) {
			coversDirty = false;
			hasAnyCover = drawCoversAndMask();
		}

		// Wipes (only when dirty)
		if (wipesDirty) {
			wipesDirty = false;
			if (hasActiveWipes || wipesGraphics.visible) drawWipes();
		}

		// Clearing mask & falling rabbit blankets (only when dirty)
		if (clearingSnap !== clearMasked) {
			clearMasked = clearingSnap;
			clearMask.visible = clearingSnap;
			clearingContainer.mask = clearingSnap ? clearMask : null;
		}
		if (dropsDirty) {
			dropsDirty = false;
			if (hasDropsSnap || dropsGraphics.visible) drawDrops();
		}

		// Win piping (only when dirty)
		if (pipingDirty) {
			pipingDirty = false;
			pipingUnderGraphics.alpha = winAlphaSnap;
			pipingOverGraphics.alpha = winAlphaSnap;
			const pipingKey =
				winAlphaSnap <= 0
					? '0'
					: `${winActCountSnap}:${winPulseSnap > 0 ? winPulseSnap.toFixed(3) : '1'}:${rabbitsCountSnap}:${coverVersion}:${toneChanged ? 1 : 0}`;
			if (pipingKey !== lastPipingKey) {
				lastPipingKey = pipingKey;
				drawPiping(pipingUnderGraphics, false);
				drawPiping(pipingOverGraphics, true);
			}
		}

		// Win lines (shared GraphicsContext; only when dirty)
		if (linesDirty) {
			linesDirty = false;
			const paths = syncPaths(winLinesSnap);
			const drawn = winPulseSnap > 0 ? clamp01(winPulseSnap / LINE.drawn) : 1;
			const lineAlpha = winAlphaSnap * winThreadSnap;
			const showLines = paths.length > 0 && drawn > 0 && lineAlpha > 0;
			linesUnderGraphics.visible = showLines;
			linesUnderGraphics.alpha = lineAlpha;
			linesOverContainer.visible = showLines && hasAnyCover;
			linesOverContainer.alpha = lineAlpha;
			const linesKey = !showLines
				? '0'
				: `${winActCountSnap}:${paths.length}:${drawn >= 1 ? '1' : drawn.toFixed(3)}`;
			if (linesKey !== lastLinesKey) {
				lastLinesKey = linesKey;
				drawLinesContext(paths, drawn);
			}
		}

		// 5×10 Pooled reel symbol sprites:
		// Fast path when reels are resting (idle/win): pure flat loop with ZERO Svelte Proxy reads!
		const reelsLive = isReelsAnimating();
		const activeBoard =
			reelsLive ||
			lastReelsLive ||
			droppingMask !== 0 ||
			winActMask !== 0 ||
			hasActiveWipes ||
			hasActiveHops ||
			knock.live ||
			awaited > 0 ||
			carryLive;
		lastReelsLive = reelsLive;

		if (!activeBoard) {
			// ULTRA-FAST IDLE PATH: 25 resting cells, zero Svelte Proxy reads, zero allocations
			for (let reel = 0; reel < REELS; reel++) {
				if (colDropping[reel]) {
					colDropping[reel] = false;
					restContainer.addChild(colContainers[reel]);
				}
				const sprites = symbolSprites[reel];
				const colMidX = reelCellX[reel] + CELL / 2;
				for (let row = 0; row < ROWS; row++) {
					const idx = reel * ROWS + row;
					const sprite = sprites[row];
					const bit = 1 << idx;
					const name = boardNames[idx];
					const tex = texMap[name];
					if (
						!tex ||
						boardUnder[idx] !== 0 ||
						(vacantMask & bit) !== 0 ||
						(riggedMask & bit) !== 0
					) {
						if (sprite.visible) sprite.visible = false;
						continue;
					}
					if (sprite.texture !== tex) sprite.texture = tex;
					sprite.visible = true;
					if (coverAlpha[idx] > 0) {
						breezeScratch.lean = 0;
						breezeScratch.swell = 1;
					} else {
						breezePoseAt(now, reel, row, name, breezeScratch);
					}
					const size = CELL * (SYMBOL_SCALE[name] ?? 1) * breezeScratch.swell;
					const lean = breezeScratch.lean;
					sprite.position.set(
						colMidX + (size / 2) * Math.sin(lean),
						cellMeta[idx].cy + (size / 2) * (1 - Math.cos(lean)),
					);
					sprite.scale.set((size / tex.width) * (boardLeft[idx] ? -1 : 1), size / tex.height);
					sprite.rotation = lean;
					if (symbolsDirty) {
						sprite.alpha = 1;
						const lost = winDimSnap > 0 && (winCellMask & bit) === 0 ? winDimSnap : 0;
						sprite.tint = lost <= 0 ? 0xffffff : mixColor(0xffffff, SHADE_SYMBOL, lost);
					}
				}
				// Hide leaving slots if any were left visible
				for (let slot = ROWS; slot < ROWS * 2; slot++) {
					if (sprites[slot].visible) sprites[slot].visible = false;
				}
			}
			symbolsDirty = false;
		} else {
			// FULL ACTIVE PATH (spinning, dropping, winning, anticipation, knocks) — still zero Proxy reads!
			for (let reel = 0; reel < REELS; reel++) {
				const dropping = (droppingMask & (1 << reel)) !== 0;
				if (dropping !== colDropping[reel]) {
					colDropping[reel] = dropping;
					(dropping ? dropContainer : restContainer).addChild(colContainers[reel]);
				}
				const resting = !dropping;
				const sprites = symbolSprites[reel];
				const colMidX = reelCellX[reel] + CELL / 2;
				const edge = reel === 0 ? 1 : reel === REELS - 1 ? -1 : 0;
				let usedMask = 0;

				forEachReelItem(reel, now, (slot, k, y, dx, rot, symbol: RawSymbol) => {
					if (resting && (k < 0 || k >= ROWS)) return;
					if (symbol.under) return;
					const inGrid = k >= 0 && k < ROWS;
					const idx = inGrid ? reel * ROWS + k : -1;
					const bit = idx >= 0 ? 1 << idx : 0;
					if (idx >= 0 && ((vacantMask & bit) !== 0 || (riggedMask & bit) !== 0)) return;
					const texture = texMap[symbol.name];
					if (!texture) return;

					usedMask |= 1 << slot;
					const sprite = sprites[slot];
					if (sprite.texture !== texture) sprite.texture = texture;
					sprite.visible = true;

					if (!inGrid || coverAlpha[idx] > 0) {
						breezeScratch.lean = 0;
						breezeScratch.swell = 1;
					} else {
						breezePoseAt(now, reel, k, symbol.name, breezeScratch);
					}

					landPoseAt(now, reel, k, symbol.name, landScratch);

					let pop = REST_POSE;
					if (resting && idx >= 0 && (winActMask & bit) !== 0) {
						pop = winPop(
							popAt(now, winActDelay[idx]),
							symbol.name,
							!winPopSnap && winActBig[idx] !== 0,
							winSmallSnap,
						);
					}

					let tuckT = 0;
					let tuckDir = 0;
					if (resting && idx >= 0) {
						const w = wipeDir[idx];
						const c = coverAlpha[idx];
						if (w && c < 1) {
							const u = clamp01(c / 0.45);
							tuckT = u * u * (3 - 2 * u);
							tuckDir = w;
						}
					}

					const size =
						CELL * (SYMBOL_SCALE[symbol.name] ?? 1) * breezeScratch.swell * (1 - 0.3 * tuckT);
					const lean = breezeScratch.lean + pop.rot;

					let hop = 0;
					if (idx >= 0 && hopVal[idx] >= 0) {
						hop = -CELL * 0.09 * (0.5 - 0.5 * Math.cos(hopVal[idx] * Math.PI * 2)) * motion;
					}

					const lift = resting && knock.live && inGrid ? liftAt(colMidX, cellMeta[idx].cy, now) : 0;

					sprite.position.set(
						colMidX +
							dx +
							popShift(pop, size, edge) +
							(size / 2) * Math.sin(lean) +
							tuckDir * CELL * 0.2 * tuckT,
						y +
							CELL / 2 +
							(size / 2) * (1 - Math.cos(lean)) +
							hop -
							lift +
							(size * (1 - landScratch.sy * pop.sy)) / 2 -
							popLift(pop, size, k === 0) +
							CELL * 0.12 * tuckT,
					);
					sprite.scale.set(
						((size * landScratch.sx * pop.sx) / texture.width) * (symbol.left ? -1 : 1),
						(size * landScratch.sy * pop.sy) / texture.height,
					);
					sprite.rotation = lean + rot;
					sprite.alpha = 1 - tuckT;

					const wonBit = idx >= 0 && (winCellMask & bit) !== 0;
					const lost = winDimSnap > 0 && !wonBit ? winDimSnap : 0;
					const passed =
						awaited > 0 && laneVal[reel] <= 0 && symbol.name !== 'S' ? awaited * awaitShade : 0;
					const held = symbol.name === 'S' || wonBit ? 0 : carry[reel];
					const symShade = Math.max(lost, passed, held);
					sprite.tint = symShade <= 0 ? 0xffffff : mixColor(0xffffff, SHADE_SYMBOL, symShade);
				});

				for (let slot = 0; slot < ROWS * 2; slot++) {
					if ((usedMask & (1 << slot)) === 0 && sprites[slot].visible) {
						sprites[slot].visible = false;
					}
				}
			}
			symbolsDirty = false;
		}

		// Floating board message (retrigger)
		if (msgAlphaSnap > 0) {
			messageText.visible = true;
			if (messageText.text !== msgTextSnap) messageText.text = msgTextSnap;
			messageText.position.set(BOARD_SIZES.width / 2, BOARD_SIZES.height / 2 - msgRiseSnap * 60);
			messageText.alpha = msgAlphaSnap;
		} else if (messageText.visible) {
			messageText.visible = false;
		}
	};

	onMount(() => {
		const stopIdle = startIdle();
		const stopFrame = onFrame(frame);
		frame(performance.now());
		return () => {
			stopFrame();
			stopIdle();
			fade.destroy();
			linesContext.destroy();
			destroyBedTextures(bed);
		};
	});
</script>

<!-- Structural child layers seated inside boardRoot at exact zIndex positions -->
<Container zIndex={20}>
	<LaneFeathers />
	<WinRigs />
</Container>

<!-- Keep a single Rabbits subtree across clearing/resting so RigbySkeletons never remount -->
<Container zIndex={reelView.clearing ? 41 : 60}>
	<Rectangle
		isMask={reelView.clearing}
		visible={reelView.clearing}
		x={-PANEL_PAD}
		y={-FRAME.inner}
		width={PANEL_SIZES.width}
		height={BOARD_SIZES.height + FRAME.inner * 2}
	/>
	<Rabbits />
</Container>

<Container zIndex={65}>
	<TriggerFeathers />
</Container>
