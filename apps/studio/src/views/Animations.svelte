<script lang="ts">
	import { repo } from '../lib/api';
	import type { Game } from '../lib/games';
	import { go, route } from '../lib/route.svelte';
	import RigPlayer from '../players/RigPlayer.svelte';
	import SheetPlayer from '../players/SheetPlayer.svelte';

	// Every animation on its own: the rigs and sheets as the game loads them, and videos. Motion that
	// is code (reels, wins, effects) lives in the game, so it is played on the Scene tab.
	type Props = { game: Game };
	const { game }: Props = $props();

	type Entry = { key: string; group: string; label: string; kind: 'rig' | 'sheet' | 'video' };
	const entries: Entry[] = [
		...game.rigs.map((rig) => ({
			key: `rig:${rig.name}`,
			group: rig.group,
			label: rig.name,
			kind: 'rig' as const,
		})),
		...game.sheets.map((sheet) => ({
			key: `sheet:${sheet.name}`,
			group: sheet.group,
			label: sheet.name,
			kind: 'sheet' as const,
		})),
		...(game.videos ?? []).map((video) => ({
			key: `video:${video.name}`,
			group: video.group,
			label: video.name,
			kind: 'video' as const,
		})),
	];
	const groups = [...new Set(entries.map((entry) => entry.group))];

	const current = $derived(entries.find((entry) => entry.key === route.item) ?? entries[0]);
	const name = $derived(current?.key.split(':').slice(1).join(':'));
	const rig = $derived(
		current?.kind === 'rig' ? game.rigs.find((one) => one.name === name) : undefined,
	);
	const sheet = $derived(
		current?.kind === 'sheet' ? game.sheets.find((one) => one.name === name) : undefined,
	);
	const video = $derived(
		current?.kind === 'video' ? game.videos?.find((one) => one.name === name) : undefined,
	);

	const BACKDROPS = {
		checker: 'var(--checker)',
		dark: '#0b0c0f',
		light: '#f3efe6',
		sky: '#9cc4dd',
	};
	let backdrop = $state<keyof typeof BACKDROPS>('checker');
	let guide = $state(true);
	// fit the view, or a cell as many CSS pixels wide as a player's screen shows it
	const SIZES = [
		{ label: 'Fit', value: 'fit' as const },
		{ label: 'Phone cell (64)', value: 64 },
		{ label: 'Desktop cell (120)', value: 120 },
		{ label: 'Half (256)', value: 256 },
		{ label: '1:1 (512)', value: 512 },
	];
	let size = $state<'fit' | number>('fit');
</script>

<div class="view">
	<aside>
		{#each groups as group}
			<h3>{group}</h3>
			<ul>
				{#each entries.filter((entry) => entry.group === group) as entry}
					<li>
						<button class:on={entry.key === current?.key} onclick={() => go({ item: entry.key })}>
							<span class="kind">{entry.kind}</span>{entry.label}
						</button>
					</li>
				{/each}
			</ul>
		{/each}
		<h3>Code motion</h3>
		<p class="faint">
			Reels, wins, effects and transitions are code in the game: put them together and play them on
			the Scene tab.
		</p>
		<button onclick={() => go({ tab: 'scene', item: '' })}>Open Scene</button>
	</aside>

	<section>
		<header class="row">
			<h2>{current?.label ?? 'Nothing to play'}</h2>
			<span class="spacer"></span>
			{#if rig}
				<select bind:value={size}>
					{#each SIZES as one}<option value={one.value}>{one.label}</option>{/each}
				</select>
				<label class="row"><input type="checkbox" bind:checked={guide} /> Cell guide</label>
			{/if}
			<div class="row seg">
				{#each Object.keys(BACKDROPS) as one}
					<button
						class:on={backdrop === one}
						onclick={() => (backdrop = one as keyof typeof BACKDROPS)}>{one}</button
					>
				{/each}
			</div>
		</header>
		<div class="stage">
			{#if rig}
				{#key rig.name}
					<RigPlayer {rig} background={BACKDROPS[backdrop]} {guide} {size} />
				{/key}
			{:else if sheet}
				{#key sheet.name}
					<SheetPlayer {sheet} background={BACKDROPS[backdrop]} pixelated={game.pixelated} />
				{/key}
			{:else if video}
				{#key video.name}
					<div class="video" style:background={BACKDROPS[backdrop]}>
						<!-- svelte-ignore a11y_media_has_caption -->
						<video src={repo(video.path)} controls loop autoplay muted playsinline></video>
					</div>
				{/key}
			{:else}
				<p class="muted pad">This game lists no rigs, sheets or videos.</p>
			{/if}
		</div>
	</section>
</div>

<style>
	.view {
		height: 100%;
		display: grid;
		grid-template-columns: 220px 1fr;
	}

	aside {
		border-right: 1px solid var(--line);
		padding: 12px 10px;
		overflow: auto;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	aside h3 {
		margin-top: 8px;
		padding: 0 4px;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li button {
		width: 100%;
		text-align: left;
		background: none;
		display: flex;
		gap: 8px;
		padding: 5px 6px;
	}

	li button.on {
		background: var(--raised);
		box-shadow: inset 2px 0 0 var(--accent);
		color: var(--text);
	}

	.kind {
		color: var(--faint);
		font-size: 11px;
		width: 34px;
	}

	aside p {
		margin: 0 4px;
		font-size: 12px;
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

	.seg {
		gap: 2px;
	}

	.stage {
		flex: 1;
		min-height: 0;
	}

	.video {
		height: 100%;
		display: grid;
		place-items: center;
	}

	video {
		max-width: 92%;
		max-height: 92%;
	}

	.pad {
		padding: 20px;
	}
	@media (max-width: 820px) {
		.view {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
		}

		aside {
			border-right: 0;
			border-bottom: 1px solid var(--line);
			max-height: 150px;
		}

		.stage {
			flex: none;
			height: 72vh;
		}
	}
</style>
