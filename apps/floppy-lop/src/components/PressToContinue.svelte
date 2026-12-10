<script lang="ts">
	import { onMount } from 'svelte';

	import { OnPressFullScreen } from 'components-layout';
	import { OnHotkey } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { gameLabel } from '../game/lettering';
	import { clamp01, flourish, onFrame } from '../game/motion';
	import { pressSlot } from '../game/pressSlot';

	type Props = {
		onpress: () => void;
		// false: a press is taken without the words being shown (skipping a win's count)
		label?: boolean;
		// true: the words stand on the board's panel, near its bottom edge (on the win scene's
		// blanket), where the HUD can never cover them
		inside?: boolean;
	};

	const props: Props = $props();
	const context = getContext();

	// The words are in the game's letters and never stand still: they swell and fade a little,
	// slowly, so a screen that waits for a press shows that it waits.
	const SIZE = 100;
	const PULSE_MS = 1700;
	const words = gameLabel(SIZE);
	words.view.visible = false;
	addLayer(words.view);
	// when the words came on (they fade in) and when they were taken off (they fade out quickly,
	// so they are gone before what the press sets moving reaches them: 2026-12-07, the total's
	// amount fell through them on its way out)
	let since = 0;
	let off = 0;
	const OUT_MS = 140;
	let cachedCanvas = context.stateLayoutDerived.canvasSizes();
	let cachedLayout = context.stateLayoutDerived.boardLayout();
	$effect(() => {
		cachedCanvas = context.stateLayoutDerived.canvasSizes();
		cachedLayout = context.stateLayoutDerived.boardLayout();
	});
	$effect(() => {
		words.set(stateI18nDerived.translate('PRESS TO CONTINUE'));
		const visible = props.label ?? true;
		if (visible && (!words.view.visible || off)) {
			since = performance.now();
			off = 0;
			// unseen until the next frame has placed and sized them: shown at once they stood for one
			// frame at full size in the screen's corner (blind review 2026-12-08, the Flop Time intro)
			words.view.alpha = 0;
			words.view.visible = true;
		} else if (!visible && words.view.visible && !off) off = performance.now();
	});

	const frame = (now: number) => {
		if (!words.view.visible) return;
		const fading = off ? 1 - clamp01((now - off) / OUT_MS) : 1;
		if (fading <= 0) {
			words.view.visible = false;
			return;
		}
		const slot = pressSlot(cachedCanvas, cachedLayout.panel, props.inside ?? false);
		const beat = flourish() * (0.5 - 0.5 * Math.cos((now / PULSE_MS) * Math.PI * 2));
		const scale = Math.min(slot.height / SIZE, (cachedCanvas.width * 0.9) / words.width());
		words.view.position.set(cachedCanvas.width / 2, slot.y);
		words.view.scale.set(scale * (1 + 0.05 * beat));
		words.view.alpha = (0.72 + 0.28 * beat) * Math.min(1, (now - since) / 320) * fading;
	};

	onMount(() =>
		onFrame((now) => {
			if (!words.view.destroyed) frame(now);
		}),
	);
</script>

<OnHotkey hotkey="Space" onpress={() => props.onpress()} />
<OnPressFullScreen onpress={() => props.onpress()} />
