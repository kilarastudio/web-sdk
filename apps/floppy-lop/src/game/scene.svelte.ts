import * as PIXI from 'pixi.js';

import { assetUrl } from './art.svelte';
import { loadCompressedTexture } from './ktx';

// Large meadow/board textures that ship with a KTX2 sibling alongside their WebP fallback.
const KTX2_SCENE_TEXTURES = new Set([
	'day/plate',
	'flop/plate',
	'day/land',
	'flop/land',
	'day/tree',
	'flop/tree',
	'day/hammock',
	'flop/hammock',
	'front-0',
	'front-1',
	'front-2',
	'cloud-0',
	'cloud-1',
	'cloud-2',
	'frame',
	'lane',
]);

// The meadow (style.md, Background): painted pictures and where they lie, read from
// static/assets/bg (built by output/floppy-lop/final/bg/v7/export.py in the stake-engine
// workspace). One place at two times of day: `day` for the base game, `flop` (late afternoon) for
// Flop Time. The lead keeps scene.json's keys and changes its values, so it is read when the game
// loads, never copied into the code.
export type Time = 'day' | 'flop';
export type SceneFormat = 'wide' | 'tall';
type Sprite = [x: number, y: number, width: number];
export type ScenePlace = {
	size: [number, number];
	// the rectangle the plate fills, in the format's units (a phone shows a tall cut of it)
	plate: [x: number, y: number, width: number, height: number];
	tree: [x: number, bottom: number, unused: number, height: number];
	hammock: [x: number, bottom: number, width: number];
	front: [picture: number, x: number, bottom: number, height: number, flip: number][];
	sun: { day: Sprite; flop: Sprite };
	moon: { start: Sprite; end: Sprite };
	clouds: [picture: number, x: number, y: number, width: number][];
	sunRetriggerStep: number;
};
export type SceneLayout = {
	wide: ScenePlace;
	tall: ScenePlace;
	// the land strip's top and bottom as shares of the plate's height
	land: Record<Time, [number, number]>;
	fronts: number;
	clouds: number;
	dusk: { tint: string; maxAlpha: number };
};

const place = (width: number, height: number): ScenePlace => ({
	size: [width, height],
	plate: [0, 0, width, height],
	tree: [width * 0.85, height * 0.92, 0, height * 0.8],
	hammock: [width * 0.15, height * 0.85, width * 0.25],
	front: [],
	sun: { day: [200, 150, 150], flop: [450, 540, 170] },
	moon: { start: [420, 330, 84], end: [420, 120, 84] },
	clouds: [],
	sunRetriggerStep: 30,
});

let layout = $state.raw<SceneLayout>({
	wide: place(1920, 1080),
	tall: place(1080, 1920),
	land: { day: [0.2, 0.66], flop: [0.2, 0.66] },
	fronts: 0,
	clouds: 0,
	dusk: { tint: '#6b2f4f', maxAlpha: 0.4 },
});
let textures = $state.raw<Record<string, PIXI.Texture>>({});

export const sceneLayout = () => layout;
// a picture by its name under static/assets/bg, without the extension ('day/tree', 'cloud-0')
export const sceneTexture = (name: string): PIXI.Texture | undefined => textures[name];
export const sceneReady = () => Boolean(textures['day/plate']);
export const sceneSources = (): PIXI.TextureSource[] =>
	[...new Set(Object.values(textures).map((texture) => texture.source))];

// Everything at once, both times of day (Flop Time never waits for its sky); `onprogress` gets the
// share done, 0 to 1. A picture that fails to load is left out and the scene is drawn without it.
export const loadScene = async (onprogress?: (share: number) => void) => {
	onprogress?.(0);
	try {
		const response = await fetch(assetUrl('assets/bg/scene.json'), { cache: 'no-cache' });
		if (response.ok) layout = await response.json();
	} catch (error) {
		console.error(error);
	}
	const names = [
		...(['day', 'flop'] as const).flatMap((time) =>
			['plate', 'land', 'tree', 'hammock'].map((name) => `${time}/${name}`),
		),
		...Array.from({ length: layout.fronts }, (_, index) => `front-${index}`),
		...Array.from({ length: layout.clouds }, (_, index) => `cloud-${index}`),
		// the board's bed frame is painted with the meadow and loads with it
		'frame',
		// what flies at a big win and falls down an awaited column, the big win's title ribbon and
		// the awaited column's cloth (output/floppy-lop/art/bigwin/export.py)
		...Array.from({ length: 4 }, (_, index) => `feather-${index}`),
		'pillow',
		'ribbon',
		'lane',
	];
	const loaded: Record<string, PIXI.Texture> = {};
	let done = 0;
	await Promise.all(
		names.map(async (name) => {
			try {
				loaded[name] = KTX2_SCENE_TEXTURES.has(name)
					? await loadCompressedTexture(`assets/bg/${name}`)
					: await PIXI.Assets.load(assetUrl(`assets/bg/${name}.webp`));
			} catch (error) {
				console.error(error);
			}
			onprogress?.(++done / names.length);
		}),
	);
	textures = loaded;
};
