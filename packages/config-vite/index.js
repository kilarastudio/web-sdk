// Don't convert this to a ts file, because of this https://github.com/vitejs/vite/issues/5370
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { sveltekit } from '@sveltejs/kit/vite';
import { lingui } from '@lingui/vite-plugin';
import { defineConfig } from 'vite';
import configSvelte from 'config-svelte';

const dev = process.env.NODE_ENV === 'development';

// Vite always accepts localhost and IP addresses (e.g. a Tailscale IP); also accept
// Tailscale MagicDNS names so other tailnet devices can open the dev and preview servers.
const allowedHosts = ['.ts.net'];

// Device testing: with DEV_TLS_DIR (a folder holding localhost.pem and localhost.key.pem) the dev
// server speaks HTTPS, and with DEV_RGS_PROXY (the local game server's origin) it passes the RGS
// paths on to it. The game and its RGS then share one origin, so a phone accepts one certificate
// when it opens the page instead of needing a second one for the game server.
const tlsDir = process.env.DEV_TLS_DIR;
const rgsProxy = process.env.DEV_RGS_PROXY;
const https = tlsDir
	? {
			key: readFileSync(join(tlsDir, 'localhost.key.pem')),
			cert: readFileSync(join(tlsDir, 'localhost.pem')),
		}
	: undefined;
const proxy = rgsProxy
	? Object.fromEntries(
			['/api/rgs', '/bet'].map((path) => [
				path,
				{ target: rgsProxy, secure: false, changeOrigin: true },
			]),
		)
	: undefined;

// The built page carries all its CSS inline (bundleStrategy 'inline'), but Vite writes a font's
// address relative to the CSS file it came from (`./name.woff2`, beside it in
// `_app/immutable/assets`). Read from the page that address misses, so it is written from the
// page's own folder instead.
const fontsFromThePage = () => ({
	name: 'kilara-fonts-from-the-page',
	apply: 'build',
	enforce: 'post',
	generateBundle(_options, bundle) {
		for (const file of Object.values(bundle)) {
			if (file.type !== 'asset' || !file.fileName.endsWith('.css')) continue;
			const css = typeof file.source === 'string' ? file.source : file.source.toString();
			const folder = file.fileName.slice(0, file.fileName.lastIndexOf('/') + 1);
			file.source = css.replace(
				/url\(\.\/([^)'"]+\.woff2?)\)/g,
				(_match, name) => `url(./${folder}${name})`,
			);
		}
	},
});

export default ({ i18n = true, bundleStrategy = 'inline' } = {}) =>
	defineConfig({
		plugins: [
			sveltekit(configSvelte({ bundleStrategy })),
			...(i18n ? [lingui()] : []),
			...(bundleStrategy === 'inline' ? [fontsFromThePage()] : []),
		],
		logLevel: 'info',
		server: { allowedHosts, ...(https ? { https } : {}), ...(proxy ? { proxy } : {}) },
		preview: { allowedHosts, ...(https ? { https } : {}), ...(proxy ? { proxy } : {}) },
		build: {
			// Keep the SDK's existing browser baseline when upgrading the bundler.
			target: ['chrome87', 'edge88', 'firefox78', 'safari14'],
			// Everything imported is inlined into the one page, except fonts: Engine's game host
			// sends `font-src 'self'`, which refuses a font given as data, so the HUD fell back to
			// the system font there (seen on Floppy Lop, 2026-12-10). Fonts go out as files.
			assetsInlineLimit: (file) => !/\.woff2?$/.test(file),
			sourcemap: dev,
		},
		css: {
			preprocessorOptions: {
				scss: {
					api: 'modern',
				},
			},
		},
	});
