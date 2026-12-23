<script lang="ts">
	// PROTOTYPE, never merged. Question: does the neck look right on the real head, how does it follow a turn
	// and a lean, and does the mesh keep up? Ticket "Neck on the real form".
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import type { BufferGeometry } from 'three';
	import type { Shape } from '#lib/guides/head/field.ts';
	import { LIMITS, NECK, type Neck } from '#lib/guides/head/prototype/neck.ts';
	import { NEUTRAL } from '#lib/guides/head/field.ts';
	import { STARTS } from '#lib/guides/head/prototype/shapes.ts';
	import {
		bend,
		createFigures,
		FULL,
		ROUGH,
		type Built,
		type Figures,
		type Parts,
		type View
	} from './figures.ts';
	import Figure from './Figure.svelte';

	const TABS = {
		look: 'The neck',
		moves: 'Turn and lean',
		pit: 'Place of the pit',
		width: 'Neck width',
		strength: 'Strength',
		jaw: 'Chin and jaw',
		try: 'Try it'
	};
	const VIEWS: Record<string, View> = {
		front: { yaw: 0, up: 0 },
		'three-quarter': { yaw: 35, up: -5 },
		side: { yaw: 90, up: 0 },
		back: { yaw: 180, up: 0 }
	};
	const params = page.url.searchParams;
	let tab = $state((params.get('variant') ?? 'look') as keyof typeof TABS);
	let strong = $state(params.get('light') !== 'stage');
	let marks = $state(params.has('marks'));
	let close = $state(params.has('close'));
	let own = $state<View | undefined>(
		params.has('yaw')
			? { yaw: Number(params.get('yaw')), up: Number(params.get('up') ?? 0) }
			: undefined
	);
	const look = $derived({ strong, marks, close });
	let figures = $state.raw<Figures>();
	const widths: Record<string, number> = { Neutral: 1.2, Man: 1.27, Woman: 1.12 };
	const throats: Record<string, number> = { Man: 0.8 };

	const MOVES: [string, Partial<Neck>][] = [
		['Straight', {}],
		['Turn 30°', { turn: 30 }],
		['Turn 45°', { turn: 45 }],
		['Turn 60°', { turn: 60 }],
		['Turn 75°', { turn: 75 }],
		['Lean 20°', { lean: 20 }],
		['Lean 30°', { lean: 30 }],
		['Lean 45°', { lean: 45 }],
		['Turn 60°, lean 30° one way', { turn: 60, lean: 30 }],
		['Turn 60°, lean 30° other way', { turn: 60, lean: -30 }],
		['Turn 45°, lean 20° one way', { turn: 45, lean: 20 }],
		['Turn 45°, lean 20° other way', { turn: 45, lean: -20 }]
	];
	const JAWS: [string, Partial<Shape>][] = [
		['Neutral', {}],
		['Man', STARTS.Man],
		['Woman', STARTS.Woman],
		['Longest, widest', { chinLength: 0.1, chinWidth: 0.2, jawWidth: 0.1 }],
		['Shortest, narrowest', { chinLength: -0.1, chinWidth: -0.2, jawWidth: -0.1 }]
	];

	// Try it: the body's place on the screen, and the head against it
	let shapeName = $state<keyof typeof STARTS>('Neutral');
	let neck = $state<Neck>({ ...NECK });
	let body = $state<View>({ yaw: 25, up: -5 });
	let limits = $state({ ...LIMITS });
	let part = $state<'Both' | 'Head' | 'Body'>('Head');
	let bent = $state(params.has('bent'));
	let live = $state.raw<Parts>();
	let rest: { geometry: BufferGeometry; turn: number; lean: number } | undefined;
	let times = $state<{ rough: number[]; full: number[]; bent: number[] }>({
		rough: [],
		full: [],
		bent: []
	});
	let busy = false;
	let wanted: number | undefined;
	let settle: ReturnType<typeof setTimeout>;

	onMount(() => {
		figures = createFigures(Math.min(4, Math.max(1, navigator.hardwareConcurrency - 2)));
		if (tab === 'try') void ask(FULL);
	});
	function choose(name: keyof typeof TABS) {
		tab = name;
		own = undefined;
		replaceState(`?variant=${name}`, {});
		if (name === 'try') void ask(FULL);
	}
	// the newest pose wins: one mesh at a time, never a queue
	async function ask(h: number) {
		wanted = h;
		if (busy) return;
		busy = true;
		while (wanted) {
			const now: number = wanted;
			wanted = undefined;
			const shape = STARTS[shapeName];
			const pose = { ...neck };
			const [head, built, torso]: [Built, Built, Built | undefined] = await Promise.all([
				figures!.head(shape),
				figures!.neck(shape, pose, now, bent),
				bent ? undefined : figures!.torso(shape, pose)
			]);
			rest?.geometry.dispose();
			rest = {
				geometry: built.geometry,
				turn: bent ? 0 : pose.turn,
				lean: bent ? 0 : pose.lean
			};
			follow({ head: head.geometry, torso: torso?.geometry });
			const name = now === ROUGH ? 'rough' : 'full';
			times[name].push(built.waited);
			performance.measure(`${name} mesh`, {
				start: performance.now() - built.waited,
				end: performance.now()
			});
		}
		busy = false;
	}
	// until the next neck is ready, the last one is bent to where the head is now
	function follow(parts: Omit<Parts, 'neck'>) {
		const old = live?.neck;
		const same = rest!.turn === neck.turn && rest!.lean === neck.lean;
		const started = performance.now();
		live = { ...parts, neck: same ? rest!.geometry.clone() : bend(rest!.geometry, neck, rest) };
		if (!same) times.bent.push(performance.now() - started);
		old?.dispose();
	}
	function moved() {
		if (rest && live) follow(live);
		if (!bent) changed();
	}
	function changed() {
		void ask(ROUGH);
		clearTimeout(settle);
		settle = setTimeout(() => void ask(FULL), 150);
	}
	const middle = (all: number[]) =>
		all.length ? `${[...all].sort((a, b) => a - b)[all.length >> 1]!.toFixed(0)} ms` : 'none yet';
	const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));

	// a locked part stays where it is; the free part stops at the limit
	function turnPart(by: number) {
		if (part === 'Both') return void (body.yaw += by);
		const next = clamp(neck.turn + (part === 'Head' ? by : -by), limits.turn);
		if (part === 'Body') body.yaw -= next - neck.turn;
		neck.turn = next;
		moved();
	}
	function leanHead(value: number) {
		neck.lean = clamp(value, limits.lean);
		moved();
	}

	let hold: { x: number; y: number } | undefined;
	function drag(event: PointerEvent) {
		if (!hold) return;
		const [dx, dy] = [(event.clientX - hold.x) * 0.4, (event.clientY - hold.y) * 0.4];
		hold = { x: event.clientX, y: event.clientY };
		if (tab === 'try') {
			turnPart(dx);
			body.up = Math.max(-90, Math.min(90, body.up - dy));
			return;
		}
		const from = own ?? VIEWS['three-quarter']!;
		own = { yaw: from.yaw + dx, up: Math.max(-90, Math.min(90, from.up - dy)) };
	}
	const SLIDERS: [keyof Neck, string, number, number, number][] = [
		['pit', 'Pit in front of the ears (R)', 0.1, 0.4, 0.05],
		['width', 'Neck width (R)', 1, 1.4, 0.01],
		['muscles', 'Muscles', 0, 2, 0.1],
		['bones', 'Collarbones and pit', 0, 2, 0.1],
		['throat', "Adam's apple", 0, 2, 0.1],
		['vein', 'Vein', 0, 2, 0.1]
	];
</script>

<svelte:head><title>PROTOTYPE neck</title></svelte:head>
<svelte:window onpointermove={drag} onpointerup={() => (hold = undefined)} />

{#snippet row(items: [string, Partial<Shape>, Partial<Neck>, View, boolean?][], size: number)}
	<div class="row">
		{#each items as [label, shape, options, view, asBent] (label)}
			<Figure
				figures={figures!}
				{shape}
				neck={options}
				view={own ?? view}
				{look}
				{label}
				{size}
				bent={asBent}
			/>
		{/each}
	</div>
{/snippet}

<main class="body">
	<p class="small">
		PROTOTYPE, never merged. Drag a figure to turn it.
		<button onclick={() => (own = undefined)}>Reset the view</button>
		<label><input type="checkbox" bind:checked={strong} /> Strong side light</label>
		<label><input type="checkbox" bind:checked={marks} /> Marks</label>
		<label><input type="checkbox" bind:checked={close} /> Close-up</label>
	</p>
	<nav class="ui">
		{#each Object.entries(TABS) as [name, label] (name)}
			<button aria-pressed={tab === name} onclick={() => choose(name as keyof typeof TABS)}>
				{label}
			</button>
		{/each}
	</nav>
	{#if figures}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			onpointerdown={(e) =>
				e.target instanceof HTMLCanvasElement ? (hold = { x: e.clientX, y: e.clientY }) : undefined}
		>
			{#if tab === 'look'}
				{#each Object.keys(STARTS) as name (name)}
					{@render row(
						Object.entries(VIEWS).map(([v, view]) => [
							`${name}, ${v}`,
							STARTS[name as keyof typeof STARTS],
							{ width: widths[name]!, throat: throats[name] ?? 0 },
							view
						]),
						310
					)}
				{/each}
			{:else if tab === 'moves'}
				<p>
					Upper row: the neck is rebuilt at every pose. Lower row: one straight neck is bent. The
					face turns to the right of the page.
				</p>
				{#each [0, 4, 8] as from (from)}
					{#each [false, true] as asBent (asBent)}
						{@render row(
							MOVES.slice(from, from + 4).map(([label, options]) => [
								`${label}, ${asBent ? 'bent' : 'rebuilt'}`,
								{},
								options,
								VIEWS.front!,
								asBent
							]),
							310
						)}
					{/each}
				{/each}
			{:else if tab === 'pit'}
				{#each ['side', 'three-quarter'] as v (v)}
					{@render row(
						[0.1, 0.2, 0.3, 0.35, 0.4].map((pit) => [`${pit} R, ${v}`, {}, { pit }, VIEWS[v]!]),
						245
					)}
				{/each}
			{:else if tab === 'width'}
				{#each ['front', 'three-quarter', 'back'] as v (v)}
					{@render row(
						[1.05, 1.12, 1.2, 1.27, 1.35].map((width) => [
							`${width} R, ${v}`,
							{},
							{ width },
							VIEWS[v]!
						]),
						245
					)}
				{/each}
			{:else if tab === 'strength'}
				{#each [{}, { turn: 45 }] as pose (JSON.stringify(pose))}
					{#each ['front', 'three-quarter'] as v (v)}
						{@render row(
							[0, 0.5, 1, 1.5, 2].map((s) => [
								`Strength ${s}, ${v}${'turn' in pose ? ', turn 45°' : ''}`,
								{},
								{ muscles: s, bones: s, throat: s, vein: s, ...pose },
								VIEWS[v]!
							]),
							245
						)}
					{/each}
				{/each}
			{:else if tab === 'jaw'}
				{#each ['front', 'three-quarter', 'side'] as v (v)}
					{@render row(
						JAWS.map(([name, shape]) => [
							`${name}, ${v}`,
							shape,
							{ width: widths[name] ?? 1.2, throat: throats[name] ?? 0 },
							VIEWS[v]!
						]),
						245
					)}
				{/each}
			{:else}
				<div class="try">
					<div class="sliders">
						{#each Object.keys(STARTS) as name (name)}
							<button
								aria-pressed={shapeName === name}
								onclick={() => {
									shapeName = name as keyof typeof STARTS;
									neck.width = widths[name]!;
									neck.throat = throats[name] ?? 0;
									void ask(FULL);
								}}
							>
								{name}
							</button>
						{/each}
						<p>
							Dragging moves
							{#each ['Both', 'Head', 'Body'] as const as name (name)}
								<button aria-pressed={part === name} onclick={() => (part = name)}>{name}</button>
							{/each}
						</p>
						<label class="small">
							Head turned against the body <output>{neck.turn.toFixed(0)}°</output>
							<input
								type="range"
								min={-limits.turn}
								max={limits.turn}
								value={neck.turn}
								oninput={(e) => {
									neck.turn = e.currentTarget.valueAsNumber;
									moved();
								}}
							/>
						</label>
						<label class="small">
							Head leaned against the body <output>{neck.lean.toFixed(0)}°</output>
							<input
								type="range"
								min={-limits.lean}
								max={limits.lean}
								value={neck.lean}
								oninput={(e) => leanHead(e.currentTarget.valueAsNumber)}
							/>
						</label>
						<button
							onclick={() => {
								neck.turn = neck.lean = 0;
								moved();
							}}
						>
							Straight
						</button>
						{#each [['turn', 45, 77], ['lean', 20, 45]] as const as [name, min, max] (name)}
							<label class="small">
								Limit of the {name} <output>{limits[name]}°</output>
								<input type="range" {min} {max} bind:value={limits[name]} />
							</label>
						{/each}
						{#each SLIDERS as [name, label, min, max, step] (name)}
							<label class="small">
								{label} <output>{neck[name]}</output>
								<input
									type="range"
									{min}
									{max}
									{step}
									value={neck[name]}
									oninput={(e) => {
										neck[name] = e.currentTarget.valueAsNumber;
										changed();
									}}
								/>
							</label>
						{/each}
						<label>
							<input
								type="checkbox"
								checked={bent}
								onchange={(e) => {
									bent = e.currentTarget.checked;
									void ask(FULL);
								}}
							/> Only bend, never rebuild
						</label>
					</div>
					<div>
						<p id="times">
							Middle time: rough {middle(times.rough)} ({times.rough.length}), full {middle(
								times.full
							)}
							({times.full.length}), bend while waiting {middle(times.bent)} ({times.bent.length})
						</p>
						{#if live}
							<Figure
								{figures}
								shape={STARTS[shapeName]}
								{neck}
								parts={live}
								view={body}
								{look}
								size={720}
								label="Your figure"
							/>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</main>

<style>
	main {
		max-width: 1300px;
		margin: 0 auto;
		padding: var(--space-4);
	}
	.row,
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-block: var(--space-2);
	}
	button[aria-pressed='true'] {
		background: var(--ink);
		color: var(--on-ink);
	}
	button {
		padding: var(--space-1) var(--space-3);
	}
	.try {
		display: grid;
		grid-template-columns: 300px 1fr;
		gap: var(--space-4);
	}
	.sliders label {
		display: block;
	}
	.sliders input[type='range'] {
		display: block;
		width: 100%;
	}
</style>
