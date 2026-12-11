<script lang="ts" module>
	import type { Position } from '../game/types';
	import type { Lot } from '../game/typesBookEvent';

	// Cells are in the book's own terms: rows count the padding row above the board.
	export type AuctionItem = { cell: Position; kind: 'P' | 'G' | 'B'; value: number };

	export type EmitterEventAuctionBoard =
		| { type: 'auctionShow'; lots: Lot[]; respinsLeft: number; meterStep: number; meter: number }
		| { type: 'auctionHide' }
		| { type: 'auctionRespin'; landed: AuctionItem[]; respinsLeft: number; meter: number }
		| { type: 'auctionBuyer'; cell: Position; value: number }
		| { type: 'auctionRaise'; cell: Position | null; meterStep: number; meter: number }
		| {
				type: 'auctionHammer';
				lots: Lot[];
				lotsTotal: number;
				meterStep: number;
				meter: number;
				fullHouse: boolean;
				total: number;
				// the round reaches the max win: the amount is shown by auctionMaxWin
				capped: boolean;
		  }
		| { type: 'auctionMaxWin'; amount: number };
</script>

<script lang="ts">
	import _ from 'lodash';
	import { Tween } from 'svelte/motion';
	import { backOut, cubicIn, cubicOut } from 'svelte/easing';
	import { Container, Rectangle, Text } from 'pixi-svelte';
	import { stateBetDerived, stateI18nDerived } from 'state-shared';
	import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
	import { waitForTimeout } from 'utils-shared/wait';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';

	import BoardContainer from './BoardContainer.svelte';
	import config from '../game/config';
	import GreySquare from './GreySquare.svelte';
	import { getContext } from '../game/context';
	import {
		SYMBOL_SIZE,
		BOARD_SIZES,
		BOARD_DIMENSIONS,
		METER_STEPS,
		FONT,
		GREY,
		lotLabel,
	} from '../game/constants';

	// Grey box: the Auction is played on its own board over the reels, with everything it needs
	// to be read around it, in the board's own units:
	// - the bid meter, every step drawn from the start: a staircase above the board on upright
	//   screens, a ladder to the right of it on wide ones. Steps passed are grey, the step it
	//   stands on is white, the steps still above are dark.
	// - the hammer's count next to it: respins left, GOING ONCE, GOING TWICE, SOLD.
	// - the lots' total, the meter and what the two are worth together, at every moment.
	// Lots keep their cells; empty cells turn while a respin runs; what lands drops in. A gavel
	// swings, strikes and sends its raise to the meter; a buyer draws in the lots of its reel.
	// When the hammer falls the sum is written out in order: lots, × the meter, = the total.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const times = stateI18nDerived.times;
	const ms = (duration: number) => duration / stateBetDerived.timeScale();
	const wait = (duration: number) => waitForTimeout(ms(duration));

	const WIDTH = BOARD_SIZES.width;
	const HEIGHT = BOARD_SIZES.height;
	const CALLS = ['GOING ONCE', 'GOING TWICE', 'SOLD'];

	class Cell {
		reel: number;
		row: number;
		size: number;
		kind = $state<'P' | 'G' | 'B' | null>(null);
		value = $state(0);
		scale = new Tween(1);
		drop = new Tween(0);
		turn = new Tween(0);
		fade = new Tween(1);
		flip = new Tween(1);

		constructor(reel: number, row: number, size = 1) {
			this.reel = reel;
			this.row = row;
			this.size = size;
		}

		get x() {
			return (this.reel + 0.5) * SYMBOL_SIZE;
		}

		get y() {
			return (this.row - 0.5) * SYMBOL_SIZE;
		}

		reset = () => {
			[this.scale, this.fade, this.flip].forEach((tween) => tween.set(1, { duration: 0 }));
			[this.drop, this.turn].forEach((tween) => tween.set(0, { duration: 0 }));
		};

		pulse = async (size = 1.2) => {
			await this.scale.set(size, { duration: ms(120), easing: cubicOut });
			await this.scale.set(1, { duration: ms(190), easing: cubicIn });
		};

		// drops into its cell from above and settles
		land = async () => {
			this.drop.set(-52, { duration: 0 });
			this.fade.set(0, { duration: 0 });
			this.fade.set(1, { duration: ms(110) });
			await this.drop.set(0, { duration: ms(280), easing: backOut });
		};
	}

	// what flies between two places: a gavel's raise to the meter, a lot's value to a buyer
	class Flier {
		label: string;
		x: Tween<number>;
		y: Tween<number>;

		constructor(label: string, from: { x: number; y: number }) {
			this.label = label;
			this.x = new Tween(from.x);
			this.y = new Tween(from.y);
		}
	}

	const cells = _.range(BOARD_DIMENSIONS.x).flatMap((reel) =>
		_.range(1, BOARD_DIMENSIONS.y + 1).map((row) => new Cell(reel, row)),
	);
	const at = (cell: Position) =>
		cells.find((each) => each.reel === cell.reel && each.row === cell.row);
	// the gavel of a raise a buy mode starts with: it has no cell, so it strikes over the board
	const openingGavel = new Cell(2, 2, 1.7);

	let show = $state(false);
	let spinning = $state(false);
	let respinsLeft = $state(3);
	let sold = $state(false);
	// a Full House has doubled the total (shown once the hammer's sum reaches that line)
	let doubled = $state(false);
	// the books say the round reached the max win
	let maxWin = $state(false);
	let meterStep = $state(0);
	let meter = $state(1);
	let caption = $state('');
	let fliers = $state<Flier[]>([]);
	let hammer = $state<{
		title: string;
		equation: string;
		note: string;
		result: string;
		amount: string;
	}>();

	const sweep = new Tween(0);
	const shake = new Tween(0);
	const rungScale = new Tween(1);
	const readoutScale = new Tween(1);
	const callScale = new Tween(1);
	const respinScale = new Tween(1);
	const totalScale = new Tween(1);
	const hammerAlpha = new Tween(0);
	const equationScale = new Tween(1);
	const noteScale = new Tween(1);
	const resultScale = new Tween(1);

	const total = $derived(_.sumBy(cells, (cell) => (cell.kind === 'P' ? cell.value : 0)));
	// No figure on this screen goes above the max win (in multiples of the base bet). Where the
	// lots × the meter would, the result reads MAX WIN and that amount; the lots' total and the
	// meter keep their real values.
	const MAX_WIN = config.betModes.base.max_win;
	const product = $derived(total * meter * (doubled ? 2 : 1));
	const atMaxWin = $derived(maxWin || product >= MAX_WIN);
	const worth = $derived(atMaxWin ? MAX_WIN : product);
	const stacked = $derived(context.stateLayoutDerived.isStacked());
	const shakeOffset = $derived({
		x: Math.sin(shake.current * 19) * 9 * shake.current,
		y: Math.cos(shake.current * 15) * 6 * shake.current,
	});

	// A step of the meter, by the middle of its foot. Upright: columns that rise to the right
	// above the board. Wide: rungs that rise beside it.
	const COLUMN = WIDTH / METER_STEPS.length;
	const FOOT = 46;
	// how much higher each column of the staircase is than the one before: as much as the room
	// between the top of the screen and the board allows
	const rise = $derived.by(() => {
		const main = context.stateLayoutDerived.mainLayout();
		const canvas = context.stateLayoutDerived.canvasSizes();
		const board = context.stateGameDerived.boardLayout();
		const top = (main.height - canvas.height / main.scale) / 2;
		const room = (board.y - board.height / 2 - top - 70) / board.scale;
		return _.clamp((room - 14 - FOOT - 56) / (METER_STEPS.length - 1), 22, 34);
	});
	const stairsTop = $derived(-14 - FOOT - (METER_STEPS.length - 1) * rise);
	const LADDER = { x: WIDTH + 18, width: 150, step: 39, foot: HEIGHT + 34 };
	const rung = (index: number) =>
		stacked
			? { x: (index + 0.5) * COLUMN, y: -14, width: COLUMN - 4, height: FOOT + index * rise }
			: {
					x: LADDER.x + LADDER.width / 2,
					y: LADDER.foot - index * LADDER.step,
					width: LADDER.width,
					height: LADDER.step - 4,
				};
	const rungMiddle = (index: number) => {
		const { x, y, height } = rung(index);
		return { x, y: y - height / 2 };
	};
	const rungLook = (index: number) =>
		index === meterStep
			? { fill: GREY.text, text: GREY.textDark, edge: GREY.text }
			: index < meterStep
				? { fill: GREY.muted, text: GREY.textDark, edge: GREY.muted }
				: { fill: GREY.cell, text: GREY.muted, edge: GREY.line };

	// where the hammer's count and the totals sit
	const callsLayout = $derived(
		stacked
			? { x: 0, y: stairsTop - 54, width: WIDTH / 4, height: 42, across: true }
			: { x: -184, y: 84, width: 166, height: 42, across: false },
	);
	const lit = (index: number) => sold || respinsLeft <= 2 - index;
	const latest = $derived(sold ? 2 : 2 - respinsLeft);

	const pop = (tween: Tween<number>, size = 1.35, duration = 320) => {
		tween.set(size, { duration: 0 });
		return tween.set(1, { duration: ms(duration), easing: backOut });
	};

	const shakeNow = () => {
		shake.set(1, { duration: 0 });
		shake.set(0, { duration: ms(280) });
	};

	const fly = async (options: {
		from: { x: number; y: number };
		to: { x: number; y: number };
		label: string;
		duration: number;
	}) => {
		const flier = new Flier(options.label, options.from);
		fliers.push(flier);
		await Promise.all([
			flier.x.set(options.to.x, { duration: ms(options.duration), easing: cubicOut }),
			flier.y.set(options.to.y, { duration: ms(options.duration), easing: cubicIn }),
		]);
		fliers = fliers.filter((each) => each !== flier);
	};

	const setLots = (lots: Lot[]) => {
		for (const lot of lots) {
			const cell = at(lot.cell);
			if (!cell) continue;
			cell.kind = 'P';
			cell.value = lot.value;
		}
	};

	const setMeter = (step: number, value: number) => {
		meterStep = step;
		meter = value;
	};

	context.eventEmitter.subscribeOnMount({
		auctionShow: (emitterEvent) => {
			cells.forEach((cell) => {
				cell.kind = null;
				cell.reset();
			});
			openingGavel.kind = null;
			setLots(emitterEvent.lots);
			respinsLeft = emitterEvent.respinsLeft;
			setMeter(emitterEvent.meterStep, emitterEvent.meter);
			sold = false;
			doubled = false;
			maxWin = false;
			caption = '';
			hammer = undefined;
			hammerAlpha.set(0, { duration: 0 });
			fliers = [];
			show = true;
		},
		auctionHide: () => {
			show = false;
			hammer = undefined;
		},
		auctionRespin: async (emitterEvent) => {
			// the book's meter at this respin is the one on screen; a round resumed here takes it
			if (emitterEvent.meter !== meter)
				setMeter(METER_STEPS.indexOf(emitterEvent.meter), emitterEvent.meter);
			caption = '';
			spinning = true;
			for (let turn = 0; turn < 3; turn += 1) {
				sweep.set(0, { duration: 0 });
				await sweep.set(1, { duration: ms(125) });
			}
			spinning = false;

			const landed = _.sortBy(emitterEvent.landed, [
				(item) => item.cell.reel,
				(item) => item.cell.row,
			]);
			await Promise.all(
				landed.map(async (item, index) => {
					const cell = at(item.cell);
					if (!cell) return;
					await wait(index * 80);
					cell.reset();
					cell.kind = item.kind;
					cell.value = item.kind === 'P' ? item.value : 0;
					await cell.land();
				}),
			);

			respinsLeft = emitterEvent.respinsLeft;
			if (landed.length) {
				// something landed: the count starts again
				pop(respinScale, 1.4);
				pop(totalScale, 1.15);
				await wait(240);
			} else {
				// nothing landed: the hammer calls
				caption = t(CALLS[2 - emitterEvent.respinsLeft] ?? '');
				pop(respinScale, 1.4);
				await pop(callScale, 1.3, 340);
				await wait(emitterEvent.respinsLeft === 0 ? 520 : 260);
			}
		},
		auctionBuyer: async (emitterEvent) => {
			const buyer = at(emitterEvent.cell);
			if (!buyer) return;
			const others = cells.filter(
				(cell) => cell.reel === buyer.reel && cell !== buyer && cell.kind === 'P',
			);
			caption = t('BUYER COLLECTS REEL {reel}', { reel: buyer.reel + 1 });
			buyer.reset();
			buyer.kind = 'B';
			buyer.value = 0;
			await buyer.pulse(1.25);

			// every other lot in its reel sends its value to the buyer
			for (const lot of others) {
				lot.pulse(1.15);
				await fly({ from: lot, to: buyer, label: `+${lotLabel(lot.value)}`, duration: 240 });
				buyer.value += lot.value;
				buyer.pulse(1.12);
				await wait(90);
			}

			// the buyer turns over into a lot of that value
			await buyer.flip.set(0, { duration: ms(130), easing: cubicIn });
			buyer.kind = 'P';
			buyer.value = emitterEvent.value;
			await buyer.flip.set(1, { duration: ms(170), easing: backOut });
			caption = t('BUYER BECOMES A {value} LOT', { value: lotLabel(emitterEvent.value) });
			pop(totalScale, 1.2);
			await buyer.pulse(1.2);
			await wait(280);
		},
		auctionRaise: async (emitterEvent) => {
			const climbs = emitterEvent.meterStep > meterStep;
			const piece = (emitterEvent.cell && at(emitterEvent.cell)) || openingGavel;
			if (piece.kind !== 'G') {
				// a raise a buy mode starts with, or a round resumed between the landing and the strike
				piece.reset();
				piece.kind = 'G';
				piece.fade.set(0, { duration: 0 });
				await piece.fade.set(1, { duration: ms(160) });
			}
			caption = emitterEvent.cell ? t('GAVEL') : t('OPENING BID');

			// the gavel swings back, strikes, and the board takes the blow
			await piece.turn.set(-0.6, { duration: ms(210), easing: cubicOut });
			await piece.turn.set(0.32, { duration: ms(90), easing: cubicIn });
			shakeNow();
			piece.turn.set(0, { duration: ms(200) });

			if (climbs) {
				// its raise flies to the next step of the meter
				await fly({
					from: piece,
					to: rungMiddle(emitterEvent.meterStep),
					label: `×${emitterEvent.meter}`,
					duration: 320,
				});
				setMeter(emitterEvent.meterStep, emitterEvent.meter);
				caption = t('BID RAISED TO ×{meter}', { meter: emitterEvent.meter });
			} else {
				// the meter is on its last step and stays there
				caption = t('TOP BID: THE METER STAYS AT ×{meter}', { meter: emitterEvent.meter });
			}
			await Promise.all([
				pop(rungScale, 1.5, 400),
				pop(readoutScale, 1.5, 400),
				pop(totalScale, 1.2, 400),
				piece.fade.set(0, { duration: ms(280) }),
			]);
			// the gavel leaves; its cell stays empty
			piece.kind = null;
			piece.reset();
			await wait(220);
		},
		auctionHammer: async (emitterEvent) => {
			setLots(emitterEvent.lots);
			setMeter(emitterEvent.meterStep, emitterEvent.meter);
			sold = true;
			caption = emitterEvent.fullHouse ? t('FULL HOUSE: EVERY POSITION HOLDS A LOT') : t('SOLD');
			pop(callScale, 1.3, 340);
			shakeNow();
			await Promise.all(cells.filter((cell) => cell.kind === 'P').map((cell) => cell.pulse(1.12)));
			await wait(260);

			// the sum, written out in the order it is made: the lots, × the meter, = the total
			const lots = `${t('LOTS')} ${times(emitterEvent.lotsTotal / BOOK_AMOUNT_MULTIPLIER)}`;
			hammer = { title: t('SOLD'), equation: lots, note: '', result: '', amount: '' };
			pop(equationScale, 1.3);
			pop(totalScale, 1.25);
			await hammerAlpha.set(1, { duration: ms(180) });
			await wait(520);

			hammer.equation = `${lots}  ×  ${t('BID')} ×${emitterEvent.meter}`;
			pop(equationScale, 1.25);
			pop(rungScale, 1.5, 400);
			pop(readoutScale, 1.5, 400);
			await wait(680);

			// the result is never written above the max win: it reads MAX WIN and that amount
			const before = (emitterEvent.lotsTotal * emitterEvent.meter) / BOOK_AMOUNT_MULTIPLIER;
			const after = emitterEvent.total / BOOK_AMOUNT_MULTIPLIER;
			const result = (value: number) => `= ${times(Math.min(value, MAX_WIN))}`;
			if (before >= MAX_WIN) hammer.note = t('MAX WIN');
			hammer.result = result(before);
			shakeNow();
			if (before >= MAX_WIN) pop(noteScale, 1.5, 360);
			await pop(resultScale, 1.6, 380);
			await wait(emitterEvent.fullHouse ? 420 : 0);

			if (emitterEvent.fullHouse) {
				hammer.note =
					after >= MAX_WIN ? `${t('FULL HOUSE ×2')}  ·  ${t('MAX WIN')}` : t('FULL HOUSE ×2');
				await pop(noteScale, 1.5, 360);
				await wait(320);
				doubled = true;
				hammer.result = result(after);
				shakeNow();
				await pop(resultScale, 1.6, 380);
			}

			hammer.amount = bookEventAmountToCurrencyString(
				Math.min(emitterEvent.total, MAX_WIN * BOOK_AMOUNT_MULTIPLIER),
			);
			await wait(emitterEvent.capped ? 500 : 1000);
		},
		auctionMaxWin: async (emitterEvent) => {
			const result = `= ${times(emitterEvent.amount / BOOK_AMOUNT_MULTIPLIER)}`;
			const amount = bookEventAmountToCurrencyString(emitterEvent.amount);
			if (hammer) {
				if (!hammer.note.includes(t('MAX WIN'))) hammer.note = t('MAX WIN');
				hammer.result = result;
				hammer.amount = amount;
			} else {
				hammer = { title: t('SOLD'), equation: '', note: t('MAX WIN'), result, amount };
				hammerAlpha.set(1, { duration: ms(180) });
			}
			caption = t('MAX WIN');
			maxWin = true;
			shakeNow();
			pop(noteScale, 1.6, 380);
			await pop(resultScale, 1.7, 420);
			await wait(1400);
		},
	});
</script>

{#snippet step(index: number)}
	{@const size = rung(index)}
	{@const look = rungLook(index)}
	{@const value = METER_STEPS[index]}
	<Container
		x={size.x}
		y={size.y - size.height / 2}
		scale={index === meterStep ? rungScale.current : 1}
	>
		<Rectangle
			anchor={0.5}
			width={size.width}
			height={size.height}
			backgroundColor={look.fill}
			borderColor={look.edge}
			borderWidth={2}
		/>
		<Text
			anchor={0.5}
			y={stacked ? -size.height / 2 + 17 : 0}
			text={`×${value}`}
			style={{
				fontFamily: FONT,
				fontSize: stacked ? (value >= 1000 ? 17 : value >= 100 ? 19 : 21) : 24,
				fontWeight: '800',
				fill: look.text,
			}}
		/>
	</Container>
{/snippet}

{#snippet piece(cell: Cell)}
	<Container
		x={cell.x}
		y={cell.y + cell.drop.current}
		scale={{
			x: cell.scale.current * cell.size * cell.flip.current,
			y: cell.scale.current * cell.size,
		}}
		rotation={cell.turn.current}
		alpha={cell.fade.current}
	>
		{#if cell.kind}
			<GreySquare name={cell.kind} prize={cell.value || undefined} />
		{/if}
	</Container>
{/snippet}

{#if show}
	<BoardContainer>
		<Container x={shakeOffset.x} y={shakeOffset.y}>
			<Rectangle width={WIDTH} height={HEIGHT} backgroundColor={GREY.board} />

			<!-- the 15 cells: empty ones turn while a respin runs -->
			{#each cells as cell}
				<Rectangle
					anchor={0.5}
					x={cell.x}
					y={cell.y}
					width={SYMBOL_SIZE - 4}
					height={SYMBOL_SIZE - 4}
					backgroundColor={GREY.cell}
				/>
				{#if spinning && !cell.kind}
					<Rectangle
						anchor={0.5}
						x={cell.x}
						y={cell.y + (sweep.current - 0.5) * (SYMBOL_SIZE - 40)}
						width={SYMBOL_SIZE - 16}
						height={26}
						backgroundColor={GREY.line}
					/>
				{/if}
			{/each}
			{#each cells as cell}
				{@render piece(cell)}
			{/each}

			<!-- the bid meter: every step, the one it stands on drawn last so it sits on top -->
			{#each METER_STEPS as _value, index}
				{#if index !== meterStep}
					{@render step(index)}
				{/if}
			{/each}
			{@render step(meterStep)}

			{#if stacked}
				<Text
					x={2}
					y={stairsTop + 2}
					text={t('BID METER')}
					style={{ fontFamily: FONT, fontSize: 20, fontWeight: '700', fill: GREY.muted }}
				/>
				<Container x={2} y={stairsTop + 30 + rise * 2} scale={readoutScale.current}>
					<Text
						anchor={{ x: 0, y: 0.5 }}
						text={`×${meter}`}
						style={{
							fontFamily: FONT,
							fontSize: (meter >= 1000 ? 76 : 88) * (rise / 22) ** 0.5,
							fontWeight: '800',
							fill: GREY.text,
						}}
					/>
				</Container>
			{:else}
				<Text
					anchor={{ x: 0.5, y: 1 }}
					x={LADDER.x + LADDER.width / 2}
					y={-112}
					text={t('BID METER')}
					style={{ fontFamily: FONT, fontSize: 18, fontWeight: '700', fill: GREY.muted }}
				/>
				<Container x={LADDER.x + LADDER.width / 2} y={-76} scale={readoutScale.current}>
					<Text
						anchor={0.5}
						text={`×${meter}`}
						style={{ fontFamily: FONT, fontSize: 58, fontWeight: '800', fill: GREY.text }}
					/>
				</Container>
			{/if}

			<!-- the hammer's count: respins left, then GOING ONCE, GOING TWICE, SOLD -->
			<Container x={callsLayout.x} y={callsLayout.y}>
				<Text
					x={callsLayout.across ? 4 : 0}
					y={callsLayout.across ? 2 : -84}
					text={t('RESPINS')}
					style={{ fontFamily: FONT, fontSize: 16, fontWeight: '700', fill: GREY.muted }}
				/>
				<Container
					x={callsLayout.across ? callsLayout.width - 34 : 26}
					y={callsLayout.across ? callsLayout.height / 2 : -34}
					scale={respinScale.current}
				>
					<Text
						anchor={0.5}
						text={`${respinsLeft}`}
						style={{
							fontFamily: FONT,
							fontSize: callsLayout.across ? 40 : 56,
							fontWeight: '800',
							fill: GREY.text,
						}}
					/>
				</Container>
				{#each CALLS as call, index}
					{@const on = lit(index)}
					<Container
						x={callsLayout.across ? callsLayout.width * (index + 1.5) : callsLayout.width / 2}
						y={callsLayout.across
							? callsLayout.height / 2
							: index * (callsLayout.height + 6) + callsLayout.height / 2}
						scale={index === latest ? callScale.current : 1}
					>
						<Rectangle
							anchor={0.5}
							width={callsLayout.width - 6}
							height={callsLayout.height}
							backgroundColor={on ? GREY.text : GREY.cell}
							borderColor={on ? GREY.text : GREY.line}
							borderWidth={2}
						/>
						<Text
							anchor={0.5}
							text={t(call)}
							style={{
								fontFamily: FONT,
								fontSize: 18,
								fontWeight: '800',
								fill: on ? GREY.textDark : GREY.muted,
							}}
						/>
					</Container>
				{/each}
			</Container>

			<!-- the lots' total, the meter and what they are worth together -->
			{#if stacked}
				<Container x={WIDTH / 2} y={HEIGHT + 34} scale={totalScale.current}>
					<Text
						anchor={0.5}
						text={`${t('LOTS')} ${times(total)}   ×   ${t('BID')} ×${meter}${doubled ? '   ×   2' : ''}   =   ${atMaxWin ? `${t('MAX WIN')} ` : ''}${times(worth)}`}
						style={{
							fontFamily: FONT,
							fontSize: atMaxWin ? 24 : 28,
							fontWeight: '800',
							fill: GREY.text,
						}}
					/>
				</Container>
				<Text
					anchor={0.5}
					x={WIDTH / 2}
					y={HEIGHT + 78}
					text={caption}
					style={{ fontFamily: FONT, fontSize: 24, fontWeight: '700', fill: GREY.muted }}
				/>
			{:else}
				<Text
					x={-184}
					y={236}
					text={t('LOTS')}
					style={{ fontFamily: FONT, fontSize: 16, fontWeight: '700', fill: GREY.muted }}
				/>
				<Text
					x={-184}
					y={254}
					text={times(total)}
					style={{ fontFamily: FONT, fontSize: 32, fontWeight: '800', fill: GREY.text }}
				/>
				<Text
					x={-184}
					y={302}
					text={`× ${t('BID')} ×${meter}${doubled ? ' × 2' : ''} =`}
					style={{ fontFamily: FONT, fontSize: 16, fontWeight: '700', fill: GREY.muted }}
				/>
				<Container x={-184} y={340} scale={totalScale.current}>
					<Text
						anchor={{ x: 0, y: 0.5 }}
						text={times(worth)}
						style={{
							fontFamily: FONT,
							fontSize: worth >= 10000 ? 28 : 36,
							fontWeight: '800',
							fill: GREY.text,
						}}
					/>
				</Container>
				{#if atMaxWin}
					<Text
						x={-184}
						y={366}
						text={t('MAX WIN')}
						style={{ fontFamily: FONT, fontSize: 20, fontWeight: '800', fill: GREY.text }}
					/>
				{/if}
				<Text
					anchor={{ x: 0.5, y: 0 }}
					x={WIDTH / 2}
					y={HEIGHT + 12}
					text={caption}
					style={{ fontFamily: FONT, fontSize: 24, fontWeight: '700', fill: GREY.muted }}
				/>
			{/if}

			<!-- the fall of the hammer: lots, × the meter, = the total -->
			{#if hammer}
				<Container alpha={hammerAlpha.current}>
					<Rectangle
						anchor={0.5}
						x={WIDTH / 2}
						y={HEIGHT / 2}
						width={WIDTH - 40}
						height={HEIGHT - 36}
						backgroundColor={GREY.textDark}
						backgroundAlpha={0.93}
						borderColor={GREY.text}
						borderWidth={3}
					/>
					<Text
						anchor={0.5}
						x={WIDTH / 2}
						y={50}
						text={hammer.title}
						style={{ fontFamily: FONT, fontSize: 26, fontWeight: '800', fill: GREY.muted }}
					/>
					<Container x={WIDTH / 2} y={100} scale={equationScale.current}>
						<Text
							anchor={0.5}
							text={hammer.equation}
							style={{
								fontFamily: FONT,
								fontSize: hammer.equation.length > 24 ? 32 : 38,
								fontWeight: '800',
								fill: GREY.text,
							}}
						/>
					</Container>
					<Container x={WIDTH / 2} y={152} scale={noteScale.current}>
						<Text
							anchor={0.5}
							text={hammer.note}
							style={{ fontFamily: FONT, fontSize: 30, fontWeight: '800', fill: GREY.text }}
						/>
					</Container>
					<Container x={WIDTH / 2} y={226} scale={resultScale.current}>
						<Text
							anchor={0.5}
							text={hammer.result}
							style={{
								fontFamily: FONT,
								fontSize: hammer.result.length > 10 ? 64 : 80,
								fontWeight: '800',
								fill: GREY.text,
							}}
						/>
					</Container>
					<Text
						anchor={0.5}
						x={WIDTH / 2}
						y={300}
						text={hammer.amount}
						style={{ fontFamily: FONT, fontSize: 28, fontWeight: '700', fill: GREY.muted }}
					/>
				</Container>
			{/if}

			{@render piece(openingGavel)}

			{#each fliers as flier}
				<Container x={flier.x.current} y={flier.y.current}>
					<Rectangle
						anchor={0.5}
						width={64}
						height={38}
						backgroundColor={GREY.text}
						borderColor={GREY.textDark}
						borderWidth={2}
					/>
					<Text
						anchor={0.5}
						text={flier.label}
						style={{ fontFamily: FONT, fontSize: 22, fontWeight: '800', fill: GREY.textDark }}
					/>
				</Container>
			{/each}
		</Container>
	</BoardContainer>
{/if}
