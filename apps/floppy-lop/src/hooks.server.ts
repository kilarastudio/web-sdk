//https://svelte.dev/docs/cli/devtools-json
import { dev } from '$app/env';
// the plain modules, not the package index, so the server does not load the Svelte components
import { injectStudioIntro } from 'components-ui-html/src/components/studioIntroShell';
import { injectGameLoader } from 'components-ui-html/src/components/gameLoaderShell';

import { loaderHtml } from './game/loader';

// The studio intro and the loading screen go into the page's HTML, so the browser begins loading
// the static meadow background and title right away while the studio intro plays. StudioIntro
// holds (with its idle bounce) until those images are ready, then reveals the loading screen.
const page = (html: string) => injectGameLoader(injectStudioIntro(html), loaderHtml());

export function handle({ event, resolve }) {
	if (dev && event.url.pathname === '/.well-known/appspecific/com.chrome.devtools.json') {
		return new Response(undefined, { status: 404 });
	}

	// Kilara Studio's stage (?studio, dev only) shows the game's parts on their own: no intro
	if (dev && event.url.searchParams.has('studio')) return resolve(event);

	return resolve(event, { transformPageChunk: ({ html }) => page(html) });
}
