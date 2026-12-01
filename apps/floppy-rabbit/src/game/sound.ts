import { createSound } from 'utils-sound';

export type MusicName = 'bgm_main' | 'bgm_freespin';

export type SoundEffectName =
	| 'sfx_btn_general'
	| 'sfx_btn_spin'
	| 'sfx_reel_stop'
	| 'sfx_scatter_stop'
	| 'sfx_scatter_win_v2'
	| 'sfx_anticipation';

export type SoundName = MusicName | SoundEffectName;

const sound = createSound<SoundName>();

export { sound };
