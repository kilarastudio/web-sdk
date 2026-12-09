<script lang="ts">
	import type { LoadedAudio } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { syncMusicVolumesEffect, unloadAllMusic } from '../game/music.svelte';
	import { sound, type SoundName } from '../game/sound';

	const context = getContext();

	// A limiter on the master: when a win's sounds stack on the music the sum could clip (2026-12-05
	// audit: +1.1 dBFS); it only touches those peaks.
	let limited = false;
	const limitMaster = () => {
		const howler = (window as unknown as { Howler?: { ctx?: AudioContext; masterGain?: GainNode } })
			.Howler;
		if (limited || !howler?.ctx || !howler.masterGain) return;
		const limiter = howler.ctx.createDynamicsCompressor();
		limiter.threshold.value = -3;
		limiter.knee.value = 3;
		limiter.ratio.value = 20;
		limiter.attack.value = 0.002;
		limiter.release.value = 0.12;
		howler.masterGain.disconnect();
		howler.masterGain.connect(limiter);
		limiter.connect(howler.ctx.destination);
		limited = true;
	};

	// the audio is not preloaded, so it may arrive after this mounts
	const audio = $derived(context.stateApp.loadedAssets['sound']);

	$effect(() => {
		if (!audio) return;
		const { destroy } = sound.load($state.snapshot(audio) as LoadedAudio<SoundName>);
		limitMaster();

		// Equivalent to onDestroy(); Leave this comment for searching.
		return () => {
			destroy();
			unloadAllMusic();
		};
	});

	sound.enableEffect();
	sound.volumeEffect();
	syncMusicVolumesEffect();
</script>
