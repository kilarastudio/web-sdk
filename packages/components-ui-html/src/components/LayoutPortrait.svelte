<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicInOut } from 'svelte/easing';

	import { stateUi } from 'state-shared';

	import UiStage from './UiStage.svelte';
	import UiMenu from './UiMenu.svelte';
	import LabelBalance from './LabelBalance.svelte';
	import LabelBet from './LabelBet.svelte';
	import LabelWin from './LabelWin.svelte';
	import LabelFreeSpinCounter from './LabelFreeSpinCounter.svelte';
	import ButtonMenu from './ButtonMenu.svelte';
	import ButtonBuyBonus from './ButtonBuyBonus.svelte';
	import ButtonAutoSpin from './ButtonAutoSpin.svelte';
	import ButtonBet from './ButtonBet.svelte';
	import ButtonTurbo from './ButtonTurbo.svelte';
	import ButtonDrawer from './ButtonDrawer.svelte';
	import ButtonDecrease from './ButtonDecrease.svelte';
	import ButtonIncrease from './ButtonIncrease.svelte';
	import { getContext } from '../context';
	import { fitText } from './fitText';

	const context = getContext();

	const DRAWER_Y = {
		unfold: 0,
		fold: 600,
	};
	const drawerTween = new Tween(stateUi.drawerFold ? DRAWER_Y.fold : DRAWER_Y.unfold, {
		easing: cubicInOut,
	});

	const drawerButtonOpacity = new Tween(stateUi.drawerButtonShow ? 1 : 0);

	context.eventEmitter.subscribeOnMount({
		drawerButtonShow: async () => {
			if (!stateUi.drawerButtonShow) {
				stateUi.drawerButtonShow = true;
				await drawerButtonOpacity.set(1);
			}
		},
		drawerButtonHide: async () => {
			if (stateUi.drawerButtonShow) {
				stateUi.drawerButtonShow = false;
				await drawerButtonOpacity.set(0);
			}
		},
		drawerUnfold: async () => {
			if (stateUi.drawerFold) {
				await drawerTween.set(DRAWER_Y.unfold);
			}
		},
		drawerFold: async () => {
			if (!stateUi.drawerFold) {
				await drawerTween.set(DRAWER_Y.fold);
			}
		},
	});
</script>

<!--
	stage: 1080 wide or more, covering the canvas (UiStage fill). No dock: the controls float over
	the game, so the game's art (its character) can stand behind them. From the bottom: a footer
	with the menu, balance and bet on the left and autoplay and turbo on the right; above it the
	spin button between − and +, with the buy bonus badge at the left edge and the drawer button at
	the right edge; above that the win line. Everything above the footer folds away with the drawer.
	During free spins the counter takes the bet's place and − and + step aside. The HUD reaches up
	to the top of the win line, a stacked label about 1.9 × the font size tall, with the drawer open.
-->
<div class="layout">
	<UiStage fill insetBottom="calc(var(--win-bottom) + var(--ui-font-size) * 1.9)">
		<div class="scrim"></div>

		<!-- slides out of the screen when the drawer folds -->
		<div
			class="slide"
			style:transform="translateY({drawerTween.current}px)"
			inert={drawerTween.current !== DRAWER_Y.unfold}
		>
			<div class="buy-bonus" class:away={stateUi.menuOpen}>
				<ButtonBuyBonus />
			</div>

			<div class="spin-row" class:away={stateUi.menuOpen}>
				<div class="step" class:hidden={stateUi.freeSpinCounterShow}>
					<ButtonDecrease />
				</div>
				<ButtonBet />
				<div class="step" class:hidden={stateUi.freeSpinCounterShow}>
					<ButtonIncrease />
				</div>
			</div>
		</div>

		<!-- the win line follows the drawer down until it rests above the footer -->
		<div class="slide" style:transform="translateY(min({drawerTween.current}px, var(--win-drop)))">
			<div class="win" use:fitText>
				<LabelWin stacked hideZero />
			</div>
		</div>

		<div class="footer">
			<ButtonMenu />
			<div class="labels" use:fitText>
				<LabelBalance stacked />
				{#if stateUi.freeSpinCounterShow}
					<LabelFreeSpinCounter stacked />
				{:else}
					<LabelBet stacked />
				{/if}
			</div>
			<ButtonAutoSpin />
			<ButtonTurbo />
		</div>

		<div
			class="drawer-button"
			class:hidden={drawerButtonOpacity.current === 0}
			style:opacity={drawerButtonOpacity.current}
		>
			<ButtonDrawer disabled={!stateUi.drawerButtonShow} />
		</div>
	</UiStage>

	<UiMenu fill />
</div>

<style lang="scss">
	.layout {
		--ui-font-size: 42px;
		--ui-button-size: 108px;
		--ui-button-size-large: 236px;
		--ui-feature-size: 168px;
		--ui-label-name-color: var(--ui-text-on-art);
		/*
			No boxes in the footer: its icon buttons are bare icons standing on the scrim, like the
			labels beside them, with a dark edge of their own and their full touch target. Bodies are
			kept for the play group, which stands on open art: the spin, the buy bonus, and − and +
			(.step), which share the spin's surface and shadow so the three read as one group.
		*/
		--ui-button-bg: transparent;
		--ui-button-hover-bg: rgba(243, 244, 246, 0.14);
		--ui-icon-shadow: drop-shadow(0 1px 2px rgba(14, 16, 20, 0.85))
			drop-shadow(0 2px 8px rgba(14, 16, 20, 0.5));
		--ui-text-disabled: rgba(230, 233, 238, 0.42);
		--ui-icon-scale: 0.6;
		/* one distance from the screen's edge for everything, the bottom included */
		--edge: 40px;
		--footer-bottom: var(--edge);
		--spin-row-bottom: calc(var(--footer-bottom) + var(--ui-button-size) + 40px);
		--win-bottom: calc(var(--spin-row-bottom) + var(--ui-button-size-large) + 32px);
		/* with the drawer folded the win line rests 24px above the footer, clear of its labels */
		--win-drop: calc(var(--win-bottom) - var(--footer-bottom) - var(--ui-button-size) - 24px);
		/* the menu opens over the menu button, the first item in the footer; the play row above it
		   steps away while it is open, so the card covers none of it (user, 2026-12-05) */
		--menu-x: calc(var(--edge) + var(--ui-button-size) / 2);
		--menu-bottom: var(--footer-bottom);
		--menu-gap: 16px;

		position: absolute;
		inset: 0;
	}

	/*
		The labels stand on the game's art, so the bottom of the screen fades to dark under them:
		nearly solid behind the footer, where the scrim alone carries the text (it has no shadow),
		then easing away, gone by the top of the spin button.
	*/
	.scrim {
		--footer-top: calc(var(--footer-bottom) + var(--ui-button-size));

		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: calc(var(--spin-row-bottom) + var(--ui-button-size-large));
		background: linear-gradient(
			to top,
			var(--ui-scrim-edge),
			var(--ui-scrim-edge) calc(var(--footer-bottom) + var(--ui-button-size) * 0.5),
			var(--ui-scrim-mid) calc(var(--footer-top) + var(--ui-font-size)),
			color-mix(in srgb, var(--ui-scrim-mid) 45%, transparent) 62%,
			color-mix(in srgb, var(--ui-scrim-mid) 14%, transparent) 84%,
			transparent
		);
	}

	.slide {
		position: absolute;
		inset: 0;
	}

	.spin-row,
	.win {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
	}

	.spin-row {
		bottom: var(--spin-row-bottom);
		display: flex;
		align-items: center;
		gap: 48px;
	}

	.step {
		--ui-button-bg: var(--ui-circle-bg, #ffffff);
		--ui-button-hover-bg: var(--ui-circle-hover-bg, #f3f1ff);
		--ui-button-color: var(--ui-circle-icon, #0e1014);
		--ui-button-radius: 50%;
		--ui-button-border: 6px solid var(--ui-outline, #0e1014);
		--ui-button-shadow: var(--ui-shadow);
		--ui-icon-shadow: none;
		--ui-text-disabled: rgba(14, 16, 20, 0.35);
		--ui-icon-scale: 0.54;
	}

	.step.hidden {
		visibility: hidden;
	}

	/* while the menu is open: the menu's card stands where the play row's left end is */
	.buy-bonus,
	.spin-row {
		transition: opacity 160ms ease-out;
	}

	.away {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 110ms ease-out,
			visibility 0s 110ms;
	}

	@media (prefers-reduced-motion: reduce) {
		.buy-bonus,
		.spin-row,
		.away {
			transition: none;
		}
	}

	.buy-bonus {
		position: absolute;
		left: var(--edge);
		bottom: calc(
			var(--spin-row-bottom) + (var(--ui-button-size-large) - var(--ui-feature-size)) / 2
		);
	}

	/* a long win shrinks to fit the screen's width (fitText); it stands above the scrim */
	.win {
		--ui-label-shadow: var(--ui-text-shadow-on-art);

		bottom: var(--win-bottom);
		max-width: calc(100% - var(--edge) * 2);
	}

	.footer {
		position: absolute;
		left: var(--edge);
		right: var(--edge);
		bottom: var(--footer-bottom);
		display: flex;
		align-items: center;
		gap: 16px;
	}

	/* long amounts shrink to fit between the menu and autoplay (fitText) */
	.labels {
		--ui-label-align: start;

		flex: 1;
		display: flex;
		align-items: center;
		gap: 40px;
		min-width: 0;
		margin-left: 8px;
	}

	.drawer-button {
		position: absolute;
		right: var(--edge);
		bottom: calc(
			var(--spin-row-bottom) + (var(--ui-button-size-large) - var(--ui-button-size)) / 2
		);

		&.hidden {
			visibility: hidden;
		}
	}
</style>
