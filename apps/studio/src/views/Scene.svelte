<script lang="ts">
	import { onMount } from 'svelte';

	import { findBooks, type Book, type BookEvent } from '../lib/api';
	import { stageUrl, type Game, type Preset } from '../lib/games';
	import StageGate from '../lib/StageGate.svelte';
	import BoardEditor from '../scene/BoardEditor.svelte';

	// The game put together in the studio: the game's own stage (its dev server with ?studio) at
	// one or more screen sizes, playing a run of book events made here - from a real book of the
	// math, cut down and edited (the board painted cell by cell), or written by hand - on a clock
	// that can stop, step a frame and run slow.
	type Props = { game: Game };
	const { game }: Props = $props();

	const SCREENS = [
		{ id: 'phone', label: 'Phone', width: 390, height: 844 },
		{ id: 'phoneWide', label: 'Phone sideways', width: 844, height: 390 },
		{ id: 'tablet', label: 'Tablet', width: 820, height: 1180 },
		{ id: 'desktop', label: 'Desktop', width: 1280, height: 720 },
	];
	type StageAction = { name: string; label: string; group?: string };
	type Message =
		| { kind: 'ready'; game: string; actions: StageAction[] }
		| { kind: 'event'; index: number; type: string; t: number }
		| { kind: 'played'; t: number }
		| { kind: 'busy'; busy: boolean }
		| { kind: 'time'; t: number; paused: boolean; speed: number }
		| { kind: 'error'; message: string };

	const saved = (key: string, fallback: unknown) => {
		try {
			return JSON.parse(localStorage.getItem(`studio:${game.id}:${key}`) ?? '') ?? fallback;
		} catch {
			return fallback;
		}
	};
	const save = (key: string, value: unknown) =>
		localStorage.setItem(`studio:${game.id}:${key}`, JSON.stringify(value));

	let screens = $state<string[]>(saved('screens', ['phone', 'desktop']));
	let events = $state<(BookEvent & { off?: boolean })[]>(saved('events', []));
	let mode = $state<string>(saved('mode', game.modes[0]));
	let source = $state<string>(saved('source', ''));
	$effect(() => save('screens', screens));
	$effect(() => save('events', events));
	$effect(() => save('mode', mode));
	$effect(() => save('source', source));

	let options = $state({ hud: false, turbo: false, reduced: false });
	let speed = $state(1);
	let paused = $state(false);
	let readyCount = $state(0);
	let actions = $state<StageAction[]>([]);
	let busy = $state(false);
	let clockTime = $state(0);
	let log = $state<{ t: number; text: string; bad?: boolean }[]>([]);
	let open = $state<number | undefined>();
	let draft = $state('');
	let draftError = $state('');
	let reloadKey = $state(0);

	// books
	let books = $state<Book[]>([]);
	let searching = $state(false);
	let searchNote = $state('');
	let query = $state({ has: '', min: '', max: '', id: '' });

	const frames: Record<string, HTMLIFrameElement> = {};
	// plain copies: the page's reactive state cannot cross into the frames as it is
	const post = (target: Window | null | undefined, message: unknown) =>
		target?.postMessage({ studio: $state.snapshot(message) }, '*');
	const send = (message: unknown) => {
		for (const id of screens) post(frames[id]?.contentWindow, message);
	};
	const sendOptions = () => {
		send({ kind: 'options', options });
		send({ kind: 'clock', speed, paused });
	};

	onMount(() => {
		const onmessage = (event: MessageEvent) => {
			const message = (event.data as { studio?: Message })?.studio;
			if (!message) return;
			const lead = frames[screens[0]]?.contentWindow;
			const fromLead = event.source === lead;
			if (message.kind === 'ready') {
				readyCount++;
				actions = message.actions;
				// a frame that has just loaded takes the studio's options
				post(event.source as Window, { kind: 'options', options });
				post(event.source as Window, { kind: 'clock', speed, paused });
				return;
			}
			if (!fromLead) return;
			if (message.kind === 'time') clockTime = message.t;
			else if (message.kind === 'busy') busy = message.busy;
			else if (message.kind === 'event')
				log = [...log, { t: message.t, text: `${message.index} ${message.type}` }];
			else if (message.kind === 'played') log = [...log, { t: message.t, text: 'done' }];
			else if (message.kind === 'error')
				log = [...log, { t: clockTime, text: message.message, bad: true }];
		};
		window.addEventListener('message', onmessage);
		return () => window.removeEventListener('message', onmessage);
	});

	const play = (from = 0) => {
		const run = events
			.slice(from)
			.filter((event) => !event.off)
			.map(({ off: _, ...event }) => event);
		if (!run.length) return;
		log = [];
		send({ kind: 'play', events: run, mode });
	};

	const reload = () => {
		readyCount = 0;
		log = [];
		reloadKey++;
	};

	const load = (book: Book, name: string) => {
		events = book.events.map((event) => ({ ...event }));
		source = `${name} · ${mode} book ${book.id} · ${book.payout}×`;
		open = undefined;
	};

	const search = async (preset?: Preset) => {
		if (preset) {
			mode = preset.mode;
			query = {
				has: preset.has ?? '',
				min: String(preset.min ?? ''),
				max: String(preset.max ?? ''),
				id: '',
			};
		}
		searching = true;
		searchNote = '';
		try {
			const result = await findBooks({ math: game.math, mode, ...query, limit: 30 });
			books = result.books;
			searchNote =
				result.error ??
				`${result.books.length} found in the first ${result.read?.toLocaleString()} books`;
			if (preset && result.books[0]) load(result.books[0], preset.name);
		} catch (error) {
			searchNote = String(error);
		}
		searching = false;
	};

	const openEvent = (index: number) => {
		open = open === index ? undefined : index;
		if (open !== undefined) {
			const { off: _, ...event } = events[open];
			draft = JSON.stringify(event, null, 2);
			draftError = '';
		}
	};

	const applyDraft = () => {
		if (open === undefined) return;
		try {
			events[open] = { ...JSON.parse(draft), off: events[open].off };
			draftError = '';
		} catch (error) {
			draftError = String(error);
		}
	};

	const summary = (event: BookEvent) => {
		const parts: string[] = [];
		for (const key of ['amount', 'totalFs', 'winLevel', 'gameType', 'number'])
			if (key in event) parts.push(`${key} ${event[key]}`);
		if (Array.isArray(event.wins)) parts.push(`${event.wins.length} wins`);
		return parts.join(' · ');
	};

	const toggleScreen = (id: string) => {
		const next = screens.includes(id) ? screens.filter((one) => one !== id) : [...screens, id];
		screens = SCREENS.map((screen) => screen.id).filter((one) => next.includes(one));
		if (!screens.length) screens = [id];
		readyCount = 0;
	};

	// each frame is the screen's real size, scaled down to share the room
	let room = $state({ width: 800, height: 600 });
	const scale = $derived.by(() => {
		const shown = SCREENS.filter((screen) => screens.includes(screen.id));
		const totalWidth =
			shown.reduce((sum, screen) => sum + screen.width, 0) + (shown.length - 1) * 24;
		const tallest = Math.max(...shown.map((screen) => screen.height));
		return Math.min(1, (room.width - 32) / totalWidth, (room.height - 48) / tallest) || 0.3;
	});

	const onkeydown = (event: KeyboardEvent) => {
		if ((event.target as HTMLElement).closest('input, textarea, select')) return;
		if (event.key === ' ') {
			paused = !paused;
			send({ kind: 'clock', paused });
		} else if (event.key === '.' || event.key === 'ArrowRight') {
			paused = true;
			send({ kind: 'clock', paused: true });
			send({ kind: 'step' });
		} else if (event.key === 'Enter') play();
		else return;
		event.preventDefault();
	};
</script>

<svelte:window {onkeydown} />

<div class="view">
	<section class="main">
		<header class="row">
			<div class="row seg">
				{#each SCREENS as screen}
					<button class:on={screens.includes(screen.id)} onclick={() => toggleScreen(screen.id)}
						>{screen.label}</button
					>
				{/each}
			</div>
			<span class="sep"></span>
			<button
				class:on={paused}
				onclick={() => {
					paused = !paused;
					send({ kind: 'clock', paused });
				}}
				title="Space"
			>
				{paused ? 'Paused' : 'Pause'}
			</button>
			<button
				onclick={() => {
					paused = true;
					send({ kind: 'clock', paused: true });
					send({ kind: 'step' });
				}}
				title="→ or .">Frame ▶</button
			>
			<button
				onclick={() => {
					paused = true;
					send({ kind: 'clock', paused: true });
					send({ kind: 'step', ms: 100 });
				}}>+0.1 s</button
			>
			<div class="row seg">
				{#each [0.1, 0.25, 0.5, 1, 2] as one}
					<button
						class:on={speed === one}
						onclick={() => {
							speed = one;
							send({ kind: 'clock', speed });
						}}>{one}×</button
					>
				{/each}
			</div>
			<span class="mono time">{(clockTime / 1000).toFixed(2)} s</span>
			<span class="sep"></span>
			<label class="row"
				><input type="checkbox" bind:checked={options.hud} onchange={sendOptions} /> HUD</label
			>
			<label class="row"
				><input type="checkbox" bind:checked={options.turbo} onchange={sendOptions} /> Turbo</label
			>
			<label class="row"
				><input type="checkbox" bind:checked={options.reduced} onchange={sendOptions} /> Reduced motion</label
			>
			<span class="spacer"></span>
			<button onclick={reload}>Reload stage</button>
		</header>
		<div class="frames" bind:clientWidth={room.width} bind:clientHeight={room.height}>
			<StageGate {game}>
				{#key reloadKey}
					<div class="row screens">
						{#each SCREENS.filter((screen) => screens.includes(screen.id)) as screen (screen.id)}
							<figure style:width="{screen.width * scale}px">
								<div
									class="frame"
									style:width="{screen.width * scale}px"
									style:height="{screen.height * scale}px"
								>
									<iframe
										bind:this={frames[screen.id]}
										title="{game.name} {screen.label}"
										src={stageUrl(game)}
										style:width="{screen.width}px"
										style:height="{screen.height}px"
										style:transform="scale({scale})"
									></iframe>
								</div>
								<figcaption class="faint">
									{screen.label}
									{screen.width}×{screen.height} · {Math.round(scale * 100)}%
								</figcaption>
							</figure>
						{/each}
					</div>
				{/key}
			</StageGate>
		</div>
	</section>

	<aside>
		<div class="block">
			<h3>Templates (real books)</h3>
			<div class="row presets">
				{#each game.presets as preset}
					<button onclick={() => search(preset)} disabled={searching}>{preset.name}</button>
				{/each}
			</div>
			<details>
				<summary class="muted">Find a book</summary>
				<div class="find">
					<label
						>Mode <select bind:value={mode}
							>{#each game.modes as one}<option>{one}</option>{/each}</select
						></label
					>
					<label
						>Has events <input
							placeholder="freeSpinTrigger,tumbleBoard"
							bind:value={query.has}
						/></label
					>
					<label
						>Payout × <input placeholder="min" bind:value={query.min} size="5" /> to
						<input placeholder="max" bind:value={query.max} size="5" /></label
					>
					<label>Or book id <input bind:value={query.id} size="8" /></label>
					<button onclick={() => search()} disabled={searching}
						>{searching ? 'Reading books…' : 'Find'}</button
					>
				</div>
			</details>
			{#if searchNote}<p class="faint">{searchNote}</p>{/if}
			{#if books.length}
				<div class="books">
					{#each books as book}
						<button onclick={() => load(book, 'Book')} title={book.types.join(', ')}>
							<span class="mono">#{book.id}</span>
							<strong>{book.payout}×</strong>
							<span class="faint">{book.length} events</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<div class="block grow">
			<div class="row">
				<h3>Events</h3>
				<span class="spacer"></span>
				<select bind:value={mode} title="bet mode the stage plays in"
					>{#each game.modes as one}<option>{one}</option>{/each}</select
				>
				<button
					class="go"
					onclick={() => play()}
					disabled={busy || !readyCount || !events.length}
					title="Enter"
				>
					{busy
						? 'Playing…'
						: !readyCount
							? 'Stage loading…'
							: events.length
								? 'Play'
								: 'Pick a template'}
				</button>
			</div>
			{#if source}<p class="faint">{source}</p>{/if}
			<ol class="events">
				{#each events as event, index}
					<li class:off={event.off} class:open={open === index}>
						<div class="row line">
							<input
								type="checkbox"
								checked={!event.off}
								onchange={() => (events[index].off = !events[index].off)}
								title="play this event"
							/>
							<button class="name" onclick={() => openEvent(index)}>
								<span class="mono faint">{index}</span>
								<strong>{event.type}</strong>
								<span class="faint">{summary(event)}</span>
							</button>
							<button class="small" onclick={() => play(index)} title="play from here">▶</button>
							<button
								class="small"
								onclick={() => {
									events = events.toSpliced(index, 1);
									open = undefined;
								}}
								title="remove">✕</button
							>
						</div>
						{#if open === index}
							<div class="edit">
								{#if Array.isArray(event.board)}
									<BoardEditor
										{game}
										board={event.board as { name: string }[][]}
										onchange={(board) => {
											events[index] = { ...events[index], board };
											const { off: _, ...plain } = events[index];
											draft = JSON.stringify(plain, null, 2);
										}}
									/>
								{/if}
								<textarea rows="12" bind:value={draft}></textarea>
								<div class="row">
									<button onclick={applyDraft}>Apply JSON</button>
									<button
										onclick={() => {
											events = events.toSpliced(
												index + 1,
												0,
												structuredClone($state.snapshot(events[index])),
											);
										}}>Duplicate</button
									>
									{#if draftError}<span class="bad">{draftError}</span>{/if}
								</div>
							</div>
						{/if}
					</li>
				{:else}
					<li class="faint empty">Pick a template, or a book, to start from.</li>
				{/each}
			</ol>
			<div class="row">
				<button
					onclick={() => {
						events = [...events, { type: 'setWin', amount: 1500, winLevel: 6 }];
						openEvent(events.length - 1);
					}}>+ setWin</button
				>
				<button
					onclick={() => {
						events = [...events, { type: 'setTotalWin', amount: 1500 }];
					}}>+ setTotalWin</button
				>
				<button
					onclick={() => {
						events = [];
						source = '';
						open = undefined;
					}}>Clear</button
				>
			</div>
		</div>

		{#if actions.length}
			<div class="block">
				<h3>Game buttons</h3>
				{#each [...new Set(actions.map((action) => action.group ?? ''))] as group}
					<div class="row presets">
						<span class="faint">{group}</span>
						{#each actions.filter((action) => (action.group ?? '') === group) as action}
							<button onclick={() => send({ kind: 'action', name: action.name })}
								>{action.label}</button
							>
						{/each}
					</div>
				{/each}
			</div>
		{/if}

		<div class="block">
			<h3>Timeline</h3>
			<ol class="log mono">
				{#each log as entry}
					<li class:bad={entry.bad}>
						<span class="faint">{(entry.t / 1000).toFixed(2)}s</span>
						{entry.text}
					</li>
				{:else}
					<li class="faint">When each event starts, on the stage's clock.</li>
				{/each}
			</ol>
		</div>
	</aside>
</div>

<style>
	.view {
		height: 100%;
		display: grid;
		grid-template-columns: 1fr 400px;
	}

	.main {
		min-width: 0;
		display: flex;
		flex-direction: column;
	}

	header {
		padding: 10px 14px;
		border-bottom: 1px solid var(--line);
		gap: 8px;
	}

	.seg {
		gap: 2px;
	}

	.sep {
		width: 1px;
		height: 20px;
		background: var(--line);
	}

	.spacer {
		flex: 1;
	}

	.time {
		min-width: 64px;
		color: var(--muted);
	}

	.frames {
		flex: 1;
		min-height: 0;
		overflow: auto;
		background: #0c0d10;
	}

	.screens {
		padding: 16px;
		gap: 24px;
		align-items: flex-start;
		flex-wrap: nowrap;
		justify-content: center;
		min-height: 100%;
	}

	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.frame {
		overflow: hidden;
		position: relative;
		outline: 1px solid var(--line);
	}

	iframe {
		border: 0;
		transform-origin: 0 0;
		position: absolute;
		left: 0;
		top: 0;
		background: #000;
	}

	figcaption {
		font-size: 11px;
	}

	aside {
		border-left: 1px solid var(--line);
		background: var(--panel);
		overflow: auto;
		display: flex;
		flex-direction: column;
	}

	.block {
		padding: 12px 14px;
		border-bottom: 1px solid var(--line);
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.presets {
		gap: 4px;
	}

	.find {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding-top: 8px;
	}

	.find label {
		display: flex;
		gap: 6px;
		align-items: center;
		color: var(--muted);
	}

	.find input:not([size]) {
		flex: 1;
	}

	summary {
		cursor: pointer;
	}

	.books {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 3px;
		max-height: 180px;
		overflow: auto;
	}

	.books button {
		display: flex;
		gap: 6px;
		justify-content: space-between;
		padding: 4px 6px;
	}

	.go {
		background: var(--accent);
		color: #15121f;
		min-width: 70px;
	}

	.events {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.events li {
		background: var(--raised);
		border-radius: var(--radius);
	}

	.events li.off {
		opacity: 0.45;
	}

	.events li.open {
		box-shadow: inset 2px 0 0 var(--accent);
	}

	.line {
		gap: 4px;
		padding: 2px 4px;
		flex-wrap: nowrap;
	}

	.name {
		flex: 1;
		min-width: 0;
		display: flex;
		gap: 8px;
		background: none;
		text-align: left;
		padding: 4px;
		overflow: hidden;
	}

	.name .faint {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.small {
		padding: 3px 7px;
		background: none;
		color: var(--muted);
	}

	.edit {
		padding: 8px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.empty {
		padding: 10px;
		background: none !important;
	}

	.log {
		list-style: none;
		margin: 0;
		padding: 0;
		max-height: 200px;
		overflow: auto;
	}

	.log li.bad,
	.bad {
		color: var(--bad);
		white-space: pre-wrap;
	}

	p {
		margin: 0;
		font-size: 12px;
	}
	/* a phone: the stage on top, the events under it, the page scrolls */
	@media (max-width: 820px) {
		.view {
			grid-template-columns: 1fr;
			height: auto;
		}

		.frames {
			height: 62vh;
			flex: none;
		}

		aside {
			border-left: 0;
			border-top: 1px solid var(--line);
			overflow: visible;
		}
	}
</style>
