<script lang="ts">
	import { repo } from '../lib/api';
	import type { Game } from '../lib/games';
	import { go, route } from '../lib/route.svelte';
	import { markdown } from '../lib/markdown';

	// The game's written decisions (style, animation brief, math) and the studio-wide ones, read
	// from the files themselves: what is written there is what the studio shows.
	type Props = { game: Game };
	const { game }: Props = $props();

	const doc = $derived(game.docs.find((one) => one.title === route.item) ?? game.docs[0]);
	let html = $state('');
	let missing = $state(false);
	let headings = $state<{ id: string; text: string; level: number }[]>([]);
	let article: HTMLElement;

	$effect(() => {
		const path = doc.path;
		fetch(repo(path, Date.now()))
			.then(async (response) => {
				missing = !response.ok;
				html = response.ok ? markdown(await response.text(), path) : '';
			})
			.then(() => {
				requestAnimationFrame(() => {
					const found = [...(article?.querySelectorAll('h1, h2, h3') ?? [])] as HTMLElement[];
					found.forEach((heading, index) => (heading.id = `h-${index}`));
					headings = found.map((heading) => ({
						id: heading.id,
						text: heading.textContent ?? '',
						level: Number(heading.tagName[1]),
					}));
					article?.scrollTo(0, 0);
				});
			});
	});
</script>

<div class="view">
	<aside>
		<h3>Docs</h3>
		<ul>
			{#each game.docs as one}
				<li>
					<button class:on={one === doc} onclick={() => go({ item: one.title })}>{one.title}</button
					>
				</li>
			{/each}
		</ul>
		{#if headings.length}
			<h3>On this page</h3>
			<ul class="toc">
				{#each headings as heading}
					<li style:padding-left="{(heading.level - 1) * 10}px">
						<button onclick={() => document.getElementById(heading.id)?.scrollIntoView()}
							>{heading.text}</button
						>
					</li>
				{/each}
			</ul>
		{/if}
	</aside>
	<article class="markdown" bind:this={article}>
		<p class="mono faint">{doc.path}</p>
		{#if missing}<p class="muted">This file is not there.</p>{/if}
		{@html html}
	</article>
</div>

<style>
	.view {
		height: 100%;
		display: grid;
		grid-template-columns: 240px 1fr;
	}

	aside {
		border-right: 1px solid var(--line);
		padding: 12px 10px;
		overflow: auto;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	ul {
		list-style: none;
		margin: 0 0 10px;
		padding: 0;
	}

	li button {
		width: 100%;
		text-align: left;
		background: none;
		padding: 5px 6px;
		white-space: normal;
	}

	li button.on {
		background: var(--raised);
		box-shadow: inset 2px 0 0 var(--accent);
		color: var(--text);
	}

	.toc button {
		font-size: 12px;
		color: var(--muted);
		padding: 3px 6px;
	}

	article {
		overflow: auto;
		padding: 20px 32px 60px;
		max-width: 980px;
	}
	@media (max-width: 820px) {
		.view {
			grid-template-columns: 1fr;
			height: auto;
		}

		aside {
			border-right: 0;
			border-bottom: 1px solid var(--line);
		}

		.toc,
		aside h3:nth-of-type(2) {
			display: none;
		}

		article {
			padding: 14px 16px 40px;
			overflow: visible;
		}
	}
</style>
