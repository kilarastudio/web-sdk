<script lang="ts" module>
	export type ButtonBetKey = 'spin_default' | 'spin_disabled' | 'stop_default' | 'stop_disabled';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	import { stateBet, stateBetDerived, stateModal, stateUrlDerived } from 'state-shared';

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
	// `stopButtonDone`. From then the button is a spin button again: a press is kept and the next
	// round starts the moment this one ends (2026-12-05: in quick play 7 of 16 presses fell in a
	// round's last moments, were taken as an empty stop, and the player had to press twice).
	// A game that never sends it keeps the old behaviour.
	let stopDone = $state(false);
	let queued = $state(false);
	const canQueue = () =>
		stopDone &&
		!stateBetDerived.hasAutoBetCounter() &&
		!stateBet.isSpaceHold &&
		!stateUrlDerived.replay();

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
		const next = !idle && canQueue();
		context.eventEmitter.broadcast({ type: 'soundPressBet', next });

		if (idle) betOrSayWhy();
		else if (next) queued = true;
		else stop();
	};

	// the round has ended: a kept press starts the next one, unless a sheet was opened meanwhile
	$effect(() => {
		if (!context.stateXstateDerived.isIdle()) return;
		stopDone = false;
		if (!queued) return;
		queued = false;
		if (!stateModal.modal) betOrSayWhy();
	});

	const getKey = () => {
		if (context.stateXstateDerived.isIdle()) {
			if (!stateBetDerived.isBetCostAvailable()) return 'spin_disabled';
			return 'spin_default';
		}

		if (!context.stateXstateDerived.isIdle()) {
			if (canQueue())
				return stateBetDerived.isBetCostAvailable() ? 'spin_default' : 'spin_disabled';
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
