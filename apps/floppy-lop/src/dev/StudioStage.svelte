<script lang="ts">
	import { StageShell, type StudioBookEvent } from 'studio-bridge';
	import { stateBet } from 'state-shared';
	import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';

	import Game from '../components/Game.svelte';
	import { getContext } from '../game/context';
	import { artLoad } from '../game/art.svelte';
	import { playBookEvent } from '../game/utils';
	import { eventEmitter } from '../game/eventEmitter';
	import { winLevelMap } from '../game/winLevelMap';
	import type { BookEvent } from '../game/typesBookEvent';

	// Kilara Studio's stage for Floppy Lop (dev server only, ?studio): the game itself, with the
	// loading screen left out once the art is in, playing whatever events the studio puts together.
	const context = getContext();

	const WINS: [string, number, keyof typeof winLevelMap][] = [
		['Small', 60, 3],
		['Medium', 345, 5],
		['BIG', 1500, 6],
		['SUPER', 4000, 7],
		['MEGA', 12000, 8],
		['EPIC', 40000, 9],
		['MAX', 5000000, 10],
	];
	const OUTROS: [string, number, keyof typeof winLevelMap][] = [
		['Flop Time small', 450, 5],
		['Flop Time BIG', 1500, 6],
		['Flop Time MEGA', 12000, 8],
	];

	const actions = [
		...WINS.map(([label]) => ({ name: `win:${label}`, label, group: 'Win display' })),
		...OUTROS.map(([label]) => ({ name: `outro:${label}`, label, group: 'Flop Time end' })),
	];

	const onaction = async (name: string) => {
		const [kind, label] = name.split(':');
		const win = (kind === 'win' ? WINS : OUTROS).find(([l]) => l === label);
		if (!win) return;
		const [, amount, level] = win;
		if (kind === 'win') {
			eventEmitter.broadcast({ type: 'winShow' });
			await eventEmitter.broadcastAsync({
				type: 'winUpdate',
				amount,
				bet: BOOK_AMOUNT_MULTIPLIER,
				winLevelData: winLevelMap[level],
				quick: false,
			});
			eventEmitter.broadcast({ type: 'winHide' });
		} else {
			eventEmitter.broadcast({ type: 'freeSpinOutroShow' });
			await eventEmitter.broadcastAsync({
				type: 'freeSpinOutroCountUp',
				amount,
				bet: BOOK_AMOUNT_MULTIPLIER,
				winLevelData: winLevelMap[level],
			});
			eventEmitter.broadcast({ type: 'freeSpinOutroHide' });
		}
	};
</script>

<StageShell
	game="floppy-lop"
	ready={artLoad.ready && context.stateApp.loaded}
	onready={() => (context.stateLayout.showLoadingScreen = false)}
	beforePlay={(mode) => {
		if (mode) stateBet.activeBetModeKey = mode;
		stateBet.winBookEventAmount = 0;
	}}
	playEvent={(event: StudioBookEvent, bookEvents: StudioBookEvent[]) =>
		playBookEvent(event as unknown as BookEvent, {
			bookEvents: bookEvents as unknown as BookEvent[],
		})}
	{actions}
	{onaction}
>
	<Game />
</StageShell>
