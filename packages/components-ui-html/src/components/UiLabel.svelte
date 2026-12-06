<script lang="ts">
	type Props = {
		label: string;
		value: string;
		// label above the value; otherwise label and value side by side
		stacked?: boolean;
		// roll each character that changes into place instead of swapping it: 1 when the number
		// went up (the new digit rises from below), -1 when it went down, 0 or unset for no roll.
		// For values set in one step (balance, bet); a value that counts up frame by frame must
		// not roll.
		roll?: number;
	};

	const props: Props = $props();

	// an amount's currency sign (before or after the digits) is set smaller than the digits, so
	// the number is what the eye reads; a value without digits is shown whole
	const parts = $derived.by(() => {
		const match = props.value.match(/^([^\d]*?)(-?\d.*\d|\d)([^\d]*)$/);
		if (!match) return { before: '', digits: props.value, after: '' };
		return { before: match[1], digits: match[2], after: match[3] };
	});

	// one box per character, counted from the right so a digit keeps its box when the number
	// grows a place
	const chars = $derived(
		[...parts.digits].map((char, i, all) => ({ char, place: all.length - i })),
	);

	const ROLL_MS = 280;
	const ROLL_STAGGER_MS = 22;

	// the last digit moves first and the change runs leftward, like a counter settling
	// A roll must never cost the amount a digit. A roll the browser did not finish drawing once
	// left the first digit unseen (a balance of 661,00 read as 61,00), so: the digit is only
	// dimmed while it waits and rolls, never hidden; a timer takes every roll off the digit once
	// its time is up, finished or not, which leaves the plain digit; and a new roll replaces the
	// one before it.
	const ROLL_FROM_OPACITY = 0.25;

	const rollIn = (node: HTMLElement, shown: { char: string; place: number }) => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const clear = () => {
			clearTimeout(timer);
			timer = undefined;
			node.getAnimations().forEach((animation) => animation.cancel());
		};

		return {
			update(next: { char: string; place: number }) {
				if (next.char === shown.char) return;
				shown = next;
				clear();
				if (!props.roll || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
				const delay = Math.min(next.place - 1, 8) * ROLL_STAGGER_MS;
				node.animate(
					[
						{ transform: `translateY(${props.roll * 0.45}em)`, opacity: ROLL_FROM_OPACITY },
						{ transform: 'none', opacity: 1 },
					],
					{
						duration: ROLL_MS,
						delay,
						easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
						fill: 'backwards',
					},
				);
				timer = setTimeout(clear, delay + ROLL_MS + 120);
			},
			destroy: clear,
		};
	};
</script>

<!-- the layout aligns stacked labels with --ui-label-align (start, center or end) -->
<div class="ui-label" class:stacked={props.stacked}>
	<span class="name">{props.label}</span>
	<span class="value"
		>{#if parts.before.trim()}<span class="sign before">{parts.before}</span
			>{:else}{parts.before}{/if}{#if props.roll === undefined}{parts.digits}{:else}{#each chars as item (item.place)}<span
					class="char"
					use:rollIn={item}>{item.char}</span
				>{/each}{/if}{#if parts.after.trim()}<span class="sign">{parts.after}</span
			>{:else}{parts.after}{/if}</span
	>
</div>

<style lang="scss">
	.ui-label {
		display: flex;
		align-items: baseline;
		gap: 0.4em;
		color: var(--ui-text);
		/* --ui-fit: a fitText parent shrinks the label to fit its slot */
		font-size: calc(var(--ui-font-size) * var(--ui-fit, 1));
		line-height: 1.15;
		white-space: nowrap;
		text-shadow: var(--ui-label-shadow, none);

		&.stacked {
			flex-direction: column;
			align-items: var(--ui-label-align, center);
			gap: 0.14em;
		}
	}

	.name {
		color: var(--ui-label-name-color, var(--ui-text-muted));
		/* small, light and widely spaced: a caption, clearly below the number in rank */
		font-size: 0.46em;
		font-weight: 500;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.value {
		color: var(--ui-label-value-color, var(--ui-text));
		font-size: 1.06em;
		font-weight: 600;
		letter-spacing: -0.01em;
		font-variant-numeric: tabular-nums;
	}

	/* a box of its own, so a changed character can roll in */
	.char {
		display: inline-block;
		white-space: pre;
	}

	.sign {
		font-size: 0.7em;
		font-weight: 500;
		letter-spacing: 0;
		opacity: 0.8;
	}

	/* a sign before the digits keeps a hair of room; one after them brings its own space */
	.sign.before {
		margin-right: 0.08em;
	}
</style>
