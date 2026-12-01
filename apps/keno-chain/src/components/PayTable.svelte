<script lang="ts">
	import { stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { fitText } from 'components-ui-html/src/components/fitText';

	import config from '../game/config';
	import { LEVEL_LABELS, LEVEL_NAMES, stakeWord } from '../game/betModeMeta';
	import { isPremium, ladderMultiplier, modeName, type Level, type Picks } from '../game/keno';
	import { getContext } from '../game/context';
	import InfoBlock from './InfoBlock.svelte';
	import LadderStairs from './LadderStairs.svelte';

	// The win tables, read from the math's own (config.ts, written by scripts/sync_math_config.py).
	// Every level is on the sheet at once, no tabs (user, 2026-11-30): a card per level, the risks
	// first and the bonus modes after them, two abreast where there is room. In a card, a row per
	// number of hits and a column per count of numbers the level plays; the level in play is
	// marked, and the column of the numbers picked now stands on the pick colour. Under every
	// column, the mode's top win (math v3: a round is capped at it). Then the two multipliers as
	// the game draws them, and a worked round.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const { times } = stateI18nDerived;
	const social = stateUrlDerived.social();
	const amount = stakeWord(social);

	const levels = config.levels as readonly Level[];
	const bonusLevels = levels.filter((level) => isPremium(level));
	const picksOf = (level: Level) => config.levelPicks[level] as readonly Picks[];
	const playing = (level: Level) => level === context.stateGameDerived.level();
	// the column of the numbers picked now, in the card of the level in play
	const mineOf = (level: Level) =>
		playing(level) && context.stateGameDerived.ready() ? context.stateGameDerived.count() : 0;
	const anyMine = $derived(levels.some((level) => mineOf(level) > 0));
	const table = (level: Level, size: Picks) =>
		config.betModes[modeName(level, size)].payTable as readonly number[];
	const rowsOf = (level: Level) => {
		const most = Math.max(...picksOf(level));
		return Array.from({ length: most }, (_, i) => most - i);
	};
	// what a cell is: no such number of hits, nothing won, less than the round's base, the
	// column's top prize, or any other win
	const kind = (level: Level, size: Picks, hits: number) => {
		if (hits > size) return 'none';
		const win = table(level, size)[hits];
		if (win === 0) return 'zero';
		if (win === Math.max(...table(level, size))) return 'top';
		return win < 1 ? 'low' : 'win';
	};
	const maxWin = (level: Level, size: Picks) => config.betModes[modeName(level, size)].maxWin;

	// a multiplier as the board and the ladder write it: ×5
	const x = (value: number) => `×${value}`;
	const values = config.luckyValues as readonly number[];

	// a worked round, from the first level's own table: every number hit, a run of three and a
	// lucky ball of the third value, with the first count of numbers longer than the run
	const sampleLevel = 3;
	const sampleSize = picksOf(levels[0]).find((size) => size > sampleLevel) as Picks;
	const sample = config.betModes[modeName(levels[0], sampleSize)];
	const sampleValue = sample.payTable[sample.picks] ?? 0;
	const sampleLucky = values[2];
	const sampleWin = Math.min(
		sampleValue * ladderMultiplier(sampleLevel) * sampleLucky,
		sample.maxWin,
	);

	// The word over the hits column can be longer than the column (ПОПАДАНИЯ, BONS NUMÉROS): the
	// column is then as wide as the word, up to a quarter of the table, and the value columns
	// share what is left; past that quarter the word shrinks to it (fitText on its cell).
	const hitsColumn = (table: HTMLTableElement) => {
		const measure = () => {
			const word = table.querySelector<HTMLElement>('th.hits span');
			if (!word) return;
			// the word's width at full size, whatever it is shrunk to now
			const fit = parseFloat(word.parentElement?.style.getPropertyValue('--ui-fit') ?? '') || 1;
			const column = Math.min(word.offsetWidth / fit + 6, table.clientWidth * 0.24);
			table.style.setProperty('--hits-col', `${column}px`);
		};
		const observer = new ResizeObserver(measure);
		observer.observe(table);
		measure();
		return { destroy: () => observer.disconnect() };
	};
</script>

<div class="sheet">
	<!-- a word too long for its box on a narrow sheet (GLÜCKSKUGELN) shrinks, all four boxes alike -->
	<div
		class="formula"
		aria-label={t('Win = value for the hits × streak multiplier × lucky multiplier')}
		use:fitText={{ items: 'b, span' }}
	>
		<div>
			<b>{t('HITS')}</b>
			<span>{t('value in the win table')}</span>
		</div>
		<i>×</i>
		<div class="gold">
			<b>{t('STREAK')}</b>
			<span>{t('best run of hits')}</span>
		</div>
		<i>×</i>
		<div class="gold">
			<b>{t('LUCKY')}</b>
			<span>{t('lucky balls drawn')}</span>
		</div>
		<i>=</i>
		<div class="win">
			<b>{t('WIN')}</b>
			<span>{t('× the base {amount}', { amount })}</span>
		</div>
	</div>

	<div class="grid">
		{#each levels as level}
			{@const picks = picksOf(level)}
			{@const mine = mineOf(level)}
			<section class="level" class:playing={playing(level)} data-level={level}>
				<header>
					<h3>
						{#if isPremium(level)}
							<!-- the mode's own painted chain, as on its card in the bonus screen -->
							<img
								class="emblem"
								src="./assets/ui/bonus-{level === 'chain' ? 'unbroken' : 'golden'}.webp"
								alt=""
								draggable="false"
							/>
						{/if}
						{LEVEL_NAMES[level]}
						{#if isPremium(level)}<b>{times(config.levelCost[level])}</b>{/if}
					</h3>
					{#if playing(level)}<span class="now">{t('IN PLAY')}</span>{/if}
					<p class="meta">
						{#if isPremium(level)}
							<!-- a bonus mode's table is per draw, and each draw has its own lucky numbers -->
							<span>
								{t('{rounds} draws of {draws} balls. Values are per draw.', {
									rounds: config.bonus.draws,
									draws: config.levelDraws[level],
								})}
							</span>
							<span>
								{t('Lucky numbers marked in every draw: {count}.', {
									count: config.levelKilau[level],
								})}
							</span>
						{:else}
							<span>{t('{draws} numbers drawn', { draws: config.levelDraws[level] })}</span>
						{/if}
					</p>
				</header>

				<!-- a column per count of numbers (four for a risk, two for a bonus mode); on the
				     narrowest phones the values shrink to their cells, all alike -->
				<table
					data-test="pay-table"
					style:--cols={picks.length}
					use:hitsColumn
					use:fitText={{ items: 'td' }}
				>
					<thead>
						<tr class="over">
							<td></td>
							<th colspan={picks.length} scope="colgroup">{t('NUMBERS PLAYED')}</th>
						</tr>
						<tr>
							<th scope="col" class="hits" use:fitText><span>{t('HITS')}</span></th>
							{#each picks as size}
								<th scope="col" class="size" class:mine={size === mine}>{size}</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each rowsOf(level) as hits}
							<tr>
								<th scope="row">{hits}</th>
								{#each picks as size}
									{@const cell = kind(level, size, hits)}
									<td class={cell} class:mine={size === mine}>
										{#if cell === 'zero'}–{:else if cell !== 'none'}{times(
												table(level, size)[hits],
											)}{/if}
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
					<tfoot>
						<tr>
							<th scope="row" use:fitText><span>{t('MAX WIN')}</span></th>
							{#each picks as size}
								<td class:mine={size === mine}>{times(maxWin(level, size))}</td>
							{/each}
						</tr>
					</tfoot>
				</table>
			</section>
		{/each}
	</div>

	<div class="notes">
		{#if anyMine}
			<p class="note">
				<i></i>{t('Your {count} numbers', { count: context.stateGameDerived.count() })}
			</p>
		{/if}
		<p class="note">
			{t(
				"Every mode has a top win, its MAX WIN. A round or a bonus round that would win more than its mode's top win wins the top win.",
			)}
		</p>
	</div>

	<div class="grid">
		<InfoBlock title={t('CHAIN MULTIPLIER')} wide>
			<LadderStairs chain />
			<p>
				<strong
					>{LEVEL_NAMES[bonusLevels[0]]}, {LEVEL_NAMES[bonusLevels[bonusLevels.length - 1]]}</strong
				>
				{t(
					'Each draw wins the value for its hits × the chain multiplier after its hits × the lucky multiplier of that draw. The bonus round wins the sum of its draws.',
				)}
			</p>
		</InfoBlock>

		<InfoBlock title={t('STREAK MULTIPLIER')}>
			<LadderStairs />
			<p>
				<strong>{t('Streak level')}</strong>
				{t('= your best run of hits in a row; a lucky ball leaves the run as it is.')}
			</p>
		</InfoBlock>

		<InfoBlock title={t('LUCKY MULTIPLIER')}>
			<div class="lucky" data-test="lucky-values">
				{#each values as value}<b>{x(value)}</b>{/each}
			</div>
			<p>
				<strong>{t('Lucky multiplier')}</strong>
				{t('= the values of the lucky balls drawn, added up; {none} with none drawn.', {
					none: x(1),
				})}
			</p>
			<p>
				<strong>{t('EXTRA BALLS')}</strong>
				{t('At most {max} extra balls. Their hits and lucky balls count like any other.', {
					max: config.maxExtra,
				})}
			</p>
		</InfoBlock>

		<InfoBlock wide>
			<p>
				<strong>{t('Example:')}</strong>
				{t(
					'{level}, {picks} numbers, {picks} hits and a lucky ball of {lucky}: the win table gives {value}. With a best run of {run} hits the streak multiplier is {multiplier}, so the round wins {value} × {multiplier} × {lucky} = {win}.',
					{
						level: LEVEL_LABELS[levels[0]],
						picks: sample.picks,
						lucky: x(sampleLucky),
						value: times(sampleValue),
						run: sampleLevel,
						multiplier: x(ladderMultiplier(sampleLevel)),
						win: times(sampleWin),
					},
				)}
			</p>
		</InfoBlock>
	</div>
</div>

<style lang="scss">
	.emblem {
		width: 1.9em;
		height: 1.9em;
		margin: -0.5em 0.35em -0.5em 0;
		vertical-align: middle;
		object-fit: contain;
	}

	/* the game's own colours: violet is picked, green a hit, gold the multiplier and the wins */
	$pick: #9b87ff;
	$gold: #ffc93c;
	$hit: #3fe082;

	.formula {
		display: grid;
		grid-template-columns:
			minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr) auto
			minmax(0, 1fr);
		align-items: stretch;
		gap: 0.5em;
		max-width: 620px;

		div {
			display: flex;
			flex-direction: column;
			justify-content: center;
			gap: 0.1em;
			min-width: 0;
			padding: 0.6em 0.5em;
			border-radius: var(--rad);
			background-color: var(--ui-field);
			text-align: center;
		}

		b {
			font-size: calc(0.93em * var(--ui-fit, 1));
			font-weight: 800;
			letter-spacing: 0.08em;
		}

		span {
			color: var(--ui-text-muted);
			font-size: calc(0.8em * var(--ui-fit, 1));
			line-height: 1.25;
		}

		i {
			align-self: center;
			color: var(--ui-text-muted);
			font-size: 1.2em;
			font-style: normal;
			font-weight: 700;
		}

		.gold b {
			color: $gold;
		}

		.win b {
			color: $hit;
		}
	}

	.sheet {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-width: 0;
		container-type: inline-size;
	}

	/* the cards: one under the other, two abreast where there is room */
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;

		@container (min-width: 760px) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	/* a level: its name, what it draws, and its win table */
	.level {
		display: flex;
		flex-direction: column;
		gap: 0.5em;
		min-width: 0;
		padding: 1em 1.1em 0.9em;
		border-radius: var(--rad-l);
		background-color: rgba(255, 255, 255, 0.045);

		&.playing {
			box-shadow: inset 0 0 0 1.5px rgba($hit, 0.55);
		}

		header {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 0.1em 0.8em;
		}

		h3 {
			margin: 0;
			color: var(--ui-text);
			font-size: 1.07em;
			font-weight: 800;
			letter-spacing: 0.06em;

			b {
				margin-left: 0.3em;
				color: $gold;
				letter-spacing: 0;
			}
		}

		.now {
			padding: 0.15em 0.55em;
			border-radius: var(--rad-s);
			background-color: rgba($hit, 0.16);
			color: $hit;
			font-size: 0.73em;
			font-weight: 700;
			letter-spacing: 0.1em;
		}
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.1em 0.9em;
		flex-basis: 100%;
		margin: 0;
		color: var(--ui-text-muted);
		font-size: 0.87em;

		span + span::before {
			content: '·';
			margin-right: 0.9em;
			color: var(--ui-text-disabled);
		}
	}

	.notes {
		display: flex;
		flex-direction: column;
		gap: 0.3em;
		padding: 0 0.2em;
	}

	/* a table of few columns (a bonus mode's two) keeps its values near their hits */
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		height: 2.1em;
		padding: 0 0.7em 0 0;
		text-align: right;
		white-space: nowrap;
	}

	/* the hits: a narrow column of its own, flush left */
	tr > :first-child {
		width: max(3.4em, var(--hits-col, 0px));
		padding: 0;
		text-align: left;
	}

	thead th {
		color: var(--ui-text-muted);
		font-size: 0.73em;
		font-weight: 600;
		letter-spacing: 0.1em;
	}

	.over th {
		height: 1.8em;
		padding-right: 0;
		text-align: center;
	}

	thead th.hits {
		font-size: calc(0.73em * var(--ui-fit, 1));

		span {
			display: inline-block;
		}
	}

	thead th.size {
		color: var(--ui-text);
		font-size: 1em;
		font-weight: 700;
		letter-spacing: 0;
	}

	tbody th {
		color: var(--ui-text);
		font-weight: 700;
	}

	tbody tr {
		border-top: 1px solid rgba(255, 255, 255, 0.07);
	}

	/* the top win of every column: a line of its own under the table, in gold */
	tfoot tr {
		border-top: 2px solid rgba(255, 255, 255, 0.14);
	}

	tfoot th {
		color: var(--ui-text-muted);
		font-size: calc(0.73em * var(--ui-fit, 1));
		font-weight: 600;
		letter-spacing: 0.1em;

		span {
			display: inline-block;
		}
	}

	tfoot td {
		color: $gold;
		font-weight: 700;
	}

	td {
		color: var(--ui-text);
		font-size: calc(var(--cell-font, 1em) * var(--ui-fit, 1));
		font-weight: 600;

		&.low {
			color: var(--ui-text-muted);
			font-weight: 500;
		}

		&.zero {
			color: var(--ui-text-disabled);
			font-weight: 400;
		}

		&.top {
			color: $gold;
			font-weight: 700;
		}
	}

	/* the numbers picked now: the whole column stands on the pick colour */
	.mine {
		background-color: rgba($pick, 0.16);
	}

	tfoot td.mine {
		border-radius: 0 0 var(--rad-s) var(--rad-s);
	}

	thead th.size.mine {
		border-radius: var(--rad-s) var(--rad-s) 0 0;
		background-color: $pick;
		color: #150c40;
	}

	.note {
		display: flex;
		align-items: center;
		gap: 0.5em;
		margin: 0;
		color: var(--ui-text-muted);
		font-size: 0.87em;

		i {
			width: 0.8em;
			height: 0.8em;
			border-radius: 0.15em;
			background-color: $pick;
		}
	}

	/* the values a lucky number can show, as gold plates like the board's */
	.lucky {
		display: flex;
		flex-wrap: wrap;
		gap: 2px;
		font-variant-numeric: tabular-nums;

		b {
			min-width: 3.4em;
			padding: 0.35em 0.6em;
			border-radius: var(--rad-s);
			background-color: $gold;
			color: #2e2100;
			font-weight: 800;
			text-align: center;
		}
	}

	@media (max-width: 399px) {
		th,
		td {
			padding-right: 0.35em;
		}

		tr > :first-child {
			width: max(2.6em, var(--hits-col, 0px));
		}

		table {
			--cell-font: 0.93em;
		}
	}
</style>
