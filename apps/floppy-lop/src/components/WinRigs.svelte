<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onDestroy, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { onFrame } from '../game/motion';
	import { createRig, hasAnimation, RIG_CELL, type Rig } from '../game/rig.svelte';
	import { CELL, REELS, SYMBOL_SCALE, cellX, cellY } from '../game/constants';
	import { POP_MS, popLift, popShift, popAt, winPop } from '../game/winPop';
	import { breathAt } from '../game/idle.svelte';

	// The symbols' own motions, each its rig standing exactly where its still picture stood (the
	// still picture is away meanwhile, Board.svelte). Rigs are pooled by symbol name so repeated
	// wins, idles, thumps, and waits reuse GPU meshes & ticker slots instead of allocating and
	// destroying RigbySkeletons mid-round.
	const context = getContext();
	const layer = addLayer(new PIXI.Container());

	const rigPool = new Map<string, Rig[]>();
	const rigName = new WeakMap<Rig, string>();
	const rigDelayTimers = new Map<Rig, ReturnType<typeof setTimeout>>();
	const MAX_POOL_PER_SYMBOL = 10;

	const cancelDelay = (rig: Rig) => {
		const timer = rigDelayTimers.get(rig);
		if (timer !== undefined) {
			clearTimeout(timer);
			rigDelayTimers.delete(rig);
		}
	};

	const acquireRig = (name: string): Rig | undefined => {
		const bucket = rigPool.get(name);
		while (bucket && bucket.length > 0) {
			const reused = bucket.pop()!;
			if (!reused.destroyed) {
				reused.visible = true;
				reused.alpha = 1;
				reused.autoUpdate = true;
				reused.rotation = 0;
				return reused;
			}
		}
		const fresh = createRig(name);
		if (fresh) rigName.set(fresh, name);
		return fresh;
	};

	const releaseRig = (rig: Rig | undefined) => {
		if (!rig || rig.destroyed) return;
		cancelDelay(rig);
		const name = rigName.get(rig);
		rig.removeFromParent();
		if (layer.destroyed || !name) {
			rig.destroy();
			return;
		}
		let bucket = rigPool.get(name);
		if (!bucket) {
			bucket = [];
			rigPool.set(name, bucket);
		}
		if (bucket.length >= MAX_POOL_PER_SYMBOL) {
			rig.destroy();
			return;
		}
		rig.visible = false;
		rig.autoUpdate = false;
		rig.alpha = 1;
		rig.timeScale = 1;
		bucket.push(rig);
	};

	onDestroy(() => {
		for (const timer of rigDelayTimers.values()) clearTimeout(timer);
		rigDelayTimers.clear();
		for (const bucket of rigPool.values()) {
			for (const rig of bucket) if (!rig.destroyed) rig.destroy();
		}
		rigPool.clear();
	});

	const place = (
		act: { reel: number; row: number; name: string; delay?: number },
		animation: string,
		ms?: number,
		holder?: PIXI.Container,
	) => {
		const rig = acquireRig(act.name);
		if (!rig || !rig.hasAnimation(animation)) {
			releaseRig(rig);
			return undefined;
		}
		const scale = (CELL / RIG_CELL) * (SYMBOL_SCALE[act.name as keyof typeof SYMBOL_SCALE] ?? 1);
		rig.scale.set(scale);
		// a rig's origin is the bottom centre of its canvas, and its canvas is the cell
		rig.position.set(
			cellX(act.reel) + CELL / 2,
			cellY(act.row) + CELL / 2 + (RIG_CELL / 2) * scale,
		);
		// in a holder that the win's jump moves about the symbol's foot (game/winPop.ts)
		if (holder) {
			holder.position.set(cellX(act.reel) + CELL / 2, cellY(act.row) + CELL * FOOT);
			rig.position.x -= holder.position.x;
			rig.position.y -= holder.position.y;
		}
		const seconds = rig.animationDuration(animation) ?? 1;
		const speed = (ms ? (seconds * 1000) / ms : 1) * stateBetDerived.timeScale();
		rig.play(animation, false, 0);
		if (holder) {
			holder.addChild(rig);
			layer.addChild(holder);
		} else layer.addChild(rig);
		// its column's turn in the win's sweep: until then it stands on its first frame
		cancelDelay(rig);
		if (act.delay) {
			rig.timeScale = 0;
			const timer = setTimeout(() => {
				rigDelayTimers.delete(rig);
				if (!rig.destroyed && rig.visible) rig.timeScale = speed;
			}, act.delay / stateBetDerived.timeScale());
			rigDelayTimers.set(rig, timer);
		} else rig.timeScale = speed;
		return rig;
	};

	const WAIT_SPEED = 1 / 0.6;

	const RETIRE_MS = 120;
	type Retiring = { rigs: Rig[]; holders?: PIXI.Container[]; start: number };
	const retiring: Retiring[] = [];
	let stopRetire: (() => void) | undefined;

	const stepRetire = (now: number) => {
		for (let i = retiring.length - 1; i >= 0; i--) {
			const batch = retiring[i];
			const t = Math.min(1, (now - batch.start) / RETIRE_MS);
			const alpha = 1 - t * t;
			for (const rig of batch.rigs) if (!rig.destroyed) rig.alpha = alpha;
			if (t >= 1) {
				for (const rig of batch.rigs) releaseRig(rig);
				if (batch.holders) {
					for (const holder of batch.holders) if (!holder.destroyed) holder.destroy();
				}
				retiring.splice(i, 1);
			}
		}
		if (retiring.length === 0 && stopRetire) {
			stopRetire();
			stopRetire = undefined;
		}
	};
	const retire = (rigs: Rig[], holders?: PIXI.Container[]) => {
		if (!rigs.length) return;
		retiring.push({ rigs, holders, start: performance.now() });
		stopRetire ??= onFrame(stepRetire);
	};
	onDestroy(() => {
		stopRetire?.();
		for (const batch of retiring) {
			for (const rig of batch.rigs) if (!rig.destroyed) rig.destroy();
			if (batch.holders) {
				for (const holder of batch.holders) if (!holder.destroyed) holder.destroy();
			}
		}
		retiring.length = 0;
	});

	// where the jump turns the symbol about: a little above the bottom of its cell, where its
	// drawing stands on the pad
	const FOOT = 0.9;
	type Win = {
		rig: Rig;
		holder: PIXI.Container;
		name: string;
		delay: number;
		big: boolean;
		top: boolean;
		edge: number;
		height: number;
		x: number;
		y: number;
	};
	let wins: Win[] = [];
	const clearWins = (fade = false) => {
		const gone = wins;
		wins = [];
		if (fade) {
			retire(
				gone.map((win) => win.rig),
				gone.map((win) => win.holder),
			);
		} else {
			for (const win of gone) {
				releaseRig(win.rig);
				if (!win.holder.destroyed) win.holder.destroy();
			}
		}
	};
	// The jumps: one unified ticker loop for all of a win's symbols, setting only their holders' transforms.
	let stopPose: (() => void) | undefined;
	const pose = (now: number) => {
		let live = false;
		for (const win of wins) {
			if (win.holder.destroyed) continue;
			const at = popAt(now, win.delay);
			if (at < POP_MS) live = true;
			const p = winPop(at, win.name, win.big, context.stateGame.win.small);
			win.holder.position.set(
				win.x + popShift(p, win.height, win.edge),
				win.y - popLift(p, win.height, win.top),
			);
			win.holder.scale.set(p.sx, p.sy);
			win.holder.rotation = p.rot;
		}
		if (!live && stopPose) {
			stopPose();
			stopPose = undefined;
		}
	};
	onDestroy(() => stopPose?.());
	$effect(() => {
		// every win, also the same cells winning again
		void context.stateGame.win.act;
		untrack(() => {
			clearWins();
			const { acts, pop, popAct, span } = context.stateGame.win;
			for (const act of acts) {
				// the pillows that start Flop Time are patted; a five in a row or a line a rabbit
				// multiplied ten times or more plays the symbol's larger act
				const wanted = pop ? popAct : act.big ? 'win_big' : 'win';
				const animation = hasAnimation(act.name, wanted) ? wanted : 'win';
				const holder = new PIXI.Container();
				const rig = place(act, animation, span, holder);
				if (!rig) {
					holder.destroy();
					continue;
				}
				wins.push({
					rig,
					holder,
					name: act.name,
					delay: act.delay ?? 0,
					big: !pop && !!act.big,
					// the top row's jump is held under the top rail
					top: act.row === 0,
					edge: act.reel === 0 ? 1 : act.reel === REELS - 1 ? -1 : 0,
					height: CELL * (SYMBOL_SCALE[act.name as keyof typeof SYMBOL_SCALE] ?? 1),
					x: holder.position.x,
					y: holder.position.y,
				});
			}
			stopPose?.();
			stopPose = wins.length ? onFrame(pose) : undefined;
		});
	});
	$effect(() => {
		if (!context.stateGame.win.acts.length) untrack(() => clearWins(true));
	});

	// landed pillows breathe while the last one is awaited (`wait`, a 1 s loop); when the waiting
	// is over they ease back to rest (`rest`, crossfaded) before their still pictures return. A
	// pillow that is still thumping joins once its thump is over.
	const waits = new Map<number, Rig>();
	$effect(() => {
		void context.stateGame.waits.n;
		void context.stateGame.thumps.n;
		untrack(() => {
			const { acts, ending } = context.stateGame.waits;
			const live = new Set(acts.map((act) => act.id));
			for (const [id, rig] of waits) {
				if (live.has(id)) continue;
				releaseRig(rig);
				waits.delete(id);
			}
			for (const act of acts) {
				const rig = waits.get(act.id);
				if (rig) {
					if (ending && rig.isPlaying('wait')) rig.play('rest', false, 0.18);
					continue;
				}
				const thumping = context.stateGame.thumps.acts.some(
					(thump) => thump.reel === act.reel && thump.row === act.row,
				);
				if (ending || thumping) continue;
				const fresh = place(act, 'wait');
				if (!fresh) continue;
				fresh.play('wait', true, 0);
				// drawn as a 1 s breath; played in 0.6 s, since the wait is a tense one
				fresh.timeScale = WAIT_SPEED * stateBetDerived.timeScale();
				waits.set(act.id, fresh);
			}
		});
	});

	// the board at rest: a high symbol stirs (its rig's `idle`), one at a time (game/idle.svelte.ts).
	// It breathes with the board meanwhile, as its still picture did (a swell about its middle).
	type Stir = { rig: Rig; reel: number; row: number; name: string; scale: number; y: number };
	const idles = new Map<number, Stir>();
	let stopBreath: (() => void) | undefined;
	const breatheStirs = (now: number) => {
		for (const stir of idles.values()) {
			if (stir.rig.destroyed) continue;
			const swell = 1 + breathAt(now, stir.reel, stir.row, stir.name);
			stir.rig.scale.set(stir.scale * swell);
			stir.rig.position.y = stir.y + (RIG_CELL / 2) * stir.scale * (swell - 1);
		}
		if (!idles.size && stopBreath) {
			stopBreath();
			stopBreath = undefined;
		}
	};
	onDestroy(() => stopBreath?.());
	$effect(() => {
		void context.stateGame.idles.n;
		untrack(() => {
			const acts = context.stateGame.idles.acts.filter((act) => act.name.startsWith('H'));
			const live = new Set(acts.map((act) => act.id));
			for (const [id, stir] of idles) {
				if (live.has(id)) continue;
				retire([stir.rig]);
				idles.delete(id);
			}
			for (const act of acts) {
				if (idles.has(act.id)) continue;
				const rig = place(act, 'idle');
				if (!rig) continue;
				// the board is at rest: an idle is not hurried by turbo
				rig.timeScale = 1;
				idles.set(act.id, { rig, ...act, scale: rig.scale.x, y: rig.position.y });
			}
			if (idles.size && !stopBreath) stopBreath = onFrame(breatheStirs);
		});
	});

	// a pillow's thump lives as long as its entry in the list
	const thumps = new Map<number, Rig>();
	$effect(() => {
		void context.stateGame.thumps.n;
		untrack(() => {
			const acts = context.stateGame.thumps.acts;
			const live = new Set(acts.map((act) => act.id));
			for (const [id, rig] of thumps) {
				if (live.has(id)) continue;
				releaseRig(rig);
				thumps.delete(id);
			}
			for (const act of acts) {
				if (thumps.has(act.id)) continue;
				const rig = place(act, 'land');
				if (rig) thumps.set(act.id, rig);
			}
		});
	});
</script>
