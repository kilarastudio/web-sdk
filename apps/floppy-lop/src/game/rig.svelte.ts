import * as PIXI from 'pixi.js';
import { rigbyPixi } from '@rigby2d/pixi-js';

import { assetUrl } from './art.svelte';
import { loadCompressedTexture } from './ktx';

// The game's animations. Motion inside one pose is a skeleton rig (Rigby2D, tools/rigby): one rig
// per reel symbol, with its win motion, and two for the rabbit (sitting, lying). The change from
// sitting to lying is a sprite sheet played at 30 frames a second (the flop sheet), since no set
// of parts can make that change (user, 2026-12-02).
// The files are in static/assets/rig and static/assets/sheet, built from output/floppy-lop
// (stake-engine workspace): rig/<name> and final/flop.
const { loadRigby, RigbySkeleton } = rigbyPixi(PIXI);

export type Rig = InstanceType<typeof RigbySkeleton>;
type RigData = ConstructorParameters<typeof RigbySkeleton>[0];

export const SYMBOL_RIGS = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'] as const;
export const RABBIT_RIGS = ['rabbit_sit', 'rabbit_lie'] as const;

// every rig is drawn on a canvas 512 high = one cell, its origin at the canvas's bottom centre
export const RIG_CELL = 512;

const data: Record<string, RigData> = {};
export const rigLoad = $state({ ready: false, count: 0 });

// Several rigs at once; `onprogress` gets the share done, 0 to 1. A rig that fails to load is
// left out: the game then shows that symbol's still picture and plays on.
export const loadRigs = async (onprogress?: (share: number) => void, more: string[] = []) => {
	const names = [...SYMBOL_RIGS, ...RABBIT_RIGS, ...more];
	const sheetsToLoad = ['flop', 'roll'] as const;
	const total = names.length + sheetsToLoad.length;
	let done = 0;
	onprogress?.(0);
	await Promise.all([
		...sheetsToLoad.map(async (sheet) => {
			await loadSheet(sheet);
			onprogress?.(++done / total);
		}),
		...names.map(async (name) => {
			await loadRig(name);
			onprogress?.(++done / total);
		}),
	]);
	rigLoad.ready = true;
};

// One rig's files; `rigLoad.count` tells a view that a rig has arrived.
const loading: Record<string, Promise<void>> = {};
export const loadRig = (name: string) =>
	(loading[name] ??= (async () => {
		try {
			data[name] = await loadRigby(
				assetUrl(`assets/rig/${name}.skel`),
				assetUrl(`assets/rig/${name}.atlas`),
			);
			rigLoad.count++;
		} catch (error) {
			console.error(error);
		}
	})());

export const hasRig = (name: string) => Boolean(data[name]);

export const hasAnimation = (name: string, animation: string) =>
	Boolean(data[name]?.animationNames.includes(animation));

export const createRig = (name: string): Rig | undefined =>
	data[name] ? new RigbySkeleton(data[name]) : undefined;

// The rabbit's two sheets, each one frame every 1/30 s, packed in a grid; the sheet's .json says
// how the grid is laid out. A frame shows a strip of `stripCells` cells (and the gap between
// them); `headShare` of the frame's height is room above the row.
//   flop  the change of pose from sitting to lying: the sitting rabbit in the strip's first cell,
//         the lying rabbit centred on the strip
//   roll  the lying rabbit rolls right round, belly to belly (a win crosses it): it starts and
//         ends on the lying rabbit, centred on the strip; at frame `land` its belly is down
//         again, and the frames after that are its settling
// Both were re-cut on 2026-12-07 (output/floppy-lop/seq/retime): no held frames, in-betweens where
// a step was much larger than the rest. Per frame the JSON says how far the drawn motion has gone
// (`progress`, 0 to 1, by the size of each step), so the game moves through the frames on an
// ease of its own, evenly in what the eye sees, whatever pace the video model drew them at; and how
// high the drawing reaches (`top`, a share of the frame's height, smoothed), which the rabbit's
// number rides on. `land` is the frame its belly is down (the flop's touchdown, the roll's end).
type Sheet = {
	textures: PIXI.Texture[];
	fps: number;
	stripCells: number;
	headShare: number;
	land: number;
	progress: number[];
	top: number[];
};
const sheets: Record<string, Sheet | undefined> = {};
export const flopSheet = () => sheets.flop;
export const rollSheet = () => sheets.roll;

const loadSheet = async (name: string) => {
	try {
		const meta = await (await fetch(assetUrl(`assets/sheet/${name}.json`))).json();
		const atlas: PIXI.Texture = await loadCompressedTexture(`assets/sheet/${name}`);
		const textures = Array.from(
			{ length: meta.frames },
			(_, index) =>
				new PIXI.Texture({
					source: atlas.source,
					frame: new PIXI.Rectangle(
						(index % meta.cols) * meta.width,
						Math.floor(index / meta.cols) * meta.height,
						meta.width,
						meta.height,
					),
				}),
		);
		sheets[name] = {
			textures,
			fps: meta.fps,
			stripCells: meta.strip_cells,
			headShare: meta.head_share ?? 0,
			land: meta.land ?? 0,
			// without a table (an older sheet) the frames are taken as evenly spaced
			progress:
				meta.progress ??
				Array.from({ length: meta.frames }, (_, index) => index / Math.max(1, meta.frames - 1)),
			top: meta.top ?? [],
		};
	} catch (error) {
		console.error(error);
	}
};

// Where a sheet is when its drawn motion has gone `share` of the way (0 to 1): a fractional frame
// index, read off the sheet's `progress` table. The frame to show is its integer part, rounded.
export const sheetAt = (sheet: Sheet, share: number) => {
	const { progress } = sheet;
	const last = progress.length - 1;
	if (share <= 0) return 0;
	if (share >= 1) return last;
	let low = 0;
	let high = last;
	while (high - low > 1) {
		const middle = (low + high) >> 1;
		if (progress[middle] <= share) low = middle;
		else high = middle;
	}
	const span = progress[high] - progress[low];
	return low + (span > 0 ? (share - progress[low]) / span : 0);
};
export const sheetFrame = (sheet: Sheet, share: number) =>
	Math.min(sheet.textures.length - 1, Math.round(sheetAt(sheet, share)));

// Every texture source held by the loaded rigs and sprite sheets (for GPU pre-upload during
// loading, so the 3600×2560 flop/roll atlases never stall mid-animation on first use).
export const rigSources = (): PIXI.TextureSource[] => {
	const seen = new Set<PIXI.TextureSource>();
	for (const rig of Object.values(data)) {
		for (const texture of rig.pages.values()) seen.add(texture.source);
	}
	for (const sheet of Object.values(sheets)) {
		if (sheet?.textures[0]) seen.add(sheet.textures[0].source);
	}
	return [...seen];
};
