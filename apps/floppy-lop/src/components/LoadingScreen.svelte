<script lang="ts">
	import { onMount } from 'svelte';

	import { Container, Rectangle, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import {
		art,
		artLoad,
		getBackgroundLayout,
		loadBackgroundLayout,
		renderResolution,
	} from '../game/art.svelte';
	import { loadGameFont } from '../game/gameFont';
	import { loadRigs } from '../game/rig.svelte';
	import { FONT, PALETTE } from '../game/constants';
	import { backgroundKeys, backgroundRig } from './Background.svelte';
	import PressToContinue from './PressToContinue.svelte';

	// The game's name and a bar while the art loads: the background of the screen's format (both
	// times of day, so Flop Time never waits for its sky), the symbols and the rabbit. Then a
	// press starts the game.
	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const unit = $derived(Math.min(canvas.width / 800, canvas.height / 800));

	const BAR = { width: 360, height: 14 };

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

<Container x={canvas.width / 2} y={canvas.height / 2} scale={unit}>
	<Text
		anchor={0.5}
		y={-70}
		text="FLOPPY LOP"
		style={{
			fontFamily: FONT,
			fontSize: 76,
			fontWeight: '800',
			fill: PALETTE.kertas,
			letterSpacing: 3,
			stroke: { color: PALETTE.outline, width: 10, join: 'round' },
		}}
	/>
	<Rectangle
		anchor={0.5}
		y={30}
		width={BAR.width}
		height={BAR.height}
		backgroundColor={PALETTE.outline}
		backgroundAlpha={0.55}
	/>
	<Rectangle
		x={-BAR.width / 2}
		y={30 - BAR.height / 2}
		width={Math.max(0.01, BAR.width * artLoad.share)}
		height={BAR.height}
		backgroundColor={PALETTE.kertas}
	/>
</Container>

{#if artLoad.ready && context.stateApp.loaded}
	<PressToContinue onpress={() => props.onloaded()} />
{/if}
