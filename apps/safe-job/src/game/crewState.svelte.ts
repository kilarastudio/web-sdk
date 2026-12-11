import type { CrewName } from './constants';

// What the crew layer holds, for what stands beside the board: the dial shows `top`, the
// highest multiplier a Safecracker on the board carries (1 with no Safecracker). `goal` is where
// `top` is going: the same value, or, while a Safecracker climbs, the value its climb ends on, so
// the dial knows how many steps are ahead and keeps the Safecracker's pace. `dial` is the value
// the dial shows right now; it walks to `goal` one ladder step at a time.
export const crewState = $state({
	top: 1,
	goal: 1,
	safecrackers: 0,
	dial: 1,
	// how far the board is pushed down by a Muscle's door landing, in board units
	knock: 0,
	members: [] as { crew: CrewName; reel: number; row: number; multiplier: number; sticky: boolean }[],
});
