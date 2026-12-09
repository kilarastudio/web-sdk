<script lang="ts">
	import { getContext } from '../game/context';
	import Doubles from './Doubles.svelte';
	import RabbitView from './RabbitView.svelte';

	// the rabbits on the board, drawn by themselves over their cells (game/rabbits.svelte.ts
	// directs them)
	const context = getContext();
</script>

{#each context.stateGame.rabbits as rabbit (rabbit.id)}
	<RabbitView {rabbit} />
{/each}
<!-- Fluffle's x2 on its way from a newcomer to the sleepers' numbers, over every rabbit -->
<Doubles />
