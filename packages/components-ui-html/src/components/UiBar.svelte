<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		children: Snippet;
	};

	const props: Props = $props();
</script>

<!--
	The HUD dock: a floating rounded dark bar centred at the bottom of the stage. The layout sizes
	it with --bar-width, --bar-height, --bar-bottom and --bar-padding. The spin button overlaps the
	dock directly without cutting a notch.
-->
<div class="ui-bar">
	<div class="surface"></div>
	{@render props.children()}
</div>

<style lang="scss">
	.ui-bar {
		/* icon buttons sit flat in the dock and light up subtly on hover */
		--ui-button-bg: transparent;
		--ui-button-hover-bg: var(--ui-field);

		position: absolute;
		left: 50%;
		bottom: var(--bar-bottom);
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 20px;
		width: var(--bar-width);
		height: var(--bar-height);
		padding: 0 var(--bar-padding);
		transform: translateX(-50%);
	}

	.surface {
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: var(--ui-radius, 12px);
		background-color: var(--ui-surface);
		box-shadow: var(--ui-shadow);
		pointer-events: none;
	}
</style>
