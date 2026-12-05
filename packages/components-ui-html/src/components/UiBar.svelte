<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		// cut a round notch that cradles the spin button sitting in it
		notch?: boolean;
		// the notch's centre across the dock (CSS length); the middle by default
		notchX?: string;
		children: Snippet;
	};

	const props: Props = $props();
</script>

<!--
	The HUD dock: a floating square-cornered bar centred at the bottom of the stage. The layout
	sizes it with --bar-width, --bar-height, --bar-bottom and --bar-padding (the inset round its
	contents: as wide as the space above and below a button in it).
-->
<div class="ui-bar" class:notch={props.notch} style:--notch-x={props.notchX}>
	<div class="shadow"></div>
	<div class="glass"></div>
	{@render props.children()}
</div>

<style lang="scss">
	.ui-bar {
		/* icon buttons sit flat in the dock and light up on hover */
		--ui-button-bg: transparent;
		--ui-button-hover-bg: var(--ui-field);

		/* the spin button's radius plus a 12px gap; on the bar so its contents can lay out round it */
		--notch-radius: calc(var(--ui-button-size-large) / 2 + 12px);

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

	/*
		The fill and its shadow are two layers behind the buttons, so the notch only cuts the
		background. They cannot be one: a filter or shadow mask on an element or its parent stops
		a backdrop-filter inside it from seeing the game behind.
	*/
	.ui-bar {
		/* the cut for the spin: open inside the circle */
		--notch-cut: radial-gradient(
			circle at var(--notch-x, 50%) 50%,
			transparent var(--notch-radius),
			#000 calc(var(--notch-radius) + 1px)
		);
		/* the same circle the other way round: closed inside it, nothing when there is no notch */
		--notch-hole: linear-gradient(transparent, transparent);
	}

	.notch {
		--notch-hole: radial-gradient(
			circle at var(--notch-x, 50%) 50%,
			#000 var(--notch-radius),
			transparent calc(var(--notch-radius) + 1px)
		);
	}

	.glass {
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: var(--ui-radius, 0);
		background-color: var(--ui-surface);
	}

	@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
		.glass {
			background-color: var(--ui-surface-glass);
			-webkit-backdrop-filter: var(--ui-glass-filter);
			backdrop-filter: var(--ui-glass-filter);
		}
	}

	.notch .glass {
		-webkit-mask: var(--notch-cut);
		mask: var(--notch-cut);
	}

	/*
		The shadow is a box-shadow, which is never painted under its own box: nothing of this layer
		sits under the clear glass, and nothing has to be cut to the dock's edge. (Cutting a filled
		shape out with a mask did both wrong: mask tiles round to whole pixels, so at fractional
		stage scales the cut either left a light gap under the dock or a dark line inside it.)
		The layer reaches --shadow-reach past the dock so the wide shadow is not clipped, and only
		the notch's circle is masked away, laid on the dock's own box inside the layer.
	*/
	.shadow {
		--shadow-reach: 64px;
		--dock-box: calc(100% - var(--shadow-reach) * 2) calc(100% - var(--shadow-reach) * 2);

		position: absolute;
		inset: calc(var(--shadow-reach) * -1);
		z-index: -2;
		pointer-events: none;
		-webkit-mask:
			var(--notch-hole) var(--shadow-reach) var(--shadow-reach) / var(--dock-box) no-repeat,
			linear-gradient(#000, #000);
		-webkit-mask-composite: xor;
		mask:
			var(--notch-hole) var(--shadow-reach) var(--shadow-reach) / var(--dock-box) no-repeat,
			linear-gradient(#000, #000);
		mask-composite: exclude;

		&::before,
		&::after {
			content: '';
			position: absolute;
			inset: var(--shadow-reach);
			box-sizing: border-box;
			border-radius: var(--ui-radius, 0);
		}

		&::before {
			box-shadow: var(--ui-shadow);
		}

		/*
			A thin band of glass-dark under the glass's edge. At a fractional stage scale the
			glass covers its edge pixel only in part, and what shows through there would be the
			bright art (a light line between dock and shadow) or, with a black fill, a dark line.
			Malam at about the glass's own darkness makes that pixel read as glass.
		*/
		&::after {
			border: 2px solid var(--ui-glass-edge);
		}
	}
</style>
