<script lang="ts">
	import { onMount } from 'svelte';

	import { repo } from '../lib/api';
	import type { SheetEntry } from '../lib/games';
	import Transport from './Transport.svelte';

	// A frame sheet: a grid atlas with its JSON (frames, cols, width, height, fps), as anim-sequence
	// writes one, or a strip of named poses side by side. Every frame is also laid out below, so a
	// held frame, a jump or a rim shows at a glance.
	type Props = { sheet: SheetEntry; background: string; pixelated?: boolean };
	const { sheet, background, pixelated = false }: Props = $props();

	type Layout = {
		frames: number;
		cols: number;
		width: number;
		height: number;
		fps: number;
		names?: string[];
	};
	let layout = $state<Layout | undefined>();
	let image = $state<HTMLImageElement | undefined>();
	let canvas: HTMLCanvasElement;
	let host: HTMLDivElement;
	let time = $state(0);
	let playing = $state(true);
	let loop = $state(true);
	let speed = $state(1);
	let error = $state('');
	let showAll = $state(false);

	const duration = $derived(layout ? layout.frames / layout.fps : 1);
	const frame = $derived(layout ? Math.min(layout.frames - 1, Math.floor(time * layout.fps)) : 0);

	onMount(() => {
		let gone = false;
		(async () => {
			try {
				const src = repo((sheet.image ?? sheet.strip)!, Date.now());
				const picture = new Image();
				picture.src = src;
				await picture.decode();
				if (sheet.json) {
					const meta = await (await fetch(repo(sheet.json, Date.now()))).json();
					layout = {
						frames: meta.frames,
						cols: meta.cols,
						width: meta.width,
						height: meta.height,
						fps: meta.fps ?? 30,
					};
				} else {
					const count = sheet.frames?.length ?? 1;
					layout = {
						frames: count,
						cols: count,
						width: picture.naturalWidth / count,
						height: picture.naturalHeight,
						fps: sheet.fps ?? 2,
						names: sheet.frames,
					};
				}
				image = picture;
			} catch (failure) {
				error = String(failure);
			}
		})();
		let last = performance.now();
		const tick = (now: number) => {
			if (gone) return;
			const dt = (now - last) / 1000;
			last = now;
			if (playing && layout) {
				let next = time + dt * speed;
				if (next >= duration) {
					if (loop) next %= duration;
					else {
						next = duration - 1e-6;
						playing = false;
					}
				}
				time = next;
			}
			draw();
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
		return () => (gone = true);
	});

	const draw = () => {
		if (!canvas || !layout || !image || !host) return;
		const ratio = Math.min(window.devicePixelRatio || 1, 2);
		const width = host.clientWidth;
		const height = host.clientHeight;
		if (canvas.width !== width * ratio || canvas.height !== height * ratio) {
			canvas.width = width * ratio;
			canvas.height = height * ratio;
		}
		const context = canvas.getContext('2d')!;
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.clearRect(0, 0, canvas.width, canvas.height);
		context.imageSmoothingEnabled = !pixelated;
		const scale = Math.min(
			(canvas.width * 0.85) / layout.width,
			(canvas.height * 0.85) / layout.height,
		);
		const w = layout.width * scale;
		const h = layout.height * scale;
		const column = frame % layout.cols;
		const row = Math.floor(frame / layout.cols);
		context.drawImage(
			image,
			column * layout.width,
			row * layout.height,
			layout.width,
			layout.height,
			(canvas.width - w) / 2,
			(canvas.height - h) / 2,
			w,
			h,
		);
		context.strokeStyle = 'rgba(155,135,255,0.5)';
		context.strokeRect((canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
	};

	const tileStyle = (index: number) => {
		if (!layout || !image) return '';
		const column = index % layout.cols;
		const row = Math.floor(index / layout.cols);
		const scale = 96 / layout.height;
		return `width:${layout.width * scale}px;height:96px;background-image:url(${image.src});background-size:${image.naturalWidth * scale}px ${image.naturalHeight * scale}px;background-position:${-column * layout.width * scale}px ${-row * layout.height * scale}px`;
	};
</script>

<div class="player">
	<div class="info row">
		<strong>{sheet.name}</strong>
		{#if layout}
			<span class="muted"
				>{layout.frames} frames · {layout.width}×{layout.height} · {layout.fps} fps</span
			>
			{#if layout.names}<span class="mono">{layout.names[frame]}</span>{/if}
		{/if}
		{#if sheet.note}<span class="faint">{sheet.note}</span>{/if}
		<span class="spacer"></span>
		<button class:on={showAll} onclick={() => (showAll = !showAll)}>All frames</button>
		{#if error}<span class="bad">{error}</span>{/if}
	</div>
	<div class="canvas" bind:this={host} style:background>
		<canvas bind:this={canvas}></canvas>
	</div>
	{#if showAll && layout}
		<div class="frames" style:background>
			{#each Array.from({ length: layout.frames }, (_, index) => index) as index}
				<button
					class="tile"
					class:on={index === frame}
					class:pixel={pixelated}
					style={tileStyle(index)}
					title="frame {index}{layout.names ? ` ${layout.names[index]}` : ''}"
					onclick={() => {
						playing = false;
						time = (index + 0.5) / layout!.fps;
					}}
				>
					<span>{layout.names?.[index] ?? index}</span>
				</button>
			{/each}
		</div>
	{/if}
	<Transport
		{time}
		{duration}
		bind:playing
		bind:loop
		bind:speed
		fps={layout?.fps ?? 30}
		onseek={(at) => (time = Math.min(duration - 1e-6, at))}
	/>
</div>

<style>
	.player {
		height: 100%;
		display: flex;
		flex-direction: column;
	}

	.info {
		padding: 10px 14px;
		border-bottom: 1px solid var(--line);
	}

	.spacer {
		flex: 1;
	}

	.canvas {
		flex: 1;
		min-height: 0;
		position: relative;
		overflow: hidden;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.frames {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		padding: 8px 14px;
		max-height: 260px;
		overflow: auto;
		border-top: 1px solid var(--line);
	}

	.tile {
		padding: 0;
		background-repeat: no-repeat;
		position: relative;
		outline: 1px solid var(--line);
	}

	.tile.on {
		outline: 2px solid var(--accent);
	}

	.tile.pixel {
		image-rendering: pixelated;
	}

	.tile span {
		position: absolute;
		left: 2px;
		bottom: 1px;
		font-size: 10px;
		color: var(--muted);
		background: rgb(0 0 0 / 0.5);
		padding: 0 3px;
	}

	.bad {
		color: var(--bad);
	}
</style>
