<script lang="ts">
	import { stateI18nDerived, stateUrlDerived } from 'state-shared';
	import { UiInfoSection, UiPayCard, UiPayGrid } from 'components-ui-html';

	import config from '../game/config';
	import { artUrl } from '../game/art.svelte';
	import { FEATURE, FLUFFLE } from '../game/betModeMeta';
	import { PAYING } from '../game/constants';
	import type { PayingSymbol } from '../game/types';

	// The paytable, in the shared menu parts: every paying symbol with what one way of 3, 4 or 5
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
			'1,024 ways: a symbol wins on 3, 4 or 5 neighbouring reels from the leftmost reel, in any row of each reel.',
		)}
		{t(
			social
				? 'Values are what one way pays, as multiples of the base play amount.'
				: 'Values are what one way pays, as multiples of the base bet.',
		)}
	</p>
</UiInfoSection>

<UiPayGrid>
	{#each PAYING as symbol}
		<UiPayCard image={artUrl(`symbols/${symbol}`)} rows={rows(symbol)} />
	{/each}
	<UiPayCard image={artUrl('rabbit/land')}>
		<p>
			<strong>{t('RABBIT')}</strong>: {t(
				'Wild, on reels 2 to 5. It substitutes for every paying symbol.',
			)}
		</p>
		<p>
			{t(
				'It flops over onto 1 or 2 more cells of its row, and every cell under it is wild.',
			)}
		</p>
	</UiPayCard>
	<UiPayCard image={artUrl('symbols/S')}>
		<p>
			<strong>{t('PILLOW')}</strong>: {t('Scatter. 3, 4 or 5 anywhere start {feature}.', {
				feature: FEATURE,
			})}
		</p>
		<p>
			{t('3 bring one rabbit asleep, 4 bring two ({fluffle} ×2), 5 bring three ({fluffle} ×4).', {
				fluffle: FLUFFLE,
			})}
		</p>
	</UiPayCard>
</UiPayGrid>
