<script lang="ts">
	import { repo, statPatterns, type FileInfo } from '../lib/api';
	import { stageUrl, type Game, type SymbolEntry } from '../lib/games';
	import { go, route } from '../lib/route.svelte';
	import { VIEWS, filterFor, type View } from '../lib/Filters.svelte';
	import { openLightbox } from '../lib/Lightbox.svelte';
	import StageGate from '../lib/StageGate.svelte';

	// Every symbol at once: the art the game ships, beside its reference, every drawing it went
	// through and its layers; the readability checks over all of them; a board of them as a player
	// sees one; and, for a game whose symbols are drawn by code, the game's own live gallery.
	type Props = { game: Game };
	const { game }: Props = $props();

	const MODES = ['grid', 'board', ...(game.stage.gallery ? ['live'] : [])] as const;
	let mode = $state<(typeof MODES)[number]>('grid');
	let view = $state<View>('normal');
	let size = $state(150);
	let backdrop = $state<'checker' | 'dark' | 'light'>('checker');
	let showRef = $state(true);

	const selected = $derived(game.symbols.find((symbol) => symbol.id === route.item));

	// the drafts of every symbol and the parts of its rig, found on disk
	type Layer = {
		name: string;
		left: number;
		top: number;
		width: number;
		height: number;
		src: string;
	};
	type Parts = { width: number; height: number; layers: Layer[] };
	let found = $state<Record<string, { drafts: FileInfo[]; parts?: Parts; version: number }>>({});
	$effect(() => {
		const patterns = game.symbols
			.flatMap((symbol) => [symbol.drafts, symbol.art])
			.filter(Boolean) as string[];
		Promise.all([
			statPatterns(patterns),
			...game.symbols.map((symbol) =>
				symbol.layers
					? fetch(`/api/layers?dir=${encodeURIComponent(symbol.layers)}`).then(
							(response) => response.json() as Promise<Parts>,
						)
					: Promise.resolve(undefined),
			),
		]).then(([stats, ...parts]) => {
			found = Object.fromEntries(
				game.symbols.map((symbol, index) => [
					symbol.id,
					{
						drafts: symbol.drafts ? (stats[symbol.drafts]?.files ?? []) : [],
						parts: (parts[index] as Parts | undefined)?.layers?.length
							? (parts[index] as Parts)
							: undefined,
						version: stats[symbol.art]?.newest ?? 0,
					},
				]),
			);
		});
	});
	let explode = $state(false);
	let hidden = $state<string[]>([]);

	const art = (symbol: SymbolEntry) => repo(symbol.art, found[symbol.id]?.version);

	// a board as the reels show one: a random fill, shuffled on demand
	const COLS = game.board.cols;
	const ROWS = game.board.rows;
	const fill = () =>
		Array.from(
			{ length: COLS * ROWS },
			() => game.symbols[Math.floor(Math.random() * game.symbols.length)],
		);
	let board = $state(fill());

	const cellSize = $derived(view === 'small' ? 62 : size);
	const filter = $derived(filterFor(view));

	const pictureSet = (symbol: SymbolEntry) => [
		...(symbol.ref ? [{ src: repo(symbol.ref), label: `${symbol.id} reference` }] : []),
		{ src: art(symbol), label: `${symbol.id} in game` },
		...(found[symbol.id]?.drafts ?? []).map((file) => ({
			src: repo(file.path, file.mtime),
			label: file.name,
		})),
		...(found[symbol.id]?.parts?.layers ?? []).map((layer) => ({
			src: layer.src,
			label: `layer ${layer.name}`,
		})),
	];
</script>

<div class="view">
	<header class="row">
		<h2>Symbols</h2>
		<div class="row seg">
			{#each MODES as one}
				<button class:on={mode === one} onclick={() => (mode = one)}>
					{one === 'grid' ? 'All symbols' : one === 'board' ? 'On a board' : 'Live (game)'}
				</button>
			{/each}
		</div>
		{#if mode !== 'live'}
			<div class="row seg">
				{#each VIEWS as one}
					<button class:on={view === one.id} onclick={() => (view = one.id)}>{one.label}</button>
				{/each}
			</div>
			<label class="row">
				<span class="muted">Size</span>
				<input type="range" min="48" max="320" bind:value={size} disabled={view === 'small'} />
			</label>
			<select bind:value={backdrop}>
				<option value="checker">Checker</option>
				<option value="dark">Dark</option>
				<option value="light">Light</option>
			</select>
			{#if mode === 'grid'}
				<label class="row"><input type="checkbox" bind:checked={showRef} /> Reference</label>
			{:else}
				<button onclick={() => (board = fill())}>Shuffle</button>
			{/if}
		{/if}
	</header>

	{#if mode === 'live'}
		<div class="live">
			<StageGate {game}>
				<iframe title="{game.name} symbol gallery" src={stageUrl(game, game.stage.gallery)}
				></iframe>
			</StageGate>
		</div>
	{:else}
		<div class="body">
			{#if mode === 'grid'}
				<div class="grid" style:--cell="{cellSize}px">
					{#each game.symbols as symbol}
						<button
							class="card"
							class:picked={selected?.id === symbol.id}
							onclick={() => go({ item: selected?.id === symbol.id ? '' : symbol.id })}
						>
							<div class="pics">
								<div class="pic {backdrop}">
									<img
										src={art(symbol)}
										alt={symbol.id}
										style:filter
										class:pixel={game.pixelated}
									/>
								</div>
								{#if showRef && symbol.ref}
									<div class="pic ref {backdrop}">
										<img src={repo(symbol.ref)} alt="{symbol.id} reference" style:filter />
									</div>
								{/if}
							</div>
							<div class="row meta">
								<strong>{symbol.id}</strong>
								<span class="faint">
									{found[symbol.id]?.drafts.length ?? 0} drafts · {found[symbol.id]?.parts?.layers
										.length ?? 0} layers
								</span>
							</div>
						</button>
					{/each}
				</div>
			{:else}
				<div
					class="board {backdrop}"
					style:--cell="{cellSize}px"
					style:--cols={COLS}
					style:--rows={ROWS}
				>
					{#each board as symbol}
						<img src={art(symbol)} alt={symbol.id} style:filter class:pixel={game.pixelated} />
					{/each}
				</div>
			{/if}

			{#if selected}
				<aside>
					<div class="row">
						<h2>{selected.id}</h2>
						<span class="spacer"></span>
						{#if selected.rig}
							<button onclick={() => go({ tab: 'animations', item: `rig:${selected.rig}` })}
								>Play its rig</button
							>
						{/if}
						<button onclick={() => go({ item: '' })}>Close</button>
					</div>
					<div class="compare">
						{#if selected.ref}
							<figure>
								<button class="pic checker" onclick={() => openLightbox(pictureSet(selected), 0)}>
									<img src={repo(selected.ref)} alt="reference" />
								</button>
								<figcaption>Reference</figcaption>
							</figure>
						{/if}
						<figure>
							<button
								class="pic checker"
								onclick={() => openLightbox(pictureSet(selected), selected.ref ? 1 : 0)}
							>
								<img src={art(selected)} alt="in game" class:pixel={game.pixelated} />
							</button>
							<figcaption class="mono">{selected.art.split('/').pop()}</figcaption>
						</figure>
					</div>
					{#if found[selected.id]?.drafts.length}
						<h3>Drawings</h3>
						<div class="strip">
							{#each found[selected.id].drafts as file}
								<button
									class="thumb checker"
									title={file.name}
									onclick={() => {
										const set = pictureSet(selected);
										openLightbox(
											set,
											set.findIndex((item) => item.src === repo(file.path, file.mtime)),
										);
									}}
								>
									<img src={repo(file.path, file.mtime)} alt={file.name} loading="lazy" />
									<span>{file.name.replace(/\.png$/, '')}</span>
								</button>
							{/each}
						</div>
					{/if}
					{#if found[selected.id]?.parts}
						{@const parts = found[selected.id].parts!}
						<div class="row">
							<h3>Rig layers</h3>
							<span class="spacer"></span>
							<label class="row"><input type="checkbox" bind:checked={explode} /> Spread out</label>
						</div>
						<!-- the parts on the drawing's canvas, back to front, as the rig stacks them -->
						<div class="stack checker" style:aspect-ratio="{parts.width} / {parts.height}">
							{#each parts.layers as layer, index}
								<img
									src={layer.src}
									alt={layer.name}
									class:gone={hidden.includes(layer.name)}
									style:left="{(layer.left / parts.width) * 100}%"
									style:top="{(layer.top / parts.height) * 100}%"
									style:width="{(layer.width / parts.width) * 100}%"
									style:height="{(layer.height / parts.height) * 100}%"
									style:transform={explode
										? `translate(${(index - (parts.layers.length - 1) / 2) * 18}%, ${(index - (parts.layers.length - 1) / 2) * -6}%)`
										: ''}
								/>
							{/each}
						</div>
						<div class="row layers">
							{#each parts.layers as layer}
								<label class="row">
									<input
										type="checkbox"
										checked={!hidden.includes(layer.name)}
										onchange={() =>
											(hidden = hidden.includes(layer.name)
												? hidden.filter((one) => one !== layer.name)
												: [...hidden, layer.name])}
									/>
									{layer.name}
								</label>
							{/each}
						</div>
					{/if}
				</aside>
			{/if}
		</div>
	{/if}
</div>

<style>
	.view {
		height: 100%;
		display: flex;
		flex-direction: column;
	}

	header {
		padding: 12px 16px;
		border-bottom: 1px solid var(--line);
		gap: 14px;
	}

	.seg {
		gap: 2px;
	}

	.body {
		flex: 1;
		min-height: 0;
		display: flex;
	}

	.grid {
		flex: 1;
		overflow: auto;
		padding: 16px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(calc(var(--cell) + 24px), max-content));
		gap: 12px;
		align-content: start;
	}

	.card {
		background: var(--panel);
		padding: 10px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		text-align: left;
	}

	.card.picked {
		box-shadow: inset 0 0 0 1px var(--accent);
	}

	.pics {
		display: flex;
		gap: 6px;
	}

	.pic {
		width: var(--cell);
		height: var(--cell);
		display: grid;
		place-items: center;
		padding: 0;
		border-radius: var(--radius);
		overflow: hidden;
	}

	.pic.ref {
		width: calc(var(--cell) * 0.55);
		height: calc(var(--cell) * 0.55);
		align-self: end;
		opacity: 0.9;
	}

	.pic img,
	.board img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.checker {
		background: var(--checker);
	}

	.dark {
		background: #0b0c0f;
	}

	.light {
		background: #f3efe6;
	}

	.pixel {
		image-rendering: pixelated;
	}

	.meta {
		justify-content: space-between;
	}

	.board {
		margin: 16px;
		align-self: start;
		display: grid;
		grid-template-columns: repeat(var(--cols), var(--cell));
		grid-auto-rows: var(--cell);
		gap: 4px;
		padding: 10px;
		border-radius: var(--radius);
	}

	aside {
		width: 420px;
		border-left: 1px solid var(--line);
		background: var(--panel);
		padding: 14px;
		overflow: auto;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.spacer {
		flex: 1;
	}

	.compare {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	figure .pic {
		width: 100%;
		height: auto;
		aspect-ratio: 1;
	}

	figcaption {
		color: var(--muted);
		font-size: 12px;
	}

	.strip {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
		gap: 6px;
	}

	.thumb {
		padding: 4px;
		display: flex;
		flex-direction: column;
		gap: 3px;
		font-size: 11px;
		color: var(--muted);
		overflow: hidden;
	}

	.thumb img {
		width: 100%;
		aspect-ratio: 1;
		object-fit: contain;
	}

	.thumb span {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.stack {
		position: relative;
		width: 100%;
		overflow: hidden;
	}

	.stack img {
		position: absolute;
		transition:
			transform 0.25s ease,
			opacity 0.15s;
	}

	.stack img.gone {
		opacity: 0;
	}

	.layers {
		gap: 4px 12px;
		font-size: 12px;
	}

	.live {
		flex: 1;
		min-height: 0;
	}

	iframe {
		width: 100%;
		height: 100%;
		border: 0;
		background: #000;
	}
	@media (max-width: 820px) {
		.view {
			height: auto;
			min-height: 100%;
		}

		.body {
			flex-direction: column;
		}

		.grid {
			grid-template-columns: repeat(auto-fill, minmax(calc(var(--cell) + 24px), 1fr));
			overflow: visible;
		}

		aside {
			width: auto;
			border-left: 0;
			border-top: 1px solid var(--line);
		}

		.live {
			height: 80vh;
		}
	}
</style>
