<script lang="ts" module>
	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		| { type: 'freeSpinIntroUpdate'; line: string; extra: string };
</script>

<script lang="ts">
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { FadeContainer } from 'components-pixi';
	import { stateBetDerived } from 'state-shared';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';
	import { Container, Text } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { FONT, GREY } from '../game/constants';
	import PressToContinue from './PressToContinue.svelte';

	// Grey box: the Auction is announced with its lots, its respins and where the bid meter starts.
	// It goes on by itself after a moment; a press goes on at once.
	const context = getContext();

	const HOLD = 2600;

	let show = $state(false);
	let line = $state('');
	let extra = $state('');
	let oncomplete = $state(() => {});

	context.eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => (show = true),
		freeSpinIntroHide: () => (show = false),
		freeSpinIntroUpdate: async (emitterEvent) => {
			line = emitterEvent.line;
			extra = emitterEvent.extra;
			await Promise.race([
				waitForResolve((resolve) => (oncomplete = resolve)),
				waitForTimeout(HOLD / stateBetDerived.timeScale()),
			]);
		},
	});
</script>

<FadeContainer {show}>
	<CanvasSizeRectangle backgroundColor={0x000000} backgroundAlpha={0.75} />

	<MainContainer>
		<Container
			x={context.stateGameDerived.boardLayout().x}
			y={context.stateGameDerived.boardLayout().y}
		>
			<Text
				anchor={0.5}
				y={-110}
				text="THE AUCTION"
				style={{ fontFamily: FONT, fontSize: 96, fontWeight: '800', fill: GREY.text }}
			/>
			<Text
				anchor={0.5}
				y={10}
				text={line}
				style={{ fontFamily: FONT, fontSize: 56, fontWeight: '700', fill: GREY.text }}
			/>
			<Text
				anchor={0.5}
				y={90}
				text={extra}
				style={{ fontFamily: FONT, fontSize: 44, fontWeight: '600', fill: GREY.muted }}
			/>
		</Container>
	</MainContainer>

	<PressToContinue onpress={() => oncomplete()} />
</FadeContainer>
