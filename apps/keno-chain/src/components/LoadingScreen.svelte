<script lang="ts">
	import OnHotkey from 'components-shared/src/components/OnHotkey.svelte';
	import GameLoader from 'components-ui-html/src/components/GameLoader.svelte';
	import { stateI18nDerived } from 'state-shared';

	import config from '../game/config';
	import { isPremium, levelPicks, type Level } from '../game/keno';
	import { LEVEL_LABELS } from '../game/betModeMeta';
	import { loaderHtml } from '../game/loader';
	import { sound } from '../game/sound';
	import { assetsLoaded, assetsProgress, loadAssets } from '../game/assets.svelte';

	// The game opens in three steps, after the Kilara Studio intro: the loading screen (HTML, already
	// in the page from the server; GameLoader carries its bar on with the assets' progress and fades
	// it out when every picture and recording is in: game/assets.svelte.ts),
	// then this welcome screen, the first to stand in the game's sea (ScenePixi.svelte moves behind
	// it): the name, the most a round can win, and the four things that make the game, each drawn
	// with the board's own painted tiles and brass chain and in motion: picking numbers, the
	// chain, lucky numbers and the bonus rounds (five draws on one chain; the largest win is
	// theirs, so they stand here and extra balls are left to the rules). A press anywhere, or
	// Space, opens the game.
	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const t = stateI18nDerived.translate;

	// every picture and recording is fetched while the loading screen stands: its bar is their
	// progress, and the welcome screen comes when they are all in
	loadAssets();

	let filled = $state(false);
	let pressed = $state(false);

	const basic = config.levels.filter((level) => !isPremium(level as Level)) as Level[];
	const sizes = levelPicks(basic[0]);
	// the most any round of the game can win (the bonus modes included: the info page names the
	// same figure as the game's highest win)
	const topWin = Math.max(...Object.values(config.betModes).map((mode) => mode.maxWin));
	const topMultiplier = config.ladder[config.ladder.length - 1];
	const topLucky = Math.max(...config.luckyValues);
	const bonusDraws = Array.from({ length: config.bonus.draws }, (_, index) => index + 1);
	const topChain = config.bonus.ladder[config.bonus.ladder.length - 1];

	// "WIN UP TO {amount}" in the player's language, taken apart around the amount, so the amount
	// can stand alone as the screen's largest line
	const MARK = '\u0001';
	const [before, after] = t('WIN UP TO {amount}', { amount: MARK }).split(MARK);
	const start = () => {
		if (!filled || pressed) return;
		pressed = true;
		// the press is the player's first gesture, which is what lets the browser play sound
		sound.press();
		setTimeout(() => props.onloaded(), 220);
	};
</script>

<GameLoader
	html={loaderHtml()}
	progress={assetsProgress()}
	loaded={assetsLoaded()}
	onend={() => (filled = true)}
/>

{#if filled}
	<button
		type="button"
		class="welcome"
		class:leaving={pressed}
		data-test="welcome"
		style:--img-slate="url('./assets/ui/tile-slate.webp')"
		style:--img-shell="url('./assets/ui/tile-shell.webp')"
		style:--img-gold="url('./assets/ui/tile-gold.webp')"
		style:--img-chain="url('./assets/ui/chain.webp')"
		onclick={start}
	>
		<span class="column">
			<span class="logo" aria-label="Keno Chain">
				<img src="./assets/ui/logo.webp" alt="" draggable="false" />
			</span>
			<span
				class="top"
				aria-label={t('WIN UP TO {amount}', { amount: stateI18nDerived.times(topWin) })}
			>
				{#if before.trim()}<span class="lead" aria-hidden="true">{before.trim()}</span>{/if}
				<span class="amount" aria-hidden="true">
					<span class="figure">{stateI18nDerived.times(topWin)}</span>
				</span>
				{#if after.trim()}<span class="lead" aria-hidden="true">{after.trim()}</span>{/if}
			</span>

			<span class="features">
				<span class="feature">
					<span class="art" aria-hidden="true">
						<i></i><i class="pick"></i><i></i><i class="pick"></i><i class="pick"></i><i></i>
					</span>
					<span class="title">{t('PICK YOUR NUMBERS')}</span>
					<span class="text">
						{t('Play {sizes} numbers at the risk you choose: {levels}.', {
							// the sizes have gaps (4, 6, 8, 10): written out, not as a range
							sizes: t('{list} or {last}', {
								list: sizes.slice(0, -1).join(', '),
								last: sizes[sizes.length - 1],
							}),
							levels: basic.map((level) => LEVEL_LABELS[level]).join(', '),
						})}
					</span>
				</span>
				<span class="feature">
					<span class="art chain" aria-hidden="true">
						<i class="hit"></i><i class="hit"></i><i class="hit"></i>
						<b></b><b></b><b></b>
					</span>
					<span class="title">{t('CHAIN YOUR HITS')}</span>
					<span class="text">
						{t('Hits in a row raise the multiplier, up to {top}.', {
							top: `×${topMultiplier}`,
						})}
					</span>
				</span>
				<span class="feature">
					<span class="art" aria-hidden="true">
						<i class="hit"></i><i class="lucky"><u>×{topLucky}</u></i><i class="hit"></i>
					</span>
					<span class="title">{t('LUCKY NUMBERS')}</span>
					<span class="text">
						{t('A lucky ball multiplies the win by the value on its tile, up to {top}.', {
							top: `×${topLucky}`,
						})}
					</span>
				</span>
				<span class="feature">
					<span class="art draws" aria-hidden="true">
						{#each bonusDraws as n}<em style:--n={n}>{n}</em>{/each}
						<strong>×{topChain}</strong>
					</span>
					<span class="title">{t('BONUS ROUNDS')}</span>
					<span class="text">
						{t(
							'{rounds} draws on the same numbers. Hits add links that are never lost, up to {top}.',
							{ rounds: config.bonus.draws, top: `×${topChain}` },
						)}
					</span>
				</span>
			</span>

			<span class="prompt">{t('PRESS TO START')}</span>
		</span>
	</button>
	<OnHotkey hotkey="Space" onpress={start} />
{/if}

<style lang="scss">
	.welcome {
		--u: min(calc(100vw / 34), calc(100dvh / 96), 18px);
		position: fixed;
		inset: 0;
		z-index: 30;
		display: flex;
		align-items: center;
		justify-content: center;
		margin: 0;
		padding: calc(var(--u) * 2);
		border: 0;
		/* dark water over the scene, which keeps moving behind it */
		background: rgba(4, 12, 26, 0.6);
		color: #f3f5fb;
		font: inherit;
		font-size: var(--u);
		line-height: 1.4;
		text-align: center;
		cursor: pointer;
		user-select: none;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		transition: opacity 0.22s ease-out;

		&.leaving {
			opacity: 0;
			pointer-events: none;
		}
	}

	.column,
	.features,
	.feature {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.logo {
		font-size: 4.6em;
		line-height: 1;

		img {
			display: block;
			height: 2.3em;
			width: auto;
			aspect-ratio: 1024 / 530;
			/* the chain runs under the letters: keep it clear of the line under the name */
			margin: -0.6em auto -0.25em;
			user-select: none;
		}
	}

	/* the top win: the screen's largest line, in the logo's gold */
	.top {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin-top: 1.6em;
	}

	.lead {
		color: #f6efd9;
		font-size: 1.7em;
		font-weight: 700;
		letter-spacing: 0.32em;
		/* the tracking's last gap, taken back so the line stands centred */
		margin-right: -0.32em;
	}

	.amount {
		display: flex;
		align-items: center;
		gap: 1.4em;
	}

	.figure {
		font-size: 7.4em;
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.01em;
		font-variant-numeric: tabular-nums;
		/* gold as in the logo, and a light that passes over it now and again */
		background:
			linear-gradient(105deg, transparent 42%, rgba(255, 255, 255, 0.85) 50%, transparent 58%) 200%
				0 / 250% 100% no-repeat,
			linear-gradient(#fff6c4 8%, #ffd24a 45%, #f39a12 92%);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		/* the lip under the figures, then the logo's navy edge */
		filter: drop-shadow(0 0.045em 0 #a35a00) drop-shadow(0 0.05em 0 #04122a)
			drop-shadow(0 0 0.04em #04122a);
		animation: sheen 5s ease-in-out 1s infinite;
	}

	@keyframes sheen {
		0% {
			background-position:
				200% 0,
				0 0;
		}
		22%,
		100% {
			background-position:
				-100% 0,
				0 0;
		}
	}

	.features {
		gap: 1.2em;
		margin: 3em 0 3em;
	}

	.feature {
		box-sizing: border-box;
		width: 30em;
		max-width: 100%;
		padding: 1.5em 1.4em 1.4em;
		border-radius: 1.2em;
		/* the game's own field: painted stone with a thin brass line */
		background-color: rgba(5, 17, 33, 0.72);
		background-image:
			linear-gradient(180deg, rgba(40, 84, 128, 0.28), rgba(4, 14, 28, 0.6)), var(--kc-panel);
		background-size:
			auto,
			30em auto;
		box-shadow:
			inset 0 0 0 0.12em rgba(196, 150, 70, 0.55),
			inset 0 0.2em 0 rgba(190, 226, 255, 0.1);
	}

	.art {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.35em;
		height: 2.9em;
		margin-bottom: 0.9em;

		/* the board's own painted tiles */
		i {
			position: relative;
			display: block;
			width: 2.9em;
			height: 2.9em;
			background: var(--img-slate) center / 100% 100% no-repeat;
		}

		/* every picture plays what it shows, over and over: picks light up, hits land */
		.pick {
			background-image: var(--img-shell);
			animation: art-pick 2.4s ease-in-out infinite;

			&:nth-of-type(4) {
				animation-delay: 0.25s;
			}

			&:nth-of-type(5) {
				animation-delay: 0.5s;
			}
		}

		/* a hit: the shell tile with the board's pearl on it */
		.hit {
			background-image: var(--img-shell);

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				top: 46%;
				width: 1.5em;
				height: 1.5em;
				margin: -0.75em;
				border-radius: 50%;
				background:
					radial-gradient(circle at 32% 28%, #fff 0 16%, transparent 17%),
					radial-gradient(circle at 40% 36%, #fff 60%, #f1edf8 86%, #d9d1ee);
				box-shadow: 0 0.08em 0.12em rgba(20, 8, 80, 0.55);
			}

			animation: art-hit 2.4s ease-in-out infinite;

			&:nth-of-type(2) {
				animation-delay: 0.3s;
			}

			&:nth-of-type(3) {
				animation-delay: 0.6s;
			}
		}

		.lucky {
			background-image: var(--img-gold);
			filter: drop-shadow(0 0 0.3em rgba(255, 201, 60, 0.6));
			animation: art-lucky 1.2s ease-in-out infinite alternate;

			/* the multiplier the lucky number carries, as on the board */
			u {
				position: absolute;
				inset: 0 0 8%;
				display: grid;
				place-items: center;
				color: #2e2100;
				font-size: 1.15em;
				font-style: normal;
				font-weight: 800;
				text-decoration: none;
			}
		}

		/* the chain: the board's brass links from each hit to the next, and the stairs they climb */
		&.chain {
			i:nth-of-type(2)::before,
			i:nth-of-type(3)::before {
				content: '';
				position: absolute;
				z-index: 1;
				top: 46%;
				left: -0.18em;
				/* the painted link stands upright: laid on its side across the gap */
				width: 0.5em;
				height: 1.5em;
				margin: -0.75em -0.25em;
				background: var(--img-chain) center / 100% 0.75em repeat-y;
				transform: rotate(90deg);
				filter: drop-shadow(0 0.06em 0.06em rgba(2, 8, 20, 0.8));
			}

			b {
				align-self: flex-end;
				display: block;
				width: 0.8em;
				margin-left: -0.1em;
				border-radius: 0.18em;
				background: linear-gradient(90deg, #f6d07a, #c9963a 60%, #8a5f1c);
				box-shadow: inset 0 0.08em 0 rgba(255, 244, 200, 0.7);
				animation: art-step 2.4s ease-in-out infinite;

				&:nth-of-type(1) {
					height: 0.9em;
					margin-left: 0.5em;
				}

				&:nth-of-type(2) {
					height: 1.7em;
					animation-delay: 0.3s;
				}

				&:nth-of-type(3) {
					height: 2.5em;
					animation-delay: 0.6s;
				}
			}
		}

		/* the bonus rounds: five draws, lit one after another, and the multiplier they climb to */
		&.draws {
			gap: 0.3em;

			em {
				display: grid;
				place-items: center;
				width: 1.9em;
				height: 2.3em;
				border-radius: 0.35em;
				background-color: rgba(4, 16, 32, 0.8);
				box-shadow: inset 0 0 0 0.1em rgba(196, 150, 70, 0.55);
				color: #95a3bc;
				font-size: 1em;
				font-style: normal;
				font-weight: 700;
				animation: art-draw 3s calc(var(--n) * 0.4s) ease-in-out infinite;
			}

			strong {
				display: grid;
				place-items: center;
				height: 2.3em;
				margin-left: 0.35em;
				padding: 0 0.5em;
				border-radius: 0.35em;
				background: linear-gradient(#ffe38a, #ffc93c 55%, #e39a1a);
				box-shadow: inset 0 -0.14em 0 rgba(120, 66, 0, 0.45);
				color: #2e2100;
				font-size: 1.15em;
				font-weight: 800;
				animation: art-lucky 1.5s ease-in-out infinite alternate;
			}
		}
	}

	.title {
		font-size: 1.6em;
		font-weight: 700;
		letter-spacing: 0.05em;
	}

	.text {
		margin-top: 0.25em;
		color: #95a3bc;
		font-size: 1.4em;
	}

	.prompt {
		color: #f6efd9;
		font-size: 1.7em;
		font-weight: 600;
		letter-spacing: 0.12em;
		animation: prompt 1.6s ease-in-out infinite;
	}

	@keyframes prompt {
		50% {
			opacity: 0.45;
		}
	}

	@keyframes art-pick {
		0%,
		60%,
		100% {
			transform: none;
			filter: none;
		}
		20% {
			transform: translateY(-0.3em);
			filter: brightness(1.25);
		}
	}

	@keyframes art-hit {
		0%,
		50%,
		100% {
			transform: none;
			filter: none;
		}
		14% {
			transform: scale(1.14);
			filter: brightness(1.3);
		}
	}

	@keyframes art-step {
		0%,
		50%,
		100% {
			filter: none;
		}
		14% {
			filter: brightness(1.35);
		}
	}

	@keyframes art-draw {
		0%,
		30%,
		100% {
			background-color: rgba(4, 16, 32, 0.8);
			box-shadow: inset 0 0 0 0.1em rgba(196, 150, 70, 0.55);
			color: #95a3bc;
		}
		8%,
		18% {
			background-color: rgba(60, 46, 8, 0.85);
			box-shadow: inset 0 0 0 0.16em #ffc93c;
			color: #ffc93c;
		}
	}

	@keyframes art-lucky {
		to {
			transform: scale(1.12);
			filter: brightness(1.2);
		}
	}

	/* wide screens (the same ones the game lays out wide): the four features side by side */
	@media (min-aspect-ratio: 27 / 20) {
		.welcome {
			--u: min(calc(100vw / 124), calc(100dvh / 46), 18px);
		}

		.features {
			flex-direction: row;
			align-items: stretch;
			gap: 1.4em;
		}

		.feature {
			width: 27em;
		}
	}

	/* tall screens: the amount takes the width */
	@media (max-aspect-ratio: 27 / 20) {
		.figure {
			font-size: 6em;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.figure,
		.prompt,
		.art i,
		.art b,
		.art em,
		.art strong {
			animation: none;
		}
	}
</style>
