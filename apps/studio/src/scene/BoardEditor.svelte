<script lang="ts">
	import { repo } from '../lib/api';
	import type { Game } from '../lib/games';

	// A book event's board (reels of symbols, top to bottom, padding rows at both ends), painted
	// with a symbol from the palette.
	type Cell = { name: string; [key: string]: unknown };
	type Props = { game: Game; board: Cell[][]; onchange: (board: Cell[][]) => void };
	const { game, board, onchange }: Props = $props();

	let brush = $state(game.palette[0]);
	const padding = game.board.padding ?? 0;
	const art = (name: string) => game.symbols.find((symbol) => symbol.id === name)?.art;

	const paint = (reel: number, row: number) => {
		const next = board.map((column) => column.map((cell) => ({ ...cell })));
		const cell: Cell = { name: brush };
		if (brush === 'S') cell.scatter = true;
		if (brush === 'W') cell.wild = true;
		next[reel][row] = cell;
		onchange(next);
	};

	let painting = false;
</script>

<svelte:window onpointerup={() => (painting = false)} />

<div class="editor">
	<div class="row palette">
		{#each game.palette as name}
			<button class:on={brush === name} onclick={() => (brush = name)} title={name}>
				{#if art(name)}<img src={repo(art(name)!)} alt={name} class:pixel={game.pixelated} />{/if}
				<span>{name}</span>
			</button>
		{/each}
	</div>
	<div class="grid" style:--cols={board.length}>
		{#each board[0] ?? [] as _, row}
			{#each board as reel, column}
				{@const cell = reel[row]}
				<button
					class="cell"
					class:pad={row < padding || row >= reel.length - padding}
					onpointerdown={() => {
						painting = true;
						paint(column, row);
					}}
					onpointerenter={() => painting && paint(column, row)}
					title="reel {column + 1}, row {row}"
				>
					{#if cell && art(cell.name)}
						<img
							src={repo(art(cell.name)!)}
							alt={cell.name}
							class:pixel={game.pixelated}
							draggable="false"
						/>
					{/if}
					<span>{cell?.name ?? '·'}</span>
				</button>
			{/each}
		{/each}
	</div>
	<p class="faint">
		Pick a symbol, then click or drag over cells. Dim rows are padding (above and below the reels).
	</p>
</div>

<style>
	.editor {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.palette {
		gap: 3px;
	}

	.palette button {
		padding: 3px;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 40px;
		font-size: 10px;
	}

	.palette img {
		width: 28px;
		height: 28px;
		object-fit: contain;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: 3px;
		user-select: none;
	}

	.cell {
		aspect-ratio: 1;
		padding: 2px;
		position: relative;
		display: grid;
		place-items: center;
		background: var(--raised);
	}

	.cell.pad {
		opacity: 0.4;
	}

	.cell img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		pointer-events: none;
	}

	.cell span {
		position: absolute;
		right: 2px;
		bottom: 1px;
		font-size: 9px;
		color: var(--muted);
	}

	.pixel {
		image-rendering: pixelated;
	}

	p {
		margin: 0;
		font-size: 11px;
	}
</style>
