import { createSound } from 'utils-sound';

// Every name here is a sound in the audio sprite (static/assets/audio/sounds.json), made with
// ElevenLabs from the sound map in docs/sound.md; prompts, takes and the build script are in the
// workspace's output/floppy-lop/audio.
export type MusicName = 'bgm_main' | 'bgm_freespin' | 'bgm_bigwin';

export type SoundEffectName =
	| 'amb_day'
	| 'amb_dusk'
	| 'jng_flop_time'
	| 'jng_flop_time_won'
	| 'sfx_anticipation'
	| 'sfx_anticipation_2'
	| 'sfx_anticipation_3'
	| 'sfx_bigflop'
	| 'sfx_bigflop_fast'
	| 'sfx_breeze'
	| 'sfx_btn_general'
	| 'sfx_btn_spin'
	| 'sfx_doze'
	| 'sfx_intro_title'
	| 'sfx_intro_title_fast'
	| 'sfx_named_big'
	| 'sfx_named_big_fast'
	| 'sfx_named_knock'
	| 'sfx_named_mega'
	| 'sfx_named_mega_fast'
	| 'sfx_named_super'
	| 'sfx_named_super_fast'
	| 'sfx_number_double'
	| 'sfx_number_pop'
	| 'sfx_rabbit_flop'
	| 'sfx_rabbit_flop_fast'
	| 'sfx_rabbit_land'
	| 'sfx_reel_stop_1'
	| 'sfx_reel_stop_2'
	| 'sfx_reel_stop_3'
	| 'sfx_reel_stop_4'
	| 'sfx_reel_stop_5'
	| 'sfx_retrigger'
	| 'sfx_roll_plop'
	| 'sfx_roll_turn'
	| 'sfx_roll_turn_fast'
	| 'sfx_scatter_stop_1'
	| 'sfx_scatter_stop_2'
	| 'sfx_scatter_stop_3'
	| 'sfx_scatter_stop_4'
	| 'sfx_scatter_stop_5'
	| 'sfx_scatter_win'
	| 'sfx_seeds_1'
	| 'sfx_seeds_2'
	| 'sfx_sleeper_drop'
	| 'sfx_sunrise'
	| 'sfx_sunset'
	| 'sfx_sym_book'
	| 'sfx_sym_chair'
	| 'sfx_sym_clock'
	| 'sfx_sym_letter'
	| 'sfx_sym_mask'
	| 'sfx_total_leave'
	| 'sfx_win_collect'
	| 'sfx_win_countup'
	| 'sfx_win_high'
	| 'sfx_win_low'
	| 'sfx_win_medium'
	| 'sfx_win_rabbit'
	| 'sfx_winlevel_big'
	| 'sfx_winlevel_end'
	| 'sfx_winlevel_epic'
	| 'sfx_winlevel_max'
	| 'sfx_winlevel_mega'
	| 'sfx_winlevel_super';

export type SoundName = MusicName | SoundEffectName;

const sound = createSound<SoundName>();

export { sound };
