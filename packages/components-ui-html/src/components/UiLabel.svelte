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

	const ROLL_MS = 260;
	const ROLL_STAGGER_MS = 22;
	const ROLL_OFFSET_EM = 0.38;

	// The last digit moves first and the change runs leftward, like a counter settling.
	// Driven on the main thread with `position: relative; top` instead of Web Animations API
	// (`node.animate` on `transform` / `opacity`): WAAPI promotes each changed `inline-block`
	// digit into a dynamic GPU compositor layer inside the scaled `UiStage` over the WebGL
	// canvas, and WebKit/Blink can drop that layer on finish or cancel, leaving individual digits
	// completely blank while still occupying their layout width. Moving `top` alone keeps every
	// digit at full opacity in the parent paint layer, so a digit can never disappear.
	const rollIn = (node: HTMLElement, shown: { char: string; place: number }) => {
		let frame = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const clear = () => {
			if (frame) {
				cancelAnimationFrame(frame);
				frame = 0;
			}
			clearTimeout(timer);
			timer = undefined;
			node.style.top = '';
		};

		return {
			update(next: { char: string; place: number }) {
				if (next.char === shown.char) return;
				shown = next;
				clear();
				if (!props.roll || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

				const direction = props.roll > 0 ? 1 : -1;
				const delay = Math.min(next.place - 1, 8) * ROLL_STAGGER_MS;
				const start = performance.now() + delay;

				node.style.top = `${direction * ROLL_OFFSET_EM}em`;

				const step = (now: number) => {
					const elapsed = now - start;
					if (elapsed <= 0) {
						frame = requestAnimationFrame(step);
						return;
					}
					if (elapsed >= ROLL_MS) {
						clear();
						return;
					}
					const progress = elapsed / ROLL_MS;
					const eased = 1 - (1 - progress) ** 3;
					const offset = direction * ROLL_OFFSET_EM * (1 - eased);
					node.style.top = `${offset.toFixed(4)}em`;
					frame = requestAnimationFrame(step);
				};

				frame = requestAnimationFrame(step);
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
		font-size: var(--ui-font-size);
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
		font-size: 0.56em;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	/* --ui-fit shrinks only the number so BALANCE / WIN / BET captions stay full-size and readable */
	.value {
		color: var(--ui-label-value-color, var(--ui-text));
		font-size: calc(1.16em * var(--ui-fit, 1));
		font-weight: 700;
		letter-spacing: 0.02em;
		font-variant-numeric: tabular-nums;
	}

	/* a box of its own, so a changed character can roll in via `top` without a GPU layer */
	.char {
		position: relative;
		display: inline-block;
		white-space: pre;
	}

	.sign {
		font-size: 0.92em;
		font-weight: 700;
		letter-spacing: 0;
		opacity: 0.95;
	}

	/* a sign before the digits keeps a hair of room; one after them brings its own space */
	.sign.before {
		margin-right: 0.06em;
	}
</style>
