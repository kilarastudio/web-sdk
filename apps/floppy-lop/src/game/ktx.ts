import * as PIXI from 'pixi.js';

import { assetUrl } from './art.svelte';

// Hardware-compressed texture formats that PixiJS's Basis/KTX2 worker can transcode into.
// If a device supports none of these, we skip .ktx2 (and avoid loading the WASM transcoder) and
// load the .webp directly instead.
const KTX2_HARDWARE_FORMATS = new Set([
	'bc7-rgba-unorm',
	'astc-4x4-unorm',
	'etc2-rgba8unorm',
	'bc3-rgba-unorm',
]);

let configured = false;
let hardwareSupport: Promise<boolean> | undefined;

// PixiJS's KTX2 loader runs inside a blob: Web Worker, so transcoder and texture URLs must be
// absolute rather than relative `./assets/...` paths.
const absoluteAssetUrl = (path: string) => new URL(assetUrl(path), window.location.href).href;

const configureKtxTranscoder = () => {
	if (configured || typeof window === 'undefined') return;
	configured = true;
	PIXI.extensions.add(PIXI.loadKTX2);
	PIXI.setKTXTranscoderPath({
		jsUrl: absoluteAssetUrl('assets/ktx/libktx.js'),
		wasmUrl: absoluteAssetUrl('assets/ktx/libktx.wasm'),
	});
};

export const supportsHardwareKtx2 = (): Promise<boolean> => {
	if (typeof window === 'undefined') return Promise.resolve(false);
	hardwareSupport ??= PIXI.getSupportedCompressedTextureFormats()
		.then((formats) => formats.some((format) => KTX2_HARDWARE_FORMATS.has(format)))
		.catch(() => false);
	return hardwareSupport;
};

// Loads `<pathWithoutExt>.ktx2` when the GPU supports hardware-compressed textures (4× less VRAM
// via BC7/ASTC/ETC2/BC3), falling back seamlessly to `<pathWithoutExt>.webp` if unsupported or on
// any transcoder/fetch error.
export const loadCompressedTexture = async (pathWithoutExt: string): Promise<PIXI.Texture> => {
	if (await supportsHardwareKtx2()) {
		configureKtxTranscoder();
		try {
			const texture = await PIXI.Assets.load<PIXI.Texture | null>(
				absoluteAssetUrl(`${pathWithoutExt}.ktx2`),
			);
			if (texture?.source) return texture;
		} catch {
			// Fall back to WebP if the KTX2 file or worker fails.
		}
	}
	return PIXI.Assets.load<PIXI.Texture>(assetUrl(`${pathWithoutExt}.webp`));
};
