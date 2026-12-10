<script lang="ts">
	import type { Snippet } from 'svelte';

	import UiIcon, { type UiIconName } from './UiIcon.svelte';
	import { fitText } from './fitText';

	type Props = {
		// shown as text, or as the accessible name and tooltip when the button only has an icon
		label: string;
		icon?: UiIconName;
		iconRotation?: number;
		onpress: () => void;
		disabled?: boolean;
		// greyed out like a disabled button, but still pressable
		muted?: boolean;
		active?: boolean;
		// an on/off switch: reports aria-pressed="false" when off as well
		toggle?: boolean;
		// icon: square icon button, spin/stop: the one oversized round bet button,
		// feature: square text badge (buy bonus), row: icon and label in a menu list
		kind?: 'icon' | 'spin' | 'stop' | 'feature' | 'row';
		children?: Snippet;
	};

	const {
		label,
		icon,
		iconRotation,
		onpress,
		disabled = false,
		muted = false,
		active = false,
		toggle = false,
		kind = 'icon',
		children,
	}: Props = $props();

	const iconOnly = $derived(!!icon && kind !== 'row');

	// The press feedback lives in the content, never in the button itself: the spin arrow whips one
	// turn the way it points, the buy bonus Kilau dot runs once around its frame.
	let iconEl = $state<HTMLSpanElement>();
	let kilauEl = $state<HTMLSpanElement>();
	const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const playPress = () => {
		if (disabled || muted || reducedMotion()) return;
		if (kind === 'spin') {
			iconEl?.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
				duration: 520,
				easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
			});
		}
		if (kind === 'feature' && kilauEl) {
			// restart the CSS run, which follows the square frame
			kilauEl.classList.remove('run');
			void kilauEl.offsetWidth;
			kilauEl.classList.add('run');
		}
	};

	// While the buy bonus can be pressed and the game is idle, its Kilau dot runs around the frame
	// now and then, a quiet invitation. Never while a round plays (the button is disabled then), so
	// it never competes with the reels.
	const IDLE_RUN_MS = 9000;
	$effect(() => {
		if (kind !== 'feature' || disabled || muted || active) return;
		const timer = setInterval(() => {
			if (document.hidden || reducedMotion() || !kilauEl) return;
			kilauEl.classList.remove('run');
			void kilauEl.offsetWidth;
			kilauEl.classList.add('run');
		}, IDLE_RUN_MS);
		return () => clearInterval(timer);
	});

	const onclick = () => {
		playPress();
		onpress();
	};
</script>

<button
	type="button"
	class="ui-button {kind}"
	class:muted
	class:active
	aria-label={iconOnly ? label : undefined}
	title={iconOnly && kind !== 'spin' && kind !== 'stop' ? label : undefined}
	aria-pressed={toggle ? active : active || undefined}
	{disabled}
	{onclick}
>
	{#if kind === 'feature'}
		<span
			class="ui-button-kilau"
			bind:this={kilauEl}
			aria-hidden="true"
			onanimationend={() => kilauEl?.classList.remove('run')}
		></span>
	{/if}
	{#if icon}
		<span class="ui-button-icon" bind:this={iconEl}>
			<UiIcon name={icon} rotation={iconRotation} />
		</span>
	{/if}
	{#if kind === 'feature'}
		<!-- the badge is a fixed square: a long word or a third line shrinks the text (fitText) -->
		<span class="ui-button-label" use:fitText={{ height: true }}>{label}</span>
	{:else if !iconOnly}
		<span class="ui-button-label">{label}</span>
	{/if}
	{@render children?.()}
</button>

<!--
	Sizes and the icon button background come from the layout (--ui-button-size,
	--ui-button-size-large, --ui-button-bg, --ui-feature-*, --ui-row-height), so one button looks
	right in the dock, floating over the game, or in the menu.
-->
<style lang="scss">
	/*
		Corners: square unless a game sets --ui-radius (and --ui-radius-large for sheets, cards and
		modals) on the HUD or :root. Nothing else changes with it; true circles stay circles.
	*/
	.ui-button {
		--size: var(--ui-button-size);

		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-shrink: 0;
		justify-content: center;
		align-items: center;
		width: var(--size);
		height: var(--size);
		padding: 0;
		border: none;
		border-radius: var(--ui-button-radius, var(--ui-radius, 0));
		background-color: var(--ui-button-bg);
		color: var(--ui-button-color, var(--ui-text));
		font-family: inherit;
		font-size: calc(var(--ui-font-size) * 0.9);
		font-weight: 600;
		line-height: 1.1;
		text-align: center;
		text-transform: uppercase;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;
		transition:
			color 0.15s,
			background-color 0.15s;

		&.active {
			color: var(--ui-button-active-color, var(--ui-accent));
		}

		&.muted,
		&:disabled {
			color: var(--ui-text-disabled);
		}

		&:disabled {
			cursor: not-allowed;
		}

		&.icon {
			isolation: isolate;
			width: var(--ui-button-width, var(--size));
			height: var(--ui-button-height, var(--size));
			padding-left: var(--ui-button-inset-start, 0);
			padding-right: var(--ui-button-inset-end, 0);
			background-color: transparent;

			&::before {
				content: '';
				position: absolute;
				inset: 0;
				z-index: -1;
				box-sizing: border-box;
				border: var(--ui-button-border, none);
				border-radius: inherit;
				background-color: var(--ui-button-bg);
				background-clip: padding-box;
				box-shadow: var(--ui-button-shadow, none);
				transition:
					background-color 0.15s,
					opacity 0.15s;
				-webkit-mask: var(--ui-button-mask, none);
				mask: var(--ui-button-mask, none);
			}

			&.active::before {
				background-color: var(--ui-button-active-bg, var(--ui-button-bg));
			}

			&.muted::before,
			&:disabled::before {
				opacity: 0.45;
			}
		}

		/* a bare icon on the game's art (the layouts without a dock) carries its own dark edge */
		&.icon .ui-button-icon {
			filter: var(--ui-icon-shadow, none);
		}

		/* no scale on press: the icon dips instead */
		&.icon:not(:disabled):not(.muted):active .ui-button-icon {
			transform: translateY(calc(var(--size) * 0.04));
			transition-duration: 0.06s;
		}

		&:focus-visible {
			outline: calc(var(--ui-button-size) / 30) solid var(--ui-text);
			outline-offset: calc(var(--ui-button-size) / 30);
		}

		@media (hover: hover) {
			&:not(.icon):not(.spin):not(.stop):not(:disabled):not(.muted):hover,
			&.icon:not(.active):not(:disabled):not(.muted):hover::before {
				background-color: var(--ui-button-hover-bg, var(--ui-button-bg));
			}

			&.icon.active:not(:disabled):not(.muted):hover::before {
				background-color: var(
					--ui-button-active-hover-bg,
					var(--ui-button-active-bg, var(--ui-button-hover-bg, var(--ui-button-bg)))
				);
			}
		}
	}

	/*
		The primary action: a high-contrast white circle with a crisp dark outline and violet icon
		(matching the Paperclip reference with Kilara's brand violet). The outer button paints the
		solid dark ring and ::before paints the inset white disc, so white never bleeds through the
		anti-aliased outer edge under scale transforms.
	*/
	.spin,
	.stop {
		--size: var(--ui-button-size-large);
		--ui-icon-scale: 0.62;
		--ui-button-hover-bg: var(--ui-spin-hover-bg, #f3f1ff);
		--ring: var(--ui-outline, #0e1014);
		--ring-width: calc(var(--size) * 0.048);
		--ui-icon-dot: var(--ui-accent-deep, #6b4eff);

		isolation: isolate;
		border-radius: 50%;
		background-color: var(--ring);
		color: var(--ui-accent-deep, #6b4eff);
		box-shadow: var(--ui-shadow);
		transition:
			color 0.2s,
			box-shadow 0.2s;

		&::before {
			content: '';
			position: absolute;
			inset: var(--ring-width);
			z-index: -1;
			border-radius: 50%;
			background-color: var(--ui-spin-bg, #ffffff);
			transition: background-color 0.2s;
		}

		@media (hover: hover) {
			&:not(:disabled):not(.muted):hover::before {
				background-color: var(--ui-button-hover-bg);
			}
		}

		&.muted,
		&:disabled {
			--ui-icon-dot: currentColor;

			color: rgba(107, 78, 255, 0.35);

			&::before {
				background-color: #e4e6eb;
			}
		}
	}

	/*
		Spin: the arrow leans a little into its turn on hover, winds back while held, and whips one
		full turn on release (playPress). The Kilau dot sits at the centre, so it never moves.
	*/
	.spin {
		/* large, bold spin arrow filling the white circle cleanly inside the dark outline */
		--ui-icon-scale: 0.78;

		.ui-button-icon {
			transition: transform 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
		}

		@media (hover: hover) {
			&:not(:disabled):not(.muted):hover .ui-button-icon {
				transform: rotate(30deg);
			}
		}

		&:not(:disabled):not(.muted):active .ui-button-icon {
			transform: rotate(-20deg);
			transition-duration: 0.12s;
			transition-timing-function: ease-out;
		}
	}

	/*
		Buy bonus: a square badge filled with a violet a step deeper than the brand accent, so it is
		the one coloured control in the HUD, with a white extra-bold label and the Kilau dot from the
		Kilara wordmark in white. Its state changes are quiet so
		they never pull the eye from the reels: disabled keeps the violet but sinks it toward Malam
		(dusk, not grey), and hover only lifts it a little; both fade rather than snap. The dot sits
		near the top edge, out of the text flow, so the two-line label keeps the whole centre. Smaller
		than the spin button, which stays the one primary action and the only round one. Like the
		spin it wears a ring drawn inside the square, in a second violet: a deep, saturated one, so
		the badge has a firm edge on any art and stands out, without the black frame of a gold disc.
		It is thicker for its size than the spin's (0.055), since violet on violet contrasts less
		than Kertas on Malam. The label's box (0.8 of the square) and the dot's track both lie
		inside the ring.
	*/
	.feature {
		--size: var(--ui-feature-size);
		/*
			A deeper violet than the brand accent, so a white label reads firmly on it (4.6:1); the
			pale accent with a dark label looked like a placeholder. Hover lifts it one step.
		*/
		--fill: var(--ui-feature-bg, #6b4eff);
		--ui-button-hover-bg: var(--ui-feature-hover-bg, #7c63ff);
		--kilau: var(--ui-feature-text, #ffffff);
		/* the dusk state: the same violet sunk toward Malam, text a step lighter than the fill */
		--ui-feature-dim-bg: color-mix(in srgb, var(--fill) 32%, #0e1014);
		--ui-feature-dim-text: color-mix(in srgb, var(--ui-accent) 62%, #0e1014);
		--ring: var(--ui-outline, #0e1014);
		--outer-ring: #ffffff;

		/* the label's size as a share of the badge */
		--label-size: 0.19;

		border-radius: calc(var(--ui-radius, 12px) * 1.15);
		background-color: var(--fill);
		box-shadow:
			inset 0 0 0 calc(var(--size) * 0.055) var(--ring),
			0 0 0 calc(var(--size) * 0.022) var(--outer-ring),
			var(--ui-shadow);
		color: var(--ui-feature-text, #ffffff);
		transition:
			color 0.4s ease,
			background-color 0.4s ease,
			box-shadow 0.4s ease;

		@media (hover: hover) {
			&:not(:disabled):not(.muted):hover {
				transition-duration: 0.2s;
			}
		}
		font-size: calc(var(--size) * var(--label-size));
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: 0;

		/*
			A fixed box, two full-size lines tall, under the Kilau dot: the label shrinks to fit it
			(fitText sets --ui-fit) so every language stays inside the square.
		*/
		.ui-button-label {
			box-sizing: border-box;
			display: block;
			width: calc(var(--size) * 0.8);
			max-height: calc(var(--size) * var(--label-size) * 1.25 * 2);
			margin-top: calc(var(--size) * 0.06);
			font-size: calc(var(--size) * var(--label-size) * var(--ui-fit, 1));
			overflow-wrap: normal;
			/* lines break between words only, also in Korean and Japanese (ja carries a zero-width space) */
			word-break: keep-all;
			text-wrap: balance;
			transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
		}

		/* held: the label sinks a touch instead of the button shrinking */
		&:not(:disabled):not(.muted):active .ui-button-label {
			transform: translateY(calc(var(--size) * 0.035));
			transition-duration: 0.08s;
			transition-timing-function: ease-out;
		}

		&.active {
			--ui-button-hover-bg: var(--ui-activate);
			--kilau: var(--ui-activate-contrast);
			--ring: #2f7fe6;

			background-color: var(--ui-activate);
			color: var(--ui-activate-contrast);
		}

		&.muted,
		&:disabled {
			--kilau: var(--ui-feature-dim-text);
			--ring: var(--ui-outline, #0e1014);
			--outer-ring: rgba(255, 255, 255, 0.35);

			background-color: var(--ui-feature-dim-bg);
			color: var(--ui-feature-dim-text);
		}

		/*
			A mode is on and a round is playing: the badge keeps the activate colour, sunk toward
			Malam like the violet one, so it still reads as the mode's switch and not as buy bonus.
		*/
		&.active.muted,
		&.active:disabled {
			--kilau: color-mix(in srgb, var(--ui-activate) 78%, #0e1014);
			--ring: color-mix(in srgb, #2f7fe6 45%, #0e1014);

			background-color: color-mix(in srgb, var(--ui-activate) 34%, #0e1014);
			color: color-mix(in srgb, var(--ui-activate) 78%, #0e1014);
		}

		/* hover: the Kilau dot runs once around the frame */
		@media (hover: hover) {
			&:not(:disabled):not(.muted):hover .ui-button-kilau {
				animation: kilau-frame 0.9s;
			}
		}
	}

	/* a true circle, so it keeps its radius; it rests at the top centre, inside the frame */
	.ui-button-kilau {
		/* from the button centre to the middle of the dot's track */
		--track: calc(var(--size) * 0.3425);

		position: absolute;
		top: calc(var(--size) * 0.115);
		left: calc(50% - var(--size) * 0.0425);
		width: calc(var(--size) * 0.085);
		height: calc(var(--size) * 0.085);
		border-radius: 50%;
		background-color: var(--kilau);
		pointer-events: none;
		transition: background-color 0.4s ease;

		&:global(.run) {
			animation: kilau-frame 0.9s;
		}
	}

	/*
		Clockwise along the inside of the square frame, back to the top centre. The stops sit at
		equal distances along the path (half a side, then whole sides), so the speed stays even;
		the run eases in on the first stretch and out on the last.
	*/
	@keyframes kilau-frame {
		0% {
			translate: 0 0;
			animation-timing-function: ease-in;
		}
		12.5% {
			translate: var(--track) 0;
			animation-timing-function: linear;
		}
		37.5% {
			translate: var(--track) calc(var(--track) * 2);
			animation-timing-function: linear;
		}
		62.5% {
			translate: calc(var(--track) * -1) calc(var(--track) * 2);
			animation-timing-function: linear;
		}
		87.5% {
			translate: calc(var(--track) * -1) 0;
			animation-timing-function: ease-out;
		}
		100% {
			translate: 0 0;
		}
	}

	.row {
		justify-content: flex-start;
		gap: 0.75em;
		width: 100%;
		height: var(--ui-row-height);
		padding: 0 0.75em;
		background-color: transparent;
		font-size: calc(var(--ui-font-size) * 0.72);
		letter-spacing: 0.04em;
		text-align: left;

		&.active {
			color: var(--ui-text);
		}

		.ui-button-icon {
			font-size: 1.35em;
			color: var(--ui-text-muted);
		}
	}

	.ui-button-label {
		max-width: 100%;
	}

	.ui-button-icon {
		/* the Kilara glyphs keep an 8/96 margin, so they need a larger share than Phosphor did */
		/* a box of its own, so the press and hover motions can transform it */
		display: block;
		font-size: calc(var(--size) * var(--ui-icon-scale, 0.56));
		transition: transform 0.2s ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.ui-button .ui-button-icon,
		.ui-button .ui-button-label {
			transform: none !important;
		}

		.ui-button .ui-button-kilau {
			animation: none !important;
		}
	}
</style>
