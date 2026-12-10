<script lang="ts">
	import { onMount } from 'svelte';

	import { FadeContainer } from 'components-pixi';
	import { GameLoader } from 'components-ui-html';

	import { getContext } from '../game/context';
	import { art, artLoad, artUrl, renderResolution } from '../game/art.svelte';
	import { warmAirSources } from '../game/airborne';
	import { backgroundFormat } from '../game/background';
	import { MODES } from '../game/betModeMeta';
	import { PAYING } from '../game/constants';
	import { loadGameFont } from '../game/gameFont';
	import { loaderHtml } from '../game/loader';
	import { preloadBaseMusic } from '../game/music.svelte';
	import { loadRigs, rigSources } from '../game/rig.svelte';
	import { loadFlopScene, loadScene, sceneSources } from '../game/scene.svelte';
	import WelcomeScreen from './WelcomeScreen.svelte';

	// The game opens in three steps after the Kilara Studio intro: the loading screen, then the
	// welcome screen (the title, the top prize and the game in three cards), which stands in the
	// meadow itself and leaves it once the player presses, so the game opens in the same meadow
	// with nothing covering it. The loading screen is HTML (game/loader.ts), already in the page
	// from the server, so it shows the moment the intro ends; GameLoader carries its bar on with the
	// load and fades it out over the welcome screen when it is full.
	// What loads: the day's meadow, the symbols, the rabbit and their rigs, the title, and the
	// audio. Flop Time's meadow and the music follow while the player reads the welcome screen.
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

	// Preload HTML menu images into the browser image cache so opening any menu never flashes
	// blank pictures. Shared symbol/rabbit images are decoded after art.requestAll finishes so
	// they hit HTTP cache instead of racing Pixi's fetch in parallel.
	const decodeHtmlImages = async (keys: string[], onprogress?: (share: number) => void) => {
		let done = 0;
		onprogress?.(0);
		if (!keys.length) {
			onprogress?.(1);
			return;
		}
		await Promise.all(
			keys.map(
				(key) =>
					new Promise<void>((resolve) => {
						const img = new Image();
						const finish = () => {
							onprogress?.(++done / keys.length);
							resolve();
						};
						img.onload = () => {
							if (typeof img.decode === 'function')
								img
									.decode()
									.catch(() => {})
									.finally(finish);
							else finish();
						};
						img.onerror = finish;
						img.src = artUrl(key);
					}),
			),
		);
	};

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
			list.push({ key: 'rabbit/land', resolution: board });
			// the title, as wide as the welcome screen ever draws it
			list.push({
				key: 'ui/title',
				resolution: (viewBox) =>
					Math.min(
						2,
						(Math.min(canvas.width, canvas.height) * 0.75 * renderResolution()) / viewBox.width,
					),
			});
			const sharedArtKeys = new Set([
				...PAYING.map((symbol) => `symbols/${symbol}`),
				'symbols/S',
				'rabbit/land',
			]);
			const menuOnlyKeys = [
				...new Set(MODES.map((mode) => mode.image).filter((key) => !sharedArtKeys.has(key))),
			];
			// the meadow, rigs, symbol textures and menu art together fill the art share of the bar
			let meadow = 0;
			let pictures = 0;
			let rigs = 0;
			let menus = 0;
			const show = () =>
				(artLoad.share = meadow * 0.36 + pictures * 0.24 + rigs * 0.3 + menus * 0.1);
			await Promise.all([
				loadGameFont(),
				loadScene((share) => ((meadow = share), show()), backgroundFormat()),
				art.requestAll(list, (share) => ((pictures = share), show())),
				loadRigs((share) => ((rigs = share), show())),
				decodeHtmlImages(menuOnlyKeys, (share) => ((menus = share), show())),
			]);
			// Warm-decode the shared menu images from HTTP cache now that Pixi has fetched them
			void decodeHtmlImages([...sharedArtKeys]);
			await font;
			// Pre-upload every loaded texture source to the GPU while the loading screen is still
			// up, chunked across frames so the bar stays smooth and the first flop/roll/win never
			// stalls to upload the 3600×2560 sprite sheets.
			const renderer = context.stateApp.pixiApplication?.renderer;
			if (renderer) {
				const sources = [
					...new Set([...rigSources(), ...sceneSources(), ...art.sources(), ...warmAirSources()]),
				];
				for (let index = 0; index < sources.length; index++) {
					try {
						renderer.texture.initSource(sources[index]);
					} catch {
						// ignore an invalid or disposed source
					}
					if ((index & 3) === 3) await new Promise((resolve) => requestAnimationFrame(resolve));
				}
			}
			artLoad.ready = true;
			// While the player reads the welcome screen: Flop Time's meadow first (to the GPU as
			// well, so the sunset does not stall on an upload), then the base music and ambience.
			const late = await loadFlopScene();
			if (renderer)
				for (const source of late) {
					try {
						renderer.texture.initSource(source);
					} catch {
						// ignore an invalid or disposed source
					}
					await new Promise((resolve) => requestAnimationFrame(resolve));
				}
			preloadBaseMusic();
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
