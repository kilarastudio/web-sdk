import _ from 'lodash';
import { stateBet } from 'state-shared';
import { createPlayBookUtils, type BookEventHandlerMap } from 'utils-book';
import { dev } from '$app/env';
import { createGetEmptyPaddedBoard } from 'utils-slots';

import { SYMBOL_SIZE, REEL_PADDING, BOARD_DIMENSIONS } from './constants';
import { eventEmitter } from './eventEmitter';
import type { Bet, BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import { bookEventHandlerMap } from './bookEventHandlerMap';

// general utils
export const { getEmptyBoard } = createGetEmptyPaddedBoard({ reelsDimensions: BOARD_DIMENSIONS });

// Dev server only: every book event is noted on `window.__bookEvents` when its handler starts and
// when it ends, so the play tools (tools/play) can tell which event is on screen and when a round
// is over. A built game does not have it.
type Traced = { type: string; index: number; start: number; end?: number };
const traced = (map: BookEventHandlerMap<BookEvent, BookEventContext>) => {
	const log: Traced[] = ((window as unknown as { __bookEvents?: Traced[] }).__bookEvents = []);
	const wrap =
		(handler: (bookEvent: never, context: BookEventContext) => Promise<void>) =>
		async (bookEvent: BookEvent, context: BookEventContext) => {
			const entry: Traced = { type: bookEvent.type, index: bookEvent.index, start: Date.now() };
			log.push(entry);
			await handler(bookEvent as never, context);
			entry.end = Date.now();
		};

	return Object.fromEntries(
		Object.entries(map).map(([type, handler]) => [type, wrap(handler as never)]),
	) as unknown as BookEventHandlerMap<BookEvent, BookEventContext>;
};

export const { playBookEvent, playBookEvents } = createPlayBookUtils({
	bookEventHandlerMap:
		dev && typeof window !== 'undefined' ? traced(bookEventHandlerMap) : bookEventHandlerMap,
});
export const playBet = async (bet: Bet) => {
	stateBet.winBookEventAmount = 0;
	await playBookEvents(bet.state);
	eventEmitter.broadcast({ type: 'stopButtonEnable' });
};

// resume bet
const BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT = [
	'freeSpinTrigger',
	'updateFreeSpin',
	'setTotalWin',
	'territory',
];

export const convertTorResumableBet = (betToResume: Bet) => {
	const resumingIndex = Number(betToResume.event);
	const bookEventsBeforeResume = betToResume.state.filter(
		(_, eventIndex) => eventIndex < resumingIndex,
	);
	const bookEventsAfterResume = betToResume.state.filter(
		(_, eventIndex) => eventIndex >= resumingIndex,
	);

	const bookEventToCreateSnapshot: BookEventOfType<'createBonusSnapshot'> = {
		index: 0,
		type: 'createBonusSnapshot',
		bookEvents: bookEventsBeforeResume.filter((bookEvent) =>
			BOOK_EVENT_TYPES_TO_RESERVE_FOR_SNAPSHOT.includes(bookEvent.type),
		),
	};

	const stateToResume = [bookEventToCreateSnapshot, ...bookEventsAfterResume];

	return { ...betToResume, state: stateToResume };
};

// other utils
export const getSymbolX = (reelIndex: number) => SYMBOL_SIZE * (reelIndex + REEL_PADDING);
export const getSymbolY = (symbolIndexOfBoard: number) => (symbolIndexOfBoard + 0.5) * SYMBOL_SIZE;
