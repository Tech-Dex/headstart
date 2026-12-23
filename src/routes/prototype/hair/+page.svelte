<script lang="ts">
	// PROTOTYPE, never merged. Question: do the locks still fit when the head changes shape and when the neck
	// and torso are there, and what happens to them while a slider is dragged? Ticket "Hair on a changed head and neck".
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { NEUTRAL, type Shape } from '#lib/guides/head/field.ts';
	import { STYLES } from '#lib/guides/head/prototype/looks.ts';
	import { LIMITS, NECK, type Neck } from '#lib/guides/head/prototype/neck.ts';
	import { allAt, SETTINGS, shown, STARTS } from '#lib/guides/head/prototype/shapes.ts';
	import {
		createFigures,
		FULL,
		ROUGH,
		type Figures,
		type Parts,
		type Style,
		type View
	} from '../neck/figures.ts';
	import Figure from '../neck/Figure.svelte';

	const TABS = {
		starts: 'Man and Woman',
		extremes: 'Ears, jaw, cheekbones',
		poses: 'Neck and shoulders',
		try: 'Try it'
	};
	const VIEWS: Record<string, View> = {
		front: { yaw: 0, up: 0 },
		'three-quarter': { yaw: 35, up: -5 },
		side: { yaw: 90, up: 0 },
		back: { yaw: 180, up: 0 }
	};
	const params = page.url.searchParams;
	let tab = $state((params.get('variant') ?? 'starts') as keyof typeof TABS);
	let style = $state((params.get('style') ?? 'Long') as Style);
	let viewName = $state(params.get('view') ?? 'three-quarter');
	let close = $state(false);
	let own = $state<View>();
	const look = $derived({ strong: false, marks: false, close, style });
	let figures = $state.raw<Figures>();
	const widths: Record<string, number> = { Neutral: 1.2, Man: 1.27, Woman: 1.12 };
	const throats: Record<string, number> = { Man: 0.8 };
	const one = (name: keyof Shape, side: 1 | -1): [string, Partial<Shape>] => {
		const s = SETTINGS.find((s) => s.name === name)!;
		return [`${s.label} ${shown(s, side * s.most)}`, { [name]: side * s.most }];
	};
	const EXTREMES: [string, Partial<Shape>][] = [
		...(['earLength', 'earsOut', 'jawWidth', 'cheekbones'] as const).flatMap((n) => [
			one(n, -1),
			one(n, 1)
		]),
		['Every slider low', allAt(-1)],
		['Every slider high', allAt(1)]
	];
	const POSES: [string, Partial<Neck>][] = [
		['Straight', {}],
		['Turn 60°', { turn: 60 }],
		['Lean 30°', { lean: 30 }],
		['Turn 60°, lean 30° one way', { turn: 60, lean: 30 }],
		['Turn 60°, lean 30° other way', { turn: 60, lean: -30 }]
	];

	const WAYS = { grow: 'Grow again', keep: 'Keep the old hair', hide: 'Hide until release' };
	let way = $state<keyof typeof WAYS>((params.get('way') ?? 'grow') as keyof typeof WAYS);
	let shape = $state<Shape>({ ...NEUTRAL });
	let neck = $state<Neck>({ ...NECK });
	let live = $state.raw<Parts>();
	let shownShape = $state.raw<Partial<Shape>>({});
	let shownNeck = $state.raw<Neck>({ ...NECK });
	const times = $state<Record<string, number[]>>({ mesh: [], hair: [], full: [] });
	let busy = false;
	let wanted: number | undefined;
	let settle: ReturnType<typeof setTimeout>;
	onMount(() => {
		figures = createFigures(Math.min(6, Math.max(1, navigator.hardwareConcurrency - 2)));
		if (tab === 'try') void ask(FULL);
	});
	function choose(next: Partial<{ tab: keyof typeof TABS; style: Style; view: string }>) {
		tab = next.tab ?? tab;
		style = next.style ?? style;
		viewName = next.view ?? viewName;
		own = undefined;
		replaceState(`?variant=${tab}&style=${style}&view=${viewName}`, {});
		if (tab === 'try') void ask(FULL);
	}
	// the newest wins: one build at a time, never a queue
	async function ask(h: number) {
		wanted = h;
		if (busy || !figures) return;
		busy = true;
		while (wanted) {
			const now: number = wanted;
			wanted = undefined;
			const [s, n] = [{ ...shape }, { ...neck }];
			const from = performance.now();
			const meshes = Promise.all([
				figures.head(s, now),
				figures.neck(s, n, now, false),
				figures.torso(s, n)
			]).then((all) => ({ all, ms: performance.now() - from }));
			const growing = style !== 'None' && (now === FULL || way === 'grow');
			const [{ all, ms }, hair, brows] = await Promise.all([
				meshes,
				growing ? figures.hair(s, n, style, false) : undefined,
				figures.brows(s)
			]);
			times[now === FULL ? 'full' : 'mesh']!.push(ms);
			if (hair) times.hair!.push(hair.waited);
			performance.measure(now === FULL ? 'full' : 'rough', { start: from, end: from + ms });
			if (hair) performance.measure('hair', { start: from, end: from + hair.waited });
			const old = way === 'keep' && now !== FULL && style !== 'None' ? live : undefined;
			live = {
				head: all[0].geometry,
				neck: all[1].geometry,
				torso: all[2].geometry,
				brows: brows.geometry,
				hair: hair?.geometry ?? old?.hair,
				grown: hair ? n : old?.grown
			};
			[shownShape, shownNeck] = [s, n];
		}
		busy = false;
	}
	function changed() {
		void ask(ROUGH);
		clearTimeout(settle);
		settle = setTimeout(() => void ask(FULL), 200);
	}
	const middle = (all: number[]) =>
		all.length ? `${all.toSorted((a, b) => a - b)[all.length >> 1]!.toFixed(0)} ms` : 'none yet';
	let hold: { x: number; y: number } | undefined;
	function drag(event: PointerEvent) {
		if (!hold) return;
		const from = own ?? VIEWS[viewName]!;
		own = {
			yaw: from.yaw + (event.clientX - hold.x) * 0.4,
			up: Math.max(-90, Math.min(90, from.up - (event.clientY - hold.y) * 0.4))
		};
		hold = { x: event.clientX, y: event.clientY };
	}
</script>

<svelte:head><title>PROTOTYPE hair on a changed head and neck</title></svelte:head>
<svelte:window onpointermove={drag} onpointerup={() => (hold = undefined)} />

{#snippet row(items: [string, Partial<Shape>, Partial<Neck>, View][], size: number)}
	<div class="row">
		{#each items as [label, s, n, view] (label)}
			<Figure figures={figures!} shape={s} neck={n} view={own ?? view} {look} {label} {size} />
		{/each}
	</div>
{/snippet}

<main class="body">
	<p class="small">
		PROTOTYPE, never merged. Drag a figure to turn it.
		<label><input type="checkbox" bind:checked={close} /> Close-up of the neck</label>
	</p>
	<nav class="ui">
		{#each Object.entries(TABS) as [name, label] (name)}
			<button
				aria-pressed={tab === name}
				onclick={() => choose({ tab: name as keyof typeof TABS })}
			>
				{label}
			</button>
		{/each}
	</nav>
	<nav class="ui">
		{#each STYLES as name (name)}
			<button aria-pressed={style === name} onclick={() => choose({ style: name })}>{name}</button>
		{/each}
	</nav>
	{#if tab !== 'starts'}
		<nav class="ui">
			{#each Object.keys(VIEWS) as name (name)}
				<button aria-pressed={viewName === name} onclick={() => choose({ view: name })}>
					{name}
				</button>
			{/each}
		</nav>
	{/if}
	{#if figures}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			onpointerdown={(e) =>
				e.target instanceof HTMLCanvasElement ? (hold = { x: e.clientX, y: e.clientY }) : undefined}
		>
			{#if tab === 'starts'}
				{#each Object.entries(STARTS) as [name, s] (name)}
					{@render row(
						Object.entries(VIEWS).map(([v, view]) => [
							`${name}, ${v}`,
							s,
							{ width: widths[name]!, throat: throats[name] ?? 0 },
							view
						]),
						310
					)}
				{/each}
			{:else if tab === 'extremes'}
				{@render row(
					EXTREMES.map(([label, s]) => [label, s, {}, VIEWS[viewName]!]),
					245
				)}
			{:else if tab === 'poses'}
				{#each [viewName, viewName === 'back' ? 'front' : 'back'] as v (v)}
					{@render row(
						POSES.map(([label, n]) => [`${label}, ${v}`, {}, n, VIEWS[v]!]),
						245
					)}
				{/each}
			{:else}
				<div class="try">
					<div class="sliders">
						<p>
							While dragging:
							{#each Object.entries(WAYS) as [name, label] (name)}
								<button
									aria-pressed={way === name}
									onclick={() => (way = name as keyof typeof WAYS)}
								>
									{label}
								</button>
							{/each}
						</p>
						{#each Object.entries(STARTS) as [name, s] (name)}
							<button
								onclick={() => {
									shape = { ...s };
									neck.width = widths[name]!;
									neck.throat = throats[name] ?? 0;
									void ask(FULL);
								}}
							>
								{name}
							</button>
						{/each}
						{#each ['turn', 'lean'] as const as name (name)}
							<label class="small">
								{name === 'turn' ? 'Head turned' : 'Head leaned'} <output>{neck[name]}°</output>
								<input
									type="range"
									data-name={name}
									min={-LIMITS[name]}
									max={LIMITS[name]}
									value={neck[name]}
									oninput={(e) => {
										neck[name] = e.currentTarget.valueAsNumber;
										changed();
									}}
								/>
							</label>
						{/each}
						{#each SETTINGS.filter((s) => ['Face', 'Ears'].includes(s.feature)) as s (s.name)}
							<label class="small">
								{s.label} <output>{shown(s, shape[s.name])}</output>
								<input
									type="range"
									data-name={s.name}
									min={-s.most}
									max={s.most}
									step={s.most / 50}
									value={shape[s.name]}
									oninput={(e) => {
										shape[s.name] = e.currentTarget.valueAsNumber;
										changed();
									}}
								/>
							</label>
						{/each}
					</div>
					<div>
						<p id="times">
							Middle time: rough head and neck {middle(times.mesh!)}, full {middle(times.full!)},
							hair
							{middle(times.hair!)}
						</p>
						{#if live}
							<Figure
								{figures}
								shape={shownShape}
								neck={shownNeck}
								parts={live}
								view={own ?? VIEWS[viewName]!}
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
	.sliders label,
	.sliders input {
		display: block;
		width: 100%;
	}
</style>
