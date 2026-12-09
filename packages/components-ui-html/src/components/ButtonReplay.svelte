<script lang="ts">
	import { stateReplay, stateReplayDerived } from 'state-shared';

	import UiIcon from './UiIcon.svelte';
	import { getContext } from '../context';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();
	const disabled = $derived(
		!stateReplay.bet || stateReplay.phase === 'playing' || !context.stateXstateDerived.isIdle(),
	);
	const label = $derived(
		stateReplay.phase === 'ready'
			? i18nDerived.play()
			: stateReplay.phase === 'playing'
				? i18nDerived.playing()
				: i18nDerived.playAgain(),
	);

	const onpress = () => {
		if (disabled || !stateReplayDerived.start()) return;
		context.eventEmitter.broadcast({ type: 'resumeBet' });
	};
</script>

<!-- while the round plays the button is a status, not an action: it stays readable on the art -->
<button
	type="button"
	class="button-replay"
	class:playing={stateReplay.phase === 'playing'}
	{disabled}
	onclick={onpress}
>
	<UiIcon name={stateReplay.phase === 'finished' ? 'playAgain' : 'play'} />
	{label}
</button>

<style lang="scss">
	.button-replay {
		display: flex;
		flex-shrink: 0;
		justify-content: center;
		align-items: center;
		gap: 0.45em;
		min-width: 260px;
		height: 82px;
		padding: 0 1.2em;
		border: 4px solid var(--ui-outline, #0e1014);
		border-radius: calc(var(--ui-radius, 16px) * 0.8);
		background-color: var(--ui-accent-deep, #6b4eff);
		box-shadow:
			0 0 0 2px #ffffff,
			var(--ui-shadow-contact);
		color: #ffffff;
		font-family: inherit;
		font-size: 28px;
		font-weight: 800;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;
		transition:
			background-color 0.15s ease-out,
			color 0.15s ease-out;

		@media (hover: hover) {
			&:not(:disabled):hover {
				background-color: #7c63ff;
			}
		}

		&:disabled {
			border-color: var(--ui-outline, #0e1014);
			background-color: var(--ui-disabled-bg);
			box-shadow: none;
			color: var(--ui-text-disabled);
			cursor: not-allowed;
		}

		&.playing:disabled {
			background-color: var(--ui-surface, rgba(14, 16, 20, 0.86));
			color: var(--ui-text-muted, #c2c8d4);
			cursor: default;
		}

		&:not(:disabled):active {
			background-color: #583be8;
		}
	}
</style>
