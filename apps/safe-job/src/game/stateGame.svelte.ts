import { createGetWinLevelDataByWinLevelAlias } from 'utils-shared/winLevel';

import type { GameType, RawSymbol } from './types';
import { stateLayoutDerived } from './stateLayout';
import { winLevelMap } from './winLevelMap';
import { eventEmitter } from './eventEmitter';
import { SCATTER_LAND_SOUND_MAP } from './constants';

// the reels themselves are in game/reels.svelte.ts
export const stateGame = $state({
	gameType: 'basegame' as GameType,
	scatterCounter: 0,
	// how long a symbol's win swell takes, as a share of its usual time (many lines run faster)
	winPace: 1,
});

const scatterLandIndex = () => {
	if (stateGame.scatterCounter > 5) return 5;
	if (stateGame.scatterCounter < 1) return 1;
	return stateGame.scatterCounter as 1 | 2 | 3 | 4 | 5;
};

// a symbol has dropped into its cell
const onSymbolLand = (rawSymbol: RawSymbol) => {
	if (rawSymbol.name === 'S') {
		eventEmitter.broadcast({ type: 'soundScatterCounterIncrease' });
		eventEmitter.broadcast({
			type: 'soundOnce',
			name: SCATTER_LAND_SOUND_MAP[scatterLandIndex()],
		});
	}
};

export const { getWinLevelDataByWinLevelAlias } = createGetWinLevelDataByWinLevelAlias({
	winLevelMap,
});

export const stateGameDerived = {
	onSymbolLand,
	boardLayout: stateLayoutDerived.boardLayout,
	scatterLandIndex,
	getWinLevelDataByWinLevelAlias,
};
