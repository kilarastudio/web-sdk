<script lang="ts" module>
	export type EmitterEventMaxWin = { type: 'maxWinShow'; amount: number };
</script>

<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { backOut } from 'svelte/easing';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { Container, Text } from 'pixi-svelte';
	import { stateBetDerived, stateI18nDerived } from 'state-shared';
	import { waitForTimeout } from 'utils-shared/wait';
	import { bookEventAmountToCurrencyString } from 'utils-shared/amount';

	import config from '../game/config';
	import { getContext } from '../game/context';
	import { FONT, GREY } from '../game/constants';

	// Grey box: the max win is reached and the round stops where it stands. The words slam in over
	// the board, hold, and go; the Duel's end (or the round's) then shows the amount in full.
	const context = getContext();
	const t = stateI18nDerived.translate;
	const scale = new Tween(0);
	const alpha = new Tween(0);
	let amount = $state(0);

	context.eventEmitter.subscribeOnMount({
		maxWinShow: async (emitterEvent) => {
			amount = emitterEvent.amount;
			const speed = stateBetDerived.timeScale();
			scale.set(2.2, { duration: 0 });
			alpha.set(0, { duration: 0 });
			alpha.set(1, { duration: 160 / speed });
			await scale.set(1, { duration: 420 / speed, easing: backOut });
			await waitForTimeout(1600 / speed);
			await alpha.set(0, { duration: 260 / speed });
		},
	});
</script>

{#if alpha.current > 0}
	<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.7 * alpha.current} />
	<MainContainer>
		<Container
			x={context.stateGameDerived.boardLayout().x}
			y={context.stateGameDerived.boardLayout().y}
			scale={scale.current}
			alpha={alpha.current}
		>
			<Text
				anchor={0.5}
				y={-70}
				text={t('MAX WIN')}
				style={{
					fontFamily: FONT,
					fontSize: 130,
					fontWeight: '800',
					fill: GREY.text,
					stroke: { color: GREY.textDark, width: 12 },
				}}
			/>
			<Text
				anchor={0.5}
				y={40}
				text={`${stateI18nDerived.times(config.betModes.base.max_win)}  ·  ${bookEventAmountToCurrencyString(amount)}`}
				style={{ fontFamily: FONT, fontSize: 54, fontWeight: '700', fill: GREY.text }}
			/>
			<Text
				anchor={0.5}
				y={110}
				text={t('THE ROUND ENDS HERE')}
				style={{ fontFamily: FONT, fontSize: 36, fontWeight: '600', fill: GREY.muted }}
			/>
		</Container>
	</MainContainer>
{/if}
