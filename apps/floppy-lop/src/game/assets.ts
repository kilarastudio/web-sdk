import { asset } from '$app/paths';
import type { Assets } from 'pixi-svelte';

// The art is SVG and is rasterised by game/art.svelte.ts at the screen's resolution, so nothing
// of it goes through the shared asset loader. The audio sprite does (docs/sound.md).
const assets: Assets = {
	sound: { type: 'audio', src: asset('assets/audio/sounds.json') },
};

export default assets;
