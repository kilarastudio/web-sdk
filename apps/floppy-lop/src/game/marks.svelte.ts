import { animate, cubicOut, sineInOut } from './motion';

// What the quilt shows besides its patches (style.md, Board):
// - `night`: a cell a pillow has landed on turns into night-blue cloth, growing from its middle
//   (0 to 1), by "reel:row";
// - `lane`: a column that may still bring the last pillow turns night blue from the top down
//   (0 to 1 per reel) while it keeps spinning.
export const marks = $state({
	night: {} as Record<string, number>,
	lane: [0, 0, 0, 0, 0],
	// a rabbit on the reels hops once as its column stops: 0 to 1 over the hop, by "reel:row"
	hop: {} as Record<string, number>,
});

const NIGHT_MS = 260;
const LANE_IN_MS = 320;
const LANE_OUT_MS = 220;

export const pillowLanded = (reel: number, row: number) => {
	const key = `${reel}:${row}`;
	marks.night[key] = 0;
	// a spin that starts meanwhile clears the mark: the tween then has nothing to write to
	void animate(NIGHT_MS, (progress) => {
		if (key in marks.night) marks.night[key] = cubicOut(progress);
	});
};

// a spin starts: the patches fade as the columns gather speed (gone in one frame they flashed)
const NIGHT_OUT_MS = 180;
// `resting`: the pillows of a board that was set at once (no mark tween ran for them), by "reel:row"
export const clearPillowMarks = (resting: string[] = []) => {
	marks.hop = {};
	const from: Record<string, number> = { ...marks.night };
	for (const key of resting) from[key] ??= 1;
	marks.night = {};
	if (!Object.keys(from).length) return;
	fading = from;
	void animate(NIGHT_OUT_MS, (progress) => {
		if (fading !== from) return;
		for (const key of Object.keys(from)) fadingNight[key] = from[key] * (1 - sineInOut(progress));
	}).then(() => {
		if (fading !== from) return;
		fading = {};
		for (const key of Object.keys(fadingNight)) delete fadingNight[key];
	});
};
let fading: Record<string, number> = {};
// what is left of the last spin's patches while they fade, by "reel:row"
export const fadingNight = $state({} as Record<string, number>);

// The rabbit is the symbol that matters most: it answers its column's stop with one small hop
// (the whole picture, by code), so its landing is felt before it falls over.
export const RABBIT_HOP_MS = 180;
export const rabbitLanded = (reel: number, row: number) => {
	const key = `${reel}:${row}`;
	marks.hop[key] = 0;
	void animate(RABBIT_HOP_MS, (progress) => {
		if (key in marks.hop) marks.hop[key] = progress;
	}).then(() => delete marks.hop[key]);
};

const laneRun = [0, 0, 0, 0, 0];
export const setLane = (reel: number, on: boolean) => {
	const from = marks.lane[reel];
	const to = on ? 1 : 0;
	if (from === to) return;
	const run = ++laneRun[reel];
	void animate(on ? LANE_IN_MS : LANE_OUT_MS, (progress) => {
		if (laneRun[reel] === run) marks.lane[reel] = from + (to - from) * sineInOut(progress);
	});
};
