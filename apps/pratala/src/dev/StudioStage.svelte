<script lang="ts">
	import { StageShell, type StudioBookEvent } from 'studio-bridge';
	import { stateBet } from 'state-shared';

	import Game from '../components/Game.svelte';
	import { getContext } from '../game/context';
	import { playBookEvent } from '../game/utils';
	import type { BookEvent } from '../game/typesBookEvent';

	// Kilara Studio's stage for Pratala (dev server only, ?studio): the game itself, with the
	// loading and welcome screens left out once the art is in, playing whatever events the studio
	// puts together.
	const context = getContext();
</script>

<StageShell
	game="pratala"
	ready={context.stateApp.loaded}
	onready={() => (context.stateLayout.showLoadingScreen = false)}
	beforePlay={(mode) => {
		if (mode) stateBet.activeBetModeKey = mode;
		stateBet.winBookEventAmount = 0;
	}}
	playEvent={(event: StudioBookEvent, bookEvents: StudioBookEvent[]) =>
		playBookEvent(event as unknown as BookEvent, {
			bookEvents: bookEvents as unknown as BookEvent[],
		})}
>
	<Game />
</StageShell>
