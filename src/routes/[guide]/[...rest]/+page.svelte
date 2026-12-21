<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import ControlPanel from '#lib/components/ControlPanel.svelte';
	import LensNote from '#lib/components/LensNote.svelte';
	import LessonBar from '#lib/components/LessonBar.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import { groupOf } from '#lib/guides/index.ts';
	import { learnerView } from '#lib/guides/lesson.ts';
	import { HeadSettings, setHeadSettings } from '#lib/state/head.svelte.ts';
	import PrototypeSwitcher from '#lib/components/prototype-lens-inset/PrototypeSwitcher.svelte';
	import VariantA from '#lib/components/prototype-lens-inset/VariantA.svelte';
	import VariantB from '#lib/components/prototype-lens-inset/VariantB.svelte';
	import VariantC from '#lib/components/prototype-lens-inset/VariantC.svelte';
	import VariantD from '#lib/components/prototype-lens-inset/VariantD.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const settings = setHeadSettings(new HeadSettings());
	let stage = $state<{ savePng: (name: string) => Promise<void> }>();
	let ready = $state(false);
	let drawing = $state(false);

	const base = $derived(data.step ?? data.free);
	const view = $derived(learnerView(base, data.records, settings.layers, settings.chords));

	// PROTOTYPE: ?variant=A|B|C, dev only; read after mount because the page is prerendered
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const asked = $derived(mounted ? page.url.searchParams.get('variant') : null);
	const variant = $derived(
		import.meta.env.DEV && mounted ? (asked && 'ABC'.includes(asked) ? asked : 'D') : undefined
	);
	const onlyOnChange = $derived(mounted && page.url.searchParams.get('when') === 'change');

	const lensOnly = $derived(mounted && page.url.searchParams.get('reopen') === 'lens');

	const go = (rest: string | undefined) => () =>
		rest !== undefined &&
		goto(resolve('/[guide]/[...rest]', { guide: data.guide.id, rest }) + location.search);
</script>

{#snippet top()}
	<h1 class="title">{data.guide.title}</h1>
	{#if data.step}
		<p class="ui muted">{data.lesson}</p>
		<div class="walk">
			<Button disabled={!data.back} onclick={go(data.back)}>Back</Button>
			<Button variant="primary" disabled={!data.next} onclick={go(data.next)}>Next</Button>
			<Button variant="quiet" onclick={go('')}>Close</Button>
		</div>
	{:else}
		<Button variant="primary" disabled={!data.start} onclick={go(data.start)}>Start lesson</Button>
	{/if}
{/snippet}

{#snippet lensPicker()}<VariantB />{/snippet}

<main>
	<div class="rail">
		<ControlPanel
			records={data.records}
			{base}
			{view}
			inLesson={!!data.step}
			{top}
			lensPicker={variant === 'B' ? lensPicker : undefined}
			onsave={ready ? () => stage?.savePng(`${data.guide.id}.png`) : undefined}
		/>
	</div>

	<div class="view">
		<section class="stage" aria-label="Stage" aria-busy={!ready || drawing}>
			<Stage bind:this={stage} {view} at={data.number} bind:ready bind:drawing />
		</section>
		{#if data.step?.lensNote}
			<div class="note"><LensNote note={data.step.lensNote} /></div>
		{/if}
		{#if variant === 'A'}<VariantA {onlyOnChange} />{/if}
		{#if variant === 'C'}<VariantC />{/if}
		{#if variant === 'D'}<VariantD {lensOnly} />{/if}
	</div>

	<div class="bar">
		{#if data.step}
			{#key data.step.slug}
				<LessonBar
					number={data.number}
					count={data.count}
					title={data.step.title}
					caption={data.step.caption}
					onPaper={data.step.onPaper}
					pastel={groupOf(data.guide).pastel}
				/>
			{/key}
		{:else}
			<section class="free" aria-label="Free view">
				<h2 class="heading">Free view</h2>
				<p class="body">Drag the head to turn it. Start lesson to build it step by step.</p>
			</section>
		{/if}
	</div>
</main>

{#if variant}<PrototypeSwitcher current={variant} {onlyOnChange} {lensOnly} />{/if}

<style>
	main {
		display: grid;
		grid-template-columns: var(--size-rail) 1fr;
		grid-template-rows: minmax(0, 1fr) var(--size-lesson-bar);
		height: calc(100dvh - var(--size-header));
	}

	.rail {
		grid-row: 1 / -1;
		min-height: 0;
		border-right: 1px solid var(--rule);
	}

	.bar {
		overflow: auto;
		border-top: 1px solid var(--rule);
	}

	.free {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-4);
	}

	.walk {
		display: flex;
		gap: var(--space-2);
	}

	.view {
		position: relative;
		min-height: 0;
		padding: var(--space-4);
	}

	/* shortcut: covers part of the ball on windows under about 1200px wide; move it when the mobile layout is decided. */
	.note {
		position: absolute;
		top: calc(var(--space-4) + var(--space-3));
		left: calc(var(--space-4) + var(--space-3));
		width: var(--size-card-min);
	}

	.stage {
		height: 100%;
		background: var(--canvas-paper);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		overflow: hidden;
	}

	.muted {
		color: var(--ink-muted);
	}

	/* shortcut: a stacked fallback until the mobile layout is decided; replace it then. */
	@media (width < 720px) {
		main {
			grid-template-columns: 1fr;
			grid-template-rows: auto;
			height: auto;
			min-height: calc(100dvh - var(--size-header));
		}

		.rail {
			grid-row: auto;
			border-right: 0;
			border-top: 1px solid var(--rule);
		}

		.stage {
			height: auto;
			aspect-ratio: 1;
		}

		.note {
			position: static;
			width: auto;
			margin-top: var(--space-3);
		}

		.view,
		.bar {
			order: -1;
		}
	}
</style>
