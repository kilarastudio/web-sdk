<script lang="ts">
	import { onMount } from 'svelte';

	import { FadeContainer } from 'components-pixi';
	import { GameLoader } from 'components-ui-html';

	import { getContext } from '../game/context';
	import {
		art,
		artLoad,
		getBackgroundLayout,
		loadBackgroundLayout,
		renderResolution,
	} from '../game/art.svelte';
	import { loadGameFont } from '../game/gameFont';
	import { loaderHtml } from '../game/loader';
	import { loadRigs } from '../game/rig.svelte';
	import { backgroundKeys, backgroundRig } from './Background.svelte';
	import WelcomeScreen from './WelcomeScreen.svelte';

	// The game opens in three steps after the Kilara Studio intro: the loading screen, then the
	// welcome screen (the title, the top prize and the game in three cards), which stands in the
	// meadow itself and leaves it once the player presses, so the game opens in the same meadow
	// with nothing covering it. The loading screen is HTML (game/loader.ts), already in the page
	// from the server, so it shows the moment the intro ends; GameLoader carries its bar on with the
	// load and fades it out over the welcome screen when it is full.
	// What loads: the background of the screen's format (both times of day, so Flop Time never
	// waits for its sky), the symbols, the rabbit and their rigs, the title, and the audio.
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
			const font = document.fonts?.load(`800 64px 'Geist Variable'`).catch(() => undefined);
			await loadBackgroundLayout();
			const format = context.stateLayoutDerived.layoutType() === 'portrait' ? 'tall' : 'wide';
			const place = getBackgroundLayout()[format];
			const [width, height] = place.size;
			const cover = Math.max(canvas.width / width, canvas.height / height);
			const full = Math.min(1.5, cover * renderResolution());
			const sprite = (size: number) => (viewBox: { width: number }) =>
				(size * cover * renderResolution()) / viewBox.width;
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
			for (const set of ['base', 'flop'] as const) {
				const keys = backgroundKeys(set, format);
				list.push({ key: keys.sky, resolution: full }, { key: keys.land, resolution: full });
				const sun = place.sun[set];
				if (sun) list.push({ key: keys.sun, resolution: sprite(sun[2]) });
				const moon = place.moon[set];
				if (moon) list.push({ key: keys.moon, resolution: sprite(moon.start[2]) });
				for (const [name, , , size] of place.clouds)
					list.push({ key: keys.cloud(name), resolution: sprite(size) });
			}
			// the pictures fill the first two thirds of the bar, the rigs the rest
			let pictures = 0;
			let rigs = 0;
			const show = () => (artLoad.share = pictures * 0.66 + rigs * 0.34);
			await Promise.all([
				loadGameFont(),
				art.requestAll(list, (share) => ((pictures = share), show())),
				loadRigs(
					(share) => ((rigs = share), show()),
					[backgroundRig('base', format), backgroundRig('flop', format)],
				),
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
