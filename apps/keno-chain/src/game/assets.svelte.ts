// Every picture and recording the game shows or plays, fetched while the loading screen stands,
// so nothing is fetched after the player enters: the first picked tile, the first hit, miss and
// lucky tile, the bonus cards, the win show and the first sounds are all there (user, 2026-12-01:
// the game must be ready when it opens). Before this the pictures came when the screen first
// needed them (a tile's picture with the first pick, a recording after the first press).
//
// Pictures are decoded and kept, so the board paints them without a wait. Recordings are kept
// as bytes: a browser makes its audio only after a press, and the sound kit decodes them then
// (game/sound.ts). A file that fails or takes too long does not hold the game: it counts as
// done, and the game fetches it again when it needs it, as it did before.

const UI = [
	'logo',
	'panel',
	'frame',
	'tile-slate',
	'tile-shell',
	'tile-hollow',
	'tile-bronze',
	'tile-gold',
	'chain',
	'anchor',
	'winch-beam',
	'winch-wheel',
	'bonus-unbroken',
	'bonus-golden',
];
// both screen shapes: the win show uses the kelp and coral on a phone too, and a turned screen
// has its scene at once
const SCENE = [
	'plate-wide',
	'plate-tall',
	'kelp-tall',
	'kelp-slim',
	'kelp-bush',
	'grass',
	'coral-pink',
	'coral-orange',
	'sponge',
];
export const RECORDINGS = ['chain', 'clank', 'bigwin', 'surge', 'ambience'] as const;
export type Recording = (typeof RECORDINGS)[number];
export const recordingFile = (name: string) => `./assets/audio/${name}.mp3`;

const PICTURES = [
	...UI.map((name) => `./assets/ui/${name}.webp`),
	...SCENE.map((name) => `./assets/scene/${name}.webp`),
];
// a file that has not come by then no longer holds the loading screen
const PATIENCE = 12000;

// the decoded pictures, held so the browser keeps them ready
const held: HTMLImageElement[] = [];
const bytes: Partial<Record<Recording, ArrayBuffer>> = {};

export const stateAssets = $state({ done: 0, total: PICTURES.length + RECORDINGS.length });
export const assetsProgress = () => (stateAssets.done / stateAssets.total) * 100;
export const assetsLoaded = () => stateAssets.done >= stateAssets.total;

// a recording's bytes, if the loading screen fetched them; taken once (decoding uses them up)
export const takeRecording = (name: Recording) => {
	const data = bytes[name];
	delete bytes[name];
	return data;
};

const picture = async (src: string) => {
	const image = new Image();
	image.src = src;
	await image.decode();
	held.push(image);
};

const recording = async (name: Recording) => {
	const response = await fetch(recordingFile(name));
	if (!response.ok) throw new Error(`${name}: ${response.status}`);
	bytes[name] = await response.arrayBuffer();
};

let started = false;
export const loadAssets = () => {
	if (started) return;
	started = true;
	const one = (work: Promise<void>) => {
		let counted = false;
		const count = () => {
			if (counted) return;
			counted = true;
			stateAssets.done += 1;
		};
		const timer = setTimeout(count, PATIENCE);
		work
			.catch(() => {})
			.then(() => {
				clearTimeout(timer);
				count();
			});
	};
	PICTURES.forEach((src) => one(picture(src)));
	RECORDINGS.forEach((name) => one(recording(name)));
};
