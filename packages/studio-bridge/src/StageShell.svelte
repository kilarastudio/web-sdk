<script lang="ts" module>
	import { installClock } from './clock';

	// before anything on the page starts moving: the module loads ahead of the game's first frame
	installClock();

	// The stage has no game server: what a played event would tell it (end-round, event records)
	// is answered here, so a round plays out instead of stopping on a failed call.
	const pageFetch = window.fetch.bind(window);
	window.fetch = (input, init) => {
		const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		if (/\/(wallet|bet)\//.test(url))
			return Promise.resolve(
				new Response(JSON.stringify({ balance: { amount: 1_000_000_000, currency: 'USD' } }), {
					headers: { 'Content-Type': 'application/json' },
				}),
			);
		return pageFetch(input, init);
	};
</script>

<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';

	import { stateBet } from 'state-shared';

	import { clock, clockNow, realTimers, setPaused, setSpeed, step } from './clock';
	import type { FromStage, StageAction, StageOptions, StudioBookEvent, ToStage } from './protocol';

	// The frame round a game's stage page (the game's dev server with ?studio). The game's own
	// stage component puts the game in it and says when its art is in and how to play events; this
	// does the rest: the clock, the options, and the messages to and from Kilara Studio.
	type Props = {
		game: string;
		// the game's art is in and its loading screen can go
		ready: boolean;
		// called once, when `ready` first holds
		onready?: () => void;
		// plays one book event the game's way (its playBookEvent)
		playEvent: (event: StudioBookEvent, bookEvents: StudioBookEvent[]) => Promise<void>;
		// called before a run of events: the game puts its round state back (bet mode, win)
		beforePlay?: (mode: string | undefined) => void;
		// the game's own buttons: what the studio can ask of it besides events
		actions?: StageAction[];
		onaction?: (name: string, args: unknown) => Promise<void> | void;
		children: Snippet;
	};

	const props: Props = $props();

	const options = $state<StageOptions>({ hud: false, turbo: false, reduced: false });

	// reduced motion is the studio's switch here, not the computer's setting
	Object.defineProperty(prefersReducedMotion, 'current', {
		configurable: true,
		get: () => options.reduced,
	});

	const send = (message: FromStage) => window.parent?.postMessage({ studio: message }, '*');

	let busy = false;
	let startedAt = 0;
	const elapsed = () => Math.round(clockNow() - startedAt);

	const play = async (events: StudioBookEvent[], mode?: string) => {
		if (busy) return;
		busy = true;
		send({ kind: 'busy', busy: true });
		startedAt = clockNow();
		try {
			props.beforePlay?.(mode);
			const indexed = events.map((event, index) => ({ ...event, index: event.index ?? index }));
			for (const event of indexed) {
				send({ kind: 'event', index: event.index as number, type: event.type, t: elapsed() });
				await props.playEvent(event, indexed);
			}
			send({ kind: 'played', t: elapsed() });
		} catch (error) {
			send({ kind: 'error', message: String((error as Error)?.stack ?? error) });
		} finally {
			busy = false;
			send({ kind: 'busy', busy: false });
		}
	};

	const receive = async (message: ToStage) => {
		if (message.kind === 'play') await play(message.events, message.mode);
		else if (message.kind === 'clock') {
			if (message.speed !== undefined) setSpeed(message.speed);
			if (message.paused !== undefined) setPaused(message.paused);
		} else if (message.kind === 'step') step(message.ms);
		else if (message.kind === 'options') {
			Object.assign(options, message.options);
			stateBet.isTurbo = options.turbo;
		} else if (message.kind === 'action') {
			try {
				await props.onaction?.(message.name, message.args);
			} catch (error) {
				send({ kind: 'error', message: String((error as Error)?.stack ?? error) });
			}
		} else if (message.kind === 'reload') location.reload();
	};

	let announced = false;
	$effect(() => {
		if (!props.ready || announced) return;
		announced = true;
		props.onready?.();
		send({ kind: 'ready', game: props.game, actions: props.actions ?? [] });
	});

	onMount(() => {
		const onmessage = (event: MessageEvent) => {
			if (event.source !== window.parent) return;
			const message = (event.data as { studio?: ToStage })?.studio;
			if (message) receive(message);
		};
		const onerror = (event: ErrorEvent) => send({ kind: 'error', message: event.message });
		const onrejection = (event: PromiseRejectionEvent) =>
			send({ kind: 'error', message: String(event.reason?.stack ?? event.reason) });
		window.addEventListener('message', onmessage);
		window.addEventListener('error', onerror);
		window.addEventListener('unhandledrejection', onrejection);
		const ticker = realTimers.setInterval(
			() => send({ kind: 'time', t: elapsed(), paused: clock.paused, speed: clock.speed }),
			100,
		);
		return () => {
			window.removeEventListener('message', onmessage);
			window.removeEventListener('error', onerror);
			window.removeEventListener('unhandledrejection', onrejection);
			realTimers.clearInterval(ticker);
		};
	});
</script>

{@render props.children()}

<svelte:head>
	{#if !options.hud}
		<style>
			.hud,
			.hud * {
				visibility: hidden !important;
			}
		</style>
	{/if}
</svelte:head>
