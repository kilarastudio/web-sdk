// Rigby viewer: plays any character built with tools/rigby/build.py --view, at the size a player sees it.
// ?c=<name> picks the character (assets/<name>/), ?bg=9cc4dd the background, ?n=8 how many, ?fit=0.9 its share of a cell.
import * as PIXI from './lib/pixi.min.mjs';
import { rigbyPixi } from './lib/rigby2d-pixi.mjs';

const q = new URLSearchParams(location.search);
const name = q.get('c');
const stats = document.getElementById('stats');
if (!name) {
	stats.textContent = 'add ?c=<character name> to the address';
	throw new Error('no character');
}
const bg = parseInt(q.get('bg') || '9cc4dd', 16);
const fit = parseFloat(q.get('fit') || '0.9');
document.body.style.background = document.documentElement.style.background =
	'#' + bg.toString(16).padStart(6, '0');
document.title = `Rigby viewer: ${name}`;

const { loadRigby, RigbySkeleton } = rigbyPixi(PIXI);
const host = document.getElementById('stage');
const app = new PIXI.Application();
await app.init({
	resizeTo: host,
	background: bg,
	antialias: true,
	autoDensity: true,
	resolution: Math.min(window.devicePixelRatio || 1, 3),
	preference: 'webgl',
});
host.appendChild(app.canvas);
const base = `./assets/${name}/`;
const meta = await (await fetch(base + 'meta.json')).json(); // the drawing's canvas: the rig's origin is its bottom centre
const data = await loadRigby(`${base}${name}.skel`, `${base}${name}.atlas`);

const guides = new PIXI.Graphics();
const actors = new PIXI.Container();
app.stage.addChild(guides, actors);
let list = [],
	cells = [],
	loop = true,
	current = data.animationNames[0];

// each character gets a cell with the canvas's shape; the canvas is fitted into it
function layout() {
	const w = app.screen.width,
		h = app.screen.height,
		n = Math.max(1, list.length);
	let best = { s: 0, cols: 1 };
	for (let cols = 1; cols <= n; cols++) {
		const rows = Math.ceil(n / cols),
			s = Math.min(w / (cols * meta.width), h / (rows * meta.height));
		if (s > best.s) best = { s, cols };
	}
	const cw = meta.width * best.s,
		ch = meta.height * best.s,
		rows = Math.ceil(n / best.cols);
	const ox = (w - cw * best.cols) / 2,
		oy = (h - ch * rows) / 2;
	guides.clear();
	cells = [];
	list.forEach((v, i) => {
		const x = ox + (i % best.cols) * cw,
			y = oy + Math.floor(i / best.cols) * ch;
		guides.rect(x + 1, y + 1, cw - 2, ch - 2).stroke({ color: 0x1d2a44, alpha: 0.15, width: 1 });
		v.scale.set(best.s * fit);
		v.position.set(x + cw / 2, y + ch - (ch * (1 - fit)) / 2);
		cells.push({ x, y, width: cw, height: ch });
	});
}
function spawn(n, autoplay = true) {
	for (const v of list) v.destroy();
	list = [];
	for (let i = 0; i < n; i++) {
		const v = new RigbySkeleton(data, { ticker: app.ticker });
		actors.addChild(v);
		list.push(v);
	}
	layout();
	if (autoplay) play(current, loop);
}
function play(anim, looping = loop) {
	current = anim;
	list.forEach((v, i) =>
		setTimeout(() => v.play(anim, looping, 0.1), list.length > 1 ? i * 60 : 0),
	);
	for (const b of document.querySelectorAll('#anims button'))
		b.classList.toggle('on', b.textContent === anim);
}
const row = document.getElementById('anims');
for (const a of data.animationNames) {
	const b = document.createElement('button');
	b.textContent = a;
	b.onclick = () => play(a);
	row.appendChild(b);
}
for (const el of document.querySelectorAll('button[data-n]'))
	el.onclick = () => spawn(+el.dataset.n);
const loopBtn = document.getElementById('loop');
loopBtn.onclick = () => {
	loop = !loop;
	loopBtn.classList.toggle('on', loop);
	play(current, loop);
};
new ResizeObserver(layout).observe(host);
spawn(+(q.get('n') || 1));

// frame time: the mean and the worst frame of each second
let frames = 0,
	acc = 0,
	worst = 0,
	last = performance.now();
app.ticker.add(() => {
	const now = performance.now(),
		dt = now - last;
	last = now;
	frames++;
	acc += dt;
	worst = Math.max(worst, dt);
	if (acc >= 1000) {
		stats.textContent = `${Math.round((frames * 1000) / acc)} fps · mean ${(acc / frames).toFixed(1)} ms · worst ${worst.toFixed(0)} ms · ${list.length} × ${name} · ${app.renderer.name} · dpr ${app.renderer.resolution}`;
		window.__stats = { fps: (frames * 1000) / acc, mean: acc / frames, worst, count: list.length };
		frames = 0;
		acc = 0;
		worst = 0;
	}
});
// for frames.py: hold one character still and step it by hand
window.__viewer = {
	names: data.animationNames,
	spawn,
	play,
	list: () => list,
	cell: (i = 0) => cells[i],
	hold(anim, start = 0) {
		spawn(1, false);
		const v = list[0];
		v.autoUpdate = false;
		v.play(anim, false);
		v.update(start);
	},
	step(dt) {
		list[0].update(dt);
	},
};
