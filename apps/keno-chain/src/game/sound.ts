import { stateSoundDerived } from 'state-shared';

import { recordingFile, takeRecording, type Recording } from './assets.svelte';

// The game's sounds are made here, not loaded: one small instrument played by the browser's own
// synth, so every sound starts on the frame of the animation it belongs to.
//
// The design (2026-12-01, for the board without a dropping ball: the user asked for sounds that
// calm and still reward; it replaces the mallet-and-bell kit of 2026-11-27):
// - Calm is in how a sound starts and how bright it is. Nothing here has a click or a strike:
//   every note swells in over a few milliseconds, the voices are close to pure tones, the hits
//   sit lower than before (G4 up, where a kalimba sits), and the whole mix is turned
//   down above 4 kHz. A small dark room rounds them off.
// - A sound is as long as its animation and no longer (user, 2026-12-01: the longer notes ran
//   past their tiles into the next number, so sound and picture came apart). A number lands
//   every 250 ms: a hit's note is over inside that beat, as its tile's 360 ms hop settles; a
//   miss's puff is 80 ms; a lucky ball's three notes fit its tile's 500 ms turn; the chain's
//   rattle is cut to the meter's 300 ms step; a win's notes climb while the card comes in
//   (280 ms, 500 ms for a big win). There is no echo: a repeat of the last hit under the next
//   number's tile was a sound without a picture.
// - Every sound is plucked: touched, then gone within half a second. Held tones, slow swells
//   and the shimmer of two tones a hair apart were in the first take of this kit and were heard
//   as a violin (user, the same day); none is left.
// - Reward is in what changes. One key (C major pentatonic), so whatever a round plays, in any
//   order and overlap, is in tune with itself. Each hit in a chain plays the next note up and has
//   a little more glass over it; a hit that raises the multiplier has a warm low chord plucked
//   under its note. A win finishes the phrase with the chord climbing over low notes.
// - Two voices. A drop (a kalimba tine heard through water: its pitch rises into the note like a
//   bubble) is the player's own numbers: picking them and hitting them. Glass (a small clear chime)
//   is gold: lucky numbers, the meter's steps and wins.
// - A miss steps back: a soft low knock under the hits, so a draw is heard as its hits. A win below the round's
//   cost has no sound: a loss is not celebrated.
// - Turbo lands a draw at once, and its hits are heard as one quick roll up to the last note.
// They follow the player's sound settings (master and effects volume) and start with the first
// press.
//
// The sea (2026-11-30, with the painted deep-sea scene): over the instrument, a few recorded
// sounds of the scene itself, and under everything a quiet bed of water.
// - The anchor chain rattles when a hit raises the multiplier, and iron rings with it from ×10
//   up, both muffled as if heard through water; a win of ten times the cost or more has a ship's
//   bell in a rush of bubbles. (Bubbles on every miss were tried and dropped: with the bed they
//   felt like drowning, user 2026-11-30.)
// - Bubbles are heard only on a win (user, 2026-11-30): the surge of bubbles the scene sends up
//   then has their rush, fuller for the larger win. The bubbles that always drift up are silent.
// - The water is a calm 20 s recording (a slow wash, few bubbles) played round and round, its
//   end faded into its start. It is no tune (a round lasts two seconds and is played again and
//   again), sits well under the effects, follows the music volume, and stops while the page is
//   hidden.
// The recordings (static/assets/audio, made with ElevenLabs) are fetched with the loading screen
// and decoded at the first press; until they are there, and where they fail to load, the game
// sounds as it did without them.

const SAMPLES = ['chain', 'clank', 'bigwin', 'surge'] as const;
type Sample = (typeof SAMPLES)[number];

const ROOT = 261.63; // C4
const SCALE = [0, 2, 4, 7, 9];
// The note a number of steps up the scale from G4: 0 is G4, 1 A4, 2 C5, 3 D5, 4 E5, 5 G5 … The
// scale starts on the key's fifth, not its root: a phone's speaker gives little under 400 Hz,
// and the first notes of a chain are the ones heard most.
const step = (index: number) => {
	const i = Math.max(0, Math.min(index, 10)) + 3;
	return ROOT * 2 ** ((SCALE[i % 5] + 12 * Math.floor(i / 5)) / 12);
};
const note = (semitones: number) => ROOT * 2 ** (semitones / 12);

// how far apart the notes of a turbo draw's roll are
const ROLL = 0.032;

// Everything a context needs to play the game's sounds. Times are seconds from now: `at` lets a
// sound be placed ahead (and lets a whole round be rendered offline, to check its levels).
export const createKit = (
	context: BaseAudioContext,
	volume: () => number,
	// the recordings loaded so far (none in an offline render)
	samples: Partial<Record<Sample, AudioBuffer>> = {},
) => {
	const out = context.createGain();
	// the whole mix a little darker: nothing sharp reaches the ear
	const warmth = context.createBiquadFilter();
	warmth.type = 'highshelf';
	warmth.frequency.value = 4200;
	warmth.gain.value = -7;
	// many notes may sound at once (a turbo draw, a win over the last hits): the limiter keeps
	// the sum from clipping
	const limiter = context.createDynamicsCompressor();
	limiter.threshold.value = -9;
	limiter.knee.value = 6;
	limiter.ratio.value = 10;
	limiter.attack.value = 0.002;
	limiter.release.value = 0.12;
	out.connect(warmth).connect(limiter).connect(context.destination);

	// the room: a small dark tail made from decaying noise with its highs taken off (its own fixed
	// sequence, the same every time)
	const room = context.createConvolver();
	const tail = context.createBuffer(2, Math.floor(context.sampleRate * 0.45), context.sampleRate);
	let seed = 20261201;
	const random = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 0xffffffff;
	};
	// one-pole low-pass near 2 kHz, whatever the context's rate
	const smooth = 1 - Math.exp((-2 * Math.PI * 2000) / context.sampleRate);
	for (let channel = 0; channel < 2; channel += 1) {
		const data = tail.getChannelData(channel);
		let held = 0;
		for (let i = 0; i < data.length; i += 1) {
			held += smooth * (random() * 2 - 1 - held);
			data[i] = held * (1 - i / data.length) ** 4;
		}
	}
	room.buffer = tail;
	const roomOut = context.createGain();
	roomOut.gain.value = 0.7;
	room.connect(roomOut).connect(out);

	// where a voice goes: straight out, and how much of it into the room
	const bus = (roomSend: number) => {
		const input = context.createGain();
		input.connect(out);
		const send = context.createGain();
		send.gain.value = roomSend;
		input.connect(send).connect(room);
		return input;
	};
	const dry = bus(0.03);
	const soft = bus(0.06);
	const bright = bus(0.07);
	// the recordings of iron, heard through water
	const muffled = context.createBiquadFilter();
	muffled.type = 'lowpass';
	muffled.frequency.value = 1900;
	muffled.connect(soft);

	const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
	const noiseData = noise.getChannelData(0);
	for (let i = 0; i < noiseData.length; i += 1) noiseData[i] = random() * 2 - 1;

	const now = (at: number) => {
		out.gain.setTargetAtTime(volume(), context.currentTime, 0.01);
		return context.currentTime + Math.max(0, at);
	};

	// one partial: a tone that swells in `attack` and dies away in `decay`. `from`: it starts at
	// this share of its pitch and rises into it (a bubble); `glide`: it slides to this pitch.
	const partial = (
		to: AudioNode,
		t: number,
		frequency: number,
		peak: number,
		decay: number,
		{ attack = 0.008, type = 'sine' as OscillatorType, glide = 0, from = 1 } = {},
	) => {
		const oscillator = context.createOscillator();
		const envelope = context.createGain();
		oscillator.type = type;
		oscillator.frequency.setValueAtTime(frequency * from, t);
		if (from !== 1) oscillator.frequency.exponentialRampToValueAtTime(frequency, t + 0.045);
		if (glide) oscillator.frequency.exponentialRampToValueAtTime(glide, t + decay * 0.6);
		envelope.gain.setValueAtTime(0.0001, t);
		envelope.gain.linearRampToValueAtTime(peak, t + attack);
		envelope.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
		oscillator.connect(envelope).connect(to);
		oscillator.start(t);
		oscillator.stop(t + attack + decay + 0.03);
	};

	// a breath of noise through a filter: air, water, the body of a puff
	const burst = (
		to: AudioNode,
		t: number,
		peak: number,
		decay: number,
		filter: { type: BiquadFilterType; from: number; to?: number; q?: number },
		attack = 0.01,
	) => {
		const source = context.createBufferSource();
		const shape = context.createBiquadFilter();
		const envelope = context.createGain();
		source.buffer = noise;
		source.loop = true;
		shape.type = filter.type;
		shape.Q.value = filter.q ?? 0.7;
		shape.frequency.setValueAtTime(filter.from, t);
		if (filter.to) shape.frequency.exponentialRampToValueAtTime(filter.to, t + attack + decay);
		envelope.gain.setValueAtTime(0.0001, t);
		envelope.gain.linearRampToValueAtTime(peak, t + attack);
		envelope.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
		source.connect(shape).connect(envelope).connect(to);
		source.start(t, random() * 0.5);
		source.stop(t + attack + decay + 0.03);
	};

	// The drop: a kalimba tine heard through water. The note and its octave rise into pitch like a
	// bubble and ring; the tine's third partial is there for a moment and gone. No strike. The
	// octave is strong, so the low notes of a win's chord still reach a phone's speaker.
	const drop = (to: AudioNode, t: number, frequency: number, level: number, decay: number) => {
		partial(to, t, frequency, level, decay, { attack: 0.009, from: 0.86 });
		partial(to, t, frequency * 2, level * 0.45, decay * 0.55, { attack: 0.009, from: 0.86 });
		partial(to, t, frequency * 3, level * 0.07, decay * 0.18, { attack: 0.005 });
	};

	// Glass: a small chime that is touched and dies away, with two soft partials in tune with it
	// (a metal bar's are not, which is what made the old bell sharp). It is a plucked sound: no
	// note here is held or swells, because held tones that shimmer are heard as bowed strings
	// (user, 2026-12-01: "like a violin"). `decay` is cut to at most 0.28 s for the same reason.
	const glass = (to: AudioNode, t: number, frequency: number, level: number, decay: number) => {
		const ring = Math.min(decay * 0.55, 0.28);
		partial(to, t, frequency, level * 1.3, ring, { attack: 0.006 });
		partial(to, t, frequency * 2, level * 0.3, ring * 0.5, { attack: 0.006 });
		partial(to, t, frequency * 4, level * 0.07, ring * 0.2, { attack: 0.004 });
	};

	// weight under a note: low notes plucked with it, each with a little of its octave. Short,
	// like the rest.
	const bloom = (to: AudioNode, t: number, frequencies: number[], level: number, decay: number) => {
		const ring = Math.min(decay * 0.45, 0.25);
		frequencies.forEach((frequency) => {
			partial(to, t, frequency, level * 1.2, ring, { attack: 0.009, from: 0.9 });
			partial(to, t, frequency * 2, level * 0.3, ring * 0.6, { attack: 0.009, from: 0.9 });
		});
	};

	// A soft low knock: a tile sinks. A short note that falls from C5 to the E under it, with a
	// dull breath. It sits under the hits but is heard on a phone: the first take was a puff
	// under 420 Hz, which a phone's speaker did not give at all (user, 2026-12-01: "does a miss
	// have no sound?").
	const puff = (t: number, level: number) => {
		partial(dry, t, note(12), level, 0.08, { glide: note(4), attack: 0.006 });
		partial(dry, t, note(0), level * 0.6, 0.07, { glide: note(-5), attack: 0.006 });
		burst(dry, t, level * 0.5, 0.05, { type: 'lowpass', from: 900, to: 300 }, 0.006);
	};

	// a recording, if it is loaded: at a level, and a little higher or lower each time (`spread`)
	// so a sound heard often is not heard as the same sound
	// `length`: it is faded out by then, where the recording is longer than its animation
	const sample = (
		to: AudioNode,
		t: number,
		name: Sample,
		level: number,
		spread = 0,
		length = 0,
	) => {
		const buffer = samples[name];
		if (!buffer) return;
		const source = context.createBufferSource();
		const gain = context.createGain();
		source.buffer = buffer;
		source.playbackRate.value = 1 + (random() * 2 - 1) * spread;
		gain.gain.setValueAtTime(level, t);
		source.connect(gain).connect(to);
		source.start(t);
		if (length) {
			gain.gain.setValueAtTime(level, t + length * 0.5);
			gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
			source.stop(t + length + 0.02);
		}
	};

	// A hit, at a time of the context. level: the meter's level after it, which sets the note, so
	// a chain climbs; raised: the hit raised the multiplier.
	const hit = (t: number, level: number, raised: boolean, fast: boolean) => {
		const frequency = step(level - 1);
		const run = Math.min(Math.max(level, 1), 8);
		// over inside the draw's beat (250 ms), as the tile's hop settles
		drop(bright, t, frequency, 0.2, fast ? 0.16 : 0.26);
		// the longer the chain, the more glass over the drop
		glass(bright, t, frequency * 2, 0.012 + run * 0.006, fast ? 0.16 : 0.3);
		if (!raised) return;
		// the meter steps up (300 ms): a warm low chord with the note (its octave below and the
		// fifth between them) and glass a fifth above, all at once, as one sound
		bloom(soft, t, [frequency / 2, frequency * 0.75], 0.07, 0.5);
		glass(bright, t, frequency * 1.5, 0.07, 0.4);
		// the anchor is hauled up a step: its chain, cut to the step, and iron from the fifth
		// step (×10) up
		sample(muffled, t, 'chain', fast ? 0.12 : 0.18, 0.06, 0.3);
		if (level >= 5) sample(muffled, t, 'clank', 0.18, 0.04);
	};

	return {
		// a button of the controls: a small round blip
		press: (at = 0) => {
			const t = now(at);
			partial(dry, t, note(19), 0.05, 0.04, { attack: 0.004, from: 0.9 });
			burst(dry, t, 0.02, 0.014, { type: 'lowpass', from: 1500 }, 0.003);
		},

		// A number is picked: the next note up the scale, softly, so filling the board is a little
		// rising tune. count: how many numbers are picked after the press.
		pick: (count: number, at = 0) => drop(soft, now(at), step(count - 1), 0.11, 0.2),
		// A number is freed: the note it had, quieter and shorter.
		unpick: (count: number, at = 0) => drop(dry, now(at), step(count), 0.06, 0.1),
		// Random Pick shows its numbers one after another: a quick run up the scale. Also the ticks
		// of an amount counting up.
		deal: (index: number, at = 0) => drop(soft, now(at), step(index), 0.055, 0.1),
		// a press that did nothing (the board is full, numbers are missing): two soft notes down
		deny: (at = 0) => {
			const t = now(at);
			partial(dry, t, note(4), 0.08, 0.1);
			partial(dry, t + 0.09, note(0), 0.08, 0.15);
		},

		// A round starts: a soft low note that falls, and a breath of water while the last round's
		// tiles clear.
		start: (at = 0) => {
			const t = now(at);
			partial(dry, t, note(-5), 0.12, 0.16, { glide: note(-12), attack: 0.01 });
			partial(dry, t, note(7), 0.07, 0.1, { glide: note(0), attack: 0.01 });
			burst(soft, t, 0.04, 0.12, { type: 'lowpass', from: 300, to: 1100 }, 0.03);
		},

		// A lucky number is marked before the draw: one quiet glass note. In a lucky round the three
		// marks come a beat apart and climb the chord (E, G, C). index: 0 to 2.
		mark: (index: number, at = 0) =>
			glass(bright, now(at), note([16, 19, 24][Math.max(0, Math.min(index, 2))]), 0.045, 0.3),

		// A miss: the tile sinks. Quieter still in a fast draw.
		miss: (fast = false, at = 0) => puff(now(at), fast ? 0.06 : 0.11),

		hit: (level: number, raised = false, fast = false, at = 0) => hit(now(at), level, raised, fast),

		// A turbo draw landed at once: its hits as one quick roll up the scale that ends on the
		// meter's note (up to four notes), or a miss's puff when it has none.
		landed: (hits: number, level: number, raised = false, at = 0) => {
			const t = now(at);
			if (hits < 1) return puff(t, 0.11);
			const count = Math.min(hits, 4);
			for (let i = 0; i < count - 1; i += 1) {
				drop(soft, t + i * ROLL, step(level - count + i), 0.09, 0.14);
			}
			hit(t + (count - 1) * ROLL, level, raised, false);
		},

		// A lucky ball: gold. Three glass notes up the chord over a low note that opens under them.
		lucky: (fast = false, at = 0) => {
			const t = now(at);
			// three notes inside the tile's turn (500 ms), the last one down before the next number
			const gap = fast ? 0.03 : 0.05;
			bloom(soft, t, [note(0)], 0.09, 0.5);
			glass(bright, t, note(12), 0.12, 0.4);
			glass(bright, t + gap, note(19), 0.1, 0.4);
			glass(bright, t + gap * 2, note(24), 0.085, 0.45);
		},

		// The scene's surge of bubbles on a win. level 1 or 2 (the largest win's bell has its own
		// rush): the larger, the fuller.
		surge: (level: number, at = 0) => {
			if (level < 1 || level > 2) return;
			sample(soft, now(at), 'surge', level === 1 ? 0.14 : 0.22, 0.05);
		},
		// The chain is alive after the regular draw: the root and its fifth open, and glass over
		// them, so the extra balls are heard as a second act.
		alive: (at = 0) => {
			const t = now(at);
			bloom(soft, t, [note(0), note(7)], 0.1, 0.6);
			glass(bright, t + 0.1, note(19), 0.09, 0.5);
		},

		// The last ball's held beat: a breath of water rises for as long as the open numbers swell,
		// and stops as the number lands. It does not climb or tremble: it waits.
		// Returns what ends it early (the draw was skipped).
		suspense: (duration: number, at = 0) => {
			const t = now(at);
			const end = t + duration;
			const envelope = context.createGain();
			envelope.gain.setValueAtTime(0.0001, t);
			envelope.gain.exponentialRampToValueAtTime(0.08, end - 0.02);
			envelope.gain.exponentialRampToValueAtTime(0.0001, end + 0.05);
			envelope.connect(soft);

			const air = context.createBufferSource();
			const shape = context.createBiquadFilter();
			const airLevel = context.createGain();
			air.buffer = noise;
			air.loop = true;
			shape.type = 'lowpass';
			shape.frequency.setValueAtTime(300, t);
			shape.frequency.exponentialRampToValueAtTime(1600, end);
			airLevel.gain.value = 0.5;
			air.connect(shape).connect(airLevel).connect(envelope);

			[air].forEach((source) => {
				source.start(t);
				source.stop(end + 0.08);
			});
			return () => {
				const stop = context.currentTime;
				if (stop >= end) return;
				envelope.gain.cancelScheduledValues(stop);
				envelope.gain.setTargetAtTime(0.0001, stop, 0.012);
			};
		},

		// The round won its cost or more: the chord climbs over low notes as the result card comes in.
		// size 1: the round's cost or more, four notes. size 2: three times the cost, six notes and
		// a held chord. size 3: ten times, a low note under seven notes and the full chord. top: the mode's largest win, the whole figure again an octave up.
		win: (size: number, top = false, at = 0) => {
			const t = now(at);
			const chord = [0, 4, 7, 12, 16, 19, 24];
			const notes = chord.slice(0, size === 1 ? 4 : size === 2 ? 6 : 7);
			// the last note lands as the card does: 280 ms, or 500 ms for the big card
			const gap = size === 2 ? 0.05 : 0.07;
			bloom(
				soft,
				t,
				size === 1 ? [note(0), note(7)] : [note(-12), note(0), note(7)],
				0.06,
				size === 1 ? 0.9 : 1.4,
			);
			notes.forEach((semitones, i) => {
				drop(bright, t + i * gap, note(semitones), 0.16, 0.36);
				glass(bright, t + i * gap, note(semitones + 12), 0.02 + i * 0.005, 0.4);
			});
			const landed = t + (notes.length - 1) * gap;
			if (size === 1) {
				glass(bright, landed, note(24), 0.07, 0.9);
				return;
			}
			[12, 16, 19].forEach((semitones) => glass(bright, landed, note(semitones), 0.07, 1.2));
			if (size < 3) return;
			// the ship's bell in a rush of bubbles
			sample(soft, t, 'bigwin', 0.4);
			// weight: a low root plucked under the run
			partial(soft, t, note(-12), 0.18, 0.5, { attack: 0.01, from: 0.9 });
			glass(bright, landed, note(24), 0.08, 1.4);
			if (!top) return;
			const again = landed + 0.25;
			chord.forEach((semitones, i) => {
				drop(bright, again + i * 0.06, note(semitones + 12), 0.13, 0.36);
				glass(bright, again + i * 0.06, note(semitones + 12), 0.05, 0.6);
			});
			[24, 28, 31, 36].forEach((semitones) =>
				glass(bright, again + 7 * 0.06, note(semitones), 0.07, 2),
			);
		},
	};
};

type Kit = ReturnType<typeof createKit>;

let kit: Kit | null = null;
let live: AudioContext | null = null;

const loaded: Partial<Record<Sample, AudioBuffer>> = {};

// A recording as sound: the bytes the loading screen fetched (game/assets.svelte.ts), or the file
// itself where it did not get them.
const load = async (context: AudioContext, name: Recording) => {
	const ready = takeRecording(name);
	if (ready) return context.decodeAudioData(ready);
	const response = await fetch(recordingFile(name));
	if (!response.ok) throw new Error(`${name}: ${response.status}`);
	return context.decodeAudioData(await response.arrayBuffer());
};

// The water as a loop: the recording without the edges an mp3 adds, its last two seconds faded
// into its first two, so where it starts again cannot be heard.
const seamless = (context: AudioContext, recording: AudioBuffer) => {
	const rate = recording.sampleRate;
	const edge = Math.floor(rate * 0.08);
	const fade = Math.floor(rate * 2);
	const length = recording.length - edge * 2 - fade;
	if (length < fade * 2) return recording;
	const loop = context.createBuffer(recording.numberOfChannels, length, rate);
	for (let channel = 0; channel < recording.numberOfChannels; channel += 1) {
		const from = recording.getChannelData(channel);
		const to = loop.getChannelData(channel);
		for (let i = 0; i < length; i += 1) to[i] = from[edge + i];
		for (let i = 0; i < fade; i += 1) {
			// equal power: two sounds that are not alike keep their loudness through the fade
			const mix = (i / fade) * (Math.PI / 2);
			to[i] = from[edge + i] * Math.sin(mix) + from[edge + length + i] * Math.cos(mix);
		}
	}
	return loop;
};

// how loud the water is at full music volume, under the effects
const WATER = 0.4;
let water: GainNode | null = null;
const waterLevel = () => stateSoundDerived.volumeMusic() * WATER;

const startWater = (context: AudioContext, recording: AudioBuffer) => {
	const source = context.createBufferSource();
	source.buffer = seamless(context, recording);
	source.loop = true;
	water = context.createGain();
	water.gain.value = 0.0001;
	// it comes in over a few seconds, not with a start
	water.gain.setTargetAtTime(waterLevel(), context.currentTime, 1.2);
	source.connect(water).connect(context.destination);
	source.start();
	// the music volume and the audio switch, as the player moves them
	setInterval(() => water?.gain.setTargetAtTime(waterLevel(), context.currentTime, 0.15), 250);
};

// the page's own audio, made at the first sound (a press, which is what lets the browser play);
// the recordings load from then on
const audio = (): AudioContext => {
	if (!live) {
		const context = new AudioContext();
		live = context;
		kit = createKit(context, () => stateSoundDerived.volumeSoundEffect(), loaded);
		SAMPLES.forEach((name) => {
			load(context, name)
				.then((buffer) => (loaded[name] = buffer))
				.catch(() => {});
		});
		load(context, 'ambience')
			.then((recording) => startWater(context, recording))
			.catch(() => {});
		// nothing plays while the page is hidden (another tab, the phone locked)
		document.addEventListener('visibilitychange', () => {
			if (document.hidden) void context.suspend();
			else void context.resume();
		});
	}
	if (live.state === 'suspended' && !document.hidden) void live.resume();
	return live;
};

// the kit; null where there is no audio or the player has the effects off (the water still plays
// if the music is on)
const ready = (): Kit | null => {
	try {
		audio();
		return stateSoundDerived.volumeSoundEffect() > 0 ? kit : null;
	} catch {
		// no audio here: the game plays without it
		return null;
	}
};

const play =
	<Arguments extends unknown[]>(sound: (kit: Kit, ...args: Arguments) => void) =>
	(...args: Arguments) => {
		try {
			const current = ready();
			if (current) sound(current, ...args);
		} catch {
			// a sound that cannot play never stops the game
		}
	};

// a sound of the scene itself, which plays on its own time and not on a press: only once the
// audio has been started by one (a context made before any press would stay silent and warn)
const ambient =
	<Arguments extends unknown[]>(sound: (kit: Kit, ...args: Arguments) => void) =>
	(...args: Arguments) => {
		if (!live || live.state !== 'running' || !kit) return;
		if (stateSoundDerived.volumeSoundEffect() <= 0) return;
		try {
			sound(kit, ...args);
		} catch {
			// never stops the game
		}
	};

export const sound = {
	press: play((k) => k.press()),
	pick: play((k, count: number) => k.pick(count)),
	unpick: play((k, count: number) => k.unpick(count)),
	deal: play((k, index: number) => k.deal(index)),
	deny: play((k) => k.deny()),
	start: play((k) => k.start()),
	mark: play((k, index: number) => k.mark(index)),
	miss: play((k, fast: boolean) => k.miss(fast)),
	hit: play((k, level: number, raised: boolean, fast: boolean) => k.hit(level, raised, fast)),
	landed: play((k, hits: number, level: number, raised: boolean) => k.landed(hits, level, raised)),
	lucky: play((k, fast: boolean) => k.lucky(fast)),
	alive: play((k) => k.alive()),
	win: play((k, size: number, top: boolean) => k.win(size, top)),
	surge: ambient((k, level: number) => k.surge(level)),
	// returns what ends the held beat early
	suspense: (duration: number): (() => void) => {
		try {
			return ready()?.suspense(duration) ?? (() => {});
		} catch {
			return () => {};
		}
	},
};
