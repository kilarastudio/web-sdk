<script lang="ts">
	import { getContext } from '../game/context';
	import { wait } from '../game/motion';
	import { INITIAL_BOARD } from '../game/constants';
	import type { RawSymbol, SymbolName } from '../game/types';
	import type { CrewMember } from '../game/typesBookEvent';

	// Motion test (dev only, opened with ?bench in the link): plays each thing the crew does on
	// its own, on a set board, without a round from the game server. The crew layer receives the
	// same events a round sends it, in the same order.
	const context = getContext();
	const emit = context.eventEmitter;

	// rows as the books count them: 1 is the top row of the board
	const board = (crew: [number, number, SymbolName][] = []) => {
		const symbols: RawSymbol[][] = INITIAL_BOARD.map((reel) => reel.map((s) => ({ ...s })));
		crew.forEach(([reel, row, name]) => (symbols[reel][row] = { name }));
		return symbols;
	};
	const member = (
		crew: CrewMember['crew'],
		reel: number,
		row: number,
		multiplier: number,
	): CrewMember => ({ crew, cell: { reel, row }, multiplier, sticky: true });
	const cell = (reel: number, row: number) => ({ reel, row });
	const banner = (text: string) => emit.broadcast({ type: 'bannerShow', text });

	const stage = async (crew: CrewMember[], symbols = board()) => {
		emit.broadcast({ type: 'winLineHide' });
		emit.broadcast({ type: 'crewClear' });
		emit.broadcast({ type: 'boardSettle', board: symbols });
		emit.broadcast({ type: 'crewSet', crew });
		await wait(500);
	};

	const scenes: Record<string, () => Promise<void>> = {
		sticky: async () => {
			await stage([]);
			await emit.broadcastAsync({
				type: 'crewArrive',
				crew: [member('WC', 1, 1, 5), member('WC', 1, 2, 2), member('WC', 1, 3, 5)],
			});
		},
		drive: async () => {
			await stage([member('WD', 3, 2, 2), member('WD', 1, 4, 2), member('WC', 2, 3, 3)]);
			banner('DRIVERS DRIVE');
			await emit.broadcastAsync({
				type: 'crewDrive',
				moves: [
					{ from: cell(3, 2), to: cell(2, 2) },
					{ from: cell(1, 4), to: cell(0, 4) },
				],
			});
		},
		getaway: async () => {
			await stage([member('WD', 0, 2, 2), member('WC', 2, 1, 3), member('WC', 3, 4, 10)]);
			banner('DRIVERS DRIVE');
			await emit.broadcastAsync({ type: 'crewDrive', moves: [{ from: cell(0, 2), to: null }] });
			banner('GETAWAY: SAFECRACKERS CLIMB');
			await emit.broadcastAsync({
				type: 'crewGetaway',
				changes: [
					{ cell: cell(2, 1), multiplier: 5 },
					{ cell: cell(3, 4), multiplier: 20 },
				],
			});
		},
		climb: async () => {
			await stage([member('WC', 1, 2, 1), member('WC', 3, 3, 8)]);
			banner('SAFECRACKERS CLIMB');
			await emit.broadcastAsync({
				type: 'crewClimb',
				changes: [
					{ cell: cell(1, 2), multiplier: 2 },
					{ cell: cell(3, 3), multiplier: 10 },
				],
			});
			await wait(500);
			// four steps at once, as two Drivers leaving together give
			banner('SAFECRACKERS CLIMB');
			await emit.broadcastAsync({
				type: 'crewClimb',
				changes: [{ cell: cell(1, 2), multiplier: 6 }],
			});
		},
		muscle: async () => {
			await stage([member('WC', 2, 1, 5)], board([[2, 3, 'WM'], [2, 5, 'S']])); // prettier-ignore
			emit.broadcast({ type: 'crewLand' });
			banner('MUSCLE FILLS THE REEL');
			await emit.broadcastAsync({ type: 'crewExpand', reels: [2] });
		},
		hack: async () => {
			await stage([member('WC', 1, 4, 20), member('WC', 2, 1, 3)], board([[3, 2, 'WH']]));
			emit.broadcast({ type: 'crewLand' });
			banner('HACKER COPIES ×20');
			await emit.broadcastAsync({ type: 'crewHack', changes: [{ cell: cell(3, 2), multiplier: 20 }] }); // prettier-ignore
		},
		// one free spin of The Job with everything in it, in the order a round plays it
		all: async () => {
			const symbols = board([[4, 2, 'WM'], [3, 5, 'WH']]); // prettier-ignore
			await stage([member('WD', 0, 3, 2), member('WD', 2, 1, 2), member('WC', 1, 2, 3)], symbols);
			banner('DRIVERS DRIVE');
			await emit.broadcastAsync({
				type: 'crewDrive',
				moves: [
					{ from: cell(0, 3), to: null },
					{ from: cell(2, 1), to: cell(1, 1) },
				],
			});
			banner('GETAWAY: SAFECRACKERS CLIMB');
			await emit.broadcastAsync({ type: 'crewGetaway', changes: [{ cell: cell(1, 2), multiplier: 5 }] }); // prettier-ignore
			await wait(150);
			emit.broadcast({ type: 'crewLand' });
			banner('MUSCLE FILLS THE REEL');
			await emit.broadcastAsync({ type: 'crewExpand', reels: [4] });
			banner('HACKER COPIES ×5');
			await emit.broadcastAsync({ type: 'crewHack', changes: [{ cell: cell(3, 5), multiplier: 5 }] }); // prettier-ignore
			await wait(150);
			banner('SAFECRACKERS CLIMB');
			await emit.broadcastAsync({ type: 'crewClimb', changes: [{ cell: cell(1, 2), multiplier: 6 }] }); // prettier-ignore
		},
	};

	let playing = $state('');
	const play = async (name: string) => {
		if (playing) return;
		playing = name;
		await scenes[name]();
		playing = '';
	};

	// for the frame tools: window.__bench('drive') plays a scene and resolves when it ends
	(window as unknown as { __bench: typeof play }).__bench = play;
</script>

<div class="bench">
	{#each Object.keys(scenes) as name}
		<button class:on={playing === name} onclick={() => play(name)}>{name}</button>
	{/each}
</div>

<style>
	.bench {
		position: fixed;
		top: 44px;
		left: 0;
		right: 0;
		z-index: 50;
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		padding: 6px 8px;
		justify-content: center;
	}
	button {
		font:
			700 13px system-ui,
			sans-serif;
		text-transform: uppercase;
		padding: 8px 10px;
		border: 0;
		border-radius: 2px;
		background: #2a2d34;
		color: #f3f4f6;
	}
	button.on {
		background: #f3f4f6;
		color: #0e1014;
	}
</style>
