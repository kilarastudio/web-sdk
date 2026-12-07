<script lang="ts">
	import HudBar from './HudBar.svelte';
</script>

<!-- stage: 1920 × 1080 -->
<div class="layout">
	<HudBar stackedControls />
</div>

<style lang="scss">
	.layout {
		--ui-font-size: 36px;
		--ui-button-size: 76px;
		--ui-button-size-large: 160px;
		--ui-feature-size: 132px;
		/*
			the contents at usual amounts plus room for a win as long as the balance, and no more, so
			the balance and the bet sit close to the spin; longer amounts shrink to fit
		*/
		--bar-width: 1120px;
		--bar-height: 112px;
		--bar-bottom: 28px;
		/* horizontal inset inside the dock */
		--bar-padding: 18px;
		--stepper-height: 86px;
		/* the menu opens over the menu button, the first item in the dock */
		--menu-x: calc(50% - var(--bar-width) / 2 + var(--bar-padding) + var(--ui-button-size) / 2);
		--menu-bottom: calc(var(--bar-bottom) + (var(--bar-height) - var(--ui-button-size)) / 2);
		--menu-gap: 14px;

		position: absolute;
		inset: 0;
	}
</style>
