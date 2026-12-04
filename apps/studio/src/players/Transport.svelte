<script lang="ts">
	// Play, stop, scrub, step and speed, for any player that has a time and a length (seconds).
	type Props = {
		time: number;
		duration: number;
		playing: boolean;
		loop: boolean;
		speed: number;
		fps?: number;
		onseek: (time: number) => void;
	};
	let {
		time,
		duration,
		playing = $bindable(),
		loop = $bindable(),
		speed = $bindable(),
		fps = 30,
		onseek,
	}: Props = $props();

	const SPEEDS = [0.1, 0.25, 0.5, 1, 1.5, 2];
	const frame = $derived(Math.round(time * fps));
	const frames = $derived(Math.max(1, Math.round(duration * fps)));

	const step = (by: number) => {
		playing = false;
		onseek(Math.min(duration, Math.max(0, (frame + by) / fps)));
	};

	const onkeydown = (event: KeyboardEvent) => {
		if ((event.target as HTMLElement).closest('input, textarea, select')) return;
		if (event.key === ' ') {
			if (!playing && time >= duration - 1e-4) onseek(0);
			playing = !playing;
		} else if (event.key === ',' || event.key === 'ArrowLeft') step(-1);
		else if (event.key === '.' || event.key === 'ArrowRight') step(1);
		else if (event.key === 'Home') onseek(0);
		else if (event.key === 'l') loop = !loop;
		else return;
		event.preventDefault();
	};
</script>

<svelte:window {onkeydown} />

<div class="transport">
	<div class="row">
		<button
			class="play"
			onclick={() => {
				if (!playing && time >= duration - 1e-4) onseek(0);
				playing = !playing;
			}}
			title="Space">{playing ? 'Pause' : 'Play'}</button
		>
		<button onclick={() => step(-1)} title="← or ,">◀ frame</button>
		<button onclick={() => step(1)} title="→ or .">frame ▶</button>
		<button onclick={() => onseek(0)} title="Home">Start</button>
		<button class:on={loop} onclick={() => (loop = !loop)} title="L">Loop</button>
		<span class="spacer"></span>
		<span class="mono">
			{time.toFixed(2)} / {duration.toFixed(2)} s · frame {frame} / {frames} @ {fps} fps
		</span>
		<div class="row speeds">
			{#each SPEEDS as one}
				<button class:on={speed === one} onclick={() => (speed = one)}>{one}×</button>
			{/each}
		</div>
	</div>
	<input
		type="range"
		min="0"
		max={duration}
		step={1 / fps / 4}
		value={time}
		oninput={(event) => {
			playing = false;
			onseek(Number(event.currentTarget.value));
		}}
	/>
</div>

<style>
	.transport {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 10px 14px;
		border-top: 1px solid var(--line);
		background: var(--panel);
	}

	.play {
		min-width: 64px;
		background: var(--accent);
		color: #15121f;
	}

	.spacer {
		flex: 1;
	}

	.speeds {
		gap: 2px;
	}

	.speeds button {
		padding: 5px 7px;
	}

	input {
		width: 100%;
	}
</style>
