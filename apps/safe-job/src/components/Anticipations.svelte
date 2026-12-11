<script lang="ts">
	import { Rectangle } from 'pixi-svelte';
	import { OnMount } from 'components-shared';
	import { SECOND } from 'constants-shared/time';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';
	import { reelView } from '../game/reels.svelte';
	import { SYMBOL_SIZE, BOARD_SIZES, GREY } from '../game/constants';

	// Grey box: a column still to land that could bring the scatter that starts The Job is lit
	// while its symbols float down.
	const context = getContext();
	const hasAnticipation = $derived(reelView.anticipating.some(Boolean));
</script>

{#if hasAnticipation}
	<OnMount
		onmount={() => {
			context.eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_anticipation' });
			context.eventEmitter.broadcast({
				type: 'soundFade',
				name: 'sfx_anticipation',
				from: 0,
				to: 1,
				duration: SECOND,
			});

			return () => {
				context.eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_anticipation' });
			};
		}}
	/>
{/if}

<BoardContainer>
	{#each reelView.anticipating as anticipating, reelIndex (reelIndex)}
		{#if anticipating}
			<Rectangle
				x={reelIndex * SYMBOL_SIZE}
				width={SYMBOL_SIZE}
				height={BOARD_SIZES.height}
				backgroundColor={GREY.text}
				backgroundAlpha={0.12}
				borderColor={GREY.text}
				borderWidth={2}
			/>
		{/if}
	{/each}
</BoardContainer>
