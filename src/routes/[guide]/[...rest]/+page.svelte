<script lang="ts">
	import { onMount } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import ControlPanel from '#lib/components/ControlPanel.svelte';
	import HowToUseNotice from '#lib/components/HowToUseNotice.svelte';
	import LensCompare from '#lib/components/LensCompare.svelte';
	import LensDrawer from '#lib/components/LensDrawer.svelte';
	import LensNote from '#lib/components/LensNote.svelte';
	import LessonBar from '#lib/components/LessonBar.svelte';
	import LessonStarts from '#lib/components/LessonStarts.svelte';
	import LongLessonNote from '#lib/components/LongLessonNote.svelte';
	import ProportionNote from '#lib/components/ProportionNote.svelte';
	import type { FailedSave, SaveAs } from '#lib/components/saving.ts';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import TurnNote from '#lib/components/TurnNote.svelte';
	import { headOf } from '#lib/guides/head/field.ts';
	import type { NeckForm } from '#lib/guides/head/form/neck-forms.ts';
	import { atViewer, showsGaze, STRAIGHT } from '#lib/guides/head/gaze.ts';
	import { bareView, showsLook } from '#lib/guides/head/look.ts';
	import { headOnly, type Shape } from '#lib/guides/head/shape.ts';
	import { highlightOf } from '#lib/guides/highlight.ts';
	import { groupOf, type Source } from '#lib/guides/index.ts';
	import { learnerView, shapeNotes, type ResolvedLesson } from '#lib/guides/lesson.ts';
	import { firstStep, stepAt } from '#lib/guides/route.ts';
	import { HeadSettings, setHeadSettings } from '#lib/state/head.svelte.ts';
	import { getImageStore } from '#lib/state/image-store.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const settings = setHeadSettings(new HeadSettings(undefined, getImageStore()));
	let stage = $state<{
		save: (as: SaveAs, name: string) => Promise<FailedSave | undefined>;
	}>();
	let saving = $state(false);
	let failed = $state.raw<FailedSave>();
	let ready = $state(false);
	let drawing = $state(false);
	let neckReady = $state(false);
	let hairReady = $state(false);
	let highlighted = $state<string>();
	let comparing = $state(false);
	let coneSentence = $state<string>();
	let [width, height] = $state([1, 1]);

	// the shape of the form on the Stage: it follows the sliders as fast as the forms are built
	let shape = $state.raw(headOnly(settings.shape));
	const drawShape = (ready: Shape) => (shape = ready);
	const { lessons, figure, ...alone } = $derived(
		data.model.resolve({
			...shape,
			neckWidth: settings.shape.neckWidth,
			adamsApple: settings.shape.adamsApple,
			...settings.bend
		})
	);
	const at = $derived(stepAt(lessons, data.rest));
	const step = $derived(at?.step);
	const lesson = $derived(at?.lesson);
	const shown = $derived(settings.neck ? figure : alone);
	const records = $derived(lesson ?? shown.records);
	const base = $derived(step ?? shown.free);
	$effect.pre(() => {
		settings.canLook = showsLook(step);
	});
	const view = $derived(
		settings.lookShown ? bareView(base, records) : learnerView(base, records, settings)
	);
	const hairBusy = $derived(settings.lookShown && !hairReady);
	const neck = $derived(base.body as NeckForm | undefined);
	const neckBusy = $derived(!!neck && !neckReady);
	const withBody = $derived(!!neck || !!lesson?.withBody);

	const gaze = $derived(
		settings.lookAtViewer
			? atViewer(headOf(shape), settings.pose, settings.camera, { width, height })
			: settings.gaze
	);

	const highlight = $derived(highlightOf(view, highlighted));

	onMount(() => {
		void settings.restoreImage();
		return () => settings.leave();
	});

	$effect(() => {
		const url = settings.image?.url;
		return () => url && URL.revokeObjectURL(url);
	});

	async function save(as: SaveAs) {
		saving = true;
		failed = undefined;
		try {
			failed = await stage!.save(as, data.guide.id);
		} catch (error) {
			console.error('save:', error);
			failed = {};
		} finally {
			saving = false;
		}
	}

	// the panel covers the Stage: the focus goes in with it and back to the button that opened it
	const holdFocus: Attachment<HTMLElement> = (panel) => {
		const opener = document.activeElement;
		panel.focus();
		return () => opener instanceof HTMLElement && opener.focus();
	};

	const urlOf = (rest: string) => resolve('/[guide]/[...rest]', { guide: data.guide.id, rest });
	const go = (rest: string | undefined) => () => rest !== undefined && goto(urlOf(rest));
	const start = (chosen: ResolvedLesson) => go(firstStep(chosen))();
</script>

{#snippet top()}
	<h1 class="title">{data.guide.title}</h1>
	{#if step}
		<p class="ui muted">{data.lesson}</p>
		<div class="walk">
			<Button disabled={!data.back} onclick={go(data.back)}>Back</Button>
			<Button variant="primary" disabled={!data.next} onclick={go(data.next)}>Next</Button>
			<Button variant="quiet" onclick={go('')}>Close</Button>
		</div>
	{:else}
		<HowToUseNotice />
		<LessonStarts {lessons} onstart={start} />
	{/if}
{/snippet}

{#snippet sources(title: string, list: readonly Source[])}
	<div>
		<h2 class="heading">{title}</h2>
		<ul class="ui" aria-label={title}>
			{#each list as { author, title, url } (url)}
				<li>{author}, <a href={url} rel="external"><cite>{title}</cite></a></li>
			{/each}
		</ul>
	</div>
{/snippet}

<PrototypeSwitcher {settings} />

<main>
	<div class="rail">
		<ControlPanel
			{records}
			{base}
			{view}
			{lesson}
			{gaze}
			{highlight}
			{top}
			onsave={ready && !neckBusy && !hairBusy ? save : undefined}
			{saving}
			{failed}
		/>
	</div>

	<div class="view">
		<div class="under" inert={comparing}>
			<section
				class="stage"
				aria-label="Stage"
				aria-busy={!ready || drawing || neckBusy || hairBusy}
				bind:clientWidth={width}
				bind:clientHeight={height}
			>
				<Stage
					bind:this={stage}
					{view}
					at={data.number}
					gaze={showsGaze(step, lesson) ? gaze : STRAIGHT}
					{withBody}
					{neck}
					{highlight}
					bind:highlighted
					bind:ready
					bind:drawing
					bind:neckReady
					bind:hairReady
					bind:coneSentence
					onshape={drawShape}
				/>
			</section>
			{#if step?.lensNote}
				<div class="note"><LensNote note={step.lensNote} /></div>
			{:else if step?.proportionNote}
				<div class="note"><ProportionNote /></div>
			{:else if step?.turnNote}
				<div class="note"><TurnNote /></div>
			{:else if data.longNote}
				<div class="note">
					<LongLessonNote shows={data.longNote.shows} href={urlOf(data.longNote.start)} />
				</div>
			{/if}
			<LensDrawer stage={{ width, height }} {coneSentence} oncompare={() => (comparing = true)} />
		</div>
		{#if comparing}
			<LensCompare
				stage={{ width, height }}
				onclose={() => (comparing = false)}
				{@attach holdFocus}
			/>
		{/if}
	</div>

	{#key data.rest}
		<div class="bar">
			{#if step && data.number}
				<LessonBar
					number={data.number}
					count={data.count}
					title={step.title}
					caption={step.caption}
					onPaper={step.onPaper}
					notes={shapeNotes(step)}
					nextLesson={data.nextLesson && {
						...data.nextLesson,
						href: urlOf(data.nextLesson.start)
					}}
					pastel={groupOf(data.guide).pastel}
				/>
			{:else}
				<section class="free" aria-label="Free view">
					<div>
						<h2 class="heading">Free view</h2>
						<p class="body">
							Drag the head to turn it. Click a line to see why it is there. Start a lesson to build
							the head step by step.
						</p>
					</div>
					{@render sources('Drawing sources', data.guide.drawingSources)}
					{@render sources('Technical sources and 3D model', data.guide.technicalSources)}
				</section>
			{/if}
		</div>
	{/key}
</main>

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
		grid-template-columns: 5fr 8fr 9fr;
		align-items: start;
		gap: var(--space-5);
		padding: var(--space-4);
	}

	.free > div {
		display: grid;
		gap: var(--space-2);
	}

	ul {
		padding: 0;
		list-style: none;
	}

	cite {
		font-style: normal;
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

	.under {
		height: 100%;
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

		.free {
			grid-template-columns: 1fr;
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
