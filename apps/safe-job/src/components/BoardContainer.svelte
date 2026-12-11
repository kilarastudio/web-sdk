<script lang="ts">
	import type { Snippet } from 'svelte';

	import { Container } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { crewState } from '../game/crewState.svelte';

	type Props = {
		children: Snippet;
	};

	const props: Props = $props();

	const context = getContext();
</script>

<!-- board units from the first cell's top-left corner, placed in canvas px (game/stateLayout.ts) -->
<Container
	x={context.stateGameDerived.boardLayout().x}
	y={context.stateGameDerived.boardLayout().y +
		crewState.knock * context.stateGameDerived.boardLayout().scale}
	scale={context.stateGameDerived.boardLayout().scale}
>
	{@render props.children()}
</Container>
