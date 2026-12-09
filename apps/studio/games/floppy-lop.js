// Floppy Lop in Kilara Studio. Every path is from the stake-engine workspace root.
const APP = 'web-sdk/apps/floppy-lop';
const OUT = 'output/floppy-lop';
const SYMBOLS = ['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'S'];
const RABBITS = ['rabbit_sit', 'rabbit_lie'];

export default {
	id: 'floppy-lop',
	name: 'Floppy Lop',
	math: 'floppy_lop',
	stage: { package: 'floppy-lop', port: 3054, path: '/?studio' },
	modes: ['base', 'pillow_hunt', 'flop_spin', 'flop_time', 'snuggle', 'fluffle'],
	// what a cell can hold on the board editor
	board: { cols: 5, rows: 5, padding: 1 },
	palette: [...SYMBOLS, 'W'],

	symbols: SYMBOLS.map((id) => ({
		id,
		art: `${APP}/static/assets/art/symbols/${id}.webp`,
		ref: `${OUT}/final/ref/${id}.png`,
		rig: id,
		// every drawing the symbol went through: first draft, edits, layer cuts
		drafts: `${OUT}/final/sym/${id}-*.png`,
		// the rig's parts (tools/rigby layers: layers.json + raw .rgba)
		layers: `${OUT}/rig/${id}/layers`,
	})),

	// skeleton rigs, as the game loads them; their animations are read from the .skel
	rigs: [
		...SYMBOLS.map((name) => ({ name, group: 'Symbols' })),
		...RABBITS.map((name) => ({ name, group: 'Rabbit' })),
	].map((rig) => ({
		...rig,
		skel: `${APP}/static/assets/rig/${rig.name}.skel`,
		atlas: `${APP}/static/assets/rig/${rig.name}.atlas`,
		cell: 512,
	})),
	sheets: [
		{
			name: 'flop',
			group: 'Rabbit',
			note: 'Sitting to lying, painted (2026-12-07), 43 frames of 600x320, played by its progress table in 0.95 s (game/rabbits.svelte.ts)',
			json: `${APP}/static/assets/sheet/flop.json`,
			image: `${APP}/static/assets/sheet/flop.webp`,
		},
		{
			name: 'roll',
			group: 'Rabbit',
			note: 'The lying rabbit rolls once right round (belly to belly) and settles when a win crosses it, painted (2026-12-07), 39 frames of 600x320, played by its progress table in 1.35 s (game/rabbits.svelte.ts)',
			json: `${APP}/static/assets/sheet/roll.json`,
			image: `${APP}/static/assets/sheet/roll.webp`,
		},
	],

	// templates for the scene: real books from the math, picked by what they hold
	presets: [
		{ name: 'Small win', mode: 'base', min: 0.5, max: 3 },
		{ name: 'Big win', mode: 'base', min: 15 },
		{ name: 'Rabbit flop', mode: 'base', has: 'rabbitFlop' },
		{ name: 'Pillow trigger', mode: 'base', has: 'freeSpinTrigger' },
		{ name: 'Pillow Hunt', mode: 'pillow_hunt', has: 'freeSpinTrigger' },
		{ name: 'Flop Time', mode: 'flop_time' },
		{ name: 'Flop Time retrigger', mode: 'flop_time', has: 'freeSpinRetrigger' },
		{ name: 'Fluffle big', mode: 'fluffle', min: 500 },
	],

	references: [
		{ title: 'Symbol refs', dir: `${OUT}/final/ref` },
		{ title: 'Symbol drafts', dir: `${OUT}/final/sym` },
		{ title: 'Style tests', dir: `${OUT}/final/style` },
		{ title: 'Animation brief', dir: `${OUT}/final/brief` },
		{ title: 'Background', dir: `${OUT}/final/bg/v7` },
		{ title: 'Board', dir: `${OUT}/final/board` },
		{ title: 'Flop sheet', dir: `${OUT}/seq/flop-painted` },
		{ title: 'Roll sheet', dir: `${OUT}/seq/roll-painted` },
		{ title: 'Concept', dir: `${OUT}/concept` },
		{ title: 'Background concept', dir: `${OUT}/bg-concept` },
		{ title: 'Mockup', dir: `${OUT}/mockup` },
		{ title: 'Reports', dir: 'reports', match: 'floppy-lop' },
	],
	docs: [
		{ title: 'Style', path: `${APP}/docs/style.md` },
		{ title: 'Animation brief', path: `${APP}/docs/animation-brief.md` },
		{ title: 'Math', path: 'math-sdk/games/floppy_lop/MATH.md' },
		{ title: 'Kilara style', path: 'web-sdk/docs/kilara/style-kilara.md' },
		{ title: 'Game workflow', path: 'web-sdk/docs/kilara/game-workflow.md' },
	],

	// Each asset's way from reference to the game. A step is done when its files exist; it is
	// stale when the step before it changed after it did (the later files are older).
	pipeline: {
		steps: ['Reference', 'Drawing', 'Layers', 'Rig build', 'In game'],
		assets: [
			...SYMBOLS.map((id) => ({
				name: id,
				group: 'Symbols',
				steps: {
					Reference: `${OUT}/final/ref/${id}.png`,
					Drawing: `${OUT}/final/sym/${id}-*.png`,
					Layers: `${OUT}/rig/${id}/layers/*`,
					'Rig build': `${OUT}/rig/${id}/build/out/${id}.*`,
					'In game': `${APP}/static/assets/rig/${id}.*`,
				},
			})),
			...RABBITS.map((id) => ({
				name: id,
				group: 'Rabbit',
				steps: {
					Reference: `${OUT}/final/rabbit/parts/*`,
					Layers: `${OUT}/rig/${id}/layers/*`,
					'Rig build': `${OUT}/rig/${id}/build/out/${id}.*`,
					'In game': `${APP}/static/assets/rig/${id}.*`,
				},
			})),
			{
				name: 'flop sheet',
				group: 'Rabbit',
				steps: {
					Reference: `${OUT}/seq/flop-painted/first.png`,
					Drawing: `${OUT}/seq/flop-painted/last.png`,
					Layers: `${OUT}/seq/flop-painted/*.mp4`,
					'Rig build': `${OUT}/seq/flop-painted/flop.webp`,
					'In game': `${APP}/static/assets/sheet/flop.webp`,
				},
			},
			{
				name: 'roll sheet',
				group: 'Rabbit',
				steps: {
					Reference: `${OUT}/seq/roll-painted/first.png`,
					Layers: `${OUT}/seq/roll-painted/*.mp4`,
					'Rig build': `${OUT}/seq/roll-painted/roll.webp`,
					'In game': `${APP}/static/assets/sheet/roll.webp`,
				},
			},
			// the painted background (v7): one plate and its loose layers for each time of day
			...['day', 'flop'].map((time) => ({
				name: `background ${time}`,
				group: 'Background',
				steps: {
					Reference: `${OUT}/bg-concept/*`,
					Drawing: `${OUT}/final/bg/v7/plate-${time}-*.png`,
					Layers: `${OUT}/final/bg/v7/tree-*.png`,
					'In game': `${APP}/static/assets/bg/${time}/*`,
				},
			})),
		],
	},
};
