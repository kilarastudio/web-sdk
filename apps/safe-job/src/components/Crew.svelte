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
		| { type: 'crewLeave' }
		| { type: 'crewDrive'; moves: { from: Position; to: Position | null }[] }
		| { type: 'crewGetaway'; changes: Change[] }
		| { type: 'crewExpand'; reels: number[] }
		| { type: 'crewClimb'; changes: Change[] }
		| { type: 'crewMark'; positions: Position[] };
</script>

<script lang="ts">
	import _ from 'lodash';
	import { onDestroy } from 'svelte';
	import { Container, Graphics, Rectangle, Text } from 'pixi-svelte';

	import BoardContainer from './BoardContainer.svelte';
	import GreySquare from './GreySquare.svelte';
	import { getContext } from '../game/context';
	import { animate, wait, lerp, span, quadIn, cubicOut, sineInOut, flourish } from '../game/motion';
	import { crewState } from '../game/crewState.svelte';
	import { reelView, takeCells, releaseCells } from '../game/reels.svelte';
	import {
		SYMBOL_SIZE,
		BOARD_SIZES,
		BOARD_DIMENSIONS,
		LADDER,
		climbStep,
		FONT,
		GREY,
		isCrew,
		type CrewName,
	} from '../game/constants';

	// Grey box: the crew stand in a layer over the reels as squares that stand for one-pose
	// portraits. Nothing a crew member does needs a second drawing: what acts is an object or a
	// number (direction A, docs/style.md).
	//   Driver       a car comes up under its square and carries it one reel left on its row,
	//                leaving a track; from reel 1 it drives out through the board's edge.
	//   Getaway      where the Driver left, one token per Safecracker flies to it; the Safecracker
	//                climbs when its token lands.
	//   Safecracker  the number on its plate rolls up the ladder one step at a time while its dial
	//                turns a notch per step. The big dial beside the board follows the highest one
	//                (components/SafeDial.svelte, through game/crewState.svelte.ts).
	//   Muscle       a steel door as tall as the reel drops over it in one piece and lands with a
	//                knock, behind the crew that stand in that reel; where a scatter stands, the
	//                door has a window. The door is the reel's wilds.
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
		// where it stands (a Driver moves): read by the reels, which keep a sticky member's cell
		cell = $state<Position>({ reel: 0, row: 0 });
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
		// the Driver's car: how far it has come up under the square (0..1), how far its wheels turned
		car = $state(0);
		wheel = $state(0);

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
			const each = climbStep(steps.length);
			for (const [index, step] of steps.entries()) {
				const last = index === steps.length - 1;
				await Promise.all([this.rollTo(step, each, 1), last ? this.swell(0.2, each + 80) : null]);
			}
			// the figure at the dial reacts when the Safecracker the dial shows has climbed
			if (this.crew === 'WC' && to >= crewState.lead().value)
				crewState.climbed = { n: crewState.climbed.n + 1, steps: steps.length, value: to };
		};
	}

	let members = $state<Member[]>([]);
	let tokens = $state<{ x: number; y: number; scale: number; text: string }[]>([]);
	// a Muscle's door over a reel: how far it has dropped (0..1), how far it sprang back from its
	// landing (px), the rows that keep what they hold (the door has a window there) and the rows a
	// paid line runs through
	type Door = { reel: number; drop: number; knock: number; kept: number[]; marks: number[] };
	let doors = $state<Door[]>([]);
	// how the whole layer fades out when The Job is over
	let leaving = $state(1);
	const doorOver = (cell: Position) =>
		doors.find((door) => door.reel === cell.reel && !door.kept.includes(cell.row));
	// rows where a Driver just left the board: where a Getaway's tokens start
	let exits: number[] = [];
	const find = (cell: Position) => members.find((member) => key(member.cell) === key(cell));

	// crew that landed with the reels join the layer, so what they do next can be shown
	const land = () => {
		reelView.board.forEach((reel, reelIndex) => {
			for (let row = 1; row <= BOARD_DIMENSIONS.y; row++) {
				const raw = reel[row];
				const cell = { reel: reelIndex, row };
				if (!raw || !isCrew(raw.name) || find(cell)) continue;
				const member = { cell, crew: raw.name, multiplier: raw.multiplier ?? 1, sticky: false };
				members.push(new Member(member));
			}
		});
		taken();
	};
	// the reels do not draw a cell a crew member stands in: the layer shows it
	const taken = () => takeCells(members.map((member) => member.cell));

	const WHEEL_TURN = (SYMBOL_SIZE * 1) / (SYMBOL_SIZE * 0.1);
	const drive = async (member: Member, to: Position | null) => {
		const from = member.x;
		// the car comes up under the square, then carries it
		await animate(110, (t) => (member.car = cubicOut(t)));
		member.track = { x: from, alpha: 1 };
		if (to) {
			member.cell = to;
			await animate(460, (t) => {
				member.x = lerp(from, toX(to.reel), sineInOut(t));
				member.wheel = -WHEEL_TURN * sineInOut(t);
			});
			takeCells([to]);
			animate(160, (t) => (member.car = 1 - t));
		} else {
			// off the board: it gathers speed and does not slow down
			exits.push(member.cell.row);
			member.cell = { reel: -1, row: member.cell.row };
			await animate(420, (t) => {
				member.x = lerp(from, from - SYMBOL_SIZE * 1.3, quadIn(t));
				member.wheel = -WHEEL_TURN * 1.3 * quadIn(t);
			});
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

	// What the dial shows: the highest Safecracker's value and, while its plate rolls, that roll.
	// Of two at the same value the one at rest leads, so the dial never rolls back to a value it
	// already shows.
	crewState.lead = () => {
		const safecrackers = members.filter((member) => member.crew === 'WC');
		if (!safecrackers.length) return { value: 1 };
		const value = Math.max(...safecrackers.map((member) => member.multiplier));
		const leaders = safecrackers.filter((member) => member.multiplier === value);
		return { value, roll: (leaders.find((member) => !member.roll) ?? leaders[0]).roll };
	};
	onDestroy(() => (crewState.lead = () => ({ value: 1 })));

	// what stands beside the board reads the crew from here
	$effect(() => {
		const safecrackers = members.filter((member) => member.crew === 'WC');
		crewState.safecrackers = safecrackers.length;
		crewState.top = Math.max(1, ...safecrackers.map((member) => member.multiplier));
		crewState.members = members.map((member) => ({
			crew: member.crew,
			reel: member.cell.reel,
			row: member.cell.row,
			multiplier: member.multiplier,
			sticky: member.sticky,
		}));
	});

	context.eventEmitter.subscribeOnMount({
		// the layer becomes exactly this crew; a member already standing there stays the same
		// object, so nothing that is already drawn jumps
		crewSet: ({ crew }) => {
			leaving = 1;
			// a Muscle's door is its reel's wilds: only the Muscle that landed stands in front of it
			const shown = crew.filter(
				(member) => member.crew !== 'WM' || !doorOver(member.cell) || find(member.cell),
			);
			members = shown.map((member) => {
				const standing = find(member.cell);
				if (!standing || standing.crew !== member.crew) return new Member(member);
				standing.multiplier = member.multiplier;
				if (member.sticky && !standing.sticky) {
					// it landed in The Job and stays: its frame closes in and lights
					standing.swell(0.12, 260);
					animate(260, (t) => (standing.glow = Math.max(0.01, sineInOut(t))));
				} else {
					standing.glow = member.sticky ? 1 : 0;
				}
				return standing;
			});
			taken();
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
			taken();
		},
		crewKeepSticky: () => {
			// what is not sticky is the reels' again and falls out with the rest
			releaseCells(members.filter((member) => !member.sticky).map((member) => member.cell));
			leaving = 1;
			members = members.filter((member) => member.sticky);
			members.forEach((member) => (member.marked = false));
			doors = [];
		},
		crewClear: () => {
			// the symbols under the crew are the reels' again: they fall out with the rest
			releaseCells();
			members = [];
			doors = [];
			leaving = 1;
		},
		// The Job is over: its crew leave the board (the screen is dark while they do)
		crewLeave: async () => {
			await animate(220, (t) => (leaving = 1 - t), { timeScaled: false });
			members = [];
			doors = [];
			leaving = 1;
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
					const symbols = reelView.board[reel];
					// cells holding a scatter or a crew member keep them: the door has a window there
					const kept = _.range(1, BOARD_DIMENSIONS.y + 1).filter((row) => {
						const name = symbols[row]?.name;
						const standing = find({ reel, row });
						// the Muscle's own cell is part of its door
						return (standing && standing.crew !== 'WM') || name === 'S' || (name && isCrew(name) && name !== 'WM'); // prettier-ignore
					});
					await wait(120 * index);
					doors.push({ reel, drop: 0, knock: 0, kept, marks: [] });
					const door = doors[doors.length - 1];
					// the Muscle swells, then its door falls from above the board in one piece and stops
					await find({ reel, row: _.range(1, BOARD_DIMENSIONS.y + 1).find((row) => find({ reel, row })?.crew === 'WM') ?? 0 })?.swell(0.14, 180); // prettier-ignore
					// it gathers speed, but gently: most of the fall is on the board, in view
					await animate(440, (t) => (door.drop = t ** 1.8));
					// it lands with a knock: a short spring back, and the board shakes with it
					await animate(200, (t) => {
						door.knock = Math.sin(Math.PI * t) * 9 * (1 - t) * flourish();
						crewState.knock = Math.sin(Math.PI * t) * 5 * (1 - t) * flourish();
					});
				}),
			);
			await wait(40);
		},
		crewClimb: async ({ changes }) => {
			await Promise.all(changes.map((change) => find(change.cell)?.climb(change.multiplier)));
		},
		crewMark: ({ positions }) => {
			positions.forEach((position) => {
				const member = find(position);
				const door = doorOver(position);
				if (!member && door && !door.marks.includes(position.row)) door.marks.push(position.row);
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
	<Container alpha={leaving}>
		{#each doors as door}
			<!-- under the crew: a crew member in the reel stands in front of the door -->
			<Container x={toX(door.reel)} y={-BOARD_SIZES.height * (1 - door.drop) - door.knock}>
				{#each _.range(1, BOARD_DIMENSIONS.y + 1).filter((row) => !door.kept.includes(row)) as row}
					{@const marked = door.marks.includes(row)}
					<Graphics
						y={toY(row)}
						draw={(graphics) => {
							const w = SYMBOL_SIZE * 0.94;
							const h = SYMBOL_SIZE;
							// one steel plate per row, seamed to the next: rivets in the corners
							graphics.rect(-w / 2, -h / 2, w, h).fill(GREY.steel);
							graphics.rect(-w / 2, -h / 2, w, 5).fill(GREY.steelDark);
							graphics
								.rect(-w / 2, -h / 2, 6, h)
								.rect(w / 2 - 6, -h / 2, 6, h)
								.fill(GREY.steelDark);
							[-1, 1].forEach((sx) =>
								[-1, 1].forEach((sy) =>
									graphics.circle(sx * (w / 2 - 17), sy * (h / 2 - 17), 4.5).fill(GREY.steelDark),
								),
							);
							if (marked) {
								graphics.rect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
								graphics.stroke({ color: GREY.text, width: 7 });
							}
						}}
					/>
					<Text
						anchor={0.5}
						y={toY(row)}
						text="WILD"
						style={{
							fontFamily: FONT,
							fontSize: SYMBOL_SIZE * 0.24,
							fontWeight: '800',
							fill: GREY.textDark,
						}}
					/>
				{/each}
			</Container>
		{/each}
	</Container>
	<Container alpha={leaving}>
		{#each members as member}
			{#if member.track}
				<!-- the Driver's track: a streak from where it set off -->
				<Rectangle
					x={member.x}
					y={member.y + SYMBOL_SIZE * 0.3}
					width={Math.max(0, member.track.x - member.x)}
					height={18}
					backgroundColor={GREY.text}
					alpha={0.45 * member.track.alpha}
				/>
			{/if}
		{/each}
	</Container>
	<Container alpha={leaving}>
		{#each members as member}
			<Container x={member.x} y={member.y} scale={member.scale}>
				{#if member.car > 0}
					<!-- the car's body shows as a bonnet ahead of the square and a boot behind it -->
					<Graphics
						alpha={member.car}
						y={SYMBOL_SIZE * 0.1 * (1 - member.car)}
						draw={(graphics) => {
							const s = SYMBOL_SIZE;
							graphics.roundRect(-s * 0.66, s * 0.12, s * 1.3, s * 0.32, 10).fill(GREY.steelDark);
							graphics.roundRect(-s * 0.66, s * 0.12, s * 1.3, s * 0.32, 10);
							graphics.stroke({ color: GREY.text, width: 3 });
							// its headlight, at the front (left: the way it drives)
							graphics.rect(-s * 0.66, s * 0.2, s * 0.07, s * 0.1).fill(GREY.text);
						}}
					/>
				{/if}
				<GreySquare
					name={member.crew}
					multiplier={member.multiplier}
					roll={member.roll}
					dial={member.dial}
					glow={member.glow}
					marked={member.marked}
				/>
				{#if member.car > 0}
					{#each [-1, 1] as side}
						<Graphics
							alpha={member.car}
							x={side * SYMBOL_SIZE * 0.3}
							y={SYMBOL_SIZE * 0.45}
							rotation={member.wheel}
							draw={(graphics) => {
								const r = SYMBOL_SIZE * 0.1;
								graphics.circle(0, 0, r).fill(GREY.textDark).stroke({ color: GREY.text, width: 3 });
								graphics.moveTo(-r, 0).lineTo(r, 0).stroke({ color: GREY.text, width: 3 });
							}}
						/>
					{/each}
				{/if}
			</Container>
		{/each}
	</Container>
	<Container>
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
