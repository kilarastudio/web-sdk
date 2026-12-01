<script lang="ts">
	import { stateI18nDerived } from 'state-shared';

	import config from '../game/config';

	// The multiplier ladder as the game's own meter draws it (HaulMeter): blocks, each taller and
	// a lighter gold, here with every step filled and its level written under it. With `chain` it
	// is the chain multiplier of the bonus modes: a rung for every few links, the links under it.
	type Props = { chain?: boolean };

	const props: Props = $props();
	const t = stateI18nDerived.translate;
	const GOLD = [
		'#5f4a12',
		'#7d6014',
		'#9c7917',
		'#bb921c',
		'#d9aa24',
		'#f0bc30',
		'#ffc93c',
		'#ffe08a',
	];
	const ladder = props.chain ? config.bonus.ladder : config.ladder;
	const last = ladder.length - 1;
	// what stands under a step: the streak level, or the links the chain needs for the rung
	const under = (index: number) => (props.chain ? index * config.bonus.step : index + 1);
</script>

<figure class="stairs">
	<ol style:--steps={ladder.length} data-test={props.chain ? 'chain-ladder' : 'streak-ladder'}>
		{#each ladder as step, index}
			<li>
				<b
					style:--i={index}
					style:background-color={GOLD[index]}
					style:color={index < 3 ? '#ffe9a8' : '#2e2100'}>×{step}</b
				>
				<span>{under(index)}{index === last ? '+' : ''}</span>
			</li>
		{/each}
	</ol>
	<figcaption>{props.chain ? t('LINKS') : t('STREAK LEVEL')}</figcaption>
</figure>

<style lang="scss">
	.stairs {
		margin: 0;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(var(--steps, 7), minmax(0, 1fr));
		gap: 2px;
		align-items: end;
		max-width: 520px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-variant-numeric: tabular-nums;
	}

	li {
		display: flex;
		flex-direction: column;
		text-align: center;
	}

	b {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		height: calc(2em + 0.5em * var(--i));
		padding-bottom: 0.25em;
		border-radius: var(--rad-s);
		font-size: 1.07em;
		font-weight: 700;
		line-height: 1.2;
	}

	span {
		padding-top: 0.35em;
		color: var(--ui-text-muted);
		font-size: 0.87em;
		font-weight: 600;
	}

	figcaption {
		max-width: 520px;
		padding-top: 0.1em;
		color: var(--ui-text-muted);
		font-size: 0.73em;
		font-weight: 600;
		letter-spacing: 0.1em;
		text-align: center;
	}
</style>
