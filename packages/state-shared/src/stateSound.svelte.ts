// Full volume by default: each game's mix is set at full volume, so that is what a player first hears.
export const DEFAULT_VOLUME_VALUE = 100;

export const stateSound = $state({
	volumeValueMaster: DEFAULT_VOLUME_VALUE,
	volumeValueMusic: DEFAULT_VOLUME_VALUE,
	volumeValueSoundEffect: DEFAULT_VOLUME_VALUE,
});

export const stateSoundDerived = {
	volumeMaster: () => stateSound.volumeValueMaster / 100,
	volumeMusic: () => (stateSound.volumeValueMusic / 100) * stateSoundDerived.volumeMaster(),
	volumeSoundEffect: () =>
		(stateSound.volumeValueSoundEffect / 100) * stateSoundDerived.volumeMaster(),
};
