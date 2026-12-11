import { stateBet } from 'state-shared';

import { crewState } from './crewState.svelte';
import { stateXstateDerived } from './stateXstate';

// What the game shows, for the headless checks (tools/play): the crew layer and the dial, the
// last amounts the win screens showed, and the book events played in the round. Read through
// window.__safeJob on the dev server; nothing in the game reads it back.
export const shown = {
	win: '',
	winLevel: '',
	outro: '',
	outroTitle: '',
	outroLevel: '',
	intro: '',
	events: [] as string[],
	times: [] as [string, number][],
};

export const exposeDebug = () => {
	(window as unknown as { __safeJob: unknown }).__safeJob = {
		crew: crewState,
		shown,
		idle: () => stateXstateDerived.isIdle(),
		// the round's win as the HUD shows it, in book amounts
		win: () => stateBet.winBookEventAmount,
		balance: () => stateBet.balanceAmount,
	};
};
