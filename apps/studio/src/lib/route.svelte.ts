// Where the studio is: game, tab and what is open in it, kept in the address (#game/tab/item) so a
// reload or a shared link opens the same place.
import { games } from './games';

export const TABS = ['symbols', 'animations', 'scene', 'references', 'docs', 'pipeline'] as const;
export type Tab = (typeof TABS)[number];

const read = () => {
	const [game, tab, ...rest] = decodeURIComponent(location.hash.slice(1)).split('/');
	return {
		game: games.some((one) => one.id === game) ? game : games[0].id,
		tab: (TABS as readonly string[]).includes(tab) ? (tab as Tab) : 'symbols',
		item: rest.join('/'),
	};
};

export const route = $state(read());

export const go = (next: Partial<typeof route>) => {
	if (next.game && next.game !== route.game && next.item === undefined) next.item = '';
	Object.assign(route, next);
	const hash = `#${[route.game, route.tab, route.item].filter(Boolean).join('/')}`;
	if (location.hash !== hash) history.replaceState(null, '', hash);
};

window.addEventListener('hashchange', () => Object.assign(route, read()));
