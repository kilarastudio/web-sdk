<script lang="ts">
	import { Container } from 'pixi-svelte';

	import Symbol from './Symbol.svelte';
	import { reelView, winPlayed } from '../game/reels.svelte';
	import { SYMBOL_SIZE, BOARD_DIMENSIONS } from '../game/constants';

	// What the reels draw now: per column the symbols at rest or dropping in (slots 0 to 4, by
	// row) and the old ones falling out (slots 5 to 9). A symbol keeps its foot where it is as it
	// stretches and gives.
	const ROWS = BOARD_DIMENSIONS.y;
	const FOOT = SYMBOL_SIZE * 0.44;
</script>

{#each reelView.slots as slots, reelIndex (reelIndex)}
	{#each slots as slot, index (index)}
		{#if slot.on}
			<Container
				x={(reelIndex + 0.5) * SYMBOL_SIZE + slot.dx}
				y={slot.y + SYMBOL_SIZE / 2 + (1 - slot.sy) * FOOT}
				rotation={slot.rot}
				scale={{ x: slot.sx, y: slot.sy }}
			>
				<Symbol
					state={index < ROWS ? reelView.states[reelIndex][index] : 'static'}
					rawSymbol={slot.symbol}
					oncomplete={() => winPlayed(reelIndex, index)}
				/>
			</Container>
		{/if}
	{/each}
{/each}
