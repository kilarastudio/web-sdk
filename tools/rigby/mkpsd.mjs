// Packs a folder of layers (layers.json + one .rgba per layer) into a layered PSD that `rigby import-psd` reads.
// Layers come in draw order, back to front. A layer with "rig": false stays out (a guide, a reference).
// Usage: node mkpsd.mjs LAYERS_DIR OUT.psd     (RIGBY_HOME = the editor folder; build.py sets it)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [dir, out] = process.argv.slice(2);
const { writePsdBuffer } = await import(
	pathToFileURL(path.join(process.env.RIGBY_HOME, 'node_modules/ag-psd/dist/index.js')).href
);
const m = JSON.parse(fs.readFileSync(path.join(dir, 'layers.json')));
const children = m.layers
	.filter((l) => l.rig !== false)
	.map((l) => ({
		name: l.name,
		left: l.left,
		top: l.top,
		right: l.left + l.width,
		bottom: l.top + l.height,
		imageData: {
			width: l.width,
			height: l.height,
			data: new Uint8ClampedArray(fs.readFileSync(path.join(dir, `${l.name}.rgba`))),
		},
	}));
const psd = {
	width: m.width,
	height: m.height,
	children,
	imageData: {
		width: m.width,
		height: m.height,
		data: new Uint8ClampedArray(m.width * m.height * 4),
	},
};
fs.writeFileSync(out, writePsdBuffer(psd));
console.log(out, children.length, 'layers');
