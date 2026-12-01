<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade } from 'svelte/transition';

	import { stateI18nDerived } from 'state-shared';
	import { bookEventAmountToCountUpCurrencyString } from 'utils-shared/amount';
	import { fitText } from 'components-ui-html/src/components/fitText';

	import type { ShownWin } from '../game/stateGame.svelte';

	// The show of a very large win (a hundred times the round's cost or more, and every mode's top
	// win): the whole screen goes to deep water with the sun coming down through it, the game's
	// anchor is hauled up on its chain behind the title, pearls rise past, and the amount runs up
	// in the win colour. It is made of the game's own things (chain, anchor, pearls, light in
	// water): no coins, no sparks. A press ends the count, and a second one leaves; left alone it
	// leaves by itself (ResultCard.svelte keeps the time).
	type Props = {
		win: ShownWin;
		title: string;
		// the amount stands: the show waits for a press
		held: boolean;
		onpress: () => void;
		// the line of what was hit
		children: Snippet;
	};

	const props: Props = $props();
	const t = stateI18nDerived.translate;

	// pearls that rise past, each with its own place, size, speed and start: fixed, not random, so
	// the show is the same every time
	const PEARLS = Array.from({ length: 22 }, (_, i) => ({
		left: (i * 37 + 11) % 100,
		size: 2.2 + ((i * 7) % 5) * 0.75,
		time: 3.2 + ((i * 5) % 7) * 0.45,
		delay: ((i * 13) % 20) * 0.16,
		sway: ((i * 11) % 9) - 4,
	}));
	const letters = $derived([...props.title]);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class="show"
	class:held={props.held}
	class:top={props.win.max}
	data-test="win-show"
	style:--chain="url('./assets/ui/chain.webp')"
	role="status"
	aria-live="assertive"
	onpointerdown={props.onpress}
	transition:fade={{ duration: 260 }}
>
	<div class="water"></div>
	<div class="rays"></div>

	<!-- the sea floor of the game's own scene, dark against the light: kelp at the sides, coral low -->
	<div class="floor" aria-hidden="true">
		<img class="kelp left" src="./assets/scene/kelp-tall.webp" alt="" draggable="false" />
		<img class="kelp right" src="./assets/scene/kelp-slim.webp" alt="" draggable="false" />
		<img class="coral left" src="./assets/scene/coral-pink.webp" alt="" draggable="false" />
		<img class="coral right" src="./assets/scene/coral-orange.webp" alt="" draggable="false" />
	</div>

	<div class="pearls" aria-hidden="true">
		{#each PEARLS as pearl}
			<i
				style:left="{pearl.left}%"
				style:--size="{pearl.size}em"
				style:--time="{pearl.time}s"
				style:--delay="{pearl.delay}s"
				style:--sway="{pearl.sway}em"
			></i>
		{/each}
	</div>

	<div class="haul" aria-hidden="true">
		<span class="links"></span>
		<img src="./assets/ui/anchor.webp" alt="" draggable="false" />
	</div>

	<div class="words" use:fitText={{ items: '.title, .amount, .line', smallest: 0.25 }}>
		<div class="title" aria-label={props.title}>
			{#each letters as letter, i}
				<span style:--i={i} aria-hidden="true">{letter === ' ' ? ' ' : letter}</span>
			{/each}
		</div>
		<div class="amount" data-test="win-show-amount">
			{bookEventAmountToCountUpCurrencyString(props.win.shown, props.win.amount)}
		</div>
		<div class="line">{@render props.children()}</div>
	</div>

	<div class="continue" class:on={props.held}>{t('PRESS TO CONTINUE')}</div>
</div>

<style lang="scss">
	.show {
		/* one unit for the whole show, from the screen's shorter side */
		--s: clamp(3px, 1.2vmin, 14px);

		position: fixed;
		z-index: 40;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		color: #fff;
		font-size: var(--s);
		cursor: pointer;
		user-select: none;
		touch-action: manipulation;
	}

	/* deep water, lit gold from above */
	.water {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(90% 70% at 50% 0%, rgba(255, 214, 110, 0.5), transparent 70%),
			radial-gradient(120% 100% at 50% 100%, rgba(1, 8, 20, 0.96), rgba(4, 30, 58, 0.9) 70%),
			#04203c;
	}

	/* the sun through the surface: shafts fanning down from over the screen, leaning slowly */
	.rays {
		position: absolute;
		inset: -30% -40% 0;
		background: repeating-conic-gradient(
			from 150deg at 50% 0%,
			rgba(255, 226, 150, 0) 0deg,
			rgba(255, 226, 150, 0.22) 3deg,
			rgba(255, 226, 150, 0) 7deg,
			rgba(255, 226, 150, 0) 11deg
		);
		mask-image: linear-gradient(to bottom, #000 10%, transparent 88%);
		transform-origin: 50% 0;
		animation: lean 7s ease-in-out infinite alternate;
	}

	@keyframes lean {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}

	/* pearls rising past: a body, a shaded rim low on the right, a patch of light */
	.floor {
		position: absolute;
		inset: 0;
		pointer-events: none;

		img {
			position: absolute;
			bottom: -2em;
			height: auto;
			transform-origin: 50% 100%;
			/* in the deep, lit only from above */
			filter: brightness(0.55) saturate(0.85);
		}

		.kelp {
			width: 26em;
			animation: sway 4.6s ease-in-out infinite alternate;

			&.left {
				left: -5em;
			}

			&.right {
				right: -4em;
				width: 20em;
				animation-duration: 5.4s;
				animation-direction: alternate-reverse;
			}
		}

		.coral {
			width: 17em;
			filter: brightness(0.7);

			&.left {
				left: 16%;
			}

			&.right {
				right: 15%;
			}
		}
	}

	@keyframes sway {
		from {
			transform: rotate(-3deg) skewX(-2deg);
		}
		to {
			transform: rotate(3deg) skewX(2deg);
		}
	}

	.pearls {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.pearls i {
		position: absolute;
		bottom: -8em;
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		background:
			radial-gradient(circle at 32% 28%, #fff 0 14%, transparent 15%),
			radial-gradient(circle at 44% 42%, #f6f1ea 0 62%, #c9c2e0 63%);
		opacity: 0;
		animation: rise var(--time) var(--delay) cubic-bezier(0.3, 0.1, 0.5, 1) infinite;
	}

	@keyframes rise {
		0% {
			transform: translate(0, 0);
			opacity: 0;
		}
		10% {
			opacity: 0.95;
		}
		85% {
			opacity: 0.9;
		}
		100% {
			transform: translate(var(--sway), -125vh);
			opacity: 0;
		}
	}

	/* the anchor, hauled up from the deep on its chain until it hangs behind the words */
	.haul {
		position: absolute;
		left: 50%;
		top: 0;
		width: 20em;
		/* the anchor hangs just over the words, which stand in the middle of the screen */
		height: calc(50% - 15em);
		margin-left: -10em;
		animation: haul 1.5s cubic-bezier(0.2, 0.9, 0.25, 1.08) both;

		.links {
			position: absolute;
			left: 50%;
			top: -20em;
			bottom: 17em;
			width: 2.4em;
			margin-left: -1.2em;
			background: var(--chain) center top / 100% auto repeat-y;
			opacity: 0.85;
		}

		img {
			position: absolute;
			left: 0;
			bottom: 0;
			width: 100%;
			height: auto;
			filter: drop-shadow(0 0.6em 1em rgba(0, 0, 0, 0.5));
			transform-origin: 50% 0;
			animation: hang 2.6s 1.5s ease-in-out infinite alternate;
		}
	}

	@keyframes haul {
		from {
			transform: translateY(110vh);
		}
	}

	@keyframes hang {
		from {
			transform: rotate(-2.5deg);
		}
		to {
			transform: rotate(2.5deg);
		}
	}

	.words {
		position: relative;
		display: grid;
		/* one column no wider than the words' box, so a long amount is measured against it and
		   shrinks to fit (fitText) */
		grid-template-columns: minmax(0, 1fr);
		gap: 0.6em;
		/* room at the sides for the amount's swell as it lands */
		width: min(84vw, 150em);
		/* under the anchor */
		margin-top: 12em;
		text-align: center;
	}

	/* the title: heavy letters in the win colour with a dark brass edge under them, landing one
	   after another */
	.title {
		width: 100%;
		color: #ffd75a;
		font-size: calc(13em * var(--ui-fit, 1));
		font-weight: 800;
		letter-spacing: 0.04em;
		line-height: 1.05;
		white-space: nowrap;
		text-shadow:
			0 0.045em 0 #c2850a,
			0 0.09em 0 #7a4d00,
			0 0.16em 0.22em rgba(0, 0, 0, 0.55);

		span {
			display: inline-block;
			animation: letter 0.5s calc(0.25s + var(--i) * 0.06s) cubic-bezier(0.25, 1.5, 0.45, 1) both;
		}
	}

	.top .title {
		color: #fff0b8;
	}

	@keyframes letter {
		from {
			transform: translateY(-0.7em) scale(1.12);
			opacity: 0;
		}
	}

	.amount {
		width: 100%;
		font-size: calc(11em * var(--ui-fit, 1));
		font-weight: 800;
		line-height: 1.1;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		text-shadow:
			0 0.05em 0 rgba(4, 22, 42, 0.9),
			0 0.12em 0.3em rgba(0, 0, 0, 0.6);
		animation: amount-in 0.4s 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}

	/* the amount stands: it swells once as it lands, then breathes */
	.held .amount {
		color: #ffd75a;
		animation:
			land 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both,
			breathe 1.1s 0.45s ease-in-out infinite alternate;
	}

	@keyframes amount-in {
		from {
			transform: translateY(0.3em);
			opacity: 0;
		}
	}

	@keyframes land {
		from {
			transform: scale(1.1);
		}
	}

	@keyframes breathe {
		to {
			transform: scale(1.03);
		}
	}

	.line {
		width: 100%;
		color: #cfe3f5;
		font-size: calc(3em * var(--ui-fit, 1));
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		white-space: nowrap;
		animation: amount-in 0.4s 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}

	.continue {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 7vh;
		color: #cfe3f5;
		font-size: 2.4em;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-align: center;
		/* it may stand over the sea floor's plants */
		text-shadow:
			0 0.08em 0.1em rgba(2, 10, 22, 0.95),
			0 0 0.9em rgba(2, 10, 22, 0.9);
		opacity: 0;
		transition: opacity 0.3s;

		&.on {
			opacity: 1;
			animation: blink 1.2s 0.3s ease-in-out infinite alternate;
		}
	}

	@keyframes blink {
		to {
			opacity: 0.45;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rays,
		.floor img,
		.pearls i,
		.haul,
		.haul img,
		.title span,
		.amount,
		.held .amount,
		.line,
		.continue.on {
			animation: none;
		}

		.pearls {
			display: none;
		}
	}
</style>
