<script lang="ts">
	import { stateI18nDerived } from 'state-shared';

	import config from '../game/config';
	import { ladderMultiplier, luckyMultiplier, topLevel } from '../game/keno';
	import { getContext } from '../game/context';

	// The streak, as the thing the game is named after: a chain hauling a diving bell up from the
	// sea floor. Every hit that follows a hit hauls the bell one mark higher, and each mark is a
	// multiplier; a miss lets it drop (to the floor, or one mark in Unbroken Chain and Golden
	// Chain). The highest mark it reached stays lit: that is the round's streak multiplier. The
	// lucky balls drawn add up to a second multiplier, shown beside it.
	// Wide screens: a shaft beside the board, the bell rising in it. Tall screens: the marks in a
	// row over the board, the bell riding along them.
	type Props = { vertical: boolean };

	const props: Props = $props();
	const context = getContext();
	const t = stateI18nDerived.translate;

	const round = $derived(context.stateGame.round);
	const steps = config.ladder.length;
	const best = $derived(Math.min(round?.best ?? 0, steps));
	// while the draw runs the bell hangs where the run stands; when the round is over it is hauled
	// to the best mark it reached and stays there: that is the multiplier the round won with
	const current = $derived(Math.min((round?.done ? round.best : round?.current) ?? 0, steps));
	const streak = $derived(ladderMultiplier(round?.hits ? best : 0));
	const lucky = $derived(round?.hits ? luckyMultiplier(round.luckySum) : 1);
	const total = $derived(streak * lucky);
	const mode = $derived(config.betModes[round?.mode ?? context.stateGameDerived.mode()]);
	const top = $derived(topLevel(mode.picks));
	const kilauRound = $derived(!!round?.kilauRound);
	const alive = $derived(!!round?.extra && !round.done);

	// the bell drops slower than it is hauled
	let before = 0;
	let dropping = $state(false);
	$effect(() => {
		dropping = current < before;
		before = current;
	});

	const GOLD = ['#5f4a12', '#7d6014', '#9c7917', '#bb921c', '#d9aa24', '#f0bc30', '#ffc93c'];
</script>

{#snippet bell()}
	<svg class="bell" viewBox="0 0 60 70" aria-hidden="true">
		<!-- shackle, dome, band, skirt, and the porthole with its light -->
		<path d="M24 12a6 6 0 1 1 12 0v6h-4v-6a2 2 0 1 0-4 0v6h-4z" fill="#c9a23a" />
		<path d="M8 44c0-16 9-28 22-28s22 12 22 28z" fill="#e0b84a" />
		<path d="M30 16c13 0 22 12 22 28h-9c0-14-5-24-13-28z" fill="#b98a1e" />
		<path d="M4 44h52v9H4z" fill="#8a6412" />
		<path d="M8 53h44l4 13H4z" fill="#c9a23a" />
		<path d="M38 53h14l4 13H42z" fill="#a67a18" />
		<circle cx="26" cy="35" r="9.5" fill="#6b4c0c" />
		<circle class="port" cx="26" cy="35" r="7" />
		<circle cx="23.5" cy="32.5" r="2.2" fill="#fff" opacity="0.7" />
	</svg>
{/snippet}

<div
	class="haul"
	class:vertical={props.vertical}
	class:alive
	class:dropping
	style:--level={current}
	style:--best={best}
	style:--steps={steps}
	style:--glow={Math.min(1, 0.25 + best * 0.12)}
	data-test="streak-meter"
	data-best={round?.best ?? 0}
	data-top={top}
	data-kilau-round={kilauRound}
>
	{#if props.vertical}
		<div class="readout">
			<span class="cap" class:kilau-round={kilauRound}>
				<span class="streak" aria-hidden={kilauRound}>{t('STREAK')}</span>
				<span class="round" data-test="kilau-round" aria-hidden={!kilauRound}>
					{t('LUCKY ROUND')}
				</span>
			</span>
			{#key total}
				<span class="total" class:up={total > 1} data-test="multiplier">×{total}</span>
			{/key}
			<span class="parts" class:show={lucky > 1}>×{streak} · ×{lucky}</span>
		</div>
		<div class="shaft">
			<!-- the winch at the surface -->
			<svg class="winch" viewBox="0 0 80 34" aria-hidden="true">
				<path d="M0 0h80v8H0z" fill="#1c3558" />
				<path d="M6 8h68v5H6z" fill="#12263f" />
				<circle class="wheel" cx="40" cy="18" r="13" fill="#c9a23a" />
				<circle cx="40" cy="18" r="8" fill="#8a6412" />
				<path class="spokes" d="M40 7v22M29 18h22" stroke="#e0b84a" stroke-width="3" />
				<circle cx="40" cy="18" r="3" fill="#ffe9a8" />
			</svg>
			<div class="rail"><i></i></div>
			<ol class="marks">
				{#each config.ladder as step, index}
					{@const level = index + 1}
					<li
						class:out={level > top}
						class:on={level <= best}
						class:now={level === current}
						style:--i={level}
						style:--g={GOLD[index]}
						style:--gi={index < 3 ? '#ffe9a8' : '#2e2100'}
					>
						×{step}
					</li>
				{/each}
			</ol>
			<div class="rig">
				<div class="chain"></div>
				<div class="load">{@render bell()}</div>
			</div>
			<div class="floor"></div>
		</div>
	{:else}
		<span class="cap" class:kilau-round={kilauRound}>
			<span class="streak" aria-hidden={kilauRound}>{t('STREAK')}</span>
			<span class="round" data-test="kilau-round" aria-hidden={!kilauRound}>
				{t('LUCKY ROUND')}
			</span>
		</span>
		<div class="track">
			<ol class="ladder">
				{#each config.ladder as step, index}
					{@const level = index + 1}
					<li
						class:out={level > top}
						class:on={level <= best}
						class:bump={level === best && streak > 1}
						style:--i={index}
						style:--g={GOLD[index]}
						style:--gi={index < 3 ? '#ffe9a8' : '#2e2100'}
					>
						×{step}
					</li>
				{/each}
			</ol>
			<div class="rider">{@render bell()}</div>
		</div>
		{#key total}
			<span class="total" class:up={total > 1} data-test="multiplier">×{total}</span>
		{/key}
	{/if}
</div>

<style lang="scss">
	.haul {
		display: flex;
		align-items: flex-end;
		gap: 0.8em;
	}

	.cap {
		flex: none;
		display: grid;
		align-items: end;
		color: var(--muted);
		font-size: 1.15em;
		font-weight: 600;
		letter-spacing: 0.08em;
		line-height: 1.65;
		text-transform: uppercase;

		> * {
			grid-area: 1 / 1;
		}

		.round {
			width: min-content;
			color: var(--gold);
			line-height: 1.1;
			padding-bottom: 0.25em;
			visibility: hidden;
		}

		&.kilau-round {
			.streak {
				visibility: hidden;
			}

			.round {
				visibility: visible;
			}
		}
	}

	.total {
		flex: none;
		min-width: 1.84em;
		color: var(--faint);
		font-size: 2.5em;
		font-weight: 700;
		line-height: 1;
		text-align: right;
		font-variant-numeric: tabular-nums;

		&.up {
			color: var(--gold);
			animation: step-up 0.22s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
	}

	@keyframes step-up {
		from {
			transform: translateY(-5px);
		}
	}

	.bell {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	/* the porthole's light grows with the best mark reached */
	.port {
		fill: #ffe38a;
		opacity: var(--glow);
		transition: opacity 0.3s;
		animation: port 2.2s ease-in-out infinite alternate;
	}

	@keyframes port {
		from {
			fill: #ffd96b;
		}
		to {
			fill: #fff6cf;
		}
	}

	/* ---- tall screens: the marks in a row, the bell riding along them ---- */
	.track {
		position: relative;
		flex: 1;
		min-width: 0;
	}

	.ladder {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 2px;
		align-items: end;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ladder li {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		height: calc((1.9em + 0.4em * var(--i)) / 1.3);
		background-color: var(--field);
		color: var(--muted);
		font-size: 1.3em;
		font-weight: 600;
		line-height: calc(1.9em / 1.3);
		font-variant-numeric: tabular-nums;
		transition:
			opacity 0.2s,
			background-color 0.15s,
			color 0.15s;

		&.out {
			opacity: 0.28;
		}

		&.on {
			background-color: var(--g);
			color: var(--gi);
		}

		&.bump {
			animation: step-up 0.2s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
	}

	/* the bell hangs over the step the run stands on; before the first hit it waits at the left */
	.rider {
		position: absolute;
		bottom: calc(1.9em + 0.4em * max(var(--level) - 1, 0) + 0.2em);
		left: calc((100% + 2px) / 7 * (max(var(--level), 1) - 0.5));
		width: 2.4em;
		height: 2.8em;
		margin-left: -1.2em;
		opacity: calc(0.45 + min(var(--level), 1) * 0.55);
		transition:
			left 0.26s cubic-bezier(0.2, 0.9, 0.3, 1.2),
			bottom 0.26s cubic-bezier(0.2, 0.9, 0.3, 1.2),
			opacity 0.2s;
		animation: hang 2.6s ease-in-out infinite alternate;
	}

	.dropping .rider {
		transition-duration: 0.42s;
		transition-timing-function: cubic-bezier(0.5, 0, 0.8, 0.6);
	}

	@keyframes hang {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}

	/* ---- wide screens: a shaft beside the board ---- */
	.vertical {
		flex-direction: column;
		align-items: stretch;
		gap: 1em;
		width: 100%;
		height: 100%;

		.readout {
			flex: none;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 0.2em;
			height: 6.6em;
		}

		.cap {
			font-size: 1.05em;
			text-align: center;
			justify-items: center;
		}

		.total {
			min-width: 0;
			font-size: 3em;
			text-align: center;
		}

		.parts {
			color: var(--gold-muted);
			font-size: 1.1em;
			font-weight: 600;
			font-variant-numeric: tabular-nums;
			white-space: nowrap;
			visibility: hidden;

			&.show {
				visibility: visible;
			}
		}
	}

	.shaft {
		--bell-h: 6.6em;
		--bell-w: 5.6em;
		--winch: 2.6em;

		position: relative;
		flex: 1;
		min-height: 0;
	}

	.winch {
		position: absolute;
		left: 0;
		top: 0;
		width: var(--bell-w);
		height: var(--winch);
		overflow: visible;
	}

	/* the wheel turns while the bell moves, and idles a little between rounds */
	.spokes {
		transform-box: fill-box;
		transform-origin: center;
		transform: rotate(calc(var(--level) * 135deg));
		transition: transform 0.34s cubic-bezier(0.2, 0.9, 0.3, 1.1);
	}

	/* the rail the marks stand on */
	.rail {
		position: absolute;
		left: calc(var(--bell-w) + 0.7em);
		top: var(--winch);
		bottom: 0.6em;
		width: 0.3em;
		background-color: var(--field);

		/* lit up to the best mark */
		i {
			position: absolute;
			left: 0;
			right: 0;
			bottom: 0;
			height: calc(
				(100% - var(--bell-h)) * var(--best) / var(--steps) + var(--bell-h) / 2 *
					min(var(--best), 1)
			);
			background-color: var(--gold);
			transition: height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}

	.marks {
		position: absolute;
		left: calc(var(--bell-w) + 0.7em);
		right: 0;
		top: var(--winch);
		bottom: 0.6em;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.marks li {
		position: absolute;
		left: 0;
		right: 0;
		/* a mark stands where the bell's middle is at that level */
		bottom: calc((100% - var(--bell-h)) * var(--i) / var(--steps) + var(--bell-h) / 2);
		transform: translateY(50%);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: 0.3em;
		height: 1.7em;
		background-color: var(--field);
		color: var(--muted);
		font-size: 1.25em;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		transition:
			opacity 0.2s,
			background-color 0.15s,
			color 0.15s;

		/* the tick that joins the plate to the rail */
		&::before {
			content: '';
			position: absolute;
			right: 100%;
			top: 50%;
			width: 0.5em;
			height: 2px;
			margin-top: -1px;
			background-color: inherit;
		}

		&.out {
			opacity: 0.28;
		}

		&.on {
			background-color: var(--g);
			color: var(--gi);
		}

		&.now {
			animation: mark-in 0.24s cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
	}

	@keyframes mark-in {
		from {
			transform: translateY(50%) translateX(6px);
		}
	}

	/* the chain and the bell move as one: the chain is as long as the bell hangs low */
	.rig {
		position: absolute;
		left: 0;
		top: calc(var(--winch) - 0.5em);
		bottom: calc(
			0.6em + (100% - var(--winch) - 0.6em - var(--bell-h)) * var(--level) / var(--steps)
		);
		width: var(--bell-w);
		display: flex;
		flex-direction: column;
		transition: bottom 0.34s cubic-bezier(0.2, 0.9, 0.3, 1.18);
	}

	.dropping .rig {
		transition: bottom 0.5s cubic-bezier(0.55, 0, 0.9, 0.7);
	}

	.chain {
		flex: 1;
		min-height: 0;
		width: 1.1em;
		margin: 0 auto;
		/* links, drawn from the bell upwards so they move with it */
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 40'%3E%3Cpath d='M11 1a6 6 0 0 1 6 6v8a6 6 0 0 1-12 0V7a6 6 0 0 1 6-6zm0 4a2 2 0 0 0-2 2v8a2 2 0 0 0 4 0V7a2 2 0 0 0-2-2z' fill='%23c9a23a'/%3E%3Cpath d='M9 17h4v22H9z' fill='%238a6412'/%3E%3C/svg%3E");
		background-size: 100% auto;
		background-repeat: repeat-y;
		background-position: bottom;
	}

	.load {
		flex: none;
		width: var(--bell-w);
		height: var(--bell-h);
		transform-origin: 50% 0;
		animation: hang 3.4s ease-in-out infinite alternate;
	}

	/* extra balls: the chain is alive, and shows it */
	.alive .chain {
		animation: taut 0.28s ease-in-out infinite alternate;
	}

	.alive .rider,
	.alive .load {
		animation-duration: 0.5s;
	}

	@keyframes taut {
		from {
			filter: brightness(1);
		}
		to {
			filter: brightness(1.7);
		}
	}

	.floor {
		position: absolute;
		left: -0.4em;
		bottom: 0;
		width: calc(var(--bell-w) + 0.8em);
		height: 0.6em;
		background-color: #0a2038;
	}

	@media (prefers-reduced-motion: reduce) {
		.haul :global(*) {
			animation: none !important;
		}
	}
</style>
