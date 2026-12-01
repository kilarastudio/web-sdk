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
	chainMultiplier,
	chainRung,
	ladderMultiplier,
	luckyMultiplier,
	modeName,
	relabel,
	streakSteps,
	type Level,
	type Picks,
} from './keno';
import type {
	BookEventBase,
	BookEventBonus,
	BookEventContext,
	BookEvent,
	BookEventOfType,
} from './typesBookEvent';

// Turbo shows a draw at once, it does not play it faster: a draw run at 45 ms a ball was
// uncomfortable to watch (user, 2026-12-01). Every ball of the draw lands in the same instant
// with one sound, and the result follows after a short look. A bonus round's five draws land one
// after another, each held long enough to read its win. So the turbo waits between balls are 0.
// One number every 250 ms at an even beat: holding the draw on hits made the
// rhythm irregular, which read as stutter (user, 2026-11-27), so a hit is marked by its ball, its
// token, its sound and the meter, not by a pause. The stop button shows the rest at once.
const DRAW_INTERVAL = 250;
const DRAW_INTERVAL_TURBO = 0;
// the last ball lands (its token takes 280 ms) before the result covers the board; the card fades
// in, so it is seen about two beats of the draw after the last ball
const HOLD_AFTER_DRAW = 420;
const HOLD_AFTER_DRAW_TURBO = 260;
// Extra balls are the round's second act: the board says the chain is alive, holds for a breath,
// and each extra ball takes a slow beat of its own.
const ALIVE_HOLD = 1150;
const ALIVE_HOLD_TURBO = 0;
const EXTRA_INTERVAL = 560;
const EXTRA_INTERVAL_TURBO = 0;
const KILAU_MARK = 180;
const KILAU_MARK_TURBO = 0;
// A lucky round marks its 3 numbers one after another at the draw's own beat, and the first ball
// follows the last mark as it follows the single mark of an ordinary round: marks and balls are
// one run. The long rest that used to stand between the third mark and the first ball (660 ms)
// made the first ball read as late, a stutter (user, 2026-11-27).
// the last ball, when one more hit would win ten times the round's cost or more: a held beat
const LAST_BALL_WAIT = 520;
const LAST_BALL_STAKES = 10;
// A bonus level's purchase is five draws. Each draw's win stands on the board for a beat, then
// the board is swept for the next draw; the last draw goes straight on to the purchase's total.
const BONUS_DRAW_HOLD = 1150;
const BONUS_DRAW_HOLD_TURBO = 480;
const BONUS_SWEEP = 260;
const BONUS_SWEEP_TURBO = 0;
// the purchase opens on its numbers and its starting chain before the first ball
const BONUS_OPEN = 520;
const BONUS_OPEN_TURBO = 0;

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
	bookEvent: BookEventBase,
	shown: { selected: number[]; kilau: number[]; numbers: number[] },
	values: Record<number, number>,
) => {
	const ball = (n: number) =>
		shown.selected.includes(n) ? HIT : shown.kilau.includes(n) ? KILAU : MISS;
	const steps = streakSteps(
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

// The board a book's draw is shown on: the book's own in a replay or a round resumed without its
// numbers, else the player's numbers standing in for the book's.
const boardOf = (bookEvent: BookEventOfType<'draw'>) => {
	const bookBoard =
		stateUrlDerived.replay() ||
		stateGame.resuming ||
		stateGame.picked.length !== bookEvent.selected.length;
	// A round resumed without its numbers leaves the player with the board it showed: those
	// numbers become the selection, so the play bar is ready for the next round and the board
	// and the selection never disagree (review 2026-11-30: a dead play bar after a resume).
	if (
		!stateUrlDerived.replay() &&
		stateGame.resuming &&
		stateGame.picked.length !== bookEvent.selected.length
	)
		stateGame.picked = [...bookEvent.selected];
	const shown = bookBoard
		? { selected: bookEvent.selected, kilau: bookEvent.kilau, numbers: bookEvent.numbers }
		: relabel(bookEvent, stateGame.picked);
	// the i-th lucky number shows the book's i-th value, on whichever tile it stands
	const values: Record<number, number> = Object.fromEntries(
		shown.kilau.map((n, i) => [n, bookEvent.kilauValues[i]]),
	);
	return { shown, values };
};

// One draw of a bonus level's purchase: the same board and balls as a round of the 1× game, but
// every hit adds a link to a chain that carries from draw to draw and is never lost. The draw
// pays its hits × the chain multiplier after them × its lucky multiplier.
const bonusDraw = async (bookEvent: BookEventBonus) => {
	const { shown, values } = boardOf(bookEvent as unknown as BookEventOfType<'draw'>);
	const steps = streakSteps(
		bookEvent.pattern,
		shown.numbers.map((n) => values[n]),
	);
	const last = steps[steps.length - 1];
	const problems = [
		last.hits !== bookEvent.hits && 'hit count differs',
		last.kilauHits !== bookEvent.kilauHits && 'lucky balls differ',
		luckyMultiplier(last.luckySum) !== bookEvent.luckyMultiplier && 'lucky multiplier differs',
		bookEvent.linksBefore + bookEvent.hits !== bookEvent.links && 'links differ',
		chainMultiplier(bookEvent.links) !== bookEvent.multiplier && 'chain multiplier differs',
		bookEvent.pay * bookEvent.multiplier * bookEvent.luckyMultiplier !== bookEvent.win &&
			'win differs',
		shown.numbers.length !== bookEvent.draws && 'ball count differs',
	].filter(Boolean);
	if (problems.length) console.error('draw does not match its book', problems, bookEvent);

	const mode = modeName(bookEvent.level, bookEvent.picks as Picks);
	const turbo = () => stateBet.isTurbo;
	const first = bookEvent.round === 1 || !stateGame.bonus;
	// The bonus round has reached the mode's top win: nothing more can be won, so the draws left
	// are not played out (blind review, 2026-12-01: 15 s of draws whose wins did not count).
	const top = Math.round(config.betModes[mode].maxWin * 100);
	if (!first && stateGame.bonus!.total >= top) return;

	stateGameDerived.showSelection();
	stateGame.win = null;
	if (first) {
		stateGame.bonus = {
			level: bookEvent.level as Level,
			draw: bookEvent.round,
			draws: bookEvent.rounds,
			links: bookEvent.linksBefore,
			wins: [],
			total: 0,
			settled: false,
		};
	} else {
		// the last draw's balls leave the board; the chain and the total stay
		await pause(turbo() ? BONUS_SWEEP_TURBO : BONUS_SWEEP);
	}
	const bonus = stateGame.bonus!;
	bonus.draw = bookEvent.round;
	bonus.settled = false;
	stateGame.round = {
		mode,
		selected: shown.selected,
		kilau: [],
		kilauValues: values,
		kilauRound: false,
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
	if (first) await pause(turbo() ? BONUS_OPEN_TURBO : BONUS_OPEN);
	// this draw's lucky numbers are marked before its first ball
	stateGame.round.kilau.push(...ascending(shown.kilau));
	if (!stateGame.skip) sound.mark(bookEvent.round);
	await pause(turbo() ? KILAU_MARK_TURBO : KILAU_MARK);

	const lastBall = shown.numbers.length - 1;
	// turbo: the draw lands at once, with one sound for all of it
	let rose = false;
	for (const [i, n] of shown.numbers.entries()) {
		const round = stateGame.round!;
		const ball = bookEvent.pattern[i];
		round.drawn.push(n);
		round.pattern.push(ball);
		Object.assign(round, steps[i]);
		let raised = false;
		if (ball === HIT) {
			const before = chainRung(bonus.links);
			bonus.links += 1;
			raised = chainRung(bonus.links) > before;
		}
		if (ball === HIT && raised) rose = true;
		if (!stateGame.skip && !turbo()) {
			// a hit's note climbs with the chain within its rung, and rings fuller on a new rung
			if (ball === HIT) sound.hit(1 + (bonus.links % 6), raised, turbo());
			else if (ball === KILAU) sound.lucky(turbo());
			else sound.miss(turbo());
		}
		if (i === lastBall) break;
		await pause(turbo() ? DRAW_INTERVAL_TURBO : DRAW_INTERVAL);
	}
	if (turbo() && !stateGame.skip) {
		sound.landed(bookEvent.hits, 1 + (bonus.links % 6), rose);
	}
	stateGame.round.done = true;
	bonus.links = bookEvent.links;
	// what the draw added to the total: its win, or what was left under the mode's top win
	const added = bookEvent.total - bonus.total;
	bonus.wins.push(added);
	bonus.total = bookEvent.total;
	bonus.settled = true;
	// the win beside the balance follows the total
	stateBet.winBookEventAmount = bookEvent.total;
	if (added > 0 && !stateGame.skip) sound.deal(3 + bookEvent.round);
	// the last draw (or the one that reached the top win) goes on to the total at the pace of a
	// round's result
	if (bookEvent.round === bookEvent.rounds || bookEvent.total >= top)
		await pause(turbo() ? HOLD_AFTER_DRAW_TURBO : HOLD_AFTER_DRAW);
	else await pause(turbo() ? BONUS_DRAW_HOLD_TURBO : BONUS_DRAW_HOLD);
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	draw: async (bookEvent: BookEventOfType<'draw'>) => {
		if (bookEvent.round) return bonusDraw(bookEvent);
		const { shown, values } = boardOf(bookEvent);
		const steps = check(bookEvent as BookEventBase, shown, values);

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
				if (!stateGame.skip && !turbo()) sound.alive();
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
			if (!stateGame.skip && !turbo()) {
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
		// turbo: the whole draw landed at once, with one sound for all of it
		if (turbo() && !stateGame.skip) {
			const { hits, best } = stateGame.round;
			sound.landed(hits, best, ladderMultiplier(best) > 1);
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
