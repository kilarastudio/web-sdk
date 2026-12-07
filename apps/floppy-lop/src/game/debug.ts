import { stateBet, stateReplay, stateReplayDerived, stateUi } from 'state-shared';

import { stateGame } from './stateGame.svelte';
import { stateLayout } from './stateLayout';
import { stateXstate } from './stateXstate';
import { reelTravel, reelView } from './reels.svelte';
import { world } from './world.svelte';
import { breeze } from './breeze.svelte';
import { art, artLoad, renderResolution } from './art.svelte';
import { eventEmitter } from './eventEmitter';
import type { BookEvent } from './typesBookEvent';
import { marks } from './marks.svelte';
import { hit, impact, joltAt } from './impact.svelte';
import { winLevelMap } from './winLevelMap';
import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';

// Dev server only: what the headless checks read from the page (the canvas has no DOM text), and
// a way to play a book through the replay path (a page opened with replay=true) without loading
// the page again for each one.
export const exposeDebug = () => {
	const target = window as unknown as Record<string, unknown>;
	target.__floppy = () => ({
		loading: stateLayout.showLoadingScreen,
		loaded: artLoad.ready,
		resolution: renderResolution(),
		xstate: JSON.stringify(stateXstate.value),
		replay: stateReplay.phase,
		gameType: stateGame.gameType,
		rabbits: stateGame.rabbits.map((rabbit) => ({
			cells: rabbit.cells,
			pose: rabbit.pose,
			asleep: rabbit.asleep,
			number: rabbit.number,
			numberWin: Math.round(rabbit.numberWin * 100) / 100,
		})),
		covers: Object.keys(stateGame.covers).length,
		winActs: stateGame.win.acts.map((act) => act.name).join(''),
		winRun: stateGame.win.act,
		boardAlpha: Math.round(stateGame.board.alpha * 100) / 100,
		waits: stateGame.waits.acts.length,
		idles: stateGame.idles.acts.map((act) => act.name).join(''),
		anticipating: reelView.anticipating.some(Boolean),
		dim: Math.round(stateGame.win.dim * 100) / 100,
		acts: stateGame.rabbits.map((rabbit) => rabbit.act.name).join(','),
		lanes: marks.lane.map((lane) => Math.round(lane * 100) / 100),
		freeSpins: stateUi.freeSpinCounterShow
			? [stateUi.freeSpinCounterCurrent, stateUi.freeSpinCounterTotal]
			: null,
		spinning: reelView.spinning.some(Boolean),
		board: reelView.board.map((reel) => reel.map((symbol) => symbol.name).join('')),
		world: { ...world },
		balance: stateBet.balanceAmount,
		win: stateBet.winBookEventAmount,
		mode: stateBet.activeBetModeKey,
	});
	target.__floppyReplay = (state: BookEvent[], mode: string, cost: number, payout: number) => {
		const amount = 1_000_000;
		stateBet.activeBetModeKey = mode;
		stateReplayDerived.prepare(
			{
				amount,
				payout: Math.round((amount * payout) / 100),
				payoutMultiplier: payout / 100,
				state,
				event: '0',
				active: true,
				mode,
			} as Parameters<typeof stateReplayDerived.prepare>[0],
			cost,
		);
		if (stateReplayDerived.start()) eventEmitter.broadcast({ type: 'resumeBet' });
	};
	// every picture the game holds and its size in pixels (the GPU memory the art takes)
	target.__floppyArt = () => art.stats();
	// every value that moves something on screen, for the frame-by-frame smoothness audit
	// (output/floppy-lop/audio/tools/av_audit.py)
	target.__floppyMotion = () => ({
		reels: reelTravel(),
		board: stateGame.board.alpha,
		dim: stateGame.win.dim,
		pulse: stateGame.win.pulse,
		winAlpha: stateGame.win.alpha,
		msg: [stateGame.message.alpha, stateGame.message.rise],
		world: [world.mix, world.dusk, world.sunLift, world.sway],
		breeze: breeze.level,
		lanes: [...marks.lane],
		covers: Object.values(stateGame.covers).reduce((sum, value) => sum + value, 0),
		// where the knocks have the bed right now (game/impact.svelte.ts), and how many there were
		jolt: joltAt(performance.now()),
		knocks: impact.n,
		rabbits: stateGame.rabbits.map((r) => [
			r.id,
			r.dx,
			r.dy,
			r.alpha,
			r.frame,
			r.grow,
			r.numberPop,
			r.numberWin,
			r.numberSwap,
			r.roll,
		]),
	});
	target.__floppyTurbo = (on: boolean) => (stateBet.isTurbo = on);
	// a knock on the bed, for looking at what it moves (power 0 to 1, from a place in board units)
	target.__floppyHit = (power: number, from?: { x: number; y: number }) => hit(power, from);
	target.__floppyLevels = winLevelMap;
	// the meadow's time of day, set at once (mix 1 is Flop Time, dusk 0 to 1 the spins played)
	target.__floppyWorld = (values: Partial<typeof world>) => Object.assign(world, values);
	// any event of the game's own, for looking at one screen without playing for it
	target.__floppyEmit = (event: Parameters<typeof eventEmitter.broadcastAsync>[0]) =>
		eventEmitter.broadcastAsync(event);
	// shows a win of this book amount at this level, without a round (for looking at the win display)
	// `named`: the big level a free spin's win reached while it is shown on the board (6, 7 or 8)
	target.__floppyWin = async (
		amount: number,
		level: keyof typeof winLevelMap,
		quick = false,
		named?: 6 | 7 | 8,
	) => {
		eventEmitter.broadcast({ type: 'winShow' });
		await eventEmitter.broadcastAsync({
			type: 'winUpdate',
			amount,
			bet: BOOK_AMOUNT_MULTIPLIER,
			winLevelData: winLevelMap[level],
			quick,
			named: named ? winLevelMap[named] : undefined,
		});
		eventEmitter.broadcast({ type: 'winHide' });
	};
	target.__floppyScrolls = reelTravel;
	// A page opened with wins=1 gets a row of buttons, one for each kind of win, to watch the win
	// displays without playing for them (works on a phone, where there is no console).
	if (new URLSearchParams(location.search).get('wins')) {
		const wins: [string, number, keyof typeof winLevelMap][] = [
			['Small', 60, 3],
			['Medium', 345, 5],
			['BIG', 1500, 6],
			['SUPER', 4000, 7],
			['MEGA', 12000, 8],
			['EPIC', 40000, 9],
			['MAX', 5000000, 10],
		];
		const bar = document.createElement('div');
		bar.style.cssText =
			'position:fixed;top:36px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;gap:4px;flex-wrap:wrap;justify-content:center;max-width:96vw';
		let busy = false;
		for (const [name, amount, level] of wins) {
			const button = document.createElement('button');
			button.textContent = name;
			button.style.cssText =
				'font:700 12px system-ui;padding:8px 10px;border:0;border-radius:2px;background:#1f2a44;color:#fff1d6';
			button.onclick = async () => {
				if (busy) return;
				busy = true;
				await (target.__floppyWin as (amount: number, level: number) => Promise<void>)(
					amount,
					level,
				);
				busy = false;
			};
			bar.append(button);
		}
		for (const [name, amount, level] of [
			['FT small', 450, 5],
			['FT BIG', 1500, 6],
			['FT SUPER', 4000, 7],
			['FT MEGA', 12000, 8],
		] as [string, number, keyof typeof winLevelMap][]) {
			const button = document.createElement('button');
			button.textContent = name;
			button.style.cssText =
				'font:700 12px system-ui;padding:8px 10px;border:0;border-radius:2px;background:#5a3fb0;color:#fff1d6';
			button.onclick = async () => {
				if (busy) return;
				busy = true;
				eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
				await eventEmitter.broadcastAsync({
					type: 'freeSpinOutroCountUp',
					amount,
					bet: BOOK_AMOUNT_MULTIPLIER,
					winLevelData: winLevelMap[level],
				});
				eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
				busy = false;
			};
			bar.append(button);
		}
		const intro = document.createElement('button');
		intro.textContent = 'FT intro';
		intro.style.cssText =
			'font:700 12px system-ui;padding:8px 10px;border:0;border-radius:2px;background:#5a3fb0;color:#fff1d6';
		intro.onclick = async () => {
			if (busy) return;
			busy = true;
			eventEmitter.broadcast({ type: 'freeSpinIntroShow' });
			await eventEmitter.broadcastAsync({
				type: 'freeSpinIntroUpdate',
				totalFreeSpins: 10,
				rabbits: 2,
			});
			eventEmitter.broadcast({ type: 'freeSpinIntroHide' });
			busy = false;
		};
		bar.append(intro);
		document.body.append(bar);
	}
};
