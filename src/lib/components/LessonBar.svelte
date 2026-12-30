<script lang="ts">
	import type { Paragraph } from '#lib/guides/lesson.ts';
	import ShapeNote from './ShapeNote.svelte';

	let {
		number,
		count,
		title,
		caption,
		onPaper,
		notes = [],
		nextLesson,
		pastel,
		forced
	}: {
		number: number;
		count: number;
		title: string;
		caption: readonly Paragraph[];
		onPaper: Paragraph;
		notes?: readonly string[];
		// the Lesson that goes on from here, on the last Step
		nextLesson?: { title: string; href: string };
		pastel: `--tint-${string}`;
		forced?: 'hover' | 'focus';
	} = $props();
</script>

{#snippet runs(paragraph: Paragraph)}
	{#each paragraph as { text, line }, i (i)}
		{#if line}
			<b style:--line={line.colour === '--line-ink' ? null : `var(${line.colour})`}>{text}</b>
		{:else}{text}{/if}
	{/each}
{/snippet}

<section aria-label="Lesson">
	<div class="progress">
		<h2 class="heading">{title}</h2>
		<p class="readout muted">Step {number} of {count}</p>
		<div class="ticks" aria-hidden="true" style:--now="var({pastel})">
			{#each Array(count).keys() as i (i)}
				<i class={{ done: i + 1 < number, now: i + 1 === number }}></i>
			{/each}
		</div>
	</div>
	<div class="text">
		<div>
			{#each caption as paragraph, i (i)}
				<p class="body">{@render runs(paragraph)}</p>
			{/each}
		</div>
		<div>
			<p class="body"><b>On paper:</b> {@render runs(onPaper)}</p>
			{#if notes.length > 0}<ShapeNote lines={notes} />{/if}
			{#if nextLesson}
				<p class="body">
					Next lesson:
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the page resolves it -->
					<a class={forced && `is-${forced}`} href={nextLesson.href}>{nextLesson.title}</a>
				</p>
			{/if}
		</div>
	</div>
</section>

<style>
	section {
		display: grid;
		align-content: start;
		gap: var(--space-2);
		padding: var(--space-4);
	}

	.text {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-6);
	}

	.text > * {
		flex: 1 1 var(--size-card-min);
		max-width: var(--size-measure);
	}

	.text > div {
		display: grid;
		align-content: start;
		gap: var(--space-2);
	}

	.text > :first-child {
		flex-grow: 3;
	}

	b {
		text-decoration: underline var(--size-name-underline) var(--line, transparent);
	}

	a.is-hover {
		text-decoration-thickness: 2px;
	}

	.progress {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
	}

	.muted {
		color: var(--ink-muted);
	}

	.ticks {
		display: flex;
		flex: 1 1 var(--size-card-min);
		gap: 2px;
	}

	.ticks i {
		flex: 1;
		height: var(--space-2);
		background: var(--sunk);
		border: 1px solid var(--rule);
	}

	.ticks .done {
		background: var(--ink);
		border-color: var(--ink);
	}

	.ticks .now {
		background: var(--now);
		border-color: var(--ink);
	}
</style>
