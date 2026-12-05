<script lang="ts">
	import { onMount } from 'svelte';
	import * as PIXI from 'pixi.js';
	import { rigbyPixi } from '@rigby2d/pixi-js';

	import { repo } from '../lib/api';
	import type { RigEntry } from '../lib/games';
	import Transport from './Transport.svelte';

	// One Rigby rig, from the files the game loads, with every animation it has. Time is the
	// player's own: the rig never advances by itself, so it can be stopped, scrubbed and stepped.
	type Props = { rig: RigEntry; background: string; guide: boolean; size: 'fit' | number };
	const { rig, background, guide, size }: Props = $props();

	const { loadRigby, RigbySkeleton } = rigbyPixi(PIXI);
	type Skeleton = InstanceType<typeof RigbySkeleton>;

	let host: HTMLDivElement;
	let app: PIXI.Application | undefined;
	let resizer: ResizeObserver | undefined;
	let skeleton = $state<Skeleton | undefined>();
	let names = $state<string[]>([]);
	let animation = $state('');
	let time = $state(0);
	let duration = $state(1);
	let playing = $state(true);
	let loop = $state(true);
	let speed = $state(1);
	let error = $state('');
	// the rig's own canvas (from its first pose): what is fitted into the view
	let box = { x: -256, y: -512, width: 512, height: 512 };
	const frame = new PIXI.Graphics();

	const pose = (at: number) => {
		if (!skeleton || !animation) return;
		skeleton.stop();
		skeleton.play(animation, false, 0);
		skeleton.update(Math.max(0, at));
	};

	const seek = (at: number) => {
		time = Math.min(duration, Math.max(0, at));
		pose(time);
	};

	const choose = (name: string) => {
		animation = name;
		duration = skeleton?.animationDuration(name) ?? 1;
		seek(0);
		playing = true;
	};

	const layout = () => {
		if (!app || !skeleton) return;
		const { width, height } = app.screen;
		const scale =
			size === 'fit'
				? Math.min((width * 0.8) / box.width, (height * 0.8) / box.height) * (rig.fit ?? 1)
				: size / rig.cell;
		skeleton.scale.set(scale);
		skeleton.position.set(
			width / 2 - (box.x + box.width / 2) * scale,
			height / 2 - (box.y + box.height / 2) * scale,
		);
		frame.clear();
		if (guide) {
			// the cell the rig is drawn for: its origin is the canvas's bottom centre
			const cell = rig.cell * scale;
			frame
				.rect(skeleton.x - cell / 2, skeleton.y - cell, cell, cell)
				.stroke({ color: 0x9b87ff, alpha: 0.6, width: 1 })
				.moveTo(skeleton.x - 8, skeleton.y)
				.lineTo(skeleton.x + 8, skeleton.y)
				.moveTo(skeleton.x, skeleton.y - 8)
				.lineTo(skeleton.x, skeleton.y + 8)
				.stroke({ color: 0xffffff, alpha: 0.5, width: 1 });
		}
	};

	onMount(() => {
		let gone = false;
		(async () => {
			try {
				const next = new PIXI.Application();
				await next.init({
					resizeTo: host,
					backgroundAlpha: 0,
					antialias: true,
					autoDensity: true,
					resolution: Math.min(window.devicePixelRatio || 1, 2),
					preference: 'webgl',
				});
				if (gone) return next.destroy(true);
				app = next;
				host.appendChild(app.canvas);
				// Pixi follows the window's size by itself; the box can change without it
				resizer = new ResizeObserver(() => app?.resize());
				resizer.observe(host);
				const data = await loadRigby(repo(rig.skel, Date.now()), repo(rig.atlas, Date.now()));
				if (gone) return;
				const made = new RigbySkeleton(data, { autoUpdate: false });
				app.stage.addChild(frame, made);
				skeleton = made;
				names = made.animationNames;
				made.update(0);
				const bounds = made.getLocalBounds();
				if (bounds.width > 0)
					box = { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
				if (rig.cell)
					box = {
						x: Math.min(box.x, -rig.cell / 2),
						y: Math.min(box.y, -rig.cell),
						width: Math.max(box.width, rig.cell),
						height: Math.max(box.height, rig.cell),
					};
				choose(names.includes('win') ? 'win' : (names[0] ?? ''));
				app.ticker.add((ticker) => {
					if (playing && animation) {
						const next = time + (ticker.deltaMS / 1000) * speed;
						if (next >= duration) {
							if (loop) seek(next % Math.max(duration, 1e-3));
							else {
								seek(duration);
								playing = false;
							}
						} else {
							time = next;
							skeleton?.update((ticker.deltaMS / 1000) * speed);
						}
					}
					layout();
				});
			} catch (failure) {
				error = String(failure);
			}
		})();
		return () => {
			gone = true;
			resizer?.disconnect();
			app?.destroy(true, { children: true });
		};
	});
</script>

<div class="player">
	<div class="anims row">
		{#each names as name}
			<button class:on={animation === name} onclick={() => choose(name)}>
				{name}
				<span class="faint">{(skeleton?.animationDuration(name) ?? 0).toFixed(2)}s</span>
			</button>
		{/each}
		{#if !names.length && !error}<span class="muted">Loading {rig.name}…</span>{/if}
		{#if error}<span class="bad">{error}</span>{/if}
	</div>
	<div class="canvas" bind:this={host} style:background></div>
	<Transport {time} {duration} bind:playing bind:loop bind:speed fps={30} onseek={seek} />
</div>

<style>
	.player {
		height: 100%;
		display: flex;
		flex-direction: column;
	}

	.anims {
		padding: 10px 14px;
		gap: 4px;
		border-bottom: 1px solid var(--line);
	}

	.anims button {
		display: flex;
		gap: 6px;
	}

	.anims button.on .faint {
		color: #3a2f6b;
	}

	.canvas {
		flex: 1;
		min-height: 0;
		position: relative;
		overflow: hidden;
	}

	.canvas :global(canvas) {
		position: absolute;
		inset: 0;
	}

	.bad {
		color: var(--bad);
	}
</style>
