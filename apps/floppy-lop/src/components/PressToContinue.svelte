<script lang="ts">
	import { onMount } from 'svelte';

	import { OnPressFullScreen } from 'components-layout';
	import { OnHotkey } from 'components-shared';
	import { stateI18nDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { gameLabel } from '../game/lettering';
	import { flourish } from '../game/motion';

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
	// when the words came on: they fade in
	let since = 0;
	$effect(() => {
		words.set(stateI18nDerived.translate('PRESS TO CONTINUE'));
		const visible = props.label ?? true;
		if (visible && !words.view.visible) since = performance.now();
		words.view.visible = visible;
	});

	const frame = (now: number) => {
		if (!words.view.visible) return;
		const canvas = context.stateLayoutDerived.canvasSizes();
		const layout = context.stateLayoutDerived.boardLayout();
		// never larger against the board than on a desktop (the smallest pop-out window)
		const height = Math.min(
			Math.max(17, Math.min(30, canvas.width * 0.022)),
			layout.panel.height * 0.075,
		);
		// under the board, never past the screen's bottom edge
		const y = props.inside
			? layout.panel.y + layout.panel.height - height * 1.9
			: Math.min(layout.panel.y + layout.panel.height + height * 1.6, canvas.height - height * 1.8);
		const beat = flourish() * (0.5 - 0.5 * Math.cos((now / PULSE_MS) * Math.PI * 2));
		const scale = Math.min(height / SIZE, (canvas.width * 0.9) / words.width());
		words.view.position.set(canvas.width / 2, y);
		words.view.scale.set(scale * (1 + 0.05 * beat));
		words.view.alpha = (0.72 + 0.28 * beat) * Math.min(1, (now - since) / 320);
	};

	onMount(() => {
		let request = 0;
		const tick = (now: number) => {
			if (!words.view.destroyed) frame(now);
			request = requestAnimationFrame(tick);
		};
		request = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(request);
	});
</script>

<OnHotkey hotkey="Space" onpress={() => props.onpress()} />
<OnPressFullScreen onpress={() => props.onpress()} />
