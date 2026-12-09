<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { expoOut } from 'svelte/easing';

	import { stateBet, stateUi } from 'state-shared';
	import { bookEventAmountToCountUpCurrencyString } from 'utils-shared/amount';

	import UiLabel from './UiLabel.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		stacked?: boolean;
		// fade out while there is no win, so the spot stays empty between wins
		hideZero?: boolean;
	};

	const props: Props = $props();
	// the amount races up to a new win and slows well before it lands, so the last digits are
	// read as they settle; where the game's board has counted it already (stateUi.winCountUp
	// false) it is set at once
	const COUNT_MS = 750;
	const winBookEventAmountTween = new Tween(stateBet.winBookEventAmount, {
		duration: COUNT_MS,
		easing: expoOut,
	});
	const label = $derived(i18nDerived.win());
	const value = $derived(
		bookEventAmountToCountUpCurrencyString(
			winBookEventAmountTween.current,
			stateBet.winBookEventAmount,
		),
	);
	const hasWin = $derived(stateBet.winBookEventAmount > 0);
	const hidden = $derived(props.hideZero && !hasWin);

	$effect(() => {
		winBookEventAmountTween.set(stateBet.winBookEventAmount, {
			duration: stateUi.winCountUp ? COUNT_MS : 0,
		});
	});
</script>

<div class="label-win" class:hidden class:has-win={hasWin} aria-hidden={hidden || undefined}>
	<UiLabel {label} {value} stacked={props.stacked} />
</div>

<style lang="scss">
	/* a new win rises into its place as it fades in; it leaves by fading only */
	.label-win {
		--ui-label-name-color: var(--ui-text);

		transition:
			opacity 0.2s,
			transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1);

		&.hidden {
			opacity: 0;
			transform: translateY(0.3em);
			transition:
				opacity 0.2s,
				transform 0s 0.2s;
		}

		@media (prefers-reduced-motion: reduce) {
			transform: none !important;
		}

		&.has-win {
			--ui-label-value-color: var(--ui-win);
		}
	}
</style>
