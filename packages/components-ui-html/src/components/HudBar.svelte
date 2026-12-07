<script lang="ts">
	import { stateUi } from 'state-shared';

	import UiStage from './UiStage.svelte';
	import UiBar from './UiBar.svelte';
	import UiMenu from './UiMenu.svelte';
	import LabelBalance from './LabelBalance.svelte';
	import LabelWin from './LabelWin.svelte';
	import LabelFreeSpinCounter from './LabelFreeSpinCounter.svelte';
	import BetStepper from './BetStepper.svelte';
	import ButtonMenu from './ButtonMenu.svelte';
	import ButtonBuyBonus from './ButtonBuyBonus.svelte';
	import ButtonAutoSpin from './ButtonAutoSpin.svelte';
	import ButtonBet from './ButtonBet.svelte';
	import ButtonTurbo from './ButtonTurbo.svelte';
	import { fitText } from './fitText';

	type Props = {
		// desktop (mouse): the bet's ▲ ▼ stacked beside the amount, and autoplay over turbo in one
		// column. Otherwise (tablet, touch) − and + beside the amount and autoplay and turbo in a row:
		// stacked halves would be too small for a finger.
		stackedControls?: boolean;
	};

	const props: Props = $props();
</script>

<!--
	The dock, left to right: menu, balance, win (hidden while it is zero), then the play group on
	the right: bet (with outer chevrons and a bet-level bar), the white spin button overlapping the
	dock, and circular autoplay + turbo buttons. During free spins the counter takes the bet's
	place. Buy bonus sits as a rounded violet badge left of the dock.
-->
<UiStage
	insetBottom="calc(var(--bar-bottom) + (var(--bar-height) + var(--ui-button-size-large)) / 2)"
>
	<UiBar>
		<!-- left of the dock -->
		<div class="buy-bonus">
			<ButtonBuyBonus />
		</div>

		<div class="dock">
			<div class="side money">
				<ButtonMenu />
				<div class="labels" use:fitText>
					<LabelBalance stacked />
					<LabelWin stacked hideZero />
				</div>
			</div>

			<div class="side play" class:stacked={props.stackedControls}>
				<div class="bet">
					{#if stateUi.freeSpinCounterShow}
						<div class="free-spins">
							<LabelFreeSpinCounter stacked />
						</div>
					{:else}
						<BetStepper stacked={props.stackedControls} />
					{/if}
				</div>
				<div class="spin">
					<ButtonBet />
				</div>
				<div class="controls">
					<div class="autoplay">
						<ButtonAutoSpin />
					</div>
					<div class="turbo">
						<ButtonTurbo />
					</div>
				</div>
			</div>
		</div>
	</UiBar>
</UiStage>

<UiMenu />

<style lang="scss">
	.dock {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 20px;
		width: 100%;
		height: 100%;
	}

	.side {
		display: flex;
		align-items: center;
		min-width: 0;
	}

	/* takes the room the play group leaves; long amounts shrink to fit it (fitText) */
	.money {
		--ui-button-size: 84px;
		--ui-icon-scale: 0.84;

		flex: 1;
		gap: 10px;
	}

	.labels {
		--ui-label-align: start;

		flex: 1;
		display: flex;
		align-items: center;
		gap: 32px;
		min-width: 0;
		margin-left: 8px;
	}

	.play {
		flex-shrink: 0;
		gap: 12px;
	}

	.bet {
		display: flex;
		align-items: center;
	}

	.free-spins {
		padding-right: 8px;
	}

	/* sits directly over the dock, overlapping evenly above and below */
	.spin {
		position: relative;
		z-index: 2;
		display: flex;
		justify-content: center;
		align-items: center;
		align-self: stretch;
	}

	/* circular white buttons matching the spin button's high-contrast style */
	.controls {
		--ui-button-bg: var(--ui-circle-bg, #ffffff);
		--ui-button-hover-bg: var(--ui-circle-hover-bg, #f3f1ff);
		--ui-button-color: var(--ui-circle-icon, #0e1014);
		--ui-button-radius: 50%;
		--ui-button-border: calc(var(--ui-button-size) * 0.065) solid var(--ui-outline, #0e1014);
		--ui-button-shadow: var(--ui-shadow-contact);
		--ui-button-active-bg: var(--ui-accent-deep, #6b4eff);
		--ui-button-active-hover-bg: var(--ui-feature-hover-bg, #7c63ff);
		--ui-button-active-color: #ffffff;
		--ui-icon-scale: 0.6;

		display: flex;
		align-items: center;
		gap: 10px;
	}

	/* autoplay over turbo: two crisp circles stacked right of the spin button */
	.stacked {
		.controls {
			--ui-button-size: 52px;
			--ui-button-border: 3.5px solid var(--ui-outline, #0e1014);
			--ui-icon-scale: 0.66;

			flex-direction: column;
			gap: 4px;
		}
	}

	.buy-bonus {
		position: absolute;
		top: 50%;
		right: calc(100% + 18px);
		translate: 0 -50%;
	}
</style>
