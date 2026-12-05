import { eventEmitter } from './eventEmitter';
import type { SoundEffectName } from './sound';

// Short calls for the game's modules: each effect starts with its animation (docs/sound.md).
// `forcePlay` lets the same effect overlap itself (two rabbits flopping 0.12 s apart).
export const sfx = (name: SoundEffectName) =>
	eventEmitter.broadcast({ type: 'soundOnce', name, forcePlay: true });
export const sfxLoop = (name: SoundEffectName) =>
	eventEmitter.broadcast({ type: 'soundLoop', name });
// a loop or a held sound ends with a short fade, never a cut
export const sfxStop = (name: SoundEffectName, fade = 70) =>
	eventEmitter.broadcast({ type: 'soundStop', name, fade });

// The breeze crossing the board at rest (game/idle.svelte.ts) is heard as wind in the grass,
// moving from the left speaker to the right with the wave, as loud as the wave is strong. A spin
// that cuts the wave short lets the wind die away as fast as the symbols settle.
let breezeLevel = 1;
export const sfxBreeze = (strength: number) => {
	breezeLevel = strength;
	sfx('sfx_breeze');
	eventEmitter.broadcast({
		type: 'soundFade',
		name: 'sfx_breeze',
		from: strength,
		to: strength,
		duration: 1,
	});
};
export const sfxBreezeCut = (ms: number) => {
	eventEmitter.broadcast({
		type: 'soundFade',
		name: 'sfx_breeze',
		from: breezeLevel,
		to: 0,
		duration: ms,
	});
	setTimeout(() => eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_breeze' }), ms + 20);
};

const STEPS = 5;
const step = (count: number) => Math.max(1, Math.min(STEPS, count)) as 1 | 2 | 3 | 4 | 5;

// a column lands: one note a step higher per column; a pillow on it rings higher per pillow
let pillows = 0;
export const sfxSpinStart = () => (pillows = 0);
export const sfxColumnLanded = (reelIndex: number, pillowsHere: number) => {
	if (pillowsHere > 0) {
		pillows += pillowsHere;
		sfx(`sfx_scatter_stop_${step(pillows)}`);
	} else sfx(`sfx_reel_stop_${step(reelIndex + 1)}`);
};

// Each symbol has its own win sound on its rig's beats (docs/sound.md): the chair creaks and
// clacks down twice, the mask looks left and right and blinks, the alarm clock rings three times
// under its sock, the book flaps its covers, a letter's button pops off and clicks back. It plays
// on its column's turn in the win's sweep, as the symbol's act does.
const SYMBOL_SFX: Record<string, SoundEffectName> = {
	H1: 'sfx_sym_chair',
	H2: 'sfx_sym_mask',
	H3: 'sfx_sym_clock',
	H4: 'sfx_sym_book',
	L1: 'sfx_sym_letter',
	L2: 'sfx_sym_letter',
	L3: 'sfx_sym_letter',
	L4: 'sfx_sym_letter',
};
// highs before letters, H1 (pays most) first
const RANK = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4'];
const MAX_SYMBOL_SOUNDS = 2;
export const sfxSymbolWins = (symbols: { name: string; delay: number }[]) => {
	const first = new Map<SoundEffectName, number>();
	const ranked = symbols
		.filter((symbol) => SYMBOL_SFX[symbol.name])
		.sort((a, b) => RANK.indexOf(a.name) - RANK.indexOf(b.name) || a.delay - b.delay);
	for (const { name, delay } of ranked) {
		const sound = SYMBOL_SFX[name];
		if (first.has(sound)) continue;
		if (first.size >= MAX_SYMBOL_SOUNDS) break;
		first.set(sound, delay);
	}
	for (const [sound, delay] of first) {
		if (delay > 0) setTimeout(() => sfx(sound), delay);
		else sfx(sound);
	}
};

// the big win's level that lands (BigWinScene's level numbers: 6 BIG … 10 MAX)
const LEVEL_SFX: Record<number, SoundEffectName> = {
	6: 'sfx_winlevel_big',
	7: 'sfx_winlevel_super',
	8: 'sfx_winlevel_mega',
	9: 'sfx_winlevel_epic',
	10: 'sfx_winlevel_max',
};
export const sfxWinLevel = (level: number) => {
	const name = LEVEL_SFX[level];
	if (name) sfx(name);
};
