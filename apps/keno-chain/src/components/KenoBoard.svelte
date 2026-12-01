<script lang="ts">
	import { fade } from 'svelte/transition';

	import { stateI18nDerived } from 'state-shared';
	import { i18nKey } from 'utils-shared/i18n';

	import { HIT, NUMBERS, chainMultiplier, chainRung, chains, ladderMultiplier } from '../game/keno';
	import { getContext } from '../game/context';

	type Props = {
		// the player may pick and free numbers (idle, not a replay)
		editable: boolean;
		// the board's measures in the HUD's unit (em): its width, the gap between tiles, a tile's
		// height with the edge under it, and that edge
		width: number;
		gap: number;
		tileHeight: number;
		lip: number;
		// a tile's number, in the unit
		tileFont: number;
		// the unit in screen pixels
		unit: number;
	};

	const props: Props = $props();
	const context = getContext();
	const t = stateI18nDerived.translate;

	const COLUMNS = 8;
	const ROWS = NUMBERS.length / COLUMNS;

	// What a tile shows, with the meanings players know from Stake's Keno: picked by the player (or
	// the book, in a replay) is violet; drawn and picked (a hit) carries a pearl; drawn and not
	// picked (a miss) sinks dark with a red number; or nothing yet. A lucky number (marked for the
	// round, never one of the picks) has a frame in the win colour and, once drawn, a token in it.
	const round = $derived(context.stateGame.round);
	const selected = $derived(round?.selected ?? context.stateGame.picked);
	const drawn = $derived(round?.drawn ?? []);
	const kilau = $derived(round?.kilau ?? []);
	const values = $derived(round?.kilauValues ?? {});
	// the ball that landed last: its tile shows the ball arriving
	const hidden = $derived(context.stateGame.hidden);
	// while the draw runs the numbers not in play step back
	const live = $derived(!!round && !round.done);
	const lastDrawn = $derived(live || round?.done ? drawn[drawn.length - 1] : undefined);
	// a tile's place, so the idle gleam can cross the board as a wave
	const column = (n: number) => (n - 1) % COLUMNS;
	const row = (n: number) => Math.floor((n - 1) / COLUMNS);

	const tileState = (n: number) => {
		const isDrawn = drawn.includes(n);
		const isSelected = selected.includes(n);
		if (kilau.includes(n)) return isDrawn ? 'glow' : 'kilau';
		if (isDrawn) return isSelected ? 'hit' : 'miss';
		return isSelected && !hidden.includes(n) ? 'picked' : 'untouched';
	};

	const LABELS = {
		hit: i18nKey('hit'),
		miss: i18nKey('miss'),
		picked: i18nKey('your number'),
		kilau: i18nKey('lucky number'),
		glow: i18nKey('lucky ball'),
		untouched: '',
	} as const;

	// The links of the chain run in the gaps between the tiles, in straight runs, and never cross
	// a number. Worked out from the board's measures, in the HUD's unit.
	const tileWidth = $derived((props.width - props.gap * (COLUMNS - 1)) / COLUMNS);
	const height = $derived(props.tileHeight * ROWS + props.gap * (ROWS - 1));

	const route = (a: number, b: number) => {
		const w = tileWidth;
		const h = props.tileHeight;
		const g = props.gap;
		const box = (n: number) => {
			const c = (n - 1) % COLUMNS;
			const r = Math.floor((n - 1) / COLUMNS);
			const left = c * (w + g);
			const top = r * (h + g);
			return {
				c,
				r,
				x: left + w / 2,
				y: top + (h - props.lip) / 2,
				left,
				right: left + w,
				top,
				bottom: top + h,
			};
		};
		// the gap under row r, and the gap right of column c
		const gapY = (r: number) => r * (h + g) + h + g / 2;
		const gapX = (c: number) => c * (w + g) + w + g / 2;
		const A = box(a);
		const B = box(b);
		let points: number[][];

		if (A.r === B.r) {
			if (Math.abs(A.c - B.c) === 1) {
				points = [
					[A.c < B.c ? A.right : A.left, A.y],
					[A.c < B.c ? B.left : B.right, A.y],
				];
			} else {
				const under = A.r < ROWS - 1;
				const lane = under ? gapY(A.r) : gapY(A.r - 1);
				const edge = under ? A.bottom : A.top;
				points = [
					[A.x, edge],
					[A.x, lane],
					[B.x, lane],
					[B.x, edge],
				];
			}
		} else {
			const down = B.r > A.r;
			const from = down ? A.bottom : A.top;
			const to = down ? B.top : B.bottom;
			const first = down ? gapY(A.r) : gapY(A.r - 1);
			const last = down ? gapY(B.r - 1) : gapY(B.r);
			if (Math.abs(A.r - B.r) === 1) {
				points = [
					[A.x, from],
					[A.x, first],
					[B.x, first],
					[B.x, to],
				];
			} else {
				const side =
					A.c < B.c
						? gapX(B.c - 1)
						: A.c > B.c
							? gapX(B.c)
							: B.c < COLUMNS - 1
								? gapX(B.c)
								: gapX(B.c - 1);
				points = [
					[A.x, from],
					[A.x, first],
					[side, first],
					[side, last],
					[B.x, last],
					[B.x, to],
				];
			}
		}
		// in screen pixels: the dark bed as one path, and each straight run as a strip of painted
		// chain (a rectangle from its start, turned to point along the run, filled with the links)
		const px = points.map(([x, y]) => [Math.round(x * props.unit), Math.round(y * props.unit)]);
		// The first and last run are the short step from a tile's edge into the gap: shorter than
		// two links, they showed as a cut link on a dark stub (user, 2026-12-01). The chain starts
		// and ends in the gap instead, on a brass eye that sits against the tile.
		const short = LINK.height * 1.8;
		const span = (i: number, j: number) => Math.hypot(px[i][0] - px[j][0], px[i][1] - px[j][1]);
		if (px.length > 2 && span(0, 1) < short) px.shift();
		if (px.length > 2 && span(px.length - 1, px.length - 2) < short) px.pop();
		const runs = px.slice(1).map(([x, y], i) => {
			const [x0, y0] = px[i];
			const length = Math.hypot(x - x0, y - y0);
			// whole links only: the run is stretched a little so no link is cut at its end
			const count = Math.max(1, Math.round(length / LINK.height));
			return {
				x: x0,
				y: y0,
				height: count * LINK.height,
				stretch: length / (count * LINK.height),
				turn: (Math.atan2(-(x - x0), y - y0) * 180) / Math.PI,
			};
		});
		return {
			path: 'M' + px.map(([x, y]) => `${x} ${y}`).join('L'),
			runs,
			ends: [px[0], px[px.length - 1]],
		};
	};
	// A link of the painted chain, across and along, in screen pixels. It is sized from the gap it
	// runs in: a little wider than the gap, at most its full 11 px. The phone's gaps are narrower
	// than the desktop's, so its chain is thinner (user, 2026-12-01), and a pop-out player's thinner
	// still.
	const LINK = $derived.by(() => {
		const width = Math.max(3.5, Math.min(11, props.gap * props.unit * 1.3));
		return { width, height: width * 1.4 };
	});

	// Every pair of hits that was joined in this round keeps its link. The run in play is bright; a
	// link that a miss broke stays where it was, dimmed (user, 2026-11-27: a broken chain does not
	// vanish). Once the draw ends, the chain that set the multiplier turns to the multiplier's
	// colour where it lies: the line is not taken away and drawn again.
	// The hit that raised the streak multiplier says so where it landed: its new value rises from
	// the tile in the win colour (builder's choice, 2026-12-01: the streak was shown only beside
	// the board, away from where the player is looking).
	let raise = $state<{ n: number; value: number; id: number } | null>(null);
	let bestBefore = 0;
	let raises = 0;
	// In a bonus level the multiplier is the carried chain's: the hit that reaches a new rung
	// shows it the same way.
	const bonus = $derived(context.stateGame.bonus);
	$effect(() => {
		const best = bonus ? chainRung(bonus.links) : (round?.best ?? 0);
		const value = bonus ? chainMultiplier(bonus.links) : ladderMultiplier(best);
		if (round && !round.done && best > bestBefore && value > 1) {
			const n = round.drawn[round.drawn.length - 1];
			if (n !== undefined) raise = { n, value, id: ++raises };
		}
		if (!round) raise = null;
		bestBefore = best;
	});

	// a round that won its cost or more: the pearls answer one after another, in the order drawn
	const cheering = $derived(
		!!round?.done && !!context.stateGame.win && context.stateGame.win.ratio >= 1,
	);
	const drawOrder = (n: number) => drawn.indexOf(n);

	const links = $derived.by(() => {
		if (!round) return [];
		if (bonus) {
			// a bonus level's chain never breaks: every hit of the draw joins the one before it,
			// whatever was drawn between them, and the whole chain is the multiplier's
			const hits = round.drawn.filter((_, i) => round.pattern[i] === HIT);
			return hits.slice(1).map((n, i) => ({
				id: `${hits[i]}-${n}`,
				...route(hits[i], n),
				best: true,
				broken: false,
			}));
		}
		const { chain, best } = chains(round.drawn, round.pattern);
		const pairs = (run: number[]) => new Set(run.slice(1).map((n, i) => `${run[i]}-${n}`));
		const live = pairs(chain);
		const gold = round.done ? pairs(best) : new Set<string>();

		const joined: [number, number][] = [];
		round.drawn.forEach((n, i) => {
			const before = chains(round.drawn.slice(0, i), round.pattern).chain;
			const now = chains(round.drawn.slice(0, i + 1), round.pattern).chain;
			if (now.length > before.length && now.length > 1) joined.push([now[now.length - 2], n]);
		});

		return joined.map(([a, b]) => {
			const key = `${a}-${b}`;
			return {
				id: key,
				...route(a, b),
				best: gold.has(key),
				broken: !gold.has(key) && !live.has(key),
			};
		});
	});
</script>

<div
	class="board-wrap"
	style:--board-gap="{props.gap}em"
	style:--tile-h="{props.tileHeight}em"
	style:--lip="{props.lip}em"
	style:--tile-font-units={props.tileFont}
	style:--img-slate="url('./assets/ui/tile-slate.webp')"
	style:--img-shell="url('./assets/ui/tile-shell.webp')"
	style:--img-gold="url('./assets/ui/tile-gold.webp')"
	style:--img-bronze="url('./assets/ui/tile-bronze.webp')"
	style:--img-hollow="url('./assets/ui/tile-hollow.webp')"
>
	<div class="board" class:editable={props.editable} class:live class:cheering data-test="board">
		{#each NUMBERS as n (n)}
			{@const state = tileState(n)}
			<button
				type="button"
				class="tile {state}"
				class:wait={round?.waiting && selected.includes(n) && !drawn.includes(n)}
				class:fresh={n === lastDrawn}
				style:--c={column(n)}
				style:--r={row(n)}
				style:--o={state === 'hit' || state === 'glow' ? drawOrder(n) : 0}
				data-n={n}
				data-state={state}
				aria-pressed={state === 'picked' || state === 'hit'}
				aria-label={LABELS[state] ? `${n}, ${t(LABELS[state])}` : String(n)}
				disabled={!props.editable}
				onclick={() => context.stateGameDerived.toggle(n)}
			>
				<span class="face">
					{#if state === 'hit'}
						<!-- a token leaves in a short fade (a new round, or the numbers changed), never in a cut -->
						<!-- the pearl: three flat tones, a shaded rim low on the right, its body, a patch of light -->
						<svg class="token" viewBox="0 0 40 40" aria-hidden="true" out:fade={{ duration: 110 }}>
							<circle cx="20" cy="20" r="20" fill="url(#pearl-rim)" />
							<circle cx="18.2" cy="18" r="17" fill="url(#pearl-body)" />
							<ellipse
								cx="12.5"
								cy="11"
								rx="5.6"
								ry="3.1"
								transform="rotate(-38 12.5 11)"
								fill="#fff"
								opacity="0.95"
							/>
							<ellipse
								cx="27"
								cy="29.5"
								rx="6"
								ry="2.2"
								transform="rotate(-38 27 29.5)"
								fill="#ffd9ec"
								opacity="0.5"
							/>
						</svg>
					{/if}
					<span class="num">{n}</span>
					{#if (state === 'kilau' || state === 'glow') && values[n]}
						<!-- the multiplier this lucky number carries -->
						<span class="value" data-test="lucky-value">×{values[n]}</span>
					{/if}
					{#if raise?.n === n}
						{#key raise.id}
							<span class="raise" data-test="streak-raise">×{raise.value}</span>
						{/key}
					{/if}
					<!-- no ball drops onto a drawn tile and no ring spreads from it: the tile itself
						answers (user, 2026-12-01) -->
				</span>
			</button>
		{/each}
	</div>
	<!-- the pearl's nacre, drawn once and used by every pearl on the board -->
	<svg class="defs" width="0" height="0" aria-hidden="true">
		<defs>
			<radialGradient id="pearl-body" cx="38%" cy="34%" r="72%">
				<!-- white almost to its edge: a greyer body read as dull on the shell (user, 2026-12-01) -->
				<stop offset="0" stop-color="#ffffff" />
				<stop offset="0.62" stop-color="#ffffff" />
				<stop offset="0.88" stop-color="#f1edf8" />
				<stop offset="1" stop-color="#d9d1ee" />
			</radialGradient>
			<pattern
				id="chain-links"
				patternUnits="userSpaceOnUse"
				x={-LINK.width / 2}
				y="0"
				width={LINK.width}
				height={LINK.height}
			>
				<image
					href="./assets/ui/chain.webp"
					width={LINK.width}
					height={LINK.height}
					preserveAspectRatio="none"
				/>
			</pattern>
			<radialGradient id="pearl-rim" cx="40%" cy="38%" r="70%">
				<stop offset="0.7" stop-color="#ddd5f0" />
				<stop offset="1" stop-color="#a99bd8" />
			</radialGradient>
		</defs>
	</svg>
	<svg
		class="lines"
		viewBox="0 0 {props.width * props.unit} {height * props.unit}"
		aria-hidden="true"
	>
		{#each links as link (link.id)}
			<g class:best={link.best} class:broken={link.broken}>
				<!-- the game's own painted chain (assets/ui/chain.webp), link after link along the
					gaps between the tiles, on a dark bed so it reads over the board -->
				<path class="bed" pathLength="1" d={link.path} style:stroke-width="{LINK.width + 2}px" />
				{#each link.runs as run}
					<rect
						class="links"
						x={-LINK.width / 2}
						y="0"
						width={LINK.width}
						height={run.height}
						transform="translate({run.x} {run.y}) rotate({run.turn}) scale(1 {run.stretch})"
						fill="url(#chain-links)"
					/>
				{/each}
				<!-- the brass eye at each end of the chain, against the tile it is made fast to -->
				{#each link.ends as [x, y]}
					<circle
						class="eye"
						cx={x}
						cy={y}
						r={LINK.width * 0.42}
						stroke-width={LINK.width * 0.26}
					/>
				{/each}
			</g>
		{/each}
	</svg>
</div>

<style lang="scss">
	.board-wrap {
		position: relative;
	}

	/* 8 × 5 flat tiles with soft corners, each with a hard edge under it that follows its shape */
	.board {
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: var(--board-gap);
	}

	.tile {
		position: relative;
		height: calc(var(--tile-h) / var(--tile-font-units));
		min-width: 0;
		padding: 0;
		border: none;
		border-radius: var(--rad);
		background-color: var(--tile-lip);
		color: inherit;
		font-family: inherit;
		font-size: calc(var(--tile-font-units) * 1em);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		cursor: default;
		-webkit-tap-highlight-color: transparent;

		&:focus-visible {
			outline: 2px solid var(--text);
			outline-offset: 2px;
		}
	}

	/* the lengths inside a tile are the board's, not the tile's own em */
	.face {
		position: absolute;
		inset: 0 0 calc(var(--lip) / var(--tile-font-units)) 0;
		display: grid;
		place-items: center;
		border-radius: var(--rad);
		/* a slab of wet slate from the sea floor: lighter where the light from the surface falls on
		   its top, a thin bright edge there, shade gathering at its foot */
		background-color: var(--tile);
		background-image: linear-gradient(
			180deg,
			rgba(120, 178, 226, 0.34) 0%,
			rgba(120, 178, 226, 0.08) 42%,
			rgba(3, 16, 34, 0.22) 100%
		);
		box-shadow:
			inset 0 0.06em 0 var(--tile-edge, rgba(190, 226, 255, 0.5)),
			inset 0 -0.3em 0.5em rgba(3, 16, 34, 0.28);
		color: var(--text);
		text-shadow: 0 0.05em 0 rgba(2, 12, 26, 0.55);
		/* a tile sinks, rises and takes a press in one short eased move, never in a jump */
		transition:
			background-color 0.12s,
			color 0.12s,
			inset 0.12s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.num {
		position: relative;
		z-index: 2;
	}

	.editable .tile {
		cursor: pointer;

		@media (hover: hover) {
			&.untouched:hover .face {
				background-color: var(--tile-hover);
				filter: brightness(1.12);
			}
		}

		&:active .face {
			inset: calc(var(--lip) / var(--tile-font-units) / 2) 0;
		}
	}

	.live .tile.untouched .face {
		color: var(--faint);
	}

	.tile.picked,
	.tile.hit {
		background-color: var(--pick-lip);
	}

	/* picked: the inside of a shell, violet mother-of-pearl */
	.tile.picked .face {
		background-color: var(--pick);
		background-image: linear-gradient(
			180deg,
			rgba(255, 255, 255, 0.42) 0%,
			rgba(255, 255, 255, 0.08) 45%,
			rgba(60, 36, 170, 0.3) 100%
		);
		box-shadow:
			inset 0 0.06em 0 rgba(255, 255, 255, 0.75),
			inset 0 -0.3em 0.5em rgba(70, 44, 180, 0.35);
		color: var(--pick-ink);
		text-shadow: 0 0.05em 0 rgba(255, 255, 255, 0.35);
	}

	/* drawn, not picked: the tile sinks, its face turns flat dark and its number red */
	.tile.miss {
		/* the darker strip over the face is the edge it sank under */
		background-color: var(--sunk-edge);

		.face {
			inset: calc(var(--lip) / var(--tile-font-units)) 0 0 0;
			background-color: var(--sunk);
			background-image: none;
			/* a hollow: dark under its upper rim, a faint line of light on the lower one */
			box-shadow:
				inset 0 0.28em 0.45em rgba(0, 0, 0, 0.85),
				inset 0 -0.05em 0 rgba(120, 170, 220, 0.18);
			color: var(--miss);
			text-shadow: 0 0 0.5em rgba(255, 93, 98, 0.45);
		}
	}

	/* drawn and picked: a pearl lands on the tile (user, 2026-11-30: a pearl, not the green stone;
	   drawn flat in SVG like the rest of the board, not painted), and brightens once as it settles. The number stands on it in dark ink. */
	.tile.hit {
		/* the shell holds its pearl: a darker bed under it */
		.face {
			background-color: var(--pick-hit);
			background-image: radial-gradient(
				circle at 50% 55%,
				rgba(30, 14, 110, 0.55),
				transparent 70%
			);
			box-shadow:
				inset 0 0.06em 0 rgba(255, 255, 255, 0.5),
				inset 0 -0.3em 0.5em rgba(50, 30, 150, 0.4);
			text-shadow: none;
		}

		.num {
			color: var(--pick-ink);
			font-size: 0.9em;
			font-weight: 700;
		}
	}

	.token {
		position: absolute;
		z-index: 1;
		left: 50%;
		top: 50%;
		/* as large as fits this box, and always round: on a tall tile the tile's width sets its size */
		width: 94%;
		height: 92%;
		translate: -50% -50%;
		/* it lies on the shell: a soft shade under it */
		filter: drop-shadow(0 0.08em 0.1em rgba(20, 8, 80, 0.55))
			drop-shadow(0 0 0.22em rgba(255, 255, 255, 0.55));
		/* it grows in and settles in one move: the curve itself carries it a little past its size
		   and back, so there is no pose it stops in on the way */
		animation:
			token-in 0.28s cubic-bezier(0.3, 1.45, 0.55, 1) both,
			token-show 0.1s linear both,
			token-lustre 0.6s 0.2s cubic-bezier(0.4, 0, 0.3, 1) both;
	}

	/* Once it has landed its light swells around it and falls back: nothing leaves the pearl. The
	   pearl itself is not brightened: it is already near white, and a brighter moment burnt its
	   shading out to a flat white disc before it settled (user, 2026-12-01). */
	@keyframes token-lustre {
		40% {
			filter: drop-shadow(0 0.08em 0.1em rgba(20, 8, 80, 0.55))
				drop-shadow(0 0 0.4em rgba(255, 255, 255, 0.85));
		}
	}

	@keyframes token-in {
		from {
			scale: 0.6;
		}
	}

	@keyframes token-show {
		from {
			opacity: 0;
		}
	}

	/* a lucky number: not one of the picks; if it is drawn the win is multiplied by its value */
	.tile.kilau {
		background-color: var(--gold-dim);
		/* over before the first ball (KILAU_MARK, 180 ms), which may be this very number */
		animation: kilau-in 0.17s cubic-bezier(0.2, 0.8, 0.2, 1) both;

		/* a plate of dark bronze in a brass frame */
		.face {
			background-color: var(--gold-ground);
			background-image: linear-gradient(180deg, rgba(255, 201, 60, 0.2), transparent 60%);
			box-shadow:
				inset 0 0 0 2px var(--gold),
				inset 0 0 0.6em rgba(255, 201, 60, 0.25);
			color: var(--gold);
		}
	}

	/* the multiplier a lucky number carries: a gold plate along the tile's foot */
	.value {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		bottom: 0;
		/* along the face's rounded foot */
		border-radius: 0 0 var(--rad) var(--rad);
		background-color: var(--gold);
		color: var(--gold-ink);
		font-size: 0.62em;
		font-weight: 700;
		line-height: 1.4;
		letter-spacing: 0.04em;
		text-align: center;
		/* the tile's number has a dark edge under it; on this plate the same edge under dark
		   letters smeared them into a blot (user, 2026-12-01) */
		text-shadow: none;
	}

	.tile.kilau .num,
	.tile.glow .num {
		translate: 0 -22%;
	}

	/* drawn: the whole tile turns to the win colour, and its plate to the dark of the win's ink */
	.tile.glow .value {
		background-color: var(--gold-ink);
		color: var(--gold);
	}

	/* what a drawn number does to its tile, at once: a hit hops, a miss is knocked down, a lucky
	   ball turns its plate over */
	.tile.fresh.hit {
		animation: tile-hit 0.36s cubic-bezier(0.3, 1.6, 0.5, 1) both;
		z-index: 3;
	}

	.tile.fresh.miss {
		animation: tile-miss 0.3s cubic-bezier(0.3, 0, 0.3, 1) both;
	}

	.tile.fresh.glow {
		animation: tile-lucky 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) both;
		z-index: 3;
	}

	@keyframes tile-hit {
		0% {
			transform: scale(0.9);
		}
		55% {
			transform: scale(1.14);
		}
	}

	@keyframes tile-miss {
		40% {
			transform: translateY(7%) scale(0.95);
		}
	}

	@keyframes tile-lucky {
		0% {
			transform: perspective(20em) rotateX(-85deg) scale(1.1);
		}
		70% {
			transform: perspective(20em) rotateX(8deg) scale(1.12);
		}
	}

	/* between rounds the picked numbers are not still: light crosses them in a slow wave */
	.board:not(.live) .tile.picked .face::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		/* only where the painted tile is: its picture is the mask */
		mask: var(--img-shell) center / 100% 100% no-repeat;
		background: linear-gradient(
			105deg,
			transparent 30%,
			rgba(255, 255, 255, 0.5) 50%,
			transparent 70%
		);
		background-size: 300% 100%;
		animation: gleam 3.2s calc((var(--c) + var(--r)) * 0.12s) linear infinite;
	}

	@keyframes gleam {
		from {
			background-position: 150% 0;
		}
		45%,
		to {
			background-position: -50% 0;
		}
	}

	/* the streak multiplier just rose on this hit: its value lifts off the tile and fades */
	.raise {
		position: absolute;
		z-index: 6;
		left: 50%;
		top: 0;
		padding: 0 0.35em;
		border-radius: var(--rad-s);
		background-color: var(--gold);
		box-shadow: 0 0.12em 0 var(--gold-edge);
		color: var(--gold-ink);
		font-size: 0.72em;
		font-weight: 800;
		line-height: 1.5;
		text-shadow: none;
		white-space: nowrap;
		pointer-events: none;
		transform: translate(-50%, -60%);
		animation: raise 0.95s cubic-bezier(0.2, 0.8, 0.3, 1) both;
	}

	@keyframes raise {
		0% {
			transform: translate(-50%, 40%) scale(0.5);
			opacity: 0;
		}
		18% {
			transform: translate(-50%, -60%) scale(1.25);
			opacity: 1;
		}
		30%,
		70% {
			transform: translate(-50%, -60%) scale(1);
			opacity: 1;
		}
		100% {
			transform: translate(-50%, -150%) scale(0.9);
			opacity: 0;
		}
	}

	/* the round won: its pearls and lucky balls hop one after another, in the order they were
	   drawn, and keep answering in a slow wave while the win stands */
	.cheering .tile.hit .token,
	.cheering .tile.glow .face {
		animation: cheer 1.8s calc(0.25s + var(--o) * 0.09s) cubic-bezier(0.3, 0, 0.3, 1) infinite;
	}

	@keyframes cheer {
		0%,
		30%,
		100% {
			transform: none;
		}
		10% {
			transform: translateY(-14%) scale(1.12);
		}
		20% {
			transform: translateY(0) scale(0.97);
		}
	}

	/* a lucky number waiting to be drawn breathes */
	.tile.kilau .face {
		animation: lucky-wait 1.1s ease-in-out infinite alternate;
	}

	@keyframes lucky-wait {
		to {
			background-color: #4a3a0c;
		}
	}

	.tile.glow {
		background-color: var(--gold-lip);

		.face {
			background-color: var(--gold);
			background-image: linear-gradient(
				180deg,
				rgba(255, 255, 255, 0.55) 0%,
				rgba(255, 255, 255, 0.05) 45%,
				rgba(160, 96, 0, 0.35) 100%
			);
			box-shadow:
				inset 0 0.06em 0 rgba(255, 255, 255, 0.85),
				inset 0 -0.3em 0.5em rgba(150, 90, 0, 0.35),
				0 0 1.1em rgba(255, 201, 60, 0.55);
			text-shadow: 0 0.05em 0 rgba(255, 255, 255, 0.4);
			animation: glow-in 0.3s cubic-bezier(0.3, 1.45, 0.55, 1) both;
		}

		.num {
			color: var(--gold-ink);
			font-weight: 700;
		}
	}

	@keyframes glow-in {
		from {
			scale: 0.7;
		}
	}

	@keyframes kilau-in {
		from {
			transform: translateY(-4px);
			opacity: 0.4;
		}
	}

	/* the last ball's held beat (LAST_BALL_WAIT, 520 ms): the open numbers swell once and are back
	   at rest when the ball lands */
	.tile.wait .face {
		animation: wait 0.26s ease-in-out 2 alternate;
	}

	@keyframes wait {
		to {
			background-color: var(--pick-wait);
		}
	}

	.defs {
		position: absolute;
	}

	.lines {
		position: absolute;
		inset: 0;
		z-index: 4;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;

		path {
			fill: none;
			stroke-linecap: round;
			stroke-linejoin: round;
		}

		.bed {
			stroke: rgba(2, 12, 26, 0.8);
			stroke-width: 13px;
			stroke-dasharray: 1;
			animation: draw 0.22s ease-out both;
		}

		/* the links come in right behind their bed */
		.links,
		.eye {
			animation: links-in 0.25s 0.1s ease-out both;
		}

		.eye {
			fill: #140c02;
			stroke: #c9963a;
		}

		g {
			transition:
				opacity 0.25s ease-out,
				filter 0.25s ease-out;
		}

		/* a miss broke it: it stays where it lay, dull */
		g.broken {
			opacity: 0.5;
			filter: grayscale(0.8) brightness(0.8);
		}

		/* the run that set the multiplier: lit gold */
		g.best {
			filter: brightness(1.35) saturate(1.3) drop-shadow(0 0 5px rgba(255, 201, 60, 0.85));
		}
	}

	@keyframes links-in {
		from {
			opacity: 0;
		}
	}

	@keyframes gaps-in {
		from {
			opacity: 0;
		}
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.token,
		.tile.kilau,
		.lines path {
			animation-duration: 0.01s;
		}

		.tile.fresh,
		.links,
		.bed {
			animation: none;
		}

		.raise,
		.board .tile.picked .face::after {
			display: none;
			animation: none;
		}

		.tile.kilau .face,
		.cheering .tile.hit .token,
		.cheering .tile.glow .face {
			animation: none;
		}

		.tile.wait .face {
			animation: none;
		}
	}

	/* at rest the board is not still: light from the surface crosses every open tile in a slow
	   wave, corner to corner (blind review 5: the board alone measured under 1) */
	.board:not(.live) .tile.untouched .face::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			105deg,
			transparent 32%,
			rgba(170, 225, 255, 0.4) 50%,
			transparent 68%
		);
		background-size: 300% 100%;
		mask: var(--img-slate) center / 100% 100% no-repeat;
		animation: gleam 4.2s calc((var(--c) + var(--r) * 1.4) * 0.16s) linear infinite;
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.board .tile.untouched .face::after {
			display: none;
		}
	}

	/* ---- Painted tiles (2026-12-01) ----------------------------------------------------------
	   Three blind reviews read the board as code-drawn blocks on a painted scene. The tiles are
	   now pictures in the scene's own hand (static/assets/ui/tile-*.webp, masters in
	   output/kilara-keno/ui-v1): sea slate for an open number, violet mother-of-pearl for a picked
	   one, a hollow for a miss, bronze in a brass rim for a lucky number, brass-gold for a lucky
	   ball. Each picture carries its own thick lower edge, so the drawn edge under a tile is gone
	   and the face fills the tile. The colours keep their meanings. A bonus mode recolours the
	   open tiles through --tile-filter. */
	.tile,
	.tile.picked,
	.tile.hit,
	.tile.miss,
	.tile.kilau,
	.tile.glow {
		background: none;
	}

	.tile .face,
	.tile.miss .face {
		inset: 0;
		border-radius: calc(var(--rad) * 1.2);
		background: var(--img-slate) center / 100% 100% no-repeat;
		box-shadow: none;
		filter: var(--tile-filter, none);
	}

	.tile .num {
		/* on the tile's upper face, over its thick lower edge */
		translate: 0 -6%;
	}

	.tile.picked .face,
	.tile.hit .face {
		background: var(--img-shell) center / 100% 100% no-repeat;
		filter: none;
	}

	.tile.hit .face {
		/* the bed the pearl lies in */
		background:
			radial-gradient(circle at 50% 46%, rgba(40, 20, 120, 0.5), transparent 62%),
			var(--img-shell) center / 100% 100% no-repeat;
	}

	.tile.hit .token {
		top: 46%;
		height: 84%;
	}

	.tile.hit .num {
		translate: 0 -8%;
	}

	.tile.miss .face {
		background: var(--img-hollow) center / 100% 100% no-repeat;
		filter: none;
		text-shadow: 0 0 0.5em rgba(255, 93, 98, 0.55);
	}

	.tile.miss .num {
		translate: 0 0;
	}

	.tile.kilau .face {
		background: var(--img-bronze) center / 100% 100% no-repeat;
		box-shadow: none;
		filter: none;
		color: var(--gold);
		text-shadow: 0 0.05em 0 rgba(20, 10, 0, 0.8);
	}

	.tile.glow .face {
		background: var(--img-gold) center / 100% 100% no-repeat;
		/* the glow follows the painted slab's own outline. A box shadow glows around the face's
		   rectangle only, so the picture's clear margin inside it stayed dark and read as a dark
		   box with holes at its corners (user, 2026-12-01). */
		box-shadow: none;
		filter: drop-shadow(0 0 0.28em rgba(255, 201, 60, 0.75));
	}

	.tile.picked .face,
	.tile.hit .face {
		box-shadow: none;
	}

	/* waiting and drawn, a lucky tile is the same tile in another colour: the same number, weight
	   and plate. The drawn number used to be bolder and its plate swelled in, which read as a
	   plate of another size (user, 2026-12-01). */
	.tile.kilau .num,
	.tile.glow .num {
		font-size: 0.8em;
		font-weight: 700;
		translate: 0 -42%;
	}

	/* the lucky value: a small plate on the tile's lower half, inside its rim */
	.value {
		left: 20%;
		right: 20%;
		bottom: 15%;
		border-radius: var(--rad-s);
		font-size: 0.5em;
		line-height: 1.4;
	}

	.editable .tile:active .face {
		inset: 0;
		transform: translateY(4%) scale(0.97);
	}

	.editable .tile.untouched:hover .face {
		filter: var(--tile-filter, none) brightness(1.2);
	}

	.live .tile.untouched .face {
		filter: var(--tile-filter, none) brightness(0.72) saturate(0.8);
	}

	/* the waiting lucky number breathes by its light, not by a flat colour */
	.tile.kilau .face {
		animation: lucky-wait-light 1.1s ease-in-out infinite alternate;
	}

	@keyframes lucky-wait-light {
		to {
			filter: brightness(1.35);
		}
	}

	.tile.wait .face {
		animation: wait-light 0.26s ease-in-out 2 alternate;
	}

	@keyframes wait-light {
		to {
			filter: brightness(1.25);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tile.kilau .face,
		.tile.wait .face {
			animation: none;
		}
	}
</style>
