import type { Assets } from 'pixi-svelte';

// The art is SVG and is rasterised by game/art.svelte.ts at the screen's resolution, so nothing
// goes through the shared asset loader. No audio yet: a sound that is not loaded stays silent.
const assets: Assets = {};

export default assets;
