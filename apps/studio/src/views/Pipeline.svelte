<script lang="ts">
	import { ago, IMAGE, repo, statPatterns, type PatternStat } from '../lib/api';
	import type { Game, PipelineAsset } from '../lib/games';
	import { openLightbox } from '../lib/Lightbox.svelte';

	// Where every asset is on its way into the game, read from the files alone: a step is done when
	// its files are there, and stale when the step before it changed after it (the rig is older than
	// its layers, the game's copy older than the build). The studio only shows this; the steps are
	// run as before (tools/rigby, the game's scripts, or asking Claude).
	type Props = { game: Game };
	const { game }: Props = $props();

	const steps = game.pipeline.steps;
	const groups = [...new Set(game.pipeline.assets.map((asset) => asset.group))];

	let stats = $state<Record<string, PatternStat>>({});
	let checked = $state(0);
	let open = $state<{ asset: PipelineAsset; step: string } | undefined>();

	const refresh = async () => {
		const patterns = [
			...new Set(game.pipeline.assets.flatMap((asset) => Object.values(asset.steps))),
		];
		stats = await statPatterns(patterns);
		checked = Date.now();
	};
	refresh();

	type State = 'none' | 'missing' | 'done' | 'stale';
	const stateOf = (asset: PipelineAsset, step: string): State => {
		const pattern = asset.steps[step];
		if (!pattern) return 'none';
		const stat = stats[pattern];
		if (!stat?.count) return 'missing';
		// the nearest earlier step this asset has: if it changed later than this one, this is stale
		const index = steps.indexOf(step);
		for (let before = index - 1; before >= 0; before--) {
			const earlier = asset.steps[steps[before]];
			if (!earlier) continue;
			const was = stats[earlier];
			if (was?.count && was.newest > stat.newest + 1000) return 'stale';
			break;
		}
		return 'done';
	};

	const count = (state: State) =>
		game.pipeline.assets.reduce(
			(sum, asset) => sum + steps.filter((step) => stateOf(asset, step) === state).length,
			0,
		);

	// how far each asset has come: its last step done
	const progress = (asset: PipelineAsset) => {
		const done = steps.filter((step) => asset.steps[step] && stateOf(asset, step) !== 'missing');
		const total = steps.filter((step) => asset.steps[step]);
		return `${done.length}/${total.length}`;
	};

	const files = $derived(open ? (stats[open.asset.steps[open.step]]?.files ?? []) : []);
</script>

<div class="view">
	<section>
		<header class="row">
			<h2>Pipeline</h2>
			<span class="chip done">{count('done')} done</span>
			<span class="chip stale">{count('stale')} stale</span>
			<span class="chip missing">{count('missing')} missing</span>
			<span class="spacer"></span>
			<span class="faint">checked {ago(checked)}</span>
			<button onclick={refresh}>Check again</button>
		</header>
		<div class="body">
			<table>
				<thead>
					<tr>
						<th>Asset</th>
						{#each steps as step}<th>{step}</th>{/each}
						<th></th>
					</tr>
				</thead>
				{#each groups as group}
					<tbody>
						<tr class="group"><td colspan={steps.length + 2}>{group}</td></tr>
						{#each game.pipeline.assets.filter((asset) => asset.group === group) as asset}
							<tr>
								<td class="asset">{asset.name}</td>
								{#each steps as step}
									{@const state = stateOf(asset, step)}
									{@const stat = stats[asset.steps[step]]}
									<td>
										{#if state === 'none'}
											<span class="faint">·</span>
										{:else}
											<button
												class="cell {state}"
												class:picked={open?.asset === asset && open.step === step}
												onclick={() => (open = { asset, step })}
												title={asset.steps[step]}
											>
												<span class="dot"></span>
												{#if state === 'missing'}
													missing
												{:else}
													{stat.count} · {ago(stat.newest)}
												{/if}
											</button>
										{/if}
									</td>
								{/each}
								<td class="faint">{progress(asset)}</td>
							</tr>
						{/each}
					</tbody>
				{/each}
			</table>
			<p class="faint legend">
				<b class="done">done</b> files are there · <b class="stale">stale</b> the step before
				changed after this one (run this step again) · <b class="missing">missing</b> no files yet. Read
				from the files only; nothing here runs a step.
			</p>
		</div>
	</section>

	{#if open}
		<aside>
			<div class="row">
				<h2>{open.asset.name} · {open.step}</h2>
				<span class="spacer"></span>
				<button onclick={() => (open = undefined)}>Close</button>
			</div>
			<p class="mono faint">{open.asset.steps[open.step]}</p>
			{#if !files.length}<p class="muted">No files match.</p>{/if}
			<ul>
				{#each files as file, index}
					<li>
						{#if IMAGE.test(file.name)}
							<button
								class="thumb checker"
								onclick={() =>
									openLightbox(
										files
											.filter((one) => IMAGE.test(one.name))
											.map((one) => ({ src: repo(one.path, one.mtime), label: one.path })),
										files.filter((one) => IMAGE.test(one.name)).indexOf(file),
									)}
							>
								<img src={repo(file.path, file.mtime)} alt={file.name} loading="lazy" />
							</button>
						{/if}
						<div>
							<a href={repo(file.path)} target="_blank" rel="noreferrer" class="mono">{file.path}</a
							>
							<div class="faint">{ago(file.mtime)} · {new Date(file.mtime).toLocaleString()}</div>
						</div>
					</li>
					{#if index === 39}<li class="faint">… first 40 shown</li>{/if}
				{/each}
			</ul>
		</aside>
	{/if}
</div>

<style>
	.view {
		height: 100%;
		display: grid;
		grid-template-columns: 1fr auto;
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

	.body {
		flex: 1;
		overflow: auto;
		padding: 8px 14px 20px;
	}

	table {
		border-collapse: collapse;
		width: 100%;
	}

	th {
		text-align: left;
		font-weight: 500;
		color: var(--muted);
		padding: 6px 8px;
		position: sticky;
		top: 0;
		background: var(--bg);
	}

	td {
		padding: 2px 4px;
		border-top: 1px solid #1d2026;
	}

	.group td {
		padding-top: 14px;
		color: var(--muted);
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		border: 0;
	}

	.asset {
		font-weight: 600;
		padding-left: 8px;
	}

	.cell {
		width: 100%;
		text-align: left;
		background: none;
		display: flex;
		gap: 8px;
		align-items: center;
		color: var(--muted);
		padding: 5px 8px;
	}

	.cell:hover,
	.cell.picked {
		background: var(--raised);
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		flex: none;
	}

	.done .dot,
	.chip.done {
		background: var(--ok);
	}

	.stale .dot,
	.chip.stale {
		background: var(--warn);
	}

	.missing .dot {
		background: transparent;
		box-shadow: inset 0 0 0 1px var(--faint);
	}

	.chip.missing {
		background: var(--raised);
		color: var(--muted);
	}

	.chip {
		padding: 2px 8px;
		border-radius: var(--radius);
		color: #10131a;
		font-size: 12px;
	}

	.cell.stale {
		color: var(--warn);
	}

	b.done {
		color: var(--ok);
	}

	b.stale {
		color: var(--warn);
	}

	b.missing {
		color: var(--muted);
	}

	.legend {
		margin-top: 14px;
		font-size: 12px;
	}

	aside {
		width: 440px;
		border-left: 1px solid var(--line);
		background: var(--panel);
		padding: 12px 14px;
		overflow: auto;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	aside p {
		margin: 0;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	li {
		display: flex;
		gap: 8px;
		align-items: center;
		font-size: 12px;
		word-break: break-all;
	}

	.thumb {
		width: 56px;
		height: 56px;
		padding: 0;
		flex: none;
	}

	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	a {
		color: var(--text);
	}
	@media (max-width: 820px) {
		.view {
			grid-template-columns: 1fr;
			height: auto;
		}

		.body {
			overflow-x: auto;
		}

		table {
			min-width: 720px;
		}

		aside {
			width: auto;
			border-left: 0;
			border-top: 1px solid var(--line);
		}
	}
</style>
