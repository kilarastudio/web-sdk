// Floppy Lop's loading screen as plain HTML (see gameLoaderShell in components-ui-html).
// hooks.server.ts writes it into the page with the Kilara Studio intro, so the browser starts
// downloading the static meadow background and title while the studio intro plays. StudioIntro
// holds (with its idle bounce) until those images are decoded, then fades straight onto this
// screen with zero blank flash; GameLoader then drives the bar while all game assets load.
//
// Sizes are in game units, as the game lays out its own screens on a phone (720 × 1280 tall,
// 1600 × 900 wide). Plain module, no DOM or Pixi: the server imports it.
import { gameLoaderBar, gameLoaderHtml } from 'components-ui-html/src/components/gameLoaderShell';
import {
	KILARA_PATH,
	KILAU_DOT,
	WORDMARK_VIEWBOX,
} from 'components-ui-html/src/components/kilaraLogo';

const MALAM = '#0e1014';
const WHITE = '#ffffff';
// the quilt's colours (docs/style.md, Palette)
const NAVY = '#1f2a44';
const PATCH = '#fbf5e1';
const SEAM = '#86b673';

// the title's picture (static/assets/svg/ui/title.svg: the logo without the rabbit as WebP, built by
// output/floppy-lop/logo/export_game.py) and its width over height
export const TITLE = { path: 'svg/ui/title.svg', ratio: 550 / 329.5 };
const BG_WIDE = 'bg/loader-wide.webp';
const BG_TALL = 'bg/loader-tall.webp';

const TITLE_WIDTH = 400;
const BAR = { width: 360, height: 22 };
const TITLE_GAP = 56;
const CREDIT_GAP = 22;
const CREDIT = { height: 17, by: 14, gap: 6 };

// relative to the page, which is the game's root in every build
const asset = (path: string) => `./assets/${path}`;

const u = (units: number) => `calc(${units} * var(--u))`;

const [, , WORDMARK_WIDTH, WORDMARK_HEIGHT] = WORDMARK_VIEWBOX.split(' ').map(Number);

// The bar's two layers, drawn at its size in game units. The trough: a navy slot. The fill: a
// cream patch with a running stitch along its middle, like the board's seams.
const { width: W, height: H } = BAR;
const R = H / 2;
const trough =
	`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">` +
	`<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${R - 1}" fill="${NAVY}" ` +
	`stroke="#3a4766" stroke-width="2"/></svg>`;
const fill =
	`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">` +
	`<rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="${R - 4}" fill="${PATCH}"/>` +
	`<line x1="${R}" y1="${H / 2}" x2="${W - R}" y2="${H / 2}" stroke="${SEAM}" stroke-width="2.4" ` +
	`stroke-dasharray="7 6" stroke-linecap="round"/></svg>`;

const STYLE = `
#kilara-game-loader {
	/* one game unit in CSS px: the main layout fitted to the screen */
	--u: min(calc(100vw / 720), calc(100vh / 1280));
	--u: min(calc(100vw / 720), calc(100dvh / 1280));
	display: flex;
	align-items: center;
	justify-content: center;
	background: ${MALAM};
}

@media (min-aspect-ratio: 1 / 1) {
	#kilara-game-loader {
		--u: min(calc(100vw / 1600), calc(100vh / 900));
		--u: min(calc(100vw / 1600), calc(100dvh / 900));
	}
}

/* Matches Background.svelte's cover alignment (centred horizontally, bottom pinned) so fading
   out to the Pixi meadow lands in the same place at every aspect ratio. */
#kilara-game-loader .floppy-loader-bg,
#kilara-game-loader .floppy-loader-bg img {
	position: absolute;
	inset: 0;
	display: block;
	width: 100%;
	height: 100%;
	object-fit: cover;
	object-position: center bottom;
	pointer-events: none;
	user-select: none;
}

#kilara-game-loader .floppy-loader-scrim {
	position: absolute;
	inset: 0;
	background: radial-gradient(
		ellipse at center,
		rgba(14, 16, 20, 0.44) 0%,
		rgba(14, 16, 20, 0.24) 68%,
		rgba(14, 16, 20, 0.36) 100%
	);
	pointer-events: none;
}

#kilara-game-loader .floppy-loader-content {
	position: relative;
	z-index: 1;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
}

#kilara-game-loader .floppy-loader-title {
	display: block;
	width: ${u(TITLE_WIDTH)};
	height: ${u(TITLE_WIDTH / TITLE.ratio)};
	margin-bottom: ${u(TITLE_GAP)};
	filter: drop-shadow(0 ${u(4)} ${u(12)} rgba(14, 16, 20, 0.35));
}

#kilara-game-loader .floppy-loader-bar {
	flex: none;
	width: ${u(BAR.width)};
	height: ${u(BAR.height)};
	margin-bottom: ${u(CREDIT_GAP)};
	border-radius: ${u(R)};
	box-shadow: 0 ${u(4)} ${u(14)} rgba(14, 16, 20, 0.38);
}

/* "by" sits on the wordmark's baseline: an svg's baseline is its bottom edge, which is the
   wordmark's baseline. The system font, so nothing swaps when the game's own font arrives. */
#kilara-game-loader .floppy-loader-credit {
	display: flex;
	align-items: baseline;
	gap: ${u(CREDIT.gap)};
	color: ${WHITE};
	font: 500 ${u(CREDIT.by)} / 1 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
	letter-spacing: 0.02em;
	filter: drop-shadow(0 ${u(2)} ${u(6)} rgba(14, 16, 20, 0.6));
}

#kilara-game-loader .floppy-loader-credit svg {
	display: block;
	height: ${u(CREDIT.height)};
	width: ${u((CREDIT.height * WORDMARK_WIDTH) / WORDMARK_HEIGHT)};
}
`;

const background =
	'<picture class="floppy-loader-bg" aria-hidden="true">' +
	`<source media="(min-aspect-ratio: 1 / 1)" srcset="${asset(BG_WIDE)}" />` +
	`<img src="${asset(BG_TALL)}" alt="" decoding="async" fetchpriority="high" />` +
	'</picture>' +
	'<div class="floppy-loader-scrim" aria-hidden="true"></div>';

const credit =
	'<div class="floppy-loader-credit" aria-label="by Kilara"><span aria-hidden="true">by</span>' +
	`<svg viewBox="${WORDMARK_VIEWBOX}" aria-hidden="true">` +
	`<path fill="${WHITE}" d="${KILARA_PATH}"/>` +
	`<circle fill="${WHITE}" cx="${KILAU_DOT.cx}" cy="${KILAU_DOT.cy}" r="${KILAU_DOT.r}"/>` +
	'</svg></div>';

export const loaderHtml = () =>
	gameLoaderHtml({
		waitForIntro: true,
		style: STYLE,
		content:
			background +
			'<div class="floppy-loader-content">' +
			`<img class="floppy-loader-title" src="${asset(TITLE.path)}" alt="Floppy Lop" decoding="async" fetchpriority="high" />` +
			gameLoaderBar({ trough, fill, className: 'floppy-loader-bar' }) +
			credit +
			'</div>',
	});
