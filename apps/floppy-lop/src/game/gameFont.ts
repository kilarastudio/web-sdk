import * as PIXI from 'pixi.js';

import { assetUrl } from './art.svelte';

// The game's own number font, Floppy Gold: chunky gold cartoon digits with their outline, shadow
// tone and drop baked into the atlas (user, 2026-12-04: "angka kemenangan B"). It is drawn, not
// typed: digits, the separators and a few currency signs. An amount with anything else in it
// (a currency written in letters, another script's digits) is drawn in the UI font instead, whole,
// so one amount is never set in two fonts. Built by output/floppy-lop/final/font/build_font.py.
export const GAME_FONT = 'Floppy Gold';
// Floppy Cream is the same lettering in cream, for the win titles: only the 18 capitals that
// BIG, SUPER, MEGA, EPIC and MAX WIN and FLOP TIME need. The titles are English in every language
// (lead's choice, 2026-12-04, so they can be drawn in the game's own letters).
export const TITLE_FONT = 'Floppy Cream';
const TITLE_CHARACTERS = new Set([...'ABCEFGILMNOPRSTUWX \u00a0']);
// the font size of a text is the height of its digits or capitals
const CHARACTERS = new Set([...'0123456789.,$€£¥x+    ']);

let loaded = false;
export const loadGameFont = async () => {
	try {
		await Promise.all([
			PIXI.Assets.load(assetUrl('assets/fonts/floppy-gold.fnt')),
			PIXI.Assets.load(assetUrl('assets/fonts/floppy-cream.fnt')),
		]);
		loaded = true;
	} catch (error) {
		// without the font every amount falls back to the UI font
		console.error(error);
	}
};

export const supportsGameFont = (text: unknown) =>
	loaded && [...String(text ?? '')].every((character) => CHARACTERS.has(character));

export const supportsTitleFont = (text: unknown) =>
	loaded && [...String(text ?? '')].every((character) => TITLE_CHARACTERS.has(character));
