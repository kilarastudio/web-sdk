export const SMALLEST_FIAT_UNIT = 0.01;
export const API_AMOUNT_MULTIPLIER = 1000000; // In API, amount 1000000 is 1 dollar.
export const BOOK_AMOUNT_MULTIPLIER = 100; // In books, amount 100 is 1 dollar.
export const MAX_BET_MENU_OPTIONS = 20;

// Pick up to `maxCount` evenly-spaced levels for the quick-bet grid, always keeping the
// smallest and largest RGS levels so MAX matches the true max bet regardless of list length.
export const pickBetMenuOptions = (
	levels: readonly number[],
	maxCount = MAX_BET_MENU_OPTIONS,
): number[] => {
	if (levels.length <= maxCount || maxCount < 2) return [...levels];
	const last = levels.length - 1;
	const picked = new Set<number>();
	for (let i = 0; i < maxCount; i++) {
		picked.add(Math.round((i * last) / (maxCount - 1)));
	}
	return [...picked].sort((a, b) => a - b).map((index) => levels[index]);
};
