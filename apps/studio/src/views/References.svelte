<script lang="ts">
	import { ago, bytes, IMAGE, listDir, repo, VIDEO, type FileInfo } from '../lib/api';
	import type { Game } from '../lib/games';
	import { go, route } from '../lib/route.svelte';
	import { openLightbox } from '../lib/Lightbox.svelte';
	import { markdown } from '../lib/markdown';

	// The game's reference folders (concepts, refs, briefs, review shots), browsed as pictures.
	// Two picked pictures open side by side, to hold a reference up against what was made.
	type Props = { game: Game };
	const { game }: Props = $props();

	// the item is "<section index>/<folder inside it>"
	const sectionIndex = $derived(Math.max(0, Number(route.item.split('/')[0]) || 0));
	const section = $derived(game.references[sectionIndex] ?? game.references[0]);
	const sub = $derived(route.item.split('/').slice(1).join('/'));
	const dir = $derived(sub ? `${section.dir}/${sub}` : section.dir);

	let files = $state<FileInfo[]>([]);
	let loading = $state(false);
	let filter = $state('');
	let newest = $state(false);
	let size = $state(180);
	let picked = $state<string[]>([]);
	let doc = $state<{ path: string; html: string } | undefined>();

	$effect(() => {
		const at = dir;
		const match = sub ? '' : (section.match ?? '');
		loading = true;
		listDir(at)
			.then((list) => {
				if (at !== dir) return;
				files = match ? list.filter((file) => file.name.includes(match)) : list;
			})
			.catch(() => (files = []))
			.finally(() => (loading = false));
		picked = [];
		doc = undefined;
	});

	const shown = $derived(
		files
			.filter((file) => !filter || file.name.toLowerCase().includes(filter.toLowerCase()))
			.toSorted((a, b) => (newest ? b.mtime - a.mtime : 0) || Number(b.dir) - Number(a.dir)),
	);
	const folders = $derived(shown.filter((file) => file.dir));
	const media = $derived(
		shown.filter((file) => !file.dir && (IMAGE.test(file.name) || VIDEO.test(file.name))),
	);
	const others = $derived(
		shown.filter((file) => !file.dir && !IMAGE.test(file.name) && !VIDEO.test(file.name)),
	);
	const pictures = $derived(
		media
			.filter((file) => IMAGE.test(file.name))
			.map((file) => ({ src: repo(file.path, file.mtime), label: file.name, path: file.path })),
	);

	const enter = (folder: FileInfo) =>
		go({ item: `${sectionIndex}/${sub ? `${sub}/` : ''}${folder.name}` });
	const up = () =>
		go({ item: `${sectionIndex}/${sub.split('/').slice(0, -1).join('/')}`.replace(/\/$/, '') });

	const view = (file: FileInfo) => {
		if (picked.length === 1 && IMAGE.test(file.name) && picked[0] !== file.path) {
			const first = pictures.find((item) => item.path === picked[0])!;
			const index = pictures.findIndex((item) => item.path === file.path);
			openLightbox(pictures, index, first);
			picked = [];
			return;
		}
		const index = pictures.findIndex((item) => item.path === file.path);
		if (index >= 0) openLightbox(pictures, index);
	};

	const toggle = (file: FileInfo, event: MouseEvent) => {
		event.stopPropagation();
		picked = picked.includes(file.path)
			? picked.filter((one) => one !== file.path)
			: [...picked, file.path].slice(-2);
		if (picked.length === 2) {
			const [a, b] = picked.map((path) => pictures.find((item) => item.path === path)!);
			openLightbox(pictures, pictures.indexOf(b), a);
			picked = [];
		}
	};

	const read = async (file: FileInfo) => {
		const text = await (await fetch(repo(file.path, file.mtime))).text();
		doc = {
			path: file.path,
			html: file.name.endsWith('.md')
				? markdown(text, file.path)
				: `<pre>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`,
		};
	};
</script>

<div class="view">
	<aside>
		<h3>Folders</h3>
		<ul>
			{#each game.references as one, index}
				<li>
					<button class:on={index === sectionIndex} onclick={() => go({ item: String(index) })}
						>{one.title}</button
					>
				</li>
			{/each}
		</ul>
	</aside>

	<section>
		<header class="row">
			<h2>{section.title}</h2>
			<span class="mono faint">{dir}</span>
			{#if sub}<button onclick={up}>Up</button>{/if}
			<span class="spacer"></span>
			<input placeholder="Filter" bind:value={filter} />
			<label class="row"><input type="checkbox" bind:checked={newest} /> Newest first</label>
			<label class="row"
				><span class="muted">Size</span><input
					type="range"
					min="90"
					max="420"
					bind:value={size}
				/></label
			>
		</header>
		<p class="hint faint">
			Click a picture to open it (← → to step). Tick two to see them side by side, or tick one and
			click another.
		</p>
		<div class="body">
			<div class="grid" style:--size="{size}px">
				{#each folders as folder}
					<button class="folder" onclick={() => enter(folder)}>
						<span class="icon">▸</span>{folder.name}
					</button>
				{/each}
				{#each media as file (file.path)}
					<div class="tile" class:picked={picked.includes(file.path)}>
						<button class="pic checker" onclick={() => view(file)}>
							{#if VIDEO.test(file.name)}
								<!-- svelte-ignore a11y_media_has_caption -->
								<video
									src={repo(file.path, file.mtime)}
									muted
									loop
									playsinline
									preload="metadata"
									onmouseenter={(event) => event.currentTarget.play()}
									onmouseleave={(event) => event.currentTarget.pause()}
								></video>
							{:else}
								<img src={repo(file.path, file.mtime)} alt={file.name} loading="lazy" />
							{/if}
						</button>
						<div class="row meta">
							{#if IMAGE.test(file.name)}
								<input
									type="checkbox"
									checked={picked.includes(file.path)}
									onclick={(event) => toggle(file, event)}
									title="compare"
								/>
							{/if}
							<span class="name" title={file.name}>{file.name}</span>
							<span class="faint">{ago(file.mtime)}</span>
						</div>
					</div>
				{/each}
			</div>
			{#if others.length}
				<h3 class="pad">Other files</h3>
				<ul class="others">
					{#each others as file}
						<li class="row">
							<button onclick={() => read(file)}>{file.name}</button>
							<span class="faint">{bytes(file.size)} · {ago(file.mtime)}</span>
						</li>
					{/each}
				</ul>
			{/if}
			{#if !loading && !shown.length}<p class="muted pad">Nothing here.</p>{/if}
		</div>
	</section>

	{#if doc}
		<div class="doc">
			<div class="row">
				<span class="mono">{doc.path}</span>
				<span class="spacer"></span>
				<button onclick={() => (doc = undefined)}>Close</button>
			</div>
			<article class="markdown">{@html doc.html}</article>
		</div>
	{/if}
</div>

<style>
	.view {
		height: 100%;
		display: grid;
		grid-template-columns: 200px 1fr auto;
	}

	aside {
		border-right: 1px solid var(--line);
		padding: 12px 10px;
		overflow: auto;
	}

	ul {
		list-style: none;
		margin: 6px 0 0;
		padding: 0;
	}

	aside li button {
		width: 100%;
		text-align: left;
		background: none;
		padding: 5px 6px;
	}

	aside li button.on {
		background: var(--raised);
		box-shadow: inset 2px 0 0 var(--accent);
		color: var(--text);
	}

	section {
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	header {
		padding: 10px 14px;
		border-bottom: 1px solid var(--line);
	}

	.spacer {
		flex: 1;
	}

	.hint {
		margin: 0;
		padding: 6px 14px;
		font-size: 11px;
	}

	.body {
		flex: 1;
		overflow: auto;
	}

	.grid {
		padding: 8px 14px 14px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--size), 1fr));
		gap: 10px;
	}

	.folder {
		display: flex;
		gap: 8px;
		align-items: center;
		height: 40px;
		text-align: left;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.icon {
		color: var(--accent);
	}

	.tile {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.tile.picked .pic {
		outline: 2px solid var(--accent);
	}

	.pic {
		padding: 0;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		display: grid;
		place-items: center;
	}

	.pic img,
	.pic video {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.meta {
		flex-wrap: nowrap;
		font-size: 11px;
		gap: 6px;
	}

	.name {
		flex: 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.pad {
		padding: 0 14px;
	}

	.others {
		padding: 0 14px 14px;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}

	.doc {
		width: 560px;
		border-left: 1px solid var(--line);
		background: var(--panel);
		display: flex;
		flex-direction: column;
		padding: 12px;
		gap: 8px;
		min-height: 0;
	}

	.doc article {
		overflow: auto;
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

		aside ul {
			display: flex;
			flex-wrap: wrap;
			gap: 2px;
		}

		aside li button {
			width: auto;
		}

		.body {
			overflow: visible;
		}

		.doc {
			width: auto;
			border-left: 0;
			border-top: 1px solid var(--line);
		}
	}
</style>
