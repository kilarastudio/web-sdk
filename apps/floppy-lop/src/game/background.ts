import { getBackgroundLayout, type BackgroundFormat } from './art.svelte';
import { stateLayoutDerived } from './stateLayout';

// The background's format and where it lies on the screen: it covers the canvas with its bottom
// in view. The wide picture keeps its right edge (the tree), so a narrower screen cuts its left
// part first. The tall picture has the hammock's post on the left and the tree's door on the
// right: a narrower phone cuts both sides, more on the left (RIGHT_SHARE of the cut goes right).
export const backgroundFormat = (): BackgroundFormat =>
	stateLayoutDerived.layoutType() === 'portrait' ? 'tall' : 'wide';

const RIGHT_SHARE = 0.3;
// The tree is cut by the picture's right edge and its crown sways: the picture is drawn a little
// larger than the screen and at least EDGE of its width lies past the right edge, so the cut
// never swings into view.
const OVERSIZE = 1.02;
const EDGE = 0.012;

export const backgroundCover = () => {
	const tall = backgroundFormat() === 'tall';
	const place = getBackgroundLayout()[backgroundFormat()];
	const canvas = stateLayoutDerived.canvasSizes();
	const [width, height] = place.size;
	const scale = Math.max(canvas.width / width, canvas.height / height) * OVERSIZE;
	const over = width * scale - canvas.width;
	const right = Math.max(tall ? over * RIGHT_SHARE : 0, Math.min(over, EDGE * width * scale));
	return { place, scale, x: right - over, y: canvas.height - height * scale };
};
