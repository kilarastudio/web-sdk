import { sceneLayout, type SceneFormat } from './scene.svelte';
import { stateLayoutDerived } from './stateLayout';

// The background's format and where it lies on the screen. The plate covers the canvas, centred,
// with its bottom in view. What stands in the meadow is not cut with it: on a screen narrower than
// the format, things left of the middle keep their distance to the left edge and things right of
// it their distance to the right edge (`pin`), so the hammock and the tree house stay in view at
// any shape of window. On a screen wider than the format the top is cut, and what is in the sky
// comes down by that much (`lift`).
export const backgroundFormat = (): SceneFormat =>
	stateLayoutDerived.layoutType() === 'portrait' ? 'tall' : 'wide';

export const backgroundCover = () => {
	const place = sceneLayout()[backgroundFormat()];
	const canvas = stateLayoutDerived.canvasSizes();
	const [width, height] = place.size;
	const scale = Math.max(canvas.width / width, canvas.height / height);
	const cut = Math.max(0, width - canvas.width / scale);
	const lift = Math.max(0, height - canvas.height / scale);
	return {
		place,
		scale,
		x: (-cut / 2) * scale,
		y: -lift * scale,
		// the part of the format in view, in its own units
		view: { left: cut / 2, right: width - cut / 2, top: lift, width: width - cut },
		pin: (x: number) => x + (x < width / 2 ? cut / 2 : -cut / 2),
		lift,
	};
};
