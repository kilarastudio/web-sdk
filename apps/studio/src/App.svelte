<script lang="ts">
	import { games } from './lib/games';
	import { go, route, TABS, type Tab } from './lib/route.svelte';
	import Filters from './lib/Filters.svelte';
	import Lightbox from './lib/Lightbox.svelte';
	import Symbols from './views/Symbols.svelte';
	import Animations from './views/Animations.svelte';
	import Scene from './views/Scene.svelte';
	import References from './views/References.svelte';
	import Docs from './views/Docs.svelte';
	import Pipeline from './views/Pipeline.svelte';

	const game = $derived(games.find((one) => one.id === route.game) ?? games[0]);

	const LABELS: Record<Tab, string> = {
		symbols: 'Symbols',
		animations: 'Animations',
		scene: 'Scene',
		references: 'References',
		docs: 'Docs',
		pipeline: 'Pipeline',
	};
	const KEYS: Record<string, Tab> = Object.fromEntries(
		TABS.map((tab, index) => [String(index + 1), tab]),
	);

	const onkeydown = (event: KeyboardEvent) => {
		const target = event.target as HTMLElement;
		if (target.closest('input, textarea, select, [contenteditable]')) return;
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		const tab = KEYS[event.key];
		if (tab) go({ tab, item: '' });
	};
</script>

<svelte:window {onkeydown} />
<Filters />

<div class="shell">
	<nav>
		<div class="brand">kilara <span>studio</span></div>
		<select value={route.game} onchange={(event) => go({ game: event.currentTarget.value })}>
			{#each games as one}
				<option value={one.id}>{one.name}</option>
			{/each}
		</select>
		<ul>
			{#each TABS as tab, index}
				<li>
					<button class:on={route.tab === tab} onclick={() => go({ tab, item: '' })}>
						<span>{LABELS[tab]}</span><kbd>{index + 1}</kbd>
					</button>
				</li>
			{/each}
		</ul>
	</nav>

	<main>
		{#key game.id}
			{#if route.tab === 'symbols'}
				<Symbols {game} />
			{:else if route.tab === 'animations'}
				<Animations {game} />
			{:else if route.tab === 'scene'}
				<Scene {game} />
			{:else if route.tab === 'references'}
				<References {game} />
			{:else if route.tab === 'docs'}
				<Docs {game} />
			{:else if route.tab === 'pipeline'}
				<Pipeline {game} />
			{/if}
		{/key}
	</main>
</div>

<Lightbox />

<style>
	.shell {
		display: grid;
		grid-template-columns: 184px 1fr;
		height: 100%;
	}

	nav {
		background: var(--panel);
		border-right: 1px solid var(--line);
		padding: 14px 10px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.brand {
		font-weight: 800;
		font-size: 16px;
		letter-spacing: -0.01em;
		padding: 0 4px;
	}

	.brand span {
		color: var(--accent);
		font-weight: 500;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	li button {
		width: 100%;
		display: flex;
		justify-content: space-between;
		background: none;
		padding: 7px 8px;
		text-align: left;
	}

	li button:hover {
		background: var(--raised);
	}

	li button.on {
		background: var(--raised);
		color: var(--text);
		box-shadow: inset 2px 0 0 var(--accent);
	}

	kbd {
		font: inherit;
		color: var(--faint);
		font-size: 11px;
	}

	main {
		min-width: 0;
		min-height: 0;
		overflow: hidden;
	}
	/* a phone over Tailscale: the tabs become a bar along the top */
	@media (max-width: 820px) {
		.shell {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}

		nav {
			flex-direction: row;
			align-items: center;
			gap: 8px;
			padding: 8px;
			border-right: 0;
			border-bottom: 1px solid var(--line);
			overflow-x: auto;
		}

		.brand {
			display: none;
		}

		ul {
			flex-direction: row;
		}

		li button {
			padding: 7px 10px;
		}

		li button.on {
			box-shadow: inset 0 -2px 0 var(--accent);
		}

		kbd {
			display: none;
		}

		main {
			overflow: auto;
		}
	}
</style>
