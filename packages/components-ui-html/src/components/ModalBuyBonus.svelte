<script lang="ts">
	import { fade } from 'svelte/transition';

	import { zIndex } from 'constants-shared/zIndex';
	import {
		stateBet,
		stateConfig,
		stateI18nDerived,
		stateModal,
		stateMetaDerived,
	} from 'state-shared';
	import type { BetModeData } from 'state-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import './font.css';
	import './tokens.css';
	import UiStepper from './UiStepper.svelte';
	import { fitText } from './fitText';
	import { KILARA_ICONS } from './kilaraIcons';
	import { stateBonus } from '../stateBonus.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { EmitterEventModal } from '../types';

	const { eventEmitter } = getContextEventEmitter<EmitterEventModal>();
	const id = $props.id();

	// the modes that are armed for the next rounds first, then the ones that are bought outright
	const modes = $derived(
		(['activate', 'buy'] as const).flatMap((type) =>
			stateMetaDerived.betModeMetaList().filter((mode) => mode.type === type && !mode.unlisted),
		),
	);

	const cost = (multiplier: number) => stateBet.betAmount * multiplier;
	const affordable = (multiplier: number) =>
		stateBet.betAmount > 0 && cost(multiplier) <= stateBet.balanceAmount;

	// what Stake requires next to every mode: its return and its top prize
	const modeFacts = (mode: BetModeData) =>
		[
			mode.rtp !== undefined && `${i18nDerived.rtp()} ${stateI18nDerived.percent(mode.rtp)}`,
			mode.maxWin !== undefined && `${i18nDerived.maxWin()} ${stateI18nDerived.times(mode.maxWin)}`,
		]
			.filter(Boolean)
			.join(' · ');

	const close = () => (stateModal.modal = null);
	const choose = (mode: string, multiplier: number) => {
		// a mode the balance cannot cover says why instead of opening its confirmation ([222])
		if (!affordable(multiplier)) {
			stateModal.modal = { name: 'error', error: { error: 'ERR_IPB' } };
			return;
		}
		stateBonus.selectedBetModeKey = mode;
		eventEmitter.broadcast({ type: 'buyBonusConfirm' });
		eventEmitter.broadcast({ type: 'soundPressGeneral' });
	};
	const onkeydown = (event: KeyboardEvent) => {
		if (event.key === 'Escape') close();
	};
</script>

<svelte:window onkeydown={stateModal.modal?.name === 'buyBonus' ? onkeydown : undefined} />

<!--
	The game's modes, as a scene of the game rather than a menu: no panel, the game darkened behind
	a row of big cards that drop in one after another, each a mode with its picture, what it does,
	what it costs at the current bet, and its call to action. The bet they are priced from sits
	under them. A card never plays by itself: it opens the confirmation (ModalBuyBonusConfirm).
	Wide screens show the cards in one row, tall ones two by two; everything is sized from the
	screen, so the scene fits without scrolling down to the mini player.
-->
{#if stateModal.modal?.name === 'buyBonus'}
	<div
		class="bonus-scene"
		style:z-index={zIndex.modal}
		style:--count={modes.length}
		role="dialog"
		aria-modal="true"
		aria-labelledby="{id}-title"
		transition:fade={{ duration: 180 }}
	>
		<div class="scrim" role="presentation" onclick={close}></div>

		<header>
			<h2 id="{id}-title">{i18nDerived.buyBonus()}</h2>
			<button
				type="button"
				class="close"
				data-test="close-button"
				aria-label={i18nDerived.close()}
				onclick={close}
			>
				<svg viewBox="0 0 96 96" focusable="false" aria-hidden="true">
					<path d={KILARA_ICONS.close.d} />
				</svg>
			</button>
		</header>

		<!-- every price shrinks to its card, all by the same amount, so the largest bet stays whole -->
		<div class="cards" use:fitText={{ smallest: 0.4, items: '.cost' }}>
			{#each modes as mode, index (mode.mode)}
				<button
					type="button"
					class="card {mode.type}"
					style:--order={index}
					class:unaffordable={!affordable(mode.costMultiplier)}
					onclick={() => choose(mode.mode, mode.costMultiplier)}
				>
					{#if mode.image}
						<img src={mode.image} alt="" draggable="false" />
					{/if}
					<span class="title">{mode.text.title}</span>
					{#if mode.text.description}
						<span class="description">{mode.text.description}</span>
					{/if}
					{#if mode.rtp !== undefined || mode.maxWin !== undefined}
						<span class="facts">{modeFacts(mode)}</span>
					{/if}
					<span class="cost">
						<span class="amount">{numberToCurrencyString(cost(mode.costMultiplier))}</span>
						<span class="times">{stateI18nDerived.times(mode.costMultiplier)}</span>
					</span>
					<span class="action"><span>{mode.text.button}</span></span>
				</button>
			{/each}
		</div>

		<div class="bet">
			<UiStepper
				value={stateBet.betAmount}
				options={stateConfig.betAmountOptions}
				format={numberToCurrencyString}
				onchange={(value) => {
					stateBet.betAmount = value;
					eventEmitter.broadcast({ type: 'soundPressGeneral' });
				}}
			/>
		</div>
	</div>
{/if}

<style lang="scss">
	.bonus-scene {
		/* one unit for the whole scene, taken from the screen: text and gaps are multiples of it */
		--u: clamp(9px, 1.55vmin + 4px, 17px);
		--columns: var(--count);
		--sheet-control: calc(var(--u) * 3);

		position: fixed;
		inset: 0;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		/* centred, and from the top where the scene is taller than the screen */
		justify-content: safe center;
		gap: calc(var(--u) * 1.4);
		padding: calc(var(--u) * 1.2) calc(var(--u) * 1.4)
			calc(var(--u) * 1.4 + env(safe-area-inset-bottom, 0px));
		overflow-y: auto;
		color: var(--ui-text);
		font-family: var(--font-family);
		font-size: var(--u);
		-webkit-tap-highlight-color: transparent;
		touch-action: manipulation;
	}

	/* the game stays in view, darkened: the scene belongs to it */
	.scrim {
		position: fixed;
		inset: 0;
		background: radial-gradient(
			ellipse at 50% 45%,
			var(--ui-scene-scrim-mid, rgba(14, 16, 20, 0.62)),
			var(--ui-scene-scrim-edge, rgba(14, 16, 20, 0.86)) 75%
		);
		cursor: pointer;
	}

	header {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		pointer-events: none;
	}

	h2 {
		margin: 0;
		font-size: 2em;
		font-weight: 800;
		letter-spacing: 0.14em;
		line-height: 1;
		text-shadow: 0 2px 0 rgba(14, 16, 20, 0.7);
		text-transform: uppercase;
	}

	.close {
		position: absolute;
		right: 0;
		top: 50%;
		display: grid;
		place-items: center;
		width: 2.8em;
		height: 2.8em;
		padding: 0;
		border: 3px solid var(--ui-outline, #0e1014);
		border-radius: 50%;
		background-color: #ffffff;
		box-shadow: var(--ui-shadow-contact);
		color: #0e1014;
		cursor: pointer;
		pointer-events: auto;
		transform: translateY(-50%);

		svg {
			width: 40%;
			height: 40%;
			fill: currentColor;
			transition: transform 0.08s ease-out;
		}

		&:active svg {
			transform: translateY(2px);
		}

		&:focus-visible {
			outline: 2px solid var(--ui-text);
			outline-offset: 2px;
		}
	}

	.cards {
		position: relative;
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: calc(var(--u) * 0.9);
		width: min(100%, calc(var(--u) * 17 * var(--columns)));
	}

	/* a mode: its picture large on top, then name, what it does, its cost and its call to action */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5em;
		min-width: 0;
		padding: 1.1em 0.9em 0.9em;
		border: 2px solid rgba(255, 255, 255, 0.12);
		border-radius: var(--ui-radius-large, 14px);
		background-color: var(--ui-surface-raised, rgba(20, 22, 28, 0.95));
		box-shadow: var(--ui-shadow);
		color: inherit;
		font-family: inherit;
		font-size: 1em;
		text-align: center;
		cursor: pointer;
		animation: drop-in 380ms cubic-bezier(0.2, 0.9, 0.3, 1.15) both;
		animation-delay: calc(var(--order) * 70ms);
		transition: background-color 0.15s;

		@media (hover: hover) {
			&:hover:not(.unaffordable) {
				background-color: var(--ui-surface-hover, rgba(30, 32, 37, 0.92));

				.action {
					background-color: var(--ui-primary-hover, #ffffff);
				}
			}
		}

		&:active:not(.unaffordable) .action span {
			transform: translateY(2px);
		}

		&:focus-visible {
			outline: 2px solid var(--ui-text);
			outline-offset: 3px;
		}

		&.unaffordable {
			cursor: not-allowed;

			img {
				filter: grayscale(1);
				opacity: 0.45;
			}

			.cost,
			.title {
				color: var(--ui-text-muted);
			}

			.action {
				background-color: var(--ui-field);
				color: var(--ui-text-disabled);
			}
		}
	}

	img {
		width: min(62%, 8.5em);
		aspect-ratio: 1;
		object-fit: contain;
		/* the games' mode pictures are pixel art, scaled without smoothing; a game with painted
		   pictures sets --ui-bonus-image-rendering to auto */
		image-rendering: var(--ui-bonus-image-rendering, pixelated);
	}

	/* a game with long mode names sets --ui-bonus-title-scale (below 1) so they keep to one line */
	.title {
		font-size: calc(1.5em * var(--ui-bonus-title-scale, 1));
		font-weight: 800;
		letter-spacing: 0.1em;
		line-height: 1.1;
		text-transform: uppercase;
	}

	.description {
		flex: 1 1 auto;
		color: #c4c9d1;
		font-size: 0.92em;
		line-height: 1.35;
		text-wrap: balance;
		white-space: pre-line;
	}

	/* one line where it fits; a longer translation (Turkish MAKSİMUM KAZANÇ) takes a second */
	.facts {
		color: var(--ui-text-muted);
		font-size: 0.72em;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-wrap: balance;
	}

	/*
		The price takes the card's whole width and shrinks to it (fitText), the multiplier under it.
		Text that is too wide for its line starts at the line's start, so an overflow always shows
		in scrollWidth, which fitText measures.
	*/
	.cost {
		align-self: stretch;
		min-width: 0;
		margin-top: 0.2em;
		overflow: hidden;
		color: var(--ui-accent);
		font-size: calc(1em * var(--ui-fit, 1));
		line-height: 1.15;
		text-align: center;
		white-space: nowrap;
	}

	.amount {
		display: block;
		font-size: 1.45em;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.times {
		display: block;
		color: var(--ui-text-muted);
		font-size: 0.85em;
		font-weight: 600;
	}

	.action {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		align-self: stretch;
		height: 2.8em;
		border: 3px solid var(--ui-outline, #0e1014);
		border-radius: var(--ui-radius, 10px);
		background-color: var(--ui-primary, var(--ui-text));
		color: var(--ui-primary-ink, #0e1014);
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		transition: background-color 0.15s;

		span {
			transition: transform 0.08s ease-out;
		}
	}

	.card.buy {
		--kind: var(--ui-accent);
		--kind-btn: var(--ui-accent-deep, #6b4eff);
		--kind-hover: #7c63ff;
		--kind-ink: #ffffff;
	}

	.card.activate {
		--kind: var(--ui-activate);
		--kind-btn: var(--ui-activate);
		--kind-hover: var(--ui-activate-hover, #9ccbff);
		--kind-ink: #0e1014;
	}

	.card:not(.unaffordable) {
		.cost {
			color: var(--kind);
		}

		.action {
			background-color: var(--kind-btn);
			color: var(--kind-ink);
		}

		@media (hover: hover) {
			&:hover .action {
				background-color: var(--kind-hover);
			}
		}
	}

	.bet {
		position: relative;
		width: min(100%, calc(var(--u) * 20));
	}

	@keyframes drop-in {
		from {
			opacity: 0;
			transform: translateY(-1.6em) scale(0.94);
		}
	}

	/*
		Taller than wide: one card per row, the picture on the left, what the mode does in the middle
		and its price and call to action on the right, so every mode fits on a phone without scrolling.
	*/
	@media (max-aspect-ratio: 1/1) {
		.bonus-scene {
			--u: clamp(9px, min(3.1vw, 1.45vh) + 2px, 18px);
			--columns: 1;
		}

		/* every card as tall as the tallest, so the rows line up */
		.cards {
			grid-auto-rows: 1fr;
			width: min(100%, calc(var(--u) * 34));
		}

		.card {
			display: grid;
			/* the name as wide as it is, the price in the rest of its row, shrunk to it; a name too
			   long for the card beside its picture wraps instead of pushing the card off the screen */
			grid-template-columns: auto minmax(0, max-content) minmax(0, 1fr) 8em;
			grid-template-areas:
				'img title cost cost'
				'img description description action'
				'img facts facts action';
			align-items: center;
			column-gap: 0.9em;
			row-gap: 0.25em;
			padding: 0.7em 0.8em;
			text-align: left;
		}

		img {
			grid-area: img;
			width: 5.2em;
		}

		/* The name and the price share a row. Where a very long price has shrunk, the name gives
		   up a little of its size too (at most a fifth), so a one-line name and a ten-digit price
		   both stay whole on a tall phone. */
		.title {
			grid-area: title;
			font-size: calc(
				1.3em * var(--ui-bonus-title-scale, 1) * (0.6 + 0.4 * max(var(--ui-fit, 1), 0.5))
			);
			/* scaled down to keep to one line: then it does, and the price shrinks beside it */
			white-space: var(--ui-bonus-title-wrap, normal);
		}

		.description {
			grid-area: description;
			align-self: start;
			text-wrap: pretty;
		}

		.facts {
			grid-area: facts;
			align-self: start;
			white-space: normal;
		}

		.cost {
			grid-area: cost;
			margin: 0;
			text-align: right;
		}

		.amount,
		.times {
			display: inline;
		}

		.times {
			margin-left: 0.4em;
		}

		/* one height for every call to action, whatever the text beside it */
		.action {
			grid-area: action;
			align-self: center;
			height: 3.2em;
		}
	}

	/* short and wide (a phone on its side, the mini player): flatter cards, every word still shown */
	@media (max-height: 499px) and (min-aspect-ratio: 1/1) {
		.bonus-scene {
			--u: clamp(7px, 2.7vh + 1px, 13px);

			gap: calc(var(--u) * 0.9);
		}

		h2 {
			font-size: 1.6em;
		}

		.card {
			gap: 0.3em;
			padding: 0.7em 0.7em 0.7em;
		}

		img {
			width: min(40%, 6em);
		}

		.facts {
			font-size: 0.66em;
			white-space: normal;
		}
	}

	/*
		The mini player (popout S, 400×225): too little room for every line at a size that can be
		read, so a card keeps its name, what it does, its price and its call to action. Its return,
		top prize and price multiplier are in the confirmation the card opens, and in the rules.
	*/
	@media (max-height: 299px) and (min-aspect-ratio: 1/1) {
		/* the room those lines leave goes to the text that stays; tighter gaps leave the price
		   (the widest line, shrunk to its card) as wide as it was */
		.bonus-scene {
			--u: clamp(7px, 3.4vh + 1px, 13px);

			padding-inline: calc(var(--u) * 0.8);
		}

		.cards {
			gap: calc(var(--u) * 0.55);
		}

		.card {
			padding-inline: 0.4em;
		}

		.facts,
		.times {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card {
			animation: none;
		}
	}
</style>
