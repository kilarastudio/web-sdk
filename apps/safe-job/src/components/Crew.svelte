<script lang="ts" module>
	import type { Position } from '../game/types';
	import type { CrewMember } from '../game/typesBookEvent';

	// Cells are in the book's own terms: rows count the padding row above the board.
	type Change = { cell: Position; multiplier: number };
	export type EmitterEventCrew =
		| { type: 'crewSet'; crew: CrewMember[] }
		| { type: 'crewLand' }
		| { type: 'crewArrive'; crew: CrewMember[] }
		| { type: 'crewKeepSticky' }
		| { type: 'crewClear' }
		| { type: 'crewUnstick' }
		| { type: 'crewDrive'; moves: { from: Position; to: Position | null }[] }
		| { type: 'crewGetaway'; changes: Change[] }
		| { type: 'crewExpand'; reels: number[] }
		| { type: 'crewClimb'; changes: Change[] }
		| { type: 'crewHack'; changes: Change[] }
		| { type: 'crewMark'; positions: Position[] };
</script>

<script lang="ts">
	import _ from 'lodash';
	import { Container, Graphics, Rectangle, Text } from 'pixi-svelte';

	import BoardContainer from './BoardContainer.svelte';
	import GreySquare from './GreySquare.svelte';
	import { getContext } from '../game/context';
	import { animate, wait, lerp, span, quadIn, cubicOut, sineInOut, flourish } from '../game/motion';
	import {
		SYMBOL_SIZE,
		BOARD_SIZES,
		BOARD_DIMENSIONS,
		LADDER,
		FONT,
		GREY,
		isCrew,
		type CrewName,
	} from '../game/constants';

	// Grey box, motion test: the crew stand in a layer over the reels as squares that stand for
	// one-pose portraits. Nothing a crew member does needs a second drawing: what acts is an
	// object or a number.
	//   Driver       the square slides one reel left on its row, leaving a track; from reel 1 it
	//                drives out through the board's edge.
	//   Getaway      where the Driver left, one token per Safecracker flies to it; the Safecracker
	//                climbs when its token lands.
	//   Safecracker  the number on its plate rolls up the ladder one step at a time while its dial
	//                turns a notch per step.
	//   Muscle       a door as tall as the reel drops over it in one piece, behind the crew that
	//                stand in that reel; where a scatter stands, the door has a window.
	//   Hacker       a line runs from the crew member it copies to the Hacker, then its number rolls.
	//   Sticky       the cell's frame lights up and stays lit.
	// The layer is masked to the board, so what leaves or enters does it through the board's edge.
	// What the layer holds as lines are paid is exactly the math's crewBoard.
	const context = getContext();
	const toX = (reel: number) => (reel + 0.5) * SYMBOL_SIZE;
	const toY = (row: number) => (row - 1 + 0.5) * SYMBOL_SIZE;
	const key = (cell: Position) => `${cell.reel}:${cell.row}`;
	const NOTCH = (Math.PI * 2) / 8;
	// the middle of a crew square's number plate, from the cell's centre
	const PLATE_Y = SYMBOL_SIZE * 0.27;

	class Member {
		crew: CrewName;
		cell: Position;
		multiplier = $state(1);
		roll = $state<{ from: number; to: number; progress: number }>();
		dial = $state(0);
		glow = $state(0);
		marked = $state(false);
		x = $state(0);
		y = $state(0);
		scale = $state(1);
		// the track a Driver leaves: where it set off, and how visible it still is
		track = $state<{ x: number; alpha: number }>();

		constructor(member: CrewMember, scale = 1) {
			this.crew = member.crew;
			this.cell = member.cell;
			this.multiplier = member.multiplier;
			this.glow = member.sticky ? 1 : 0;
			this.x = toX(member.cell.reel);
			this.y = toY(member.cell.row);
			this.scale = scale;
		}

		get sticky() {
			return this.glow > 0;
		}

		// grows a little and comes back, in one curve
		swell = (size = 0.14, duration = 300) =>
			animate(duration, (t) => (this.scale = 1 + size * Math.sin(Math.PI * t)));

		// the plate's number rolls to `to`; the dial turns `notches`
		rollTo = async (to: number, duration: number, notches = 0) => {
			const from = this.multiplier;
			const dial = this.dial;
			this.multiplier = to;
			await animate(duration, (t) => {
				const eased = sineInOut(t);
				this.roll = { from, to, progress: eased };
				this.dial = dial + notches * NOTCH * eased;
			});
			this.roll = undefined;
		};

		// up the ladder to `to`, one step at a time; a value off the ladder is one step
		climb = async (to: number) => {
			const from = LADDER.indexOf(this.multiplier);
			const end = LADDER.indexOf(to);
			const steps = from >= 0 && end > from ? LADDER.slice(from + 1, end + 1) : [to];
			// more steps run faster, so a long climb is not a long wait
			const each = Math.max(150, 280 - 30 * (steps.length - 1));
			for (const [index, step] of steps.entries()) {
				const last = index === steps.length - 1;
				await Promise.all([this.rollTo(step, each, 1), last ? this.swell(0.2, each + 80) : null]);
			}
		};
	}

	let members = $state<Member[]>([]);
	let tokens = $state<{ x: number; y: number; scale: number; text: string }[]>([]);
	// a Muscle's door over a reel: how far it has dropped (0..1), the rows that keep what they
	// hold (the door has a window there)
	let doors = $state<{ reel: number; drop: number; kept: number[] }[]>([]);
	let beams = $state<{ from: Member; to: Member; head: number; alpha: number }[]>([]);
	// rows where a Driver just left the board: where a Getaway's tokens start
	let exits: number[] = [];
	const find = (cell: Position) => members.find((member) => key(member.cell) === key(cell));

	// crew that landed with the reels join the layer, so what they do next can be shown
	const land = () => {
		context.stateGame.board.forEach((reel, reelIndex) => {
			for (let row = 1; row <= BOARD_DIMENSIONS.y; row++) {
				const raw = reel.reelState.symbols[row]?.rawSymbol;
				const cell = { reel: reelIndex, row };
				if (!raw || !isCrew(raw.name) || find(cell)) continue;
				const member = { cell, crew: raw.name, multiplier: raw.multiplier ?? 1, sticky: false };
				members.push(new Member(member));
			}
		});
	};

	const drive = async (member: Member, to: Position | null) => {
		const from = member.x;
		member.track = { x: from, alpha: 1 };
		if (to) {
			member.cell = to;
			await animate(460, (t) => (member.x = lerp(from, toX(to.reel), sineInOut(t))));
		} else {
			// off the board: it gathers speed and does not slow down
			exits.push(member.cell.row);
			member.cell = { reel: -1, row: member.cell.row };
			await animate(420, (t) => (member.x = lerp(from, from - SYMBOL_SIZE * 1.2, quadIn(t))));
			members = members.filter((other) => other !== member);
		}
		animate(260, (t) => member.track && (member.track.alpha = 1 - t)).then(
			() => (member.track = undefined),
		);
	};

	// one token from where the Driver left to a Safecracker, which climbs when it lands
	const getaway = async (member: Member, to: number, startRow: number) => {
		const start = { x: SYMBOL_SIZE * 0.3, y: toY(startRow) };
		const end = { x: member.x, y: member.y + PLATE_Y };
		const steps = Math.max(1, LADDER.indexOf(to) - LADDER.indexOf(member.multiplier));
		tokens.push({ ...start, scale: 0, text: '▲'.repeat(Math.min(steps, 4)) });
		const token = tokens[tokens.length - 1];
		const lift = SYMBOL_SIZE * 0.5 * flourish();
		await animate(440, (t) => {
			const eased = sineInOut(t);
			token.x = lerp(start.x, end.x, eased);
			token.y = lerp(start.y, end.y, eased) - lift * Math.sin(Math.PI * eased);
			token.scale = span(t, 0, 0.2) * (1 - span(t, 0.8, 1));
		});
		tokens = tokens.filter((other) => other !== token);
		await member.climb(to);
	};

	const hack = async (member: Member, to: number) => {
		// the crew member it copies: the highest multiplier that is not a Hacker's
		const source = members
			.filter((other) => other.crew !== 'WH' && other.multiplier === to && to > 1)
			.sort((a, b) => Math.abs(a.x - member.x) - Math.abs(b.x - member.x))[0];
		if (!source) return Promise.all([member.rollTo(to, 280), member.swell(0.14, 280)]);
		beams.push({ from: source, to: member, head: 0, alpha: 1 });
		const beam = beams[beams.length - 1];
		source.swell(0.14, 300);
		await animate(340, (t) => (beam.head = sineInOut(t)));
		await Promise.all([
			member.rollTo(to, 280),
			member.swell(0.14, 280),
			animate(280, (t) => (beam.alpha = 1 - cubicOut(t))),
		]);
		beams = beams.filter((other) => other !== beam);
	};

	context.eventEmitter.subscribeOnMount({
		// the layer becomes exactly this crew; a member already standing there stays the same
		// object, so nothing that is already drawn jumps
		crewSet: ({ crew }) => {
			members = crew.map((member) => {
				const standing = find(member.cell);
				if (!standing || standing.crew !== member.crew) return new Member(member);
				standing.multiplier = member.multiplier;
				standing.glow = member.sticky ? 1 : 0;
				return standing;
			});
		},
		crewLand: () => land(),
		crewArrive: async ({ crew }) => {
			const arriving = crew.map((member) => new Member({ ...member, sticky: false }, 0));
			members = [...members.filter((member) => !arriving.some((a) => key(a.cell) === key(member.cell))), ...arriving]; // prettier-ignore
			for (const member of arriving) {
				// it comes up to size, then its frame lights: it will stay
				await animate(340, (t) => (member.scale = sineInOut(t)));
				await animate(300, (t) => (member.glow = sineInOut(t)));
			}
		},
		crewKeepSticky: () => {
			members = members.filter((member) => member.sticky);
			members.forEach((member) => (member.marked = false));
			doors = [];
		},
		crewClear: () => {
			members = [];
			doors = [];
		},
		// The Job is over: the last board keeps its crew and their multipliers, nobody is sticky
		crewUnstick: () => {
			members.forEach((member) => (member.glow = 0));
		},
		crewDrive: async ({ moves }) => {
			exits = [];
			await Promise.all(
				moves.map((move) => {
					const member = find(move.from);
					return member ? drive(member, move.to) : null;
				}),
			);
		},
		crewGetaway: async ({ changes }) => {
			const rows = exits.length ? exits : [Math.ceil(BOARD_DIMENSIONS.y / 2)];
			await Promise.all(
				changes.map((change, index) => {
					const member = find(change.cell);
					return member ? getaway(member, change.multiplier, rows[index % rows.length]) : null; // prettier-ignore
				}),
			);
			exits = [];
		},
		crewExpand: async ({ reels }) => {
			land();
			await Promise.all(
				reels.map(async (reel, index) => {
					const symbols = context.stateGame.board[reel].reelState.symbols;
					// cells holding a scatter or a crew member keep them: the door has a window there
					const kept = _.range(1, BOARD_DIMENSIONS.y + 1).filter((row) => {
						const name = symbols[row]?.rawSymbol.name;
						const standing = find({ reel, row });
						// the Muscle's own cell is part of its door
						return (standing && standing.crew !== 'WM') || name === 'S' || (name && isCrew(name) && name !== 'WM'); // prettier-ignore
					});
					await wait(120 * index);
					doors.push({ reel, drop: 0, kept });
					const door = doors[doors.length - 1];
					// the Muscle swells, then its door falls from above the board in one piece and stops
					await find({ reel, row: _.range(1, BOARD_DIMENSIONS.y + 1).find((row) => find({ reel, row })?.crew === 'WM') ?? 0 })?.swell(0.14, 240); // prettier-ignore
					// it gathers speed, but gently: most of the fall is on the board, in view
					await animate(560, (t) => (door.drop = t ** 1.5));
				}),
			);
			await wait(120);
		},
		crewClimb: async ({ changes }) => {
			await Promise.all(changes.map((change) => find(change.cell)?.climb(change.multiplier)));
		},
		crewHack: async ({ changes }) => {
			land();
			await Promise.all(
				changes.map((change) => {
					const member = find(change.cell);
					return member ? hack(member, change.multiplier) : null;
				}),
			);
		},
		crewMark: ({ positions }) => {
			positions.forEach((position) => {
				const member = find(position);
				if (!member) return;
				member.marked = true;
				member.swell(0.14, 300);
			});
		},
	});
</script>

<BoardContainer>
	<Rectangle isMask x={-4} y={-4} width={BOARD_SIZES.width + 8} height={BOARD_SIZES.height + 8} />
	<!-- three layers in a fixed order: a thing added later must not end up above the next layer -->
	<Container>
		{#each doors as door}
			<!-- under the crew: a crew member in the reel stands in front of the door -->
			<Container x={toX(door.reel)} y={-BOARD_SIZES.height * (1 - door.drop)}>
				{#each _.range(1, BOARD_DIMENSIONS.y + 1).filter((row) => !door.kept.includes(row)) as row}
					<Rectangle
						anchor={0.5}
						y={toY(row)}
						width={SYMBOL_SIZE * 0.88}
						height={SYMBOL_SIZE}
						backgroundColor={GREY.crew}
					/>
					<Text
						anchor={0.5}
						y={toY(row)}
						text="M"
						style={{
							fontFamily: FONT,
							fontSize: SYMBOL_SIZE * 0.36,
							fontWeight: '800',
							fill: GREY.textDark,
						}}
					/>
				{/each}
			</Container>
		{/each}
	</Container>
	<Container>
		{#each members as member}
			{#if member.track}
				<!-- the Driver's track: a streak from where it set off -->
				<Rectangle
					x={member.x}
					y={member.y - 9}
					width={Math.max(0, member.track.x - member.x)}
					height={18}
					backgroundColor={GREY.text}
					alpha={0.45 * member.track.alpha}
				/>
			{/if}
		{/each}
	</Container>
	<Container>
		{#each members as member}
			<Container x={member.x} y={member.y} scale={member.scale}>
				<GreySquare
					name={member.crew}
					multiplier={member.multiplier}
					roll={member.roll}
					dial={member.dial}
					glow={member.glow}
					marked={member.marked}
				/>
			</Container>
		{/each}
	</Container>
	<Container>
		{#each beams as beam}
			{@const x = lerp(beam.from.x, beam.to.x, beam.head)}
			{@const fromY = beam.from.y}
			{@const y = lerp(fromY, beam.to.y + PLATE_Y, beam.head)}
			<Graphics
				alpha={beam.alpha}
				draw={(graphics) => {
					graphics.moveTo(beam.from.x, fromY).lineTo(x, y);
					graphics.stroke({ color: GREY.textDark, width: 18 });
					graphics.moveTo(beam.from.x, fromY).lineTo(x, y);
					graphics.stroke({ color: GREY.text, width: 10 });
					graphics.circle(x, y, 14).fill(GREY.text).stroke({ color: GREY.textDark, width: 4 });
				}}
			/>
		{/each}
		{#each tokens as token}
			<Container x={token.x} y={token.y} scale={token.scale}>
				<Rectangle
					anchor={0.5}
					width={SYMBOL_SIZE * 0.62}
					height={SYMBOL_SIZE * 0.4}
					backgroundColor={GREY.textDark}
					borderColor={GREY.text}
					borderWidth={3}
				/>
				<Text
					anchor={0.5}
					text={token.text}
					style={{
						fontFamily: FONT,
						fontSize: SYMBOL_SIZE * 0.26,
						fontWeight: '800',
						fill: GREY.text,
					}}
				/>
			</Container>
		{/each}
	</Container>
</BoardContainer>
