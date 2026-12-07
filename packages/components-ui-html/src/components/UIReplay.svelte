<script lang="ts">
	import type { Snippet } from 'svelte';

	import { stateUi, stateBet, stateReplay, stateModal } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import UiFadeContainer from './UiFadeContainer.svelte';
	import UiHeader from './UiHeader.svelte';
	import UiStage from './UiStage.svelte';
	import UiBar from './UiBar.svelte';
	import UiMenu from './UiMenu.svelte';
	import UiLabel from './UiLabel.svelte';
	import LabelWin from './LabelWin.svelte';
	import LabelFreeSpinCounter from './LabelFreeSpinCounter.svelte';
	import ButtonReplay from './ButtonReplay.svelte';
	import ButtonTurbo from './ButtonTurbo.svelte';
	import ButtonMenu from './ButtonMenu.svelte';
	import { fitText } from './fitText';
	import { getContext } from '../context';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		gameName: Snippet;
		logo?: Snippet;
	};

	const props: Props = $props();
	const context = getContext();
	// portrait is too narrow for PLAY inside the bar, so it sits above it
	const portrait = $derived(context.stateLayoutDerived.layoutType() === 'portrait');

	// once the game is entered, the replay's summary opens before anything plays (ModalReplay)
	let summaryShown = false;
	$effect(() => {
		if (summaryShown || context.stateLayout.showLoadingScreen) return;
		if (!stateReplay.bet || stateReplay.phase !== 'ready') return;
		summaryShown = true;
		stateModal.modal = { name: 'replay' };
	});
</script>

<UiFadeContainer>
	<UiHeader gameName={props.gameName} logo={props.logo} />

	<!-- stage: the standard size of the current layout type, e.g. 1920 × 1080 -->
	<div class="layout" class:portrait>
		<!-- the board keeps clear of the bar, and of the play button above it in portrait -->
		<UiStage
			insetBottom={portrait
				? 'calc(var(--bar-bottom) + var(--bar-height) + 32px + var(--ui-button-size))'
				: 'calc(var(--bar-bottom) + var(--bar-height))'}
		>
			{#if portrait}
				<div class="play-above">
					<ButtonReplay />
				</div>
			{/if}

			<UiBar>
				<div class="menu-btn">
					<ButtonMenu />
				</div>
				<div class="turbo-btn">
					<ButtonTurbo />
				</div>

				<div class="labels" use:fitText>
					<LabelWin stacked />
					{#if stateUi.freeSpinCounterShow}
						<LabelFreeSpinCounter stacked />
					{/if}
					<UiLabel
						stacked
						label={i18nDerived.bet()}
						value={numberToCurrencyString(stateBet.wageredBetAmount)}
					/>
					<UiLabel
						stacked
						label={`${i18nDerived.realCost()} (×${stateReplay.costMultiplier})`}
						value={numberToCurrencyString(stateBet.wageredBetAmount * stateReplay.costMultiplier)}
					/>
				</div>

				{#if !portrait}
					<ButtonReplay />
				{/if}
			</UiBar>
		</UiStage>

		<UiMenu />
	</div>
</UiFadeContainer>

<style lang="scss">
	.layout {
		--ui-font-size: 36px;
		--ui-button-size: 84px;
		--ui-button-size-large: 160px;
		--bar-width: 1440px;
		--bar-height: 112px;
		--bar-bottom: 28px;
		--bar-padding: 20px;
		/* the menu opens over the menu button, the first item in the bar */
		--menu-x: calc(50% - var(--bar-width) / 2 + var(--bar-padding) + var(--ui-button-size) / 2);
		--menu-bottom: calc(var(--bar-bottom) + (var(--bar-height) - var(--ui-button-size)) / 2);
		--menu-gap: 14px;

		position: absolute;
		inset: 0;

		&.portrait {
			--bar-width: 1032px;
			--bar-bottom: 40px;
		}
	}

	.menu-btn {
		--ui-icon-scale: 0.84;

		display: flex;
	}

	.turbo-btn {
		--ui-button-size: 64px;
		--ui-button-bg: var(--ui-circle-bg, #ffffff);
		--ui-button-hover-bg: var(--ui-circle-hover-bg, #f3f1ff);
		--ui-button-color: var(--ui-circle-icon, #0e1014);
		--ui-button-radius: 50%;
		--ui-button-border: 4px solid var(--ui-outline, #0e1014);
		--ui-button-shadow: var(--ui-shadow-contact);
		--ui-button-active-bg: var(--ui-accent-deep, #6b4eff);
		--ui-button-active-hover-bg: var(--ui-feature-hover-bg, #7c63ff);
		--ui-button-active-color: #ffffff;
		--ui-icon-scale: 0.64;

		display: flex;
	}

	.labels {
		--ui-label-name-color: var(--ui-accent);

		display: flex;
		flex: 1;
		justify-content: space-around;
		align-items: center;
		gap: 20px;
		min-width: 0;
	}

	.play-above {
		position: absolute;
		left: 50%;
		bottom: calc(var(--bar-bottom) + var(--bar-height) + 32px);
		transform: translateX(-50%);
	}
</style>
