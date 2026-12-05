<script lang="ts">
	import { stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { UiInfoSection } from 'components-ui-html';

	import config from '../game/config';
	import { FEATURE, FLUFFLE, MODES, modeText, modeWords } from '../game/betModeMeta';
	import { NEVER_ALONE_SPIN, NUMBER_CAP } from '../game/constants';
	import { i18nDerived } from '../i18n/i18nDerived';

	// The rules, as the math implements them (math-sdk/games/floppy_lop/MATH.md, "Aturan yang
	// menggerakkan math", checked by verify_books.py). Costs, the top prize and the return come from
	// the game's config, and what each mode does from the mode table, not from this text. Numbers,
	// feature names and button names go in as {placeholders}, so every language keeps one whole
	// sentence to translate.
	const t = stateI18nDerived.translate;
	const social = stateUrlDerived.social();
	// Social play is English only and may not say pay, paid or bought: a line that would has its
	// social wording beside it, untranslated.
	const { amount } = modeWords(social);
	const { betModes } = config;
	const { times, percent } = stateI18nDerived;
	const names = { feature: FEATURE };
	const modeRows = [
		{ title: 'Base', mode: 'base' as const },
		...MODES.map(({ title, mode }) => ({ title, mode })),
	].map(({ title, mode }) => ({ title, ...betModes[mode] }));

	const sections = [
		{
			title: t('HOW TO WIN'),
			lines: [
				t('5 reels, 5 rows, 15 fixed lines.'),
				t(
					'A line wins when the same symbol lands on it on 3, 4 or 5 neighbouring reels, starting from the leftmost reel.',
				),
				social
					? 'Each line wins once per spin, for its longest run. Wins on different lines are added together.'
					: t(
							'Each line pays once per spin, for its longest run. Wins on different lines are added together.',
						),
				t('The lines are shown in the {paytable} above.', { paytable: i18nDerived.payTable() }),
			],
		},
		{
			title: t('THE RABBIT'),
			lines: [
				social
					? 'The rabbit is wild and substitutes for every symbol except the pillow. It lands on reels 2 to 5 only.'
					: t(
							'The rabbit is wild and substitutes for every paying symbol. It lands on reels 2 to 5 only.',
						),
				t(
					'When it lands it flops over sideways, to the left or the right, onto the next cell of its row (a Flop) or the next two (a Big Flop). Every cell under it is wild.',
				),
				t(
					'It never falls onto reel 1, a pillow or another rabbit. With no room on either side it stays on its one cell.',
				),
				t(
					'Every rabbit carries a number. A line win that runs through a rabbit is multiplied by its number. If the line runs through several rabbits, their numbers are added together first.',
				),
				t('A rabbit counts once on a line, however many of its cells the line uses.'),
				t(
					'Base game numbers: a Flop rabbit, or one with no room to fall, carries ×2, ×3, ×5, ×10, ×25, ×50 or ×100. A Big Flop rabbit carries ×3, ×5, ×10, ×25, ×50 or ×100.',
				),
				t('In the base game a rabbit leaves after the spin.'),
			],
		},
		{
			title: FEATURE.toUpperCase(),
			lines: [
				t(
					'3, 4 or 5 pillows anywhere start {feature} with 7 free spins and 1, 2 or 3 rabbits already asleep on the board.',
					names,
				),
				t(
					'A sleeping rabbit stays where it lies for the rest of {feature}: its cells stay wild and it keeps its number.',
					names,
				),
				t(
					'3 pillows: one rabbit, numbered like any new rabbit in {feature}. 4 pillows: two rabbits, each ×5 to ×500. 5 pillows: three rabbits, each ×10 to ×500.',
					names,
				),
				t('A new rabbit lands on a cell no rabbit covers, flops over and falls asleep too.'),
				t('A new rabbit in {feature} carries ×2, ×3, ×5, ×25, ×50, ×100, ×250 or ×500.', names),
				t(
					'3 or more pillows during {feature} add 5 free spins. Pillows under a sleeping rabbit do not count.',
					names,
				),
				social
					? "In an instantly triggered round the pillows land on a normal spin first, and that spin's wins count too."
					: t(
							'In a bought round the pillows land on a normal spin first, and that spin pays its wins too.',
						),
			],
		},
		{
			title: FLUFFLE.toUpperCase(),
			lines: [
				// the mechanic and the 1,000× mode share the name: say where the mechanic plays
				t('{fluffle} is part of every {feature}, not only the {fluffle} mode.', {
					...names,
					fluffle: FLUFFLE,
				}),
				t(
					'Every new rabbit that falls asleep doubles the number of every rabbit already asleep, up to {cap}, and adds 1 free spin.',
					{ cap: times(NUMBER_CAP) },
				),
				social
					? 'Rabbits fall one at a time, reel by reel from reel 2 and top to bottom. Each doubling happens before the line wins of that spin are added up.'
					: t(
							'Rabbits fall one at a time, reel by reel from reel 2 and top to bottom. Each doubling happens before the lines of that spin are paid.',
						),
			],
		},
		{
			title: t('NEVER ALONE'),
			lines: [
				t(
					'If {feature} started with one rabbit and no other rabbit has joined it by free spin {spin}, a rabbit drops in on that spin, on a cell of reels 2 to 5 with no pillow or rabbit. It falls asleep, doubles the first rabbit and adds 1 free spin like any new rabbit.',
					{ ...names, spin: NEVER_ALONE_SPIN },
				),
			],
		},
		{
			title: t('MODES'),
			lines: MODES.map(({ title, mode, rule }) =>
				t('{mode} ({cost} {amount}): {rule}', {
					mode: title,
					cost: times(betModes[mode].cost),
					amount,
					rule: modeText(rule),
				}),
			),
		},
	];

	const controls = [
		[i18nDerived.bet(), t('Plays one round. Press SPACE to do the same.')],
		[
			i18nDerived.stop(),
			t(
				'Takes the place of the {button} button while a round plays. Press it to stop the reels at once and, during autoplay, to end it. The result does not change.',
				{ button: i18nDerived.bet() },
			),
		],
		[
			'− / +',
			t(
				'Lower or raise the {amount}. Every win scales with it. Press the amount itself to pick it from a list.',
				{ amount },
			),
		],
		[i18nDerived.max(), t('In the list of amounts, the highest {amount}.', { amount })],
		[
			i18nDerived.confirm(),
			t('Sets the {amount} picked in the list. In {bonus}, starts or turns on the mode picked.', {
				amount,
				bonus: i18nDerived.buyBonus(),
			}),
		],
		[
			i18nDerived.autoSpin(),
			t('Plays a chosen number of rounds in a row, with optional limits. Press it again to stop.'),
		],
		[
			i18nDerived.startAutoplay(),
			t('Starts autoplay with the number of rounds and the limits chosen.'),
		],
		[i18nDerived.turbo(), t('Plays rounds faster. Results are the same.')],
		[
			i18nDerived.buyBonus(),
			t('Shows the modes: turn {first} or {second} on, or start {feature} straight away.', {
				first: MODES[0].title,
				second: MODES[1].title,
				feature: FEATURE,
			}),
		],
		[
			i18nDerived.disable(),
			t(
				'Takes the place of the {button} button while {first} or {second} is on. Press it to turn the mode off.',
				{ button: i18nDerived.buyBonus(), first: MODES[0].title, second: MODES[1].title },
			),
		],
		[
			i18nDerived.menu(),
			t('{info} (the {paytable} and these rules), settings and the audio switch.', {
				info: i18nDerived.info(),
				paytable: i18nDerived.payTable(),
			}),
		],
		[
			i18nDerived.info(),
			t('Opens the {paytable} and these rules.', { paytable: i18nDerived.payTable() }),
		],
		[i18nDerived.settings(), t('Sets the master, music and sound effect volumes.')],
		[i18nDerived.audio(), t('Mutes or unmutes all sound. Volumes are in the settings.')],
		[i18nDerived.menuExit(), t('Closes the menu.')],
		['×', t('Closes the open panel. Pressing outside it or ESC does the same.')],
	];

	const general = [
		t('The most a round can win is {multiplier} the base {amount}. Reaching it ends the round.', {
			multiplier: times(betModes.base.max_win),
			amount,
		}),
		t(
			'The return to player is the theoretical share of all play returned as wins over a very large number of rounds. Any one session can return more or less.',
		),
		t(
			'Every round is decided and settled by the game server when it starts. Pictures, animations and amounts on screen only show that result.',
		),
		t(
			'If the connection is lost during a round, the round is still completed on the server. Reload the game to see its result.',
		),
		t('A malfunction voids all wins and plays.'),
		t('A consistent internet connection is required.'),
		t(
			'The game display is not representative of any physical device and is for illustrative purposes only.',
		),
		t('TM and © 2026 Engine.'),
	];
</script>

{#each sections as section}
	<UiInfoSection title={section.title}>
		{#each section.lines as line}
			<p>{line}</p>
		{/each}
	</UiInfoSection>
{/each}

<UiInfoSection title={t('RETURN AND TOP PRIZE')}>
	<table>
		<thead>
			<tr>
				<th>{t('MODE')}</th>
				<!-- the price of a mode as a multiple of the bet; social play has no "cost" -->
				<th>{social ? 'PLAY AMOUNT' : t('COST')}</th>
				<th>{i18nDerived.rtp()}</th>
				<th>{i18nDerived.maxWin()}</th>
			</tr>
		</thead>
		<tbody>
			{#each modeRows as row}
				<tr>
					<td>{row.title}</td>
					<td>{times(row.cost)}</td>
					<td>{percent(row.rtp)}</td>
					<td>{times(row.max_win)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</UiInfoSection>

<UiInfoSection title={t('HOW TO PLAY')}>
	<dl>
		{#each controls as [control, does]}
			<div>
				<dt>{control}</dt>
				<dd>{does}</dd>
			</div>
		{/each}
	</dl>
</UiInfoSection>

<UiInfoSection title={t('GENERAL')}>
	{#each general as line}
		<p>{line}</p>
	{/each}
</UiInfoSection>

<style lang="scss">
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}

	th {
		color: var(--ui-text-muted);
		font-size: 0.75em;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-align: left;
	}

	th,
	td {
		padding: 0.3em 0.6em 0.3em 0;
	}

	td:first-child {
		color: var(--ui-text);
		font-weight: 700;
	}

	tbody tr + tr td {
		border-top: 1px solid rgba(255, 255, 255, 0.08);
	}

	dl {
		display: flex;
		flex-direction: column;
		gap: 0.45em;
		margin: 0;

		div {
			display: grid;
			grid-template-columns: 8.5em minmax(0, 1fr);
			gap: 0.8em;
		}
	}

	dt {
		color: var(--ui-text);
		font-weight: 700;
	}

	dd {
		margin: 0;
	}
</style>
