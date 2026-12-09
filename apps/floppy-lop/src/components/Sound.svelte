<script lang="ts" module>
	import { sound, type MusicName, type SoundEffectName, type SoundName } from '../game/sound';

	export type EmitterEventSound =
		| { type: 'soundMusic'; name: MusicName }
		| { type: 'soundOnce'; name: SoundEffectName; forcePlay?: boolean }
		| { type: 'soundLoop'; name: SoundEffectName }
		| { type: 'soundStop'; name: SoundName; fade?: number }
		| { type: 'soundFade'; name: SoundName; from: number; to: number; duration: number };
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	import { getContext } from '../game/context';
	import {
		fadeStreamTrack,
		isStreamTrack,
		playStreamTrack,
		stopStreamTrack,
		type BedName,
	} from '../game/music.svelte';

	// The sprite and its map are docs/sound.md. Under the music lies the meadow's bed: breeze and
	// birds at midday, breeze and crickets in Flop Time; a big win's music keeps the bed it had.
	const context = getContext();

	// Nothing starts or stops at full volume (2026-12-05 audit: every music change was a cut). The
	// music that leaves fades out, then the next fades in; a big win's music comes in quicker. The
	// bed under the music cross-fades slowly, as the light changes.
	const OUT_MS = { quick: 250, calm: 500 };
	const IN_MS = { quick: 300, calm: 900 };
	const BED_MS = 1600;
	let current: MusicName | undefined;
	let bed: BedName | undefined;
	let run = 0;
	const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
	const fadeOut = async (name: SoundName, ms: number) => {
		if (isStreamTrack(name)) fadeStreamTrack(name, 1, 0, ms);
		else void sound.fade({ name, from: 1, to: 0, duration: ms });
		await later(ms);
	};
	const stopTrack = (name: SoundName) => {
		if (isStreamTrack(name)) stopStreamTrack(name);
		else sound.stop({ name });
	};
	const setBed = (next: BedName) => {
		if (next === bed) return;
		const old = bed;
		bed = next;
		if (old) void fadeOut(old, BED_MS).then(() => bed !== old && stopTrack(old));
		playStreamTrack(next, BED_MS);
	};
	const music = async (name: MusicName) => {
		if (name === current) return;
		const mine = ++run;
		const from = current;
		current = name;
		if (name !== 'bgm_bigwin') setBed(name === 'bgm_freespin' ? 'amb_dusk' : 'amb_day');
		const pace = name === 'bgm_bigwin' || from === 'bgm_bigwin' ? 'quick' : 'calm';
		if (from) await fadeOut(from, OUT_MS[pace]);
		if (mine !== run) return;
		if (from) stopTrack(from);
		playStreamTrack(name, IN_MS[pace]);
	};
	const stopMusic = async (name: MusicName, ms: number) => {
		if (name !== current) return stopTrack(name);
		const mine = ++run;
		current = undefined;
		await fadeOut(name, ms);
		if (mine === run) stopTrack(name);
	};
	const isMusic = (name: SoundName): name is MusicName => name.startsWith('bgm_');

	context.eventEmitter.subscribeOnMount({
		// ui
		soundBetMode: () => music('bgm_main'),
		soundPressGeneral: () => sound.players.once.play({ name: 'sfx_btn_general' }),
		// The spin button is a stop button while a round's reels run (the shared HUD): only a press
		// that starts a spin sounds like one; a stop is a soft tap (2026-12-05 audit: stops sounded
		// like spins)
		soundPressBet: () =>
			context.stateXstateDerived.isIdle()
				? sound.players.once.play({ name: 'sfx_btn_spin', forcePlay: true })
				: sound.players.once.play({ name: 'sfx_btn_general', forcePlay: true }),
		// game
		soundMusic: ({ name }) => music(name),
		soundLoop: ({ name }) =>
			isStreamTrack(name) ? playStreamTrack(name) : sound.players.loop.play({ name }),
		soundOnce: ({ name, forcePlay }) => sound.players.once.play({ name, forcePlay }),
		soundStop: async ({ name, fade }) => {
			if (isMusic(name)) return stopMusic(name, fade ?? OUT_MS.calm);
			if (!fade) return stopTrack(name);
			await fadeOut(name, fade);
			stopTrack(name);
		},
		soundFade: async ({ name, duration, from, to }) => {
			if (isStreamTrack(name)) fadeStreamTrack(name, from, to, duration);
			else await sound.fade({ name, duration, from, to });
		},
	});

	onMount(() => music('bgm_main'));
</script>
