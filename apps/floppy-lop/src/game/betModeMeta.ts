import { stateI18nDerived, type BetModeMeta, type BetModeData } from 'state-shared';
import { i18nKey } from 'utils-shared/i18n';

import config from './config';
import { artUrl } from './art.svelte';

type MathMode = keyof typeof config.betModes;

// One row per mode the player can choose, as math publishes them
// (math-sdk/games/floppy_lop/library/publish_files/index.json; what each does is in MATH.md).
// The bonus menu, the confirmation and the rules are all written from this table. `key` is the
// math mode's name as the RGS is asked for it; `title` is the name the player sees, in English in
// every language (style.md: feature and mode names stay English). The feature names inside a
// sentence go in as placeholders, so a translation keeps them as they are.
export const MODES = [
	{
		key: 'PILLOW_HUNT',
		title: 'Pillow Hunt',
		mode: 'pillow_hunt',
		type: 'activate',
		image: 'symbols/S',
		rule: i18nKey('{feature} triggers about {often} times as often.'),
		card: i18nKey('{feature} about {often}× as often.'),
	},
	{
		key: 'FLOP_SPIN',
		title: 'Flop Spin',
		mode: 'flop_spin',
		type: 'activate',
		image: 'rabbit/land',
		rule: i18nKey('At least one rabbit lands on every base game spin.'),
		card: i18nKey('A rabbit on every base spin.'),
	},
	{
		key: 'FLOP_TIME',
		title: 'Flop Time',
		mode: 'flop_time',
		type: 'buy',
		image: 'rabbit/land-asleep',
		rule: i18nKey(
			'Starts {feature} straight away with 3 pillows: one rabbit asleep, and it never sleeps alone.',
		),
		card: i18nKey('{feature}, one rabbit.'),
	},
	{
		key: 'SNUGGLE',
		title: 'Snuggle',
		mode: 'snuggle',
		type: 'buy',
		image: 'rabbit/snuggle',
		rule: i18nKey(
			'Starts {feature} straight away with 4 pillows: two rabbits asleep, each with a number of ×5 or more.',
		),
		card: i18nKey('{feature}, two rabbits from ×5.'),
	},
	{
		key: 'FLUFFLE',
		title: 'Fluffle',
		mode: 'fluffle',
		type: 'buy',
		image: 'rabbit/fluffle',
		rule: i18nKey(
			'Starts {feature} straight away with 5 pillows: three rabbits asleep, each with a number of ×10 or more.',
		),
		card: i18nKey('{feature}, three rabbits from ×10.'),
	},
] as const satisfies readonly {
	key: string;
	title: string;
	mode: MathMode;
	type: 'activate' | 'buy';
	image: string;
	rule: string;
	card: string;
}[];

export const FEATURE = 'Flop Time';
export const FLUFFLE = 'Fluffle';

// How much more often Pillow Hunt triggers Flop Time than the base game, from the math's lookup
// tables (math v2): 1 in 53.4 spins against 1 in 296.7, 5.56 times. Said as "about 5.5".
export const PILLOW_HUNT_OFTEN = 5.5;

// a mode's rule or card in the player's language, the feature names and numbers filled in
export const modeText = (text: string) =>
	stateI18nDerived.translate(text, {
		feature: FEATURE,
		fluffle: FLUFFLE,
		often: stateI18nDerived.number(PILLOW_HUNT_OFTEN),
	});

// Social play must not show "bet" or "buy": the words a mode uses in each kind of play.
export const modeWords = (social: boolean) => ({
	amount: stateI18nDerived.translate(social ? 'play amount' : 'bet'),
	buy: stateI18nDerived.translate(social ? 'PLAY' : 'BUY'),
});

const modeData = (row: (typeof MODES)[number], social: boolean): BetModeData => {
	const { cost, max_win: maxWin, rtp } = config.betModes[row.mode];
	const words = modeWords(social);
	const t = stateI18nDerived.translate;
	// social play has no "cost": Stake's own wording for it, in English like all of social play
	const price = social
		? `Can be played for ${stateI18nDerived.times(cost)} the play amount.`
		: t('Costs {cost} the {amount}.', { cost: stateI18nDerived.times(cost), amount: words.amount });
	const stays =
		row.type === 'activate'
			? ` ${t('{mode} stays on until you turn it off.', { mode: row.title })}`
			: '';

	return {
		mode: row.key,
		costMultiplier: cost,
		type: row.type,
		image: artUrl(row.image),
		parent: '',
		children: '',
		text: {
			title: row.title,
			dialog: `${modeText(row.rule)} ${price}${stays}`,
			description: modeText(row.card),
			button: row.type === 'activate' ? t('ACTIVATE') : words.buy,
			betAmountLabel: row.type === 'activate' ? row.title : undefined,
			tickerIdle: row.type === 'activate' ? t('{mode} IS ACTIVE', { mode: row.title }) : '',
			tickerSpin: row.type === 'activate' ? t('GOOD LUCK') : '',
			bannerText: '',
		},
		maxWin,
		rtp,
	};
};

export const betModeMeta = (social: boolean): BetModeMeta => ({
	BASE: {
		mode: 'BASE',
		costMultiplier: config.betModes.base.cost,
		type: 'default',
		parent: '',
		children: '',
		text: {
			title: '',
			dialog: '',
			button: '',
			betAmountLabel: '',
			tickerIdle: '',
			tickerSpin: '',
			bannerText: '',
		},
		maxWin: config.betModes.base.max_win,
		rtp: config.betModes.base.rtp,
	},
	...Object.fromEntries(MODES.map((row) => [row.key, modeData(row, social)])),
});
