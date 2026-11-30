<!--
	A topic of the paytable or the info sheet: a soft card with a small heading, and under it the
	game's own tables, pictures and short lines. A `wide` block takes the sheet's full width where
	the blocks stand two abreast.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title?: string;
		wide?: boolean;
		children: Snippet;
	};

	const props: Props = $props();
</script>

<section class="info-block" class:wide={props.wide}>
	{#if props.title}<h3>{props.title}</h3>{/if}
	{@render props.children()}
</section>

<style lang="scss">
	.info-block {
		display: flex;
		flex-direction: column;
		gap: 0.7em;
		min-width: 0;
		padding: 1em 1.1em 1.1em;
		border-radius: var(--rad-l);
		background-color: rgba(255, 255, 255, 0.045);
		color: #d5d9df;
		line-height: 1.45;
		text-wrap: pretty;
		user-select: text;

		&.wide {
			grid-column: 1 / -1;
		}

		:global(p) {
			margin: 0;
		}

		:global(strong) {
			color: var(--ui-text);
			font-weight: 700;
		}

		/* short lines, one fact each, behind a small mark in the pick colour */
		:global(ul.points) {
			display: flex;
			flex-direction: column;
			gap: 0.45em;
			margin: 0;
			padding: 0;
			list-style: none;
		}

		:global(ul.points li) {
			position: relative;
			padding-left: 1.1em;
		}

		:global(ul.points li::before) {
			content: '';
			position: absolute;
			left: 0.1em;
			top: 0.52em;
			width: 0.38em;
			height: 0.38em;
			border-radius: 50%;
			background-color: #9b87ff;
		}

		:global(ul.points.quiet) {
			color: var(--ui-text-muted);
			font-size: 0.93em;
		}

		:global(ul.points.quiet li::before) {
			background-color: var(--ui-text-disabled);
		}
	}

	h3 {
		margin: 0;
		color: var(--ui-accent);
		font-size: 0.8em;
		font-weight: 700;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
</style>
