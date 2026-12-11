import { SECOND } from 'constants-shared/time';
import { i18nKey } from 'utils-shared/i18n';

// A win's level is measured against the bet the round was played at: the base bet, times the
// mode's cost when the mode is paid on every spin (ANTE). A bought feature counts from the base
// bet, and its total is a big win only above its price (bookEventHandlerMap.ts). `above` is how
// many times that bet a win must pass to reach the level; the steps are the studio's (Floppy
// Lop's winLevelMap). MAX is not a multiple of the bet: it is the game's max win, in any mode.
// The books' own winLevel is not used: it named a 30× spin SUPER WIN.
export const winLevelMap = {
	1: { level: 1, alias: 'zero', type: 'small', above: 0, text: null, presentDuration: 0 },
	2: {
		level: 2,
		alias: 'standard',
		type: 'small',
		above: 0,
		text: null,
		presentDuration: 0.6 * SECOND,
	},
	3: { level: 3, alias: 'small', type: 'small', above: 1, text: null, presentDuration: 1 * SECOND },
	4: {
		level: 4,
		alias: 'nice',
		type: 'medium',
		above: 2,
		text: null,
		presentDuration: 1.4 * SECOND,
	},
	5: {
		level: 5,
		alias: 'substantial',
		type: 'medium',
		above: 5,
		text: null,
		presentDuration: 1.8 * SECOND,
	},
	6: {
		level: 6,
		alias: 'big',
		type: 'big',
		above: 10,
		text: i18nKey('BIG WIN'),
		presentDuration: 4 * SECOND,
	},
	7: {
		level: 7,
		alias: 'superwin',
		type: 'big',
		above: 25,
		text: i18nKey('SUPER WIN'),
		presentDuration: 6 * SECOND,
	},
	8: {
		level: 8,
		alias: 'mega',
		type: 'big',
		above: 75,
		text: i18nKey('MEGA WIN'),
		presentDuration: 8 * SECOND,
	},
	9: {
		level: 9,
		alias: 'epic',
		type: 'big',
		above: 250,
		text: i18nKey('EPIC WIN'),
		presentDuration: 10 * SECOND,
	},
	10: {
		level: 10,
		alias: 'max',
		type: 'big',
		above: Infinity,
		text: i18nKey('MAX WIN'),
		presentDuration: 10 * SECOND,
	},
} as const;

export type WinLevelMap = typeof winLevelMap;
export type WinLevel = keyof typeof winLevelMap;
export type WinLevelData = WinLevelMap[WinLevel];
export type WinLevelAlias = WinLevelData['alias'];

const LEVELS = Object.values(winLevelMap) as WinLevelData[];

// amounts in book amounts; `bet` is the bet the levels count from and `maxWin` the game's max
// win, both in book amounts too
export const winLevelFor = ({
	amount,
	bet,
	maxWin,
}: {
	amount: number;
	bet: number;
	maxWin: number;
}): WinLevelData => {
	if (amount <= 0) return winLevelMap[1];
	if (amount >= maxWin) return winLevelMap[10];
	return LEVELS.findLast((data) => amount > data.above * bet) ?? winLevelMap[2];
};
