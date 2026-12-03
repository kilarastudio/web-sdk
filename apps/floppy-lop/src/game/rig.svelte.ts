import * as PIXI from 'pixi.js';
import { rigbyPixi } from '@rigby2d/pixi-js';

import { assetUrl } from './art.svelte';

// The game's animations. Motion inside one pose is a skeleton rig (Rigby2D, tools/rigby): one rig
// per reel symbol, with its win motion, and two for the rabbit (sitting, lying). The change from
// sitting to lying is a sprite sheet played at 30 frames a second (the flop sheet), since no set
// of parts can make that change (user, 2026-12-02).
// The background's tree and hammock are a rig too (bg_<format>_<day|flop>, final/bg).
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
	let done = 0;
	onprogress?.(0);
	await Promise.all([
		loadFlopSheet(),
		...names.map(async (name) => {
			await loadRig(name);
			onprogress?.(++done / names.length);
		}),
	]);
	rigLoad.ready = true;
};

// One rig's files. The background's rigs for the other screen format are fetched when the screen
// turns (Background.svelte); `rigLoad.count` tells a view that a rig has arrived.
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

// The flop sheet: the rabbit going from sitting to lying, one frame every 1/30 s, packed in a
// grid. A frame shows a strip of `stripCells` cells (and the gap between them) with the sitting
// rabbit in its first cell and the lying rabbit centred on the strip; `headShare` of the frame's
// height is room above the row. sheet.json says how the grid is laid out.
type FlopSheet = { textures: PIXI.Texture[]; fps: number; stripCells: number; headShare: number };
let flop: FlopSheet | undefined;
export const flopSheet = () => flop;

const loadFlopSheet = async () => {
	try {
		const meta = await (await fetch(assetUrl('assets/sheet/flop.json'))).json();
		const atlas: PIXI.Texture = await PIXI.Assets.load(assetUrl('assets/sheet/flop.webp'));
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
		flop = { textures, fps: meta.fps, stripCells: meta.strip_cells, headShare: meta.head_share };
	} catch (error) {
		console.error(error);
	}
};
