import _ from 'lodash';
import { prefersReducedMotion } from 'svelte/motion';

import { recordBookEvent, checkIsMultipleRevealEvents, type BookEventHandlerMap } from 'utils-book';
import { stateBet, stateBetDerived, stateUi } from 'state-shared';
import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { waitForTimeout } from 'utils-shared/wait';

import { eventEmitter } from './eventEmitter';
import { playBookEvent } from './utils';
import { winLevelFor, type WinLevelData } from './winLevelMap';
import config from './config';
import { winLevelSoundsPlay, winLevelSoundsStop } from './winSounds';
import { clearHallMood } from './hallMood.svelte';
import { stateGame, stateGameDerived, emptyGlint } from './stateGame.svelte';
import type { BookEvent, BookEventOfType, BookEventContext } from './typesBookEvent';
import type { Position } from './types';
import { GAZE_REACH_MS, GAZE_ROW_MS, gazePasses, glintChanges } from './glint';
import { impact, shake } from './impact.svelte';
import { endWin } from './symbolFx.svelte';
import { landSpin } from './spin.svelte';
import type { GlintApplySpot } from '../components/GlintSpots.svelte';

// how many wins the current spin's tumbles have paid so far, for the rising win sound
const WIN_STEPS = 5;
let winStep = 0;

let awaitingFirstFreeSpinGlint = false;
const updateGlint = async (glint: number[][]) => {
	// SUPER, HOARD and a six-eye trigger open free spins with all 30 spots lit at one value
	const startValue = glint[0]?.[0] ?? 0;
	const superStart =
		awaitingFirstFreeSpinGlint &&
		stateGame.gameType === 'freegame' &&
		startValue >= 2 &&
		glint.length === 6 &&
		glint.every((column) => column.length === 5 && column.every((value) => value === startValue));
	awaitingFirstFreeSpinGlint = false;
	const spots = glintChanges(stateGame.glint, glint);
	stateGame.glint = glint;
	if (spots.length) {
		// all 30 catch fire from inside at once, as struck spots do, under the dragon's strike
		if (superStart) eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_dragon_strike' });
		// one sound for the strongest change of the step
		const name = spots.some(({ animation }) => animation === 'tier_up' || animation === 'double')
			? 'sfx_glint_double'
			: spots.some(({ animation }) => animation === 'light')
				? 'sfx_glint_light'
				: 'sfx_glint_prime';
		eventEmitter.broadcast({ type: 'soundOnce', name, forcePlay: true });
		await eventEmitter.broadcastAsync({ type: 'glintAnimateShow', spots });
	}
};

const clearGlint = () => {
	awaitingFirstFreeSpinGlint = false;
	stateGame.glint = emptyGlint();
};

const resetGlint = async () => {
	if (stateGame.glint.some((column) => column.some((value) => value > 0)))
		await eventEmitter.broadcastAsync({ type: 'glintResetShow' });
	clearGlint();
};

const appliedSpots = (wins: BookEventOfType<'winInfo'>['wins']): GlintApplySpot[] =>
	wins.flatMap((win) => {
		if (win.meta.clusterMult <= 1) return [];
		const position = win.positions.find(
			({ reel, row }) => stateGame.glint[reel]?.[row - 1] === win.meta.clusterMult,
		);
		return position
			? [
					{
						reel: position.reel,
						row: position.row - 1,
						value: win.meta.clusterMult,
						targetReel: win.meta.overlay.reel,
						targetRow: win.meta.overlay.row - 1,
					},
				]
			: [];
	});

// what the round cost, in book amounts: the base bet times the mode's cost (3x in ANTE, 100x for BONUS)
const roundCost = () =>
	(stateBetDerived.activeBetMode()?.costMultiplier ?? 1) * BOOK_AMOUNT_MULTIPLIER;

// A win's level is measured against the base bet in every mode, as the math's winLevel is: a
// bought bonus celebrates what its free spins pay, the same as one the reels gave (winLevelMap.ts).
const BET = BOOK_AMOUNT_MULTIPLIER;
const MAX_WIN = config.betModes.base.max_win * BOOK_AMOUNT_MULTIPLIER;
const roundWinLevelData = ({ amount }: { amount: number }) =>
	winLevelFor({ amount, cost: BET, maxWin: MAX_WIN });

// The character celebrates a win above what the spin cost, and a big win the most: a base game
// spin costs the round's cost (3x the bet in ANTE); free spins, bought or not, the base bet, the
// measure of their levels.
const dragonReactToWin = ({
	amount,
	winLevelData,
}: {
	amount: number;
	winLevelData: WinLevelData;
}) => {
	if (amount <= (stateGame.gameType === 'freegame' ? BET : roundCost())) return;

	eventEmitter.broadcast({
		type: 'dragonReact',
		reaction: winLevelData?.type === 'big' ? 'bigWin' : 'win',
	});
};

// How the dragon takes each win of a spin's tumbles: a nod at the first, a snort of smoke at the
// second, a beat of its wing at the third, its roar from the fourth. Until the tumbles have paid
// more than the spin cost it only nods: a win below the cost is not one to celebrate. A base game
// spin costs the round's cost (3x the bet in ANTE); a free spin is measured against the base bet.
const STEP_REACTIONS = ['nod', 'puff', 'flap', 'win'] as const;
const dragonReactToStep = ({ step, earned }: { step: number; earned: number }) => {
	const cost = stateGame.gameType === 'freegame' ? BET : roundCost();
	const level = earned > cost ? Math.min(STEP_REACTIONS.length, step) : 1;

	eventEmitter.broadcast({ type: 'dragonReact', reaction: STEP_REACTIONS[level - 1] });
};

const animateSymbols = async ({ positions }: { positions: Position[] }) => {
	eventEmitter.broadcast({ type: 'boardShow' });
	await eventEmitter.broadcastAsync({
		type: 'boardWithAnimateSymbols',
		symbolPositions: positions,
	});
};

const WIN_FADE_MS = 400;

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	reveal: async (bookEvent: BookEventOfType<'reveal'>, { bookEvents }: BookEventContext) => {
		eventEmitter.broadcast({ type: 'tumbleWinAmountReset' });
		endWin();
		winStep = 0;
		impact.step = 0;
		const isBonusGame = checkIsMultipleRevealEvents({ bookEvents });
		if (isBonusGame) {
			eventEmitter.broadcast({ type: 'stopButtonEnable' });
			recordBookEvent({ bookEvent });
		}

		stateGame.gameType = bookEvent.gameType;
		// spots belong to one base round; free spins keep theirs (updateGlint sets them)
		if (bookEvent.gameType === 'basegame') await resetGlint();
		await landSpin(bookEvent);
		eventEmitter.broadcast({ type: 'soundScatterCounterClear' });
		// a round of one spin has nothing left to stop: the spin button waits, muted, for the round to end
		if (!isBonusGame) eventEmitter.broadcast({ type: 'stopButtonDone' });
	},
	winInfo: async (bookEvent: BookEventOfType<'winInfo'>, { bookEvents }: BookEventContext) => {
		const applied = appliedSpots(bookEvent.wins);
		const positions = _.flatten(bookEvent.wins.map((win) => win.positions));
		// each win of a spin's tumbles hits harder than the one before: a higher note, a stronger
		// shake, more coins, pieces thrown further, and more from the dragon
		winStep = Math.min(WIN_STEPS, winStep + 1);
		impact.step = winStep;
		// what the spin's tumbles will have paid once this win is in
		const tumbleWin = bookEvents.find(
			(next): next is BookEventOfType<'updateTumbleWin'> =>
				next.type === 'updateTumbleWin' && next.index > bookEvent.index,
		);

		const promise1 = async () => {
			eventEmitter.broadcast({
				type: 'soundOnce',
				name: `sfx_win_step_${winStep as 1 | 2 | 3 | 4 | 5}`,
				forcePlay: true,
			});
			shake(Math.min(3, winStep));
			dragonReactToStep({ step: winStep, earned: tumbleWin?.amount ?? 0 });
			await animateSymbols({ positions });
		};

		// the coins carry the win to the tumble win panel, which counts up as they land
		const promise3 = async () => {
			if (!tumbleWin) return;
			eventEmitter.broadcast({ type: 'tumbleWinAmountShow' });
			await eventEmitter.broadcastAsync({ type: 'winCoinsFly', positions, step: winStep });
			eventEmitter.broadcast({
				type: 'tumbleWinAmountUpdate',
				amount: tumbleWin.amount,
				animate: true,
			});
		};

		const promise2 = async () => {
			await eventEmitter.broadcastAsync({
				type: 'showClusterWinAmounts',
				wins: bookEvent.wins.map((win) => {
					// clusterMult is the brightest lit Glint Spot under the win (1 when none)
					return {
						win: win.meta.winWithoutMult,
						mult: win.meta.clusterMult,
						result: win.win,
						reel: win.meta.overlay.reel,
						row: win.meta.overlay.row,
					};
				}),
			});
		};

		const unique = applied.filter(
			(spot, index) =>
				applied.findIndex((s) => s.reel === spot.reel && s.row === spot.row) === index,
		);
		await Promise.all([
			promise1(),
			promise2(),
			promise3(),
			...(applied.length
				? [
						eventEmitter.broadcastAsync({ type: 'glintApplyFly', spots: applied }),
						eventEmitter.broadcastAsync({
							type: 'glintAnimateShow',
							spots: unique.map((spot) => ({
								reel: spot.reel,
								row: spot.row,
								from: spot.value,
								to: spot.value,
								animation: 'apply' as const,
							})),
						}),
					]
				: []),
		]);
	},
	updateTumbleWin: async (bookEvent: BookEventOfType<'updateTumbleWin'>) => {
		if (bookEvent.amount > 0) {
			eventEmitter.broadcast({ type: 'tumbleWinAmountShow' });
			eventEmitter.broadcast({
				type: 'tumbleWinAmountUpdate',
				amount: bookEvent.amount,
				animate: true,
			});
		}
	},
	setTotalWin: async (bookEvent: BookEventOfType<'setTotalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
	},
	freeSpinTrigger: async (bookEvent: BookEventOfType<'freeSpinTrigger'>) => {
		// animate scatters
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		eventEmitter.broadcast({ type: 'dragonReact', reaction: 'bonus' });
		await animateSymbols({ positions: bookEvent.positions });
		endWin();
		// show free spin intro
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_superfreespin' });
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		// the dragon marks the board in the hall as it is; the hall heats once the player goes on
		eventEmitter.broadcast({ type: 'freeSpinIntroShow', totalFreeSpins: bookEvent.totalFs });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'jng_intro_fs' });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinIntroUpdate',
			totalFreeSpins: bookEvent.totalFs,
		});
		eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_transition' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
		// the board's frame takes the heat with the hall
		eventEmitter.broadcast({ type: 'boardFrameGlowShow' });
		await eventEmitter.broadcastAsync({ type: 'hallChange', gameType: 'freegame' });
		awaitingFirstFreeSpinGlint = true;
		// the HUD shows the free spins counter in every layout
		stateUi.freeSpinCounterShow = true;
		stateUi.freeSpinCounterCurrent = 0;
		stateUi.freeSpinCounterTotal = bookEvent.totalFs;
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
		eventEmitter.broadcast({ type: 'drawerFold' });
	},
	updateFreeSpin: async (bookEvent: BookEventOfType<'updateFreeSpin'>) => {
		stateUi.freeSpinCounterShow = true;
		stateUi.freeSpinCounterCurrent = bookEvent.amount;
		stateUi.freeSpinCounterTotal = bookEvent.total;
	},
	freeSpinRetrigger: async (bookEvent: BookEventOfType<'freeSpinRetrigger'>) => {
		// animate scatters, then raise the total (the next updateFreeSpin carries the same total)
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		eventEmitter.broadcast({ type: 'dragonReact', reaction: 'bonus' });
		await animateSymbols({ positions: bookEvent.positions });
		endWin();
		stateUi.freeSpinCounterTotal = bookEvent.totalFs;
	},
	wincap: async () => {
		// max win reached: math ends the round here, and the setTotalWin, freeSpinEnd and
		// finalWin events that follow already carry the capped amount
	},
	updateGlint: async (bookEvent: BookEventOfType<'updateGlint'>) => {
		await updateGlint(bookEvent.glint);
	},
	glintStrike: async (bookEvent: BookEventOfType<'glintStrike'>) => {
		// Only the initial updateGlint can be the SUPER or HOARD board initialization.
		awaitingFirstFreeSpinGlint = false;
		// the dragon growls and its eye narrows; the struck spots then catch fire from inside, each
		// heard as it lights (updateGlint)
		eventEmitter.broadcast({ type: 'dragonReact', reaction: 'power' });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_dragon_strike' });
		await eventEmitter.broadcastAsync({
			type: 'glintStrikeShow',
			spots: bookEvent.spots.map((spot) => ({ ...spot, row: spot.row - 1 })),
		});
		await updateGlint(bookEvent.glint);
	},
	glintGaze: async (bookEvent: BookEventOfType<'glintGaze'>) => {
		awaitingFirstFreeSpinGlint = false;
		// The eye in the wall looks down at the board, and the eyes that just landed flare (the HOARD
		// sweep has none). Then the gaze comes down each reel it looks along, and every spot doubles
		// as it is reached, top to bottom. A reel gazed at twice is swept twice.
		eventEmitter.broadcast({ type: 'dragonReact', reaction: 'gaze' });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_dragon_strike' });
		if (bookEvent.eyes.length) await animateSymbols({ positions: bookEvent.eyes });
		const passes = gazePasses(stateGame.glint, bookEvent.reels, bookEvent.glint);
		if (prefersReducedMotion.current) {
			await updateGlint(bookEvent.glint);

			return;
		}
		for (const pass of passes) {
			eventEmitter.broadcast({ type: 'dragonReact', reaction: 'gaze' });
			const beam = eventEmitter.broadcastAsync({ type: 'glintGazeShow', reels: pass.reels });
			// the fire first reaches the top of the reel from the scatter it leaves (or the eye)
			await waitForTimeout(GAZE_REACH_MS / stateBetDerived.timeScale());
			const lit: Promise<unknown>[] = [];
			for (let row = 0; row < pass.glint[0].length; row++) {
				// the row the gaze has just reached takes its new values
				const next = stateGame.glint.map((column, reel) =>
					pass.reels.includes(reel)
						? column.map((value, at) => (at === row ? pass.glint[reel][row] : value))
						: column,
				);
				const spots = glintChanges(stateGame.glint, next);
				stateGame.glint = next;
				if (spots.length) {
					if (row % 2 === 0)
						eventEmitter.broadcast({
							type: 'soundOnce',
							name: 'sfx_glint_double',
							forcePlay: true,
						});
					lit.push(eventEmitter.broadcastAsync({ type: 'glintAnimateShow', spots }));
				}
				await waitForTimeout(GAZE_ROW_MS / stateBetDerived.timeScale());
			}
			// the gaze lands on the floor
			shake(1);
			await Promise.all([beam, ...lit]);
		}
		// whatever the passes left out, the book's grid is what stands
		await updateGlint(bookEvent.glint);
	},
	freeSpinEnd: async (bookEvent: BookEventOfType<'freeSpinEnd'>) => {
		const winLevelData = roundWinLevelData(bookEvent);

		// the total is celebrated in the boss hall; then its panel leaves, the board's heat and spots
		// go, and the hall cools back to base in view
		await eventEmitter.broadcastAsync({ type: 'uiHide' });
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
		eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
		// the panel has its own fanfare
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_youwon_panel' });
		dragonReactToWin({ amount: bookEvent.amount, winLevelData });
		winLevelSoundsPlay({ winLevelData, fanfare: false });
		await eventEmitter.broadcastAsync({
			type: 'freeSpinOutroCountUp',
			amount: bookEvent.amount,
			cost: BET,
			winLevelData,
		});
		winLevelSoundsStop({ music: 'bgm_main' });
		// the hall's fires die down as it cools back to base
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_hall_cool' });
		eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		clearHallMood();
		eventEmitter.broadcast({ type: 'boardFrameGlowHide' });
		stateUi.freeSpinCounterShow = false;
		clearGlint();
		await eventEmitter.broadcastAsync({ type: 'hallChange', gameType: 'basegame' });
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerUnfold' });
		eventEmitter.broadcast({ type: 'drawerButtonHide' });
	},
	tumbleBoard: async (bookEvent: BookEventOfType<'tumbleBoard'>) => {
		eventEmitter.broadcast({ type: 'boardHide' });
		eventEmitter.broadcast({ type: 'tumbleBoardShow' });
		eventEmitter.broadcast({ type: 'tumbleBoardInit', addingBoard: bookEvent.newSymbols });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_multiplier_explosion_b' });
		// the pieces fly as the white pop ends
		void waitForTimeout(70 / stateBetDerived.timeScale()).then(() => shake(Math.min(3, winStep)));
		await eventEmitter.broadcastAsync({
			type: 'tumbleBoardExplode',
			explodingPositions: bookEvent.explodingSymbols,
		});
		eventEmitter.broadcast({ type: 'tumbleBoardRemoveExploded' });
		await eventEmitter.broadcastAsync({ type: 'tumbleBoardSlideDown' });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_tumble_land', forcePlay: true });
		eventEmitter.broadcast({
			type: 'boardSettle',
			board: stateGameDerived
				.tumbleBoardCombined()
				.map((tumbleReel) => tumbleReel.map((tumbleSymbol) => tumbleSymbol.rawSymbol)),
		});
		eventEmitter.broadcast({ type: 'tumbleBoardReset' });
		eventEmitter.broadcast({ type: 'tumbleBoardHide' });
		eventEmitter.broadcast({ type: 'boardShow' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		const winLevelData = roundWinLevelData(bookEvent);
		// a single free spin's win shows quicker than a base game spin's: the bonus goes on
		const quick = stateGame.gameType === 'freegame';

		// a big win's count is the one number on screen: the tumble win it counts up again leaves
		if (winLevelData.type === 'big') eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
		eventEmitter.broadcast({ type: 'winShow' });
		dragonReactToWin({ amount: bookEvent.amount, winLevelData });
		winLevelSoundsPlay({ winLevelData });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount: bookEvent.amount,
			cost: BET,
			winLevelData,
			quick,
		});
		winLevelSoundsStop();
		eventEmitter.broadcast({ type: 'winHide' });
		// a base round ends only when its win has faded (FadeContainer, 400 ms): the next spin cannot
		// start under it (2026-12-05)
		if (!quick) await waitForTimeout(WIN_FADE_MS);
	},
	finalWin: async (bookEvent: BookEventOfType<'finalWin'>) => {
		eventEmitter.broadcast({ type: 'tumbleWinAmountHide' });
	},
	// customised
	createBonusSnapshot: async (bookEvent: BookEventOfType<'createBonusSnapshot'>) => {
		const { bookEvents } = bookEvent;

		function findLastBookEvent<T>(type: T) {
			return _.findLast(bookEvents, (bookEvent) => bookEvent.type === type) as
				BookEventOfType<T> | undefined;
		}

		const lastFreeSpinTriggerEvent = findLastBookEvent('freeSpinTrigger' as const);
		const lastUpdateFreeSpinEvent = findLastBookEvent('updateFreeSpin' as const);
		const lastSetTotalWinEvent = findLastBookEvent('setTotalWin' as const);
		const lastGlintEvent = _.findLast(
			bookEvents,
			(bookEvent) =>
				bookEvent.type === 'updateGlint' ||
				bookEvent.type === 'glintStrike' ||
				bookEvent.type === 'glintGaze',
		) as
			| BookEventOfType<'updateGlint'>
			| BookEventOfType<'glintStrike'>
			| BookEventOfType<'glintGaze'>
			| undefined;

		if (lastFreeSpinTriggerEvent) await playBookEvent(lastFreeSpinTriggerEvent, { bookEvents });
		if (lastUpdateFreeSpinEvent) playBookEvent(lastUpdateFreeSpinEvent, { bookEvents });
		if (lastSetTotalWinEvent) playBookEvent(lastSetTotalWinEvent, { bookEvents });
		// a resumed bonus shows the spots as they were, without replaying a strike
		if (lastGlintEvent) stateGame.glint = lastGlintEvent.glint;
		awaitingFirstFreeSpinGlint = false;
	},
};
