import { defineConfig } from 'vite';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';

import { studioApi } from './server/api.js';

// Kilara Studio: a dev-only page, never built or shipped. Its server half (server/api.js) reads the
// workspace's files for it and starts the games' stage servers when asked.
export default defineConfig({
	plugins: [svelte({ preprocess: vitePreprocess() }), studioApi()],
	server: { allowedHosts: ['.ts.net'] },
	logLevel: 'info',
});
