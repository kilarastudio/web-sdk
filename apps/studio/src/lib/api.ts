// The studio server's calls (server/api.js).

export type FileInfo = { path: string; name: string; size: number; mtime: number; dir: boolean };
export type PatternStat = { count: number; newest: number; files: FileInfo[] };
export type Book = {
	id: number;
	payout: number;
	types: string[];
	length: number;
	events: BookEvent[];
};
export type BookEvent = { index?: number; type: string; [key: string]: unknown };

// a workspace file's address on the studio server
export const repo = (path: string, version?: number) =>
	`/repo/${path.split('/').map(encodeURIComponent).join('/')}${version ? `?v=${Math.round(version)}` : ''}`;

const get = async <T>(url: string): Promise<T> => {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${response.status} ${url}`);
	return response.json();
};

export const listDir = (dir: string, options: { ext?: string; recursive?: boolean } = {}) => {
	const query = new URLSearchParams({ dir });
	if (options.ext) query.set('ext', options.ext);
	if (options.recursive) query.set('recursive', '1');
	return get<FileInfo[]>(`/api/list?${query}`);
};

export const statPatterns = async (patterns: string[]) => {
	const response = await fetch('/api/stat', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ patterns }),
	});
	return (await response.json()) as Record<string, PatternStat>;
};

export const findBooks = (query: Record<string, string | number | undefined>) => {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query))
		if (value !== undefined && value !== '') params.set(key, String(value));
	return get<{ books: Book[]; read?: number; error?: string }>(`/api/books?${params}`);
};

export type StageStatus = { running: boolean; starting: boolean; log: string[] };
export const stageStatus = (game: string) => get<StageStatus>(`/api/stage?game=${game}`);
export const startStage = async (game: string) =>
	(await fetch(`/api/stage?game=${game}`, { method: 'POST' })).json() as Promise<StageStatus>;

export const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i;
export const VIDEO = /\.(mp4|webm|mov)$/i;
export const TEXT = /\.(md|txt|json|py|ts|js|atlas|fnt|csv)$/i;

export const ago = (mtime: number) => {
	if (!mtime) return '';
	const minutes = (Date.now() - mtime) / 60000;
	if (minutes < 1) return 'now';
	if (minutes < 60) return `${Math.round(minutes)} min ago`;
	if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
	const date = new Date(mtime);
	return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export const bytes = (size: number) =>
	size > 1e6
		? `${(size / 1e6).toFixed(1)} MB`
		: size > 1e3
			? `${Math.round(size / 1e3)} KB`
			: `${size} B`;
