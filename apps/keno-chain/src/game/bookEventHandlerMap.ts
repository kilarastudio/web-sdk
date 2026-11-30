import type { BookEventHandlerMap } from 'utils-book';
import { stateBet, stateConfig, stateUrlDerived } from 'state-shared';
import { waitForTimeout } from 'utils-shared/wait';

import { eventEmitter } from './eventEmitter';
import config from './config';
import { sound } from './sound';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import {
	HIT,
	KILAU,
	MISS,
	ascending,
	ladderMultiplier,
	luckyMultiplier,
	modeName,
	relabel,
	streakSteps,
	type Picks,
} from './keno';
import type { BookEventContext, BookEvent, BookEventOfType } from './typesBookEvent';

// One number every 190 ms, 45 ms in turbo, at an even beat: holding the draw on hits made the
// rhythm irregular, which read as stutter (user, 2026-11-27), so a hit is marked by its ball, its
// token, its sound and the meter, not by a pause. The stop button shows the rest at once.
const DRAW_INTERVAL = 190;
const DRAW_INTERVAL_TURBO = 45;
// the last ball lands (its token takes 280 ms) before the result covers the board; the card fades
// in, so it is seen about two beats of the draw after the last ball
const HOLD_AFTER_DRAW = 320;
const HOLD_AFTER_DRAW_TURBO = 120;
// Extra balls are the round's second act: the board says the chain is alive, holds for a breath,
// and each extra ball takes a slow beat of its own.
const ALIVE_HOLD = 760;
const ALIVE_HOLD_TURBO = 180;
const EXTRA_INTERVAL = 560;
const EXTRA_INTERVAL_TURBO = 140;
const KILAU_MARK = 180;
const KILAU_MARK_TURBO = 90;
// A lucky round marks its 3 numbers one after another at the draw's own beat, and the first ball
// follows the last mark as it follows the single mark of an ordinary round: marks and balls are
// one run. The long rest that used to stand between the third mark and the first ball (660 ms)
// made the first ball read as late, a stutter (user, 2026-11-27).
// the last ball, when one more hit would win ten times the round's cost or more: a held beat
const LAST_BALL_WAIT = 520;
const LAST_BALL_STAKES = 10;

// a wait between draws that the stop button cuts short
let cutShort = () => {};
const pause = async (ms: number) => {
	if (stateGame.skip || ms <= 0) return;
	await new Promise<void>((resolve) => {
		cutShort = resolve;
		waitForTimeout(ms).then(resolve);
	});
};

// The book's own numbers must give its draw order, run, lucky balls and multiplier; a board that does
// not is a bug in this file, not a round to show.
const check = (
	bookEvent: BookEventOfType<'draw'>,
	shown: { selected: number[]; kilau: number[]; numbers: number[] },
	values: Record<number, number>,
) => {
	const ball = (n: number) =>
		shown.selected.includes(n) ? HIT : shown.kilau.includes(n) ? KILAU : MISS;
	const steps = streakSteps(
		bookEvent.level,
		bookEvent.pattern,
		shown.numbers.map((n) => values[n]),
	);
	const last = steps[steps.length - 1];
	const problems = [
		shown.numbers.some((n, i) => ball(n) !== bookEvent.pattern[i]) &&
			'balls on the board differ from the pattern',
		shown.numbers.filter((n) => shown.selected.includes(n)).length !== bookEvent.hits &&
			'hit count differs',
		last.bestRun !== bookEvent.streak && `run ${last.bestRun} vs ${bookEvent.streak}`,
		last.kilauHits !== bookEvent.kilauHits &&
			`Lucky balls ${last.kilauHits} vs ${bookEvent.kilauHits}`,
		ladderMultiplier(bookEvent.hits ? last.best : 0) !== bookEvent.multiplier &&
			`multiplier ${ladderMultiplier(last.best)} vs ${bookEvent.multiplier}`,
		(bookEvent.hits ? luckyMultiplier(last.luckySum) : 1) !== bookEvent.luckyMultiplier &&
			`lucky multiplier ${last.luckySum} vs ${bookEvent.luckyMultiplier}`,
		shown.numbers.length !== bookEvent.draws + bookEvent.extra && 'ball count differs',
	].filter(Boolean);
	if (problems.length) console.error('draw does not match its book', problems, bookEvent);
	return steps;
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	draw: async (bookEvent: BookEventOfType<'draw'>) => {
		// A replay, or a round resumed where this device did not keep its numbers (roundPicks), does
		// not know the player's numbers: it shows the book's own board. Live play relabels the book
		// onto the player's numbers.
		const bookBoard =
			stateUrlDerived.replay() ||
			stateGame.resuming ||
			stateGame.picked.length !== bookEvent.selected.length;
		const shown = bookBoard
			? { selected: bookEvent.selected, kilau: bookEvent.kilau, numbers: bookEvent.numbers }
			: relabel(bookEvent, stateGame.picked);
		// the i-th lucky number shows the book's i-th value, on whichever tile it stands
		const values = Object.fromEntries(shown.kilau.map((n, i) => [n, bookEvent.kilauValues[i]]));
		const steps = check(bookEvent, shown, values);

		const mode = modeName(bookEvent.level, bookEvent.picks as Picks);
		const { payTable, cost } = config.betModes[mode];
		const turbo = () => stateBet.isTurbo;

		stateGameDerived.showSelection();
		stateGame.win = null;
		stateGame.round = {
			mode,
			selected: shown.selected,
			kilau: [],
			kilauValues: values,
			kilauRound: !!bookEvent.kilauRound,
			drawn: [],
			pattern: [],
			draws: bookEvent.draws,
			hits: 0,
			kilauHits: 0,
			luckySum: 0,
			extra: false,
			extraBalls: 0,
			bestRun: 0,
			run: 0,
			current: 0,
			best: 0,
			waiting: false,
			done: false,
		};
		// the lucky numbers are marked on the board before the first ball: at once in an ordinary
		// round; in a lucky round one by one, a beat apart
		const marks = ascending(shown.kilau);
		if (stateGame.round.kilauRound && !turbo()) {
			for (const [i, n] of marks.entries()) {
				if (i > 0) await pause(DRAW_INTERVAL);
				stateGame.round!.kilau.push(n);
				if (!stateGame.skip) sound.mark(i);
			}
		} else {
			stateGame.round.kilau.push(...marks);
			if (marks.length && !stateGame.skip) sound.mark(1);
		}
		await pause(turbo() ? KILAU_MARK_TURBO : KILAU_MARK);

		const last = shown.numbers.length - 1;
		const regular = bookEvent.draws;
		for (const [i, n] of shown.numbers.entries()) {
			const round = stateGame.round!;
			const ball = bookEvent.pattern[i];
			const isExtra = i >= regular;

			if (i === regular) {
				// the regular draw is over and the chain is alive: the board says so, and holds
				round.extra = true;
				if (!stateGame.skip) sound.alive();
				await pause(turbo() ? ALIVE_HOLD_TURBO : ALIVE_HOLD);
			}
			// the last regular ball of a round with no extra balls, when one more hit would win ten
			// times the round's cost or more: a held beat
			if (i === regular - 1 && !turbo() && round.hits < round.selected.length) {
				const level = Math.max(round.bestRun, round.run + 1);
				const lucky = luckyMultiplier(round.luckySum);
				if (payTable[round.hits + 1] * ladderMultiplier(level) * lucky >= LAST_BALL_STAKES * cost) {
					round.waiting = true;
					// the held beat is heard too: it rises until the ball lands
					const release = stateGame.skip ? () => {} : sound.suspense(LAST_BALL_WAIT / 1000);
					await pause(LAST_BALL_WAIT);
					release();
					round.waiting = false;
				}
			}

			const before = ladderMultiplier(round.best);
			round.drawn.push(n);
			round.pattern.push(ball);
			if (isExtra) round.extraBalls += 1;
			Object.assign(round, steps[i]);
			if (!stateGame.skip) {
				// a hit's note follows the meter's level, so a chain climbs; it rings fuller when
				// the hit raised the multiplier
				if (ball === HIT) sound.hit(round.current, ladderMultiplier(round.best) > before, turbo());
				else if (ball === KILAU) sound.lucky(turbo());
				else sound.miss(turbo());
			}

			if (i === last) break;
			if (isExtra) await pause(turbo() ? EXTRA_INTERVAL_TURBO : EXTRA_INTERVAL);
			else if (i < regular - 1 || bookEvent.extra === 0)
				await pause(turbo() ? DRAW_INTERVAL_TURBO : DRAW_INTERVAL);
		}
		stateGame.round.done = true;
		await pause(turbo() ? HOLD_AFTER_DRAW_TURBO : HOLD_AFTER_DRAW);
	},
	finalWin: async (bookEvent: BookEventOfType<'finalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
		if (!stateGame.round) return;
		const { cost, maxWin } = config.betModes[stateGame.round.mode];
		const times = bookEvent.amount / 100;
		const ratio = times / cost;
		if (!stateUrlDerived.replay()) stateGameDerived.addRecent(times, ratio);
		if (bookEvent.amount <= 0) return;
		await eventEmitter.broadcastAsync({
			type: 'winPresent',
			amount: bookEvent.amount,
			ratio,
			max: times >= maxWin,
		});
	},
};

// the stop button: the rest of the draw at once, where the jurisdiction allows it
export const skipDraw = () => {
	if (stateConfig.jurisdiction?.disabledSlamstop) return;
	stateGame.skip = true;
	cutShort();
};
