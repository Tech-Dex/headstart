<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Button from '#lib/components/Button.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import { HeadSettings, setHeadSettings } from '#lib/state/head.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	setHeadSettings(new HeadSettings());
	let ready = $state(false);
	let drawing = $state(false);

	const go = (rest: string | undefined) => () =>
		rest !== undefined && goto(resolve('/[guide]/[...rest]', { guide: data.guide.id, rest }));
</script>

<main>
	<aside class="rail">
		<h1 class="title">{data.guide.title}</h1>
		{#if data.step}
			<p class="ui muted">{data.lesson}</p>
			<div class="walk">
				<Button disabled={!data.back} onclick={go(data.back)}>Back</Button>
				<Button variant="primary" disabled={!data.next} onclick={go(data.next)}>Next</Button>
				<Button variant="quiet" onclick={go('')}>Close</Button>
			</div>
		{:else}
			<Button variant="primary" disabled={!data.start} onclick={go(data.start)}>
				Start lesson
			</Button>
		{/if}
	</aside>

	<section class="stage" aria-label="Stage" aria-busy={!ready || drawing}>
		<Stage view={data.step ?? data.free} at={data.number} bind:ready bind:drawing />
	</section>

	{#if data.step}
		<section class="bar" aria-label="Lesson">
			<p class="readout muted">Step {data.number} of {data.count}</p>
			<h2 class="heading">{data.step.title}</h2>
			<p class="body">{data.step.caption}</p>
			<p class="body"><b>On paper:</b> {data.step.onPaper}</p>
		</section>
	{/if}
</main>

<style>
	main {
		display: grid;
		grid-template-columns: var(--size-rail) 1fr;
		grid-template-rows: 1fr auto;
		height: calc(100dvh - var(--size-header));
	}

	.rail {
		grid-row: 1 / -1;
		display: grid;
		align-content: start;
		gap: var(--space-3);
		padding: var(--space-4);
		background: var(--panel);
		border-right: 1px solid var(--rule);
		overflow: auto;
	}

	.walk {
		display: flex;
		gap: var(--space-2);
	}

	.stage {
		min-height: 0;
		margin: var(--space-4);
		background: var(--canvas-paper);
		border: 1px solid var(--rule);
		border-radius: var(--radius-md);
		overflow: hidden;
	}

	.bar {
		display: grid;
		gap: var(--space-2);
		padding: var(--space-4);
		border-top: 1px solid var(--rule);
	}

	.bar p {
		max-width: var(--size-measure);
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
			border-bottom: 1px solid var(--rule);
		}

		.stage {
			aspect-ratio: 1;
		}
	}
</style>
