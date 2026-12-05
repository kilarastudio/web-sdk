import * as PIXI from 'pixi.js';
import { onMount } from 'svelte';

import { getContextParent } from 'pixi-svelte';

// Takes down a node the game built by hand and everything in it, each with what it owns: a
// Graphics its own geometry (not one it shares), a rig its meshes and its place on the ticker, a
// text its texture. A sprite never takes its texture with it: the art is shared.
// (`destroy({ children: true })` would leave every Graphics' own geometry behind, and
// `context: true` would also take the geometry the feathers share.)
export const destroyTree = (node: PIXI.Container) => {
	if (node.destroyed) return;
	if (node.constructor === PIXI.Container)
		for (const child of [...node.children]) destroyTree(child);
	node.destroy();
};

// A Pixi node a component builds by hand, put on the stage under the component's parent and taken
// down with everything inside it when the component goes. pixi-svelte's addToParent destroys only
// the node itself, and before the component's own clean-up runs: whatever was inside (rigs, texts,
// tufts) was left alive off the stage, and a rig went on updating on the shared ticker.
export const addLayer = <T extends PIXI.Container>(node: T): T => {
	const { parent } = getContextParent();
	onMount(() => {
		parent.addChild(node);
		parent.sortChildren();
		return () => destroyTree(node);
	});
	return node;
};
