import { Howl } from 'howler';

import { type LoadedAudio } from 'pixi-svelte';

import type { StopOptions, FadeOptions, GetSound, GetSoundMap, RateOptions } from './types';

function createPlayer<
	TSoundName extends string,
	TPlay extends (...args: any[]) => unknown,
>(playerOptions: {
	loadedAudio: LoadedAudio<TSoundName>;
	loop: boolean;
	howl: Howl;
	createPlay: (options: {
		howl: Howl;
		newSound: (value: TSoundName) => GetSound<TSoundName>;
		getSoundMap: () => GetSoundMap<TSoundName>;
		initSoundVolume: (soundName: TSoundName) => void;
	}) => { play: TPlay };
}) {
	type Sound = GetSound<TSoundName>;

	type SoundMap = Record<TSoundName, Sound>;

	let soundMap = {} as SoundMap;
	let playerVolume = 1;

	const newSound = (soundName: TSoundName) =>
		({
			soundName,
			soundId: 0,
			soundState: 'new',
			soundConfig: playerOptions.loadedAudio.config[soundName] ?? { volume: 1 },
			soundVolume: 1,
		}) as Sound;

	// Howler's volume() stops a fade that is running by jumping to the fade's end, and keeps that
	// end as the sound's stored volume, the one it plays again on resume: muted in mid-fade, a sound
	// would come back. The second call stores the volume given.
	const setVolume = (value: number, soundId: number) => {
		playerOptions.howl.volume(value, soundId);
		playerOptions.howl.volume(value, soundId);
	};

	const initSoundVolume = (soundName: TSoundName) => {
		const existingSound = soundMap[soundName];
		if (existingSound) {
			setVolume(
				playerVolume * existingSound.soundVolume * existingSound.soundConfig.volume,
				existingSound.soundId,
			);
		}
	};

	const { play } = playerOptions.createPlay({
		howl: playerOptions.howl,
		newSound,
		getSoundMap: () => soundMap,
		initSoundVolume: (soundName: TSoundName) => initSoundVolume(soundName),
	});

	const stop = (stopOptions: StopOptions<TSoundName>) => {
		const existingSound = soundMap[stopOptions.name];
		if (existingSound) {
			playerOptions.howl.off('end', undefined, existingSound.soundId);
			playerOptions.howl.stop(existingSound.soundId);
			delete soundMap[existingSound.soundName];
		}
	};

	const fade = async (fadeOptions: FadeOptions<TSoundName>) => {
		const existingSound = soundMap[fadeOptions.name];
		if (existingSound) {
			existingSound.soundVolume = fadeOptions.to;

			const from = fadeOptions.from * playerVolume * existingSound.soundConfig.volume;
			const to = fadeOptions.to * playerVolume * existingSound.soundConfig.volume;
			// Howler never ends a fade whose ends are equal (0 to 0 while the sound is off), and that
			// fade would later overwrite the volume set when the sound comes back on
			if (from === to) {
				setVolume(to, existingSound.soundId);
			} else {
				playerOptions.howl.fade(from, to, fadeOptions.duration, existingSound.soundId);
			}
		}
	};

	const rate = (rateOptions: RateOptions<TSoundName>) => {
		const existingSound = soundMap[rateOptions.name];
		if (existingSound) {
			playerOptions.howl.rate(rateOptions.rate, existingSound.soundId);
		}
	};

	const volume = (volume: number) => {
		playerVolume = volume;

		//Adjust the whole player volume
		// howl.volume(playerVolume);

		//adjust volume per sound
		(Object.values(soundMap) as Sound[]).forEach((sound) => {
			setVolume(playerVolume * sound.soundVolume * sound.soundConfig.volume, sound.soundId);
		});
	};

	const debug = () => {
		console.log($state.snapshot(soundMap));
	};

	return {
		play,
		stop,
		fade,
		volume,
		rate,
		howl: playerOptions.howl,
		debug,
	};
}

export type Player<
	TSoundName extends string,
	TPlay extends (...args: any[]) => unknown,
> = ReturnType<typeof createPlayer<TSoundName, TPlay>>;

export { createPlayer };
