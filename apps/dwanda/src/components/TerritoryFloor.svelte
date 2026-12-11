<script lang="ts">
	import { backOut, cubicOut } from 'svelte/easing';
	import { Graphics, type GraphicsProps } from 'pixi-svelte';

	import BoardContainer from './BoardContainer.svelte';
	import { SYMBOL_SIZE, SIDE_COLOR, MARK } from '../game/constants';
	import { territory, cellProgress, shownMark } from '../game/territory.svelte';

	type Pen = Parameters<GraphicsProps['draw']>[0];

	// Grey box: the territory's colour, on the board under the symbols. It belongs to the positions:
	// symbols fall through it. Phoenix territory is one colour, dragon territory the other, and a
	// Clash cell is both, cut corner to corner. How a cell changes is in game/territory.svelte.ts.
	const S = SYMBOL_SIZE;
	const INSET = 2;
	const ALPHA = 0.78;

	const draw = (graphics: Pen) => {
		const { clock, fade } = territory;
		territory.cells.forEach((reel, reelIndex) =>
			reel.forEach((cell, rowIndex) => {
				const mark = shownMark(cell, clock);
				if (mark === MARK.none) return;
				const moving = cell.motion !== 'none' && clock >= cell.at;
				const progress = cellProgress(cell, clock);
				const x = reelIndex * S;
				const y = rowIndex * S;

				if (mark !== MARK.clash) {
					// a side's colour grows out of the middle of the cell, a little past its size and back
					const grow = moving && cell.motion === 'mark' ? backOut(progress) : 1;
					const size = (S - INSET * 2) * grow;
					const color = mark === MARK.phoenix ? SIDE_COLOR.phoenix : SIDE_COLOR.dragon;
					graphics
						.rect(x + S / 2 - size / 2, y + S / 2 - size / 2, size, size)
						.fill({ color, alpha: ALPHA * fade });
					if (moving && cell.motion === 'mark' && progress < 1)
						graphics
							.rect(x + S / 2 - size / 2, y + S / 2 - size / 2, size, size)
							.fill({ color: 0xffffff, alpha: (1 - progress) * 0.75 * fade });

					return;
				}

				// a new Clash cell: the cell keeps what it had while the two colours come in from their
				// own sides, phoenix from the left and dragon from the right, and meet with a flash
				const making = moving && cell.motion === 'clash';
				const meet = making ? cubicOut(Math.min(1, progress / 0.4)) : 1;
				const slide = (1 - meet) * S * 0.9;
				if (making && meet < 1 && cell.fromMark !== MARK.none && cell.fromMark !== MARK.clash)
					graphics.rect(x + INSET, y + INSET, S - INSET * 2, S - INSET * 2).fill({
						color: cell.fromMark === MARK.phoenix ? SIDE_COLOR.phoenix : SIDE_COLOR.dragon,
						alpha: ALPHA * fade,
					});
				graphics
					.poly([
						x + INSET - slide,
						y + INSET,
						x + S - INSET - slide,
						y + INSET,
						x + INSET - slide,
						y + S - INSET,
					])
					.fill({ color: SIDE_COLOR.phoenix, alpha: 0.95 * fade });
				graphics
					.poly([
						x + S - INSET + slide,
						y + INSET,
						x + S - INSET + slide,
						y + S - INSET,
						x + INSET + slide,
						y + S - INSET,
					])
					.fill({ color: SIDE_COLOR.dragon, alpha: 0.95 * fade });
				if (making && progress >= 0.4 && progress < 1)
					graphics
						.rect(x, y, S, S)
						.fill({ color: 0xffffff, alpha: (1 - (progress - 0.4) / 0.6) * 0.95 * fade });
			}),
		);
	};
</script>

<BoardContainer>
	<Graphics {draw} />
</BoardContainer>
