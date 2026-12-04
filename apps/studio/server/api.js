// Kilara Studio's server half, inside Vite's dev server: it reads the workspace's files for the
// page (art, references, docs, the math's books), says which pipeline files exist and how new they
// are, and starts a game's stage server when the page asks for it. It never writes a file.
import { spawn } from 'node:child_process';
import {
	createReadStream,
	existsSync,
	globSync,
	readdirSync,
	readFileSync,
	realpathSync,
	statSync,
} from 'node:fs';
import { connect } from 'node:net';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

import { games } from '../games/index.js';

const here = dirname(fileURLToPath(import.meta.url));
// the stake-engine workspace: web-sdk, output, reports, math-sdk, docs …
export const ROOT = resolve(here, '../../../..');
const WEB_SDK = resolve(ROOT, 'web-sdk');

const TYPES = {
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.gif': 'image/gif',
	'.svg': 'image/svg+xml',
	'.json': 'application/json',
	'.atlas': 'text/plain; charset=utf-8',
	'.skel': 'application/octet-stream',
	'.md': 'text/markdown; charset=utf-8',
	'.txt': 'text/plain; charset=utf-8',
	'.fnt': 'text/plain; charset=utf-8',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.mp3': 'audio/mpeg',
	'.m4a': 'audio/mp4',
	'.html': 'text/html; charset=utf-8',
	'.py': 'text/plain; charset=utf-8',
	'.ts': 'text/plain; charset=utf-8',
};

// a path the page gave, inside the workspace, or nothing
const inside = (path) => {
	const full = resolve(ROOT, String(path ?? '').replace(/^\/+/, ''));
	if (full !== ROOT && !full.startsWith(ROOT + sep)) return undefined;
	if (!existsSync(full)) return full;
	const real = realpathSync(full);
	return real === ROOT || real.startsWith(ROOT + sep) ? full : undefined;
};

const json = (res, body, status = 200) => {
	res.statusCode = status;
	res.setHeader('Content-Type', 'application/json');
	res.setHeader('Cache-Control', 'no-store');
	res.end(JSON.stringify(body));
};

const readBody = (req) =>
	new Promise((done) => {
		let text = '';
		req.on('data', (chunk) => (text += chunk));
		req.on('end', () => {
			try {
				done(JSON.parse(text || '{}'));
			} catch {
				done({});
			}
		});
	});

const fileInfo = (full) => {
	const stat = statSync(full);
	return {
		path: relative(ROOT, full).split(sep).join('/'),
		name: full.split(sep).pop(),
		size: stat.size,
		mtime: stat.mtimeMs,
		dir: stat.isDirectory(),
	};
};

// /repo/<path>: a workspace file, with ranges for video and audio
const serveFile = (req, res, path) => {
	const full = inside(decodeURIComponent(path));
	if (!full || !existsSync(full) || statSync(full).isDirectory()) {
		res.statusCode = 404;
		return res.end('not found');
	}
	const size = statSync(full).size;
	res.setHeader('Content-Type', TYPES[extname(full).toLowerCase()] ?? 'application/octet-stream');
	res.setHeader('Cache-Control', 'no-cache');
	res.setHeader('Accept-Ranges', 'bytes');
	const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
	if (range) {
		const start = range[1] ? Number(range[1]) : 0;
		const end = range[2] ? Number(range[2]) : size - 1;
		res.statusCode = 206;
		res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
		res.setHeader('Content-Length', end - start + 1);
		return createReadStream(full, { start, end }).pipe(res);
	}
	res.setHeader('Content-Length', size);
	createReadStream(full).pipe(res);
};

// what a folder holds, newest last-changed first when asked
const list = (dir, { ext, recursive } = {}) => {
	const full = inside(dir);
	if (!full || !existsSync(full)) return [];
	const exts = ext ? String(ext).split(',') : undefined;
	const out = [];
	const walk = (folder, depth) => {
		for (const name of readdirSync(folder)) {
			if (name.startsWith('.') || name === 'node_modules' || name === '__pycache__') continue;
			const path = join(folder, name);
			const info = fileInfo(path);
			if (info.dir) {
				if (recursive && depth < 4) walk(path, depth + 1);
				else if (!recursive) out.push(info);
				continue;
			}
			if (!exts || exts.includes(extname(name).slice(1).toLowerCase())) out.push(info);
		}
	};
	walk(full, 0);
	return out.sort((a, b) => Number(b.dir) - Number(a.dir) || a.path.localeCompare(b.path));
};

// for each pattern (a workspace path with * and **), the files it matches and the newest of them
const stat = (patterns) =>
	Object.fromEntries(
		patterns.map((pattern) => {
			let files = [];
			try {
				files = globSync(pattern, { cwd: ROOT })
					.map((path) => inside(path))
					.filter((full) => full && existsSync(full) && !statSync(full).isDirectory())
					.map(fileInfo);
			} catch {
				files = [];
			}
			const newest = files.reduce((max, file) => Math.max(max, file.mtime), 0);
			return [pattern, { count: files.length, newest, files: files.slice(0, 40) }];
		}),
	);

// Books from the math's publish files, read in order until enough match: a payout range (in
// multiples of the bet), event types each book must have, or one book by id.
const books = async ({ math, mode, has, min, max, limit, id }) => {
	const folder = inside(`math-sdk/games/${math}/library/publish_files`);
	const file = folder && join(folder, `books_${mode}.jsonl.zst`);
	if (!file || !existsSync(file)) return { books: [], error: `no books for ${math} ${mode}` };
	const wanted = String(has ?? '')
		.split(',')
		.filter(Boolean)
		.map((type) => `"type": "${type}"`);
	const low = min === undefined || min === '' ? -Infinity : Number(min) * 100;
	const high = max === undefined || max === '' ? Infinity : Number(max) * 100;
	const count = Math.min(60, Number(limit) || 24);
	const target = id === undefined || id === '' ? undefined : Number(id);
	const LINES = 400_000;

	const unzip = spawn('zstd', ['-dc', file], { stdio: ['ignore', 'pipe', 'ignore'] });
	const lines = createInterface({ input: unzip.stdout });
	const found = [];
	let read = 0;
	try {
		for await (const line of lines) {
			const at = read++;
			if (target !== undefined) {
				if (at < target) continue;
				found.push(JSON.parse(line));
				break;
			}
			if (read > LINES) break;
			const payout = Number(/"payoutMultiplier":\s*(\d+)/.exec(line)?.[1] ?? 0);
			if (payout < low || payout > high) continue;
			if (!wanted.every((type) => line.includes(type))) continue;
			found.push(JSON.parse(line));
			if (found.length >= count) break;
		}
	} finally {
		lines.close();
		unzip.kill();
	}
	return {
		read,
		books: found.map((book) => ({
			id: book.id,
			payout: book.payoutMultiplier / 100,
			types: [...new Set(book.events.map((event) => event.type))],
			length: book.events.length,
			events: book.events,
		})),
	};
};

// A rig's layers (tools/rigby: layers.json and one raw .rgba per part, each the part's own size)
const layers = (dir) => {
	const full = inside(dir);
	const file = full && join(full, 'layers.json');
	if (!file || !existsSync(file)) return undefined;
	const meta = JSON.parse(readFileSync(file, 'utf8'));
	return {
		width: meta.width,
		height: meta.height,
		layers: meta.layers.map((layer) => ({
			...layer,
			src: `/api/layer.png?path=${encodeURIComponent(`${dir}/${layer.name}.rgba`)}&v=${Math.round(statSync(join(full, `${layer.name}.rgba`)).mtimeMs)}`,
		})),
	};
};

// one raw layer as a PNG
const png = (rgba, width, height) => {
	const chunk = (type, data) => {
		const head = Buffer.alloc(8);
		head.writeUInt32BE(data.length, 0);
		head.write(type, 4, 'ascii');
		const crc = Buffer.alloc(4);
		crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
		return Buffer.concat([head, data, crc]);
	};
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header[8] = 8;
	header[9] = 6;
	const rows = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y++)
		rgba.copy(rows, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('IDAT', deflateSync(rows)),
		chunk('IEND', Buffer.alloc(0)),
	]);
};

const layerPng = (path) => {
	const full = inside(path);
	if (!full || !existsSync(full)) return undefined;
	const name = full
		.split(sep)
		.pop()
		.replace(/\.rgba$/, '');
	const meta = JSON.parse(readFileSync(join(dirname(full), 'layers.json'), 'utf8'));
	const layer = meta.layers.find((one) => one.name === name);
	if (!layer) return undefined;
	return png(readFileSync(full), layer.width, layer.height);
};

// The stage servers: each game's own dev server, on a port of its own, started when the page
// first needs it and stopped with the studio.
const stages = {};
const listening = (port) =>
	new Promise((done) => {
		const socket = connect({ port, host: '127.0.0.1' });
		socket.once('connect', () => (socket.destroy(), done(true)));
		socket.once('error', () => done(false));
	});

const stageStatus = async (game) => ({
	running: await listening(game.stage.port),
	starting: Boolean(stages[game.id]?.starting),
	log: stages[game.id]?.log.slice(-30) ?? [],
});

const startStage = async (game) => {
	if (await listening(game.stage.port)) return;
	if (stages[game.id]?.process && !stages[game.id].process.killed) return;
	const log = [];
	const child = spawn(
		'pnpm',
		[
			'--filter',
			game.stage.package,
			'exec',
			'vite',
			'dev',
			'--host',
			'0.0.0.0',
			'--port',
			String(game.stage.port),
			'--strictPort',
		],
		{ cwd: WEB_SDK, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] },
	);
	const keep = (chunk) => log.push(...String(chunk).split('\n').filter(Boolean));
	child.stdout.on('data', keep);
	child.stderr.on('data', keep);
	stages[game.id] = { process: child, log, starting: true };
	child.on('exit', () => (stages[game.id].starting = false));
	for (let tries = 0; tries < 120 && !(await listening(game.stage.port)); tries++)
		await new Promise((done) => setTimeout(done, 500));
	stages[game.id].starting = false;
};

const stopStages = () => {
	for (const stage of Object.values(stages)) stage.process?.kill();
};
process.on('exit', stopStages);
for (const signal of ['SIGINT', 'SIGTERM'])
	process.on(signal, () => (stopStages(), process.exit()));

export const studioApi = () => ({
	name: 'kilara-studio-api',
	configureServer(server) {
		server.middlewares.use(async (req, res, next) => {
			const url = new URL(req.url ?? '/', 'http://studio');
			try {
				if (url.pathname.startsWith('/repo/')) return serveFile(req, res, url.pathname.slice(6));
				if (url.pathname === '/api/list')
					return json(
						res,
						list(url.searchParams.get('dir'), {
							ext: url.searchParams.get('ext') ?? undefined,
							recursive: url.searchParams.get('recursive') === '1',
						}),
					);
				if (url.pathname === '/api/stat' && req.method === 'POST') {
					const body = await readBody(req);
					return json(res, stat(Array.isArray(body.patterns) ? body.patterns : []));
				}
				if (url.pathname === '/api/layers')
					return json(res, layers(url.searchParams.get('dir')) ?? { layers: [] });
				if (url.pathname === '/api/layer.png') {
					const image = layerPng(url.searchParams.get('path'));
					if (!image) return json(res, { error: 'no such layer' }, 404);
					res.setHeader('Content-Type', 'image/png');
					res.setHeader('Cache-Control', 'no-cache');
					return res.end(image);
				}
				if (url.pathname === '/api/books')
					return json(res, await books(Object.fromEntries(url.searchParams)));
				if (url.pathname === '/api/stage') {
					const game = games.find((one) => one.id === url.searchParams.get('game'));
					if (!game) return json(res, { error: 'no such game' }, 404);
					if (req.method === 'POST') startStage(game);
					return json(res, await stageStatus(game));
				}
			} catch (error) {
				return json(res, { error: String(error?.stack ?? error) }, 500);
			}
			next();
		});
	},
});
