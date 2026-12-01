<script lang="ts">
	import config from '../game/config';
	import { HIT, KILAU, MISS, linked } from '../game/keno';
	import { getContext } from '../game/context';

	// The draw in order: one square per ball the round draws (10; a bonus mode's five
	// draws each fill the row afresh).
	// A hit is green, a lucky ball gold, a miss small and grey; hits that follow each other are
	// joined, and that is the chain.
	const context = getContext();
	const round = $derived(context.stateGame.round);
	const regular = $derived(round?.draws ?? config.levelDraws[context.stateGameDerived.level()]);
	// the extra balls drawn so far stand after the regular draw, set apart
	const draws = $derived(regular + (round?.extraBalls ?? 0));
	const links = $derived(linked(round?.pattern ?? []));
</script>

<div class="pips" data-test="draw-pips" data-drawn={round?.drawn.length ?? 0} aria-hidden="true">
	{#each { length: draws }, index}
		{@const ball = round?.pattern[index]}
		<i
			class:hit={ball === HIT}
			class:kilau={ball === KILAU}
			class:miss={ball === MISS}
			class:link={links[index]}
			class:extra={index >= regular}
			class:first-extra={index === regular}
		></i>
	{/each}
</div>

<style lang="scss">
	.pips {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		height: 1.2em;
		padding: 0 2px;
	}

	i {
		position: relative;
		display: block;

		&::after {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: 0.8em;
			height: 0.8em;
			margin: -0.4em;
			border-radius: calc(var(--rad-s) * 0.5);
			background-color: var(--field);
			transition:
				background-color 0.14s,
				transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
		}

		&.miss::after {
			background-color: var(--faint);
			transform: scale(0.5);
		}

		&.hit::after {
			background-color: var(--hit);
			transform: scale(1.2);
		}

		&.kilau::after {
			background-color: var(--gold);
			transform: scale(1.2);
		}

		/* an extra ball: its square is framed in the win colour, and the first stands apart */
		&.extra::after {
			box-shadow: 0 0 0 2px var(--gold);
			animation: pip-in 0.25s cubic-bezier(0.3, 1.5, 0.5, 1) both;
		}

		&.first-extra {
			margin-left: 0.9em;
		}

		&.link::before {
			content: '';
			position: absolute;
			right: 50%;
			top: 50%;
			width: 100%;
			height: 2px;
			margin-top: -1px;
			background-color: var(--hit);
			transform-origin: right;
			animation: link-in 0.18s ease-out both;
		}
	}

	@keyframes pip-in {
		from {
			scale: 0;
		}
	}

	@keyframes link-in {
		from {
			transform: scaleX(0);
		}
	}
</style>
