<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { untrack } from 'svelte';

	import { getContextParent } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getContext } from '../game/context';
	import { WIN_MS, WIN_POP_MS } from '../game/board.svelte';
	import { createRig, RIG_CELL, type Rig } from '../game/rig.svelte';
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
		act: { reel: number; row: number; name: string },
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
		rig.timeScale = (ms ? (seconds * 1000) / ms : 1) * stateBetDerived.timeScale();
		rig.play(animation, false, 0);
		layer.addChild(rig);
		return rig;
	};

	let wins: Rig[] = [];
	const clearWins = () => {
		for (const rig of wins) rig.destroy();
		wins = [];
	};
	$effect(() => {
		// every win, also the same cells winning again
		void context.stateGame.win.act;
		untrack(() => {
			clearWins();
			const { acts, pop } = context.stateGame.win;
			for (const act of acts) {
				const rig = place(act, 'win', pop ? WIN_POP_MS : WIN_MS);
				if (rig) wins.push(rig);
			}
		});
	});
	$effect(() => {
		if (!context.stateGame.win.acts.length) untrack(clearWins);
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
