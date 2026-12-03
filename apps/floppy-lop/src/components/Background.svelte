<script lang="ts" module>
	// the files of one time of day in one format
	export const backgroundKeys = (set: 'base' | 'flop', format: 'wide' | 'tall') => ({
		sky: `bg/${set}/${format}/sky`,
		land: `bg/${set}/${format}/land`,
		sun: `bg/${set}/${format}/sun`,
		moon: `bg/${set}/${format}/moon`,
		cloud: (name: string) => `bg/${set}/${format}/${name}`,
		far: `bg/${set}/${format}/far`,
	});
	// the tree and hammock rig of one time of day in one format
	export const backgroundRig = (set: 'base' | 'flop', format: 'wide' | 'tall') =>
		`bg_${format}_${set === 'base' ? 'day' : 'flop'}`;
</script>

<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount } from 'svelte';

	import { BaseSprite, Container, Rectangle } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { art, getBackgroundLayout, renderResolution } from '../game/art.svelte';
	import { world } from '../game/world.svelte';
	import { lerp, mixColor } from '../game/motion';
	import { backgroundCover, backgroundFormat } from '../game/background';
	import { PALETTE } from '../game/constants';
	import BackgroundRig from './BackgroundRig.svelte';

	// The lazy rabbit's home (style.md, Background): one place at two times of day, midday for the
	// base game and late afternoon for Flop Time, each a set of layers in two formats (wide for
	// desktop, tablet and sideways phones, tall for phones held upright). It covers the screen
	// with its right edge and its bottom in view, where the tree and the hammock are. Flop Time's
	// set fades in over the base set (world.mix); in Flop Time the dusk tint deepens and the moon
	// climbs a step every free spin, and a retrigger lifts the sun back a step.
	// The sky has depth (user, 2026-12-03: "langit, awan, dan mataharinya terlalu flat"): a real
	// gradient, a sun and clouds drawn with volume, and soft far clouds behind the drawn ones that
	// drift at a third of their speed. (Flat rings of light round the sun were tried and taken out
	// the same day: they made the picture look low quality.)
	// What moves: the clouds drift; the sun and the moon sit behind the hills; the tree's crown and
	// the hammock sway (a rig; the hammock hangs still in Flop Time) and shake in a gust on a big
	// win.
	const context = getContext();

	const format = $derived(backgroundFormat());
	const layout = $derived(getBackgroundLayout());
	const cover = $derived(backgroundCover());
	const place = $derived(cover.place);
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	// the layers at the screen's resolution; a sprite drawn at a set width from its own viewBox
	$effect(() => {
		const full = Math.min(1.5, cover.scale * renderResolution());
		const sprite = (width: number) => (viewBox: { width: number }) =>
			(width * cover.scale * renderResolution()) / viewBox.width;
		for (const set of ['base', 'flop'] as const) {
			const keys = backgroundKeys(set, format);
			art.request(keys.sky, full);
			art.request(keys.land, full);
			const sun = place.sun[set];
			if (sun) art.request(keys.sun, sprite(sun[2]));
			const moon = place.moon[set];
			if (moon) art.request(keys.moon, sprite(moon.start[2]));
			for (const [name, , , width] of place.clouds) art.request(keys.cloud(name), sprite(width));
			const widest = Math.max(0, ...(place.far ?? []).map((far) => far[2]));
			if (widest) art.request(keys.far, sprite(widest));
		}
	});

	// a clock for the things that drift and sway, in seconds
	let time = $state(0);
	onMount(() => {
		let frame = 0;
		const start = performance.now();
		const tick = (now: number) => {
			time = (now - start) / 1000;
			frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});

	const CLOUD_SPEED = 9;
	// the far clouds move at a third of the near ones' speed: that difference is the depth
	const FAR_SPEED = 3;
	const drift = (x: number, width: number, speed: number) => {
		const span = place.size[0] + width * 2;
		return ((((x + width + time * speed) % span) + span) % span) - width;
	};
	const cloudX = (x: number, width: number, index: number) =>
		drift(x, width, CLOUD_SPEED * (1 + index * 0.35));

	// The sun is one sun: as the light turns it travels from its midday place down to its
	// afternoon place (and back up when Flop Time ends), each time of day drawing its own picture
	// of it at that same spot.
	const sunAt = (name: 'base' | 'flop') => {
		const day = place.sun.base;
		const dusk = place.sun.flop;
		if (!day || !dusk) return place.sun[name];
		return day.map((value, index) => lerp(value, dusk[index], world.mix)) as typeof day;
	};

	const height = (key: string, width: number) => {
		const viewBox = art.viewBox(key);
		return viewBox ? (width * viewBox.height) / viewBox.width : width;
	};

	// Flop Time's set fades in as one picture, not layer by layer
	const fade = new PIXI.AlphaFilter({ alpha: 1, resolution: 'inherit' });
	$effect(() => {
		fade.alpha = world.mix;
	});
	const fading = $derived(world.mix > 0.001 && world.mix < 0.999);

	const sky = $derived(mixColor(PALETTE.base.sky, PALETTE.flop.sky, world.mix));
	const duskTint = $derived(Number.parseInt(layout.dusk.tint.replace('#', ''), 16) || 0);
</script>

<Rectangle {...canvas} backgroundColor={sky} zIndex={-3} />

<!-- the pictures arrive at different times: zIndex keeps the layers in order, back to front -->
{#snippet set(name: 'base' | 'flop')}
	{@const keys = backgroundKeys(name, format)}
	{@const sun = sunAt(name)}
	{@const moon = place.moon[name]}
	{#if art.texture(keys.sky)}
		<BaseSprite
			texture={art.texture(keys.sky)}
			zIndex={0}
			width={place.size[0]}
			height={place.size[1]}
		/>
	{/if}
	{#if name === 'flop'}
		<Rectangle
			width={place.size[0]}
			height={place.size[1]}
			zIndex={1}
			backgroundColor={duskTint}
			alpha={world.dusk * layout.dusk.maxAlpha}
		/>
	{/if}
	{#each place.far ?? [] as [x, y, width], index (index)}
		{#if art.texture(keys.far)}
			<BaseSprite
				texture={art.texture(keys.far)}
				zIndex={1.5}
				anchor={0.5}
				x={drift(x, width, FAR_SPEED * (1 + index * 0.2))}
				{y}
				{width}
				height={height(keys.far, width)}
			/>
		{/if}
	{/each}
	{#if sun && art.texture(keys.sun)}
		<BaseSprite
			texture={art.texture(keys.sun)}
			zIndex={2}
			anchor={0.5}
			x={sun[0]}
			y={sun[1] - world.sunLift * place.sunRetriggerStep}
			width={sun[2]}
			height={height(keys.sun, sun[2])}
		/>
	{/if}
	{#if moon && art.texture(keys.moon)}
		<BaseSprite
			texture={art.texture(keys.moon)}
			zIndex={3}
			anchor={0.5}
			x={lerp(moon.start[0], moon.end[0], world.dusk)}
			y={lerp(moon.start[1], moon.end[1], world.dusk)}
			width={lerp(moon.start[2], moon.end[2], world.dusk)}
			height={height(keys.moon, lerp(moon.start[2], moon.end[2], world.dusk))}
		/>
	{/if}
	{#each place.clouds as [cloud, x, y, width], index (index)}
		{#if art.texture(keys.cloud(cloud))}
			<BaseSprite
				texture={art.texture(keys.cloud(cloud))}
				zIndex={4}
				anchor={0.5}
				x={cloudX(x, width, index)}
				{y}
				{width}
				height={height(keys.cloud(cloud), width)}
			/>
		{/if}
	{/each}
	{#if art.texture(keys.land)}
		<BaseSprite
			texture={art.texture(keys.land)}
			zIndex={5}
			width={place.size[0]}
			height={place.size[1]}
		/>
	{/if}
	{#key backgroundRig(name, format)}
		<Container zIndex={6}>
			<BackgroundRig
				name={backgroundRig(name, format)}
				x={place.size[0] / 2}
				y={place.size[1]}
				scale={place.rigScale}
				animation={name === 'base' && world.sway > 0.5 ? 'idle' : 'calm'}
				gust={world.gust}
			/>
		</Container>
	{/key}
{/snippet}

<!--
	The afternoon lies over midday whichever of the two is put on the stage last: coming back from
	Flop Time the midday picture is added second, and without an order of its own it covered the
	afternoon at once (the light jumped to midday instead of turning).
-->
<Container x={cover.x} y={cover.y} scale={cover.scale} zIndex={-2} sortableChildren>
	{#if world.mix < 0.999}
		<Container sortableChildren zIndex={0}>
			{@render set('base')}
		</Container>
	{/if}
	{#if world.mix > 0.001}
		<Container sortableChildren zIndex={1} filters={fading ? [fade] : []}>
			{@render set('flop')}
		</Container>
	{/if}
</Container>
