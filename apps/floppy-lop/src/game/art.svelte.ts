import * as PIXI from 'pixi.js';
import { asset } from '$app/paths';

// The game's symbol, rabbit still, and title pictures live as native WebP files under
// static/assets/art/ (extracted from the former base64-in-SVG wrappers to eliminate +33% base64
// transfer bloat and main-thread Canvas 2D rasterisation during loading).
type ViewBox = { width: number; height: number };
type Entry = { texture: PIXI.Texture; viewBox: ViewBox };

let entries = $state.raw<Record<string, Entry>>({});
const loading = new Map<string, Promise<void>>();

// a file the game ships, by its path under static/
export const assetUrl = (path: string) => asset(path as Parameters<typeof asset>[0]);
export const artUrl = (key: string) => assetUrl(`assets/art/${key}.webp`);

// Kept in signature for caller compatibility (native WebP loads once at its natural pixels).
type Resolution = number | ((viewBox: ViewBox) => number);

const loadOne = async (key: string) => {
	const texture: PIXI.Texture = await PIXI.Assets.load(artUrl(key));
	const viewBox: ViewBox = { width: texture.width, height: texture.height };
	entries = { ...entries, [key]: { texture, viewBox } };
};

const request = (key: string, _resolution?: Resolution): Promise<void> => {
	if (entries[key]) return Promise.resolve();
	const busy = loading.get(key);
	if (busy) return busy;
	const promise = loadOne(key)
		.catch((error) => console.error(error))
		.finally(() => {
			if (loading.get(key) === promise) loading.delete(key);
		});
	loading.set(key, promise);
	return promise;
};

// Several files at once; `onprogress` gets the share done, 0 to 1.
const requestAll = async (
	list: { key: string; resolution?: Resolution }[],
	onprogress?: (share: number) => void,
) => {
	let done = 0;
	onprogress?.(0);
	await Promise.all(
		list.map(({ key }) => request(key).then(() => onprogress?.(++done / list.length))),
	);
};

// the canvas's pixels per CSS px: up to 3× (game/Game.svelte), and 2× once a device has shown it
// cannot hold its frame rate at 3× (game/quality.ts)
export const MAX_RENDER_RESOLUTION = 3;
let renderCap = MAX_RENDER_RESOLUTION;
export const capRenderResolution = (cap: number) => (renderCap = cap);
export const renderResolution = () =>
	Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, renderCap);

// the first load, behind the loading screen's bar
export const artLoad = $state({ share: 0, ready: false });

export const art = {
	texture: (key: string) => entries[key]?.texture,
	viewBox: (key: string) => entries[key]?.viewBox,
	has: (key: string) => Boolean(entries[key]),
	request,
	requestAll,
	// what each picture holds now, for the dev checks (game/debug.ts)
	stats: () =>
		Object.entries(entries).map(([key, { texture, viewBox }]) => ({
			key,
			asked: 1,
			viewBox,
			pixels: [texture.source.pixelWidth, texture.source.pixelHeight],
		})),
	sources: (): PIXI.TextureSource[] =>
		[...new Set(Object.values(entries).map(({ texture }) => texture.source))],
};
