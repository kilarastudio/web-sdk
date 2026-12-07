import { flourish } from './motion';
import { gust } from './world.svelte';

// Key moments are felt, not only seen (user, 2026-12-07: "tambahkan efek gerakan saat menang,
// yang memberikan effect saat key moment. misal berguncang, atau background juga berguncang").
// The board is the rabbit's bed: what lands on it makes it dip and spring back like a mattress,
// and the meadow behind it takes the same knock, smaller. One knock is a `hit` with a power from
// 0 to 1; knocks add up while they ring out. The HUD never moves, so the eye keeps an anchor.
// A knock that has a place on the board (`from`, in board units) also sends a wave out over the
// mattress: the pads swell and what rests on them hops as it passes, nearest first.
//
//   0.2   a rabbit lands on a reel, a small win
//   0.3+  a pillow lands (harder with each pillow already on the board)
//   0.45  a rabbit flops onto its belly (0.65 over three cells); a number doubles
//   0.6+  a named big win on the board, a level of the big win scene
//   1     the pillows start Flop Time
//
// From 0.6 a gust also goes through the tree and the hammock. Reduced motion: no knocks at all.
type Hit = { at: number; power: number; x?: number; y?: number };
const hits: Hit[] = [];
// the wave: how fast it crosses the board (units per ms), how long one hop lasts, how high the
// nearest things hop (units, for a power of 1) and the distance over which that falls to a third
const WAVE = { speed: 2.6, ms: 300, lift: 30, reach: 650 };
// a knock is over once the bed has stopped and its wave has left the far corner
const LIFE = 1000;
const GUST_FROM = 0.6;

// counts the knocks, so whoever moves with them knows when to start watching the clock
export const impact = $state({ n: 0 });

export const hit = (power: number, from?: { x: number; y: number }) => {
	if (!flourish() || power <= 0) return;
	const now = performance.now();
	while (hits.length && now - hits[0].at > LIFE) hits.shift();
	hits.push({ at: now, power: Math.min(1, power), ...from });
	if (power >= GUST_FROM) gust();
	impact.n++;
};

// Where the knocks have things at `now`, in board units for a power of 1:
//   `dip`  down and back up, a spring that dies away (the mattress);
//   `side` a short sideways shake, only for the hard knocks;
//   `punch` the view comes a little closer and settles (1 = at rest);
//   `live` false once every knock has rung out.
const DIP = 30;
const SIDE = 9;
const PUNCH = 0.016;
export const joltAt = (now: number) => {
	let dip = 0;
	let side = 0;
	let punch = 0;
	let live = false;
	for (const { at, power } of hits) {
		const age = now - at;
		if (age < 0 || age > LIFE) continue;
		live = true;
		dip += power * DIP * Math.exp(-age / 150) * Math.sin(age / 41);
		if (power >= 0.45) side += power * SIDE * Math.exp(-age / 85) * Math.sin(age / 19);
		punch += power * PUNCH * Math.exp(-age / 170);
	}
	return { dip, side, punch: 1 + punch, live };
};

// How high the waves lift what rests at (x, y) at `now`, in board units. The thing that landed
// is the wave's middle and does not hop itself.
export const liftAt = (x: number, y: number, now: number) => {
	let lift = 0;
	for (const wave of hits) {
		if (wave.x === undefined || wave.y === undefined) continue;
		const distance = Math.hypot(x - wave.x, y - wave.y);
		if (distance < 1) continue;
		const turn = (now - wave.at - distance / WAVE.speed) / WAVE.ms;
		if (turn <= 0 || turn >= 1) continue;
		lift +=
			wave.power * WAVE.lift * Math.exp(-distance / WAVE.reach) * Math.sin(Math.PI * turn) ** 2;
	}
	return lift;
};

// A column that is awaited makes the bed tremble: a small, quick shiver, `level` 0 to 1.
export const trembleAt = (now: number, level: number) =>
	level <= 0 || !flourish()
		? { x: 0, y: 0 }
		: {
				x: level * 2.6 * Math.sin(now / 17) * Math.sin(now / 131 + 1),
				y: level * 2.0 * Math.sin(now / 21 + 2),
			};
