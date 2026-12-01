<script lang="ts">
	import { onMount } from 'svelte';
	// Pixi draws one background here, so only what that needs is brought in: the WebGL renderer
	// itself (not Application, which also carries the WebGPU and canvas renderers), and the three
	// parts the scene uses. This keeps about 200 kB of Pixi out of the page.
	import 'pixi.js/filters';
	import 'pixi.js/mesh';
	import 'pixi.js/sprite-tiling';
	import {
		Container,
		DisplacementFilter,
		MeshPlane,
		Sprite,
		Texture,
		TilingSprite,
		WebGLRenderer,
	} from 'pixi.js';

	import { getContext } from '../game/context';
	import { sound } from '../game/sound';

	// The game's world as painted images moved by Pixi, behind the whole screen: the painted sea
	// (static/assets/scene), light from the surface, kelp and corals that bend from the foot,
	// and bubbles. No character: the lantern fish was tried here, swimming under the
	// game and acting on the round, and the user took it out (2026-11-30); that version is kept in
	// output/kilara-keno/background/proto-v1/ScenePixi-with-fish.svelte.
	// A win sends a surge of bubbles up, and the water lightens as the streak climbs.
	const context = getContext();
	const win = $derived(context.stateGame.win);
	const round = $derived(context.stateGame.round);
	const surge = $derived(
		!win || !round?.done ? 0 : win.ratio >= 10 ? 3 : win.ratio >= 3 ? 2 : win.ratio >= 1 ? 1 : 0,
	);
	const lift = $derived(Math.min(round?.best ?? 0, 7));
	// A bonus mode has its own water (builder's choice, 2026-12-01: the bonus rounds looked like
	// any other round): Unbroken Chain plays in deeper, steel-blue water, Golden Chain under gold
	// light. The grade comes and goes in a slow fade when the mode is armed or switched off.
	const level = $derived(context.stateGameDerived.level());

	let host: HTMLDivElement;
	let burst: (level: number) => void = () => {};
	$effect(() => {
		if (!surge) return;
		burst(surge);
		// the bubbles are heard as they are seen
		sound.surge(surge);
	});

	type File =
		| 'plate-wide'
		| 'plate-tall'
		| 'kelp-tall'
		| 'kelp-slim'
		| 'kelp-bush'
		| 'coral-pink'
		| 'coral-orange'
		| 'sponge'
		| 'grass';

	// A thing standing on the sea floor, in the plate's own pixels. x is counted from the left edge
	// of what the screen shows (side 'l'), from its right edge ('r') or from its centre ('c'), so
	// the kelp keeps to the screen's edges on every shape of screen.
	type Plant = {
		file: File;
		side: 'l' | 'r' | 'c';
		x: number;
		base: number;
		height: number;
		// 0 near, 1 far: farther is darker, bluer and behind the light. Kelp stands behind the
		// panels, so all of it is kept far: a dark shape, never a bright one behind text
		depth: number;
		sway: number;
		flip?: boolean;
	};
	// the kelp is kept short: the game stands over most of it, and what shows is its foot
	const WIDE: Plant[] = [
		{ file: 'kelp-tall', side: 'l', x: 130, base: 806, height: 380, depth: 0.7, sway: 20 },
		{ file: 'kelp-slim', side: 'r', x: -120, base: 806, height: 320, depth: 0.75, sway: 18 },
		{ file: 'kelp-slim', side: 'l', x: 40, base: 852, height: 410, depth: 0.55, sway: 26 },
		{
			file: 'kelp-tall',
			side: 'r',
			x: -44,
			base: 850,
			height: 440,
			depth: 0.55,
			sway: 27,
			flip: true,
		},
		{ file: 'kelp-bush', side: 'l', x: 215, base: 846, height: 130, depth: 0.2, sway: 9 },
		{ file: 'grass', side: 'c', x: -150, base: 846, height: 38, depth: 0.25, sway: 3 },
		{ file: 'grass', side: 'c', x: 240, base: 840, height: 34, depth: 0.3, sway: 3, flip: true },
		{ file: 'coral-pink', side: 'c', x: -376, base: 854, height: 96, depth: 0.1, sway: 4 },
		{ file: 'coral-orange', side: 'c', x: 412, base: 852, height: 88, depth: 0.1, sway: 4 },
		{ file: 'sponge', side: 'c', x: 512, base: 857, height: 54, depth: 0.15, sway: 0 },
	];
	// phones: no kelp (behind the balance row and the play bar it shows through and hurts reading)
	const TALL: Plant[] = [
		{ file: 'coral-pink', side: 'l', x: 200, base: 1520, height: 120, depth: 0.1, sway: 5 },
		{ file: 'coral-orange', side: 'r', x: -200, base: 1522, height: 110, depth: 0.1, sway: 5 },
	];

	// Only the pictures the screen's shape shows are fetched (a phone never loads the wide plate
	// or the kelp); the other set follows if the screen is turned.
	const filesOf = (tall: boolean): File[] => [
		tall ? 'plate-tall' : 'plate-wide',
		...new Set((tall ? TALL : WIDE).map((item) => item.file)),
	];
	const picture = async (file: File) => {
		const image = new Image();
		image.src = `./assets/scene/${file}.webp`;
		await image.decode();
		return Texture.from(image);
	};

	const tintAt = (depth: number) => {
		const k = 1 - 0.5 * depth;
		const channel = (base: number, pull: number) =>
			Math.round(255 * k * (base + (pull - base) * depth));
		return (channel(1, 0.72) << 16) | (channel(1, 0.9) << 8) | channel(1, 1);
	};

	const canvasTexture = (
		width: number,
		height: number,
		draw: (c: CanvasRenderingContext2D) => void,
	) => {
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		draw(canvas.getContext('2d')!);
		return Texture.from(canvas);
	};

	onMount(() => {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const renderer = new WebGLRenderer();
		const stage = new Container();
		const loading = new Map<File, Promise<void>>();
		const pictures: Partial<Record<File, Texture>> = {};
		const need = (tall: boolean) =>
			Promise.all(
				filesOf(tall).map((file) => {
					if (!loading.has(file))
						loading.set(
							file,
							picture(file).then((texture) => void (pictures[file] = texture)),
						);
					return loading.get(file);
				}),
			);
		const texture = (file: File) => pictures[file]!;
		let dead = false;
		let ready = false;
		let request = 0;
		let watcher: ResizeObserver | undefined;

		(async () => {
			await Promise.all([
				renderer.init({
					width: host.clientWidth || 1,
					height: host.clientHeight || 1,
					backgroundAlpha: 0,
					antialias: true,
					autoDensity: true,
					resolution: Math.min(devicePixelRatio || 1, 2),
				}),
				need(host.clientHeight > host.clientWidth),
			]);
			if (dead) return renderer.destroy(true);
			ready = true;
			host.appendChild(renderer.canvas);

			// what the code draws: a light shaft, a bubble, the water's wobble
			const shaftTexture = canvasTexture(64, 256, (c) => {
				const fade = c.createLinearGradient(0, 0, 0, 256);
				fade.addColorStop(0, 'rgba(159,230,255,0.42)');
				fade.addColorStop(0.7, 'rgba(127,212,255,0.08)');
				fade.addColorStop(1, 'rgba(127,212,255,0)');
				const across = c.createLinearGradient(0, 0, 64, 0);
				across.addColorStop(0, 'rgba(0,0,0,0)');
				across.addColorStop(0.5, 'rgba(0,0,0,1)');
				across.addColorStop(1, 'rgba(0,0,0,0)');
				c.fillStyle = fade;
				c.fillRect(0, 0, 64, 256);
				c.globalCompositeOperation = 'destination-in';
				c.fillStyle = across;
				c.fillRect(0, 0, 64, 256);
			});
			const bubbleTexture = canvasTexture(64, 64, (c) => {
				c.strokeStyle = 'rgba(190,236,255,0.9)';
				c.lineWidth = 4;
				c.beginPath();
				c.arc(32, 32, 27, 0, Math.PI * 2);
				c.stroke();
				c.fillStyle = 'rgba(159,230,255,0.14)';
				c.fill();
				c.strokeStyle = 'rgba(255,255,255,0.75)';
				c.lineWidth = 5;
				c.lineCap = 'round';
				c.beginPath();
				c.arc(32, 32, 18, Math.PI * 1.1, Math.PI * 1.45);
				c.stroke();
			});
			const wobbleTexture = canvasTexture(256, 256, (c) => {
				const image = c.createImageData(256, 256);
				for (let y = 0; y < 256; y++)
					for (let x = 0; x < 256; x++) {
						const a = (x / 256) * Math.PI * 2;
						const b = (y / 256) * Math.PI * 2;
						const i = (y * 256 + x) * 4;
						image.data[i] = 128 + 60 * Math.sin(a * 2 + Math.sin(b * 3)) + 40 * Math.sin(b * 5);
						image.data[i + 1] = 128 + 60 * Math.sin(b * 2 + Math.sin(a * 3)) + 40 * Math.sin(a * 4);
						image.data[i + 2] = 128;
						image.data[i + 3] = 255;
					}
				c.putImageData(image, 0, 0);
			});
			wobbleTexture.source.addressMode = 'repeat';
			// the surface's own swell: the same kind of map, but strong at the top of the screen and
			// gone by two fifths of the way down, so the painted waves roll while the deep stays calm
			const swellTexture = canvasTexture(256, 256, (c) => {
				const image = c.createImageData(256, 256);
				for (let y = 0; y < 256; y++) {
					const near = Math.max(0, 1 - y / 100) ** 1.5;
					for (let x = 0; x < 256; x++) {
						const a = (x / 256) * Math.PI * 2;
						const b = (y / 256) * Math.PI * 2;
						const i = (y * 256 + x) * 4;
						image.data[i] =
							128 + near * (80 * Math.sin(a * 2 + b * 6) + 40 * Math.sin(a * 5 - b * 9));
						image.data[i + 1] = 128 + near * (90 * Math.sin(a * 3 + Math.sin(b * 8) * 2));
						image.data[i + 2] = 128;
						image.data[i + 3] = 255;
					}
				}
				c.putImageData(image, 0, 0);
			});
			swellTexture.source.addressMode = 'repeat';
			// light the waves throw down: a net of bright lines, as sunlight makes under water. It
			// repeats sideways and fades out downwards.
			const netTexture = canvasTexture(512, 256, (c) => {
				const image = c.createImageData(512, 256);
				for (let y = 0; y < 256; y++) {
					const fade = Math.max(0, 1 - y / 250) ** 1.6;
					for (let x = 0; x < 512; x++) {
						const a = (x / 512) * Math.PI * 2;
						const b = (y / 256) * Math.PI * 2;
						const one =
							Math.sin(a * 3 + 1.6 * Math.sin(b * 2 + a)) + Math.sin(b * 3 + 1.4 * Math.sin(a * 2));
						const two = Math.sin(a * 5 - b * 2 + Math.sin(a * 2 + b * 3));
						const line = (1 - Math.abs(one) / 2) ** 7 + 0.6 * (1 - Math.abs(two)) ** 9;
						const i = (y * 512 + x) * 4;
						image.data[i] = 190;
						image.data[i + 1] = 240;
						image.data[i + 2] = 255;
						image.data[i + 3] = Math.min(255, 255 * line * fade);
					}
				}
				c.putImageData(image, 0, 0);
			});

			// the stage is laid out in the plate's pixels and scaled to cover the screen
			const world = new Container();
			stage.addChild(world);
			const plate = new Sprite();
			const wobble = new Sprite(wobbleTexture);
			wobble.scale.set(4);
			const far = new Container();
			const shafts = new Container();
			const near = new Container();
			const bubbles = new Container();
			const swell = new Sprite(swellTexture);
			// the light nets: two under the surface that drift against each other, one on the sea floor
			const net = (alpha: number) => {
				const sprite = new TilingSprite({ texture: netTexture, width: 512, height: 256 });
				sprite.blendMode = 'add';
				sprite.alpha = alpha;
				return sprite;
			};
			const nets = { top: net(0.5), under: net(0.32), floor: net(0.22) };
			world.addChild(
				plate,
				wobble,
				swell,
				nets.top,
				nets.under,
				far,
				shafts,
				nets.floor,
				near,
				bubbles,
			);
			wobble.renderable = false;
			swell.renderable = false;
			if (still) nets.under.visible = false;
			else
				plate.filters = [
					new DisplacementFilter({ sprite: wobble, scale: 9 }),
					new DisplacementFilter({ sprite: swell, scale: 22 }),
				];

			type Bender = { mesh: MeshPlane; rest: Float32Array; sway: number; phase: number };
			let benders: Bender[] = [];
			const plant = (item: Plant, x: number, index: number) => {
				const source = texture(item.file);
				const mesh = new MeshPlane({ texture: source, verticesX: 5, verticesY: 12 });
				const scale = item.height / source.height;
				mesh.scale.set(item.flip ? -scale : scale, scale);
				mesh.position.set(
					x + ((item.flip ? 1 : -1) * source.width * scale) / 2,
					item.base - item.height,
				);
				mesh.tint = tintAt(item.depth);
				(item.depth > 0.5 ? far : near).addChild(mesh);
				const { buffer } = mesh.geometry.getAttribute('aPosition');
				benders.push({
					mesh,
					rest: Float32Array.from(buffer.data as Float32Array),
					sway: item.sway / scale,
					phase: index * 1.7,
				});
			};

			const shaftList = [0.08, 0.2, 0.33, 0.47, 0.6, 0.74, 0.86, 0.95].map((at, i) => {
				const shaft = new Sprite(shaftTexture);
				shaft.anchor.set(0.5, 0);
				shaft.blendMode = 'add';
				shafts.addChild(shaft);
				return {
					shaft,
					at,
					x: 0,
					tall: 0,
					width: [220, 120, 170, 260, 110, 200, 130, 240][i],
					pace: [7, 5.5, 9, 8, 6, 10, 6.5, 7.5][i],
				};
			});

			let time = 0;

			type Bubble = { sprite: Sprite; speed: number; sway: number; phase: number; once: boolean };
			const bubbleList: Bubble[] = [];
			const view = { x0: 0, x1: 0, y0: 0, y1: 0, width: 0, height: 0, tall: false };
			const addBubble = (once: boolean, i: number) => {
				const sprite = new Sprite(bubbleTexture);
				sprite.anchor.set(0.5);
				const size = once ? 14 + (i % 6) * 7 : 7 + (i % 5) * 5;
				sprite.scale.set(size / 64);
				sprite.alpha = once ? 0.85 : 0.5;
				sprite.position.set(
					view.x0 + Math.random() * (view.x1 - view.x0),
					once ? view.y1 + 30 + Math.random() * 160 : view.y0 + Math.random() * (view.y1 - view.y0),
				);
				bubbles.addChild(sprite);
				bubbleList.push({
					sprite,
					speed: once ? 420 + Math.random() * 380 : 38 + (i % 6) * 14,
					sway: (i % 2 ? 1 : -1) * (10 + (i % 4) * 6),
					phase: i,
					once,
				});
			};
			burst = (level) => {
				if (still) return;
				for (let i = 0; i < [0, 20, 40, 70][level]; i++) addBubble(true, i);
			};

			const layout = () => {
				const { width, height } = renderer.screen;
				const tall = height > width;
				// a screen just turned: its pictures are on the way, and fit() lays out when they are in
				if (!width || !height || filesOf(tall).some((file) => !pictures[file])) return;
				const source = texture(tall ? 'plate-tall' : 'plate-wide');
				plate.texture = source;
				// a little over the screen, so the wobble never shows an edge
				const scale = Math.max(width / source.width, height / source.height) * 1.03;
				world.scale.set(scale);
				world.position.set(
					(width - source.width * scale) / 2,
					(height - source.height * scale) / 2,
				);
				const reset = tall !== view.tall || !view.width;
				Object.assign(view, {
					x0: -world.x / scale,
					x1: (width - world.x) / scale,
					y0: -world.y / scale,
					y1: (height - world.y) / scale,
					width: source.width,
					height: source.height,
					tall,
				});
				for (const { mesh } of benders) mesh.destroy();
				benders = [];
				(tall ? TALL : WIDE).forEach((item, index) =>
					plant(
						item,
						item.side === 'l'
							? view.x0 + item.x
							: item.side === 'r'
								? view.x1 + item.x
								: (view.x0 + view.x1) / 2 + item.x,
						index,
					),
				);
				const wide = view.x1 - view.x0;
				const high = view.y1 - view.y0;
				for (const item of shaftList) {
					item.x = view.x0 + item.at * wide;
					item.tall = (high + 60) / 256;
					item.shaft.position.set(item.x, view.y0 - 20);
					item.shaft.scale.set(item.width / 64, item.tall);
				}
				// the swell covers the screen once from top to bottom and repeats sideways
				swell.position.y = view.y0;
				swell.scale.set(3.2, high / 256);
				// the nets: the upper third of the screen, and the sea floor (upside down, so it is
				// brightest on the sand)
				for (const [sprite, share, scale] of [
					[nets.top, view.tall ? 0.16 : 0.26, 1.5],
					[nets.under, view.tall ? 0.22 : 0.36, 2.3],
					[nets.floor, 0.26, 1.2],
				] as const) {
					const tall = high * share;
					sprite.width = wide;
					sprite.height = tall;
					// a little more than the sprite's height, so the texture's faded foot never wraps round
					// to its bright top
					sprite.tileScale.set(scale, tall / 244);
					sprite.position.set(view.x0, view.y0);
				}
				nets.floor.tileScale.y *= -1;
				nets.floor.position.y = view.y1 - high * 0.26;
				if (reset) {
					for (const { sprite } of bubbleList) sprite.destroy();
					bubbleList.length = 0;
					if (!still) for (let i = 0; i < 26; i++) addBubble(false, i);
				}
			};
			const fit = async () => {
				const width = host.clientWidth;
				const height = host.clientHeight;
				if (!width || !height) return;
				renderer.resize(width, height);
				await need(height > width);
				if (dead) return;
				layout();
				if (still) renderer.render(stage);
			};
			watcher = new ResizeObserver(fit);
			watcher.observe(host);
			layout();

			const frame = (seconds: number) => {
				time += seconds;
				wobble.x = time * 14;
				wobble.y = time * 9;
				// the surface rolls sideways; its light drifts with it, the two nets against each other
				swell.x = view.x0 + time * 46;
				nets.top.tilePosition.x = time * 34;
				nets.under.tilePosition.x = -time * 21;
				nets.floor.tilePosition.x = time * 16;
				// quiet: the board stands over this light, and on a phone the streak row does too
				const soft = view.tall ? 0.55 : 1;
				nets.top.alpha = soft * (0.15 + 0.06 * Math.sin(time * 0.9));
				nets.under.alpha = soft * (0.09 + 0.04 * Math.sin(time * 0.6 + 2));
				nets.floor.alpha = 0.11 + 0.05 * Math.sin(time * 1.3 + 1);

				for (const { mesh, rest, sway, phase } of benders) {
					const { buffer } = mesh.geometry.getAttribute('aPosition');
					const data = buffer.data as Float32Array;
					const height = rest[rest.length - 1];
					for (let i = 0; i < data.length; i += 2) {
						// 0 at the foot, 1 at the tip: the foot holds, the tip trails the stem
						const up = 1 - rest[i + 1] / height;
						data[i] =
							rest[i] +
							sway * up * up * Math.sin(time * 1.15 + phase - up * 2.2) +
							sway * 0.25 * up * Math.sin(time * 2.6 + phase * 2);
					}
					buffer.update();
				}

				// the shafts lean, wander, widen and narrow, and brighten and dim, each at its own pace,
				// with a quicker flicker on top as the waves pass over them
				shaftList.forEach(({ shaft, pace, x, width, tall }, i) => {
					const slow = Math.sin((time / pace) * Math.PI + i * 1.9);
					shaft.skew.x = 0.16 * slow;
					shaft.x = x + 46 * Math.sin((time / (pace * 1.7)) * Math.PI + i * 0.8);
					shaft.scale.x =
						(width / 64) * (1 + 0.28 * Math.sin((time / (pace * 0.45)) * Math.PI + i * 2.3));
					shaft.scale.y = tall * (0.86 + 0.14 * Math.sin((time / (pace * 0.8)) * Math.PI + i));
					shaft.alpha = Math.max(
						0,
						0.34 +
							0.36 * Math.sin((time / (pace * 0.6)) * Math.PI + i) +
							0.14 * Math.sin(time * 2.7 + i * 1.3),
					);
				});

				for (let i = bubbleList.length - 1; i >= 0; i--) {
					const bubble = bubbleList[i];
					bubble.sprite.y -= bubble.speed * seconds;
					bubble.sprite.x += Math.cos(time * 0.9 + bubble.phase) * bubble.sway * seconds;
					if (bubble.sprite.y < view.y0 - 40) {
						if (bubble.once) {
							bubble.sprite.destroy();
							bubbleList.splice(i, 1);
						} else {
							bubble.sprite.y = view.y1 + 30;
							bubble.sprite.x = view.x0 + Math.random() * (view.x1 - view.x0);
						}
					}
				}
			};
			frame(0);
			if (still) return renderer.render(stage);
			let last = performance.now();
			const tick = (now: number) => {
				request = requestAnimationFrame(tick);
				frame(Math.min(now - last, 50) / 1000);
				last = now;
				renderer.render(stage);
			};
			request = requestAnimationFrame(tick);
		})();

		return () => {
			dead = true;
			burst = () => {};
			cancelAnimationFrame(request);
			watcher?.disconnect();
			if (!ready) return;
			stage.destroy({ children: true });
			renderer.destroy(true);
		};
	});
</script>

<div
	class="scene"
	class:surge-1={surge === 1}
	class:surge-2={surge === 2}
	class:surge-3={surge === 3}
	style:--lift={lift}
	aria-hidden="true"
>
	<div class="stage" bind:this={host}></div>
	<div class="grade steel" class:on={level === 'chain'}></div>
	<div class="grade golden" class:on={level === 'chainmax'}></div>
	<div class="glow"></div>
	<!-- from three times the cost the sun comes down through the water in shafts, as in the win show -->
	<div class="rays" class:on={surge >= 2} class:gold={surge === 3}></div>
</div>

<style lang="scss">
	.scene {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background-color: #06182c;
		pointer-events: none;
	}

	.stage {
		position: absolute;
		inset: 0;

		:global(canvas) {
			display: block;
		}
	}

	/* a bonus mode's own water: a wash over the painted sea, never over the game */
	.grade {
		position: absolute;
		inset: 0;
		opacity: 0;
		transition: opacity 0.9s ease-in-out;

		&.on {
			opacity: 1;
		}
	}

	.steel {
		background:
			radial-gradient(110% 70% at 50% 0%, rgba(150, 200, 255, 0.34), transparent 70%),
			linear-gradient(180deg, rgba(8, 20, 70, 0.3), rgba(2, 6, 34, 0.72));
	}

	.golden {
		background:
			radial-gradient(120% 85% at 50% 0%, rgba(255, 214, 110, 0.6), transparent 74%),
			linear-gradient(180deg, rgba(120, 76, 0, 0.1), rgba(40, 20, 0, 0.36));
	}

	.rays {
		position: absolute;
		inset: -30% -40% 0;
		background: repeating-conic-gradient(
			from 150deg at 50% 0%,
			rgba(190, 240, 255, 0) 0deg,
			rgba(190, 240, 255, 0.26) 3deg,
			rgba(190, 240, 255, 0) 7deg,
			rgba(190, 240, 255, 0) 11deg
		);
		mask-image: linear-gradient(to bottom, #000 10%, transparent 85%);
		transform-origin: 50% 0;
		opacity: 0;
		transition: opacity 0.6s ease-out;
		animation: rays-lean 6s ease-in-out infinite alternate;

		&.on {
			opacity: 1;
		}

		&.gold {
			background: repeating-conic-gradient(
				from 150deg at 50% 0%,
				rgba(255, 226, 150, 0) 0deg,
				rgba(255, 226, 150, 0.34) 3deg,
				rgba(255, 226, 150, 0) 7deg,
				rgba(255, 226, 150, 0) 11deg
			);
		}
	}

	@keyframes rays-lean {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(5deg);
		}
	}

	/* the water lightens as the chain climbs, and floods with light on a win */
	.glow {
		position: absolute;
		inset: 0;
		background: radial-gradient(
			120% 90% at 50% 0%,
			rgba(120, 214, 255, 0.5),
			rgba(120, 214, 255, 0) 70%
		);
		opacity: calc(var(--lift) * 0.05);
		transition: opacity 0.5s ease-out;
	}

	.surge-1 .glow {
		opacity: 0.5;
	}

	.surge-2 .glow {
		opacity: 0.7;
	}

	.surge-3 .glow {
		background: radial-gradient(
			130% 100% at 50% 0%,
			rgba(255, 221, 120, 0.62),
			rgba(255, 201, 60, 0) 72%
		);
		opacity: 1;
	}
</style>
