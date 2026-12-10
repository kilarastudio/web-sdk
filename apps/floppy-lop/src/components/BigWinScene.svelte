<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { CELL, FONT, GAP as CELL_GAP, PALETTE, PANEL_SIZES } from '../game/constants';
	import { fluffGraphic } from '../game/feather';
	import { airScale, airSprite, flutter, lifeAlpha, sail } from '../game/airborne';
	import { GAME_FONT, TITLE_FONT, supportsGameFont, supportsTitleFont } from '../game/gameFont';
	import {
		clamp01,
		cubicOut,
		flourish,
		mixColor,
		onFrame,
		quadIn,
		sineInOut,
	} from '../game/motion';
	import { pressSlot } from '../game/pressSlot';
	import {
		createRig,
		flopSheet,
		rollSheet,
		sheetAt,
		sheetFrame,
		RIG_CELL,
		type Rig,
	} from '../game/rig.svelte';
	import { FLOP_PLAY, RABBIT_GROW, ROLL_PLAY } from '../game/rabbits.svelte';
	import { gust, toMidday, world } from '../game/world.svelte';
	import { hideBoard, showBoard } from '../game/board.svelte';
	import { sceneTexture } from '../game/scene.svelte';
	import { hit as knock } from '../game/impact.svelte';
	import { winFieldOnce } from '../game/winField';
	import { sfx, sfxCapped, sfxPaced, sfxWinLevel } from '../game/sfx';

	// A big win's scene (rebuilt 2026-12-07 after a blind review: "a label and a count over a
	// board dimmed a little; the levels differ only in their label; the rabbit sits half under the
	// title"). The board recedes under a dark scrim and the scene stands in one column, top to
	// bottom: (the feature's headline,) the rabbit in its own space, the level's title, the amount.
	// Nothing in the column covers anything else; on a small screen the whole column is made
	// smaller, never overlapped. The deeper the sleep, the bigger the win (user, 2026-12-04).
	// Every level is its own show (2026-12-08, after a blind review: "one picture for five levels,
	// MAX looks like BIG"). What the rabbit does is what tells them apart, and it is all drawings
	// the board already plays (two rigs and two sheets, no new pose); the light, the title's colour
	// and what flies change with it:
	//   BIG    the scrim comes down, the rabbit drops in sitting up and perks its ears; the title
	//          drops in and gives; the amount counts in gold; stuffing bursts out beside the words
	//   SUPER  the rabbit flops down onto its belly (the flop sheet) and the bed takes it; a warm
	//          light comes up behind it; a gust sweeps leaves across the screen; things grow
	//   MEGA   it rolls right round (the roll sheet), off the bed and down with a plop; the day
	//          turns to late afternoon, beams of low sun lean in, gold leaves and tufts fall
	//   EPIC   sunset, on the whole screen: the board and the HUD step away, the sun comes down
	//          and the scrim turns to a warm dusk, the rabbit dozes off and snores, the beams turn
	//          to the last sun, pillows start to fall among the feathers, the amount breathes
	//   MAX    morning: it wakes with a start and makes its biggest hop, the hardest thump; the
	//          sun climbs back and the dusk turns to gold, a storm of pillows and feathers comes
	//          down, the amount grows, and the rabbit goes on, a roll and a high hop in turn, for
	//          as long as the win stands (a MAX win stands longer, components/Win.svelte)
	// (User, 2026-12-08, "setuju semua saran", after two blind reviews named what was missing:
	// EPIC and MAX take the whole screen, which lifts the 2026-12-04 choice of "no backdrop" for
	// these two rare levels only; the title stands on a cloth ribbon, not a box; EPIC is a warm
	// dusk, no longer darker than the levels before it; pillows and feathers fall, not tufts and
	// leaves.)
	// A count that opens past BIG, a feature's total and reduced motion bring the rabbit lying, as
	// before; a level reached while the rabbit is still busy is played when it is free.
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
	// `done`: the count has ended (a spin's win): the amount lands with a last beat.
	// Nothing stands still while the win shows (second blind review of 2026-12-08: "between the
	// moments that move it is held poses and frozen numbers"): an awake rabbit with nothing to do
	// makes a hop every second, also after the count, and the end of the count is a beat of its own.
	type Props = {
		level: number;
		title: string;
		amount: string;
		leaving: boolean;
		headline?: string;
		done?: boolean;
	};
	const { level, title, amount, leaving, headline = '', done = false }: Props = $props();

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
	// (Until 2026-12-09 BIG, SUPER and MEGA stood on the board under a night scrim of 0.7 to 0.78:
	// "the symbols and the numbers show through, cluttered", blind review 5. Now every level has
	// the screen to itself, so the scrim only has to set the hour, not hide a board.)
	const SCRIM: Record<number, number> = { 0: 0.7, 6: 0.52, 7: 0.55, 8: 0.58, 9: 0.56, 10: 0.5 };
	// the hour the scrim sets before sunset: a deep afternoon blue at BIG and SUPER, turning to
	// the brown of late afternoon at MEGA
	const DAY = { big: 0x10263c, mega: 0x3b2416 };
	// EPIC's sunset: what the scrim's night turns to, how deep the meadow's own dusk goes (the
	// sky's `dusk`, 0 to 1), and how quickly the sky follows (ms)
	const SUNSET = { tint: 0x4a1a26, sky: 0.45, ease: 420 };
	// EPIC and MAX on a spin: the board and the HUD step away and the column may grow by `grow`
	// into the room they leave, over `ms`
	const CLEAR = { grow: 0.25, ms: 420 };
	// the title and the amount come in once the board has all but gone (its fade is 260 ms)
	const SETTLE = { after: 190, ms: 130 };
	// MAX's morning: what the scrim's night turns to, and the title's colour at each level (the
	// letters are cream; a tint warms them, cools them at night, and gilds them at MAX)
	// (the first morning, 80% of #4a2a10, read as "muddy brown" to a blind reviewer: now a lighter
	// gold, with a flash of light as MAX strikes and a larger title)
	const DAWN = { tint: 0x6e440c, ms: 900, flash: 0.5, flashMs: 380, title: 0.14 };
	const TITLE_TINT: Record<number, number> = {
		6: 0xffffff,
		7: 0xffe9ad,
		8: 0xffc67a,
		9: 0xffb38f,
		10: 0xffd04a,
	};
	const HALO: Record<number, { strength: number; tint: number }> = {
		0: { strength: 0.14, tint: 0xffe6bf },
		6: { strength: 0.1, tint: 0xfff0d6 },
		7: { strength: 0.2, tint: 0xfff0d6 },
		8: { strength: 0.28, tint: 0xffc07a },
		9: { strength: 0.42, tint: 0xffa66b },
		10: { strength: 0.7, tint: 0xffdc7a },
	};
	const HALO_STRENGTH: Record<number, number> = {
		0: HALO[0].strength,
		6: HALO[6].strength,
		7: HALO[7].strength,
		8: HALO[8].strength,
		9: HALO[9].strength,
		10: HALO[10].strength,
	};
	// The rabbit, in the lying rig's units (the scene draws that rig at the column's scale). The
	// board shows the lying rabbit RABBIT_GROW.flop times as large as the sitting one, and both
	// sheets show a strip of two cells with the lying rabbit in its middle; the sitting rabbit of
	// the flop's first frame is in the strip's first cell, `side` left of the middle.
	const LIE = RABBIT_GROW.flop / RABBIT_GROW.land;
	const ART = RIG_CELL / CELL / LIE;
	const SHEET = { strip: (2 * CELL + CELL_GAP) * ART, side: ((CELL + CELL_GAP) / 2) * ART };
	// The sitting rabbit is shown `large` times its size beside the lying one on the board, so it
	// fills its place in the column (the same drawing scale as the lying rabbit); the flop's frames
	// shrink from that to the board's proportion as it comes to lie. Its height (rabbit_sit: 471 of
	// its 512), and when it perks its ears after landing. The roll: how much it swells while it
	// turns, how far it leaves the title, how much it gives as it plops.
	const SIT = { large: LIE, height: (471 / LIE) * LIE };
	const TURN = { swell: 0.12, hop: 120, give: 0.08 };
	// how far above the lying rabbit's top a rolling one reaches (its drawing at its highest,
	// swollen, and the hop), in the lying rig's units: the column keeps that much of the screen
	// free above the rabbit at the levels it rolls at
	let rise: number | undefined;
	const rollRise = () => {
		const rolling = rollSheet();
		if (rise !== undefined || !rolling?.top.length) return rise ?? TURN.hop;
		const high = (SHEET.strip * rolling.textures[0].height) / rolling.textures[0].width;
		rise = high * (Math.max(...rolling.top) * (1 + TURN.swell) - rolling.top[0]) + TURN.hop;
		return rise;
	};
	// MAX: the rabbit's hops after its first, the pause between its acts, and how close two bursts
	// of stuffing may follow each other
	const CHEER = { hop: 230, pause: 140, burst: 1300 };
	// an awake rabbit with nothing to do while the count runs: a small hop, how often, how high
	// sitting and lying; and the count's last beat: the amount's jump and the rabbit's hop
	// (first build: 64 and 56 u, which hardly showed on a phone)
	const FIDGET = { every: 1000, sit: 130, lie: 96, first: 480 };
	const END = { jump: 0.16, hop: 150 };
	const HOP: Record<number, number> = { 7: 90, 8: 150, 9: 0, 10: 230 };
	const RISE_MS = 320;
	const DROP_MS = 320;
	// a title's delay before it drops in: the first after the scrim, a new level's after the old
	// title has gone
	// (2026-12-08: the swap took 220 + 380 ms, and for a third of a second no title could be read)
	const AFTER = { first: 120, swap: 110 };
	const OFF_MS = 150;
	const GIVE_MS = 260;
	const LEAVE_MS = 320;
	const SNORE_MS = 2600;
	const FALL_MS = 340;
	const HOP_MS = 460;
	const GROW_MS = 420;
	const BURST = 14;
	// what falls: feathers from MEGA, pillows among them from EPIC, a storm of both at MAX
	const RAIN = { feathers: 14, pillows: 5, storm: 22, stormPillows: 9 };
	// the painted feathers (192 px) and pillow (256 px): board units per pixel at size 1
	const FEATHER = 0.42;
	const PILLOW = 0.7;
	// The title's ribbon (static/assets/bg/ribbon.webp, output/floppy-lop/art/bigwin/export.py,
	// which prints these, in the picture's pixels): its two ends, which keep their shape while the
	// middle stretches; its height; the flat band the words stand on (its height and its middle,
	// from the top; the tails hang below it); how much of each end the words keep off; and the
	// band's height against the words'
	const RIBBON = { left: 188, right: 188, height: 150, band: 105, centre: 53, end: 140, tall: 1.3 };
	const SWEEP = 14;
	const SEEDS = 14;
	const SHAFTS = 4;
	// when the rabbit comes: on a spin after the scrim, on a total a little later
	const ARRIVE = { spin: 220, total: 650 };
	const TOTAL_SEEDS = 500;

	const context = getContext();
	const root = new PIXI.Container();
	// the scrim is one rectangle drawn once and stretched to the screen
	const dim = new PIXI.Graphics().rect(0, 0, 1, 1).fill(0xffffff);
	const glow = new PIXI.Container();
	const air = new PIXI.Container();
	const bed = new PIXI.Container();
	// MAX strikes with a flash of warm light, under the column (over it, the title and the amount
	// were washed out for the flash's first frames)
	const flash = new PIXI.Graphics().rect(0, 0, 1, 1).fill(0xffe9a8);
	flash.visible = false;
	root.addChild(dim, glow, flash, air, bed);
	addLayer(root);
	const halo = glow.addChild(airSprite('halo'));

	// a line of the game's letters, with lazy UI-font fallback and cached bounds so reading
	// width()/height() every frame never triggers Pixi getLocalBounds()
	const label = (
		font: string,
		size: number,
		fill: number,
		supports: (text: unknown) => boolean,
	) => {
		const drawn = new PIXI.BitmapText({ text: '', style: { fontFamily: font, fontSize: size } });
		let plain: PIXI.Text | undefined;
		const view = new PIXI.Container();
		drawn.anchor.set(0.5);
		view.addChild(drawn);
		let shown = '';
		let w = 1;
		let h = 1;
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
				if (game) {
					if (plain) plain.visible = false;
					drawn.text = text;
					w = Math.max(1, drawn.width);
					h = Math.max(1, drawn.height);
				} else {
					if (!plain) {
						plain = new PIXI.Text({
							text: '',
							style: {
								fontFamily: FONT,
								fontSize: size * 0.92,
								fontWeight: '800',
								fill,
								stroke: { color: PALETTE.outline, width: size * 0.11, join: 'round' },
							},
						});
						plain.anchor.set(0.5);
						view.addChild(plain);
					}
					plain.visible = true;
					plain.text = text;
					w = Math.max(1, plain.width);
					h = Math.max(1, plain.height);
				}
			},
			// the scale at which the line fits the bed
			fit: () => Math.min(1, (BED.halfWidth * 2 - 190) / w),
			// the line's width and height at scale 1
			width: () => w,
			height: () => h,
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

	// the rabbit: its two rigs, and the sprite that shows a sheet's frame in their place
	let lie: Rig | undefined;
	let sit: Rig | undefined;
	const sheet = new PIXI.Sprite();
	sheet.anchor.set(0.5, 1);
	sheet.visible = false;
	bed.addChildAt(sheet, bed.getChildIndex(fallen.view));
	// the ribbon the title stands on: over the rabbit, under the words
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
	if (ribbon) {
		ribbon.visible = false;
		bed.addChildAt(ribbon, bed.getChildIndex(fallen.view));
	}
	// its width now, in its picture's pixels (it eases to a new title's width)
	let ribbonWide = 0;
	let pose: 'sit' | 'lie' = 'lie';
	let arrived = false;
	let perked = false;
	// the sheet now playing: the flop (sitting to lying) or the roll; `down`: its landing has struck
	let turn: { kind: 'flop' | 'roll'; at: number; down: boolean } | undefined;
	// MAX: when the rabbit's next act of joy starts (0: one is playing), and how many it has made
	const cheer = { at: 0, made: 0 };
	// the rabbit has landed (when), and whether it is asleep now
	let landed = 0;
	let asleep = false;
	// a reaction waiting for the rabbit to land, and the hop playing
	let waiting = 0;
	let hop = { at: 0, height: 0, soft: false };
	// since when the rabbit has had nothing to do, and when the count ended (0: it runs)
	let rested = 0;
	let ended = 0;

	let seed = 20261204;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0x100000000;
	};
	// a painted picture of the air (a feather, the pillow); a feather that has not loaded is a tuft
	const painted = (name: string) => {
		const texture = sceneTexture(name);
		if (!texture) return undefined;
		const sprite = new PIXI.Sprite(texture);
		sprite.anchor.set(0.5);
		sprite.visible = false;
		return air.addChild(sprite);
	};
	const feather = (index: number) => {
		const sprite = painted(`feather-${index % 4}`);
		return sprite ? { view: sprite, k: FEATHER } : { view: air.addChild(fluffGraphic()), k: 1 };
	};
	// the burst leaves from both sides of the words and flies outward, so it never crosses them
	const burst = Array.from({ length: BURST }, (_, index) => {
		const side = index % 2 ? 1 : -1;
		const angle = (random() - 0.55) * 1.3;
		const reach = 300 + random() * 300;
		return {
			...feather(index),
			late: random() * 110,
			from: { x: side * (300 + random() * 90), y: -60 + random() * 200 },
			x: side * Math.cos(angle) * reach,
			y: Math.sin(angle) * reach * 0.8,
			sway: 14 + random() * 18,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * 3,
			size: 1.1 + random() * 0.6,
		};
	});
	// what falls over the whole screen: feathers from MEGA, pillows among them from EPIC, and a
	// storm of both at MAX
	type Faller = {
		view: PIXI.Container;
		pillow: boolean;
		from: number;
		k: number;
		x: number;
		period: number;
		offset: number;
		sway: number;
		phase: number;
		turn: number;
		size: number;
	};
	const faller = (from: number, pillow: boolean, index: number): Faller | undefined => {
		const made = pillow ? painted('pillow') : undefined;
		if (pillow && !made) return undefined;
		return {
			...(made ? { view: made, k: PILLOW } : feather(index)),
			pillow,
			from,
			x: random(),
			period: (pillow ? 3400 : 4000) + random() * 2400,
			offset: random(),
			sway: (pillow ? 18 : 50) + random() * 40,
			phase: random() * Math.PI * 2,
			turn: (random() - 0.5) * (pillow ? 1.1 : 1.6),
			size: pillow ? 0.75 + random() * 0.45 : 0.9 + random() * 0.7,
		};
	};
	const rain = [
		...Array.from({ length: RAIN.feathers }, (_, index) => faller(MEGA, false, index)),
		...Array.from({ length: RAIN.pillows }, (_, index) => faller(EPIC, true, index)),
		...Array.from({ length: RAIN.storm }, (_, index) => faller(MAX, false, index + 2)),
		...Array.from({ length: RAIN.stormPillows }, (_, index) => faller(MAX, true, index)),
	].filter((item): item is Faller => Boolean(item));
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
	const timers = new Set<ReturnType<typeof setTimeout>>();
	const schedule = (fn: () => void, ms: number) => {
		const timer = setTimeout(() => {
			timers.delete(timer);
			if (!root.destroyed) fn();
		}, ms);
		timers.add(timer);
	};
	const reached: Record<number, number> = {};
	const thumps: { at: number; power: number }[] = [];
	let dropped = born;
	let delay = AFTER.first;
	let knocked = born;
	let fallenScale = 1;
	let gusted = 0;
	// the sky is the scene's to turn (a win in the base game, at midday), and it has turned it
	const ownSky = world.mix < 0.5;
	let skied = false;
	let left = 0;
	// when the board and the HUD stepped away (EPIC and MAX on a spin), and the last frame's time
	let cleared = 0;
	let before = born;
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

	const play = (rig: Rig | undefined, name: string, then: string, mix = 0.12) => {
		if (!rig?.hasAnimation(name)) return;
		rig.play(name, false, mix);
		if (rig.hasAnimation(then)) rig.queue(then, true, 0.2);
	};
	const lying = () => {
		if (lie) return lie;
		lie = createRig('rabbit_lie');
		if (lie) {
			bed.addChildAt(lie, bed.getChildIndex(sheet));
			if (lie.hasAnimation('idle')) lie.play('idle', true, 0);
		}
		return lie;
	};
	// Every level takes the whole screen (a spin's win; a total stands on the bare meadow already).
	// Until 2026-12-09 only EPIC and MAX did; the user agreed to the same for BIG, SUPER and MEGA
	// ("dilanjutkan", after blind review 5).
	const clear = (now: number) => {
		if (cleared || headline !== '') return;
		cleared = now;
		void hideBoard();
		context.eventEmitter.broadcast({ type: 'uiHide' });
	};
	let restored = false;
	const restore = () => {
		if (!cleared || restored) return;
		restored = true;
		void showBoard();
		context.eventEmitter.broadcast({ type: 'uiShow' });
	};
	const roll = (now: number) => {
		turn = { kind: 'roll', at: now, down: false };
		sfxCapped('sfx_roll_turn', { span: 900 });
	};
	// The rabbit's act for a level. Sitting, it flops first (SUPER's act; a higher level's own act
	// follows it). Lying: at MEGA it rolls, at EPIC it dozes off into its sleep, at MAX it wakes with
	// a start and hops, and goes on (`cheer`). Without the sheets or with reduced motion it reacts
	// with its lying rig only: awake it perks up (`win`), asleep it lifts an ear (`win_sleep`).
	// One act at a time: a level reached meanwhile waits for it.
	const react = (step: number, now: number) => {
		if (!landed || turn) {
			waiting = Math.max(waiting, step);
			return;
		}
		const lively = flourish() > 0;
		if (pose === 'sit') {
			turn = { kind: 'flop', at: now, down: false };
			waiting = Math.max(waiting, step > SUPER ? step : 0);
			sfxPaced('sfx_rabbit_flop');
			return;
		}
		// a total's rabbit sleeps under its headline: it keeps to its rig's reactions and a hop
		if (step === MEGA && lively && rollSheet() && !total()) {
			roll(now);
			return;
		}
		if (step === EPIC && !asleep) {
			asleep = true;
			play(lie, 'doze', 'sleep');
		} else if (step === MAX && total()) {
			asleep = true;
			play(lie, 'start', 'sleep');
		} else if (step === MAX) {
			play(lie, asleep ? 'start' : 'win', lively ? 'idle' : 'sleep');
			asleep = !lively;
		} else play(lie, asleep ? 'win_sleep' : 'win', asleep ? 'sleep' : 'idle');
		// under a total's headline a hop stays inside the gap below it (it crossed the headline)
		if (HOP[step] && lively)
			hop = {
				at: now,
				height: total() ? Math.min(HOP[step], GAP.headline - 6) : HOP[step],
				soft: false,
			};
	};
	// what follows an act that has ended: the level that waited for it, or at MAX the next act of joy
	const after = (now: number) => {
		if (waiting) {
			const step = waiting;
			waiting = 0;
			react(step, now);
		} else if (reached[MAX] !== undefined && !total()) cheer.at = now + CHEER.pause / speed();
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
			// every level takes the whole screen (a spin's win)
			if (hit >= BIG) clear(now);
			// one thump and one reaction for the moment, however many levels it passed
			if (hit > BIG) {
				thumps.push({ at: now, power: hit === MAX ? 0.34 : 0.1 });
				// the bed and the meadow behind the scene take it too
				knock(hit === MAX ? 1 : 0.6);
				react(hit, now);
			}
			// the level's hit strikes with its burst; levels passed in one moment (a count finished at
			// once) are heard as the highest of them only (2026-12-05 audit: three hits stacked)
			if (hit) schedule(() => sfxWinLevel(hit), Math.max(0, reached[hit] - now));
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
				fallen.view.tint = heading.view.tint;
				fallenScale = heading.view.scale.y;
				knocked = now;
				delay = AFTER.swap;
			}
			heading.set(next);
			heading.view.tint = TITLE_TINT[level] ?? 0xffffff;
			dropped = now;
		});
	});

	$effect(() => count.set(amount));

	// The count has ended: its last beat. The amount jumps, stuffing bursts again, and a rabbit
	// that is free hops (asleep it lifts an ear). MAX is reached at this moment and has its own.
	$effect(() => {
		if (!done) return;
		untrack(() => {
			if (ended) return;
			const now = performance.now();
			ended = now;
			if (level >= MAX || flourish() === 0) return;
			thumps.push({ at: now, power: END.jump });
			knock(0.4);
			if (!landed || turn || hop.height) return;
			if (pose === 'sit') play(sit, 'win', 'idle');
			else play(lie, asleep ? 'win_sleep' : 'win', asleep ? 'sleep' : 'idle');
			if (!asleep) hop = { at: now, height: END.hop, soft: false };
		});
	});
	$effect(() => banner.set(headline));

	$effect(() => {
		if (!leaving) return;
		untrack(() => {
			if (left) return;
			left = performance.now();
			// a total's amount rises and fades where it stands: one airy breath
			if (banner.text !== '' && flourish() > 0) sfx('sfx_total_leave');
			if (skied) void toMidday(700);
			skied = false;
			restore();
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
		const passed = Math.max(0, Math.min(100, now - before)) * speed();
		before = now;

		// the sheet the rabbit is in: its frame, how much of the sitting rabbit is left in it (its
		// height and its place), and for the roll how far over it is, off the title and giving
		let drawn: PIXI.Texture | undefined;
		let sitting = pose === 'sit' ? 1 : 0;
		const over = { turn: 0, hop: 0, give: 0 };
		const flop = flopSheet();
		const rolling = rollSheet();
		if (turn?.kind === 'flop' && flop) {
			const time = clamp01(since(turn.at) / FLOP_PLAY.ms);
			const progress = FLOP_PLAY.ease(time);
			const last = flop.textures.length - 1;
			drawn = flop.textures[sheetFrame(flop, progress)];
			sitting = 1 - sineInOut(progress);
			// its belly touches down: the scene takes it
			if (progress >= flop.progress[Math.min(last, flop.land || last)] && !turn.down) {
				turn.down = true;
				thumps.push({ at: now, power: 0.2 });
				knock(0.7);
			}
			if (time >= 1) {
				turn = undefined;
				drawn = undefined;
				pose = 'lie';
				sitting = 0;
				play(lying(), 'settle', 'idle', 0);
				after(now);
			}
		} else if (turn?.kind === 'roll' && rolling) {
			const time = clamp01(since(turn.at) / ROLL_PLAY.ms);
			const at = sheetAt(rolling, ROLL_PLAY.ease(time));
			const last = rolling.textures.length - 1;
			const land = Math.min(rolling.land || last, last);
			drawn = rolling.textures[Math.min(last, Math.round(at))];
			over.turn =
				ROLL_PLAY.smooth((at - ROLL_PLAY.from) / 5) * (1 - ROLL_PLAY.smooth((at - (land - 4)) / 5));
			over.hop = Math.sin(Math.PI * clamp01((at - ROLL_PLAY.from) / (land - ROLL_PLAY.from)));
			const plopped = (at - (land + ROLL_PLAY.plop)) / ROLL_PLAY.give;
			over.give = plopped >= 0 && plopped < 1 ? Math.sin(Math.PI * plopped) : 0;
			if (plopped >= 0 && !turn.down) {
				turn.down = true;
				thumps.push({ at: now, power: 0.14 });
				knock(0.6);
				sfxCapped('sfx_roll_plop', { gap: 60, span: 300 });
			}
			if (time >= 1) {
				turn = undefined;
				drawn = undefined;
				after(now);
			}
		} else if (turn) {
			// its sheet is not there: the rabbit lies
			turn = undefined;
			pose = 'lie';
			sitting = 0;
			lying();
			after(now);
		}

		const gone = left ? clamp01(since(left) / LEAVE_MS) : 0;
		const rise = (lively ? cubicOut(clamp01(since(born) / RISE_MS)) : 1) * (1 - quadIn(gone));
		// MAX's morning: the night's scrim turns to warm gold-brown
		const dawn =
			reached[MAX] === undefined
				? 0
				: lively
					? cubicOut(clamp01(since(reached[MAX]) / DAWN.ms))
					: 1;
		// EPIC's sunset: the night's scrim turns to a warm dusk (and thins: the meadow shows)
		const sunset =
			reached[EPIC] === undefined
				? 0
				: lively
					? cubicOut(clamp01(since(reached[EPIC]) / DAWN.ms))
					: 1;
		// the board and the HUD have stepped away: the column may take their room
		const open = cleared
			? (lively ? cubicOut(clamp01(since(cleared) / CLEAR.ms)) : 1) * (1 - gone)
			: 0;
		// On a spin the board and the HUD are still stepping away as the scene comes in: the title
		// and the amount wait for them, or they show half-faded over a half-faded board (blind
		// review 6: "the board's amount shows faded under the BIG WIN ribbon").
		const settled = cleared && lively ? clamp01((since(cleared) - SETTLE.after) / SETTLE.ms) : 1;
		dim.scale.set(canvas.width, canvas.height);
		const late =
			reached[MEGA] === undefined
				? 0
				: lively
					? cubicOut(clamp01(since(reached[MEGA]) / DAWN.ms))
					: 1;
		// a total keeps the night scrim it always had (it stands on the bare meadow at dusk)
		const hour = isTotal ? PALETTE.malam : mixColor(DAY.big, DAY.mega, late);
		dim.tint = mixColor(mixColor(hour, SUNSET.tint, sunset), DAWN.tint, dawn);
		dim.alpha = byLevel(SCRIM, since, lively) * rise;
		const struckMax = reached[MAX] !== undefined && lively ? since(reached[MAX]) / DAWN.flashMs : 1;
		flash.visible = struckMax >= 0 && struckMax < 1;
		flash.scale.set(canvas.width, canvas.height);
		flash.alpha = DAWN.flash * (1 - clamp01(struckMax)) ** 2;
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
		// the ribbon's pixels are `perTitle` units at title scale 1: its band is `tall` times the
		// words' height; with its ends the title must still fit the screen's width
		const across = canvas.width / unit;
		const perTitle = (heading.height() * RIBBON.tall) / RIBBON.band;
		const ribbonWidth = heading.width() + 2 * RIBBON.end * perTitle;
		const titleScale = Math.min(
			heading.fit() * (0.86 + GROW.title * grown + DAWN.title * grows(MAX)),
			ribbon && heading.text ? (across * 0.92) / ribbonWidth : Infinity,
		);
		const maxGrow = reached[MAX] !== undefined ? 1 + 0.2 * grows(MAX) : 1;
		const widest = (canvas.width * 0.94) / unit / count.width();
		const amountScale = Math.min(count.fit() * maxGrow, widest);
		const heights = {
			headline: isTotal ? banner.height() * banner.fit() : 0,
			rabbit: (RABBIT.height + (SIT.height - RABBIT.height) * sitting) * rabbitScale,
			title: heading.text ? (ribbon ? RIBBON.height * perTitle : heading.height()) * titleScale : 0,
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
		const from =
			(isTotal ? panelTop : Math.max(screenTop, panelTop - 60) * (1 - open) + screenTop * open) +
			GAP.edge;
		const slot = pressSlot(canvas, layout.panel, true);
		const to = isTotal
			? (slot.top - layout.centre.y) / unit - Math.max(GAP.press, (slot.height * 1.6) / unit)
			: Math.min(screenBottom, (layout.panel.y + layout.panel.height - layout.centre.y) / unit) *
					(1 - open) +
				screenBottom * open -
				// with the screen to itself the amount stands at its very bottom: twice the room there
				GAP.edge * (1 + open);
		// At MEGA and at MAX the rabbit rolls: the column and the roll's reach above it must fit
		// between the screen's top and the column's bottom, so on a low screen the column is a
		// little smaller and lower meanwhile (on a phone there is room above it anyway)
		const rolls =
			lively && !isTotal ? Math.max(over.turn, grows(MAX), grows(MEGA) * (1 - grows(EPIC))) : 0;
		const reach = rollRise() * rabbitScale * rolls;
		const ceiling = screenTop + GAP.edge / 2;
		// with the screen to itself the column may grow, as far as the screen's width lets the
		// rabbit and the ribbon
		const widestPart = Math.max(
			762 * rabbitScale * (1 + TURN.swell * over.turn),
			ribbon && heading.text ? ribbonWidth * titleScale : 0,
		);
		const room = Math.min(1 + CLEAR.grow * open, Math.max(1, (across * 0.94) / widestPart));
		const k = Math.min(room, (to - from) / column, (to - ceiling) / (column + reach));
		let y = Math.max(from + (to - from - column * k) / 2, ceiling + reach * k);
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
		const glowing = byLevel(HALO_STRENGTH, since, lively);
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
		// on the ribbon the words stand on its band, above the block's middle (the tails hang below)
		const wordsY =
			titleY + (ribbon ? (RIBBON.centre - RIBBON.height / 2) * perTitle * titleScale * k : 0);
		heading.view.position.set(0, wordsY);
		const shownTitle = titleScale * k * (1 + idle) * (lively ? 0.5 + 0.5 * backOut(drop) : 1);
		heading.view.scale.set(shownTitle * (1 + squash), shownTitle * (1 - squash));
		heading.view.alpha = heading.text ? clamp01(drop * 4) * rise * fading * settled : 0;
		const off = clamp01(since(knocked) / OFF_MS);
		fallen.view.visible = fallen.text !== '' && off < 1;
		fallen.view.position.set(0, wordsY);
		fallen.view.scale.set(fallenScale * (lively ? 1 - 0.35 * cubicOut(off) : 1));
		fallen.view.alpha = (1 - off) ** 2 * fading;
		// the ribbon: it unrolls into its place with the first title and stays through the swaps,
		// easing to each new title's width and giving with it as it lands
		if (ribbon) {
			const wide = Math.max(
				heading.text ? heading.width() / perTitle + 2 * RIBBON.end : 0,
				RIBBON.left + RIBBON.right + 40,
			);
			ribbonWide =
				ribbonWide && lively
					? ribbonWide + (wide - ribbonWide) * (1 - Math.exp(-passed / 90))
					: wide;
			const come = clamp01((since(born) - AFTER.first) / DROP_MS);
			const unroll = lively ? cubicOut(come) : 1;
			const size = perTitle * titleScale * k;
			ribbon.visible = heading.text !== '' && come > 0;
			ribbon.width = ribbonWide * (0.3 + 0.7 * unroll);
			ribbon.height = RIBBON.height;
			ribbon.pivot.set(ribbon.width / 2, RIBBON.centre);
			ribbon.position.set(0, wordsY);
			ribbon.scale.set(size * (1 + squash * 0.6), size * (1 - squash * 0.6));
			ribbon.alpha = clamp01(come * 5) * rise * fading * settled;
		}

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
		count.view.alpha =
			clamp01((since(born) - RISE_MS * 0.5) / 160) * (isTotal ? fading : 1) * settled;

		// the rabbit: it drops into its place (on a spin sitting up, awake; on a total lying, to
		// sleep), then plays each level's act; a hop is one rise and fall
		const arrive = born + (isTotal ? ARRIVE.total : ARRIVE.spin);
		const s = rabbitScale * k;
		const spot = { x: 0, y: rabbitBottom };
		if (now >= arrive) {
			if (!arrived) {
				arrived = true;
				if (!isTotal && lively && tier <= BIG && flop) {
					sit = createRig('rabbit_sit');
					if (sit) {
						pose = 'sit';
						bed.addChildAt(sit, bed.getChildIndex(sheet));
						if (sit.hasAnimation('idle')) sit.play('idle', true, 0);
					}
				}
				if (pose === 'lie') lying();
			}
			const fall = lively ? clamp01(since(arrive) / FALL_MS) : 1;
			const hopping = lively && hop.height ? clamp01(since(hop.at) / HOP_MS) : 1;
			const lift =
				hopping < 1 ? hop.height * Math.sin(Math.PI * hopping) * (1 - 0.15 * hopping) : 0;
			spot.y = rabbitBottom - (1 - quadIn(fall)) * 1100 - lift * k;
			for (const [rig, mine, size] of [
				[sit, 'sit', (s / LIE) * SIT.large],
				[lie, 'lie', s],
			] as const) {
				if (!rig) continue;
				rig.position.set(spot.x, spot.y);
				rig.scale.set(size);
				rig.alpha = fading;
				rig.timeScale = speed();
				// a rig out of sight is not updated: it picks up where it was when it shows again
				rig.visible = rig.autoUpdate = pose === mine && !drawn;
			}
			sheet.visible = Boolean(drawn);
			if (drawn) {
				// a frame shows the strip of two cells; it is drawn as large as the rigs it stands in
				// for. The flop slides to the middle as the rabbit comes to lie; the roll swells a
				// little, leaves the title and gives as it plops (the board's roll, larger)
				const large = 1 + (SIT.large - 1) * sitting;
				const size = ((SHEET.strip * s) / drawn.width) * (1 + TURN.swell * over.turn) * large;
				sheet.texture = drawn;
				sheet.scale.set(
					size * (1 + 0.6 * TURN.give * over.give),
					size * (1 - TURN.give * over.give),
				);
				sheet.position.set(
					spot.x + SHEET.side * s * large * sitting,
					spot.y - TURN.hop * over.hop * s,
				);
				sheet.alpha = fading;
			}
			if (fall >= 1 && !landed) {
				landed = now;
				asleep = isTotal;
				thumps.push({ at: now, power: 0.22 });
				if (lively) knock(0.8);
				if (pose === 'sit') play(sit, 'land', 'idle', 0);
				else {
					const rest = asleep ? 'sleep' : 'idle';
					if (lie?.hasAnimation('settle')) play(lie, 'settle', rest, 0);
					else if (lie?.hasAnimation(rest)) lie.play(rest, true, 0.15);
				}
				if (waiting) {
					const step = waiting;
					waiting = 0;
					schedule(() => react(step, performance.now()), 700 / speed());
				}
			}
			if (hopping >= 1 && hop.height) {
				const soft = hop.soft;
				hop = { at: 0, height: 0, soft: false };
				if (lively) knock(soft ? 0.2 : 0.5);
				if (soft && pose === 'sit') play(sit, 'land', 'idle', 0.05);
				// at MAX each landing may throw stuffing again, and the next act follows
				if (reached[MAX] !== undefined && !isTotal) {
					if (now - Math.max(...thumps.map((thump) => thump.at)) > CHEER.burst / speed())
						thumps.push({ at: now, power: 0.1 });
					cheer.at = now + CHEER.pause / speed();
				}
			}
			// While the win shows an awake rabbit does not sit still: every 1.15 s with nothing to
			// do it perks up and hops (sitting, it lands with its rig's squash). It comes after the
			// hop's landing above: this frame's `hopping` was read before a hop started here
			const busy = Boolean(turn) || hop.height > 0 || waiting > 0 || cheer.at > 0;
			if (busy || !landed) rested = now;
			if (
				lively &&
				!isTotal &&
				!asleep &&
				!left &&
				reached[MAX] === undefined &&
				since(rested) >= (perked ? FIDGET.every : FIDGET.first)
			) {
				perked = true;
				rested = now;
				play(pose === 'sit' ? sit : lie, 'win', 'idle');
				hop = { at: now, height: pose === 'sit' ? FIDGET.sit : FIDGET.lie, soft: true };
			}
			// MAX: for as long as the win stands the rabbit goes on, a roll and a high hop in turn
			// (2026-12-08: two hops of 150 between the rolls hardly showed on a phone)
			if (cheer.at && now >= cheer.at && !left && lively && pose === 'lie' && !turn && !waiting) {
				cheer.at = 0;
				if (cheer.made++ % 2 === 0 && rolling) roll(now);
				else {
					play(lie, 'win', 'idle');
					hop = { at: now, height: CHEER.hop, soft: false };
				}
			}
		}

		// MEGA: gusts in the tree
		if (reached[MEGA] !== undefined && !left && (!gusted || now - gusted > 2400)) {
			gusted = now;
			gust();
		}
		// The sky follows the levels (a win in the base game; in Flop Time it is the feature's):
		// late afternoon from MEGA, the sun lower and the dusk deeper at EPIC, and at MAX the sun
		// climbs back: morning. Eased every frame toward the level's sky, so levels reached in
		// one moment (a count ended by a press) never start two changes at once.
		if (ownSky && !isTotal && !left && reached[MEGA] !== undefined) {
			skied = true;
			const morning = reached[MAX] !== undefined;
			const ease = lively ? 1 - Math.exp(-passed / SUNSET.ease) : 1;
			world.mix += ((morning ? 0 : 1) - world.mix) * ease;
			world.dusk += ((morning || reached[EPIC] === undefined ? 0 : SUNSET.sky) - world.dusk) * ease;
		}
		snore.forEach((z, index) => {
			const on =
				lively && asleep && pose === 'lie' && !drawn && snoring !== undefined && now >= snoring;
			if (!on || left || snoring === undefined) {
				z.visible = false;
				return;
			}
			const share = (since(snoring) / SNORE_MS + index / 3) % 1;
			z.visible = since(snoring) / SNORE_MS + index / 3 >= 1;
			// out past the head and only a little up, so they stay in the rabbit's own space
			// (2026-12-07: rising high they crossed the total's headline)
			z.position.set(
				spot.x + (RABBIT.head + 70 + share * 190) * s,
				spot.y - (RABBIT.height * 0.62 + share * 90) * s,
			);
			z.scale.set((0.7 + share * 1.1) * s);
			z.rotation = -0.2 + 0.25 * Math.sin(share * 5);
			z.alpha = Math.min(1, share / 0.15, (1 - share) / 0.35);
		});

		// the beams: low sun from MEGA (and on a total, the coming morning's), the last red sun from
		// EPIC (`moon`: until 2026-12-08 it was moonlight);
		// they breathe slowly and lean a little with the breeze
		const lightFrom = reached[MEGA] ?? reached[MAX] ?? (isTotal ? born + RISE_MS : undefined);
		const light = lightFrom !== undefined ? clamp01(since(lightFrom) / 1200) * (1 - gone) : 0;
		const moon =
			(reached[EPIC] !== undefined ? clamp01(since(reached[EPIC]) / 1400) : 0) * (1 - dawn);
		for (const shaft of shafts) {
			const breathe = 0.75 + 0.25 * Math.sin(now / 1900 + shaft.phase);
			const lean = lively ? 0.035 * Math.sin(now / 3100 + shaft.phase) : 0;
			shaft.view.visible = light > 0;
			shaft.view.position.set(canvas.width * shaft.x, -canvas.height * 0.08);
			shaft.view.rotation = -0.42 + lean;
			shaft.view.width = canvas.width * shaft.width;
			shaft.view.height = canvas.height * 1.45;
			shaft.view.tint =
				dawn > 0.5 ? 0xffe6a0 : moon > 0.5 ? 0xff9a66 : isTotal ? 0xffe2b0 : 0xffc98a;
			shaft.view.alpha =
				light * shaft.strength * breathe * (isTotal ? 0.3 : 0.26) * (1 + 0.25 * moon) * (1 + dawn);
		}

		// stuffing: a burst out to both sides of the words at BIG and at each thump after it (a
		// feature's total under BIG still gets the opening burst)
		const textY = heading.text ? (titleY + amountY) / 2 : amountY;
		const opening = reached[BIG] ?? (isTotal ? born + RISE_MS * 0.7 : Infinity);
		let struck = Math.max(opening, landed);
		for (let i = 0; i < thumps.length; i++) if (thumps[i].at > struck) struck = thumps[i].at;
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
			const grow = unit * item.size * item.k * (0.5 + 0.5 * clamp01(life / 0.1));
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

		// feathers fall over the whole screen from MEGA, pillows among them from EPIC, and MAX adds
		// a storm of both. A feather drifts and turns over as it falls; a pillow tumbles slowly.
		for (const item of rain) {
			const raining = lively && reached[item.from] !== undefined ? since(reached[item.from]) : -1;
			if (raining < 0) {
				item.view.visible = false;
				continue;
			}
			const turns = raining / item.period + item.offset;
			const share = turns % 1;
			const swing = Math.sin(share * (item.pillow ? 5 : 8) + item.phase);
			const size = unit * item.size * item.k;
			item.view.visible = true;
			item.view.position.set(
				item.x * canvas.width + swing * item.sway * unit,
				-110 * unit + (canvas.height + 220 * unit) * share,
			);
			if (item.pillow) {
				item.view.rotation = item.turn * (0.4 + turns * 2.2) + swing * 0.12;
				item.view.scale.set(size);
			} else {
				const turned = Math.cos(turns * 7 + item.phase);
				item.view.rotation = item.turn * (1 + turns * 2.4) + swing * 0.45;
				item.view.scale.set(size * (turned < 0 ? -1 : 1) * Math.max(0.3, Math.abs(turned)), size);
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
		frame(performance.now());
		const stopFrame = onFrame((now) => {
			if (!root.destroyed) frame(now);
		});
		return () => {
			stopFrame();
			for (const timer of timers) clearTimeout(timer);
			timers.clear();
			if (skied) void toMidday(700);
			restore();
		};
	});
</script>
