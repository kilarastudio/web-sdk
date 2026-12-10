// @ts-ignore
import config from 'config-vite';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// The game's text in each language as a file of its own (static/locales/<lang>.json), so a player
// downloads the one language they read instead of all of them inside the page (src/i18n/language.ts
// fetches it; English stays in the page). Each file is the shared UI's catalog with the game's own
// on top, as the page used to merge them. Written when a build or the dev server starts, and
// again whenever a catalog changes.
const root = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const pixiLib = dirname(require.resolve('pixi.js'));
const eventEmitterPath = require.resolve('eventemitter3', { paths: [pixiLib] });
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

// Level A PixiJS 8 slim entry + @xmldom/xmldom browser shim:
// - Keeps WebGPU and WebGL (both dynamically imported by autoDetectRenderer so each device only
//   downloads the one renderer it uses), AlphaFilter, KTX2, BitmapText, Text, Graphics, Sprite,
//   Mesh/MeshPlane, NineSliceSprite, Events, Assets, and @rigby2d/pixi-js shader helpers.
// - Drops unused PixiJS subsystems that `import * as PIXI` would otherwise pull in: accessibility,
//   advanced-blend-modes, dom, text-html, CanvasRenderer, dds/basis/ktx v1, unused default filters
//   (blur/color-matrix/displacement/noise), webworkerExt, and @xmldom/xmldom.
const PIXI_SLIM_ID = '\0floppy-pixi-slim';
const XMLDOM_SHIM_ID = '\0floppy-xmldom-shim';
const CANVAS_STUB_ID = '\0floppy-canvas-renderer-stub';
const p = (rel) => JSON.stringify(join(pixiLib, rel));

const PIXI_SLIM_SOURCE = `
import { extensions } from ${p('extensions/Extensions.mjs')};
import { FilterSystem } from ${p('filters/FilterSystem.mjs')};
import { FilterPipe } from ${p('filters/FilterPipe.mjs')};
import ${p('rendering/init.mjs')};
import ${p('events/init.mjs')};
import ${p('spritesheet/init.mjs')};

extensions.add(FilterSystem, FilterPipe);

export { extensions, ExtensionType } from ${p('extensions/Extensions.mjs')};
export { Application } from ${p('app/Application.mjs')};
export { Assets, AssetsClass } from ${p('assets/Assets.mjs')};
export { Cache } from ${p('assets/cache/Cache.mjs')};
export { LoaderParserPriority } from ${p('assets/loader/parsers/LoaderParser.mjs')};
export { Resolver } from ${p('assets/resolver/Resolver.mjs')};
export { checkExtension } from ${p('assets/utils/checkExtension.mjs')};
export { copySearchParams } from ${p('assets/utils/copySearchParams.mjs')};
export { Color } from ${p('color/Color.mjs')};
export { loadKTX2 } from ${p('compressed-textures/ktx2/loadKTX2.mjs')};
export { setKTXTranscoderPath } from ${p('compressed-textures/ktx2/utils/setKTXTranscoderPath.mjs')};
export { DOMAdapter } from ${p('environment/adapter.mjs')};
export { AlphaFilter } from ${p('filters/defaults/alpha/AlphaFilter.mjs')};
export { Matrix } from ${p('maths/matrix/Matrix.mjs')};
export { Point } from ${p('maths/point/Point.mjs')};
export { Rectangle } from ${p('maths/shapes/Rectangle.mjs')};
export { Batcher } from ${p('rendering/batcher/shared/Batcher.mjs')};
export { compileHighShaderGlProgram, compileHighShaderGpuProgram } from ${p('rendering/high-shader/compileHighShaderToProgram.mjs')};
export { colorBit, colorBitGl } from ${p('rendering/high-shader/shader-bits/colorBit.mjs')};
export { generateTextureBatchBit, generateTextureBatchBitGl } from ${p('rendering/high-shader/shader-bits/generateTextureBatchBit.mjs')};
export { localUniformBit, localUniformBitGl } from ${p('rendering/high-shader/shader-bits/localUniformBit.mjs')};
export { roundPixelsBit, roundPixelsBitGl } from ${p('rendering/high-shader/shader-bits/roundPixelsBit.mjs')};
export { textureBit, textureBitGl } from ${p('rendering/high-shader/shader-bits/textureBit.mjs')};
export { getBatchSamplersUniformGroup } from ${p('rendering/renderers/gl/shader/getBatchSamplersUniformGroup.mjs')};
export { Buffer } from ${p('rendering/renderers/shared/buffer/Buffer.mjs')};
export { BufferUsage } from ${p('rendering/renderers/shared/buffer/const.mjs')};
export { fastCopy } from ${p('rendering/renderers/shared/buffer/utils/fastCopy.mjs')};
export { Geometry } from ${p('rendering/renderers/shared/geometry/Geometry.mjs')};
export { Shader } from ${p('rendering/renderers/shared/shader/Shader.mjs')};
export { TextureSource } from ${p('rendering/renderers/shared/texture/sources/TextureSource.mjs')};
export { Texture } from ${p('rendering/renderers/shared/texture/Texture.mjs')};
export { getSupportedCompressedTextureFormats } from ${p('rendering/renderers/shared/texture/utils/getSupportedCompressedTextureFormats.mjs')};
export { RendererType } from ${p('rendering/renderers/types.mjs')};
export { Container } from ${p('scene/container/Container.mjs')};
export { Graphics } from ${p('scene/graphics/shared/Graphics.mjs')};
export { GraphicsContext } from ${p('scene/graphics/shared/GraphicsContext.mjs')};
export { MeshPlane } from ${p('scene/mesh-plane/MeshPlane.mjs')};
export { Mesh } from ${p('scene/mesh/shared/Mesh.mjs')};
export { MeshGeometry } from ${p('scene/mesh/shared/MeshGeometry.mjs')};
export { Particle } from ${p('scene/particle-container/shared/Particle.mjs')};
export { ParticleContainer } from ${p('scene/particle-container/shared/ParticleContainer.mjs')};
export { AnimatedSprite } from ${p('scene/sprite-animated/AnimatedSprite.mjs')};
export { NineSliceSprite } from ${p('scene/sprite-nine-slice/NineSliceSprite.mjs')};
export { Sprite } from ${p('scene/sprite/Sprite.mjs')};
export { BitmapFont } from ${p('scene/text-bitmap/BitmapFont.mjs')};
export { BitmapText } from ${p('scene/text-bitmap/BitmapText.mjs')};
export { Text } from ${p('scene/text/Text.mjs')};
export { TextStyle } from ${p('scene/text/TextStyle.mjs')};
export { ViewContainer } from ${p('scene/view/ViewContainer.mjs')};
export { UPDATE_PRIORITY } from ${p('ticker/const.mjs')};
export { Ticker } from ${p('ticker/Ticker.mjs')};
export { path } from ${p('utils/path.mjs')};
export { default as EventEmitter } from ${JSON.stringify(eventEmitterPath)};
`;

const slimPixi = () => ({
	name: 'floppy-lop-slim-pixi',
	apply: 'build',
	enforce: 'pre',
	resolveId(source, importer) {
		if (source === '@xmldom/xmldom') return XMLDOM_SHIM_ID;
		if (source === 'pixi.js' && importer !== PIXI_SLIM_ID) return PIXI_SLIM_ID;
		if (
			source.endsWith('canvas/CanvasRenderer.mjs') &&
			importer?.includes('autoDetectRenderer.mjs')
		) {
			return CANVAS_STUB_ID;
		}
		return null;
	},
	load(id) {
		if (id === XMLDOM_SHIM_ID) return 'export const DOMParser = globalThis.DOMParser;';
		if (id === PIXI_SLIM_ID) return PIXI_SLIM_SOURCE;
		if (id === CANVAS_STUB_ID)
			return 'export class CanvasRenderer { init() { throw new Error("Canvas2D renderer disabled"); } }';
		return null;
	},
});

const base = config({ bundleStrategy: 'split' });

export default { ...base, plugins: [slimPixi(), ...base.plugins, localeFiles()] };
