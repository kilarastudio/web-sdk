<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';

	import { stageStatus, startStage, type StageStatus } from './api';
	import type { Game } from './games';

	// Starts the game's stage server (its own dev server, server/api.js) if it is not up, and shows
	// what it is doing until it answers; then the content.
	type Props = { game: Game; children: Snippet };
	const props: Props = $props();

	let status = $state<StageStatus | undefined>();
	let failed = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let gone = false;

	const poll = async () => {
		try {
			status = await stageStatus(props.game.id);
			failed = '';
		} catch (error) {
			failed = String(error);
		}
		if (!gone && !status?.running) timer = setTimeout(poll, 700);
	};

	(async () => {
		try {
			status = await stageStatus(props.game.id);
			if (!status.running) status = await startStage(props.game.id);
		} catch (error) {
			failed = String(error);
		}
		poll();
	})();

	onDestroy(() => {
		gone = true;
		clearTimeout(timer);
	});
</script>

{#if status?.running}
	{@render props.children()}
{:else}
	<div class="wait">
		<h2>Starting the {props.game.name} stage…</h2>
		<p class="muted">
			Its own dev server on port {props.game.stage.port} (<span class="mono"
				>pnpm --filter {props.game.stage.package} exec vite dev</span
			>). The first start takes a few seconds.
		</p>
		{#if failed}<p class="bad">{failed}</p>{/if}
		{#if status?.log.length}
			<pre class="mono">{status.log.join('\n')}</pre>
		{/if}
	</div>
{/if}

<style>
	.wait {
		padding: 32px;
		display: flex;
		flex-direction: column;
		gap: 10px;
		max-width: 760px;
	}

	pre {
		background: var(--panel);
		padding: 10px;
		border-radius: var(--radius);
		max-height: 300px;
		overflow: auto;
		color: var(--muted);
	}

	.bad {
		color: var(--bad);
	}
</style>
