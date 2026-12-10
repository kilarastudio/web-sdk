<script lang="ts" module>
	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		| { type: 'freeSpinIntroUpdate'; totalFreeSpins: number; rabbits: number };
</script>

<script lang="ts">
	import { FadeContainer } from 'components-pixi';
	import { stateI18nDerived } from 'state-shared';
	import { waitForResolve } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { FEATURE } from '../game/betModeMeta';
	import FlopTimeIntroScene from './FlopTimeIntroScene.svelte';
	import PressToContinue from './PressToContinue.svelte';

	// Flop Time is announced over the meadow (FlopTimeIntroScene): its name, its free spins, and
	// the rabbits the pillows bring, asleep. It waits for a press; during autoplay it goes on by
	// itself, after the last rabbit has landed.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const AUTO_CONTINUE = 2800;

	let show = $state(false);
	let freeSpins = $state(0);
	let rabbits = $state(1);
	let oncomplete = $state(() => {});
	// "press to continue" is shown once the rabbits have landed; a press before that is taken too
	let asking = $state(false);
	const ASK_AFTER = (count: number) => 1500 + 240 * Math.min(5, Math.max(1, count));
	// counts the features announced: each gets a scene of its own
	let run = $state(0);

	context.eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => (show = true),
		freeSpinIntroHide: () => (show = false),
		freeSpinIntroUpdate: async (emitterEvent) => {
			freeSpins = emitterEvent.totalFreeSpins;
			rabbits = emitterEvent.rabbits;
			run++;
			asking = false;
			const ask = setTimeout(() => (asking = true), ASK_AFTER(rabbits));
			let autoTimer: ReturnType<typeof setTimeout> | undefined;
			await waitForResolve((resolve) => {
				oncomplete = resolve;
				if (context.stateXstateDerived.isAutoBetting())
					autoTimer = setTimeout(resolve, AUTO_CONTINUE);
			});
			clearTimeout(ask);
			if (autoTimer !== undefined) clearTimeout(autoTimer);
		},
	});
</script>

<FadeContainer {show}>
	{#if run}
		{#key run}
			<FlopTimeIntroScene
				title={FEATURE.toUpperCase()}
				{freeSpins}
				words={t('FREE SPINS')}
				{rabbits}
			/>
		{/key}
	{/if}

	<PressToContinue inside label={asking && show} onpress={() => oncomplete()} />
</FadeContainer>
