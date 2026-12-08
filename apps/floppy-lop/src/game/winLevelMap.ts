import { SECOND } from 'constants-shared/time';
import { i18nKey } from 'utils-shared/i18n';

// A win's level is measured against the bet the round was played at: the base bet, times the
// mode's cost when the mode is paid on every spin (Pillow Hunt, Flop Spin). A bought feature
// counts from the base bet, and its total is a big win only above its price
// (bookEventHandlerMap.ts). `above` is how many times that bet a win must pass to reach the
// level. MAX is not a multiple of the bet: it is the game's max win, reached in any mode.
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
export type BigWinLevelData = Extract<WinLevelData, { type: 'big' }>;

const LEVELS = Object.values(winLevelMap) as WinLevelData[];
const BIG_LEVELS = LEVELS.filter((data): data is BigWinLevelData => data.type === 'big');
const MAX = winLevelMap[10];

// amounts in book amounts; `bet` is the bet the levels count from and `maxWin` the game's max win, both in book
// amounts too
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
	if (amount >= maxWin) return MAX;
	return LEVELS.findLast((data) => amount > data.above * bet) ?? winLevelMap[2];
};

// How a big win's count climbs (Pratala's climb): a burst to where BIG starts, then one stage for
// each big level it passes, each counting up to where the next level starts, faster as it nears
// it; the last stage eases into the amount. A single free spin's big win climbs quicker (`quick`):
// the feature goes on. However many levels it passes, a count lasts at most `longest`: the
// stages share it (2026-12-07 blind review: a 400× count took about 13 s, and it seemed to stop at
// each level, since each stage started from rest). The stages between levels now run at an even
// pace; only the last one eases in.
const CLIMB = { burst: 0.6 * SECOND, stage: 2.2 * SECOND, longest: 6 * SECOND };
const QUICK_CLIMB = { burst: 0.3 * SECOND, stage: 1.2 * SECOND, longest: 4.5 * SECOND };

export const winClimb = ({
	amount,
	bet,
	level,
	quick = false,
}: {
	amount: number;
	bet: number;
	level: WinLevelData;
	quick?: boolean;
}) => {
	const { burst, longest } = quick ? QUICK_CLIMB : CLIMB;
	const starts = BIG_LEVELS.filter((data) => data.level < MAX.level && data.level <= level.level)
		.map((data) => ({ data, from: data.above * bet }))
		.filter(({ from }) => from < amount);
	const stage = Math.min(
		(quick ? QUICK_CLIMB : CLIMB).stage,
		(longest - burst) / Math.max(1, starts.length),
	);
	const opening = Math.min(amount, BIG_LEVELS[0].above * bet);
	const segments = [
		{ from: 0, to: opening, duration: burst, ease: (t: number) => 1 - (1 - t) ** 2 },
		...starts.map(({ from }, index) => {
			const last = index === starts.length - 1;
			return {
				from,
				to: last ? amount : starts[index + 1].from,
				duration: stage,
				ease: last ? (t: number) => 1 - (1 - t) ** 3 : (t: number) => t,
			};
		}),
	];
	const duration = segments.reduce((sum, segment) => sum + segment.duration, 0);

	return {
		duration,
		easing: (t: number) => {
			if (t >= 1 || amount <= 0) return 1;
			let at = t * duration;
			for (const segment of segments) {
				if (at < segment.duration) {
					const value =
						segment.from + (segment.to - segment.from) * segment.ease(at / segment.duration);
					return value / amount;
				}
				at -= segment.duration;
			}
			return 1;
		},
		// the big level shown at a point of the count
		levelAt: ({ shown, completed }: { shown: number; completed: boolean }): BigWinLevelData =>
			completed && level.level === MAX.level
				? MAX
				: (starts.findLast(({ from }) => shown >= from)?.data ?? BIG_LEVELS[0]),
	};
};
