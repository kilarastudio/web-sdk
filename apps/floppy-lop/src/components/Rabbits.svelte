<script lang="ts">
	import { getContext } from '../game/context';
	import RabbitView from './RabbitView.svelte';

	// the rabbits on the board, drawn by themselves over their cells (game/rabbits.svelte.ts
	// directs them)
	const context = getContext();
</script>

{#each context.stateGame.rabbits as rabbit (rabbit.id)}
	<RabbitView {rabbit} />
{/each}
