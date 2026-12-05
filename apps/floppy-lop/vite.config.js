// @ts-ignore
import config from 'config-vite';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The game's text in each language as a file of its own (static/locales/<lang>.json), so a player
// downloads the one language they read instead of all of them inside the page (src/i18n/language.ts
// fetches it; English stays in the page). Each file is the shared UI's catalog with the game's own
// on top, as the page used to merge them. Written when a build or the dev server starts, and
// again whenever a catalog changes.
const root = dirname(fileURLToPath(import.meta.url));
const GAME_LOCALES = join(root, 'src/i18n/locales');
const UI_LOCALES = join(root, '../../packages/components-ui-html/src/i18n/locales');
const OUT = join(root, 'static/locales');

let writes = 0;
const catalog = async (dir, lang) =>
	(await import(`${pathToFileURL(join(dir, `${lang}.ts`)).href}?${writes}`)).default;

const writeLocaleFiles = async () => {
	writes += 1;
	mkdirSync(OUT, { recursive: true });
	const languages = readdirSync(UI_LOCALES)
		.filter((name) => name.endsWith('.ts'))
		.map((name) => name.slice(0, -3))
		.filter((lang) => lang !== 'en');
	for (const lang of languages) {
		const messages = {
			...(await catalog(UI_LOCALES, lang)),
			...(await catalog(GAME_LOCALES, lang)),
		};
		writeFileSync(join(OUT, `${lang}.json`), JSON.stringify(messages));
	}
};

const localeFiles = () => ({
	name: 'floppy-lop-locale-files',
	buildStart: writeLocaleFiles,
	configureServer(server) {
		server.watcher.add([GAME_LOCALES, UI_LOCALES]);
		server.watcher.on('change', (file) => {
			if (file.startsWith(GAME_LOCALES) || file.startsWith(UI_LOCALES)) writeLocaleFiles();
		});
	},
});

const base = config();

export default { ...base, plugins: [...base.plugins, localeFiles()] };
