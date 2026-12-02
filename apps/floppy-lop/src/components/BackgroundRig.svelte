<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { untrack } from 'svelte';

	import { getContextParent } from 'pixi-svelte';

	import { createRig, loadRig, rigLoad, type Rig } from '../game/rig.svelte';

	// The tree and the hammock of one time of day in one screen format: a rig (tools/rigby), laid
	// on the background in its own units. It loops `animation` (idle: the crown and the hammock
	// sway; calm: the leaves barely move and the hammock hangs still), and every new `gust` plays
	// the rustle once and then goes back to the loop.
	type Props = {
		name: string;
		x: number;
		y: number;
		scale: number;
		animation: string;
		gust: number;
	};
	const { name, x, y, scale, animation, gust }: Props = $props();

	// the rig may arrive later than this view: it goes into a container that is here from the start
	const root = new PIXI.Container();
	getContextParent().addToParent(root);
	let rig: Rig | undefined;
	// the parent container may take its children down with it before this view's own clean-up runs
	const live = () => (rig && !rig.destroyed ? rig : undefined);
	let blown = untrack(() => gust);

	$effect(() => {
		void rigLoad.count;
		const wanted = name;
		untrack(() => {
			void loadRig(wanted);
			if (live()) return;
			rig = createRig(wanted);
			if (!rig) return;
			root.addChild(rig);
			rig.play(animation, true, 0);
		});
	});

	$effect(() => {
		root.position.set(x, y);
		root.scale.set(scale);
	});

	$effect(() => {
		const loop = animation;
		const now = gust;
		void rigLoad.count;
		untrack(() => {
			const rig = live();
			if (!rig || !rig.hasAnimation(loop)) return;
			if (now !== blown && rig.hasAnimation('rustle')) {
				blown = now;
				rig.play('rustle', false, 0.1);
				rig.queue(loop, true, 0.25);
			} else {
				rig.play(loop, true, 0.4);
			}
		});
	});

	$effect(() => () => {
		live()?.destroy();
		rig = undefined;
	});
</script>
