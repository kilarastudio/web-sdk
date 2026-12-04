// The game configs (games/*.js) as the page sees them.
// @ts-expect-error plain JS config, shared with the server
import { games as list } from '../../games/index.js';

export type SymbolEntry = {
	id: string;
	art: string;
	ref?: string;
	rig?: string;
	drafts?: string;
	layers?: string;
};
export type RigEntry = {
	name: string;
	group: string;
	skel: string;
	atlas: string;
	cell: number;
	fit?: number;
};
export type SheetEntry = {
	name: string;
	group: string;
	note?: string;
	json?: string;
	image?: string;
	strip?: string;
	frames?: string[];
	fps?: number;
};
export type VideoEntry = { name: string; group: string; path: string };
export type Preset = { name: string; mode: string; has?: string; min?: number; max?: number };
export type PipelineAsset = { name: string; group: string; steps: Record<string, string> };

export type Game = {
	id: string;
	name: string;
	math: string;
	stage: { package: string; port: number; path: string; gallery?: string };
	modes: string[];
	palette: string[];
	board: { cols: number; rows: number; padding?: number };
	pixelated?: boolean;
	symbols: SymbolEntry[];
	rigs: RigEntry[];
	sheets: SheetEntry[];
	videos?: VideoEntry[];
	presets: Preset[];
	references: { title: string; dir: string; match?: string }[];
	docs: { title: string; path: string }[];
	pipeline: { steps: string[]; assets: PipelineAsset[] };
};

export const games = list as Game[];

export const stageUrl = (game: Game, path = game.stage.path) =>
	`${location.protocol}//${location.hostname}:${game.stage.port}${path}`;
