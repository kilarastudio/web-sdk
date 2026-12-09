import { stateI18n, stateI18nDerived } from 'state-shared';

import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { stateBet } from 'state-shared';

import { CURRENCY_META } from './currency';

// bookEventAmount: is the amount or win numbers in the events of books, e.g. the amount in setTotalWin bookEvent
// {
// 	"index": 3,
// 	"type": "setTotalWin",
// 	"amount": 100
// },
// if betting on $1,   100 bookEventAmount equals to $1.    betAmountMultiplier is (100 / BOOK_AMOUNT_MULTIPLIER =) 1
// if betting on $1,    50 bookEventAmount equals to $0.5.  betAmountMultiplier is ( 50 / BOOK_AMOUNT_MULTIPLIER =) 0.5
// if betting on $0.5, 100 bookEventAmount equals to $0.5.  betAmountMultiplier is (100 / BOOK_AMOUNT_MULTIPLIER =) 1
// if betting on $0.5,  50 bookEventAmount equals to $0.25. betAmountMultiplier is ( 50 / BOOK_AMOUNT_MULTIPLIER =) 0.5

export const bookEventAmountToBetAmountMultiplier = (bookEventAmount: number) =>
	bookEventAmount / BOOK_AMOUNT_MULTIPLIER;

export const bookEventAmountToNormalisedAmount = (bookEventAmount: number) => {
	const betAmountMultiplier = bookEventAmountToBetAmountMultiplier(bookEventAmount);
	return stateBet.wageredBetAmount * betAmountMultiplier;
};

export const numberToFloat = (value: number) => Number.parseFloat(`${value}`);

const formatCurrency = (value: number, win: boolean) => {
	const meta = CURRENCY_META[stateBet.currency] ?? {
		symbol: stateBet.currency,
		decimals: 2,
		after: true,
	};
	// Latin digits in every language, like the multipliers (stateI18nDerived.number): Intl's own
	// default for ar is Arabic-Indic digits on some browsers (Safari), Latin on others (Chrome)
	// a non-zero amount never shows as 0: a bet below the currency's smallest unit (a 0.20 level
	// in a currency without decimals, such as KRW) gets just enough decimals to show it
	let decimals = meta.decimals;
	while (value !== 0 && decimals < 6 && Math.round(Math.abs(value) * 10 ** decimals) === 0)
		decimals++;
	const amount = stateI18nDerived.number(value, {
		minimumFractionDigits: decimals,
		maximumFractionDigits: win ? Math.max(decimals, 4) : decimals,
	});
	return meta.after ? `${amount} ${meta.symbol}` : `${meta.symbol}${amount}`;
};

export const numberToCurrencyString = (value: number) => formatCurrency(value, false);
export const numberToWinCurrencyString = (value: number) => formatCurrency(value, true);

export const bookEventAmountToCurrencyString = (bookEventAmount: number) => {
	const normalisedAmount = bookEventAmountToNormalisedAmount(bookEventAmount);
	return numberToWinCurrencyString(normalisedAmount);
};

let lastCountUpKey = '';
let lastCountUpText = '';

// A win amount on its way up to its target, for a count-up: whole display units (cents) while
// it climbs, rounded down so it never shows more than the win, and the exact win, sub-cent
// digits included, once it has arrived.
export const bookEventAmountToCountUpCurrencyString = (
	bookEventAmount: number,
	targetBookEventAmount: number,
) => {
	if (bookEventAmount === targetBookEventAmount)
		return bookEventAmountToCurrencyString(bookEventAmount);

	const currency = stateBet.currency;
	const decimals = CURRENCY_META[currency]?.decimals ?? 2;
	const unit = 10 ** decimals;
	const normalisedAmount = bookEventAmountToNormalisedAmount(bookEventAmount);
	const snapped = Math.floor(normalisedAmount * unit + 1e-6);
	const key = `${stateI18n.i18n.locale}|${currency}|${snapped}`;
	if (key === lastCountUpKey) return lastCountUpText;
	lastCountUpKey = key;
	lastCountUpText = numberToCurrencyString(snapped / unit);
	return lastCountUpText;
};

// The studio's count-up curve: a win amount races up and slows into its final value, so the
// last digits can be read.
export const countUpEasing = (t: number) => 1 - (1 - t) ** 2.4;
