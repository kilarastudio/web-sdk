import { eventEmitter } from './eventEmitter';
import type { SoundEffectName } from './sound';
import { stateBetDerived } from 'state-shared';

// Short calls for the game's modules: each effect starts with its animation (docs/sound.md).
// `forcePlay` lets the same effect overlap itself (two rabbits flopping 0.12 s apart).
export const sfx = (name: SoundEffectName) =>
	eventEmitter.broadcast({ type: 'soundOnce', name, forcePlay: true });
// A sound laid out on its animation's beats has a twin on turbo's half times (`_fast`,
// docs/sound.md): the one that fits the speed now is played.
const PACED = new Set<SoundEffectName>([
	'sfx_rabbit_flop',
	'sfx_bigflop',
	'sfx_roll_turn',
	'sfx_named_big',
	'sfx_named_super',
	'sfx_named_mega',
	'sfx_intro_title',
]);
const paced = (name: SoundEffectName) =>
	PACED.has(name) && stateBetDerived.timeScale() > 1 ? (`${name}_fast` as SoundEffectName) : name;
export const sfxPaced = (name: SoundEffectName) => sfx(paced(name));
// A sound that many rabbits or cells set off at once is heard at most `max` times within `span`
// ms, and never closer than `gap` ms: a short stagger, not a pile.
const started = new Map<SoundEffectName, number[]>();
export const sfxCapped = (
	name: SoundEffectName,
	{ max = 2, gap = 90, span = 600 }: { max?: number; gap?: number; span?: number } = {},
) => {
	const sound = paced(name);
	const now = performance.now();
	const recent = (started.get(sound) ?? []).filter((at) => now - at < span);
	started.set(sound, recent);
	if (recent.length >= max || now - (recent.at(-1) ?? -Infinity) < gap) return;
	recent.push(now);
	sfx(sound);
};
// small wins come often: their seeds' puff alternates between two takes and is never doubled
let seeds = 0;
export const sfxSeeds = () => sfxCapped(seeds++ % 2 ? 'sfx_seeds_2' : 'sfx_seeds_1', { max: 1 });
export const sfxLoop = (name: SoundEffectName) =>
	eventEmitter.broadcast({ type: 'soundLoop', name });
// a loop or a held sound ends with a short fade, never a cut
export const sfxStop = (name: SoundEffectName, fade = 70) =>
	eventEmitter.broadcast({ type: 'soundStop', name, fade });

// The breeze crossing the board at rest (game/idle.svelte.ts) is heard as wind in the grass,
// moving from the left speaker to the right with the wave, as loud as the wave is strong. A spin
// that cuts the wave short lets the wind die away as fast as the symbols settle.
let breezeLevel = 1;
let breezeStopTimer: ReturnType<typeof setTimeout> | undefined;
const clearBreezeStop = () => {
	if (breezeStopTimer !== undefined) {
		clearTimeout(breezeStopTimer);
		breezeStopTimer = undefined;
	}
};
export const sfxBreeze = (strength: number) => {
	clearBreezeStop();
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
	clearBreezeStop();
	eventEmitter.broadcast({
		type: 'soundFade',
		name: 'sfx_breeze',
		from: breezeLevel,
		to: 0,
		duration: ms,
	});
	breezeStopTimer = setTimeout(() => {
		breezeStopTimer = undefined;
		eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_breeze' });
	}, ms + 20);
};

const STEPS = 5;
const step = (count: number) => Math.max(1, Math.min(STEPS, count)) as 1 | 2 | 3 | 4 | 5;

const symbolWinTimers = new Set<ReturnType<typeof setTimeout>>();
const clearSymbolWinTimers = () => {
	for (const timer of symbolWinTimers) clearTimeout(timer);
	symbolWinTimers.clear();
};

// a column lands: one note a step higher per column; a pillow on it rings higher per pillow
let pillows = 0;
export const sfxSpinStart = () => {
	pillows = 0;
	clearSymbolWinTimers();
};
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
	clearSymbolWinTimers();
	for (const [sound, delay] of first) {
		if (delay > 0) {
			const timer = setTimeout(() => {
				symbolWinTimers.delete(timer);
				sfx(sound);
			}, delay);
			symbolWinTimers.add(timer);
		} else sfx(sound);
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
