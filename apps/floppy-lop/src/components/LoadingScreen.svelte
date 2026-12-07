<script lang="ts">
	import { onMount } from 'svelte';

	import { FadeContainer } from 'components-pixi';
	import { GameLoader } from 'components-ui-html';

	import { getContext } from '../game/context';
	import { art, artLoad, renderResolution } from '../game/art.svelte';
	import { loadGameFont } from '../game/gameFont';
	import { loaderHtml } from '../game/loader';
	import { loadRigs } from '../game/rig.svelte';
	import { loadScene } from '../game/scene.svelte';
	import WelcomeScreen from './WelcomeScreen.svelte';

	// The game opens in three steps after the Kilara Studio intro: the loading screen, then the
	// welcome screen (the title, the top prize and the game in three cards), which stands in the
	// meadow itself and leaves it once the player presses, so the game opens in the same meadow
	// with nothing covering it. The loading screen is HTML (game/loader.ts), already in the page
	// from the server, so it shows the moment the intro ends; GameLoader carries its bar on with the
	// load and fades it out over the welcome screen when it is full.
	// What loads: the meadow (both times of day, so Flop Time never waits for its sky), the symbols,
	// the rabbit and their rigs, the title, and the audio.
	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	let pressed = $state(false);
	let filled = $state(false);
	const stage = $derived(pressed ? 'leaving' : filled ? 'welcome' : 'loading');
	// the art is most of the wait; the audio (one sprite) the rest
	const progress = $derived(
		100 * (0.85 * artLoad.share + 0.15 * (context.stateApp.loadingProgress / 100)),
	);

	onMount(() => {
		(async () => {
			const font = document.fonts?.load(`800 64px 'Outfit Variable'`).catch(() => undefined);
			const board = Math.min(
				2.5,
				Math.max(0.3, context.stateLayoutDerived.boardLayout().scale * renderResolution() * 1.05),
			);
			const list: { key: string; resolution: number | ((viewBox: { width: number }) => number) }[] =
				[];
			for (const name of ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'])
				list.push({ key: `symbols/${name}`, resolution: board });
			for (const still of ['land', 'flop'])
				list.push({ key: `rabbit/${still}`, resolution: board });
			// the title, as wide as the welcome screen ever draws it
			list.push({
				key: 'ui/title',
				resolution: (viewBox) =>
					Math.min(
						2,
						(Math.min(canvas.width, canvas.height) * 0.75 * renderResolution()) / viewBox.width,
					),
			});
			// the meadow fills the first two fifths of the bar, the other pictures and the rigs the rest
			let meadow = 0;
			let pictures = 0;
			let rigs = 0;
			const show = () => (artLoad.share = meadow * 0.4 + pictures * 0.3 + rigs * 0.3);
			await Promise.all([
				loadGameFont(),
				loadScene((share) => ((meadow = share), show())),
				art.requestAll(list, (share) => ((pictures = share), show())),
				loadRigs((share) => ((rigs = share), show())),
			]);
			await font;
			artLoad.ready = true;
		})();
	});
</script>

<GameLoader
	html={loaderHtml()}
	{progress}
	loaded={artLoad.ready && context.stateApp.loaded}
	onend={() => (filled = true)}
/>

<FadeContainer
	show={stage === 'welcome'}
	duration={320}
	oncomplete={() => pressed && props.onloaded()}
>
	<WelcomeScreen onpress={() => stage === 'welcome' && (pressed = true)} />
</FadeContainer>
