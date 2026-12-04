<script lang="ts" module>
	// One picture (or a pair, side by side) over the whole page; arrows step through its set.
	type Item = { src: string; label: string };
	export const lightbox = $state<{ items: Item[]; index: number; compare?: Item }>({
		items: [],
		index: -1,
	});

	export const openLightbox = (items: Item[], index: number, compare?: Item) => {
		lightbox.items = items;
		lightbox.index = index;
		lightbox.compare = compare;
	};
</script>

<script lang="ts">
	const item = $derived(lightbox.items[lightbox.index]);
	let zoom = $state(false);
	let pixel = $state(false);

	const close = () => {
		lightbox.index = -1;
		lightbox.compare = undefined;
		zoom = false;
	};

	const onkeydown = (event: KeyboardEvent) => {
		if (!item) return;
		if (event.key === 'Escape') close();
		else if (event.key === 'ArrowRight')
			lightbox.index = (lightbox.index + 1) % lightbox.items.length;
		else if (event.key === 'ArrowLeft')
			lightbox.index = (lightbox.index - 1 + lightbox.items.length) % lightbox.items.length;
		else if (event.key === 'z') zoom = !zoom;
		else if (event.key === 'p') pixel = !pixel;
		else return;
		event.preventDefault();
		event.stopPropagation();
	};
</script>

<svelte:window onkeydowncapture={onkeydown} />

{#if item}
	<div
		class="box"
		role="presentation"
		onclick={(event) => event.target === event.currentTarget && close()}
	>
		<div class="bar row">
			<span class="mono">{item.label}</span>
			<span class="faint">{lightbox.index + 1} / {lightbox.items.length}</span>
			<span class="spacer"></span>
			<button class:on={zoom} onclick={() => (zoom = !zoom)}>Actual size (z)</button>
			<button class:on={pixel} onclick={() => (pixel = !pixel)}>Pixelated (p)</button>
			<a class="open" href={item.src} target="_blank" rel="noreferrer">Open</a>
			<button onclick={close}>Close</button>
		</div>
		<div class="pics" class:zoom class:pixel>
			{#if lightbox.compare}
				<figure>
					<img src={lightbox.compare.src} alt={lightbox.compare.label} class="checker" />
					<figcaption>{lightbox.compare.label}</figcaption>
				</figure>
			{/if}
			<figure>
				<img src={item.src} alt={item.label} class="checker" />
				{#if lightbox.compare}<figcaption>{item.label}</figcaption>{/if}
			</figure>
		</div>
	</div>
{/if}

<style>
	.box {
		position: fixed;
		inset: 0;
		background: rgb(8 9 12 / 0.94);
		z-index: 50;
		display: flex;
		flex-direction: column;
	}

	.bar {
		padding: 10px 14px;
		background: var(--panel);
		border-bottom: 1px solid var(--line);
	}

	.spacer {
		flex: 1;
	}

	.open {
		color: var(--muted);
		padding: 6px 4px;
	}

	.pics {
		flex: 1;
		min-height: 0;
		display: flex;
		gap: 16px;
		padding: 16px;
		align-items: center;
		justify-content: center;
		overflow: auto;
	}

	figure {
		margin: 0;
		flex: 1;
		min-width: 0;
		height: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}

	img {
		max-width: 100%;
		max-height: calc(100% - 24px);
		object-fit: contain;
	}

	.zoom {
		align-items: flex-start;
		justify-content: flex-start;
	}

	.zoom figure {
		height: auto;
		flex: none;
	}

	.zoom img {
		max-width: none;
		max-height: none;
	}

	.pixel img {
		image-rendering: pixelated;
	}

	figcaption {
		color: var(--muted);
		font-size: 12px;
	}
</style>
