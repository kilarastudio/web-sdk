<script lang="ts">
	import { getContext } from '../game/context';

	// The game's world, drawn in SVG behind everything: the deep sea the chain hauls from. Light
	// falls from the surface in slow shafts, the water carries bubbles and drifting specks, kelp
	// sways on the rocks, a school of fish and a ray pass far off, and a lantern fish keeps the
	// player company. It is always in motion, also between rounds. A win sends a surge of bubbles
	// up the screen and lets more light in; the larger the win, the more of both.
	// Flat shapes in two or three tones, no outlines, no gradients inside a shape.
	const context = getContext();
	const win = $derived(context.stateGame.win);
	const round = $derived(context.stateGame.round);
	// 0 none, 1 the round paid its cost, 2 three times, 3 ten times or more
	const surge = $derived(
		!win || !round?.done ? 0 : win.ratio >= 10 ? 3 : win.ratio >= 3 ? 2 : win.ratio >= 1 ? 1 : 0,
	);
	// the best streak level lights the water a little more with every step
	const lift = $derived(Math.min(round?.best ?? 0, 7));

	// a fixed scatter (no randomness at run time: the scene is the same on every load)
	const spread = (count: number, seed: number) =>
		Array.from({ length: count }, (_, i) => {
			const a = Math.sin((i + 1) * 12.9898 * seed) * 43758.5453;
			const b = Math.sin((i + 1) * 78.233 * seed) * 12543.137;
			return { x: a - Math.floor(a), y: b - Math.floor(b), i };
		});
	const BUBBLES = spread(26, 1.37);
	const SPECKS = spread(46, 2.11);
	const SURGE = spread(44, 3.71);
	const SCHOOL = spread(11, 5.3);
</script>

<div
	class="scene"
	class:surge-1={surge === 1}
	class:surge-2={surge === 2}
	class:surge-3={surge === 3}
	style:--lift={lift}
	aria-hidden="true"
>
	<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
		<defs>
			<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#125a80" />
				<stop offset="0.28" stop-color="#0c3a5e" />
				<stop offset="0.66" stop-color="#08203c" />
				<stop offset="1" stop-color="#040b19" />
			</linearGradient>
			<linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#9fe6ff" stop-opacity="0.34" />
				<stop offset="0.7" stop-color="#7fd4ff" stop-opacity="0.07" />
				<stop offset="1" stop-color="#7fd4ff" stop-opacity="0" />
			</linearGradient>
			<radialGradient id="lure" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#ffe9a8" stop-opacity="0.75" />
				<stop offset="1" stop-color="#ffc93c" stop-opacity="0" />
			</radialGradient>
		</defs>

		<rect width="1600" height="900" fill="url(#sea)" />

		<!-- light from the surface: wide shafts that lean and breathe, each at its own pace -->
		<g class="shafts">
			<path class="s1" d="M120-40h220L190 940H-90z" fill="url(#shaft)" />
			<path class="s2" d="M470-40h150L560 940H330z" fill="url(#shaft)" />
			<path class="s3" d="M760-40h260L900 940H600z" fill="url(#shaft)" />
			<path class="s4" d="M1130-40h130l-20 980H1000z" fill="url(#shaft)" />
			<path class="s5" d="M1370-40h240l-70 980h-330z" fill="url(#shaft)" />
		</g>

		<!-- the surface, seen from below: two bands of ripples sliding against each other -->
		<g class="surface">
			<path
				class="w1"
				d="M-400 0h2400v34c-100 22-200 22-300 0s-200-22-300 0-200 22-300 0-200-22-300 0-200 22-300 0-200-22-300 0-200 22-300 0-200-22-300 0z"
				fill="#3aa6d0"
				opacity="0.5"
			/>
			<path
				class="w2"
				d="M-400 0h2400v18c-80 18-160 18-240 0s-160-18-240 0-160 18-240 0-160-18-240 0-160 18-240 0-160-18-240 0-160 18-240 0-160-18-240 0-160 18-240 0-160-18-240 0z"
				fill="#7fd4ff"
				opacity="0.45"
			/>
		</g>

		<!-- far off: a ray gliding, and a school of small fish crossing the other way -->
		<g class="ray">
			<path
				d="M0 0c26-22 70-30 104-12 20-14 44-16 62-6-16 4-28 12-36 22 14 22 6 44-4 58-8-22-22-36-40-42-30 16-64 10-86-20z"
				fill="#0a3152"
			/>
			<path d="M-2 2c-22 4-44 16-58 34 22-6 42-14 58-34z" fill="#0a3152" />
		</g>
		<g class="school">
			{#each SCHOOL as fish (fish.i)}
				<path
					transform="translate({fish.x * 190} {fish.y * 110}) scale({0.7 + fish.y * 0.5})"
					d="M0 0c8-7 20-7 28 0-8 7-20 7-28 0zm-9-6 9 6-9 6z"
					fill="#1a5a80"
				/>
			{/each}
		</g>

		<!-- specks carried by the current -->
		<g class="specks">
			{#each SPECKS as speck (speck.i)}
				<circle
					cx={speck.x * 1600}
					cy={speck.y * 900}
					r={1.2 + (speck.i % 3) * 0.7}
					style:--d="{14 + (speck.i % 7) * 3}s"
					style:--o="{-speck.x * 20}s"
				/>
			{/each}
		</g>

		<!-- the far ridge -->
		<path
			d="M0 760c80-50 150-64 230-40 60-56 150-70 220-30 70-64 190-70 270-10 80-40 170-34 240 14 90-70 200-70 290-6 80-44 180-40 350 30v182H0z"
			fill="#06182c"
		/>

		<!-- kelp on the ridge, each frond swaying from its foot -->
		<g class="kelp">
			{#each [[70, 880, 1, 0], [118, 890, 0.8, 1], [1480, 880, 1.1, 2], [1530, 892, 0.75, 3], [1425, 894, 0.6, 4]] as [x, y, k, i] (i)}
				<g transform="translate({x} {y}) scale({k})">
					<g class="frond" style:--o="{-i * 1.3}s">
						<path
							d="M0 0c-26-60 22-110-6-170s24-110 2-170c34 54-6 110 20 170S-4 116 14 0z"
							fill="#0d4a4a"
						/>
						<path
							d="M4-30c26-14 44-40 46-70-22 10-40 34-46 70zm-6-110c-28-10-46-36-50-66 24 8 42 30 50 66zm8-110c22-12 38-34 40-60-20 8-34 28-40 60z"
							fill="#11635c"
						/>
					</g>
				</g>
			{/each}
		</g>

		<!-- the near rocks, left and right, with coral on them -->
		<path
			d="M0 900V790c50-26 96-22 130 8 40-24 84-18 110 16 30-10 60 0 76 24 24 6 40 26 44 62z"
			fill="#030a16"
		/>
		<path
			d="M1600 900V770c-56-30-108-24-144 12-44-22-90-12-116 24-32-8-64 6-78 32-22 8-36 30-38 62z"
			fill="#030a16"
		/>
		<g fill="#1d3f66">
			<path d="M196 838c-4-30 6-50 22-62-2 22 2 38 12 50 4-18 14-30 28-36-6 20-4 36 4 50z" />
			<path d="M1348 842c4-34-8-56-26-70 2 26-2 44-14 56-4-20-16-34-30-40 6 22 4 40-4 54z" />
		</g>
		<!-- light catches the tops of the rocks -->
		<path
			d="M0 790c50-26 96-22 130 8-40-10-84-8-130 12zm240 24c30-10 60 0 76 24-24-8-50-8-78-2zM1600 770c-56-30-108-24-144 12 50-10 96-8 144 10zm-260 36c-32-8-64 6-78 32 26-10 52-12 80-10z"
			fill="#0b2440"
		/>
		<!-- an old anchor, half sunk in the far ridge, its chain run out along the floor -->
		<g class="anchor" transform="translate(1180 742) rotate(-18)">
			<path
				d="M-6-92h12v70h22v12H6v74c22-4 38-20 44-44l-12-2 22-22 12 30-12-2c-8 36-36 58-68 58s-60-22-68-58l-12 2 12-30 22 22-12 2c6 24 22 40 44 44v-74h-22v-12h22z"
				fill="#0e3050"
			/>
			<circle cx="0" cy="-104" r="13" fill="none" stroke="#0e3050" stroke-width="7" />
		</g>
		<path
			d="M1010 800q40-22 80-6t80-8"
			fill="none"
			stroke="#0e3050"
			stroke-width="7"
			stroke-dasharray="14 9"
			stroke-linecap="round"
		/>
		<!-- fan corals: two tones, swaying a little with the kelp -->
		<g class="fans">
			<g transform="translate(330 870)">
				<g class="frond" style:--o="-2s">
					<path
						d="M0 0c-30-20-44-52-40-86 14 14 22 30 26 48 0-26 6-46 18-62 10 18 14 38 12 60 8-16 18-28 32-34-2 32-18 58-48 74z"
						fill="#b5466b"
					/>
					<path d="M0 0c-10-22-12-44-4-66 8 22 10 44 4 66z" fill="#d76a8c" />
				</g>
			</g>
			<g transform="translate(1290 876) scale(0.8)">
				<g class="frond" style:--o="-3.5s">
					<path
						d="M0 0c-30-20-44-52-40-86 14 14 22 30 26 48 0-26 6-46 18-62 10 18 14 38 12 60 8-16 18-28 32-34-2 32-18 58-48 74z"
						fill="#c2622f"
					/>
					<path d="M0 0c-10-22-12-44-4-66 8 22 10 44 4 66z" fill="#e58a4a" />
				</g>
			</g>
		</g>
		<g fill="#2a5a8c">
			<circle cx="60" cy="812" r="16" />
			<circle cx="88" cy="800" r="11" />
			<circle cx="1552" cy="792" r="18" />
			<circle cx="1522" cy="806" r="10" />
		</g>

		<!-- the lantern fish: it hangs in the water near the rocks, bobbing, its lure alight -->
		<g class="lantern">
			<g class="bob">
				<circle class="halo" cx="-74" cy="-58" r="46" fill="url(#lure)" />
				<path
					d="M-22-34c-10-22-30-34-50-26"
					fill="none"
					stroke="#2c5f8f"
					stroke-width="5"
					stroke-linecap="round"
				/>
				<circle cx="-74" cy="-58" r="9" fill="#ffd96b" />
				<path class="tail" d="M58 0l46-34c6 22 6 46 0 68z" fill="#1f4a78" />
				<path d="M-60 6c0-40 30-64 66-64s64 26 64 58-28 62-64 62-66-18-66-56z" fill="#285d92" />
				<path
					d="M-58 14c6 30 30 48 64 48 30 0 54-18 62-44-22 14-44 20-70 18-22-2-40-8-56-22z"
					fill="#1f4a78"
				/>
				<path class="fin" d="M10 10c16 4 28 16 30 34-18-2-30-14-30-34z" fill="#3a78b4" />
				<circle cx="-22" cy="-12" r="15" fill="#f3f5fb" />
				<circle class="pupil" cx="-25" cy="-12" r="8" fill="#06182c" />
				<path
					d="M-58 22c10 8 22 10 34 6"
					fill="none"
					stroke="#0e2d50"
					stroke-width="5"
					stroke-linecap="round"
				/>
			</g>
		</g>

		<!-- bubbles: always a few on their way up -->
		<g class="bubbles">
			{#each BUBBLES as bubble (bubble.i)}
				<circle
					cx={bubble.x * 1600}
					cy="930"
					r={3 + (bubble.i % 5) * 2.2}
					style:--d="{9 + (bubble.i % 6) * 2.4}s"
					style:--o="{-bubble.y * 22}s"
					style:--sway="{(bubble.i % 2 ? 1 : -1) * (14 + (bubble.i % 4) * 8)}px"
				/>
			{/each}
		</g>

		<!-- a win: a surge of bubbles from the deep -->
		{#if surge}
			{#key win}
				<g class="surge">
					{#each SURGE.slice(0, surge === 1 ? 16 : surge === 2 ? 30 : 44) as bubble (bubble.i)}
						<circle
							cx={bubble.x * 1600}
							cy="940"
							r={5 + (bubble.i % 6) * 3}
							style:--d="{1.5 + bubble.y * 1.6}s"
							style:--o="{(bubble.i % 9) * 0.07}s"
						/>
					{/each}
				</g>
			{/key}
		{/if}
	</svg>
	<div class="glow"></div>
</div>

<style lang="scss">
	.scene {
		position: fixed;
		inset: 0;
		overflow: hidden;
		background-color: #06182c;
		pointer-events: none;
	}

	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.shafts path {
		transform-box: fill-box;
		transform-origin: 50% 0;
		mix-blend-mode: screen;
	}

	.s1 {
		animation:
			lean 7s ease-in-out infinite alternate,
			breathe 4.6s ease-in-out infinite alternate;
	}

	.s2 {
		animation:
			lean 9s -3s ease-in-out infinite alternate-reverse,
			breathe 5.8s -1s ease-in-out infinite alternate;
	}

	.s3 {
		animation:
			lean 8s -5s ease-in-out infinite alternate,
			breathe 3.9s -2s ease-in-out infinite alternate;
	}

	.s4 {
		animation:
			lean 10s -2s ease-in-out infinite alternate-reverse,
			breathe 5.2s -3s ease-in-out infinite alternate;
	}

	.s5 {
		animation:
			lean 7.5s -6s ease-in-out infinite alternate,
			breathe 4.2s -1.5s ease-in-out infinite alternate;
	}

	@keyframes lean {
		from {
			transform: translateX(-70px) skewX(-7deg);
		}
		to {
			transform: translateX(70px) skewX(7deg);
		}
	}

	@keyframes breathe {
		from {
			opacity: 0.35;
		}
		to {
			opacity: 1;
		}
	}

	.w1 {
		animation: slide 11s linear infinite;
	}

	.w2 {
		animation: slide 7s linear infinite reverse;
	}

	@keyframes slide {
		to {
			transform: translateX(600px);
		}
	}

	.ray {
		animation: glide 64s -20s linear infinite;
	}

	@keyframes glide {
		from {
			transform: translate(1700px, 300px);
		}
		to {
			transform: translate(-300px, 190px);
		}
	}

	.school {
		animation: cross 46s -8s linear infinite;
	}

	@keyframes cross {
		from {
			transform: translate(-260px, 420px);
		}
		to {
			transform: translate(1700px, 330px);
		}
	}

	.specks circle {
		fill: #bfe9ff;
		opacity: 0.32;
		animation: drift var(--d) var(--o) linear infinite;
	}

	@keyframes drift {
		from {
			transform: translate(-90px, 30px);
		}
		to {
			transform: translate(90px, -30px);
		}
	}

	.frond {
		transform-origin: 0 0;
		animation: sway 5.4s var(--o) ease-in-out infinite alternate;
	}

	@keyframes sway {
		from {
			transform: rotate(-7deg) skewX(-5deg);
		}
		to {
			transform: rotate(7deg) skewX(5deg);
		}
	}

	/* low between the rocks, under the controls, where nothing covers it */
	.lantern {
		transform: translate(430px, 838px) scale(0.5);
	}

	.bob {
		animation: bob 5.2s ease-in-out infinite alternate;
	}

	@keyframes bob {
		from {
			transform: translate(-10px, -12px) rotate(-3deg);
		}
		to {
			transform: translate(12px, 14px) rotate(3deg);
		}
	}

	.halo {
		transform-box: fill-box;
		transform-origin: center;
		animation: halo 2.4s ease-in-out infinite alternate;
	}

	@keyframes halo {
		from {
			transform: scale(0.8);
			opacity: 0.6;
		}
		to {
			transform: scale(1.25);
			opacity: 1;
		}
	}

	.tail {
		transform-box: fill-box;
		transform-origin: 0 50%;
		animation: wag 1.1s ease-in-out infinite alternate;
	}

	.fin {
		transform-box: fill-box;
		transform-origin: 0 0;
		animation: wag 0.8s ease-in-out infinite alternate;
	}

	@keyframes wag {
		from {
			transform: rotate(-14deg);
		}
		to {
			transform: rotate(14deg);
		}
	}

	/* it looks around: mostly ahead, now and then up at the board */
	.pupil {
		animation: look 9s ease-in-out infinite;
	}

	@keyframes look {
		0%,
		58%,
		100% {
			transform: translate(0, 0);
		}
		64%,
		88% {
			transform: translate(7px, -5px);
		}
	}

	.bubbles circle {
		fill: none;
		stroke: #9fe6ff;
		stroke-width: 2;
		opacity: 0.5;
		animation: rise var(--d) var(--o) linear infinite;
	}

	@keyframes rise {
		0% {
			transform: translate(0, 0);
		}
		50% {
			transform: translate(var(--sway), -500px);
		}
		100% {
			transform: translate(0, -1000px);
		}
	}

	.surge circle {
		fill: rgba(159, 230, 255, 0.18);
		stroke: #c9f2ff;
		stroke-width: 2.5;
		animation: surge var(--d) var(--o) cubic-bezier(0.3, 0.6, 0.5, 1) both;
	}

	@keyframes surge {
		from {
			transform: translateY(0);
			opacity: 0;
		}
		12% {
			opacity: 0.9;
		}
		to {
			transform: translateY(-1040px);
			opacity: 0;
		}
	}

	/* the water lightens as the chain climbs, and floods with light on a win */
	.glow {
		position: absolute;
		inset: 0;
		background: radial-gradient(
			120% 90% at 50% 0%,
			rgba(120, 214, 255, 0.5),
			rgba(120, 214, 255, 0) 70%
		);
		opacity: calc(0.05 + var(--lift) * 0.05);
		transition: opacity 0.5s ease-out;
	}

	.surge-1 .glow {
		opacity: 0.5;
	}

	.surge-2 .glow {
		opacity: 0.7;
	}

	.surge-3 .glow {
		background: radial-gradient(
			130% 100% at 50% 0%,
			rgba(255, 221, 120, 0.62),
			rgba(255, 201, 60, 0) 72%
		);
		opacity: 1;
	}

	@media (prefers-reduced-motion: reduce) {
		.scene :global(*) {
			animation: none !important;
		}

		.bubbles,
		.surge {
			display: none;
		}
	}
</style>
