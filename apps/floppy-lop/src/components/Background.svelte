<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	import { Rectangle } from 'pixi-svelte';
	import { stateUi } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { world } from '../game/world.svelte';
	import { breeze, startBreeze, syncBreeze } from '../game/breeze.svelte';
	import { clamp01, lerp, mixColor, onFrame } from '../game/motion';
	import { backgroundCover } from '../game/background';
	import {
		sceneFlopArrived,
		sceneLayout,
		sceneReady,
		sceneTexture,
		type Time,
	} from '../game/scene.svelte';
	import { PALETTE } from '../game/constants';
	import { joltAt } from '../game/impact.svelte';

	// The lazy rabbit's home (style.md, Background): a painted meadow at two times of day, midday
	// for the base game and late afternoon for Flop Time (world.mix turns one into the other).
	// It follows what released slots do (user, 2026-12-07): the world is painted, soft and a little
	// out of focus; what stands at the board's distance (the tree house, the hammock) is painted
	// sharp; grass in front of everything is out of focus again; the board is the sharpest thing.
	// Back to front: the plate (meadow and empty sky), the dusk tint, sun, moon and clouds, the
	// plate's land once more (so the sun sets behind the hills), the clouds' shadows on the grass,
	// the empty hammock, the tree house, the grass in front.
	// What moves, all on the one breeze (game/breeze.svelte.ts): the clouds drift and their shadows
	// cross the meadow; the tree's crown leans into the wind, its top a moment later, and its
	// leaves stir; the hammock swings; the grass in front bends; leaves come off the crown and
	// cross the meadow; a big win sends a gust through all of it. Something is always moving, also
	// between two swells of the wind (the studio's idle measure, stake-reviewer: a screen that
	// stands still reads as unfinished). The hammock hangs empty (user, 2026-12-07: "kita pakai
	// hammock kosong tanpa kelinci saja seperti awal"; a rabbit asleep in it was built that day
	// and taken out again). In Flop Time the dusk deepens and the moon climbs a step every free
	// spin, and a retrigger lifts the sun back a step.
	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const sky = $derived(mixColor(PALETTE.base.sky, PALETTE.flop.sky, world.mix));

	const root = addLayer(new PIXI.Container());
	root.zIndex = -2;

	const TIMES: Time[] = ['day', 'flop'];
	// a picture laid as a grid that can bend: where each corner lies at rest, and precomputed
	// static weights/noise so per-frame bending never calls Math.pow or noise() on 300+ vertices
	type Plane = {
		mesh: PIXI.MeshPlane;
		geometry: PIXI.MeshGeometry;
		rest: Float32Array;
		cols: number;
		rows: number;
		// precomputed vertex tables per plane kind
		weight: Float32Array;
		aux0: Float32Array;
		aux1: Float32Array;
		aux2: Float32Array;
		aux3: Float32Array;
		aux4: Float32Array;
	};
	// a number between 0 and 1 that is always the same for the same corner
	const noise = (index: number, salt: number) => {
		const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
		return value - Math.floor(value);
	};
	const plane = (
		texture: PIXI.Texture,
		cols: number,
		rows: number,
		kind: 'tree' | 'hammock' | 'front',
	): Plane => {
		const mesh = new PIXI.MeshPlane({ texture, verticesX: cols, verticesY: rows });
		const geometry = mesh.geometry;
		const count = cols * rows;
		const weight = new Float32Array(count);
		const aux0 = new Float32Array(count);
		const aux1 = new Float32Array(count);
		const aux2 = new Float32Array(count);
		const aux3 = new Float32Array(count);
		const aux4 = new Float32Array(count);
		for (let index = 0; index < count; index++) {
			const u = (index % cols) / (cols - 1);
			const v = Math.floor(index / cols) / (rows - 1);
			if (kind === 'tree') {
				const high = clamp01((0.45 - v) / 0.45);
				weight[index] = high * high * (3 - 2 * high);
				aux0[index] = (u - 0.5) * 2;
				aux1[index] = 1.0 + 0.7 * noise(index, 1);
				aux2[index] = 6.283 * noise(index, 2);
				aux3[index] = 0.8 + 0.6 * noise(index, 3);
				aux4[index] = 6.283 * noise(index, 4);
			} else if (kind === 'hammock') {
				const across = Math.sin(Math.PI * clamp01((u - 0.12) / 0.76)) ** 1.3;
				weight[index] = across * clamp01((0.98 - v) / 0.1);
			} else {
				weight[index] = (1 - v) ** 1.7;
				aux0[index] = noise(index, 5) * 2.4;
				aux1[index] = noise(index, 6) * 3;
			}
		}
		return {
			mesh,
			geometry,
			rest: Float32Array.from(geometry.positions),
			cols,
			rows,
			weight,
			aux0,
			aux1,
			aux2,
			aux3,
			aux4,
		};
	};

	// The sun and the moon are light, not objects: drawn here as soft discs (no rays, no rings).
	const glow = (size: number, paint: (context: CanvasRenderingContext2D, half: number) => void) => {
		const element = document.createElement('canvas');
		element.width = size;
		element.height = size;
		const context2d = element.getContext('2d');
		if (context2d) paint(context2d, size / 2);
		return PIXI.Texture.from(element);
	};
	// the disc is DISC of the picture's half-width; the rest is its light in the air
	const DISC = 0.3;
	const sunTexture = (core: string, rim: string, air: string) =>
		glow(384, (context2d, half) => {
			const light = context2d.createRadialGradient(half, half, 0, half, half, half);
			light.addColorStop(0, core);
			light.addColorStop(DISC * 0.72, core);
			light.addColorStop(DISC, rim);
			light.addColorStop(DISC * 1.12, `rgba(${air},0.42)`);
			light.addColorStop(0.62, `rgba(${air},0.12)`);
			light.addColorStop(1, `rgba(${air},0)`);
			context2d.fillStyle = light;
			context2d.fillRect(0, 0, half * 2, half * 2);
		});
	const moonTexture = () =>
		glow(256, (context2d, half) => {
			const air = context2d.createRadialGradient(half, half, 0, half, half, half);
			air.addColorStop(0, 'rgba(255,240,214,0.3)');
			air.addColorStop(1, 'rgba(255,240,214,0)');
			context2d.fillStyle = air;
			context2d.fillRect(0, 0, half * 2, half * 2);
			// a waxing crescent: a disc with a second disc taken out of it, on a canvas of its own
			const cut = document.createElement('canvas');
			cut.width = cut.height = half * 2;
			const shape = cut.getContext('2d');
			if (!shape) return;
			const radius = half * DISC * 1.5;
			shape.fillStyle = '#fff4dc';
			shape.beginPath();
			shape.arc(half, half, radius, 0, Math.PI * 2);
			shape.fill();
			shape.globalCompositeOperation = 'destination-out';
			shape.filter = 'blur(1.5px)';
			shape.beginPath();
			shape.arc(half - radius * 0.46, half - radius * 0.2, radius * 0.92, 0, Math.PI * 2);
			shape.fill();
			context2d.drawImage(cut, 0, 0);
		});

	// The scene's parts, made once the pictures are in. Things that look the same at both times of
	// day but for their light (clouds, the grass in front) are one picture, tinted; the rest is a
	// midday picture with the afternoon's over it, shown by world.mix.
	type Pair<T> = Record<Time, T>;
	type Scene = {
		plate: Pair<PIXI.Sprite>;
		dusk: PIXI.Graphics;
		sun: Pair<PIXI.Sprite>;
		moon: PIXI.Sprite;
		clouds: PIXI.Sprite[];
		land: Pair<PIXI.Sprite>;
		shadows: PIXI.Sprite[];
		hammockBox: PIXI.Container;
		hammock: Pair<Plane>;
		treeBox: PIXI.Container;
		tree: Pair<Plane>;
		fronts: Plane[];
		leaves: PIXI.Graphics[];
		own: PIXI.Texture[];
		planes: Plane[];
	};
	let scene: Scene | undefined;
	// Flop Time's pictures arrive after the game has opened (scene.svelte.ts): the scene is built
	// with the day's standing in for them and takes the real ones when they are in.
	let flopSeen = sceneFlopArrived();
	const takeFlop = (made: Scene) => {
		const get = (name: string) => sceneTexture(`flop/${name}`);
		const [plate, land, tree, hammock] = ['plate', 'land', 'tree', 'hammock'].map(get);
		if (plate) made.plate.flop.texture = plate;
		if (land) made.land.flop.texture = land;
		// the pictures are the day's size: the bent grids keep their shape
		for (const [bent, texture] of [
			[made.tree.flop, tree],
			[made.hammock.flop, hammock],
		] as const) {
			if (!texture) continue;
			bent.mesh.autoResize = false;
			bent.mesh.texture = texture;
		}
	};

	const build = (): Scene | undefined => {
		const get = (name: string) => sceneTexture(name);
		const need = ['plate', 'land', 'tree', 'hammock'].flatMap((name) =>
			TIMES.map((time) => get(`${time}/${name}`)),
		);
		if (need.some((texture) => !texture)) return undefined;
		const pair = <T,>(make: (time: Time) => T): Pair<T> => ({
			day: make('day'),
			flop: make('flop'),
		});
		const add = <T extends PIXI.Container>(node: T, parent: PIXI.Container = root) =>
			parent.addChild(node);
		const planes: Plane[] = [];
		const keep = (made: Plane) => (planes.push(made), made);

		const plate = pair((time) => add(new PIXI.Sprite(get(`${time}/plate`))));
		const dusk = add(new PIXI.Graphics().rect(0, 0, 8, 8).fill(0xffffff));
		const own = [
			sunTexture('#fffbe4', '#fff0a6', '255,232,150'),
			sunTexture('#fff3d2', '#ffc878', '255,150,96'),
			moonTexture(),
			// a cloud's shadow on the grass
			glow(128, (context2d, half) => {
				const shade = context2d.createRadialGradient(half, half, 0, half, half, half);
				shade.addColorStop(0, 'rgba(18,52,44,0.3)');
				shade.addColorStop(0.55, 'rgba(18,52,44,0.2)');
				shade.addColorStop(1, 'rgba(18,52,44,0)');
				context2d.fillStyle = shade;
				context2d.fillRect(0, 0, half * 2, half * 2);
			}),
		];
		const sun = pair((time) => add(new PIXI.Sprite(own[time === 'day' ? 0 : 1])));
		const moon = add(new PIXI.Sprite(own[2]));
		for (const sprite of [sun.day, sun.flop, moon]) sprite.anchor.set(0.5);
		const land = pair((time) => new PIXI.Sprite(get(`${time}/land`)));
		// the clouds are made per place (layout), under the land: a box holds their spot in the order
		const cloudBox = add(new PIXI.Container());
		cloudBox.label = 'clouds';
		add(land.day);
		add(land.flop);
		const shadows = [0, 1].map(() => {
			const shadow = add(new PIXI.Sprite(own[3]));
			shadow.anchor.set(0.5);
			return shadow;
		});

		const hammockBox = add(new PIXI.Container());
		const hammock = pair((time) => {
			const made = keep(plane(get(`${time}/hammock`)!, 9, 6, 'hammock'));
			add(made.mesh, hammockBox);
			return made;
		});
		const treeBox = add(new PIXI.Container());
		const tree = pair((time) => {
			const made = keep(plane(get(`${time}/tree`)!, 9, 12, 'tree'));
			add(made.mesh, treeBox);
			return made;
		});
		// leaves off the crown, in its own greens: each a small shape with a midrib, drawn once
		const leafBox = add(new PIXI.Container());
		const leaves = LEAVES.map((leaf) => {
			const shape = new PIXI.Graphics()
				.moveTo(-13, 0)
				.quadraticCurveTo(-2, -9, 13, 0)
				.quadraticCurveTo(-2, 9, -13, 0)
				.fill(leaf.colour)
				.moveTo(-11, 0)
				.lineTo(11, 0)
				.stroke({ color: 0x4f8a24, width: 1.4, alpha: 0.55 });
			return add(shape, leafBox);
		});
		const frontBox = add(new PIXI.Container());
		frontBox.label = 'fronts';
		return {
			plate,
			dusk,
			sun,
			moon,
			clouds: [],
			land,
			shadows,
			hammockBox,
			hammock,
			treeBox,
			tree,
			fronts: [],
			leaves,
			own,
			planes,
		};
	};

	// The view drifts: a slow sway of the eye over the meadow, so near things slide a little
	// against far ones (the grass in front most, the tree house and the hammock less, the hills
	// least, the sky not at all). Two slow turns of unlike length, so it never quite stops and never
	// repeats soon. In the format's units.
	const DRIFT = { room: 28, far: 6, near: 11, front: 22 };
	// how much of the board's knock the meadow behind it takes
	const MEADOW_SHARE = 0.4;

	// Cache reactive layout/scene/world snapshots outside the 60fps loop so frame() never hits
	// Svelte $derived/$state Proxy traps every frame.
	let cachedCanvas = { width: 1, height: 1 };
	let cachedBoardLay = context.stateLayoutDerived.boardLayout();
	let cachedCover = backgroundCover();
	let cachedSceneLayout = sceneLayout();
	let cachedHudBottom = 0;
	let cachedReduced = false;
	let layoutDirty = true;

	$effect(() => {
		cachedCanvas = context.stateLayoutDerived.canvasSizes();
		cachedBoardLay = context.stateLayoutDerived.boardLayout();
		cachedCover = backgroundCover();
		cachedSceneLayout = sceneLayout();
		cachedHudBottom = stateUi.hudInset.bottom;
		layoutDirty = true;
	});
	$effect(() => {
		cachedReduced = prefersReducedMotion.current;
	});

	let lastMoonW = -1;
	const lastShadowSize = [-1, -1, -1, -1];
	// Plain rest-position array (faster to iterate than Map in 60fps loop)
	const restList: { node: PIXI.Container; x: number; y: number; depth: number }[] = [];
	const lay = (made: Scene) => {
		const cover = backgroundCover();
		const { place, pin } = cover;
		root.position.set(cover.x, cover.y);
		root.scale.set(cover.scale);
		// the plate is laid a little larger than its place: the view drifts over it (DRIFT)
		const [px, py, pw, ph] = [
			place.plate[0] - DRIFT.room,
			place.plate[1] - DRIFT.room,
			place.plate[2] + DRIFT.room * 2,
			place.plate[3] + DRIFT.room * 2,
		];
		const layout = cachedSceneLayout;
		restList.length = 0;
		const far = (node: PIXI.Container, depth: number) => {
			restList.push({ node, x: node.x, y: node.y, depth });
		};
		for (const time of TIMES) {
			made.plate[time].position.set(px, py);
			made.plate[time].setSize(pw, ph);
			const [top, bottom] = layout.land[time];
			made.land[time].position.set(px, py + top * ph);
			made.land[time].setSize(pw, (bottom - top) * ph);
			far(made.plate[time], DRIFT.far);
			far(made.land[time], DRIFT.far);
		}
		made.dusk.position.set(px, py);
		made.dusk.setSize(pw, ph);
		made.dusk.tint = Number.parseInt(layout.dusk.tint.replace('#', ''), 16) || 0;

		// the clouds and the grass in front are as many as the place lists
		const cloudBox = root.getChildByLabel('clouds') as PIXI.Container;
		for (const sprite of made.clouds) sprite.destroy();
		made.clouds = place.clouds.flatMap(([picture, , , width]) => {
			const texture = sceneTexture(`cloud-${picture}`);
			if (!texture) return [];
			const sprite = cloudBox.addChild(new PIXI.Sprite(texture));
			sprite.anchor.set(0.5);
			sprite.setSize(width, (width * texture.height) / texture.width);
			return [sprite];
		});
		const frontBox = root.getChildByLabel('fronts') as PIXI.Container;
		for (const front of made.fronts) {
			front.mesh.destroy();
			front.geometry.destroy();
		}
		made.fronts = place.front.flatMap(([picture, x, bottom, height, flip]) => {
			const texture = sceneTexture(`front-${picture}`);
			if (!texture) return [];
			const front = plane(texture, 7, 6, 'front');
			const scale = height / texture.height;
			front.mesh.scale.set(flip ? -scale : scale, scale);
			front.mesh.position.set(
				pin(x) + ((flip ? 1 : -1) * texture.width * scale) / 2,
				bottom - height,
			);
			frontBox.addChild(front.mesh);
			far(front.mesh, DRIFT.front);
			return [front];
		});

		// The hammock keeps clear of the board: beside it on a wide screen (narrower when the window
		// leaves less room there), under it on a phone (lower when the board ends lower, smaller
		// when the controls leave less room).
		const [hx, hBottom, hFull] = place.hammock;
		const hTexture = made.hammock.day.mesh.texture;
		const hLeft = pin(hx) - hFull / 2;
		const panel = context.stateLayoutDerived.boardLayout().panel;
		const unit = (px: number, origin: number) => (px - origin) / cover.scale;
		let hWidth: number;
		let hFoot = hBottom;
		if (place.size[0] > place.size[1]) {
			hWidth = Math.max(hFull * 0.6, Math.min(hFull, unit(panel.x, cover.x) - 14 - hLeft));
		} else {
			const top = unit(panel.y + panel.height, cover.y) + 10;
			const floor = unit(cachedCanvas.height - cachedHudBottom, cover.y) + HAMMOCK_UNDER;
			const high = Math.max(
				0,
				Math.min(floor, Math.max(hBottom, top + (hFull * hTexture.height) / hTexture.width)) - top,
			);
			hWidth = Math.max(hFull * 0.6, Math.min(hFull, (high * hTexture.width) / hTexture.height));
			hFoot = top + (hWidth * hTexture.height) / hTexture.width;
		}
		const hScale = hWidth / hTexture.width;
		made.hammockBox.scale.set(hScale);
		made.hammockBox.position.set(hLeft, hFoot - hTexture.height * hScale);
		const [tx, tBottom, , tHeight] = place.tree;
		const tTexture = made.tree.day.mesh.texture;
		const tScale = tHeight / tTexture.height;
		made.treeBox.scale.set(tScale);
		made.treeBox.position.set(pin(tx) - (tTexture.width * tScale) / 2, tBottom - tHeight);
		far(made.hammockBox, DRIFT.near);
		far(made.treeBox, DRIFT.near);
	};

	// on a phone the hammock's feet may stand this far under the top of the controls' room (the
	// room is the buttons' row; the posts' feet in the grass between them are no loss)
	const HAMMOCK_UNDER = 40;
	// The leaves in the air: how far along its flight each starts, how long a flight is (in the
	// breeze's seconds, so they hurry when it blows), its size, how high on the crown it lets go,
	// how far it falls on the way (shares of the screen's height) and its colour.
	const LEAVES = [
		{ start: 0.0, seconds: 13, size: 1.0, from: 0.16, fall: 0.5, colour: 0x9ccb2f },
		{ start: 0.31, seconds: 16, size: 1.5, from: 0.3, fall: 0.34, colour: 0xc6dc3c },
		{ start: 0.55, seconds: 11, size: 0.8, from: 0.08, fall: 0.62, colour: 0x74b02c },
		{ start: 0.78, seconds: 18, size: 1.25, from: 0.24, fall: 0.2, colour: 0xdccf4a },
		{ start: 0.12, seconds: 15, size: 1.7, from: 0.36, fall: 0.42, colour: 0x8cc230 },
		{ start: 0.44, seconds: 12, size: 0.9, from: 0.12, fall: 0.7, colour: 0xb7d83a },
		{ start: 0.9, seconds: 20, size: 1.35, from: 0.2, fall: 0.28, colour: 0x6aa82a },
		{ start: 0.66, seconds: 14, size: 1.1, from: 0.4, fall: 0.5, colour: 0xd2d646 },
	];
	const CLOUD_SPEED = 13;
	const SHADOW_SPEED = 30;
	let lean = 0;
	let tip = 0;
	let gustAt = -Infinity;
	let gusts = world.gust;
	let clock = 0;
	let last = 0;
	let swaying = -1;

	const frame = (now: number) => {
		// never negative: a clock that steps back (a test's fake clock put in late; a browser's never
		// does) would make the eases below blow up (the wind's own clock has the same guard)
		const dt = Math.max(0, Math.min(0.1, (now - (last || now)) / 1000));
		last = now;
		clock += dt;
		if (!scene && sceneReady()) {
			scene = build();
			layoutDirty = true;
		}
		if (!scene) return;
		if (flopSeen !== sceneFlopArrived()) {
			flopSeen = sceneFlopArrived();
			takeFlop(scene);
			layoutDirty = true;
		}
		const cover = cachedCover;
		const { place, pin, view } = cover;
		const boardLay = cachedBoardLay;
		const layout = cachedSceneLayout;
		if (layoutDirty) {
			lay(scene);
			layoutDirty = false;
			lastShadowSize.fill(-1);
			lastMoonW = -1;
		}
		const { mix, dusk, sunLift, sway } = world;
		const still = cachedReduced ? 0.2 : 1;

		// A knock on the bed goes through the meadow too (game/impact.svelte.ts): the whole picture
		// dips and shakes with the board, less far (it is behind it), and comes as much closer. The
		// plate is laid DRIFT.room larger than its place, which also covers this.
		const jolt = joltAt(now);
		const reach = MEADOW_SHARE * boardLay.scale;
		root.scale.set(cover.scale * jolt.punch);
		root.position.set(
			cover.x + jolt.side * reach - ((jolt.punch - 1) * cachedCanvas.width) / 2,
			cover.y + jolt.dip * reach - ((jolt.punch - 1) * cachedCanvas.height) / 2,
		);
		// the wind keeps the beat of the hour: a 7 s swell at midday, a slower one in Flop Time
		const calm = sway > 0.5 ? 1 : 0;
		if (calm !== swaying) {
			swaying = calm;
			syncBreeze(calm ? 7 : 9);
		}

		const driftX = (Math.sin(clock * 0.43) + 0.4 * Math.sin(clock * 1.07 + 2)) * still;
		const driftY = 0.7 * Math.sin(clock * 0.37 + 1) * still;
		for (let i = 0; i < restList.length; i++) {
			const at = restList[i];
			if (!at.node.destroyed)
				at.node.position.set(at.x + driftX * at.depth, at.y + driftY * at.depth);
		}

		// midday under the afternoon
		const showDay = mix < 0.999;
		const showFlop = mix > 0.001;
		scene.plate.day.visible = showDay;
		scene.plate.flop.visible = showFlop;
		scene.plate.flop.alpha = mix;
		scene.land.day.visible = showDay;
		scene.land.flop.visible = showFlop;
		scene.land.flop.alpha = mix;
		scene.hammock.day.mesh.visible = showDay;
		scene.hammock.flop.mesh.visible = showFlop;
		scene.hammock.flop.mesh.alpha = mix;
		scene.tree.day.mesh.visible = showDay;
		scene.tree.flop.mesh.visible = showFlop;
		scene.tree.flop.mesh.alpha = mix;

		scene.dusk.alpha = mix * dusk * layout.dusk.maxAlpha;
		scene.dusk.visible = scene.dusk.alpha > 0.001;
		// the evening comes over the meadow too, a little
		if (showFlop) {
			const evening = mixColor(0xffffff, 0xc3a9cc, dusk * 0.55);
			scene.land.flop.tint = evening;
			scene.hammock.flop.mesh.tint = evening;
			scene.tree.flop.mesh.tint = evening;
		}

		// one sun: it travels from its midday place down to the hills (and back up), each time of
		// day drawing its own light at that spot; what is in the sky comes down with a cut top
		const skyY = (y: number) => y + cover.lift * clamp01(1 - y / (place.size[1] * 0.45));
		const from = place.sun.day;
		const to = place.sun.flop;
		const sunX = pin(lerp(from[0], to[0], mix));
		const sunY = lerp(skyY(from[1]), to[1], mix) - sunLift * place.sunRetriggerStep * mix;
		// its light breathes a little
		const sunWidth =
			(lerp(from[2], to[2], mix) / DISC) * (1 + 0.035 * still * Math.sin(clock * 1.2));
		scene.sun.day.visible = showDay;
		scene.sun.flop.visible = showFlop;
		if (showDay) {
			scene.sun.day.position.set(sunX, sunY);
			scene.sun.day.setSize(sunWidth, sunWidth);
			scene.sun.day.alpha = 1 - mix;
		}
		if (showFlop) {
			scene.sun.flop.position.set(sunX, sunY);
			scene.sun.flop.setSize(sunWidth, sunWidth);
			scene.sun.flop.alpha = mix;
		}
		const moonAlpha = clamp01(mix * 1.4 - 0.4) * (0.55 + 0.45 * dusk);
		scene.moon.alpha = moonAlpha;
		scene.moon.visible = moonAlpha > 0.001;
		if (scene.moon.visible) {
			const moonWidth = lerp(place.moon.start[2], place.moon.end[2], dusk) / (DISC * 1.5);
			scene.moon.position.set(
				pin(lerp(place.moon.start[0], place.moon.end[0], dusk)),
				skyY(lerp(place.moon.start[1], place.moon.end[1], dusk)),
			);
			if (moonWidth !== lastMoonW) {
				lastMoonW = moonWidth;
				scene.moon.setSize(moonWidth, moonWidth);
			}
		}

		// the clouds drift with the breeze across what is in view, the smaller (farther) ones slower
		const light = mixColor(0xffffff, 0xffd3b4, mix);
		const cloudTint = mixColor(light, 0xb690b4, dusk * 0.5 * mix);
		for (let index = 0; index < place.clouds.length; index++) {
			const sprite = scene.clouds[index];
			if (!sprite) continue;
			const [, x, y, width] = place.clouds[index];
			const span = view.width + width * 2;
			const speed = CLOUD_SPEED * (0.45 + width / 420);
			const along = (((x - view.left + width + breeze.run * speed) % span) + span) % span;
			sprite.position.set(view.left - width + along, skyY(y));
			sprite.tint = cloudTint;
		}

		// the clouds' shadows cross the meadow, a little faster than the clouds seem to (they are near)
		const [, py, , ph] = place.plate;
		const shadowAlpha = 1 - 0.45 * mix;
		for (let index = 0; index < scene.shadows.length; index++) {
			const shadow = scene.shadows[index];
			const width = Math.max(760, view.width * 0.5) * (index ? 0.7 : 1);
			const height = ph * (index ? 0.13 : 0.2);
			const span = view.width + width * 1.2;
			const along = (((breeze.run * SHADOW_SPEED + index * span * 0.55) % span) + span) % span;
			shadow.position.set(view.left - width * 0.6 + along, py + ph * (index ? 0.72 : 0.86));
			if (lastShadowSize[index * 2] !== width || lastShadowSize[index * 2 + 1] !== height) {
				lastShadowSize[index * 2] = width;
				lastShadowSize[index * 2 + 1] = height;
				shadow.setSize(width, height);
			}
			shadow.alpha = shadowAlpha;
		}

		// the wind: the crown leans as it swells, the top of it a moment later; a gust shakes it
		if (world.gust !== gusts) {
			gusts = world.gust;
			gustAt = clock;
		}
		const age = clock - gustAt;
		const gust = age < 1.6 ? Math.exp(-2.4 * age) * Math.sin(age * 10.5) * still : 0;
		const blow = (0.45 + 0.55 * sway) * still;
		// between two swells the air still moves: a slow sway of its own under the wind's
		const air = 0.24 * Math.sin(clock * 0.83) + 0.1 * Math.sin(clock * 1.9 + 1);
		lean += ((breeze.level - 0.32 + air) * blow - lean) * (1 - Math.exp(-dt / 0.45));
		tip += (lean - tip) * (1 - Math.exp(-dt / 0.8));
		const stir = (0.65 + 0.35 * breeze.level) * blow;
		const absLean = Math.abs(lean);
		const tipDiff = (tip - lean) * 0.9;
		for (let t = 0; t < 2; t++) {
			const target = t === 0 ? scene.tree.day : scene.tree.flop;
			if (!target.mesh.visible) continue;
			const positions = target.geometry.positions;
			const { rest: r, weight, aux0, aux1, aux2, aux3, aux4 } = target;
			const count = weight.length;
			for (let i = 0; i < count; i++) {
				const w = weight[i];
				if (w === 0) continue;
				const i2 = i * 2;
				positions[i2] =
					r[i2] +
					46 * (lean * w + tipDiff * w * w) +
					30 * gust * w +
					5 * stir * w * Math.sin(clock * aux1[i] + aux2[i]);
				positions[i2 + 1] =
					r[i2 + 1] -
					8 * absLean * w * aux0[i] +
					4 * stir * w * Math.sin(clock * aux3[i] + aux4[i]);
			}
			target.geometry.getBuffer('aPosition').update();
		}

		// the hammock swings between its posts, slower and smaller in Flop Time; a gust bounces it
		const swing = (0.3 + 0.7 * sway) * (0.8 + 0.2 * breeze.level) * still;
		const turn = (clock * Math.PI * 2) / 3.8;
		const sinTurn = Math.sin(turn);
		const swingX = 22 * swing * sinTurn + 10 * gust;
		const swingY = -8 * swing * sinTurn * sinTurn + 14 * gust;
		for (let t = 0; t < 2; t++) {
			const target = t === 0 ? scene.hammock.day : scene.hammock.flop;
			if (!target.mesh.visible) continue;
			const positions = target.geometry.positions;
			const { rest: r, weight } = target;
			const count = weight.length;
			for (let i = 0; i < count; i++) {
				const w = weight[i];
				if (w === 0) continue;
				const i2 = i * 2;
				positions[i2] = r[i2] + swingX * w;
				positions[i2 + 1] = r[i2 + 1] + swingY * w;
			}
			target.geometry.getBuffer('aPosition').update();
		}

		// leaves let go of the crown and ride the wind across the meadow, turning as they fall
		const [treeX, treeBottom, , treeHeight] = place.tree;
		const leafLight = mixColor(mixColor(0xffffff, 0xffc49a, mix), 0x9f86b0, dusk * 0.5 * mix);
		const showLeaves = still === 1;
		const pinTreeX = pin(treeX);
		const reachTree = pinTreeX - view.left + 120;
		for (let index = 0; index < scene.leaves.length; index++) {
			const shape = scene.leaves[index];
			shape.visible = showLeaves;
			if (!showLeaves) continue;
			const leaf = LEAVES[index];
			const flight = (((breeze.run / leaf.seconds + leaf.start) % 1) + 1) % 1;
			const turns = flight * Math.PI * 2;
			const size = leaf.size * (1.2 + flight * 0.5);
			const flip = Math.cos(turns * 5.2 + index);
			shape.position.set(
				pinTreeX - 60 - flight * reachTree + 34 * Math.sin(turns * 2.3 + index),
				treeBottom -
					treeHeight * (1 - leaf.from) +
					flight * leaf.fall * place.size[1] +
					46 * Math.sin(turns * 3.1 + index * 1.7),
			);
			shape.rotation = -0.5 + 1.1 * Math.sin(turns * 3.4 + index * 2.3) + flight * 2;
			shape.scale.set(size, size * (Math.abs(flip) < 0.4 ? 0.4 * Math.sign(flip || 1) : flip));
			shape.alpha = clamp01(flight / 0.05) * clamp01((1 - flight) / 0.1);
			shape.tint = leafLight;
		}

		// the grass in front bends from its roots
		const frontBaseX = 64 * lean + 44 * gust;
		for (let number = 0; number < scene.fronts.length; number++) {
			const front = scene.fronts[number];
			front.mesh.tint = leafLight;
			const sign = front.mesh.scale.x < 0 ? -1 : 1;
			const positions = front.geometry.positions;
			const { rest: r, weight, aux0, aux1 } = front;
			const count = weight.length;
			const phaseX = clock * 1.3 + number * 2.1;
			const phaseY = clock * 1.1 + number;
			for (let i = 0; i < count; i++) {
				const w = weight[i];
				if (w === 0) continue;
				const i2 = i * 2;
				positions[i2] = r[i2] + sign * w * (frontBaseX + 12 * stir * Math.sin(phaseX + aux0[i]));
				positions[i2 + 1] = r[i2 + 1] + w * 5 * stir * Math.sin(phaseY + aux1[i]);
			}
			front.geometry.getBuffer('aPosition').update();
		}
	};

	onMount(() => {
		const stopBreeze = startBreeze();
		const stopFrame = onFrame((now) => {
			if (!root.destroyed) frame(now);
		});
		return () => {
			stopFrame();
			stopBreeze();
			// what this view made itself: the bent grids and the drawn lights
			for (const made of [...(scene?.planes ?? []), ...(scene?.fronts ?? [])])
				made.geometry.destroy();
			for (const texture of scene?.own ?? []) texture.destroy(true);
			scene = undefined;
		};
	});
</script>

{#if !sceneReady()}
	<Rectangle {...canvas} backgroundColor={sky} zIndex={-3} />
{/if}
