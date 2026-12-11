<script lang="ts" module>
	import type { RawSymbol, Position } from '../game/types';

	export type EmitterEventBoard =
		| { type: 'boardSettle'; board: RawSymbol[][] }
		| { type: 'boardShow' }
		| { type: 'boardHide' }
		| {
				type: 'boardWithAnimateSymbols';
				symbolPositions: Position[];
		  };
</script>

<script lang="ts">
	import { getContext } from '../game/context';
	import { playWin, settleReels, slamSpin } from '../game/reels.svelte';
	import BoardContainer from './BoardContainer.svelte';
	import BoardMask from './BoardMask.svelte';
	import BoardBase from './BoardBase.svelte';

	// The reels (game/reels.svelte.ts): symbols drop in from above and fall out through the bottom
	// edge, cut at the board's edges.
	const context = getContext();

	let show = $state(true);

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => slamSpin(),
		boardSettle: ({ board }) => settleReels(board),
		boardShow: () => (show = true),
		boardHide: () => (show = false),
		boardWithAnimateSymbols: async ({ symbolPositions }) => {
			await Promise.all(symbolPositions.map((position) => playWin(position)));
		},
	});
</script>

{#if show}
	<BoardContainer>
		<BoardMask />
		<BoardBase />
	</BoardContainer>
{/if}
