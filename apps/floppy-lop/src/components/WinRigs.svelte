<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onDestroy, untrack } from 'svelte';

	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { addLayer } from '../game/layer';
	import { createRig, hasAnimation, RIG_CELL, type Rig } from '../game/rig.svelte';
	import { CELL, REELS, SYMBOL_SCALE, cellX, cellY } from '../game/constants';
	import { POP_MS, popLift, popShift, popAt, winPop } from '../game/winPop';
	import { breathAt } from '../game/idle.svelte';

	// The symbols' own motions, each its rig standing exactly where its still picture stood (the
	// still picture is away meanwhile, Board.svelte). A win: the symbol's win motion, played once
	// over the time the win is shown (style.md, Symbols: the chair hops and its cloth billows, the
	// mask's printed eyes look about and blink, the clock tries to ring, the book flaps its covers,
	// the pillow is fluffed; the lows have no rig and are moved by code, Board.svelte). A pillow
	// landing: its thump.
	const context = getContext();
	const layer = addLayer(new PIXI.Container());

	const place = (
		act: { reel: number; row: number; name: string; delay?: number },
		animation: string,
		ms?: number,
		holder?: PIXI.Container,
	) => {
		const rig = createRig(act.name);
		if (!rig || !rig.hasAnimation(animation)) {
			rig?.destroy();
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
		if (act.delay) {
			rig.timeScale = 0;
			setTimeout(() => {
				if (!rig.destroyed) rig.timeScale = speed;
			}, act.delay / stateBetDerived.timeScale());
		} else rig.timeScale = speed;
		return rig;
	};

	const WAIT_SPEED = 1 / 0.6;

	const RETIRE_MS = 120;
	const retire = (rigs: Rig[]) => {
		if (!rigs.length) return;
		const start = performance.now();
		const step = (now: number) => {
			const t = Math.min(1, (now - start) / RETIRE_MS);
			for (const rig of rigs) if (!rig.destroyed) rig.alpha = 1 - t * t;
			if (t < 1) requestAnimationFrame(step);
			else for (const rig of rigs) if (!rig.destroyed) rig.destroy();
		};
		requestAnimationFrame(step);
	};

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
			retire(gone.map((win) => win.rig));
			// the holders go once their rigs have faded
			setTimeout(() => gone.forEach((win) => destroyHolder(win.holder)), RETIRE_MS + 40);
		} else gone.forEach((win) => destroyHolder(win.holder));
	};
	const destroyHolder = (holder: PIXI.Container) => {
		if (holder.destroyed) return;
		for (const child of [...holder.children]) if (!child.destroyed) child.destroy();
		holder.destroy();
	};
	// The jumps: one loop for all of a win's symbols, setting only their holders' transforms.
	let frame = 0;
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
		frame = live ? requestAnimationFrame(pose) : 0;
	};
	onDestroy(() => cancelAnimationFrame(frame));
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
			cancelAnimationFrame(frame);
			if (wins.length) frame = requestAnimationFrame(pose);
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
				rig.destroy();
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
	let breathFrame = 0;
	const breatheStirs = (now: number) => {
		for (const stir of idles.values()) {
			if (stir.rig.destroyed) continue;
			const swell = 1 + breathAt(now, stir.reel, stir.row, stir.name);
			stir.rig.scale.set(stir.scale * swell);
			stir.rig.position.y = stir.y + (RIG_CELL / 2) * stir.scale * (swell - 1);
		}
		breathFrame = idles.size ? requestAnimationFrame(breatheStirs) : 0;
	};
	onDestroy(() => cancelAnimationFrame(breathFrame));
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
			if (idles.size && !breathFrame) breathFrame = requestAnimationFrame(breatheStirs);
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
				rig.destroy();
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
