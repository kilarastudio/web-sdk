<script lang="ts">
	import { stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { UiInfoSection } from 'components-ui-html';

	import config from '../game/config';
	import { FEATURE, FLUFFLE, MODES, modeText, modeWords } from '../game/betModeMeta';
	import { FLUFFLE_CAP } from '../game/constants';
	import { i18nDerived } from '../i18n/i18nDerived';

	// The rules, as the math implements them (math-sdk/games/floppy_rabbit/MATH.md, "Aturan yang
	// menggerakkan math", checked by verify_books.py). Costs, the top prize and the return come from
	// the game's config, and what each mode does from the mode table, not from this text. Numbers,
	// feature names and button names go in as {placeholders}, so every language keeps one whole
	// sentence to translate.
	const t = stateI18nDerived.translate;
	const social = stateUrlDerived.social();
	const { amount } = modeWords(social);
	const { betModes } = config;
	const { times, percent } = stateI18nDerived;
	const names = { feature: FEATURE, fluffle: FLUFFLE };
	const modeRows = [
		{ title: 'Base', mode: 'base' as const },
		...MODES.map(({ title, mode }) => ({ title, mode })),
	].map(({ title, mode }) => ({ title, ...betModes[mode] }));

	const sections = [
		{
			title: t('HOW TO WIN'),
			lines: [
				t('5 reels, 4 rows, 1,024 ways.'),
				t(
					'A symbol wins when it lands on 3, 4 or 5 neighbouring reels, starting from the leftmost reel, in any row of each reel.',
				),
				t(
					'A win pays the value of one way times the number of ways: the number of matching symbols on each of those reels, multiplied together.',
				),
				t('Every paying symbol pays once per spin, for its longest run of reels.'),
			],
		},
		{
			title: t('THE RABBIT'),
			lines: [
				t('The rabbit is wild and substitutes for every paying symbol. It lands on reels 2 to 5 only.'),
				t(
					'When it lands it flops over sideways, to the left or the right, onto the next cell of its row (a Flop) or the next two (a Big Flop). Every cell under it is wild.',
				),
				t(
					'It never falls onto reel 1, a pillow or another rabbit. With no room on either side it stays on its one cell.',
				),
				t('In the base game a rabbit pays ×1 and leaves after the spin.'),
			],
		},
		{
			title: FEATURE.toUpperCase(),
			lines: [
				t(
					'3, 4 or 5 pillows anywhere start {feature} with 10 free spins and 1, 2 or 3 rabbits already asleep on the board.',
					names,
				),
				t(
					'A sleeping rabbit stays where it lies for the rest of {feature}: its cells stay wild on every free spin.',
					names,
				),
				t(
					'A new rabbit lands on a cell no rabbit covers, flops over and falls asleep too.',
				),
				t('3 or more pillows during {feature} add 5 free spins.', names),
			],
		},
		{
			title: FLUFFLE.toUpperCase(),
			lines: [
				t(
					'{fluffle} is the multiplier of the sleeping rabbits: ×1 for one rabbit, doubling with every rabbit after it (×2, ×4, ×8 …), up to {cap}.',
					{ ...names, cap: `×${FLUFFLE_CAP}` },
				),
				t(
					'Ways that use at least one rabbit cell pay × {fluffle}. Other ways pay ×1.',
					names,
				),
			],
		},
		{
			title: t('NEVER ALONE'),
			lines: [
				t(
					'If {feature} started with one rabbit and no other rabbit has joined it by free spin 5, a rabbit drops in on a free cell on free spin 5 and falls asleep too.',
					names,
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
		[
			i18nDerived.autoSpin(),
			t('Plays a chosen number of rounds in a row, with optional limits. Press it again to stop.'),
		],
		[i18nDerived.turbo(), t('Plays rounds faster. Results are the same.')],
		[
			i18nDerived.buyBonus(),
			t(
				'Shows the modes: turn {first} or {second} on, or start {feature} straight away.',
				{ first: MODES[0].title, second: MODES[1].title, feature: FEATURE },
			),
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
			t('{paytable}, these rules, settings and the audio switch.', {
				paytable: i18nDerived.payTable(),
			}),
		],
		[i18nDerived.audio(), t('Mutes or unmutes all sound. Volumes are in the settings.')],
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
