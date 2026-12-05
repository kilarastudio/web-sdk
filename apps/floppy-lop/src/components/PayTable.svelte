<script lang="ts">
	import { stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { UiInfoSection, UiPayCard, UiPayGrid } from 'components-ui-html';

	import config from '../game/config';
	import { artUrl } from '../game/art.svelte';
	import { FEATURE } from '../game/betModeMeta';
	import { LINES, PAYING, REELS, ROWS } from '../game/constants';
	import type { PayingSymbol } from '../game/types';

	// The paytable, in the shared menu parts: every paying symbol with what one line of 3, 4 or 5
	// pays, read from the math's own table so it can never drift from it, and the two symbols that
	// do something else: the rabbit (wild) and the pillow (scatter).
	const t = stateI18nDerived.translate;
	const social = stateUrlDerived.social();

	const rows = (symbol: PayingSymbol) =>
		(config.symbols[symbol].paytable ?? [])
			.map((entry) => Object.entries(entry)[0])
			.map(([count, value]) => ({ label: count, value: stateI18nDerived.times(value) }))
			.toReversed();
</script>

<UiInfoSection>
	<p>
		{t(
			'15 lines: a symbol wins on 3, 4 or 5 neighbouring reels of a line, starting from the leftmost reel.',
		)}
		<!-- social play is English only and may not say "pays" -->
		{social
			? 'Values are what one line wins, as multiples of the base play amount.'
			: t('Values are what one line pays, as multiples of the base bet.')}
	</p>
</UiInfoSection>

<UiPayGrid>
	{#each PAYING as symbol}
		<UiPayCard image={artUrl(`symbols/${symbol}`)} rows={rows(symbol)} />
	{/each}
	<UiPayCard image={artUrl('rabbit/land')}>
		<p>
			<strong>{t('RABBIT')}</strong>: {social
				? 'Wild, on reels 2 to 5. It substitutes for every symbol except the pillow.'
				: t('Wild, on reels 2 to 5. It substitutes for every paying symbol.')}
		</p>
		<p>
			{t('It flops over onto 1 or 2 more cells of its row, and every cell under it is wild.')}
		</p>
		<p>{t('Its number multiplies every line win that runs through it.')}</p>
	</UiPayCard>
	<UiPayCard image={artUrl('symbols/S')}>
		<p>
			<strong>{t('PILLOW')}</strong>: {t('Scatter. 3, 4 or 5 anywhere start {feature}.', {
				feature: FEATURE,
			})}
		</p>
		<p>
			{t('3 bring one rabbit asleep, 4 bring two, 5 bring three.')}
		</p>
	</UiPayCard>
</UiPayGrid>

<UiInfoSection title={t('LINES')}>
	<div class="lines">
		{#each LINES as line, index}
			<div class="line" aria-label={`${index + 1}`}>
				<span class="number">{index + 1}</span>
				<div class="grid" style:--reels={REELS}>
					{#each { length: ROWS } as _, row}
						{#each { length: REELS } as __, reel}
							<i class:on={line[reel] === row}></i>
						{/each}
					{/each}
				</div>
			</div>
		{/each}
	</div>
</UiInfoSection>

<style lang="scss">
	.lines {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(5.2em, 1fr));
		gap: 0.9em 0.7em;
	}

	.line {
		display: flex;
		flex-direction: column;
		gap: 0.25em;
	}

	.number {
		color: var(--ui-text-muted);
		font-size: 0.75em;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(var(--reels), 1fr);
		gap: 2px;

		i {
			aspect-ratio: 1;
			background: rgba(255, 255, 255, 0.1);

			&.on {
				background: var(--ui-text);
			}
		}
	}
</style>
