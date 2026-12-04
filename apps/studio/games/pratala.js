// Pratala in Kilara Studio. Every path is from the stake-engine workspace root. Its symbols,
// board and effects are drawn by code (apps/pratala/src/pixel), so their motion is seen on the
// stage: the symbol gallery (?symbols) and the scene.
const APP = 'web-sdk/apps/pratala';
const OUT = 'output/pratala';
const SYMBOLS = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'];
// the eye's strips are poses side by side (game/dragonEye.ts), not a run of frames
const EYE = ['open', 'half', 'shut', 'alert', 'lookLeft', 'lookRight', 'lookDown'];
const file = (id) => (id === 'S' ? 'symbolScatter' : `symbol${id}`);

export default {
	id: 'pratala',
	name: 'Pratala',
	math: 'pratala',
	stage: { package: 'pratala', port: 3034, path: '/?studio', gallery: '/?symbols' },
	modes: ['base', 'ante', 'boost', 'bonus', 'super', 'hoard'],
	board: { cols: 6, rows: 5, padding: 1 },
	palette: SYMBOLS,
	pixelated: true,

	symbols: SYMBOLS.map((id) => ({
		id,
		art: `${APP}/art/symbols-64/${file(id)}.png`,
	})),

	rigs: [],
	sheets: [
		{
			name: 'dragon eye (base, wide)',
			group: 'Eye',
			strip: `${APP}/static/assets/eye/base-landscape-eye.png`,
			frames: EYE,
			fps: 2,
		},
		{
			name: 'dragon eye (base, tall)',
			group: 'Eye',
			strip: `${APP}/static/assets/eye/base-portrait-eye.png`,
			frames: EYE,
			fps: 2,
		},
		{
			name: 'dragon eye (bonus, wide)',
			group: 'Eye',
			strip: `${APP}/static/assets/eye/bonus-landscape-eye.png`,
			frames: EYE,
			fps: 2,
		},
	],
	videos: [
		{
			name: 'burn (wide)',
			group: 'Background',
			path: `${APP}/static/assets/backgrounds/burn-landscape.mp4`,
		},
		{
			name: 'burn (tall)',
			group: 'Background',
			path: `${APP}/static/assets/backgrounds/burn-portrait.mp4`,
		},
	],

	presets: [
		{ name: 'Small win', mode: 'base', min: 0.5, max: 3 },
		{ name: 'Tumble chain', mode: 'base', has: 'tumbleBoard', min: 5 },
		{ name: 'Glint strike', mode: 'base', has: 'glintStrike' },
		{ name: "Dragon's Gaze", mode: 'base', has: 'glintGaze' },
		{ name: 'Bonus trigger', mode: 'base', has: 'freeSpinTrigger' },
		{ name: 'Bonus (bought)', mode: 'bonus' },
		{ name: 'Hoard', mode: 'hoard', min: 200 },
		{ name: 'Big win', mode: 'base', min: 25 },
	],

	references: [
		{ title: 'Reference', dir: `${OUT}/acuan` },
		{ title: 'Art v2', dir: `${OUT}/art-v2` },
		{ title: 'In game', dir: `${OUT}/art-v2/ingame` },
		{ title: 'Intro', dir: `${OUT}/art-v2/intro` },
		{ title: 'Landing', dir: `${OUT}/art-v2/landing` },
		{ title: 'Board', dir: `${OUT}/art-v2/board` },
		{ title: 'Eye', dir: `${OUT}/art-v2/eye` },
		{ title: 'Logo', dir: `${OUT}/logo` },
		{ title: 'Tile', dir: `${OUT}/tile` },
		{ title: 'Blender renders', dir: `${OUT}/blender/renders` },
		{ title: 'Reviews', dir: 'reports/review', match: 'pratala' },
	],
	docs: [
		{ title: 'Style', path: `${APP}/docs/style.md` },
		{ title: 'Listing', path: `${APP}/docs/listing.md` },
		{ title: 'Math', path: 'math-sdk/games/pratala/MATH.md' },
		{ title: 'Kilara style', path: 'web-sdk/docs/kilara/style-kilara.md' },
		{ title: 'Game workflow', path: 'web-sdk/docs/kilara/game-workflow.md' },
	],

	pipeline: {
		steps: ['Reference', 'Drawing', 'Baked / exported', 'In game'],
		assets: [
			...SYMBOLS.map((id) => ({
				name: id,
				group: 'Symbols',
				steps: {
					Reference: `${OUT}/acuan/*`,
					Drawing: `${APP}/art/symbols-64/${file(id)}.png`,
					'Baked / exported': `${APP}/src/pixel/symbolArt.ts`,
					'In game': `${APP}/src/pixel/symbols.ts`,
				},
			})),
			...['landscape', 'portrait'].flatMap((format) =>
				['base', 'bonus'].map((set) => ({
					name: `hall ${set} ${format}`,
					group: 'Background',
					steps: {
						Reference: `${OUT}/acuan/*`,
						Drawing: `${OUT}/art-v2/hall-${format}*.png`,
						'In game': `${APP}/static/assets/backgrounds/${set}-${format}.png`,
					},
				})),
			),
			{
				name: 'dragon eye',
				group: 'Eye',
				steps: {
					Drawing: `${OUT}/art-v2/eye/sheet.png`,
					'In game': `${APP}/static/assets/eye/*.png`,
				},
			},
			{
				name: 'logo',
				group: 'UI',
				steps: {
					Reference: `${OUT}/acuan/acuan-logo-pixel.png`,
					Drawing: `${OUT}/logo/pratala-logo.png`,
					'In game': `${APP}/static/assets/ui/logo.png`,
				},
			},
			{
				name: 'fonts',
				group: 'UI',
				steps: { 'In game': `${APP}/static/assets/fonts/*` },
			},
			{
				name: 'sound',
				group: 'Sound',
				steps: { 'In game': `${APP}/static/assets/audio/*` },
			},
		],
	},
};
