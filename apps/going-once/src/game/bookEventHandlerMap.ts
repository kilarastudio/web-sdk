import _ from 'lodash';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived, stateI18nDerived } from 'state-shared';
import { waitForTimeout } from 'utils-shared/wait';
import { bookEventAmountToCurrencyString } from 'utils-shared/amount';

import { eventEmitter } from './eventEmitter';
import { winLevelMap, type WinLevel } from './winLevelMap';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import type { BookEvent, BookEventOfType, BookEventContext, Lot } from './typesBookEvent';
import type { Position, RawSymbol } from './types';
import config from './config';

const t = stateI18nDerived.translate;

// how long a paid line stays after its symbols have swelled
const LINE_HOLD = 380;

const animateSymbols = async ({ positions }: { positions: Position[] }) => {
	eventEmitter.broadcast({ type: 'boardShow' });
	await eventEmitter.broadcastAsync({
		type: 'boardWithAnimateSymbols',
		symbolPositions: positions,
	});
};

// The Auction opens: the board and the bid meter take the reels' place. `meterStep` and `meter`
// are where the meter stands when the board shows (a resumed round may be past ×1).
const openAuction = async (options: {
	lots: Lot[];
	respins: number;
	meterStep: number;
	meter: number;
	// what the intro says about the meter
	extra: string;
}) => {
	await eventEmitter.broadcastAsync({ type: 'uiHide' });
	await eventEmitter.broadcastAsync({ type: 'transition' });
	eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
	eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
	await eventEmitter.broadcastAsync({
		type: 'freeSpinIntroUpdate',
		line: t('{lots} LOTS · {respins} RESPINS', {
			lots: options.lots.length,
			respins: options.respins,
		}),
		extra: options.extra,
	});
	stateGame.auction = true;
	eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
	eventEmitter.broadcast({ type: 'boardFrameGlowShow' });
	eventEmitter.broadcast({ type: 'boardHide' });
	eventEmitter.broadcast({
		type: 'auctionShow',
		lots: options.lots,
		respinsLeft: options.respins,
		meterStep: options.meterStep,
		meter: options.meter,
	});
	await eventEmitter.broadcastAsync({ type: 'uiShow' });
	await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
	eventEmitter.broadcast({ type: 'drawerFold' });
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		eventEmitter.broadcast({ type: 'winLineHide' });
		stateGame.gameType = bookEvent.gameType;
		await stateGameDerived.enhancedBoard.spin({
			revealEvent: bookEvent,
			paddingBoard: config.paddingReels[bookEvent.gameType] as RawSymbol[][],
		});
		eventEmitter.broadcast({ type: 'soundScatterCounterClear' });
	},
	baseGavel: async (bookEvent: BookEventOfType<'baseGavel'>, { bookEvents }: BookEventContext) => {
		// the gavel doubles the spin's line wins; with no line win it only shows itself
		if (bookEvents.some((event) => event.type === 'winInfo')) {
			eventEmitter.broadcast({
				type: 'bannerShow',
				text: t('GAVEL: LINE WINS ×{multiplier}', { multiplier: bookEvent.multiplier }),
				hold: 1000,
			});
		}
		await animateSymbols({ positions: [bookEvent.cell] });
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>) => {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_winlevel_small' });
		for (const win of bookEvent.wins) {
			const times = win.meta.multiplier > 1 ? `  ×${win.meta.multiplier}` : '';
			eventEmitter.broadcast({
				type: 'winLineShow',
				lineIndex: win.meta.lineIndex,
				kind: win.kind,
				label: `${t('LINE')} ${win.meta.lineIndex}   ${win.kind} ${win.symbol}${times}   ${bookEventAmountToCurrencyString(win.win)}`,
			});
			await animateSymbols({ positions: win.positions });
			// the line and its tab stay long enough to be read
			await waitForTimeout(LINE_HOLD / stateBetDerived.timeScale());
		}
		eventEmitter.broadcast({ type: 'winLineHide' });
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	wincap: async (bookEvent: BookEventOfType<'wincap'>) => {
		// The max win ends the round: the hammer's sum is cut to it, in view.
		await eventEmitter.broadcastAsync({ type: 'auctionMaxWin', amount: bookEvent.amount });
	},
	auctionStart: async (
		bookEvent: BookEventOfType<'auctionStart'>,
		{ bookEvents }: BookEventContext,
	) => {
		// the Auction's progress is recorded, so a round left in the middle resumes where it was
		recordBookEvent({ bookEvent });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		eventEmitter.broadcast({
			type: 'bannerShow',
			text: t('{lots} LOTS: THE AUCTION OPENS', { lots: bookEvent.lots.length }),
			hold: 900,
		});
		const positions = bookEvent.lots.map((lot) => lot.cell);
		await animateSymbols({ positions });
		await animateSymbols({ positions });

		// a buy mode's own raises come right after the opening: the intro names where they lead
		const opening = bookEvents.filter(
			(event): event is BookEventOfType<'bidRaise'> =>
				event.type === 'bidRaise' && event.cell === null,
		);
		const opensAt = opening.at(-1)?.meter;
		await openAuction({
			lots: bookEvent.lots,
			respins: bookEvent.respins,
			meterStep: bookEvent.meterStep,
			meter: bookEvent.meter,
			extra: opensAt
				? t('THE BID METER IS RAISED TO ×{meter}', { meter: opensAt })
				: t('THE BID METER STARTS AT ×{meter}', { meter: bookEvent.meter }),
		});
	},
	auctionRespin: async (bookEvent: BookEventOfType<'auctionRespin'>) => {
		recordBookEvent({ bookEvent });
		await eventEmitter.broadcastAsync({
			type: 'auctionRespin',
			landed: bookEvent.landed,
			respinsLeft: bookEvent.respinsLeft,
			meter: bookEvent.meter,
		});
	},
	buyerCollect: async (bookEvent: BookEventOfType<'buyerCollect'>) => {
		recordBookEvent({ bookEvent });
		await eventEmitter.broadcastAsync({
			type: 'auctionBuyer',
			cell: bookEvent.cell,
			value: bookEvent.value,
		});
	},
	bidRaise: async (bookEvent: BookEventOfType<'bidRaise'>) => {
		recordBookEvent({ bookEvent });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_multiplier_up' });
		await eventEmitter.broadcastAsync({
			type: 'auctionRaise',
			cell: bookEvent.cell,
			meterStep: bookEvent.meterStep,
			meter: bookEvent.meter,
		});
	},
	auctionEnd: async (
		bookEvent: BookEventOfType<'auctionEnd'>,
		{ bookEvents }: BookEventContext,
	) => {
		await eventEmitter.broadcastAsync({
			type: 'auctionHammer',
			lots: bookEvent.lots,
			lotsTotal: bookEvent.lotsTotal,
			meterStep: bookEvent.meterStep,
			meter: bookEvent.meter,
			fullHouse: bookEvent.fullHouse,
			total: bookEvent.total,
			capped: bookEvents.some((event) => event.type === 'wincap'),
		});
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		// the end of the Auction: the math sends it as a free spin end
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			winLevelData,
		});
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_main' });
		stateGame.auction = false;
		eventEmitter.broadcast({ type: 'auctionHide' });
		eventEmitter.broadcast({ type: 'boardShow' });
		eventEmitter.broadcast({ type: 'boardFrameGlowHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		await eventEmitter.broadcastAsync({ type: 'transition' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		// the Auction's own win is counted up once, when it ends (freeSpinEnd)
		if (stateGame.auction) return;
		const winLevelData = winLevelMap[bookEvent.winLevel as WinLevel];

		eventEmitter.broadcast({ type: 'winShow' });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			winLevelData,
		});
		eventEmitter.broadcast({ type: 'winHide' });
	},
	finalWin: async () => {
		eventEmitter.broadcast({ type: 'winLineHide' });
	},
	// customised: a round resumed in the middle of the Auction is brought back to where it was
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;
		const lastSetTotalWinEvent = _.findLast(bookEvents, (event) => event.type === 'setTotalWin') as
			BookEventOfType<'setTotalWin'> | undefined;
		if (lastSetTotalWinEvent) stateBet.winBookEventAmount = lastSetTotalWinEvent.amount;

		const start = bookEvents.find((event) => event.type === 'auctionStart') as
			BookEventOfType<'auctionStart'> | undefined;
		if (!start) return;

		// the lots, the respins and the bid meter as they stand now, from the auction's events so far
		const key = (cell: Position) => `${cell.reel}:${cell.row}`;
		const lots = new Map(start.lots.map((lot) => [key(lot.cell), lot]));
		let respinsLeft = start.respins;
		let meterStep = start.meterStep;
		let meter = start.meter;
		for (const event of bookEvents) {
			if (event.type === 'auctionRespin') {
				respinsLeft = event.respinsLeft;
				event.landed
					.filter((item) => item.kind === 'P')
					.forEach((item) => lots.set(key(item.cell), { cell: item.cell, value: item.value }));
			} else if (event.type === 'buyerCollect') {
				lots.set(key(event.cell), { cell: event.cell, value: event.value });
			} else if (event.type === 'bidRaise') {
				meterStep = event.meterStep;
				meter = event.meter;
			}
		}

		await openAuction({
			lots: [...lots.values()],
			respins: respinsLeft,
			meterStep,
			meter,
			extra: t('THE BID METER STANDS AT ×{meter}', { meter }),
		});
	},
};
