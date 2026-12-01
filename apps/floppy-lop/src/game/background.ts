import { getBackgroundLayout, type BackgroundFormat } from './art.svelte';
import { stateLayoutDerived } from './stateLayout';

// The background's format and where it lies on the screen: it covers the canvas with its right
// edge and its bottom in view (the tree and the hammock are there), so on a narrow screen its
// left part is cut first.
export const backgroundFormat = (): BackgroundFormat =>
	stateLayoutDerived.layoutType() === 'portrait' ? 'tall' : 'wide';

export const backgroundCover = () => {
	const place = getBackgroundLayout()[backgroundFormat()];
	const canvas = stateLayoutDerived.canvasSizes();
	const [width, height] = place.size;
	const scale = Math.max(canvas.width / width, canvas.height / height);
	return { place, scale, x: canvas.width - width * scale, y: canvas.height - height * scale };
};

export type Rect = { x: number; y: number; width: number; height: number };

// The sky's sprites that must stay in view in Flop Time, on the screen: the moon along the whole
// path it climbs, and the sun with room for a few "five more minutes".
export const skyMarks = (): Rect[] => {
	const { place, scale, x, y } = backgroundCover();
	const marks: Rect[] = [];
	const moon = place.moon.flop;
	if (moon) {
		const [sx, sy, sw] = moon.start;
		const [ex, ey, ew] = moon.end;
		const half = Math.max(sw, ew) * 0.6;
		const left = Math.min(sx, ex) - half;
		const top = Math.min(sy, ey) - half;
		marks.push({
			x: x + left * scale,
			y: y + top * scale,
			width: (Math.max(sx, ex) + half - left) * scale,
			height: (Math.max(sy, ey) + half - top) * scale,
		});
	}
	const sun = place.sun.flop;
	if (sun) {
		const [cx, cy, w] = sun;
		const lift = place.sunRetriggerStep * 3;
		marks.push({
			x: x + (cx - w * 0.6) * scale,
			y: y + (cy - w * 0.6 - lift) * scale,
			width: w * 1.2 * scale,
			height: (w * 1.2 + lift) * scale,
		});
	}
	return marks;
};

export const overlaps = (a: Rect, b: Rect, margin = 0) =>
	a.x < b.x + b.width + margin &&
	b.x < a.x + a.width + margin &&
	a.y < b.y + b.height + margin &&
	b.y < a.y + a.height + margin;
