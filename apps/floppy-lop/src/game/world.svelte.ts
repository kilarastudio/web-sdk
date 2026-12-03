import { animate, clamp01, lerp, sineInOut } from './motion';

// The meadow's time of day (style.md, Background). One place, two times: midday in the base
// game, late afternoon in Flop Time. `mix` runs 0 (midday) to 1 (Flop Time): the background and
// the board change together. In Flop Time every free spin deepens the dusk one step and lifts the
// moon a little (`dusk`, 0 to 1, the share of the spins played), and every retrigger lifts the sun
// back a step ("five more minutes", `sunLift` in steps).
export const world = $state({
	mix: 0,
	dusk: 0,
	sunLift: 0,
	// the hammock: 1 sways, 0 hangs still
	sway: 1,
	// counts the gusts: each one shakes the tree's crown and bounces the hammock once
	gust: 0,
});

const TIME_LAPSE = 1600;
// the sunset into Flop Time and the sunrise out of it, watched on the bare meadow: the sun comes
// down, or climbs back, as the light turns
export const SUNSET_MS = 2000;
export const SUNRISE_MS = 2000;
const STEP = 700;

const tween = async (
	values: Partial<Record<keyof typeof world, number>>,
	duration: number,
	easing = sineInOut,
) => {
	const from = Object.fromEntries(
		Object.keys(values).map((key) => [key, world[key as keyof typeof world]]),
	) as Record<string, number>;
	await animate(duration, (progress) => {
		const eased = easing(progress);
		for (const [key, to] of Object.entries(values)) {
			world[key as keyof typeof world] = lerp(from[key], to as number, eased);
		}
	});
};

// Into Flop Time: the light goes from midday to late afternoon as a short time-lapse, and the
// sun comes down with it (components/Background.svelte moves it by `mix`).
export const toFlopTime = (duration = TIME_LAPSE) =>
	tween({ mix: 1, sway: 0, dusk: 0, sunLift: 0 }, duration);

// Back to midday once Flop Time is over: the sun climbs back to its midday place.
export const toMidday = (duration = TIME_LAPSE) =>
	tween({ mix: 0, sway: 1, dusk: 0, sunLift: 0 }, duration);

// a free spin has started: the sky counts it
export const duskFor = (spin: number, total: number) =>
	tween({ dusk: clamp01(total > 0 ? spin / total : 0) }, STEP);

export const sunBack = () => tween({ sunLift: world.sunLift + 1 }, STEP * 1.5);

// a round resumed in Flop Time: the world as it was, at once
export const setWorld = (values: Partial<typeof world>) => Object.assign(world, values);

// a big win: a gust goes through the tree
export const gust = () => world.gust++;
