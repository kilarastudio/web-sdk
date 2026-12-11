import type { CrewName } from './constants';

type Roll = { from: number; to: number; progress: number };

// What the crew layer holds, for what stands beside the board. The dial shows the highest
// multiplier a Safecracker on the board carries (1 with no Safecracker), and it shows it the way
// that Safecracker's own plate does: `lead()` gives that value and, while the plate's number
// rolls from one ladder value to the next, the very roll the plate is drawing. The crew layer
// (components/Crew.svelte) sets `lead`; the dial reads it as it draws, so dial and cell can never
// show different numbers. `climbed` counts the Safecrackers' finished climbs (the figure at the
// dial reacts to them). `top` and `dial` are the same value, kept for the headless checks.
export const crewState = $state({
	lead: (): { value: number; roll?: Roll } => ({ value: 1 }),
	climbed: { n: 0, steps: 0, value: 1 },
	top: 1,
	dial: 1,
	safecrackers: 0,
	// how far the board is pushed down by a Muscle's door landing, in board units
	knock: 0,
	members: [] as {
		crew: CrewName;
		reel: number;
		row: number;
		multiplier: number;
		sticky: boolean;
	}[],
});
