import { stateI18nDerived, type BetModeMeta, type BetModeData } from 'state-shared';

import config from './config';
import { chainMultiplier, chainStart, isPremium, type Level, type ModeName } from './keno';

// Every mode as the shell knows it, keyed by the math's mode name (the name the RGS plays and the
// replay link carries). Calm, Bold, Wild and Yolo cost 1× and are chosen freely. Unbroken Chain costs 10× and Golden
// Chain 100×: they are "activate" modes, so the shell charges and checks the balance for the real cost
// and arms them only through its confirmation. Player-facing names never contain "buy", "bet" or "pay".
export const LEVEL_NAMES: Record<Level, string> = {
	calm: 'CALM',
	bold: 'BOLD',
	wild: 'WILD',
	yolo: 'YOLO',
	chain: 'UNBROKEN CHAIN',
	chainmax: 'GOLDEN CHAIN',
};

// the same names as the level buttons and the lines of the game screen write them
export const LEVEL_LABELS: Record<Level, string> = {
	calm: 'Calm',
	bold: 'Bold',
	wild: 'Wild',
	yolo: 'Yolo',
	chain: 'Unbroken Chain',
	chainmax: 'Golden Chain',
};

// The name a player sees for a mode. The 1× modes carry the math's own name, e.g. BOLD_8. The two
// bonus modes carry a name of their own: Unbroken Chain (five draws; the chain's links are never
// lost) and Golden Chain (the same, starting with links, three lucky numbers in every draw).
// Engine wants the math file's name beside a game's own wherever a mode is listed: the rules'
// mode table and the replay's summary write both.
const modeTitle = (name: string) => {
	const mode = config.betModes[name as ModeName];
	return mode && isPremium(mode.level as Level)
		? LEVEL_NAMES[mode.level as Level]
		: name.toUpperCase();
};

// The bonus modes' emblems on their cards, painted like the game's logo, without words: a closed
// ring of chain (Unbroken Chain) and three gold links (Golden Chain).
const MODE_PICTURES: Partial<Record<Level, string>> = {
	chain: './assets/ui/bonus-unbroken.webp',
	chainmax: './assets/ui/bonus-golden.webp',
};

// Social play must not show "bet": the word for the stake in each kind of play.
export const stakeWord = (social: boolean) =>
	stateI18nDerived.translate(social ? 'play amount' : 'bet');

const modeData = (name: ModeName, social: boolean): BetModeData => {
	const { level, picks, kilau, cost, maxWin, rtp } = config.betModes[name];
	// a bonus mode plays 8 or 10 numbers: the numbers picked on the board choose which. Its card
	// stands for both and is the larger size's; the other size is not listed on its own.
	const levelSizes = config.levelPicks[level as Level] as readonly number[];
	const largest = levelSizes[levelSizes.length - 1];
	const others = levelSizes
		.filter((size) => size !== picks)
		.map((size) => config.betModes[`${level}_${size}` as ModeName]);
	const t = stateI18nDerived.translate;
	const title = modeTitle(name);
	const chain = isPremium(level as Level);
	const levelName = LEVEL_NAMES[level as Level];
	// A bonus level's purchase: five draws on the same numbers with a chain that carries. Golden
	// Chain starts with links and marks 3 lucky numbers in every draw.
	const { draws: bonusDraws, ladder } = config.bonus;
	const start = chainStart(level as Level);
	// Short on purpose: the card and the confirmation carry this text, and with the full rules on
	// them the amount stepper under the cards was cut off on a phone and the confirmation's REAL
	// COST row lay under the fold on small screens (blind review 6, seen again 2026-12-01). The
	// full rules, with how a draw's win is made, are on the info page and the paytable.
	const facts = t(
		'{rounds} draws on the same numbers. Hits add links that are never lost, up to {top}.',
		{ rounds: bonusDraws, top: `×${ladder[ladder.length - 1]}` },
	);
	const extras = [
		start > 0
			? t('The chain starts with {links} links ({multiplier}).', {
					links: start,
					multiplier: `×${chainMultiplier(start)}`,
				})
			: '',
		t('Lucky numbers marked in every draw: {count}.', { count: kilau }),
	]
		.filter(Boolean)
		.join(' ');
	const rules = `${facts} ${extras}`;
	// Engine wants every mode's return and top win where it is offered: the card's own line gives
	// this size's, this sentence the other size's
	const sizeFacts = others
		.map((other) =>
			t('With {picks} numbers: RTP {rtp}, at most {max}.', {
				picks: other.picks,
				rtp: stateI18nDerived.percent(other.rtp),
				max: stateI18nDerived.times(other.maxWin),
			}),
		)
		.join(' ');
	// social play has no "cost": Engine's own wording for it, in English like all of social play
	const price = social
		? `Can be played for ${stateI18nDerived.times(cost)} the play amount.`
		: t('Costs {cost} the {amount}.', {
				cost: stateI18nDerived.times(cost),
				amount: stakeWord(social),
			});

	return {
		mode: name,
		costMultiplier: cost,
		type: chain ? 'activate' : 'default',
		unlisted: chain && picks !== largest,
		parent: '',
		children: '',
		text: {
			title,
			dialog: chain
				? `${rules} ${sizeFacts} ${price} ${t('{level} stays on until you choose a risk.', { level: LEVEL_LABELS[level as Level] })}`
				: '',
			description: chain ? rules : '',
			button: chain ? t('ACTIVATE') : '',
			betAmountLabel: chain ? levelName : undefined,
			tickerIdle: chain ? t('{level} IS ACTIVE', { level: levelName }) : '',
			tickerSpin: '',
			bannerText: '',
		},
		image: MODE_PICTURES[level as Level],
		maxWin,
		rtp,
	};
};

export const betModeMeta = (social: boolean): BetModeMeta => ({
	// the shell starts on, and falls back to, "BASE": a stand-in until the game names its mode
	// (stateGameDerived.settleMode); it is never sent to the RGS
	BASE: {
		mode: 'BASE',
		costMultiplier: 1,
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
	},
	...Object.fromEntries(
		(Object.keys(config.betModes) as ModeName[]).map((name) => [name, modeData(name, social)]),
	),
});
