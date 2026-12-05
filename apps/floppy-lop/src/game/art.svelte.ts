import * as PIXI from 'pixi.js';
import { asset } from '$app/paths';

// The game's art is SVG (static/assets/svg), drawn by the lead and replaced in place: the game
// loads it by path, never bakes in a look. Each file is rasterised here at the resolution the
// screen needs (texture pixels per SVG unit), so it stays sharp on a 3× phone without loading a
// desktop-sized texture there. A file asked for at a higher resolution later (the window grew)
// is drawn again; the old texture shows until the new one is ready.

type ViewBox = { width: number; height: number };
type Entry = { texture: PIXI.Texture; resolution: number; viewBox: ViewBox };

let entries = $state.raw<Record<string, Entry>>({});
const loading = new Map<string, { resolution: number; promise: Promise<void> }>();

// the largest texture side every phone GPU takes
const MAX_SIDE = 4096;

// a file the game ships, by its path under static/ (the art's file names are not known to the
// type of `asset`: the lead adds and renames them)
export const assetUrl = (path: string) => asset(path as Parameters<typeof asset>[0]);
export const artUrl = (key: string) => assetUrl(`assets/svg/${key}.svg`);

const readViewBox = (svg: string): ViewBox => {
	const open = svg.match(/<svg\b[^>]*>/i)?.[0] ?? '';
	const box = open.match(/viewBox\s*=\s*["']([^"']+)["']/i)?.[1];
	if (box) {
		const [, , width, height] = box.split(/[\s,]+/).map(Number);
		if (width > 0 && height > 0) return { width, height };
	}
	const width = Number(open.match(/\bwidth\s*=\s*["']([\d.]+)/i)?.[1]);
	const height = Number(open.match(/\bheight\s*=\s*["']([\d.]+)/i)?.[1]);
	return { width: width || 200, height: height || 200 };
};

// Most of the art is a bitmap (WebP) carried in an SVG (output/floppy-lop/final, export scripts).
// Drawing one at more pixels than it has adds nothing but memory: the sky is a gradient 16 pixels
// wide that was drawn at the screen's full size, twice (2026-12-06 audit: some 35 MB of GPU memory
// on a 3× phone). The bitmap's own size, read from its header, is the most a texture gets on each
// side, so a texture may have fewer pixels one way than the other (the sky); such a picture is
// always drawn at a set width and height.
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const headerBytes = (base64: string, count: number) => {
	const bytes: number[] = [];
	let bits = 0;
	let value = 0;
	for (const character of base64.slice(0, Math.ceil((count * 4) / 3) + 4)) {
		const digit = BASE64.indexOf(character);
		if (digit < 0) break;
		value = (value << 6) | digit;
		bits += 6;
		if (bits >= 8) {
			bits -= 8;
			bytes.push((value >> bits) & 0xff);
		}
	}
	return bytes;
};
const bitmapSize = (svg: string): ViewBox | undefined => {
	const images = svg.match(/data:image\/(?:webp|png);base64,/gi);
	if (images?.length !== 1) return undefined;
	const start = svg.indexOf(images[0]) + images[0].length;
	const b = headerBytes(svg.slice(start, start + 64), 30);
	const at = (index: number, length: number) =>
		b.slice(index, index + length).reduceRight((sum, byte) => sum * 256 + byte, 0);
	const tag = String.fromCharCode(...b.slice(12, 16));
	// PNG: the IHDR chunk, big-endian
	if (b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
		return {
			width: b.slice(16, 20).reduce((sum, byte) => sum * 256 + byte, 0),
			height: b.slice(20, 24).reduce((sum, byte) => sum * 256 + byte, 0),
		};
	if (tag === 'VP8X') return { width: at(24, 3) + 1, height: at(27, 3) + 1 };
	if (tag === 'VP8 ') return { width: at(26, 2) & 0x3fff, height: at(28, 2) & 0x3fff };
	if (tag === 'VP8L') {
		const bits = at(21, 4);
		return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
	}
	return undefined;
};

// The root element gets the exact pixel size, so every browser rasterises the vector at it
// (an SVG with only a viewBox has no size of its own, and Safari draws it blank or at 300 × 150).
// It also fills that size on both axes: a bitmap kept at its own pixels may be squeezed one way
// (the sky), and the SVG default ("meet") would then shrink it into a band in the middle.
const sized = (svg: string, width: number, height: number) =>
	svg.replace(/<svg\b[^>]*>/i, (open) => {
		const bare = open.replace(/\s(width|height|preserveAspectRatio)\s*=\s*["'][^"']*["']/gi, '');
		return bare.replace(
			/^<svg/i,
			`<svg width="${width}" height="${height}" preserveAspectRatio="none"`,
		);
	});

// texture pixels per SVG unit; a sprite drawn at a set size gives it as a function of its viewBox
type Resolution = number | ((viewBox: ViewBox) => number);
const resolve = (resolution: Resolution, viewBox: ViewBox) =>
	Math.max(0.1, typeof resolution === 'number' ? resolution : resolution(viewBox));

const rasterise = async (key: string, resolution: Resolution) => {
	const response = await fetch(artUrl(key));
	if (!response.ok) throw new Error(`art: ${key}.svg ${response.status}`);
	const svg = await response.text();
	const viewBox = readViewBox(svg);
	const asked = resolve(resolution, viewBox);
	const fit = Math.min(asked, MAX_SIDE / Math.max(viewBox.width, viewBox.height));
	const native = bitmapSize(svg);
	const width = Math.max(1, Math.min(Math.ceil(viewBox.width * fit), native?.width ?? Infinity));
	const height = Math.max(1, Math.min(Math.ceil(viewBox.height * fit), native?.height ?? Infinity));
	const image = new Image();
	image.decoding = 'async';
	image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized(svg, width, height))}`;
	await image.decode();
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	if (!context) throw new Error('art: no 2d canvas');
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = 'high';
	context.drawImage(image, 0, 0, width, height);
	const source = new PIXI.ImageSource({
		resource: canvas,
		alphaMode: 'premultiply-alpha-on-upload',
		resolution: width / viewBox.width,
	});
	const texture = new PIXI.Texture({ source });
	const old = entries[key];
	// the resolution asked for, not the one a texture size limit allowed: asking again is a no-op
	entries = { ...entries, [key]: { texture, resolution: asked, viewBox } };
	// the old texture goes once the frame that still drew it is past
	if (old) requestAnimationFrame(() => requestAnimationFrame(() => old.texture.destroy(true)));
};

const request = (key: string, resolution: Resolution): Promise<void> => {
	const have = entries[key];
	const wanted = have ? resolve(resolution, have.viewBox) : undefined;
	if (have && have.resolution >= wanted! * 0.8) return Promise.resolve();
	const busy = loading.get(key);
	// a file still loading is waited for; it is drawn again once in if that is too coarse
	if (busy && (wanted === undefined || busy.resolution >= wanted * 0.8)) return busy.promise;
	const promise = rasterise(key, resolution)
		.catch((error) => console.error(error))
		.finally(() => {
			if (loading.get(key)?.promise === promise) loading.delete(key);
		});
	loading.set(key, { resolution: wanted ?? 0, promise });
	return promise;
};

// Several files at once; `onprogress` gets the share done, 0 to 1.
const requestAll = async (
	list: { key: string; resolution: Resolution }[],
	onprogress?: (share: number) => void,
) => {
	let done = 0;
	onprogress?.(0);
	await Promise.all(
		list.map(({ key, resolution }) =>
			request(key, resolution).then(() => onprogress?.(++done / list.length)),
		),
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
		Object.entries(entries).map(([key, { texture, resolution, viewBox }]) => ({
			key,
			asked: resolution,
			viewBox,
			pixels: [texture.source.pixelWidth, texture.source.pixelHeight],
		})),
};

// The background's layout (static/assets/svg/bg/layout.json): sprite centres and widths in the
// background's own units, per format. The lead keeps its keys and changes its values, so it is
// read when the game loads, never copied into the code.
type Sprite = [x: number, y: number, width: number];
type Format = {
	size: [number, number];
	sun: { base: Sprite | null; flop: Sprite | null };
	moon: {
		base?: { start: Sprite; end: Sprite } | null;
		flop?: { start: Sprite; end: Sprite } | null;
	};
	clouds: [name: string, x: number, y: number, width: number][];
	// soft clouds far behind the drawn ones: no outline, a little lighter than the sky, drifting
	// slowly (one picture, `far`, at several places and widths)
	far?: [x: number, y: number, width: number][];
	sunRetriggerStep: number;
	// the tree and hammock rig is drawn this many times its own size
	rigScale: number;
};
export type BackgroundLayout = {
	wide: Format;
	tall: Format;
	dusk: { tint: string; maxAlpha: number };
};
export type BackgroundFormat = 'wide' | 'tall';

const FALLBACK_FORMAT = (width: number, height: number): Format => ({
	size: [width, height],
	sun: { base: null, flop: null },
	moon: {},
	clouds: [],
	sunRetriggerStep: 0,
	rigScale: 1,
});

let backgroundLayout = $state.raw<BackgroundLayout>({
	wide: FALLBACK_FORMAT(1920, 1080),
	tall: FALLBACK_FORMAT(1080, 1920),
	dusk: { tint: '#6b2f4f', maxAlpha: 0.4 },
});

export const loadBackgroundLayout = async () => {
	try {
		const response = await fetch(assetUrl('assets/svg/bg/layout.json'), { cache: 'no-cache' });
		if (response.ok) backgroundLayout = await response.json();
	} catch (error) {
		console.error(error);
	}
};

export const getBackgroundLayout = () => backgroundLayout;
