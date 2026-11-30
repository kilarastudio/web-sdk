<script lang="ts">
	import OnHotkey from 'components-shared/src/components/OnHotkey.svelte';
	import GameLoader from 'components-ui-html/src/components/GameLoader.svelte';
	import { stateI18nDerived } from 'state-shared';

	import config from '../game/config';
	import { isPremium, levelPicks, type Level } from '../game/keno';
	import { LEVEL_LABELS } from '../game/betModeMeta';
	import { loaderHtml } from '../game/loader';
	import { sound } from '../game/sound';

	// The game opens in three steps, after the Kilara Studio intro: the loading screen (HTML, already
	// in the page from the server; GameLoader carries its bar on and fades it out when it is full:
	// the game has no assets to wait for, so the bar fills as soon as the scripts run),
	// then this welcome screen, the first to stand in the game's sea (Scene.svelte moves behind
	// it): the name, the most a round of the 1× game can win, and the four things that make the
	// game, each drawn with the board's own tiles and in motion. A press anywhere, or Space, opens
	// the game.
	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const t = stateI18nDerived.translate;

	let filled = $state(false);
	let pressed = $state(false);

	const basic = config.levels.filter((level) => !isPremium(level as Level)) as Level[];
	const sizes = levelPicks(basic[0]);
	const topWin = Math.max(
		...Object.values(config.betModes)
			.filter((mode) => !isPremium(mode.level as Level))
			.map((mode) => mode.maxWin),
	);
	const topMultiplier = config.ladder[config.ladder.length - 1];
	const topLucky = Math.max(...config.luckyValues);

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

<GameLoader html={loaderHtml()} progress={100} loaded onend={() => (filled = true)} />

{#if filled}
	<button type="button" class="welcome" class:leaving={pressed} data-test="welcome" onclick={start}>
		<span class="column">
			<span class="logo" aria-label="Keno Chain">
				<img src="./assets/ui/logo.webp" alt="" draggable="false" />
			</span>
			<span
				class="top"
				style:--links="url('./assets/ui/chain-h.webp')"
				aria-label={t('WIN UP TO {amount}', { amount: stateI18nDerived.times(topWin) })}
			>
				{#if before.trim()}<span class="lead" aria-hidden="true">{before.trim()}</span>{/if}
				<span class="amount" aria-hidden="true">
					<i class="links"></i>
					<span class="figure">{stateI18nDerived.times(topWin)}</span>
					<i class="links"></i>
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
						{t('Play {min} to {max} numbers at the risk you choose: {levels}.', {
							min: sizes[0],
							max: sizes[sizes.length - 1],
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
					<span class="art extra" aria-hidden="true">
						<i></i><i class="hit"></i><i class="hit more"></i><i class="hit more"></i>
					</span>
					<span class="title">{t('EXTRA BALLS')}</span>
					<span class="text">
						{t(
							'While the chain is alive after the last ball, extra balls are drawn until one misses.',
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
		--tile: #224c74;
		--tile-lip: #061628;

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

	/* the top win: the screen's largest line, in the logo's gold, hung between two chains */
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

	.links {
		display: block;
		width: 12em;
		height: 2.4em;
		background: var(--links) center / auto 100% repeat-x;
		opacity: 0.9;
	}

	.figure {
		font-size: 7.4em;
		font-weight: 800;
		line-height: 1.05;
		letter-spacing: -0.01em;
		font-variant-numeric: tabular-nums;
		/* gold as in the logo, and a light that passes over it now and again */
		background:
			linear-gradient(105deg, transparent 42%, rgba(255, 255, 255, 0.85) 50%, transparent 58%)
				200% 0 / 250% 100% no-repeat,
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
		background: rgba(5, 17, 33, 0.5);
	}

	.art {
		position: relative;
		display: flex;
		align-items: flex-end;
		gap: 0.45em;
		height: 2.5em;
		margin-bottom: 1em;

		i {
			position: relative;
			display: block;
			width: 2.5em;
			height: 2.2em;
			border-radius: 0.4em;
			background: var(--tile);
			box-shadow: 0 0.3em 0 var(--tile-lip);
		}

		/* every picture plays what it shows, over and over: picks light up, hits land */
		.pick {
			background: #9b87ff;
			box-shadow: 0 0.3em 0 #6450d6;
			animation: art-pick 2.4s ease-in-out infinite;

			&:nth-of-type(4) {
				animation-delay: 0.25s;
			}

			&:nth-of-type(5) {
				animation-delay: 0.5s;
			}
		}

		/* a hit: the picked tile with the board's pearl on it */
		.hit {
			background: #9b87ff;
			box-shadow: 0 0.3em 0 #6450d6;

			&::after {
				content: '';
				position: absolute;
				left: 50%;
				top: 50%;
				width: 1.5em;
				height: 1.5em;
				margin: -0.75em;
				border-radius: 50%;
				background: #f4f0ea;
				box-shadow: inset -0.14em -0.14em 0 #c9c2e0;
			}

			animation: art-hit 2.4s ease-in-out infinite;

			&:nth-of-type(2) {
				animation-delay: 0.3s;
			}

			&:nth-of-type(3) {
				animation-delay: 0.6s;
			}

			&:nth-of-type(4) {
				animation-delay: 0.9s;
			}
		}

		/* the extra balls stand a little apart, framed in the win colour */
		.more {
			outline: 0.16em solid #ffc93c;
			outline-offset: 0.12em;
		}

		&.extra i:nth-of-type(3) {
			margin-left: 0.5em;
		}

		.lucky {
			background: #ffcf45;
			box-shadow: 0 0.3em 0 #c2850a;

			animation: art-lucky 1.2s ease-in-out infinite alternate;

			/* the multiplier the lucky number carries, as on the board */
			u {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				color: #2e2100;
				font-size: 1.15em;
				font-style: normal;
				font-weight: 800;
				text-decoration: none;
			}
		}

		/* the chain: gold links that join each hit to the next, and the stairs they climb */
		&.chain {
			i:nth-of-type(2)::before,
			i:nth-of-type(3)::before {
				content: '';
				position: absolute;
				top: 50%;
				left: -0.75em;
				width: 1.05em;
				height: 0.36em;
				border-radius: 0.1em;
				background: #ffc93c;
				transform: translateY(-50%);
				z-index: 1;
			}

			b {
				display: block;
				width: 0.9em;
				margin-left: -0.25em;
				border-radius: 0.2em;
				background: #ffc93c;

				&:nth-of-type(1) {
					height: 0.8em;
					margin-left: 0.5em;
				}

				&:nth-of-type(2) {
					height: 1.6em;
				}

				&:nth-of-type(3) {
					height: 2.4em;
				}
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

	/* tall screens: the amount takes the width, without the chains */
	@media (max-aspect-ratio: 27 / 20) {
		.links {
			display: none;
		}

		.figure {
			font-size: 6em;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.figure,
		.prompt,
		.art i {
			animation: none;
		}
	}
</style>
