export const INFINITY_MARK = '∞';

export const AUTO_SPINS_TEXT_OPTIONS = [
	'10',
	'25',
	'50',
	'75',
	'100',
	'250',
	'500',
	'1000',
	INFINITY_MARK,
] as const;
export type AutoSpinsText = (typeof AUTO_SPINS_TEXT_OPTIONS)[number];
export const AUTO_SPINS_TEXT_OPTION_MAP = {
	'10': 10,
	'25': 25,
	'50': 50,
	'75': 75,
	'100': 100,
	'250': 250,
	'500': 500,
	'1000': 1000,
	[INFINITY_MARK]: Infinity,
};

export const LOSS_LIMIT_TEXT_OPTIONS = ['5×', '10×', '25×', '50×', '100×', INFINITY_MARK] as const;
export type LossLimitText = (typeof LOSS_LIMIT_TEXT_OPTIONS)[number];
export const AUTO_SPINS_LOSS_LIMIT_MULTIPLIER_MAP = {
	'5×': 5,
	'10×': 10,
	'25×': 25,
	'50×': 50,
	'100×': 100,
	[INFINITY_MARK]: Infinity,
};

export const SINGLE_WIN_LIMIT_TEXT_OPTIONS = [
	'5×',
	'10×',
	'25×',
	'50×',
	'100×',
	INFINITY_MARK,
] as const;
export type SingleWinLimitText = (typeof SINGLE_WIN_LIMIT_TEXT_OPTIONS)[number];
export const AUTO_SPINS_SINGLE_WIN_LIMIT_MULTIPLIER_MAP = {
	'5×': 5,
	'10×': 10,
	'25×': 25,
	'50×': 50,
	'100×': 100,
	[INFINITY_MARK]: Infinity,
};

// Stop on profit: a game opts in (Modals' autoplay option); the rest never set it, so it stays ∞.
export const PROFIT_LIMIT_TEXT_OPTIONS = [
	'10×',
	'25×',
	'50×',
	'100×',
	'1000×',
	INFINITY_MARK,
] as const;
export type ProfitLimitText = (typeof PROFIT_LIMIT_TEXT_OPTIONS)[number];
export const AUTO_SPINS_PROFIT_LIMIT_MULTIPLIER_MAP = {
	'10×': 10,
	'25×': 25,
	'50×': 50,
	'100×': 100,
	'1000×': 1000,
	[INFINITY_MARK]: Infinity,
};

export type UIConfigMode = 'default' | 'replay';

export const stateUi = $state({
	autoSpinsText: '10' as AutoSpinsText,
	autoSpinsLossLimitText: INFINITY_MARK as LossLimitText,
	autoSpinsSingleWinLimitText: INFINITY_MARK as SingleWinLimitText,
	autoSpinsProfitLimitText: INFINITY_MARK as ProfitLimitText,
	freeSpinCounterShow: false,
	freeSpinCounterCurrent: 0,
	freeSpinCounterTotal: 0,
	menuOpen: false,
	drawerFold: false,
	drawerButtonShow: false,
	// how far the HUD reaches in from the top and bottom edge of the canvas, and from each side
	// edge where its controls stand in columns there, in CSS px, so a game can keep its board clear
	// of it
	hudInset: { top: 0, bottom: 0, side: 0 },
	// the HUD's WIN counts up to a new amount. A game whose board has already counted the amount
	// in front of the player sets this false: the label then takes the amount at once, so one
	// win is not counted twice
	winCountUp: true,
	// the Kilara Studio intro: 'none' where a page has none, so a loading screen need not wait
	studioIntro: 'none' as 'none' | 'showing' | 'ended',
	// true once the HTML loading screen's own images (static background, title) are decoded; games
	// can gate heavy asset downloads behind this so they never compete with the loading screen
	loaderAssetsReady: false,
	config: {
		mode: 'default' as UIConfigMode,
	},
});
