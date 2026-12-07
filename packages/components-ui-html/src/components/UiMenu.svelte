<script lang="ts">
	import { fade } from 'svelte/transition';

	import { stateModal, stateUi } from 'state-shared';

	import UiStage from './UiStage.svelte';
	import ButtonInfo from './ButtonInfo.svelte';
	import ButtonSettings from './ButtonSettings.svelte';
	import ButtonSoundSwitch from './ButtonSoundSwitch.svelte';
	import ButtonMenuClose from './ButtonMenuClose.svelte';

	type Props = {
		// the layout's stage covers the canvas (UiStage fill), so --menu-x is measured from its edge
		fill?: boolean;
	};

	const props: Props = $props();

	// a sheet or modal opened from the menu takes its place, so the menu's rows do not show beside it
	$effect(() => {
		if (stateModal.modal !== null) stateUi.menuOpen = false;
	});
</script>

<!--
	App-style popover: a card of labelled rows above the menu button, with the close button taking
	the menu button's place. The layout sets --menu-x (centre of the menu button), --menu-bottom
	(its bottom edge) and --menu-gap, in stage pixels; a layout with something above the menu
	button sets --menu-direction: row-reverse and --menu-align: flex-end, so the card opens beside
	the close button instead, its foot level with the button's. It opens by rising a little out of
	the menu button as it fades in, its rows following one after another, and closes with a short
	fade.
-->
{#if stateUi.menuOpen}
	<div
		class="ui-menu-backdrop"
		role="presentation"
		onclick={() => (stateUi.menuOpen = false)}
		out:fade={{ duration: 110 }}
	></div>

	<UiStage fill={props.fill}>
		<div class="ui-menu" out:fade|global={{ duration: 110 }}>
			<nav class="ui-menu-card">
				<ButtonInfo />
				<ButtonSettings />
				<ButtonSoundSwitch />
			</nav>
			<ButtonMenuClose />
		</div>
	</UiStage>
{/if}

<style lang="scss">
	.ui-menu-backdrop {
		position: absolute;
		inset: 0;
		background-color: var(--ui-scrim);
		cursor: pointer;
		pointer-events: auto;
	}

	.ui-menu {
		--ui-button-bg: var(--ui-surface-raised);

		position: absolute;
		left: calc(var(--menu-x) - var(--ui-button-size) / 2);
		bottom: var(--menu-bottom);
		display: flex;
		flex-direction: var(--menu-direction, column);
		align-items: var(--menu-align, flex-start);
		gap: var(--menu-gap);
	}

	.ui-menu-card {
		--ui-row-height: calc(var(--ui-button-size) * 0.92);
		--ui-button-hover-bg: var(--ui-field);

		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: calc(var(--ui-font-size) * 9.5);
		padding: 10px;
		border: 2px solid rgba(255, 255, 255, 0.1);
		border-radius: var(--ui-radius, 12px);
		background-color: var(--ui-surface-raised);
		box-shadow: var(--ui-shadow);
		animation: menu-in 200ms cubic-bezier(0.2, 0.9, 0.3, 1) both;

		/* the rows follow the card, top to bottom */
		> :global(*) {
			animation: menu-row-in 220ms cubic-bezier(0.2, 0.9, 0.3, 1) both;
		}

		@for $row from 1 through 6 {
			> :global(:nth-child(#{$row})) {
				animation-delay: #{20 + $row * 22}ms;
			}
		}
	}

	.ui-menu-backdrop {
		animation: menu-fade 160ms ease-out both;
	}

	@keyframes menu-in {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
	}

	@keyframes menu-row-in {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}

	@keyframes menu-fade {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ui-menu-card,
		.ui-menu-card > :global(*),
		.ui-menu-backdrop {
			animation: none;
		}
	}
</style>
