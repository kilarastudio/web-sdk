<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { untrack } from 'svelte';

	import { getContextParent } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { createRig, hasAnimation, RIG_CELL, type Rig } from '../game/rig.svelte';
	import { CELL, SYMBOL_SCALE, cellX, cellY } from '../game/constants';

	// The symbols' own motions, each its rig standing exactly where its still picture stood (the
	// still picture is away meanwhile, Board.svelte). A win: the symbol's win motion, played once
	// over the time the win is shown (style.md, Symbols: the chair hops and its cloth billows, the
	// mask's printed eyes look about and blink, the clock tries to ring, the book flaps its covers,
	// a letter's button comes off, the pillow is fluffed). A pillow landing: its thump.
	const context = getContext();
	const layer = new PIXI.Container();
	getContextParent().addToParent(layer);

	const place = (
		act: { reel: number; row: number; name: string; delay?: number },
		animation: string,
		ms?: number,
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
		const seconds = rig.animationDuration(animation) ?? 1;
		const speed = (ms ? (seconds * 1000) / ms : 1) * stateBetDerived.timeScale();
		rig.play(animation, false, 0);
		layer.addChild(rig);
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

	let wins: Rig[] = [];
	const clearWins = (fade = false) => {
		if (fade) retire(wins);
		else for (const rig of wins) rig.destroy();
		wins = [];
	};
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
				const rig = place(act, animation, span);
				if (rig) wins.push(rig);
			}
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

	// the board at rest: a high symbol stirs (its rig's `idle`), one at a time (game/idle.svelte.ts)
	const idles = new Map<number, Rig>();
	$effect(() => {
		void context.stateGame.idles.n;
		untrack(() => {
			const acts = context.stateGame.idles.acts.filter((act) => act.name.startsWith('H'));
			const live = new Set(acts.map((act) => act.id));
			for (const [id, rig] of idles) {
				if (live.has(id)) continue;
				retire([rig]);
				idles.delete(id);
			}
			for (const act of acts) {
				if (idles.has(act.id)) continue;
				const rig = place(act, 'idle');
				if (!rig) continue;
				// the board is at rest: an idle is not hurried by turbo
				rig.timeScale = 1;
				idles.set(act.id, rig);
			}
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
