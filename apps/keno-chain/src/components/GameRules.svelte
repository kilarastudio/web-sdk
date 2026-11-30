<script lang="ts">
	import { stateConfig, stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { i18nDerived } from 'components-ui-html/src/i18n/i18nDerived';
	import { fitText } from 'components-ui-html/src/components/fitText';

	import config from '../game/config';
	import { LEVEL_LABELS, LEVEL_NAMES, stakeWord } from '../game/betModeMeta';
	import { isPremium, modeName, type Level, type Picks } from '../game/keno';
	import { sentences } from '../game/sentences';
	import InfoBlock from './InfoBlock.svelte';
	import LadderStairs from './LadderStairs.svelte';

	// The rules, as the math implements them (math-sdk/games/keno_chain/readme.txt), kept short
	// after Keno Xtreme's info page (user, 2026-11-27) and laid out to be read at a glance (user,
	// 2026-11-30): a card per topic, two abreast where there is room, every paragraph as its
	// sentences, one short line each (sentences.ts), next to the picture it explains: the board's
	// tiles, the ladder, the lucky plates, the buttons, and the return and top prize of every mode
	// as small grids. Costs, prizes, the return, the ladder, the lucky values and the
	// extra balls come from the config (math v3: lucky values multiply, extra balls, a top win per mode).
	const t = stateI18nDerived.translate;
	const social = stateUrlDerived.social();
	const amount = stakeWord(social);
	const { times, percent } = stateI18nDerived;

	const levelName = (level: string) => LEVEL_NAMES[level as Level];
	// a name inside a sentence: Calm, not CALM
	const levelLabel = (level: string) => LEVEL_LABELS[level as Level];
	const list = (items: string[]) => items.join(', ');
	// a list in a sentence: "Calm, Bold and Wild", "Calm, Bold or Wild"
	const joined = (items: string[], word: 'and' | 'or') =>
		items.length < 2
			? list(items)
			: word === 'and'
				? t('{list} and {last}', { list: list(items.slice(0, -1)), last: items[items.length - 1] })
				: t('{list} or {last}', { list: list(items.slice(0, -1)), last: items[items.length - 1] });
	const basic = config.levels.filter((level) => !isPremium(level as Level)) as Level[];
	const premium = config.levels.filter((level) => isPremium(level as Level)) as Level[];
	// the sizes a level plays, written out: they have gaps (4, 6, 8, 10)
	const sizesOf = (level: Level) => config.levelPicks[level] as readonly Picks[];
	const picks = sizesOf(basic[0]);
	const sizes = joined(picks.map(String), 'or');
	// every size the given levels play, smallest first: the rows of a grid
	const sizesOfAll = (levels: Level[]) =>
		[...new Set(levels.flatMap(sizesOf))].sort((a, b) => a - b) as Picks[];
	const plays = (level: Level, size: Picks) => sizesOf(level).includes(size);
	const mode = (level: Level, size: Picks) => config.betModes[modeName(level, size)];
	// the math's own name of a mode, as Engine wants it shown: CALM_4, CHAINMAX_10
	const mathName = (level: Level, size: Picks) => modeName(level, size).toUpperCase();
	const topWin = (level: Level) =>
		Math.max(...sizesOf(level).map((size) => mode(level, size).maxWin));
	const [one, every] = config.kilauRound.share;
	const roundLevels = list(config.kilauRound.levels.map(levelLabel));
	// the mode that reaches the game's highest win
	const topLevel =
		premium.find((level) => topWin(level) === config.wincap) ?? premium[premium.length - 1];

	const about = t(
		'Pick {sizes} of the {board} numbers on the board. {draws} numbers are drawn, one at a time, without repeats: every drawn number you chose is a hit. The round wins the value for its number of hits ({table}) × the streak multiplier × the lucky multiplier. Values are times the base {amount}; a round with no hit wins nothing. The highest win is {max} ({top}).',
		{
			sizes,
			board: config.boardNumbers,
			draws: config.levelDraws[basic[0]],
			table: i18nDerived.payTable(),
			amount,
			max: times(config.wincap),
			top: levelLabel(topLevel),
		},
	);
	// social play has no "cost": the base is then simply the play amount
	const base = social ? '' : t("The base bet is the bet before a bonus mode's cost.");

	// the board's tiles, drawn as the board draws them
	const TOKEN = 'M11.72 0h16.56L40 11.72v16.56L28.28 40H11.72L0 28.28V11.72z';
	const tiles = [
		{ state: 'picked', name: t('Your number') },
		{ state: 'hit', name: t('Hit') },
		{ state: 'miss', name: t('Miss') },
		{ state: 'kilau', name: t('Lucky number'), value: config.luckyValues[0] },
		{ state: 'glow', name: t('Lucky ball'), value: config.luckyValues[2] },
	];

	// a multiplier as the board and the ladder write it: ×5
	const x = (value: number) => `×${value}`;
	const ladderTop = config.ladder.length;
	const streak = [
		t('Streak level = your best run of hits in a row.'),
		t(
			'In {levels} a miss ends the run, never the streak level already reached. A lucky ball leaves the run as it is. The order of the draw decides the multiplier.',
			{ levels: joined(basic.map(levelLabel), 'and') },
		),
		t(
			'A run is never longer than the numbers played: with {few} numbers the highest streak level is {few} ({multiplier}). Level {last} or more gives {top}.',
			{
				few: picks[0],
				multiplier: x(config.ladder[Math.min(picks[0], ladderTop) - 1]),
				last: ladderTop,
				top: x(config.ladder[ladderTop - 1]),
			},
		),
	];

	// the lucky values, and the most lucky balls a round can draw (a lucky round, or Golden Chain)
	const values = config.luckyValues as readonly number[];
	const luckyTop = values[values.length - 1];
	const mostLucky = Math.max(
		config.kilauRound.numbers,
		...config.levels.map((l) => config.levelKilau[l as Level]),
	);
	const lucky = [
		t(
			'Before the draw the game marks {usual} lucky number among the numbers you did not choose. Its tile shows a multiplier: {values}. If it is drawn it is a lucky ball: it is not a hit, and it does not break the run.',
			{
				usual: config.levelKilau[basic[0]],
				values: joined(values.map(x), 'or'),
			},
		),
		t(
			'Lucky multiplier = the values of the lucky balls drawn, added up: {a} and {b} drawn give {sum}. With no lucky ball drawn it is {none}.',
			{ a: x(values[0]), b: x(values[2]), sum: x(values[0] + values[2]), none: x(1) },
		),
		t('With {count} lucky balls of {top} the lucky multiplier is {most}, the highest.', {
			count: mostLucky,
			top: x(luckyTop),
			most: x(mostLucky * luckyTop),
		}),
		t(
			'Lucky round: {one} round in {every} marks {numbers} lucky numbers ({levels}). The game server decides which rounds.',
			{ one, every, numbers: config.kilauRound.numbers, levels: roundLevels },
		),
	];

	const extra = [
		t('While the chain is alive after the last ball, extra balls are drawn until one misses.'),
		t(
			'The chain is alive when the run is 1 or more after the last ball of the draw. One more ball is then drawn, and another while each is a hit or a lucky ball. The first extra ball that misses ends the round; at most {max} extra balls are drawn.',
			{ max: config.maxExtra },
		),
		t(
			'Extra balls count like any other: their hits are hits, they lengthen the run, and their lucky balls add to the lucky multiplier. Extra balls work the same in every mode.',
		),
	];

	const price = (level: Level) =>
		social
			? t('Can be played for {cost} the play amount.', { cost: times(config.levelCost[level]) })
			: t('Costs {cost} the {amount}.', { cost: times(config.levelCost[level]), amount });
	// what each risk feels like: the four were weighted to play differently
	const feels: Partial<Record<Level, string>> = {
		calm: t('Most rounds win something small.'),
		bold: t('Fewer rounds win, and more of them win the {amount} back.', { amount }),
		wild: t('Wins are rarer and usually worth the {amount} or more.', { amount }),
		yolo: t('Most wins are small; nearly everything is kept for the top win.'),
	};

	const bonus = premium.map((level) => {
		// a bonus mode plays more than one size: the numbers picked on the board choose which
		const size = joined(sizesOf(level).map(String), 'or');
		const facts = sizesOf(level).map((picks) =>
			t('With {picks} numbers: RTP {rtp}, at most {max}.', {
				picks,
				rtp: percent(mode(level, picks).rtp),
				max: times(mode(level, picks).maxWin),
			}),
		);
		const marks =
			config.levelKilau[level] > config.levelKilau[basic[0]]
				? t('{count} lucky numbers in every round.', { count: config.levelKilau[level] })
				: '';
		return {
			level,
			name: levelName(level),
			lines: sentences(
				t(
					'{size} numbers, {draws} drawn. A miss lowers the run by one, never below zero, and does not end it.',
					{ size, draws: config.levelDraws[level] },
				),
				marks,
				price(level),
				...facts,
				t('Own win table. Stays on until you choose a risk.'),
			),
		};
	});

	// the screen's buttons, by the words they carry
	const buttons = [
		{ label: '− +', text: t('Lower or raise the {amount}.', { amount }) },
		{
			label: t('Risk'),
			text: t('Choose {levels}.', { levels: joined(basic.map(levelLabel), 'or') }),
		},
		{
			label: t('Bonus'),
			text: t('Open the bonus modes: {modes}.', { modes: joined(premium.map(levelLabel), 'and') }),
		},
		{
			label: t('Random Pick'),
			text: t('Pick a fresh set of numbers at random.'),
		},
		{ label: t('Clear'), text: t('Clear all your numbers.') },
		{
			label: t('Play'),
			text: stateConfig.jurisdiction.disabledSpacebar
				? t('Play a round.')
				: t('Play a round. The space bar does the same.'),
		},
		{
			label: t('Autoplay'),
			text: t(
				'Play a chosen number of rounds one after another, with the same numbers or a new Random Pick each round. Autoplay stops at the loss, win or profit limit chosen, in the bonus modes too.',
			),
		},
		{ label: t('Turbo'), text: t('Show the draw faster.') },
	];

	// what is this game's own: the player's numbers stand in for the server's
	const server = t(
		"The game server decides the draw, the lucky numbers and the lucky rounds. Your numbers take the place of the numbers the server played; the hits, the lucky balls, their order and the win are the server's. A replay, or a round resumed on another device, shows the server's own numbers, which can differ from yours; the result is the same.",
	);
	// the math's names of the modes, every one: the 1× modes as risk_numbers, then each bonus mode's
	const modeNames = [
		t('A mode is its risk and its numbers, as the math names it: {modes}.', {
			modes: list(basic.flatMap((level) => sizesOf(level).map((size) => mathName(level, size)))),
		}),
		...premium.map((level) =>
			t('{level} is {modes}.', {
				level: levelLabel(level),
				modes: joined(
					sizesOf(level).map((size) => mathName(level, size)),
					'and',
				),
			}),
		),
	].join(' ');
	// Engine's template disclaimer, word for word: reviewers check that every point of it is there
	const disclaimer = t(
		'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.',
	);
</script>

{#snippet points(lines: string[], quiet = false)}
	<ul class="points" class:quiet>
		{#each lines as line}<li>{line}</li>{/each}
	</ul>
{/snippet}

<!-- a row per count of numbers, a column per level: every mode of the levels given, one cell each -->
{#snippet grid(title: string, levels: Level[], value: (level: Level, size: Picks) => string)}
	<table class="grid">
		<caption>{title}</caption>
		<thead>
			<tr>
				<th scope="col">{t('NUMBERS')}</th>
				{#each levels as level}
					<th scope="col">{levelName(level)}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each sizesOfAll(levels) as size}
				<tr>
					<th scope="row">{size}</th>
					{#each levels as level}
						{#if plays(level, size)}
							<td data-mode={modeName(level, size)}>{value(level, size)}</td>
						{:else}
							<td class="none">–</td>
						{/if}
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<div class="sheet">
	<div class="blocks">
		<InfoBlock title={t('ABOUT')}>
			{@render points(sentences(about))}
			{#if base}{@render points([base], true)}{/if}
		</InfoBlock>

		<InfoBlock title={t('THE BOARD')}>
			<!-- five names in a row: a long word (Glückszahl, on a narrow phone) shrinks, all five alike -->
			<div class="tiles" role="list" use:fitText={{ items: 'strong' }}>
				{#each tiles as tile}
					<div class="item" role="listitem">
						<span class="tile {tile.state}" aria-hidden="true">
							<span class="face">
								{#if tile.state === 'hit'}
									<!-- the pearl a hit leaves on the board -->
									<svg class="token" viewBox="0 0 40 40">
										<circle cx="20" cy="20" r="20" fill="#c9c2e0" />
										<circle cx="17.5" cy="17.5" r="16.4" fill="#f4f0ea" />
										<ellipse
											cx="12.5"
											cy="11"
											rx="5.4"
											ry="3"
											transform="rotate(-38 12.5 11)"
											fill="#fff"
										/>
									</svg>
								{:else if tile.state === 'glow'}
									<svg class="token" viewBox="0 0 40 40"><path d={TOKEN} /></svg>
								{/if}
								<span class="num">7</span>
								{#if tile.value}
									<!-- the multiplier a lucky number carries, as the board writes it -->
									<span class="value">×{tile.value}</span>
								{/if}
							</span>
						</span>
						<strong>{tile.name}</strong>
					</div>
				{/each}
			</div>
		</InfoBlock>

		<InfoBlock title={t('RISK')}>
			<dl class="lines">
				{#each basic as level}
					<div data-level={level}>
						<dt>{levelName(level)}</dt>
						<dd class="max">{t('{max} max win', { max: times(topWin(level)) })}</dd>
						{#if feels[level]}<dd class="feel">{feels[level]}</dd>{/if}
					</div>
				{/each}
			</dl>
			{@render points(
				sentences(
					t(
						'The chance of every number of hits is the same at every risk; only the win table differs. {first} wins more often and smaller, {last} less often and larger.',
						{ first: levelLabel(basic[0]), last: levelLabel(basic[basic.length - 1]) },
					),
				),
				true,
			)}
		</InfoBlock>

		<InfoBlock title={t('BONUS MODES')}>
			<dl class="lines stacked">
				{#each bonus as item}
					<div data-level={item.level}>
						<dt>{item.name} <b>{times(config.levelCost[item.level])}</b></dt>
						<dd>{@render points(item.lines)}</dd>
					</div>
				{/each}
			</dl>
		</InfoBlock>

		<InfoBlock title={t('STREAK MULTIPLIER')}>
			<LadderStairs />
			{@render points(sentences(...streak))}
		</InfoBlock>

		<InfoBlock title={t('LUCKY NUMBERS')}>
			<div class="lucky" data-test="lucky-values">
				{#each values as value}<b>{x(value)}</b>{/each}
			</div>
			{@render points(sentences(...lucky))}
		</InfoBlock>

		<InfoBlock title={t('EXTRA BALLS')}>
			{@render points(sentences(...extra))}
		</InfoBlock>

		<InfoBlock title={t('GENERAL')}>
			{@render points(sentences(server))}
		</InfoBlock>

		<InfoBlock title={t('HOW TO PLAY')} wide>
			<dl class="buttons">
				{#each buttons as button}
					<div>
						<dt>{button.label}</dt>
						<dd>{button.text}</dd>
					</div>
				{/each}
			</dl>
		</InfoBlock>

		<InfoBlock title={t('RTP AND MAX WIN')} wide>
			{#each [basic, premium] as levels}
				<div class="grids" data-test="mode-grids">
					{@render grid(t('RTP'), levels, (level, size) => percent(mode(level, size).rtp))}
					{@render grid(t('MAX WIN'), levels, (level, size) => times(mode(level, size).maxWin))}
				</div>
			{/each}
			{@render points(
				sentences(
					t(
						"Every mode has a top win, its MAX WIN. A round that would win more than its mode's top win wins the top win.",
					),
				),
			)}
			<div data-test="mode-names">{@render points(sentences(modeNames), true)}</div>
		</InfoBlock>

		<InfoBlock title={t('GENERAL DISCLAIMER')} wide>
			<div data-test="disclaimer">{@render points(sentences(disclaimer), true)}</div>
		</InfoBlock>
	</div>
</div>

<style lang="scss">
	/* the game's own colours, as on the board (KenoTable) */
	$pick: #9b87ff;
	$gold: #ffc93c;
	$hit: #3fe082;
	$line: rgba(255, 255, 255, 0.07);

	.sheet {
		min-width: 0;
		container-type: inline-size;
	}

	/* the topics: one under the other, two abreast where there is room */
	.blocks {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 10px;

		@container (min-width: 760px) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	dl {
		margin: 0;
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

	dd {
		margin: 0;
	}

	/* the five tiles in a row, each over its name; they wrap on a narrow sheet */
	.tiles {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 0.8em 0.4em;
		/* in the middle of a card taller than the row (next to a longer one) */
		margin-block: auto;

		.item {
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 0.45em;
			text-align: center;
		}

		strong {
			max-width: 100%;
			font-size: calc(0.87em * var(--ui-fit, 1));
			font-weight: 600;
			line-height: 1.2;
		}
	}

	.tile {
		position: relative;
		flex: none;
		width: 2.9em;
		height: 2.9em;
		border-radius: var(--rad);
		background-color: #171f2f;
		font-size: 1em;
		font-weight: 600;
		font-variant-numeric: tabular-nums;

		.face {
			position: absolute;
			inset: 0 0 0.24em 0;
			display: grid;
			place-items: center;
			border-radius: var(--rad);
			background-color: #28344c;
			color: #f3f5fb;
		}

		.num {
			position: relative;
			z-index: 2;
		}

		.token {
			position: absolute;
			z-index: 1;
			left: 50%;
			top: 50%;
			width: 88%;
			height: 88%;
			translate: -50% -50%;
		}

		/* the lucky value: a gold plate along the tile's foot, the number lifted over it */
		.value {
			position: absolute;
			z-index: 3;
			left: 0;
			right: 0;
			bottom: 0;
			border-radius: 0 0 var(--rad) var(--rad);
			background-color: $gold;
			color: #2e2100;
			font-size: 0.56em;
			font-weight: 800;
			line-height: 1.5;
			text-align: center;
		}

		&.picked,
		&.hit {
			background-color: #6450d6;
		}

		&.picked .face {
			background-color: $pick;
			color: #150c40;
		}

		&.hit {
			.face {
				background-color: #6f5be0;
			}

			.num {
				color: #150c40;
				font-weight: 700;
			}
		}

		&.miss {
			background-color: #080c16;

			.face {
				inset: 0.24em 0 0 0;
				background: #080c16 repeating-conic-gradient(#111829 0 25%, transparent 0 50%) 0 0 / 4px 4px;
				color: #ff5d62;
			}
		}

		&.kilau .num,
		&.glow .num {
			translate: 0 -22%;
		}

		&.kilau {
			background-color: #4a3a0c;

			.face {
				background-color: #2a2210;
				box-shadow: inset 0 0 0 2px $gold;
				color: $gold;
			}
		}

		&.glow {
			background-color: #5f4a12;

			.face {
				background-color: #8a6a12;
			}

			.token {
				fill: #ffcf45;
			}

			.num {
				color: #2e2100;
				font-weight: 700;
			}
		}
	}

	/* a name and what goes with it, a line each */
	.lines {
		display: flex;
		flex-direction: column;

		div {
			display: flex;
			align-items: baseline;
			justify-content: space-between;
			flex-wrap: wrap;
			gap: 0.2em 1em;
			padding: 0.45em 0;
			border-top: 1px solid $line;
		}

		div:first-child {
			border-top: none;
			padding-top: 0;
		}

		dt {
			color: var(--ui-text);
			font-weight: 700;
			letter-spacing: 0.04em;
		}

		dd {
			font-variant-numeric: tabular-nums;
		}

		dd.max {
			color: $gold;
			font-weight: 700;
		}

		/* what the risk feels like: a line of its own under its name */
		dd.feel {
			flex-basis: 100%;
			color: var(--ui-text-muted);
			font-size: 0.93em;
		}

		dt b {
			margin-left: 0.4em;
			color: $gold;
			letter-spacing: 0;
		}

		/* a name over its text */
		&.stacked {
			max-width: none;

			div {
				flex-direction: column;
				align-items: stretch;
				gap: 0.5em;
				padding: 0.8em 0;
			}

			div:first-child {
				padding-top: 0;
			}

			div:last-child {
				padding-bottom: 0;
			}
		}
	}

	/* a button as the screen writes it, then what it does */
	.buttons {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.5em 2.4em;

		@container (min-width: 760px) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		div {
			display: flex;
			align-items: center;
			gap: 0.8em;
		}

		dt {
			flex: none;
			min-width: 6.6em;
			padding: 0.3em 0.6em;
			border-radius: var(--rad-s);
			background-color: var(--ui-field);
			color: var(--ui-text);
			font-size: 0.87em;
			font-weight: 700;
			text-align: center;
			white-space: nowrap;
		}

		dd {
			line-height: 1.3;
		}
	}

	/* the return and the top prize of every mode: two grids, side by side where there is room */
	.grids {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: 1.2em 2.4em;
	}

	.grid {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;

		caption {
			padding-bottom: 0.2em;
			color: var(--ui-text);
			font-weight: 800;
			letter-spacing: 0.08em;
			text-align: left;
		}

		th,
		td {
			padding: 0.4em 0 0.4em 0.5em;
			text-align: right;
			white-space: nowrap;
		}

		tr > :first-child {
			padding-left: 0;
			text-align: left;
		}

		thead th {
			color: var(--ui-text-muted);
			font-size: 0.73em;
			font-weight: 600;
			letter-spacing: 0.1em;
			vertical-align: bottom;
			/* a long bonus name (UNBROKEN CHAIN) may take two lines */
			white-space: normal;
		}

		tbody th {
			color: var(--ui-text);
			font-weight: 700;
			letter-spacing: 0.04em;
		}

		tbody tr {
			border-top: 1px solid $line;
		}

		/* a count of numbers this level does not play */
		td.none {
			color: var(--ui-text-disabled);
		}
	}
</style>
