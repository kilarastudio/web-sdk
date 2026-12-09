import { Howl } from 'utils-sound';
import { stateSoundDerived } from 'state-shared';

import { assetUrl } from './art.svelte';
import type { MusicName } from './sound';

export type BedName = 'amb_day' | 'amb_dusk';
export type StreamTrackName = MusicName | BedName;

type TrackMeta = {
	kind: 'music' | 'bed';
	durationMs: number;
	volume: number;
	keepResident: boolean;
};

// Standalone seamless-loop music and ambience beds under static/assets/audio/music/.
// Kept out of the cold-load SFX sprite so initial audio download drops from ~3.0 MB to ~0.48 MB
// and WebAudio decoded PCM RAM stays lean (~41 MB in base play vs ~76 MB all-in-one).
// Each Howl uses an explicit `[0, durationMs, true]` sprite so Web Audio sets exact `loopEnd`,
// trimming any codec trailing-frame padding for zero-click loops on Chrome and iOS Safari.
const TRACKS: Record<StreamTrackName, TrackMeta> = {
	bgm_main: { kind: 'music', durationMs: 52693.492, volume: 0.45, keepResident: true },
	bgm_freespin: { kind: 'music', durationMs: 44582.245, volume: 0.45, keepResident: false },
	bgm_bigwin: { kind: 'music', durationMs: 12863.968, volume: 0.55, keepResident: false },
	amb_day: { kind: 'bed', durationMs: 17359.909, volume: 0.6, keepResident: true },
	amb_dusk: { kind: 'bed', durationMs: 18223.039, volume: 0.6, keepResident: false },
};

const RARE_UNLOAD_DELAY_MS = 15_000;

type TrackEntry = {
	name: StreamTrackName;
	meta: TrackMeta;
	howl: Howl;
	soundId: number | undefined;
	wantPlaying: boolean;
	fadeLevel: number;
	pendingFade: { from: number; to: number; duration: number } | undefined;
	unloadTimer: ReturnType<typeof setTimeout> | undefined;
};

const entries = new Map<StreamTrackName, TrackEntry>();

export const isStreamTrack = (name: string): name is StreamTrackName => name in TRACKS;

const groupVolume = (kind: TrackMeta['kind']) =>
	kind === 'music' ? stateSoundDerived.volumeMusic() : stateSoundDerived.volumeSoundEffect();

// Howler's volume() stops a running fade by snapping to its end and storing that as the volume;
// calling it twice stores the target value cleanly (mirrors packages/utils-sound/createPlayer).
const setHowlVolume = (howl: Howl, value: number, id: number) => {
	howl.volume(value, id);
	howl.volume(value, id);
};

const startEntry = (entry: TrackEntry) => {
	if (!entry.wantPlaying) return;
	if (entry.soundId !== undefined && entry.howl.playing(entry.soundId)) return;
	const id = entry.howl.play(entry.name);
	entry.soundId = id;
	const fade = entry.pendingFade;
	entry.pendingFade = undefined;
	const group = groupVolume(entry.meta.kind);
	if (fade) {
		entry.fadeLevel = fade.to;
		const from = fade.from * group * entry.meta.volume;
		const to = fade.to * group * entry.meta.volume;
		if (from === to) setHowlVolume(entry.howl, to, id);
		else entry.howl.fade(from, to, fade.duration, id);
	} else {
		setHowlVolume(entry.howl, entry.fadeLevel * group * entry.meta.volume, id);
	}
};

const ensureEntry = (name: StreamTrackName): TrackEntry => {
	const existing = entries.get(name);
	if (existing) {
		if (existing.unloadTimer !== undefined) {
			clearTimeout(existing.unloadTimer);
			existing.unloadTimer = undefined;
		}
		return existing;
	}
	const meta = TRACKS[name];
	const howl = new Howl({
		src: [assetUrl(`assets/audio/music/${name}.webm`), assetUrl(`assets/audio/music/${name}.m4a`)],
		sprite: { [name]: [0, meta.durationMs, true] },
		volume: 0,
	});
	const entry: TrackEntry = {
		name,
		meta,
		howl,
		soundId: undefined,
		wantPlaying: false,
		fadeLevel: 1,
		pendingFade: undefined,
		unloadTimer: undefined,
	};
	howl.on('load', () => {
		if (entries.get(name) === entry && entry.wantPlaying) startEntry(entry);
	});
	entries.set(name, entry);
	return entry;
};

export const preloadTrack = (name: StreamTrackName) => {
	if (typeof window === 'undefined') return;
	ensureEntry(name);
};

export const preloadBaseMusic = () => {
	preloadTrack('bgm_main');
	preloadTrack('amb_day');
};

export const preloadFlopTimeMusic = () => {
	preloadTrack('bgm_freespin');
	preloadTrack('amb_dusk');
};

export const playStreamTrack = (name: StreamTrackName, fadeInMs = 0) => {
	const entry = ensureEntry(name);
	entry.wantPlaying = true;
	entry.fadeLevel = fadeInMs > 0 ? 0 : 1;
	entry.pendingFade = fadeInMs > 0 ? { from: 0, to: 1, duration: fadeInMs } : undefined;
	if (entry.howl.state() === 'loaded') {
		startEntry(entry);
	}
};

export const fadeStreamTrack = (
	name: StreamTrackName,
	from: number,
	to: number,
	duration: number,
) => {
	const entry = entries.get(name);
	if (!entry) return;
	entry.fadeLevel = to;
	if (entry.soundId === undefined) {
		if (entry.wantPlaying) entry.pendingFade = { from, to, duration };
		return;
	}
	const group = groupVolume(entry.meta.kind);
	const fromVol = from * group * entry.meta.volume;
	const toVol = to * group * entry.meta.volume;
	if (fromVol === toVol) setHowlVolume(entry.howl, toVol, entry.soundId);
	else entry.howl.fade(fromVol, toVol, duration, entry.soundId);
};

export const stopStreamTrack = (name: StreamTrackName) => {
	const entry = entries.get(name);
	if (!entry) return;
	entry.wantPlaying = false;
	entry.pendingFade = undefined;
	if (entry.soundId !== undefined) {
		entry.howl.stop(entry.soundId);
		entry.soundId = undefined;
	}
	// Release decoded PCM buffers of rare tracks (Flop Time / Big Win) once idle so base play stays lean.
	if (!entry.meta.keepResident && entry.unloadTimer === undefined) {
		entry.unloadTimer = setTimeout(() => {
			if (entries.get(name) === entry && !entry.wantPlaying) {
				entry.howl.unload();
				entries.delete(name);
			}
		}, RARE_UNLOAD_DELAY_MS);
	}
};

export const syncMusicVolumesEffect = () => {
	$effect(() => {
		const musicVol = stateSoundDerived.volumeMusic();
		for (const entry of entries.values()) {
			if (entry.meta.kind === 'music' && entry.soundId !== undefined) {
				setHowlVolume(entry.howl, musicVol * entry.fadeLevel * entry.meta.volume, entry.soundId);
			}
		}
	});
	$effect(() => {
		const sfxVol = stateSoundDerived.volumeSoundEffect();
		for (const entry of entries.values()) {
			if (entry.meta.kind === 'bed' && entry.soundId !== undefined) {
				setHowlVolume(entry.howl, sfxVol * entry.fadeLevel * entry.meta.volume, entry.soundId);
			}
		}
	});
};

export const unloadAllMusic = () => {
	for (const entry of entries.values()) {
		if (entry.unloadTimer !== undefined) clearTimeout(entry.unloadTimer);
		entry.wantPlaying = false;
		entry.howl.unload();
	}
	entries.clear();
};
