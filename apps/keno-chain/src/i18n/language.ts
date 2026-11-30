import { stateUrlDerived, type Language } from 'state-shared';
import type { Catalog } from 'utils-shared/i18n';
import uiEnglish from 'components-ui-html/src/i18n/locales/en';

import { version } from '../../package.json';
import english from './locales/en';

// The page carries English only. Any other language is a file beside the page
// (locales/<lang>.json, written by vite.config.js: the shared UI's catalog with the game's on
// top), fetched once, as soon as the page's scripts run, so it arrives while the studio intro
// still shows. If it does not arrive, the game plays in English.
const TIMEOUT = 8000;

const ENGLISH: Catalog = { ...uiEnglish, ...english };

const fetchCatalog = async (lang: Language): Promise<Catalog> => {
	const abort = new AbortController();
	const timer = setTimeout(() => abort.abort(), TIMEOUT);
	try {
		// beside the page, wherever it is served from; the version keeps a new build's text fresh
		const url = new URL(`locales/${lang}.json?v=${version}`, document.baseURI);
		const response = await fetch(url, { signal: abort.signal });
		if (!response.ok) throw new Error(`${response.status} ${url}`);
		return await response.json();
	} finally {
		clearTimeout(timer);
	}
};

let loading: Promise<{ lang: Language; messages: Catalog }> | undefined;

export const loadLanguage = () => {
	loading ??= (async () => {
		const lang = stateUrlDerived.lang();
		if (lang === 'en') return { lang, messages: ENGLISH };
		try {
			return { lang, messages: await fetchCatalog(lang) };
		} catch (error) {
			console.error(`No text for "${lang}", the game plays in English`, error);
			return { lang: 'en' as Language, messages: ENGLISH };
		}
	})();
	return loading;
};
