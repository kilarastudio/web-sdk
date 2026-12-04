// What Kilara Studio (apps/studio) and a game's stage page say to each other through postMessage.
// The stage is the game's own dev server page opened with ?studio, inside the studio's frame.

export type StageOptions = {
	hud: boolean;
	turbo: boolean;
	reduced: boolean;
};

// a book event as the game's math writes it; each game knows its own types
export type StudioBookEvent = { index?: number; type: string; [key: string]: unknown };

export type ToStage =
	| { kind: 'play'; events: StudioBookEvent[]; mode?: string }
	| { kind: 'clock'; speed?: number; paused?: boolean }
	| { kind: 'step'; ms?: number }
	| { kind: 'options'; options: Partial<StageOptions> }
	| { kind: 'action'; name: string; args?: unknown }
	| { kind: 'reload' };

export type StageAction = { name: string; label: string; group?: string };

export type FromStage =
	| { kind: 'ready'; game: string; actions: StageAction[] }
	| { kind: 'event'; index: number; type: string; t: number }
	| { kind: 'played'; t: number }
	| { kind: 'busy'; busy: boolean }
	| { kind: 'time'; t: number; paused: boolean; speed: number }
	| { kind: 'error'; message: string };
