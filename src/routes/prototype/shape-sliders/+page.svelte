<script lang="ts">
	// PROTOTYPE, never merged. Question: do the shape settings look right at their extremes, does the mesh keep
	// up, and does the Standard mark read on the Stage? Ticket "Shape sliders on the real form".
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import type { BufferGeometry } from 'three';
	import Stage from '#lib/components/Stage.svelte';
	import { NEUTRAL, type Shape } from '#lib/guides/head/field.ts';
	import {
		allAt,
		MIXED,
		SETTINGS,
		shown,
		STARTS,
		type Setting
	} from '#lib/guides/head/prototype/shapes.ts';
	import { HeadSettings } from '#lib/state/head.svelte.ts';
	import { createHeads, formOf, FULL, ROUGH, type Heads } from './heads.ts';
	import Head from './Head.svelte';
	import { markView, type Way } from './marks.ts';

	const TABS = {
		starts: 'Man and Woman',
		extremes: 'Each slider',
		mixed: 'Together',
		try: 'Try it',
		marks: 'Standard mark'
	};
	const VIEWS = {
		front: { yaw: 0, up: 0 },
		'three-quarter': { yaw: 35, up: -5 },
		side: { yaw: 90, up: 0 }
	};
	const FEATURES = ['Face', 'Eyes', 'Nose', 'Mouth', 'Ears'] as const;
	const params = page.url.searchParams;
	let tab = $state((params.get('variant') ?? 'starts') as keyof typeof TABS);
	let feature = $state((params.get('feature') ?? 'Face') as (typeof FEATURES)[number]);
	let strong = $state(params.get('light') !== 'stage');
	let heads = $state.raw<Heads>();
	let turn = $state<{ yaw: number; up: number }>();

	let shape = $state<Shape>({ ...NEUTRAL });
	let live = $state.raw<{ geometry: BufferGeometry; ms: number; waited: number; rough: boolean }>();
	let times = $state<{ rough: number[]; full: number[] }>({ rough: [], full: [] });
	let busy = false;
	let wanted: { form: string; h: number } | undefined;
	let settle: ReturnType<typeof setTimeout>;

	onMount(() => {
		heads = createHeads(Math.min(4, Math.max(1, navigator.hardwareConcurrency - 2)));
		ask(FULL);
	});
	function choose(name: keyof typeof TABS) {
		tab = name;
		turn = undefined;
		replaceState(`?variant=${name}`, {});
	}

	// the newest shape wins: one mesh at a time, never a queue
	async function ask(h: number) {
		wanted = { form: formOf(shape), h };
		if (busy) return;
		busy = true;
		while (wanted) {
			const now: { form: string; h: number } = wanted;
			wanted = undefined;
			const built = await heads!.build(now.form, now.h);
			const rough = now.h === ROUGH;
			live?.geometry.dispose();
			live = { ...built, rough };
			times[rough ? 'rough' : 'full'].push(built.waited);
			performance.measure(rough ? 'rough mesh' : 'full mesh', {
				start: performance.now() - built.waited,
				end: performance.now()
			});
		}
		busy = false;
	}
	function slide(name: keyof Shape, value: number) {
		shape[name] = value;
		void ask(ROUGH);
		clearTimeout(settle);
		settle = setTimeout(() => void ask(FULL), 150);
	}
	function start(values: Shape) {
		shape = { ...values };
		void ask(FULL);
	}
	const middle = (all: number[]) =>
		all.length ? `${[...all].sort((a, b) => a - b)[all.length >> 1]!.toFixed(0)} ms` : 'none yet';

	let hold: { x: number; y: number } | undefined;
	function drag(event: PointerEvent) {
		if (!hold) return;
		const from = turn ?? { yaw: 35, up: -5 };
		turn = {
			yaw: from.yaw + (event.clientX - hold.x) * 0.4,
			up: Math.max(-90, Math.min(90, from.up - (event.clientY - hold.y) * 0.4))
		};
		hold = { x: event.clientX, y: event.clientY };
	}

	const settings = new HeadSettings();
	const EXAMPLES: Record<string, ['brows' | 'jaw-near-side', Partial<Shape>, number]> = {
		'High brow, Woman': ['brows', { browHeight: 0.35, browArch: 0.3 }, 2.2],
		'Lowest, flattest brow': ['brows', { browHeight: -0.5, browArch: -1 }, 2.2],
		'Highest brow': ['brows', { browHeight: 0.5, browArch: 1 }, 2.2],
		'Jaw and chin, Man': [
			'jaw-near-side',
			{ chinLength: 0.03, chinWidth: 0.07, jawWidth: 0.05 },
			1
		],
		'Jaw and chin, largest': [
			'jaw-near-side',
			{ chinLength: 0.1, chinWidth: 0.2, jawWidth: 0.1 },
			1
		],
		'Jaw and chin, smallest': [
			'jaw-near-side',
			{ chinLength: -0.1, chinWidth: -0.2, jawWidth: -0.1 },
			1
		]
	};
	let example = $state(params.get('example') ?? 'High brow, Woman');
	let way = $state((params.get('way') ?? 'ticks') as Way);
	let ready = $state(false);
	const marked = $derived(markView(EXAMPLES[example]![0], EXAMPLES[example]![1], way));
	$effect(() => {
		const zoom = Number(params.get('zoom') ?? EXAMPLES[example]![2]);
		untrack(() => settings.adjust({ zoom: zoom, yaw: -25, up: -8 }));
	});
	const poseOf = (setting: Setting) => turn ?? VIEWS[setting.best];
</script>

<svelte:head><title>PROTOTYPE shape sliders</title></svelte:head>
<svelte:window onpointermove={drag} onpointerup={() => (hold = undefined)} />

<main class="body">
	<p class="small">
		PROTOTYPE, never merged. Drag any head to turn all of them.
		<button onclick={() => (turn = undefined)}>Reset the turn</button>
		<label>
			<input type="checkbox" bind:checked={strong} /> Strong side light (off: the Stage light)
		</label>
	</p>
	<nav class="ui">
		{#each Object.entries(TABS) as [name, label] (name)}
			<button aria-pressed={tab === name} onclick={() => choose(name as keyof typeof TABS)}>
				{label}
			</button>
		{/each}
	</nav>
	{#if tab === 'marks'}
		<div class="bar">
			{#each Object.keys(EXAMPLES) as name (name)}
				<button aria-pressed={example === name} onclick={() => (example = name)}>{name}</button>
			{/each}
		</div>
		<div class="bar">
			{#each ['ticks', 'bar-and-tag'] as const as name (name)}
				<button aria-pressed={way === name} onclick={() => (way = name)}>{name}</button>
			{/each}
			<label>
				Zoom <input
					type="range"
					min="0.6"
					max="3"
					step="0.1"
					value={settings.view.zoom}
					oninput={(e) => settings.adjust({ zoom: e.currentTarget.valueAsNumber })}
				/>
			</label>
		</div>
		<div class="stage" aria-busy={!ready}><Stage view={marked.view} {settings} bind:ready /></div>
		<p><strong>Shape note:</strong> {marked.notes.join(' ')}</p>
	{:else if heads}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			onpointerdown={(e) =>
				e.target instanceof HTMLCanvasElement ? (hold = { x: e.clientX, y: e.clientY }) : undefined}
		>
			{#if tab === 'starts'}
				{#each Object.entries(VIEWS) as [view, pose] (view)}
					<div class="row">
						{#each Object.entries(STARTS) as [name, values] (name)}
							<Head
								{heads}
								shape={values}
								pose={turn ?? pose}
								{strong}
								size={330}
								label="{name}, {view}"
							/>
						{/each}
					</div>
				{/each}
			{:else if tab === 'extremes'}
				<div class="bar">
					{#each FEATURES as name (name)}
						<button aria-pressed={feature === name} onclick={() => (feature = name)}>{name}</button>
					{/each}
				</div>
				{#each SETTINGS.filter((s) => s.feature === feature) as setting (setting.name)}
					<h2 class="heading">{setting.label}</h2>
					<div class="row">
						{#each [-1, 0, 1] as side (side)}
							<Head
								{heads}
								shape={side ? { [setting.name]: side * setting.most } : {}}
								pose={poseOf(setting)}
								{strong}
								size={330}
								zoom={feature === 'Face' || feature === 'Ears' ? 1 : 2}
								label={side
									? `${shown(setting, side * setting.most)} ${setting.ends?.[side > 0 ? 1 : 0] ?? ''}`
									: 'Neutral'}
							/>
						{/each}
					</div>
				{/each}
			{:else if tab === 'mixed'}
				<div class="row">
					{#each [['Neutral', NEUTRAL], ['All low', allAt(-1)], ['All high', allAt(1)], ...MIXED.map( (m, i) => [`Mixed ${i + 1}`, m] )] as [string, Shape][] as [name, values] (name)}
						<Head
							{heads}
							shape={values}
							pose={turn ?? VIEWS['three-quarter']}
							{strong}
							size={250}
							label={name}
						/>
					{/each}
				</div>
			{:else}
				<div class="try">
					<div class="sliders">
						{#each Object.entries(STARTS) as [name, values] (name)}
							<button onclick={() => start(values)}>{name}</button>
						{/each}
						{#each SETTINGS as setting (setting.name)}
							<label class="small">
								{setting.label} <output>{shown(setting, shape[setting.name])}</output>
								<input
									type="range"
									min={-setting.most}
									max={setting.most}
									step={setting.most / 20}
									value={shape[setting.name]}
									oninput={(e) => slide(setting.name, e.currentTarget.valueAsNumber)}
								/>
							</label>
						{/each}
					</div>
					<div>
						<p id="times">
							Middle time: rough {middle(times.rough)} ({times.rough.length}), full {middle(
								times.full
							)} ({times.full.length}). On screen: {live?.rough ? 'rough' : 'full'}
						</p>
						{#if live}
							<Head
								{heads}
								{shape}
								geometry={live.geometry}
								pose={turn ?? VIEWS['three-quarter']}
								{strong}
								size={680}
								label="Your head"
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
		max-width: 1100px;
		margin: 0 auto;
		padding: var(--space-4);
	}
	.row,
	nav,
	.bar {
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
	.stage {
		display: grid;
		height: 720px;
	}
	.try {
		display: grid;
		grid-template-columns: 280px 1fr;
		gap: var(--space-4);
	}
	.sliders label {
		display: block;
	}
	.sliders input {
		display: block;
		width: 100%;
	}
</style>
