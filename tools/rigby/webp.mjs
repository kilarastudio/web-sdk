// A rig's atlas page (or any RGBA picture) as WebP, for a game to load: about a quarter of the
// PNG's size at quality 92, which is not told apart on screen (2026-12-06, Floppy Lop).
//
//   node tools/rigby/webp.mjs IN.png OUT.webp [QUALITY]
//
// sharp comes from the Rigby2D install (RIGBY_HOME), which the rig builds need anyway.
import { createRequire } from 'node:module';
import { join } from 'node:path';

const [input, output, quality = '92'] = process.argv.slice(2);
if (!input || !output) {
	console.error('usage: node webp.mjs IN.png OUT.webp [QUALITY]');
	process.exit(1);
}
const home = process.env.RIGBY_HOME;
if (!home) {
	console.error('webp.mjs: RIGBY_HOME is not set');
	process.exit(1);
}
const sharp = createRequire(join(home, 'package.json'))('sharp');
const info = await sharp(input)
	.webp({ quality: Number(quality), alphaQuality: 100, effort: 6 })
	.toFile(output);
console.log(output, info.width, 'x', info.height, Math.round(info.size / 1024), 'KB');
