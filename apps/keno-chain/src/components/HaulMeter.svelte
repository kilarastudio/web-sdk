<script lang="ts">
	import { stateI18nDerived } from 'state-shared';

	import config from '../game/config';
	import {
		chainMultiplier,
		chainRung,
		chainStart,
		isPremium,
		ladderMultiplier,
		linksToNextRung,
		luckyMultiplier,
		parseMode,
		topLevel,
	} from '../game/keno';
	import { getContext } from '../game/context';

	// The streak, as the thing the game is named after: a chain hauling an anchor up from the
	// sea floor. Every hit that follows a hit hauls the anchor one mark higher, and each mark is a
	// multiplier; a miss lets it drop (to the floor, or one mark in Unbroken Chain and Golden
	// Chain). The highest mark it reached stays lit: that is the round's streak multiplier. The
	// lucky balls drawn add up to a second multiplier, shown beside it.
	// In Unbroken Chain and Golden Chain the same meter is the carried chain: every hit of the
	// purchase's five draws adds a link, links are never lost, and each mark is a rung of the chain
	// multiplier (a rung every three links), so the anchor only ever rises.
	// Wide screens: a shaft beside the board, the anchor rising in it. Tall screens: the marks in a
	// row over the board, the anchor riding along them.
	type Props = { vertical: boolean };

	const props: Props = $props();
	const context = getContext();
	const t = stateI18nDerived.translate;

	const round = $derived(context.stateGame.round);
	const level = $derived(round ? parseMode(round.mode)!.level : context.stateGameDerived.level());
	// a bonus level: the meter is the carried chain, before a purchase at the level's starting links
	const chained = $derived(isPremium(level));
	const links = $derived(context.stateGame.bonus?.links ?? chainStart(level));
	// the marks: the streak ladder, or the chain's rungs above ×1 (as many as the streak's marks)
	const marks = $derived(chained ? config.bonus.ladder.slice(1) : config.ladder);
	const steps = config.ladder.length;
	const best = $derived(chained ? chainRung(links) : Math.min(round?.best ?? 0, steps));
	// while the draw runs the anchor hangs where the run stands; when the round is over it is hauled
	// to the best mark it reached and stays there: that is the multiplier the round won with
	const current = $derived(
		chained ? best : Math.min((round?.done ? round.best : round?.current) ?? 0, steps),
	);
	const streak = $derived(
		chained ? chainMultiplier(links) : ladderMultiplier(round?.hits ? best : 0),
	);
	const lucky = $derived(
		chained
			? luckyMultiplier(round?.luckySum ?? 0)
			: round?.hits
				? luckyMultiplier(round.luckySum)
				: 1,
	);
	const total = $derived(streak * lucky);
	const mode = $derived(config.betModes[round?.mode ?? context.stateGameDerived.mode()]);
	const top = $derived(chained ? steps : topLevel(mode.picks));
	const kilauRound = $derived(!!round?.kilauRound);
	const alive = $derived(!!round?.extra && !round.done);
	// the meter's name: the streak of a round, or the chain of a purchase with its links
	const name = $derived(chained ? t('CHAIN') : t('STREAK'));
	const caption = $derived(lucky > 1 ? `${name} × ${t('LUCKY')}` : name);
	const toNext = $derived(linksToNextRung(links));

	// the anchor drops slower than it is hauled
	let before = 0;
	let dropping = $state(false);
	$effect(() => {
		dropping = current < before;
		before = current;
	});

	const GOLD = ['#5f4a12', '#7d6014', '#9c7917', '#bb921c', '#d9aa24', '#f0bc30', '#ffc93c'];
</script>

{#snippet anchor()}
	<img class="anchor" src="./assets/ui/anchor.webp" alt="" draggable="false" />
{/snippet}

<div
	class="haul"
	class:vertical={props.vertical}
	class:chained
	class:alive
	class:dropping
	style:--level={current}
	style:--best={best}
	style:--steps={steps}
	style:--chain="url('./assets/ui/chain.webp')"
	data-test="streak-meter"
	data-best={chained ? best : (round?.best ?? 0)}
	data-chained={chained}
	data-top={top}
	data-kilau-round={kilauRound}
>
	{#if props.vertical}
		<div class="readout">
			<span class="cap" class:kilau-round={kilauRound}>
				<span class="streak" aria-hidden={kilauRound}>{caption}</span>
				<span class="round" data-test="kilau-round" aria-hidden={!kilauRound}>
					{t('LUCKY ROUND')}
				</span>
			</span>
			{#key total}
				<span class="total" class:up={total > 1} data-test="multiplier">×{total}</span>
			{/key}
			<span class="parts" class:show={lucky > 1}>×{streak} · ×{lucky}</span>
			{#if chained}
				<!-- the chain's length, and the links still missing to its next rung -->
				<span class="links" data-test="chain-links" data-links={links}>
					<b>{links}</b>
					{t('LINKS')}
					<span class="next" aria-hidden="true">
						{#each { length: config.bonus.step }, index}
							<i class:on={toNext > 0 ? index < config.bonus.step - toNext : true}></i>
						{/each}
					</span>
				</span>
			{/if}
		</div>
		<div class="shaft">
			<!-- the winch at the surface -->
			<div class="winch" aria-hidden="true">
				<img class="beam" src="./assets/ui/winch-beam.webp" alt="" draggable="false" />
				<img class="wheel" src="./assets/ui/winch-wheel.webp" alt="" draggable="false" />
			</div>
			<div class="rail"><i></i></div>
			<ol class="marks">
				{#each marks as step, index}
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
				<div class="load">{@render anchor()}</div>
			</div>
			<div class="floor"></div>
		</div>
	{:else}
		<span class="cap" class:kilau-round={kilauRound}>
			<span class="streak" aria-hidden={kilauRound}>
				{#if chained}
					<!-- the row has little room: the chain is named by its links -->
					<span data-test="chain-links" data-links={links}>{links} {t('LINKS')}</span
					>{#if lucky > 1}&nbsp;× {t('LUCKY')}{/if}
				{:else}
					{caption}
				{/if}
			</span>
			<span class="round" data-test="kilau-round" aria-hidden={!kilauRound}>
				{t('LUCKY ROUND')}
			</span>
		</span>
		<div class="track">
			<ol class="ladder">
				{#each marks as step, index}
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
			<div class="rider">{@render anchor()}</div>
		</div>
		{#key total}
			<span class="total" class:up={total > 1} data-test="multiplier">×{total}</span>
		{/key}
	{/if}
</div>

<style lang="scss">
	/* the carried chain's length stands under the multiplier: the readout is taller for it */
	.haul.vertical.chained .readout {
		height: 8.7em;
	}

	/* the carried chain's length under the multiplier, with the links of the rung in progress */
	.links {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.35em;
		color: var(--muted);
		font-size: 1.05em;
		font-weight: 700;
		letter-spacing: 0.06em;
		white-space: nowrap;

		b {
			color: var(--gold);
			font-size: 1.25em;
			font-variant-numeric: tabular-nums;
		}

		.next {
			display: inline-flex;
			gap: 0.2em;
			margin-left: 0.15em;
		}

		i {
			width: 0.5em;
			height: 0.5em;
			border-radius: 50%;
			box-shadow: inset 0 0 0 0.09em var(--gold-muted);
			transition: background-color 0.18s;
		}

		i.on {
			background-color: var(--gold);
			box-shadow: none;
		}
	}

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

	.anchor {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: 50% 0;
		user-select: none;
	}

	/* ---- tall screens: the marks in a row, the anchor riding along them ---- */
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
		border-radius: var(--rad-s);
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

	/* the anchor hangs over the step the run stands on; before the first hit it waits at the left */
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
		--load-h: 5.6em;
		--load-w: 5.6em;
		--winch: 3.1em;

		position: relative;
		flex: 1;
		min-height: 0;
	}

	.winch {
		position: absolute;
		z-index: 1;
		left: 0;
		top: 0;
		width: var(--load-w);
		height: var(--winch);

		img {
			position: absolute;
			left: 50%;
			user-select: none;
		}

		.beam {
			top: 0.35em;
			width: 100%;
			transform: translateX(-50%);
		}

		/* the wheel turns while the anchor moves */
		.wheel {
			bottom: 0;
			width: 2.9em;
			height: 2.9em;
			margin-left: -1.45em;
			transform: rotate(calc(var(--level) * 100deg));
			transition: transform 0.34s cubic-bezier(0.2, 0.9, 0.3, 1.1);
		}
	}

	.dropping .winch .wheel {
		transition: transform 0.5s cubic-bezier(0.55, 0, 0.9, 0.7);
	}

	/* the rail the marks stand on */
	.rail {
		position: absolute;
		left: calc(var(--load-w) + 0.7em);
		top: var(--winch);
		bottom: 0.6em;
		width: 0.3em;
		border-radius: 0.15em;
		background-color: var(--field);

		/* lit up to the best mark */
		i {
			position: absolute;
			left: 0;
			right: 0;
			bottom: 0;
			height: calc(
				(100% - var(--load-h)) * var(--best) / var(--steps) + var(--load-h) / 2 *
					min(var(--best), 1)
			);
			border-radius: inherit;
			background-color: var(--gold);
			transition: height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}

	.marks {
		position: absolute;
		left: calc(var(--load-w) + 0.7em);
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
		/* a mark stands where the anchor's middle is at that level */
		bottom: calc((100% - var(--load-h)) * var(--i) / var(--steps) + var(--load-h) / 2);
		transform: translateY(50%);
		display: flex;
		align-items: center;
		justify-content: center;
		margin-left: 0.3em;
		height: 1.7em;
		border-radius: var(--rad-s);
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

	/* the chain and the anchor move as one: the chain is as long as the anchor hangs low */
	.rig {
		position: absolute;
		left: 0;
		top: calc(var(--winch) - 0.4em);
		bottom: calc(
			0.6em + (100% - var(--winch) - 0.6em - var(--load-h)) * var(--level) / var(--steps)
		);
		width: var(--load-w);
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
		width: 1.25em;
		/* the last link runs into the anchor's ring */
		margin: 0 auto -0.5em;
		/* links, drawn from the anchor upwards so they move with it */
		background-image: var(--chain);
		background-size: 100% auto;
		background-repeat: repeat-y;
		background-position: bottom;
	}

	.load {
		flex: none;
		width: var(--load-w);
		height: var(--load-h);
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
		width: calc(var(--load-w) + 0.8em);
		height: 0.6em;
		border-radius: var(--rad-s);
		background-color: #0a2038;
	}

	@media (prefers-reduced-motion: reduce) {
		.haul :global(*) {
			animation: none !important;
		}
	}
</style>
