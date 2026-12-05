<script lang="ts" module>
	export type ButtonBetKey = 'spin_default' | 'spin_disabled' | 'stop_default' | 'stop_disabled';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	import { stateBet, stateBetDerived, stateModal } from 'state-shared';

	import { getContext } from '../context';

	type Props = {
		children: Snippet<
			[
				{
					key: ButtonBetKey;
					onpress: () => void;
				},
			]
		>;
	};

	const props: Props = $props();
	const context = getContext();

	let stopDisabled = $state(false);

	// Once a round's reels are all still there is nothing left to stop; the game says so with
	// `stopButtonDone`. Until the round has truly ended (its win shown and gone) the button is a
	// spin button that waits: muted, and a press does nothing. It was a stop with nothing to stop.
	// A press is not kept for the next round (tried on 2026-12-05 and taken out the same day, user:
	// the next spin may only start when the round before has really finished).
	// A game that never sends it keeps the old behaviour.
	let stopDone = $state(false);
	const waiting = () => stopDone && !stateBetDerived.hasAutoBetCounter() && !stateBet.isSpaceHold;

	const bet = () => {
		if (stateBetDerived.activeBetMode()?.type === 'buy') stateBet.activeBetModeKey = 'BASE';
		context.eventEmitter.broadcast({ type: 'bet' });
	};

	const stop = () => {
		if (!stopDisabled) {
			if (stateBetDerived.hasAutoBetCounter()) stateBet.autoSpinsCounter = 0;
			context.eventEmitter.broadcast({ type: 'stopButtonClick' });
		}
	};

	// a round the balance cannot cover never reaches the server: say why instead ([222])
	const betOrSayWhy = () => {
		if (stateBetDerived.isBetCostAvailable()) bet();
		else stateModal.modal = { name: 'error', error: { error: 'ERR_IPB' } };
	};

	const onpress = () => {
		const idle = context.stateXstateDerived.isIdle();
		if (!idle && waiting()) return;
		context.eventEmitter.broadcast({ type: 'soundPressBet' });

		if (idle) betOrSayWhy();
		else stop();
	};

	$effect(() => {
		if (context.stateXstateDerived.isIdle()) stopDone = false;
	});

	const getKey = () => {
		if (context.stateXstateDerived.isIdle()) {
			if (!stateBetDerived.isBetCostAvailable()) return 'spin_disabled';
			return 'spin_default';
		}

		if (!context.stateXstateDerived.isIdle()) {
			if (waiting()) return 'spin_disabled';
			if (stopDisabled) return 'stop_disabled';
			if (stateBetDerived.hasAutoBetCounter()) return 'stop_default';
			if (stateBet.isTurbo) return 'stop_disabled';
			return 'stop_default';
		}

		return 'spin_default';
	};

	const key = $derived.by(getKey);

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => (stopDisabled = true),
		stopButtonEnable: () => (stopDisabled = false),
		stopButtonDone: () => (stopDone = true),
	});
</script>

{@render props.children({ key, onpress })}
