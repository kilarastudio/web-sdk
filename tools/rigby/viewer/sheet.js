// Rigby sheet: every character of a game on one page, each with a button per animation, to check a whole set on a
// phone. ?c=H1,H2,S,rabbit_sit picks the characters (assets/<name>/, built with tools/rigby/build.py --view);
// ?fit=0.7 is the share of its box a drawing takes (the rest is room for hops and growth). The thin frame in each
// box is the drawing's own canvas (one cell for a symbol), so what leaves the cell shows.
import * as PIXI from './lib/pixi.min.mjs';
import { rigbyPixi } from './lib/rigby2d-pixi.mjs';

const q = new URLSearchParams(location.search);
const names = (q.get('c') || '').split(',').filter(Boolean);
const fit = parseFloat(q.get('fit') || '0.7');
const grid = document.getElementById('grid');
const note = document.getElementById('note');
if (!names.length) {
	note.textContent = 'Tambahkan ?c=nama,nama,… ke alamat.';
	throw new Error('no characters');
}

const { loadRigby, RigbySkeleton } = rigbyPixi(PIXI);
const app = new PIXI.Application();
await app.init({
	width: 10,
	height: 10,
	backgroundAlpha: 0,
	antialias: true,
	autoDensity: true,
	resolution: Math.min(window.devicePixelRatio || 1, 2),
	preference: 'webgl',
});
const frames = new PIXI.Graphics();
app.stage.addChild(frames);

let speed = 1;
let loop = false;
const items = [];
const failed = [];
await Promise.all(
	names.map(async (name, index) => {
		try {
			const base = `./assets/${name}/`;
			const meta = await (await fetch(base + 'meta.json')).json();
			const data = await loadRigby(`${base}${name}.skel`, `${base}${name}.atlas`);
			items[index] = { name, meta, data };
		} catch (error) {
			console.error(error);
			failed.push(name);
		}
	}),
);

const seconds = (value) => `${(Math.round(value * 100) / 100).toString().replace('.', ',')} d`;

for (const item of items.filter(Boolean)) {
	const card = document.createElement('div');
	card.className = 'card' + (item.meta.width > item.meta.height * 1.5 ? ' wide' : '');
	const art = document.createElement('div');
	art.className = 'art';
	art.style.aspectRatio = `${item.meta.width} / ${item.meta.height}`;
	const meta = document.createElement('div');
	meta.className = 'meta';
	const label = document.createElement('span');
	label.textContent = item.name;
	const info = document.createElement('small');
	meta.append(label, info);
	const anims = document.createElement('div');
	anims.className = 'anims';
	card.append(art, meta, anims);
	grid.appendChild(card);

	const rig = new RigbySkeleton(item.data, { ticker: app.ticker });
	app.stage.addChild(rig);
	Object.assign(item, { art, info, anims, rig, current: '' });
	for (const animation of item.data.animationNames) {
		const button = document.createElement('button');
		button.textContent = animation;
		button.onclick = () => play(item, animation);
		anims.appendChild(button);
	}
	// a tap on the drawing plays the last animation again
	art.onclick = () => item.current && play(item, item.current);
}
grid.appendChild(app.canvas);

function play(item, animation) {
	if (!item.rig.hasAnimation(animation)) return;
	item.current = animation;
	item.rig.timeScale = speed;
	item.rig.play(animation, loop, 0.06);
	item.info.textContent = `${animation} · ${seconds(item.rig.animationDuration(animation) ?? 0)}`;
	for (const button of item.anims.children)
		button.classList.toggle('on', button.textContent === animation);
}

// one button per animation name that any character has: plays it on all that have it
const all = document.getElementById('all');
const shared = [...new Set(items.filter(Boolean).flatMap((item) => item.data.animationNames))];
const order = ['win', 'win_big', 'idle', 'land', 'wait', 'trigger', 'win_sleep', 'stir', 'start'];
shared.sort((a, b) => ((order.indexOf(a) + 99) % 99) - ((order.indexOf(b) + 99) % 99));
for (const animation of shared) {
	const button = document.createElement('button');
	button.textContent = animation;
	button.onclick = () => {
		for (const item of items.filter(Boolean)) play(item, animation);
		for (const other of all.querySelectorAll('button'))
			other.classList.toggle('on', other === button);
	};
	all.appendChild(button);
}

for (const button of document.querySelectorAll('button[data-speed]'))
	button.onclick = () => {
		speed = parseFloat(button.dataset.speed);
		for (const item of items.filter(Boolean)) item.rig.timeScale = speed;
		for (const other of document.querySelectorAll('button[data-speed]'))
			other.classList.toggle('on', other === button);
	};
const loopButton = document.getElementById('loop');
loopButton.onclick = () => {
	loop = !loop;
	loopButton.classList.toggle('on', loop);
	for (const item of items.filter(Boolean)) if (item.current) play(item, item.current);
};
document.getElementById('stop').onclick = () => {
	for (const item of items.filter(Boolean)) {
		item.rig.stop();
		item.current = '';
		item.info.textContent = '';
		for (const button of item.anims.children) button.classList.remove('on');
	}
	for (const other of all.querySelectorAll('button')) other.classList.remove('on');
};
for (const button of document.querySelectorAll('button[data-size]'))
	button.onclick = () => {
		const small = button.dataset.size === 'small';
		document.body.classList.toggle('small', small);
		// a phone shows a cell about 72 px wide: a 104 px box at the default fit
		document.documentElement.style.setProperty('--art', small ? '104px' : '150px');
		grid.style.gridTemplateColumns = small ? 'repeat(auto-fill, 104px)' : '';
		for (const other of document.querySelectorAll('button[data-size]'))
			other.classList.toggle('on', other === button);
	};
for (const button of document.querySelectorAll('button[data-bg]'))
	button.onclick = () => document.documentElement.style.setProperty('--cell', button.dataset.bg);

// the canvas covers the grid; every rig stands in its card's box, on the box's floor
function layout() {
	const width = grid.clientWidth;
	const height = grid.clientHeight;
	app.renderer.resize(width, height);
	const origin = grid.getBoundingClientRect();
	frames.clear();
	for (const item of items.filter(Boolean)) {
		const box = item.art.getBoundingClientRect();
		const scale = (box.width / item.meta.width) * fit;
		const x = box.left - origin.left + box.width / 2;
		const y = box.top - origin.top + box.height - (box.height * (1 - fit)) / 3;
		item.rig.scale.set(scale);
		item.rig.position.set(x, y);
		frames
			.rect(
				x - (item.meta.width * scale) / 2,
				y - item.meta.height * scale,
				item.meta.width * scale,
				item.meta.height * scale,
			)
			.stroke({ color: 0x1f2a44, alpha: 0.18, width: 1 });
	}
}
new ResizeObserver(layout).observe(grid);
layout();

note.textContent =
	'Bingkai tipis = kanvas gambar (satu sel untuk simbol). Ketuk gambar untuk mengulang. ' +
	'Gerak yang dibuat kode di game (huruf miring saat idle, simbol meredup, bulu trigger, sapuan kolom) tidak ada di halaman ini.' +
	(failed.length ? ` Gagal dimuat: ${failed.join(', ')}.` : '');
window.__sheet = { items, play };
